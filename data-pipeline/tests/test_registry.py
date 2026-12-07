import json
from pathlib import Path

import pytest

from qurtuba_geohub_data.registry import (
    RegistryValidationError,
    load_registry,
    validate_registry,
)


@pytest.fixture
def valid_registry() -> dict[str, object]:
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
                    "mode": "per_resource",
                    "require_verified_for_local_publication": True,
                    "unknown_license_mode": "external_reference_only",
                },
                "discovery": {
                    "action": "package_search",
                    "query_params": {"fq": "res_format:GeoJSON", "rows": 100},
                    "selection_mode": "curated_allowlist",
                    "automatic_publication": False,
                },
                "check_interval_days": 30,
                "status": "active",
                "datasets": [],
            }
        ],
    }


def test_valid_registry_is_accepted(valid_registry: dict[str, object]) -> None:
    validate_registry(valid_registry)


def test_missing_attribution_is_rejected(valid_registry: dict[str, object]) -> None:
    source = valid_registry["sources"][0]  # type: ignore[index]
    assert isinstance(source, dict)
    source["attribution"] = ""

    with pytest.raises(RegistryValidationError, match="attribution es obligatorio"):
        validate_registry(valid_registry)


def test_missing_license_policy_is_rejected(
    valid_registry: dict[str, object],
) -> None:
    source = valid_registry["sources"][0]  # type: ignore[index]
    assert isinstance(source, dict)
    source.pop("license_policy")

    with pytest.raises(RegistryValidationError, match="license_policy es obligatorio"):
        validate_registry(valid_registry)


def test_duplicate_source_ids_are_rejected(
    valid_registry: dict[str, object],
) -> None:
    sources = valid_registry["sources"]
    assert isinstance(sources, list)
    sources.append(sources[0])

    with pytest.raises(RegistryValidationError, match="está duplicado"):
        validate_registry(valid_registry)


def test_local_publication_requires_verified_license_policy(
    valid_registry: dict[str, object],
) -> None:
    sources = valid_registry["sources"]
    assert isinstance(sources, list)
    source = sources[0]
    assert isinstance(source, dict)
    policy = source["license_policy"]
    assert isinstance(policy, dict)
    policy["require_verified_for_local_publication"] = False

    with pytest.raises(RegistryValidationError, match="debe ser true"):
        validate_registry(valid_registry)


def test_load_registry_reads_and_validates_json(tmp_path: Path) -> None:
    registry_path = tmp_path / "source.json"
    registry_path.write_text(
        json.dumps(
            {
                "schema_version": "1.0",
                "sources": [
                    {
                        "id": "source",
                        "name": "Source",
                        "organization": "Organization",
                        "catalog_type": "ckan",
                        "base_url": "https://example.org",
                        "api_base_url": "https://example.org/api/3/action",
                        "attribution": "Organization",
                        "license_policy": {
                            "mode": "per_resource",
                            "require_verified_for_local_publication": True,
                            "unknown_license_mode": "external_reference_only",
                        },
                        "discovery": {
                            "action": "package_search",
                            "query_params": {"fq": "res_format:GeoJSON"},
                            "selection_mode": "curated_allowlist",
                            "automatic_publication": False,
                        },
                        "check_interval_days": 30,
                        "status": "active",
                        "datasets": [],
                    }
                ],
            }
        ),
        encoding="utf-8",
    )

    loaded = load_registry(registry_path)

    assert loaded["schema_version"] == "1.0"


def test_malformed_status_is_rejected(valid_registry: dict[str, object]) -> None:
    sources = valid_registry["sources"]
    assert isinstance(sources, list)
    source = sources[0]
    assert isinstance(source, dict)
    source["status"] = []

    with pytest.raises(RegistryValidationError, match="status debe ser"):
        validate_registry(valid_registry)


def valid_resource(**overrides: object) -> dict[str, object]:
    resource: dict[str, object] = {
        "id": "qurtuba-zonas-verdes",
        "resource_id": "ckan-resource-001",
        "name": "Zonas verdes",
        "url": "https://example.org/zonas-verdes.geojson",
        "format": "GeoJSON",
        "integration_mode": "local_copy",
        "attribution": "Ayuntamiento de Córdoba",
        "metadata_publication_allowed": True,
        "license": {
            "status": "verified",
            "identifier": "CC-BY-4.0",
            "evidence_url": "https://example.org/licencia",
            "reviewed_at": "2026-12-07",
        },
        "permissions": {
            "download": True,
            "redistribute": True,
            "transform": True,
        },
    }
    resource.update(overrides)
    return resource


def add_valid_dataset(
    registry: dict[str, object],
    resource: dict[str, object] | None = None,
) -> None:
    sources = registry["sources"]
    assert isinstance(sources, list)
    source = sources[0]
    assert isinstance(source, dict)
    source["datasets"] = [
        {
            "id": "zonas-verdes",
            "package_id": "ckan-package-001",
            "package_name": "zonas-verdes",
            "title": "Zonas verdes de Córdoba",
            "source_url": "https://example.org/dataset/zonas-verdes",
            "resources": [resource or valid_resource()],
        }
    ]


def test_complete_dataset_and_resource_are_accepted(
    valid_registry: dict[str, object],
) -> None:
    add_valid_dataset(valid_registry)

    validate_registry(valid_registry)


def test_resource_without_license_is_rejected(
    valid_registry: dict[str, object],
) -> None:
    resource = valid_resource()
    resource.pop("license")
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(RegistryValidationError, match="license debe ser un objeto"):
        validate_registry(valid_registry)


def test_local_copy_requires_verified_license(
    valid_registry: dict[str, object],
) -> None:
    resource = valid_resource(
        license={
            "status": "pending",
            "identifier": "",
            "evidence_url": "",
            "reviewed_at": "",
        }
    )
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="una integración local requiere license.status='verified'",
    ):
        validate_registry(valid_registry)


def test_local_copy_requires_download_and_redistribution_permissions(
    valid_registry: dict[str, object],
) -> None:
    resource = valid_resource(
        permissions={"download": True, "redistribute": False, "transform": True}
    )
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="una integración local requiere permissions.redistribute=true",
    ):
        validate_registry(valid_registry)


def test_local_derivative_requires_transformation_permission(
    valid_registry: dict[str, object],
) -> None:
    resource = valid_resource(
        integration_mode="local_derivative",
        permissions={"download": True, "redistribute": True, "transform": False},
    )
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="una integración derivada requiere permissions.transform=true",
    ):
        validate_registry(valid_registry)


def test_external_reference_can_have_unknown_license_if_metadata_is_allowed(
    valid_registry: dict[str, object],
) -> None:
    resource = valid_resource(
        integration_mode="external_reference",
        license={"status": "unknown"},
        permissions={"download": False, "redistribute": False, "transform": False},
    )
    add_valid_dataset(valid_registry, resource)

    validate_registry(valid_registry)


def test_resource_metadata_must_be_allowed_for_catalogue(
    valid_registry: dict[str, object],
) -> None:
    resource = valid_resource(metadata_publication_allowed=False)
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="metadata_publication_allowed debe ser true",
    ):
        validate_registry(valid_registry)


def test_duplicate_resource_ids_are_rejected(
    valid_registry: dict[str, object],
) -> None:
    first = valid_resource()
    second = valid_resource(id="another-qurtuba-id")
    add_valid_dataset(valid_registry, first)
    source = valid_registry["sources"][0]  # type: ignore[index]
    assert isinstance(source, dict)
    datasets = source["datasets"]
    assert isinstance(datasets, list)
    dataset = datasets[0]
    assert isinstance(dataset, dict)
    dataset["resources"] = [first, second]

    with pytest.raises(
        RegistryValidationError, match="resources\\[1\\].resource_id está duplicado"
    ):
        validate_registry(valid_registry)


def test_dataset_without_resources_is_rejected(
    valid_registry: dict[str, object],
) -> None:
    add_valid_dataset(valid_registry)
    source = valid_registry["sources"][0]  # type: ignore[index]
    assert isinstance(source, dict)
    datasets = source["datasets"]
    assert isinstance(datasets, list)
    dataset = datasets[0]
    assert isinstance(dataset, dict)
    dataset["resources"] = []

    with pytest.raises(
        RegistryValidationError,
        match="resources debe contener al menos un recurso",
    ):
        validate_registry(valid_registry)
