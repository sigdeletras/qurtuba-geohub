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
            "Genera el LOD1 del piloto del Distrito Noroeste a partir de "
            "BuildingPart_MDT02.gpkg y publica un GeoJSON estático."
        ),
    )
    parser.add_argument(
        "--input",
        type=Path,
        default=REPOSITORY_ROOT.parent / "qurtuba-data" / "BuildingPart_MDT02.gpkg",
        help="GeoPackage de entrada (por defecto, el insumo local de qurtuba-data).",
    )
    parser.add_argument(
        "--layer",
        default="buildingpart_mdt02",
        help="Capa del GeoPackage de entrada.",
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
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        summary = build_pilot(
            input_path=args.input,
            layer=args.layer,
            boundary_path=args.boundary,
            output_dir=args.output_dir,
            public_dir=args.public_dir,
            dataset_name=args.dataset_name,
        )
    except PilotError as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1

    exclusions = ", ".join(
        f"{reason}={count}"
        for reason, count in sorted(summary.exclusion_counts.items())
    )
    print(
        "Piloto LOD1: "
        f"{summary.candidates} candidatos, {summary.eligible} elegibles, "
        f"{summary.excluded} excluidos."
    )
    print(f"Exclusiones: {exclusions or 'ninguna'}")
    print(
        f"GeoJSON: {summary.geojson_path} ({summary.geojson_bytes / 1_000_000:.2f} MB)"
    )
    print(f"Manifiesto: {summary.manifest_path}")
    print(f"GeoPackage: {summary.gpkg_path}")
    print(f"source_sha256={summary.source_sha256}")
    print(f"content_sha256={summary.content_sha256}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
