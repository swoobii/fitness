/* Persönliche Daten und Pläne. Alles hier darf geändert werden; die App liest es beim Start. */
window.FIT = {};

FIT.PROFILE = {
  age: 33, height: 179, startWeight: 85, sex: 'm',
  goalLoss: 3.5,                 // kg Fett bis Sommer
  start: '2026-12-14',           // Montag, Woche 1
  summer: '2027-06-21',          // Sommeranfang = Ziel
  weighDay: 4,                   // 0=Mo … 4=Fr: Wiegetag (morgens, nüchtern, nach Toilette)
  creatineStart: '2026-12-14'
};

/* Kalorien: Mifflin-St-Jeor (Mann): 10·85 + 6,25·179 − 5·33 + 5 ≈ 1809 kcal Grundumsatz.
   Bürojob + 3× Studio + Laufen ≈ Faktor 1,45 → ≈ 2620 kcal Erhaltung.
   Leichtes Defizit (≈ 300 kcal im Schnitt) → ≈ 0,25–0,3 kg pro Woche, Muskeln bleiben, Leistung auch. */
FIT.TARGETS = {
  kcalTrain: 2450,   // Tage mit Studio oder Lauf
  kcalRest: 2150,    // Ruhetage
  protein: 150,      // g pro Tag (≈ 1,8 g/kg)
  proteinMin: 130,   // darunter gilt der Tag beim Eiweiß als „knapp“
  genussShare: 0.10  // 90/10: bis 10 % der Wochenkalorien dürfen Genuss sein
};

/* Wochenrhythmus. Die App schlägt aber immer die NÄCHSTE offene Einheit vor:
   fällt ein Termin aus, rutscht er einfach weiter, nichts gilt als „verpasst“. */
FIT.WEEK = [
  { d: 0, slot: 'gym',  label: 'Studio abends' },          // Mo
  { d: 1, slot: 'home', label: 'Mittagspause daheim, 20–25 Min.' }, // Di
  { d: 2, slot: 'gym',  label: 'Studio nach dem Büro' },   // Mi
  { d: 3, slot: 'flex', label: 'Ausweichtag oder frei' },  // Do
  { d: 4, slot: 'run',  label: 'Lauf am Nachmittag' },     // Fr
  { d: 5, slot: 'gym',  label: 'Studio tagsüber' },        // Sa
  { d: 6, slot: 'rest', label: 'Frei, gern Spaziergang' }  // So
];

/* Übungen. kind: w = mit Gewicht, bw = Körpergewicht (Wiederholungen), t = Zeit (Sek.)
   lo–hi = Wiederholungsbereich. Doppelte Progression: Erst Wiederholungen bis hi in ALLEN Sätzen,
   dann Gewicht + inc und wieder bei lo anfangen. w = dein bisheriges Arbeitsgewicht. */
FIT.SESSIONS = {
  push: {
    name: 'Push', sub: 'Brust · Schultern · Trizeps · Bauch', color: 'var(--hot)',
    ex: [
      { id: 'bank', n: 'Bankdrücken Langhantel Flachbank', s: 4, lo: 5, hi: 8, w: 80, inc: 2.5, rest: 120, kind: 'w', main: 1,
        home: { n: 'Liegestütze an Griffen, Füße erhöht', kind: 'bw', lo: 8, hi: 20 } },
      { id: 'schraeg', n: 'Schrägbankdrücken Kurzhanteln (30°)', s: 3, lo: 8, hi: 12, w: 22.5, inc: 2.5, rest: 90, kind: 'w',
        home: { n: 'Bodendrücken mit 10-kg-Kurzhantel (einarmig) oder Liegestütze eng', kind: 'bw', lo: 10, hi: 20 } },
      { id: 'arnold', n: 'Arnold Press sitzend', s: 3, lo: 8, hi: 12, w: 10, inc: 2, rest: 75, kind: 'w',
        home: { n: 'Arnold Press einarmig, 10-kg-Kurzhantel', kind: 'bw', lo: 8, hi: 15 } },
      { id: 'seiten', n: 'Seitenheben sitzend mit Kurzhanteln', s: 4, lo: 8, hi: 15, w: 7.5, inc: 1, rest: 45, kind: 'w',
        tip: 'Langsam ablassen (3 Sek.), Ellbogen führt, nicht schwingen. Variante: einarmig am Kabelzug, Start vor der gegenüberliegenden Hüfte (Cross-Body). So hat der seitliche Delta auch in der Dehnung Spannung.',
        home: { n: 'Seitenheben mit Teraband', kind: 'bw', lo: 12, hi: 20 } },
      { id: 'kreuz', n: 'Kabelzug über Kreuz stehend (Flys)', s: 3, lo: 12, hi: 20, w: 12.5, inc: 1.25, rest: 45, kind: 'w',
        home: { n: 'Flys mit Teraband', kind: 'bw', lo: 15, hi: 25 } },
      { id: 'pushdown', n: 'Trizepsdrücken am Kabelzug mit Seil', s: 3, lo: 10, hi: 15, w: 11.3, inc: 1.25, rest: 45, kind: 'w',
        home: { n: 'Trizepsstrecken mit Teraband über Kopf', kind: 'bw', lo: 12, hi: 20 } },
      { id: 'crunch', n: 'Crunches Negativbank', s: 3, lo: 15, hi: 25, w: 0, inc: 0, rest: 40, kind: 'bw',
        home: { n: 'Crunches auf der Matte, langsam', kind: 'bw', lo: 15, hi: 25 } },
      { id: 'beinheb', n: 'Beinheben am Gerät', s: 3, lo: 12, hi: 20, w: 0, inc: 0, rest: 40, kind: 'bw',
        home: { n: 'Hängendes Knieheben in den Bauchschlaufen', kind: 'bw', lo: 8, hi: 15 } }
    ],
    stretch: [['Brust-Dehnung gegen die Wand', '2 × 45 Sek.'], ['Dehnung für Brust und Rücken', '60 Sek.'], ['Schulterdehnung', '2 × 30 Sek.'], ['Dehnung des seitlichen Nackens', '2 × 20 Sek.']]
  },
  pull: {
    name: 'Pull', sub: 'Rücken · Bizeps · hintere Schulter', color: 'var(--lav)',
    ex: [
      { id: 'klimm', n: 'Klimmzüge mit breitem Obergriff', s: 4, lo: 4, hi: 8, w: 0, inc: 0, rest: 105, kind: 'bw', main: 1,
        tip: 'Ganz hängen, Brust zur Stange. Schaffst du 4 × 8, nimm ein Zusatzgewicht.',
        home: { n: 'Klimmzüge an den Deckengriffen', kind: 'bw', lo: 3, hi: 8 } },
      { id: 'latbreit', n: 'Latzug mit breitem Obergriff', s: 3, lo: 8, hi: 12, w: 59, inc: 2.5, rest: 75, kind: 'w', main: 1,
        home: { n: 'Latzug mit Teraband (Band oben fixiert)', kind: 'bw', lo: 12, hi: 20 } },
      { id: 'rudern', n: 'Kabelrudern sitzend, breiter Parallelgriff', s: 3, lo: 8, hi: 12, w: 52, inc: 2.5, rest: 75, kind: 'w', main: 1,
        home: { n: 'Kettlebell-Rudern einarmig, 16 kg', kind: 'bw', lo: 10, hi: 15 } },
      { id: 'brustrud', n: 'Brustgestütztes Rudern an der Maschine', s: 3, lo: 8, hi: 12, w: 45, inc: 2.5, rest: 75, kind: 'w',
        tip: 'Neu: Bisher gab es viel Latzug, aber kaum Rudern. Rudern macht den Rücken dick und hält die Schultern gesund. Startgewicht geschätzt, die App passt es an.',
        home: { n: 'Kettlebell-Rudern einarmig, 3 Sek. ablassen', kind: 'bw', lo: 10, hi: 15 } },
      { id: 'dips', n: 'Barrenstütze (Dips)', s: 3, lo: 8, hi: 12, w: 0, inc: 0, rest: 75, kind: 'bw',
        home: { n: 'Dips am Stuhl oder an der Sofakante', kind: 'bw', lo: 8, hi: 15 } },
      { id: 'face', n: 'Face Pulls am Seilzug stehend', s: 3, lo: 12, hi: 20, w: 32, inc: 2.5, rest: 45, kind: 'w',
        home: { n: 'Face Pulls mit Teraband', kind: 'bw', lo: 15, hi: 25 } },
      { id: 'latengL', n: 'Latzug mit engem Untergriff', s: 3, lo: 8, hi: 12, w: 59, inc: 2.5, rest: 60, kind: 'w',
        home: { n: 'Klimmzüge im Untergriff an den Deckengriffen', kind: 'bw', lo: 3, hi: 8 } },
      { id: 'curlsch', n: 'Schrägbank-Curls mit Kurzhanteln', s: 3, lo: 8, hi: 12, w: 10, inc: 1, rest: 60, kind: 'w',
        tip: 'Neu: Direktes Bizepstraining hat gefehlt. Auf der Schrägbank sind die Arme hinter dem Körper, so wird der Bizeps in der Dehnung belastet. Langsam ablassen.',
        home: { n: 'Bizepscurls mit Curlstange, 3 Sek. ablassen', kind: 'bw', lo: 10, hi: 15 } }
    ],
    stretch: [['Dead Hang an der Klimmzugstange (Griffkraft, entlastet die Wirbelsäule)', '2 × 30–45 Sek.'], ['Dehnung des breiten Rückenmuskels', '45 Sek.'], ['Brust-Dehnung gegen die Wand', '30 Sek.'], ['Schulterdehnung', '15 Sek.'], ['Dehnung für Brust und Rücken', '45 Sek.'], ['Dehnung des seitlichen Nackens', '20 Sek.']]
  },
  legs: {
    name: 'Beine', sub: 'Oberschenkel · Po · Waden', color: 'var(--acc)',
    ex: [
      { id: 'hack', n: 'Hackenschmidt-Kniebeuge, breiter Stand', s: 3, lo: 8, hi: 12, w: 100, inc: 5, rest: 120, kind: 'w', main: 1,
        home: { n: 'Bulgarische Kniebeuge mit Kurzhantel', kind: 'bw', lo: 8, hi: 12 } },
      { id: 'goblet', n: 'Goblet-Kniebeuge', s: 3, lo: 10, hi: 15, w: 25, inc: 2.5, rest: 75, kind: 'w',
        home: { n: 'Goblet-Kniebeuge mit 16-kg-Kettlebell, 3 Sek. runter', kind: 'bw', lo: 12, hi: 20 } },
      { id: 'rdl', n: 'Rumänisches Kreuzheben', s: 3, lo: 8, hi: 12, w: 50, inc: 2.5, rest: 90, kind: 'w',
        tip: 'Hintere Oberschenkel und Po, wichtig fürs Laufen und gegen Rückenschmerzen. Stange nah am Körper.',
        home: { n: 'Kettlebell-Swings', kind: 'bw', lo: 15, hi: 25 } },
      { id: 'hipthrust', n: 'Hip Thrust (Langhantel oder Maschine)', s: 3, lo: 8, hi: 12, w: 60, inc: 5, rest: 90, kind: 'w', main: 1,
        tip: 'Neu: Der Po ist der stärkste Muskel für Laufen und Haltung und kam bisher nur nebenbei vor. Oben 1 Sek. halten, Kinn zur Brust. Startgewicht geschätzt, die App passt es an.',
        home: { n: 'Hip Thrust mit 16-kg-Kettlebell, Schultern auf dem Sofa', kind: 'bw', lo: 12, hi: 20 } },
      { id: 'lunges', n: 'Gehende Ausfallschritte mit Gewichten', s: 3, lo: 16, hi: 24, w: 20, inc: 2.5, rest: 75, kind: 'w',
        tip: 'Wiederholungen = Schritte gesamt.',
        home: { n: 'Ausfallschritte mit Kettlebell', kind: 'bw', lo: 16, hi: 24 } },
      { id: 'beuger', n: 'Beinbeuger Maschine sitzend', s: 3, lo: 10, hi: 15, w: 45, inc: 2.5, rest: 60, kind: 'w',
        home: { n: 'Einbeiniges Kreuzheben mit Kettlebell', kind: 'bw', lo: 8, hi: 12 } },
      { id: 'strecker', n: 'Beinstrecker Maschine', s: 3, lo: 10, hi: 15, w: 52, inc: 2.5, rest: 45, kind: 'w',
        home: { n: 'Wandsitzen', kind: 't', lo: 40, hi: 75 } },
      { id: 'waden', n: 'Senkrechtes Wadenheben Maschine', s: 3, lo: 15, hi: 25, w: 79, inc: 5, rest: 45, kind: 'w',
        home: { n: 'Wadenheben einbeinig an der Stufe, mit Kurzhantel', kind: 'bw', lo: 12, hi: 20 } }
    ],
    stretch: [['Dehnung des Gluteus Maximus', '30 Sek. je Seite'], ['Dehnung mit gestrecktem Bein', '30 Sek. je Seite'], ['Liegende Gesäßdehnung', '45 Sek.']]
  }
};
FIT.ROTATION = ['push', 'pull', 'legs'];
FIT.PLAN_V = 2; // Plan-Version: gespeicherte Pläne werden an die neue Übungsliste angepasst (Gewichte bleiben)
FIT.REST_V = 2; // Pausenzeiten-Version: bei Änderung werden gespeicherte Pausen aktualisiert
FIT.REST = {"brustrud": 75, "curlsch": 60, "hipthrust": 90, "bank": 120, "schraeg": 90, "arnold": 75, "seiten": 45, "crunch": 40, "beinheb": 40, "pushdown": 45, "latengP": 60, "klimm": 105, "dips": 75, "latbreit": 75, "rudern": 75, "face": 45, "latmasch": 60, "kreuz": 45, "latengL": 60, "goblet": 75, "lunges": 75, "beuger": 60, "waden": 45, "hack": 120, "strecker": 45, "rdl": 90};

/* Mittagspause daheim: 20–25 Min. Kettlebell-Zirkel, abwechselnd A/B/C.
   Wegen des Hustens: Tempo so, dass du überwiegend durch die Nase atmen kannst. */
/* Home-Workouts im Freeletics-Stil, nur mit deiner Ausrüstung:
   Kettlebell 16 kg · Kurzhantel bis 10 kg · Curlstange bis 20 kg · Teraband · lose Deckengriffe · Liegestützgriffe · Bauchschlaufen (nur Bauch) · Matte. Dips am Stuhl oder an der Sofakante.
   Aufbau wie im Studio: erst ein Kraft-Block (Sätze + Pause), dann ein Zirkel (Runden, Pause nach jeder Runde).
   Husten: Nasenatmung ist die Tempo-Grenze. Jede Sprungübung hat eine Variante ohne Springen (easy). */
FIT.HX = {
  burpee: { n: 'Burpees', anim: 'burpee', easy: 'Ohne Springen: Füße einzeln zurück- und wieder vorsetzen, oben nur aufrichten.', how: ['Aus dem Stand in die Hocke, Hände auf den Boden.', 'Füße nach hinten in den Liegestütz springen, Körper gerade.', 'Füße zurück zu den Händen, aufrichten und mit den Armen nach oben strecken.'], err: ['Hüfte hängt im Liegestütz durch', 'Rundrücken beim Aufstehen'] },
  jack: { n: 'Hampelmänner', anim: 'jack', easy: 'Ohne Springen: abwechselnd ein Bein seitlich ausstellen, Arme trotzdem hoch.', how: ['Aufrecht, Arme seitlich am Körper.', 'Beine grätschen und gleichzeitig die Arme über den Kopf führen.', 'Zurück in den geschlossenen Stand. Locker federnd auf den Fußballen.'], err: ['Auf den Fersen landen'] },
  climber: { n: 'Mountain Climbers', anim: 'climber', easy: 'Ruhig: Knie abwechselnd zur Brust setzen statt laufen.', how: ['Hoher Liegestütz, Hände unter den Schultern.', 'Ein Knie Richtung Brust ziehen, dann schnell die Beine wechseln.', 'Hüfte bleibt tief, Schultern über den Händen. Zählen: jedes Bein einzeln.'], err: ['Po ragt nach oben', 'Schultern wandern hinter die Hände'] },
  squatjump: { n: 'Strecksprünge', anim: 'squatjump', easy: 'Ohne Springen: zügige Kniebeuge, oben auf die Zehenspitzen.', how: ['Schulterbreit stehen, in eine halbe Hocke gehen.', 'Explosiv nach oben springen, Arme schwingen mit.', 'Weich landen und direkt in die nächste Hocke abfedern.'], err: ['Steif landen', 'Knie fallen nach innen'] },
  airsquat: { n: 'Kniebeugen', anim: 'airsquat', how: ['Schulterbreit, Füße leicht nach außen.', 'Hüfte nach hinten und unten, Arme nach vorn.', 'Über die ganze Fußsohle hochdrücken.'], err: ['Fersen heben ab', 'Knie fallen nach innen'] },
  plank: { n: 'Unterarmstütz', anim: 'plank', kind: 't', how: ['Unterarme unter den Schultern, Körper eine gerade Linie.', 'Po und Bauch fest, ruhig durch die Nase atmen.', 'Lieber kürzer, aber sauber halten.'], err: ['Hohlkreuz', 'Kopf hängt'] },
  situp: { n: 'Sit-ups', anim: 'floorcrunch', how: ['Auf dem Rücken, Knie aufgestellt, Füße am Boden.', 'Oberkörper bis zu den Knien aufrollen.', 'Langsam Wirbel für Wirbel ablegen.'], err: ['Am Nacken ziehen', 'Mit Schwung hochreißen'] },
  pushup: { n: 'Liegestütze an den Griffen', anim: 'pushup', how: ['Hände auf den Liegestützgriffen, Körper bildet eine Linie.', 'Brust zwischen die Griffe absenken, Ellbogen schräg nach hinten.', 'Hochdrücken. Zu schwer? Knie ablegen.'], err: ['Hüfte hängt durch', 'Nur halbe Bewegung'] },
  swing: { n: 'Kettlebell-Swings (16 kg)', anim: 'swing', how: ['Kettlebell zwischen den Beinen, Hüfte nach hinten wie beim Kreuzheben.', 'Explosiv die Hüfte nach vorn bringen, die Arme schwingen nur mit bis Brusthöhe.', 'Zurückfallen lassen und in der Hüfte abfangen. Ausatmen beim Hochschwingen.'], err: ['Aus den Armen heben', 'Rundrücken unten'] },
  goblet: { n: 'Goblet-Kniebeugen (16 kg)', anim: 'squat', how: ['Kettlebell an den Hörnern vor der Brust.', '3 Sekunden runter, Knie Richtung Zehen.', 'Kraftvoll hoch.'], err: ['Fersen heben ab'] },
  thruster: { n: 'Kettlebell-Thruster (16 kg)', anim: 'thruster', how: ['Kettlebell an den Hörnern vor der Brust, tief in die Kniebeuge.', 'Kraftvoll aufstehen und den Schwung nutzen, um die Kettlebell über den Kopf zu drücken.', 'Kontrolliert zurück zur Brust und direkt in die nächste Kniebeuge.'], err: ['Hohlkreuz oben', 'Kettlebell zu weit vor dem Körper'] },
  kbrow: { n: 'Kettlebell-Rudern je Seite', anim: 'kbrow', how: ['Eine Hand auf Stuhl oder Knie, Rücken gerade.', 'Kettlebell Richtung Hüfte ziehen, Ellbogen nah am Körper.', 'Langsam ablassen, dann Seite wechseln.'], err: ['Oberkörper aufdrehen'] },
  pullup: { n: 'Klimmzüge an den Griffen', anim: 'pullup', how: ['An den Deckengriffen hängen, Schultern aktiv nach unten.', 'Hochziehen, bis die Hände auf Brusthöhe sind.', 'Langsam ganz runter. Zu schwer? Nur langsam ablassen (negativ, 4 Sek.).'], err: ['Pendeln an den losen Griffen'] },
  dips: { n: 'Dips am Stuhl oder an der Sofakante', anim: 'benchdip', how: ['Hände schulterbreit hinter dir auf die Kante eines stabilen Stuhls oder des Sofas, Finger zeigen nach vorn.', 'Po knapp vor der Kante, langsam senken, bis die Oberarme etwa waagerecht sind. Ellbogen zeigen nach hinten.', 'Hochdrücken. Leichter: Knie gebeugt. Schwerer: Beine gestreckt oder Füße erhöht.'], err: ['Schultern rutschen zu den Ohren', 'Zu tief, wenn die Schulter vorne zieht', 'Stuhl rutscht weg: an die Wand stellen'] },
  curl: { n: 'Curls mit der Curlstange', anim: 'curl', how: ['Aufrecht, Stange im Untergriff, Ellbogen am Körper.', 'Zu den Schultern beugen.', 'Langsam ablassen.'], err: ['Mit dem Rücken schwingen'] },
  knee: { n: 'Hängendes Knieheben (Bauchschlaufen)', anim: 'hanglegraise', how: ['Arme in den Bauchschlaufen, ruhig hängen.', 'Knie Richtung Brust, Becken einrollen.', 'Langsam ablassen, nicht pendeln.'], err: ['Schwung holen'] },
  face: { n: 'Face Pulls mit Teraband', anim: 'facepull', how: ['Band auf Gesichtshöhe fixieren.', 'Zur Stirn ziehen, Hände nach außen.', 'Langsam zurück.'], err: ['Ellbogen sacken ab'] },
  bulgar: { n: 'Bulgarische Kniebeuge (Kurzhantel 10 kg) je Bein', anim: 'split', how: ['Hinterer Fuß auf Stuhl oder Sofa, Kurzhantel in einer Hand.', 'Senkrecht nach unten, bis das hintere Knie fast den Boden berührt.', 'Über die vordere Ferse hochdrücken, dann Bein wechseln.'], err: ['Vorderer Fuß zu nah am Stuhl'] },
  rdl1: { n: 'Einbeiniges Kreuzheben (Kettlebell) je Seite', anim: 'rdl', how: ['Auf einem Bein, Kettlebell in der Gegenhand.', 'Hüfte nach hinten kippen, freies Bein gerade nach hinten.', 'Aufrichten, Po anspannen.'], err: ['Hüfte dreht sich auf'] },
  lunge: { n: 'Ausfallschritte im Wechsel', anim: 'lunge', how: ['Aufrecht, Hände an der Hüfte oder Kurzhantel vor der Brust.', 'Großer Schritt nach vorn, hinteres Knie fast zum Boden.', 'Zurückdrücken, Bein wechseln. Jedes Bein zählt.'], err: ['Knie fällt nach innen'] },
  press: { n: 'Schulterdrücken (Kurzhantel 10 kg) je Arm', anim: 'ohp', how: ['Aufrecht, Hantel vor der Schulter.', 'Gerade über den Kopf drücken, Bauch fest.', 'Langsam zurück, dann Seite wechseln.'], err: ['Ins Hohlkreuz fallen'] }
};
/* Blöcke: k = Kraft (Sätze, Pause nach jedem Satz) · z = Zirkel (Runden, Übungen direkt nacheinander, Pause nach der Runde).
   Übungen: [Bibliotheks-ID, Start-Wiederholungen bzw. Sekunden, Obergrenze, Steigerung] */
FIT.HOME = [
  { id: 'A', name: 'Funke · Ganzkörper', dur: 25, note: 'Kraft für Beine, Brust und Rücken, danach ein Zirkel, der den Puls hochbringt.',
    blocks: [
      { t: 'k', sets: 3, rest: 75, ex: [['goblet', 10, 15, 1], ['pushup', 10, 20, 1], ['kbrow', 10, 15, 1]] },
      { t: 'z', rounds: 4, rest: 60, ex: [['burpee', 8, 15, 1], ['swing', 15, 25, 2], ['climber', 20, 40, 4], ['plank', 30, 60, 5]] }] },
  { id: 'B', name: 'Welle · Oberkörper & Bauch', dur: 25, note: 'Ziehen an den Griffen, Drücken am Stuhl, dann ein Bauch-Zirkel mit den Schlaufen.',
    blocks: [
      { t: 'k', sets: 3, rest: 90, ex: [['pullup', 5, 10, 1], ['dips', 8, 15, 1], ['curl', 10, 15, 1]] },
      { t: 'z', rounds: 3, rest: 60, ex: [['pushup', 10, 20, 1], ['situp', 15, 25, 2], ['knee', 8, 15, 1], ['jack', 30, 50, 5]] }] },
  { id: 'C', name: 'Gipfel · Beine & Puls', dur: 28, note: 'Einbeinige Kraft, dann Sprünge. Ideal ein bis zwei Tage vor einem Lauf, nicht am Tag davor.',
    blocks: [
      { t: 'k', sets: 3, rest: 75, ex: [['bulgar', 8, 12, 1], ['swing', 15, 25, 2], ['rdl1', 8, 12, 1]] },
      { t: 'z', rounds: 4, rest: 45, ex: [['squatjump', 12, 20, 1], ['lunge', 16, 24, 2], ['climber', 20, 40, 4], ['burpee', 6, 12, 1]] }] },
  { id: 'D', name: 'Glut · 15-Minuten-Zirkel', dur: 15, note: 'Wenn wenig Zeit ist: nur Zirkel, auf Zeit. Bestzeit schlagen, aber nur, solange du in den Pausen wieder durch die Nase atmen kannst.',
    blocks: [
      { t: 'z', rounds: 5, rest: 45, ex: [['burpee', 5, 10, 1], ['swing', 10, 20, 2], ['thruster', 8, 12, 1], ['airsquat', 15, 25, 2], ['jack', 20, 40, 5]] }] }
];
FIT.HOME_STRETCH = [['Hüftbeuger-Dehnung', 'je Seite 30 Sek., Knie auf der Matte'], ['Brust an der Tür', '30 Sek.'], ['Kindhaltung', '45 Sek., ruhig durch die Nase'], ['Hintere Oberschenkel', 'je Seite 30 Sek.']];

/* Laufen: bis Februar nur „drinbleiben“, ab März Aufbau Richtung Halbmarathon. */
FIT.RUN_PHASES = [
  { from: '2026-12-14', to: '2027-02-28', name: 'Dranbleiben', perWeek: 1,
    text: '1 lockerer Lauf pro Woche, 30–45 Min. Du schaffst schon 60 Min. am Stück, also geht es nur ums Dranbleiben. Nasenatmung ist dein ehrlicher Tempo-Filter für locker; wird es ein Kampf, nimm den Mund dazu. Bei Hustenreiz: gehen.',
    easy: [30, 45], long: null },
  { from: '2027-03-01', to: '2027-04-30', name: 'Grundlage', perWeek: 2,
    text: '2 Läufe pro Woche: einer locker 30–40 Min., einer lang. Der lange Lauf wächst jede Woche um ca. 5 Min.',
    easy: [30, 45], long: [60, 85] },
  { from: '2027-05-01', to: '2027-06-30', name: 'Halbmarathon-Aufbau', perWeek: 2,
    text: '2–3 Läufe: locker, lang (bis 100 Min.) und gelegentlich 4 × 5 Min. zügig. Im Studio dafür die Beine nicht am Tag vor dem langen Lauf.',
    easy: [35, 45], long: [80, 100] }
];

/* Festtage: zählen nicht in die 90-%-Quote. Genießen ist hier Teil des Plans. */
FIT.FESTTAGE = {
  '2026-12-24': 'Heiligabend', '2026-12-25': '1. Weihnachtstag', '2026-12-26': '2. Weihnachtstag',
  '2026-12-31': 'Silvester', '2027-01-01': 'Neujahr',
  '2027-03-26': 'Karfreitag', '2027-03-28': 'Ostersonntag', '2027-03-29': 'Ostermontag'
};

/* Essen: kcal und Eiweiß sind Schätzungen pro Portion. c = Kategorie, g = Genuss. */
FIT.FOOD_CATS = [
  ['fav', 'Häufig'], ['fr', 'Frühstück'], ['mi', 'Mittag & Brot'], ['ab', 'Abendessen'], ['ff', 'Auswärts & Fast Food'], ['pr', 'Eiweiß'], ['sn', 'Snacks & Obst'], ['ge', 'Genuss'], ['ba', 'Getränke']
];
FIT.FOODS = [
  { id: 'kaffee', n: 'Kaffee mit Oatly Barista', k: 90, p: 1, c: 'ba', note: 'Basis, zählt nie als Ausnahme. Am besten erst NACH dem Frühstück, nicht nüchtern (so bleibt Schwummrigkeit und Hitze aus), und nur bis 12 Uhr.' },
  { id: 'kaffee2', n: 'Zweiter Kaffee mit Oatly Barista', k: 90, p: 1, c: 'ba' },
  { id: 'decaf', n: 'Entkoffeinierter Kaffee mit Oatly Barista', k: 90, p: 1, c: 'ba', note: 'Gute Wahl für den Nachmittag: gleiches Ritual, kein Koffein.' },
  { id: 'porridge', n: 'Porridge mit Alpro Mandeldrink, Beeren und Whey', k: 445, p: 33, c: 'fr', star: 1 },
  { id: 'ruehrei', n: 'Rührei aus 3 Eiern mit Sauerteigbrot', k: 430, p: 25, c: 'fr' },
  { id: 'skyrbowl', n: 'Skyr-Bowl mit Müsli und Obst', k: 360, p: 27, c: 'fr', star: 1 },
  { id: 'bircher', n: 'Bircher-Müsli', k: 420, p: 14, c: 'fr' },
  { id: 'breze', n: 'Butterbreze', k: 290, p: 7, c: 'fr' },
  { id: 'semmelK', n: 'Semmel mit Käse', k: 300, p: 15, c: 'fr' },
  { id: 'muesli', n: 'Müsli: Hafer, Alpro Mandeldrink, Leinsamen/Chia, ½ Apfel', k: 360, p: 11, c: 'fr' },
  { id: 'muesliB', n: 'Müsli wie immer + Banane', k: 460, p: 12, c: 'fr' },
  { id: 'muesliP', n: 'Eiweiß-Müsli: wie immer + 150 g Skyr oder 1 Messlöffel Whey', k: 470, p: 32, c: 'fr', star: 1,
    note: 'Dein größter Hebel: +20 g Eiweiß, ohne etwas wegzulassen. Whey einfach in die Mandelmilch rühren.' },
  { id: 'overnight', n: 'Overnight Oats mit Skyr und Beeren', k: 420, p: 30, c: 'fr' },
  { id: 'brot1', n: '1 Scheibe Sauerteigbrot mit Butter', k: 190, p: 4, c: 'mi' },
  { id: 'brotKaese', n: '2 Scheiben Sauerteigbrot mit Käse', k: 460, p: 18, c: 'mi' },
  { id: 'brotZiege', n: '2 Scheiben Sauerteigbrot mit Ziegenfrischkäse', k: 400, p: 15, c: 'mi', note: 'Mit Gurke, Tomate oder etwas Honig obendrauf. Für mehr Eiweiß: Hüttenkäse dazu oder ein Skyr hinterher.' },
  { id: 'brotHuett', n: '2 Scheiben Sauerteigbrot mit Hüttenkäse & Gemüse', k: 360, p: 21, c: 'mi', star: 1 },
  { id: 'brotQuark', n: '2 Scheiben Sauerteigbrot mit Kräuterquark & Gurke', k: 370, p: 24, c: 'mi', star: 1 },
  { id: 'brotEi', n: '2 Scheiben Sauerteigbrot mit 2 Eiern', k: 400, p: 21, c: 'mi' },
  { id: 'brotHummus', n: '2 Scheiben Sauerteigbrot mit Hummus', k: 410, p: 13, c: 'mi' },
  { id: 'reste', n: 'Reste vom Abendessen (halbe Portion)', k: 330, p: 16, c: 'mi' },
  { id: 'auswaerts', n: 'Essen gehen / Kantine (Schätzung)', k: 850, p: 35, c: 'ff' },
  { id: 'lkSemmel', n: 'Leberkässemmel', k: 450, p: 16, c: 'ff' },
  { id: 'kantineV', n: 'Kantine vegetarisch', k: 750, p: 25, c: 'ff' },
  { id: 'salatbowl', n: 'Salat-Bowl mit Feta und Kichererbsen', k: 520, p: 22, c: 'mi' },
  { id: 'suppeBrot', n: 'Suppe mit Brot', k: 450, p: 15, c: 'mi' },
  { id: 'falafel', n: 'Falafel-Dürüm / Döner vegetarisch', k: 700, p: 22, c: 'ff' },
  { id: 'doener', n: 'Döner mit Hähnchen', k: 650, p: 35, c: 'ff' },
  { id: 'sushi', n: 'Sushi (8–10 Stück)', k: 450, p: 18, c: 'ff' },
  { id: 'pesto', n: 'Pasta mit Pesto', k: 650, p: 20, c: 'mi' },
  { id: 'burrito', n: 'Burrito / Bowl beim Mexikaner', k: 750, p: 30, c: 'ff' },
  { id: 'asiabowl', n: 'Bowl oder Curry beim Asiaten', k: 700, p: 28, c: 'ff' },
  { id: 'whey', n: 'Whey-Shake (Rühls Bestes, 30 g in Wasser)', k: 115, p: 23, c: 'pr' },
  { id: 'iso', n: 'Iso Clear (Rühls Bestes, 25 g)', k: 90, p: 21, c: 'pr', note: 'Süß und frisch: gut gegen Lust auf Süßes.' },
  { id: 'skyr', n: 'Skyr 250 g mit Beeren', k: 210, p: 27, c: 'pr' },
  { id: 'quark', n: 'Magerquark 250 g mit Obst', k: 240, p: 30, c: 'pr' },
  { id: 'huett', n: 'Hüttenkäse 200 g', k: 200, p: 24, c: 'pr' },
  { id: 'pudding', n: 'Protein-Pudding', k: 150, p: 20, c: 'pr' },
  { id: 'eier', n: '2 gekochte Eier', k: 155, p: 13, c: 'pr' },
  { id: 'edamame', n: 'Edamame 150 g', k: 180, p: 17, c: 'pr' },
  { id: 'protbar', n: 'Proteinriegel', k: 200, p: 20, c: 'sn' },
  { id: 'reiswaffel', n: 'Reiswaffeln mit Erdnussbutter', k: 200, p: 7, c: 'sn' },
  { id: 'studfutter', n: 'Studentenfutter (Handvoll)', k: 180, p: 5, c: 'sn' },
  { id: 'apfel', n: 'Apfel', k: 80, p: 0, c: 'sn' },
  { id: 'banane', n: 'Banane', k: 100, p: 1, c: 'sn' },
  { id: 'nuesse', n: 'Handvoll Nüsse (30 g)', k: 185, p: 6, c: 'sn' },
  { id: 'kaese', n: 'Käse zwischendurch (40 g)', k: 150, p: 10, c: 'sn' },
  { id: 'gemuese', n: 'Gemüsesticks mit Hummus', k: 150, p: 5, c: 'sn' },
  { id: 'lkTeller', n: 'Leberkäse-Teller mit Kartoffeln, Gemüse und Skyr-Senf-Dip', k: 800, p: 44, c: 'ab' },
  { id: 'ramen', n: 'Ramen', k: 650, p: 25, c: 'ff' },
  { id: 'inder', n: 'Curry mit Reis beim Inder', k: 850, p: 30, c: 'ff' },
  { id: 'spaetzle', n: 'Käsespätzle', k: 850, p: 30, c: 'ab' },
  { id: 'flamm', n: 'Flammkuchen', k: 650, p: 20, c: 'ab' },
  { id: 'spagTom', n: 'Spaghetti mit Tomatensauce und Parmesan', k: 650, p: 22, c: 'ab' },
  { id: 'ofenFeta', n: 'Ofengemüse mit Feta', k: 550, p: 22, c: 'ab' },
  { id: 'pfanneEi', n: 'Gemüsepfanne mit Reis und Spiegelei', k: 580, p: 22, c: 'ab' },
  { id: 'abendV', n: 'Vegetarisches Abendessen (Schätzung)', k: 650, p: 25, c: 'ab' },
  { id: 'abendF', n: 'Abendessen mit Fleisch (Schätzung)', k: 750, p: 40, c: 'ab' },
  { id: 'pizzaM', n: 'Pizza Margherita (Restaurant)', k: 850, p: 32, c: 'ff', g: 1 },
  { id: 'pizzaS', n: 'Pizza Salami (Restaurant)', k: 1000, p: 40, c: 'ff', g: 1 },
  { id: 'currywurst', n: 'Currywurst mit Pommes', k: 800, p: 25, c: 'ff', g: 1 },
  { id: 'pommes', n: 'Pommes (große Portion)', k: 450, p: 5, c: 'ff', g: 1 },
  { id: 'nuggets', n: 'Chicken Nuggets (9 Stück)', k: 420, p: 23, c: 'ff', g: 1 },
  { id: 'hotdog', n: 'Hotdog', k: 300, p: 11, c: 'ff', g: 1 },
  { id: 'fishchips', n: 'Fish & Chips', k: 1000, p: 35, c: 'ff', g: 1 },
  { id: 'kaiserschm', n: 'Kaiserschmarrn', k: 800, p: 18, c: 'ff', g: 1 },
  { id: 'schnitzel', n: 'Schnitzel mit Kartoffelsalat', k: 900, p: 40, c: 'ff' },
  { id: 'braten', n: 'Schweinebraten mit Knödel', k: 1000, p: 45, c: 'ff' },
  { id: 'carbonara', n: 'Pasta Carbonara (Restaurant)', k: 850, p: 30, c: 'ff' },
  { id: 'bolo', n: 'Spaghetti Bolognese (Restaurant)', k: 750, p: 35, c: 'ff' },
  { id: 'lasagne', n: 'Lasagne', k: 700, p: 35, c: 'ff' },
  { id: 'risotto', n: 'Risotto', k: 650, p: 15, c: 'ff' },
  { id: 'gyros', n: 'Gyros-Teller mit Pommes und Tzatziki', k: 1100, p: 55, c: 'ff' },
  { id: 'falafelT', n: 'Falafel-Teller mit Hummus und Salat', k: 850, p: 25, c: 'ff' },
  { id: 'padthai', n: 'Pad Thai', k: 750, p: 25, c: 'ff' },
  { id: 'wok', n: 'Wok-Nudeln vegetarisch', k: 700, p: 18, c: 'ff' },
  { id: 'poke', n: 'Poke Bowl', k: 650, p: 30, c: 'ff' },
  { id: 'bibimbap', n: 'Bibimbap', k: 650, p: 25, c: 'ff' },
  { id: 'dal', n: 'Dal mit Reis (Inder)', k: 650, p: 22, c: 'ff' },
  { id: 'tacos', n: 'Tacos (3 Stück)', k: 600, p: 25, c: 'ff' },
  { id: 'wrapImbiss', n: 'Wrap vom Imbiss', k: 600, p: 25, c: 'ff' },
  { id: 'salatHuhn', n: 'Salat mit Hähnchenbrust', k: 500, p: 35, c: 'ff' },
  { id: 'weisswurst', n: 'Weißwürste (2) mit Breze', k: 550, p: 20, c: 'ff' },
  { id: 'obatzda', n: 'Obatzda mit Breze', k: 600, p: 18, c: 'ff' },
  { id: 'burger', n: 'Burger mit Pommes', k: 1000, p: 35, c: 'ff', g: 1 },
  { id: 'limo', n: 'Cola / Limo 0,33 l', k: 140, p: 0, c: 'ge', g: 1 },
  { id: 'schoki2', n: 'Schokolade, 2–3 Rippen', k: 140, p: 2, c: 'ge', g: 1 },
  { id: 'schokiH', n: 'Schokolade, halbe Tafel', k: 270, p: 4, c: 'ge', g: 1 },
  { id: 'nutella', n: 'Nutellabrot', k: 260, p: 5, c: 'ge', g: 1 },
  { id: 'plaetz', n: 'Plätzchen (3 Stück)', k: 150, p: 2, c: 'ge', g: 1 },
  { id: 'kuchen', n: 'Kuchen bei Oma (1 Stück)', k: 380, p: 6, c: 'ge', g: 1, note: 'Ausdrücklich erlaubt. Genieß ihn ohne schlechtes Gewissen.' },
  { id: 'eis', n: 'Eis (2 Kugeln)', k: 220, p: 4, c: 'ge', g: 1, warn: 'Hat bei dir schon Schwummrigkeit ausgelöst. Lieber nach einer Mahlzeit.' },
  { id: 'gebaeck', n: 'Croissant / Pastel de Nata', k: 280, p: 5, c: 'ge', g: 1, warn: 'Hat bei dir schon Schwummrigkeit ausgelöst, v. a. auf nüchternen Magen. Lieber nach einer Mahlzeit.' },
  { id: 'ayran', n: 'Ayran (250 ml)', k: 90, p: 4, c: 'ba' },
  { id: 'oatlyGlas', n: 'Glas Oatly Haferdrink (250 ml)', k: 115, p: 3, c: 'ba' },
  { id: 'chips', n: 'Chips (Schale, 50 g)', k: 270, p: 3, c: 'ge', g: 1 },
  { id: 'bier', n: 'Bier 0,5 l', k: 210, p: 2, c: 'ge', g: 1, alc: 1 },
  { id: 'wein', n: 'Glas Wein', k: 125, p: 0, c: 'ge', g: 1, alc: 1 },
  { id: 'gluehwein', n: 'Glühwein', k: 230, p: 0, c: 'ge', g: 1, alc: 1 },
  { id: 'pizza', n: 'Pizza bestellt (ganze)', k: 950, p: 38, c: 'ff', g: 1 }
];

/* Bestandteile zusammengesetzter Gerichte: [Name, Menge, Einheit, kcal, Eiweiß] für die angegebene Menge.
   Beim Bearbeiten eines Eintrags lässt sich jede Menge einzeln anpassen. */
FIT.PARTS = {
  kaffee: [["Kaffee", 1, "Tasse", 2, 0], ["Oatly Barista", 150, "ml", 90, 1]],
  kaffee2: [["Kaffee", 1, "Tasse", 2, 0], ["Oatly Barista", 150, "ml", 90, 1]],
  decaf: [["Kaffee entkoffeiniert", 1, "Tasse", 2, 0], ["Oatly Barista", 150, "ml", 90, 1]],
  muesli: [["Haferflocken", 60, "g", 225, 8], ["Alpro Mandeldrink", 200, "ml", 48, 1], ["Leinsamen/Chia", 10, "g", 50, 2], ["Apfel", 0.5, "Stück", 40, 0]],
  muesliB: [["Haferflocken", 60, "g", 225, 8], ["Alpro Mandeldrink", 200, "ml", 48, 1], ["Leinsamen/Chia", 10, "g", 50, 2], ["Apfel", 0.5, "Stück", 40, 0], ["Banane", 1, "Stück", 100, 1]],
  muesliP: [["Haferflocken", 60, "g", 225, 8], ["Alpro Mandeldrink", 200, "ml", 48, 1], ["Leinsamen/Chia", 10, "g", 50, 2], ["Apfel", 0.5, "Stück", 40, 0], ["Skyr", 150, "g", 95, 16]],
  porridge: [["Haferflocken", 60, "g", 225, 8], ["Alpro Mandeldrink", 250, "ml", 60, 1], ["Beeren", 100, "g", 45, 1], ["Whey", 30, "g", 115, 23]],
  overnight: [["Haferflocken", 50, "g", 190, 7], ["Skyr", 150, "g", 95, 16], ["Alpro Mandeldrink", 150, "ml", 36, 1], ["Beeren", 100, "g", 45, 1], ["Chia", 10, "g", 50, 2]],
  ruehrei: [["Eier", 3, "Stück", 230, 20], ["Butter", 5, "g", 37, 0], ["Sauerteigbrot", 1, "Scheibe", 120, 4]],
  skyrbowl: [["Skyr", 200, "g", 126, 22], ["Müsli/Granola", 40, "g", 150, 4], ["Obst", 100, "g", 60, 1]],
  bircher: [["Haferflocken", 50, "g", 190, 7], ["Joghurt 1,5 %", 150, "g", 70, 5], ["Apfel", 1, "Stück", 80, 0], ["Nüsse", 15, "g", 90, 3]],
  breze: [["Laugenbreze", 1, "Stück", 220, 6], ["Butter", 10, "g", 75, 0]],
  semmelK: [["Semmel", 1, "Stück", 150, 5], ["Gouda", 40, "g", 145, 10]],
  brot1: [["Sauerteigbrot", 1, "Scheibe", 120, 4], ["Butter", 10, "g", 75, 0]],
  brotKaese: [["Sauerteigbrot", 2, "Scheibe", 240, 8], ["Gouda", 40, "g", 145, 10], ["Butter", 10, "g", 75, 0]],
  brotHuett: [["Sauerteigbrot", 2, "Scheibe", 240, 8], ["Hüttenkäse", 100, "g", 100, 12], ["Gemüse", 1, "Portion", 20, 1]],
  brotQuark: [["Sauerteigbrot", 2, "Scheibe", 240, 8], ["Kräuterquark (Magerquark)", 125, "g", 85, 15], ["Gurke", 1, "Portion", 15, 1]],
  brotEi: [["Sauerteigbrot", 2, "Scheibe", 240, 8], ["Eier", 2, "Stück", 155, 13]],
  brotHummus: [["Sauerteigbrot", 2, "Scheibe", 240, 8], ["Hummus", 60, "g", 180, 5]],
  brotZiege: [["Sauerteigbrot", 2, "Scheibe", 240, 8], ["Ziegenfrischkäse", 60, "g", 140, 7], ["Gurke/Tomate", 1, "Portion", 20, 1]],
  skyr: [["Skyr", 250, "g", 158, 27], ["Beeren", 100, "g", 45, 1]],
  quark: [["Magerquark", 250, "g", 170, 30], ["Obst", 1, "Portion", 60, 0]],
  huett: [["Hüttenkäse", 200, "g", 200, 24]],
  whey: [["Whey (Rühls Bestes)", 30, "g", 115, 23]],
  iso: [["Iso Clear (Rühls Bestes)", 25, "g", 90, 21]],
  eier: [["Eier", 2, "Stück", 155, 13]],
  edamame: [["Edamame", 150, "g", 180, 17]],
  nuesse: [["Nüsse", 30, "g", 185, 6]],
  kaese: [["Gouda", 40, "g", 145, 10]],
  ayran: [["Ayran", 250, "ml", 90, 4]],
  oatlyGlas: [["Oatly Haferdrink", 250, "ml", 115, 3]],
  lkSemmel: [["Semmel", 1, "Stück", 150, 5], ["Leberkäse", 100, "g", 295, 12]],
  lkTeller: [["Leberkäse", 150, "g", 440, 18], ["Kartoffeln", 300, "g", 230, 6], ["Brokkoli", 1, "Portion", 50, 4], ["Skyr-Senf-Dip", 150, "g", 95, 16]],
  schnitzel: [["Schnitzel paniert", 1, "Stück", 500, 35], ["Kartoffelsalat", 250, "g", 400, 5]],
  braten: [["Schweinebraten", 200, "g", 500, 40], ["Knödel", 2, "Stück", 300, 6], ["Soße", 1, "Portion", 150, 2]],
  currywurst: [["Currywurst mit Soße", 1, "Stück", 450, 17], ["Pommes", 150, "g", 350, 5]],
  fishchips: [["Backfisch", 1, "Stück", 550, 30], ["Pommes", 200, "g", 450, 5]],
  burger: [["Burger", 1, "Stück", 600, 30], ["Pommes", 180, "g", 400, 5]],
  gyros: [["Gyros", 200, "g", 500, 40], ["Pommes", 180, "g", 400, 5], ["Tzatziki", 100, "g", 120, 4], ["Salat", 1, "Portion", 25, 1]],
  falafelT: [["Falafel", 6, "Stück", 400, 14], ["Hummus", 100, "g", 300, 8], ["Fladenbrot", 1, "Stück", 240, 8], ["Salat", 1, "Portion", 25, 1]],
  dal: [["Dal", 300, "g", 350, 16], ["Reis (gekocht)", 200, "g", 260, 5]],
  inder: [["Curry", 350, "g", 550, 27], ["Reis (gekocht)", 200, "g", 260, 5]],
  weisswurst: [["Weißwürste", 2, "Stück", 330, 14], ["Breze", 1, "Stück", 220, 6], ["Süßer Senf", 1, "Portion", 40, 0]],
  obatzda: [["Obatzda", 100, "g", 330, 12], ["Breze", 1, "Stück", 220, 6]],
  pfanneEi: [["Reis (roh)", 60, "g", 215, 4], ["Gemüse", 1, "Portion", 100, 4], ["Spiegeleier", 2, "Stück", 180, 13], ["Öl", 1, "EL", 90, 0]],
  ofenFeta: [["Ofengemüse", 400, "g", 220, 6], ["Feta", 100, "g", 270, 16], ["Olivenöl", 1, "EL", 90, 0]],
  spagTom: [["Spaghetti (roh)", 125, "g", 440, 15], ["Tomatensauce", 1, "Portion", 100, 3], ["Parmesan", 20, "g", 80, 7]],
  r_linsbolo: [["Vollkornnudeln (roh)", 80, "g", 280, 11], ["Rote Linsen (roh)", 60, "g", 210, 15], ["Passierte Tomaten", 200, "g", 70, 3], ["Gemüse", 1, "Portion", 50, 1], ["Parmesan", 20, "g", 80, 7]],
  r_chili: [["Soja-Granulat", 50, "g", 170, 25], ["Kidneybohnen", 125, "g", 110, 8], ["Gemüse & Tomaten", 1, "Portion", 120, 4], ["Reis (roh)", 60, "g", 215, 4], ["Skyr", 30, "g", 20, 3]],
  r_tofu: [["Tofu", 200, "g", 250, 28], ["Speisestärke & Öl", 1, "Portion", 90, 0], ["Reis (roh)", 60, "g", 215, 4], ["Gemüse", 1, "Portion", 60, 4]],
  r_halloumi: [["Halloumi", 100, "g", 320, 22], ["Kichererbsen", 120, "g", 170, 9], ["Ofengemüse & Süßkartoffel", 1, "Portion", 200, 4], ["Olivenöl", 1, "EL", 90, 0], ["Skyr-Dip", 100, "g", 63, 11]],
  r_shak: [["Eier", 3, "Stück", 230, 20], ["Tomaten & Paprika", 1, "Portion", 110, 4], ["Feta", 30, "g", 80, 5], ["Sauerteigbrot", 1, "Scheibe", 120, 4], ["Öl", 0.5, "EL", 45, 0]],
  r_lachs: [["Lachs", 150, "g", 300, 30], ["Kartoffeln", 250, "g", 190, 5], ["Brokkoli", 200, "g", 70, 6], ["Kräuterquark", 100, "g", 70, 11]],
  r_kabeljau: [["Kabeljau", 150, "g", 120, 27], ["Linsen (roh)", 60, "g", 210, 15], ["Gemüse", 1, "Portion", 60, 2], ["Öl", 1, "EL", 90, 0]],
  r_curry: [["Kichererbsen", 120, "g", 170, 9], ["Edamame", 100, "g", 120, 11], ["Spinat", 100, "g", 25, 3], ["Kokosmilch light", 100, "ml", 75, 1], ["Reis (roh)", 60, "g", 215, 4], ["Currypaste", 1, "Portion", 30, 1]],
  r_wrap: [["Vollkorn-Wraps", 2, "Stück", 380, 12], ["Schwarze Bohnen", 125, "g", 120, 8], ["Hüttenkäse", 100, "g", 100, 12], ["Gemüse & Salsa", 1, "Portion", 60, 2]],
  r_kartoffel: [["Kartoffeln", 350, "g", 270, 7], ["Magerquark", 250, "g", 170, 30], ["Leinöl", 1, "EL", 90, 0], ["Salat", 1, "Portion", 30, 2]],
  r_gnocchi: [["Gnocchi", 250, "g", 380, 10], ["Erbsen", 100, "g", 80, 5], ["Spinat", 100, "g", 25, 3], ["Mozzarella light", 125, "g", 200, 24], ["Tomaten", 1, "Portion", 20, 1]],
  r_pizza: [["Sauerteigbrot", 2, "Scheibe", 240, 8], ["Mozzarella", 125, "g", 310, 23], ["Hüttenkäse", 100, "g", 100, 12], ["Tomatensauce & Gemüse", 1, "Portion", 100, 3]],
  r_asia: [["Nudeln (roh)", 80, "g", 280, 10], ["Edamame", 100, "g", 120, 11], ["Eier", 2, "Stück", 155, 13], ["Gemüse", 1, "Portion", 50, 2], ["Erdnussmus & Öl", 1, "Portion", 75, 1]],
  r_omelett: [["Eier", 3, "Stück", 230, 20], ["Hüttenkäse", 100, "g", 100, 12], ["Gemüse", 1, "Portion", 50, 3], ["Feta", 30, "g", 80, 5], ["Sauerteigbrot", 1, "Scheibe", 120, 4], ["Öl", 0.5, "EL", 45, 0]],
  r_salat: [["Weiße Bohnen", 240, "g", 240, 17], ["Feta", 50, "g", 135, 8], ["Gemüse", 1, "Portion", 50, 2], ["Olivenöl", 1, "EL", 90, 0], ["Sauerteigbrot", 1, "Scheibe", 120, 4]],
  r_suppe: [["Kartoffeln", 250, "g", 190, 5], ["Rote Linsen (roh)", 60, "g", 210, 15], ["Lauch & Zwiebel", 1, "Portion", 50, 2], ["Skyr", 100, "g", 63, 11], ["Sauerteigbrot", 1, "Scheibe", 120, 4]]
};

/* Baukasten: Gericht aus Bausteinen zusammenstellen (je 1 Portion). */
FIT.BUILDER = [
  { id: 'base', t: 'Basis', items: [['Reis (60 g roh)', 215, 4], ['Vollkornnudeln (80 g)', 280, 11], ['Kartoffeln (300 g)', 230, 6], ['Sauerteigbrot (2 Scheiben)', 240, 8], ['Vollkorn-Wrap', 190, 6], ['Quinoa (60 g)', 220, 8], ['Couscous / Bulgur (60 g)', 210, 7], ['Gnocchi (250 g)', 380, 10], ['Haferflocken (60 g)', 225, 8], ['Süßkartoffel (250 g)', 215, 4], ['Vollkorntoast (2 Scheiben)', 140, 5], ['Semmel / Brötchen', 150, 5], ['Laugenbreze', 220, 6], ['Knäckebrot (3 Scheiben)', 110, 3], ['Tortellini frisch (250 g)', 650, 25], ['Maultaschen (2 Stück)', 400, 16], ['Reisnudeln (80 g)', 290, 5], ['Fladenbrot / Pita', 240, 8], ['Polenta (60 g)', 215, 5], ['Hirse (60 g)', 215, 6], ["Basmatireis (roh, 60 g)", 210, 5], ["Vollkornreis (roh, 60 g)", 210, 4], ["Jasminreis (roh, 60 g)", 210, 4], ["Risottoreis (roh, 60 g)", 210, 4], ["Wildreis-Mischung (roh, 60 g)", 213, 5], ["Reis gekocht (150 g)", 195, 4], ["Spaghetti (roh, 80 g)", 284, 10], ["Penne (roh, 80 g)", 284, 10], ["Dinkelnudeln (roh, 80 g)", 280, 11], ["Eiernudeln (roh, 80 g)", 304, 11], ["Lasagneplatten (roh, 80 g)", 284, 10], ["Glasnudeln (roh, 60 g)", 210, 0.1], ["Udon-Nudeln (frisch) (200 g)", 260, 8], ["Mie-Nudeln (roh, 60 g)", 222, 7], ["Soba-Nudeln (roh, 80 g)", 272, 11], ["Ravioli frisch (250 g)", 600, 22], ["Spätzle frisch (200 g)", 420, 15], ["Schupfnudeln (200 g)", 320, 8], ["Kartoffelpüree (200 g)", 180, 4], ["Pellkartoffeln (200 g)", 140, 4], ["Bratkartoffeln (200 g)", 280, 5], ["Pommes (Ofen) (150 g)", 240, 4], ["Kartoffelknödel (2 Stück, 150 g)", 180, 3], ["Semmelknödel (2 Stück, 150 g)", 285, 10], ["Rösti (150 g)", 240, 4], ["Kartoffelpuffer (2 Stück, 150 g)", 300, 4], ["Dinkelflocken (50 g)", 175, 6], ["Haferkleie (30 g)", 99, 5], ["Müsli ohne Zucker (60 g)", 216, 6], ["Cornflakes (30 g)", 112, 2.1], ["Porridge-Mix (60 g)", 222, 8], ["Buchweizen (roh, 60 g)", 204, 6], ["Grünkern (roh, 60 g)", 198, 7], ["Amaranth (roh, 60 g)", 222, 8], ["Gerstengraupen (roh, 60 g)", 210, 6], ["Freekeh (roh, 60 g)", 204, 8], ["Vollkornbrot (2 Scheiben, 100 g)", 220, 7], ["Roggenbrot (2 Scheiben, 100 g)", 210, 6], ["Dinkelbrot (2 Scheiben, 100 g)", 240, 8], ["Pumpernickel (1 Scheibe, 50 g)", 95, 2.8], ["Eiweißbrot (1 Scheibe, 50 g)", 130, 11], ["Ciabatta (80 g)", 208, 7], ["Baguette (80 g)", 208, 7], ["Vollkornbrötchen (1 Stück, 70 g)", 161, 6], ["Körnerbrötchen (1 Stück, 75 g)", 210, 8], ["Croissant (1 Stück, 60 g)", 246, 5], ["Bagel (1 Stück, 90 g)", 234, 9], ["Toastbrot hell (2 Scheiben, 50 g)", 130, 4], ["Burger-Bun (1 Stück, 70 g)", 189, 6], ["Tortilla Weizen (1 Stück, 60 g)", 180, 5], ["Naan (1 Stück, 90 g)", 261, 8], ["Reiswaffeln (2 Stück, 20 g)", 77, 1.6], ["Maiswaffeln (2 Stück, 20 g)", 76, 1.6], ["Zwieback (2 Stück, 20 g)", 78, 2], ["Pizzateig (125 g)", 325, 9], ["Blätterteig (50 g)", 195, 2.8], ["Mehl (Weizen 405) (30 g)", 104, 3], ["Dinkelvollkornmehl (30 g)", 99, 4], ["Speisestärke (10 g)", 35, 0], ["Paniermehl (20 g)", 72, 2.2]] },
  { id: 'prot', t: 'Eiweiß', items: [['Tofu (200 g)', 250, 28], ['Tempeh (150 g)', 290, 30], ['3 Eier', 230, 20], ['Linsen (60 g roh)', 210, 15], ['Kichererbsen (½ Dose)', 180, 10], ['Soja-Hack (50 g)', 170, 25], ['Lachs (150 g)', 300, 30], ['Kabeljau (150 g)', 120, 27], ['Hähnchen (150 g)', 165, 35], ['Halloumi (100 g)', 320, 22], ['Feta (50 g)', 135, 8], ['Hüttenkäse (200 g)', 200, 24], ['Skyr (150 g)', 95, 16], ['Edamame (150 g)', 180, 17], ['Mozzarella light (125 g)', 200, 25], ['Leberkäse (1 dicke Scheibe, 150 g)', 440, 18], ['Ziegenfrischkäse (60 g)', 140, 7], ['Magerquark (250 g)', 170, 30], ['Joghurt 1,5 % (150 g)', 70, 5], ['Griechischer Joghurt 10 % (150 g)', 180, 6], ['Gouda (30 g)', 110, 8], ['Mozzarella (125 g)', 310, 23], ['Thunfisch im eigenen Saft (150 g)', 170, 38], ['Räucherlachs (100 g)', 180, 21], ['Garnelen (150 g)', 120, 27], ['Putenbrust (150 g)', 160, 35], ['Rinderhack (125 g)', 260, 25], ['Seitan (100 g)', 150, 25], ['Kidneybohnen (½ Dose)', 110, 8], ['Weiße Bohnen (½ Dose)', 120, 8], ['Whey (30 g)', 115, 23], ['Räuchertofu (200 g)', 300, 32], ['Kochschinken (50 g)', 55, 10], ['Rinderhüftsteak (180 g)', 230, 40], ['Schweinefilet (150 g)', 165, 33], ['Forelle (150 g)', 180, 30], ['Sardinen (1 Dose, 90 g)', 190, 22], ['Paneer (100 g)', 300, 18], ["Ei (1 Stück, 60 g)", 82, 7], ["Eiklar (100 g)", 48, 11], ["Rote Linsen gekocht (150 g)", 174, 14], ["Belugalinsen (60 g roh) (60 g)", 204, 15], ["Schwarze Bohnen (½ Dose) (120 g)", 114, 8], ["Kichererbsen trocken (60 g)", 198, 11], ["Lupinen-Filets (100 g)", 200, 20], ["Sojabohnen gekocht (150 g)", 212, 19], ["Seidentofu (200 g)", 110, 11], ["Tofu geräuchert mit Mandeln (200 g)", 460, 36], ["Veggie-Burger-Patty (1 Stück, 113 g)", 271, 19], ["Veggie-Hack (TK) (125 g)", 238, 22], ["Veggie-Nuggets (100 g)", 220, 14], ["Falafel (4 Stück, 100 g)", 250, 8], ["Sojaschnetzel trocken (50 g)", 170, 25], ["Erbsenprotein-Hack (125 g)", 212, 24], ["Hähnchenschenkel ohne Haut (150 g)", 180, 29], ["Hähnchenbrust geräuchert (50 g)", 55, 11], ["Putenschnitzel (150 g)", 158, 34], ["Putenhack (125 g)", 188, 25], ["Rindersteak (Rumpsteak) (200 g)", 260, 44], ["Rinderhack mager 5 % (125 g)", 162, 26], ["Schweineschnitzel (150 g)", 162, 33], ["Schweinehack (125 g)", 325, 21], ["Gemischtes Hack (125 g)", 300, 24], ["Lammfilet (150 g)", 172, 30], ["Kalbsschnitzel (150 g)", 158, 32], ["Hirschgulasch (150 g)", 180, 32], ["Bratwurst (1 Stück, 100 g)", 300, 13], ["Wiener Würstchen (1 Paar = 100 g, 50 g)", 140, 6], ["Salami (20 g)", 76, 4], ["Kochschinken light (50 g)", 45, 10], ["Schwarzwälder Schinken (20 g)", 52, 5], ["Bacon (30 g)", 120, 4], ["Putenaufschnitt (50 g)", 50, 10], ["Corned Beef (50 g)", 70, 10], ["Pangasius (150 g)", 135, 22], ["Seelachs (150 g)", 120, 27], ["Alaska-Seelachs TK (150 g)", 114, 26], ["Thunfischsteak (150 g)", 165, 36], ["Makrele geräuchert (100 g)", 230, 19], ["Hering in Tomatensauce (100 g)", 180, 14], ["Matjes (100 g)", 250, 16], ["Zander (150 g)", 126, 28], ["Dorade (150 g)", 180, 30], ["Wolfsbarsch (150 g)", 150, 28], ["Tintenfischringe (150 g)", 120, 24], ["Muscheln (ohne Schale) (150 g)", 128, 18], ["Lachs TK (125 g)", 250, 25], ["Fischstäbchen (5 Stück, 150 g)", 300, 18], ["Thunfisch in Öl (abgetropft) (100 g)", 200, 25], ["Proteinriegel (1 Stück, 60 g)", 210, 20], ["Veganes Proteinpulver (30 g)", 114, 22], ["Clear Whey (25 g)", 90, 21], ["Casein (30 g)", 108, 24], ["Hanfsamen geschält (20 g)", 118, 6], ["Linsennudeln (80 g) (80 g)", 272, 20], ["Kichererbsennudeln (80 g) (80 g)", 280, 17], ["Edamamenudeln (80 g) (80 g)", 272, 35]] },
  { id: 'veg', t: 'Gemüse', items: [['Brokkoli', 50, 4], ['Paprika & Zucchini', 50, 2], ['Spinat', 30, 3], ['Salat & Gurke', 25, 1], ['Tomaten', 30, 1], ['Pilze', 30, 4], ['Ofengemüse-Mix', 90, 3], ['Erbsen (100 g)', 80, 5], ['Zwiebel', 40, 1], ['Karotten (150 g)', 55, 1], ['Blumenkohl', 50, 4], ['Rosenkohl', 60, 5], ['Grüne Bohnen', 50, 3], ['Mais (½ Dose)', 100, 3], ['Aubergine', 40, 2], ['Kürbis (200 g)', 60, 2], ['Rotkohl', 40, 2], ['Sauerkraut', 30, 2], ['Lauch', 35, 2], ['Fenchel', 35, 2], ['Spargel (250 g)', 50, 5], ['Rote Bete (150 g)', 65, 2], ['Kohlrabi', 30, 2], ['Kimchi (100 g)', 25, 2], ['Sauerkraut frisch aus dem Kühlregal (100 g)', 20, 1], ["Gurke (150 g)", 21, 0.9], ["Tomate (1 Stück, 120 g)", 22, 1.1], ["Cocktailtomaten (150 g)", 30, 1.5], ["Paprika rot (1 Stück, 150 g)", 46, 1.5], ["Paprika gelb (1 Stück, 150 g)", 40, 1.5], ["Paprika grün (1 Stück, 150 g)", 30, 1.4], ["Zucchini (200 g)", 34, 2.4], ["Eisbergsalat (100 g)", 14, 0.9], ["Kopfsalat (100 g)", 13, 1.3], ["Rucola (50 g)", 12, 1.3], ["Feldsalat (75 g)", 16, 1.5], ["Romanasalat (100 g)", 17, 1.2], ["Radicchio (75 g)", 17, 1.1], ["Chicorée (100 g)", 17, 1.3], ["Babyspinat (75 g)", 17, 2.2], ["Mangold (150 g)", 28, 2.7], ["Grünkohl (150 g)", 74, 6], ["Wirsing (150 g)", 40, 3], ["Weißkohl (150 g)", 38, 1.9], ["Spitzkohl (150 g)", 36, 2.2], ["Chinakohl (150 g)", 20, 1.8], ["Pak Choi (150 g)", 20, 2.2], ["Romanesco (200 g)", 62, 6], ["Brokkolini (150 g)", 52, 4], ["Champignons (150 g)", 33, 5], ["Braune Champignons (150 g)", 33, 4], ["Austernpilze (150 g)", 50, 5], ["Shiitake (100 g)", 34, 2.2], ["Pfifferlinge (150 g)", 48, 2.2], ["Kräuterseitlinge (150 g)", 52, 3], ["Steinpilze (100 g)", 26, 4], ["Rote Zwiebel (1 Stück, 80 g)", 32, 0.9], ["Frühlingszwiebeln (50 g)", 16, 0.9], ["Schalotten (40 g)", 29, 1], ["Knoblauch (2 Zehen, 6 g)", 9, 0.4], ["Ingwer (10 g)", 8, 0.2], ["Staudensellerie (100 g)", 16, 0.7], ["Knollensellerie (150 g)", 63, 2.2], ["Pastinake (150 g)", 112, 1.8], ["Petersilienwurzel (100 g)", 55, 2.3], ["Steckrübe (150 g)", 56, 1.6], ["Rettich (100 g)", 18, 0.6], ["Radieschen (100 g)", 16, 0.7], ["Rote Bete gekocht (150 g)", 66, 2.5], ["Topinambur (150 g)", 110, 3], ["Schwarzwurzeln (150 g)", 90, 2.1], ["Möhren gerieben (100 g)", 41, 0.9], ["Butternutkürbis (200 g)", 90, 2], ["Hokkaido-Kürbis (200 g)", 126, 3], ["Zuckerschoten (100 g)", 42, 2.8], ["Brechbohnen (150 g)", 46, 2.7], ["Dicke Bohnen (100 g)", 88, 8], ["Erbsen TK (100 g)", 77, 5], ["Mais Kolben (1 Kolben, 150 g)", 144, 5], ["Spargel grün (250 g)", 50, 6], ["Spargel weiß (250 g)", 45, 5], ["Artischockenherzen (100 g)", 47, 3], ["Okra (100 g)", 33, 1.9], ["Sojasprossen (100 g)", 30, 3], ["Kresse (10 g)", 3, 0.3], ["Oliven grün (30 g)", 44, 0.3], ["Oliven schwarz (30 g)", 34, 0.2], ["Getrocknete Tomaten (20 g)", 52, 2.8], ["Kapern (10 g)", 2, 0.2], ["Essiggurken (100 g)", 18, 0.5], ["Peperoni eingelegt (30 g)", 8, 0.3], ["Jalapeños (20 g)", 6, 0.2], ["Chilischote (10 g)", 4, 0.2], ["Rosenkohl TK (150 g)", 62, 5], ["Kohlrabi roh (150 g)", 40, 2.5], ["Blattspinat TK (200 g)", 46, 5], ["Rahmspinat TK (200 g)", 140, 6], ["Tomaten passiert (200 g)", 64, 2.8], ["Tomaten gehackt (Dose) (200 g)", 42, 2.2], ["Tomatenmark (30 g)", 25, 1.3], ["Rotkohl aus dem Glas (150 g)", 96, 1.8], ["Suppengemüse (150 g)", 45, 1.8], ["Wokgemüse TK (200 g)", 60, 4], ["Kaiserschoten TK (150 g)", 52, 4], ["Pfannengemüse mediterran TK (200 g)", 90, 3], ["Kartoffeln mehligkochend (200 g)", 144, 4]] },
  { id: 'extra', t: 'Soße & Extras', items: [['Olivenöl (1 EL)', 90, 0], ['Tomatensauce', 70, 2], ['Pesto (1 EL)', 80, 1], ['Erdnusssauce', 140, 5], ['Joghurt-Kräuter-Dip', 70, 6], ['Hummus (50 g)', 150, 4], ['Parmesan (20 g)', 80, 7], ['Sojasauce', 10, 1], ['Kokosmilch light (100 ml)', 75, 1], ['Nüsse/Kerne (20 g)', 120, 4], ['Avocado (½)', 120, 1], ['Senf', 10, 0], ['Ziegenfrischkäse (30 g, als Aufstrich)', 70, 3], ['Oatly Haferdrink (250 ml)', 115, 3], ['Alpro Mandeldrink (250 ml)', 60, 1], ['Kuhmilch 1,5 % (250 ml)', 115, 8], ['Schmand (30 g)', 72, 1], ['Saure Sahne (30 g)', 35, 1], ['Crème fraîche (30 g)', 90, 1], ['Sahne (50 ml)', 150, 1], ['Butter (10 g)', 75, 0], ['Rapsöl (1 EL)', 90, 0], ['Reibekäse (30 g)', 110, 8], ['Mayonnaise (1 EL)', 100, 0], ['Ketchup (1 EL)', 20, 0], ['Tahin (1 EL)', 90, 3], ['Ajvar (1 EL)', 25, 0], ['Salsa', 25, 1], ['Guacamole (50 g)', 80, 1], ['Tzatziki (50 g)', 60, 2], ['Balsamico (1 EL)', 15, 0], ['Sweet-Chili-Sauce (1 EL)', 35, 0], ['BBQ-Sauce (1 EL)', 25, 0], ["Weißweinessig (1 EL, 15 ml)", 3, 0], ["Rotweinessig (1 EL, 15 ml)", 3, 0], ["Apfelessig (1 EL, 15 ml)", 3, 0], ["Branntweinessig (1 EL, 15 ml)", 3, 0], ["Reisessig (1 EL, 15 ml)", 3, 0], ["Balsamico bianco (1 EL, 15 ml)", 9, 0], ["Balsamico-Creme (1 EL, 15 ml)", 27, 0.1], ["Kräuteressig (1 EL, 15 ml)", 3, 0], ["Himbeeressig (1 EL, 15 ml)", 4, 0], ["Leinöl (1 EL, 10 ml)", 82, 0], ["Sesamöl (1 EL, 10 ml)", 82, 0], ["Walnussöl (1 EL, 10 ml)", 82, 0], ["Kokosöl (1 EL, 10 g)", 90, 0], ["Sonnenblumenöl (1 EL, 10 ml)", 82, 0], ["Kürbiskernöl (1 EL, 10 ml)", 82, 0], ["Salatdressing French (2 EL, 30 ml)", 90, 0.1], ["Joghurtdressing (2 EL, 30 ml)", 45, 0.6], ["Vinaigrette (Essig-Öl) (2 EL, 30 ml)", 84, 0], ["Remoulade (1 EL, 15 g)", 75, 0.1], ["Mayonnaise light (1 EL, 15 g)", 42, 0.1], ["Senf mittelscharf (1 TL, 10 g)", 9, 0.6], ["Dijon-Senf (1 TL, 10 g)", 15, 0.7], ["Süßer Senf (1 TL, 10 g)", 15, 0.4], ["Meerrettich (1 TL, 10 g)", 7, 0.2], ["Currypaste rot (1 EL, 15 g)", 18, 0.4], ["Harissa (1 TL, 10 g)", 10, 0.2], ["Sriracha (1 TL, 10 g)", 10, 0.1], ["Teriyaki-Sauce (1 EL, 15 ml)", 14, 0.6], ["Hoisin-Sauce (1 EL, 15 g)", 33, 0.5], ["Fischsauce (1 TL, 10 ml)", 4, 0.5], ["Miso-Paste (1 EL, 15 g)", 30, 1.8], ["Gemüsebrühe (Pulver) (1 TL, 5 g)", 10, 0.4], ["Tomatenketchup zuckerreduziert (1 EL, 15 g)", 9, 0.2], ["Hollandaise (50 ml)", 150, 0.8], ["Bratensoße (100 ml)", 50, 1], ["Pesto rosso (1 EL, 15 g)", 57, 0.7], ["Tomatensauce Basilikum (Glas) (125 g)", 75, 2], ["Kokosmilch (100 ml) (100 ml)", 180, 1.6], ["Pflanzliche Kochsahne (50 ml)", 75, 0.4], ["Kochsahne 15 % (50 ml)", 80, 1.5], ["Ahornsirup (1 TL, 10 ml)", 26, 0], ["Agavendicksaft (1 TL, 10 ml)", 31, 0], ["Zucker (1 TL, 5 g)", 20, 0], ["Marmelade (1 EL, 20 g)", 50, 0.1], ["Nutella (1 EL, 15 g)", 81, 0.9], ["Hummus Paprika (50 g)", 140, 3], ["Baba Ganoush (50 g)", 75, 1.2], ["Kräuterbutter (10 g)", 70, 0.1]] },
  { id: 'top', t: 'Obst & Toppings', items: [['Banane', 100, 1], ['Apfel', 80, 0], ['Beeren (100 g)', 45, 1], ['Chiasamen (10 g)', 50, 2], ['Leinsamen (10 g)', 55, 2], ['Erdnussbutter (15 g)', 90, 4], ['Honig (1 TL)', 22, 0], ['Backkakao (5 g)', 18, 1], ['Rosinen (20 g)', 60, 0], ['Kokosraspeln (10 g)', 65, 1], ['Kürbiskerne (20 g)', 115, 6], ['Sesam (10 g)', 60, 2], ['Granola (40 g)', 180, 4], ['Dunkle Schokolade (20 g)', 110, 2]] },
  { id: 'obst', t: 'Obst', items: [["Birne (1 Stück, 170 g)", 94, 0.7], ["Orange (1 Stück, 180 g)", 85, 1.8], ["Mandarine (1 Stück, 80 g)", 40, 0.6], ["Clementine (1 Stück, 70 g)", 33, 0.6], ["Grapefruit (1 Stück, 250 g)", 100, 1.8], ["Zitrone (Saft) (40 ml)", 9, 0.2], ["Limette (Saft) (30 ml)", 8, 0.1], ["Kiwi (1 Stück, 75 g)", 44, 0.8], ["Mango (200 g)", 120, 1.6], ["Ananas (150 g)", 75, 0.8], ["Papaya (150 g)", 64, 0.8], ["Melone (Honig) (200 g)", 72, 1], ["Wassermelone (300 g)", 90, 1.8], ["Weintrauben (125 g)", 86, 0.9], ["Kirschen (150 g)", 94, 1.5], ["Erdbeeren (150 g)", 48, 1.1], ["Himbeeren (125 g)", 54, 1.6], ["Heidelbeeren (125 g)", 52, 0.8], ["Brombeeren (125 g)", 54, 1.5], ["Johannisbeeren (100 g)", 44, 1.1], ["Stachelbeeren (100 g)", 44, 0.8], ["Beerenmischung TK (150 g)", 68, 1.5], ["Pfirsich (1 Stück, 150 g)", 62, 1.2], ["Nektarine (1 Stück, 150 g)", 66, 1.5], ["Aprikose (1 Stück, 50 g)", 22, 0.5], ["Pflaumen (150 g)", 70, 0.9], ["Zwetschgen (150 g)", 75, 0.9], ["Granatapfelkerne (75 g)", 56, 1.3], ["Feigen frisch (2 Stück, 100 g)", 63, 1.3], ["Datteln getrocknet (3 Stück, 30 g)", 85, 0.8], ["Feigen getrocknet (30 g)", 75, 1], ["Aprikosen getrocknet (30 g)", 72, 1], ["Pflaumen getrocknet (30 g)", 69, 0.7], ["Cranberrys getrocknet (20 g)", 66, 0], ["Apfelchips (20 g)", 68, 0.3], ["Mangostreifen getrocknet (30 g)", 96, 0.6], ["Physalis (50 g)", 26, 0.9], ["Litschis (100 g)", 66, 0.8], ["Passionsfrucht (1 Stück, 40 g)", 39, 0.9], ["Kaki (1 Stück, 200 g)", 140, 1.2], ["Banane klein (1 Stück, 80 g)", 74, 0.9], ["Apfel groß (1 Stück, 200 g)", 108, 0.6], ["Rhabarber (150 g)", 21, 0.9], ["Apfelmus ungesüßt (100 g)", 60, 0.3], ["Pfirsiche in Saft (Dose) (120 g)", 60, 0.6], ["Ananas in Saft (Dose) (120 g)", 66, 0.5], ["Kokosnuss frisch (30 g)", 106, 1], ["Sauerkirschen (Glas) (100 g)", 60, 0.7], ["Quitte (150 g)", 86, 0.6], ["Holunderbeeren (50 g)", 36, 0.3]] },
  { id: 'milk', t: 'Milch & Käse', items: [["Vollmilch 3,5 % (250 ml)", 160, 8], ["Laktosefreie Milch 1,5 % (250 ml)", 118, 8], ["Buttermilch (250 ml)", 92, 9], ["Kefir (250 ml)", 152, 8], ["Naturjoghurt 3,5 % (150 g)", 96, 6], ["Sojajoghurt natur (150 g)", 72, 6], ["Skyr Vanille (150 g)", 120, 14], ["Proteinpudding (1 Becher, 200 g)", 150, 20], ["Quark 20 % (250 g)", 272, 30], ["Quark 40 % (250 g)", 362, 28], ["Kräuterquark (100 g)", 120, 9], ["Frischkäse natur (30 g)", 75, 1.6], ["Frischkäse light (30 g)", 45, 2.4], ["Körniger Frischkäse light (200 g)", 140, 24], ["Ricotta (100 g)", 150, 9], ["Mascarpone (30 g)", 126, 1.4], ["Emmentaler (1 Scheibe, 30 g)", 114, 8], ["Bergkäse (30 g)", 120, 8], ["Edamer (1 Scheibe, 30 g)", 99, 8], ["Tilsiter (30 g)", 108, 8], ["Butterkäse (30 g)", 102, 6], ["Cheddar (30 g)", 120, 8], ["Camembert (40 g)", 116, 8], ["Brie (40 g)", 132, 8], ["Harzer Käse (100 g)", 115, 29], ["Mozzarella di Bufala (125 g)", 325, 21], ["Burrata (125 g)", 375, 16], ["Hirtenkäse (50 g)", 130, 8], ["Grana Padano (20 g)", 78, 7], ["Pecorino (20 g)", 78, 5], ["Ziegenkäse Rolle (40 g)", 120, 7], ["Raclettekäse (100 g)", 350, 23], ["Scheibletten-Käse (1 Scheibe, 20 g)", 56, 2.8], ["Hüttenkäse light (200 g)", 140, 25], ["Joghurt 0,1 % (150 g)", 56, 6], ["Ayran (250 ml)", 88, 4], ["Milchreis (Fertig) (1 Becher, 200 g)", 220, 6], ["Pudding Vanille (1 Becher, 125 g)", 131, 4], ["Sprühsahne (20 g)", 52, 0.4], ["Kaffeesahne 10 % (20 ml)", 24, 0.6], ["Ghee (10 g)", 90, 0], ["Margarine (10 g)", 72, 0], ["Kondensmilch 7,5 % (20 ml)", 26, 1.3], ["Halbfettbutter (10 g)", 36, 0.1]] },
  { id: 'nuss', t: 'Nüsse & Samen', items: [["Mandeln (30 g)", 180, 6], ["Walnüsse (30 g)", 198, 4], ["Haselnüsse (30 g)", 192, 4], ["Cashews (30 g)", 171, 5], ["Erdnüsse geröstet (30 g)", 177, 8], ["Pistazien (30 g)", 174, 6], ["Paranüsse (20 g)", 134, 2.8], ["Macadamia (20 g)", 144, 1.6], ["Pekannüsse (20 g)", 140, 1.8], ["Pinienkerne (15 g)", 100, 2.1], ["Sonnenblumenkerne (20 g)", 118, 4], ["Studentenfutter (30 g)", 144, 4], ["Nussmix ungesalzen (30 g)", 186, 5], ["Mandelmus (15 g)", 93, 4], ["Cashewmus (15 g)", 90, 2.9], ["Haselnussmus (15 g)", 98, 2.2], ["Erdnussbutter crunchy (15 g)", 90, 4], ["Gemahlene Mandeln (20 g)", 120, 4], ["Mandelblättchen (10 g)", 60, 2.1], ["Kokosmus (15 g)", 104, 1.1], ["Flohsamenschalen (10 g)", 20, 0.2], ["Leinsamen geschrotet (15 g)", 78, 3], ["Chiasamen-Pudding (Fertig) (120 g)", 132, 4], ["Erdnussmehl entölt (20 g)", 78, 10], ["Sesam geröstet (10 g)", 60, 1.8]] },
  { id: 'herb', t: 'Kräuter & Gewürze', items: [["Petersilie (10 g)", 5, 0.4], ["Schnittlauch (10 g)", 3, 0.3], ["Basilikum (10 g)", 4, 0.3], ["Koriander (10 g)", 2, 0.2], ["Dill (10 g)", 4, 0.3], ["Minze (10 g)", 5, 0.4], ["Rosmarin (2 g)", 3, 0.1], ["Thymian (2 g)", 2, 0.1], ["Oregano getrocknet (2 g)", 5, 0.2], ["Paprikapulver (1 TL, 3 g)", 9, 0.4], ["Currypulver (1 TL, 3 g)", 10, 0.4], ["Kreuzkümmel (1 TL, 3 g)", 11, 0.5], ["Kurkuma (1 TL, 3 g)", 10, 0.3], ["Zimt (1 TL, 3 g)", 8, 0.1], ["Hefeflocken (2 EL, 10 g)", 34, 5], ["Pfeffer & Salz (2 g)", 0, 0], ["Chiliflocken (1 g)", 3, 0.1], ["Knoblauchpulver (2 g)", 7, 0.3], ["Italienische Kräuter TK (10 g)", 4, 0.3], ["Garam Masala (1 TL, 3 g)", 11, 0.4], ["Vanille / Vanillezucker (1 TL, 4 g)", 16, 0], ["Zitronenschale (3 g)", 1, 0]] },
  { id: 'drink', t: 'Getränke', items: [["Kaffee schwarz (1 Tasse, 200 ml)", 4, 0.4], ["Espresso (30 ml)", 1, 0], ["Cappuccino mit Vollmilch (200 ml)", 80, 4], ["Latte mit Oatly (300 ml)", 105, 2.4], ["Cappuccino mit Oatly (200 ml)", 60, 1.2], ["Tee ungesüßt (250 ml)", 2, 0], ["Kakao mit Milch 1,5 % (250 ml)", 175, 8], ["Orangensaft (200 ml)", 90, 1.4], ["Apfelsaft (200 ml)", 92, 0.2], ["Apfelschorle (330 ml)", 79, 0.3], ["Multivitaminsaft (200 ml)", 100, 0.6], ["Smoothie (250 ml)", 138, 1.5], ["Cola (1 Dose, 330 ml)", 139, 0], ["Cola Zero (1 Dose, 330 ml)", 0, 0], ["Limonade (330 ml)", 132, 0], ["Eistee (330 ml)", 99, 0], ["Energydrink (1 Dose, 250 ml)", 112, 0], ["Energydrink zuckerfrei (1 Dose, 250 ml)", 8, 0], ["Bier (500 ml)", 215, 2.5], ["Alkoholfreies Bier (500 ml)", 130, 2], ["Radler (500 ml)", 190, 1.5], ["Weißwein (150 ml)", 105, 0.1], ["Rotwein (150 ml)", 112, 0.1], ["Sekt (100 ml)", 85, 0.2], ["Aperol Spritz (200 ml)", 140, 0], ["Gin Tonic (250 ml)", 175, 0], ["Proteinshake mit Wasser (30 g Whey) (330 ml)", 116, 23], ["Proteindrink (Fertig) (1 Flasche, 330 ml)", 165, 25], ["Sojadrink ungesüßt (250 ml)", 82, 8], ["Haferdrink Barista (250 ml)", 145, 2.5], ["Kokoswasser (330 ml)", 59, 0.7], ["Kombucha (330 ml)", 50, 0], ["Mineralwasser (500 ml)", 0, 0]] },
  { id: 'snack', t: 'Snacks & Süßes', items: [["Vollmilchschokolade (25 g)", 135, 1.8], ["Zartbitter 85 % (20 g)", 118, 2], ["Schokoriegel (1 Stück, 50 g)", 240, 2.5], ["Gummibärchen (25 g)", 85, 1.8], ["Kekse (Butterkeks) (3 Stück, 25 g)", 110, 1.9], ["Schokokekse (2 Stück, 30 g)", 147, 1.8], ["Müsliriegel (1 Stück, 25 g)", 100, 1.5], ["Reiswaffel mit Schokolade (1 Stück, 17 g)", 82, 1.2], ["Chips (30 g)", 160, 1.8], ["Erdnussflips (30 g)", 156, 4], ["Salzstangen (30 g)", 114, 3], ["Popcorn gesalzen (30 g)", 144, 2.7], ["Tortilla-Chips (30 g)", 147, 2.1], ["Speiseeis (Kugel) (1 Kugel, 50 g)", 100, 1.8], ["Magnum-Eis (1 Stück, 80 g)", 240, 3], ["Proteineis (100 g)", 130, 8], ["Käsekuchen (1 Stück, 120 g)", 276, 8], ["Apfelkuchen (1 Stück, 120 g)", 288, 4], ["Rührkuchen (1 Stück, 80 g)", 320, 4], ["Berliner / Krapfen (1 Stück, 70 g)", 252, 4], ["Zimtschnecke (1 Stück, 90 g)", 342, 6], ["Brownie (1 Stück, 60 g)", 264, 3], ["Muffin (1 Stück, 90 g)", 360, 5], ["Lebkuchen (1 Stück, 40 g)", 152, 2.2], ["Spekulatius (3 Stück, 20 g)", 94, 1.2], ["Dominosteine (3 Stück, 30 g)", 120, 1.2], ["Stollen (1 Scheibe, 60 g)", 240, 4], ["Plätzchen (3 Stück, 30 g)", 144, 1.6], ["Marzipan (20 g)", 94, 1.6], ["Fruchtgummi vegan (25 g)", 82, 0.1], ["Waffel (1 Stück, 60 g)", 198, 4], ["Pfannkuchen (1 Stück, 120 g)", 240, 8], ["Kaiserschmarrn (250 g)", 525, 18], ["Grießbrei (250 g)", 250, 10], ["Proteinchips (30 g)", 120, 12], ["Protein-Cookie (1 Stück, 75 g)", 285, 16], ["Edamame gesalzen (Snack) (100 g)", 120, 11], ["Laugenstange mit Butter (100 g)", 330, 8], ["Brezel mit Butter (100 g)", 320, 8]] },
  { id: 'fert', t: 'Fertig & Tiefkühl', items: [["Tiefkühlpizza Margherita (1 Stück, 350 g)", 805, 33], ["Steinofenpizza Salami (1 Stück, 350 g)", 910, 38], ["Proteinpizza (1 Stück, 330 g)", 627, 53], ["Flammkuchen TK (1 Stück, 260 g)", 624, 18], ["Lasagne TK (1 Packung, 400 g)", 560, 28], ["Gemüse-Lasagne TK (1 Packung, 400 g)", 480, 20], ["Frühlingsrollen TK (4 Stück, 100 g)", 220, 5], ["Gyoza TK (150 g)", 285, 10], ["Fertig-Curry (Glas) mit Reis (400 g)", 480, 14], ["Tütensuppe Asia-Nudeln (1 Packung, 70 g)", 315, 6], ["Linseneintopf (Dose) (400 g)", 340, 20], ["Erbseneintopf (Dose) (400 g)", 320, 20], ["Chili con Carne (Dose) (400 g)", 400, 28], ["Ravioli (Dose) (400 g)", 340, 12], ["Tomatensuppe (300 ml)", 150, 4], ["Kürbissuppe (300 ml)", 165, 3], ["Rahmgemüse TK (250 g)", 175, 6], ["Backcamembert (1 Stück, 75 g)", 210, 11], ["Kroketten (150 g)", 270, 4], ["Kartoffelwedges (150 g)", 225, 4], ["Rahmspinat mit Ei (250 g)", 188, 12], ["Wrap belegt (Bäcker) (1 Stück, 200 g)", 440, 18], ["Belegtes Brötchen Käse (1 Stück, 150 g)", 405, 18], ["Sandwich Thunfisch (1 Stück, 180 g)", 414, 20], ["Sushi (8 Stück Maki) (200 g)", 300, 9], ["Onigiri (1 Stück, 110 g)", 187, 4], ["Salat-Bowl Fertig (300 g)", 360, 15], ["Overnight Oats Fertig (250 g)", 350, 14], ["Protein-Overnight-Oats (250 g)", 350, 25], ["Fertig-Porridge Becher (1 Becher, 70 g)", 259, 8]] }
];

/* Eiweißreiche Abendessen, überwiegend vegetarisch, 1 Portion. Für zwei kochen = Mengen verdoppeln. */
FIT.RECIPES = [
  { id: 'r_linsbolo', n: 'Linsen-Bolognese mit Vollkornnudeln', k: 690, p: 37, min: 30, tag: 'veg',
    ing: ['80 g Vollkornnudeln', '60 g rote Linsen (trocken)', '200 g passierte Tomaten', '½ Zwiebel, 1 Karotte, Knoblauch', '20 g Parmesan'],
    steps: 'Zwiebel und Karotte fein würfeln und anbraten, Linsen und Tomaten dazu, 15 Min. köcheln, mit Oregano würzen. Mit den Nudeln und Parmesan servieren.' },
  { id: 'r_chili', n: 'Chili sin Carne mit Soja-Hack und Reis', k: 635, p: 44, min: 30, tag: 'veg',
    ing: ['50 g Soja-Granulat (trocken)', '½ Dose Kidneybohnen', '½ Dose Tomaten, Mais, Paprika', '60 g Reis', '2 EL Skyr als Topping'],
    steps: 'Soja-Granulat in Brühe einweichen und kräftig anbraten. Gemüse, Bohnen, Tomaten und Gewürze (Kreuzkümmel, Paprika, Chili) dazu, 15 Min. köcheln. Mit Reis und Skyr servieren.' },
  { id: 'r_tofu', n: 'Knuspriger Tofu mit Gemüse und Reis', k: 610, p: 36, min: 25, tag: 'veg',
    ing: ['200 g Naturtofu', '60 g Reis', 'Brokkoli, Paprika, Frühlingszwiebeln', 'Sojasauce, Ingwer, 1 TL Sesamöl'],
    steps: 'Tofu ausdrücken, würfeln, in Speisestärke wenden und knusprig braten. Gemüse kurz mitbraten, mit Sojasauce und Ingwer ablöschen, mit Reis servieren.' },
  { id: 'r_halloumi', n: 'Ofengemüse mit Halloumi und Kichererbsen', k: 850, p: 45, min: 35, tag: 'veg',
    ing: ['100 g Halloumi', '½ Dose Kichererbsen', 'Süßkartoffel, Zucchini, Paprika, rote Zwiebel', '1 EL Olivenöl', 'Joghurt-Dip (100 g Skyr)'],
    steps: 'Gemüse und Kichererbsen mit Öl und Gewürzen 25 Min. bei 200 °C backen, Halloumi-Scheiben die letzten 10 Min. dazu. Mit Skyr-Dip essen.' },
  { id: 'r_shak', n: 'Shakshuka mit Feta und Sauerteigbrot', k: 560, p: 33, min: 25, tag: 'veg',
    ing: ['3 Eier', '½ Dose Tomaten, 1 Paprika, ½ Zwiebel', '30 g Feta', '1 Scheibe Sauerteigbrot'],
    steps: 'Paprika und Zwiebel weich braten, Tomaten und Kreuzkümmel dazu, Mulden formen und Eier hineinschlagen. Zugedeckt stocken lassen, Feta drüber, Brot zum Dippen.' },
  { id: 'r_lachs', n: 'Lachs mit Ofenkartoffeln und Brokkoli', k: 650, p: 48, min: 35, tag: 'fisch',
    ing: ['150 g Lachsfilet', '250 g Kartoffeln', '200 g Brokkoli', 'Zitrone, Dill, 100 g Kräuterquark'],
    steps: 'Kartoffelspalten 30 Min. bei 200 °C backen. Lachs die letzten 12–15 Min. dazulegen, Brokkoli dämpfen. Mit Zitrone und Kräuterquark servieren.' },
  { id: 'r_kabeljau', n: 'Kabeljau auf Linsen-Gemüse', k: 490, p: 44, min: 30, tag: 'fisch',
    ing: ['150 g Kabeljau', '60 g grüne oder Beluga-Linsen (trocken)', 'Karotte, Lauch', 'Senf, Zitrone'],
    steps: 'Linsen im Reiskocher garen (1 Teil Linsen : 2,5 Teile Wasser, Salz erst danach) oder 20 Min. im Topf, Gemüse anschwitzen, mit Senf und Zitrone abschmecken. Fisch in der Pfanne 3–4 Min. je Seite braten und auf die Linsen legen.' },
  { id: 'r_curry', n: 'Kichererbsen-Spinat-Curry mit Edamame', k: 640, p: 31, min: 25, tag: 'veg',
    ing: ['½ Dose Kichererbsen', '100 g Edamame', '100 g Spinat', '100 ml leichte Kokosmilch', 'Currypaste, 60 g Reis'],
    steps: 'Currypaste anrösten, Kokosmilch, Kichererbsen und Edamame 10 Min. köcheln, Spinat unterheben. Mit Reis servieren.' },
  { id: 'r_wrap', n: 'Bohnen-Wraps mit Hüttenkäse', k: 660, p: 34, min: 15, tag: 'veg',
    ing: ['2 Vollkorn-Wraps', '½ Dose schwarze Bohnen', '100 g Hüttenkäse', 'Salat, Tomate, Mais, Salsa'],
    steps: 'Bohnen mit Gewürzen kurz erhitzen und grob zerdrücken. Wraps mit Bohnen, Hüttenkäse und Gemüse füllen und einrollen.' },
  { id: 'r_kartoffel', n: 'Ofenkartoffel mit Kräuterquark und Salat', k: 560, p: 39, min: 45, tag: 'veg',
    ing: ['350 g Kartoffeln', '250 g Magerquark mit Kräutern', '1 EL Leinöl', 'großer Salat'],
    steps: 'Kartoffeln halbieren, 40 Min. bei 200 °C backen. Quark mit Kräutern, Salz und Leinöl verrühren. Mit Salat essen.' },
  { id: 'r_gnocchi', n: 'Gnocchi-Pfanne mit Spinat, Erbsen und Mozzarella', k: 700, p: 42, min: 20, tag: 'veg',
    ing: ['250 g Gnocchi', '100 g Erbsen', '100 g Spinat', '125 g Mozzarella light', 'Kirschtomaten'],
    steps: 'Gnocchi in der Pfanne anbraten, Erbsen und Tomaten dazu, Spinat zusammenfallen lassen. Mozzarella zupfen und kurz schmelzen lassen.' },
  { id: 'r_pizza', n: 'Sauerteig-Pizza selbst gemacht', k: 760, p: 38, min: 30, tag: 'veg',
    ing: ['2 dicke Scheiben Sauerteigbrot oder Pizzateig', '125 g Mozzarella', '100 g Hüttenkäse', 'Tomatensauce, Gemüse, Rucola'],
    steps: 'Brot oder Teig mit Tomatensauce bestreichen, Gemüse, Hüttenkäse und Mozzarella drauf, 10–12 Min. bei 230 °C backen. Mit Rucola belegen.' },
  { id: 'r_asia', n: 'Asia-Nudeln mit Edamame und Ei', k: 650, p: 35, min: 20, tag: 'veg',
    ing: ['80 g Udon- oder Vollkornnudeln', '100 g Edamame', '2 Eier', 'Pak Choi, Karotte', 'Sojasauce, Erdnussmus (1 TL)'],
    steps: 'Nudeln kochen. Gemüse und Edamame anbraten, Eier als Rührei dazu, Nudeln und Sauce aus Sojasauce und Erdnussmus unterschwenken.' },
  { id: 'r_omelett', n: 'Gemüse-Omelett mit Feta und Brot', k: 600, p: 43, min: 15, tag: 'veg',
    ing: ['3 Eier + 100 g Hüttenkäse', 'Paprika, Spinat, Pilze', '30 g Feta', '1 Scheibe Sauerteigbrot'],
    steps: 'Gemüse anbraten, verquirlte Eier mit Hüttenkäse drübergießen, bei mittlerer Hitze stocken lassen, Feta drüber, zusammenklappen.' },
  { id: 'r_suppe', n: 'Kartoffel-Suppe mit roten Linsen', k: 630, p: 36, min: 30, tag: 'veg',
    ing: ['250 g Kartoffeln', '60 g rote Linsen (trocken)', '½ Zwiebel, 1 Stange Lauch', 'Gemüsebrühe', '100 g Skyr statt Schmand (oder 1 EL Schmand)', 'dazu 1 Scheibe Sauerteigbrot'],
    steps: 'Deine Suppe, leicht umgebaut: Zwiebel und Lauch anschwitzen, Kartoffelwürfel und Linsen mit Brühe 20 Min. köcheln, grob pürieren. Skyr erst am Ende unterrühren (nicht mehr kochen). Mit Skyr statt Schmand: +10 g Eiweiß, weniger Fett.' },
  { id: 'r_salat', n: 'Bohnen-Feta-Salat mit Sauerteigbrot', k: 630, p: 31, min: 10, tag: 'veg',
    ing: ['1 Dose weiße Bohnen', '50 g Feta', 'Gurke, Tomate, rote Zwiebel, Petersilie', 'Zitrone, 1 EL Olivenöl', '1 Scheibe Sauerteigbrot'],
    steps: 'Alles klein schneiden, mit Bohnen, Feta, Zitrone und Öl mischen. Dazu Brot.' }
];

/* Wenn die Lust auf Süßes kommt: Optionen statt Verbot. */
FIT.CRAVING = [
  { t: 'Iso Clear trinken', s: 'Süß, kalt, 21 g Eiweiß. Oft ist die Lust danach weg.', food: 'iso' },
  { t: 'Skyr mit Kakao, Zimt und Banane', s: '1 TL Backkakao, Zimt und eine zerdrückte halbe Banane in den Skyr: schmeckt wie Mousse, ohne Süßstoff.', food: 'skyr' },
  { t: 'Apfel mit Zimt', s: 'Warm aus der Pfanne oder roh. Zimt dämpft den Blutzuckeranstieg.', food: 'apfel' },
  { t: '2–3 Rippen bewusst essen', s: 'Am besten direkt nach einer Mahlzeit statt allein zwischendurch: so gibt es keinen Zucker-Absturz mit Schwitzen und Unruhe danach. Zählt ins Genuss-Budget, und das ist okay.', food: 'schoki2' },
  { t: '10 Minuten abwarten', s: 'Starte den Timer, trink ein Glas Wasser. Ist die Lust danach noch da, gönn dir etwas.', timer: 600 }
];

/* Nahrungsergänzung, nach Einnahmezeit sortiert. opt = nicht täglich nötig (zählt nicht in den Tagesring). */
FIT.SUPP_TIMES = [['frueh', 'Zum Frühstück (mit etwas Fett)', '🌅'], ['abend', 'Zum Abendessen', '🍽️'], ['schlaf', 'Vor dem Schlafen', '🌙']];
FIT.SUPPS = [
  { id: 'crea', n: 'Kreatin', dose: '7 g', at: 'frueh',
    why: 'Die Uhrzeit ist egal, wichtig ist „jeden Tag“, auch an Ruhetagen. Morgens ins Müsli oder in den Shake ist am leichtesten zu merken. Viel Wasser dazu. 3–5 g reichen laut Studien auch; 7 g lagern etwas mehr Wasser ein.' },
  { id: 'd3', n: 'Vitamin D3/K2', dose: '1.000 IE', at: 'frueh', week: 5, season: [10, 3],
    why: 'Vitamin D wird im Körper gespeichert, deshalb zählt die Wochenmenge, nicht der einzelne Tag. Von Oktober bis März sind 5 von 7 Tagen à 1.000 IE ein guter Rhythmus (≈ 700 IE pro Tag, nah an der Empfehlung von 800 IE ohne Sonne). Hast du die 5 geschafft, verschwindet es für den Rest der Woche. Im Sommer reicht meist die Sonne, dann ist es freiwillig. Morgens mit etwas Fett.' },
  { id: 'omega', n: 'Omega-3 vegan (Algenöl)', dose: '2 Kapseln · ~1 g EPA + DHA', at: 'abend',
    why: '2 Kapseln sind die Tagesdosis des Herstellers und treffen die 1–2 g EPA+DHA aus deinem Gemini-Chat. Beide zusammen zur fetthaltigsten Mahlzeit, bei dir meist das Abendessen. Wenn du davon aufstoßen musst, eine zum Frühstück und eine abends.' },
  { id: 'ashwa', n: 'Ashwagandha (KSM-66)', dose: '1 Kapsel', at: 'frueh', cycle: [56, 21], cyc: 'ashwa',
    why: '1 Kapsel zum Frühstück. Ashwagandha macht nicht wach, morgens ist also gut. In Zyklen nehmen (8 Wochen an, 3 Wochen Pause), nicht regelmäßig mit Alkohol kombinieren. Nimmst du Medikamente, kurz mit Arzt oder Apotheke abklären.' },
  { id: 'b12', n: 'Vitamin B12 + Folat', dose: '1 Tablette · 500 µg B12 + 200 µg Folat',  at: 'frueh',
    why: '1 Tablette am Morgen zum Frühstück. B12 ist wasserlöslich, die genaue Uhrzeit ist zweitrangig, wichtig ist „jeden Tag“. Morgens passt gut, weil B-Vitamine bei manchen leicht anregen und es mit den anderen Morgen-Kapseln leicht zu merken ist. Bei überwiegend vegetarischer Ernährung ist B12 sinnvoll; 500 µg täglich reichen, weil der Körper aus hohen Dosen nur einen Teil aufnimmt. Die Dose (180 Tabletten) reicht 6 Monate. Bei Blutwerten ab und zu B12 mitbestimmen lassen.' },
  { id: 'mag1', n: 'Magnesium-Bisglycinat', dose: '1 Kapsel (75 mg)', at: 'frueh',
    why: 'Aufgeteilt auf morgens und abends ist gut verträglich und hält den Spiegel gleichmäßiger. Bisglycinat macht tagsüber nicht müde. Merkst du morgens eher Unruhe oder Druck im Kopf, nimm beide Kapseln abends.' },
  { id: 'mag', n: 'Magnesium-Bisglycinat', dose: '1 Kapsel (75 mg)', at: 'schlaf',
    why: '30–60 Min. vor dem Schlafen. In deinem Gemini-Chat wurden 200–300 mg am Tag als sinnvoll genannt; mit 2 Kapseln liegst du bei 150 mg. An Tagen mit viel Stress, Schwitzen oder hartem Training ist abends eine Kapsel mehr möglich.' }
];

/* Schlaf: Bausteine aus der kognitiven Verhaltenstherapie bei Schlafstörungen (KVT-I), für den Alltag vereinfacht. */
FIT.SLEEP = {
  caffeineCutoff: 12,
  evening: [
    { id: 'park', t: 'Gedanken parken', s: 'Früh am Abend, nicht im Bett: 10 Minuten aufschreiben, was im Kopf kreist, und zu jedem Punkt einen nächsten kleinen Schritt oder „heute nicht lösbar“. Danach ist das Thema für heute erledigt.', from: 17 },
    { id: 'dim', t: 'Runterfahren', s: 'Etwa 1 Stunde vor dem Schlafen: Licht dimmen, Arbeit und Nachrichten weg, etwas Ruhiges (lesen, duschen, Musik). Kein Pflichtprogramm, nur ein Signal an den Körper.', from: 20 },
    { id: 'tired', t: 'Erst ins Bett, wenn du müde bist', s: 'Müde heißt: Augen werden schwer, Kopf nickt weg. Nicht ins Bett, nur weil es „Zeit ist“. Das Bett ist zum Schlafen da, nicht zum Wachliegen.', from: 20 }
  ],
  facts: [
    'Eine schlechte Nacht ist unangenehm, aber nicht gefährlich. Der Körper holt fehlenden Tiefschlaf in der nächsten Nacht von selbst nach.',
    'Fast alle schätzen nachts ihre Wachzeit deutlich länger ein, als sie war. Du hast vermutlich mehr geschlafen, als es sich anfühlt.',
    'Auch ruhiges Liegen mit geschlossenen Augen erholt. Du musst nicht schlafen, damit die Nacht etwas bringt.',
    'Schlaf lässt sich nicht erzwingen. Je mehr man es versucht, desto wacher wird man. Der Trick ist, es nicht mehr zu versuchen.',
    'Der morgige Tag wird auch nach einer kurzen Nacht machbar. Das hast du bestimmt schon öfter erlebt.'
  ]
};

/* Technik: Animation (Bewegungsmuster aus anim.js) + Ausführung + typische Fehler.
   Schlüssel = Übungs-ID; Home-Varianten mit Präfix h_. */
FIT.TECH = {
  bank: { anim: 'bench', how: ['Auf der Bank: Schulterblätter zusammen und nach unten ziehen, Füße fest am Boden, Po bleibt auf der Bank.', 'Stange kontrolliert zur unteren Brust senken, Unterarme dabei senkrecht.', 'Kraftvoll hochdrücken, leicht Richtung Gesicht, oben nicht ganz durchstrecken.'], err: ['Ellbogen 90° zur Seite abspreizen (besser 45–70°, schont die Schulter)', 'Stange auf der Brust abfedern lassen'] },
  schraeg: { anim: 'incline', how: ['Bank auf ca. 30°, Kurzhanteln über der oberen Brust.', 'Ellbogen leicht unter Schulterhöhe ablassen, bis du eine Dehnung in der Brust spürst.', 'Im leichten Bogen hochdrücken, oben nicht zusammenklacken.'], err: ['Bank zu steil (dann arbeitet vor allem die Schulter)', 'Hohlkreuz und Po hebt ab'] },
  arnold: { anim: 'ohp', how: ['Aufrecht sitzen, Hanteln vor der Brust, Handflächen zu dir.', 'Beim Hochdrücken die Hände nach außen drehen, oben zeigen die Handflächen nach vorn.', 'Auf dem gleichen Weg langsam zurück.'], err: ['Ins Hohlkreuz fallen, Bauch fest lassen', 'Mit Schwung aus den Beinen'] },
  seiten: { anim: 'lateral', how: ['Arme leicht gebeugt, Oberkörper minimal nach vorn.', 'Ellbogen führen die Bewegung, seitlich bis Schulterhöhe heben.', '3 Sekunden ablassen, unten nicht ablegen.'], err: ['Schwung holen', 'Schultern zu den Ohren ziehen'] },
  crunch: { anim: 'crunch', how: ['Füße einhaken, Hände an die Schläfen oder vor der Brust kreuzen.', 'Wirbel für Wirbel einrollen, Bauch fest, ausatmen.', 'Langsam zurückrollen, nicht ganz ablegen.'], err: ['Am Nacken ziehen', 'Mit Schwung aus dem Hüftbeuger hochreißen'] },
  beinheb: { anim: 'legraise', how: ['Rücken fest ans Polster, Unterarme auf die Polster.', 'Knie Richtung Brust ziehen und das Becken am Ende leicht einrollen.', 'Langsam absenken, ohne zu pendeln.'], err: ['Beine fallen lassen und Schwung holen', 'Hohlkreuz am Polster'] },
  pushdown: { anim: 'pushdown', how: ['Aufrecht, Oberkörper leicht vorgelehnt, Ellbogen fest an der Seite.', 'Seil nach unten drücken, unten die Enden nach außen ziehen.', 'Langsam zurück, Ellbogen bleiben dabei an Ort und Stelle.'], err: ['Ellbogen wandern nach vorn', 'Oberkörper wippt mit'] },
  latengP: { anim: 'latpull', how: ['Untergriff schulterbreit, Knie fest unter dem Polster.', 'Brust raus, Stange zur oberen Brust ziehen, Ellbogen nach unten und hinten.', 'Oben ganz lang werden lassen, bis du den Rücken gedehnt spürst.'], err: ['Weit nach hinten lehnen und reißen', 'Nur mit den Armen ziehen'] },
  latengL: { anim: 'latpull', how: ['Untergriff schulterbreit, Knie fest unter dem Polster.', 'Brust raus, Stange zur oberen Brust ziehen, Ellbogen nach unten und hinten.', 'Oben ganz lang werden lassen, bis du den Rücken gedehnt spürst.'], err: ['Weit nach hinten lehnen und reißen', 'Nur mit den Armen ziehen'] },
  klimm: { anim: 'pullup', how: ['Aus dem ruhigen Hang zuerst die Schulterblätter nach unten ziehen.', 'Brust zur Stange ziehen, bis das Kinn darüber ist.', 'Kontrolliert ganz nach unten, jede Wiederholung aus dem vollen Hang.'], err: ['Schwung aus den Beinen (Kipping)', 'Halbe Wiederholungen'] },
  dips: { anim: 'dips', how: ['Im Stütz Schultern weg von den Ohren, Oberkörper leicht nach vorn.', 'Absenken, bis die Oberarme etwa waagerecht sind.', 'Hochdrücken, oben nicht durchknallen.'], err: ['Zu tief mit nach vorn rollenden Schultern', 'Schultern hochziehen'] },
  latbreit: { anim: 'latpull', how: ['Breiter Obergriff, leicht zurücklehnen, Brust raus.', 'Stange vor dem Kopf zur oberen Brust ziehen, Ellbogen nach unten.', 'Oben ganz strecken und die Dehnung im Rücken spüren.'], err: ['Stange in den Nacken ziehen', 'Mit dem Oberkörper reißen'] },
  rudern: { anim: 'row', how: ['Aufrecht sitzen, Knie leicht gebeugt, Brust raus.', 'Griff zum Bauch ziehen und die Schulterblätter zusammenführen.', 'Langsam nach vorn, die Schultern dürfen dabei mitgehen.'], err: ['Mit dem Oberkörper vor und zurück schwingen', 'Rundrücken'] },
  face: { anim: 'facepull', how: ['Seil auf Gesichtshöhe, Daumen zeigen nach hinten.', 'Zur Stirn ziehen und dabei die Hände nach außen auseinander ziehen, Ellbogen hoch.', 'Kurz halten, langsam zurück.'], err: ['Zu schwer, dann wird es eine Ruderbewegung', 'Ellbogen sacken nach unten'] },
  latmasch: { anim: 'latpull', how: ['Sitz so einstellen, dass die Griffe gerade erreichbar sind.', 'Griffe nach unten zur Brust ziehen, Ellbogen Richtung Hüfte.', 'Oben lang werden lassen.'], err: ['Schultern zu den Ohren', 'Halbe Bewegung'] },
  kreuz: { anim: 'cross', how: ['Kabel oben, ein kleiner Schritt nach vorn, Arme leicht gebeugt.', 'Im Bogen vor dem Körper nach unten zusammenführen, Brust anspannen.', 'Langsam zurück bis in eine angenehme Dehnung.'], err: ['Arme beugen und drücken statt Bogen', 'Zu weit nach hinten in die Schulter'] },
  goblet: { anim: 'squat', how: ['Gewicht eng vor der Brust, Füße etwas breiter als schulterbreit.', 'Hüfte nach hinten und unten, Knie zeigen in Richtung Zehen, Brust aufrecht.', 'So tief wie sauber möglich, dann über die ganze Fußsohle hochdrücken.'], err: ['Knie fallen nach innen', 'Fersen heben ab'] },
  lunges: { anim: 'lunge', how: ['Großer Schritt nach vorn, Oberkörper aufrecht.', 'Hinteres Knie fast bis zum Boden, vorderes Knie über der Fußmitte.', 'Über die vordere Ferse hochdrücken und weitergehen.'], err: ['Zu kleiner Schritt, Knie schiebt weit über die Zehen', 'Oberkörper kippt nach vorn'] },
  beuger: { anim: 'legcurl', how: ['Polster über der Ferse, Oberschenkel fest fixiert.', 'Fersen Richtung Po ziehen, kurz halten.', 'Langsam zurück, nicht abprallen lassen.'], err: ['Hüfte hebt ab', 'Zu schnell zurück'] },
  waden: { anim: 'calf', how: ['Fußballen auf der Kante, Knie fast gestreckt.', 'Ganz tief in die Dehnung, 1 Sekunde halten.', 'Ganz hoch auf die Zehen, kurz halten.'], err: ['Wippen ohne volle Bewegung', 'Knie beugen und mitschieben'] },
  hack: { anim: 'hack', how: ['Rücken ganz ans Polster, Füße breit und etwas weiter vorn.', 'So tief, wie der untere Rücken am Polster bleibt.', 'Über die ganze Fußsohle hochdrücken, oben nicht durchstrecken.'], err: ['Knie fallen nach innen', 'Po löst sich unten vom Polster'] },
  strecker: { anim: 'legext', how: ['Rücken an die Lehne, Polster vorn am Schienbein.', 'Beine strecken und oben 1 Sekunde fest anspannen.', 'Langsam ablassen.'], err: ['Mit Schwung hochkicken', 'Po hebt vom Sitz ab'] },
  brustrud: { anim: 'row', how: ['Brust ans Polster, Griffe so einstellen, dass die Arme gestreckt sind.', 'Ellbogen nach hinten ziehen, Schulterblätter zusammen, oben kurz halten.', 'Langsam zurück, bis du zwischen den Schulterblättern eine Dehnung spürst.'], err: ['Brust löst sich vom Polster', 'Mit Schwung ziehen'] },
  curlsch: { anim: 'curl', how: ['Schrägbank auf etwa 45–60°, Rücken anlehnen, Arme hängen hinter dem Körper.', 'Kurzhanteln nach oben beugen, Ellbogen bleiben ruhig.', 'In 3 Sekunden ganz nach unten ablassen.'], err: ['Ellbogen wandern nach vorn', 'Mit dem Oberkörper schwingen'] },
  hipthrust: { anim: 'hipthrust', how: ['Schulterblätter an die Bankkante, Stange mit Polster auf der Hüfte, Füße hüftbreit.', 'Hüfte nach oben drücken, bis Oberkörper und Oberschenkel eine Linie bilden. Oben Po fest anspannen.', 'Kontrolliert absenken, ohne den Po abzulegen.'], err: ['Hohlkreuz oben', 'Füße zu weit weg, dann arbeiten die Oberschenkelrückseiten statt des Pos'] },
  h_hipthrust: { anim: 'hipthrust', how: ['Schulterblätter an die Sofakante, Kettlebell auf die Hüfte.', 'Hüfte hoch, bis alles eine Linie ist, oben 2 Sek. halten.', 'Langsam absenken.'], err: ['Hohlkreuz oben'] },
  rdl: { anim: 'rdl', how: ['Stange nah an den Beinen, Knie leicht gebeugt.', 'Hüfte nach hinten schieben, Rücken gerade, bis du hinten am Oberschenkel eine Dehnung spürst.', 'Hüfte nach vorn bringen und aufrichten, oben Po anspannen.'], err: ['Rundrücken', 'Zu einer Kniebeuge werden (Knie zu stark beugen)'] },
  h_bank: { anim: 'pushup', how: ['Hände auf den Liegestützgriffen, Füße erhöht, Körper bildet eine Linie.', 'Brust zwischen die Griffe absenken, Ellbogen schräg nach hinten.', 'Hochdrücken, Bauch und Po bleiben fest.'], err: ['Hüfte hängt durch', 'Nur halbe Bewegung'] },
  h_schraeg: { anim: 'floorpress', how: ['Auf dem Rücken, Knie aufgestellt, Kurzhantel über der Brust.', 'Ablassen, bis der Oberarm den Boden berührt.', 'Hochdrücken, Seite wechseln.'], err: ['Ellbogen auf den Boden knallen lassen'] },
  h_arnold: { anim: 'ohp', how: ['Aufrecht, Hantel vor der Schulter, Handfläche zu dir.', 'Hochdrücken und dabei nach außen drehen.', 'Langsam zurück, Seite wechseln.'], err: ['Ins Hohlkreuz fallen'] },
  h_seiten: { anim: 'lateral', how: ['Auf das Band stellen, Enden in den Händen, Arme leicht gebeugt.', 'Seitlich bis Schulterhöhe heben.', 'Langsam ablassen.'], err: ['Schultern hochziehen'] },
  h_crunch: { anim: 'floorcrunch', how: ['Auf dem Rücken, Knie aufgestellt.', 'Langsam einrollen, ausatmen.', 'Langsam zurück.'], err: ['Am Nacken ziehen'] },
  h_beinheb: { anim: 'hanglegraise', how: ['Arme in den Bauchschlaufen, ruhig hängen.', 'Knie Richtung Brust, Becken einrollen.', 'Langsam ablassen, nicht pendeln.'], err: ['Schwung holen'] },
  h_pushdown: { anim: 'ohtri', how: ['Band unter dem Fuß, Ende hinter dem Kopf.', 'Arme nach oben strecken, Ellbogen zeigen nach vorn-oben.', 'Langsam hinter den Kopf zurück.'], err: ['Ellbogen weit nach außen'] },
  h_latengP: { anim: 'ringrow', how: ['Griffe auf Brusthöhe, Körper schräg, gerade wie ein Brett.', 'Brust zu den Griffen ziehen, Schulterblätter zusammen.', 'Langsam zurück. Je flacher, desto schwerer.'], err: ['Hüfte knickt ein'] },
  h_klimm: { anim: 'pullup', how: ['An den Deckengriffen hängen, Schultern aktiv nach unten.', 'Hochziehen, bis die Hände auf Brusthöhe sind.', 'Langsam ganz runter. Zu schwer? Nur langsam ablassen (negativ).'], err: ['Pendeln an den losen Griffen'] },
  h_dips: { anim: 'benchdip', how: ['Hände schulterbreit hinter dir auf die Kante eines stabilen Stuhls oder des Sofas, Finger nach vorn.', 'Langsam senken, bis die Oberarme etwa waagerecht sind, Ellbogen zeigen nach hinten.', 'Hochdrücken. Leichter mit gebeugten Knien, schwerer mit gestreckten Beinen.'], err: ['Schultern zu den Ohren', 'Stuhl rutscht: an die Wand stellen'] },
  h_latbreit: { anim: 'latpull', how: ['Band oben fixiert, kniend oder sitzend.', 'Enden zur oberen Brust ziehen, Ellbogen nach unten.', 'Langsam zurück.'], err: ['Mit dem Oberkörper ziehen'] },
  h_rudern: { anim: 'kbrow', how: ['Eine Hand auf Stuhl oder Knie, Rücken gerade.', 'Kettlebell Richtung Hüfte ziehen, Ellbogen nah am Körper.', 'Langsam ablassen, Seite wechseln.'], err: ['Oberkörper aufdrehen'] },
  h_face: { anim: 'facepull', how: ['Band auf Gesichtshöhe fixieren.', 'Zur Stirn ziehen, Hände nach außen.', 'Langsam zurück.'], err: ['Ellbogen sacken ab'] },
  h_latmasch: { anim: 'ringrow', how: ['Wie Ringrudern, aber Füße weiter vorn, also flacher.', 'Brust zu den Griffen ziehen.', 'Langsam zurück.'], err: ['Hüfte knickt ein'] },
  h_kreuz: { anim: 'cross', how: ['Band hinter dem Rücken, Enden in den Händen.', 'Im Bogen vor dem Körper zusammenführen.', 'Langsam zurück.'], err: ['Arme beugen und drücken'] },
  h_latengL: { anim: 'curl', how: ['Aufrecht, Curlstange im Untergriff, Ellbogen am Körper.', 'Stange zu den Schultern beugen.', 'Langsam ablassen.'], err: ['Mit dem Rücken schwingen'] },
  h_goblet: { anim: 'squat', how: ['Kettlebell an den Hörnern vor der Brust.', '3 Sekunden runter, Knie Richtung Zehen.', 'Kraftvoll hoch.'], err: ['Fersen heben ab'] },
  h_lunges: { anim: 'lunge', how: ['Kettlebell vor der Brust oder an der Seite.', 'Großer Schritt, hinteres Knie fast zum Boden.', 'Hochdrücken, Seite wechseln.'], err: ['Knie fällt nach innen'] },
  h_beuger: { anim: 'rdl', how: ['Auf einem Bein, Kettlebell in der Gegenhand.', 'Hüfte nach hinten kippen, freies Bein geht gerade nach hinten.', 'Aufrichten, Po anspannen.'], err: ['Hüfte dreht sich auf'] },
  h_waden: { anim: 'calf', how: ['Einbeinig auf einer Stufe, Hantel in einer Hand, mit der anderen festhalten.', 'Tief in die Dehnung, dann ganz hoch.', 'Kurz oben halten.'], err: ['Wippen statt voller Bewegung'] },
  h_hack: { anim: 'split', how: ['Hinterer Fuß auf Stuhl oder Sofa, vorderer Fuß weit vorn.', 'Senkrecht nach unten, bis das hintere Knie fast den Boden berührt.', 'Über die vordere Ferse hochdrücken.'], err: ['Vorderer Fuß zu nah am Stuhl'] },
  h_strecker: { anim: 'wallsit', how: ['Rücken an die Wand, Knie im rechten Winkel.', 'Halten, ruhig durch die Nase atmen.', 'Langsam hochschieben.'], err: ['Knie fallen nach innen'] },
  h_rdl: { anim: 'swing', how: ['Kettlebell zwischen den Beinen, Hüfte nach hinten wie beim Kreuzheben.', 'Explosiv die Hüfte nach vorn bringen, die Arme schwingen nur mit bis Brusthöhe.', 'Kettlebell zurückfallen lassen und wieder in die Hüfte abfangen.'], err: ['Aus den Armen heben', 'Rundrücken unten'] }
};

/* Meilensteine */
FIT.MILESTONES = [
  { id: 'first', t: 'Wieder dabei', d: 'Erstes Training in der App', ico: '🏁' },
  { id: 'w10', t: '10 Einheiten', d: '10 Trainings abgeschlossen', ico: '🔟' },
  { id: 'w25', t: '25 Einheiten', d: '25 Trainings abgeschlossen', ico: '💪' },
  { id: 'w50', t: '50 Einheiten', d: '50 Trainings abgeschlossen', ico: '🏆' },
  { id: 'week3', t: 'Volle Woche', d: '3 Studio-Einheiten in einer Woche', ico: '📅' },
  { id: 'good4', t: '4 gute Wochen', d: '4 Wochen in Folge mit Wochenziel', ico: '🔥' },
  { id: 'prot7', t: 'Eiweiß-Profi', d: '7 Tage in Folge Eiweißziel erreicht', ico: '🥚' },
  { id: 'q90', t: '90 % geschafft', d: 'Eine Woche mit mind. 90 % sinnvoller Ernährung', ico: '🥗' },
  { id: 'pr', t: 'Neuer Rekord', d: 'Erstes Gewicht über deinem alten Bestwert', ico: '⬆️' },
  { id: 'bank85', t: 'Bank 85', d: 'Bankdrücken 85 kg für mind. 5 Wiederholungen', ico: '🏋️' },
  { id: 'klimm8', t: '8 saubere Klimmzüge', d: '8 Wiederholungen in einem Satz', ico: '🧗' },
  { id: 'run10', t: '10 km', d: 'Ein Lauf über 10 km', ico: '🏃' },
  { id: 'run15', t: '15 km', d: 'Langer Lauf über 15 km', ico: '🛣️' },
  { id: 'kg2', t: 'Minus 2 kg', d: 'Gewichtstrend 2 kg unter Start', ico: '📉' },
  { id: 'goal', t: 'Sommerziel', d: 'Gewichtstrend am Ziel', ico: '☀️' }
];

/* Technik der Zirkel-Übungen in die gemeinsame Technik-Tabelle übernehmen */
for (const [k, v] of Object.entries(FIT.HX)) FIT.TECH['hx_' + k] = v;

/* Psyche: Bausteine aus KVT, Exposition (Mut-Leiter), ACT und metakognitiver Therapie.
   Leitidee: Gedanken nicht wegmachen, sondern anders darauf reagieren. Kein Ersatz für Therapie.
   Begriffe: „Kreis“ = Gedanke, der sich festhakt. „Absicherung“ = alles, was kurz beruhigt, den Kreis aber füttert
   (nachschauen, nachfragen, googeln, im Kopf durchgehen, vermeiden). „Welle“ = Unruhe aushalten, bis sie von selbst sinkt. */
FIT.PSY = {
  themes: ['Gesundheit', 'Beziehung', 'Verantwortung', 'Richtig machen', 'Zukunft', 'Sonstiges'],
  safety: [['check', 'Nachgeschaut / kontrolliert'], ['ask', 'Nachgefragt / Bestätigung geholt'], ['web', 'Gegoogelt'], ['mind', 'Im Kopf durchgegangen'], ['avoid', 'Vermieden'], ['other', 'Etwas anderes']],
  wave: [
    'Lass den Gedanken da sein. Du musst ihn nicht beantworten.',
    'Wo spürst du die Unruhe im Körper? Beschreib sie nur, ohne sie wegzumachen.',
    'Vielleicht stimmt es, vielleicht nicht. Du kannst mit dem Nicht-Wissen leben.',
    'Kein Nachschauen, kein Nachfragen. Das ist der Moment, in dem dein Gehirn lernt.',
    'Atme durch die Nase aus, länger als ein.',
    'Der Gedanke ist laut, aber er ist kein Auftrag.',
    'Wie eine Welle: Sie steigt, erreicht einen Gipfel und fällt, ganz ohne dein Zutun.',
    'Danke, Kopf. Ich hab’s gehört.',
    'Du machst gerade genau das Richtige: nichts gegen den Gedanken.'
  ],
  learn: [
    'Die Unruhe ist gesunken, ohne dass du etwas abgesichert hast.',
    'Der Gedanke war da, und du hast trotzdem gehandelt.',
    'Unsicherheit ist unangenehm, aber aushaltbar.'
  ],
  tools: [
    { id: 'label', t: 'Gedanken etikettieren', s: 'Abstand statt Diskussion', b: ['Setz vor den Gedanken: „Ich bemerke den Gedanken, dass …“', 'Oder gib dem Muster einen Namen: „Ah, die Schleife ist wieder da.“', 'Nicht prüfen, ob er stimmt. Nur bemerken und weitermachen.'] },
    { id: 'delay', t: 'Absicherung aufschieben', s: '15 Minuten Pause zwischen Drang und Tun', b: ['Spürst du den Drang nachzuschauen oder nachzufragen: Starte eine Welle und schieb es 15 Minuten auf.', 'Oft ist der Drang danach schwächer oder weg.', 'Wenn nicht: Mach es bewusst kürzer als sonst. Jeder Aufschub zählt.'] },
    { id: 'maybe', t: '„Vielleicht, vielleicht auch nicht“', s: 'Unsicherheit zulassen', b: ['Antworte auf die Frage im Kopf nicht mit Beruhigung, sondern mit: „Vielleicht. Vielleicht auch nicht. Ich kann damit leben.“', 'Gewissheit ist das Futter des Kreises. Nicht-Wissen hungert ihn aus.'] },
    { id: 'ask', t: 'Keine Rückversicherung', s: 'Nachfragen beruhigt nur kurz', b: ['Nachfragen bei anderen, Googeln oder Nachlesen bringt kurze Erleichterung, und der Kreis kommt stärker zurück.', 'Sag dir stattdessen: „Ich kenne die Antwort nicht, und das ist okay.“', 'Wenn du magst, erklär Menschen, die dir nahe sind, dass sie dich lieb unterstützen, wenn sie freundlich nicht beruhigen.'] },
    { id: 'att', t: 'Aufmerksamkeit lenken üben', s: 'Die Aufmerksamkeit gehört dir', b: ['3 Minuten: Konzentriere dich 1 Minute auf ein Geräusch, dann auf ein anderes, dann wechsle schnell zwischen allen.', 'Es geht nicht darum, Gedanken zu verdrängen, sondern zu üben, dass du die Aufmerksamkeit steuern kannst.', 'Am besten täglich, auch an guten Tagen.'] },
    { id: 'postpone', t: 'Grübel-Termin', s: 'Grübeln auf später verschieben', b: ['Lege dir einen festen 15-Minuten-Termin am Nachmittag fest (nicht abends).', 'Taucht vorher etwas auf: „Das kommt in den Termin.“ Dann zurück zum Tag.', 'Im Termin merkst du oft: Vieles ist dann gar nicht mehr wichtig.'] },
    { id: 'kind', t: 'Freundlich zu dir sein', s: 'Wie zu einem guten Freund', b: ['Was würdest du einem Freund sagen, der gerade so einen Kreis hat?', 'Sag dir genau das, in deinen Worten. Hand aufs Herz, wenn es hilft.', 'Diese Gedanken sagen nichts darüber, wer du bist. Gerade weil sie dich stören, passen sie nicht zu dir.'] },
    { id: 'value', t: 'Trotzdem leben', s: 'Werte statt Kreise', b: ['Frag dich: Was würde ich gerade tun, wenn der Gedanke nicht da wäre?', 'Mach genau das, ein kleines Stück, mit dem Gedanken im Gepäck.', 'Training, Kochen, Freunde, Arbeit: All das ist Gegenbeweis.'] }
  ],
  know: [
    'Jeder Mensch hat seltsame, unerwünschte Gedanken. Der Unterschied ist, wie sehr man sich an ihnen festhält.',
    'Gegen einen Gedanken anzukämpfen macht ihn lauter. Ihn da sein zu lassen macht ihn leiser.',
    'Absicherung bringt sofort Erleichterung, und genau deshalb hält sie den Kreis am Laufen.',
    'Angst und Unruhe sinken von allein, wenn man nichts tut. Das zu erleben ist der eigentliche Lerneffekt.',
    'Das Ziel ist nicht, dass die Gedanken verschwinden. Das Ziel ist, dass sie dir egaler werden.',
    'Ein Gedanke ist kein Fakt, keine Vorhersage und kein Auftrag.',
    'Sport, Schlaf und Tageslicht senken das Grundrauschen. Dein Training hilft also auch hier.',
    'Rückschläge gehören dazu. Ein schwerer Tag löscht nichts von dem, was du gelernt hast.'
  ],
  help: [
    ['TelefonSeelsorge (rund um die Uhr, kostenlos)', '0800 111 0 111'],
    ['TelefonSeelsorge', '0800 111 0 222'],
    ['TelefonSeelsorge', '116 123'],
    ['Termin für Psychotherapie (Terminservice)', '116 117']
  ]
};

/* Darm-Plus: drei einfache Tagesziele statt Ballaststoff-Gramm zählen. Die App erkennt sie aus den Einträgen (Stichworte). */
FIT.GUT = {
  goals: [
    { id: 'b', t: 'Ballaststoff-Basis', s: 'Hülsenfrüchte, Hafer, Vollkorn, Lein- oder Chiasamen', idea: 'Ballaststoffe: Haferflocken, Linsen oder ein Vollkornbrot.', kw: ['linsen', 'bohnen', 'kichererbs', 'erbsen', 'edamame', 'hafer', 'porridge', 'müsli', 'muesli', 'vollkorn', 'leinsamen', 'chia', 'quinoa', 'buchweizen', 'hirse', 'grünkern', 'amaranth', 'roggen', 'pumpernickel', 'dinkelvoll', 'lupine', 'falafel', 'hummus', 'flohsamen', 'haferkleie', 'graupen', 'chili sin', 'soja', 'tempeh'] },
    { id: 'c', t: 'Bunt', s: 'Mindestens 3 verschiedene Gemüse- oder Obstsorten', idea: 'Bunt: ein Apfel, eine Handvoll Tomaten oder ein Salat zum Essen.', kw: null },
    { id: 'f', t: 'Fermentiert', s: 'Kefir, Naturjoghurt, Skyr, Sauerkraut, Kimchi, Tempeh, Miso', idea: 'Fermentiert: ein Glas Kefir, Naturjoghurt oder ein paar Gabeln Sauerkraut.', kw: ['kefir', 'joghurt', 'skyr', 'sauerkraut', 'kimchi', 'tempeh', 'miso', 'ayran', 'buttermilch', 'kombucha', 'quark'] }
  ],
  plants: ['gemüse', 'gemuese', 'salat', 'tomate', 'paprika', 'zucchini', 'brokkoli', 'spinat', 'karotte', 'möhre', 'gurke', 'zwiebel', 'pilz', 'champignon', 'kohl', 'blumenkohl', 'aubergine', 'kürbis', 'erbsen', 'mais', 'bohnen', 'lauch', 'fenchel', 'spargel', 'rote bete', 'sellerie', 'rucola', 'apfel', 'banane', 'beeren', 'birne', 'orange', 'mandarine', 'kiwi', 'mango', 'ananas', 'trauben', 'kirschen', 'erdbeer', 'himbeer', 'heidelbeer', 'pflaume', 'pfirsich', 'melone', 'obst', 'avocado', 'sauerkraut', 'kimchi', 'ajvar', 'salsa', 'tomatensauce', 'passiert', 'rosinen', 'datteln'],
  tips: [
    ['Ziel etwa 30 g Ballaststoffe am Tag', 'Ohne Zählen: 60 g Haferflocken bringen ca. 6 g, eine Portion Linsen oder Bohnen 8–10 g, 1 EL Leinsamen ca. 3 g, 2 Scheiben Vollkornbrot ca. 6 g. Gemüse und Obst machen den Rest.'],
    ['Eiweiß und Ballaststoffe in einem', 'Linsen, Kichererbsen, Bohnen, Edamame, Lupinen und Haferflocken mit Skyr oder Quark zahlen auf beide Ziele ein. Ideal für deine Abendessen.'],
    ['Vielfalt schlägt Menge', 'Je mehr verschiedene Pflanzen pro Woche, desto vielfältiger die Darmbakterien. Kräuter, Gewürze, Nüsse und Samen zählen mit. Einfacher Trick: Nüsse- und Kernemix statt immer derselben Sorte.'],
    ['Langsam steigern und trinken', 'Mehr Ballaststoffe am besten schrittweise über 2–3 Wochen, sonst drückt es. Dazu genug trinken, dein Wasser-Ziel hilft dabei.'],
    ['Abgekühlte Kartoffeln, Reis und Nudeln', 'Beim Abkühlen entsteht resistente Stärke, die Darmbakterien lieben. Meal-Prep vom Vortag oder Kartoffelsalat zählt also doppelt. Wieder aufwärmen ist okay.'],
    ['Fermentiertes täglich in klein', 'Ein Glas Kefir, Naturjoghurt im Müsli oder 2 Gabeln Sauerkraut. Lebende Kulturen gibt es bei Sauerkraut nur im Kühlregal (nicht erhitzt).'],
    ['Darm und Kopf hängen zusammen', 'Regelmäßige Mahlzeiten, Bewegung und Schlaf tun dem Darm gut, und ein ruhiger Darm dem Kopf. Alles, was du in der App machst, zahlt also auch hier ein.']
  ]
};

/* Souverän: für Angst vor Rotwerden, Schwitzen, Stocken und Bewertung (Bausteine der kognitiven Therapie bei sozialer Angst).
   Kernidee: Du kannst nicht steuern, ob du rot wirst. Du kannst steuern, was du als Nächstes tust. Das ist die Kontrolle, die zählt.
   Nicht gegen die Körperreaktion kämpfen, Aufmerksamkeit nach außen, Schutzmanöver weglassen, Erwartung mit Wirklichkeit vergleichen. */
FIT.SOUV = {
  core: 'Du kannst nicht steuern, ob du rot wirst. Du kannst steuern, was du als Nächstes tust. Das ist die Kontrolle, die zählt.',
  anchor: [
    { t: 'Boden spüren, lang ausatmen', s: 'Beide Füße fest auf den Boden. Durch die Nase ein, doppelt so lang aus. Drei Mal.', breath: 1 },
    { t: 'Benennen', s: 'Sag dir innerlich: „Das ist nur Wärme. Mein Körper ist aufgeregt. Ich bin trotzdem handlungsfähig.“' },
    { t: 'Blick nach außen', s: 'Such dir drei Dinge beim Gegenüber oder im Raum: was die Person sagt, ihre Augen, ein Detail. Weg vom eigenen Gesicht.' },
    { t: 'Nächster kleiner Schritt', s: 'Sag einen Satz oder stell eine Frage. Nicht perfekt, nur der nächste Satz. Damit hast du das Steuer wieder in der Hand.' }
  ],
  lines: [
    '„Puh, mir wird gerade warm. Also, wo war ich?“',
    '„Gute Frage, lass mich kurz überlegen.“',
    '„Ich bin noch neu hier, kannst du mir das kurz erklären?“',
    '„Da muss ich nachschauen und melde mich.“',
    '„Ich sortiere kurz meine Gedanken.“'
  ],
  body: [
    { id: 'warm', t: 'Warm werden und reden', s: '30 Sekunden auf der Stelle laufen oder Treppen steigen. Danach sofort eine Minute laut erzählen, was du heute gemacht hast.', why: 'Du merkst: Mit heißem Kopf und Puls kannst du trotzdem klar sprechen.' },
    { id: 'face', t: 'Warmes Gesicht', s: 'Heißen Tee trinken oder warme Hände auf die Wangen. Dann in den Spiegel schauen und drei Sätze über dich sagen.', why: 'Rot sehen und dabei weiterreden, ohne wegzuschauen.' },
    { id: 'blush', t: 'Absichtlich rot werden lassen', s: '30 Sekunden an eine peinliche Szene denken und die Wärme hochkommen lassen, ohne sie wegzumachen. Dabei eine Nachricht laut vorlesen.', why: 'Die Wärme kommt, erreicht einen Gipfel und geht wieder, ganz ohne Kampf.' },
    { id: 'video', t: 'Video-Check', s: 'Schätz vorher, wie rot und nervös du wirkst. Nimm dann eine Minute Selfie-Video auf, in der du etwas erzählst, und schau es an, als wärst du ein Fremder.', why: 'Von außen wirkt man fast immer viel ruhiger, als es sich innen anfühlt.' },
    { id: 'sweat', t: 'Schwitzen erlauben', s: 'Nach dem Training nicht sofort abtrocknen oder umziehen. Fünf Minuten ganz normal weitermachen, mit jemandem reden oder einkaufen.', why: 'Schwitzen ist sichtbar normal und fällt anderen kaum auf.' }
  ],
  ladder: [
    ['An der Kasse oder beim Bäcker Smalltalk anfangen', 2],
    ['Sprachnachricht oder kurzes Video von mir aufnehmen und anhören', 3],
    ['In einer Runde mit Freunden etwas erzählen und warm werden lassen', 3],
    ['Am ersten Tag kurz vorstellen, ohne Spickzettel', 5],
    ['Im Meeting eine Frage stellen', 5],
    ['Im Meeting als Erster etwas sagen', 6],
    ['Laut sagen „Mir wird gerade warm“ und einfach weiterreden', 7],
    ['Etwas vor der Gruppe präsentieren', 8]
  ],
  boost: [
    'Du hast im letzten Job souverän vor vielen Menschen gesprochen. Das bist du heute.',
    'Der alte Film ist eine Erinnerung, keine Vorhersage.',
    'Neue Leute erwarten von dir am Anfang nichts außer Interesse.',
    'Rotwerden wirkt auf andere meist sympathisch und ehrlich, nicht schwach.',
    'Andere sind mit sich selbst beschäftigt. Niemand beobachtet dich so genau wie du.',
    'Du musst nicht ruhig sein, um gut zu sein.',
    'Mut ist nicht, keine Angst zu haben. Mut ist, mit Angst den nächsten Satz zu sagen.'
  ],
  know: [
    'Andere bemerken Rotwerden und Schwitzen viel seltener, als man selbst glaubt. Das Gefühl innen ist viel stärker als das Bild außen.',
    'Wer sich beim Reden selbst beobachtet, wird nervöser. Wer dem Gegenüber zuhört, wird ruhiger.',
    'Schutzmanöver wie Gesicht verstecken, kaum reden oder alles auswendig lernen beruhigen kurz, halten die Angst aber am Leben.',
    'Nach einem Gespräch alles noch einmal durchzugehen ist kein Lernen, sondern Grübeln. Ein kurzer Rückblick reicht, dann Film aus.'
  ]
};

/* Mut-Challenges: Verhaltensexperimente in 5 Stufen, abgestimmt auf: rot werden, schwitzen, im neuen Job bewertet werden, unperfekt liefern. Nichts Inszeniertes oder Peinliches.
   Jede Challenge: vorher Befürchtung + Wahrscheinlichkeit, nachher Wirklichkeit. Eine Stufe öffnet sich nach 3 erledigten der vorigen. */
FIT.CHAL = {
  levels: ['Mittelpunkt', 'Sichtbar sein', 'Neu im Job', 'Unperfekt liefern', 'Souverän'],
  list: [
    { id: 'd1', l: 1, t: 'Selfie-Video statt Text', s: 'Einem Freund eine 1–2-minütige Videonachricht schicken, in der du etwas erzählst. Nicht neu aufnehmen.' },
    { id: 'd2', l: 1, t: 'Die Runde unterhalten', s: 'Unter Freunden eine Geschichte erzählen, bei der du zwei Minuten im Mittelpunkt stehst.' },
    { id: 'd3', l: 1, t: 'Ohne Probe reden', s: 'In einem Gespräch, das dir wichtig ist, nicht vorher im Kopf durchgehen, was du sagst.' },
    { id: 'd4', l: 1, t: 'Fremde ansprechen', s: 'Im Gym, auf einem Event oder im Zug jemanden in ein Gespräch von mindestens zwei Minuten verwickeln.' },
    { id: 'd5', l: 1, t: 'Stille stehen lassen', s: 'In einem Gespräch eine Pause bewusst stehen lassen, ohne sie zu füllen.' },
    { id: 'd6', l: 2, t: 'Verschwitzt ins Gespräch', s: 'Direkt nach dem Training, rot und verschwitzt, ein Gespräch führen. Nicht erwähnen, nicht verbergen.' },
    { id: 'd7', l: 2, t: 'Tempo rausnehmen', s: 'Bewusst langsamer sprechen als sonst und Pausen lassen, auch wenn es sich ewig anfühlt.' },
    { id: 'd8', l: 2, t: 'Gegen den Strom', s: 'Unter Freunden oder in der Familie eine Meinung vertreten, die nicht alle teilen, ohne sie gleich abzuschwächen.' },
    { id: 'd9', l: 2, t: '„Da bin ich gerade nervös“', s: 'In lockerer Runde offen sagen, dass dich etwas nervös macht, z. B. der neue Job.' },
    { id: 'd10', l: 2, t: 'Wärme nicht wegmachen', s: 'Wenn dir in einer Runde warm wird: Jacke an lassen, nicht wegdrehen, nicht aufs Handy schauen. Einfach weiter.' },
    { id: 'd11', l: 3, t: 'Früh etwas beitragen', s: 'In einem Meeting in den ersten 10 Minuten etwas sagen, auch nur eine kurze Einschätzung.' },
    { id: 'd12', l: 3, t: 'Die naive Frage', s: 'Im Meeting eine Frage stellen, bei der du denkst, alle anderen wissen es schon.' },
    { id: 'd13', l: 3, t: 'Vorstellen ohne Spickzettel', s: 'Dich in einer Runde vorstellen, ohne vorher Wort für Wort festzulegen, was du sagst.' },
    { id: 'd14', l: 3, t: 'Mittagessen vorschlagen', s: 'Kollegen fragen, ob sie mit in die Pause kommen, auch wenn du sie noch kaum kennst.' },
    { id: 'd15', l: 3, t: 'Nachhaken statt raten', s: 'Bei einer unklaren Aufgabe nachfragen, auch wenn du fürchtest, es wirkt, als hättest du nicht zugehört.' },
    { id: 'd16', l: 4, t: 'Ersten Entwurf zeigen', s: 'Etwas Unfertiges zeigen: „Das ist ein erster Stand, was meint ihr?“' },
    { id: 'd17', l: 4, t: '80 statt 100 Prozent', s: 'Eine Aufgabe abgeben, wenn sie gut genug ist, statt sie noch eine Runde zu polieren.' },
    { id: 'd18', l: 4, t: 'Fehler kurz zugeben', s: 'Einen kleinen Fehler ansprechen: „Da habe ich mich vertan, ich korrigiere das.“ Ohne lange Rechtfertigung.' },
    { id: 'd19', l: 4, t: 'Vorschlag mit Risiko', s: 'Eine Idee einbringen, die abgelehnt werden könnte.' },
    { id: 'd20', l: 4, t: 'Nein oder neue Frist', s: 'Eine zusätzliche Aufgabe ablehnen oder eine Frist neu verhandeln.' },
    { id: 'd21', l: 5, t: 'Als Erster sprechen', s: 'In einer Runde oder einem Meeting als Erster das Wort ergreifen.' },
    { id: 'd22', l: 5, t: '„Mir wird gerade warm“', s: 'Wenn es passiert: es kurz laut sagen und einfach weiterreden.' },
    { id: 'd23', l: 5, t: 'Spontan erklären', s: 'Ohne Vorbereitung etwas vor einer Gruppe erklären, weil gerade jemand fragt.' },
    { id: 'd24', l: 5, t: 'Versprecher stehen lassen', s: 'Wenn du dich versprichst: nicht entschuldigen, nicht erklären, einfach weiter.' },
    { id: 'd25', l: 5, t: 'Rot werden und dranbleiben', s: 'Wenn du merkst, dass du rot wirst: Blick halten, Satz zu Ende bringen, die nächste Frage stellen.' }
  ]
};

