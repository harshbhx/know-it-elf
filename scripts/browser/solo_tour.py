import asyncio, os, sys
from pathlib import Path
from playwright.async_api import async_playwright

# Plays a full solo game on a desktop browser and saves screenshots.
# Usage: python3 scripts/browser/solo_tour.py (with `npm run preview` running)
#   KIE_BASE   site to test (default http://localhost:8788)
#   KIE_SHOTS  folder for screenshots (default shots/)
#   CHROME     optional path to a Chrome binary
BASE = os.environ.get("KIE_BASE", "http://localhost:8788").rstrip("/")
OUT = os.environ.get("KIE_SHOTS", "shots")
Path(OUT).mkdir(parents=True, exist_ok=True)


def launch_options():
    chrome = os.environ.get("CHROME")
    return {"executable_path": chrome, "args": ["--no-sandbox"]} if chrome else {}

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(**launch_options())
        desk = await browser.new_page(viewport={"width": 1366, "height": 860}, device_scale_factor=1)
        errors = []
        desk.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        desk.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        for path, name in [("/", "landing"), ("/how", "how"), ("/join", "join"), ("/solo", "solo-intro")]:
            await desk.goto(BASE + path)
            await desk.wait_for_timeout(1800)
            await desk.screenshot(path=f"{OUT}/{name}.png", full_page=True)
        # play a solo game
        await desk.goto(BASE + "/solo")
        await desk.fill("#solo-line", "training for a marathon")
        await desk.click("text=Start the game")
        await desk.wait_for_selector("text=Seal my ranking", timeout=15000)
        await desk.wait_for_timeout(600)
        await desk.screenshot(path=f"{OUT}/solo-board1.png", full_page=True)
        for board in range(2):
            gifts = desk.locator(".board button.gift")
            await gifts.nth(2).click(); await gifts.nth(5).click(); await gifts.nth(0).click()
            await desk.click("text=Mark coal (optional)")
            await gifts.nth(7).click()
            if board == 0:
                await desk.screenshot(path=f"{OUT}/solo-ranked.png", full_page=True)
            await desk.click("text=Seal my ranking")
            await desk.wait_for_selector("text=1st choice", timeout=20000)
            # Tinsel's guess decrypts once it's on screen, as it would for a player scrolling down.
            await desk.locator(".tinsel-card").scroll_into_view_if_needed()
            await desk.wait_for_timeout(3200)
            await desk.screenshot(path=f"{OUT}/solo-reveal{board+1}.png", full_page=True)
            await desk.click("text=Next board")
            await desk.wait_for_timeout(1500)
        await desk.wait_for_selector("text=Seal my pick", timeout=15000)
        await desk.screenshot(path=f"{OUT}/solo-nani.png", full_page=True)
        await desk.locator(".board button.gift").nth(2).click()
        await desk.click("text=Seal my pick")
        await desk.wait_for_selector("text=1st choice", timeout=20000)
        await desk.locator(".tinsel-card").scroll_into_view_if_needed()
        await desk.wait_for_timeout(9000)
        await desk.screenshot(path=f"{OUT}/solo-reveal3.png", full_page=True)
        await desk.click("text=See my wish card")
        await desk.wait_for_selector("text=Open my wish card", timeout=20000)
        await desk.screenshot(path=f"{OUT}/solo-finale.png", full_page=True)
        await desk.click("text=Open my wish card")
        await desk.wait_for_selector("text=Confirmed wants", timeout=20000)
        await desk.wait_for_timeout(500)
        await desk.screenshot(path=f"{OUT}/wishcard.png", full_page=True)
        # mobile join view
        phone = await browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        await phone.goto(BASE + "/")
        await phone.wait_for_timeout(1500)
        await phone.screenshot(path=f"{OUT}/mobile-landing.png", full_page=True)
        print("\n".join(errors) or "no console errors")
        await browser.close()
        return 1 if errors else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
