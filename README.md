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

Für 3D-Grafik und Animation installiert `npm ci` einen festen Commit des öffentlichen [MIT-Frameworks slop3.js](https://github.com/frankhildebrandt/slop3.js). Browsercraft importiert [177 der 189 Module](docs/VERIFICATION.md#figuren-und-stoff-in-slop3js) direkt. Die [Modulübersicht](docs/ARCHITECTURE.md#slop3js) zeigt, wo sie im Spiel zum Einsatz kommen. Mit `npx --no-install slop3 list` und `npx --no-install slop3 show geometry/sculpt` findest du die Beispiele auch offline.

In der [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) lassen sich 145 Module in 42 Szenen mit WebGPU oder WebGL 2 ausprobieren. Beim Scrollen wechselt der [Fuchs](https://frankhildebrandt.github.io/slop3.js/#scene-emberfox) die Fellfarbe, der [Pfau](https://frankhildebrandt.github.io/slop3.js/#scene-peacock) schlägt sein Rad und der Wind erfasst das [Sonnenbanner](https://frankhildebrandt.github.io/slop3.js/#scene-standard). Die Modulnamen führen direkt zum Code mit interaktiver Vorschau.

Öffne [die lokale Spielseite](http://127.0.0.1:4180/) in einem Desktopbrowser mit WebGL2 und Web-Worker-Unterstützung. Auch wenn du allein spielst, erstellt und speichert der Spielserver die Insel. Rust öffnet den öffentlichen Port und startet die Node-Spielsimulation lokal. `npm run dev` startet zusätzlich Vite mit Hot Reload und leitet die Spiel-API und WebSockets an Rust weiter.

## Dokumentation

[Spielhandbuch](docs/spielhandbuch.md) · [Inselwelt](docs/inselwelt.md) · [Entwicklungsprotokoll](docs/entwicklung.md) · [Alle Dokumente und Beispielbilder](docs/README.md)

## Lizenz

Der projekteigene Code und die eigenen Spielinhalte in diesem Repository stehen unter der [MIT-Lizenz](LICENSE). Für Bibliotheken, Schrift und Tonaufnahmen gelten die [Drittlizenzen](public/THIRD-PARTY-LICENSES.txt) und [Audio-Credits](public/licenses/AUDIO-CREDITS.txt). Die separat gehostete Biommusik steht unter CC BY 4.0. [Browsercraft Soundtrack](https://github.com/frankhildebrandt/browsercraft-soundtrack) · [Streaming konfigurieren](docs/inselwelt.md#soundtrack-aus-github-raw)
