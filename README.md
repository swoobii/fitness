# Fitness-Begleiter

Persönliche Web-App fürs iPhone: Trainingsplan Push/Pull/Beine mit automatischer Steigerung, Home-Zirkel für die Mittagspause, Laufplan bis zum Halbmarathon-Aufbau, Ernährung nach 90/10 mit Genuss-Budget, Nahrungsergänzung nach Einnahmezeit, Gewichtstrend und Wochenrückblick.

Die eingetragenen Daten werden nur auf dem Gerät gespeichert (localStorage), nicht in diesem Repository. Sicherung über Profil → Sicherung.

## Aufs iPhone

1. In Safari `https://swoobii.github.io/fitness/` öffnen.
2. Teilen → „Zum Home-Bildschirm“.

## Anpassen

- `data.js`: Profil, Kalorienziele, Übungen und Startgewichte, Home-Zirkel, Laufphasen, Lebensmittel, Rezepte, Nahrungsergänzung, Festtage.
- `app.js`: Logik. Nach Änderungen in `sw.js` die `VERSION` erhöhen, damit das iPhone die neue Version lädt.

Alle Kalorien- und Eiweißwerte sind Schätzungen. Hinweise zu Nahrungsergänzung sind allgemein und ersetzen keine ärztliche Beratung.
