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
FIGTREE = ROOT / "node_modules" / "@fontsource-variable" / "figtree" / "files" / "figtree-latin-wght-normal.woff2"

# Colors come from DESIGN.md: ink on white, hairlines, Tinsel's green tint for notes.
THEME = {
    "fontFamily": "Figtree Variable, Figtree, system-ui, sans-serif",
    "fontSize": "15px",
    "background": "transparent",
    "primaryColor": "#FFFFFF",
    "primaryTextColor": "#222222",
    "primaryBorderColor": "#222222",
    "secondaryColor": "#F7F7F7",
    "secondaryTextColor": "#222222",
    "secondaryBorderColor": "#DDDDDD",
    "tertiaryColor": "#E7F4EE",
    "tertiaryTextColor": "#075A3E",
    "tertiaryBorderColor": "#0B7A55",
    "lineColor": "#6A6A6A",
    "textColor": "#222222",
    "mainBkg": "#FFFFFF",
    "nodeBorder": "#222222",
    "clusterBkg": "#F7F7F7",
    "clusterBorder": "#DDDDDD",
    "edgeLabelBackground": "#FFFFFF",
    "labelBackground": "#FFFFFF",
    "titleColor": "#222222",
    "actorBkg": "#FFFFFF",
    "actorBorder": "#222222",
    "actorTextColor": "#222222",
    "actorLineColor": "#C1C1C1",
    "signalColor": "#222222",
    "signalTextColor": "#222222",
    "noteBkgColor": "#E7F4EE",
    "noteTextColor": "#075A3E",
    "noteBorderColor": "#0B7A55",
    "activationBkgColor": "#F7F7F7",
    "activationBorderColor": "#222222",
    "sequenceNumberColor": "#FFFFFF",
    "stateBkg": "#FFFFFF",
    "stateLabelColor": "#222222",
    "nodeTextColor": "#222222",
    "stateBorder": "#222222",
    "transitionColor": "#6A6A6A",
    "transitionLabelColor": "#222222",
    "compositeBackground": "#F7F7F7",
    "altBackground": "#F7F7F7",
}


def sources() -> list[Path]:
    files = [ROOT / "README.md", ROOT / "DESIGN.md"]
    files += sorted((ROOT / "docs").glob("*.md"))
    return [f for f in files if f.exists()]


def diagram_id(source: str) -> str:
    return hashlib.sha1(source.strip().encode("utf-8")).hexdigest()[:10]


def font_face() -> str:
    return (
        '@font-face{font-family:"Figtree Variable";font-weight:300 900;'
        f'src:url("{FIGTREE.as_uri()}") format("woff2-variations")}}'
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

    page_html = f"<!doctype html><html><head><meta charset='utf-8'><style>{font_face()} body{{font-family:'Figtree Variable'}}</style></head><body><div id='out'></div></body></html>"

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
