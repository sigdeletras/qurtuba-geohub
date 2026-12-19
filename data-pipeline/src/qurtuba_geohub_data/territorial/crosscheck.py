"""Comprobación cruzada entre la selección espacial y los atributos.

Informa de las discrepancias; nunca descarta entidades. No usa el campo
``provincia`` ni compara por subcadena.
"""

from __future__ import annotations

import unicodedata
from typing import Any

from .clip import format_id

CORDOBA_CODE = "14021"
CORDOBA_NAME = "cordoba"
CODE_FIELDS = ("cod_mun", "codigo_ine", "codine_1", "codine_2")
NAME_FIELDS = ("municipio", "municipios", "munic_1", "munic_2")
LIST_FIELDS = ("municipios",)
# ``nombre`` identifica un municipio solo en la capa de términos municipales.
NAME_FIELD_BY_LAYER = {"T13_01_TerminoMunicipal": "nombre"}


def normalize_text(value: str) -> str:
    """Minúsculas, sin tildes y con espacios colapsados."""
    decomposed = unicodedata.normalize("NFKD", value)
    stripped = "".join(c for c in decomposed if not unicodedata.combining(c))
    return " ".join(stripped.casefold().split())


def detect_fields(columns: list[str], layer: str) -> tuple[list[str], list[str]]:
    """Campos de código y de nombre de municipio presentes en la capa."""
    lower = {c.lower(): c for c in columns}
    code_fields = [lower[f] for f in CODE_FIELDS if f in lower]
    names = list(NAME_FIELDS)
    extra = NAME_FIELD_BY_LAYER.get(layer)
    if extra:
        names.append(extra)
    name_fields = [lower[f] for f in names if f in lower]
    return code_fields, name_fields


def _code_text(value: Any) -> str | None:
    if value is None:
        return None
    if isinstance(value, float):
        if value != value:
            return None
        if value.is_integer():
            return str(int(value))
    text = str(value).strip()
    return text or None


def classify_row(
    row: dict[str, Any], code_fields: list[str], name_fields: list[str]
) -> tuple[bool, bool]:
    """Indica si la fila declara Córdoba y si declara algún otro municipio.

    Cada campo de código o de nombre de un solo valor que no sea Córdoba cuenta
    como «otro municipio» (una línea de límite declara los dos municipios que
    separa). Un campo en forma de lista (``municipios``) cuenta como «otro» si
    no incluye a Córdoba entre sus elementos.
    """
    cordoba = False
    other = False
    for f in code_fields:
        code = _code_text(row.get(f))
        if code is None:
            continue
        if code == CORDOBA_CODE:
            cordoba = True
        else:
            other = True
    for f in name_fields:
        raw = row.get(f)
        if raw is None or (isinstance(raw, float) and raw != raw):
            continue
        text = str(raw)
        is_list = f.lower() in LIST_FIELDS
        items = [normalize_text(i) for i in (text.split(",") if is_list else [text])]
        items = [i for i in items if i]
        if not items:
            continue
        has_cordoba = CORDOBA_NAME in items
        cordoba = cordoba or has_cordoba
        if is_list:
            other = other or not has_cordoba
        elif not has_cordoba:
            other = True
    return cordoba, other


def crosscheck(
    attributes: Any,
    layer: str,
    intersecting_fids: set[Any],
    dropped_sliver_fids: set[Any],
    id_column: str | None = None,
) -> dict[str, Any]:
    """Compara atributos de municipio con la selección espacial.

    ``attributes`` es un ``DataFrame`` con índice FID de **toda** la capa y, al
    menos, las columnas de municipio. Informa de entidades con atributo de
    Córdoba que no intersectan y de entidades que intersectan declarando otro
    municipio.
    """
    columns = [str(c) for c in attributes.columns]
    code_fields, name_fields = detect_fields(columns, layer)
    if not code_fields and not name_fields:
        return {
            "estado": "sin_campos",
            "campos_codigo": [],
            "campos_nombre": [],
        }
    fields = code_fields + name_fields
    ids = list(attributes[id_column]) if id_column and id_column in columns else None
    not_intersecting: list[str] = []
    other_municipality: list[str] = []
    other_dropped = 0
    sub = attributes[fields]
    records = sub.to_dict("records")
    for pos, (fid, row) in enumerate(zip(sub.index, records, strict=True)):
        declares_cordoba, declares_other = classify_row(row, code_fields, name_fields)
        label = format_id(ids[pos] if ids is not None else None, fid)
        if declares_cordoba and fid not in intersecting_fids:
            not_intersecting.append(label)
        if declares_other and fid in intersecting_fids:
            other_municipality.append(label)
            if fid in dropped_sliver_fids:
                other_dropped += 1
    has_discrepancy = bool(not_intersecting or other_municipality)
    return {
        "estado": "con_discrepancia" if has_discrepancy else "sin_discrepancia",
        "campos_codigo": code_fields,
        "campos_nombre": name_fields,
        "n_atributo_cordoba_no_intersecta": len(not_intersecting),
        "ids_atributo_cordoba_no_intersecta": not_intersecting,
        "n_intersecta_otro_municipio": len(other_municipality),
        "ids_intersecta_otro_municipio": other_municipality,
        "n_otro_municipio_descartadas_por_astilla": other_dropped,
    }
