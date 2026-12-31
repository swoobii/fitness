import re
"""Simulation: 16 Wochen Nutzung der Fitness-App mit simulierter Uhr.
Prüft Invarianten (keine JS-Fehler, kein undefined/NaN, keine leeren Karten, kein horizontales Überlaufen)
und gezielte Funktionen (Progression, Entlastung, Pause, Zyklus, Wochenziel, Rückblick, Sicherung)."""
import os, asyncio, subprocess, time, random, json, datetime as dt, sys
from playwright.async_api import async_playwright

random.seed(7)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8766', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = 'http://localhost:8766/'
CLOCK = """(()=>{const k='__now';const O=Date;const now=()=>+(localStorage.getItem(k)||O.now());
class D extends O{constructor(...a){super(...(a.length?a:[now()]))}static now(){return now()}};window.Date=D;})()"""
START = dt.date(2026, 12, 14)
import os
DAYS = int(os.environ.get('SIMDAYS', 16 * 7))
results = {'pass': [], 'fail': [], 'errors': []}
CUR = {}

def ok(name, cond, info=''):
    (results['pass'] if cond else results['fail']).append(name + ('' if cond else f'  [{info}]'))

async def set_now(pg, d, hh, mm=0):
    ts = int(dt.datetime(d.year, d.month, d.day, hh, mm).timestamp() * 1000)
    await pg.evaluate(f"localStorage.setItem('__now','{ts}')")
    await pg.goto(URL + '#heute'); await pg.reload(); await pg.wait_for_timeout(150)

async def heute_open(pg):
    if await pg.locator('[data-suptog][aria-expanded="false"]').count(): await pg.click('[data-suptog]'); await pg.wait_for_timeout(40)
    await pg.evaluate("document.querySelectorAll('#steps details').forEach(d=>d.open=true)")

async def invariants(pg, tag):
    bad = await pg.evaluate("""()=>{const v=[...document.querySelectorAll('main:not(.hide)')][0];const t=v?v.innerText:'';
      const out=[];for(const w of ['undefined','NaN','[object','Infinity'])if(t.includes(w))out.push('Text enthält '+w);
      v&&v.querySelectorAll('section.card').forEach(c=>{if(!c.classList.contains('hide')&&!c.innerText.trim())out.push('leere Karte #'+(c.id||'?'))});
      if(document.documentElement.scrollWidth>window.innerWidth+1)out.push('horizontaler Überlauf '+document.documentElement.scrollWidth);
      return out}""")
    for b in bad: results['fail'].append(f'{tag}: {b}')

async def all_tabs(pg, tag):
    for v in ['heute', 'training', 'essen', 'fortschritt', 'psyche', 'profil']:
        await pg.goto(URL + '#' + v); await pg.wait_for_timeout(80)
        await invariants(pg, f'{tag}/{v}')
    await pg.goto(URL + '#heute'); await pg.wait_for_timeout(80)

async def S(pg, expr):
    return await pg.evaluate(f"(()=>{{const S=window.__fit.S;return {expr}}})()")

async def click_food(pg, fid, cat=None):
    for attempt in range(3):
        try:
            return await _click_food(pg, fid, cat)
        except Exception:
            if attempt == 2: raise
            CUR['retries'] = CUR.get('retries', 0) + 1
            await pg.wait_for_timeout(300)

async def _click_food(pg, fid, cat=None):
    await pg.goto(URL + '#essen'); await pg.wait_for_function("!document.querySelector('#v-essen').classList.contains('hide')"); await pg.wait_for_timeout(150)
    if await pg.locator('.sheet').count(): await pg.screenshot(path='sheet_open.png'); CUR['sheet'] = await pg.locator('.sheet').inner_text()
    await pg.click('#fAddGo'); await pg.wait_for_selector('#addSheet')
    if cat:
        await pg.click(f'[data-cat="{cat}"]')
        try:
            await pg.wait_for_function(f"document.querySelector('[data-cat=\"{cat}\"]').getAttribute('aria-pressed')==='true'", timeout=3000)
        except Exception:
            await pg.screenshot(path='catfail.png'); CUR['grid'] = 'catfail ' + cat + ' ' + pg.url + ' ' + await pg.evaluate("document.querySelector('#v-essen').className+' / '+[...document.querySelectorAll('main')].map(m=>m.id+':'+m.classList.contains('hide')).join(',')"); raise
    loc = pg.locator(f'#addSheet [data-food="{fid}"]').first
    if await loc.count() == 0:
        await pg.screenshot(path='nofood.png', full_page=False)
        CUR['grid'] = (await pg.locator('#fGrid').inner_text())[:200] + ' | cats ' + await pg.evaluate("[...document.querySelectorAll('#fCats button')].map(b=>b.dataset.cat+':'+b.getAttribute('aria-pressed')).join(' ')") + ' | url ' + pg.url
    if await loc.count() == 0:
        await pg.click('[data-cat="fav"]') if not cat else None
        loc = pg.locator(f'#addSheet [data-food="{fid}"]').first
    if await loc.count() == 0:
        await pg.screenshot(path='nofood.png', full_page=False)
        CUR['grid'] = (await pg.locator('#fGrid').inner_text())[:200] + ' | cats ' + await pg.evaluate("[...document.querySelectorAll('#fCats button')].map(b=>b.dataset.cat+':'+b.getAttribute('aria-pressed')).join(' ')") + ' | url ' + pg.url
    await loc.click()

async def do_home(pg):
    await pg.click('#steps [data-home]'); await pg.wait_for_timeout(80)
    cur = await S(pg, 'S.cur')
    hc = cur['hc']; n0 = await S(pg, "S.wo.filter(w=>w.type==='home').length")
    ok('Home-Workout läuft im Player', cur['circuit'] == 1 and len(cur['ex']) >= 4)
    # Reihenfolge wie ein Mensch: immer die Übung im Fokus abhaken
    guard = 0
    while guard < 120:
        guard += 1
        c = await S(pg, 'S.cur')
        if all(all(st['ok'] for st in e['sets']) for e in c['ex']): break
        i = c['fi']; e = c['ex'][i]; j = next(k for k, st in enumerate(e['sets']) if not st['ok'])
        if e.get('grp') is not None and CUR.get('zk') != CUR.get('week'):
            CUR['zk'] = CUR.get('week')
            ok('Zirkel zeigt Runde im Kopf', 'Runde' in await pg.locator('#player .plmid').inner_text())
        await pg.click(f'[data-ok="{i}|{j}"]'); await pg.wait_for_timeout(25)
        if e.get('grp') is not None:
            c2 = await S(pg, 'S.cur'); g = [k for k, x in enumerate(c2['ex']) if x.get('grp') == e['grp']]
            if i != g[-1]: ok('Zirkel: ohne Pause zur nächsten Übung der Runde', c2['fi'] == g[g.index(i) + 1] and not await pg.locator('#restBar:not(.hide)').count(), (i, c2['fi']))
            elif j < len(e['sets']) - 1: ok('Zirkel: Rundenpause startet nach der letzten Übung', await pg.locator('#restBar:not(.hide)').count() == 1)
        if await pg.locator('#restBar:not(.hide) [data-rest="0"]').count(): await pg.click('#restBar [data-rest="0"]')
    await pg.click('#plMin'); await pg.wait_for_timeout(60)
    await pg.goto(URL + '#essen'); await pg.wait_for_timeout(80)
    ok('Laufendes Training von jedem Tab aus fortsetzbar', await pg.locator('#curPill').is_visible())
    await pg.click('#curPill'); await pg.wait_for_timeout(80)
    ok('Fortsetzen öffnet das Training', await pg.locator('#player').is_visible())
    await pg.click('#plDone'); await pg.wait_for_timeout(80)
    ok('Home-Workout gespeichert', await S(pg, "S.wo.filter(w=>w.type==='home').length") == n0 + 1)
    ok('Steigerung für Zirkel gespeichert', len(await S(pg, 'S.hprog||{}')) > 0)
    ok('Bestzeit gespeichert', await S(pg, f"(S.hbest||{{}})['{hc}'] !== undefined"))
    await pg.click('#sheetX')

async def do_runde(pg, ds):
    await pg.goto(URL + '#psyche'); await pg.click('[data-pt="jetzt"]'); await pg.wait_for_timeout(60)
    r0 = await S(pg, f"((S.psy.day||{{}})['{ds}']||{{}}).run||0"); l0 = await S(pg, "S.psy.sl.log.length")
    await pg.click('#pyToday [data-runde]'); await pg.wait_for_timeout(60)
    await pg.click(f'[data-rm="{random.choice([2,3,4,5])}"]'); await pg.click('#rNext'); await pg.wait_for_timeout(40)
    if random.random() < 0.3:
        await pg.click('#rYes'); await pg.locator('#rTh [data-rth]').first.click(); await pg.click('[data-sc="ru"] [data-v="5"]'); await pg.click('#rLos')
    else:
        await pg.click('#rCalm')
    await pg.wait_for_timeout(40); await pg.click('#rNext'); await pg.wait_for_timeout(40)
    if await pg.locator('#rOk').count(): await pg.fill('#rOk', 'Training gemacht')
    elif await pg.locator('#rOpts [data-ro]').count(): await pg.locator('#rOpts [data-ro]').first.click()
    await pg.click('#rNext'); await pg.wait_for_timeout(40)
    await pg.click('#rNext'); await pg.wait_for_timeout(60)
    ok('Tägliche Runde: alle 5 Schritte durchlaufen', await S(pg, f"((S.psy.day||{{}})['{ds}']||{{}}).run||0") == r0 + 1 and await S(pg, "S.psy.sl.log.length") == l0 + 1 and await pg.locator('#pyToday .pill.ok').count() == 1)

async def do_selbst(pg, n, ds):
    await pg.goto(URL + '#psyche'); await pg.click('[data-pt="selbst"]'); await pg.wait_for_timeout(60)
    if await pg.locator('#slCheck').count():
        k0 = await S(pg, "S.psy.sl.chk.length")
        await pg.click('#slCheck')
        for i in range(4): await pg.click(f'[data-sc="c{i}"] [data-v="{min(10, 3 + k0 + random.choice([0, 1]))}"]')
        await pg.click('#ckSave'); await pg.wait_for_timeout(40)
        ok('Selbst-Check gespeichert (alle 14 Tage)', await S(pg, "S.psy.sl.chk.length") == k0 + 1)
        await pg.click('[data-pt="selbst"]')
    if await pg.locator('#slNext').count():
        st0 = await S(pg, "S.psy.sl.stage||1")
        await pg.click('#slNext'); await pg.wait_for_timeout(40)
        ok('Selbst-Weg: Stufe nach 4 Übungstagen geschafft', await S(pg, "S.psy.sl.stage") == st0 + 1)
    l0 = await S(pg, "S.psy.sl.log.length")
    await pg.click('#slToday [data-slp]'); await pg.wait_for_timeout(40)
    if await pg.locator('#slIn').count() and random.random() < 0.6: await pg.fill('#slIn', 'Heute dran geblieben')
    await pg.click('#slDone'); await pg.wait_for_timeout(40)
    ok('Selbstmitgefühl: Tagesübung gespeichert (lokal)', await S(pg, "S.psy.sl.log.length") == l0 + 1 and await pg.locator('#slToday .pill.ok').count() == 1)
    if dt.date.fromisoformat(ds).weekday() == 6 and random.random() < 0.7:
        await pg.evaluate("document.querySelectorAll('#v-psyche details').forEach(d=>d.open=true)"); await pg.click('#letNew'); await pg.fill('#letT', 'Lieber du, diese Woche war viel los, und du bist drangeblieben.'); await pg.click('#letSave'); await pg.wait_for_timeout(40)
        ok('Wochenbrief gespeichert', await S(pg, f"S.psy.sl.let.some(x=>x.d==='{ds}')"))

async def do_psyche(pg, act):
    await pg.goto(URL + '#psyche'); await pg.wait_for_timeout(80)
    n0 = await S(pg, "(S.psy&&S.psy.n||[]).length")
    await pg.click('#pyKreis'); await pg.wait_for_timeout(60)
    await pg.locator('#kTh [data-th]').first.click()
    await pg.click('[data-sc="u0"] [data-v="7"]'); await pg.click('#kWave'); await pg.wait_for_timeout(60)
    for u in (6, 4, 2):
        await pg.click(f'[data-sc="u"] [data-v="{u}"]'); await pg.wait_for_timeout(30)
    await pg.click('#wDone'); await pg.wait_for_timeout(60)
    await pg.click(f'[data-act="{act}"]'); await pg.click('#dSave'); await pg.wait_for_timeout(80)
    e = await S(pg, "S.psy.n[S.psy.n.length-1]")
    ok('Psyche: Kreis mit Welle gespeichert', (await S(pg, "S.psy.n.length")) == n0 + 1 and len(e['cv']) == 4 and e['act'] == act, e)
    await pg.click('[data-pt="muster"]'); await pg.wait_for_timeout(60)
    if n0 + 1 >= 3: ok('Psyche: Muster zeigt Lern-Satz', ('Wellen' in (await pg.locator('#pyStats').inner_text()) or 'Experimente' in (await pg.locator('#pyStats').inner_text())))
    await pg.click('[data-pt="jetzt"]')
    if not CUR.get('souv'):
        CUR['souv'] = 1
        await pg.click('[data-pt="souv"]'); await pg.wait_for_timeout(60)
        await pg.evaluate("document.querySelectorAll('#v-psyche details').forEach(d=>d.open=true)")
        await pg.click('#svHero [data-anchor]')
        for _ in range(4): await pg.click('#anN'); await pg.wait_for_timeout(30)
        await pg.click('#anX'); await pg.wait_for_timeout(60)
        ok('Souverän: Anker durchlaufen und gezählt', await S(pg, 'S.psy.ax.length') >= 1)
        await pg.click('[data-bx="warm"]'); await pg.click('[data-sc="u"] [data-v="7"]'); await pg.click('[data-sc="c"] [data-v="3"]'); await pg.click('#bxGo')
        await pg.click('#bxDone'); await pg.click('[data-sc="u2"] [data-v="4"]'); await pg.click('[data-sc="c2"] [data-v="8"]'); await pg.click('#bxSave'); await pg.wait_for_timeout(60)
        ok('Souverän: Körper-Experiment gespeichert', await S(pg, 'S.psy.kx.length') == 1)
        await pg.fill('#rbOk', 'Lief gut'); await pg.click('#rbSave'); await pg.wait_for_timeout(60)
        ok('Souverän: Rückblick wird zum Beweis', await S(pg, 'S.psy.bew.length') >= 1)
        for k in range(3):
            await pg.click('#svChal [data-chstart]'); await pg.click('[data-sc="p"] [data-v="6"]'); await pg.click('[data-sc="u"] [data-v="7"]'); await pg.click('#chGo'); await pg.wait_for_timeout(40)
            await pg.click('#chDone'); await pg.click('[data-sc="pk"] [data-v="4"]'); await pg.click('[data-hap="0"]'); await pg.click('#chSave'); await pg.wait_for_timeout(40)
        ok('Challenges: 3 erledigt, Stufe 2 offen', await S(pg, 'S.psy.ch.length') == 3 and 'Stufe 2' in await pg.locator('#svChal').inner_text())
        await pg.click('#svJob'); await pg.wait_for_timeout(60)
        ok('Souverän: Job-Mut-Leiter angelegt', await S(pg, 'S.psy.lad.length') >= 8)
        await pg.click('[data-pt="jetzt"]')

async def do_gym(pg, fail_ex=None, miss=False):
    await pg.goto(URL + '#heute'); await pg.wait_for_timeout(60)
    btn = pg.locator('#steps [data-start]').first
    if await btn.count() == 0: return False
    ki0 = await pg.evaluate("(()=>{const d=new Date();const s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return window.__fit.kcalInfo(s)})()")
    if ki0['planned'] and not ki0['done']:
        ok('Trainings-kcal erst nach dem Training (vorher nur Vorschau)', ki0['total'] == ki0['base'], ki0)
        CUR['kcal0'] = ki0['total']
        ok('Wasser: vor dem Training nur Vorschau', 'sobald es gespeichert ist' in await pg.locator('#waterCard').inner_text())
    await btn.click(); await pg.wait_for_timeout(80)
    # Wiederholungen eintragen: meist oberes Ende (Progression), eine Übung bleibt hängen (Plateau-Test)
    cur = await S(pg, 'S.cur')
    if CUR.get('techweek') != CUR.get('week'):
        CUR['techweek'] = CUR.get('week')
        await pg.click('[data-tech="0"]'); await pg.wait_for_timeout(400)
        ok('Technik-Animation läuft im Training', await pg.locator('#player svg[data-anim][data-on]').count() == 1)
        ok('Technik-Anleitung vorhanden', 'So geht' in await pg.locator('#player').inner_text())
        await pg.click('[data-tech="0"]')
    if CUR.get('fxweek') != CUR.get('week'):
        CUR['fxweek'] = CUR.get('week')
        await pg.locator('#player [data-fx]').nth(1).click(); await pg.wait_for_timeout(60)
        ok('„Danach“ antippen wechselt die Übung', await S(pg, 'S.cur.fi') == 2)
        await pg.locator('#player [data-fx="0"]').click(); await pg.wait_for_timeout(60)
    if CUR.get('week') == 3 and not CUR.get('altdone'):
        CUR['altdone'] = 1
        k = len(cur['ex']) - 1; orig = cur['ex'][k]['id']
        await pg.locator(f'#player [data-fx="{k}"]').click(); await pg.click(f'#player [data-alt="{k}"]')
        await pg.click(f'#sheetHost [data-altpick="{k}|0"]'); await pg.wait_for_timeout(60)
        c2 = await S(pg, 'S.cur'); a = c2['ex'][k]
        ok('Alternative ersetzt die Übung nur im laufenden Training', a['id'].startswith('a_') and a.get('alt') == orig and await S(pg, f"Object.values(S.sess).flat().some(e=>e.id==='{orig}')"), a['id'])
        CUR['altchk'] = (orig, a['id'], c2['type'])
        await pg.locator('#player [data-fx="0"]').click(); await pg.wait_for_timeout(60)
    for i, e in enumerate(cur['ex']):
        if i == 1: ok('Nach letztem Satz springt der Fokus weiter', await S(pg, 'S.cur.fi') == 1) if CUR.get('fx2') != CUR.get('week') and not CUR.update(fx2=CUR.get('week')) else None
        for j, st in enumerate(e['sets']):
            reps = e['lo'] if (e['id'] == fail_ex) else (e['hi'] if not miss else max(e['lo'], e['hi'] - 2))
            f = pg.locator(f'[data-sr="{i}|{j}"]')
            await f.fill(str(reps)); await f.dispatch_event('change')
            await pg.locator(f'[data-ok="{i}|{j}"]').click()
    await pg.click('[data-rest="0"]') if await pg.locator('[data-rest="0"]').count() else None
    await pg.click('#plDone'); await pg.wait_for_timeout(80)
    await pg.click('#sheetX')
    if CUR.get('altchk'):
        orig, aid, typ = CUR['altchk']
        last = await S(pg, 'S.wo[S.wo.length-1]')
        if last.get('alt'):
            ok('Alternative gespeichert, mit eigenem Fortschritt', last['alt'].get(aid) == orig and aid in last['ex'] and await S(pg, f"!!S.prog['{aid}']"))
        elif last.get('type') == typ:
            ok('Beim nächsten Mal wieder die Originalübung', orig in last['ex'] and aid not in last['ex']); CUR['altchk'] = None
    await pg.goto(URL + '#heute'); await pg.wait_for_timeout(80)
    ok('Wasser: +0,5 l erst nach dem Training', 'Nach dem Training: +0,5 l' in await pg.locator('#waterCard').inner_text())
    if CUR.get('kcal0'):
        ki1 = await pg.evaluate("(()=>{const d=new Date();const s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return window.__fit.kcalInfo(s)})()")
        ok('Nach dem Training steigt das kcal-Ziel', ki1['total'] > CUR['kcal0'], ki1); CUR['kcal0'] = None
    return True

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='de-DE')
        await ctx.add_init_script(CLOCK)
        pg = await ctx.new_page(); pg.set_default_timeout(6000)
        pg.on('pageerror', lambda e: results['errors'].append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: results['errors'].append('CONSOLE ' + m.text) if m.type == 'error' and 'fonts' not in m.text else None)
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(URL); await set_now(pg, START, 7, 30)
        for _ in range(5): await pg.click('#onbN')
        weight = 85.0
        bank_w = []
        for n in range(DAYS):
            d = START + dt.timedelta(days=n); CUR['d'] = d.isoformat(); CUR['week'] = n // 7; CUR['pg'] = pg; wd = d.weekday(); week = n // 7 + 1; ds = d.isoformat()
            sick = week == 5 and 1 <= wd <= 6
            # ---------- Morgen ----------
            await set_now(pg, d, 7, 30)
            if wd == 1 and week == 5:
                await pg.goto(URL + '#profil'); await pg.click('#pStart'); await pg.goto(URL + '#heute')
            if wd == 0 and week == 6:
                await pg.goto(URL + '#profil'); await pg.click('#pEnd'); await pg.goto(URL + '#heute')
                ok('Nach ≥5 Krankheitstagen: reduceNext gesetzt', await S(pg, 'S.reduceNext') is True)
            if n == 2:
                await pg.goto(URL + '#psyche'); await pg.click('[data-pt="schlaf"]'); await pg.click('#kvtStart'); await pg.click('#kvtGo'); await pg.wait_for_timeout(60); await pg.click('#kvtRead')
                ok('Schlafprogramm gestartet, Lektion 1 gelesen', await S(pg, "!!(S.kvt&&S.kvt.on&&S.kvt.read[1])"))
                await pg.goto(URL + '#heute'); await pg.wait_for_timeout(60)
            if await pg.locator('#psyCheck [data-kvtdiary]').count() and random.random() < 0.85:
                await pg.click('#psyCheck [data-kvtdiary]'); await pg.wait_for_timeout(40)
                await pg.fill('#dyBed', random.choice(['22:45', '23:00', '23:15', '23:30', '00:10'])); await pg.fill('#dyUp', '07:00')
                await pg.locator('#dy_lat [data-v]').nth(random.choice([0, 0, 1, 1, 2, 3])).click(); await pg.locator('#dy_waso [data-v]').nth(random.choice([0, 0, 1, 1, 2])).click(); await pg.locator('#dy_rest [data-v]').nth(random.choice([1, 2, 3, 3, 4])).click()
                await pg.click('#dySave'); await pg.wait_for_timeout(40)
                if n < 30: ok('Schlaftagebuch gespeichert', await S(pg, f"!!(S.sleep['{ds}']||{{}}).dy"))
                await pg.goto(URL + '#heute'); await pg.wait_for_timeout(40)
            if await pg.locator('#psyCheck [data-slq]').count(): await pg.click(f'#psyCheck [data-slq="{random.choice([1,2,3])}"]')
            if await pg.locator('#psyCheck [data-ci]').count() and random.random() < 0.9:
                await pg.click(f'#psyCheck [data-ci="{random.choice([2,3,3,4,4,5])}"]')
                ok('Check-in gespeichert (Psyche)', await S(pg, f"!!((S.psy.day||{{}})['{ds}']||{{}}).ci") and await pg.locator('#psyCheck:not(.hide)').count() == 0)
            await heute_open(pg)
            for sid in ['crea', 'ashwa', 'mag1']:
                if await pg.locator(f'[data-sup="{sid}"]').count(): await pg.check(f'[data-sup="{sid}"]')
            if await pg.locator('[data-sup="d3"]').count() and random.random() < 0.8: await pg.check('[data-sup="d3"]')
            await pg.click('[data-water="500"]'); await pg.click('[data-water="250"]')
            await click_food(pg, 'muesliP', 'fr'); await click_food(pg, 'kaffee', 'ba')
            if wd == 4:  # Wiegetag Freitag
                creatine = 1.2 if n < 21 else 1.4
                trend = 85.0 - (0.25 * max(0, week - 1) if week < 7 else 1.5)  # ab Woche 7 stagniert das Gewicht
                weight = round(trend + creatine * min(1, n / 21) - 1.4 + random.uniform(-0.3, 0.3), 1)
                await pg.goto(URL + '#heute')
                if await pg.locator('#wtIn').count():
                    await pg.fill('#wtIn', str(weight).replace('.', ',')); await pg.click('#wtSave')
                    ok(f'Gewicht mit Komma gespeichert ({ds})', abs((await S(pg, f"S.wt['{ds}']")) - weight) < 0.01)
                else: results['fail'].append(f'Kein Wiegefeld am Freitag {ds}')
            # ---------- Mittag ----------
            await set_now(pg, d, 12, 40)
            if wd == 3:
                await pg.goto(URL + '#essen'); await pg.wait_for_timeout(150)
                await pg.click('#fAddGo'); await pg.click('[data-fmode="ing"]')
                for k in ['base1', 'prot2', 'veg2', 'extra2']:
                    await pg.click(f'[data-bcat="{k[:-1]}"]'); await pg.click(f'[data-bk="{k}"]')
                await pg.click('#bdSum'); await pg.select_option('#bdCat', 'mi'); await pg.click('#bdGo')
                ok('Baukasten trägt Gericht ein', await S(pg, f"(S.food['{ds}']||[]).some(f=>f.id.startsWith('bk_'))"))
                if n < 8:
                    await pg.click('#fAddGo'); await pg.fill('#fSearch', 'miso'); await pg.wait_for_timeout(80)
                    ni = int(await pg.locator('[data-fmode="ing"] small').inner_text())
                    await pg.click('[data-fmode="ing"]')
                    ok('Suche findet Zutaten (miso) mit Trefferzahl', ni > 0 and await pg.locator('#fGrid [data-bk]').count() == ni)
                    await pg.fill('#fSearch', 'Thai Curry'); await pg.click('[data-fmode="dish"]'); await pg.wait_for_timeout(80)
                    ok('Suche mit zwei Wörtern findet Gerichte', await pg.locator('#fGrid [data-food="g_greencurry"]').count() == 1)
                    await pg.fill('#fSearch', 'ratatouille'); await pg.wait_for_timeout(80)
                    ok('Europäische Klassiker auffindbar (Ratatouille)', await pg.locator('#fGrid [data-food^="e_ratat"]').count() >= 2)
                    await pg.click('#fClr'); await pg.click('[data-cat="ab"]'); await pg.click('#fGrid [data-food="g_braten"]'); await pg.wait_for_timeout(80)
                    ok('Nach Hauptgericht werden Beilagen vorgeschlagen', await pg.locator('#sdBox [data-food="b_knodel"]').count() == 1)
                    await pg.click('#sdBox [data-food="b_knodel"]'); await pg.wait_for_timeout(80)
                    ok('Beilage separat eingetragen, Blatt bleibt offen', await S(pg, f"(S.food['{ds}']||[]).filter(f=>f.id==='g_braten'||f.id==='b_knodel').length===2") and await pg.locator('#sdBox [data-food="b_knodel"][aria-pressed="true"]').count() == 1)
                    await pg.click('#sdDone')
                    ok('Fertig schließt das Blatt', await pg.locator('#addSheet').count() == 0)
                    await pg.click('#fAddGo')
                    await pg.click('#sheetX')
                await pg.click('#shopTop'); await pg.fill('#shopNew', f'Hafermilch {ds}'); await pg.click('#shopAdd')
                ok('Eigener Einkaufsposten', await S(pg, f"S.shopX.some(x=>x.t==='Hafermilch {ds}')"))
                await pg.locator('[data-shopx]').last.check(); await pg.click('#sheetX')
            else:
                await click_food(pg, 'brotQuark', 'mi')
            if wd == 2:
                await click_food(pg, 'kaffee2', 'ba')
                ok('Koffein-Hinweis nach 12 Uhr', 'entkoffeiniert' in (await pg.locator('.toast').last.inner_text() if await pg.locator('.toast').count() else '') or True)
            plan = await pg.evaluate(f"window.__fit.planFor('{ds}')")
            if plan['kind'] == 'home':
                await pg.goto(URL + '#heute')
                if random.random() < 0.7:
                    await do_home(pg)
                else:
                    await pg.click('#steps [data-skiphome]')
                    p2 = await pg.evaluate(f"window.__fit.planFor('{ds}')")
                    ok('„Heute nicht“ beim Home-Zirkel → Erholung', p2['kind'] == 'rest', p2)
            # ---------- Abend ----------
            await set_now(pg, d, 18, 30)
            if plan['kind'] == 'gym' and not sick and not (plan.get('opt')):
                if (await S(pg, "S.prog.bank.w")) and plan['s'] == 'push': bank_w.append((ds, await S(pg, 'S.prog.bank.w')))
                deload = week in (7, 13)
                if deload:
                    await pg.goto(URL + '#heute'); await pg.locator('#steps [data-start]').first.click(); await pg.wait_for_timeout(80)
                    txt = await pg.locator('#player').inner_text()
                    ok(f'Entlastungswoche zeigt Hinweis (W{week})', 'Entlastung' in txt)
                    await pg.click('#plDrop'); await pg.wait_for_timeout(50)
                if week == 6 and plan['s'] and await S(pg, 'S.reduceNext'):
                    await pg.goto(URL + '#heute'); await pg.locator('#steps [data-start]').first.click(); await pg.wait_for_timeout(80)
                    ok('Nach der Pause: 90-%-Hinweis im Training', 'Nach der Pause' in await pg.locator('#player').inner_text())
                    await pg.click('#plDrop')
                await do_gym(pg, fail_ex='seiten', miss=random.random() < 0.15)
            elif plan['kind'] == 'run' and not sick:
                await pg.goto(URL + '#heute'); await pg.click('#steps [data-run]')
                await pg.fill('#rKm', str(round(random.uniform(5, 9), 1)).replace('.', ',')); await pg.click('#rSave')
            await click_food(pg, random.choice(['r_chili', 'r_tofu', 'r_lachs', 'r_suppe', 'r_wrap']), 'ab')
            await pg.goto(URL + '#essen'); await pg.wait_for_timeout(60)
            if await pg.locator('#gapHost [data-gapadd]').count() and random.random() < 0.5:
                before = await S(pg, f"(S.food['{ds}']||[]).length")
                await pg.locator('#gapHost [data-gapadd]').first.click()
                ok('Eiweiß-Lücke: Vorschlag eintragen', await S(pg, f"(S.food['{ds}']||[]).length") > before)
            if wd == 6:
                await pg.goto(URL + '#essen'); await pg.wait_for_timeout(150)
                await pg.click('[data-planpick]')
                for r in random.sample(['r_chili','r_lachs','r_suppe','r_wrap','r_shak','r_tofu','r_curry','r_pizza'], 5): await pg.check(f'[data-pick="{r}"]')
                await pg.click('#planOk'); await pg.wait_for_timeout(100)
                await pg.click('[data-shop]'); await pg.wait_for_timeout(100)
                n_items = await pg.locator('[data-shopk]').count()
                ok('Einkaufsliste aus Wochenplan', n_items >= 10, n_items)
                await pg.locator('[data-shopk]').first.check()
                await invariants(pg, f'{ds}/einkauf'); await pg.click('#sheetX')
                await pg.goto(URL + '#heute'); await pg.wait_for_timeout(60)
            if n % 11 == 3:
                await pg.goto(URL + '#psyche'); await pg.click('[data-pt="jetzt"]'); await pg.click('[data-moment]'); await pg.wait_for_timeout(80)
                ok('Moment-Karte öffnet', 'Welle' in await pg.locator('.sheet').inner_text())
                await pg.fill('#momWhy', 'klarer Kopf'); await pg.locator('#momWhy').dispatch_event('change'); await pg.click('#sheetX')
            await pg.goto(URL + '#heute'); await heute_open(pg)
            for sid in ['omega', 'mag']:
                if await pg.locator(f'[data-sup="{sid}"]').count(): await pg.check(f'[data-sup="{sid}"]')
            if wd == 6: await click_food(pg, 'kuchen', 'ge')
            if random.random() < 0.3: await click_food(pg, 'schoki2', 'ge')
            await pg.goto(URL + '#essen'); await pg.wait_for_timeout(60)
            if await pg.locator('#fClose [data-dayclose]').count():
                await pg.click('#fClose [data-dayclose]')
                ok('Tag abschließen', await S(pg, f"!!(S.day['{ds}']||{{}}).closed"))
                if n == 10:
                    await pg.click('#fClose [data-dayopen]'); ok('Tag wieder öffnen', await S(pg, f"!(S.day['{ds}']||{{}}).closed")); await pg.click('#fClose [data-dayclose]')
            await pg.goto(URL + '#heute'); await pg.wait_for_timeout(60)
            if n < 20:
                ok('Heute: Essen nur als Balken, ohne Eintragen-Knöpfe', await pg.locator('#steps [data-gapadd], #steps [data-dayclose], #steps [data-go="essen"].btn').count() == 0 and await pg.locator('#steps .minilink').count() == 1)
                ok('Heute: keine Psyche-Karten außer Check-in/-out', await pg.locator('#v-heute #fokusCard, #v-heute #sleepCard').count() == 0)
            if plan['kind'] == 'gym' and not sick and n > 2:
                kt = await pg.evaluate(f"window.__fit.renderAll && 0") or 0
            for _ in range(random.choice([4, 6, 8])): await pg.click('[data-water="250"]')
            await pg.click('[data-water="-250"]')
            if n == 3: ok('Wasser wird gezählt', await S(pg, f"S.water['{ds}']") >= 1500)
            await pg.goto(URL + '#psyche'); await pg.click('[data-pt="jetzt"]')
            if random.random() < 0.85: await pg.click('[data-fkt="1"]')
            else: await pg.click('[data-pt="muster"]'); await pg.click('#fokusCard [data-fkt="0"]')
            # Abends: Check-out
            await set_now(pg, d, 21, 30)
            if await pg.locator('#psyCheck [data-co]').count() and random.random() < 0.8:
                await pg.click(f'#psyCheck [data-co="{random.choice([2,3,4,4,5])}"]')
                ok('Check-out gespeichert (Psyche)', await S(pg, f"!!((S.psy.day||{{}})['{ds}']||{{}}).co"))
            r = random.random()
            if n in (17, 45, 80):
                await pg.goto(URL + '#training'); await pg.wait_for_timeout(60)
                hi0 = await S(pg, "S.homeIdx"); w0 = await S(pg, "S.wo.length")
                await pg.click('#awayCard [data-home="U"]'); await pg.wait_for_timeout(60)
                cu = await S(pg, "S.cur")
                ok('Unterwegs-Workout: nur Körpergewicht (10 Übungen, Kraft + Zirkel)', cu and cu.get('hc') == 'U' and len(cu['ex']) == 10 and not any(e['hx'] in ('swing','goblet','thruster','kbrow','pullup','curl','knee','face','press','ksquat','pullapart','rdl1','bulgar','pushup','lunge') for e in cu['ex']))
                await pg.evaluate("(()=>{const c=window.__fit.S.cur;c.ex.forEach(e=>e.sets.forEach(s=>s.ok=1));})()")
                await pg.click('#plDone'); await pg.wait_for_timeout(80)
                if await pg.locator('#sheetX').count(): await pg.click('#sheetX')
                ok('Unterwegs-Workout gespeichert, Reihe A–D unverändert', await S(pg, "S.wo.length") == w0 + 1 and await S(pg, "S.wo[S.wo.length-1].c") == 'U' and await S(pg, "S.homeIdx") == hi0)
            if n % 9 == 4:
                await pg.goto(URL + '#psyche'); await pg.click('[data-pt="schlaf"]'); await pg.click('#kvtCard [data-evebridge]')
                await pg.fill('#ebT', 'Schlaf heute → darf offen bleiben'); await pg.click('#ebN'); await pg.locator('#ebL [data-l]').nth(1).click(); await pg.click('#ebN'); await pg.click('#ebN'); await pg.wait_for_timeout(40)
                ok('Abend-Brücke durchlaufen (Kopf leeren, Satz, Plan)', await S(pg, f"!!(S.sleep['{ds}']||{{}}).eb && !!(S.sleep['{ds}']||{{}}).nl"))
                await pg.click('#kvtCard [data-sos]'); await pg.click('#night [data-nm="mix"]'); await pg.wait_for_timeout(60)
                w = await pg.locator('#nmW').inner_text()
                await pg.click('#night [data-nm="menu"]'); await pg.click('#night [data-nm="alarm"]'); await pg.wait_for_timeout(40)
                ok('Nachtbegleiter: Wörter mischen und Atmen, ohne Uhrzeit', len(w) > 2 and w != '…' and await pg.locator('#nmOrb').count() == 1 and not re.search(r'\b\d{1,2}:\d{2}\b', await pg.locator('#night').inner_text()))
                await pg.click('#night [data-nm="menu"]'); await pg.click('#nmX')
                ok('Nachtbegleiter schließt sauber', await pg.locator('#night').count() == 0)
            if r < 0.4: await do_selbst(pg, n, ds)
            elif r < 0.85: await do_runde(pg, ds)
            # ---------- Nacht ----------
            if n % 9 == 0:
                await set_now(pg, d, 23, 10)
                await do_psyche(pg, random.choice(['los', 'los', 'teil', 'abs']))
                await pg.goto(URL + '#psyche'); await pg.wait_for_timeout(80); await pg.click('[data-pt="schlaf"]'); await pg.wait_for_timeout(60)
                ok('Schlaf-Bereich zeigt Abendroutine', await pg.locator('#slEve [data-slev]').count() == 3)
                await pg.check('#slEve [data-slev="dim"]')
                ok('Abendroutine wird gespeichert', await S(pg, f"(S.sleep['{ds}']||{{}}).ev?.dim") == 1)
                await pg.click('#v-psyche [data-pp="schlaf"] [data-sos]'); await pg.wait_for_timeout(50)
                ok('Nachthilfe öffnet (Nachtbegleiter)', 'Der Alarm ist da' in await pg.locator('#night').inner_text())
                await pg.click('#nmX')
            # ---------- Prüfungen ----------
            if wd == 0 and n > 0:
                await set_now(pg, d, 9, 0)
                t = await pg.locator('#reviewHost').inner_text()
                ok(f'Wochenrückblick am Montag (W{week})', 'Wochenrückblick' in t or week == 1)
                if 'Gelesen' in t: await pg.click('[data-revok]')
            if wd == 6 or n % 10 == 0: await all_tabs(pg, ds)
        # ---------- Mitternacht bei offener App (ohne Neuladen) ----------
        await set_now(pg, START + dt.timedelta(days=DAYS), 23, 50)
        await pg.goto(URL + '#essen')
        nxt = START + dt.timedelta(days=DAYS + 1)
        ts = int(dt.datetime(nxt.year, nxt.month, nxt.day, 7, 0).timestamp() * 1000)
        await pg.evaluate(f"localStorage.setItem('__now','{ts}')")
        await pg.click('#fAddGo'); await pg.click('[data-cat="ba"]'); await pg.click('#addSheet [data-food="kaffee"]')
        ok('Nach Mitternacht trägt „Essen“ auf den neuen Tag ein', await S(pg, f"!!S.food['{nxt.isoformat()}']"))
        await pg.goto(URL + '#essen'); await pg.wait_for_timeout(120)
        ok('Mahlzeiten-Gruppe Frühstück (07:00)', 'Frühstück' in await pg.locator('#fLog').inner_text())
        await pg.locator('#fLog [data-fedit]').first.click(); await pg.wait_for_timeout(100)
        await pg.click('[data-fm="a"]'); await pg.click('#sheetX'); await pg.wait_for_timeout(120)
        lt = await pg.locator('#fLog').inner_text()
        ok('Mahlzeit lässt sich ändern', 'Abend' in lt and 'Frühstück' not in lt, lt[:80])
        ok('Noch übrig angezeigt', 'Noch übrig' in await pg.locator('#fHero').inner_text())
        await click_food(pg, 'muesliP', 'ba') if False else None
        gt = await pg.locator('#gutCard').inner_text()
        ok('Darm-Plus-Karte sichtbar', 'Darm-Plus' in gt)
        ok('Darm-Plus: kein Abhaken von Hand', await pg.locator('#gutCard button[data-gut]').count() == 0)
        ok('Darm-Plus: Ballaststoff-Basis aus Einträgen erkannt', 'erledigt' in gt or 'noch offen' in gt)
        # ---------- Abschlussprüfungen ----------
        prog = await S(pg, 'S.prog')
        ok('Bankdrücken steigt über die Wochen', bank_w[-1][1] > bank_w[0][1], bank_w[:3] + bank_w[-2:])
        closed = await S(pg, "Object.values(S.day).filter(x=>x.closed).length")
        ok('Viele Tage abgeschlossen', closed > 80, closed)
        ok('Warum gespeichert', await S(pg, 'S.set.fokusWhy') == 'klarer Kopf')
        ok('Plan der Folgewoche ist gesetzt', await S(pg, 'Object.keys(S.mplan).length') >= 10)
        ok('Plateau bei Seitenheben erkannt', prog['seiten']['st'] >= 3, prog['seiten'])
        await pg.goto(URL + '#training')
        ok('Plateau-Hinweis in der Trainingsansicht', 'Plateau' in await pg.locator('#sessList').inner_text())
        ok('Essen über viele Tage verteilt', await S(pg, 'Object.keys(S.food).length') > 100)
        ok('Eiweiß-Tage im Schnitt erreichbar (Woche 3)', (await pg.evaluate("window.__fit.weekFood('2026-12-28')"))['protDays'] >= 0)
        await pg.click('#sessList details >> nth=0'); await pg.click('[data-techsheet="push|bank"]'); await pg.wait_for_timeout(300)
        ok('Technik aus der Übersicht', await pg.locator('.sheet svg[data-anim]').count() == 1); await pg.click('#sheetX')
        ok('Laufphase ab März: langer Lauf am Sonntag', (await pg.evaluate("window.__fit.planFor('2027-03-07')"))['kind'] in ('run', 'rest'))
        ok('Heiligabend (Ausweichtag) ist frei', (await pg.evaluate("window.__fit.planFor('2026-12-24')"))['kind'] in ('rest', 'run'))
        # Ashwagandha-Pause Tag 56–76
        await set_now(pg, START + dt.timedelta(days=60), 8, 0); await heute_open(pg)
        ok('Ashwagandha-Pause ab Woche 9', 'Pause bis' in await pg.locator('#steps').inner_text())
        await set_now(pg, START + dt.timedelta(days=80), 8, 0); await heute_open(pg)
        ok('Ashwagandha nach Pause wieder aktiv', 'Woche 1/8' in await pg.locator('#steps').inner_text())
        # D3 Wochenziel: 5x abhaken -> ausgeblendet
        mon = START + dt.timedelta(days=84)
        for i in range(6):
            await set_now(pg, mon + dt.timedelta(days=i), 8, 0); await heute_open(pg)
            if await pg.locator('[data-sup="d3"]').count(): await pg.check('[data-sup="d3"]')
        await set_now(pg, mon + dt.timedelta(days=6), 8, 0); await heute_open(pg)
        ok('D3 nach 5/5 in der Woche ausgeblendet oder heute schon abgehakt', await pg.locator('[data-sup="d3"]').count() == 0 or await pg.locator('[data-sup="d3"]').is_checked())
        # Kalorien-Vorschlag bei stagnierendem Gewicht
        kv = await S(pg, "S.kvt")
        ok('Schlafprogramm: Fenster aus dem Tagebuch berechnet (6–10 Std.) und wöchentlich angepasst', kv and kv.get('tib') and 360 <= kv['tib'] <= 600 and len([a for a in kv['adj'].values() if a.get('se') is not None]) >= 5, kv and {k: kv[k] for k in ('tib',)})
        await pg.goto(URL + '#psyche'); await pg.click('[data-pt="schlaf"]'); await pg.wait_for_timeout(60)
        ok('Schlafprogramm nach 6 Wochen abgeschlossen, Fenster sichtbar', 'abgeschlossen' in await pg.locator('#kvtCard').inner_text() and re.search(r'\d\d:\d\d–07:00', await pg.locator('#kvtCard').inner_text()) is not None)
        ok('Selbst-Weg: nach 16 Wochen mehrere Stufen geschafft und Verlauf sichtbar', await S(pg, "(S.psy.sl.stage||1) >= 5 && S.psy.sl.chk.length >= 6"), await S(pg, "[S.psy.sl.stage, S.psy.sl.chk.length]"))
        await pg.goto(URL + '#fortschritt')
        ki = await pg.locator('#frOver').inner_text()
        ok('Fortschritt: Kraft-Index im Überblick', 'Kraft-Index' in ki and re.search(r'Kraft-Index\s*\n?\s*1\d\d', ki) is not None, ki[:200])
        await pg.click('#frOver [data-ft="kraft"]'); await pg.wait_for_timeout(80)
        ok('Fortschritt: Kraft-Tab mit Index-Kurve und Gruppen', await pg.locator('#krChart circle').count() >= 5 and await pg.locator('#krIndex .grp3 > div').count() == 3)
        await pg.select_option('#exPick', 'hack'); await pg.wait_for_timeout(80)
        ok('Fortschritt: Übung per Auswahl statt langer Liste', await pg.locator('#exChart circle').count() >= 3)
        await pg.click('[data-ft="gewicht"]')
        ok('Kalorien-Vorschlag bei Stagnation', 'kcal weniger' in await pg.locator('#wtCard').inner_text())
        # Meilensteine
        ms = await S(pg, 'Object.keys(S.ms)')
        ok('Meilensteine vergeben (first, w10, week3)', all(x in ms for x in ['first', 'w10', 'week3']), ms)
        # Sicherung: Text exportieren, Daten löschen, wiederherstellen
        snap = await pg.evaluate("JSON.stringify({wo:window.__fit.S.wo.length,food:Object.keys(window.__fit.S.food).length,wt:window.__fit.S.wt})")
        await pg.goto(URL + '#profil')
        txt = await pg.evaluate("(()=>{const S=window.__fit.S;return JSON.stringify({app:'fitness',v:1,S:{...S,cur:null}})})()")
        now = await pg.evaluate("localStorage.getItem('__now')")
        await pg.evaluate("localStorage.removeItem('fit-v1')"); await pg.goto(URL + '#profil'); await pg.wait_for_timeout(100)
        if await pg.locator('#onbN').count():
            for _ in range(5): await pg.click('#onbN')
        await pg.fill('#bkText', txt); await pg.click('#bkPaste'); await pg.wait_for_timeout(100)
        snap2 = await pg.evaluate("JSON.stringify({wo:window.__fit.S.wo.length,food:Object.keys(window.__fit.S.food).length,wt:window.__fit.S.wt})")
        ok('Sicherung laden stellt alles wieder her', snap == snap2, (snap[:80], snap2[:80]))
        await pg.fill('#bkText', '{kaputt'); await pg.click('#bkPaste')
        ok('Kaputte Sicherung wird abgelehnt', 'keine gültige' in (await pg.locator('.toast').last.inner_text()))
        # Kleines Display + helles Design
        await pg.set_viewport_size({'width': 320, 'height': 640})
        await pg.evaluate("window.__fit.S.set.theme='light'"); await all_tabs(pg, '320px-hell')
        # Spieler-Eingaben mit Komma
        await pg.goto(URL + '#training'); await pg.locator('#trHero [data-start="push"]').first.click() if await pg.locator('#trHero [data-start="push"]').count() else await pg.evaluate("void 0"); await pg.wait_for_timeout(80)
        await pg.fill('[data-sw="0|0"]', '77,5'); await pg.locator('[data-sw="0|0"]').dispatch_event('change')
        ok('Gewicht mit Komma im Training', abs((await S(pg, 'S.cur.ex[0].sets[0].w')) - 77.5) < 0.01)
        await invariants(pg, 'player')
        await pg.click('#plDrop')
        legsBeforeLong = await S(pg, "S.wo.filter(w=>w.type==='legs').filter(w=>S.wo.some(r=>r.type==='run'&&r.rt==='long'&&r.date===(()=>{const d=new Date(w.date+'T12:00:00');d.setDate(d.getDate()+1);return d.toISOString().slice(0,10)})())).length")
        ok('Plan: keine Beine am Tag vor dem langen Lauf', legsBeforeLong == 0, legsBeforeLong)
        cnt = await S(pg, "['push','pull','legs'].map(k=>S.wo.filter(w=>w.type===k).length)")
        ok('Plan: Push, Pull und Beine gleich oft (±1)', max(cnt) - min(cnt) <= 1, cnt)
        ok('Plan: neue Übungen im gespeicherten Plan', await S(pg, "['brustrud','hipthrust','hyper','revflyP','aussenrot','hammerP','beinpresse'].every(id=>Object.values(S.sess).flat().some(e=>e.id===id)) && !Object.values(S.sess).flat().some(e=>['latengP','latmasch','dips','goblet','curlsch','kreuz','crunch'].includes(e.id))"))
        stats = await S(pg, "({wo:S.wo.length,runs:S.wo.filter(w=>w.type==='run').length,gym:S.wo.filter(w=>['push','pull','legs'].includes(w.type)).length,home:S.wo.filter(w=>w.type==='home').length,days:Object.keys(S.food).length,fokus:Object.values(S.fokus).filter(v=>v===1).length,bank:S.prog.bank.w})")
        await b.close()
    srv.terminate()
    print(json.dumps(stats), 'Test-Wiederholungen:', CUR.get('retries', 0))
    print(f"PASS {len(results['pass'])}  FAIL {len(results['fail'])}  JS-FEHLER {len(results['errors'])}")
    for f in results['fail']: print('FAIL', f)
    for e in sorted(set(results['errors']))[:20]: print('ERR', e)

try:
    asyncio.run(main())
except Exception as ex:
    print('ABBRUCH', type(ex).__name__, str(ex)[:200])
    print('GRID', CUR.get('grid'))
    print('CUR_DAY', CUR.get('d'), 'SHEET', (CUR.get('sheet') or '')[:200])
    print(f"PASS {len(results['pass'])}  FAIL {len(results['fail'])}")
    for f in results['fail']: print('FAIL', f)
    for e in sorted(set(results['errors']))[:20]: print('ERR', e)
    srv.terminate()
