import asyncio, os, sys
from pathlib import Path
from playwright.async_api import async_playwright

# Makes public/apple-touch-icon.png from public/favicon.svg, and public/og.png
# (1200 x 630) from the real landing page once its catalog demo has played.
# Usage: npx tsx scripts/brand.ts, then with `npm run dev` or `npm run preview` running:
#   python3 scripts/browser/brand_assets.py
#   KIE_BASE   site to use (default http://localhost:8788)
#   CHROME     optional path to a Chrome binary
ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("KIE_BASE", "http://localhost:8788").rstrip("/")

# Turns the landing page into a social card: the wordmark, the headline and the
# finished demo page, nothing else.
OG_CSS = """
.topbar nav, .lede, .cta, .join-line, .hero-fine, .demo-caption, main > section:not(.hero), .footer { display: none !important; }
.topbar { padding: 28px 56px 0 !important; max-width: none !important; }
.wordmark { font-size: 30px !important; }
main { padding: 0 56px !important; max-width: none !important; }
.hero { grid-template-columns: 430px minmax(0, 1fr) !important; gap: 48px !important; padding: 14px 0 0 !important; align-items: start !important; }
.hero h1 { font-size: 76px !important; margin-top: 40px !important; }
.hero-copy::after { content: "A holiday party game for friends and one AI elf. elf.byharsh.cv"; display: block; margin-top: 18px; font-size: 21px; color: var(--color-on-fir-soft); max-width: 22em; }
.demo-page .gift { min-height: 150px !important; }
"""


def launch_options():
    chrome = os.environ.get("CHROME")
    return {"executable_path": chrome, "args": ["--no-sandbox"]} if chrome else {}


async def main() -> int:
    async with async_playwright() as p:
        browser = await p.chromium.launch(**launch_options())
        page = await browser.new_page(viewport={"width": 180, "height": 180})
        svg = (ROOT / "public" / "favicon.svg").read_text("utf-8")
        await page.set_content(f"<html><body style='margin:0;background:#0F4433'><img src='data:image/svg+xml;utf8,{svg.replace('#', '%23')}' width='180' height='180' style='display:block'></body></html>")
        await page.wait_for_timeout(300)
        await page.screenshot(path=str(ROOT / "public" / "apple-touch-icon.png"))

        og = await browser.new_page(viewport={"width": 1200, "height": 630})
        await og.goto(BASE + "/")
        await og.add_style_tag(content=OG_CSS)
        await og.wait_for_timeout(9000)
        await og.screenshot(path=str(ROOT / "public" / "og.png"))
        await browser.close()
    print("Wrote public/apple-touch-icon.png and public/og.png")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
