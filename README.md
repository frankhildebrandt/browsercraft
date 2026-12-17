# Browsercraft

Eine Voxel-Sandbox für den Desktopbrowser. Erkunde generierte Inseln, baue mit Blöcken und reise allein oder mit anderen von Küste zu Küste.

![Küstentor in Browsercraft](docs/szenenbilder/kuestentor/0/tor.png)

## Desktop-App

Entpacke das Paket für dein System und öffne **Browsercraft.app** auf macOS, **Browsercraft.exe** auf Windows oder **Browsercraft** auf Linux. Der Launcher bietet privates Spiel, LAN-Freigabe und Beitritt zu einem Server. Alle drei Ausgaben bringen Node.js, Chromium, die lokale Spielsimulation und die 336 Musikstücke für das Offline-Spiel mit. [Pakete bauen und Spielstände finden](docs/betrieb.md#desktop-app)

## Lokal starten

Vorausgesetzt sind Node.js 24 LTS, npm und Rust ab 1.88 auf macOS oder Linux. Die ebenfalls unterstützten Node-Versionen stehen in `package.json`. Der Browser-Client funktioniert weiterhin plattformübergreifend.

```sh
npm ci
npm run multiplayer
```

Für 3D-Grafik, Physik, Eingabe, Navigation, Audio und Simulation installiert `npm ci` einen festen Commit des öffentlichen [MIT-Frameworks slop3.js](https://github.com/frankhildebrandt/slop3.js). Die [Modulübersicht](docs/slop3.md) verknüpft die Bausteine mit ihren Aufrufern im Spiel. Die [Grafikarchitektur](docs/ARCHITECTURE.md#slop3js) beschreibt den Weg vom Voxel zum Bild. Mit `npx --no-install slop3 list` und `npx --no-install slop3 show physics/glider` findest du die Beispiele auch offline.

In der [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) kannst du 272 Module in 79 Szenen mit WebGPU oder WebGL 2 ausprobieren. Lenke den Adler in [Ridge Rider](https://frankhildebrandt.github.io/slop3.js/#scene-uplift) in die Thermik oder öffne in [Waterworks](https://frankhildebrandt.github.io/slop3.js/#scene-sluice) die Schleuse. Zu allen 400 Modulen steht die interaktive Vorschau direkt beim TypeScript-Code. Die [Klangbeispiele](https://frankhildebrandt.github.io/slop3.js/snippets/audio/partials/) spielen erst nach einem Klick auf **Listen**.

Öffne [die lokale Spielseite](http://127.0.0.1:4180/) in einem Desktopbrowser mit WebGL2 und Web-Worker-Unterstützung. Auch wenn du allein spielst, erstellt und speichert der Spielserver die Insel. Rust öffnet den öffentlichen Port und startet die Node-Spielsimulation lokal. `npm run dev` startet zusätzlich Vite mit Hot Reload und leitet die Spiel-API und WebSockets an Rust weiter.

## Dokumentation

[Spielhandbuch](docs/spielhandbuch.md) · [Inselwelt](docs/inselwelt.md) · [Entwicklungsprotokoll](docs/entwicklung.md) · [Alle Dokumente und Beispielbilder](docs/README.md)

## Lizenz

Der projekteigene Code und die eigenen Spielinhalte in diesem Repository stehen unter der [MIT-Lizenz](LICENSE). Für Bibliotheken, Schrift und Tonaufnahmen gelten die [Drittlizenzen](public/THIRD-PARTY-LICENSES.txt) und [Audio-Credits](public/licenses/AUDIO-CREDITS.txt). Die separat gehostete Biommusik steht unter CC BY 4.0. [Browsercraft Soundtrack](https://github.com/frankhildebrandt/browsercraft-soundtrack) · [Streaming konfigurieren](docs/inselwelt.md#soundtrack-aus-github-raw)
