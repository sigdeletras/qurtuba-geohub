"""Carga y valida el registro curado de fuentes de Qurtuba Geohub."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import date
from pathlib import Path
from typing import cast
from urllib.parse import urlparse


class RegistryValidationError(ValueError):
    """El registro de fuentes no cumple el contrato mínimo."""


LICENSE_STATUSES = {
    "verified",
    "pending",
    "restricted",
    "unknown",
    "verified_by_general_terms",
}
LICENSE_POLICY_MODES = {"per_resource", "general_terms"}
EXCLUSION_CODES = {
    "personal_data",
    "third_party_rights",
    "logos_and_coats_of_arms",
    "other",
}


def _is_non_empty_string(record: dict[str, object], key: str) -> bool:
    value = record.get(key)
    return isinstance(value, str) and bool(value.strip())


def _is_http_url(value: object) -> bool:
    if not isinstance(value, str):
        return False
    try:
        parsed = urlparse(value)
    except ValueError:
        return False
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


def _is_iso_date(value: object) -> bool:
    if not isinstance(value, str):
        return False
    try:
        date.fromisoformat(value)
    except ValueError:
        return False
    return True


def _validate_general_license(
    general_license: dict[str, object],
    prefix: str,
    errors: list[str],
) -> None:
    for field in ("identifier", "name", "attribution", "conditions"):
        if not _is_non_empty_string(general_license, field):
            errors.append(f"{prefix}.{field} es obligatorio.")
    if not _is_http_url(general_license.get("evidence_url")):
        errors.append(f"{prefix}.evidence_url debe ser una URL HTTP(S) válida.")
    if not _is_iso_date(general_license.get("evidence_checked_at")):
        errors.append(
            f"{prefix}.evidence_checked_at debe ser una fecha ISO (AAAA-MM-DD)."
        )


def _validate_resource(
    resource: object,
    prefix: str,
    source_mode: object,
    general_license: dict[str, object] | None,
    resource_ids: set[str],
    source_resource_ids: set[str],
    errors: list[str],
) -> None:
    if not isinstance(resource, dict):
        errors.append(f"{prefix} debe ser un objeto.")
        return

    record = cast(dict[str, object], resource)
    for field in ("id", "resource_id", "name", "format", "attribution"):
        if not _is_non_empty_string(record, field):
            errors.append(f"{prefix}.{field} es obligatorio.")

    for field, identifiers in (
        ("id", resource_ids),
        ("resource_id", source_resource_ids),
    ):
        identifier = record.get(field)
        if isinstance(identifier, str) and identifier.strip():
            if identifier in identifiers:
                errors.append(f"{prefix}.{field} está duplicado: {identifier}.")
            identifiers.add(identifier)

    if not _is_http_url(record.get("url")):
        errors.append(f"{prefix}.url debe ser una URL HTTP(S) válida.")

    mode = record.get("integration_mode")
    if mode not in ("external_reference", "local_copy", "local_derivative"):
        errors.append(
            f"{prefix}.integration_mode debe ser "
            "'external_reference', 'local_copy' o 'local_derivative'."
        )

    if record.get("metadata_publication_allowed") is not True:
        errors.append(
            f"{prefix}.metadata_publication_allowed debe ser true para "
            "incluir el recurso en el catálogo."
        )

    license_info = record.get("license")
    if not isinstance(license_info, dict):
        errors.append(f"{prefix}.license debe ser un objeto con estado explícito.")
        license_record: dict[str, object] = {}
    else:
        license_record = cast(dict[str, object], license_info)

    license_status = license_record.get("status")
    if license_status not in LICENSE_STATUSES:
        errors.append(
            f"{prefix}.license.status debe ser 'verified', 'pending', "
            "'restricted', 'unknown' o 'verified_by_general_terms'."
        )

    if license_status == "verified":
        if not _is_non_empty_string(license_record, "identifier"):
            errors.append(
                f"{prefix}.license.identifier es obligatorio si está verificada."
            )
        if not _is_http_url(license_record.get("evidence_url")):
            errors.append(
                f"{prefix}.license.evidence_url debe ser una URL HTTP(S) "
                "cuando la licencia está verificada."
            )
        if not _is_iso_date(license_record.get("reviewed_at")):
            errors.append(
                f"{prefix}.license.reviewed_at debe ser una fecha ISO (AAAA-MM-DD)."
            )

    if license_status == "verified_by_general_terms":
        if source_mode != "general_terms":
            errors.append(
                f"{prefix}.license.status 'verified_by_general_terms' requiere "
                "license_policy.mode='general_terms'."
            )
        elif general_license is None:
            errors.append(
                f"{prefix}.license.status 'verified_by_general_terms' requiere "
                "license_policy.general_license completo."
            )
        else:
            for field in ("identifier", "evidence_url", "reviewed_at"):
                if field in license_record:
                    errors.append(
                        f"{prefix}.license.{field} no debe declararse: la evidencia "
                        "se define en license_policy.general_license."
                    )
            general_attribution = general_license.get("attribution")
            resource_attribution = record.get("attribution")
            if (
                isinstance(general_attribution, str)
                and isinstance(resource_attribution, str)
                and resource_attribution != general_attribution
            ):
                errors.append(
                    f"{prefix}.attribution debe coincidir con "
                    "license_policy.general_license.attribution."
                )

    permissions = record.get("permissions")
    if not isinstance(permissions, dict):
        errors.append(
            f"{prefix}.permissions debe declarar download, redistribute y transform."
        )
        permission_record: dict[str, object] = {}
    else:
        permission_record = cast(dict[str, object], permissions)

    for permission in ("download", "redistribute", "transform"):
        if not isinstance(permission_record.get(permission), bool):
            errors.append(f"{prefix}.permissions.{permission} debe ser booleano.")

    exclusion = license_record.get("exclusion")
    if exclusion is not None:
        if not isinstance(exclusion, str) or exclusion not in EXCLUSION_CODES:
            errors.append(
                f"{prefix}.license.exclusion debe ser 'personal_data', "
                "'third_party_rights', 'logos_and_coats_of_arms' u 'other'."
            )
        else:
            if not _is_non_empty_string(license_record, "exclusion_reason"):
                errors.append(
                    f"{prefix}.license.exclusion_reason es obligatorio cuando "
                    "existe una exclusión."
                )
            if mode != "external_reference":
                errors.append(
                    f"{prefix}: una exclusión requiere "
                    "integration_mode='external_reference'."
                )
            for permission in ("download", "redistribute", "transform"):
                if permission_record.get(permission) is not False:
                    errors.append(
                        f"{prefix}: una exclusión requiere "
                        f"permissions.{permission}=false."
                    )

    if mode in ("local_copy", "local_derivative"):
        if license_status not in ("verified", "verified_by_general_terms"):
            errors.append(
                f"{prefix}: una integración local requiere license.status='verified' "
                "o 'verified_by_general_terms'."
            )
        for permission in ("download", "redistribute"):
            if permission_record.get(permission) is not True:
                errors.append(
                    f"{prefix}: una integración local requiere "
                    f"permissions.{permission}=true."
                )
        if license_status == "verified":
            if not _is_non_empty_string(license_record, "identifier"):
                errors.append(
                    f"{prefix}: una integración local requiere un "
                    "identificador de licencia."
                )
            if not _is_http_url(license_record.get("evidence_url")):
                errors.append(
                    f"{prefix}: una integración local requiere una URL "
                    "de evidencia de licencia."
                )

    if mode == "local_derivative" and permission_record.get("transform") is not True:
        errors.append(
            f"{prefix}: una integración derivada requiere permissions.transform=true."
        )


def _validate_dataset(
    dataset: object,
    prefix: str,
    source_mode: object,
    general_license: dict[str, object] | None,
    dataset_ids: set[str],
    package_ids: set[str],
    resource_ids: set[str],
    source_resource_ids: set[str],
    errors: list[str],
) -> None:
    if not isinstance(dataset, dict):
        errors.append(f"{prefix} debe ser un objeto.")
        return

    record = cast(dict[str, object], dataset)
    for field in ("id", "package_id", "package_name", "title"):
        if not _is_non_empty_string(record, field):
            errors.append(f"{prefix}.{field} es obligatorio.")

    if not _is_http_url(record.get("source_url")):
        errors.append(f"{prefix}.source_url debe ser una URL HTTP(S) válida.")

    for field, identifiers in (
        ("id", dataset_ids),
        ("package_id", package_ids),
    ):
        identifier = record.get(field)
        if isinstance(identifier, str) and identifier.strip():
            if identifier in identifiers:
                errors.append(f"{prefix}.{field} está duplicado: {identifier}.")
            identifiers.add(identifier)

    resources = record.get("resources")
    if not isinstance(resources, list) or not resources:
        errors.append(f"{prefix}.resources debe contener al menos un recurso.")
        return

    for index, resource in enumerate(resources):
        _validate_resource(
            resource,
            f"{prefix}.resources[{index}]",
            source_mode,
            general_license,
            resource_ids,
            source_resource_ids,
            errors,
        )


def validate_registry(payload: object) -> None:
    """Valida la estructura y las reglas de publicación del registro.

    Esta validación comprueba que la evidencia y los permisos estén declarados;
    no interpreta jurídicamente una licencia ni verifica su contenido remoto.
    """
    errors: list[str] = []

    if not isinstance(payload, dict):
        raise RegistryValidationError("El registro debe ser un objeto JSON.")

    if payload.get("schema_version") != "1.0":
        errors.append("schema_version debe ser '1.0'.")

    sources = payload.get("sources")
    if not isinstance(sources, list) or not sources:
        errors.append("sources debe contener al menos una fuente.")
        sources = []

    source_ids: set[str] = set()
    for index, item in enumerate(sources):
        prefix = f"sources[{index}]"
        if not isinstance(item, dict):
            errors.append(f"{prefix} debe ser un objeto.")
            continue

        source = cast(dict[str, object], item)
        source_id = source.get("id")
        if not isinstance(source_id, str) or not source_id.strip():
            errors.append(f"{prefix}.id es obligatorio.")
        elif source_id in source_ids:
            errors.append(f"{prefix}.id está duplicado: {source_id}.")
        else:
            source_ids.add(source_id)

        for field in ("name", "organization", "catalog_type", "attribution"):
            if not _is_non_empty_string(source, field):
                errors.append(f"{prefix}.{field} es obligatorio.")

        if source.get("catalog_type") != "ckan":
            errors.append(f"{prefix}.catalog_type debe ser 'ckan'.")

        for field in ("base_url", "api_base_url"):
            if not _is_http_url(source.get(field)):
                errors.append(f"{prefix}.{field} debe ser una URL HTTP(S) válida.")

        policy = source.get("license_policy")
        source_mode: object = None
        general_license: dict[str, object] | None = None
        if not isinstance(policy, dict):
            errors.append(f"{prefix}.license_policy es obligatorio.")
        else:
            policy_record = cast(dict[str, object], policy)
            source_mode = policy_record.get("mode")
            if source_mode not in LICENSE_POLICY_MODES:
                errors.append(
                    f"{prefix}.license_policy.mode debe ser 'per_resource' "
                    "o 'general_terms'."
                )
            if policy_record.get("require_verified_for_local_publication") is not True:
                errors.append(
                    f"{prefix}.license_policy.require_verified_for_local_publication "
                    "debe ser true."
                )
            if policy_record.get("unknown_license_mode") != "external_reference_only":
                errors.append(
                    f"{prefix}.license_policy.unknown_license_mode debe ser "
                    "'external_reference_only'."
                )
            declared_general_license = policy_record.get("general_license")
            if source_mode == "general_terms":
                if not isinstance(declared_general_license, dict):
                    errors.append(
                        f"{prefix}.license_policy.general_license es obligatorio "
                        "cuando mode='general_terms'."
                    )
                else:
                    general_license = cast(dict[str, object], declared_general_license)
                    _validate_general_license(
                        general_license,
                        f"{prefix}.license_policy.general_license",
                        errors,
                    )
            elif "general_license" in policy_record:
                errors.append(
                    f"{prefix}.license_policy.general_license solo se admite "
                    "cuando mode='general_terms'."
                )

        discovery = source.get("discovery")
        if not isinstance(discovery, dict):
            errors.append(f"{prefix}.discovery es obligatorio.")
        else:
            discovery_record = cast(dict[str, object], discovery)
            if discovery_record.get("action") != "package_search":
                errors.append(f"{prefix}.discovery.action debe ser 'package_search'.")
            if discovery_record.get("selection_mode") != "curated_allowlist":
                errors.append(
                    f"{prefix}.discovery.selection_mode debe ser 'curated_allowlist'."
                )
            if discovery_record.get("automatic_publication") is not False:
                errors.append(
                    f"{prefix}.discovery.automatic_publication debe ser false."
                )
            query_params = discovery_record.get("query_params")
            if not isinstance(query_params, dict) or not _is_non_empty_string(
                cast(dict[str, object], query_params), "fq"
            ):
                errors.append(f"{prefix}.discovery.query_params.fq es obligatorio.")

        interval = source.get("check_interval_days")
        if not isinstance(interval, int) or isinstance(interval, bool) or interval < 1:
            errors.append(f"{prefix}.check_interval_days debe ser un entero positivo.")

        status = source.get("status")
        if not isinstance(status, str) or status not in {"active", "inactive"}:
            errors.append(f"{prefix}.status debe ser 'active' o 'inactive'.")

        datasets = source.get("datasets")
        if not isinstance(datasets, list):
            errors.append(f"{prefix}.datasets debe ser una lista.")
        else:
            dataset_ids: set[str] = set()
            package_ids: set[str] = set()
            resource_ids: set[str] = set()
            source_resource_ids: set[str] = set()
            for dataset_index, dataset in enumerate(datasets):
                _validate_dataset(
                    dataset,
                    f"{prefix}.datasets[{dataset_index}]",
                    source_mode,
                    general_license,
                    dataset_ids,
                    package_ids,
                    resource_ids,
                    source_resource_ids,
                    errors,
                )

    if errors:
        raise RegistryValidationError("\n".join(errors))


def load_registry(path: Path) -> dict[str, object]:
    """Lee un registro JSON y valida su contrato."""
    try:
        payload: object = json.loads(path.read_text(encoding="utf-8"))
    except OSError as exc:
        raise RegistryValidationError(f"No se puede leer {path}: {exc}") from exc
    except json.JSONDecodeError as exc:
        raise RegistryValidationError(f"JSON no válido en {path}: {exc}") from exc

    validate_registry(payload)
    return cast(dict[str, object], payload)


def main() -> int:
    """Punto de entrada para validar el registro desde la línea de comandos."""
    parser = argparse.ArgumentParser(description="Valida el registro de fuentes.")
    parser.add_argument(
        "registry",
        nargs="?",
        type=Path,
        default=Path("sources/ayuntamiento-cordoba/source.json"),
        help="Ruta al registro JSON.",
    )
    args = parser.parse_args()

    try:
        load_registry(args.registry)
    except RegistryValidationError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print(f"OK: registro válido ({args.registry})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
