"""Generación del manifiesto declarativo de una fuente territorial (DERA)."""

from __future__ import annotations

import hashlib
import json
import re
import zipfile
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pyogrio

from .crosscheck import detect_fields

MANIFEST_SCHEMA_VERSION = "1.0"
EPSG = "EPSG:25830"

SOURCE_ID = "dera"
SOURCE_URLS = {
    "pagina": (
        "https://www.juntadeandalucia.es/institutodeestadisticaycartografia/"
        "dega/datos-espaciales-de-referencia-de-andalucia-dera"
    ),
    "descarga": (
        "https://www.juntadeandalucia.es/institutodeestadisticaycartografia/"
        "dega/datos-espaciales-de-referencia-de-andalucia-dera/"
        "descarga-de-informacion"
    ),
}
SOURCE_UPDATED = "2026-06-18"

LICENSE = {
    "spdx": "CC-BY-4.0",
    "evidence_url": (
        "https://www.juntadeandalucia.es/institutodeestadisticaycartografia/"
        "dega/aviso-legal"
    ),
    "checked_at": "2026-12-18",
    "attribution": "Fuente: Instituto de Estadística y Cartografía de Andalucía",
    "conditions": [
        "Citar la fuente.",
        "Mantener la fecha de última actualización cuando la fuente la indique.",
        "No alterar ni desnaturalizar el sentido de la información.",
        "No sugerir que el IECA participa, patrocina o apoya la reutilización.",
        "El IECA no responde del uso que se haga de la información.",
    ],
    "risks": [
        "El aviso legal nombra DERA entre los productos con aviso específico y "
        "no se ha localizado uno; el mantenedor acepta aplicar la licencia "
        "general (decisión del 2026-12-18).",
        "El documento «Información básica de los datos» de DERA no se pudo "
        "leer y podría contener condiciones adicionales.",
        "El IECA puede modificar sus condiciones sin previo aviso.",
    ],
}

TERRITORY = {
    "name": "Córdoba",
    "ine_code": "14021",
    "layer": "T13_01_TerminoMunicipal",
    "field": "cod_mun",
    "package": "13_limites_administrativos",
    "note": "Recintos municipales de diciembre de 2024 (según DERA).",
}

STATUS_GENERAL = "verified_by_general_terms"
STATUS_OSM = "general_terms_with_third_party_notice"
STATUS_REVIEW = "review_required"

OSM_INCLUDED = (
    "T01_01_Cumbre",
    "T01_02_PuertoMontana",
    "T07_06_ZonaVerde",
    "T09_23_CarrilBici",
    "T12_14_GranComercio",
)
OSM_RISK = (
    "OSM se publica bajo ODbL, que exige atribución a los colaboradores de "
    "OpenStreetMap, indicar la licencia y mantener condiciones análogas en las "
    "bases de datos derivadas. Nombrar el origen como lo hace DERA no equivale "
    "necesariamente a cumplir la ODbL; no se ha verificado qué condiciones "
    "aplica el IECA. Riesgo asumido por el mantenedor (decisión del 2026-12-18)."
)
REVIEW_VALIDATION_ONLY = (
    "T08_03_CADE",
    "T09_29_CentrosConservacionCarreteras",
    "T10_27_Edar",
    "T12_01_CentroSalud",
    "T12_02_Hospital_CAE",
    "T12_03_SedeDistritoSanidad",
    "T12_05_CentroEducativo",
    "T12_06_Universidad",
    "T12_07_Facultad",
    "T12_11_Ayuntamiento",
    "T12_18_FPE",
    "T12_32_CentrosJuntaAndalucia",
    "T12_33_OrganizacionInstitucional",
)
# Capas cuya descripción nombra OSM como fuente de datos pero que no figuran
# en la decisión del mantenedor; se marcan para revisión sin excluirlas.
REVIEW_OSM_NOT_DECIDED = ("T09_09_ParadaAutobus", "T12_22_EstablecimientoOcio")
# Capas excluidas por decisión del mantenedor (2026-12-21): permanecen en el
# manifiesto con su descripción y motivo, pero no se extraen ni se cargan.
MAINTAINER_EXCLUDED = (
    "T13_38_DCalidad_DOrigenProtegida",
    "T13_41_DemarcacionTransporteMetro",
    "T13_40_DemarcacionEclesiastica",
    "T13_39_UnidadPOTA",
    "T13_38_DCalidad_DOrigen",
    "T13_35_LimiteAdministrativo",
    "T13_34_DistritoHidrografico",
    "T13_33_DemarcacionSAE",
    "T13_01_Provincia",
    "T13_03_JuntaElectoralZona",
    "T13_04_DemarcacionTributaria",
    "T13_05_DistritoNotarial",
    "T13_06_DemarcacionJudicial",
    "T13_07_DemarcacionGuardiaCivil",
    "T13_08_DistritoSanitario",
    "T13_09_ZonaBasicaSalud",
    "T13_10_ComarcaAgraria",
    "T13_11_ComarcaGanadera",
    "T13_12_ZonaRuralLeader",
    "T13_13_OCA",
    "T13_17_DemarcacionIDTA",
    "T13_19_DemarcacionTDT",
    "T13_21_GestionResiduosMunicipales",
    "T13_22_DemarcacionCatastro",
    "T13_23_DemarcacionCEPS",
)
MAINTAINER_EXCLUDED_REASON = (
    "Excluida por decisión del mantenedor (2026-12-21): no se carga en el catálogo."
)
QUALITY_NOTICES = {
    "T13_34_DistritoHidrografico": "Esta información no tiene validez legal.",
}
DESCRIPTION_CORRECTIONS = {"13_31_DemarcacionZBS": "13_31_DemarcacionZBSS"}
OUT_OF_SCOPE_LAYERS = {
    "T07_04_Manzana": (
        "Excluida por decisión del mantenedor (256.097 entidades; origen Catastro)."
    )
}
THIRD_PARTY_TERMS = ("Catastro", "REDIAM", "Ministerio")

OSM_PATTERN = re.compile(r"Open ?Street ?Map|OSM|OpenCycleMap", re.IGNORECASE)
START_PATTERN = re.compile(r"^(\d{2}_\d{2}_\w+)\.\s*(.*)$")
TOPONYM_PATTERN = re.compile(r"^tp\d{2}_\w+\.")


class ManifestError(RuntimeError):
    """No se puede generar un manifiesto coherente."""


def parse_descriptions(text: str) -> dict[str, str]:
    """Extrae ``{NN_NN_Nombre: descripción}`` de ``capas_dera.md``.

    Cada capa empieza por ``NN_NN_Nombre.``; las líneas siguientes que no
    empiezan una capa (aunque haya una línea en blanco entre ellas) son
    continuación y se unen con un espacio. La toponimia (``tpNN_``) se ignora.
    """
    entries: dict[str, list[str]] = {}
    current: str | None = None
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        match = START_PATTERN.match(line)
        if match:
            current = match.group(1)
            if current in entries:
                raise ManifestError(f"Descripción duplicada para {current}.")
            entries[current] = [match.group(2).strip()] if match.group(2) else []
        elif TOPONYM_PATTERN.match(line):
            current = None
        elif current is not None:
            entries[current].append(line)
    return {key: " ".join(parts).strip() for key, parts in entries.items()}


def _sentences(text: str) -> list[str]:
    return re.split(r"(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ0-9])", text)


def osm_source_note(description: str) -> str | None:
    """Frase literal de DERA que nombra el origen OSM, si existe."""
    for sentence in _sentences(description):
        if OSM_PATTERN.search(sentence):
            return sentence.strip()
    return None


def _title(layer_id: str) -> str:
    name = re.sub(r"^T\d{2}_\d{2}_", "", layer_id)
    name = name.replace("_", " ")
    return re.sub(r"(?<=[a-záéíóúñ0-9])(?=[A-Z])", " ", name).strip()


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _package_id(zip_name: str) -> str:
    match = re.match(r"094-dera-(\d+)-(.+?)(?:-gpkg)?\.zip$", zip_name)
    if not match:
        raise ManifestError(f"Nombre de ZIP inesperado: {zip_name}")
    return f"{int(match.group(1)):02d}_{match.group(2).replace('-', '_')}"


def _inventory_zip(zip_path: Path) -> tuple[str | None, list[dict[str, Any]]]:
    """Nombre del GeoPackage interior y sus capas, sin extraer el ZIP."""
    with zipfile.ZipFile(zip_path) as archive:
        gpkgs = [n for n in archive.namelist() if n.lower().endswith(".gpkg")]
    if not gpkgs:
        return None, []
    if len(gpkgs) != 1:
        raise ManifestError(f"{zip_path.name} contiene {len(gpkgs)} GeoPackage.")
    inner = gpkgs[0]
    vsi = f"/vsizip/{zip_path.as_posix()}/{inner}"
    layers = []
    for name, geometry_type in pyogrio.list_layers(vsi):
        info = pyogrio.read_info(vsi, layer=str(name))
        layers.append(
            {
                "name": str(name),
                "geometry_type": str(geometry_type),
                "crs": info.get("crs"),
                "fields": [str(f) for f in info["fields"]],
            }
        )
    return inner, layers


def build_manifest(descriptions_path: Path, zips_dir: Path) -> dict[str, Any]:
    """Construye el manifiesto de DERA a partir de los ZIP y las descripciones."""
    descriptions = parse_descriptions(descriptions_path.read_text(encoding="utf-8"))
    packages: list[dict[str, Any]] = []
    layers_by_package: dict[str, list[dict[str, Any]]] = {}
    skipped_zips: list[str] = []
    for zip_path in sorted(zips_dir.glob("*.zip")):
        inner, layers = _inventory_zip(zip_path)
        if inner is None:
            skipped_zips.append(zip_path.name)
            continue
        package_id = _package_id(zip_path.name)
        stat = zip_path.stat()
        packages.append(
            {
                "id": package_id,
                "zip": zip_path.name,
                "gpkg": inner,
                "bytes": stat.st_size,
                "sha256": sha256_file(zip_path),
                "local_file_modified": datetime.fromtimestamp(
                    stat.st_mtime, UTC
                ).strftime("%Y-%m-%d"),
            }
        )
        layers_by_package[package_id] = layers

    layer_entries: list[dict[str, Any]] = []
    out_of_scope: list[dict[str, Any]] = []
    used_descriptions: set[str] = set()
    for package in packages:
        for layer in layers_by_package[package["id"]]:
            layer_id = layer["name"]
            description_id = layer_id[1:] if layer_id.startswith("T") else layer_id
            correction = None
            if description_id not in descriptions:
                corrected = next(
                    (
                        wrong
                        for wrong, right in DESCRIPTION_CORRECTIONS.items()
                        if right == description_id
                    ),
                    None,
                )
                if corrected is None or corrected not in descriptions:
                    raise ManifestError(f"La capa {layer_id} no tiene descripción.")
                correction = (
                    f"El texto de capas_dera.md titula la capa '{corrected}'; "
                    f"se asocia a '{description_id}' (errata de la fuente)."
                )
                description_id = corrected
            used_descriptions.add(description_id)
            entry = _layer_entry(
                layer, package["id"], descriptions[description_id], correction
            )
            if layer_id in OUT_OF_SCOPE_LAYERS:
                out_of_scope.append(
                    {
                        "id": layer_id,
                        "package": package["id"],
                        "reason": OUT_OF_SCOPE_LAYERS[layer_id],
                    }
                )
            else:
                layer_entries.append(entry)

    for description_id in sorted(set(descriptions) - used_descriptions):
        out_of_scope.append(
            {
                "id": description_id,
                "package": None,
                "reason": (
                    "Descripción sin capa vectorial en los GeoPackage "
                    "(raster o capa de contexto): fuera de alcance."
                ),
            }
        )
    for zip_name in skipped_zips:
        out_of_scope.append(
            {
                "id": zip_name,
                "package": None,
                "reason": (
                    "Paquete sin GeoPackage (toponimia maquetada en shapefile y "
                    "PDF): fuera de la primera versión."
                ),
            }
        )

    return {
        "schema_version": MANIFEST_SCHEMA_VERSION,
        "source": {
            "id": SOURCE_ID,
            "name": "Datos Espaciales de Referencia de Andalucía (DERA)",
            "producer": "Instituto de Estadística y Cartografía de Andalucía (IECA)",
            "urls": SOURCE_URLS,
            "source_updated": SOURCE_UPDATED,
            "crs": EPSG,
            "descriptions_file": descriptions_path.name,
            "packages": packages,
            "skipped_zips": skipped_zips,
        },
        "territory": TERRITORY,
        "license": LICENSE,
        "layers": sorted(layer_entries, key=lambda e: e["id"]),
        "out_of_scope": sorted(out_of_scope, key=lambda e: e["id"]),
    }


def _layer_entry(
    layer: dict[str, Any],
    package_id: str,
    description: str,
    correction: str | None,
) -> dict[str, Any]:
    layer_id = layer["name"]
    code_fields, name_fields = detect_fields(layer["fields"], layer_id)
    notes: list[str] = []
    status = STATUS_GENERAL
    reason = "Incluida por defecto: licencia general verificada de la fuente."
    entry: dict[str, Any] = {
        "id": layer_id,
        "package": package_id,
        "title": _title(layer_id),
        "title_note": "Derivado del nombre de la capa; DERA no publica título.",
        "description": description,
        "geometry_type": layer["geometry_type"],
        "crs": layer["crs"],
        "cross_check": {"code_fields": code_fields, "name_fields": name_fields},
    }
    if layer_id in OSM_INCLUDED:
        status = STATUS_OSM
        reason = (
            "Incluida por decisión del mantenedor (2026-12-18) con el origen OSM "
            "nombrado como lo hace DERA, además de la atribución al IECA."
        )
        entry["source_note"] = osm_source_note(description)
        entry["risk"] = OSM_RISK
        if not entry["source_note"]:
            raise ManifestError(
                f"No se encuentra la frase de origen OSM en {layer_id}."
            )
    elif layer_id in REVIEW_VALIDATION_ONLY:
        status = STATUS_REVIEW
        notes.append(
            "Cita OpenStreetMap o Google Maps solo como fuente de validación "
            "del inventario; no bloquea la inclusión."
        )
    elif layer_id in REVIEW_OSM_NOT_DECIDED:
        status = STATUS_REVIEW
        notes.append(
            "La descripción indica que integra datos de OpenStreetMap, pero la "
            "capa no figura en la decisión del mantenedor del 2026-12-18; "
            "revisar su atribución."
        )
        entry["source_note"] = osm_source_note(description)
    if layer_id in QUALITY_NOTICES:
        entry["quality_notice"] = QUALITY_NOTICES[layer_id]
    mentions = [t for t in THIRD_PARTY_TERMS if t in description]
    if mentions:
        notes.append(
            "Detección automática de posibles terceros en la descripción: "
            + ", ".join(mentions)
            + ". Revisar condiciones propias; se aplica la política general."
        )
    if correction:
        entry["description_correction"] = correction
    entry["license"] = {"status": status}
    if layer_id in MAINTAINER_EXCLUDED:
        entry["inclusion"] = "excluded"
        reason = MAINTAINER_EXCLUDED_REASON
    else:
        entry["inclusion"] = "included"
    entry["reason"] = reason
    entry["notes"] = notes
    return entry


def write_manifest(manifest: dict[str, Any], output: Path) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
