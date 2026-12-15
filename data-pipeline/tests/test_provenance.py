import copy
import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pytest

from qurtuba_geohub_data import provenance as provenance_module
from qurtuba_geohub_data.licenses import resolve_license
from qurtuba_geohub_data.provenance import (
    ProvenanceError,
    ProvenanceSummary,
    generate_provenance,
    main,
    validate_provenance,
)

LOCAL_CONTENT = b'{"type":"FeatureCollection","features":[]}'
FIXED_CLOCK = datetime(2026, 1, 3, 4, 5, 6, tzinfo=UTC)


def make_registry() -> dict[str, Any]:
    return {
        "schema_version": "1.0",
        "sources": [
            {
                "id": "test-source",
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
                        "identifier": "CC-BY-4.0",
                        "name": "Creative Commons Atribución 4.0",
                        "evidence_url": "https://example.org/license",
                        "evidence_checked_at": "2026-01-01",
                        "attribution": "Información de prueba",
                        "conditions": "Citar la fuente y no desnaturalizar.",
                    },
                },
                "discovery": {
                    "action": "package_search",
                    "query_params": {
                        "fq": "res_format:GeoJSON",
                        "rows": 10,
                    },
                    "selection_mode": "curated_allowlist",
                    "automatic_publication": False,
                },
                "check_interval_days": 30,
                "status": "active",
                "datasets": [
                    {
                        "id": "dataset-a",
                        "package_id": "pkg-a-uuid",
                        "package_name": "dataset-a",
                        "title": "Dataset A",
                        "source_url": "https://example.org/ckan/dataset/dataset-a",
                        "resources": [
                            {
                                "id": "local-resource",
                                "resource_id": "ckan-local-uuid",
                                "name": "Recurso local",
                                "url": (
                                    "https://example.org/ckan/dataset/pkg-a-uuid/"
                                    "resource/ckan-local-uuid/download/data.geojson"
                                ),
                                "format": "GeoJSON",
                                "integration_mode": "local_copy",
                                "attribution": "Información de prueba",
                                "metadata_publication_allowed": True,
                                "license": {
                                    "status": "verified_by_general_terms",
                                },
                                "permissions": {
                                    "download": True,
                                    "redistribute": True,
                                    "transform": True,
                                },
                            },
                            {
                                "id": "external-resource",
                                "resource_id": "ckan-external-uuid",
                                "name": "Recurso externo",
                                "url": "https://example.org/external/map.geojson",
                                "format": "GeoJSON",
                                "integration_mode": "external_reference",
                                "attribution": "Organismo de prueba",
                                "metadata_publication_allowed": True,
                                "license": {"status": "pending"},
                                "permissions": {
                                    "download": False,
                                    "redistribute": False,
                                    "transform": False,
                                },
                            },
                        ],
                    }
                ],
            }
        ],
    }


def _write_json(path: Path, payload: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )


def build_manifest_payload(
    manifest_dir: Path,
    registry: dict[str, Any],
    *,
    contents: dict[str, bytes] | None = None,
    captured_at: str = "2026-01-02T03:04:05Z",
    pipeline_version: str = "0.1.0",
) -> dict[str, Any]:
    entries: list[dict[str, Any]] = []
    for source in registry["sources"]:
        for dataset in source["datasets"]:
            for resource in dataset["resources"]:
                entry: dict[str, Any] = {
                    "source_id": source["id"],
                    "source_organization": source["organization"],
                    "dataset_id": dataset["id"],
                    "dataset_title": dataset["title"],
                    "package_id": dataset["package_id"],
                    "package_name": dataset["package_name"],
                    "resource_id": resource["id"],
                    "ckan_resource_id": resource["resource_id"],
                    "name": resource["name"],
                    "format": resource["format"],
                    "integration_mode": resource["integration_mode"],
                    "url": resource["url"],
                    "attribution": "Atribución antigua del manifiesto",
                    "license": {"status": "old-manifest-license"},
                }
                mode = resource["integration_mode"]
                if mode == "local_copy":
                    content = (contents or {}).get(resource["id"], LOCAL_CONTENT)
                    relative_file = (
                        f"{source['id']}/{dataset['id']}/{resource['id']}.geojson"
                    )
                    capture_path = manifest_dir / relative_file
                    capture_path.parent.mkdir(parents=True, exist_ok=True)
                    capture_path.write_bytes(content)
                    entry.update(
                        {
                            "status": "captured",
                            "file": relative_file,
                            "bytes": len(content),
                            "sha256": hashlib.sha256(content).hexdigest(),
                            "content_type": "application/geo+json",
                            "format_detected": "geojson",
                            "captured_at": captured_at,
                        }
                    )
                elif mode == "external_reference":
                    entry["status"] = "external_reference"
                entries.append(entry)
    return {
        "schema_version": "1.0",
        "pipeline_version": pipeline_version,
        "resources": entries,
    }


def setup_inputs(
    tmp_path: Path,
    registry: dict[str, Any] | None = None,
    *,
    contents: dict[str, bytes] | None = None,
) -> tuple[dict[str, Any], Path, Path, Path]:
    active_registry = registry if registry is not None else make_registry()
    manifest_dir = tmp_path / "collector"
    manifest_dir.mkdir(parents=True, exist_ok=True)
    manifest_payload = build_manifest_payload(
        manifest_dir, active_registry, contents=contents
    )
    manifest_path = manifest_dir / "manifest.json"
    _write_json(manifest_path, manifest_payload)
    output_dir = tmp_path / "provenance"
    return active_registry, manifest_path, output_dir, tmp_path


def load_output(output_dir: Path, source_id: str, dataset_id: str) -> dict[str, Any]:
    path = output_dir / source_id / f"{dataset_id}.json"
    return json.loads(path.read_text(encoding="utf-8"))


def test_generates_full_contract_with_local_and_external_resources(
    tmp_path: Path,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)

    summary = generate_provenance(
        registry, manifest_path, output_dir, clock=lambda: FIXED_CLOCK
    )

    expected_path = output_dir / "test-source" / "dataset-a.json"
    assert isinstance(summary, ProvenanceSummary)
    assert summary.output_dir == output_dir
    assert summary.written == (expected_path,)
    assert summary.unchanged == ()

    raw = expected_path.read_text(encoding="utf-8")
    document = json.loads(raw)
    assert raw == (
        json.dumps(document, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    )
    assert document["schema_version"] == "1.0"
    assert document["generated_at"] == "2026-01-03T04:05:06Z"
    assert document["pipeline_version"] == "0.1.0"
    assert document["source"] == {
        "id": "test-source",
        "name": "Catálogo de prueba",
        "organization": "Organismo de prueba",
        "catalog_type": "ckan",
        "base_url": "https://example.org/ckan",
        "api_base_url": "https://example.org/ckan/api/3/action",
        "attribution": "Organismo de prueba",
        "check_interval_days": 30,
    }
    assert document["dataset"] == {
        "id": "dataset-a",
        "title": "Dataset A",
        "package_id": "pkg-a-uuid",
        "package_name": "dataset-a",
        "source_url": "https://example.org/ckan/dataset/dataset-a",
    }
    resources = document["resources"]
    assert [resource["resource_id"] for resource in resources] == [
        "external-resource",
        "local-resource",
    ]

    external = resources[0]
    assert external["ckan_resource_id"] == "ckan-external-uuid"
    assert external["name"] == "Recurso externo"
    assert external["integration_mode"] == "external_reference"
    assert external["status"] == "external_reference"
    assert external["capture"] is None
    assert external["license"] == resolve_license(
        registry, "test-source", "external-resource"
    )
    assert external["license"]["status"] == "pending"
    assert external["license"]["attribution"] == "Organismo de prueba"
    assert "identifier" not in external["license"]
    assert external["attribution"] == "Organismo de prueba"
    assert external["permissions"] == {
        "download": False,
        "redistribute": False,
        "transform": False,
    }
    assert external["source_modified_at"] is None
    assert external["transformations"] == []
    assert external["published_at"] is None

    local = resources[1]
    assert local["ckan_resource_id"] == "ckan-local-uuid"
    assert local["name"] == "Recurso local"
    assert local["integration_mode"] == "local_copy"
    assert local["status"] == "captured"
    assert local["attribution"] == "Información de prueba"
    assert local["license"] == resolve_license(
        registry, "test-source", "local-resource"
    )
    assert local["license"]["identifier"] == "CC-BY-4.0"
    assert local["license"]["name"] == "Creative Commons Atribución 4.0"
    assert local["license"]["source"] == "general_terms"
    assert local["permissions"] == {
        "download": True,
        "redistribute": True,
        "transform": True,
    }
    assert local["source_modified_at"] is None
    assert local["transformations"] == []
    assert local["published_at"] is None
    assert local["capture"] == {
        "file": "test-source/dataset-a/local-resource.geojson",
        "bytes": len(LOCAL_CONTENT),
        "sha256": hashlib.sha256(LOCAL_CONTENT).hexdigest(),
        "content_type": "application/geo+json",
        "format_detected": "geojson",
        "captured_at": "2026-01-02T03:04:05Z",
        "collection_pipeline_version": "0.1.0",
        "validation": {
            "status": "passed",
            "integrity_verified": True,
            "scope": "collector_structural",
        },
    }


def test_refreshes_registry_metadata_and_keeps_capture_facts(
    tmp_path: Path,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    generate_provenance(registry, manifest_path, output_dir, clock=lambda: FIXED_CLOCK)

    updated = copy.deepcopy(registry)
    source = updated["sources"][0]
    source["license_policy"]["general_license"]["identifier"] = "CC-BY-5.0"
    source["license_policy"]["general_license"]["name"] = "Licencia renovada"
    source["license_policy"]["general_license"]["attribution"] = "Atribución renovada"
    dataset = source["datasets"][0]
    dataset["title"] = "Título renovado"
    for resource in dataset["resources"]:
        resource["attribution"] = "Atribución renovada"
    local = dataset["resources"][0]
    local["name"] = "Recurso local renombrado"

    later_clock = datetime(2026, 2, 4, 5, 6, 7, tzinfo=UTC)
    summary = generate_provenance(
        updated, manifest_path, output_dir, clock=lambda: later_clock
    )

    assert len(summary.written) == 1
    document = load_output(output_dir, "test-source", "dataset-a")
    assert document["generated_at"] == "2026-02-04T05:06:07Z"
    assert document["dataset"]["title"] == "Título renovado"
    resources = {item["resource_id"]: item for item in document["resources"]}
    local_document = resources["local-resource"]
    assert local_document["name"] == "Recurso local renombrado"
    assert local_document["attribution"] == "Atribución renovada"
    assert local_document["license"]["identifier"] == "CC-BY-5.0"
    assert local_document["license"]["name"] == "Licencia renovada"
    assert local_document["license"]["attribution"] == "Atribución renovada"
    assert local_document["capture"] == {
        "file": "test-source/dataset-a/local-resource.geojson",
        "bytes": len(LOCAL_CONTENT),
        "sha256": hashlib.sha256(LOCAL_CONTENT).hexdigest(),
        "content_type": "application/geo+json",
        "format_detected": "geojson",
        "captured_at": "2026-01-02T03:04:05Z",
        "collection_pipeline_version": "0.1.0",
        "validation": {
            "status": "passed",
            "integrity_verified": True,
            "scope": "collector_structural",
        },
    }
    assert resources["external-resource"]["attribution"] == "Atribución renovada"


@pytest.mark.parametrize(
    ("mutate", "expected_fragment"),
    [
        (
            lambda payload, manifest_dir: payload["resources"].pop(0),
            "Falta la entrada",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"url": "https://example.org/other.geojson"}
            ),
            "url",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"integration_mode": "external_reference"}
            ),
            "integration_mode",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"dataset_id": "otro-dataset"}
            ),
            "dataset_id",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"status": "external_reference"}
            ),
            "status",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][1].update(
                {"status": "captured"}
            ),
            "status",
        ),
        (
            lambda payload, manifest_dir: payload["resources"].append(
                copy.deepcopy(payload["resources"][0])
            ),
            "duplicada",
        ),
        (
            lambda payload, manifest_dir: payload.update({"schema_version": "2.0"}),
            "schema_version",
        ),
        (
            lambda payload, manifest_dir: payload.update({"pipeline_version": " "}),
            "pipeline_version",
        ),
        (
            lambda payload, manifest_dir: payload.update({"resources": {}}),
            "resources",
        ),
        (
            lambda payload, manifest_dir: payload["resources"].append("no-objeto"),
            "no objetual",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].pop("source_id"),
            "source_id",
        ),
    ],
)
def test_manifest_contract_and_identity_errors_abort_without_writes(
    tmp_path: Path,
    mutate: Any,
    expected_fragment: str,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    payload = json.loads(manifest_path.read_text(encoding="utf-8"))
    mutate(payload, manifest_path.parent)
    _write_json(manifest_path, payload)

    with pytest.raises(ProvenanceError, match=expected_fragment):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


def test_missing_manifest_raises_controlled_error(tmp_path: Path) -> None:
    registry = make_registry()
    manifest_path = tmp_path / "missing" / "manifest.json"
    output_dir = tmp_path / "provenance"

    with pytest.raises(ProvenanceError, match="No se puede leer el manifiesto"):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


@pytest.mark.parametrize(
    "manifest_bytes",
    [
        b"{not-json",
        b"\xff\xfe\x00\x00",
        b"[]\n",
    ],
)
def test_corrupt_manifest_json_or_utf8_raises_controlled_error(
    tmp_path: Path, manifest_bytes: bytes
) -> None:
    registry = make_registry()
    manifest_dir = tmp_path / "collector"
    manifest_dir.mkdir()
    manifest_path = manifest_dir / "manifest.json"
    manifest_path.write_bytes(manifest_bytes)
    output_dir = tmp_path / "provenance"

    with pytest.raises(ProvenanceError):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


def test_invalid_registry_raises_controlled_error_before_writes(
    tmp_path: Path,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    registry["schema_version"] = "2.0"

    with pytest.raises(ProvenanceError, match="Registro no válido"):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


@pytest.mark.parametrize(
    ("mutate", "expected_fragment"),
    [
        (
            lambda resource: resource.update({"license": {"status": "pending"}}),
            "Registro no válido",
        ),
        (
            lambda resource: resource.update(
                {
                    "license": {
                        "status": "verified",
                        "identifier": "CC-BY-4.0",
                        "evidence_url": "https://example.org/license",
                        "reviewed_at": "2026-01-01",
                        "exclusion": "other",
                        "exclusion_reason": "Motivo",
                    },
                    "metadata_publication_allowed": True,
                    "permissions": {
                        "download": False,
                        "redistribute": False,
                        "transform": False,
                    },
                }
            ),
            "Registro no válido",
        ),
        (
            lambda resource: resource.update({"integration_mode": "local_derivative"}),
            "local_derivative",
        ),
    ],
)
def test_unauthorized_license_or_derivative_is_rejected(
    tmp_path: Path,
    mutate: Any,
    expected_fragment: str,
) -> None:
    registry = make_registry()
    mutate(registry["sources"][0]["datasets"][0]["resources"][0])
    manifest_dir = tmp_path / "collector"
    manifest_dir.mkdir()
    manifest_path = manifest_dir / "manifest.json"
    _write_json(
        manifest_path,
        {
            "schema_version": "1.0",
            "pipeline_version": "0.1.0",
            "resources": [],
        },
    )
    output_dir = tmp_path / "provenance"

    with pytest.raises(ProvenanceError, match=expected_fragment):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


def test_derivative_rejected_even_with_matching_manifest_entry(
    tmp_path: Path,
) -> None:
    registry = make_registry()
    resource = registry["sources"][0]["datasets"][0]["resources"][0]
    resource["integration_mode"] = "local_derivative"
    manifest_dir = tmp_path / "collector"
    manifest_dir.mkdir()
    manifest_payload = build_manifest_payload(manifest_dir, make_registry())
    manifest_payload["resources"][0]["integration_mode"] = "local_derivative"
    manifest_path = manifest_dir / "manifest.json"
    _write_json(manifest_path, manifest_payload)
    output_dir = tmp_path / "provenance"

    with pytest.raises(ProvenanceError, match="local_derivative"):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


@pytest.mark.parametrize(
    ("mutate", "expected_fragment"),
    [
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"file": "../escape.geojson"}
            ),
            "segura",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"file": "/abs.geojson"}
            ),
            "segura",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"file": "a/../../escape.geojson"}
            ),
            "inseguros",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"file": "a\\b.geojson"}
            ),
            "POSIX",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"file": "C:/escape.geojson"}
            ),
            "inseguros",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"file": "test-source//dataset-a/local-resource.geojson"}
            ),
            "inseguros",
        ),
        (
            lambda payload, manifest_dir: (
                manifest_dir / "test-source/dataset-a/local-resource.geojson"
            ).unlink(),
            "No existe",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"bytes": payload["resources"][0]["bytes"] + 1}
            ),
            "tamaño",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"sha256": "0" * 64}
            ),
            "SHA-256",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update({"bytes": 0}),
            "bytes",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"bytes": True}
            ),
            "bytes",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"sha256": "abc"}
            ),
            "sha256",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"captured_at": "2026-01-02 03:04:05"}
            ),
            "captured_at",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"captured_at": "2026-13-40T00:00:00Z"}
            ),
            "captured_at",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"format_detected": ""}
            ),
            "format_detected",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].update(
                {"content_type": 123}
            ),
            "content_type",
        ),
        (
            lambda payload, manifest_dir: payload["resources"][0].pop("content_type"),
            "content_type",
        ),
    ],
)
def test_capture_integrity_and_path_errors_abort_without_writes(
    tmp_path: Path,
    mutate: Any,
    expected_fragment: str,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    payload = json.loads(manifest_path.read_text(encoding="utf-8"))
    mutate(payload, manifest_path.parent)
    _write_json(manifest_path, payload)

    with pytest.raises(ProvenanceError, match=expected_fragment):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


def test_absolute_path_outside_manifest_directory_rejected_even_if_file_exists(
    tmp_path: Path,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    outside = tmp_path / "outside.geojson"
    outside.write_bytes(LOCAL_CONTENT)
    payload = json.loads(manifest_path.read_text(encoding="utf-8"))
    payload["resources"][0]["file"] = "../outside.geojson"
    _write_json(manifest_path, payload)

    with pytest.raises(ProvenanceError):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


@pytest.mark.parametrize(
    ("mutate_registry", "expected_fragment"),
    [
        (
            lambda registry: registry["sources"][0].update({"id": "../escape"}),
            "fuente",
        ),
        (
            lambda registry: registry["sources"][0]["datasets"][0].update(
                {"id": "Dataset Inválido"}
            ),
            "dataset",
        ),
    ],
)
def test_unsafe_ids_rejected_before_writes(
    tmp_path: Path,
    mutate_registry: Any,
    expected_fragment: str,
) -> None:
    registry = make_registry()
    mutate_registry(registry)
    manifest_dir = tmp_path / "collector"
    manifest_dir.mkdir()
    manifest_path = manifest_dir / "manifest.json"
    _write_json(
        manifest_path,
        {
            "schema_version": "1.0",
            "pipeline_version": "0.1.0",
            "resources": [],
        },
    )
    output_dir = tmp_path / "provenance"

    with pytest.raises(ProvenanceError, match=expected_fragment):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


def test_validation_of_all_datasets_completes_before_any_write(
    tmp_path: Path,
) -> None:
    registry = make_registry()
    second_dataset = copy.deepcopy(registry["sources"][0]["datasets"][0])
    second_dataset["id"] = "dataset-b"
    second_dataset["package_id"] = "pkg-b-uuid"
    second_dataset["package_name"] = "dataset-b"
    second_dataset["title"] = "Dataset B"
    second_dataset["source_url"] = "https://example.org/ckan/dataset/dataset-b"
    second_dataset["resources"] = [second_dataset["resources"][0]]
    second_dataset["resources"][0]["id"] = "local-b"
    second_dataset["resources"][0]["resource_id"] = "ckan-local-b-uuid"
    second_dataset["resources"][0]["url"] = (
        "https://example.org/ckan/dataset/pkg-b-uuid/"
        "resource/ckan-local-b-uuid/download/data-b.geojson"
    )
    registry["sources"][0]["datasets"].append(second_dataset)
    _, manifest_path, output_dir, _ = setup_inputs(tmp_path, registry)

    payload = json.loads(manifest_path.read_text(encoding="utf-8"))
    for entry in payload["resources"]:
        if entry["resource_id"] == "local-b":
            entry["sha256"] = "0" * 64
    _write_json(manifest_path, payload)

    with pytest.raises(ProvenanceError, match="SHA-256"):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


def test_reproducibility_preserves_generated_at_and_skips_rewrite(
    tmp_path: Path,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    first = generate_provenance(
        registry, manifest_path, output_dir, clock=lambda: FIXED_CLOCK
    )
    target = output_dir / "test-source" / "dataset-a.json"
    first_bytes = target.read_bytes()
    assert first.written == (target,)
    assert first.unchanged == ()

    second = generate_provenance(
        registry, manifest_path, output_dir, clock=lambda: FIXED_CLOCK
    )
    assert second.written == ()
    assert second.unchanged == (target,)
    assert target.read_bytes() == first_bytes

    document = json.loads(target.read_text(encoding="utf-8"))
    document["generated_at"] = "2020-01-01T00:00:00Z"
    _write_json(target, document)
    old_bytes = target.read_bytes()
    third = generate_provenance(
        registry,
        manifest_path,
        output_dir,
        clock=lambda: datetime(2026, 6, 7, 8, 9, 10, tzinfo=UTC),
    )
    assert third.written == ()
    assert third.unchanged == (target,)
    assert target.read_bytes() == old_bytes
    assert (
        json.loads(target.read_text(encoding="utf-8"))["generated_at"]
        == "2020-01-01T00:00:00Z"
    )


def test_invalid_or_different_existing_output_is_rewritten_atomically(
    tmp_path: Path,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    target = output_dir / "test-source" / "dataset-a.json"
    target.parent.mkdir(parents=True)
    target.write_bytes(b"\xff\xfe not utf8")
    first = generate_provenance(
        registry, manifest_path, output_dir, clock=lambda: FIXED_CLOCK
    )
    assert first.written == (target,)
    assert (
        load_output(output_dir, "test-source", "dataset-a")["schema_version"] == "1.0"
    )

    document = load_output(output_dir, "test-source", "dataset-a")
    document["dataset"]["title"] = "Contenido antiguo"
    _write_json(target, document)
    second = generate_provenance(
        registry,
        manifest_path,
        output_dir,
        clock=lambda: datetime(2026, 7, 8, 9, 10, 11, tzinfo=UTC),
    )
    assert second.written == (target,)
    assert second.unchanged == ()
    rewritten = load_output(output_dir, "test-source", "dataset-a")
    assert rewritten["dataset"]["title"] == "Dataset A"
    assert rewritten["generated_at"] == "2026-07-08T09:10:11Z"


@pytest.mark.parametrize(
    "case",
    [
        "generated_at_null",
        "capture_bytes_float",
        "integrity_int",
        "interval_float",
    ],
)
def test_existing_output_with_invalid_contract_is_rewritten(
    tmp_path: Path,
    case: str,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    generate_provenance(registry, manifest_path, output_dir, clock=lambda: FIXED_CLOCK)
    target = output_dir / "test-source" / "dataset-a.json"
    document = load_output(output_dir, "test-source", "dataset-a")
    local_capture = document["resources"][1]["capture"]
    if case == "generated_at_null":
        document["generated_at"] = None
    elif case == "capture_bytes_float":
        local_capture["bytes"] = float(local_capture["bytes"])
    elif case == "integrity_int":
        local_capture["validation"]["integrity_verified"] = 1
    else:
        document["source"]["check_interval_days"] = float(
            document["source"]["check_interval_days"]
        )
    _write_json(target, document)
    with pytest.raises(ProvenanceError):
        validate_provenance(document)

    summary = generate_provenance(
        registry,
        manifest_path,
        output_dir,
        clock=lambda: datetime(2026, 7, 8, 9, 10, 11, tzinfo=UTC),
    )

    assert summary.written == (target,)
    assert summary.unchanged == ()
    rewritten = load_output(output_dir, "test-source", "dataset-a")
    validate_provenance(rewritten)
    assert rewritten["generated_at"] == "2026-07-08T09:10:11Z"
    assert isinstance(rewritten["source"]["check_interval_days"], int)
    assert isinstance(rewritten["resources"][1]["capture"]["bytes"], int)
    assert (
        rewritten["resources"][1]["capture"]["validation"]["integrity_verified"] is True
    )


def test_existing_output_with_huge_integer_is_rewritten(tmp_path: Path) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    target = output_dir / "test-source" / "dataset-a.json"
    target.parent.mkdir(parents=True)
    target.write_text(
        '{"schema_version": "1.0", "extra": ' + "9" * 5000 + "}\n",
        encoding="utf-8",
        newline="\n",
    )

    summary = generate_provenance(
        registry, manifest_path, output_dir, clock=lambda: FIXED_CLOCK
    )

    assert summary.written == (target,)
    assert summary.unchanged == ()
    validate_provenance(load_output(output_dir, "test-source", "dataset-a"))


def test_existing_output_with_deeply_nested_json_is_rewritten(
    tmp_path: Path,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    target = output_dir / "test-source" / "dataset-a.json"
    target.parent.mkdir(parents=True)
    target.write_text(
        "[" * 3000 + "]" * 3000 + "\n",
        encoding="utf-8",
        newline="\n",
    )

    summary = generate_provenance(
        registry, manifest_path, output_dir, clock=lambda: FIXED_CLOCK
    )

    assert summary.written == (target,)
    assert summary.unchanged == ()
    validate_provenance(load_output(output_dir, "test-source", "dataset-a"))


def test_manifest_with_huge_integer_is_controlled_error(tmp_path: Path) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    manifest_path.write_text(
        '{"schema_version": "1.0", "pipeline_version": "0.1.0", '
        '"resources": [' + "9" * 5000 + "]}\n",
        encoding="utf-8",
        newline="\n",
    )

    with pytest.raises(ProvenanceError, match="JSON no válido"):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


def test_manifest_with_deeply_nested_json_is_controlled_error(
    tmp_path: Path,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    manifest_path.write_text(
        "[" * 3000 + "]" * 3000 + "\n",
        encoding="utf-8",
        newline="\n",
    )

    with pytest.raises(ProvenanceError, match="JSON no válido|no es un objeto JSON"):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


@pytest.mark.parametrize("case", ["pipeline_version", "content_type"])
def test_manifest_with_surrogate_is_controlled_error(
    tmp_path: Path,
    case: str,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    payload = json.loads(manifest_path.read_text(encoding="utf-8"))
    if case == "pipeline_version":
        payload["pipeline_version"] = "\ud800"
    else:
        for entry in payload["resources"]:
            if entry["resource_id"] == "local-resource":
                entry["content_type"] = "application/\ud800"
    manifest_path.write_text(
        json.dumps(payload, ensure_ascii=True, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )

    with pytest.raises(ProvenanceError, match="UTF-8"):
        generate_provenance(registry, manifest_path, output_dir)

    assert not output_dir.exists()


def test_replace_failure_leaves_previous_output_and_no_temp_files(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    target = output_dir / "test-source" / "dataset-a.json"
    target.parent.mkdir(parents=True)
    previous = b'{"previous": true}\n'
    target.write_bytes(previous)

    def failing_replace(source: object, destination: object) -> None:
        raise OSError("fallo simulado de reemplazo")

    monkeypatch.setattr(provenance_module.os, "replace", failing_replace)

    with pytest.raises(ProvenanceError, match="No se pudo escribir"):
        generate_provenance(registry, manifest_path, output_dir)

    assert target.read_bytes() == previous
    assert list(target.parent.glob(".provenance-*")) == []


def test_cli_generates_and_reports_written_and_unchanged(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    registry_path = tmp_path / "source.json"
    _write_json(registry_path, registry)

    code = main(
        [
            "--registry",
            str(registry_path),
            "--manifest",
            str(manifest_path),
            "--output-dir",
            str(output_dir),
        ]
    )
    captured = capsys.readouterr()
    assert code == 0
    assert "1 escritos, 0 sin cambios" in captured.out
    assert (output_dir / "test-source" / "dataset-a.json").is_file()
    assert captured.err == ""

    code = main(
        [
            "--registry",
            str(registry_path),
            "--manifest",
            str(manifest_path),
            "--output-dir",
            str(output_dir),
        ]
    )
    captured = capsys.readouterr()
    assert code == 0
    assert "0 escritos, 1 sin cambios" in captured.out
    assert "Traceback" not in captured.err


@pytest.mark.parametrize("case", ["missing_registry", "bad_registry", "bad_manifest"])
def test_cli_errors_return_code_one_without_traceback(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
    case: str,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    registry_path = tmp_path / "source.json"
    _write_json(registry_path, registry)

    if case == "missing_registry":
        registry_path = tmp_path / "missing.json"
    elif case == "bad_registry":
        registry_path.write_bytes(b"\xff\xfe")
    else:
        manifest_path.write_bytes(b"\xff\xfe")

    code = main(
        [
            "--registry",
            str(registry_path),
            "--manifest",
            str(manifest_path),
            "--output-dir",
            str(output_dir),
        ]
    )
    captured = capsys.readouterr()
    assert code == 1
    assert "Error:" in captured.err
    assert "Traceback" not in captured.err
    assert not output_dir.exists()


@pytest.mark.parametrize(
    "case",
    [
        "huge_integer",
        "surrogate_pipeline_version",
        "surrogate_content_type",
        "deeply_nested",
    ],
)
def test_cli_rejects_malformed_manifest_without_traceback(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
    case: str,
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    registry_path = tmp_path / "source.json"
    _write_json(registry_path, registry)
    if case == "deeply_nested":
        manifest_path.write_text(
            "[" * 3000 + "]" * 3000 + "\n",
            encoding="utf-8",
            newline="\n",
        )
    elif case == "huge_integer":
        manifest_path.write_text(
            '{"schema_version": "1.0", "pipeline_version": "0.1.0", '
            '"resources": [' + "9" * 5000 + "]}\n",
            encoding="utf-8",
            newline="\n",
        )
    else:
        payload = json.loads(manifest_path.read_text(encoding="utf-8"))
        if case == "surrogate_pipeline_version":
            payload["pipeline_version"] = "\ud800"
        else:
            for entry in payload["resources"]:
                if entry["resource_id"] == "local-resource":
                    entry["content_type"] = "application/\ud800"
        manifest_path.write_text(
            json.dumps(payload, ensure_ascii=True, indent=2) + "\n",
            encoding="utf-8",
            newline="\n",
        )

    code = main(
        [
            "--registry",
            str(registry_path),
            "--manifest",
            str(manifest_path),
            "--output-dir",
            str(output_dir),
        ]
    )

    captured = capsys.readouterr()
    assert code == 1
    assert "Error:" in captured.err
    assert "Traceback" not in captured.err
    assert not output_dir.exists()


def test_cli_rewrites_existing_output_with_huge_integer(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    registry_path = tmp_path / "source.json"
    _write_json(registry_path, registry)
    target = output_dir / "test-source" / "dataset-a.json"
    target.parent.mkdir(parents=True)
    target.write_text(
        '{"schema_version": "1.0", "extra": ' + "9" * 5000 + "}\n",
        encoding="utf-8",
        newline="\n",
    )

    code = main(
        [
            "--registry",
            str(registry_path),
            "--manifest",
            str(manifest_path),
            "--output-dir",
            str(output_dir),
        ]
    )

    captured = capsys.readouterr()
    assert code == 0
    assert "1 escritos, 0 sin cambios" in captured.out
    assert "Traceback" not in captured.err
    validate_provenance(load_output(output_dir, "test-source", "dataset-a"))


def test_cli_rewrites_existing_output_with_deeply_nested_json(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    registry_path = tmp_path / "source.json"
    _write_json(registry_path, registry)
    target = output_dir / "test-source" / "dataset-a.json"
    target.parent.mkdir(parents=True)
    target.write_text(
        "[" * 3000 + "]" * 3000 + "\n",
        encoding="utf-8",
        newline="\n",
    )

    code = main(
        [
            "--registry",
            str(registry_path),
            "--manifest",
            str(manifest_path),
            "--output-dir",
            str(output_dir),
        ]
    )

    captured = capsys.readouterr()
    assert code == 0
    assert "1 escritos, 0 sin cambios" in captured.out
    assert "Traceback" not in captured.err
    validate_provenance(load_output(output_dir, "test-source", "dataset-a"))


def test_cli_rejects_deeply_nested_registry_without_traceback(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    registry_path = tmp_path / "source.json"
    registry_path.write_text(
        "[" * 3000 + "]" * 3000 + "\n",
        encoding="utf-8",
        newline="\n",
    )

    code = main(
        [
            "--registry",
            str(registry_path),
            "--manifest",
            str(manifest_path),
            "--output-dir",
            str(output_dir),
        ]
    )

    captured = capsys.readouterr()
    assert code == 1
    assert "Error:" in captured.err
    assert "Traceback" not in captured.err
    assert not output_dir.exists()


def test_cli_invalid_arguments_exit_without_traceback(
    capsys: pytest.CaptureFixture[str],
) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--unknown-option"])

    captured = capsys.readouterr()
    assert excinfo.value.code == 2
    assert "Traceback" not in captured.err


def test_validate_provenance_rejects_invalid_payload(tmp_path: Path) -> None:
    registry, manifest_path, output_dir, _ = setup_inputs(tmp_path)
    generate_provenance(registry, manifest_path, output_dir)
    document = load_output(output_dir, "test-source", "dataset-a")

    validate_provenance(document)

    invalid = copy.deepcopy(document)
    invalid["schema_version"] = "2.0"
    with pytest.raises(ProvenanceError, match="schema_version"):
        validate_provenance(invalid)

    invalid = copy.deepcopy(document)
    invalid["resources"][1]["capture"]["validation"]["integrity_verified"] = False
    with pytest.raises(ProvenanceError, match="integrity_verified"):
        validate_provenance(invalid)
