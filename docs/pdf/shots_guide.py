import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
H = Path(__file__).resolve().parent; G = H / "build" / "guide"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":1366, "height":800})
        await pg.goto(f"file://{H.parent / 'ACTUAVIZ_DRS_le_pouls_de_la_France.html'}"); await pg.wait_for_timeout(2500)
        async def snap(n): await pg.screenshot(path=str(G / f"{n}.jpg"), type="jpeg", quality=72)
        await snap("01_ouverture")
        await pg.click("#start"); await pg.wait_for_timeout(1500); await snap("02_accueil")
        await pg.click("#enter"); await pg.wait_for_timeout(1500); await snap("03_intro")
        await pg.evaluate("go('chocs')"); await pg.wait_for_timeout(1200); await snap("04_note")
        await pg.evaluate("closeNote()"); await pg.wait_for_timeout(2500); await snap("05_page")
        await pg.evaluate("go('synthese')"); await pg.wait_for_timeout(600); await pg.evaluate("if(!document.getElementById('modal').classList.contains('hidden')) closeNote()"); await pg.wait_for_timeout(2500); await snap("06_synthese")
        await pg.evaluate("document.querySelector('#s-map').scrollIntoView()"); await pg.wait_for_timeout(800); await snap("07_carte")
        await pg.evaluate("go('risque')"); await pg.wait_for_timeout(600); await pg.evaluate("if(!document.getElementById('modal').classList.contains('hidden')) closeNote()"); await pg.wait_for_timeout(2500)
        await pg.select_option("#s-prof", "sen"); await pg.wait_for_timeout(500); await snap("08_simulateur")
        await pg.click("#drsn-fab"); await pg.wait_for_timeout(700)
        for q in ["Le SMR de la Creuse", "C'est quoi la VaR ?"]:
            await pg.fill("#drsn-i", q); await pg.press("#drsn-i", "Enter"); await pg.wait_for_timeout(1300)
        await snap("11_drsn"); await pg.click("#drsn-x")
        await pg.evaluate("go('methodo')"); await pg.wait_for_timeout(1500); await snap("09_methodo")
        await pg.evaluate("go('rythme')"); await pg.wait_for_timeout(600); await pg.evaluate("if(!document.getElementById('modal').classList.contains('hidden')) closeNote()")
        await pg.evaluate("setTheme('sauge')"); await pg.wait_for_timeout(2500); await snap("10_theme")
        await b.close()
asyncio.run(main())
