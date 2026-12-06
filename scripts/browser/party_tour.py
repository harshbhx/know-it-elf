import asyncio, os, sys
from pathlib import Path
from playwright.async_api import async_playwright

# Hosts a party on a TV-sized window, joins three phones and plays six turns.
# Usage: python3 scripts/browser/party_tour.py (with `npm run preview` running)
#   KIE_BASE   site to test (default http://localhost:8788)
#   KIE_SHOTS  folder for screenshots (default shots/)
#   CHROME     optional path to a Chrome binary
BASE = os.environ.get("KIE_BASE", "http://localhost:8788").rstrip("/")
OUT = os.environ.get("KIE_SHOTS", "shots")
Path(OUT).mkdir(parents=True, exist_ok=True)


def launch_options():
    chrome = os.environ.get("CHROME")
    return {"executable_path": chrome, "args": ["--no-sandbox"]} if chrome else {}

async def play_turn(phones, tv, shots=False):
    await tv.wait_for_selector("text=Gifts for", timeout=20000)
    await tv.wait_for_selector(".seal-chip:has-text('sealed')", timeout=20000)
    if shots:
        await tv.screenshot(path=f"{OUT}/tv-picking.png", full_page=True)
    for i, ph in enumerate(phones):
        if await ph.locator("text=Your turn: what would you want?").count():
            g = ph.locator(".board button.gift")
            await g.nth(1).click(); await g.nth(4).click(); await g.nth(6).click()
            await ph.click("text=Mark coal (optional)"); await g.nth(0).click()
            if shots:
                await ph.wait_for_timeout(900)  # let the marker finish drawing
                await ph.screenshot(path=f"{OUT}/phone-giftee.png", full_page=True)
            await ph.click("text=Seal my ranking")
        else:
            await ph.wait_for_selector("text=Seal my pick", timeout=10000)
            g = ph.locator(".board button.gift")
            await g.nth(1 if i % 2 == 0 else 3).click()
            if shots and i == 1:
                await ph.screenshot(path=f"{OUT}/phone-giver.png", full_page=True)
            await ph.click("text=Seal my pick")
    await tv.wait_for_selector("text=1st choice", timeout=20000)
    if shots:
        await tv.wait_for_timeout(1500)
        await tv.screenshot(path=f"{OUT}/tv-reveal.png", full_page=True)
        await phones[1].screenshot(path=f"{OUT}/phone-result.png", full_page=True)
    if await tv.locator("text=Skip to scores").count():
        try:
            await tv.click("text=Skip to scores", timeout=2000)
        except Exception:
            pass
    await tv.wait_for_selector("text=Next giftee", timeout=15000)
    if shots:
        await tv.screenshot(path=f"{OUT}/tv-scores.png", full_page=True)
    await tv.click("text=Next giftee")

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(**launch_options())
        tvctx = await browser.new_context(viewport={"width": 1440, "height": 900})
        tv = await tvctx.new_page()
        errors = []
        tv.on("pageerror", lambda e: errors.append(f"tv: {e}"))
        await tv.goto(BASE + "/")
        await tv.click("text=Host a party")
        await tv.wait_for_selector(".tv-code", timeout=15000)
        code = (await tv.inner_text(".tv-code")).strip()
        phones = []
        for name, line in [("Asha", "learning pottery"), ("Dev", "broke but happy"), ("Priya", "training for a marathon")]:
            ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
            ph = await ctx.new_page()
            ph.on("pageerror", lambda e, n=name: errors.append(f"{n}: {e}"))
            await ph.goto(f"{BASE}/join/{code}")
            await ph.fill("#name", name)
            await ph.fill("#line", line)
            await ph.click("text=Join the party")
            await ph.wait_for_selector("text=You're in!", timeout=15000)
            phones.append(ph)
        await tv.wait_for_timeout(600)
        await tv.screenshot(path=f"{OUT}/tv-lobby.png", full_page=True)
        await phones[0].screenshot(path=f"{OUT}/phone-lobby.png", full_page=True)
        await tv.click("text=Start the game")
        await play_turn(phones, tv, shots=True)
        for _ in range(5):
            await play_turn(phones, tv)
        await tv.wait_for_selector("text=Check your phones", timeout=20000)
        await tv.wait_for_timeout(1200)
        await tv.screenshot(path=f"{OUT}/tv-finale.png", full_page=True)
        await phones[2].wait_for_selector("text=Open my wish card", timeout=20000)
        await phones[2].screenshot(path=f"{OUT}/phone-finale.png", full_page=True)
        await phones[2].click("text=Open my wish card")
        await phones[2].wait_for_selector("text=Confirmed wants", timeout=20000)
        await phones[2].screenshot(path=f"{OUT}/phone-wishcard.png", full_page=True)
        print("\n".join(errors) or "no page errors")
        await browser.close()
        return 1 if errors else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
