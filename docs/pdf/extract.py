"""Extrait le contenu du tableau de bord (textes, tableaux, graphiques vectoriels) pour le rapport LaTeX."""
import asyncio, json, subprocess, sys
from pathlib import Path
from playwright.async_api import async_playwright

H = Path(__file__).resolve().parent
HTML = H.parent / "ACTUAVIZ_DRS_le_pouls_de_la_France.html"
B = H / "build"; FIG = B / "fig"

JS_PAGE = r"""
async (id) => {
  const pg = document.getElementById('p-' + id), out = {id, blocks:[]};
  const ph = pg.querySelector('.ph'); out.title = ph ? (ph.querySelector('h2')||{}).textContent : '';
  const q = ph && ph.querySelector('p'); out.sub = q ? q.innerHTML : '';
  out.grp = (PG(id) || {}).grp || ''; out.nav = (PG(id) || {}).t || id;
  out.note = NOTES[id] || null;
  out.kpis = [...pg.querySelectorAll('.kpi')].filter(k => !k.closest('#s-kpi')).map(k => [k.querySelector('b').textContent.trim(), k.querySelector(':scope > span').innerHTML]);
  let n = 0;
  const walk = [...pg.querySelectorAll('.card, .ins')].filter(c => !c.classList.contains('ctl') && !c.parentElement.closest('.card'));
  for (const c of walk){
    if (c.classList.contains('ins')){ out.blocks.push({t:'ins', h:(c.querySelector('h4')||{}).textContent || 'À retenir', li:[...c.querySelectorAll('li')].map(l => (l.querySelector('div,span:last-child')||l).innerHTML)}); continue; }
    if (c.classList.contains('gcard')) continue;
    const h3 = c.querySelector('h3'), s = c.querySelector('p.s');
    const card = {t:'card', h:h3 ? h3.textContent.trim() : '', s:s ? s.innerHTML : '', items:[], leg:[...c.querySelectorAll('.leg span')].map(x => [getComputedStyle(x.querySelector('i')).backgroundColor, x.textContent.trim()])};
    for (const e of c.querySelectorAll('.js-plotly-plot, table.t, .wc, .map, .steps')){
      if (e.closest('.noprint')) continue;
      if (e.classList.contains('js-plotly-plot')){
        if (e.closest('.map')) continue;
        const w = Math.min(e.clientWidth, 760), h = e.clientHeight;
        try { await Plotly.relayout(e, {'font.family':'Source Sans 3, DejaVu Sans, sans-serif', 'font.size':13}); } catch(err) {}
        const url = await Plotly.toImage(e, {format:'svg', width:w, height:h});
        card.items.push({k:'plot', svg:decodeURIComponent(url.split(',')[1]), w, h, el:e.id}); }
      else if (e.tagName === 'TABLE'){
        const rows = [...e.querySelectorAll('tr')].map(r => [...r.children].filter(td => !td.classList.contains('mb')).map(td => td.innerText.replace(/\s+/g, ' ').trim()));
        card.items.push({k:'table', rows}); }
      else { e.setAttribute('data-xid', id + '-' + (++n)); card.items.push({k:'img', xid:id + '-' + n, w:e.clientWidth, h:e.clientHeight}); }
    }
    if (card.items.length) out.blocks.push(card);
  }
  return out;
}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":1400, "height":900}, device_scale_factor=2)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"file://{HTML}"); await pg.wait_for_timeout(1200)
        await pg.add_style_tag(content=".noprint{display:none!important} #pbg{display:none}")
        await pg.evaluate("document.getElementById('splash').classList.add('hidden'); setTheme('ivoire'); NOANIM = true;")
        await pg.click("#enter"); await pg.wait_for_timeout(500)
        await pg.evaluate("window.setSim = (p, r) => { const a = document.getElementById('s-prof'), b = document.getElementById('s-re'); a.value = p; b.value = r; a.dispatchEvent(new Event('input')); document.getElementById('s-run').click(); }; 0")
        ids = await pg.evaluate("PARTS.flatMap(([, ids]) => ids)")
        pages = []
        for id in ids:
            await pg.evaluate(f"go('{id}')"); await pg.wait_for_timeout(300)
            await pg.evaluate("if(!document.getElementById('modal').classList.contains('hidden')) closeNote()")
            if id == "risque":
                await pg.evaluate("setSim('sen','none')")
            await pg.wait_for_timeout(1800)
            if id in ("intro", "synthese", "conclusion", "methodo"):
                pages.append({"id": id}); 
                if id != "synthese": continue
            d = await pg.evaluate(JS_PAGE, id)
            for bl in d["blocks"]:
                for it in bl.get("items", []):
                    if it["k"] == "img":
                        f = FIG / f"{it['xid']}.png"; await pg.locator(f"[data-xid='{it['xid']}']").screenshot(path=str(f)); it["file"] = f.name
                    if it["k"] == "plot":
                        name = f"{id}-{it['el']}"; (FIG / f"{name}.svg").write_text(it.pop("svg"), encoding="utf-8")
                        subprocess.run(["rsvg-convert", "-f", "pdf", "-o", str(FIG / f"{name}.pdf"), str(FIG / f"{name}.svg")], check=True)
                        it["file"] = f"{name}.pdf"
            if id == "synthese":
                d["gauges"] = await pg.evaluate("""[...document.querySelectorAll('#p-synthese .gcard')].map(c => [c.querySelector('.gt').textContent.trim(),
                    (c.querySelector('.val')||{}).textContent || '', (c.querySelector('.lab')||{}).textContent || '', (c.querySelector('.one')||{}).innerHTML || ''])""")
            pages[-1:] = pages[-1:] if pages and pages[-1].get("id") == id and len(pages[-1]) > 1 else pages[-1:]
            if pages and pages[-1] == {"id": id}: pages[-1] = d
            else: pages.append(d)
            print("  ", id, len(d["blocks"]), "blocs")
        # simulateur : quatre profils, puis traités de réassurance sur le profil seniors
        await pg.evaluate("go('risque')"); await pg.wait_for_timeout(500)
        sim = {"profils": [], "traites": []}
        for prof in ["pop", "prev", "empr", "sen"]:
            await pg.evaluate(f"setSim('{prof}','none')"); await pg.wait_for_timeout(1500)
            sim["profils"].append({"prof": await pg.evaluate("document.querySelector('#s-prof').selectedOptions[0].text"),
                "kpis": await pg.evaluate("[...document.querySelectorAll('#s-kpi .kpi')].map(k => [k.querySelector('b').textContent, k.querySelector('span').textContent])"),
                "cap": await pg.evaluate("document.getElementById('s-cap-c').data[0].y")})
        for tr in ["none", "qp20", "qp50", "sl1", "sl2"]:
            await pg.evaluate(f"setSim('sen','{tr}')"); await pg.wait_for_timeout(1500)
            sim["traites"].append({"tr": await pg.evaluate("document.querySelector('#s-re').selectedOptions[0].text"), "cap": await pg.evaluate("document.getElementById('s-cap-c').data[0].y"),
                "verdict": await pg.evaluate("document.getElementById('s-verdict').innerText")})
        data = await pg.evaluate("({meta:D.meta, k:{amp:D.A.k, B:D.B.k, dl:D.B.dlnm && {rr_h5:D.B.dlnm.rr_h5, rr_c5:D.B.dlnm.rr_c5}, I:{cum:D.I.cum, seuil:D.I.seuil}, H:D.H.temp, S:D.S.k, R:{ecart:D.R.ecart, ecart_cov:D.R.ecart_cov, q:D.R.quint.smr.m, cor:D.R.cor.smr.pauv}, G:{moran:D.G.moran, k:D.G.k}, F:D.F.temp && {j_av:D.F.temp.j_avant, j_ap:D.F.temp.j_apres, tend:D.F.temp.tendance}, N:{temp:D.N.temp, mort:D.N.mort}, C:{k:D.C.k, pur:D.C.purete}, E:D.E.majeurs, attrib:D.B.attrib.total}})")
        json.dump({"pages": pages, "sim": sim, "data": data}, open(B / "content.json", "w"), ensure_ascii=False, indent=1)
        print("erreurs :", errs); await b.close()
asyncio.run(main())
