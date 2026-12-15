"""Generación de metadatos de procedencia para los datasets del catálogo."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import tempfile
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path, PurePosixPath
from typing import cast

from qurtuba_geohub_data.licenses import resolve_license
from qurtuba_geohub_data.registry import (
    RegistryValidationError,
    load_registry,
    validate_registry,
)

SCHEMA_VERSION = "1.0"
MANIFEST_SCHEMA_VERSION = "1.0"
PIPELINE_VERSION = "0.1.0"
SAFE_ID = re.compile(r"^[a-z0-9][a-z0-9._-]*$")
SHA256_HEX = re.compile(r"^[0-9a-f]{64}$")
UTC_TIMESTAMP = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")

DATA_PIPELINE_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_REGISTRY = (
    DATA_PIPELINE_ROOT / "sources" / "ayuntamiento-cordoba" / "source.json"
)
DEFAULT_MANIFEST = DATA_PIPELINE_ROOT / "out" / "collector" / "manifest.json"
DEFAULT_OUTPUT_DIR = DATA_PIPELINE_ROOT / "out" / "provenance"

LOCAL_LICENSE_STATUSES = {"verified", "verified_by_general_terms"}
LOCAL_CAPTURE_FIELDS = (
    "file",
    "bytes",
    "sha256",
    "content_type",
    "format_detected",
    "captured_at",
    "collection_pipeline_version",
    "validation",
)


class ProvenanceError(RuntimeError):
    """Fallo de validación, integridad o escritura de la procedencia."""


@dataclass(frozen=True)
class ProvenanceSummary:
    """Resumen de una ejecución correcta del generador de procedencia."""

    output_dir: Path
    written: tuple[Path, ...]
    unchanged: tuple[Path, ...]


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


def _validate_timestamp(value: object, label: str) -> str:
    if not isinstance(value, str) or not UTC_TIMESTAMP.fullmatch(value):
        raise ProvenanceError(
            f"{label} debe ser una fecha UTC con formato AAAA-MM-DDTHH:MM:SSZ."
        )
    try:
        datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ")
    except ValueError as exc:
        raise ProvenanceError(
            f"{label} no es una fecha UTC válida: '{value}'."
        ) from exc
    return value


def _require_non_empty_string(
    record: dict[str, object],
    key: str,
    label: str,
) -> str:
    value = record.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ProvenanceError(f"{label}.{key} debe ser una cadena no vacía.")
    return value


def _validate_safe_id(value: object, label: str) -> str:
    if not isinstance(value, str) or not SAFE_ID.fullmatch(value):
        raise ProvenanceError(
            f"El identificador de {label} '{value}' no es seguro para una ruta."
        )
    return value


def _load_manifest(
    path: Path,
) -> tuple[str, dict[tuple[str, str], dict[str, object]]]:
    try:
        raw = path.read_text(encoding="utf-8")
    except OSError as exc:
        raise ProvenanceError(f"No se puede leer el manifiesto {path}: {exc}") from exc
    except UnicodeDecodeError as exc:
        raise ProvenanceError(
            f"El manifiesto {path} no está codificado en UTF-8 válido: {exc}"
        ) from exc
    try:
        payload: object = json.loads(raw)
    except (ValueError, RecursionError) as exc:
        raise ProvenanceError(f"JSON no válido en el manifiesto {path}: {exc}") from exc
    if not isinstance(payload, dict):
        raise ProvenanceError(f"El manifiesto {path} no es un objeto JSON.")
    record = cast(dict[str, object], payload)
    if record.get("schema_version") != MANIFEST_SCHEMA_VERSION:
        raise ProvenanceError(
            f"El manifiesto {path} usa schema_version "
            f"'{record.get('schema_version')}'; solo se admite "
            f"'{MANIFEST_SCHEMA_VERSION}'."
        )
    pipeline_version = record.get("pipeline_version")
    if not isinstance(pipeline_version, str) or not pipeline_version.strip():
        raise ProvenanceError(
            f"El manifiesto {path} debe declarar pipeline_version no vacío."
        )
    resources = record.get("resources")
    if not isinstance(resources, list):
        raise ProvenanceError(
            f"El manifiesto {path} debe contener una lista resources."
        )
    entries: dict[tuple[str, str], dict[str, object]] = {}
    for index, item in enumerate(resources):
        if not isinstance(item, dict):
            raise ProvenanceError(
                f"El manifiesto {path} contiene una entrada no objetual en "
                f"resources[{index}]."
            )
        entry = cast(dict[str, object], item)
        source_id = entry.get("source_id")
        resource_id = entry.get("resource_id")
        if (
            not isinstance(source_id, str)
            or not source_id.strip()
            or not isinstance(resource_id, str)
            or not resource_id.strip()
        ):
            raise ProvenanceError(
                f"El manifiesto {path} contiene una entrada sin source_id o "
                f"resource_id válidos en resources[{index}]."
            )
        key = (source_id, resource_id)
        if key in entries:
            raise ProvenanceError(
                f"El manifiesto {path} contiene una entrada duplicada para "
                f"source_id='{source_id}' y resource_id='{resource_id}'."
            )
        entries[key] = entry
    return pipeline_version.strip(), entries


def _resolve_capture_path(
    manifest_dir: Path,
    raw_file: object,
    resource_label: str,
) -> Path:
    if not isinstance(raw_file, str) or not raw_file.strip():
        raise ProvenanceError(
            f"La captura de {resource_label} debe declarar una ruta file no vacía."
        )
    if "\\" in raw_file or "\x00" in raw_file:
        raise ProvenanceError(
            f"La ruta de la captura de {resource_label} no es una ruta POSIX "
            f"segura: '{raw_file}'."
        )
    parts = raw_file.split("/")
    if any(part in {"", ".", ".."} for part in parts) or any(
        ":" in part for part in parts
    ):
        raise ProvenanceError(
            f"La ruta de la captura de {resource_label} no es una ruta POSIX "
            f"relativa segura (contiene componentes inseguros): '{raw_file}'."
        )
    pure_path = PurePosixPath(raw_file)
    if pure_path.is_absolute() or pure_path.parts != tuple(parts):
        raise ProvenanceError(
            f"La ruta de la captura de {resource_label} no es una ruta POSIX "
            f"segura: '{raw_file}'."
        )
    try:
        base_dir = manifest_dir.resolve()
        candidate = (base_dir / Path(*parts)).resolve()
    except (OSError, RuntimeError) as exc:
        raise ProvenanceError(
            f"No se pudo resolver la ruta de la captura de {resource_label}: {exc}"
        ) from exc
    if not candidate.is_relative_to(base_dir):
        raise ProvenanceError(
            f"La ruta de la captura de {resource_label} sale del directorio del "
            f"manifiesto: '{raw_file}'."
        )
    return candidate


def _check_manifest_identity(
    entry: dict[str, object],
    *,
    source_id: str,
    dataset_id: str,
    resource_id: str,
    resource: dict[str, object],
) -> None:
    label = f"recurso '{resource_id}' de la fuente '{source_id}'"
    actual_dataset_id = entry.get("dataset_id")
    if actual_dataset_id != dataset_id:
        raise ProvenanceError(
            f"El manifiesto no coincide con el registro para el {label}: "
            f"dataset_id esperado '{dataset_id}', encontrado "
            f"'{actual_dataset_id}'. Reejecute qurtuba-collect."
        )
    for field in ("url", "integration_mode"):
        expected = resource.get(field)
        actual = entry.get(field)
        if actual != expected:
            raise ProvenanceError(
                f"El manifiesto no coincide con el registro para el {label}: "
                f"{field} esperado '{expected}', encontrado '{actual}'. "
                "Reejecute qurtuba-collect."
            )


def _build_capture(
    entry: dict[str, object],
    manifest_pipeline_version: str,
    manifest_dir: Path,
    resource_id: str,
) -> dict[str, object]:
    status = entry.get("status")
    if status != "captured":
        raise ProvenanceError(
            f"El recurso local '{resource_id}' no tiene una entrada captured en "
            f"el manifiesto (status='{status}'). Reejecute qurtuba-collect."
        )

    raw_file = entry.get("file")
    capture_path = _resolve_capture_path(
        manifest_dir, raw_file, f"el recurso '{resource_id}'"
    )
    file_value = cast(str, raw_file)

    size_value = entry.get("bytes")
    if (
        not isinstance(size_value, int)
        or isinstance(size_value, bool)
        or size_value <= 0
    ):
        raise ProvenanceError(
            f"El campo bytes de la captura del recurso '{resource_id}' debe ser "
            "un entero positivo."
        )

    sha_value = entry.get("sha256")
    if not isinstance(sha_value, str) or not SHA256_HEX.fullmatch(sha_value):
        raise ProvenanceError(
            f"El campo sha256 de la captura del recurso '{resource_id}' debe ser "
            "hexadecimal de 64 caracteres."
        )

    captured_at = _validate_timestamp(
        entry.get("captured_at"),
        f"captured_at del recurso '{resource_id}'",
    )

    if "content_type" not in entry:
        raise ProvenanceError(
            f"La captura del recurso '{resource_id}' debe declarar content_type."
        )
    content_type = entry.get("content_type")
    if content_type is not None and not isinstance(content_type, str):
        raise ProvenanceError(
            f"El campo content_type de la captura del recurso '{resource_id}' "
            "debe ser una cadena o null."
        )

    format_detected = entry.get("format_detected")
    if not isinstance(format_detected, str) or not format_detected.strip():
        raise ProvenanceError(
            f"El campo format_detected de la captura del recurso '{resource_id}' "
            "debe ser una cadena no vacía."
        )

    if not capture_path.is_file():
        raise ProvenanceError(
            f"No existe el fichero capturado del recurso '{resource_id}': "
            f"{capture_path}."
        )
    try:
        actual_size = capture_path.stat().st_size
    except OSError as exc:
        raise ProvenanceError(
            f"No se pudo comprobar el tamaño del fichero capturado del recurso "
            f"'{resource_id}': {exc}"
        ) from exc
    if actual_size != size_value:
        raise ProvenanceError(
            f"El tamaño del fichero capturado del recurso '{resource_id}' no "
            f"coincide con el manifiesto: esperado {size_value}, real "
            f"{actual_size}."
        )
    try:
        actual_sha = _sha256_file(capture_path)
    except OSError as exc:
        raise ProvenanceError(
            f"No se pudo calcular el SHA-256 del fichero capturado del recurso "
            f"'{resource_id}': {exc}"
        ) from exc
    if actual_sha != sha_value:
        raise ProvenanceError(
            f"El SHA-256 del fichero capturado del recurso '{resource_id}' no "
            f"coincide con el manifiesto: esperado {sha_value}, real {actual_sha}."
        )

    return {
        "file": file_value,
        "bytes": size_value,
        "sha256": sha_value,
        "content_type": content_type,
        "format_detected": format_detected,
        "captured_at": captured_at,
        "collection_pipeline_version": manifest_pipeline_version,
        "validation": {
            "status": "passed",
            "integrity_verified": True,
            "scope": "collector_structural",
        },
    }


def _build_resource(
    registry: dict[str, object],
    *,
    source_id: str,
    dataset_id: str,
    resource: dict[str, object],
    manifest_entries: dict[tuple[str, str], dict[str, object]],
    manifest_pipeline_version: str,
    manifest_dir: Path,
) -> dict[str, object]:
    resource_id = cast(str, resource.get("id"))
    integration_mode = resource.get("integration_mode")
    if integration_mode == "local_derivative":
        raise ProvenanceError(
            f"El recurso '{resource_id}' usa integration_mode='local_derivative', "
            "no soportado por metadatos-procedencia: no se puede generar "
            "procedencia de derivados sin describir transformaciones reales."
        )
    if integration_mode not in {"local_copy", "external_reference"}:
        raise ProvenanceError(
            f"El recurso '{resource_id}' usa una modalidad de integración no "
            f"soportada: '{integration_mode}'."
        )

    entry = manifest_entries.get((source_id, resource_id))
    if entry is None:
        raise ProvenanceError(
            f"Falta la entrada del recurso '{resource_id}' de la fuente "
            f"'{source_id}' en el manifiesto. Reejecute qurtuba-collect."
        )
    _check_manifest_identity(
        entry,
        source_id=source_id,
        dataset_id=dataset_id,
        resource_id=resource_id,
        resource=resource,
    )

    try:
        resolved_license = resolve_license(registry, source_id, resource_id)
    except (RegistryValidationError, ValueError) as exc:
        raise ProvenanceError(
            f"No se pudo resolver la licencia del recurso '{resource_id}': {exc}"
        ) from exc

    if integration_mode == "local_copy":
        if (
            resolved_license.get("status") not in LOCAL_LICENSE_STATUSES
            or resolved_license.get("exclusion") is not None
        ):
            raise ProvenanceError(
                f"El recurso local '{resource_id}' no tiene una licencia "
                "verificada sin exclusión."
            )
        if entry.get("status") != "captured":
            raise ProvenanceError(
                f"El recurso local '{resource_id}' debe tener status='captured' "
                f"en el manifiesto (encontrado '{entry.get('status')}'). "
                "Reejecute qurtuba-collect."
            )
        capture: dict[str, object] | None = _build_capture(
            entry,
            manifest_pipeline_version,
            manifest_dir,
            resource_id,
        )
        status = "captured"
    else:
        if entry.get("status") != "external_reference":
            raise ProvenanceError(
                f"La referencia externa '{resource_id}' debe tener "
                "status='external_reference' en el manifiesto (encontrado "
                f"'{entry.get('status')}'). Reejecute qurtuba-collect."
            )
        capture = None
        status = "external_reference"

    permissions_record = resource.get("permissions")
    if not isinstance(permissions_record, dict):
        raise ProvenanceError(
            f"El recurso '{resource_id}' no declara permisos válidos."
        )
    permissions = cast(dict[str, object], permissions_record)
    return {
        "resource_id": resource_id,
        "ckan_resource_id": resource.get("resource_id"),
        "name": resource.get("name"),
        "url": resource.get("url"),
        "format": resource.get("format"),
        "integration_mode": integration_mode,
        "metadata_publication_allowed": resource.get("metadata_publication_allowed"),
        "license": resolved_license,
        "attribution": resolved_license.get("attribution"),
        "permissions": {
            "download": permissions.get("download"),
            "redistribute": permissions.get("redistribute"),
            "transform": permissions.get("transform"),
        },
        "status": status,
        "source_modified_at": None,
        "capture": capture,
        "transformations": [],
        "published_at": None,
    }


def _build_dataset_payload(
    registry: dict[str, object],
    source: dict[str, object],
    dataset: dict[str, object],
    *,
    source_id: str,
    dataset_id: str,
    manifest_entries: dict[tuple[str, str], dict[str, object]],
    manifest_pipeline_version: str,
    manifest_dir: Path,
    generated_at: str,
) -> dict[str, object]:
    resources = cast(list[object], dataset.get("resources"))
    built_resources: list[dict[str, object]] = []
    for item in resources:
        resource = cast(dict[str, object], item)
        built_resources.append(
            _build_resource(
                registry,
                source_id=source_id,
                dataset_id=dataset_id,
                resource=resource,
                manifest_entries=manifest_entries,
                manifest_pipeline_version=manifest_pipeline_version,
                manifest_dir=manifest_dir,
            )
        )
    built_resources.sort(key=lambda item: cast(str, item["resource_id"]))
    payload: dict[str, object] = {
        "schema_version": SCHEMA_VERSION,
        "generated_at": generated_at,
        "pipeline_version": PIPELINE_VERSION,
        "source": {
            "id": source.get("id"),
            "name": source.get("name"),
            "organization": source.get("organization"),
            "catalog_type": source.get("catalog_type"),
            "base_url": source.get("base_url"),
            "api_base_url": source.get("api_base_url"),
            "attribution": source.get("attribution"),
            "check_interval_days": source.get("check_interval_days"),
        },
        "dataset": {
            "id": dataset.get("id"),
            "title": dataset.get("title"),
            "package_id": dataset.get("package_id"),
            "package_name": dataset.get("package_name"),
            "source_url": dataset.get("source_url"),
        },
        "resources": built_resources,
    }
    validate_provenance(payload)
    return payload


def _validate_source_contract(source: object) -> None:
    if not isinstance(source, dict):
        raise ProvenanceError("La procedencia debe incluir source como objeto.")
    record = cast(dict[str, object], source)
    label = "source"
    for field in (
        "id",
        "name",
        "organization",
        "catalog_type",
        "base_url",
        "api_base_url",
        "attribution",
    ):
        _require_non_empty_string(record, field, label)
    interval = record.get("check_interval_days")
    if not isinstance(interval, int) or isinstance(interval, bool) or interval < 1:
        raise ProvenanceError(
            f"{label}.check_interval_days debe ser un entero positivo."
        )


def _validate_dataset_contract(dataset: object) -> None:
    if not isinstance(dataset, dict):
        raise ProvenanceError("La procedencia debe incluir dataset como objeto.")
    record = cast(dict[str, object], dataset)
    label = "dataset"
    for field in ("id", "title", "package_id", "package_name", "source_url"):
        _require_non_empty_string(record, field, label)


def _validate_license_contract(license_info: object, label: str) -> None:
    if not isinstance(license_info, dict):
        raise ProvenanceError(f"{label}.license debe ser un objeto.")
    record = cast(dict[str, object], license_info)
    _require_non_empty_string(record, "status", f"{label}.license")
    _require_non_empty_string(record, "source", f"{label}.license")
    attribution = record.get("attribution")
    if not isinstance(attribution, str):
        raise ProvenanceError(f"{label}.license.attribution debe ser una cadena.")


def _validate_permissions_contract(permissions: object, label: str) -> None:
    if not isinstance(permissions, dict):
        raise ProvenanceError(f"{label}.permissions debe ser un objeto.")
    record = cast(dict[str, object], permissions)
    for field in ("download", "redistribute", "transform"):
        if not isinstance(record.get(field), bool):
            raise ProvenanceError(f"{label}.permissions.{field} debe ser booleano.")


def _validate_capture_contract(capture: object, label: str) -> None:
    if not isinstance(capture, dict):
        raise ProvenanceError(f"{label}.capture debe ser un objeto.")
    record = cast(dict[str, object], capture)
    for field in LOCAL_CAPTURE_FIELDS:
        if field not in record:
            raise ProvenanceError(f"{label}.capture.{field} es obligatorio.")
    _require_non_empty_string(record, "file", f"{label}.capture")
    size_value = record.get("bytes")
    if (
        not isinstance(size_value, int)
        or isinstance(size_value, bool)
        or size_value <= 0
    ):
        raise ProvenanceError(f"{label}.capture.bytes debe ser un entero positivo.")
    sha_value = record.get("sha256")
    if not isinstance(sha_value, str) or not SHA256_HEX.fullmatch(sha_value):
        raise ProvenanceError(
            f"{label}.capture.sha256 debe ser hexadecimal de 64 caracteres."
        )
    content_type = record.get("content_type")
    if content_type is not None and not isinstance(content_type, str):
        raise ProvenanceError(
            f"{label}.capture.content_type debe ser una cadena o null."
        )
    _require_non_empty_string(record, "format_detected", f"{label}.capture")
    _validate_timestamp(record.get("captured_at"), f"{label}.capture.captured_at")
    _require_non_empty_string(record, "collection_pipeline_version", f"{label}.capture")
    validation = record.get("validation")
    if not isinstance(validation, dict):
        raise ProvenanceError(f"{label}.capture.validation debe ser un objeto.")
    validation_record = cast(dict[str, object], validation)
    if validation_record.get("status") != "passed":
        raise ProvenanceError(f"{label}.capture.validation.status debe ser 'passed'.")
    if validation_record.get("integrity_verified") is not True:
        raise ProvenanceError(
            f"{label}.capture.validation.integrity_verified debe ser true."
        )
    if validation_record.get("scope") != "collector_structural":
        raise ProvenanceError(
            f"{label}.capture.validation.scope debe ser 'collector_structural'."
        )


def _validate_resource_contract(resource: object, label: str) -> None:
    if not isinstance(resource, dict):
        raise ProvenanceError(f"{label} debe ser un objeto.")
    record = cast(dict[str, object], resource)
    for field in (
        "resource_id",
        "ckan_resource_id",
        "name",
        "url",
        "format",
        "integration_mode",
    ):
        _require_non_empty_string(record, field, label)
    mode = cast(str, record.get("integration_mode"))
    if mode == "local_derivative":
        raise ProvenanceError(
            f"{label}.integration_mode 'local_derivative' no está soportado."
        )
    if mode not in {"local_copy", "external_reference"}:
        raise ProvenanceError(
            f"{label}.integration_mode debe ser 'local_copy' o 'external_reference'."
        )
    if record.get("metadata_publication_allowed") is not True:
        raise ProvenanceError(f"{label}.metadata_publication_allowed debe ser true.")
    _validate_license_contract(record.get("license"), label)
    attribution = record.get("attribution")
    if not isinstance(attribution, str):
        raise ProvenanceError(f"{label}.attribution debe ser una cadena.")
    _validate_permissions_contract(record.get("permissions"), label)

    status = record.get("status")
    expected_status = "captured" if mode == "local_copy" else "external_reference"
    if status != expected_status:
        raise ProvenanceError(
            f"{label}.status debe ser '{expected_status}' para "
            f"integration_mode='{mode}'."
        )
    source_modified_at = record.get("source_modified_at")
    if source_modified_at is not None and not isinstance(source_modified_at, str):
        raise ProvenanceError(f"{label}.source_modified_at debe ser una cadena o null.")
    if mode == "local_copy":
        license_record = cast(dict[str, object], record.get("license"))
        if license_record.get("status") not in LOCAL_LICENSE_STATUSES:
            raise ProvenanceError(
                f"{label}.license.status debe ser una licencia verificada para "
                "integration_mode='local_copy'."
            )
        if license_record.get("exclusion") is not None:
            raise ProvenanceError(
                f"{label}.license.exclusion debe ser null para "
                "integration_mode='local_copy'."
            )
        _validate_capture_contract(record.get("capture"), label)
    elif record.get("capture") is not None:
        raise ProvenanceError(
            f"{label}.capture debe ser null para integration_mode='external_reference'."
        )
    transformations = record.get("transformations")
    if not isinstance(transformations, list) or transformations:
        raise ProvenanceError(
            f"{label}.transformations debe ser una lista vacía en el esquema 1.0."
        )
    if record.get("published_at") is not None:
        raise ProvenanceError(f"{label}.published_at debe ser null.")


def validate_provenance(payload: object) -> None:
    """Valida el contrato JSON 1.0 de un documento de procedencia."""
    if not isinstance(payload, dict):
        raise ProvenanceError("La procedencia debe ser un objeto JSON.")
    record = cast(dict[str, object], payload)
    if record.get("schema_version") != SCHEMA_VERSION:
        raise ProvenanceError(f"schema_version debe ser '{SCHEMA_VERSION}'.")
    _validate_timestamp(record.get("generated_at"), "generated_at")
    _require_non_empty_string(record, "pipeline_version", "raíz")
    _validate_source_contract(record.get("source"))
    _validate_dataset_contract(record.get("dataset"))
    resources = record.get("resources")
    if not isinstance(resources, list) or not resources:
        raise ProvenanceError("resources debe contener al menos un recurso.")
    previous_resource_id: str | None = None
    for index, item in enumerate(resources):
        label = f"resources[{index}]"
        _validate_resource_contract(item, label)
        resource_record = cast(dict[str, object], item)
        resource_id = cast(str, resource_record.get("resource_id"))
        if previous_resource_id is not None and resource_id <= previous_resource_id:
            raise ProvenanceError(
                "resources debe estar ordenado por resource_id sin duplicados."
            )
        previous_resource_id = resource_id


def _canonical_for_comparison(document: dict[str, object]) -> str:
    comparable = dict(document)
    comparable.pop("generated_at", None)
    return json.dumps(
        comparable,
        ensure_ascii=True,
        sort_keys=True,
        separators=(",", ":"),
    )


def _existing_output_matches(path: Path, payload: dict[str, object]) -> bool:
    if not path.exists():
        return False
    if not path.is_file():
        raise ProvenanceError(f"El destino {path} existe y no es un fichero.")
    try:
        raw = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return False
    except OSError as exc:
        raise ProvenanceError(
            f"No se pudo leer la salida existente {path}: {exc}"
        ) from exc
    try:
        existing: object = json.loads(raw)
    except (ValueError, RecursionError):
        return False
    if not isinstance(existing, dict):
        return False
    existing_record = cast(dict[str, object], existing)
    if "generated_at" not in existing_record:
        return False
    try:
        validate_provenance(existing_record)
    except ProvenanceError:
        return False
    return _canonical_for_comparison(existing_record) == _canonical_for_comparison(
        payload
    )


def _serialize_payload(payload: dict[str, object], target: Path) -> str:
    try:
        serialized = (
            json.dumps(payload, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
        )
        serialized.encode("utf-8")
    except (TypeError, ValueError, UnicodeError) as exc:
        raise ProvenanceError(
            f"La procedencia {target} no se puede serializar como JSON UTF-8: {exc}"
        ) from exc
    return serialized


def _write_atomic_json(path: Path, serialized: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temp_name = tempfile.mkstemp(prefix=".provenance-", dir=path.parent)
    temp_path = Path(temp_name)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(serialized)
        os.replace(temp_path, path)
    except BaseException as exc:
        try:
            temp_path.unlink(missing_ok=True)
        except OSError as cleanup_exc:
            exc.add_note(
                f"No se pudo eliminar el temporal {temp_path.name}: {cleanup_exc}"
            )
        raise


def generate_provenance(
    registry: dict[str, object],
    manifest_path: Path,
    output_dir: Path,
    *,
    clock: Callable[[], datetime] | None = None,
) -> ProvenanceSummary:
    """Valida el registro y el manifiesto y genera la procedencia por dataset.

    Primero valida y construye todos los documentos en memoria, verificando la
    integridad de cada captura. Solo después crea directorios y escribe de
    forma atómica los ficheros cuyo contenido semántico ha cambiado.
    """
    try:
        validate_registry(registry)
    except (RegistryValidationError, ValueError) as exc:
        raise ProvenanceError(f"Registro no válido: {exc}") from exc

    manifest_pipeline_version, manifest_entries = _load_manifest(manifest_path)
    manifest_dir = manifest_path.parent
    now = clock or (lambda: datetime.now(UTC))
    generated_at = _format_timestamp(now())

    built: list[tuple[Path, dict[str, object], str]] = []
    sources = cast(list[object], registry.get("sources"))
    for source_item in sources:
        source = cast(dict[str, object], source_item)
        source_id = _validate_safe_id(source.get("id"), "fuente")
        datasets = cast(list[object], source.get("datasets"))
        for dataset_item in datasets:
            dataset = cast(dict[str, object], dataset_item)
            dataset_id = _validate_safe_id(dataset.get("id"), "dataset")
            payload = _build_dataset_payload(
                registry,
                source,
                dataset,
                source_id=source_id,
                dataset_id=dataset_id,
                manifest_entries=manifest_entries,
                manifest_pipeline_version=manifest_pipeline_version,
                manifest_dir=manifest_dir,
                generated_at=generated_at,
            )
            target = output_dir / source_id / f"{dataset_id}.json"
            serialized = _serialize_payload(payload, target)
            built.append((target, payload, serialized))

    written: list[Path] = []
    unchanged: list[Path] = []
    for target, payload, serialized in built:
        try:
            if _existing_output_matches(target, payload):
                unchanged.append(target)
                continue
            _write_atomic_json(target, serialized)
            written.append(target)
        except OSError as exc:
            raise ProvenanceError(
                f"No se pudo escribir la procedencia {target}: {exc}"
            ) from exc
    return ProvenanceSummary(
        output_dir=output_dir,
        written=tuple(written),
        unchanged=tuple(unchanged),
    )


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="qurtuba-provenance",
        description=(
            "Genera metadatos de procedencia por dataset a partir del registro "
            "curado y del manifiesto del recolector."
        ),
    )
    parser.add_argument(
        "--registry",
        type=Path,
        default=DEFAULT_REGISTRY,
        help="Ruta al registro curado de fuentes.",
    )
    parser.add_argument(
        "--manifest",
        type=Path,
        default=DEFAULT_MANIFEST,
        help="Ruta al manifiesto del recolector (por defecto "
        "out/collector/manifest.json).",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help="Directorio de salida de procedencia (por defecto out/provenance).",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        registry = load_registry(args.registry)
    except (
        RegistryValidationError,
        ValueError,
        OSError,
        UnicodeDecodeError,
        RecursionError,
    ) as exc:
        print(
            f"Error: no se pudo cargar el registro: {exc}",
            file=sys.stderr,
        )
        return 1
    try:
        summary = generate_provenance(registry, args.manifest, args.output_dir)
    except ProvenanceError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    print(
        "Procedencia: "
        f"{len(summary.written)} escritos, "
        f"{len(summary.unchanged)} sin cambios."
    )
    for path in summary.written:
        print(f"ESCRITO {path}")
    for path in summary.unchanged:
        print(f"SIN CAMBIOS {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
