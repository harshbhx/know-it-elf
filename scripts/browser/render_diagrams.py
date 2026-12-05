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
FONTS = ROOT / "node_modules" / "@fontsource"

# Colors come from DESIGN.md (the Read polarity: paper, plum and gold).
THEME = {
    "fontFamily": "Nunito, ui-rounded, system-ui, sans-serif",
    "fontSize": "15px",
    "background": "transparent",
    "primaryColor": "#fdf8ee",
    "primaryTextColor": "#2a1830",
    "primaryBorderColor": "#643074",
    "secondaryColor": "#f7ecd6",
    "secondaryTextColor": "#2a1830",
    "secondaryBorderColor": "#643074",
    "tertiaryColor": "#f8d983",
    "tertiaryTextColor": "#2a1830",
    "tertiaryBorderColor": "#c8962a",
    "lineColor": "#643074",
    "textColor": "#2a1830",
    "mainBkg": "#fdf8ee",
    "nodeBorder": "#643074",
    "clusterBkg": "#f7ecd6",
    "clusterBorder": "#d9c193",
    "edgeLabelBackground": "#fdf8ee",
    "labelBackground": "#fdf8ee",
    "titleColor": "#2a1830",
    "actorBkg": "#fdf8ee",
    "actorBorder": "#643074",
    "actorTextColor": "#2a1830",
    "actorLineColor": "#9c86a6",
    "signalColor": "#2a1830",
    "signalTextColor": "#2a1830",
    "noteBkgColor": "#f8d983",
    "noteTextColor": "#2a1830",
    "noteBorderColor": "#c8962a",
    "activationBkgColor": "#f7ecd6",
    "activationBorderColor": "#643074",
    "sequenceNumberColor": "#fdf8ee",
    "stateBkg": "#fdf8ee",
    "stateLabelColor": "#2a1830",
    "nodeTextColor": "#2a1830",
    "stateBorder": "#643074",
    "transitionColor": "#643074",
    "transitionLabelColor": "#2a1830",
    "compositeBackground": "#f7ecd6",
    "altBackground": "#f7ecd6",
}


def sources() -> list[Path]:
    files = [ROOT / "README.md", ROOT / "DESIGN.md"]
    files += sorted((ROOT / "docs").glob("*.md"))
    return [f for f in files if f.exists()]


def diagram_id(source: str) -> str:
    return hashlib.sha1(source.strip().encode("utf-8")).hexdigest()[:10]


def font_face(family: str, weight: int) -> str:
    folder = family.lower().replace(" ", "-")
    path = FONTS / folder / "files" / f"{folder}-latin-{weight}-normal.woff2"
    return f'@font-face{{font-family:"{family}";font-weight:{weight};src:url("{path.as_uri()}") format("woff2")}}'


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

    fonts = "".join(font_face(f, w) for f, w in [("Nunito", 400), ("Nunito", 700), ("Nunito", 800), ("Fredoka", 600)])
    page_html = f"<!doctype html><html><head><meta charset='utf-8'><style>{fonts} body{{font-family:Nunito}}</style></head><body><div id='out'></div></body></html>"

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
