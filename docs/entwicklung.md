# Entwicklungsprotokoll

Jeder abgeschlossene Entwicklungsschritt erhält hier einen datierten Eintrag, der die Änderung, ihren Anlass und die durchgeführte Prüfung festhält. Der neueste Eintrag steht oben. Frühere Arbeiten sind thematisch in der [Architektur](ARCHITECTURE.md) und der [Abnahme](VERIFICATION.md) dokumentiert.

## 2026-11-28 · Umbenennung und GitHub-Auftritt

Auf Franks Wunsch heißt Würfelwild jetzt Browsercraft. Spieloberfläche, Dokumentation und Paketnamen tragen den neuen Namen. Für die Veröffentlichung wurden die MIT-Lizenz und das Küstentor als Projektbild gewählt. Geprüft wurden Bildpfad, Paketnamen und Startbefehle. Typecheck, Client-Build, Node-Server-Build, Rust-Release-Build und alle fünf Rust-Tests waren erfolgreich. Im Vitest-Lauf mit vier Workern und 60 Sekunden Timeout bestanden 1596 von 1623 Tests. Alle 27 fehlgeschlagenen Tests schlugen auch auf dem unveränderten Ausgangscommit `3d4451c3` fehl.

## 2026-11-28 · Handgemalte Heldenfiguren für Wegmensch und Auerochsenvolk

Der Wegmensch-Mann hat einen modellierten, heroisch proportionierten Körper mit gemalter Kleidung. Der Mann des Auerochsenvolks ist ein neuer Prototyp: Ein Bildgenerator übermalt die Blender-Renderings, ein Skript projiziert die Übermalung zurück auf die Textur. Anlass war der Wunsch nach Figuren in handgemalter Optik statt des alten Baukastens. Die [Figurenanleitung](figuren/ANLEITUNG.md) beschreibt das Verfahren für alle weiteren Völker. Die Tickets dazu sammelt [#89](https://github.com/frankhildebrandt/browsercraft/issues/89). Geprüft wurde mit Typecheck, den Figuren-, Hand- und Szenentests und mit Szenenaufnahmen von vorn, schräg, nah und hinten. Fünf Tests im vollen Lauf schlagen auch auf `main` fehl; sie betreffen Blockregister, Prefabs und S3-Sicherung.

## 2026-11-28 · Dokumentation und Szenenbilder geordnet

Die Projekt-README führt jetzt vom lokalen Start ins [Dokumentationsverzeichnis](README.md). Spielanleitung, Inselwelt, Serverbetrieb und Entwicklungswerkzeuge haben eigene Seiten. Die bisherigen Szenenbilder liegen nach Schauplatz und Variante zusammen mit den vorhandenen Aufnahmeparametern. Doppelt abgelegte Aufnahmen wurden vor dem Zusammenführen byteweise verglichen.
