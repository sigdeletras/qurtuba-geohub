"""Cálculo de referencia del enriquecimiento del LOD1 con portales y barrios.

Herramienta de verificación independiente (NO es código de producción): calcula,
con geopandas, la misma unión que el módulo ``src/lod1-enrichment.ts`` del visor,
a partir de los ficheros publicados, para contrastar el resultado edificio a edificio.
Reglas de ``docs/specs/enriquecimiento-lod1-portales.md``:

- clave exacta ``portalpk.refcatparc`` = ``lod1.building_id``;
- barrio del portal por cruce espacial con los barrios DERA (``intersects``); si un
  punto cae en varios polígonos (borde compartido), el de menor ``id``;
- barrio y distrito del edificio: el más frecuente entre sus portales (empate: orden
  alfabético por código Unicode); ``barrio_multiple`` si hay más de uno;
- ``direccion_resumen``: por vía (``nom_tip_vi`` + ``nom_via``), rango de
  ``num_por_de`` (``S/N`` si ninguno es mayor que 0), tres primeras vías y ``(+N)``.

Uso::

    uv run --directory data-pipeline python -m \\
        qurtuba_geohub_data.lod1.enrichment_reference \\
        --lod1 LOD1.geojson --portales PORTALPK.geojson --barrios BARRIOS.geojson \\
        --out resultado.json
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from collections import Counter
from collections.abc import Sequence
from pathlib import Path
from typing import Any

import geopandas as gpd

MAX_STREETS = 3
NO_NUMBER_LABEL = "S/N"
UNNAMED_STREET_LABEL = "Vía sin nombre"


def _clean(value: Any) -> Any:
    """Convierte NaN/None de pandas en ``None`` y los enteros de numpy en ``int``."""
    if value is None:
        return None
    if isinstance(value, float) and math.isnan(value):
        return None
    if hasattr(value, "item"):
        return _clean(value.item())
    return value


def _text(value: Any) -> str | None:
    cleaned = _clean(value)
    return cleaned if isinstance(cleaned, str) else None


def _number(value: Any) -> int | float | None:
    cleaned = _clean(value)
    if isinstance(cleaned, bool) or not isinstance(cleaned, int | float):
        return None
    return cleaned


def _sort_key(portal: dict[str, Any]) -> tuple[Any, ...]:
    """Orden por id_vial, num_por_de, ext_desde, portal, bloque; los nulos al final."""

    def part(value: Any) -> tuple[int, Any]:
        return (1, 0) if value is None else (0, value)

    return (
        part(portal["id_vial"]),
        part(portal["num_por_de"]),
        part(portal["ext_desde"]),
        part(portal["portal"]),
        part(portal["bloque"]),
    )


def _street_label(portal: dict[str, Any]) -> str:
    parts = [
        text.strip()
        for text in (portal["nom_tip_vi"], portal["nom_via"])
        if text is not None and text.strip() != ""
    ]
    return " ".join(parts) if parts else UNNAMED_STREET_LABEL


def address_summary(portals: Sequence[dict[str, Any]]) -> str | None:
    """Resumen de direcciones de portales ya ordenados."""
    if not portals:
        return None
    streets: dict[str, list[int | float]] = {}
    for portal in portals:
        numbers = streets.setdefault(_street_label(portal), [])
        number = portal["num_por_de"]
        if number is not None and number > 0:
            numbers.append(number)
    entries = []
    for label, numbers in streets.items():
        if not numbers:
            entries.append(f"{label} {NO_NUMBER_LABEL}")
        else:
            low, high = min(numbers), max(numbers)
            entries.append(f"{label} {low}" if low == high else f"{label} {low}–{high}")
    shown = "; ".join(entries[:MAX_STREETS])
    extra = len(entries) - MAX_STREETS
    return f"{shown} (+{extra})" if extra > 0 else shown


def _most_frequent(values: Sequence[str]) -> str | None:
    if not values:
        return None
    counts = Counter(values)
    top = max(counts.values())
    return sorted(value for value, count in counts.items() if count == top)[0]


def assign_barrios(
    portals: Any, barrios: Any
) -> dict[Any, tuple[int, str, str | None]]:
    """Barrio de cada portal (índice del GeoDataFrame) con el cruce ``intersects``."""
    areas = barrios[["id", "nombre", "distrito", "geometry"]].rename(
        columns={
            "id": "barrio_id",
            "nombre": "barrio_nombre",
            "distrito": "barrio_dist",
        }
    )
    joined = gpd.sjoin(
        portals[["geometry"]], areas, how="inner", predicate="intersects"
    ).sort_values("barrio_id", kind="stable")
    first = joined[~joined.index.duplicated(keep="first")]
    return {
        index: (
            int(row["barrio_id"]),
            str(row["barrio_nombre"]),
            _text(row["barrio_dist"]),
        )
        for index, row in first.iterrows()
    }


def compute_reference(
    building_ids: Sequence[str], portals: Any, barrios: Any
) -> dict[str, Any]:
    """Calcula resumen y resultado por edificio de la unión de referencia."""
    ids = set(building_ids)
    parcel = portals["refcatparc"]
    linked = portals[parcel.notna() & parcel.isin(ids)]
    barrio_of = assign_barrios(linked, barrios)

    per_building: dict[str, list[dict[str, Any]]] = {}
    for index, row in linked.iterrows():
        per_building.setdefault(str(row["refcatparc"]), []).append(
            {
                "nom_tip_vi": _text(row["nom_tip_vi"]),
                "nom_via": _text(row["nom_via"]),
                "num_por_de": _number(row["num_por_de"]),
                "ext_desde": _text(row["ext_desde"]),
                "portal": _text(row["portal"]),
                "bloque": _text(row["bloque"]),
                "id_vial": _number(row["id_vial"]),
                "barrio": barrio_of[index][1] if index in barrio_of else None,
                "distrito": barrio_of[index][2] if index in barrio_of else None,
            }
        )

    buildings: dict[str, dict[str, Any]] = {}
    for building_id in building_ids:
        rows = sorted(per_building.get(building_id, []), key=_sort_key)
        barrio_values = [row["barrio"] for row in rows if row["barrio"] is not None]
        distrito_values = [
            row["distrito"] for row in rows if row["distrito"] is not None
        ]
        barrios_list = sorted(set(barrio_values))
        buildings[building_id] = {
            "n_portales": len(rows),
            "barrio": _most_frequent(barrio_values),
            "distrito": _most_frequent(distrito_values),
            "barrio_multiple": len(barrios_list) > 1,
            "barrios": barrios_list,
            "distritos": sorted(set(distrito_values)),
            "direccion_resumen": address_summary(rows),
        }

    enriched = sum(1 for item in buildings.values() if item["n_portales"] > 0)
    summary = {
        "buildings": len(buildings),
        "enriched": enriched,
        "without_portal": len(buildings) - enriched,
        "portals_linked": len(linked),
        "portals_without_barrio": len(linked) - len(barrio_of),
        "multiple_barrio": sum(1 for b in buildings.values() if b["barrio_multiple"]),
        "multiple_distrito": sum(
            1 for b in buildings.values() if len(b["distritos"]) > 1
        ),
    }
    return {"summary": summary, "buildings": buildings}


def load_building_ids(path: Path) -> list[str]:
    """Lee los ``building_id`` de un GeoJSON de edificios, en el orden del fichero."""
    data = json.loads(path.read_text(encoding="utf-8"))
    ids: list[str] = []
    for feature in data["features"]:
        building_id = feature["properties"]["building_id"]
        if not isinstance(building_id, str):
            raise ValueError("building_id no es una cadena")
        ids.append(building_id)
    return ids


def run(lod1: Path, portales: Path, barrios: Path) -> dict[str, Any]:
    return compute_reference(
        load_building_ids(lod1),
        gpd.read_file(portales),
        gpd.read_file(barrios),
    )


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Cálculo de referencia del enriquecimiento del LOD1 (verificación)."
    )
    parser.add_argument("--lod1", type=Path, required=True)
    parser.add_argument("--portales", type=Path, required=True)
    parser.add_argument("--barrios", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args(argv)
    result = run(args.lod1, args.portales, args.barrios)
    args.out.write_text(
        json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    summary = result["summary"]
    print(json.dumps(summary, ensure_ascii=False, sort_keys=True))
    return 0


if __name__ == "__main__":
    sys.exit(main())
