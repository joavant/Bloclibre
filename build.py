#!/usr/bin/env python3
"""Assemble le studio autonome et sa page communauté. Python standard uniquement."""

import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
MODULES = (
    "community-core.js",
    "studio-model.js",
    "studio-render.js",
    "studio-data.js",
    "studio-ui.js",
    "studio-tools.js",
    "studio-actions.js",
    "studio-community.js",
)


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


def replace_once(text, marker, replacement):
    if text.count(marker) != 1:
        raise SystemExit(f"Assemblage interrompu : marqueur absent ou ambigu : {marker}")
    return text.replace(marker, replacement, 1)


def safe_script(js):
    # Empêche HTML de fermer un script au milieu d’une chaîne JavaScript.
    return re.sub(r"</script", r"<\\/script", js, flags=re.IGNORECASE)


def main():
    community_js = read("community-core.js") + '\nBloclibreCommunity.mount(document.getElementById("community-root"), window.BLOCLIBRE_CREATOR);\n'
    community = replace_once(read("community.template.html"), "/* COMMUNITY_CSS */", read("community.css"))
    community = replace_once(community, "/* COMMUNITY_JS */", safe_script(community_js))
    community = replace_once(community, "<!-- COMMUNITY_LICENSE -->", "<!--\n" + (ROOT / "LICENSE").read_text(encoding="utf-8") + "-->\n")
    (ROOT / "communaute.html").write_text(community, encoding="utf-8")
    css = "\n".join(read(name) for name in ("app.css", "studio.css", "studio-community.css"))
    extensions = "\n\n".join(read(name) for name in MODULES)
    for marker, value in (
        ('"__BLOCLIBRE_STUDIO_SITE_CSS__"', read("site-studio.css")),
        ('"__BLOCLIBRE_STUDIO_RUNTIME__"', read("site-runtime.js")),
        ('"__BLOCLIBRE_COMMUNITY_TEMPLATE__"', community),
    ):
        extensions = replace_once(extensions, marker, json.dumps(value, ensure_ascii=False))
    js = replace_once(read("app.js"), "/* STUDIO_EXTENSIONS */", extensions)
    html = replace_once(read("index.template.html"), "/* APP_CSS */", css)
    html = replace_once(html, "/* APP_JS */", safe_script(js))
    (ROOT / "index.html").write_text(html, encoding="utf-8")
    print(
        f"bloclibre Studio 2.2.0 · index.html : {len(html.encode('utf-8')):,} octets"
        f" · communaute.html : {len(community.encode('utf-8')):,} octets"
        " · zéro bibliothèque externe"
    )


if __name__ == "__main__":
    main()
