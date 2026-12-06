"""Carga y valida el registro curado de fuentes de Qurtuba Geohub."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import cast
from urllib.parse import urlparse


class RegistryValidationError(ValueError):
    """El registro de fuentes no cumple el contrato mínimo."""


def _is_non_empty_string(record: dict[str, object], key: str) -> bool:
    value = record.get(key)
    return isinstance(value, str) and bool(value.strip())


def _is_http_url(value: object) -> bool:
    if not isinstance(value, str):
        return False
    parsed = urlparse(value)
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


def validate_registry(payload: object) -> None:
    """Valida estructura y políticas mínimas del registro curado.

    La validación no certifica licencias. Para cada recurso, la autorización
    de redistribución deberá comprobarse antes de activar una copia local.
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

        source_id = item.get("id")
        if not isinstance(source_id, str) or not source_id.strip():
            errors.append(f"{prefix}.id es obligatorio.")
        elif source_id in source_ids:
            errors.append(f"{prefix}.id está duplicado: {source_id}.")
        else:
            source_ids.add(source_id)

        for field in ("name", "organization", "catalog_type", "attribution"):
            if not _is_non_empty_string(item, field):
                errors.append(f"{prefix}.{field} es obligatorio.")

        if item.get("catalog_type") != "ckan":
            errors.append(f"{prefix}.catalog_type debe ser 'ckan'.")

        for field in ("base_url", "api_base_url"):
            if not _is_http_url(item.get(field)):
                errors.append(f"{prefix}.{field} debe ser una URL HTTP(S) válida.")

        policy = item.get("license_policy")
        if not isinstance(policy, dict):
            errors.append(f"{prefix}.license_policy es obligatorio.")
        else:
            if policy.get("mode") != "per_resource":
                errors.append(f"{prefix}.license_policy.mode debe ser 'per_resource'.")
            if policy.get("require_verified_for_local_publication") is not True:
                errors.append(
                    f"{prefix}.license_policy.require_verified_for_local_publication "
                    "debe ser true."
                )
            if policy.get("unknown_license_mode") != "external_reference_only":
                errors.append(
                    f"{prefix}.license_policy.unknown_license_mode debe ser "
                    "'external_reference_only'."
                )

        discovery = item.get("discovery")
        if not isinstance(discovery, dict):
            errors.append(f"{prefix}.discovery es obligatorio.")
        else:
            if discovery.get("action") != "package_search":
                errors.append(f"{prefix}.discovery.action debe ser 'package_search'.")
            if discovery.get("selection_mode") != "curated_allowlist":
                errors.append(
                    f"{prefix}.discovery.selection_mode debe ser 'curated_allowlist'."
                )
            if discovery.get("automatic_publication") is not False:
                errors.append(
                    f"{prefix}.discovery.automatic_publication debe ser false."
                )
            query_params = discovery.get("query_params")
            if not isinstance(query_params, dict) or not _is_non_empty_string(
                cast(dict[str, object], query_params), "fq"
            ):
                errors.append(f"{prefix}.discovery.query_params.fq es obligatorio.")

        interval = item.get("check_interval_days")
        if not isinstance(interval, int) or isinstance(interval, bool) or interval < 1:
            errors.append(f"{prefix}.check_interval_days debe ser un entero positivo.")

        status = item.get("status")
        if not isinstance(status, str) or status not in {"active", "inactive"}:
            errors.append(f"{prefix}.status debe ser 'active' o 'inactive'.")

        datasets = item.get("datasets")
        if not isinstance(datasets, list):
            errors.append(f"{prefix}.datasets debe ser una lista.")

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
