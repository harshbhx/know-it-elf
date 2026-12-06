import asyncio, os, re, sys
from pathlib import Path
from playwright.async_api import async_playwright

# Plays the game under the Content Security Policy from netlify.toml, which the
# local server doesn't send: pages, docs, the TV's QR code, a blob: worker (as
# canvas-confetti makes), a whole solo game and the wish-card picture. Then
# opens the card link as someone else and checks there's no delete button.
# Usage: python3 scripts/browser/security_check.py (with `npm run preview` running)
#   KIE_BASE  site to test (default http://localhost:8788)
BASE = os.environ.get("KIE_BASE", "http://localhost:8788").rstrip("/")
ROOT = Path(__file__).resolve().parents[2]
CSP = re.search(r'Content-Security-Policy = "([^"]+)"', (ROOT / "netlify.toml").read_text()).group(1)
# Serving pages through Playwright makes Chrome treat them as public, which would
# block the socket to localhost; that check isn't what's being tested here.
ARGS = ["--no-sandbox", "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"]


async def with_csp(route):
    response = await route.fetch()
    headers = dict(response.headers)
    if "text/html" in headers.get("content-type", ""):
        headers["content-security-policy"] = CSP
    await route.fulfill(response=response, headers=headers)


async def main():
    problems = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS)
        ctx = await browser.new_context(viewport={"width": 1366, "height": 860}, accept_downloads=True)
        await ctx.route("**/*", with_csp)
        page = await ctx.new_page()
        page.on("console", lambda m: problems.append(f"{m.type}: {m.text[:200]}") if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: problems.append(f"pageerror: {e}"))
        for path in ["/", "/how", "/join", "/docs/", "/docs/design-system/", "/host"]:
            await page.goto(BASE + path)
            await page.wait_for_timeout(1500)
        worker = await page.evaluate("""() => new Promise((resolve) => {
          try {
            const w = new Worker(URL.createObjectURL(new Blob(["postMessage(1)"], { type: "text/javascript" })));
            w.onmessage = () => resolve("ok");
            w.onerror = (e) => resolve("error " + e.message);
            setTimeout(() => resolve("timeout"), 2000);
          } catch (e) { resolve("threw " + e); }
        })""")
        if worker != "ok":
            problems.append(f"blob: worker {worker}")
        await page.goto(BASE + "/solo")
        await page.fill("#solo-line", "learning to bake")
        await page.click("text=Start the game")
        for _ in range(2):
            await page.wait_for_selector("text=Lock in my ranking", timeout=15000)
            for key in "bea":
                await page.keyboard.press(key)
            await page.click("text=Lock in my ranking")
            await page.wait_for_selector("text=1st choice", timeout=20000)
            await page.wait_for_timeout(2000)
            await page.click("text=Next board")
        await page.wait_for_selector("text=Lock in my pick", timeout=15000)
        await page.keyboard.press("c")
        await page.click("text=Lock in my pick")
        await page.wait_for_selector("text=1st choice", timeout=20000)
        await page.wait_for_timeout(2500)
        await page.click("text=See my wish card")
        await page.click("text=Open my wish card")
        await page.wait_for_selector("text=Confirmed wants", timeout=20000)
        await page.wait_for_timeout(3000)
        async with page.expect_download() as download:
            await page.click("text=Save as image")
        if not (await download.value).suggested_filename.endswith(".png"):
            problems.append("the wish-card picture didn't download")
        if await page.locator(".hold-delete").count() == 0:
            problems.append("the owner has no delete button")
        stranger = await (await browser.new_context()).new_page()
        await stranger.goto(page.url)
        await stranger.wait_for_selector("text=Confirmed wants", timeout=20000)
        if await stranger.locator(".hold-delete").count() > 0:
            problems.append("someone with the link can see the delete button")
        await browser.close()
    print("\n".join(problems) or "ok: no CSP violations, console errors or ownership problems")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
