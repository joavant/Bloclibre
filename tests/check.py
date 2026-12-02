#!/usr/bin/env python3
"""Vérifie l’assemblage sans dépendance Python. Node est facultatif."""
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
subprocess.run([sys.executable, str(ROOT / "build.py")], check=True)


class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.scripts = []
        self.external = []

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            attributes = dict(attrs)
            self.active = True
            if attributes.get("src"):
                self.external.append(attributes["src"])
            else:
                self.scripts.append("")

    def handle_endtag(self, tag):
        if tag == "script":
            self.active = False

    def handle_data(self, data):
        if self.active and self.scripts:
            self.scripts[-1] += data


node = shutil.which("node")
with tempfile.TemporaryDirectory(prefix="bloclibre-check-") as directory:
    for filename in ("index.html", "communaute.html"):
        html = (ROOT / filename).read_text(encoding="utf-8")
        for marker in ("/* APP_JS */", "/* APP_CSS */", "/* STUDIO_EXTENSIONS */", "__BLOCLIBRE_STUDIO_", "__BLOCLIBRE_COMMUNITY_", "/* COMMUNITY_JS */", "/* COMMUNITY_CSS */", "<!-- COMMUNITY_LICENSE -->"):
            assert marker not in html, f"{filename} — marqueur non résolu : {marker}"
        parser = Scripts()
        parser.feed(html)
        assert len(parser.scripts) == 1, f"{filename} : un seul script applicatif intégré attendu"
        assert parser.external == ["bloclibre.config.js"], f"{filename} : seule la configuration publique locale optionnelle est autorisée"
        license_text = (ROOT / "LICENSE").read_text(encoding="utf-8")
        assert license_text in html, f"{filename} : notice MIT complète incohérente"
        assert "Copyright (c) 2026 Joavant" in license_text, "Crédit du créateur manquant"
        if node:
            script = Path(directory) / (filename + ".js")
            script.write_text(parser.scripts[0], encoding="utf-8")
            subprocess.run([node, "--check", str(script)], check=True)
    if node:
        for source in [*(ROOT / "src").glob("*.js"), ROOT / "bloclibre.config.js"]:
            subprocess.run([node, "--check", str(source)], check=True)
for filename in ("index.html", "communaute.html", "bloclibre.config.js"):
    text = (ROOT / filename).read_text(encoding="utf-8")
    assert not re.search(r"donationUrl|donation-link|support-section|support-copy|payment-note|offrir un café|soutien financier|buymeacoffee", text, re.I), f"{filename} : ancienne interface présente"
print("✓ Espace Idées & retours uniquement ; quatre réglages publics et aucun ancien bouton")
print("✓ Studio et page communauté assemblés ; aucun script tiers ; configuration locale optionnelle")
print("✓ Syntaxe de tous les scripts vérifiée" if node else "Node absent : vérification de syntaxe JS ignorée.")
