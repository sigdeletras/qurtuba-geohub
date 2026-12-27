"""Interfaz de línea de comandos del piloto LOD1."""

from __future__ import annotations

import argparse
import sys
from collections.abc import Sequence
from pathlib import Path

from .pilot import PilotError, build_pilot

DATA_PIPELINE_ROOT = Path(__file__).resolve().parents[3]
REPOSITORY_ROOT = DATA_PIPELINE_ROOT.parent


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="qurtuba-build-lod1-pilot",
        description=(
            "Genera el LOD1 del piloto del Distrito Noroeste con un volumen por "
            "edificio a partir de Building y BuildingPart de Catastro, y publica "
            "un GeoJSON estático."
        ),
    )
    parser.add_argument(
        "--parts",
        type=Path,
        default=REPOSITORY_ROOT.parent / "qurtuba-data" / "BuildingPart_MDT02.gpkg",
        help=(
            "GeoPackage de partes de edificio enriquecidas "
            "(por defecto, el insumo local)."
        ),
    )
    parser.add_argument(
        "--parts-layer",
        default="buildingpart_mdt02",
        help="Capa de partes de edificio del GeoPackage.",
    )
    parser.add_argument(
        "--buildings",
        type=Path,
        default=REPOSITORY_ROOT.parent / "qurtuba-data" / "Building_INSPIRE.gpkg",
        help="GeoPackage de edificios INSPIRE (huella y uso) del municipio.",
    )
    parser.add_argument(
        "--buildings-layer",
        default="building",
        help="Capa de edificios del GeoPackage.",
    )
    parser.add_argument(
        "--buildings-gml",
        type=Path,
        default=REPOSITORY_ROOT.parent
        / "qurtuba-data"
        / "14900"
        / "A.ES.SDGC.BU.14900.building.gml",
        help=(
            "GML INSPIRE de edificios de Catastro; aporta `beginning` (año de "
            "construcción), unido por localId."
        ),
    )
    parser.add_argument(
        "--boundary",
        type=Path,
        default=DATA_PIPELINE_ROOT / "sources" / "lod1" / "noroeste-boundary.geojson",
        help="Polígono manual de trabajo en EPSG:4326.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DATA_PIPELINE_ROOT / "out" / "lod1",
        help="Directorio del GeoPackage derivado, fuera de public/.",
    )
    parser.add_argument(
        "--public-dir",
        type=Path,
        default=REPOSITORY_ROOT / "public" / "data" / "lod1",
        help="Directorio del GeoJSON y el manifiesto publicados.",
    )
    parser.add_argument(
        "--dataset-name",
        default="noroeste",
        help="Nombre base de los ficheros publicados.",
    )
    parser.add_argument(
        "--feature",
        default="lod1-noroeste-piloto",
        help="Identificador de la feature registrada en el manifiesto.",
    )
    parser.add_argument(
        "--issue",
        type=int,
        default=126,
        help="Número del Issue registrado en el manifiesto.",
    )
    parser.add_argument(
        "--license-status",
        default="pending",
        choices=("pending", "accepted_by_maintainer"),
        help="Estado de la licencia registrado en el manifiesto.",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        summary = build_pilot(
            parts_path=args.parts,
            parts_layer=args.parts_layer,
            buildings_path=args.buildings,
            buildings_layer=args.buildings_layer,
            buildings_gml_path=args.buildings_gml,
            boundary_path=args.boundary,
            output_dir=args.output_dir,
            public_dir=args.public_dir,
            dataset_name=args.dataset_name,
            feature_id=args.feature,
            issue=args.issue,
            license_status=args.license_status,
        )
    except PilotError as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1

    part_exclusions = ", ".join(
        f"{reason}={count}" for reason, count in sorted(summary.part_exclusions.items())
    )
    building_exclusions = ", ".join(
        f"{reason}={count}"
        for reason, count in sorted(summary.building_exclusions.items())
    )
    uses = ", ".join(f"{use}={count}" for use, count in sorted(summary.uses.items()))
    print(
        "Piloto LOD1: "
        f"{summary.buildings_candidates} edificios candidatos, "
        f"{summary.buildings_eligible} con volumen, "
        f"{summary.buildings_excluded} excluidos."
    )
    print(
        f"Partes enlazadas: {summary.parts_total}, elegibles {summary.parts_eligible}."
    )
    print(f"Exclusiones de partes: {part_exclusions or 'ninguna'}")
    print(f"Exclusiones de edificios: {building_exclusions or 'ninguna'}")
    print(f"Usos: {uses or 'ninguno'}")
    year_null_reasons = ", ".join(
        f"{reason}={count}"
        for reason, count in sorted(summary.construction_year_null_reasons.items())
    )
    print(
        f"Año de construcción: {summary.construction_years_valid} válidos, "
        f"{summary.construction_years_null} nulos ({year_null_reasons or 'ninguno'})."
    )
    print(
        f"GeoJSON: {summary.geojson_path} ({summary.geojson_bytes / 1_000_000:.2f} MB)"
    )
    print(f"Manifiesto: {summary.manifest_path}")
    print(f"GeoPackage: {summary.gpkg_path}")
    print(f"parts_sha256={summary.source_sha256}")
    print(f"buildings_sha256={summary.buildings_sha256}")
    print(f"buildings_gml_sha256={summary.buildings_gml_sha256}")
    print(f"content_sha256={summary.content_sha256}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
