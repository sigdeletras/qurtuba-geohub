"""Cálculo de referencia del recorte LOD1 por ámbito (verificación independiente).

Herramienta de verificación (NO es código de producción): recalcula con geopandas,
sin reutilizar ``pilot.py``, el recorte y la agregación de un ámbito y los compara
con el GeoJSON publicado. Reglas de ``docs/specs/lod1-ambitos-fase1.md``:

- el edificio pertenece al ámbito si su centroide cae dentro del polígono (EPSG:25830);
- sus partes son las que tienen ``catastro_ref`` = ``localId``; solo cuentan las que
  tienen ``height_m`` > 0, ``base_z`` y ``top_z`` finitos;
- ``base_z`` = mínimo, ``top_z`` = máximo, ``height_m`` = ``top_z`` - ``base_z``
  (redondeado a 2 decimales) y ``floors`` = máximo de plantas sobre rasante;
- ``use`` sale de ``currentUse`` (sufijo tras el prefijo numérico); sin dato,
  ``unknown``.

Uso::

    uv run --directory data-pipeline python -m \\
        qurtuba_geohub_data.lod1.ambitos_reference \\
        --boundary FRONTERA.geojson --geojson AMBITO.geojson \\
        --buildings Building_INSPIRE.gpkg --parts BuildingPart_MDT02.gpkg
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from collections.abc import Sequence
from pathlib import Path

import geopandas as gpd

TOLERANCE = 0.006


def _use(value: object) -> str:
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return "unknown"
    text = str(value)
    head, _, tail = text.partition("_")
    if head.replace(".", "").isdigit() and tail:
        text = tail
    # `4_2_retail` -> `retail`, `4_3_publicServices` -> `public_services`
    parts = text.split("_")
    while parts and parts[0].isdigit():
        parts = parts[1:]
    name = "_".join(parts) if parts else text
    out = ""
    for char in name:
        out += f"_{char.lower()}" if char.isupper() else char
    return out


def compute(
    boundary: Path,
    buildings: Path,
    parts: Path,
    *,
    buildings_layer: str = "building",
    parts_layer: str = "buildingpart_mdt02",
) -> dict[str, dict[str, object]]:
    polygon = gpd.read_file(boundary).to_crs(25830).geometry.iloc[0]
    source = gpd.read_file(buildings, layer=buildings_layer)
    inside = source[source.geometry.centroid.within(polygon)]
    refs = set(inside["localId"].astype(str))
    frame = gpd.read_file(parts, layer=parts_layer)
    frame = frame[frame["catastro_ref"].astype(str).isin(refs)]
    result: dict[str, dict[str, object]] = {}
    for row in inside.itertuples(index=False):
        ref = str(row.localId)
        group = frame[frame["catastro_ref"].astype(str) == ref]
        valid = group[
            group["height_m"].notna()
            & (group["height_m"] > 0)
            & group["base_z"].notna()
            & group["top_z"].notna()
        ]
        if valid.empty:
            continue
        base = float(valid["base_z"].min())
        top = float(valid["top_z"].max())
        floors = valid["numberOfFloorsAboveGround"].dropna()
        result[ref] = {
            "use": _use(row.currentUse),
            "floors": int(floors.max()) if len(floors) else None,
            "base_z": round(base, 3),
            "top_z": round(top, 3),
            "height_m": round(top - base, 2),
        }
    return result


def compare(
    expected: dict[str, dict[str, object]], published: Path
) -> tuple[int, list[str]]:
    payload = json.loads(published.read_text(encoding="utf-8"))
    actual = {
        str(f["properties"]["building_id"]): f["properties"]
        for f in payload["features"]
    }
    problems: list[str] = []
    for ref in sorted(set(expected) | set(actual)):
        if ref not in actual:
            problems.append(f"{ref}: falta en el GeoJSON publicado")
            continue
        if ref not in expected:
            problems.append(f"{ref}: sobra en el GeoJSON publicado")
            continue
        for key, value in expected[ref].items():
            got = actual[ref].get(key)
            same = (
                math.isclose(float(got), float(value), abs_tol=TOLERANCE)
                if isinstance(value, float) and got is not None
                else got == value
            )
            if not same:
                problems.append(f"{ref}.{key}: esperado {value!r}, publicado {got!r}")
    return len(expected), problems


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--boundary", type=Path, required=True)
    parser.add_argument("--geojson", type=Path, required=True)
    parser.add_argument("--buildings", type=Path, required=True)
    parser.add_argument("--parts", type=Path, required=True)
    args = parser.parse_args(argv)
    expected = compute(args.boundary, args.buildings, args.parts)
    count, problems = compare(expected, args.geojson)
    print(f"Referencia: {count} edificios con volumen; diferencias: {len(problems)}")
    for problem in problems[:20]:
        print(f"  {problem}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
