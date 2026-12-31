"""Los JSON publicados no exponen rutas del equipo donde se generaron."""

import re
from pathlib import Path

import pytest

PUBLIC_DATA = Path(__file__).resolve().parents[2] / "public" / "data"

# Cadena JSON que empieza por una unidad de Windows, una ruta UNC o una raíz POSIX.
ABSOLUTE_PATH = re.compile(
    r'"(?:file:/|[A-Za-z]:(?:\\\\|/)|\\\\\\\\|/(?:Users|home|mnt|root|tmp|var)/)'
)


def test_published_json_has_no_absolute_paths() -> None:
    files = sorted(PUBLIC_DATA.rglob("*.json"))
    assert files

    exposed = [
        path.relative_to(PUBLIC_DATA).as_posix()
        for path in files
        if ABSOLUTE_PATH.search(path.read_text(encoding="utf-8"))
    ]

    assert exposed == []


@pytest.mark.parametrize(
    ("content", "expected"),
    [
        (r'{"file": "D:\\datos\\a.gpkg"}', True),
        ('{"file": "C:/datos/a.gpkg"}', True),
        (r'{"file": "\\\\servidor\\datos\\a.gpkg"}', True),
        ('{"file": "/home/persona/a.gpkg"}', True),
        ('{"file": "/Users/persona/a.gpkg"}', True),
        ('{"file": "a.gpkg"}', False),
        ('{"file": "./data/lod1/a.geojson"}', False),
        ('{"url": "https://example.org/home/a"}', False),
    ],
)
def test_absolute_path_pattern(content: str, expected: bool) -> None:
    assert bool(ABSOLUTE_PATH.search(content)) is expected
