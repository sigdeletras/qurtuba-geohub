"""Lógica pura de selección y recorte de entidades a un territorio.

No realiza entrada/salida: trabaja con ``GeoDataFrame`` y geometrías de shapely.
Cumple la regla única de la especificación ``extraccion-capas-dera-cordoba``:
se conservan las entidades cuya intersección con el territorio tiene interior
no vacío (los contactos solo de borde se descartan como degenerados), las
contenidas no se alteran y las que cruzan el límite se recortan.
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass, field
from typing import Any

import geopandas as gpd
import numpy as np
import shapely
from shapely.geometry import MultiLineString, MultiPoint, MultiPolygon

RECORTADA_COLUMN = "dera_recortada"
FID_COLUMN = "dera_fid"

POINT = 0
LINE = 1
POLYGON = 2


class ClipError(RuntimeError):
    """Fallo irrecuperable durante el recorte de una capa."""


@dataclass(frozen=True)
class ClipParams:
    """Umbrales configurables de recorte y validación."""

    sliver_width_m: float = 1.0
    sliver_length_m: float = 1.0
    coverage_threshold: float = 0.99
    area_min_km2: float = 1250.0
    area_max_km2: float = 1260.0

    def to_dict(self) -> dict[str, float]:
        return asdict(self)


@dataclass
class ClipStats:
    """Recuentos de una capa. Las listas contienen identificadores textuales."""

    n_candidatos: int = 0
    n_vacias: int = 0
    n_invalidas_reparadas: int = 0
    ids_invalidas_reparadas: list[str] = field(default_factory=list)
    n_intersecta_predicado: int = 0
    n_degeneradas: int = 0
    ids_degeneradas: list[str] = field(default_factory=list)
    n_intersecta: int = 0
    n_dentro: int = 0
    n_cruzan: int = 0
    n_astillas: int = 0
    n_astillas_entidades_descartadas: int = 0
    ids_astillas: list[str] = field(default_factory=list)
    n_salida: int = 0
    n_recortadas: int = 0

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class ClipResult:
    """Salida del recorte: entidades resultantes y recuentos."""

    features: Any
    stats: ClipStats
    # Identificadores (FID) con interior no vacío en el territorio, antes de
    # descartar astillas. Se usa en la comprobación cruzada.
    intersecting_fids: set[Any]
    dropped_sliver_fids: set[Any]


def geometry_dimension(geom: Any) -> int | None:
    """Dimensión topológica (0, 1, 2) de una geometría; ``None`` si no tiene."""
    if geom is None or geom.is_empty:
        return None
    type_id = int(shapely.get_type_id(geom))
    if type_id in (0, 4):
        return POINT
    if type_id in (1, 2, 5):
        return LINE
    if type_id in (3, 6):
        return POLYGON
    dims = [geometry_dimension(part) for part in geom.geoms]
    known = [d for d in dims if d is not None]
    return max(known) if known else None


def extract_parts(geom: Any, dim: int) -> list[Any]:
    """Partes simples de la dimensión indicada (descarta las demás)."""
    if geom is None or geom.is_empty:
        return []
    type_id = int(shapely.get_type_id(geom))
    if type_id == 7 or type_id in (4, 5, 6):
        parts: list[Any] = []
        for part in geom.geoms:
            parts.extend(extract_parts(part, dim))
        return parts
    if dim == POINT and type_id == 0:
        return [geom]
    if dim == LINE and type_id in (1, 2) and geom.length > 0:
        return [geom]
    if dim == POLYGON and type_id == 3 and geom.area > 0:
        return [geom]
    return []


def as_multi(parts: list[Any], dim: int) -> Any:
    """Agrupa partes simples en la geometría multi-parte de su dimensión."""
    if dim == POINT:
        return MultiPoint(parts)
    if dim == LINE:
        return MultiLineString(parts)
    return MultiPolygon(parts)


def _is_sliver(part: Any, dim: int, params: ClipParams) -> bool:
    if dim == POLYGON:
        return bool(2.0 * part.area / part.length < params.sliver_width_m)
    if dim == LINE:
        return bool(part.length < params.sliver_length_m)
    return False


def format_id(value: Any, fid: Any) -> str:
    """Texto del identificador: valor de ``id_dera`` si existe; si no, el FID."""
    if value is None:
        return str(fid)
    try:
        if value != value:  # NaN
            return str(fid)
    except (TypeError, ValueError):
        pass
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


def clip_to_territory(
    gdf: Any,
    territory: Any,
    params: ClipParams,
    id_column: str | None = None,
) -> ClipResult:
    """Selecciona y recorta las entidades de ``gdf`` al ``territory``.

    ``gdf`` debe tener como índice el FID original y estar en el mismo CRS que
    el territorio (no se reproyecta). Devuelve las entidades resultantes en
    geometrías multi-parte con las columnas ``dera_recortada`` y ``dera_fid``.
    """
    stats = ClipStats(n_candidatos=len(gdf))
    geom_name = gdf.geometry.name
    fids = list(gdf.index)
    id_values = list(gdf[id_column]) if id_column and id_column in gdf.columns else None

    def label(pos: int) -> str:
        return format_id(id_values[pos] if id_values is not None else None, fids[pos])

    geoms = np.array(list(gdf.geometry.values), dtype=object)
    shapely.prepare(territory)

    dims: list[int | None] = [geometry_dimension(g) for g in geoms]
    missing = np.array([d is None for d in dims], dtype=bool)
    stats.n_vacias = int(missing.sum())
    for miss in np.flatnonzero(missing):
        geoms[miss] = None

    # Reparación de geometrías inválidas (se conservan solo partes de su dimensión).
    present = ~missing
    valid = np.ones(len(geoms), dtype=bool)
    valid[present] = shapely.is_valid(geoms[present])
    for bad in np.flatnonzero(present & ~valid):
        dim = dims[bad]
        assert dim is not None
        stats.n_invalidas_reparadas += 1
        stats.ids_invalidas_reparadas.append(label(int(bad)))
        parts = extract_parts(shapely.make_valid(geoms[bad]), dim)
        if parts:
            geoms[bad] = as_multi(parts, dim)
        else:
            geoms[bad] = None
            dims[bad] = None
            stats.n_vacias += 1

    intersects = np.asarray(shapely.intersects(geoms, territory), dtype=bool)
    intersects &= np.array([g is not None for g in geoms], dtype=bool)
    stats.n_intersecta_predicado = int(intersects.sum())

    dim_array = np.array([-1 if d is None else d for d in dims], dtype=int)
    contained = np.zeros(len(geoms), dtype=bool)
    candidate = intersects & (dim_array > POINT)
    if candidate.any():
        contained[candidate] = shapely.contains(territory, geoms[candidate])
    contained |= intersects & (dim_array == POINT)

    keep_positions: list[int] = []
    new_geoms: list[Any] = []
    recortada: list[bool] = []
    intersecting: set[Any] = set()
    dropped_slivers: set[Any] = set()

    for raw_pos in np.flatnonzero(intersects):
        pos = int(raw_pos)
        dim = int(dim_array[pos])
        if contained[pos]:
            stats.n_dentro += 1
            stats.n_intersecta += 1
            intersecting.add(fids[pos])
            keep_positions.append(pos)
            if dim == POINT:
                new_geoms.append(as_multi(extract_parts(geoms[pos], dim), dim))
            else:
                new_geoms.append(_normalize(geoms[pos], dim))
            recortada.append(False)
            continue

        try:
            piece = shapely.intersection(geoms[pos], territory)
        except shapely.errors.GEOSException as exc:  # pragma: no cover - raro
            raise ClipError(
                f"No se pudo recortar la entidad {label(pos)}: {exc}"
            ) from exc
        parts = extract_parts(piece, dim)
        if not parts:
            stats.n_degeneradas += 1
            stats.ids_degeneradas.append(label(pos))
            continue
        stats.n_intersecta += 1
        intersecting.add(fids[pos])
        kept = [p for p in parts if not _is_sliver(p, dim, params)]
        n_dropped = len(parts) - len(kept)
        if n_dropped:
            stats.n_astillas += n_dropped
            stats.ids_astillas.append(label(pos))
        if not kept:
            stats.n_astillas_entidades_descartadas += 1
            dropped_slivers.add(fids[pos])
            continue
        stats.n_cruzan += 1
        keep_positions.append(pos)
        result_geom = as_multi(kept, dim)
        new_geoms.append(result_geom)
        # Marca solo si la geometría cambió (una línea que recorre el borde
        # se conserva íntegra aunque "cruce" en sentido de contención).
        recortada.append(not bool(shapely.equals(result_geom, geoms[pos])))

    stats.n_salida = len(keep_positions)
    stats.n_recortadas = int(sum(recortada))

    out = gdf.iloc[keep_positions].copy()
    out = gpd.GeoDataFrame(
        out.drop(columns=[geom_name]),
        geometry=gpd.GeoSeries(new_geoms, index=out.index, crs=gdf.crs),
    )
    out[RECORTADA_COLUMN] = recortada
    out[FID_COLUMN] = [fids[p] for p in keep_positions]
    return ClipResult(out, stats, intersecting, dropped_slivers)


def _normalize(geom: Any, dim: int) -> Any:
    """Normaliza a multi-parte sin alterar la geometría."""
    return as_multi(extract_parts(geom, dim), dim)


def coverage_ratio(features: Any, territory: Any) -> float | None:
    """Fracción del área del territorio cubierta por las geometrías.

    Solo aplica a capas poligonales; devuelve ``None`` si no hay polígonos.
    """
    if len(features) == 0:
        return None
    geoms = np.array(list(features.geometry.values), dtype=object)
    if geometry_dimension(geoms[0]) != POLYGON:
        return None
    covered = shapely.union_all(geoms)
    inter = shapely.intersection(covered, territory)
    ratio = inter.area / territory.area
    return None if math.isnan(ratio) else float(ratio)
