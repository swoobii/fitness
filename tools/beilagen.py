# Trennt Hauptgerichte von ihren Beilagen (Dezember 2026).
# Aus "Ratatouille mit Baguette" wird "Ratatouille"; das Baguette ist eine eigene Beilage (Kategorie "Beilagen").
# Jedes getrennte Gericht merkt sich seine typischen Beilagen in sd, damit die App sie nach dem Eintragen vorschlägt.
import json, re, sys

def P(n, amt, u, k100, p100):
    return [n, amt, u, round(k100 * amt / 100), round(p100 * amt / 100, 1)]

# Beilagen-Katalog: id, Name, Gruppe (für die Sortierung), Bestandteile
SIDES = [
 # Reis, Nudeln, Getreide
 ('b_reis', 'Reis', 'Reis & Getreide', [P('Reis roh', 70, 'g', 350, 7)]),
 ('b_basmati', 'Basmatireis', 'Reis & Getreide', [P('Basmatireis roh', 70, 'g', 350, 8)]),
 ('b_jasmin', 'Jasminreis', 'Reis & Getreide', [P('Jasminreis roh', 70, 'g', 350, 7)]),
 ('b_vkreis', 'Vollkornreis', 'Reis & Getreide', [P('Vollkornreis roh', 70, 'g', 350, 7.5)]),
 ('b_klebreis', 'Klebreis', 'Reis & Getreide', [P('Klebreis roh', 70, 'g', 350, 7)]),
 ('b_nudeln', 'Nudeln', 'Reis & Getreide', [P('Nudeln roh', 100, 'g', 355, 12.5)]),
 ('b_vknudeln', 'Vollkornnudeln', 'Reis & Getreide', [P('Vollkornnudeln roh', 100, 'g', 350, 13.5)]),
 ('b_spaetzle', 'Spätzle', 'Reis & Getreide', [P('Spätzle', 200, 'g', 210, 7.5)]),
 ('b_schupf', 'Schupfnudeln', 'Reis & Getreide', [P('Schupfnudeln', 200, 'g', 180, 4.5)]),
 ('b_polenta', 'Polenta', 'Reis & Getreide', [P('Polenta gekocht', 250, 'g', 85, 2)]),
 ('b_couscous', 'Couscous', 'Reis & Getreide', [P('Couscous gekocht', 200, 'g', 112, 3.8)]),
 ('b_bulgur', 'Bulgur', 'Reis & Getreide', [P('Bulgur gekocht', 200, 'g', 83, 3.1)]),
 ('b_quinoa', 'Quinoa', 'Reis & Getreide', [P('Quinoa gekocht', 180, 'g', 120, 4.4)]),
 # Kartoffeln
 ('b_salzk', 'Salzkartoffeln', 'Kartoffeln', [P('Salzkartoffeln', 250, 'g', 72, 2)]),
 ('b_pellk', 'Pellkartoffeln', 'Kartoffeln', [P('Pellkartoffeln', 250, 'g', 72, 2)]),
 ('b_kart', 'Ofen- oder Rosmarinkartoffeln', 'Kartoffeln', [P('Kartoffeln', 250, 'g', 72, 2), P('Olivenöl', 10, 'ml', 820, 0)]),
 ('b_bratk', 'Bratkartoffeln', 'Kartoffeln', [P('Bratkartoffeln', 250, 'g', 140, 2.5)]),
 ('b_puree', 'Kartoffelpüree', 'Kartoffeln', [P('Kartoffelpüree', 250, 'g', 90, 2)]),
 ('b_ksal', 'Kartoffelsalat', 'Kartoffeln', [P('Kartoffelsalat', 250, 'g', 140, 2)]),
 ('b_kloss', 'Kartoffelklöße (2 Stück)', 'Kartoffeln', [P('Kartoffelklöße', 200, 'g', 110, 2.2)]),
 ('b_knodel', 'Knödel (2 Stück)', 'Kartoffeln', [P('Knödel', 200, 'g', 120, 2.2)]),
 ('b_semmel', 'Semmelknödel (2 Stück)', 'Kartoffeln', [P('Semmelknödel', 200, 'g', 190, 6.5)]),
 ('b_rosti', 'Rösti', 'Kartoffeln', [P('Rösti', 200, 'g', 170, 2.5)]),
 ('b_pommes', 'Pommes', 'Kartoffeln', [P('Pommes', 200, 'g', 290, 3.4)]),
 ('b_ofenp', 'Ofen-Pommes', 'Kartoffeln', [P('Ofen-Pommes', 200, 'g', 160, 2.5)]),
 ('b_suessp', 'Süßkartoffel-Pommes', 'Kartoffeln', [P('Süßkartoffel', 200, 'g', 86, 1.6), P('Öl', 10, 'ml', 820, 0)]),
 ('b_kroket', 'Kroketten (6 Stück)', 'Kartoffeln', [P('Kroketten', 150, 'g', 200, 3)]),
 # Brot
 ('b_brot', 'Brot (1 Scheibe)', 'Brot', [P('Brot', 50, 'g', 240, 8)]),
 ('b_sauerteig', 'Sauerteigbrot (1 Scheibe)', 'Brot', [P('Sauerteigbrot', 50, 'g', 240, 8)]),
 ('b_baguette', 'Baguette', 'Brot', [P('Baguette', 80, 'g', 260, 8.5)]),
 ('b_ciabatta', 'Ciabatta', 'Brot', [P('Ciabatta', 80, 'g', 260, 8.5)]),
 ('b_weissbrot', 'Weißbrot', 'Brot', [P('Weißbrot', 60, 'g', 260, 8.5)]),
 ('b_broetchen', 'Brötchen / Semmel', 'Brot', [P('Brötchen', 60, 'g', 260, 8.5)]),
 ('b_breze', 'Breze', 'Brot', [P('Breze', 90, 'g', 270, 8)]),
 ('b_fladen', 'Fladenbrot', 'Brot', [P('Fladenbrot', 80, 'g', 270, 9)]),
 ('b_naan', 'Naan', 'Brot', [P('Naan', 90, 'g', 300, 9)]),
 ('b_knoblb', 'Knoblauchbrot', 'Brot', [P('Baguette', 60, 'g', 260, 8.5), P('Butter', 10, 'g', 740, 0.7)]),
 # Gemüse und Salat
 ('b_salat', 'Beilagensalat mit Dressing', 'Gemüse & Salat', [P('Salat', 100, 'g', 15, 1.2), P('Öl', 5, 'ml', 820, 0)]),
 ('b_gurksal', 'Gurkensalat', 'Gemüse & Salat', [P('Gurke', 150, 'g', 14, 0.6), P('Saure Sahne', 30, 'g', 115, 3)]),
 ('b_tomsal', 'Tomatensalat', 'Gemüse & Salat', [P('Tomaten', 150, 'g', 18, 0.9), P('Olivenöl', 5, 'ml', 820, 0), P('Zwiebel', 20, 'g', 40, 1.1)]),
 ('b_krautsal', 'Krautsalat', 'Gemüse & Salat', [P('Weißkraut', 150, 'g', 25, 1.3), P('Öl', 5, 'ml', 820, 0)]),
 ('b_gemuese', 'Gemüse, gedünstet', 'Gemüse & Salat', [P('Gemüse', 200, 'g', 30, 1.5), P('Butter', 5, 'g', 740, 0.7)]),
 ('b_ofengem', 'Ofengemüse', 'Gemüse & Salat', [P('Gemüse', 250, 'g', 30, 1.5), P('Olivenöl', 10, 'ml', 820, 0)]),
 ('b_brokkoli', 'Brokkoli', 'Gemüse & Salat', [P('Brokkoli', 200, 'g', 35, 2.8)]),
 ('b_blumk', 'Blumenkohl', 'Gemüse & Salat', [P('Blumenkohl', 200, 'g', 25, 2)]),
 ('b_erbsm', 'Erbsen und Möhren', 'Gemüse & Salat', [P('Erbsen', 100, 'g', 77, 5.4), P('Möhren', 100, 'g', 35, 0.8)]),
 ('b_bohnen', 'Grüne Bohnen', 'Gemüse & Salat', [P('Bohnen grün', 200, 'g', 31, 1.8), P('Butter', 5, 'g', 740, 0.7)]),
 ('b_rosenk', 'Rosenkohl', 'Gemüse & Salat', [P('Rosenkohl', 200, 'g', 43, 3.4)]),
 ('b_rotkohl', 'Rotkohl', 'Gemüse & Salat', [P('Rotkohl', 200, 'g', 64, 1.2)]),
 ('b_sauerkr', 'Sauerkraut', 'Gemüse & Salat', [P('Sauerkraut', 200, 'g', 20, 1.5)]),
 ('b_gruenk', 'Grünkohl', 'Gemüse & Salat', [P('Grünkohl', 250, 'g', 49, 4.3)]),
 ('b_spinat', 'Rahmspinat', 'Gemüse & Salat', [P('Spinat', 200, 'g', 23, 2.9), P('Sahne', 20, 'ml', 290, 2.4)]),
 ('b_pakchoi', 'Pak Choi', 'Gemüse & Salat', [P('Pak Choi', 150, 'g', 13, 1.5), P('Öl', 5, 'ml', 820, 0)]),
 ('b_spiegelei', 'Spiegelei', 'Gemüse & Salat', [P('Eier', 60, 'g', 137, 11.9), P('Öl', 3, 'ml', 820, 0)]),
 # Soßen und Dips
 ('b_bratsosse', 'Bratensoße', 'Soßen & Dips', [P('Bratensoße', 100, 'ml', 50, 1)]),
 ('b_rahmsosse', 'Rahmsoße', 'Soßen & Dips', [P('Rahmsoße', 100, 'ml', 150, 2)]),
 ('b_holl', 'Sauce Hollandaise', 'Soßen & Dips', [P('Hollandaise', 50, 'g', 480, 2.5)]),
 ('b_tzatziki', 'Tzatziki', 'Soßen & Dips', [P('Tzatziki', 80, 'g', 110, 4)]),
 ('b_kquark', 'Kräuterquark', 'Soßen & Dips', [P('Kräuterquark', 100, 'g', 110, 9)]),
 ('b_apfelmus', 'Apfelmus', 'Soßen & Dips', [P('Apfelmus', 120, 'g', 80, 0.3)]),
 ('b_preisel', 'Preiselbeeren', 'Soßen & Dips', [P('Preiselbeeren', 30, 'g', 180, 0.3)]),
 ('b_hummus', 'Hummus', 'Soßen & Dips', [P('Hummus', 60, 'g', 300, 7)]),
 ('b_ketchup', 'Ketchup', 'Soßen & Dips', [P('Ketchup', 30, 'g', 110, 1)]),
 ('b_mayo', 'Mayonnaise', 'Soßen & Dips', [P('Mayonnaise', 20, 'g', 700, 1)]),
 ('b_remoul', 'Remoulade', 'Soßen & Dips', [P('Remoulade', 30, 'g', 480, 1.2)]),
]
SIDE_IDS = {s[0] for s in SIDES}

# (Regex auf den Bestandteil, Regex auf das Stück im Namen, Beilage)
RULES = [
 (r'^Basmatireis', r'reis', 'b_basmati'), (r'^Jasminreis', r'reis', 'b_jasmin'),
 (r'^Reis( roh| \((roh|gekocht)\))$', r'klebreis', 'b_klebreis'), (r'^Reis( roh| \((roh|gekocht)\))$', r'reis', 'b_reis'),
 (r'^Vollkornnudeln', r'nudel', 'b_vknudeln'), (r'^(Nudeln|Spaghetti)( roh| \(roh\))$', r'nudel', 'b_nudeln'),
 (r'^Spätzle$', r'spätzle', 'b_spaetzle'), (r'^Polenta', r'polenta', 'b_polenta'), (r'^Couscous', r'couscous', 'b_couscous'), (r'^Bulgur', r'bulgur', 'b_bulgur'),
 (r'^Salzkartoffeln$', r'kartoffel', 'b_salzk'), (r'^Pellkartoffeln$', r'kartoffel', 'b_pellk'), (r'^Bratkartoffeln$', r'kartoffel', 'b_bratk'),
 (r'^Kartoffelpüree$', r'püree', 'b_puree'), (r'^Kartoffelsalat$', r'kartoffelsalat', 'b_ksal'), (r'^Kartoffelklöße$', r'klöße|klößen|knödel', 'b_kloss'),
 (r'^Knödel$', r'knödel|klöße', 'b_knodel'), (r'^Semmelknödel$', r'knödel', 'b_semmel'), (r'^Rösti$', r'rösti', 'b_rosti'),
 (r'^Pommes$', r'pommes', 'b_pommes'), (r'^Ofen-Pommes$', r'pommes', 'b_ofenp'), (r'^Süßkartoffel$', r'pommes', 'b_suessp'),
 (r'^Kartoffeln$', r'ofen|rosmarin', 'b_kart'), (r'^Kartoffeln$', r'kartoffel', 'b_salzk'),
 (r'^Sauerteigbrot$', r'brot', 'b_sauerteig'), (r'^Brot$', r'brot', 'b_brot'), (r'^Baguette$', r'baguette', 'b_baguette'), (r'^Ciabatta$', r'ciabatta', 'b_ciabatta'),
 (r'^Weißbrot$', r'brot', 'b_weissbrot'), (r'^(Brötchen|Semmel)$', r'brötchen|semmel', 'b_broetchen'), (r'^(Breze|Laugenbreze)$', r'breze|brezel', 'b_breze'),
 (r'^Fladenbrot$', r'fladenbrot|brot', 'b_fladen'),
 (r'^Salat$', r'(^|\s)salat$', 'b_salat'), (r'^Gurke$', r'gurkensalat', 'b_gurksal'),
 (r'^Gemüse$', r'gemüse', 'b_gemuese'), (r'^Ofengemüse$', r'gemüse', 'b_ofengem'), (r'^Brokkoli$', r'brokkoli', 'b_brokkoli'), (r'^Blumenkohl$', r'blumenkohl', 'b_blumk'),
 (r'^Erbsen$', r'erbsen', 'b_erbsm'), (r'^Möhren$', r'möhren', 'b_erbsm'), (r'^Bohnen grün$', r'bohnen', 'b_bohnen'), (r'^Rosenkohl$', r'rosenkohl', 'b_rosenk'),
 (r'^Rotkohl$', r'rotkohl', 'b_rotkohl'), (r'^Sauerkraut$', r'sauerkraut|kraut', 'b_sauerkr'), (r'^Grünkohl$', r'grünkohl', 'b_gruenk'), (r'^Pak Choi$', r'pak choi', 'b_pakchoi'),
 (r'^Hollandaise$', r'hollandaise', 'b_holl'), (r'^Tzatziki$', r'tzatziki', 'b_tzatziki'), (r'^Kräuterquark', r'quark', 'b_kquark'), (r'^Magerquark$', r'kräuterquark', 'b_kquark'), (r'^Apfelmus$', r'apfelmus', 'b_apfelmus'),
 (r'^Preiselbeeren$', r'preiselbeeren', 'b_preisel'), (r'^Hummus$', r'hummus', 'b_hummus'),
]
# Gerichte, die als Ganzes gegessen werden (eingewickelt, eine Schüssel, ein Topf, ein Teig)
WHOLE = re.compile(r'burrito|wrap|dürüm|sandwich|bagel|bowl|sommerrolle|quesadilla|fajita|taco|onigiri|suppe|eintopf|auflauf|gratin|omelett|lasagne|pizza|frühstück|massaman|bircher|porridge|overnight|toast|skyr|quark|scheiben', re.I)
NO_SPLIT = {'e_pestoG', 'e_pierogi', 'g_yakiudon', 'g_kantFleisch'}
NAME_FIX = {
 'g_currywP': 'Currywurst', 'inder': 'Curry beim Inder', 'dal': 'Dal beim Inder', 'gyros': 'Gyros', 'falafelT': 'Falafel',
 'g_souvlaki': 'Souvlaki', 'g_shawarma': 'Shawarma', 'g_sashimi': 'Sashimi', 'g_doenerT': 'Dönerfleisch (Teller)',
 'e_linsSp': 'Schwäbische Linsen (vegetarisch)', 'e_linsSpS': 'Schwäbische Linsen mit Saitenwürstle',
 'e_koettbV': 'Gemüsebällchen (Veggie-Köttbullar)', 'g_larb': 'Larb (Thai-Hacksalat)', 'e_ratatP': 'Ratatouille',
}
SPLIT_CATS = {'fr', 'mi', 'ab', 'ff'}

def split_tail(t):
    return [x.strip() for x in re.split(r',\s*|\s+und\s+', t) if x.strip()]

def join_segs(segs):
    return segs[0] if len(segs) == 1 else ', '.join(segs[:-1]) + ' und ' + segs[-1]

def process(food, parts):
    n = food['n']
    if food['id'] in NO_SPLIT or food['c'] not in SPLIT_CATS or not parts or ' mit ' not in n or WHOLE.search(n.split(' mit ')[0]):
        return None
    m = re.match(r'^(.*?)(\s*\([^()]*\))?$', n); base, paren = m.group(1), m.group(2) or ''
    if ' mit ' not in base: return None
    head, tail = base.split(' mit ', 1)
    segs = split_tail(tail); keep, side_idx, sd = [], set(), []
    for seg in segs:
        sl = seg.lower(); hit = False
        for i, pt in enumerate(parts):
            if i in side_idx: continue
            for pr, sr, sid in RULES:
                if re.search(pr, pt[0]) and re.search(sr, sl):
                    side_idx.add(i); hit = True
                    if sid not in sd: sd.append(sid)
                    break
        if not hit: keep.append(seg)
    if not side_idx: return None
    main = [p for i, p in enumerate(parts) if i not in side_idx]
    if not main: return None
    nn = head + (' mit ' + join_segs(keep) if keep else '') + paren
    k = round(sum(p[3] for p in main) / 10) * 10; pr = round(sum(p[4] for p in main))
    return nn, main, k, pr, sd

def main():
    D = json.load(open(sys.argv[1]))
    foods, parts = D['FOODS'], D['PARTS']
    out, outparts, report = [], dict(parts), []
    for f in foods:
        r = process(f, parts.get(f['id']))
        if r:
            nn, mp, k, p, sd = r
            nn = NAME_FIX.get(f['id'], nn)
            report.append((f['id'], f['n'], nn, f['k'], k, sd))
            f = dict(f, n=nn, k=k, p=p, sd=sd); outparts[f['id']] = mp
        out.append(f)
    json.dump({'foods': out, 'parts': outparts, 'report': report}, sys.stdout, ensure_ascii=False)

if __name__ == '__main__':
    main()
