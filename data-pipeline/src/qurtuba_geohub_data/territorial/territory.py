"""Obtención y validación del territorio de referencia."""

from __future__ import annotations

import hashlib
from dataclasses import dataclass
from typing import Any

import shapely
from pyproj import CRS

from .clip import ClipParams

EXPECTED_CRS = CRS.from_epsg(25830)


class TerritoryError(RuntimeError):
    """El territorio no supera las comprobaciones previas."""


@dataclass(frozen=True)
class Territory:
    geometry: Any
    area_km2: float
    crs: str
    sha256: str
    feature_count: int


def crs_matches(crs: Any, expected: CRS = EXPECTED_CRS) -> bool:
    """Indica si ``crs`` (cualquier forma aceptada por pyproj) es el esperado."""
    if crs is None:
        return False
    try:
        return bool(CRS.from_user_input(crs) == expected)
    except Exception:
        return False


def select_territory(
    gdf: Any,
    field: str,
    code: str,
    params: ClipParams,
) -> Territory:
    """Valida la capa de términos y devuelve el territorio del código dado.

    Comprueba: CRS EPSG:25830, exactamente una entidad con el código,
    geometría válida y área dentro del rango. Si algo falla, lanza
    ``TerritoryError`` (no se repara nada).
    """
    if not crs_matches(gdf.crs):
        raise TerritoryError(
            f"El CRS de la capa de términos es {gdf.crs}; se esperaba EPSG:25830."
        )
    if field not in gdf.columns:
        raise TerritoryError(f"La capa de términos no tiene el campo '{field}'.")
    matches = gdf[gdf[field].astype(str).str.strip() == code]
    if len(matches) != 1:
        raise TerritoryError(
            f"Se esperaba exactamente 1 entidad con {field} = '{code}' y hay "
            f"{len(matches)}."
        )
    geom = matches.geometry.iloc[0]
    if geom is None or geom.is_empty:
        raise TerritoryError("La geometría del territorio está vacía.")
    if not geom.is_valid:
        raise TerritoryError("La geometría del territorio no es válida.")
    area_km2 = float(geom.area) / 1_000_000.0
    if not params.area_min_km2 <= area_km2 <= params.area_max_km2:
        raise TerritoryError(
            f"El área del territorio ({area_km2:.2f} km²) está fuera del rango "
            f"{params.area_min_km2}-{params.area_max_km2} km²."
        )
    digest = hashlib.sha256(shapely.to_wkb(geom)).hexdigest()
    return Territory(geom, round(area_km2, 2), "EPSG:25830", digest, len(matches))
