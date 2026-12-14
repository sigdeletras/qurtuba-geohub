"""Recolector reproducible de recursos curados del catálogo de datos."""

from __future__ import annotations

import argparse
import codecs
import hashlib
import http.client
import json
import math
import os
import re
import shutil
import sys
import tempfile
import time
import urllib.error
import urllib.request
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, cast
from urllib.parse import urlparse

from qurtuba_geohub_data.licenses import resolve_license
from qurtuba_geohub_data.registry import (
    RegistryValidationError,
    load_registry,
    validate_registry,
)

PIPELINE_VERSION = "0.1.0"
MANIFEST_SCHEMA_VERSION = "1.0"
DEFAULT_MAX_BYTES = 20 * 1024 * 1024
DEFAULT_TIMEOUT_SECONDS = 30.0
DEFAULT_MAX_ATTEMPTS = 3
DEFAULT_RETRY_BACKOFF_SECONDS = 1.0
DEFAULT_MAX_TOTAL_SECONDS = 300.0
CHUNK_SIZE = 64 * 1024
SAFE_ID = re.compile(r"^[a-z0-9][a-z0-9._-]*$")
RETRYABLE_HTTP_CODES = {408, 425, 429, 500, 502, 503, 504}
FORMAT_EXTENSIONS = {
    "geojson": ".geojson",
    "json": ".json",
    "csv": ".csv",
    "kml": ".kml",
    "pdf": ".pdf",
    "xml": ".xml",
    "xlsx": ".xlsx",
    "xls": ".xls",
}

DATA_PIPELINE_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_REGISTRY = (
    DATA_PIPELINE_ROOT / "sources" / "ayuntamiento-cordoba" / "source.json"
)
DEFAULT_OUTPUT_DIR = DATA_PIPELINE_ROOT / "out" / "collector"


class CollectorError(RuntimeError):
    """Fallo de autorización, descarga o validación del recolector."""


class _RetryableDownloadError(Exception):
    """Error transitorio que admite un nuevo intento."""


class _PermanentDownloadError(Exception):
    """Error no recuperable que no debe reintentarse."""


class _TimeBudgetExceededError(Exception):
    """Se agotó el tiempo máximo total de ejecución del recolector."""


@dataclass(frozen=True)
class _DownloadedTemp:
    path: Path
    size: int
    sha256: str
    content_type: str | None


@dataclass(frozen=True)
class CaptureRecord:
    """Resultado de un recurso recolectado o sin cambios."""

    source_id: str
    dataset_id: str
    resource_id: str
    path: Path
    sha256: str
    size_bytes: int


@dataclass(frozen=True)
class CollectionSummary:
    """Resumen de una ejecución correcta del recolector."""

    manifest_path: Path
    captured: tuple[CaptureRecord, ...]
    unchanged: tuple[CaptureRecord, ...]
    external_references: tuple[str, ...]


def _normalize_content_type(value: object) -> str | None:
    if not isinstance(value, str):
        return None
    media_type = value.split(";", 1)[0].strip().lower()
    return media_type or None


def _format_timestamp(moment: datetime) -> str:
    aware = moment if moment.tzinfo is not None else moment.replace(tzinfo=UTC)
    return (
        aware.astimezone(UTC).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    )


def _sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _validate_path_segment(value: str, label: str) -> None:
    if not SAFE_ID.fullmatch(value):
        raise CollectorError(
            f"El identificador de {label} '{value}' no es seguro para una ruta."
        )


def _remove_temp(path: Path) -> str | None:
    try:
        path.unlink(missing_ok=True)
    except OSError as exc:
        return f"No se pudo eliminar el temporal {path.name}: {exc}"
    return None


def _format_error(exc: BaseException) -> str:
    message = str(exc)
    notes = getattr(exc, "__notes__", ())
    if notes:
        extra = "; ".join(str(note) for note in notes)
        message = f"{message}; {extra}" if message else extra
    return message


def _create_backup(target: Path) -> Path:
    descriptor, backup_name = tempfile.mkstemp(prefix=".backup-", dir=target.parent)
    os.close(descriptor)
    backup_path = Path(backup_name)
    try:
        shutil.copyfile(target, backup_path)
    except BaseException as exc:
        cleanup_error = _remove_temp(backup_path)
        if cleanup_error is not None:
            exc.add_note(cleanup_error)
        raise
    return backup_path


def _load_manifest(path: Path) -> dict[tuple[str, str], dict[str, object]]:
    if not path.exists():
        return {}
    try:
        payload: object = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise CollectorError(f"No se puede leer el manifiesto {path}: {exc}") from exc
    if not isinstance(payload, dict):
        raise CollectorError(f"El manifiesto {path} no es un objeto JSON.")
    resources = payload.get("resources")
    if not isinstance(resources, list):
        raise CollectorError(f"El manifiesto {path} no contiene resources.")
    entries: dict[tuple[str, str], dict[str, object]] = {}
    for item in resources:
        if not isinstance(item, dict):
            raise CollectorError(f"El manifiesto {path} contiene una entrada inválida.")
        record = cast(dict[str, object], item)
        source_id = record.get("source_id")
        resource_id = record.get("resource_id")
        if isinstance(source_id, str) and isinstance(resource_id, str):
            entries[(source_id, resource_id)] = record
    return entries


def _write_manifest(
    path: Path, entries: dict[tuple[str, str], dict[str, object]]
) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "schema_version": MANIFEST_SCHEMA_VERSION,
        "pipeline_version": PIPELINE_VERSION,
        "resources": [entries[key] for key in sorted(entries)],
    }
    descriptor, temp_name = tempfile.mkstemp(prefix=".manifest-", dir=path.parent)
    temp_path = Path(temp_name)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8", newline="\n") as handle:
            json.dump(payload, handle, ensure_ascii=False, indent=2, sort_keys=True)
            handle.write("\n")
        os.replace(temp_path, path)
    except BaseException as exc:
        cleanup_error = _remove_temp(temp_path)
        if cleanup_error is not None:
            exc.add_note(cleanup_error)
        raise


def _common_entry(
    source: dict[str, object],
    dataset: dict[str, object],
    resource: dict[str, object],
    resolved_license: dict[str, object],
    status: str,
) -> dict[str, object]:
    return {
        "source_id": source.get("id"),
        "source_organization": source.get("organization"),
        "dataset_id": dataset.get("id"),
        "dataset_title": dataset.get("title"),
        "package_id": dataset.get("package_id"),
        "package_name": dataset.get("package_name"),
        "resource_id": resource.get("id"),
        "ckan_resource_id": resource.get("resource_id"),
        "name": resource.get("name"),
        "format": resource.get("format"),
        "integration_mode": resource.get("integration_mode"),
        "url": resource.get("url"),
        "status": status,
        "attribution": resolved_license.get("attribution"),
        "license": resolved_license,
    }


def _read_json(path: Path, expected_format: str) -> object:
    try:
        with path.open("r", encoding="utf-8-sig") as handle:
            return json.load(handle)
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise CollectorError(
            f"El recurso no es {expected_format} válido: {exc}"
        ) from exc


_HTML_START_PREFIX = re.compile(
    r"(?:<!doctype\s+html\b|<html\b|<head\b|<body\b|<script\b|<meta\b)"
)
_SCAN_CHUNK_SIZE = 8192


def _looks_like_html_file(path: Path) -> bool:
    with path.open("rb") as handle:
        header = handle.read(4)
        if header.startswith((b"\xff\xfe", b"\xfe\xff")):
            encoding = "utf-16"
        else:
            encoding = "utf-8-sig"
        handle.seek(0)
        decoder = codecs.getincrementaldecoder(encoding)(errors="ignore")
        state = "skipping"
        buffer = ""
        eof = False
        while True:
            if not eof:
                raw_chunk = handle.read(_SCAN_CHUNK_SIZE)
                if raw_chunk:
                    buffer += decoder.decode(raw_chunk)
                else:
                    buffer += decoder.decode(b"", final=True)
                    eof = True
            if state == "skipping":
                buffer = buffer.lstrip()
                if not buffer:
                    if eof:
                        return False
                    continue
                lowered = buffer.lower()
                if lowered.startswith("<!--"):
                    buffer = buffer[4:]
                    state = "comment"
                    continue
                if lowered.startswith("<?xml"):
                    buffer = buffer[5:]
                    state = "xmldecl"
                    continue
                if not eof and (
                    "<!--".startswith(lowered) or "<?xml".startswith(lowered)
                ):
                    continue
                if not eof and len(buffer) < 32:
                    continue
                return bool(_HTML_START_PREFIX.match(lowered))
            if state == "comment":
                comment_end = buffer.find("-->")
                if comment_end != -1:
                    buffer = buffer[comment_end + 3 :]
                    state = "skipping"
                    continue
                if eof:
                    return True
                buffer = buffer[-2:]
                continue
            declaration_end = buffer.find("?>")
            if declaration_end != -1:
                buffer = buffer[declaration_end + 2 :]
                state = "skipping"
                continue
            if eof:
                return True
            buffer = buffer[-1:]


def _validate_downloaded_format(path: Path, expected_format: str) -> str:
    expected = expected_format.strip().lower()
    if expected == "geojson":
        payload = _read_json(path, "GeoJSON")
        if not isinstance(payload, dict):
            raise CollectorError("GeoJSON inválido: la raíz debe ser un objeto.")
        record = cast(dict[str, object], payload)
        root_type = record.get("type")
        if root_type == "FeatureCollection":
            features = record.get("features")
            if not isinstance(features, list):
                raise CollectorError(
                    "GeoJSON inválido: FeatureCollection requiere lista features."
                )
        elif root_type not in {"Feature", "GeometryCollection"}:
            raise CollectorError(f"GeoJSON inválido: tipo raíz '{root_type}'.")
        return "geojson"
    if expected == "json":
        _read_json(path, "JSON")
        return "json"
    try:
        is_html = _looks_like_html_file(path)
    except OSError as exc:
        raise CollectorError(f"No se puede leer el recurso descargado: {exc}") from exc
    if is_html:
        raise CollectorError(
            f"La respuesta no es un {expected_format} válido: parece HTML."
        )
    return expected or "binary"


def _download_once(
    url: str,
    destination_dir: Path,
    *,
    max_bytes: int,
    timeout_seconds: float,
    deadline: float,
    monotonic: Callable[[], float],
    opener: Callable[..., Any],
) -> _DownloadedTemp:
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise _PermanentDownloadError(f"URL no permitida: {url}")

    def ensure_within_deadline() -> None:
        if monotonic() >= deadline:
            raise _TimeBudgetExceededError(
                f"Se superó el tiempo máximo de ejecución al descargar {url}."
            )

    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": f"qurtuba-geohub-collector/{PIPELINE_VERSION}",
            "Accept": "application/geo+json, application/json;q=0.9, */*;q=0.1",
        },
    )
    try:
        response_context = opener(request, timeout=timeout_seconds)
    except urllib.error.HTTPError as exc:
        if exc.code in RETRYABLE_HTTP_CODES:
            raise _RetryableDownloadError(f"HTTP {exc.code}") from exc
        raise _PermanentDownloadError(f"HTTP {exc.code} al descargar {url}") from exc
    except (
        urllib.error.URLError,
        TimeoutError,
        OSError,
        http.client.HTTPException,
    ) as exc:
        raise _RetryableDownloadError(
            f"Error de red al descargar {url}: {exc}"
        ) from exc

    temp_path: Path | None = None
    entered = False
    completed = False
    try:
        try:
            response = response_context.__enter__()
            entered = True
        except (TimeoutError, OSError, http.client.HTTPException) as exc:
            raise _RetryableDownloadError(
                f"Error de red al abrir la respuesta de {url}: {exc}"
            ) from exc
        ensure_within_deadline()
        status = getattr(response, "status", None)
        if status is None:
            getcode = getattr(response, "getcode", None)
            status = getcode() if callable(getcode) else None
        if isinstance(status, int) and not 200 <= status < 300:
            if status in RETRYABLE_HTTP_CODES:
                raise _RetryableDownloadError(f"HTTP {status}")
            raise _PermanentDownloadError(f"HTTP {status} al descargar {url}")

        headers = getattr(response, "headers", None)
        content_type = _normalize_content_type(
            headers.get("Content-Type") if headers is not None else None
        )
        if content_type in {"text/html", "application/xhtml+xml"}:
            raise _PermanentDownloadError(
                f"La respuesta de {url} es HTML, no un recurso válido."
            )
        content_length = headers.get("Content-Length") if headers is not None else None
        if content_length:
            try:
                declared_size = int(content_length)
            except ValueError:
                declared_size = 0
            if declared_size > max_bytes:
                raise _PermanentDownloadError(
                    f"El recurso {url} declara {declared_size} bytes y supera el "
                    f"límite de {max_bytes}."
                )

        descriptor, temp_name = tempfile.mkstemp(prefix=".part-", dir=destination_dir)
        temp_path = Path(temp_name)
        digest = hashlib.sha256()
        total = 0
        with os.fdopen(descriptor, "wb") as handle:
            while True:
                ensure_within_deadline()
                try:
                    chunk = response.read(CHUNK_SIZE)
                except (
                    TimeoutError,
                    OSError,
                    http.client.HTTPException,
                ) as exc:
                    raise _RetryableDownloadError(
                        f"Error de red durante la descarga de {url}: {exc}"
                    ) from exc
                ensure_within_deadline()
                if not chunk:
                    break
                if not isinstance(chunk, (bytes, bytearray)):
                    raise _PermanentDownloadError(
                        f"Respuesta binaria inválida al descargar {url}."
                    )
                total += len(chunk)
                if total > max_bytes:
                    raise _PermanentDownloadError(
                        f"El recurso {url} supera el límite de {max_bytes} bytes."
                    )
                digest.update(chunk)
                handle.write(chunk)
        if total == 0:
            raise _PermanentDownloadError(f"La descarga de {url} está vacía.")
        downloaded_temp = _DownloadedTemp(
            temp_path, total, digest.hexdigest(), content_type
        )
        completed = True
        return downloaded_temp
    finally:
        close_error: BaseException | None = None
        if entered:
            try:
                response_context.__exit__(None, None, None)
            except (TimeoutError, OSError, http.client.HTTPException) as exc:
                close_error = _RetryableDownloadError(
                    f"Error de red al cerrar la respuesta de {url}: {exc}"
                )
                close_error.__cause__ = exc
            except BaseException as exc:  # pragma: no cover - defensivo
                close_error = exc
        if close_error is not None:
            if temp_path is not None:
                cleanup_error = _remove_temp(temp_path)
                if cleanup_error is not None:
                    close_error.add_note(cleanup_error)
            raise close_error
        if not completed and temp_path is not None:
            cleanup_error = _remove_temp(temp_path)
            if cleanup_error is not None:
                active_error = sys.exc_info()[1]
                if active_error is not None:
                    active_error.add_note(cleanup_error)


def _download_with_retries(
    url: str,
    destination_dir: Path,
    *,
    max_bytes: int,
    timeout_seconds: float,
    max_attempts: int,
    retry_backoff_seconds: float,
    deadline: float,
    monotonic: Callable[[], float],
    sleep: Callable[[float], None],
    opener: Callable[..., Any],
) -> _DownloadedTemp:
    last_error = ""
    for attempt in range(1, max_attempts + 1):
        remaining = deadline - monotonic()
        if remaining <= 0:
            raise _TimeBudgetExceededError(
                f"Se superó el tiempo máximo de ejecución al descargar {url}."
            )
        try:
            return _download_once(
                url,
                destination_dir,
                max_bytes=max_bytes,
                timeout_seconds=min(timeout_seconds, remaining),
                deadline=deadline,
                monotonic=monotonic,
                opener=opener,
            )
        except _RetryableDownloadError as exc:
            last_error = _format_error(exc)
            if monotonic() >= deadline:
                raise _TimeBudgetExceededError(
                    f"Se superó el tiempo máximo de ejecución al descargar {url}: "
                    f"{last_error}"
                ) from exc
            if attempt < max_attempts and retry_backoff_seconds > 0:
                wait = retry_backoff_seconds * (2 ** (attempt - 1))
                remaining = deadline - monotonic()
                if wait >= remaining:
                    raise _TimeBudgetExceededError(
                        f"Se superó el tiempo máximo de ejecución al descargar {url}: "
                        f"{last_error}"
                    ) from exc
                sleep(wait)
                if monotonic() >= deadline:
                    raise _TimeBudgetExceededError(
                        f"Se superó el tiempo máximo de ejecución al descargar {url}: "
                        f"{last_error}"
                    ) from exc
        except _PermanentDownloadError as exc:
            raise CollectorError(_format_error(exc)) from exc
    raise CollectorError(
        f"No se pudo descargar {url} tras {max_attempts} intentos: {last_error}"
    )


def _matches_previous(
    previous: dict[str, object] | None, downloaded: _DownloadedTemp, target: Path
) -> bool:
    if previous is None or previous.get("status") != "captured":
        return False
    if previous.get("sha256") != downloaded.sha256:
        return False
    if previous.get("bytes") != downloaded.size:
        return False
    return target.is_file() and _sha256_file(target) == downloaded.sha256


def collect_registry(
    registry: dict[str, object],
    output_dir: Path,
    *,
    resource_ids: set[str] | None = None,
    source_ids: set[str] | None = None,
    max_bytes: int = DEFAULT_MAX_BYTES,
    timeout_seconds: float = DEFAULT_TIMEOUT_SECONDS,
    max_attempts: int = DEFAULT_MAX_ATTEMPTS,
    retry_backoff_seconds: float = DEFAULT_RETRY_BACKOFF_SECONDS,
    max_total_seconds: float = DEFAULT_MAX_TOTAL_SECONDS,
    clock: Callable[[], datetime] | None = None,
    monotonic: Callable[[], float] | None = None,
    sleep: Callable[[float], None] | None = None,
    opener: Callable[..., Any] | None = None,
) -> CollectionSummary:
    """Recolecta los recursos autorizados del registro curado.

    Solo descarga recursos en modalidad local con licencia resuelta, sin
    exclusión y con permiso de descarga. Las referencias externas se registran
    sin descargar. Las descargas se escriben en un fichero temporal, se validan
    y solo entonces sustituyen de forma atómica la captura válida anterior.
    """
    if max_bytes <= 0:
        raise CollectorError("max_bytes debe ser positivo.")
    if max_attempts <= 0:
        raise CollectorError("max_attempts debe ser positivo.")
    if not math.isfinite(timeout_seconds) or timeout_seconds <= 0:
        raise CollectorError("timeout_seconds debe ser un número finito y positivo.")
    if not math.isfinite(retry_backoff_seconds) or retry_backoff_seconds < 0:
        raise CollectorError(
            "retry_backoff_seconds debe ser un número finito y no negativo."
        )
    if not math.isfinite(max_total_seconds) or max_total_seconds <= 0:
        raise CollectorError("max_total_seconds debe ser un número finito y positivo.")
    try:
        validate_registry(registry)
    except (RegistryValidationError, ValueError) as exc:
        raise CollectorError(f"Registro no válido: {exc}") from exc

    selected_sources = frozenset(source_ids) if source_ids is not None else None
    selected_resources = frozenset(resource_ids) if resource_ids is not None else None
    now = clock or (lambda: datetime.now(UTC))
    sleep_fn = sleep or time.sleep
    monotonic_fn = monotonic or time.monotonic
    open_fn: Callable[..., Any] = opener or urllib.request.urlopen

    sources = cast(list[object], registry.get("sources"))
    known_source_ids: set[str] = set()
    known_resource_ids: set[str] = set()
    resource_sources: dict[str, set[str]] = {}
    for source_item in sources:
        source = cast(dict[str, object], source_item)
        source_id = cast(str, source.get("id"))
        known_source_ids.add(source_id)
        datasets = cast(list[object], source.get("datasets"))
        for dataset_item in datasets:
            dataset_record = cast(dict[str, object], dataset_item)
            resources = cast(list[object], dataset_record.get("resources"))
            for resource_item in resources:
                resource_record = cast(dict[str, object], resource_item)
                resource_id = cast(str, resource_record.get("id"))
                known_resource_ids.add(resource_id)
                resource_sources.setdefault(resource_id, set()).add(source_id)

    errors: list[str] = []
    if selected_sources is not None:
        if not selected_sources:
            errors.append("La selección de fuentes está vacía.")
        for missing in sorted(selected_sources - known_source_ids):
            errors.append(f"No se encuentra la fuente '{missing}'.")
    if selected_resources is not None:
        if not selected_resources:
            errors.append("La selección de recursos está vacía.")
        for missing in sorted(selected_resources - known_resource_ids):
            errors.append(f"No se encuentra el recurso '{missing}'.")

    applicable_source_ids: set[str] = set()
    if selected_resources is not None:
        for resource_id in sorted(selected_resources & known_resource_ids):
            owners = resource_sources.get(resource_id, set())
            if selected_sources is not None:
                owners_in_scope = owners & selected_sources
                if not owners_in_scope:
                    errors.append(
                        f"El recurso '{resource_id}' no pertenece a las "
                        "fuentes seleccionadas."
                    )
                    continue
                applicable_source_ids.update(owners_in_scope)
            else:
                applicable_source_ids.update(owners)
    elif selected_sources is not None:
        applicable_source_ids.update(selected_sources & known_source_ids)
    else:
        applicable_source_ids.update(known_source_ids)

    applicable_sources: list[tuple[dict[str, object], str]] = []
    for source_item in sources:
        source = cast(dict[str, object], source_item)
        source_id = cast(str, source.get("id"))
        if source_id not in applicable_source_ids:
            continue
        if source.get("status") != "active":
            errors.append(f"La fuente '{source_id}' no está activa.")
        else:
            applicable_sources.append((source, source_id))
    for source, source_id in applicable_sources:
        datasets = cast(list[object], source.get("datasets"))
        for dataset_item in datasets:
            dataset = cast(dict[str, object], dataset_item)
            dataset_id = cast(str, dataset.get("id"))
            resources = cast(list[object], dataset.get("resources"))
            for resource_item in resources:
                resource = cast(dict[str, object], resource_item)
                resource_id = cast(str, resource.get("id"))
                if (
                    selected_resources is not None
                    and resource_id not in selected_resources
                ):
                    continue
                if resource.get("integration_mode") not in {
                    "local_copy",
                    "local_derivative",
                }:
                    continue
                try:
                    _validate_path_segment(source_id, "fuente")
                    _validate_path_segment(dataset_id, "dataset")
                    _validate_path_segment(resource_id, "recurso")
                except CollectorError as exc:
                    errors.append(str(exc))
    if errors:
        raise CollectorError("\n".join(errors))

    manifest_path = output_dir / "manifest.json"
    manifest_entries = _load_manifest(manifest_path)
    manifest_changed = False

    captured: list[CaptureRecord] = []
    unchanged: list[CaptureRecord] = []
    external_references: list[str] = []
    started_at = monotonic_fn()
    deadline = started_at + max_total_seconds

    unexpected_error: BaseException | None = None
    try:
        for source, source_id in applicable_sources:
            datasets = cast(list[object], source.get("datasets"))
            for dataset_item in datasets:
                dataset = cast(dict[str, object], dataset_item)
                dataset_id = cast(str, dataset.get("id"))
                resources = cast(list[object], dataset.get("resources"))
                for resource_item in resources:
                    resource = cast(dict[str, object], resource_item)
                    resource_id = cast(str, resource.get("id"))
                    if (
                        selected_resources is not None
                        and resource_id not in selected_resources
                    ):
                        continue
                    if monotonic_fn() >= deadline:
                        raise _TimeBudgetExceededError(
                            f"{resource_id}: se superó el tiempo máximo de ejecución."
                        )
                    target: Path | None = None
                    downloaded: _DownloadedTemp | None = None
                    try:
                        resolved = resolve_license(registry, source_id, resource_id)
                        mode = resource.get("integration_mode")
                        if mode == "external_reference":
                            key = (source_id, resource_id)
                            entry = _common_entry(
                                source,
                                dataset,
                                resource,
                                resolved,
                                "external_reference",
                            )
                            if manifest_entries.get(key) != entry:
                                manifest_entries[key] = entry
                                manifest_changed = True
                            external_references.append(resource_id)
                            continue
                        if mode not in {"local_copy", "local_derivative"}:
                            raise CollectorError(
                                "modalidad de integración no recolectable."
                            )
                        permissions = resource.get("permissions")
                        if (
                            not isinstance(permissions, dict)
                            or cast(dict[str, object], permissions).get("download")
                            is not True
                        ):
                            raise CollectorError(
                                "el recurso no tiene permiso de descarga."
                            )
                        if (
                            resolved.get("status")
                            not in {"verified", "verified_by_general_terms"}
                            or resolved.get("exclusion") is not None
                        ):
                            raise CollectorError(
                                "el recurso no tiene licencia verificada sin exclusión."
                            )
                        _validate_path_segment(source_id, "fuente")
                        _validate_path_segment(dataset_id, "dataset")
                        _validate_path_segment(resource_id, "recurso")
                        format_name = str(resource.get("format") or "").strip()
                        extension = FORMAT_EXTENSIONS.get(format_name.lower(), ".dat")
                        target = (
                            output_dir
                            / source_id
                            / dataset_id
                            / f"{resource_id}{extension}"
                        )
                        target.parent.mkdir(parents=True, exist_ok=True)
                        downloaded = _download_with_retries(
                            str(resource.get("url")),
                            target.parent,
                            max_bytes=max_bytes,
                            timeout_seconds=timeout_seconds,
                            max_attempts=max_attempts,
                            retry_backoff_seconds=retry_backoff_seconds,
                            deadline=deadline,
                            monotonic=monotonic_fn,
                            sleep=sleep_fn,
                            opener=open_fn,
                        )
                        detected_format = _validate_downloaded_format(
                            downloaded.path, format_name
                        )
                        if monotonic_fn() >= deadline:
                            raise _TimeBudgetExceededError(
                                f"{resource_id}: se superó el tiempo máximo de "
                                "ejecución."
                            )
                        key = (source_id, resource_id)
                        previous = manifest_entries.get(key)
                        relative_file = target.relative_to(output_dir).as_posix()
                        if _matches_previous(previous, downloaded, target):
                            unchanged_sha = downloaded.sha256
                            unchanged_size = downloaded.size
                            cleanup_error = _remove_temp(downloaded.path)
                            downloaded = None
                            if cleanup_error is not None:
                                raise CollectorError(cleanup_error)
                            unchanged.append(
                                CaptureRecord(
                                    source_id=source_id,
                                    dataset_id=dataset_id,
                                    resource_id=resource_id,
                                    path=target,
                                    sha256=unchanged_sha,
                                    size_bytes=unchanged_size,
                                )
                            )
                            continue
                        downloaded_size = downloaded.size
                        downloaded_sha = downloaded.sha256
                        content_type = downloaded.content_type
                        captured_at = _format_timestamp(now())
                        entry = _common_entry(
                            source,
                            dataset,
                            resource,
                            resolved,
                            "captured",
                        )
                        entry.update(
                            {
                                "file": relative_file,
                                "bytes": downloaded_size,
                                "sha256": downloaded_sha,
                                "content_type": content_type,
                                "format_detected": detected_format,
                                "captured_at": captured_at,
                            }
                        )
                        capture_record = CaptureRecord(
                            source_id=source_id,
                            dataset_id=dataset_id,
                            resource_id=resource_id,
                            path=target,
                            sha256=downloaded_sha,
                            size_bytes=downloaded_size,
                        )
                        if monotonic_fn() >= deadline:
                            raise _TimeBudgetExceededError(
                                f"{resource_id}: se superó el tiempo máximo de "
                                "ejecución."
                            )
                        backup_path: Path | None = None
                        if target.is_file():
                            backup_path = _create_backup(target)
                        try:
                            if monotonic_fn() >= deadline:
                                raise _TimeBudgetExceededError(
                                    f"{resource_id}: se superó el tiempo máximo de "
                                    "ejecución."
                                )
                            previous_entry = manifest_entries.get(key)
                            previous_manifest_changed = manifest_changed
                            entry_changed = previous_entry != entry
                            if entry_changed:
                                manifest_entries[key] = entry
                                manifest_changed = True
                            try:
                                os.replace(downloaded.path, target)
                            except BaseException as exc:
                                target_matches = False
                                verification_failed = False
                                try:
                                    target_matches = (
                                        target.is_file()
                                        and _sha256_file(target) == downloaded_sha
                                    )
                                except OSError:
                                    verification_failed = True
                                restored = False
                                if not target_matches:
                                    if verification_failed:
                                        try:
                                            if backup_path is not None:
                                                shutil.copyfile(backup_path, target)
                                                restored = True
                                            else:
                                                removal_error = _remove_temp(target)
                                                if removal_error is None:
                                                    restored = True
                                                else:
                                                    exc.add_note(removal_error)
                                        except OSError as rollback_exc:
                                            exc.add_note(
                                                "No se pudo restaurar la captura "
                                                f"previa: {rollback_exc}"
                                            )
                                    else:
                                        restored = True
                                if (
                                    not target_matches
                                    and entry_changed
                                    and (not verification_failed or restored)
                                ):
                                    if previous_entry is None:
                                        manifest_entries.pop(key, None)
                                    else:
                                        manifest_entries[key] = previous_entry
                                    manifest_changed = previous_manifest_changed
                                if backup_path is not None:
                                    backup_cleanup_error = _remove_temp(backup_path)
                                    backup_path = None
                                    if backup_cleanup_error is not None:
                                        exc.add_note(backup_cleanup_error)
                                raise
                            downloaded = None
                            if backup_path is not None:
                                backup_cleanup_error = _remove_temp(backup_path)
                                backup_path = None
                                if backup_cleanup_error is not None:
                                    raise CollectorError(backup_cleanup_error)
                            captured.append(capture_record)
                        except BaseException:
                            if backup_path is not None:
                                backup_cleanup_error = _remove_temp(backup_path)
                                backup_path = None
                                if backup_cleanup_error is not None:
                                    active = sys.exc_info()[1]
                                    if active is not None:
                                        active.add_note(backup_cleanup_error)
                            raise
                    except (
                        CollectorError,
                        RegistryValidationError,
                        OSError,
                    ) as exc:
                        cleanup_error = None
                        if downloaded is not None:
                            cleanup_error = _remove_temp(downloaded.path)
                            downloaded = None
                        if isinstance(exc, OSError):
                            errors.append(
                                f"{resource_id}: error de fichero: {_format_error(exc)}"
                            )
                        else:
                            errors.append(f"{resource_id}: {_format_error(exc)}")
                        if cleanup_error is not None:
                            errors.append(f"{resource_id}: {cleanup_error}")
                    except BaseException as exc:
                        cleanup_error = None
                        if downloaded is not None:
                            cleanup_error = _remove_temp(downloaded.path)
                            downloaded = None
                        if cleanup_error is not None:
                            exc.add_note(cleanup_error)
                        raise
    except _TimeBudgetExceededError as exc:
        errors.append(_format_error(exc))
    except BaseException as exc:
        unexpected_error = exc

    if manifest_changed:
        try:
            _write_manifest(manifest_path, manifest_entries)
        except OSError as exc:
            raise CollectorError(
                f"No se pudo escribir el manifiesto {manifest_path}: "
                f"{_format_error(exc)}"
            ) from exc
    if unexpected_error is not None:
        raise unexpected_error
    if errors:
        raise CollectorError("\n".join(errors))
    return CollectionSummary(
        manifest_path=manifest_path,
        captured=tuple(captured),
        unchanged=tuple(unchanged),
        external_references=tuple(external_references),
    )


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="qurtuba-collect",
        description=(
            "Descarga de forma reproducible los recursos curados y autorizados "
            "del registro de fuentes, con validación y manifiesto de captura."
        ),
    )
    parser.add_argument(
        "--registry",
        type=Path,
        default=DEFAULT_REGISTRY,
        help="Ruta al registro curado de fuentes.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help="Directorio de capturas y manifiesto (por defecto out/collector).",
    )
    parser.add_argument(
        "--source",
        action="append",
        dest="sources",
        help="Identificador de fuente a recolectar; repetible.",
    )
    parser.add_argument(
        "--resource",
        action="append",
        dest="resources",
        help="Identificador Qurtuba de recurso a recolectar; repetible.",
    )
    parser.add_argument(
        "--max-bytes",
        type=int,
        default=DEFAULT_MAX_BYTES,
        help="Tamaño máximo permitido por recurso en bytes.",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=DEFAULT_TIMEOUT_SECONDS,
        help="Tiempo máximo de espera por petición en segundos.",
    )
    parser.add_argument(
        "--max-attempts",
        type=int,
        default=DEFAULT_MAX_ATTEMPTS,
        help="Número máximo de intentos por recurso.",
    )
    parser.add_argument(
        "--retry-backoff",
        type=float,
        default=DEFAULT_RETRY_BACKOFF_SECONDS,
        help="Espera base entre reintentos en segundos.",
    )
    parser.add_argument(
        "--max-seconds",
        type=float,
        default=DEFAULT_MAX_TOTAL_SECONDS,
        help="Tiempo máximo total de ejecución en segundos.",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        registry = load_registry(args.registry)
    except (RegistryValidationError, ValueError, OSError, UnicodeDecodeError) as exc:
        print(
            f"Error: no se pudo cargar el registro: {_format_error(exc)}",
            file=sys.stderr,
        )
        return 1
    try:
        summary = collect_registry(
            registry,
            args.output_dir,
            resource_ids=set(args.resources) if args.resources else None,
            source_ids=set(args.sources) if args.sources else None,
            max_bytes=args.max_bytes,
            timeout_seconds=args.timeout,
            max_attempts=args.max_attempts,
            retry_backoff_seconds=args.retry_backoff,
            max_total_seconds=args.max_seconds,
        )
    except CollectorError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    print(
        "Recolector: "
        f"{len(summary.captured)} capturados, "
        f"{len(summary.unchanged)} sin cambios, "
        f"{len(summary.external_references)} referencias externas."
    )
    for record in summary.captured:
        print(
            f"OK {record.resource_id} -> {record.path} "
            f"({record.size_bytes} bytes, sha256={record.sha256})"
        )
    for record in summary.unchanged:
        print(
            f"SIN CAMBIOS {record.resource_id} -> {record.path} "
            f"(sha256={record.sha256})"
        )
    for resource_id in summary.external_references:
        print(f"REFERENCIA EXTERNA {resource_id} (sin descarga)")
    print(f"Manifiesto: {summary.manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
