#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera dist/portafolio-single.html: una versión de un solo archivo
con el CSS, el JavaScript, el favicon y las imágenes de assets/ incrustados.
Los PDF de assets/adas/ se dejan como enlaces relativos por su tamaño.

Uso:
    python build/build_single.py

Solo usa la biblioteca estándar de Python. No instala nada.
"""

from __future__ import annotations

import base64
import mimetypes
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
CSS = ROOT / "css" / "styles.css"
DATA_JS = ROOT / "js" / "data.js"
APP_JS = ROOT / "js" / "app.js"
DIST = ROOT / "dist"
OUTPUT = DIST / "portafolio-single.html"

ASSET_RE = re.compile(r"assets/[A-Za-z0-9_./%\-]+")


def data_uri(path: Path) -> str:
    mime, _ = mimetypes.guess_type(path.name)
    if not mime:
        mime = "application/octet-stream"
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{encoded}"


def inline_assets(text: str) -> str:
    def replace(match: re.Match[str]) -> str:
        relative = match.group(0)
        # Los PDF de las ADAs pesan varios MB cada uno. Incrustarlos haría
        # que el archivo único superara los 100 MB, así que se dejan como
        # enlaces relativos a la carpeta assets/adas/.
        if relative.lower().endswith(".pdf"):
            return relative
        candidate = ROOT / relative
        if candidate.is_file():
            try:
                return data_uri(candidate)
            except OSError:
                return relative
        return relative

    return ASSET_RE.sub(replace, text)


def read(path: Path) -> str:
    if not path.is_file():
        raise FileNotFoundError(f"No se encontró el archivo: {path}")
    return path.read_text(encoding="utf-8")


def main() -> int:
    try:
        html = read(INDEX)
        css = read(CSS)
        data_js = read(DATA_JS)
        app_js = read(APP_JS)
    except FileNotFoundError as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1

    stylesheet_link = '<link rel="stylesheet" href="css/styles.css">'
    data_script = '<script src="js/data.js"></script>'
    app_script = '<script src="js/app.js" defer></script>'

    if stylesheet_link not in html:
        print("Error: no se encontró el enlace a css/styles.css en index.html.", file=sys.stderr)
        return 1
    if data_script not in html:
        print("Error: no se encontró el script js/data.js en index.html.", file=sys.stderr)
        return 1
    if app_script not in html:
        print("Error: no se encontró el script js/app.js en index.html.", file=sys.stderr)
        return 1

    html = html.replace(stylesheet_link, "<style>\n" + css + "\n</style>", 1)
    html = html.replace(data_script, "<script>\n" + data_js + "\n</script>", 1)
    html = html.replace(app_script, "<script>\n" + app_js + "\n</script>", 1)

    # Incrusta favicon e imágenes referenciadas desde el HTML, el CSS o data.js.
    html = inline_assets(html)
    html = inline_assets(html)

    # Los PDF quedan fuera del archivo único: dist/ está dentro del proyecto,
    # así que se ajusta la ruta para que la descarga siga funcionando.
    html = html.replace('"assets/adas/', '"../assets/adas/')
    html = html.replace("'assets/adas/", "'../assets/adas/")

    DIST.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(html, encoding="utf-8")

    size_kb = OUTPUT.stat().st_size / 1024
    print(f"Listo: {OUTPUT.relative_to(ROOT)} ({size_kb:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
