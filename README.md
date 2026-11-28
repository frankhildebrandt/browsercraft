# Browsercraft

Eine Voxel-Sandbox für den Desktopbrowser. Erkunde generierte Inseln, baue mit Blöcken und reise allein oder mit anderen von Küste zu Küste.

![Küstentor in Browsercraft](docs/szenenbilder/kuestentor/0/tor.png)

## macOS-App

Öffne **Browsercraft.app** und wähle **Lokal spielen**, **Im LAN hosten** oder einen gefundenen Server unter **Im LAN beitreten**. Die App enthält den Client, die lokale Spielsimulation und Chromium. Zum Bauen auf einem Mac dienen `npm ci` und `npm run desktop:mac`. [Build und Spielstände](docs/betrieb.md#macos-app)

## Lokal starten

Vorausgesetzt sind Node.js 24 LTS, npm und Rust ab 1.88 auf macOS oder Linux. Die ebenfalls unterstützten Node-Versionen stehen in `package.json`. Der Browser-Client funktioniert weiterhin plattformübergreifend.

```sh
npm ci
npm run multiplayer
```

Öffne [die lokale Spielseite](http://127.0.0.1:4180/) in einem Desktopbrowser mit WebGL2 und Web-Worker-Unterstützung. Auch wenn du allein spielst, erstellt und speichert der Spielserver die Insel. Rust öffnet den öffentlichen Port und startet die Node-Spielsimulation lokal. `npm run dev` startet zusätzlich Vite mit Hot Reload und leitet die Spiel-API und WebSockets an Rust weiter.

## Dokumentation

[Spielhandbuch](docs/spielhandbuch.md) · [Inselwelt](docs/inselwelt.md) · [Entwicklungsprotokoll](docs/entwicklung.md) · [Alle Dokumente und Beispielbilder](docs/README.md)

## Lizenz

Der projekteigene Code und die eigenen Spielinhalte stehen unter der [MIT-Lizenz](LICENSE). Für Bibliotheken, Schrift und Tonaufnahmen gelten die [Drittlizenzen](public/THIRD-PARTY-LICENSES.txt) und [Audio-Credits](public/licenses/AUDIO-CREDITS.txt).
