import asyncio, os, sys
from pathlib import Path
from playwright.async_api import async_playwright

# Runs axe (axe-core, a dev dependency) on the main pages and on a board and a
# reveal mid-game, and lists every violation of WCAG 2.1 A/AA and best practice.
# Usage: python3 scripts/browser/a11y_scan.py (with `npm run preview` running)
#   KIE_BASE  site to test (default http://localhost:8788)
BASE = os.environ.get("KIE_BASE", "http://localhost:8788").rstrip("/")
AXE = (Path(__file__).resolve().parents[2] / "node_modules/axe-core/axe.min.js").read_text()
TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]


async def scan(page, name):
    await page.add_script_tag(content=AXE)
    found = await page.evaluate(
        """async (tags) => (await axe.run(document, { resultTypes: ["violations"], runOnly: { type: "tag", values: tags } }))
          .violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")), count: v.nodes.length }))""",
        TAGS,
    )
    for v in found:
        print(f"{name}: [{v['impact']}] {v['id']} x{v['count']}: {v['help']}")
        for target in v["targets"]:
            print(f"    {target}")
    return len(found)


async def main():
    total = 0
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--no-sandbox"])
        page = await browser.new_page(viewport={"width": 1366, "height": 860})
        for path in ["/", "/how", "/join", "/solo", "/docs/", "/docs/architecture/", "/no-such-page"]:
            await page.goto(BASE + path)
            await page.wait_for_timeout(1500)
            total += await scan(page, path)
        await page.goto(BASE + "/solo")
        await page.click("text=Start the game")
        await page.wait_for_selector("text=Lock in my ranking", timeout=15000)
        await page.wait_for_timeout(800)
        total += await scan(page, "board")
        for key in "abc":
            await page.keyboard.press(key)
        await page.click("text=Lock in my ranking")
        await page.wait_for_selector("text=1st choice", timeout=20000)
        await page.wait_for_timeout(3500)
        total += await scan(page, "reveal")
        await browser.close()
    print(f"{total} violation types" if total else "ok: no axe violations")
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
