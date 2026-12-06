"""Pre-renders every ```mermaid block in README.md, DESIGN.md and docs/*.md to SVG.

GitHub draws Mermaid itself; the docs site inlines these SVGs instead, so its
pages don't ship a 3 MB diagram library. Files are named by a hash of the
diagram's source (docs/diagrams/<hash>.svg), so editing a diagram means
running this again and committing the new SVG.

Usage (needs Python 3 + Playwright, and Mermaid from npm without saving it):
    npm i --no-save mermaid@11
    python3 scripts/browser/render_diagrams.py [--mermaid path/to/mermaid.min.js]

Set CHROME to use a specific Chrome binary.
"""

import argparse
import asyncio
import hashlib
import json
import os
import re
import sys
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "diagrams"
ARCHIVO = ROOT / "node_modules" / "@fontsource-variable" / "archivo" / "files" / "archivo-latin-wdth-normal.woff2"

# Colors come from DESIGN.md: white paper printed in fir ink, with foil for notes.
THEME = {
    "fontFamily": "Archivo Variable, Archivo, system-ui, sans-serif",
    "fontSize": "15px",
    "background": "transparent",
    "primaryColor": "#FFFFFF",
    "primaryTextColor": "#0F4433",
    "primaryBorderColor": "#0F4433",
    "secondaryColor": "#F2F4F0",
    "secondaryTextColor": "#0F4433",
    "secondaryBorderColor": "#0F4433",
    "tertiaryColor": "#FFF0B8",
    "tertiaryTextColor": "#0F4433",
    "tertiaryBorderColor": "#C9993A",
    "lineColor": "#0F4433",
    "textColor": "#0F4433",
    "mainBkg": "#FFFFFF",
    "nodeBorder": "#0F4433",
    "clusterBkg": "#F2F4F0",
    "clusterBorder": "#D8DED8",
    "edgeLabelBackground": "#FFFFFF",
    "labelBackground": "#FFFFFF",
    "titleColor": "#0F4433",
    "actorBkg": "#FFFFFF",
    "actorBorder": "#0F4433",
    "actorTextColor": "#0F4433",
    "actorLineColor": "#4A6B5E",
    "signalColor": "#0F4433",
    "signalTextColor": "#0F4433",
    "noteBkgColor": "#FFF0B8",
    "noteTextColor": "#0F4433",
    "noteBorderColor": "#C9993A",
    "activationBkgColor": "#F2F4F0",
    "activationBorderColor": "#0F4433",
    "sequenceNumberColor": "#FFFFFF",
    "stateBkg": "#FFFFFF",
    "stateLabelColor": "#0F4433",
    "nodeTextColor": "#0F4433",
    "stateBorder": "#0F4433",
    "transitionColor": "#0F4433",
    "transitionLabelColor": "#0F4433",
    "compositeBackground": "#F2F4F0",
    "altBackground": "#F2F4F0",
}


def sources() -> list[Path]:
    files = [ROOT / "README.md", ROOT / "DESIGN.md"]
    files += sorted((ROOT / "docs").glob("*.md"))
    return [f for f in files if f.exists()]


def diagram_id(source: str) -> str:
    return hashlib.sha1(source.strip().encode("utf-8")).hexdigest()[:10]


def font_face() -> str:
    return (
        '@font-face{font-family:"Archivo Variable";font-weight:100 900;font-stretch:62% 125%;'
        f'src:url("{ARCHIVO.as_uri()}") format("woff2-variations")}}'
    )


async def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mermaid", default=str(ROOT / "node_modules" / "mermaid" / "dist" / "mermaid.min.js"))
    args = parser.parse_args()
    mermaid_js = Path(args.mermaid)
    if not mermaid_js.exists():
        print(f"Mermaid not found at {mermaid_js}. Run: npm i --no-save mermaid@11", file=sys.stderr)
        return 1

    blocks: dict[str, str] = {}
    for file in sources():
        for match in re.finditer(r"```mermaid\n(.*?)```", file.read_text("utf-8"), re.S):
            blocks[diagram_id(match.group(1))] = match.group(1).strip()
    OUT.mkdir(parents=True, exist_ok=True)

    page_html = f"<!doctype html><html><head><meta charset='utf-8'><style>{font_face()} body{{font-family:'Archivo Variable'}}</style></head><body><div id='out'></div></body></html>"

    async with async_playwright() as p:
        chrome = os.environ.get("CHROME")
        browser = await p.chromium.launch(**({"executable_path": chrome, "args": ["--no-sandbox"]} if chrome else {}))
        page = await browser.new_page()
        await page.set_content(page_html)
        await page.add_script_tag(path=str(mermaid_js))
        await page.evaluate("document.fonts.ready")
        await page.evaluate(
            "theme => mermaid.initialize({ startOnLoad: false, theme: 'base', themeVariables: theme, securityLevel: 'strict', flowchart: { curve: 'basis', padding: 14 }, sequence: { mirrorActors: false } })",
            THEME,
        )
        written = 0
        for key, source in blocks.items():
            svg = await page.evaluate("([id, src]) => mermaid.render(id, src).then(r => r.svg)", [f"d-{key}", source])
            (OUT / f"{key}.svg").write_text(svg, "utf-8")
            written += 1
        await browser.close()

    # Remove diagrams nothing refers to any more.
    for old in OUT.glob("*.svg"):
        if old.stem not in blocks:
            old.unlink()
    (OUT / "index.json").write_text(json.dumps(sorted(blocks), indent=2) + "\n", "utf-8")
    print(f"Rendered {written} diagrams to {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
