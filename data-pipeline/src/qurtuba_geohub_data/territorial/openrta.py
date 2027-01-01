"""Captura y publicación de la oferta turística de OPEN RTA en el catálogo.

``run_openrta_capture`` descarga la consulta municipal de la API y la guarda sin
modificar, fuera de Git, con su procedencia. ``run_openrta_publication`` valida esa
captura, corrige solo el separador decimal ausente, descarta lo que queda fuera del
término, reproyecta de EPSG:25830 a EPSG:4326 y publica un GeoJSON por categoría.
Toda la validación y la conversión se hacen en memoria antes de escribir: ante
cualquier fallo no cambian ni los datos publicados ni el índice, y si falla una
escritura se restauran los ficheros ya sustituidos. Una categoría pequeña sin
registros se retira del dataset.

En la captura, una respuesta completa que no es JSON válido se descarga de nuevo.

La respuesta de la API es un dato no confiable. Los mensajes y el informe citan
solo códigos de inscripción e identificadores, nunca nombres ni direcciones.
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
import tempfile
import time
import urllib.error
import urllib.request
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlencode, urlparse

import geopandas as gpd
from pyproj import Transformer
from shapely.geometry import Point, shape
from shapely.geometry.base import BaseGeometry
from shapely.ops import unary_union

from ..collector import (
    CollectorError,
    _download_with_retries,
    _TimeBudgetExceededError,
)
from .cdau import _replace_or_append
from .extract import pipeline_version
from .publish import (
    LICENSE_ID,
    LICENSE_NAME,
    PublishError,
    _atomic_write_bytes,
    _bounds,
    _index_bytes,
    _read_json,
    _reject_constant,
    _require,
)

OPENRTA_PREFIX = "openrta-"
SOURCE_EPSG = 25830
SOURCE_CRS = "EPSG:25830"
TARGET_CRS = "EPSG:4326"
VERIFIED_STATUS = "verified"
DECIMALS = 7
ROUNDTRIP_TOLERANCE_M = 0.1
MUNICIPALITY_CODE = "14021"
CORRECTED_FIELD = "coordenada_corregida"
EMPTY_VALUES = (None, "", "-")
# Cifras enteras de una coordenada UTM del término: este (x) y norte (y).
INTEGER_DIGITS = {"coord_x": 6, "coord_y": 7}
NUMBER = re.compile(r"[0-9]+(?:[.,][0-9]+)?")
# Lo que se admite citar en un mensaje como código de inscripción.
REGISTRATION_CODE = re.compile(r"[A-Za-z0-9/._-]{1,40}")
# Tipo de contenido que se admite citar en un mensaje: lo decide el servidor.
MEDIA_TYPE = re.compile(r"[a-z0-9.+_-]{1,60}/[a-z0-9.+_-]{1,60}")
# Tipos declarables en la lista curada; ``null`` se admite siempre.
FIELD_TYPES: dict[str, Callable[[Any], bool]] = {
    "string": lambda v: type(v) is str,
    "integer": lambda v: type(v) is int,
    "number": lambda v: type(v) in (int, float),
    "list": lambda v: type(v) is list and all(type(i) is str for i in v),
}

RAW_NAME = "openrta-cordoba.json"
CAPTURE_NAME = "captura.json"
REPORT_NAME = "informe.json"
MAX_BYTES = 40 * 1024 * 1024
TIMEOUT_SECONDS = 60.0
MAX_ATTEMPTS = 3
RETRY_BACKOFF_SECONDS = 2.0
MAX_TOTAL_SECONDS = 300.0

# Motivos de descarte.
NO_COORDINATES = "sin_coordenadas"
MALFORMED = "mal_formada"
OUTSIDE = "exterior"
UNKNOWN_TYPE = "tipo_desconocido"
REASONS = (NO_COORDINATES, MALFORMED, OUTSIDE, UNKNOWN_TYPE)


@dataclass
class CaptureConfig:
    catalog: Path
    out_dir: Path
    known_update: str | None = None


@dataclass
class OpenRtaConfig:
    capture_dir: Path
    catalog: Path
    public_dir: Path
    territory: Path
    accept_drop: bool = False
    accept_older: bool = False

    @property
    def index_path(self) -> Path:
        return self.public_dir / "index.json"


@dataclass
class OpenRtaLayer:
    resource: dict[str, Any]
    relative_path: str
    content: bytes


@dataclass
class OpenRtaResult:
    layers: list[OpenRtaLayer] = field(default_factory=list)
    index: dict[str, Any] = field(default_factory=dict)
    report: dict[str, Any] = field(default_factory=dict)

    @property
    def total_bytes(self) -> int:
        return sum(len(layer.content) for layer in self.layers)


def _validate_catalog(catalog: dict[str, Any]) -> None:
    keys = (
        "fuente",
        "consulta",
        "tema",
        "dataset",
        "categorias",
        "campos",
        "campos_contacto",
        "umbrales",
    )
    for key in keys:
        _require(key in catalog, f"catalogo.json: falta la clave «{key}».")
    source = catalog["fuente"]
    license_info = source.get("licencia", {})
    _require(
        license_info.get("estado") == VERIFIED_STATUS,
        f"La licencia de la lista curada es «{license_info.get('estado')}»; "
        f"se exige «{VERIFIED_STATUS}».",
    )
    _require(
        license_info.get("id") == LICENSE_ID and bool(license_info.get("url")),
        f"La licencia de la lista curada debe ser {LICENSE_ID} con URL.",
    )
    for key in ("productor", "ambito", "fuente_url", "api_url", "atribucion"):
        _require(bool(source.get(key)), f"catalogo.json: falta fuente.{key}.")
    dataset_id = str(catalog["dataset"].get("id", ""))
    _require(
        dataset_id.startswith(OPENRTA_PREFIX),
        f"catalogo.json: el dataset «{dataset_id}» no tiene el prefijo "
        f"{OPENRTA_PREFIX}.",
    )
    _require(
        catalog["dataset"].get("temas") == [catalog["tema"].get("id")],
        "catalogo.json: el dataset debe usar el tema declarado.",
    )
    _require(
        isinstance(catalog["campos"], dict)
        and all(t in FIELD_TYPES for t in catalog["campos"].values()),
        "catalogo.json: «campos» debe declarar el tipo de cada campo "
        f"({', '.join(FIELD_TYPES)}).",
    )
    ids = [str(c.get("id", "")) for c in catalog["categorias"]]
    _require(
        bool(ids)
        and len(ids) == len(set(ids))
        and all(re.fullmatch(r"[a-z0-9-]+", i) for i in ids),
        "catalogo.json: categorías vacías, repetidas o con id no válido.",
    )
    types = [t for c in catalog["categorias"] for t in c["tipos"]]
    _require(
        len(types) == len(set(types)),
        "catalogo.json: un tipo aparece en varias categorías.",
    )


def search_url(catalog: dict[str, Any]) -> str:
    query = catalog["consulta"]
    params = {
        "id": "-",
        "object_type": "-",
        "category": "-",
        "group": "-",
        "modality": "-",
        "province": query["provincia"],
        "municipality": query["municipio"],
        "order_by": "id",
        "mode": "ASC",
        "size": query["size"],
    }
    return f"{catalog['fuente']['api_url'].rstrip('/')}/search?{urlencode(params)}"


# --------------------------------------------------------------------------- #
# Captura
# --------------------------------------------------------------------------- #


class _SameHostRedirect(urllib.request.HTTPRedirectHandler):
    """Solo sigue redirecciones HTTPS al mismo host."""

    def redirect_request(
        self,
        req: urllib.request.Request,
        fp: Any,
        code: int,
        msg: str,
        headers: Any,
        newurl: str,
    ) -> urllib.request.Request | None:
        target = urlparse(newurl)
        if target.scheme != "https" or target.netloc != urlparse(req.full_url).netloc:
            raise PublishError(
                f"Redirección no permitida hacia {target.scheme}://{target.netloc}."
            )
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _default_opener() -> Callable[..., Any]:
    return urllib.request.build_opener(_SameHostRedirect()).open


class _InvalidJsonError(PublishError):
    """La respuesta no es UTF-8 o JSON válido."""


def _parse_json(content: bytes, what: str) -> Any:
    try:
        return json.loads(content.decode("utf-8"), parse_constant=_reject_constant)
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise _InvalidJsonError(
            f"{what} no es JSON válido (¿respuesta truncada o HTML?): "
            f"{type(exc).__name__}."
        ) from exc


def _safe_media_type(value: str | None) -> str:
    if value is None:
        return "no declarado"
    return value if MEDIA_TYPE.fullmatch(value) else "no reconocido"


def _check_search(data: Any) -> list[dict[str, Any]]:
    _require(
        isinstance(data, dict)
        and isinstance(data.get("results"), list)
        and isinstance(data.get("hits"), int)
        and isinstance(data.get("total_hits"), int),
        "La respuesta de búsqueda no tiene la estructura esperada "
        "(hits, total_hits y results).",
    )
    results: list[dict[str, Any]] = data["results"]
    _require(
        data["hits"] == data["total_hits"] == len(results),
        f"Respuesta incompleta: hits={data['hits']}, "
        f"total_hits={data['total_hits']}, resultados={len(results)}.",
    )
    _require(bool(results), "La consulta no devuelve ningún registro.")
    _require(
        all(isinstance(r, dict) for r in results),
        "La respuesta contiene resultados que no son objetos.",
    )
    return results


def _parse_last_update(data: Any) -> datetime:
    try:
        moment = datetime.fromisoformat(data["date"])
    except (KeyError, TypeError, ValueError) as exc:
        raise PublishError("lastUpdateData no contiene una fecha ISO válida.") from exc
    _require(moment.tzinfo is not None, "lastUpdateData no indica zona horaria.")
    return moment.astimezone(UTC)


def run_openrta_capture(
    config: CaptureConfig,
    *,
    opener: Callable[..., Any] | None = None,
    now: Callable[[], datetime] | None = None,
    sleep: Callable[[float], None] = time.sleep,
) -> dict[str, Any]:
    """Descarga la consulta municipal y guarda la respuesta sin modificar.

    Si ``lastUpdateData`` coincide con ``config.known_update`` no descarga los
    registros ni escribe la captura y devuelve ``sin_cambios``.
    """
    catalog = _read_json(config.catalog, "la lista curada de OPEN RTA")
    _validate_catalog(catalog)
    api = catalog["fuente"]["api_url"].rstrip("/")
    _require(urlparse(api).scheme == "https", "fuente.api_url debe ser HTTPS.")
    known = (
        _parse_last_update({"date": config.known_update})
        if config.known_update
        else None
    )
    url = search_url(catalog)
    update_url = f"{api}/search/lastUpdateData"
    open_url = opener or _default_opener()
    deadline = time.monotonic() + MAX_TOTAL_SECONDS
    config.out_dir.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(dir=config.out_dir, prefix=".captura-") as tmp:

        def fetch(target: str, what: str) -> tuple[bytes, Any]:
            """Contenido y JSON; repite la descarga si la respuesta no es válida."""
            attempt = 0
            while True:
                attempt += 1
                try:
                    downloaded = _download_with_retries(
                        target,
                        Path(tmp),
                        max_bytes=MAX_BYTES,
                        timeout_seconds=TIMEOUT_SECONDS,
                        max_attempts=MAX_ATTEMPTS,
                        retry_backoff_seconds=RETRY_BACKOFF_SECONDS,
                        deadline=deadline,
                        monotonic=time.monotonic,
                        sleep=sleep,
                        opener=open_url,
                    )
                except (CollectorError, _TimeBudgetExceededError) as exc:
                    raise PublishError(str(exc)) from exc
                content = downloaded.path.read_bytes()
                try:
                    return content, _parse_json(content, what)
                except _InvalidJsonError as exc:
                    # Nunca el contenido: hay datos personales y el log es público.
                    detail = (
                        f"intento {attempt} de {MAX_ATTEMPTS}, {len(content)} bytes, "
                        f"tipo de contenido "
                        f"{_safe_media_type(downloaded.content_type)}"
                    )
                    print(f"{what}: respuesta no válida, {detail}.", file=sys.stderr)
                    wait = RETRY_BACKOFF_SECONDS * (2 ** (attempt - 1))
                    if attempt >= MAX_ATTEMPTS or wait >= deadline - time.monotonic():
                        raise PublishError(f"{exc} Último {detail}.") from exc
                    sleep(wait)

        _, before = fetch(update_url, "lastUpdateData")
        if _parse_last_update(before) == known:
            return {"sin_cambios": True, "lastUpdateData": before["date"]}
        content, search = fetch(url, "La respuesta de búsqueda")
        consulted = (now or (lambda: datetime.now(UTC)))()
        results = _check_search(search)
        _, after = fetch(update_url, "lastUpdateData")
        _require(
            before == after,
            "lastUpdateData cambió durante la captura; vuelva a ejecutarla.",
        )

    capture = {
        "url": url,
        "consultado": consulted.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "lastUpdateData": before["date"],
        "registros": len(results),
        "bytes": len(content),
        "sha256": hashlib.sha256(content).hexdigest(),
    }
    _atomic_write_bytes(config.out_dir / RAW_NAME, content)
    _atomic_write_bytes(
        config.out_dir / CAPTURE_NAME,
        (json.dumps(capture, ensure_ascii=False, indent=2) + "\n").encode("utf-8"),
    )
    return capture


# --------------------------------------------------------------------------- #
# Publicación
# --------------------------------------------------------------------------- #


def _read_capture(capture_dir: Path) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    capture = _read_json(capture_dir / CAPTURE_NAME, "la captura")
    for key in ("url", "consultado", "lastUpdateData", "bytes", "sha256"):
        _require(key in capture, f"{CAPTURE_NAME}: falta «{key}».")
    try:
        content = (capture_dir / RAW_NAME).read_bytes()
    except OSError as exc:
        raise PublishError(f"No se puede leer la captura {RAW_NAME}: {exc}") from exc
    _require(
        len(content) == capture["bytes"]
        and hashlib.sha256(content).hexdigest() == capture["sha256"],
        f"{RAW_NAME} no coincide con el SHA-256 de {CAPTURE_NAME}; repita la captura.",
    )
    return capture, _check_search(_parse_json(content, RAW_NAME))


def _read_territory(path: Path) -> BaseGeometry:
    """Término municipal de Córdoba en EPSG:25830."""
    data = _read_json(path, "el término municipal")
    parts = [
        shape(f["geometry"])
        for f in data.get("features", [])
        if str(f.get("properties", {}).get("cod_mun")) == MUNICIPALITY_CODE
    ]
    _require(bool(parts), f"{path.name}: no hay entidad cod_mun={MUNICIPALITY_CODE}.")
    series = gpd.GeoSeries([unary_union(parts)], crs=TARGET_CRS).to_crs(SOURCE_CRS)
    territory: BaseGeometry = series.iloc[0]
    _require(
        territory.is_valid and not territory.is_empty, "Término municipal no válido."
    )
    return territory


def parse_coordinate(value: Any, name: str) -> tuple[float | None, bool]:
    """``(número, corregido)``; ``(None, False)`` si está mal formado.

    Coma o punto como único separador. A un valor de solo cifras más largo que la
    parte entera esperada le falta el separador: se inserta tras la sexta cifra
    (este) o la séptima (norte).
    """
    if isinstance(value, bool) or not isinstance(value, (str, int, float)):
        return None, False
    text = str(value)
    if not NUMBER.fullmatch(text):
        return None, False
    digits = INTEGER_DIGITS[name]
    if text.isdigit() and len(text) > digits:
        return float(f"{text[:digits]}.{text[digits:]}"), True
    return float(text.replace(",", ".")), False


def _label(record: dict[str, Any]) -> str:
    code = record.get("registration_code")
    if isinstance(code, str) and code != "-" and REGISTRATION_CODE.fullmatch(code):
        return code
    return f"id={record.get('id')}"


def _coordinates_present(record: dict[str, Any]) -> int:
    return sum(record.get(n) not in EMPTY_VALUES for n in INTEGER_DIGITS)


def _check_records(
    catalog: dict[str, Any], records: list[dict[str, Any]], known: set[int]
) -> None:
    ids = [r.get("id") for r in records]
    _require(
        all(type(i) is int for i in ids), "Hay registros sin «id» entero en la captura."
    )
    _require(len(ids) == len(set(ids)), "Hay «id» duplicados en la captura.")
    _require(
        all(type(r.get("object_type_id")) is int for r in records),
        "Hay registros sin «object_type_id» entero.",
    )
    expected = set(catalog["campos"])
    for record in records:
        # Con una sola coordenada no se publica: cuenta como mal formada.
        if _coordinates_present(record) < 2:
            continue
        _require(
            str(record.get("srid")) == str(SOURCE_EPSG),
            f"{_label(record)}: srid distinto de {SOURCE_EPSG}.",
        )
        for name in catalog["campos_contacto"]:
            _require(
                record.get(name) in EMPTY_VALUES,
                f"{_label(record)}: el campo de contacto «{name}» tiene valor; "
                "requiere una decisión del mantenedor.",
            )
        if record["object_type_id"] in known:
            new = sorted(set(record) - expected)
            missing = sorted(expected - set(record))
            _require(
                not new and not missing,
                f"{_label(record)}: la estructura de la API ha cambiado "
                f"(campos nuevos: {new}; ausentes: {missing}).",
            )
            for name, kind in catalog["campos"].items():
                value = record[name]
                _require(
                    value is None or FIELD_TYPES[kind](value),
                    f"{_label(record)}: el campo «{name}» ya no es de tipo {kind}.",
                )


def _discard(
    record: dict[str, Any],
    category: str | None,
    reason: str,
    counts: dict[str, int],
    discarded: list[dict[str, Any]],
) -> None:
    counts[reason] += 1
    discarded.append(
        {"codigo": _label(record), "categoria": category, "motivo": reason}
    )


def convert_records(
    catalog: dict[str, Any],
    records: list[dict[str, Any]],
    territory: BaseGeometry,
) -> tuple[dict[str, list[tuple[Point, dict[str, Any]]]], dict[str, Any]]:
    """Entidades WGS84 por categoría e informe de correcciones y descartes."""
    category_of = {t: c["id"] for c in catalog["categorias"] for t in c["tipos"]}
    _check_records(catalog, records, set(category_of))
    to_wgs84 = Transformer.from_crs(SOURCE_CRS, TARGET_CRS, always_xy=True)
    to_utm = Transformer.from_crs(TARGET_CRS, SOURCE_CRS, always_xy=True)
    features: dict[str, list[tuple[Point, dict[str, Any]]]] = {
        c["id"]: [] for c in catalog["categorias"]
    }
    types: dict[int, dict[str, Any]] = {}
    corrected: list[dict[str, Any]] = []
    discarded: list[dict[str, Any]] = []
    located = 0
    max_deviation = 0.0

    for record in sorted(records, key=lambda r: r["id"]):
        type_id = record["object_type_id"]
        category = category_of.get(type_id)
        counts = types.setdefault(
            type_id,
            {"recibidos": 0, "publicados": 0, "corregidos": 0}
            | dict.fromkeys(REASONS, 0),
        )
        counts["recibidos"] += 1

        if not _coordinates_present(record):
            counts[NO_COORDINATES] += 1
            continue
        if category is None:
            _discard(record, None, UNKNOWN_TYPE, counts, discarded)
            continue
        located += 1
        x, fixed_x = parse_coordinate(record["coord_x"], "coord_x")
        y, fixed_y = parse_coordinate(record["coord_y"], "coord_y")
        fixed = fixed_x or fixed_y
        if x is None or y is None:
            _discard(record, category, MALFORMED, counts, discarded)
            continue
        if not territory.covers(Point(x, y)):
            # Una corrección que no cae en el término no se acepta.
            reason = MALFORMED if fixed else OUTSIDE
            _discard(record, category, reason, counts, discarded)
            continue

        lon, lat = (round(v, DECIMALS) for v in to_wgs84.transform(x, y))
        back_x, back_y = to_utm.transform(lon, lat)
        deviation = Point(back_x, back_y).distance(Point(x, y))
        _require(
            deviation <= ROUNDTRIP_TOLERANCE_M,
            f"{_label(record)}: la ida y vuelta de CRS se desvía {deviation:.3f} m.",
        )
        max_deviation = max(max_deviation, deviation)
        counts["publicados"] += 1
        if fixed:
            counts["corregidos"] += 1
            corrected.append({"codigo": _label(record), "categoria": category})
        features[category].append((Point(lon, lat), record | {CORRECTED_FIELD: fixed}))

    for type_id, counts in types.items():
        total = counts["publicados"] + sum(counts[r] for r in REASONS)
        _require(
            counts["recibidos"] == total,
            f"Tipo {type_id}: recibidos y publicados más descartados no cuadran.",
        )

    anomalous = len(corrected) + sum(
        1 for d in discarded if d["motivo"] in (MALFORMED, OUTSIDE)
    )
    limit = float(catalog["umbrales"]["coordenadas_anomalas_max"])
    _require(
        anomalous <= limit * located,
        f"{anomalous} coordenadas anómalas de {located} registros con coordenadas: "
        f"supera el {limit:.0%}. No se publica.",
    )
    report = {
        "tipos": {str(k): types[k] for k in sorted(types)},
        "corregidos": corrected,
        "descartados": discarded,
        "avisos": [
            f"Tipo desconocido {k} con coordenadas: {v[UNKNOWN_TYPE]} registros "
            "sin publicar."
            for k, v in sorted(types.items())
            if v[UNKNOWN_TYPE]
        ],
        "desviacion_maxima_m": max_deviation,
    }
    return features, report


def _geojson(items: list[tuple[Point, dict[str, Any]]]) -> bytes:
    lines = [
        json.dumps(
            {
                "geometry": {"coordinates": [point.x, point.y], "type": "Point"},
                "properties": properties,
                "type": "Feature",
            },
            ensure_ascii=False,
            sort_keys=True,
            separators=(",", ":"),
            allow_nan=False,
        )
        for point, properties in items
    ]
    text = '{"features":[\n' + ",\n".join(lines) + '\n],"type":"FeatureCollection"}\n'
    return text.encode("utf-8")


def _published(catalog: dict[str, Any], index: dict[str, Any]) -> dict[str, Any] | None:
    """Dataset OPEN RTA ya publicado en el índice, si existe."""
    for dataset in index.get("datasets", []):
        if dataset.get("id") == catalog["dataset"]["id"]:
            found: dict[str, Any] = dataset
            return found
    return None


def _check_drop(
    catalog: dict[str, Any], index: dict[str, Any], counts: dict[str, int]
) -> None:
    """Una categoría de la lista curada sin registros cuenta como cero.

    Las retiradas de la lista curada no se comparan: las quitó una PR.
    """
    thresholds = catalog["umbrales"]
    minimum = int(thresholds["perdida_minimo_entidades"])
    limit = float(thresholds["perdida_max"])
    dataset = _published(catalog, index) or {"recursos": []}
    for resource in dataset["recursos"]:
        previous = int(resource["entidades"])
        current = counts.get(resource["id"])
        if current is None or previous < minimum:
            continue
        _require(
            previous - current <= limit * previous,
            f"«{resource['id']}» pasa de {previous} a {current} entidades: pierde "
            f"más del {limit:.0%}. Revise la captura y, si la caída es correcta, "
            "repita con --accept-drop.",
        )


def _check_not_older(
    catalog: dict[str, Any], index: dict[str, Any], updated: date
) -> None:
    dataset = _published(catalog, index)
    if dataset is None:
        return
    try:
        published = date.fromisoformat(dataset["actualizado"])
    except (KeyError, TypeError, ValueError) as exc:
        raise PublishError(
            "index.json: el dataset publicado no tiene una fecha «actualizado» válida."
        ) from exc
    _require(
        updated >= published,
        f"La captura es del {updated} y los datos publicados, del {published}. "
        "Si es correcto publicar datos anteriores, repita con --accept-older.",
    )


def _write_all(changes: list[tuple[Path, bytes | None]]) -> None:
    """Sustituye o borra (``None``) en orden; si algo falla, restaura lo anterior."""
    done: list[tuple[Path, bytes | None]] = []
    path = changes[0][0]
    try:
        originals = []
        for path, _ in changes:
            originals.append(path.read_bytes() if path.exists() else None)
        for (path, content), original in zip(changes, originals, strict=True):
            _apply_change(path, content)
            done.append((path, original))
    except BaseException as exc:
        failed = []
        for written, original in reversed(done):
            try:
                _apply_change(written, original)
            except OSError:
                failed.append(written.name)
        if not isinstance(exc, OSError):
            raise
        outcome = (
            f"No se han podido restaurar: {', '.join(failed)}."
            if failed
            else "No ha cambiado ningún dato."
        )
        raise PublishError(
            f"No se puede escribir «{path}»: {exc.strerror or type(exc).__name__}. "
            f"{outcome}"
        ) from exc


def _apply_change(path: Path, content: bytes | None) -> None:
    if content is None:
        path.unlink(missing_ok=True)
    else:
        _atomic_write_bytes(path, content)


def merge_index_openrta(
    index: dict[str, Any], theme: dict[str, Any], dataset: dict[str, Any]
) -> dict[str, Any]:
    """Fusiona el tema y el dataset OPEN RTA; el resto del índice no cambia."""
    _require(
        isinstance(index.get("temas"), list)
        and isinstance(index.get("datasets"), list),
        "index.json no tiene la estructura esperada (temas y datasets).",
    )
    merged = dict(index)
    merged["temas"] = _replace_or_append(index["temas"], theme)
    merged["datasets"] = _replace_or_append(index["datasets"], dataset)
    return merged


def run_openrta_publication(config: OpenRtaConfig) -> OpenRtaResult:
    catalog = _read_json(config.catalog, "la lista curada de OPEN RTA")
    _validate_catalog(catalog)
    index = _read_json(config.index_path, "index.json")
    index_crlf = b"\r\n" in config.index_path.read_bytes()
    capture, records = _read_capture(config.capture_dir)
    updated = _parse_last_update({"date": capture["lastUpdateData"]})
    if not config.accept_older:
        _check_not_older(catalog, index, updated.date())
    features, report = convert_records(
        catalog, records, _read_territory(config.territory)
    )
    if not config.accept_drop:
        _check_drop(catalog, index, {k: len(v) for k, v in features.items()})

    retired = [rid for rid, items in features.items() if not items]
    _require(len(retired) < len(features), "Ninguna categoría tiene registros.")
    report["retiradas"] = retired
    report["avisos"] += [
        f"La categoría «{rid}» no tiene registros y se retira del dataset."
        for rid in retired
    ]

    source = catalog["fuente"]
    spec_ds = catalog["dataset"]
    dataset_id = spec_ds["id"]
    version = pipeline_version()
    result = OpenRtaResult(report=report)
    for category in catalog["categorias"]:
        rid = category["id"]
        items = features[rid]
        if not items:
            continue
        content = _geojson(items)
        relative = f"openrta/{dataset_id}/{rid}.geojson"
        counts = [report["tipos"].get(str(t), {}) for t in category["tipos"]]
        total = {
            key: sum(c.get(key, 0) for c in counts)
            for key in ("recibidos", "corregidos", *REASONS)
        }
        types = ", ".join(str(t) for t in category["tipos"])
        transformations = [
            f"Consulta del {capture['consultado'][:10]} a la API de OPEN RTA para el "
            f"municipio de Córdoba; datos actualizados el {updated.date()}.",
            f"Selección por object_type_id {types}: {len(items)} de "
            f"{total['recibidos']} registros. Descartados: {total[NO_COORDINATES]} sin "
            f"coordenadas, {total[MALFORMED]} mal formados y {total[OUTSIDE]} "
            "exteriores al término municipal (DERA, T13_01_TerminoMunicipal).",
            f"Separador decimal restituido en {total['corregidos']} registros, "
            f"marcados con {CORRECTED_FIELD}; coord_x y coord_y conservan el valor "
            "original.",
            "Reproyección de EPSG:25830 (ETRS89 / UTM 30N) a EPSG:4326 (WGS84), con "
            f"{DECIMALS} decimales.",
            "Atributos de la fuente conservados sin cambios. Versión del pipeline: "
            f"qurtuba-geohub-data {version}.",
        ]
        resource = {
            "id": rid,
            "nombre": category["nombre"],
            "descripcion": category["descripcion"],
            "formato": "GeoJSON",
            "archivo": f"data/catalogo/{relative}",
            "url_origen": source["fuente_url"],
            "bytes": len(content),
            "sha256": hashlib.sha256(content).hexdigest(),
            "entidades": len(items),
            "geometria": ["Point"],
            "bbox": _bounds([point for point, _ in items]),
            "transformaciones": transformations,
        }
        result.layers.append(OpenRtaLayer(resource, relative, content))

    dataset = {
        "id": dataset_id,
        "titulo": spec_ds["titulo"],
        "descripcion": spec_ds["descripcion"],
        "temas": list(spec_ds["temas"]),
        "productor": source["productor"],
        "ambito": list(source["ambito"]),
        "actualizado": updated.date().isoformat(),
        "licencia": {
            "id": LICENSE_ID,
            "nombre": LICENSE_NAME,
            "url": source["licencia"]["url"],
        },
        "atribucion": source["atribucion"],
        "fuente_url": source["fuente_url"],
        "formato": "GeoJSON",
        "color": spec_ds["color"],
        "recursos": [layer.resource for layer in result.layers],
    }
    previous = _published(catalog, index) or {"recursos": []}
    known = [c["id"] for c in catalog["categorias"]]
    known += [
        str(r["id"])
        for r in previous["recursos"]
        if re.fullmatch(r"[a-z0-9-]+", str(r["id"]))
    ]
    published = {layer.resource["id"] for layer in result.layers}
    result.index = merge_index_openrta(index, dict(catalog["tema"]), dataset)

    # Escritura: solo tras validar todo. El índice se sustituye el último.
    changes: list[tuple[Path, bytes | None]] = [
        (config.public_dir / layer.relative_path, layer.content)
        for layer in result.layers
    ]
    for rid in dict.fromkeys(known):
        stale = config.public_dir / "openrta" / dataset_id / f"{rid}.geojson"
        if rid not in published and stale.exists():
            changes.append((stale, None))
    changes.append(
        (
            config.capture_dir / REPORT_NAME,
            (json.dumps(report, ensure_ascii=False, indent=2) + "\n").encode("utf-8"),
        )
    )
    changes.append((config.index_path, _index_bytes(result.index, index_crlf)))
    _write_all(changes)
    return result
