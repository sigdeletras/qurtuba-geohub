"""Interfaz de línea de comandos de la extracción territorial."""

from __future__ import annotations

import argparse
import sys
from collections.abc import Sequence
from pathlib import Path

from .cdau import CdauConfig, run_cdau_publication
from .clip import ClipParams
from .espand import EspandConfig, run_espand_publication
from .extract import ExtractConfig, run_extraction
from .manifest import ManifestError, build_manifest, write_manifest
from .openrta import (
    CaptureConfig,
    OpenRtaConfig,
    run_openrta_capture,
    run_openrta_publication,
)
from .publish import PublishConfig, PublishError, run_publication

DATA_PIPELINE_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_MANIFEST = DATA_PIPELINE_ROOT / "sources" / "dera" / "manifest.json"
DEFAULT_OUT = DATA_PIPELINE_ROOT / "out" / "dera"
DEFAULT_CATALOG = DATA_PIPELINE_ROOT / "sources" / "dera" / "catalogo.json"
DEFAULT_PUBLIC = DATA_PIPELINE_ROOT.parent / "public" / "data" / "catalogo"
DEFAULT_CDAU_CATALOG = DATA_PIPELINE_ROOT / "sources" / "cdau" / "catalogo.json"
DEFAULT_ESPAND_CATALOG = DATA_PIPELINE_ROOT / "sources" / "espand" / "catalogo.json"
DEFAULT_OPENRTA_CATALOG = DATA_PIPELINE_ROOT / "sources" / "openrta" / "catalogo.json"
DEFAULT_OPENRTA_OUT = DATA_PIPELINE_ROOT / "out" / "openrta"
DEFAULT_TERRITORY = (
    DEFAULT_PUBLIC
    / "dera"
    / "dera-limites-administrativos"
    / "t13-01-terminomunicipal.geojson"
)
DEFAULTS = ClipParams()


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="qurtuba-extract-territory",
        description=(
            "Extrae y recorta al término municipal las capas de una fuente de "
            "mayor cobertura (DERA). No usa la red ni modifica los ZIP."
        ),
    )
    sub = parser.add_subparsers(dest="command", required=True)

    manifest = sub.add_parser("build-manifest", help="Genera el manifiesto de capas.")
    manifest.add_argument("--zips", type=Path, required=True)
    manifest.add_argument("--descriptions", type=Path, required=True)
    manifest.add_argument("--output", type=Path, default=DEFAULT_MANIFEST)

    extract = sub.add_parser("extract", help="Recorta las capas y genera el informe.")
    extract.add_argument("--zips", type=Path, required=True)
    extract.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    extract.add_argument("--out", type=Path, default=DEFAULT_OUT)
    extract.add_argument("--work", type=Path, required=True)
    extract.add_argument(
        "--sliver-width-m", type=float, default=DEFAULTS.sliver_width_m
    )
    extract.add_argument(
        "--sliver-length-m", type=float, default=DEFAULTS.sliver_length_m
    )
    extract.add_argument(
        "--coverage-threshold", type=float, default=DEFAULTS.coverage_threshold
    )
    extract.add_argument("--area-min-km2", type=float, default=DEFAULTS.area_min_km2)
    extract.add_argument("--area-max-km2", type=float, default=DEFAULTS.area_max_km2)

    publish = sub.add_parser(
        "publish",
        help="Publica las capas DERA recortadas como GeoJSON WGS84 en el catálogo.",
    )
    publish.add_argument("--out", type=Path, default=DEFAULT_OUT)
    publish.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    publish.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    publish.add_argument("--public", type=Path, default=DEFAULT_PUBLIC)

    cdau = sub.add_parser(
        "publish-cdau",
        help="Publica las capas del CDAU (shapefiles locales) como GeoJSON WGS84.",
    )
    cdau.add_argument(
        "--source",
        type=Path,
        required=True,
        help="Directorio con portalpk.shp, tramo.shp y vial.shp (fuera del repo).",
    )
    cdau.add_argument("--catalog", type=Path, default=DEFAULT_CDAU_CATALOG)
    cdau.add_argument("--public", type=Path, default=DEFAULT_PUBLIC)

    espand = sub.add_parser(
        "publish-espand",
        help="Publica las capas de ESPAND (shapefiles locales) como GeoJSON WGS84.",
    )
    espand.add_argument(
        "--source",
        type=Path,
        required=True,
        help="Directorio de ESPAND con una carpeta por capa (fuera del repo).",
    )
    espand.add_argument("--catalog", type=Path, default=DEFAULT_ESPAND_CATALOG)
    espand.add_argument("--public", type=Path, default=DEFAULT_PUBLIC)

    capture = sub.add_parser(
        "capture-openrta",
        help="Descarga de la API de OPEN RTA la oferta turística del municipio.",
    )
    capture.add_argument("--catalog", type=Path, default=DEFAULT_OPENRTA_CATALOG)
    capture.add_argument("--out", type=Path, default=DEFAULT_OPENRTA_OUT)
    capture.add_argument(
        "--known-update",
        help="lastUpdateData ya publicada: si no ha cambiado, no descarga nada.",
    )

    openrta = sub.add_parser(
        "publish-openrta",
        help="Publica la captura de OPEN RTA por categorías como GeoJSON WGS84.",
    )
    openrta.add_argument("--capture", type=Path, default=DEFAULT_OPENRTA_OUT)
    openrta.add_argument("--catalog", type=Path, default=DEFAULT_OPENRTA_CATALOG)
    openrta.add_argument("--public", type=Path, default=DEFAULT_PUBLIC)
    openrta.add_argument("--territory", type=Path, default=DEFAULT_TERRITORY)
    openrta.add_argument(
        "--accept-drop",
        action="store_true",
        help="Publica aunque una categoría pierda registros por encima del umbral.",
    )
    openrta.add_argument(
        "--accept-older",
        action="store_true",
        help="Publica aunque la captura sea anterior a los datos publicados.",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    if args.command == "build-manifest":
        try:
            manifest = build_manifest(args.descriptions, args.zips)
        except ManifestError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1
        write_manifest(manifest, args.output)
        print(
            f"Manifiesto escrito en {args.output}: {len(manifest['layers'])} capas, "
            f"{len(manifest['out_of_scope'])} fuera de alcance."
        )
        return 0

    if args.command == "publish-cdau":
        try:
            cdau_result = run_cdau_publication(
                CdauConfig(args.source, args.catalog, args.public)
            )
        except PublishError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1
        for cdau_layer in cdau_result.layers:
            res = cdau_layer.resource
            print(
                f"{cdau_layer.relative_path}: origen {cdau_layer.source_count}, "
                f"salida {res['entidades']} entidades, {res['bytes']} B, "
                f"sha256 {res['sha256']}"
            )
            for key in cdau_layer.excluded:
                print(f"Excluida (sin geometría): {res['id']} clave={key}")
        print(f"actualizado (fecha_real más reciente): {cdau_result.actualizado}")
        print(
            f"Publicadas {len(cdau_result.layers)} capas "
            f"({cdau_result.total_bytes} B) en {args.public}."
        )
        return 0

    if args.command == "publish-espand":
        try:
            espand_result = run_espand_publication(
                EspandConfig(args.source, args.catalog, args.public)
            )
        except PublishError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1
        for espand_layer in espand_result.layers:
            res = espand_layer.resource
            print(
                f"{espand_layer.relative_path}: origen {espand_layer.source_count}, "
                f"salida {res['entidades']} entidades, {res['bytes']} B, "
                f"sha256 {res['sha256']}"
            )
            for fix in espand_layer.repairs:
                print(
                    f"Reparada con make_valid: {fix.identifier} "
                    f"(área {fix.area_change:+.5%})"
                )
        print(
            f"Publicadas {len(espand_result.layers)} capas "
            f"({espand_result.total_bytes} B) en {args.public}."
        )
        return 0

    if args.command == "capture-openrta":
        try:
            captured = run_openrta_capture(
                CaptureConfig(args.catalog, args.out, args.known_update)
            )
        except (PublishError, OSError) as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1
        if captured.get("sin_cambios"):
            print(
                f"Sin cambios: lastUpdateData sigue en {captured['lastUpdateData']}. "
                "No se descargan los registros."
            )
            return 0
        print(
            f"Captura en {args.out}: {captured['registros']} registros, "
            f"{captured['bytes']} B, sha256 {captured['sha256']}, consultado "
            f"{captured['consultado']}, lastUpdateData {captured['lastUpdateData']}."
        )
        return 0

    if args.command == "publish-openrta":
        try:
            openrta_result = run_openrta_publication(
                OpenRtaConfig(
                    args.capture,
                    args.catalog,
                    args.public,
                    args.territory,
                    args.accept_drop,
                    args.accept_older,
                )
            )
        except (PublishError, OSError) as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1
        report = openrta_result.report
        for type_id, counts in report["tipos"].items():
            detail = ", ".join(f"{name} {value}" for name, value in counts.items())
            print(f"Tipo {type_id}: {detail}")
        for item in report["corregidos"]:
            print(f"Corregido: {item['categoria']} {item['codigo']}")
        for item in report["descartados"]:
            print(
                f"Descartado ({item['motivo']}): {item['categoria']} {item['codigo']}"
            )
        for warning in report["avisos"]:
            print(f"Aviso: {warning}")
        for openrta_layer in openrta_result.layers:
            res = openrta_layer.resource
            print(
                f"{openrta_layer.relative_path}: {res['entidades']} entidades, "
                f"{res['bytes']} B, sha256 {res['sha256']}"
            )
        print(
            f"Desviación máxima de reproyección: {report['desviacion_maxima_m']:.4f} m"
        )
        print(
            f"Publicadas {len(openrta_result.layers)} capas "
            f"({openrta_result.total_bytes} B) en {args.public}."
        )
        return 0

    if args.command == "publish":
        publish_config = PublishConfig(
            args.out, args.manifest, args.catalog, args.public
        )
        try:
            published = run_publication(publish_config)
        except PublishError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1
        for layer in published.layers:
            res = layer.resource
            print(
                f"{layer.relative_path}: {res['entidades']} entidades, "
                f"{res['bytes']} B, sha256 {res['sha256']}"
            )
        for repair in published.repairs:
            change = (
                f"área {repair.area_change:+.5%}"
                if repair.area_change is not None
                else f"longitud {repair.length_change_m:+.3f} m"
            )
            print(
                f"Reparada con make_valid: {repair.layer_id} "
                f"dera_fid={repair.dera_fid} ({change})"
            )
        for layer in published.layers:
            for fid in layer.discarded:
                print(f"Descartada: {layer.resource['id']} dera_fid={fid}")
        print(
            f"Geometrías reparadas: {len(published.repairs)}; "
            f"descartadas: {len(published.discarded)}."
        )
        print(
            f"Publicadas {len(published.layers)} capas "
            f"({published.total_bytes} B) en {args.public}."
        )
        return 0

    params = ClipParams(
        sliver_width_m=args.sliver_width_m,
        sliver_length_m=args.sliver_length_m,
        coverage_threshold=args.coverage_threshold,
        area_min_km2=args.area_min_km2,
        area_max_km2=args.area_max_km2,
    )
    config = ExtractConfig(args.manifest, args.zips, args.out, args.work, params)
    report = run_extraction(config, progress=lambda m: print(m, file=sys.stderr))
    if report["estado"] != "correcta":
        for error in report["errores_bloqueantes"]:
            print(f"Error: {error}", file=sys.stderr)
        return 1
    print(f"Extracción correcta: {report['resumen']['n_salida']} entidades de salida.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
