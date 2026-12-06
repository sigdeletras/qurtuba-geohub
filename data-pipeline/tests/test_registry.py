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
