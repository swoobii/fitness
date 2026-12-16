# Testplan Fitness-Begleiter

Automatisiert mit einer Browser-Simulation (Playwright, Chrome, iPhone-Größe 390 × 844, zusätzlich 320 × 640) und simulierter Uhr. Die Simulation spielt 16 Wochen ab Planstart Tag für Tag durch, wie ein echter Nutzer: morgens, mittags, abends und manchmal nachts.

## Ablauf pro simuliertem Tag

| Zeit | Aktion |
|---|---|
| 07:30 | Nacht bewerten, Supplements Frühstück abhaken (D3 an ~80 % der Tage), Eiweiß-Müsli + Kaffee eintragen, freitags wiegen (mit Komma, z. B. „84,6“) |
| 12:40 | Mittagessen, mittwochs zweiter Kaffee (Koffein-Hinweis), Dienstag Home-Zirkel oder „Heute nicht“ |
| 18:30 | Geplante Einheit über den Knopf auf „Heute“: Studio (alle Sätze eintragen, Seitenheben bewusst ohne Fortschritt), Lauf mit km, Abendessen-Rezept, Supplements abends, sonntags Kuchen bei Oma, manchmal Schokolade, Fokus-Tag |
| 23:10 | jeden 9. Tag „Ich liege wach“ |
| Mo 09:00 | Wochenrückblick prüfen und bestätigen |

Besondere Ereignisse: Woche 5 krank (Di–So), Woche 6 wieder fit, Woche 7 und 13 Entlastung, ab Woche 7 stagniert das Gewicht absichtlich.

## Invarianten (bei jedem Ansichtswechsel geprüft)

- Keine JavaScript-Fehler (pageerror, console.error)
- Kein Text „undefined“, „NaN“, „[object“, „Infinity“
- Keine leere Karte
- Kein horizontales Überlaufen (auch bei 320 px Breite)

## Funktionsprüfungen

| # | Prüfung | Erwartung |
|---|---|---|
| 1 | Gewicht mit Komma | wird korrekt als Zahl gespeichert |
| 2 | Bankdrücken über 16 Wochen | Arbeitsgewicht steigt (doppelte Progression) |
| 3 | Seitenheben ohne Fortschritt | Plateau nach 3 Einheiten, Hinweis in der Übersicht |
| 4 | Entlastungswoche 7 und 13 | Hinweis im Training |
| 5 | Krank ≥ 5 Tage | nächste Einheit mit 90-%-Hinweis |
| 6 | „Heute nicht“ beim Home-Zirkel | Tag wird Erholung |
| 7 | Heiligabend (Ausweichtag) | frei |
| 8 | März | langer Lauf am Sonntag möglich |
| 9 | Ashwagandha | Pause ab Woche 9, danach neuer Zyklus |
| 10 | D3/K2 | nach 5/5 in der Woche ausgeblendet |
| 11 | Gewicht stagniert | Vorschlag „100 kcal weniger“ |
| 12 | Montag | Wochenrückblick erscheint |
| 13 | Nachthilfe | öffnet mit paradoxer Intention |
| 14 | Meilensteine | erste Einheit, 10 Einheiten, volle Woche |
| 15 | Sicherung | Export → Daten löschen → Import stellt alles wieder her; kaputter Text wird abgelehnt |
| 16 | App über Mitternacht offen | „Essen“ trägt auf den neuen Tag ein |
| 17 | Training-Eingabe mit Komma | 77,5 kg korrekt |
| 18 | Helles Design, 320 px | alle Ansichten ohne Fehler |
| 19 | Technik-Animation im Training und aus der Übersicht | Animation läuft, Anleitung sichtbar |
| 20 | Eiweiß-Lücke ab 16 Uhr | Vorschläge erscheinen, „Eintragen“ trägt alle Teile ein |
| 21 | Wochenplan (sonntags für die Folgewoche) | Einkaufsliste mit ≥ 10 Posten, Abhaken bleibt gespeichert |
| 22 | Moment-Karte | öffnet, „Mein Warum“ wird gespeichert |
| 23 | Wasser | Glas/Flasche/Zurück zählen richtig, Ziel +0,5 l an Trainingstagen |
| 24 | D3/K2 Wochenziel (frische Daten) | Mo–Fr sichtbar, nach 5 Einnahmen Sa/So ausgeblendet |
| 25 | Baukasten (donnerstags) | Gericht aus Bausteinen wird mit Summe eingetragen, „speichern“ legt eigenes Gericht an |
| 26 | Einkaufsliste oben unter „Essen“ | eigene Posten hinzufügen und abhaken |
| 28 | Tag abschließen (Heute) | wird gespeichert, „Wieder öffnen“ funktioniert, über 80 Tage abgeschlossen |
| 29 | Kalorienziel je Training | Grundbedarf + Zuschlag je Einheit (geplant/erledigt), Rahmen ±10 %, Eiweiß ≥ 90 % |
| 30 | Einträge bearbeiten | Mengen je Bestandteil, Zutat hinzufügen/entfernen, alte „2 ×“-Einträge werden korrekt umgerechnet |
| 27 | Pausenzeiten aus älterem Stand | werden auf die neuen, kürzeren Zeiten umgestellt (Bankdrücken 2:30 → 2:00) |

## Manuell auf dem iPhone (nicht automatisierbar)

- Zum Home-Bildschirm hinzufügen, offline öffnen
- Update-Banner nach neuer Version, Daten bleiben erhalten
- Pausentimer: Ton/Vibration (iOS spielt Töne nur bei aktivem Bildschirm)
- Sicherung speichern über das Teilen-Menü (iCloud Drive)

## Ergebnis (14.12.2026, Version 2026-12-14.16)

16 Wochen simuliert: 76 Einheiten (46 Studio, 20 Läufe, 10 Home), 113 Tage mit Essen und Wasser, 16 Wochenpläne mit Einkaufsliste.

**735 Prüfungen bestanden (Stand 16.12.: Psyche, 619 Zutaten, B12, Darm-Plus automatisch, Trainings-kcal erst nach dem Training), 0 fehlgeschlagen, 0 JavaScript-Fehler.** (Ein Fehlschlag im Lauf lag am Test selbst: D3 war am geprüften Tag schon abgehakt und wurde korrekt angezeigt; mit frischen Daten separat bestätigt.)

Durch die Tests gefunden und behoben:
- Versions-Mix nach Updates (neue Seite, alte Logik aus dem Cache → leere Karte): Skripte haben jetzt eine Versionsnummer in der URL, der Service Worker lädt beide immer passend zueinander.
- App über Mitternacht offen: „Essen“ trug auf den Vortag ein. Jetzt folgt die Ansicht automatisch dem neuen Tag, die App aktualisiert sich bei Tageswechsel.
- Plateau-Hinweis war nur im aufgeklappten Bereich sichtbar, jetzt auch in der Übersicht.
- Kommazahlen (z. B. „77,5“) werden in allen Gewichts- und km-Feldern sicher gelesen (vorher je nach iPhone-Tastatur unsicher).
- „Heute nicht“ beim Home-Zirkel machte den Tag nicht zur Erholung.
- Der Schalter „Heute daheim“ blieb dauerhaft an; er gilt jetzt nur für den Tag.
- Fällt eine Karte aus, bleiben die anderen sichtbar (statt leerer Bereiche).
- Alte Einträge mit Faktor „2 ×“ wurden beim ersten Bearbeiten doppelt umgerechnet (4 ×). Behoben.
- Baukasten und Sicherung nutzten dieselbe interne Element-ID („Speichern“ hätte den falschen Knopf erwischt). Umbenannt; ein Scan findet keine weiteren Doppelungen.

Ausführen: `pip install playwright && playwright install chromium && python3 tests/sim.py` (Dauer ca. 8 Min.).
