import pytest

from qurtuba_geohub_data.licenses import resolve_license
from qurtuba_geohub_data.registry import RegistryValidationError

GENERAL_ATTRIBUTION = "Información obtenida del Portal del Ayuntamiento de Córdoba"


def build_registry() -> dict[str, object]:
    return {
        "schema_version": "1.0",
        "sources": [
            {
                "id": "test-ckan",
                "name": "Catálogo de prueba",
                "organization": "Organismo de prueba",
                "catalog_type": "ckan",
                "base_url": "https://example.org/ckan",
                "api_base_url": "https://example.org/ckan/api/3/action",
                "attribution": "Organismo de prueba",
                "license_policy": {
                    "mode": "general_terms",
                    "require_verified_for_local_publication": True,
                    "unknown_license_mode": "external_reference_only",
                    "general_license": {
                        "identifier": "CC-BY-3.0",
                        "name": "Creative Commons Atribución 3.0",
                        "evidence_url": "https://example.org/aviso-legal",
                        "evidence_checked_at": "2026-12-08",
                        "attribution": GENERAL_ATTRIBUTION,
                        "conditions": (
                            "Citar la fuente y mantener la obligación en los derivados."
                        ),
                    },
                },
                "discovery": {
                    "action": "package_search",
                    "query_params": {"fq": "res_format:GeoJSON", "rows": 100},
                    "selection_mode": "curated_allowlist",
                    "automatic_publication": False,
                },
                "check_interval_days": 30,
                "status": "active",
                "datasets": [
                    {
                        "id": "zonas-verdes",
                        "package_id": "ckan-package-001",
                        "package_name": "zonas-verdes",
                        "title": "Zonas verdes de Córdoba",
                        "source_url": "https://example.org/dataset/zonas-verdes",
                        "resources": [
                            {
                                "id": "qurtuba-zonas-verdes",
                                "resource_id": "ckan-resource-001",
                                "name": "Zonas verdes",
                                "url": "https://example.org/zonas-verdes.geojson",
                                "format": "GeoJSON",
                                "integration_mode": "local_copy",
                                "attribution": GENERAL_ATTRIBUTION,
                                "metadata_publication_allowed": True,
                                "license": {
                                    "status": "verified_by_general_terms",
                                },
                                "permissions": {
                                    "download": True,
                                    "redistribute": True,
                                    "transform": True,
                                },
                            }
                        ],
                    }
                ],
            }
        ],
    }


def get_resource(registry: dict[str, object]) -> dict[str, object]:
    sources = registry["sources"]
    assert isinstance(sources, list)
    source = sources[0]
    assert isinstance(source, dict)
    datasets = source["datasets"]
    assert isinstance(datasets, list)
    dataset = datasets[0]
    assert isinstance(dataset, dict)
    resources = dataset["resources"]
    assert isinstance(resources, list)
    resource = resources[0]
    assert isinstance(resource, dict)
    return resource


def test_resolve_general_terms_license() -> None:
    resolved = resolve_license(build_registry(), "test-ckan", "qurtuba-zonas-verdes")

    assert resolved["identifier"] == "CC-BY-3.0"
    assert resolved["name"] == "Creative Commons Atribución 3.0"
    assert resolved["evidence_url"] == "https://example.org/aviso-legal"
    assert resolved["evidence_checked_at"] == "2026-12-08"
    assert resolved["attribution"] == GENERAL_ATTRIBUTION
    assert resolved["source"] == "general_terms"
    assert resolved["exclusion"] is None


def test_resolve_excluded_license() -> None:
    registry = build_registry()
    resource = get_resource(registry)
    resource["integration_mode"] = "external_reference"
    resource["license"] = {
        "status": "verified_by_general_terms",
        "exclusion": "personal_data",
        "exclusion_reason": "El recurso contiene datos personales.",
    }
    resource["permissions"] = {
        "download": False,
        "redistribute": False,
        "transform": False,
    }

    resolved = resolve_license(registry, "test-ckan", "qurtuba-zonas-verdes")

    assert resolved["exclusion"] == "personal_data"
    assert resolved["exclusion_reason"] == "El recurso contiene datos personales."
    assert resolved["source"] == "general_terms"


def test_resolve_pending_license_does_not_invent_license() -> None:
    registry = build_registry()
    resource = get_resource(registry)
    resource["integration_mode"] = "external_reference"
    resource["license"] = {"status": "pending"}
    resource["permissions"] = {
        "download": False,
        "redistribute": False,
        "transform": False,
    }

    resolved = resolve_license(registry, "test-ckan", "qurtuba-zonas-verdes")

    assert resolved["status"] == "pending"
    assert resolved["source"] == "resource"
    assert "identifier" not in resolved


def test_resolve_verified_license_uses_resource_evidence() -> None:
    registry = build_registry()
    resource = get_resource(registry)
    resource["license"] = {
        "status": "verified",
        "identifier": "CC-BY-4.0",
        "evidence_url": "https://example.org/licencia",
        "reviewed_at": "2026-12-07",
    }

    resolved = resolve_license(registry, "test-ckan", "qurtuba-zonas-verdes")

    assert resolved["status"] == "verified"
    assert resolved["identifier"] == "CC-BY-4.0"
    assert resolved["evidence_url"] == "https://example.org/licencia"
    assert resolved["reviewed_at"] == "2026-12-07"
    assert resolved["source"] == "resource"


def test_resolve_unknown_source_raises() -> None:
    with pytest.raises(
        RegistryValidationError,
        match="No se encuentra la fuente",
    ):
        resolve_license(build_registry(), "missing", "qurtuba-zonas-verdes")


def test_resolve_unknown_resource_raises() -> None:
    with pytest.raises(
        RegistryValidationError,
        match="No se encuentra el recurso",
    ):
        resolve_license(build_registry(), "test-ckan", "missing")


def test_resolve_invalid_registry_raises() -> None:
    registry = build_registry()
    sources = registry["sources"]
    assert isinstance(sources, list)
    source = sources[0]
    assert isinstance(source, dict)
    policy = source["license_policy"]
    assert isinstance(policy, dict)
    policy.pop("general_license")

    with pytest.raises(
        RegistryValidationError,
        match="general_license es obligatorio",
    ):
        resolve_license(registry, "test-ckan", "qurtuba-zonas-verdes")
