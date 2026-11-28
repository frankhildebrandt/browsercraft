# Entwicklungsprotokoll

Jeder abgeschlossene Entwicklungsschritt erhält hier einen datierten Eintrag, der die Änderung, ihren Anlass und die durchgeführte Prüfung festhält. Der neueste Eintrag steht oben. Frühere Arbeiten sind thematisch in der [Architektur](ARCHITECTURE.md) und der [Abnahme](VERIFICATION.md) dokumentiert.

## 2026-11-28 · Stadtweiter Rundgang durch den Violetten Kranz

Bei der Prüfung der Gebäudetypen fehlten Aufstiege in mehrgeschossigen Häusern, eingerichtete Turmetagen und zugängliche Wachräume. Leitern an der Rückwand erschließen jetzt die Obergeschosse. Ebenerdige Magiertürme öffnen sich zur Stadt. Produktionsbuild mit Typecheck und 40 betroffene Vitest-Fälle bestanden, darunter Prüfungen für Leitern, Wachstuben, den Palast in allen drei Größen und den Leytorzugang.

## 2026-11-28 · Königspalast der Violetten Zitadelle

Auf Franks Wunsch erhielt die zentrale Zitadelle einen Königssaal mit erhöhtem Brokatthron und zwei durch Arkaden erreichbare Seitenflügel für Festtafel und Hofbibliothek. Typecheck und Vitest prüfen die Integration und die Raumaufteilung in allen drei Stadtgrößen. Vier Ansichten aus dem Spielrenderer dokumentieren den Palast.

## 2026-11-28 · Betten, Hängelaternen und eingerichtete Werkstuben

Frank wollte ein als Einheit baubares Bett und Innenräume mit erkennbarem Handwerk. Betten belegen zwei gekoppelte Weltzellen. Die Stadt erhielt Schlafnischen, gerahmte Bücherregale, Flaschengruppen und Leuchten an Balken und Wandarmen. Geprüft mit Typecheck, Vitest für Platzierung und Abbau über Chunkgrenzen sowie gedrehte Prefabs und gerenderten Innenansichten.

## 2026-11-28 · Innenansichten der Zitadelle

Für die Sichtprüfung der Einrichtung wurden drei Kameras im Häuserring gesetzt und mit dem Szenenrenderer in 960 × 540 Pixeln aufgenommen. Der Typecheck lief erfolgreich.

## 2026-11-28 · Innenräume des Violetten Kranzes

Auf Franks Wunsch erhielten Ringhäuser und Stadtgebäude beleuchtete Wohn-, Verkaufs- und Arbeitsräume. Schlaflager belegen zwei benachbarte Blöcke. Drei Bewohnerrollen und Arbeitsplätze ergänzen die Stadt. Geprüft mit Typecheck und den Vitest-Suiten für Stadt, Leytor und NPC-Zensus.

## 2026-11-28 · Außen- und Innenansichten der drei Stadtreise-Bauwerke

Frank wollte jedes der drei Prefabs von außen und innen sehen. Die Szene `stadtreise` rendert die Bauwerke auf den dokumentierten Inseln. Die Innenkameras zeigen den Ratssaal, das Mittelschiff mit Chor und den Plenarsaal. Zusätzliche Quarzlaternen beleuchten Rats- und Plenarsaal für die Aufnahme. Alle sechs PNGs wurden mit dem WebKit-Szenenrenderer in 1280 × 800 Pixeln erzeugt und auf Bildausschnitt und Sichtbarkeit geprüft. Typecheck und die sechs Fundorttests bestanden. Die Originalbilder sind in der [Inselwelt](inselwelt.md) verlinkt.

## 2026-11-28 · Hamburger Rathaus, Kölner Dom und Reichstagsgebäude

Auf Franks Wunsch nach größeren, regional passenden Bauwerken mit Innenleben erhält Generator 84 drei neue Fundorte. Das Rathaus in den Sturmwerften hat ein Ratsarchiv und einen Ratssaal. In Kronenfall führt der Mittelgang des Doms zwischen den Bankreihen zum Altar. Auf Urban-Inseln verbindet eine Treppe den Plenarsaal mit der Galerie in der Reichstagskuppel. Die [Inselwelt](inselwelt.md) enthält für jedes Bauwerk einen geprüften Seed samt Koordinaten.

Die Spielphysik-Tests prüfen die Zugänge und Innenwege in allen vier Ausrichtungen. Drei weitere Tests führen die Spielfigur auf den dokumentierten Inseln über die Freitreppe bis ins Gebäude. Typecheck, Client-Build und Node-Server-Build waren erfolgreich. Von 56 betroffenen Vitest-Tests bestanden 52. Die vier Fehler zu regionalen Fundorten, Katalogumfang, Chunkgrenze und Atlasgröße traten auch auf dem unveränderten Ausgangsstand `c1576262` auf.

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
