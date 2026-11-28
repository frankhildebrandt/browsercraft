# Browsercraft

Das Spiel ist in Entwicklung. Bei Änderungen am Weltgenerator dürfen ältere Inseln und Spielstände verworfen und neu erzeugt werden. Rückwärtskompatibilität für alte Generatordaten ist optional. Diese Vorgabe gilt, bis Frank sie ändert.

Beim 3D-Design einfache Meshes für Silhouette, Gelenke und Kollision bevorzugen. Oberflächendetails über Texturen mit sauberem UV-Mapping, Normal-Maps und bei Bedarf Bumpmaps gestalten. Für Haare, Fell oder Schuppen shaderbasierte Effekte vorziehen, wenn sie zur Optik passen und sich im Spiel günstig rendern lassen. Diese Vorgabe gilt bis Frank sie ändert.

Halte jeden abgeschlossenen Entwicklungsschritt mit Datum, Änderung, Anlass und durchgeführter Prüfung in [docs/entwicklung.md](docs/entwicklung.md) fest. Aktualisiere die betroffene Fachseite unter `docs/` und ordne neue Beispielbilder dort der passenden Bildsammlung zu.

Client und Spielsimulation verwenden TypeScript, der öffentliche Server Rust. Prüfe Änderungen am Client oder an der Simulation mit `npm run typecheck` und den betroffenen Vitest-Tests. Dokumentiere die Herkunft neuer Spielinhalte in [der Asset-Dokumentation](docs/CLEAN_ROOM.md).
