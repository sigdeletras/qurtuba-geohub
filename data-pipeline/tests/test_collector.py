import hashlib
import http.client
import json
import os
import urllib.error
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, cast

import pytest

from qurtuba_geohub_data import collector as collector_module
from qurtuba_geohub_data.collector import (
    CollectorError,
    collect_registry,
    main,
)

GENERAL_ATTRIBUTION = "Información obtenida del Portal del Ayuntamiento de Córdoba"
GEOJSON_PAYLOAD = json.dumps(
    {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [-4.78, 37.88]},
                "properties": {"name": "Prueba"},
            }
        ],
    }
).encode("utf-8")
ALT_GEOJSON_PAYLOAD = json.dumps(
    {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [-4.79, 37.89]},
                "properties": {"name": "Prueba actualizada"},
            }
        ],
    }
).encode("utf-8")


class FakeResponse:
    def __init__(
        self,
        body: bytes,
        *,
        status: int = 200,
        content_type: str = "application/geo+json",
        content_length: int | None = None,
    ) -> None:
        self._body = body
        self._offset = 0
        self.status = status
        headers: dict[str, str] = {"Content-Type": content_type}
        if content_length is not None:
            headers["Content-Length"] = str(content_length)
        self.headers = headers

    def __enter__(self) -> "FakeResponse":
        return self

    def __exit__(self, *args: object) -> bool:
        return False

    def read(self, size: int = -1) -> bytes:
        if size < 0:
            size = len(self._body) - self._offset
        chunk = self._body[self._offset : self._offset + size]
        self._offset += len(chunk)
        return chunk

    def getcode(self) -> int:
        return self.status


class FakeOpener:
    def __init__(self, *responses: FakeResponse | Exception) -> None:
        self._responses = list(responses)
        self.calls: list[str] = []

    def __call__(self, request: Any, timeout: float) -> Any:
        self.calls.append(request.full_url)
        if self._responses:
            response = self._responses.pop(0)
            if isinstance(response, Exception):
                raise response
            return response
        return FakeResponse(GEOJSON_PAYLOAD)


def local_resource(
    resource_id: str = "carga-descarga",
    *,
    url: str = "https://example.org/carga.geojson",
    **overrides: object,
) -> dict[str, object]:
    resource: dict[str, object] = {
        "id": resource_id,
        "resource_id": f"ckan-{resource_id}",
        "name": "Recurso de prueba",
        "url": url,
        "format": "GeoJSON",
        "integration_mode": "local_copy",
        "attribution": GENERAL_ATTRIBUTION,
        "metadata_publication_allowed": True,
        "license": {"status": "verified_by_general_terms"},
        "permissions": {
            "download": True,
            "redistribute": True,
            "transform": True,
        },
    }
    resource.update(overrides)
    return resource


def external_resource(resource_id: str = "externo") -> dict[str, object]:
    return {
        "id": resource_id,
        "resource_id": f"ckan-{resource_id}",
        "name": "Recurso externo",
        "url": "https://example.org/documento.pdf",
        "format": "PDF",
        "integration_mode": "external_reference",
        "attribution": "Ayuntamiento de Córdoba",
        "metadata_publication_allowed": True,
        "license": {"status": "unknown"},
        "permissions": {
            "download": False,
            "redistribute": False,
            "transform": False,
        },
    }


def build_source(
    source_id: str = "test-ckan",
    resources: list[dict[str, object]] | None = None,
    *,
    status: str = "active",
    dataset_id: str = "movilidad",
    package_id: str = "ckan-package-001",
    package_name: str = "movilidad",
    title: str = "Movilidad",
) -> dict[str, object]:
    return {
        "id": source_id,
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
                "conditions": "Citar la fuente y mantener la obligación.",
            },
        },
        "discovery": {
            "action": "package_search",
            "query_params": {"fq": "res_format:GeoJSON", "rows": 100},
            "selection_mode": "curated_allowlist",
            "automatic_publication": False,
        },
        "check_interval_days": 30,
        "status": status,
        "datasets": [
            {
                "id": dataset_id,
                "package_id": package_id,
                "package_name": package_name,
                "title": title,
                "source_url": f"https://example.org/dataset/{package_name}",
                "resources": resources or [local_resource()],
            }
        ],
    }


def build_registry(
    resources: list[dict[str, object]] | None = None,
) -> dict[str, object]:
    return {"schema_version": "1.0", "sources": [build_source(resources=resources)]}


def registry_sources(registry: dict[str, object]) -> list[dict[str, object]]:
    sources = registry["sources"]
    assert isinstance(sources, list)
    return cast(list[dict[str, object]], sources)


class FakeClock:
    def __init__(self, start: float = 0.0) -> None:
        self.now = start

    def __call__(self) -> float:
        return self.now


def test_collects_authorized_local_copy_and_writes_manifest(tmp_path: Path) -> None:
    opener = FakeOpener(FakeResponse(GEOJSON_PAYLOAD))
    summary = collect_registry(
        build_registry(),
        tmp_path,
        opener=opener,
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )

    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"
    digest = hashlib.sha256(GEOJSON_PAYLOAD).hexdigest()
    assert target.read_bytes() == GEOJSON_PAYLOAD
    assert len(summary.captured) == 1
    assert summary.captured[0].path == target
    assert summary.captured[0].sha256 == digest
    assert summary.captured[0].size_bytes == len(GEOJSON_PAYLOAD)
    assert summary.unchanged == ()
    assert opener.calls == ["https://example.org/carga.geojson"]

    manifest = json.loads(summary.manifest_path.read_text(encoding="utf-8"))
    entry = manifest["resources"][0]
    assert entry["status"] == "captured"
    assert entry["file"] == "test-ckan/movilidad/carga-descarga.geojson"
    assert entry["bytes"] == len(GEOJSON_PAYLOAD)
    assert entry["sha256"] == digest
    assert entry["captured_at"] == "2026-12-14T10:00:00Z"
    assert entry["license"]["identifier"] == "CC-BY-3.0"
    assert entry["license"]["source"] == "general_terms"
    assert not list(tmp_path.rglob(".part-*"))


def test_second_run_is_reproducible_and_preserves_capture(tmp_path: Path) -> None:
    first = collect_registry(
        build_registry(),
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    first_manifest = first.manifest_path.read_bytes()
    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"

    second = collect_registry(
        build_registry(),
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 15, 11, 30, tzinfo=UTC),
    )

    assert second.captured == ()
    assert len(second.unchanged) == 1
    assert second.unchanged[0].sha256 == hashlib.sha256(GEOJSON_PAYLOAD).hexdigest()
    assert target.read_bytes() == GEOJSON_PAYLOAD
    assert second.manifest_path.read_bytes() == first_manifest
    manifest = json.loads(second.manifest_path.read_text(encoding="utf-8"))
    assert manifest["resources"][0]["captured_at"] == "2026-12-14T10:00:00Z"


def test_external_reference_is_not_downloaded(tmp_path: Path) -> None:
    opener = FakeOpener()
    registry = build_registry([local_resource(), external_resource()])

    summary = collect_registry(registry, tmp_path, opener=opener)

    assert opener.calls == ["https://example.org/carga.geojson"]
    assert summary.external_references == ("externo",)
    manifest = json.loads(summary.manifest_path.read_text(encoding="utf-8"))
    entries = {entry["resource_id"]: entry for entry in manifest["resources"]}
    assert entries["externo"]["status"] == "external_reference"
    assert "file" not in entries["externo"]
    assert not (tmp_path / "test-ckan" / "movilidad" / "externo.pdf").exists()


def test_failed_download_preserves_previous_valid_capture(tmp_path: Path) -> None:
    first = collect_registry(
        build_registry(),
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    manifest_before = first.manifest_path.read_bytes()
    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"

    with pytest.raises(CollectorError, match="no es GeoJSON válido"):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=FakeOpener(
                FakeResponse(b"{invalid", content_type="application/json")
            ),
        )

    assert target.read_bytes() == GEOJSON_PAYLOAD
    assert first.manifest_path.read_bytes() == manifest_before
    assert not list(tmp_path.rglob(".part-*"))


def test_http_error_does_not_create_files(tmp_path: Path) -> None:
    with pytest.raises(CollectorError, match="HTTP 404"):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=FakeOpener(FakeResponse(b"", status=404)),
        )

    assert [path for path in tmp_path.rglob("*") if path.is_file()] == []


def test_transient_http_error_is_retried(tmp_path: Path) -> None:
    sleeps: list[float] = []
    opener = FakeOpener(
        FakeResponse(b"error", status=503),
        FakeResponse(GEOJSON_PAYLOAD),
    )

    summary = collect_registry(
        build_registry(),
        tmp_path,
        opener=opener,
        sleep=sleeps.append,
        retry_backoff_seconds=0.5,
    )

    assert len(summary.captured) == 1
    assert len(opener.calls) == 2
    assert sleeps == [0.5]


def test_oversize_download_is_rejected(tmp_path: Path) -> None:
    with pytest.raises(CollectorError, match="supera el límite"):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD, content_length=100000)),
            max_bytes=100,
        )

    with pytest.raises(CollectorError, match="límite de 10 bytes"):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
            max_bytes=10,
        )

    assert [path for path in tmp_path.rglob("*") if path.is_file()] == []


def test_html_and_invalid_geojson_are_rejected(tmp_path: Path) -> None:
    with pytest.raises(CollectorError, match="HTML"):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=FakeOpener(
                FakeResponse(b"<html>Error</html>", content_type="text/html")
            ),
        )

    with pytest.raises(CollectorError, match="FeatureCollection requiere"):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=FakeOpener(FakeResponse(b'{"type":"FeatureCollection"}')),
        )

    assert [path for path in tmp_path.rglob("*") if path.is_file()] == []


def test_unauthorized_registry_and_inactive_source_fail_explicitly(
    tmp_path: Path,
) -> None:
    unauthorized = build_registry(
        [
            local_resource(
                license={"status": "pending"},
                permissions={
                    "download": False,
                    "redistribute": False,
                    "transform": False,
                },
            )
        ]
    )
    opener = FakeOpener()
    with pytest.raises(CollectorError, match="Registro no válido"):
        collect_registry(unauthorized, tmp_path, opener=opener)
    assert opener.calls == []

    inactive = build_registry()
    sources = inactive["sources"]
    assert isinstance(sources, list)
    source = sources[0]
    assert isinstance(source, dict)
    source["status"] = "inactive"
    with pytest.raises(CollectorError, match="no está activa"):
        collect_registry(inactive, tmp_path, opener=opener)
    assert opener.calls == []


def test_resource_selection_limits_collection(tmp_path: Path) -> None:
    registry = build_registry(
        [
            local_resource("primero", url="https://example.org/primero.geojson"),
            local_resource("segundo", url="https://example.org/segundo.geojson"),
        ]
    )
    opener = FakeOpener()

    summary = collect_registry(
        registry,
        tmp_path,
        resource_ids={"segundo"},
        opener=opener,
    )

    assert opener.calls == ["https://example.org/segundo.geojson"]
    assert [record.resource_id for record in summary.captured] == ["segundo"]
    manifest = json.loads(summary.manifest_path.read_text(encoding="utf-8"))
    assert [entry["resource_id"] for entry in manifest["resources"]] == ["segundo"]

    with pytest.raises(CollectorError, match="No se encuentra el recurso 'missing'"):
        collect_registry(
            registry,
            tmp_path,
            resource_ids={"missing"},
            opener=FakeOpener(),
        )


def test_cli_reports_invalid_registry_and_http_errors(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    registry_path = tmp_path / "source.json"
    registry_path.write_text("{}", encoding="utf-8")

    assert main(["--registry", str(registry_path)]) == 1
    assert "Error:" in capsys.readouterr().err


def test_raises_collector_error_on_urlerror(tmp_path: Path) -> None:
    error = urllib.error.URLError("sin conexión")
    with pytest.raises(CollectorError, match="tras 1 intentos"):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=FakeOpener(error),
            max_attempts=1,
        )


def test_inactive_source_blocks_all_downloads_in_mixed_registry(
    tmp_path: Path,
) -> None:
    registry = build_registry(
        [local_resource("principal", url="https://example.org/principal.geojson")]
    )
    registry_sources(registry).insert(
        0,
        build_source(
            "inactive-src",
            [local_resource("inactivo", url="https://example.org/inactivo.geojson")],
            status="inactive",
            dataset_id="ds-inactivo",
            package_id="ckan-package-002",
            package_name="inactivo",
            title="Inactivo",
        ),
    )
    opener = FakeOpener()

    with pytest.raises(CollectorError, match="'inactive-src' no está activa"):
        collect_registry(registry, tmp_path, opener=opener)

    assert opener.calls == []
    assert [path for path in tmp_path.rglob("*") if path.is_file()] == []


def test_source_selection_and_missing_source(tmp_path: Path) -> None:
    registry = build_registry(
        [local_resource("principal", url="https://example.org/principal.geojson")]
    )
    sources = registry_sources(registry)
    sources.insert(
        0,
        build_source(
            "inactive-src",
            [local_resource("inactivo", url="https://example.org/inactivo.geojson")],
            status="inactive",
            dataset_id="ds-inactivo",
            package_id="ckan-package-002",
            package_name="inactivo",
            title="Inactivo",
        ),
    )
    sources.append(
        build_source(
            "otra-src",
            [local_resource("otro", url="https://example.org/otro.geojson")],
            dataset_id="ds-otra",
            package_id="ckan-package-003",
            package_name="otra",
            title="Otra",
        )
    )
    opener = FakeOpener()

    summary = collect_registry(
        registry,
        tmp_path,
        source_ids={"otra-src"},
        opener=opener,
    )

    assert opener.calls == ["https://example.org/otro.geojson"]
    assert [record.resource_id for record in summary.captured] == ["otro"]
    manifest = json.loads(summary.manifest_path.read_text(encoding="utf-8"))
    assert [entry["resource_id"] for entry in manifest["resources"]] == ["otro"]

    with pytest.raises(CollectorError, match="No se encuentra la fuente 'missing'"):
        collect_registry(
            registry,
            tmp_path / "missing",
            source_ids={"missing"},
            opener=FakeOpener(),
        )
    with pytest.raises(CollectorError, match="'inactive-src' no está activa"):
        collect_registry(
            registry,
            tmp_path / "inactive",
            source_ids={"inactive-src"},
            opener=FakeOpener(),
        )


def test_max_total_seconds_aborts_and_bounds_attempt_timeout(
    tmp_path: Path,
) -> None:
    clock = FakeClock()

    class SlowOpener:
        def __init__(self) -> None:
            self.timeouts: list[float] = []

        def __call__(self, request: Any, timeout: float) -> Any:
            self.timeouts.append(timeout)
            clock.now += 0.25
            return FakeResponse(GEOJSON_PAYLOAD)

    opener = SlowOpener()
    with pytest.raises(CollectorError, match="tiempo máximo de ejecución"):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=opener,
            max_total_seconds=0.05,
            monotonic=clock,
        )

    assert len(opener.timeouts) == 1
    assert opener.timeouts[0] == pytest.approx(0.05)
    assert [path for path in tmp_path.rglob("*") if path.is_file()] == []


def test_max_total_seconds_during_streaming_preserves_previous_capture(
    tmp_path: Path,
) -> None:
    first = collect_registry(
        build_registry(),
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    manifest_before = first.manifest_path.read_bytes()
    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"
    clock = FakeClock()

    class SlowStreamResponse(FakeResponse):
        def read(self, size: int = -1) -> bytes:
            clock.now += 0.1
            return super().read(size)

    with pytest.raises(CollectorError, match="tiempo máximo de ejecución"):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=FakeOpener(SlowStreamResponse(GEOJSON_PAYLOAD)),
            max_total_seconds=0.05,
            monotonic=clock,
        )

    assert target.read_bytes() == GEOJSON_PAYLOAD
    assert first.manifest_path.read_bytes() == manifest_before
    assert not list(tmp_path.rglob(".part-*"))


def test_retry_backoff_respects_total_time_budget(tmp_path: Path) -> None:
    clock = FakeClock()
    sleeps: list[float] = []
    opener = FakeOpener(FakeResponse(b"error", status=503))

    with pytest.raises(CollectorError, match="tiempo máximo de ejecución"):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=opener,
            max_total_seconds=0.5,
            monotonic=clock,
            sleep=sleeps.append,
            retry_backoff_seconds=1.0,
        )

    assert len(opener.calls) == 1
    assert sleeps == []
    assert [path for path in tmp_path.rglob("*") if path.is_file()] == []


@pytest.mark.parametrize(
    ("target_field", "unsafe_id", "label"),
    [
        ("source", "../escape-src", "fuente"),
        ("dataset", "a/b", "dataset"),
        ("resource", "../escape", "recurso"),
    ],
)
def test_unsafe_path_identifiers_are_rejected(
    tmp_path: Path,
    target_field: str,
    unsafe_id: str,
    label: str,
) -> None:
    registry = build_registry()
    sources = registry_sources(registry)
    if target_field == "source":
        sources[0]["id"] = unsafe_id
    else:
        datasets = sources[0]["datasets"]
        assert isinstance(datasets, list)
        dataset = cast(dict[str, object], datasets[0])
        if target_field == "dataset":
            dataset["id"] = unsafe_id
        else:
            resources = dataset["resources"]
            assert isinstance(resources, list)
            cast(dict[str, object], resources[0])["id"] = unsafe_id
    output_dir = tmp_path / "out"
    opener = FakeOpener()

    with pytest.raises(CollectorError, match=label):
        collect_registry(registry, output_dir, opener=opener)

    assert opener.calls == []
    assert not output_dir.exists()
    assert [path for path in tmp_path.rglob("*") if path.is_file()] == []


@pytest.mark.parametrize(
    ("case", "collect_kwargs", "expected_error"),
    [
        ("http_404", {}, "HTTP 404"),
        ("http_503", {"max_attempts": 1}, "tras 1 intentos"),
        ("html_header", {}, "HTML"),
        ("oversize_declared", {"max_bytes": 100}, "supera el límite"),
        ("oversize_stream", {"max_bytes": 10}, "límite de 10 bytes"),
    ],
)
def test_failures_preserve_previous_capture(
    tmp_path: Path,
    case: str,
    collect_kwargs: dict[str, Any],
    expected_error: str,
) -> None:
    first = collect_registry(
        build_registry(),
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    manifest_before = first.manifest_path.read_bytes()
    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"

    if case == "http_404":
        opener = FakeOpener(FakeResponse(b"", status=404))
    elif case == "http_503":
        opener = FakeOpener(FakeResponse(b"error", status=503))
    elif case == "html_header":
        opener = FakeOpener(
            FakeResponse(b"<html>Error</html>", content_type="text/html")
        )
    elif case == "oversize_declared":
        opener = FakeOpener(FakeResponse(GEOJSON_PAYLOAD, content_length=100000))
    else:
        opener = FakeOpener(FakeResponse(GEOJSON_PAYLOAD))

    with pytest.raises(CollectorError, match=expected_error):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=opener,
            **collect_kwargs,
        )

    assert target.read_bytes() == GEOJSON_PAYLOAD
    assert first.manifest_path.read_bytes() == manifest_before
    assert not list(tmp_path.rglob(".part-*"))


@pytest.mark.parametrize(
    "body",
    [
        b"<!doctype html><html>Error</html>",
        b"\xef\xbb\xbf<!doctype html><html>Error</html>",
        "<!doctype html><html>Error</html>".encode("utf-16"),
        b"<!-- cache -->\n<html><body>Error</body></html>",
        b"  \n\t<!-- uno --><!-- dos --> <!DOCTYPE HTML><html>",
        b"\xef\xbb\xbf  <!-- cache --><html>Error</html>",
        b"\xfe\xff"
        + "  <!-- cache --><html>Error</html>".encode("utf-16-be", errors="ignore"),
        "  <!-- cache --><html>Error</html>".encode("utf-16"),
        b"<?xml version='1.0'?>\n<!-- cache --><!doctype html><html>Error</html>",
        b"<?xml version='1.0'?><html><body>Error</body></html>",
        b"<HEAD><TITLE>Error</TITLE></HEAD>",
        b"<body>Error</body>",
        b"<script>alert(1)</script>",
        b"<meta charset='utf-8'>",
        b" " * 3000 + b"<html><body>Error</body></html>",
        b"<?xml version='1.0' " + b"x" * 3000 + b"?><!doctype html><html>Error</html>",
    ],
)
def test_html_body_without_content_type_is_rejected(
    tmp_path: Path, body: bytes
) -> None:
    registry = build_registry([local_resource(format="CSV")])

    with pytest.raises(CollectorError, match="parece HTML"):
        collect_registry(
            registry,
            tmp_path,
            opener=FakeOpener(
                FakeResponse(body, content_type="application/octet-stream")
            ),
        )

    assert [path for path in tmp_path.rglob("*") if path.is_file()] == []


def test_long_xml_comment_before_non_html_content_is_accepted(
    tmp_path: Path,
) -> None:
    body = b"<?xml version='1.0'?><!--" + b"x" * 5000 + b"--><kml><Placemark/></kml>"
    registry = build_registry([local_resource(format="KML")])

    summary = collect_registry(
        registry,
        tmp_path,
        opener=FakeOpener(FakeResponse(body, content_type="application/octet-stream")),
    )

    assert len(summary.captured) == 1
    assert summary.captured[0].path.read_bytes() == body


def test_protocol_errors_are_retried_and_controlled(tmp_path: Path) -> None:
    class TruncatedResponse(FakeResponse):
        def read(self, size: int = -1) -> bytes:
            raise http.client.IncompleteRead(b"parcial", 100)

    sleeps: list[float] = []
    opener = FakeOpener(
        TruncatedResponse(GEOJSON_PAYLOAD),
        FakeResponse(GEOJSON_PAYLOAD),
    )
    summary = collect_registry(
        build_registry(),
        tmp_path / "retry",
        opener=opener,
        sleep=sleeps.append,
        retry_backoff_seconds=0.5,
    )

    assert len(summary.captured) == 1
    assert len(opener.calls) == 2
    assert sleeps == [0.5]

    exhausted = FakeOpener(
        TruncatedResponse(GEOJSON_PAYLOAD),
        TruncatedResponse(GEOJSON_PAYLOAD),
    )
    with pytest.raises(CollectorError, match="tras 2 intentos"):
        collect_registry(
            build_registry(),
            tmp_path / "exhausted",
            opener=exhausted,
            max_attempts=2,
            retry_backoff_seconds=0.0,
        )
    assert len(exhausted.calls) == 2
    assert [
        path for path in (tmp_path / "exhausted").rglob("*") if path.is_file()
    ] == []

    with pytest.raises(CollectorError, match="tras 1 intentos"):
        collect_registry(
            build_registry(),
            tmp_path / "bad-status",
            opener=FakeOpener(http.client.BadStatusLine("respuesta inválida")),
            max_attempts=1,
        )
    assert [
        path for path in (tmp_path / "bad-status").rglob("*") if path.is_file()
    ] == []


def test_response_close_errors_are_retried_without_leaving_temp_files(
    tmp_path: Path,
) -> None:
    class CloseFailingResponse(FakeResponse):
        def __exit__(self, *args: object) -> bool:
            raise http.client.BadStatusLine("cierre fallido")

    sleeps: list[float] = []
    opener = FakeOpener(
        CloseFailingResponse(GEOJSON_PAYLOAD),
        FakeResponse(GEOJSON_PAYLOAD),
    )
    summary = collect_registry(
        build_registry(),
        tmp_path / "retry",
        opener=opener,
        sleep=sleeps.append,
        retry_backoff_seconds=0.5,
    )
    assert len(summary.captured) == 1
    assert len(opener.calls) == 2
    assert sleeps == [0.5]
    assert not list(tmp_path.rglob(".part-*"))

    exhausted = FakeOpener(
        CloseFailingResponse(GEOJSON_PAYLOAD),
        CloseFailingResponse(GEOJSON_PAYLOAD),
    )
    with pytest.raises(CollectorError, match="tras 2 intentos"):
        collect_registry(
            build_registry(),
            tmp_path / "exhausted",
            opener=exhausted,
            max_attempts=2,
            retry_backoff_seconds=0.0,
        )
    assert len(exhausted.calls) == 2
    assert [
        path for path in (tmp_path / "exhausted").rglob("*") if path.is_file()
    ] == []
    assert not list(tmp_path.rglob(".part-*"))

    first = collect_registry(
        build_registry(),
        tmp_path / "previous",
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    manifest_before = first.manifest_path.read_bytes()
    target = (
        tmp_path / "previous" / "test-ckan" / "movilidad" / "carga-descarga.geojson"
    )
    with pytest.raises(CollectorError, match="tras 1 intentos"):
        collect_registry(
            build_registry(),
            tmp_path / "previous",
            opener=FakeOpener(CloseFailingResponse(ALT_GEOJSON_PAYLOAD)),
            max_attempts=1,
        )
    assert target.read_bytes() == GEOJSON_PAYLOAD
    assert first.manifest_path.read_bytes() == manifest_before
    assert not list(tmp_path.rglob(".part-*"))


def test_cli_reports_response_close_errors_without_traceback(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class CloseFailingResponse(FakeResponse):
        def __exit__(self, *args: object) -> bool:
            raise http.client.BadStatusLine("cierre fallido")

    registry_path = tmp_path / "source.json"
    registry_path.write_text(json.dumps(build_registry()), encoding="utf-8")
    output_dir = tmp_path / "out"

    def failing_urlopen(request: Any, timeout: float) -> Any:
        return CloseFailingResponse(GEOJSON_PAYLOAD)

    monkeypatch.setattr(
        "qurtuba_geohub_data.collector.urllib.request.urlopen",
        failing_urlopen,
    )

    exit_code = main(
        [
            "--registry",
            str(registry_path),
            "--output-dir",
            str(output_dir),
            "--max-attempts",
            "1",
            "--retry-backoff",
            "0",
        ]
    )

    captured = capsys.readouterr()
    assert exit_code == 1
    assert "Error:" in captured.err
    assert "Traceback" not in captured.err
    if output_dir.exists():
        assert [path for path in output_dir.rglob("*") if path.is_file()] == []


def test_cli_reports_invalid_encoding_manifest_without_traceback(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    registry_path = tmp_path / "source.json"
    registry_path.write_text(json.dumps(build_registry()), encoding="utf-8")
    output_dir = tmp_path / "out"
    output_dir.mkdir()
    (output_dir / "manifest.json").write_bytes(b"\xff\xfe{not utf8")
    exit_code = main(
        ["--registry", str(registry_path), "--output-dir", str(output_dir)]
    )

    captured = capsys.readouterr()
    assert exit_code == 1
    assert "Error:" in captured.err
    assert "Traceback" not in captured.err
    assert not list(tmp_path.rglob("*.geojson"))


def test_cli_reports_invalid_encoding_registry_without_traceback(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    registry_path = tmp_path / "source.json"
    registry_path.write_bytes(b"\xff\xfe{}")
    output_dir = tmp_path / "out"

    exit_code = main(
        ["--registry", str(registry_path), "--output-dir", str(output_dir)]
    )

    captured = capsys.readouterr()
    assert exit_code == 1
    assert "Error:" in captured.err
    assert "Traceback" not in captured.err
    assert not output_dir.exists()


def test_cli_reports_protocol_errors_without_traceback(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry_path = tmp_path / "source.json"
    registry_path.write_text(json.dumps(build_registry()), encoding="utf-8")
    output_dir = tmp_path / "out"

    def failing_urlopen(request: Any, timeout: float) -> Any:
        raise http.client.BadStatusLine("respuesta inválida")

    monkeypatch.setattr(
        "qurtuba_geohub_data.collector.urllib.request.urlopen",
        failing_urlopen,
    )

    exit_code = main(
        [
            "--registry",
            str(registry_path),
            "--output-dir",
            str(output_dir),
            "--max-attempts",
            "1",
            "--retry-backoff",
            "0",
        ]
    )

    captured = capsys.readouterr()
    assert exit_code == 1
    assert "Error:" in captured.err
    assert "Traceback" not in captured.err
    if output_dir.exists():
        assert [path for path in output_dir.rglob("*") if path.is_file()] == []


@pytest.mark.parametrize(
    "kwargs",
    [
        {"max_total_seconds": 0.0},
        {"max_total_seconds": -1.0},
        {"max_total_seconds": float("nan")},
        {"max_total_seconds": float("inf")},
        {"timeout_seconds": 0.0},
        {"timeout_seconds": float("nan")},
        {"timeout_seconds": float("inf")},
        {"retry_backoff_seconds": -1.0},
        {"retry_backoff_seconds": float("nan")},
        {"retry_backoff_seconds": float("inf")},
    ],
)
def test_invalid_time_parameters_are_rejected(
    tmp_path: Path, kwargs: dict[str, float]
) -> None:
    opener = FakeOpener()
    field = next(iter(kwargs))

    with pytest.raises(CollectorError, match=field):
        collect_registry(
            build_registry(),
            tmp_path,
            opener=opener,
            **kwargs,
        )

    assert opener.calls == []
    assert [path for path in tmp_path.rglob("*") if path.is_file()] == []


def test_resource_selection_uses_only_related_sources_and_rejects_scope_mismatch(
    tmp_path: Path,
) -> None:
    registry = build_registry(
        [local_resource("principal", url="https://example.org/principal.geojson")]
    )
    registry_sources(registry).append(
        build_source(
            "inactive-src",
            [local_resource("inactivo", url="https://example.org/inactivo.geojson")],
            status="inactive",
            dataset_id="ds-inactivo",
            package_id="ckan-package-002",
            package_name="inactivo",
            title="Inactivo",
        )
    )

    opener = FakeOpener()
    summary = collect_registry(
        registry,
        tmp_path / "selected-resource",
        resource_ids={"principal"},
        opener=opener,
    )
    assert opener.calls == ["https://example.org/principal.geojson"]
    assert [record.resource_id for record in summary.captured] == ["principal"]

    scoped_opener = FakeOpener()
    with pytest.raises(
        CollectorError, match="no pertenece a las fuentes seleccionadas"
    ):
        collect_registry(
            registry,
            tmp_path / "scope-mismatch",
            source_ids={"test-ckan"},
            resource_ids={"inactivo"},
            opener=scoped_opener,
        )
    assert scoped_opener.calls == []
    assert not (tmp_path / "scope-mismatch").exists()

    inactive_opener = FakeOpener()
    with pytest.raises(CollectorError, match="'inactive-src' no está activa"):
        collect_registry(
            registry,
            tmp_path / "inactive-resource",
            resource_ids={"inactivo"},
            opener=inactive_opener,
        )
    assert inactive_opener.calls == []

    with pytest.raises(CollectorError, match="selección de recursos está vacía"):
        collect_registry(registry, tmp_path / "empty", resource_ids=set())


def test_protocol_failure_after_first_capture_keeps_manifest_consistent(
    tmp_path: Path,
) -> None:
    class TruncatedResponse(FakeResponse):
        def read(self, size: int = -1) -> bytes:
            raise http.client.IncompleteRead(b"parcial", 100)

    registry = build_registry(
        [
            local_resource("primero", url="https://example.org/primero.geojson"),
            local_resource("segundo", url="https://example.org/segundo.geojson"),
        ]
    )
    first = collect_registry(
        registry,
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD), FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )

    with pytest.raises(CollectorError, match="tras 1 intentos"):
        collect_registry(
            registry,
            tmp_path,
            opener=FakeOpener(
                FakeResponse(ALT_GEOJSON_PAYLOAD),
                TruncatedResponse(GEOJSON_PAYLOAD),
            ),
            max_attempts=1,
        )

    target = tmp_path / "test-ckan" / "movilidad" / "primero.geojson"
    assert target.read_bytes() == ALT_GEOJSON_PAYLOAD
    manifest = json.loads(first.manifest_path.read_text(encoding="utf-8"))
    entries = {entry["resource_id"]: entry for entry in manifest["resources"]}
    assert (
        entries["primero"]["sha256"] == hashlib.sha256(ALT_GEOJSON_PAYLOAD).hexdigest()
    )
    assert entries["primero"]["bytes"] == len(ALT_GEOJSON_PAYLOAD)
    assert entries["segundo"]["sha256"] == hashlib.sha256(GEOJSON_PAYLOAD).hexdigest()
    assert not list(tmp_path.rglob(".part-*"))


def test_deadline_rechecked_immediately_before_replace(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry = build_registry()
    first = collect_registry(
        registry,
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    manifest_before = first.manifest_path.read_bytes()
    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"
    clock = FakeClock()

    def crossing_matches(
        previous: dict[str, object] | None,
        downloaded: Any,
        target_path: Path,
    ) -> bool:
        clock.now += 10
        return False

    monkeypatch.setattr(
        "qurtuba_geohub_data.collector._matches_previous",
        crossing_matches,
    )

    with pytest.raises(CollectorError, match="tiempo máximo de ejecución"):
        collect_registry(
            registry,
            tmp_path,
            opener=FakeOpener(FakeResponse(ALT_GEOJSON_PAYLOAD)),
            max_total_seconds=5,
            monotonic=clock,
        )

    assert target.read_bytes() == GEOJSON_PAYLOAD
    assert first.manifest_path.read_bytes() == manifest_before
    assert not list(tmp_path.rglob(".part-*"))


def test_deadline_rechecked_after_backup_before_replace(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry = build_registry()
    first = collect_registry(
        registry,
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    manifest_before = first.manifest_path.read_bytes()
    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"
    clock = FakeClock()
    real_create_backup = collector_module._create_backup

    def slow_create_backup(path: Path) -> Path:
        clock.now += 10
        return real_create_backup(path)

    monkeypatch.setattr(
        "qurtuba_geohub_data.collector._create_backup", slow_create_backup
    )

    with pytest.raises(CollectorError, match="tiempo máximo de ejecución"):
        collect_registry(
            registry,
            tmp_path,
            opener=FakeOpener(FakeResponse(ALT_GEOJSON_PAYLOAD)),
            max_total_seconds=5,
            monotonic=clock,
        )

    assert target.read_bytes() == GEOJSON_PAYLOAD
    assert first.manifest_path.read_bytes() == manifest_before
    assert not list(tmp_path.rglob(".part-*"))
    assert not list(tmp_path.rglob(".backup-*"))


def test_preflight_rejects_unsafe_path_without_partial_capture(
    tmp_path: Path,
) -> None:
    registry = build_registry(
        [
            local_resource("primero", url="https://example.org/primero.geojson"),
            local_resource("../escape", url="https://example.org/escape.geojson"),
        ]
    )
    output_dir = tmp_path / "mixed"
    opener = FakeOpener()

    with pytest.raises(CollectorError, match="no es seguro para una ruta"):
        collect_registry(registry, output_dir, opener=opener)

    assert opener.calls == []
    assert not output_dir.exists()
    assert [path for path in tmp_path.rglob("*") if path.is_file()] == []

    selected_opener = FakeOpener()
    summary = collect_registry(
        registry,
        tmp_path / "selected",
        resource_ids={"primero"},
        opener=selected_opener,
    )
    assert selected_opener.calls == ["https://example.org/primero.geojson"]
    assert [record.resource_id for record in summary.captured] == ["primero"]


def test_exception_after_effective_replace_persists_consistent_manifest(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry = build_registry()
    first = collect_registry(
        registry,
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"
    real_replace = os.replace

    def replace_then_fail(source: object, destination: object) -> None:
        real_replace(source, destination)
        if str(destination).endswith(".geojson"):
            raise RuntimeError("fallo inesperado tras reemplazo")

    monkeypatch.setattr("qurtuba_geohub_data.collector.os.replace", replace_then_fail)

    with pytest.raises(RuntimeError, match="fallo inesperado tras reemplazo"):
        collect_registry(
            registry,
            tmp_path,
            opener=FakeOpener(FakeResponse(ALT_GEOJSON_PAYLOAD)),
            clock=lambda: datetime(2026, 12, 14, 11, 0, tzinfo=UTC),
        )

    assert target.read_bytes() == ALT_GEOJSON_PAYLOAD
    manifest = json.loads(first.manifest_path.read_text(encoding="utf-8"))
    entries = {entry["resource_id"]: entry for entry in manifest["resources"]}
    assert (
        entries["carga-descarga"]["sha256"]
        == hashlib.sha256(ALT_GEOJSON_PAYLOAD).hexdigest()
    )
    assert entries["carga-descarga"]["bytes"] == len(ALT_GEOJSON_PAYLOAD)
    assert not list(tmp_path.rglob(".part-*"))


def test_exception_before_replace_restores_previous_manifest(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry = build_registry()
    first = collect_registry(
        registry,
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    manifest_before = first.manifest_path.read_bytes()
    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"
    real_replace = os.replace

    def fail_before_replace(source: object, destination: object) -> None:
        if str(destination).endswith(".geojson"):
            raise PermissionError("reemplazo bloqueado")
        real_replace(source, destination)

    monkeypatch.setattr("qurtuba_geohub_data.collector.os.replace", fail_before_replace)

    with pytest.raises(CollectorError, match="reemplazo bloqueado"):
        collect_registry(
            registry,
            tmp_path,
            opener=FakeOpener(FakeResponse(ALT_GEOJSON_PAYLOAD)),
        )

    assert target.read_bytes() == GEOJSON_PAYLOAD
    assert first.manifest_path.read_bytes() == manifest_before
    assert not list(tmp_path.rglob(".part-*"))


def test_temp_cleanup_permission_error_is_controlled_in_cli(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry_path = tmp_path / "source.json"
    registry_path.write_text(json.dumps(build_registry()), encoding="utf-8")
    unchanged_dir = tmp_path / "unchanged"
    collect_registry(
        build_registry(),
        unchanged_dir,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    manifest_path = unchanged_dir / "manifest.json"
    manifest_before = manifest_path.read_bytes()
    target = unchanged_dir / "test-ckan" / "movilidad" / "carga-descarga.geojson"
    real_unlink = Path.unlink

    def failing_part_unlink(self: Path, missing_ok: bool = False) -> None:
        if self.name.startswith((".part-", ".manifest-")):
            raise PermissionError("temporal bloqueado")
        real_unlink(self, missing_ok=missing_ok)

    monkeypatch.setattr(Path, "unlink", failing_part_unlink)

    def run_main(output_dir: Path) -> tuple[int, str]:
        exit_code = main(
            [
                "--registry",
                str(registry_path),
                "--output-dir",
                str(output_dir),
                "--max-attempts",
                "1",
                "--retry-backoff",
                "0",
            ]
        )
        return exit_code, capsys.readouterr().err

    validation_dir = tmp_path / "validation"
    monkeypatch.setattr(
        "qurtuba_geohub_data.collector.urllib.request.urlopen",
        lambda request, timeout: FakeResponse(
            b"no es json", content_type="application/json"
        ),
    )
    exit_code, stderr = run_main(validation_dir)
    assert exit_code == 1
    assert "Error:" in stderr
    assert "No se pudo eliminar el temporal" in stderr
    assert "Traceback" not in stderr
    assert not list(validation_dir.rglob("*.geojson"))

    class BrokenResponse(FakeResponse):
        def read(self, size: int = -1) -> bytes:
            raise http.client.IncompleteRead(b"parcial", 10)

    download_dir = tmp_path / "download"
    monkeypatch.setattr(
        "qurtuba_geohub_data.collector.urllib.request.urlopen",
        lambda request, timeout: BrokenResponse(GEOJSON_PAYLOAD),
    )
    exit_code, stderr = run_main(download_dir)
    assert exit_code == 1
    assert "Error:" in stderr
    assert "No se pudo eliminar el temporal" in stderr
    assert "Traceback" not in stderr
    assert not list(download_dir.rglob("*.geojson"))

    class CloseFailingResponse(FakeResponse):
        def __exit__(self, *args: object) -> bool:
            raise http.client.BadStatusLine("cierre fallido")

    close_dir = tmp_path / "close"
    monkeypatch.setattr(
        "qurtuba_geohub_data.collector.urllib.request.urlopen",
        lambda request, timeout: CloseFailingResponse(GEOJSON_PAYLOAD),
    )
    exit_code, stderr = run_main(close_dir)
    assert exit_code == 1
    assert "Error:" in stderr
    assert "No se pudo eliminar el temporal" in stderr
    assert "Traceback" not in stderr
    assert not list(close_dir.rglob("*.geojson"))

    monkeypatch.setattr(
        "qurtuba_geohub_data.collector.urllib.request.urlopen",
        lambda request, timeout: FakeResponse(GEOJSON_PAYLOAD),
    )
    exit_code, stderr = run_main(unchanged_dir)
    assert exit_code == 1
    assert "Error:" in stderr
    assert "No se pudo eliminar el temporal" in stderr
    assert "Traceback" not in stderr
    assert target.read_bytes() == GEOJSON_PAYLOAD
    assert manifest_path.read_bytes() == manifest_before

    manifest_dir = tmp_path / "manifest-failure"
    real_replace = os.replace

    def fail_manifest_replace(source: object, destination: object) -> None:
        if str(destination).endswith("manifest.json"):
            raise PermissionError("manifiesto bloqueado")
        real_replace(source, destination)

    monkeypatch.setattr(
        "qurtuba_geohub_data.collector.os.replace", fail_manifest_replace
    )
    exit_code, stderr = run_main(manifest_dir)
    assert exit_code == 1
    assert "Error:" in stderr
    assert "No se pudo escribir el manifiesto" in stderr
    assert "No se pudo eliminar el temporal" in stderr
    assert "Traceback" not in stderr


def test_reconciliation_hash_failure_restores_previous_capture_and_manifest(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry = build_registry()
    first = collect_registry(
        registry,
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    manifest_before = first.manifest_path.read_bytes()
    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"
    real_replace = os.replace
    hash_failing = False

    def replace_then_fail(source: object, destination: object) -> None:
        nonlocal hash_failing
        real_replace(source, destination)
        if str(destination).endswith(".geojson"):
            hash_failing = True
            raise RuntimeError("fallo inesperado tras reemplazo")

    def failing_hash(path: Path) -> str:
        if hash_failing and path == target:
            raise PermissionError("destino bloqueado")
        digest = hashlib.sha256()
        with path.open("rb") as handle:
            digest.update(handle.read())
        return digest.hexdigest()

    monkeypatch.setattr("qurtuba_geohub_data.collector.os.replace", replace_then_fail)
    monkeypatch.setattr("qurtuba_geohub_data.collector._sha256_file", failing_hash)

    with pytest.raises(RuntimeError, match="fallo inesperado tras reemplazo"):
        collect_registry(
            registry,
            tmp_path,
            opener=FakeOpener(FakeResponse(ALT_GEOJSON_PAYLOAD)),
            clock=lambda: datetime(2026, 12, 14, 11, 0, tzinfo=UTC),
        )

    assert target.read_bytes() == GEOJSON_PAYLOAD
    manifest = json.loads(first.manifest_path.read_text(encoding="utf-8"))
    entries = {entry["resource_id"]: entry for entry in manifest["resources"]}
    assert (
        entries["carga-descarga"]["sha256"]
        == hashlib.sha256(GEOJSON_PAYLOAD).hexdigest()
    )
    assert entries["carga-descarga"]["bytes"] == len(GEOJSON_PAYLOAD)
    assert first.manifest_path.read_bytes() == manifest_before
    assert not list(tmp_path.rglob(".part-*"))
    assert not list(tmp_path.rglob(".backup-*"))


def test_reconciliation_hash_failure_without_previous_capture_leaves_no_file(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry = build_registry()
    target = tmp_path / "test-ckan" / "movilidad" / "carga-descarga.geojson"
    real_replace = os.replace
    hash_failing = False

    def replace_then_fail(source: object, destination: object) -> None:
        nonlocal hash_failing
        real_replace(source, destination)
        if str(destination).endswith(".geojson"):
            hash_failing = True
            raise RuntimeError("fallo inesperado tras reemplazo")

    def failing_hash(path: Path) -> str:
        if hash_failing and path == target:
            raise PermissionError("destino bloqueado")
        digest = hashlib.sha256()
        with path.open("rb") as handle:
            digest.update(handle.read())
        return digest.hexdigest()

    monkeypatch.setattr("qurtuba_geohub_data.collector.os.replace", replace_then_fail)
    monkeypatch.setattr("qurtuba_geohub_data.collector._sha256_file", failing_hash)

    with pytest.raises(RuntimeError, match="fallo inesperado tras reemplazo"):
        collect_registry(
            registry,
            tmp_path,
            opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD)),
        )

    assert not target.exists()
    assert not (tmp_path / "manifest.json").exists()
    assert not list(tmp_path.rglob(".part-*"))
    assert not list(tmp_path.rglob(".backup-*"))


def test_malformed_url_is_controlled_without_http_or_files(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry = build_registry([local_resource(url="http://[::1")])

    with pytest.raises(CollectorError, match="url debe ser una URL HTTP"):
        collect_registry(registry, tmp_path / "api", opener=FakeOpener())

    assert not (tmp_path / "api").exists()

    registry_path = tmp_path / "source.json"
    registry_path.write_text(json.dumps(registry), encoding="utf-8")

    def forbidden_urlopen(request: Any, timeout: float) -> Any:
        raise AssertionError("no debe realizarse ninguna petición HTTP")

    monkeypatch.setattr(
        "qurtuba_geohub_data.collector.urllib.request.urlopen", forbidden_urlopen
    )
    output_dir = tmp_path / "cli"
    exit_code = main(
        ["--registry", str(registry_path), "--output-dir", str(output_dir)]
    )

    captured = capsys.readouterr()
    assert exit_code == 1
    assert "Error:" in captured.err
    assert "url debe ser una URL HTTP" in captured.err
    assert "Traceback" not in captured.err
    assert not output_dir.exists()


def test_unexpected_exception_before_replace_preserves_target_and_manifest(
    tmp_path: Path,
) -> None:
    registry = build_registry(
        [
            local_resource("primero", url="https://example.org/primero.geojson"),
            local_resource("segundo", url="https://example.org/segundo.geojson"),
        ]
    )
    first = collect_registry(
        registry,
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD), FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    calls = 0

    def failing_clock() -> datetime:
        nonlocal calls
        calls += 1
        if calls == 2:
            raise RuntimeError("fallo inesperado de reloj")
        return datetime(2026, 12, 14, 11, 0, tzinfo=UTC)

    with pytest.raises(RuntimeError, match="fallo inesperado de reloj"):
        collect_registry(
            registry,
            tmp_path,
            opener=FakeOpener(
                FakeResponse(ALT_GEOJSON_PAYLOAD),
                FakeResponse(ALT_GEOJSON_PAYLOAD),
            ),
            clock=failing_clock,
        )

    first_target = tmp_path / "test-ckan" / "movilidad" / "primero.geojson"
    second_target = tmp_path / "test-ckan" / "movilidad" / "segundo.geojson"
    assert first_target.read_bytes() == ALT_GEOJSON_PAYLOAD
    assert second_target.read_bytes() == GEOJSON_PAYLOAD
    manifest = json.loads(first.manifest_path.read_text(encoding="utf-8"))
    entries = {entry["resource_id"]: entry for entry in manifest["resources"]}
    assert (
        entries["primero"]["sha256"] == hashlib.sha256(ALT_GEOJSON_PAYLOAD).hexdigest()
    )
    assert entries["segundo"]["sha256"] == hashlib.sha256(GEOJSON_PAYLOAD).hexdigest()
    assert entries["primero"]["bytes"] == len(ALT_GEOJSON_PAYLOAD)
    assert entries["segundo"]["bytes"] == len(GEOJSON_PAYLOAD)
    assert not list(tmp_path.rglob(".part-*"))


def test_unexpected_exception_still_persists_consistent_manifest(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registry = build_registry(
        [
            local_resource("primero", url="https://example.org/primero.geojson"),
            local_resource("segundo", url="https://example.org/segundo.geojson"),
        ]
    )
    first = collect_registry(
        registry,
        tmp_path,
        opener=FakeOpener(FakeResponse(GEOJSON_PAYLOAD), FakeResponse(GEOJSON_PAYLOAD)),
        clock=lambda: datetime(2026, 12, 14, 10, 0, tzinfo=UTC),
    )
    calls = 0

    def failing_validation(path: Path, expected_format: str) -> str:
        nonlocal calls
        calls += 1
        if calls == 2:
            raise RuntimeError("fallo inesperado de validación")
        return "geojson"

    monkeypatch.setattr(
        "qurtuba_geohub_data.collector._validate_downloaded_format",
        failing_validation,
    )

    with pytest.raises(RuntimeError, match="fallo inesperado"):
        collect_registry(
            registry,
            tmp_path,
            opener=FakeOpener(
                FakeResponse(ALT_GEOJSON_PAYLOAD),
                FakeResponse(ALT_GEOJSON_PAYLOAD),
            ),
        )

    target = tmp_path / "test-ckan" / "movilidad" / "primero.geojson"
    assert target.read_bytes() == ALT_GEOJSON_PAYLOAD
    manifest = json.loads(first.manifest_path.read_text(encoding="utf-8"))
    entries = {entry["resource_id"]: entry for entry in manifest["resources"]}
    assert (
        entries["primero"]["sha256"] == hashlib.sha256(ALT_GEOJSON_PAYLOAD).hexdigest()
    )
    assert entries["segundo"]["sha256"] == hashlib.sha256(GEOJSON_PAYLOAD).hexdigest()
    assert not list(tmp_path.rglob(".part-*"))
