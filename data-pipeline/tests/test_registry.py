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


def test_malformed_url_is_rejected(valid_registry: dict[str, object]) -> None:
    resource = valid_resource(url="http://[::1")
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(RegistryValidationError, match="url debe ser una URL HTTP"):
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


GENERAL_ATTRIBUTION = "Información obtenida del Portal del Ayuntamiento de Córdoba"


def enable_general_terms(registry: dict[str, object]) -> None:
    sources = registry["sources"]
    assert isinstance(sources, list)
    source = sources[0]
    assert isinstance(source, dict)
    source["license_policy"] = {
        "mode": "general_terms",
        "require_verified_for_local_publication": True,
        "unknown_license_mode": "external_reference_only",
        "general_license": {
            "identifier": "CC-BY-3.0",
            "name": "Creative Commons Atribución 3.0",
            "evidence_url": "https://example.org/aviso-legal",
            "evidence_checked_at": "2026-12-08",
            "attribution": GENERAL_ATTRIBUTION,
            "conditions": "Citar la fuente y mantener la obligación en los derivados.",
        },
    }


def general_terms_resource(**overrides: object) -> dict[str, object]:
    resource = valid_resource(attribution=GENERAL_ATTRIBUTION)
    resource["license"] = {"status": "verified_by_general_terms"}
    resource.update(overrides)
    return resource


def test_general_terms_source_with_resource_is_accepted(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    add_valid_dataset(valid_registry, general_terms_resource())

    validate_registry(valid_registry)


def test_general_terms_requires_general_license(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    source = valid_registry["sources"][0]  # type: ignore[index]
    assert isinstance(source, dict)
    policy = source["license_policy"]
    assert isinstance(policy, dict)
    policy.pop("general_license")
    add_valid_dataset(valid_registry, general_terms_resource())

    with pytest.raises(
        RegistryValidationError,
        match="general_license es obligatorio",
    ):
        validate_registry(valid_registry)


@pytest.mark.parametrize(
    ("field", "message"),
    [
        ("identifier", "identifier es obligatorio"),
        ("name", "name es obligatorio"),
        ("evidence_url", "evidence_url debe ser una URL HTTP\\(S\\) válida"),
        ("evidence_checked_at", "evidence_checked_at debe ser una fecha ISO"),
        ("attribution", "attribution es obligatorio"),
        ("conditions", "conditions es obligatorio"),
    ],
)
def test_general_license_requires_complete_fields(
    valid_registry: dict[str, object],
    field: str,
    message: str,
) -> None:
    enable_general_terms(valid_registry)
    source = valid_registry["sources"][0]  # type: ignore[index]
    assert isinstance(source, dict)
    policy = source["license_policy"]
    assert isinstance(policy, dict)
    general_license = policy["general_license"]
    assert isinstance(general_license, dict)
    general_license.pop(field)

    with pytest.raises(RegistryValidationError, match=message):
        validate_registry(valid_registry)


def test_general_license_requires_iso_date(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    source = valid_registry["sources"][0]  # type: ignore[index]
    assert isinstance(source, dict)
    policy = source["license_policy"]
    assert isinstance(policy, dict)
    general_license = policy["general_license"]
    assert isinstance(general_license, dict)
    general_license["evidence_checked_at"] = "2026-13-01"

    with pytest.raises(
        RegistryValidationError,
        match="evidence_checked_at debe ser una fecha ISO",
    ):
        validate_registry(valid_registry)


def test_general_license_is_rejected_for_per_resource_policy(
    valid_registry: dict[str, object],
) -> None:
    source = valid_registry["sources"][0]  # type: ignore[index]
    assert isinstance(source, dict)
    policy = source["license_policy"]
    assert isinstance(policy, dict)
    policy["general_license"] = {"identifier": "CC-BY-3.0"}

    with pytest.raises(
        RegistryValidationError,
        match="solo se admite cuando mode='general_terms'",
    ):
        validate_registry(valid_registry)


def test_general_terms_status_requires_general_terms_policy(
    valid_registry: dict[str, object],
) -> None:
    add_valid_dataset(valid_registry, general_terms_resource())

    with pytest.raises(
        RegistryValidationError,
        match="requiere license_policy.mode='general_terms'",
    ):
        validate_registry(valid_registry)


def test_general_terms_resource_allows_local_copy(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    add_valid_dataset(valid_registry, general_terms_resource())

    validate_registry(valid_registry)


def test_general_terms_local_copy_requires_redistribution(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    resource = general_terms_resource(
        permissions={"download": True, "redistribute": False, "transform": True}
    )
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="una integración local requiere permissions.redistribute=true",
    ):
        validate_registry(valid_registry)


def test_general_terms_derivative_requires_transformation(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    resource = general_terms_resource(
        integration_mode="local_derivative",
        permissions={"download": True, "redistribute": True, "transform": False},
    )
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="una integración derivada requiere permissions.transform=true",
    ):
        validate_registry(valid_registry)


def test_excluded_resource_is_accepted_as_external_reference(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    resource = general_terms_resource(
        integration_mode="external_reference",
        license={
            "status": "verified_by_general_terms",
            "exclusion": "personal_data",
            "exclusion_reason": "El recurso contiene datos personales.",
        },
        permissions={"download": False, "redistribute": False, "transform": False},
    )
    add_valid_dataset(valid_registry, resource)

    validate_registry(valid_registry)


def test_excluded_resource_cannot_be_local(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    resource = general_terms_resource(
        license={
            "status": "verified_by_general_terms",
            "exclusion": "third_party_rights",
            "exclusion_reason": "Contenido de terceros.",
        },
        permissions={"download": False, "redistribute": False, "transform": False},
    )
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="una exclusión requiere integration_mode='external_reference'",
    ):
        validate_registry(valid_registry)


def test_excluded_resource_requires_disabled_permissions(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    resource = general_terms_resource(
        integration_mode="external_reference",
        license={
            "status": "verified_by_general_terms",
            "exclusion": "logos_and_coats_of_arms",
            "exclusion_reason": "Incluye el escudo municipal.",
        },
        permissions={"download": True, "redistribute": False, "transform": False},
    )
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="una exclusión requiere permissions.download=false",
    ):
        validate_registry(valid_registry)


def test_excluded_resource_requires_reason(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    resource = general_terms_resource(
        integration_mode="external_reference",
        license={
            "status": "verified_by_general_terms",
            "exclusion": "other",
        },
        permissions={"download": False, "redistribute": False, "transform": False},
    )
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="exclusion_reason es obligatorio",
    ):
        validate_registry(valid_registry)


def test_unknown_exclusion_code_is_rejected(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    resource = general_terms_resource(
        integration_mode="external_reference",
        license={
            "status": "verified_by_general_terms",
            "exclusion": "sensitive_content",
            "exclusion_reason": "Motivo.",
        },
        permissions={"download": False, "redistribute": False, "transform": False},
    )
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="license.exclusion debe ser",
    ):
        validate_registry(valid_registry)


def test_general_terms_attribution_must_match(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    resource = general_terms_resource(attribution="Ayuntamiento de Córdoba")
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="attribution debe coincidir",
    ):
        validate_registry(valid_registry)


def test_general_terms_evidence_must_not_be_duplicated(
    valid_registry: dict[str, object],
) -> None:
    enable_general_terms(valid_registry)
    resource = general_terms_resource(
        license={
            "status": "verified_by_general_terms",
            "evidence_url": "https://example.org/aviso-legal",
        }
    )
    add_valid_dataset(valid_registry, resource)

    with pytest.raises(
        RegistryValidationError,
        match="no debe declararse",
    ):
        validate_registry(valid_registry)


def test_municipal_source_is_valid() -> None:
    path = (
        Path(__file__).resolve().parents[1]
        / "sources"
        / "ayuntamiento-cordoba"
        / "source.json"
    )

    loaded = load_registry(path)

    assert loaded["schema_version"] == "1.0"


def test_municipal_source_resources_and_exclusion() -> None:
    path = (
        Path(__file__).resolve().parents[1]
        / "sources"
        / "ayuntamiento-cordoba"
        / "source.json"
    )
    source = load_registry(path)["sources"][0]  # type: ignore[index]
    datasets = source["datasets"]
    resources = [r for d in datasets for r in d["resources"]]
    local = [r for r in resources if r["integration_mode"] == "local_copy"]
    excluded = [r for r in resources if r["integration_mode"] != "local_copy"]

    assert len(datasets) == 11
    assert len(local) == 36
    assert [r["id"] for r in excluded] == ["centros-deportivos-visualizacion"]
    assert excluded[0]["license"]["exclusion"] == "personal_data"
    assert excluded[0]["license"]["exclusion_reason"]
    assert not any(excluded[0]["permissions"].values())
    for resource in local:
        assert resource["resource_id"]
        assert resource["license"] == {"status": "verified_by_general_terms"}
        assert resource["attribution"] == (
            "Información obtenida del Portal del Ayuntamiento de Córdoba"
        )
        assert all(resource["permissions"].values())
