"""Resuelve la licencia efectiva de un recurso del registro de fuentes."""

from __future__ import annotations

from typing import cast

from qurtuba_geohub_data.registry import RegistryValidationError, validate_registry


def _find_source(payload: dict[str, object], source_id: str) -> dict[str, object]:
    sources = payload.get("sources")
    if isinstance(sources, list):
        for source in sources:
            if isinstance(source, dict) and source.get("id") == source_id:
                return cast(dict[str, object], source)
    raise RegistryValidationError(f"No se encuentra la fuente '{source_id}'.")


def _find_resource(source: dict[str, object], resource_id: str) -> dict[str, object]:
    datasets = source.get("datasets")
    if isinstance(datasets, list):
        for dataset in datasets:
            if not isinstance(dataset, dict):
                continue
            resources = dataset.get("resources")
            if not isinstance(resources, list):
                continue
            for resource in resources:
                if isinstance(resource, dict) and resource.get("id") == resource_id:
                    return cast(dict[str, object], resource)
    raise RegistryValidationError(
        f"No se encuentra el recurso '{resource_id}' en la fuente."
    )


def _general_license(source: dict[str, object]) -> dict[str, object]:
    policy = source.get("license_policy")
    if not isinstance(policy, dict):
        raise RegistryValidationError("La fuente no declara license_policy.")
    general_license = policy.get("general_license")
    if not isinstance(general_license, dict):
        raise RegistryValidationError("La fuente no declara general_license.")
    return cast(dict[str, object], general_license)


def resolve_license(
    payload: dict[str, object],
    source_id: str,
    resource_id: str,
) -> dict[str, object]:
    """Devuelve la licencia efectiva de un recurso que cumple el contrato.

    Para ``verified_by_general_terms`` la evidencia procede de la política de la
    fuente; para el resto de estados se conservan los datos del recurso. La
    función valida el registro completo antes de resolver y no inventa una
    licencia cuando el estado es pendiente, restringido o desconocido.
    """
    validate_registry(payload)
    source = _find_source(payload, source_id)
    resource = _find_resource(source, resource_id)

    license_info = resource.get("license")
    if not isinstance(license_info, dict):
        raise RegistryValidationError(
            f"El recurso '{resource_id}' no declara licencia."
        )
    license_record = cast(dict[str, object], license_info)
    status = license_record.get("status")
    if not isinstance(status, str):
        raise RegistryValidationError(
            f"El recurso '{resource_id}' no declara estado de licencia."
        )

    resolved: dict[str, object] = {
        "status": status,
        "attribution": resource.get("attribution"),
        "source": "resource",
        "exclusion": license_record.get("exclusion"),
    }

    if status == "verified":
        resolved.update(
            {
                "identifier": license_record.get("identifier"),
                "evidence_url": license_record.get("evidence_url"),
                "reviewed_at": license_record.get("reviewed_at"),
            }
        )
    elif status == "verified_by_general_terms":
        general_license = _general_license(source)
        resolved.update(
            {
                "identifier": general_license.get("identifier"),
                "name": general_license.get("name"),
                "evidence_url": general_license.get("evidence_url"),
                "evidence_checked_at": general_license.get("evidence_checked_at"),
                "conditions": general_license.get("conditions"),
                "source": "general_terms",
            }
        )
        if "exclusion_reason" in license_record:
            resolved["exclusion_reason"] = license_record.get("exclusion_reason")

    return resolved
