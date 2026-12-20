# NEON QUIZ

Live-Quiz-Website mit Moderator-Dashboard, Handy-Teilnahme (max. 8 Spieler), 20 Fragen in vier Kategorien und OBS-Ranglisten-Overlay.

## Lokal starten
Node.js 18+ erforderlich:
```bash
npm install
npm start
```
Danach http://localhost:3000 öffnen.

## Hosting
Auf einem Node.js-Host bereitstellen, der WebSockets unterstützt (z. B. Render oder Railway). Start command: `npm start`.

## OBS
Browserquelle mit folgender URL hinzufügen:
`https://DEINE-DOMAIN/?view=obs&room=RAUMCODE`

## Hinweise
- Spielräume und Punktestände liegen derzeit nur im Arbeitsspeicher; Serverneustarts löschen aktive Spiele.
- Moderator-PIN ist ein einfacher Schutz, kein Benutzerkonto.
- Vor öffentlichem Einsatz sollten Fragen geprüft und Datenbank, Rate-Limits sowie weitere Sicherheitsmaßnahmen ergänzt werden.
- QR-Code wird derzeit über einen externen QR-Dienst generiert.
