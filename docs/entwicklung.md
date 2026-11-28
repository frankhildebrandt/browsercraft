# Entwicklungsprotokoll

Jeder abgeschlossene Entwicklungsschritt erhält hier einen datierten Eintrag, der die Änderung, ihren Anlass und die durchgeführte Prüfung festhält. Der neueste Eintrag steht oben. Frühere Arbeiten sind thematisch in der [Architektur](ARCHITECTURE.md) und der [Abnahme](VERIFICATION.md) dokumentiert.

## 2026-11-28 · Totemstadt, Violetter Kranz und einzelne Möbel im Toolkit

Um weitere Bauten aus bestehenden Entwürfen zusammenzustellen, verwenden Totemstadt und Violetter Kranz jetzt separat platzierbare Lodge-, Dach- und Bodenbauteile. Der Katalog erschließt auch Stadtgebäude, Leybogen und Sternwarte. Zehn zusätzliche Wand- und zehn Bodenrezepte ergänzen die Musterauswahl. Für die Einrichtung stehen einzelne Sitzmöbel, Tische, Theken, Regale und Trennwände bereit. [Bauteile, Platzierungsbeispiele und drei Bildtafeln](prefab-stadtbauteile.md)

Geprüft mit `npm run typecheck` und 44 Tests in acht betroffenen Dateien, darunter alle vier Drehungen der Lodgeteile und Möbelanordnung, begehbare Stadtgebäude und das Leytor. Eine bereits am Ausgangsstand veraltete Katalogerwartung berücksichtigt jetzt auch die beiden generierten Stadtlandmarken. Alle 44 Ansichten aus den Spielmeshes wurden gerendert und die drei PNG-Dateien sowie die Dokumentationsverweise geprüft.

## 2026-11-28 · Bildtafeln für Bodenbeläge, Treppen und Brücken

Für die Materialauswahl beim Prefabbau zeigt der [Bauteilkatalog](prefab-toolkit.md) jetzt alle zwölf Bodenrezepte in drei Verlegemustern sowie sieben Treppen und sieben Brücken. Die 50 Ansichten wurden aus den Spielmeshes und Spieltexturen gerendert. Geprüft wurden der Renderlauf, die neun Toolkit-Tests, die Bildausschnitte und die lokalen Bildverweise.

## 2026-11-28 · Prefab-Toolkit für Dächer, Wände und Wege

Für weitere Inselgebäude gibt es kombinierbare Dachformen, Wandfelder mit Zuständen, gemusterte Böden sowie zusammenpassende Brücken und Treppen. Bauweisen aus fünf Ländern und Fantasy-Referenzen sind mit den Materialrezepten im [illustrierten Bauteilkatalog](prefab-toolkit.md) verknüpft. Für Dachkeile, diagonal geschnittene Turmecken, Rundfirste und transparente Oberlichter nutzt der Generator platzierbare Architekturblöcke. Wegbauernhof, Mosaikvilla, Kronenfestung und Fahlstrom-Mausoleum verwenden die Komponenten im Spiel.

Geprüft mit `npm run typecheck` und 48 Vitest-Tests in elf betroffenen Dateien, darunter begehbare Wehrgänge, Mosaikinteraktion, Drehungen und die Übereinstimmung von Auswahl und Kollision am Rundfirst. Die beiden Bildtafeln zeigen 18 Dach- und 14 Wandbeispiele. Der alte Beispiel-Seed 11 der gemäßigten Mosaikvilla enthielt schon vor der Änderung keine Villa mehr. Seed 24 wurde im Generator gefunden und mit derselben Interaktionsprüfung bestätigt.

## 2026-11-28 · Questmarker über den NPC-Köpfen

**Änderung:** Über NPCs mit Aufträgen steht ein gelbes **!** (neu), ein gelbes **?** (abgabebereit) oder ein graues **?** (unterwegs). Der Server meldet mit Begrüßung und Tracker, welche NPCs Aufträge anbieten. Ob ein laufender Auftrag abgabebereit ist, leitet der Browser aus Tracker und Rucksack ab, so wechselt der Marker sofort beim Einsammeln der Waren.

**Anlass:** Franks Wunsch nach Questmarkern wie in WoW.

**Prüfung:** Tests für Markerwahl und Rangfolge, Markerzustand und Angebote im Raum, `npm run typecheck`, `npm run build`, gesamte Suite ohne neue Fehler gegenüber `main`. Nicht im Browser abgenommen.

## 2026-11-28 · Questfortschritt beim Inselreset verwerfen

**Änderung:** Das Questlog einer Insel trägt die Inselrevision. Nach einem Reset beginnt ein leeres Log, und das alte wird beim nächsten Zugriff aus dem Account-Journal entfernt. Das gilt auch für Spieler, die beim Reset nicht im Raum waren.

**Anlass:** Nach einem Reset zeigten die Quest-IDs (`q<npc>`) auf andere Aufträge. Frank hat entschieden, den Fortschritt dabei mitzulöschen.

**Prüfung:** Tests für Questlog, Journal und einen Inselreset im Raum mit anwesendem und abwesendem Spieler, `npm run typecheck`, gesamte Suite ohne neue Fehler gegenüber `main`.

## 2026-11-28 · Arbeitende Inselbewohner, Prefab-Bewohner, Dialoge und Aufträge

**Änderung:** Prefab-Entwürfe definieren ihre Bewohner über `residents`, Bauteile melden Arbeitsplätze über `p.workspot(...)`. Sechs neue Rollen (Töpfer, Gärtner, Förster, Bergleute, Wächter, Sterndeuter) mit Symbolen und Dialogzeilen, elf Tätigkeiten mit Arbeitsbewegung im Client, bis zu 64 NPCs je Insel. Gespräche öffnen eine Dialogansicht nach dem Vorbild von DialogueUI mit Kameraschwenk, Schreibmaschinentext, nummerierten Antworten und Tastatursteuerung. Eine Questgrundlage plant je Insel Liefer-, Erkundungs- und Botengänge, prüft sie serverseitig, speichert den Fortschritt im Account-Journal und zeigt laufende Aufträge im Tracker. Protokoll 82.

**Anlass:** Frank wünschte sich NPCs, die an Prefabs etwas tun, eine Möglichkeit, NPCs wie Händler in Prefabs zu definieren, und die Grundlagen eines Questsystems mit einer Dialog-UI im Stil des WoW-Addons DialogueUI. Rückfragen geklärt: Fortschritt dauerhaft je Charakter, bis ~64 NPCs, sanfte Kamera, ein gemeinsamer PR.

**Prüfung:** `npm run typecheck`, `npm run build`, `npm run build:server`. Neue und angepasste Tests für Zensus und Prefab-Bewohner, Arbeitsplätze am Brennofen, Arbeitsschichten im Walker, Wire-Format, Questplanung, Questlog, Fortschritt und Abgabe, Journal-Persistenz, den vollständigen Questablauf im Raum, Dialogeinträge, Dialogkamera, Schreibmaschine und Spielzustand. Die gesamte Suite hat 34 rote Tests; alle waren auf `main` (410dc94c) schon rot (dort 36), kein neuer Fehler. Die Dialogansicht wurde nicht im Browser abgenommen.

## 2026-11-28 · Umbenennung und GitHub-Auftritt

Auf Franks Wunsch heißt Würfelwild jetzt Browsercraft. Spieloberfläche, Dokumentation und Paketnamen tragen den neuen Namen. Für die Veröffentlichung wurden die MIT-Lizenz und das Küstentor als Projektbild gewählt. Geprüft wurden Bildpfad, Paketnamen und Startbefehle. Typecheck, Client-Build, Node-Server-Build, Rust-Release-Build und alle fünf Rust-Tests waren erfolgreich. Im Vitest-Lauf mit vier Workern und 60 Sekunden Timeout bestanden 1596 von 1623 Tests. Alle 27 fehlgeschlagenen Tests schlugen auch auf dem unveränderten Ausgangscommit `3d4451c3` fehl.

## 2026-11-28 · Handgemalte Heldenfiguren für Wegmensch und Auerochsenvolk

Der Wegmensch-Mann hat einen modellierten, heroisch proportionierten Körper mit gemalter Kleidung. Der Mann des Auerochsenvolks ist ein neuer Prototyp: Ein Bildgenerator übermalt die Blender-Renderings, ein Skript projiziert die Übermalung zurück auf die Textur. Anlass war der Wunsch nach Figuren in handgemalter Optik statt des alten Baukastens. Die [Figurenanleitung](figuren/ANLEITUNG.md) beschreibt das Verfahren für alle weiteren Völker. Die Tickets dazu sammelt [#89](https://github.com/frankhildebrandt/browsercraft/issues/89). Geprüft wurde mit Typecheck, den Figuren-, Hand- und Szenentests und mit Szenenaufnahmen von vorn, schräg, nah und hinten. Fünf Tests im vollen Lauf schlagen auch auf `main` fehl; sie betreffen Blockregister, Prefabs und S3-Sicherung.

## 2026-11-28 · Dokumentation und Szenenbilder geordnet

Die Projekt-README führt jetzt vom lokalen Start ins [Dokumentationsverzeichnis](README.md). Spielanleitung, Inselwelt, Serverbetrieb und Entwicklungswerkzeuge haben eigene Seiten. Die bisherigen Szenenbilder liegen nach Schauplatz und Variante zusammen mit den vorhandenen Aufnahmeparametern. Doppelt abgelegte Aufnahmen wurden vor dem Zusammenführen byteweise verglichen.
