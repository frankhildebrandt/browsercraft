# Entwicklungsprotokoll

Jeder abgeschlossene Entwicklungsschritt erhält hier einen datierten Eintrag, der die Änderung, ihren Anlass und die durchgeführte Prüfung festhält. Der neueste Eintrag steht oben. Frühere Arbeiten sind thematisch in der [Architektur](ARCHITECTURE.md) und der [Abnahme](VERIFICATION.md) dokumentiert.

## 2026-12-29 · Besatzung an Bord und eine sichtbare Fahrt des Dampfers

Frank wünschte sich NPCs im Schiff, die erklären, wie seine Funktionen arbeiten und was zu tun ist, dazu einen Kapitän, der viel Seemannsgarn erzählt. Außerdem sollen Ausfahrt, Überfahrt und Einfahrt animiert sein, wenn man mit der Titanic zur nächsten Insel aufbricht.

Sieben Leute der Besatzung stehen an festen Posten: Kapitän und Erster Offizier auf der Brücke, Leitender Ingenieur am Fahrstand, ein Heizer in Kesselraum 1, der Zahlmeister am Tresor und je ein Steward hinter den beiden Rumpfpforten. Sie erklären der Reihe nach Seekarte und Fernreise, das Anwerfen der Maschine, den Tresor und die Wege im Schiff. Der Kapitän erzählt 26 Lügengeschichten. Die Besatzung bildet eine eigene Siedlung, vergibt keine Aufträge und empfängt keine Grüße. Sechs neue Rollen mit vier neuen Rollenzeichen heben das Protokoll auf 95. Auf Inseln mit Dampfer verschieben sich dadurch die Nummern der übrigen Bewohner, ihre Namen und Aufträge werden dort neu vergeben. [Inselwelt](inselwelt.md#rms-titanic-am-ozeankai) · [Spielhandbuch](spielhandbuch.md) · [Architektur](ARCHITECTURE.md#npcs) · [Herkunft der Texte](CLEAN_ROOM.md#rms-titanic-am-ozeankai)

Bei einer Fernreise fährt jetzt ein Modell des Schiffs. Es entsteht beim Ablegen aus dem Bauplan, löst das liegende Schiff als Punktraster ab, wird vom Kai abgeholt, nimmt Fahrt auf und dreht auf die See. Auf See umrundet die Kamera den Dampfer mit Rauchfahnen, Bugwelle und Kielwasser. Am Ziel läuft er auf der gespiegelten Bahn ein und gibt seinen Platz wieder an das liegende Schiff ab. Die Dampfpfeife ertönt beim Ablegen und vor dem Einlaufen. Über dem leeren Liegeplatz schließt sich das Wasser, und die Kohlenleichter eines Kohlenhafens legen mit ab, weil das Schiff sonst durch sie hindurchfahren würde. Das Schiff als Modell statt als bewegte Blöcke zu fahren, ist meine Entscheidung: So bleiben Welt, Kollision und Spielstand unberührt. [Ablauf und Bilder](inselwelt.md#rms-titanic-am-ozeankai) · [Architektur](ARCHITECTURE.md)

Die Arbeit entstand am 4. Dezember auf dem Stand von PR #151 und wurde am 29. Dezember auf `main` umgezogen. Dabei übernahm `LinerPassage` den Ablauf aus der neuen Basisklasse `Passage`, das Schiffsmodell nutzt `TerrainGeometry` statt einer eigenen Hilfsfunktion, und die Protokollnummer stieg von 89 auf 95, weil `main` inzwischen bei 94 steht. Der WebGPU-Prototyp zeichnet das Modell nicht. Dort bleibt die Fernreise wie bisher eine reine Kamerafahrt, und das Schiff liegt weiter am Kai.

Bekannte Grenzen: Das Modell entsteht in etwa 0,3 Sekunden auf dem Hauptthread, beim Ablegen kann das Bild also kurz stocken. Während der Fahrt sind alle Bewohner ausgeblendet. Die Spitzen der Kranausleger über dem Deck verschwinden mit dem liegenden Schiff. Ein Ziel ohne Dampfer zeigt nur die Kamerafahrt. Der Rauch des fahrenden Schiffs ist im Hafen dünner als der des liegenden, beim Wechsel ist das als Sprung zu sehen. Nacht, Lampenschein und der Mehrspieler mit mehreren Reisenden sind nicht geprüft.

`liner-crew.test.ts` prüft mit zehn Tests freie Posten mit Laufradius 2, die Reihenfolge der Erklärungen, dass der Kapitän jede Geschichte einmal erzählt und je Zuhörer anders beginnt, Texte ohne offene Platzhalter und Aufträge ohne Besatzung. `liner-model.test.ts` prüft mit sieben Tests die Außenhaut von Kiel bis Mast auf beiden Seiten, dass Kesselräume und Kabinengänge im Modell fehlen, drei rauchende Schornsteine, die Wasserlinie, die Leichter nur im Kohlenhafen, das gleiche Modell für den gleichen Liegeplatz und die Quader des Liegeplatzes in allen vier Lagen. `liner-passage.test.ts` prüft mit elf Tests die Bahn beim Ab- und Anlegen, das Ziel ohne Liegeplatz und das Überspringen. Nach dem Umzug auf `main` bestanden diese drei Dateien zusammen mit `ozeandampfer.test.ts`, `liner-weather.test.ts`, `npc-census.test.ts`, `npc-dialogue.test.ts`, `quest-board.test.ts`, `inhabited-prefabs.test.ts`, `lod-transition.test.ts`, `webgpu-landscape.test.ts` und `webgpu-overview.test.ts` mit 100 Tests, dazu Typecheck, Clientbuild und Serverbuild.

Die Ansichten `ablegen`, `ausfahrt`, `ueberfahrt`, `kielwasser`, `einfahrt` und `festmachen` der Szene `titanic` wurden am 4. Dezember gerendert und durchgesehen, `ablegen` und `einfahrt` auch im Kohlenhafen `--set hafen=4`. Dabei fielen eine Kamera mitten im Schornsteinrauch, eine unsichtbar schmale Bugwelle und die Leichter in der Bahn auf und wurden behoben. Nach dem Umzug zeigen `ablegen`, `kielwasser` und `einfahrt` dasselbe Bild, `kai` zeigt das liegende Schiff unverändert. Fünf Bilder liegen in der Bildsammlung des Dampfers.

Der vollständige Vitest-Lauf meldete unter Volllast 113 Fehler in 3.054 Tests, 99 davon ausdrücklich als Zeitüberschreitung. Die 50 betroffenen Dateien liefen danach mit drei Workern erneut, übrig blieben 22 Dateien. Diese 22 liefen unter gleicher Last auf dem Branch und auf unverändertem `main`: 13 Fehler auf dem Branch, 15 auf `main`, alle Zeitüberschreitungen nach fünf Sekunden. Der einzige Test, der nur auf dem Branch scheiterte, bestand einzeln. Im Browser wurden Besatzung und Fahrt noch nicht gespielt.

## 2026-12-26 · Fehlende Schattenkarte nach dem Laden

Chromium meldete nach dem Laden `GL_INVALID_OPERATION: Mismatch between texture format and sampler type`. Hinter dem Ladebildschirm verbrauchte ein zurückgehaltenes Bild den Termin der Schattenkarte, ohne sie zu zeichnen. Ohne Karte bindet Three.js eine Farbtextur an den Schattensampler, und WebGL lehnt jeden Zeichenaufruf mit Schatten ab. Tagsüber traf das nur das erste sichtbare Bild. Nachts bleibt die Karte bis Sonnenaufgang unverändert, deshalb fehlten Gelände, Bauwerke und Figuren so lange. Der [Renderer](../src/render/renderer.ts) zeichnet eine fehlende Schattenkarte jetzt sofort. WebGPU verwendet eine eigene Schattenkarte und ist nicht betroffen. [Ladeablauf](ARCHITECTURE.md)

Geprüft mit `npm run typecheck`, `vite build` und der vollständigen Vitest-Suite. Ein Metro-Test überschritt unter paralleler Last sein Zeitlimit von 30 Sekunden und bestand einzeln. Der neue [Test zum ersten Bild](../tests/webgl-shadow-startup.test.ts) scheitert ohne die Korrektur für Mittag und Mitternacht. Im Produktionsbuild mit Chromium sank die Zahl der abgelehnten Zeichenaufrufe beim Laden am Tag von 122 auf null. Beim Laden in der Nacht waren es vorher über 16.000 in rund sieben Sekunden, danach keiner, und die Insel war sichtbar.

## 2026-12-25 · Berghallen, Höhlenzonen, Höhlenklang und Musik unter der Erde

Frank wünschte sich mehr Spannung unter der Erde und im Inneren der Berge, bei Gelände, Geräuschen und Musik. Berge waren bisher massiv, die Kavernen sahen sich ähnlich und die Inselmusik lief unten einfach weiter.

**Gelände.** Hohe Berge enthalten jetzt [begehbare Hallen](inselwelt.md#berghallen-und-höhlenzonen) übereinander. Sieben Zonen geben jeder Kaverne eigenes Gestein, Bewuchs und Wahrzeichen, dazu kommen Wasser- und Lavafälle.

**Licht.** Lava beleuchtete ihre Umgebung nicht. [LavaGlow](../src/render/lava-glow.ts) speist sie jetzt ins Lichtfeld ein. Wasserfälle aus ruhendem Flusswasser blieben im Dunkeln schwarz und glatt. Sie nehmen nun Licht aus der Nähe an und zeigen Schlieren, auch an der Oberfläche.

**Klang und Musik.** [Höhlengeräusche](inselwelt.md#spielgeräusche) und Hall richten sich nach dem Raum um dich. Unter der Erde übernimmt eine [im Spiel komponierte Musik](inselwelt.md#biommusik) mit fünf Stimmungen. [Quellen](CLEAN_ROOM.md)

**Gefunden und behoben.** Die Schächte der ersten Fassung endeten rund sieben Blöcke über dem Kavernenboden und führten nur abwärts. Eine Felsrampe verbindet sie jetzt mit dem Boden. Eine Berghalle kann einen Bahntunnel umschließen, der Zug fährt dann in seiner eigenen Röhre hindurch. Der [Tunneltest](../tests/metro-ridge.test.ts) prüft deshalb die Decke der Röhre statt des Felses darüber.

Geprüft mit `npm run typecheck`, Client- und Server-Build und der kompletten Suite mit 3.030 Tests und 60 Sekunden Zeitgrenze. Nur der Tunneltest schlug dabei fehl und war nach der Anpassung erfolgreich. Der [Kataloglauf](../tests/prefab-atlas.test.ts) bestätigte alle Fundorte auf 94 Inseln. Neu sind Tests für [Zonen](../tests/cave-zones.test.ts), [Höhlenklang](../tests/cave-sound.test.ts), [Musik](../tests/underground-score.test.ts) und [Lavalicht](../tests/lava-glow.test.ts) sowie die Prüfszene [unterwelt](../scenes/unterwelt.ts). Ein Chunk braucht in zwei Messungen 3,7 bis 4,5 statt 3,2 bis 3,4 Millisekunden in den Alpen. Klang und Musik wurden in WebKit gerendert und gemessen, die Musik liegt mit rund −21 LUFS auf dem Pegel der Inselmusik.

Danach lief ein Rundgang vom Steg zu Wasserfall und Lavasee im Produktionsbuild mit lokalem Spielserver in Chromium, einmal mit WebGL und einmal mit WebGPU. Die Musik wechselte wie vorgesehen, beide Engines hielten in den Höhlen 60 Bilder pro Sekunde. Am Wasserfall spielte zunächst die Kristallmusik, weil die Lampen im Becken als Eis zählten. Sie zählen nicht mehr mit, und bei Kristallen neben Wasser entscheidet der stärkere Eindruck. Ob Klang und Musik gefallen, hat noch niemand beurteilt.

## 2026-12-25 · Höhlennetz, Geheimgänge und Tempel des alten Orients

Frank wünschte sich Höhlen wie in *Minecraft* mit Rissen, Verzweigungen, Wasser und Lava, dazu alte orientalische Tempel und Geheimgänge unter den Dörfern. Bisher lagen unter der Insel einzelne Kammern, die oft nur durch Graben zu erreichen waren.

**Höhlen.** Generator 98 verbindet die Kavernen über [verzweigte Gänge, Galerien und Schächte](inselwelt.md#höhlennetz-spalten-und-blaue-löcher). Dazu kommen Spalten an Land, Blaue Löcher im Flachwasser, Grundwasserseen, Lavaseen und Tropfsteine.

**Geheimgänge.** Unter bewohnten Häusern liegen [gemauerte Gänge](inselwelt.md#geheimgänge-unter-den-häusern) mit Teppichluke, drehbarer Mauer und Versteck. Handgezeichnete Wahrzeichen außerhalb der Städte bleiben unberührt, die Tempel ausgenommen.

**Tempel.** Neu sind [Zikkurat, Feuertempel und Verschütteter Felsentempel](inselwelt.md#tempel-des-alten-orients). [Quellen](CLEAN_ROOM.md#höhlennetz-geheimgänge-und-tempel-des-alten-orients)

**Gefunden und behoben.** Die Prüfung gespeicherter Truhen las nur Ebenen ab null. Truhen in der Tiefe machten den Spielstand dadurch ungültig. [saved-chests.ts](../src/save/saved-chests.ts) liest jetzt auch darunter. Große Lavaseen verzögerten fließende Lava an der Oberfläche, deshalb ruhen sie im [Lavafluss](../src/world/lava-flow.ts), bis sich etwas ändert. Der Texturatlas war voll. Hocker und Sitzblöcke teilen sich nun die Texturfelder mit gleichem Muster und gleicher Farbe.

Geprüft mit `npm run typecheck`, Client- und Server-Build und der kompletten Suite mit 2.998 Tests und 60 Sekunden Zeitgrenze. Ein Test zur größten Inselkarte überschritt dabei unter Last seine eigenen 10 Sekunden, wie schon vor der Änderung. Er hat jetzt 20 Sekunden und war danach erfolgreich. Der [Kataloglauf](../tests/prefab-atlas.test.ts) bestätigte alle 503 Fundorte auf 94 Inseln. Neu sind die Tests für [Höhlen](../tests/cave-networks.test.ts), [Geheimgänge](../tests/secret-passages.test.ts) und [Tempel](../tests/ancient-temples.test.ts), dazu drei Prüfszenen. Ein Chunk braucht in zwei Messungen 3,2 statt 2,6 Millisekunden in den Alpen und 1,0 statt 0,5 in der Stadt.

## 2026-12-25 · Eigene Schritte für 18 Untergründe und Bodenzustände

Auf langen Wegen wiederholte sich meist dasselbe Klangpaar. Beim Sprinten waren mehr als fünf Schritte pro Sekunde zu hören. Neun neue Schrittfolgen, Wasser und vorhandene CC0-Aufnahmen liefern jetzt vier [Schrittvarianten je Boden](inselwelt.md#spielgeräusche). Die [Auswahl](../src/game/sound/samples.ts) sperrt je Boden die letzten zwei Varianten. Bau- und Kampfgeräusche bleiben getrennt. Zwischen zwei Auftritten liegen beim Gehen 1,8 Blöcke und beim Sprinten zwei. Die [Bodenerkennung](../src/game/sound/surfaces.ts) berücksichtigt auch die drei Teppiche ohne feste Kollision, auf denen bisher der Boden darunter zu hören war. [Audioquellen](../public/licenses/AUDIO-CREDITS.txt)

Geprüft mit `npm run typecheck`, 160 Vitest-Tests in 19 Dateien und `npm run build`. Alle 141 MP3s waren im Build bytegleich enthalten und ließen sich in Chromium dekodieren. Im Web-Audio-Hörtest wurden Gehen, Sprinten und Materialwechsel einschließlich Teppich auf Stein, nasser Dielen und Wasser geprüft. Der lokale Spielserver lieferte alle 72 Schrittdateien bytegleich aus.

## 2026-12-25 · Eigene Rufe für Wolf, Keiler, Bär und Riesen

Wölfe, Keiler und die Frostpranke knurrten beim Kampfbeginn alle gleich. Der [Kampfbericht](../src/game/combat/fight-reporter.ts) unterscheidet jetzt die Tiere. Vier mit OpenAI Sound erzeugte Aufnahmen liefern je zwei abwechselnde Rufe für Wölfe, Keiler, Bären und die Familie der Riesen. Fehlt eine Aufnahme, verwendet die [Klangbibliothek](../src/game/sound/sample-bank.ts) die andere Variante. Solange beide fehlen, springt der synthetische Laut ein. [Spielgeräusche](inselwelt.md#spielgeräusche) · [Quellen](../public/licenses/AUDIO-CREDITS.txt)

Geprüft mit `npm run typecheck`, 137 Vitest-Tests in 18 Dateien und `npm run build`. Alle 84 MP3s waren im Build bytegleich enthalten und ließen sich in Chromium dekodieren. Im Web-Audio-Hörtest spielten alle acht neuen Rufe, außerhalb der Hörweite blieb es still.

## 2026-12-25 · Spielgeräusche und Musikpegel

Ein Schritt im Wasser setzte eine halbe Sekunde zu spät ein. Auf Metall klang jeder zweite Schritt wie ein Türriegel. Bei Holz und Stein ließen sich Werkzeugschlag und Bruch kaum unterscheiden.

Alle 60 bisherigen MP3s wurden bearbeitet oder ersetzt, 16 kamen hinzu. Für die 18 Untergründe und Bodenzustände gibt es jeweils mindestens zwei Aufnahmen. Eintauchen, Waten und Schritte durch Pfützen haben eigene Klänge. Bei Holz und Stein unterscheiden sich Anschlagen, Zerbrechen und Setzen. Die elf Umgebungsschleifen sind neu überblendet. [Spielgeräusche](inselwelt.md#spielgeräusche) · [Herkunft](CLEAN_ROOM.md) · [Audioquellen](../public/licenses/AUDIO-CREDITS.txt)

Die [Kampfmischung](../src/game/sound/combat-mix.ts) stimmt alle 30 Geräusche einzeln ab. Die Grundklänge von Kampf, Gleitschirm, Essen und TNT werden bei passenden Aktionen durch Aufnahmen ergänzt. Ist eine Aufnahme noch nicht geladen, spielt der Grundklang sofort allein. Der [Mischer](../src/game/sound/audio-mixer.ts) senkt bei Alarm, Niederlage und Erfolg kurz die Musik ab. Die Musikdateien und die Reglereinstellungen bleiben unverändert.

Geprüft mit `npm run typecheck`, 133 erfolgreichen Vitest-Tests in 19 Dateien und `npm run build`. Alle 76 MP3s waren im versionierten Build bytegleich enthalten und ließen sich in Chromium dekodieren. Im Web-Audio-Hörtest liefen unter anderem Regen, Bauen, Gleitschirm, Essen, Schritte, Wasser und alle Kampfgeräusche. Bei 18 belegten Stimmen startete der Alarm als 19. Stimme. Der Musikpegel sank auf 63 Prozent des gewählten Werts und erreichte nach zwei Sekunden wieder über 99 Prozent.

## 2026-12-23 · Durchsicht der nächtlichen Kampfarbeiten

Zum Abschluss der nächtlichen Arbeiten am Kampf wurden die Änderungen auf Hausregeln und tote Verweise durchgesehen. Zwei Kommentare mitten im Code sind einer benannten Konstante in [spoils.ts](../src/render/combat/spoils.ts) und einer eigenen Funktion in [unit-frame.ts](../src/ui/unit-frame.ts) gewichen, drei unnötige Exporte in [allies.ts](../src/game/combat/allies.ts) und [mob-tag.ts](../src/render/mobs/mob-tag.ts) sind entfernt. Am Verhalten ändert sich nichts. `npm run typecheck`, die 261 Vitest-Tests in 35 betroffenen Dateien und ein Kampf in der Testarena waren erfolgreich.

## 2026-12-23 · Freie Sicht auf Gegner zwischen Dorfleuten

Kämpfte man nahe einer Siedlung, lagen helle Namensschilder und große gelbe Auftragszeichen über Namen und Lebensbalken der Mobs.

**Zurücktreten.** [npc-figures.ts](../src/render/npc-figures.ts) blendet beides aus, solange die eigene Figur ihre Waffen gezogen hat. Die Auftragszeichen schrumpfen weg und wachsen nach dem Kampf wieder. Der Name einer angesehenen Person bleibt sichtbar, Sprechblasen ebenso.

In der Testarena waren die Auftragszeichen vor einem Kampf gegen einen Moosling zu sehen, während des Kampfes verschwunden und danach wieder da. `npm run typecheck` und die komplette Testsuite mit 2.950 Tests in 578 Dateien waren erfolgreich. Neu ist der [Test der Dorfleute](../tests/npc-figures.test.ts).

## 2026-12-23 · Pfeile zu Gegnern im Rücken

Wer von der Seite oder von hinten angegriffen wurde, sah nur den Schaden. Stand das Ziel neben der Figur, blieben die eigenen Angriffe mit „Du musst dein Ziel ansehen“ aus, ohne dass die Richtung klar war.

**Pfeile.** Rund um die Bildmitte weist ein goldener Pfeil zum Ziel, rote weisen zu Angreifern. [bearings.ts](../src/game/combat/bearings.ts) zeigt Angreifer nur, wenn sie nicht im Bild sind. Der Pfeil zum Ziel erscheint auch, sobald die Figur ihm nicht mehr zugewandt ist. Höchstens fünf Pfeile stehen gleichzeitig im Bild. Wer angreift, weiß der Browser aus dem Ereignis `turn`.

In der Testarena wurde die Figur vor zwei Wölfen und einem Glutling in der Ich-Sicht und in der Außenansicht weggedreht. `npm run typecheck` und die 548 Vitest-Tests in 68 betroffenen Dateien waren erfolgreich. Neu ist ein Fall im [Client-Test](../tests/combat-client.test.ts). [Bild](szenenbilder/kampf/gegner-im-ruecken.webp)

## 2026-12-23 · Auftrag abgeschlossen

Beim Abschließen eines Auftrags änderte sich im Gespräch nur ein kleines Zeichen. Was er eingebracht hatte, war danach im Spiel nicht zu sehen. Stieg die Figur dabei auf, lief die Ansage unsichtbar hinter dem Gespräch ab.

**Im Gespräch.** Der [abgeschlossene Auftrag](../src/ui/dialogue.css) leuchtet golden auf und trägt eine Plakette, der Lohn springt Stück für Stück ins Bild.

**Nach dem Gespräch.** Das Spielbild nennt groß den Titel unter „Auftrag abgeschlossen“. Erfahrung, Taler und Waren erscheinen wie nach einem Kampf.

**Große Ansagen warten.** [PlayNews](../src/ui/play-news.ts) hält sie zurück, solange ein Menü das Spielbild verdeckt, und zeigt sie danach nacheinander. Eine neu gelernte Fähigkeit steht jetzt mit in der Ansage der Stufe. Der bisherige Hinweis ging im Gespräch verloren.

**Neuer Auftrag.** Sein Eintrag im [Auftragstracker](../src/ui/quest-tracker.ts) leuchtet kurz auf.

In der Testarena wurde ein Jagdauftrag angenommen und abgegeben, bei dem die Figur Stufe 7 erreichte. Die besiegten Mobs zählte ein direkter Aufruf am Server. `npm run typecheck` und die 1.828 Vitest-Tests in 278 betroffenen Dateien waren erfolgreich. Neu ist ein Test für die [Reihenfolge der Ansagen](../tests/play-news.test.ts). [Bild](szenenbilder/kampf/auftragslohn.webp)

## 2026-12-23 · Kolosse im Bild und sichtbare Raserei

Beim Gipfelkoloss lagen Name, Leben und Zauberleiste hinter dem Zielrahmen oder über dem Bildrand, Hörner verdeckten den Rest. Dass ein Boss in Raserei geriet, stand nur in der Ansage.

**Schilder.** [tag-place.ts](../src/render/mobs/tag-place.ts) senkt das Schild eines Mobs, bis es unter Rahmen und Bossansage passt, höchstens aber bis zur halben Körperhöhe. Es rückt außerdem auf der Blicklinie vor den Körper, damit Hörner, Geweih und Arme es nicht verdecken. Schadenszahlen steigen von dort auf und laufen nicht mehr in den Zielrahmen.

**Raserei.** Effekte, die ein Mob sich selbst gibt, blieben auf dem Server: Raserei, Entfesselung und die Panzerhaltung der Riffkönigin. Der [Server](../server/room-mobs.ts) meldet sie jetzt wie alle anderen. Das Symbol steht im Zielrahmen, und [rotes, pulsierendes Licht](../src/render/combat/aura-effects.ts) umgibt den Körper. An den Werten der Bosse ändert sich nichts.

**Eine Ansage statt zwei.** Die Sprechblase über dem Boss entfällt. Sie wiederholte die große Ansage und lag bei mittelgroßen Bossen genau dahinter.

Gipfelkoloss, Glutherz und Urkeiler wurden in ihrer letzten Phase in der Testarena angesehen, dazu ein Rudel aus der Ich-Sicht. Entfesselung und Panzerhaltung wurden nicht im Spiel gesehen, sie nehmen denselben Weg. `npm run typecheck` und die 1.365 Vitest-Tests in 177 betroffenen Dateien waren erfolgreich. Neu ist ein Test für den [Platz der Schilder](../tests/tag-place.test.ts), der [Bosskampf](../tests/mob-room.test.ts) prüft die Meldung der Raserei. [Bild](szenenbilder/kampf/raserei.webp)

## 2026-12-23 · Wen der Boss angreift

In einem Bosskampf zu zweit war nicht zu erkennen, wen der Boss angreift. Als er sich vom Klingenwächter zum Quellhüter drehte, bemerkte der es erst am Schaden.

**Ziel des Ziels.** Wer nicht allein kämpft, liest im [Zielrahmen](../src/ui/unit-frame.ts) „greift Runa an“ oder rot „greift dich an“. Der [Server](../server/room-mobs.ts) meldet jeden Wechsel mit dem neuen Ereignis `turn`.

**Warnung.** Wendet sich ein Mob von jemand anderem ab und der eigenen Figur zu, erscheint [„Urkeiler greift dich an!“](../src/game/combat/fight-reporter.ts) mit einem kurzen Signal. Der Klingenwächter erfährt auch, wenn er einen Mob verliert. Dreht sich ein ganzes Rudel um, bleibt es bei einer Warnung. Das Signal ist synthetisch und noch von niemandem angehört.

**Ansturm.** Er zwingt jetzt auch Bosse für vier Sekunden auf den Klingenwächter. Vorher waren sie ausgenommen, und ausgerechnet dort konnte er niemanden schützen. Betäuben und verlangsamen lassen sich Bosse weiterhin nicht.

**Platz.** Der Name eines Ortes erscheint nicht mehr hinter einer Bossansage. Absagen, Auftragsstand und Ansage stehen etwas tiefer, damit der höhere Zielrahmen frei bleibt.

Zielrahmen und Warnung wurden in der Testarena mit zwei Figuren gegen den Urkeiler angesehen. Dass der Ansturm einen Boss umlenkt und der Klingenwächter einen verlorenen Mob gemeldet bekommt, prüfen nur Tests. `npm run typecheck` und die 1.217 Vitest-Tests in 189 betroffenen Dateien waren erfolgreich. Neu sind Fälle für den [Raum](../tests/mob-room.test.ts) und den [Client](../tests/combat-client.test.ts). [Herkunft](CLEAN_ROOM.md)

## 2026-12-23 · Warnung bei wenig Leben

Dass die eigene Figur gleich fällt, zeigte bisher nur ein roter Bildrand. Die Sättigungsanzeige lag dagegen auch mit vollem Magen über der Figur.

**Wenig Leben.** Unter einem Viertel des Lebens erscheint im Kampf einmal groß „Wenig Leben!“, der eigene Lebensbalken wird rot, und das [Herz](../src/game/combat/heartbeat.ts) schlägt hörbar, umso schneller, je weniger Leben bleibt. Eine neue Warnung kommt erst, wenn sich die Figur zwischendurch auf 40 Prozent erholt hat. Der [Herzschlag](../src/game/sound/combat-sounds.ts) ist synthetisch und noch von niemandem angehört.

**Sättigung.** Die [Anzeige](../src/ui/satiation-meter.ts) erscheint erst unter 60 Prozent und für fünf Sekunden nach dem Essen.

Warnung und Balken wurden in der Testarena angesehen, ebenso ein abgeschlossener Auftrag mit „4/4“ und die tiefer gesetzten Absagen aus dem vorigen Schritt. Die Sättigungsanzeige nach dem Essen prüft nur ein Test. `npm run typecheck` und 232 Vitest-Tests in 36 Dateien rund um Kampf, Klang und Essen waren erfolgreich. Neu sind Tests für [Warnung und Herzschlag](../tests/combat-client.test.ts) und die [Sättigungsanzeige](../tests/satiation-meter.test.ts). [Herkunft](CLEAN_ROOM.md)

## 2026-12-23 · Jagdaufträge von der Annahme bis zum Lohn

Ein echter Jagdauftrag wurde vom Gespräch bis zur Belohnung durchgespielt. Dabei war nicht zu erkennen, welche Mobs noch zählen, und zwei Anzeigen störten.

**Jagdziele.** Mobs, die einem laufenden [Auftrag](../src/game/quests/quest-prey.ts) noch fehlen, tragen eine goldene Zielscheibe vor dem Namen. Ihr Name erscheint schon auf 28 statt 12 Blöcke, und die Minimap umringt ihren Punkt golden. Friedliche Mobs stehen dort nur, wenn sie gesucht sind.

**Vorgemerkte Fähigkeit.** Der Server merkt sich schon länger eine Taste, die etwas zu früh kommt. Jetzt meldet er sie, und die [Kampfleiste](../src/ui/ability-bar.ts) umrandet sie weiß.

**Erfolge.** Das Banner für freigeschaltete Erfolge verdeckte im Kampf den Zielrahmen, bei mehreren Erfolgen fast eine halbe Minute lang. Es [wartet](../src/ui/achievement-view.ts) nun bis zum Ende des Kampfes. War es beim ersten Schlag schon zu sehen, beginnt es danach von vorn.

**Behoben.** Nach dem Abschließen stand der [Auftrag](../src/game/quests/quest-progress.ts) auf „0/5“ statt „5/5“. Die Erfahrung im Auftragsfenster war blasslila auf Creme und ist jetzt lesbar. Rote Absagen stehen etwas tiefer und berühren den Zielrahmen nicht mehr.

Der Auftrag wurde in der Testarena angenommen, gejagt und abgegeben. Die letzten Mobs standen neben statt vor der Figur, sie zählte ein direkter Aufruf am Server. Mit zwei Figuren erschien auch die Meldung über kämpfende Mitspieler, die bisher nur ein Test abdeckte. Die neue Höhe der roten Absagen und die Anzeige „5/5“ wurden nicht noch einmal im Spiel angesehen. `npm run typecheck` und alle 2.935 Vitest-Tests in 574 Dateien waren erfolgreich, mit einem Zeitlimit von 30 Sekunden je Test. Neu sind Tests für [Jagdziele](../tests/quest-gains.test.ts), [Erfolgsbanner](../tests/achievement-view.test.ts), [Vormerkung](../tests/mob-room.test.ts) und [abgeschlossene Aufträge](../tests/quest-progress.test.ts). [Bild](szenenbilder/kampf/jagd.webp)
## 2026-12-23 · Fähigkeiten erklären sich selbst

Was eine Fähigkeit tut, stand bisher nur im Klassenbogen, und den Stand eines Jagdauftrags sah man nur klein am Rand.

**Kampfleiste.** Wer mit freiem Mauszeiger spielt, liest beim Überfahren einer [Taste](../src/ui/ability-bar.ts) Wirkung, Reichweite, Wirkzeit und Kosten und löst sie mit einem Klick aus. Bei gesperrten Fähigkeiten lief die Stufe in die Kosten, aus „St. 7“ und „30“ wurde „St. 730“. Dort stehen die Kosten jetzt nicht mehr.

**Aufträge.** Kommt ein [Auftrag](../src/game/quests/quest-gains.ts) voran, steht der neue Stand gelb im Bild, etwa „Besiege Dämmerwölfe: 3/5“.

**Mitspieler.** Eine direkte Heilung auf eine unverletzte Figur [lehnt das Spiel ab](../src/game/combat/combat-control.ts), statt Quellkraft zu verschwenden. Im Kampf darf Quellsegen trotzdem vor der Wunde begonnen werden. Gerät ein Mitspieler in der Nähe in einen Kampf, nennt eine Meldung den Namen und die Taste zum Mitkämpfen.

Leiste, Klick, Ablehnung und Auftragsstand wurden im laufenden Spiel angesehen, der Auftrag dabei mit einer nachgestellten Servernachricht. Die Meldung über kämpfende Mitspieler prüft nur ein Test. `npm run typecheck` und die 1.129 Vitest-Tests in 179 betroffenen Dateien waren erfolgreich. Neu sind ein [Auftragstest](../tests/quest-gains.test.ts) und zwei Fälle für den [Client](../tests/combat-client.test.ts).

## 2026-12-23 · Rudel ohne Durcheinander

Im Kampf gegen mehrere Wölfe lagen die Schilder übereinander, die Schadenszahlen verdeckten die eigene Figur, und alle bissen im selben Augenblick zu.

**Schilder.** Schilder, die sich für den Betrachter verdecken würden, [stapeln](../src/render/mobs/tag-stack.ts) sich jetzt. Das des Ziels bleibt an seinem Platz, die anderen rücken weich darüber.

**Zahlen.** Eigener Schaden steht links neben der Figur statt auf ihr.

**Rhythmus.** Die Mobs eines Rudels beginnen leicht versetzt, ihre Schläge [schwanken](../server/room-mobs.ts) um bis zu 15 Prozent im Abstand, und nach einer besonderen Fähigkeit folgt eine kurze Pause. Im Mittel bleibt der Abstand zwischen normalen Schlägen gleich.

**Anfang und Ende.** „Kampf beginnt“ und „Kampf vorbei“ erscheinen neben der Figur, denn erst danach schließen sich Wunden. Schwert und Schild werden hörbar gezogen, andere Waffen rascheln beim Ziehen und Wegstecken. Beide [Geräusche](../src/game/sound/combat-sounds.ts) sind synthetisch und noch von niemandem angehört.

Angesehen in der Testarena mit Rudeln aus zwei bis vier Wölfen, mit Sieg und Niederlage und in beiden Ansichten. `npm run typecheck` und die 943 Vitest-Tests in 147 betroffenen Dateien waren erfolgreich. Neu sind Tests für das [Stapeln](../tests/tag-stack.test.ts) und für [Beginn und Ende](../tests/combat-client.test.ts) eines Kampfes. [Herkunft](CLEAN_ROOM.md)

## 2026-12-23 · Lesbare Schilder und Stufenaufstieg für alle

Bei großen Bossen lagen Name, Schaden und Meldungen übereinander, und auf Kampfabstand war der Name kaum zu lesen.

**Schilder.** Das [Schild](../src/render/mobs/mob-figures.ts) des gewählten Mobs behält seine Größe auf dem Bildschirm bis 16 Blöcke Abstand, die übrigen bis 7. Namen, Auftragszeichen und Sprechblasen von Mitspielern und Bewohnern [schrumpfen](../src/render/label-size.ts) dicht vor der Kamera, statt die eigene Figur zu verdecken.

**Zahlen.** Der [Kampftext](../src/ui/combat-text.ts) beginnt über dem Schild und fächert weiter auf. Was der eigenen Figur gleichzeitig geschieht, steht untereinander. Ist der Kopf eines Bosses oberhalb des Bildes, bleiben die Zahlen trotzdem sichtbar.

**Mitspieler.** Einen Stufenaufstieg sehen und hören jetzt alle in der Nähe, dazu nennt eine Meldung Namen und Stufe. Vorher erfuhr nur der Aufsteiger davon.

**Kleinigkeiten.** Gleiche [Beute](../src/ui/loot-feed.ts) zählt sich in einer Zeile zusammen. Breite Mobs [halten mehr Abstand](../server/room-mobs.ts), damit ihr Kopf nicht in der Figur steckt. Das Licht in den Händen blendet beim Zaubern aus der Ich-Sicht nicht mehr.

Ausprobiert in der Testarena mit zwei Figuren gleichzeitig, gegen Wölfe und den Urkeiler und in beiden Ansichten. `npm run typecheck` und alle 2.922 Vitest-Tests in 571 Dateien waren erfolgreich, mit einem Zeitlimit von 30 Sekunden je Test. Neu sind Tests für [Kampftext](../tests/combat-text.test.ts), [Beuteliste](../tests/loot-feed.test.ts) und [Schildgröße](../tests/label-size.test.ts).

## 2026-12-23 · Angreifer als Ziel und kleinere Raumklassen

Beim Ausprobieren der letzten Runde stand die Figur mehrere Sekunden unter Bissen, ohne dass ein Zielrahmen erschien. Wer kein Ziel hat, bekommt deshalb jetzt den Mob als [Ziel](../src/game/combat/combat-control.ts), der ihn trifft. Nach einem Sieg geht es so von selbst mit dem nächsten Angreifer weiter. Der [Schleier](../src/ui/defeat-veil.ts) nach einer Niederlage nennt den Sieger mit Stufe. Der Server kennzeichnet dafür auch bei Figuren den tödlichen Treffer.

[RoomMobs](../server/room-mobs.ts) war auf rund 1.240 Zeilen gewachsen. Das Füllen der Lager, das Laufen und das Melden an die Clients sind jetzt [eigene](../server/mob-camps-keeper.ts) [kleine](../server/mob-walk.ts) [Klassen](../server/fight-report.ts), am Verhalten ändert sich nichts. Übrig bleiben rund 880 Zeilen.

Geprüft mit `npm run typecheck` und den 349 Vitest-Tests in 46 Dateien rund um Raum und Kampf, dazu im laufenden Spiel mit einer Niederlage gegen zwei Wölfe und einem Sieg des Klingenwächters im Rudelkampf.

## 2026-12-23 · Feinschliff am Kampf nach dem Vorbild WoW

Frank wollte das Kampfsystem weiter abrunden, wieder mit World of Warcraft als Vorbild.

**Rahmen.** Figur und Ziel haben [Rahmen](../src/ui/unit-frame.ts) mit [Porträt](../src/ui/portraits.ts), nachlaufendem Lebensverlust, Zauberleiste und Effektsymbolen. Neu sind [Rahmen der Mitspieler](../src/ui/ally-frames.ts). Über den Mobs stehen [Name, Leben und Zauber](../src/render/mobs/mob-tag.ts), die Minimap zeigt sie als Punkte.

**Heilen im Team.** Der Client schickte bisher nie mit, wen der Quellhüter ansieht. Heilungen trafen deshalb immer die eigene Figur, obwohl Handbuch und Fähigkeitstext anderes versprachen. Jetzt geht die [Heilung](../src/game/combat/allies.ts) an den angesehenen, sonst an den am schwersten verletzten Mitspieler in Reichweite. Heilen ohne Gegner versetzt nicht mehr in den Kampfzustand.

**Ablauf.** Vier Fähigkeiten unterbrechen Zauber. Beim Klingenwächter ersetzt der [Ansturm](../src/game/rush.ts) die Herausforderung. Warum eine Fähigkeit nicht geht, steht sofort in Rot im Bild. Nach einer Niederlage fällt ein [Schleier](../src/ui/defeat-veil.ts), danach läuft das Spiel ohne Klick weiter.

**Erleben.** [Münzen](../src/render/combat/spoils.ts) fliegen aus der Beute zum Spieler, eine [Liste](../src/ui/loot-feed.ts) nennt den Rest. Mobs geben Laut, wenn sie angreifen. Bosse werden angesagt, und die Ansage verdeckt mit ihrem Kasten nicht mehr deren Kopf. Ein [Banner](../src/ui/place-banner.ts) nennt Inseln und Orte beim Betreten.

Das Berichten der Kampfereignisse liegt jetzt im eigenen [FightReporter](../src/game/combat/fight-reporter.ts), `CombatControl` ist dadurch ein Drittel kürzer. Das Protokoll steigt auf 94.

Ausprobiert wurde in einer Testarena im laufenden Spiel, auch mit zwei Figuren gleichzeitig. `npm run typecheck` war erfolgreich. Von 2.916 Vitest-Tests in 568 Dateien rissen 19 auf dem belasteten Rechner ihr Limit von fünf Sekunden. Zwölf davon bestanden im zweiten Lauf, die übrigen sieben mit längerem Limit, der langsamste brauchte knapp neun Sekunden. Keiner der 19 prüft den Kampf. Neu sind Tests für [Mitspieler](../tests/ally-watch.test.ts), [Ansturm](../tests/rush.test.ts) und [Münzen](../tests/spoils.test.ts), dazu Fälle für [Client](../tests/combat-client.test.ts) und [Raum](../tests/mob-room.test.ts). Den Klang hat niemand angehört. [Herkunft](CLEAN_ROOM.md)

## 2026-12-22 · Kämpfe mit mehr Wucht

Das Kampfsystem wirkte auf Frank noch nicht richtig, die Effekte waren ihm zu schwach. Als Vorbild nannte er World of Warcraft. Im alten Stand zauberte die Figur mit hängenden Armen und ohne Waffe, ihr Rücken verdeckte den Gegner, und Schaden erschien, bevor das Geschoss ankam.

**Figuren.** Jede Klasse zieht im Kampf ihre [Waffen](../src/render/combat/class-weapons.ts), auch in der Ich-Sicht. [Hiebe, Schüsse und Zauber](../src/render/characters/fight-poses.ts) bewegen den Oberkörper, die Beine laufen weiter. Die [Kamera](../src/game/follow-camera.ts) rückt im Kampf nach hinten, oben und zur Seite.

**Effekte.** Jede Schadensart hat eigene [Farben und Formen](../src/render/combat/ability-looks.ts): Schweife, Bögen, Bodenringe, Blitze, Eis, Licht auf der Umgebung. Zauber sammeln sichtbar Kraft. Brand, Frost, Ranken und Schilde bleiben am Ziel, solange sie wirken. Zahl, Klang und Zucken folgen erst beim Einschlag. Feuer, Frost, Sturm, Gift, Klinge und Bogen [klingen](../src/game/sound/combat-sounds.ts) verschieden.

**Ablauf.** Treffer mit dem Grundangriff schenken manchmal einen [Glücksmoment](spielhandbuch.md#klassen-und-kämpfe), der eine starke Fähigkeit kostenlos und sofort macht. Der Raum beantwortet eine gedrückte Taste sofort statt mit dem nächsten Schritt. Dafür steigt das Protokoll auf 93.

**Anzeige.** Die Tasten tragen die Farbe ihrer Schadensart, leuchten bei Glück und färben sich rot, wenn das Ziel zu weit weg ist. Der Zielrahmen zählt Effekte herunter. Die Werkzeugleiste steht im Kampf klein in der Ecke, damit die Figur frei bleibt.

Alle vier Klassen wurden im laufenden Spiel in beiden Ansichten gegen Wölfe ausprobiert, Klingenwächter und Leyweber auch gegen den Urkeiler. Dabei fielen ein unsichtbarer Bogen, zu flache Klingenbögen und eine überladene Leiste auf, alle drei sind behoben. `npm run typecheck` und die Builds für Web und Server waren erfolgreich, ebenso 2.896 Vitest-Tests in 565 Dateien. Zwei Inseltests rissen auf dem stark belasteten Rechner ihr festes Zeitlimit und bestanden in einem weiteren Lauf, einer davon erst mit längerem Limit. Neu sind Tests für [Effekte](../tests/fight-effects.test.ts) und [Haltungen](../tests/fight-poses.test.ts). Klang und Bildrate wurden nicht beurteilt, weil die GPU anderweitig belegt war. [Herkunft](CLEAN_ROOM.md)

## 2026-12-22 · Schnellerer Start, mehr Klang und Spielgefühl

Frank bat um kürzere Lade- und Renderzeiten sowie Feinschliff an Geräuschen und Gameplay.

**Laden.** Vier [Worker](../src/render/materials/atlas.worker.ts) malen den Blockatlas gemeinsam und neu nur noch, wenn sich eine Oberfläche ändert. Vorher hielt er den Browser bei jedem ersten Start nach einem Update über zwei Sekunden an. Der [Web-Build](../tools/precompress.ts) legt gzip-Fassungen ab, Three.js und die Figurennetze liegen in eigenen Dateien. Beim Laden wartet das Spiel auf den Grafiktreiber, bevor es ein Bild zeichnet ([ShaderGate](../src/render/shader-gate.ts)). Die Shader der Wasserspiegelung entstanden bisher doppelt. Hinter dem Ladebildschirm übernimmt der [ChunkManager](../src/world/chunk-manager.ts) mehrere Netze je Bild. Neue Mobs [erscheinen](../src/render/arrivals.ts) erst, wenn ihre Shader fertig sind.

**Klang.** Beim Abbauen klingt jeder Schlag nach dem Material und löst kleine Splitter. Kampfgeräusche schwanken leicht in der Tonhöhe, kritische Treffer klingen schwerer. Schläge ins Leere, besiegte Mobs, Absprung, Gleitschirm, Fahrtwind, Kisten, Platzwechsel und Aufträge haben eigene Geräusche.

**Spielgefühl.** Ein Sprung zählt auch [knapp hinter einer Kante oder kurz vor der Landung](../src/game/jump-timing.ts). Das [Sichtfeld](../src/game/view-feel.ts) weitet sich mit dem Tempo, und harte Landungen federn nach. Bei reduzierter Bewegung entfällt beides. Verlorenes Leben färbt den Bildrand rot.

Nebenbei fiel auf, dass der Client Releases mit mehr als 128 Dateien [verwarf](../src/update/release.ts). Der Build hatte schon 135, die Update-Meldung im Spiel blieb deshalb aus. Die Grenze liegt jetzt bei 1.024.

Eine Weltgenerierung auf der GPU wurde geprüft und verworfen. Geprüft mit `npm run typecheck`, den Builds für Web, Desktop und Server, 2.872 Vitest-Tests in 563 Dateien und Läufen im Browser. Zwei Inseltests rissen unter hoher Rechnerlast ihr Zeitlimit und bestanden jeweils in einem weiteren Lauf. Kampf, Aufträge und Gleitschirm wurden nicht von Hand durchgespielt. [Messwerte](VERIFICATION.md#start-klang-und-spielgefühl)

## 2026-12-19 · Gleitschirm bleibt auf Monden geschlossen

Durch die hohen Sprünge ließ sich der Gleitschirm auf Monden vom flachen Boden aus öffnen, obwohl es dort keine Luft gibt. Damit kam man so schnell voran, dass die Sprünge selbst kaum zählten. Auf Franks Entscheidung hin lässt die [Spielerphysik](../src/game/player.ts) ihn dort jetzt geschlossen. Wer **F** drückt, erfährt den Grund, und der Tastenhinweis am Bildschirmrand entfällt. Die Inselerfolge fürs Gleiten wären auf Monden nicht mehr erreichbar. Das [Journal](../src/game/achievements/journal.ts) blendet sie dort aus.

Geprüft mit `npm run typecheck`, den Builds für Web und Server und allen 2.852 Vitest-Tests in 559 Dateien. Neu sind ein [Schwerkrafttest](../tests/moon-gravity.test.ts), der den Schirm über Insel und Mond öffnet, und ein [Erfolgstest](../tests/achievements.test.ts). Im laufenden Spiel wurde die Sperre noch nicht ausprobiert. [Ergebnisse](VERIFICATION.md#mondfundorte-mit-generator-97)

## 2026-12-19 · Schwerkraft auf den Monden

Frank wünschte sich, dass man auf den Monden höher springt und langsamer fällt. Alle Monde haben jetzt [30 Prozent der Inselschwerkraft](../src/world/moon/gravity.ts). Ein Sprung steigt knapp vier Blöcke hoch und dauert rund zwei Sekunden. Mit einem echten Sechstel der Schwerkraft wären es fast sieben Blöcke gewesen. Damit käme man über die Mauern vieler Fundorte und direkt in obere Stockwerke. Auch lose Blöcke, Splitter und die Sprungbewegung der Figuren folgen dem neuen Wert. Inseln bleiben unverändert.

Die [Schwerkrafttests](../tests/moon-gravity.test.ts) vergleichen Insel und Mond. Die Rundgänge durch die Mondfundorte laufen jetzt ebenfalls mit Mondschwerkraft. [Ergebnisse](VERIFICATION.md#mondfundorte-mit-generator-97) · [Aufbau](ARCHITECTURE.md)

## 2026-12-19 · Fundorte für die fünf Mondbiome

Die neuen Monde waren bis auf die Raumstation leer. Auf Franks Wunsch hat Generator 97 jetzt [20 Entwürfe](../src/world/moon/prefabs/catalog.ts), vier je Biom. Jeder Mond trägt ein Wahrzeichen, zwei größere Bauten und drei Formen eines kleinen Fundorts. Die [Stillen und die Expedition der Wanderstern](inselwelt.md#fundorte-auf-den-monden) verbinden alle Monde zu einer Geschichte.

Die ersten Fassungen zeigten Schwächen. Auf zwei Rostplateaus fehlte der Sternwal, weil kein Gelände eben genug war. Etwa die Hälfte der Fundorte dort war zu Fuß nicht zu erreichen. Bei 15 Entwürfen fielen Teile herunter, sobald die Blockschwerkraft lief. Eine [Vermessung des ganzen Mondes](../src/world/moon/prefabs/survey.ts) lenkt die Platzierung jetzt auf erreichbares Gelände, und alle Entwürfe bleiben stehen. In drei Bauten konnte man in eine Grube ohne Ausweg geraten. Das ist behoben.

Geprüft mit den [Fundorttests](../tests/moon-prefabs.test.ts), je einem Testlauf pro Biom, Aufnahmen aller Fundorte aus der [Prüfszene](../scenes/mondfundorte.ts) und zwei unabhängigen Durchsichten. `npm run typecheck`, die Builds für Web und Server und alle 2.850 Vitest-Tests in 559 Dateien waren erfolgreich, auch mit der neuen Mondschwerkraft. Mit voller Parallelität riss ein bestehender Inseltest sein Zeitlimit von zehn Sekunden, einzeln braucht er rund sechs, genau wie vor der Änderung. [Messwerte](VERIFICATION.md#mondfundorte-mit-generator-97) · [Herkunft](CLEAN_ROOM.md)

## 2026-12-18 · Mondgelände beim Spielen

Auf einem Mond mit Glutgräben erschienen Wasser, Bäume und die Titanic. Die Karte zeigte das richtige Biom, doch der Client übergab dem [Chunk-Worker](../src/world/chunk.worker.ts) die Inselpalette für das Vulkanbiom. Vorschau, Karte, Fernansicht und begehbare Blöcke verwenden jetzt dieselben [Geländedaten](../src/world/terrain.ts). Auf Monden überspringt das Spiel die Suche nach Inselbauwerken. Beim Erstellen und Zurücksetzen einer Insel lassen sich keine Mondbiome vorgeben.

Der [Regressionstest](../tests/chunk-streaming.test.ts) fand vor der Korrektur Rumpfplatten im Kratermeer. Jetzt bleibt der Dampfer bei gleichem Seed auf der Erde. In der macOS-App wurden alle fünf Biome, die frühere Fehlerstelle, der Hin- und Rückflug und der Start mit leerem Spielstand geprüft. Erfolgreich waren auch `npm run typecheck`, die Builds für Web, Desktop und Server, der Pakettest sowie alle 2.763 Vitest-Tests in 552 Dateien. [Ablauf der Prüfung](VERIFICATION.md#mondreisen-mit-generator-96)

## 2026-12-18 · Schneller Start mit gespeicherten Inseln

Nach **Lokal spielen** blieb das Menü bei elf gespeicherten Inseln fast zwei Minuten sichtbar. Der Server erzeugte für die Kistenprüfung schon vor dem Öffnen des Spielfensters Gelände auf jeder Insel. Der [Spielspeicher](../server/room-store.ts) der Desktop-App baut das Verzeichnis jetzt aus den Insel- und Charakterdaten auf. Beim Betreten prüft er die Kisten der gewählten Insel. Haben sich mehrere Kisten verschoben, nutzt die [Prüfung](../src/save/saved-chests.ts) die einmal erzeugten Geländespalten weiter.

Mit einer Kopie desselben Spielstands antwortete der Server nach weniger als einer Sekunde. Über das Spielmenü gelang der Beitritt auf eine Insel mit 6.144 × 7.680 Blöcken bis zur steuerbaren Figur. Geprüft mit `npm run typecheck`, den [Regressionstests](../tests/generated-chest-save.test.ts), dem signierten macOS-Paket und dem [Pakettest](../tools/check-desktop.mjs). [Messwerte und Ablauf](VERIFICATION.md#start-mit-gespeicherten-inseln)

## 2026-12-18 · Mondreisen im Spielbetrieb

Bei einem beschädigten Mondspielstand verweist die Meldung jetzt auf die Raumstation. Der [Wiederherstellungstest](../tests/rocket-travel.test.ts) prüft, dass Seed, Biom und die Verbindung der Insel erhalten bleiben und man sofort zurückfliegen kann. Im Webclient wurden Seekarte, Flugplan, Mondkarte, Abflug, Landung und ein übersprungener Rückflug geprüft. Die [Abnahme](VERIFICATION.md#mondreisen-mit-generator-96) hält auch die Prüfung mit zwei gleichzeitig reisenden Spielern fest.

`npm run typecheck`, die Builds für Web, Desktop und Server, alle 2.758 Vitest-Tests in 552 Dateien und die sechs Rust-Tests waren erfolgreich. Die 66 Tests rund um Gelände, Stationen, Flug, Karten und Netzwerk liefen zusätzlich separat. Vite weist weiterhin auf Pakete über 500 kB hin.

## 2026-12-18 · Abflug, Orbit und Landung

Die [Rakete](../src/render/rocket.ts) hebt mit Triebwerksstrahl und Staub aus der Spielwelt ab. Der [Flug](../src/game/rocket-flight.ts) überbrückt das Laden mit einem Kameraschwenk im Orbit und endet mit dem Abbremsen über der Zielrampe. Der [Triebwerksklang](../src/game/sound/rocket-engine.ts) folgt dem Schub. An Bord lässt sich die Kamerafahrt per Leertaste überspringen. Der Flugplan und die Karten helfen beim Auffinden der Station und beim Auswählen des Rückwegs.

Beim Start neben dem Gerüst konnte die Kamera durch Stationsblöcke laufen. Für solche Blickwinkel beginnt die Fahrt am freien Zugang. Die [Kameraprüfung](VERIFICATION.md#mondreisen-mit-generator-96) über 2.898 Startpositionen ergab danach keine Kollisionen. Eine zusätzliche Aufnahme der Bootsfahrt zeigte, dass das Ausblenden der Küste auch das Ruderboot ausgeblendet hatte. Nach der Korrektur blieben Boot und Figur auf offener See sichtbar. Geprüft mit den [Flugtests](../tests/rocket-flight.test.ts), WebGL 2, WebGPU und einem vollständigen Hin- und Rückflug im gebauten Webclient. [Bilder der Reise](inselwelt.md#mit-der-rakete-zum-mond)

## 2026-12-18 · Fünf Mondbiome und Stationen

Generator 96 baut auf einem Teil der Inseln einen geschützten Seitensteg. Jeder Mond erhält genau eines der [fünf neuen Biome](../src/world/moon/landscape.ts). Die zentrale [Raumstation](../src/world/moon/lunar-base.ts) variiert Kuppeln, Antennen, Turm, Farben und Solarfelder nach Seed. Die Rakete behält überall dasselbe Modell. Die [Asset-Herkunft](CLEAN_ROOM.md) und die [Prüfszene](../scenes/mondreise.ts) dokumentieren die neuen Inhalte.

Für einen sicheren Zugang wurden die Wege auf 840 Inseln und die Standplätze für acht Personen geprüft. Eigene Tests vergleichen die fünf Höhenprofile und Oberflächen mit der Karte, prüfen die Anordnung der Solarpaneele und verhindern, dass die Schwerkraft die Kollisionshülle löst oder der Renderer sie als Blöcke zeichnet. [Ergebnisse](VERIFICATION.md#mondreisen-mit-generator-96)

## 2026-12-18 · Dauerhafte Flugverbindungen

Damit mehrere Inseln dasselbe Ziel entdecken können, speichert das [Reisenetz](../src/world/island-network.ts) pro Insel genau eine Verbindung und liest sie für Rückflüge in Gegenrichtung. Protokoll 92 ergänzt den Start mit und ohne bekannten Zielcode. Der Server prüft Standplatz, Route und Belegung. Er sichert den ersten Zielcode vor dem Laden des neuen Raums, damit gleichzeitige Starts dieselbe Verbindung nutzen.

Die [Routentests](../tests/moon-routes.test.ts) und [Spielraumtests](../tests/rocket-travel.test.ts) prüfen Erstflüge, gespeicherte Ziele, unzulässige Routen, freie Plätze, den Start unmittelbar nach einer Bewegung und den Erhalt der Verbindung beim Zurücksetzen der Insel. Zwei Clients am lokalen Rust-Server erreichten denselben Mond. Nach dem Neustart wurden beide Rückflugziele mit einer zweiten gespeicherten Verbindung geprüft.

## 2026-12-17 · Inselfundorte und Umstiege mit slop3.js 0.30.0 zusammengeführt

Während die neuen Umstiege entstanden, zog die Streckenberechnung nach slop3.js um. Die [Halteplanung](../src/world/metro/insert-stop.ts) fügt die Besuche für Hin- und Rückfahrt weiterhin in Browsercraft ein. Die Bahnsteigtreppen verwenden jetzt denselben Voxel-Pinsel wie die übrigen Bahnbauten. Für die Säulen am Ufer und die Sporenlichtung gelten die Fundorte aus dem überarbeiteten Inselkatalog.

Geprüft mit `npm run typecheck`, Client- und Server-Build, dem [Kataloglauf über 94 Inseln](../tests/prefab-atlas.test.ts) und [neun Szenenprüfungen](VERIFICATION.md#umsteigen-an-u-bahn-kreuzungen-mit-generator-95). Alle 501 Fundorte stimmten. Vite meldete beim Client-Build weiterhin Chunks über 500 kB.

## 2026-12-17 · Spielsysteme und Grafikadapter für slop3.js

Physik, Eingabe, Navigation und Audio sollen sich auch in anderen Spielen einzeln einsetzen lassen. [slop3.js 0.30.0](https://github.com/frankhildebrandt/slop3.js/commit/9232d0d4b647d0448609a05cc07fdc2133c33d82) übernimmt dafür [121 Bausteine](slop3.md), einschließlich Simulation, Gelände, Animation, Voxelverarbeitung und Bildpässen auf WebGL 2 und WebGPU. Die konkreten Regeln für Inseln, Figuren, Gegenstände und Spielstände bleiben bei Browsercraft. Die [Werkstatt](werkstatt.md#spielsysteme-in-slop3js-ausprobieren) führt durch zwölf neue Szenen und die interaktiven Beispiele.

Damit Client und Server dieselbe Simulation ausführen, prüft [der Typcheck](../tools/check-core.ts) auch den erreichbaren portablen Framework-Quelltext ohne Browser- oder Server-APIs. Der Produktionsserver erhält die benötigten Funktionen über den Build. Das native Gelände verwendet die Sampler bei einem Wechsel der Anisotropie erneut.

Der Bildvergleich deckte eine vertauschte Reihenfolge an zwei Wasserecken während der Auslagerung und eine bereits bestehende veraltete WebGPU-Texturbindung beim Profilwechsel auf. Beide Fälle haben Regressionstests. Der WebGPU-Lichtpass erhält bei fehlender Schattenkarte eine Tiefentextur mit einem Sample. Zwei Prüfszenen verwenden aktualisierte Inseln, auf denen ihre Bauwerke wieder vorkommen. Für Windows entpackt der Desktop-Workflow das Paket mit dem vorhandenen Systemprogramm `tar`, weil der vorherige Lauf an fehlendem `unzip` scheiterte.

Die [Abnahme](VERIFICATION.md#spielsysteme-und-grafikadapter) umfasst den Typcheck, 2.442 Browsercraft-Tests, sechs Rust-Tests, 1.600 Framework-Tests und die Web-, Server- und Desktop-Builds. Zusätzlich liefen ein macOS-Pakettest, ein Mehrspielertest mit Neustart, Stichproben zu Simulation und Ton sowie ein Bildvergleich auf beiden Renderern. Die Website bestand die Prüfungen für 79 Szenen und 400 Beispiele.

## 2026-12-17 · Vom Zug zum Anschlussgleis

Bei beidseitig geöffneten Türen verwendete der Server noch die Blickrichtung vom Einsteigen. Mit Protokoll 91 sendet der Client beim Aussteigen den aktuellen Blick mit. Der Server prüft den Wert und wählt selbst eine freie Tür und einen sicheren Platz auf dem Bahnsteig. Die Anzeige im Wagen hilft beim Umdrehen. An der Bahnsteigkante stehen Linie, Gleis und nächster Halt schon vor der Einfahrt.

An der direkten Treppe zeigen die Schilder zur Anschlusslinie und auf der Rückseite die Fahrtrichtung. In längeren Gängen verbinden Messingstreifen die Treppen. Bei zwei dicht aufeinanderfolgenden Abzweigen fehlte am ersten Schild eine Linie. Jetzt stehen am Treppenabsatz beide Linien mit ihren Richtungspfeilen.

Die [Fahrgasttests](../tests/metro-passengers.test.ts) prüfen über den Spielserver den Wechsel von U1 zu U3 über die Treppe und von U3 zu U2 über den gemeinsamen Bahnsteig. Die [Tests zu den Verbindungsgängen](../tests/metro-passages.test.ts) prüfen den Abzweig im Smaragdtal und den Weg in Nordhöhe mit der Spielfigur in beiden Richtungen. In der [Prüfszene im Smaragdtal](../scenes/ubahn-abzweig.ts) zeigten die Pfeile aus Richtung U2 aufeinander zu. Die Schilder ordnen die Ziele jetzt von links nach rechts an. Die Szenen `ubahn-kreuzung`, `ubahn-verbindung`, `ubahn-abzweig` und `ubahn-umstieg` wurden aus Fahrgastsicht geprüft. Acht neue [Spielbilder](inselwelt.md#an-einer-linienkreuzung-umsteigen) zeigen die Wege.

Die Nachprüfung auf 1.790 Inseln bestätigte die Fußwege an 7.414 Umsteigebahnhöfen und die Ziele an 10.261 Treppenabsätzen. Die 51 zuvor unvollständigen Schilder nannten beide Anschlüsse. Zum Abschluss bestanden `npm run typecheck`, die 97 U-Bahn-Tests, der vollständige Vitest-Lauf mit 2.719 Tests in 544 Dateien, der zusätzliche Kataloglauf mit 501 Fundorten auf 94 Inseln, `npm run build`, `npm run build:server` und `git diff --check`. Vite meldete beim Client-Build Chunks über 500 kB.

## 2026-12-17 · Bahnhöfe an Linienkreuzungen

Bisher konnte die Ringlinie unter einer anderen Linie hindurchfahren, ohne dass dort ein Wechsel möglich war. Generator 95 sucht nach der Streckenplanung die Kreuzungen beider Richtungsgleise, nutzt passende Halte in der Nähe und ergänzt fehlende Bahnsteige in beiden Fahrtrichtungen. Übereinanderliegende Bahnsteige bekommen nach Möglichkeit eine direkte Treppe mit Durchgang zu beiden Gleisen. Versetzte Bahnsteige teilen sich einen Verbindungsgang. Reine Umsteigebahnhöfe erscheinen auf der Karte ohne erfundenen Straßenausgang.

An Küsten und unter Seen konnten Rampen in den Haltebereich ragen. Die Höhenplanung hält alle drei Wagen am Bahnsteig auf einer Höhe und berücksichtigt den Gewässergrund, die darüberliegende Strecke und die Länge der Treppe. Die [Kreuzungstests](../tests/metro-crossings.test.ts) prüfen unter anderem Nordrücken und Südkamm auf der Stadtinsel `urban:Kiesel`. Die [Wassertests](../tests/metro-water.test.ts) prüfen auch ein enges Archipel und einen Bogen über einem tieferliegenden Bahnhof. Die [Abnahme](VERIFICATION.md#umsteigen-an-u-bahn-kreuzungen-mit-generator-95) beschreibt die Inselstichproben.

## 2026-12-17 · Wege zu den neuen Fundorten

Bei der Suche nach einem Anschluss prüfte die Wegplanung für jede Brücken- und Tunnelvariante erneut denselben Untergrund. Während der Planung merkt sie sich nun neben der begehbaren Oberfläche auch die Höhe für Fundamente. Auf Eis und im Wasser bleiben die beiden Werte getrennt. Die Bauplatzsuche bricht die Messung ab, sobald der Höhenunterschied zu groß ist.

Auf 112 dicht erschlossenen Inseln blieben nach der Änderung der Wegplanung alle 309.487 Wegzellen und die Positionen, Drehungen und Höhen von 1.787 Bauwerken gleich. Die Zahl der Aufrufe von `Terrain.surface` sank von 27.711.889 auf 5.394.874. Die [Abnahme](VERIFICATION.md#insel-prefabs-mit-generator-94) beschreibt den Vergleich.

Zum Abschluss bestanden `npm run typecheck`, alle 2.689 Vitest-Tests in 541 Dateien, der zusätzliche Kataloglauf über 94 Inseln, `npm run build`, `npm run build:server` und `git diff --check`. Vite meldete beim Client-Build Chunks über 500 kB. Beim erneuten Vergleich aller 336 Inseln in drei Dichten blieben die Fundorte nach der Optimierung unverändert.

## 2026-12-17 · Prüfszenen und Fundorte für Generator 94

Nach der Neuverteilung blieben alte Prüfszenen teils vor leeren Bauplätzen stehen. Die Szenen verwenden wieder Inseln mit den gesuchten Entwürfen. Die [Kamera für regionale Bauten](../tools/scenes/prefab-view.ts) sucht einen freien Blick um Stämme und Felswände herum. Das [Verzeichnis](prefab-katalog.md) führt alle 501 Entwürfe mit Namen, ID, Biom, Seed, Größe, Form und Koordinaten auf. Die Bildreihen zu den [regionalen Bauformen](prefab-toolkit.md#regionale-bauformen) und zur [Zweiradmühle](inselwelt.md#zweiradmühle-am-klopfstein) zeigen die aktuellen Inseln.

Geprüft mit der Szenenwerkstatt und dem [Katalogtest](../tests/prefab-atlas.test.ts). Auf 94 Inseln aus 56 Biomen stimmten alle 501 Einträge. 506 Zugänge, 353 Truhen und 263 Arbeitsplätze blieben im erzeugten Gelände erhalten. Beide Mühlenvarianten ließen sich mit Korn aus der Truhe betreiben. Der [Prüfbericht](VERIFICATION.md#insel-prefabs-mit-generator-94) trennt die Kontrollen im Gelände von den Modelltests.

## 2026-12-17 · Möbel, Vorräte und Wasser um Bauteile

Krüge standen auf Truhendeckeln, Geschirr schwebte über halben Regalbrettern und in breiten Zeltlagern ersetzte ein Hering den Sockel des Wasserkrugs. Die Vorräte stehen jetzt auf passenden Arbeitsplatten, Kisten und Borden. In der Brandungsgalerie bleibt der Laufgang frei. Im Riff erzeugen vollständig umspülte, durchlässige Bauteile keine trockenen Taschen im Wassernetz mehr.

Geprüft mit den [Möbeltests](../tests/prefab-furniture.test.ts), den Tests für [Zeltlager](../tests/wayside-camp.test.ts), Brandungsgalerie, Mühle, Weberei, Hospiz und [Riffwasser](../tests/reef-water.test.ts) sowie Aufnahmen der [Innenräume](prefab-toolkit.md#sitzgruppen-und-bewohnte-räume). Eine gesonderte Prüfung der Auflageflächen in 132 Aufbauten je Entwurf fand nur die absichtlich über der Bank hängende Glocke des Uferpavillons.

## 2026-12-17 · Regionale Bauformen und Häuser am Hang

Viele Bauwerke unterschieden sich fast nur durch die regionalen Materialien. 106 von 112 regionalen Entwürfen erhalten je nach Nutzung eigene Dächer, Stuben, Terrassen, Ofenanlagen, Höfe oder Anleger. Auch Bergunterkünfte, Warten, Steinbögen und Waldlichtungen wurden überarbeitet. An steilen Hängen gliedern Pfeiler und tiefer liegende Mauerfelder die hohen Sockel. Zwei begehbare Aussichtsebenen ergänzen die Berghütten.

Geprüft mit den Tests für [Bauformen](../tests/prefab-shapes.test.ts), [Treppen und Fundamente](../tests/prefab-approaches.test.ts), [begehbare Routen](../tests/prefab-routes.test.ts) und [Bauteile](../tests/prefab-support.test.ts). Die 112 regionalen Entwürfe waren in der Szene `biom-fundorte` zu finden. Die [Kleine Almhütte](szenenbilder/almhuette/3/huette.webp) zeigt die Pfeiler am Steilhang.

## 2026-12-16 · Bauplätze im fertigen Gelände geprüft

Ein Olivenbaum am Bogenhof versperrte die Treppe und eine oberirdische U-Bahn-Zufahrt schnitt durch das Wanderermal. Baumkronen halten jetzt die eingetragenen Zugänge frei. Der Stationsbau berücksichtigt die Strecke, die ein Zug bis unter das nächste Fundament zum Abtauchen braucht. Die Windwehr meldet ihren Zugang erst vor dem erhöhten Hof an. Leuchtmoos und sein Prüfpunkt entstehen in einem Schritt, damit beim Versetzen weder eine Stütze noch der Fundort verloren geht.

Geprüft an Bogenhof, Wanderermal und Windwehr mit den [Zugangstests](../tests/prefab-clearance.test.ts), über alle Bauarten mit dem [Halt der Bauteile](../tests/prefab-support.test.ts) und auf den 94 Inseln im [Katalog](prefab-katalog.md). An allen 501 Beispielen blieben die festen Bauteile, 353 Truhen, 263 Arbeitsplätze und die damals 495 eingetragenen Zugänge erhalten.

## 2026-12-16 · Außenposten, Ufer und Tauchplätze neu gebaut

Alle 50 [Außenposten](../src/world/prefabs/island/definitions/field/outpost/plans) erhielten eigene Bauformen, Ortsgeschichten und Vorräte. Zuvor wiederholten sich acht Grundmuster und dieselbe Geschichte. 63 Küsten- und Wasserentwürfe ohne eigene Varianten erhielten neue Baupläne. Stufen und Stützen folgen dem Ufer, Riffe wachsen vom Grund und in den Ruinen kann man durch geflutete Gänge schwimmen. Weitere Arbeiten betrafen Leitern, Dächer, Stege, Arbeitsplätze der Bewohner und ursprünglich schwebende Bauteile.

Geprüft mit `npm run typecheck`, den Vitest-Prüfungen für Außenposten, Küstentreppen, Leitern, Wracks, Tauchwege und Bewohner sowie dem Vergleich aller 128 Bauarten in acht Aufbauten je Entwurf. Die Spielsteuerung erreichte die Aussichtsebenen der Küstenwarten und durchschwamm die Gassen der acht versunkenen Anleger. Die [Feldstudie](prefab-katalog.md#feldstudie) zeigt 14 Fundorte mit ihrem Gelände.

## 2026-12-16 · Fundorte auf den Inseln verteilt

Generator 94 gewichtet die [Bauarten pro Standort](inselwelt.md#zwischen-inseln-reisen), sucht länger nach geeignetem Land und schließt doppelte gewöhnliche Entwürfe aus. Spätere Einträge regionaler Listen erhalten auch bei normaler Dichte eine Chance. Zufallsstädte und Gipfelziele konnten vorher die Wahl eines einzelnen Fundorts übergehen. Auch die Höhe fertiger Riffe zählt jetzt bei der Standortprüfung.

Geprüft mit `npm run typecheck`, Vitest für Platzierung, Inseln, Expeditionen und Wege sowie je zwei Inseln in allen 56 Biomen. In der Stichprobe mit `~vereinzelt` hatten danach alle 112 Inseln genau einen regionalen Fundort. Der Vergleich der Wegsteigungen verwendet die beiden betroffenen Generatorstände 88 und 89, damit sich die Ziele zwischen den Messungen nicht verschieben.

## 2026-12-15 · Grafik und neue Biom-Bauwerke zusammengeführt

Vor der nächsten Auslagerung wurden die Grafikänderungen mit den vierzehn neuen [Biom-Bauwerken](inselwelt.md#glockenturm-im-lavastrom) zusammengeführt. Der [Spielstandtest](../tests/s3-save.test.ts) prüft die Inhalte der Truhen sowohl nach einem Generatorwechsel als auch nach der Wiederherstellung einer beschädigten Insel.

Die [gemeinsame Prüfung](VERIFICATION.md#gemeinsame-prüfung-von-grafik-und-biom-bauwerken) umfasste den Typcheck, 2.433 Tests in 531 Dateien, die Web-, Desktop- und Server-Builds sowie einen Serverstart mit reinen Produktionsabhängigkeiten. Alle Prüfungen bestanden.

## 2026-12-15 · Wetter, Meer und Licht in slop3.js

[slop3.js 0.29.0](https://github.com/frankhildebrandt/slop3.js/commit/daa1a26a537871e15835e465636cfca35023a598) übernimmt 20 weitere Module aus Browsercraft. Ziel war es, wiederkehrende Berechnungen für Wetter, Meer und Beleuchtung zu vermeiden und die Darstellung beizubehalten. Das verschiebbare Wetterraster nutzt überlappende Zellen, das Meer behält die Grenzen der geladenen Spalten und der Licht-Worker erhält nur geänderte Spalten. Innerhalb der Welt prüfen Renderer und Worker die Grenzen einmal pro Lichtfeld. Die [Architektur](ARCHITECTURE.md#slop3js) ordnet die 16 unabhängigen Module und vier Three.js-Adapter ihren Aufrufern zu.

Die [Werkstatt](werkstatt.md#wetter-meer-und-licht-ausprobieren) verbindet fünf neue Szenen mit den 20 interaktiven TypeScript-Beispielen. In Electron kostete das Verschieben des Regenrasters um drei Zellen 89 % weniger CPU-Zeit. Die Auswahl aus 512 Lichtquellen benötigte 52 % weniger CPU-Zeit. Die [Abnahme](VERIFICATION.md#wetter-meer-und-licht-in-slop3js) enthält die Messungen für alle drei Laufzeiten und den Mehraufwand beim isolierten Spaltenzugriff.

Geprüft mit `npm run typecheck`, 196 gezielten und allen 2.377 Browsercraft-Tests sowie Web-, Desktop- und Server-Build. Im Framework bestanden 1.226 Tests. Die Prüfung der Website umfasste 67 Szenen mit beiden Grafikpfaden und 279 Vorschauen. In den Spielaufnahmen waren 5.375 von 5.376 Bildern pixelgleich, darunter alle 768 HiRes-Bilder. Bei einem Pixel im WebGPU-Küstenflug unterschieden sich Rot und Grün um jeweils eine Stufe. Die zweite Variante trat auch mit der Vorversion auf.

## 2026-12-15 · Chunk-Streaming und Voxelnetze in slop3.js

Damit sich große Voxelwelten zügiger laden lassen und andere Projekte die Bausteine einzeln verwenden können, übernimmt [slop3.js 0.28.0](https://github.com/frankhildebrandt/slop3.js/commit/cf40905f32c6964e0f817b8a39f562ea04ffdff3) 16 CPU-Module und vier Three.js-Adapter. Browsercraft verwendet alle 20 direkt. Die [Chunkverwaltung](../src/world/chunk-manager.ts) nutzt die Reihenfolge eines gleich geformten Ladefensters erneut. Der [Mesher](../src/world/mesher.ts) überspringt verdeckte Flächen und bereitet gemischten Meeresboden abschnittsweise auf. Der [Bodennebel](../src/render/mist-floor.ts) verwendet die bereits gefundene Niederschlagsspalte.

Die [Werkstatt](werkstatt.md#chunk-streaming-und-voxelnetze-ausprobieren) zeigt fünf neue Galerieszenen mit Scrollsteuerung. Alle 20 Module lassen sich im Browser zusammen mit ihrem TypeScript-Code ausprobieren und über die lokale Agenten-CLI abrufen.

Geprüft mit `npm run typecheck`, 293 gezielten Tests, allen 2.369 Browsercraft-Tests sowie Web-, Desktop- und Server-Build. Im Framework bestanden 1.145 Tests und die Geräteprüfung für alle 62 Szenen und 259 Beispiele. Die [Abnahme](VERIFICATION.md#chunk-streaming-und-voxelnetze-in-slop3js) erfasst 577 identische Geländeabschnitte, 3.838 von 3.840 pixelgleiche Spielbilder und die Kontrollläufe zu den Abweichungen. Bei 36 Spalten sank die Zeit im Desktop-Worker im Median von 136,15 ms auf 76,30 ms.

## 2026-12-15 · Vegetation und Voxelbauten in slop3.js

Damit sich Vegetation und veränderliche Voxelmodelle auch in anderen 3D-Projekten verwenden lassen, übernimmt [slop3.js 0.27.0](https://github.com/frankhildebrandt/slop3.js/commit/5ef02ed0491b2d77e82e8bef394c5a629c9efae6) acht CPU-Module und zwei Three.js-Adapter. In Browsercraft bleiben Baumarten, Farben, Bewuchs, Blockregeln und das Einbinden der Worker. Die sieben betroffenen Quelldateien sind zusammen 247 Zeilen kürzer.

Die [Bauminstanzen](../src/render/distant-trees.ts) berücksichtigen bei starker Neigung die tatsächliche Ausdehnung des Modells. Die [Gebäudeübersicht](../src/render/distant-constructions.ts) akzeptiert nur Antworten auf den noch gültigen Auftrag. Ein Test reproduziert den früheren Fehler mit einer doppelten Worker-Antwort. Die [Werkstatt](werkstatt.md#vegetation-und-voxelbauten-ausprobieren) zeigt alle zehn Module an einer Lagune, einer Wiese und einer schwebenden Burg.

Die [Abnahme](VERIFICATION.md#vegetation-und-voxelbauten-in-slop3js) bestätigt identische Geometrie- und Instanzdaten. Gegenüber 0.26.0 waren 2.879 von 2.880 Full-HD-Bildern pixelgleich. In einem WebGPU-Bild wichen vier Pixel um höchstens eine Farbstufe ab. Alle vier Wiederholungen der Szene stimmten mit mindestens einem der beiden Referenzläufe überein. Die gzip-Größe steigt bei gleicher Build-Kennung um 1.778 B im Web und 1.779 B auf dem Desktop. Erfolgreich waren der Typecheck, 2.367 Spieltests, 1.048 Framework-Tests, Web-, Desktop- und Server-Build sowie die Website- und Paketprüfungen.

## 2026-12-14 · Gelände und Detailstufen in slop3.js

Damit auch andere 3D-Projekte Gelände in mehreren Auflösungen darstellen können, übernimmt [slop3.js 0.26.0](https://github.com/frankhildebrandt/slop3.js/commit/7f46953e24bd20718cdded477ad60c82b5f89c93) acht einzeln importierbare Geländealgorithmen und zwei Three.js-Adapter. Browsercraft verwendet sie für die Fernansicht, deren Übergänge zu den Blöcken und die Auswahl sichtbarer Abschnitte. Inselgenerator, Qualitätsstufen und Blockfarben bleiben im Spiel.

Die [Werkstatt](werkstatt.md#gelände-und-detailstufen-ausprobieren) erklärt die zehn interaktiven Beispiele anhand eines schneebedeckten Bergs, einer Hängebrücke und eines U-Boots. Im Framework vermeidet der Netzaufbau temporäre Arrays je Kachel und überflüssige Kopien vollständig belegter Puffer. Eine Korrektur der Float32-Grenzen hält auch bei verschobenen Ursprüngen alle Eckpunkte im Zeichenbereich.

Der Test für die große Alpeninsel prüft jetzt auch die rechteckigen Karten und Masken. Sein Zeitlimit beträgt zehn Sekunden, weil schon die erste Höhenabfrage für die Wegeplanung fast fünf Sekunden benötigen kann. Die [Abnahme](VERIFICATION.md#gelände-und-detailstufen-in-slop3js) umfasst Typprüfung, 2.364 Spieltests, 997 Framework-Tests, frische Installationen, die Builds und die veröffentlichte Website. Für 15 Übersichten mit 1.204.622 Dreiecken blieben alle Puffer gleich. Beim ersten WebGPU-Vergleich wichen zwei Pixel ab. Ein Kontrolllauf mit unverändertem 0.25.0 reproduzierte beide Werte. In der frischen Git-Installation waren 2.303 von 2.304 Bildern gegenüber dem ersten Referenzlauf pixelgleich.

## 2026-12-14 · Licht und Sichtbarkeit in slop3.js

Damit WebGL 2, WebGPU und weitere Projekte dieselben Licht- und Kameraentscheidungen nutzen können, übernimmt [slop3.js 0.25.0](https://github.com/frankhildebrandt/slop3.js/commit/f7b57046129eb6af9300b08b3ed77acb4dd47b3c) zehn Verfahren. Das Spiel bestimmt weiterhin die Blockdurchlässigkeit, Helligkeit, Schwarmdichte und Qualitätsstufen. Die [Architektur](ARCHITECTURE.md#slop3js) ordnet die zehn neuen Pfade ihren Aufrufern zu. Die [Werkstatt](werkstatt.md#licht-und-sichtbarkeit-ausprobieren) zeigt die drei neuen Galerieszenen und die Beispiele.

Beim Vergleich brach der Lichterhain ab. Der [Katalog](../src/blocks/catalog.ts) berücksichtigt jetzt die Leuchtprofile aller Blockzustände. Die Lichtauswahl überspringt bei null Plätzen die Sichtprüfung. Spiegelziele bleiben auch für einen kurzzeitig leeren Canvas gültig.

Die [Abnahme](VERIFICATION.md#licht-und-sichtbarkeit-in-slop3js) umfasst Typprüfung, 2.362 Spieltests, 948 Framework-Tests, alle Builds, die frische Git-Installation und die veröffentlichte Website. Alle 2.112 Full-HD-Bilder stimmen mit dem jeweiligen Referenzlauf überein. Bei 384 Bildern im Lichterhain war zuvor die Katalogkorrektur auch im alten Stand nötig.

## 2026-12-14 · Fahrpläne, Modelle und Partikel in slop3.js

Damit Metro, Seilbahn und andere Projekte dieselben Fahrprofile und Bauteile verwenden können, übernimmt [slop3.js 0.24.0](https://github.com/frankhildebrandt/slop3.js/commit/6014c4f876ca8325db6961fc3218d9a3a397e946) zehn Module für Bewegung, Geometrie und Three.js. Browsercraft nutzt alle zehn. Der Inselserver bündelt die Fahrplanberechnung mit. Die [Werkstatt](werkstatt.md#fahrpläne-modelle-und-partikel-ausprobieren) zeigt die neuen Szenen und interaktiven Beispiele.

Beim Vergleich fiel auf, dass die Metro bei gebrochenen Umlaufzeiten einzelne Ankünfte und Abfahrten verspätet erkannte. Türen, Monitor und Fahrplanauskunft wechseln jetzt exakt am vorgesehenen Zeitpunkt.

Die [Abnahme](VERIFICATION.md#fahrpläne-modelle-und-partikel-in-slop3js) umfasst die Typprüfung, 2.357 Spieltests, 900 Framework-Tests, frische Installationen, die drei Builds und die veröffentlichte Galerie. Von 1.744 Bildern blieben 1.742 unverändert. Mit der korrigierten Türentscheidung im Vergleichsstand stimmen alle 1.744 überein.

## 2026-12-14 · Zuschnitt und Bewegung in slop3.js

Damit sich Kleidung an verschiedene Körper anpassen lässt und andere Projekte dieselben Gelenkbewegungen verwenden können, übernimmt [slop3.js 0.23.0](https://github.com/frankhildebrandt/slop3.js/commit/39b8bf906a53aaa40729cdf85ab24c2ffcda33fb) vier Geometrie- und zwei Bewegungsmodule sowie vier Three.js-Adapter. Browsercraft nutzt alle zehn direkt. Die Regeln für Helmöffnungen und Rüstungen, Fellfarben, Gelenkpositionen und der Rudertakt bleiben im Spiel.

Die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) zeigt einen laufenden [Hirsch](https://frankhildebrandt.github.io/slop3.js/#scene-sunstag), einen [Fährmann](https://frankhildebrandt.github.io/slop3.js/#scene-skiff) und eine ausgestanzte [Sternlaterne](https://frankhildebrandt.github.io/slop3.js/#scene-filigree). Alle zehn Beispiele haben eine interaktive Vorschau neben dem Code.

Die [Abnahme](VERIFICATION.md#zuschnitt-und-bewegung-in-slop3js) umfasst die Typprüfung, 2.354 Browsercraft-Tests, 847 Framework-Tests, zwei frische Installationen, alle drei Spiel-Builds und die veröffentlichte Galerie. Geometrie, Gelenkmatrizen und Ruderwinkel lieferten identische Prüfsummen. Von 2.336 Full-HD-Bildern waren 2.335 pixelgleich. Das WebGPU-Bild mit Plattenrüstung wich in 34 Pixeln ab und entsprach exakt der zweiten Referenzaufnahme des alten Stands. Zwei Durchläufe des unveränderten Ausgangsstands unterschieden sich in 3 WebGPU-Bildern mit insgesamt 91 Pixeln.

## 2026-12-14 · Figuren und Stoff in slop3.js

Damit sich bemalte Modelle und bewegliche Stoffe auch außerhalb des Spiels verwenden lassen, übernimmt [slop3.js 0.22.0](https://github.com/frankhildebrandt/slop3.js/commit/2859b412b7a80c949a6dbaf98c23954caa422aad) zehn Module. Das Framework verarbeitet Palettengitter, erzeugt sieben Materialoberflächen, verformt Stoffe und übergibt Texturen und relative Formänderungen an Three.js. Vier GLSL-Module färben Pigmente, zeichnen Gesichtsmuster und schattieren Falten und Strähnen. Die Auswahl der Modelle, Proportionen, Pigmente und Bewegungen bleibt in Browsercraft.

Die [Werkstatt](werkstatt.md#figuren-und-stoff-ausprobieren) zeigt die neuen Module an einem Fuchs, einem Pfau und einem Sonnenbanner mit WebGPU und WebGL 2. Jedes Modul hat ein eigenes interaktives Codebeispiel. Bei der Bildprüfung fiel der alte Standort der [Schnee-Einhorn-Szene](../scenes/einhoerner.ts) auf. Kamera und Standort folgen jetzt dem [geprüften Habitat](../tests/unicorn-habitats.test.ts). Der Weltgenerator blieb unverändert.

Die [Abnahme](VERIFICATION.md#figuren-und-stoff-in-slop3js) umfasst die Typprüfung, 2.353 Browsercraft-Tests, 798 Framework-Tests, die saubere Installation und die Builds für Browser, Desktop und Server. Bei 96 Figuren blieben die geprüften Geometrie-, Textur- und Bewegungsdaten bytegleich. Von 2.816 Full-HD-Bildern stimmten 2.813 überein. Der WebGPU-Vergleich mit dem Kontrolllauf ergab 73 abweichende Pixel. Die geprüften Shader, Zeichenaufrufe und Uniform-Daten waren identisch. Alle 189 Beispiele und die [veröffentlichte Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) wurden geprüft.

## 2026-12-14 · Wolken, Wetter und Nachbearbeitung in slop3.js

Damit sich Wetter, Geländeübergänge und Nachbearbeitung unabhängig von der Spielwelt einsetzen lassen, übernimmt [slop3.js 0.21.0](https://github.com/frankhildebrandt/slop3.js/commit/aeb3529beb5fc68279c0bf2072d599fd0d4d18c1) sieben GLSL-Module und drei Three.js-Helfer. Browsercraft importiert 167 der 179 öffentlichen Module direkt und behält Wetterauswahl, Materialien, Lichtquellen und Qualitätsprofile. Fokus und Belichtung übernehmen nach einer längeren Pause sofort den neuen Messwert.

Die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) zeigt die Wolken hinter Karpfenfahnen, Schneefall am Eisbrecher und Laternenlicht an einer Pagode. Der Bildlauf steuert je einen Effekt. Alle 39 Szenen laufen mit WebGPU und WebGL 2. Die drei Beispiele für den Three.js-WebGLRenderer bleiben bei WebGL 2.

Die [Abnahme](VERIFICATION.md#wolken-und-webgl-in-slop3js) umfasst die Typprüfung, 2.349 Browsercraft-Tests, die Builds für Web, Desktop und Server, 10.336 Spielbilder sowie 3.328 zusätzliche Frames mit erfassten Zeichenbefehlen. Im Framework bestanden 760 Tests und 267 Größenprüfungen. Die Website wurde mit allen 179 Codebeispielen geprüft. Nach der [Veröffentlichung](https://github.com/frankhildebrandt/slop3.js/actions/runs/49300957793) stimmten alle 1.232 geprüften Dateien mit dem lokalen Build überein.

## 2026-12-14 · Gelände, Materialien und Glühwürmchen in slop3.js

Damit andere Projekte Höhenkarten, Blocktexturen und Schwärme einzeln verwenden können, übernimmt [slop3.js 0.20.0](https://github.com/frankhildebrandt/slop3.js/commit/28be5f552d7f2c8ce80b6c77047d86d4cca55cce) zehn weitere GLSL-Module. Browsercraft behält die Regeln für die Spielwelt und bindet 157 der 169 öffentlichen Module ein. Beim Lesen von HiRes-Details schützen WebGL und WebGPU die Materialzuordnung vor Zugriffen außerhalb des Kachelrasters. Die Partikel bestimmen ihre Position direkt aus der lokalen Rasterzelle.

Die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) zeigt alle zehn Beispiele neben dem Code. In den drei neuen Szenen steuert der Bildlauf Schnee, Gravur und Schwarmflug. Alle 36 Szenen laufen mit WebGPU und WebGL 2.

Die [Abnahme](VERIFICATION.md#gelände-materialien-und-glühwürmchen-in-slop3js) umfasst die Typprüfung, 2.346 Browsercraft-Tests, die Builds für Web, Desktop und Server, den Vergleich von 8.928 Spielbildern, 734 Framework-Tests, 242 Bundle-Prüfungen und alle 169 Codebeispiele. Nach dem [Pages-Build](https://github.com/frankhildebrandt/slop3.js/actions/runs/49284726350) stimmten 1.162 veröffentlichte Dateien mit dem lokalen Build überein. In den 40 Profilvarianten für die ausgelagerten Effekte waren alle 1.376 Bildpaare bytegleich. Im gesamten Spielvergleich wichen 20 Pixel an Küste und Meer um höchstens eine Farbstufe ab. Die Installation des festen Git-Commits reproduzierte alle 618 Paketdateien.

## 2026-12-14 · Alle 33 Szenen von slop3.js mit WebGPU und WebGL 2

Damit **Performance** auch die letzten 14 WebGL-Szenen mit WebGPU zeichnet, erzeugt der [Build von slop3.js](https://github.com/frankhildebrandt/slop3.js/commit/2b9c5cc07dee380ea4f40cf91ac7dbd85f36ac93) 25 WGSL-Programme aus den vorhandenen GLSL-Quellen. Die [Moduswahl](werkstatt.md#grafikmodus-in-slop3js-wählen) gilt jetzt auch für die 50 zugehörigen Effektbeispiele. Die Vorschau bietet die übersetzten Shader zum Download an. Kamera, Regler und Animationszeit bleiben beim Wechsel erhalten. Browsercraft behält seine bisherige Framework-Version und seine Grafikeinstellungen.

Die [Abnahme](VERIFICATION.md#alle-33-szenen-auf-webgpu-und-webgl-2) umfasst 712 Framework-Tests, alle 159 Beispiele, 420 Bildpaare der portierten Szenen sowie Geräte- und Kontextverlust. Chromium und WebKit zeichneten alle 33 Szenen auf beiden Grafikpfaden. Die 394 WebGL-Bildprüfsummen in WebKit stimmen mit dem bisherigen Stand überein. Alle 1.104 Dateien der [veröffentlichten Website](https://frankhildebrandt.github.io/slop3.js/#scenes) entsprechen dem lokalen Build.

## 2026-12-14 · Performance und Fallback für slop3.js

Damit die [Website](https://frankhildebrandt.github.io/slop3.js/) auch ohne WebGPU interaktiv bleibt, bevorzugt [slop3.js 0.19.0](https://github.com/frankhildebrandt/slop3.js/commit/1a448c4e757dce6e3b3972f4cb4adb341f6d6c33) im Modus **Performance** WebGPU bei voller Qualität. Wenn der Start fehlschlägt oder das Gerät ausfällt, übernimmt WebGL 2. **Fallback** startet direkt mit WebGL 2. Die [Auswahl](werkstatt.md#grafikmodus-in-slop3js-wählen) gilt für die Website und ihre Beispiele. Browsercraft behält seine Grafikeinstellungen und die Abhängigkeit auf 0.18.0.

Fünf einzeln importierbare Module übernehmen den Rendererwechsel, Shaderprogramme, Mehrfachabtastung, das Bündeln von Meshes und die Darstellung von Voxelabschnitten. Der Build erzeugt 53 GLSL-Programmpaare aus den WebGPU-Quellen. Der Compiler bleibt außerhalb des Browsers.

Die [Abnahme](VERIFICATION.md#performance-und-fallback-in-slop3js) umfasst 712 Framework-Tests, alle 159 Beispiele, beide Grafikpfade, Geräte- und Kontextverlust sowie 113 Bildpaare. In den 19 gemeinsamen Szenen benötigte WebGPU auf einem Apple M5 Pro im Mittel 16,4 % weniger Zeit pro Bild. Alle 1.076 Dateien der veröffentlichten Website stimmten mit dem lokalen Build überein.

## 2026-12-14 · WebGPU-Hintergrund für slop3.js

Damit die [Startseite](https://frankhildebrandt.github.io/slop3.js/) schon beim Einstieg zeigt, was das Framework mit WebGPU zeichnen kann, bewegt der [Hintergrund](https://github.com/frankhildebrandt/slop3.js/commit/3f8f37dc25f1b962b3727d302ef02f80825898a7) ein Wellenraster hinter dem Würfel. Der Bildlauf verschiebt die Welle. Beide Ansichten teilen sich ein Gerät und die Pausentaste. Ohne WebGPU bleibt ein aus demselben Shader erzeugtes Standbild sichtbar. Das Spiel bleibt auf dem geprüften Modulstand 0.18.0.

Die [Prüfung](VERIFICATION.md#webgpu-hintergrund-der-startseite) umfasste 681 Framework-Tests, 154 interaktive Beispiele, neun Fensterbreiten und den Ausfall von WebGPU. Pro Wellenbild wurde ein Zeichenbefehl gemessen. Außerhalb des sichtbaren Bereichs pausierte die Welle. Alle 978 veröffentlichten Dateien stimmten mit dem lokalen Build überein.

## 2026-12-14 · Zehn WebGL-Module für Kamera und Licht

Damit auch kleine Projekte einzelne Kamera- und Lichteffekte ohne Three.js nutzen können, stellt [slop3.js 0.18.0](https://github.com/frankhildebrandt/slop3.js/commit/e68a18dd0f4b22b3180e2b1c2d8439fd34b5e376) zehn weitere GLSL-Module bereit. Sie übernehmen Kameratiefe und Rückprojektion, Bewegungsunschärfe, zeitliche Kantenglättung, Autofokus, Tiefenschärfe, Belichtung, Oberflächennormalen, Kontaktschatten, indirektes und volumetrisches Licht. Der [Spielclient](ARCHITECTURE.md#slop3js) verwaltet weiterhin die Texturen und den Bildverlauf. Er importiert jetzt 147 der 154 Module direkt.

In der [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) steuerst du beim Scrollen die Schärfe auf den Flügeln eines Morphofalters, den Schub eines Renners und das Licht im Gewölbe. Alle zehn neuen Beispiele zeigen den Effekt direkt beim Code. Die Galerie verknüpft 120 Module in 33 Szenen.

Die [Abnahme](VERIFICATION.md#kamera-und-licht-in-slop3js) umfasst beide Typprüfungen, 681 Framework-Tests, 2.341 Spieltests, Web-, Desktop- und Server-Builds sowie 184 numerische WebGL-Proben. Alle 568 Paketdateien und 976 veröffentlichten Website-Dateien stimmten mit ihren lokalen Gegenstücken überein. Mit gzip wächst der Web-Client um 754 B und der Desktop-Client um 757 B. Nach Korrekturen an Rückprojektion, Bewegungsunschärfe und Linsenparametern stimmten alle 1.280 gezielt verglichenen Bilder in beiden Git-Läufen exakt überein. Im Gesamtvergleich waren es in beiden Läufen je 7.545 von 7.552 Bildern. Die Kontrollmessungen zeigten auch innerhalb derselben Version vereinzelte Unterschiede bei Wasser und Wetter.

## 2026-12-14 · Zehn WebGL-Module für Wasser und Regen

Damit andere Projekte die Wasser- und Regeneffekte einzeln ohne Three.js verwenden können, stellt [slop3.js 0.17.0](https://github.com/frankhildebrandt/slop3.js/commit/504f9ac3542f3be05c70654c78ff46270bf32ab3) zehn GLSL-Module bereit. Browsercraft übernimmt daraus Küstentiefe, Brandung, Wasserabsorption, Sonnenreflexe, Lichtbrechung, Seegang, planare Spiegelung, Bodennässe, Tropfeneinschläge und Spiegelungen im Bildraum. In den [sechs betroffenen Renderdateien](ARCHITECTURE.md#slop3js) ermittelt der Client weiterhin die Tauchtiefe, verarbeitet den Wind und prüft, wo Dächer den Regen abhalten. Auch die Bildhistorie bleibt im Spiel. Der direkte Zugriff auf die vorhandene Projektionsmatrix beseitigte eine wiederholbare Farbabweichung beim Tauchen.

Die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) verknüpft 110 Module über 30 Szenen. Die Scrollposition bestimmt die Tauchtiefe unter den Mantarochen, die Annäherung der Straßenbahn auf den nassen Schienen und den Wasserstand am Atoll. Alle zehn Beispiele haben eine interaktive Vorschau neben dem Code. Browsercraft importiert 137 der 144 Module direkt.

Die [Abnahme](VERIFICATION.md#wasser-und-regen-in-slop3js) umfasst die Typprüfungen, 661 Framework-Tests, 2.335 Spieltests, die Web-, Desktop- und Server-Builds sowie 141 numerische WebGL-Proben. Alle 538 Paketdateien und 922 veröffentlichten Website-Dateien stimmten mit dem jeweiligen lokalen Build überein. Mit gzip wuchs der Web-Client um 573 B und der Desktop-Client um 580 B. Von 6.688 Bildern stimmten in den beiden Git-Läufen 6.682 und 6.683 exakt mit der ersten Referenz überein. Eine einmalige Abweichung im Gewitter ließ sich in 20 Kontrollläufen nicht wiederholen. Unter SwiftShader stimmten alle 152 Bildpaare exakt überein.

## 2026-12-14 · Zehn WebGL-Module für Sonne, Nebel und Feuer

Damit andere Projekte die Effekte einzeln und ohne Three.js einbinden können, stellt [slop3.js 0.16.0](https://github.com/frankhildebrandt/slop3.js/commit/73b7d7c8d65511254cb411c0c5e22c33a5f214b3) zehn weitere WebGL-2-Module bereit. Browsercraft verwendet Sonnenscheibe, Sonnenfinsternis, Linsenreflexe, Lichtstreifen, Luftperspektive, Grasbewegung, Lichtstrahlen, Fackelflamme, Feuerpartikel und Hitzeflimmern in acht Renderdateien. Die [Modulübersicht](ARCHITECTURE.md#slop3js) trennt die Shaderfunktionen von den Aufgaben des Spiels. Für die Luftperspektive bleiben die Sichtweite und die Prüfung auf Unterwasseransichten im Client. Damit verschwanden zehn reproduzierbare Bildabweichungen beim Seegang.

In der [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) steuert die Scrollposition die Sonnenfinsternis, den Wind im Tulpenfeld und die Höhe der Papierlaternen. Alle zehn neuen Codebeispiele haben eine interaktive Vorschau. Das Framework enthält 134 Module. Browsercraft importiert 127 davon direkt. Die Galerie verknüpft 100 Module über 27 Szenen.

Die [Abnahme](VERIFICATION.md#sonne-nebel-und-feuer-in-slop3js) umfasst die Typprüfungen, 641 Framework-Tests, 2.333 Spieltests, die Web-, Desktop- und Server-Builds sowie 100 numerische GLSL-Proben. Die 508 Dateien der Git-Installation stimmten mit dem gepackten Framework überein. Alle 868 veröffentlichten Dateien waren bytegleich mit dem lokalen Website-Build. Der Web-Client wuchs um 936 B mit gzip, der Desktop-Client um 928 B. Von 6.304 Bildern stimmten im ersten Git-Lauf 6.299 und in der Wiederholung 6.303 mit der ersten Referenz überein. Alle 3.184 WebGL-Bilder der Wiederholung waren identisch. Das abweichende WebGPU-Küstenbild entsprach der zweiten Referenz.

## 2026-12-14 · 20 WebGL-Module für Himmel, Wasser und Kamera

Damit auch Projekte mit WebGL 2 die Effekte einzeln übernehmen können, stellt [slop3.js 0.15.0](https://github.com/frankhildebrandt/slop3.js/commit/331bea5ca88cb42f949edeae4cc2b9d6235bc010) die GLSL-Funktionen über 20 getrennte Importe bereit. Browsercraft setzt sie in zwölf Renderdateien ein und behält die Kontrolle über Uniforms, Spielzustand und Renderpässe. Die [Modulübersicht](ARCHITECTURE.md#slop3js) ordnet jedem Import seinen Einsatzort zu.

In der [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) steuert die Scrollposition je nach Szene Polarlicht, Regenbogen, Regenringe, Filmlook und Frost. Die [Werkstatt](werkstatt.md#webgl-effekte-in-slop3js-prüfen) zeigt die fünf neuen Szenen und den Weg zum Code mit interaktiver Vorschau. Alle fünf laufen ohne WebGPU.

Die [Abnahme](VERIFICATION.md#webgl-2-in-slop3js) umfasst die Typprüfungen, 621 Framework-Tests, 2.327 Spieltests, die Builds für Web, Desktop und Server sowie die veröffentlichte Website. Im ersten Git-Lauf stimmten 5.661 von 5.664 Bildern direkt mit der ersten Referenz überein. Die übrigen drei entsprachen der zweiten Referenz. Die komprimierten JavaScript-Dateien wuchsen insgesamt um 941 Byte im Web und 946 Byte auf dem Desktop.

## 2026-12-14 · Kamera, Animation und Optik in 20 neuen Modulen

Damit andere Projekte die Kameraführung, Bewegungen und optischen Effekte einzeln übernehmen können, stellt [slop3.js 0.14.0](https://github.com/frankhildebrandt/slop3.js/commit/99b45f53b60729e6163b79ed605169df4d3d9230) vier Kamera-, vier Animations- und zwölf WebGPU-Module bereit. Browsercraft [verwendet alle 20](ARCHITECTURE.md#slop3js). Kollision, Auswahl des Anlegepunkts, Skelettachsen, Texturzugriffe und Spielzeit bleiben im Spiel. Die Simulation nutzt ihre eigenen Übergangsfunktionen und bleibt vom Renderpaket unabhängig.

Auf der Framework-Seite lassen sich [Seilbahn](https://frankhildebrandt.github.io/slop3.js/#scene-highpass), [Roboter](https://frankhildebrandt.github.io/slop3.js/#scene-clockwork), [Plattenspieler](https://frankhildebrandt.github.io/slop3.js/#scene-vinyl), [Flugzeugfenster](https://frankhildebrandt.github.io/slop3.js/#scene-jetstream) und [Koiteich](https://frankhildebrandt.github.io/slop3.js/#scene-tidepool) per Scrollposition und Regler steuern. Die acht neuen CPU-Beispiele zeigen ihre Vorschau neben dem Code auch ohne WebGPU. Die [Werkstatt](werkstatt.md#webgpu-effekte-in-slop3js-prüfen) beschreibt die Bedienung und den Vergleich am Laternenweg. Die [Herkunft der Motive](CLEAN_ROOM.md) ist dokumentiert.

Die [Abnahme](VERIFICATION.md#kamera-animation-und-optik-in-slop3js) umfasst 581 Framework-Tests, 104 eingebettete Beispiele, 19 Szenen, alle 709 veröffentlichten Dateien und einen Paketvergleich über 418 Dateien. In Browsercraft bestanden Typprüfung, alle 2.319 Tests und Web-, Desktop- und Server-Build. Das JavaScript wuchs mit gzip um 2.783 Byte im Web und 2.780 Byte auf dem Desktop. Alle 49.760 verglichenen Bewegungszustände waren identisch. In zwei Durchläufen stimmten jeweils 3.246 von 3.248 Bildern mit demselben Referenzlauf überein. Alle abweichenden Wasserbilder gab es auch mit 0.13.0. Bei wiedergegebenen Reflexionskosten stimmten 624 von 624 Bildern überein, beim Vergleich beider WebGPU-Geländepfade 176 von 176.

## 2026-12-14 · Zwanzig weitere Module für Himmel, Wasser, Licht und Materialien

Damit andere Projekte die Bewegung der Boote, das Lichtfeld und die Geländedarstellung unabhängig vom Spiel nutzen können, übernimmt [slop3.js 0.13.0](https://github.com/frankhildebrandt/slop3.js/commit/71e4d96f0aaea6ce35aec4dd20e9d05ab5d73094) sechs CPU- und 14 WebGPU-Module. Browsercraft verwendet [alle 20 neuen Importe](ARCHITECTURE.md#slop3js). Weltkoordinaten, Materialrezepte und Blockregeln bleiben im Spiel. Der Lichtfeld-Worker verarbeitet die übertragenen Palettenindizes direkt. Die 14 betroffenen Renderdateien sind zusammen 404 Zeilen kürzer.

Die [Galerie](https://frankhildebrandt.github.io/slop3.js/#scenes) ergänzt eine Sonnenfinsternis, eine Regatta, eine Kristallhöhle, eine Terrasseninsel und eine Porzellanmaske. Beim Scrollen verändern sich die Verdeckung der Sonne und die goldenen Risse der Maske. Alle 84 Module haben ein Agentenrezept, ein geprüftes TypeScript-Beispiel und eine eingebettete Vorschau. Die [Werkstatt](werkstatt.md#webgpu-effekte-in-slop3js-prüfen) zeigt, wie sich die neuen Funktionen ausprobieren lassen.

Geprüft mit Typprüfung, 2.315 Browsercraft-Tests, 525 Framework-Tests, Paketinstallation und Builds für Web, Desktop, Server, Demos und Website. Von 2.784 Full-HD-Bildern stimmten beim ersten Vergleich mit dem veröffentlichten Paket 2.782 exakt überein. In den anderen beiden änderte sich jeweils ein Farbkanal eines Pixels um eine Stufe. Beide Varianten ließen sich auch mit 0.12.0 reproduzieren. Die [Abnahme](VERIFICATION.md#weitere-zwanzig-module-in-slop3js) enthält die Wiederholungen, die Einzelgrößen und die zusätzlichen 2.616 beziehungsweise 2.613 Byte gzip der beiden Clients.

## 2026-12-14 · Zwanzig WebGPU-Effekte in slop3.js

Damit andere Projekte die WebGPU-Effekte einzeln nutzen können, übernimmt [slop3.js 0.12.0](https://github.com/frankhildebrandt/slop3.js/commit/dbfb28f374ae37cba229763a6fa7d5ee282660d1) [20 weitere Module](ARCHITECTURE.md#slop3js). Dazu gehören Gras und Partikel, Nebel und Schatten, Oberflächen und Licht, Belichtung und Objektiveffekte. Die 16 angepassten Dateien im Spiel enthalten zusammen 697 Zeilen weniger. Browsercraft legt weiterhin die Welt- und Materialdaten, die Qualität und die Reihenfolge der Renderpässe fest.

Fünf weitere [Szenen](https://frankhildebrandt.github.io/slop3.js/#scenes) zeigen die neuen Funktionen. Beim Scrollen ändern sich unter anderem der Sonnenstand am Vulkan und die Kamerabewegung im Lichttunnel. Alle 64 Module haben ein Agentenrezept, ein typgeprüftes Beispiel und eine direkt eingebettete Vorschau. Die [Werkstatt](werkstatt.md#webgpu-effekte-in-slop3js-prüfen) enthält die Befehle zum Nachprüfen.

Geprüft mit Typprüfung, 2.315 Browsercraft-Tests, 463 Framework-Tests, den Builds für Web, Desktop, Server, Demos und Website sowie der Installation aus dem öffentlichen HTTPS-Commit. Bei gleicher Taktung der Spiegelungen stimmten alle 2.320 Vergleichsbilder überein. Die [Abnahme](VERIFICATION.md#zwanzig-webgpu-effekte-in-slop3js) dokumentiert drei zeitabhängige Abweichungen im freien Lauf, die Wiederholungen auf der GPU und die zusätzlichen 1.204 beziehungsweise 1.216 Byte gzip in Web- und Desktop-Client.

## 2026-12-13 · Zehn WebGPU-Effekte in slop3.js

Damit sich die Effekte einzeln in anderen Projekten einsetzen lassen, übernimmt [slop3.js 0.11.1](https://github.com/frankhildebrandt/slop3.js/commit/3c6de01f156a7ee5ca6256b8302c7b0529c71f8f) [zehn Module](ARCHITECTURE.md#slop3js) für Nachthimmel, Wetter, Wasser, Relief, Feuer und Sonnenlicht. Browsercraft bestimmt die Szene, belegt die Shaderparameter und nutzt dieselbe Dünung für Boote und Wasseroberfläche. Das separat importierbare Wolkenrauschen hält den Raymarching-Shader aus dem gemeinsamen Paket für die Nachbearbeitung heraus.

Die [vier Szenen](https://frankhildebrandt.github.io/slop3.js/#scenes) kombinieren alle zehn Module. Beim Scrollen schwenkt die Kamera vom Sonnenhalo zum Regenbogen und taucht durch eine Bogenhalle. Alle 44 Codebeispiele haben eine Vorschau direkt am Code. Die [Werkstatt](werkstatt.md#webgpu-effekte-in-slop3js-prüfen) beschreibt Bedienung und Messprofile.

Bei der [Abnahme](VERIFICATION.md#zehn-webgpu-effekte-in-slop3js) bestanden 410 Framework- und 2.315 Browsercraft-Tests, die Typprüfungen und die Builds für Website, Demos, Web, Desktop und Server. Bei gleichem Spiegelungstakt stimmten alle 1.280 Bilder mit 0.9.0 überein. Die 13 Unterschiede im ersten freien Lauf ließen sich mit den Aufnahmezeitpunkten der Spiegelungen auf beiden Versionen nachstellen.

## 2026-12-13 · Schatten, Himmelsreflexionen und Vollbildpässe in slop3.js

[slop3.js 0.9.0](https://github.com/frankhildebrandt/slop3.js/commit/cbe9f51ff5c1f59d5f72972f2a080aa854f50161) übernimmt mit `DirectionalShadows`, `SkyProbe` und `FullscreenPasses` drei [einzeln importierbare WebGPU-Bausteine](ARCHITECTURE.md#slop3js). So können andere Three.js-Projekte Schattenkarten, raue Himmelsreflexionen und HDR-Zwischenbilder einsetzen. Browsercraft legt weiterhin die Materialien, den Takt der Sonnenkamera und die Reihenfolge der Effekte fest. Der neue [Modulkatalog](https://frankhildebrandt.github.io/slop3.js/modules/#three) zeigt zu jedem Baustein eine interaktive Demo, ein TypeScript-Beispiel und ein Agentenrezept.

Bei der [Abnahme](VERIFICATION.md#schatten-himmelsreflexionen-und-vollbildpässe-in-slop3js) bestanden 360 Framework-Tests, alle 2.315 Browsercraft-Tests, die Typprüfungen sowie Website-, Web-, Desktop- und Server-Build. Mit dem neuen Stand der 14 Biome liefen in einer separaten Kopie 243 Tests erfolgreich. Auf der Apple-GPU stimmten bei fester und adaptiver Spiegelung jeweils alle 1.152 Full-HD-Bildpaare überein, ebenso 25 Zustände beim Wechsel von Engine, Auflösung und Gelände. In sechs Messpaaren blieb die Zahl der Zeichenbefehle gleich. Im Web-Build wuchs das komprimierte JavaScript insgesamt um 669 Byte.

## 2026-12-13 · WebGPU-Pipelines und Kameras in slop3.js

Damit auch andere Projekte WebGPU-Pipelines wiederverwenden und Kameras für Spiegelungen und zeitliche Bildeffekte einsetzen können, übernimmt [slop3.js 0.8.1](https://github.com/frankhildebrandt/slop3.js/commit/5f848cc7b5878ee66c6a0b2d60494ae8e03d437d) die drei [einzeln importierbaren Module](ARCHITECTURE.md#slop3js) `webgpu/render-pipelines`, `three/planar-reflection` und `three/temporal-camera`. Browsercraft teilt sich die Kameramathematik zwischen WebGL und WebGPU. Die drei Materialvarianten des nativen Geländes nutzen ein gemeinsames Layout. Die Schattenkarte behält ein eigenes. Die Prüfung einer reinen Farbpipeline mit Tiefenpuffer ergab einen fehlenden Standardwert. Die korrigierte Pipeline lässt die Tiefe ohne ausdrückliche Vorgabe unverändert.

Bei der [Abnahme](VERIFICATION.md#webgpu-pipelines-und-kameras-in-slop3js) bestanden 342 Framework-Tests, alle 2.315 Browsercraft-Tests, die Typprüfungen und die Builds. In WebKit stimmten bei identischem Spiegelrhythmus 1.200 Bilder pixelgenau überein, bei adaptiver Taktung 1.195. Alle 18 geprüften Wechselzustände stimmten bei Bild, Zeichenbefehlen und Dreieckszahl überein. WebKit und Electron bestätigten auf der Apple-GPU den korrigierten Tiefentest. Beim Messflug über 17.280 Bilder blieben die mittleren Zeichenbefehle und Dreieckszahlen in allen Profilpaaren gleich.

## 2026-12-13 · Wasserstellen, Metrozugänge und 13 fehlgeschlagene Tests

Beim WebGPU-Vergleich waren 13 Tests in beiden Fassungen fehlgeschlagen. Der [Wanderertrog](../src/world/prefabs/island/definitions/field/well/wanderertrog.ts) erhält jetzt eine eingefasste Wasserreihe über die gesamte geplante Länge. Die [Stationsplanung](../src/world/metro/plan.ts) prüft auch die verlängerten Zuwege, damit der Boden der Metro keine Gebäudetreppen überschreibt. Bei der Gegenprobe auf 40 Inseln fielen drei Eingänge ohne Weg auf. Die [Wegsuche](../src/world/metro/walking-access.ts) probiert dort auch einen seitlichen Zugang.

Die Tests berücksichtigen die Lage der Wasserstellen, die tatsächlich gebauten Wege, die Bauwerke der Nebelkrone, den aktuellen Generator am Rochenhaus und eine freie Schneeweide. Nach der Wiederherstellung von Festplatte oder aus dem S3-Testobjektspeicher vergleichen sie die Truhen mit einer frisch erzeugten Insel. Die [Abnahme](VERIFICATION.md#wasserstellen-metro-und-inseltests) erfasste alle 123 Tests der sieben betroffenen Dateien. Auf den 40 Vergleichsinseln blieben alle verlängerten Stationszugänge frei von Gebäuden. Sämtliche 251 öffentlichen Eingänge hatten einen Fußweg.

Im vollständigen Lauf bestanden alle 2.315 Tests in 499 Dateien. Kern- und Typprüfung sowie Web-, Desktop- und Server-Build waren erfolgreich. Vite meldete weiterhin große JavaScript-Dateien.

## 2026-12-13 · Drei Module für natives WebGPU-Gelände in slop3.js

Damit andere Projekte die WebGPU-Optimierungen einzeln und ohne Three.js einsetzen können, übernimmt [slop3.js 0.7.0](https://github.com/frankhildebrandt/slop3.js/commit/e28dbff14bedbd06e5ebd011df8c273aed08cba2) den Uniform-Aufbau, benannte Texturbindungen und die Auswahl und Speicherverwaltung sichtbarer Voxelabschnitte. Beim HiRes-Wechsel bleiben unveränderte Texturansichten erhalten. [Browsercraft](ARCHITECTURE.md#natives-webgpu-gelände) bestimmt weiterhin Spiegelhöhe, Materialvarianten, Texturquellen und Wettereffekte.

Bei der [Abnahme](VERIFICATION.md#webgpu-module-in-slop3js) bestanden 258 Framework-Tests, die Browsercraft-Typprüfung, 179 betroffene Tests sowie Web-, Desktop- und Server-Build. Alle 1.344 Vergleichsbilder und 17 Zustände beim Neuaufbau und Engine-Wechsel stimmten mit dem Ausgangsstand überein. In 23.040 Messbildern blieben die Zeichenbefehle und Dreieckszahlen paarweise gleich. Der vollständige Vergleichslauf bestätigte die gleichen 13 bestehenden Fehler in beiden Fassungen. Der in der Sandbox blockierte HTTP-Test bestand separat.

## 2026-12-13 · macOS-App für den HiRes-Spieltest

Für den lokalen Spieltest wurde das Apple-Silicon-Paket mit den drei HiRes-Stufen neu gebaut und gestartet. Die Typprüfung, 26 betroffene Vitest-Tests und die [Prüfung des signierten Pakets](VERIFICATION.md#hires-texturen-in-browsercraft) bestanden.

## 2026-12-13 · WebGL und WebGPU mit HiRes-Texturen

Um die Kosten der neuen Materialdetails zu vergleichen, ergänzt die [Messanleitung](werkstatt.md#hires-texturen-vergleichen) den Flug über Morgenbucht um eine Nahaufnahme der Mauer. Die [Messreihe in Electron](VERIFICATION.md#webgl-und-webgpu-mit-hires-texturen) erfasste 46.080 Bilder mit vier Texturstufen und drei Renderpfaden. Auflösung, aktive Texturstufe und Taktung von Schatten und Spiegelungen wurden je Durchgang geprüft.

WebGPU benötigte bei HiRes 512 gegenüber WebGL 2 im Flug 34,0 Prozent und vor der Mauer 53,2 Prozent weniger Zeit pro Bild. Der CPU-Aufwand bis zur Übergabe lag in beiden Szenen höher. Die Messung änderte keine Grafikeinstellungen im Spiel.

## 2026-12-13 · HiRes-Texturen für Blockoberflächen

Um die prozeduralen Materialien aus slop3.js beim Spielen aus der Nähe sichtbar zu machen, bietet die [Texturauflösung](spielhandbuch.md#grafik-und-wasser) jetzt HiRes mit 256, 512 und 1024 px je Material an. WebGL und beide WebGPU-Pfade nutzen dieselben 15 Materialmuster. Der Worker lädt den letzten fertigen Atlas aus IndexedDB oder berechnet ihn im Hintergrund. Die Einstellung zeigt bei einem Gerätelimit die aktive Stufe an. Die bisherigen Grafikprofile bleiben erhalten.

Bei der [Abnahme](VERIFICATION.md#hires-texturen-in-browsercraft) bestanden die Typprüfung, 163 Vitest-Tests und die Web- und Desktop-Builds. Die [Grafikschau](szenenbilder/grafikschau/texturen/) zeigte im ersten Versuch doppelte Fugen. Steinziegel mit drei Reihen beziehen deshalb nur noch die Oberflächenstruktur von Schiefer. Alle 15 Vergleichsaufnahmen mit Worker stimmten danach mit den synchron erzeugten Bildern überein. Der gebaute Client behielt die Auswahl beim Neuladen.

## 2026-12-13 · Prozedurale Materialien und Bildcache

Für wiederverwendbare hochauflösende Oberflächen und einen schnelleren Spielstart übernimmt [slop3.js 0.6.0](https://github.com/frankhildebrandt/slop3.js/commit/fcb8f4c53b164a360345b017b51908d6f50304d6) die Muster, Materialschichten, Texturkarten, Atlasaufbereitung und Bildspeicherung. Das Framework bietet 20 kachelbare Vorlagen und einen streifenweisen PNG-Export. [Browsercraft](ARCHITECTURE.md#prozedurale-materialien-und-bildcache) behält seine Rezepte und die bisherige Auflösung. Der Spielclient speichert den fertigen Atlas je Build verlustfrei in IndexedDB und hält die Nahdetails in einem begrenzten RAM-Cache.

Bei der [Abnahme](VERIFICATION.md#prozedurale-materialien-und-bildcache) stimmten die Bilddaten aller 783 Kacheln und die Vergleichsbilder beider Engines exakt überein. Die Atlasphase dauerte in WebKit mit Cache im Median 149 ms gegenüber 3351 ms beim ersten Aufbau. Alle 241 Framework-Tests, die Typprüfung und die Builds bestanden. Von 622 Browsercraft-Tests scheiterte nur die bereits vor der Änderung reproduzierbare Bauwerksprüfung in Nebelkrone.

## 2026-12-13 · Prozedurale Geometrie in slop3.js

Damit auch andere Projekte ohne Three.js Formen aus Querschnitten erzeugen können, übernimmt [slop3.js 0.5.0](https://github.com/frankhildebrandt/slop3.js/commit/94140d5b4e1e5e0b5698977393de9c925094bac9) die Ring- und Konturverbindungen, Pfadprofile und UV-Projektion. [Browsercraft](ARCHITECTURE.md#slop3js) verwendet die neuen Importe für Kleidung, Riemen, Haare und Handfackeln. Die konkreten Modelle, Gelenke, Farben und Materialien bleiben im Spiel. Beide neuen Module haben ein Agentenrezept und eine interaktive Demo.

Die [Abnahme](VERIFICATION.md#prozedurale-geometrie-in-slop3js) umfasste 172 Framework-Tests, 323 Browsercraft-Tests, 3.000 Formvergleiche, 10.000 zusätzliche UV-Vergleiche, die Einzelimporte, eine frische Installation sowie Web-, Desktop- und Server-Build. Mit festgehaltener Flammenzeit waren alle 22 Aufnahmen der Figurenschau unter WebGL und WebGPU bytegleich mit ihren jeweiligen Referenzen.

## 2026-12-13 · Geometrieansichten und Himmelslicht in slop3.js

Damit sich gepackte Oberflächen zwischen WebGL und WebGPU teilen lassen, verwendet Browsercraft [slop3.js 0.4.0](https://github.com/frankhildebrandt/slop3.js/commit/fdf5a3a2035312e7a6c9875126256de124172c8d) mit `three/surface-geometry` und `three/geometry-views`. Das dritte Modul `three/sky-harmonics` berechnet die Lichtkoeffizienten aus einer Cubemap. [Browsercraft](ARCHITECTURE.md#slop3js) behält die Wasser- und Himmelslichtattribute, die Bauminstanzen und die Aufnahme des Himmels. Alle drei Module enthalten ein Agentenrezept und haben eine eigene interaktive Demo.

Die [Abnahme](VERIFICATION.md#geometrieansichten-und-himmelslicht-in-slop3js) umfasste 161 Framework-Tests und 208 Browsercraft-Tests, Paket- und Bundle-Prüfung, WebKit-Demos, eine frische HTTPS-Installation sowie Web-, Desktop- und Server-Build. Das WebGL-Bild war bytegleich. Im abschließenden WebGPU-Messflug stimmten für beide Zeichenpfade alle 480 Bilder mit der Referenz überein.

## 2026-12-13 · Drei weitere Three.js-Module in slop3.js

Damit andere Projekte die WebGPU-Optimierungen einzeln nutzen können, bietet [slop3.js 0.3.0](https://github.com/frankhildebrandt/slop3.js/commit/70ef7354e98554bd7f70861ada11f332688191f3) jetzt `three/static-draws`, `three/volume-uploads` und `three/box-culling` mit typgeprüften Beispielen im Agentenkatalog an. [Browsercraft](ARCHITECTURE.md#slop3js) wählt die Materialien, das Lichtfeld und die Geländeabschnitte aus und stellt beim Abbau der Ansicht die ursprünglichen Three.js-Funktionen wieder her.

Bei der [Abnahme](VERIFICATION.md#threejs-adapter-in-slop3js) bestanden 117 Framework- und 164 Browsercraft-Tests, die Einzelimport- und Paketprüfung, die frische HTTPS-Installation sowie Web-, Desktop- und Server-Build. Alle 480 Bilder des vollständigen WebGPU-Messflugs stimmten mit der ursprünglichen Ausgabe überein. Die beiden abweichenden Startbilder im kurzen Render-Bundle-Versuch traten bereits vor der Auslagerung auf.

## 2026-12-13 · Dependabot-Warnungen in Browsercraft und slop3.js behoben

Wegen der gemeldeten Schwachstellen wurden Vite und Vitest in beiden Projekten aktualisiert. Browsercraft verwendet den [korrigierten Framework-Commit](https://github.com/frankhildebrandt/slop3.js/commit/90d7199c717fd308c2572db75e456eae779996c4), die neue WebSocket-Bibliothek und korrigierte Versionen von `cross-spawn` und `minimatch` für den Desktop-Packager.

Bei der [Abnahme](VERIFICATION.md#sicherheitsupdates-für-vite-vitest-und-websocket) bestätigte GitHub die acht Korrekturen in slop3.js. Lokal bestand Browsercraft die Prüfung gegen alle zwölf Warnungen. Beide npm-Audits meldeten null Schwachstellen. Es bestanden 88 Framework- und 231 Browsercraft-Tests, die Typ- und Kernprüfung, alle drei Builds sowie die lokalen Tests von Vite und WebSocket.

## 2026-12-13 · Voxeloberflächen, Geometrie und Lichtplätze in slop3.js

Damit andere Projekte Geometrie erzeugen und Lichtquellen überblenden können, enthält [slop3.js 0.2.0](https://github.com/frankhildebrandt/slop3.js/commit/0031224581d367459227eeb7694e3e5e0377a631) die drei einzeln importierbaren CPU-Module `voxel/surfaces`, `geometry` und `lighting/slots`. Browsercraft verwendet sie im Mesher, in der Geländeübersicht und für lokale Lampen. [Atlas, Blockformen und Lichtauswahl](ARCHITECTURE.md#slop3js) bleiben im Spiel. Der Test der Papierlaternen prüft jetzt das bestehende Lichtprofil im Glas.

Bei der [Abnahme](VERIFICATION.md#geometrie-und-licht-in-slop3js) stimmten die Geometriedaten für alle 784 Atlaspositionen, die Normalen von 1.000 Netzen und 1.000 Beleuchtungsschritte mit dem bisherigen Code überein. Es bestanden 88 Framework-Tests, 454 Browsercraft-Tests im seriellen Lauf, Kern- und Typprüfung, Client- und Server-Build, die frische Installation ohne SSH und die isolierten Beispiele ohne Three.js.

## 2026-12-13 · 3D-Module als slop3.js ausgelagert

Damit andere Projekte und Coding-Agenten gezielt einzelne Bausteine verwenden können, liegen Sichtprüfung, Bereichsverwaltung, Vertexformat, WebGPU-Batching und drei optionale Three.js-Adapter jetzt im [öffentlichen MIT-Projekt slop3.js](https://github.com/frankhildebrandt/slop3.js). Browsercraft verwendet [sieben öffentliche Module](ARCHITECTURE.md#slop3js) direkt oder über deren interne Abhängigkeiten. Der native Geländepfad lädt seinen eigenen Code erst bei der Auswahl. Zum Paket gehören ein offline lesbarer Aufgabenkatalog und typgeprüfte Beispiele.

[Geprüft](VERIFICATION.md#slop3js-auslagerung) wurden eine frische Installation, unabhängige Import-Bundles, eine WebGPU-Ausgabe ohne Three.js, 66 Framework-Tests und 156 Browsercraft-Tests. TypeScript, Kernprüfung, Client- und Server-Build und `git diff --check` bestanden. Im abschließenden Messflug stimmten alle 480 Bilder je WebGPU-Pfad mit seinem Stand vor der Auslagerung überein.

## 2026-12-13 · Feste Blockflächen direkt mit WebGPU gezeichnet

Um den CPU-Anteil von Three.js bei der Geländeausgabe zu prüfen, zeichnet ein [optionaler Renderer](ARCHITECTURE.md#natives-webgpu-gelände) feste Blockflächen mit eigenen WGSL-Shadern und Speicherpuffern. Er nutzt die Rohdaten der Schichten und bündelt die sichtbaren Abschnitte pro Speicherseite für Hauptbild, Schatten und Spiegelung. Die [Werkstatt](werkstatt.md#natives-webgpu-gelände-testen) unterstützt `--webgpu --native-terrain`, im Spiel aktiviert `?nativeTerrain=1` den Versuch bei ausgewählter WebGPU-Engine.

In [sechs Messpaaren](VERIFICATION.md#natives-webgpu-gelände) sank die mediane CPU-Zeit bis zur Übergabe von 0,556 auf 0,463 ms. Die Bildzeit blieb nahezu gleich. Der strenge Bildvergleich in WebKit meldete in allen 480 Bildern Abweichungen. Deshalb bleibt der bisherige WebGPU-Pfad voreingestellt. Geprüft wurden außerdem 24 Full-HD-Bildpaare in Electron, 36 WebKit-Ansichten, das Nachladen und der Rückwechsel zu WebGL 2. Kernprüfung, TypeScript, Vite-Build, 197 Tests in 39 Dateien und `git diff --check` bestanden.

## 2026-12-13 · WebGPU-Aufwand im Messflug unter 0,6 ms gesenkt

Um die Zeit bis zur GPU-Übergabe bei gleicher Bildqualität zu senken, merkt sich der [Renderer](ARCHITECTURE.md#grafikprofile-und-bildeffekte) die Shadergraphen je Material und Geländeobjekt, hält Baummatrizen auf der GPU und überträgt Lichtvolumen in einem Aufruf. Ausgeblendete Spalten und reine Geländelichter verlassen den Szenengraphen. Außerdem wurden die Lichtausbreitung und das Wiederverwenden von Tiermodellen optimiert. Beim Wechsel der Weide erhält das Modell eine eigene Skelettinstanz, damit Three.js die aktuelle Pose berechnet.

Im [WebGPU-Vergleich](VERIFICATION.md#webgpu-unter-06-ms-cpu-zeit-im-messflug) mit sechs Durchgängen pro Variante sank der Median der CPU-Laufmittel in Electron auf dem M5 Pro von 0,722 auf 0,598 ms. Die zusätzliche [Wasm-Variante](VERIFICATION.md#webassembly-für-das-lichtfeld) mit 0,509 ms blieb wegen der Beschränkung auf 64³ und des Speicherbedarfs ein Versuch. Das Spiel berechnet das Licht normalerweise im Worker.

Geprüft wurden 480 Bilder in Electron und System-WebKit, 36 weitere Ansichten, 17 Aufnahmen am Torbogen je Geländepfad und die Aufrufzahlen. Kernprüfung, TypeScript, Vite-Build und `git diff --check` bestanden. Vite meldete große Pakete. Von 249 Vitest-Tests bestanden 248. Der Test zur Schneeeinhornweide in den Winterlanden fand auch in einer isolierten Kopie von `32c2d2ad` keine Weide an den vorgegebenen Koordinaten. Die Platzierungslogik und ihre Testdaten blieben unverändert.

## 2026-12-13 · WebGL 2 und WebGPU in Electron und System-WebKit verglichen

Um den WebGPU-Standard mit Vertex Pulling in der Laufzeit der neu gebauten App einzuordnen, lief der [Messflug](VERIFICATION.md#webgl-2-und-webgpu-nach-dem-desktop-build) auf dem M5 Pro in Electron 45.5.0 und System-WebKit. In je fünf wechselnden Paaren bei Full HD und „Realistisch“ sank die mediane Bildzeit von 2,00 auf 1,40 ms in Electron und von 2,66 auf 1,78 ms in WebKit. Die CPU benötigte unter WebGPU bis zur Übergabe 0,35 beziehungsweise 0,46 ms mehr pro Bild.

Geprüft wurden die aktive Engine, Hardwarebeschleunigung in Electron, der Geländepfad, Auflösung, Szene, Messbildzahl und Aktualisierungsraten von Schatten und Spiegelungen. Der Vergleich erfasst den Renderdurchsatz bei vorgeladener Landschaft.

## 2026-12-13 · macOS-App mit Vertex Pulling neu gebaut

Für den aktuellen Leistungsvergleich wurden der Desktop-Client, die lokale Simulation und die [macOS-App für Apple Silicon](betrieb.md#desktop-app) mit Electron 45.5.0 neu gebaut. Da ein separater Soundtrack-Checkout fehlte, stammt die Musik aus dem vorhandenen Browsercraft-Paket. Die neue App liegt im Build-Verzeichnis dieses Arbeitsbaums. Vorhandene Apps und Spielstände blieben unverändert.

Typ- und Kernprüfung, Build und Signaturprüfung bestanden. Vite meldete große JavaScript-Pakete. App-Symbol, Client, Simulation und alle 730 Dateien des Soundtracks mit 336 MP3s stimmten bytegenau mit den Quellen überein. Der [Pakettest](../tools/check-desktop.mjs) prüfte die lokale Simulation mit einem temporären Spielstand, die Startseite, die Protokollauskunft, den Alpen-Katalog und einen MP3-Teilabruf.

## 2026-12-13 · Vertex Pulling als WebGPU-Standard aktiviert

Nach dem pixelgenauen Vergleich verwendet WebGPU im Spiel, im Szenenexport und im Benchmark [Vertex Pulling](ARCHITECTURE.md#vertex-pulling) für geeignetes Gelände. Damit entfallen die laufenden Indexkopien auch beim Spielen. WebGL 2 bleibt die voreingestellte Engine. Die [Werkstatt](werkstatt.md#geländeabschnitte-zusammen-zeichnen) bietet mit `--direct-terrain` und `--terrain-batches` weiterhin die direkte Ausgabe und den Indexcache zum Vergleich an.

In System-WebKit auf dem M5 Pro stimmten [480 Full-HD-Bilder und 17 Torbogen-Aufnahmen](VERIFICATION.md#webgpu-standard-im-spiel-und-in-der-werkstatt) mit der direkten Ausgabe überein. Geprüft wurden auch sechs vollständige Neuaufbauten der Spalten, zwei Enginewechsel und alle Geländepfade im Benchmark. Typ- und Kernprüfung, 169 Tests in 33 Dateien und Produktionsbuild bestanden. Vite warnte vor großen JavaScript-Paketen.

## 2026-12-13 · Pixelgleiche WebGPU-Ausgabe mit Vertex Pulling

Um die Bildabweichungen beim [Vertex Pulling](ARCHITECTURE.md#vertex-pulling) zu beseitigen, bindet der Vertexshader Kamera- und Modellmatrix vor der Positionsberechnung an lokale Werte. Der neue [Werkstattvergleich](werkstatt.md#webgpu-bilder-pixelgenau-vergleichen) prüft jede RGBA-Ausgabe gegen einen frischen direkten WebGPU-Lauf und meldet Abweichungen mit Fehlerstatus. In der Spaltenprüfung erfassen wir den Canvas direkt nach dem Zeichnen, weil das spätere Auslesen gelegentlich ein veraltetes Bild lieferte.

In System-WebKit auf dem M5 Pro stimmten [alle 480 Full-HD-Bilder](VERIFICATION.md#bildtreue-beim-vertex-pulling) mit und ohne Render-Bundles überein. Auch 320 Bilder aus fünf Profilen, 36 weitere Ansichten und sieben Aufnahmen beim Spaltentausch und Enginewechsel waren pixelgleich. Es blieb bei 32.901 Zeichenbefehlen ohne GPU-Indexkopien. Drei Messpaare ergaben eine mediane Bildzeit von 1,90 ms vor und 1,91 ms nach der Korrektur. Typ- und Kernprüfung, 168 Tests in 33 Dateien und Produktionsbuild bestanden. Vite warnte vor großen JavaScript-Paketen.

## 2026-12-13 · Gelände ohne laufende GPU-Indexkopien gezeichnet

Um die verbliebenen Kopierbefehle der Geländebatches zu vermeiden, liest der Vertexshader die dauerhaft gespeicherten Indizes über eine [Bereichstabelle](ARCHITECTURE.md#vertex-pulling). Beim [Messflug](VERIFICATION.md#vertex-pulling-für-gelände) entfielen alle 14.538 GPU-Kopien. Es blieben 32.901 Zeichenbefehle. Die Bildzeit sank gegenüber den bisherigen Batches im Median von fünf Läufen von 1,88 auf 1,78 ms. Nur neu eingefügte Abschnitte erforderten Indexuploads.

Bei 24 Full-HD-Stichproben wichen 0,079 Prozent der Pixel ab. Auch die 36 weiteren Ansichten und sieben Prüfungen zum Spaltentausch und Enginewechsel waren nur teilweise pixelgleich. Darum bleibt [`--webgpu --vertex-pulling`](werkstatt.md#vertex-pulling-testen) ein eigener Versuch. Die Spielvoreinstellung und die Batches mit Indexcache bleiben verfügbar. Die Kombination mit Render-Bundles ergab dieselben 24 Prüfsummen wie Vertex Pulling allein. Ein Kurzlauf über die Werkstatt, Typ- und Kernprüfung, 167 Tests in 33 Dateien und der Produktionsbuild bestanden. Vite warnte vor großen JavaScript-Paketen.

## 2026-12-13 · GPU-Kopien für Gelände reduziert

Die gemeinsamen Zeichenbefehle hatten bisher für jeden sichtbaren Abschnitt eine GPU-Kopie ausgelöst. Jetzt behält das [Batching-Modul](ARCHITECTURE.md#statische-geometrie-gemeinsam-zeichnen) die Indexdaten je Kamera und fasst benachbarte Änderungen zusammen. Im [Messflug](VERIFICATION.md#weniger-gpu-kopien-beim-gelände) sank die Zahl der Kopierbefehle von 41.005 auf 14.538, am Steg von 24.232 auf 53. Gegenüber den bisherigen Batches sank die Bildzeit im Median von fünf Messpaaren von 1,90 auf 1,84 ms. Jede Seite benötigt dafür zusammen 9 MiB mehr CPU- und GPU-Puffer. Der Versuch bleibt über [`--webgpu --terrain-batches`](werkstatt.md#geländeabschnitte-zusammen-zeichnen) einschaltbar.

Im zweiten Vergleich mit fünf weiteren Messpaaren blieb die direkte WebGPU-Ausgabe bei der Bildzeit im Vorteil. Alle 480 Messbilder waren mit und ohne Render-Bundles pixelgleich zur direkten Ausgabe. Dasselbe galt für 36 weitere Ansichten und sieben Kontrollen beim Spaltentausch und Enginewechsel. Ein separater Test verglich 2.784.423 Indexwerte über 10.000 Durchgänge mit wechselnden Puffern und wiederverwendeten Speicherplätzen. Typ- und Kernprüfung, 161 Tests in 32 Dateien und der Produktionsbuild bestanden. Vite meldete große JavaScript-Pakete.

## 2026-12-12 · Geländeabschnitte mit gemeinsamen WebGPU-Befehlen gezeichnet

Um die CPU beim Zeichnen zu entlasten, fasst ein [wiederverwendbares Modul für statische Geometrie](ARCHITECTURE.md#statische-geometrie-gemeinsam-zeichnen) sichtbare Abschnitte in ihrer bisherigen Reihenfolge zusammen. WebGPU kopiert die Indexbereiche innerhalb des GPU-Speichers. In einem getrennten Kopiertest brachte WebAssembly gegenüber vorbereiteten TypedArray-Ansichten keinen Vorteil.

In [fünf Messpaaren](VERIFICATION.md#gemeinsame-zeichenbefehle-für-gelände) sank die CPU-Zeit fürs Zeichnen im Median um 12,3 Prozent. Die gesamte Bildzeit stieg um 5,4 Prozent. Darum ist der Versuch über [`--webgpu --terrain-batches`](werkstatt.md#geländeabschnitte-zusammen-zeichnen) einschaltbar und im Spiel standardmäßig aus. Die 480 Messbilder, 36 weitere Ansichten und sieben Kontrollen beim Austausch von Spalten und beim Enginewechsel waren pixelgleich. Die Kombination mit Render-Bundles, Typ- und Kernprüfung, 154 Tests in 31 Dateien und der Produktionsbuild bestanden ebenfalls. Vite meldete große JavaScript-Pakete.

## 2026-12-12 · Native WebGPU-Render-Bundles erprobt

Um den CPU-Aufwand wiederkehrender Zeichenbefehle zu messen, kann die [Werkstatt](werkstatt.md#native-webgpu-render-bundles-testen) mit `--webgpu --bundles` vorbereitete Abschnitte für Gelände, Gras und Schatten aufzeichnen und gemeinsam abspielen. Transparentes Wasser und Glas behalten ihren direkten Zeichenpfad. In [fünf Messpaaren](VERIFICATION.md#native-webgpu-render-bundles) sank die CPU-Zeit fürs Zeichnen im Flug von 0,89 auf 0,81 ms. Bei ruhender Kamera stieg die Bildzeit in der Gegenprobe. Daher bleibt die Spielvoreinstellung unverändert.

Alle 480 Full-HD-Bilder und die Reihenfolge und Parameter von 62.687 Szenenbefehlen stimmten überein. Bei 36 weiteren Aufnahmen trat einmal ein Unterschied von einer Farbstufe an einem Pixel auf. Die Wiederholung war pixelgleich. Geprüft wurden außerdem der Profilwechsel, die Typ- und Kernprüfung, 137 Tests in 28 Dateien und der Produktionsbuild. Vite meldete große JavaScript-Pakete.

## 2026-12-12 · CPU-Aufwand der WebGPU-Zeichenbefehle gesenkt

Three.js prüfte die Renderobjekte und Pipelines unveränderter Geländeabschnitte in jedem Kameradurchgang erneut. Jetzt [verwendet WebGPU vorbereitete Renderobjekte](ARCHITECTURE.md#grafikprofile-und-bildeffekte) für Gelände, Gras, Wasser und Geländeschatten. Glas behält beide Durchgänge. Der Renderer speichert transformierte Begrenzungsquader und überträgt Änderungen an Niederschlagsgrenze und Lichtfeld beim ersten benötigten Zeichenbefehl. Ein [WebAssembly-Versuch](VERIFICATION.md#webassembly-für-sichtbarkeitstests) ergab gegenüber gepackten JavaScript-Daten weniger als eine Mikrosekunde Ersparnis pro Bild. Der Client bleibt bei TypeScript.

In [fünf Messpaaren](VERIFICATION.md#cpu-aufwand-der-webgpu-zeichenbefehle) sank die CPU-Zeit fürs Zeichnen einschließlich Schatten von 0,75 auf 0,69 ms. Alle 480 Messbilder und 36 weitere Vergleichsaufnahmen stimmten pixelgenau überein. Geprüft wurden außerdem die Reihenfolge und Parameter der 62.687 Zeichenbefehle, 38 Regenvarianten und der zweimalige Enginewechsel. Typprüfung mit Kernprüfung, 489 Tests in 88 Dateien und Produktionsbuild bestanden. Vite meldete große JavaScript-Pakete.

## 2026-12-12 · WebGL 2 und WebGPU erneut verglichen

Weil die Änderungen an Sichtbarkeit und Lichtfeld beide Engines betreffen, haben wir den [Vergleich nach der Pipeline-Optimierung](VERIFICATION.md#webgl-2-und-webgpu-nach-der-pipeline-optimierung) mit demselben Stand wiederholt. In fünf Messpaaren auf dem M5 Pro benötigte WebGPU im Median 1,86 ms pro Bild und WebGL 2 2,60 ms. Die CPU-Zeit bis zur Übergabe war bei WebGL 2 niedriger. Alle zehn Läufe nutzten „Realistisch“ in Full HD mit derselben Route und identischer Häufigkeit von Schatten und Spiegelungen.

## 2026-12-12 · WebGPU-Bildzeit im Messflug mehr als halbiert

Beim Wechsel zwischen Spiegelung und Hauptbild legte Three.js wegen unterschiedlicher Farbraumangaben laufend neue Render-Pipelines an. Die [HDR-Ziele](ARCHITECTURE.md#grafikprofile-und-bildeffekte) verwenden nun durchgehend lineares sRGB. WebGPU verwendet die Bindungen unveränderter Geländeabschnitte erneut. Beide Renderer überspringen vollständig ausgeblendete Spalten. Das Lichtfeld verarbeitet Zellen nach Helligkeit und überträgt nur Spalten in Reichweite der Lichtquellen.

In [fünf Messpaaren](VERIFICATION.md#webgpu-pipelines-und-lichtfeld) sank die Bildzeit bei unverändertem Profil „Realistisch“ in Full HD im Median von 3,89 auf 1,78 ms. Die CPU-Zeit bis zur Übergabe sank von 2,16 auf 1,52 ms. Alle 24 WebGPU-Messbilder waren pixelgleich. Geprüft wurden auch 29 Vergleichsaufnahmen, die Regenvarianten, der Enginewechsel und die WebGL-Ausgabe. Typprüfung mit Kernprüfung, 480 Tests in 88 Dateien und Produktionsbuild bestanden. Vite meldete große JavaScript-Pakete.

## 2026-12-12 · CPU-Aufwand der WebGPU-Shader reduziert

Three.js prüfte beim Zeichnen jedes Geländeabschnitts zahlreiche gemeinsame Shaderwerte und übertrug kleine Änderungen einzeln. Die [WebGPU-Materialien](ARCHITECTURE.md#grafikprofile-und-bildeffekte) lesen die Werte jetzt beim Packen des Kamerapuffers. Kleine Uniform-Gruppen werden gebündelt übertragen. Im Profil „Realistisch“ entfällt der Shader-Code für deaktivierte Oberflächeneffekte. Der Wasser-Shader verwendet die berechneten Wellen und Lichtwerte für Farbe und Transparenz. Das Gelände berechnet Schnee und Nässe einmal pro Fragment.

In [zehn Messflügen](VERIFICATION.md#webgpu-shader-und-uniforms) änderte sich die CPU-Zeit bis zur Übergabe von 2,22 auf 2,11 ms und die Bildzeit von 3,95 auf 3,83 ms. Nach dem Bildvergleich haben wir die ursprüngliche Berechnung der Wellenhöhe und die Reliefabtastung für MSAA beibehalten. Typprüfung mit Kernprüfung, 464 Tests in 86 Dateien und Produktionsbuild bestanden. Vite meldete große JavaScript-Pakete. Die Geräteprüfung umfasste die Grafikprofile, den Enginewechsel und die Bildeffekte.

## 2026-12-12 · Wetter, Beleuchtung und Bildeffekte auf WebGPU portiert

Beim Enginewechsel fehlten unter WebGPU unter anderem Wetterpartikel, Lichtausbreitung und die Nachbearbeitung. Der [WebGPU-Renderer](ARCHITECTURE.md#grafikprofile-und-bildeffekte) nutzt nun die gemeinsamen Wetter-, Licht- und Materialdaten. Er zeichnet auch Seegang, Unterwassereffekte, Himmelsereignisse, Feuer, Rauch, Ferntexturen und die im Editor gewählten Figurenfarben. Alle sieben Grafikstufen, die einzelnen Effekte und „Optimal“ stehen in beiden Engines zur Verfügung. WebGPU begrenzt MSAA auf vier Abtastungen und die direkte Beleuchtung von Standardmodellen auf 16 Punktlichter.

Typprüfung mit Kernprüfung, 458 Tests in 85 Dateien und Produktionsbuild bestanden. Vite meldete große JavaScript-Pakete. Die [Abnahme in System-WebKit](VERIFICATION.md#webgpu-mit-wetter-und-bildeffekten) umfasste 38 Grafikvarianten, die Ansichten mit Ego-Hand, Enginewechsel und F2. Beim Messflug über Morgenbucht im Profil „Realistisch“ brauchte WebGPU 3,60 ms und WebGL 2 2,55 ms je Bild. WebGL 2 bleibt Standard.

## 2026-12-12 · WebGPU-Zeichenbefehle für das Gelände optimiert

Nach dem Ausbau von Schatten und Spiegelungen kostete das Zeichnen der Szene besonders viel CPU-Zeit. Beide Engines verwenden jetzt die Weltmatrizen [fester Geländespalten](../src/render/terrain-column.ts) erneut. WebGPU prüft die Grenzen jedes Abschnitts genauer, bündelt die gepackten Vertexattribute und teilt Licht-, Schatten- und Spiegeldaten zwischen den Abschnitten.

In [neun Messflügen](VERIFICATION.md#webgpu-zeichenbefehle-im-messflug) sank die WebGPU-Bildzeit auf dem M5 Pro von 3,08 auf 2,31 ms, die CPU-Zeit von 2,56 auf 1,22 ms. Alle 24 Vergleichsbilder aus dem Flug und 13 Aufnahmen beim Enginewechsel am Torbogen stimmten mit dem vorherigen Stand überein. Inselstart, Zweiradmühle, Typprüfung mit Kernprüfung, 251 Tests in 51 Dateien und Produktionsbuild bestanden. Vite meldete große JavaScript-Pakete.

## 2026-12-12 · Sonnenschatten, Wasser und Himmel auf WebGPU portiert

Damit sich die Landschaft mit beiden Engines besser vergleichen lässt, zeichnet [WebGPU](ARCHITECTURE.md#grafikprofile-und-bildeffekte) jetzt dynamische Sonnenschatten, Spiegelungen von Ufer und Gebäuden, Blockoberflächen mit Normalenkarte, bewegte Wolken, Sterne, Mondphasen und Abbaurisse. Beide Engines teilen sich die Kameraführung und den Aktualisierungsrhythmus für Schatten und Spiegelungen. Im [Grafikmenü](spielhandbuch.md#grafik-und-wasser) lassen sich Profil, Schattenauflösung und Schattenweichheit auch unter WebGPU ändern. Beim Abschalten der Spiegelung wechselt der Wassershader auf die neue Textur, damit er keinen freigegebenen Puffer liest.

Typprüfung mit Kernprüfung, 167 Tests in 37 Dateien und Produktionsbuild bestanden. Vite meldete große JavaScript-Pakete. System-WebKit zeichnete Torbogen, Morgenbucht, Hafenbewohner und Fackelgang auf dem M5 Pro. Geprüft wurden auch Profil- und Enginewechsel sowie F2. In [sechs Messflügen](VERIFICATION.md#webgpu-mit-sonnenschatten-und-wasserspiegelungen) brauchte WebGPU bei 1920 × 1080 Pixeln im Profil „Realistisch“ 3,03 ms pro Bild und WebGL 2 2,77 ms. WebGL 2 bleibt Standard.

## 2026-12-12 · Renderzeit von WebGL 2 und WebGPU verglichen

Für den [Leistungsvergleich](VERIFICATION.md#webgl-2-und-webgpu-auf-morgenbucht) wartet der [Benchmark](werkstatt.md#webgl-2-und-webgpu-vergleichen) auf das tatsächlich zeichnende Gerät. Unter WebKit liefert das Three.js-Backend das Gerät, wenn die Canvas-Konfiguration fehlt. Mit `--webgpu` läuft der Prototyp, mit `--batch` lassen sich mehrere Bilder vor der nächsten GPU-Synchronisation zeichnen.

Zwölf Messflüge auf dem Apple M5 Pro ergaben bei 1920 × 1080 Pixeln im Durchsatztest 2,76 ms pro Bild für WebGL 2 „Realistisch“, 2,15 ms für das vereinfachte WebGL 2 und 1,93 ms für den WebGPU-Prototyp. Die vereinfachten Varianten zeigten überlappende Messbereiche. Typprüfung mit Kernprüfung und 138 Tests in 29 Dateien bestanden.

## 2026-12-12 · WebGPU auf der laufenden Insel ausprobieren

Für den direkten Vergleich mit WebGL 2 lässt sich unter [Grafik](spielhandbuch.md#grafik-und-wasser) die Engine wechseln, ohne die Insel neu zu laden. Der [WebGPU-Prototyp](ARCHITECTURE.md#grafikprofile-und-bildeffekte) teilt sich Spielszene und Chunk-Meshes mit WebGL 2 und bringt eigene Materialien für Gelände, Gras, Wasser und Himmel mit. Die Auswahl wird lokal gespeichert. WebGL 2 bleibt Standard und übernimmt bei Startfehlern oder Geräteverlust. Die [Szenenwerkstatt](werkstatt.md#szenenwerkstatt) unterstützt reproduzierbare Aufnahmen mit `--webgpu`.

Typprüfung mit Kernprüfung, 136 Tests in 28 Dateien und der Produktionsbuild bestanden. Der Build meldete große JavaScript-Pakete. In System-WebKit wechselte der Grafikdialog in der Szene `messflug` zweimal von WebGL 2 zu WebGPU und wieder zurück. Geprüft wurden außerdem Hand und Fotoaufnahme, Fackellicht im `fackelgang` sowie die Rückkehr zu Bloom und SMAA. Die Werkstatt zeichnete beide Ansichten von `torbogen` mit beiden Engines bei 960 × 540 Pixeln. Startfehler und Geräteverlust wurden in Tests simuliert.

## 2026-12-12 · Je ein eigenes Bauwerk für vierzehn weitere Biome

Frank wünschte sich weitere Prefabs für die Biome. Vierzehn Biome hatten bisher nur ihre zwei regionalen Fundorte. Aus je drei Konzepten wurde eines gewählt und gebaut. Jedes Bauwerk hat einen begehbaren Rundgang, Bewohner mit Arbeitsplätzen, eine Truhe und Varianten nach Seed. Jedes Biombuch bekam eine dritte Seite und einen dritten Auftrag, der zum neuen Ort führt. Die Generatorversion bleibt 93. Auf vorhandenen Inseln dieser Biome können sich Fundorte und Wege deshalb verschieben.

Geprüft mit Typecheck, Client-Build, Node-Server-Build und der gesamten Vitest-Suite: 2226 von 2247 Tests bestanden. Die 21 roten Tests waren schon auf dem Ausgangsstand `32c2d2ad` rot (dort 2170 von 2191 bestanden). Drei bestehende Testdateien wurden angepasst: Der Inselreset in `s3-save` erwartet die vom Generator gefüllten Truhen, die Fundortliste in `architecture-prefabs` enthält das Sternendach, und der Test zur Verteilung der Fundorte in `island-prefabs` hat ein Zeitlimit von 30 Sekunden, weil er rund 13 % länger läuft. Die Bauwerke wurden auf Szenenbildern geprüft, aber noch nicht im laufenden Spiel begangen.

### Glockenturm im Lavastrom

Auf Vulkaninseln steht jetzt der **Glockenturm im Lavastrom**, eine halb verschüttete Ruine nach dem Vorbild der Kirche von San Juan Parangaricutiro. Das Lavafeld war auf den ersten Bildern ein kleiner Blockhaufen. Es besteht jetzt aus einer dünnen, weit auslaufenden Lage und der dicken Zunge darüber, mit breiteren Buckeln, Fließwülsten und einem Rand, der dem Gelände folgt. Glutrisse leuchten nur noch in ihrer Tiefe, vorher war die ganze Säule aus Glutgestein. Dunkle Flecken im Putz und schwarze Eckquader störten den Umriss und sind entfallen. Schwarz ist der Putz nur noch in einem durchgehenden Brandsaum über der Lava, bloßes Mauerwerk zeigen nur die abgebrochenen Kronen. Die Glocke bekam Schultern statt einer flachen Pyramide. Das Buch „Die Glocke aus Schlüsseln“ hat eine dritte Seite und einen Auftrag zum Turm. Die Tests gehen mit 16 Seeds in allen vier Drehungen über ebenen, tiefen und in zwei Richtungen geneigten Grund vom Zugang zur Glocke, hinab zur Truhe, zur Nischenwand und in den Stumpf. Sie prüfen außerdem, dass alle vier Arbeitsplätze zu Fuß erreichbar sind, dass die Lava überall aufliegt, keine Flüssigkeit enthält und ohne Klippen ausläuft, und dass auf einer erzeugten Insel Fernansicht und Chunks übereinstimmen. Platziert wurde der Turm auf 10 von 12 geprüften Inseln, mit der Dichte `reich` ebenso wie mit `normal`.

### Kragsteinhaus am halben Pass

In der Basaltwüste steht jetzt das **Kragsteinhaus am halben Pass**, ein Rasthaus mit Hof, Backstube und Turm nach dem Vorbild der Basalthäuser von Umm el-Dschimal. Auf den ersten Bildern verschwanden die schwarzen Kragstufen vor der schwarzen Wand, und die Eckquader wirkten wie ein Fleckenmuster. Die Wand hinter den Stufen ist jetzt hell gekalkt, die Quader bilden durchgehende Kanten, und eine helle Krone zeichnet auch die Hofmauer gegen den Boden ab. Die unterste Stufe jeder Turmtreppe und der Dachtreppe dreht sich zum Raum, weil man sie sonst nicht ohne Sprung betreten konnte. Das Buch „Der gesprungene Stein“ hat eine dritte Seite und einen Auftrag zum Haus. Die Tests gehen mit 16 Seeds in allen vier Drehungen über ebenen, tiefen und in zwei Richtungen geneigten Grund durch Hof, Backstube und Lager, über beide Außentreppen auf das Dach, weiter auf die Turmplattform und zurück zur Truhe. Sie prüfen außerdem, dass die Kragstufen frei vor einer geschlossenen Wand hängen, Dächer und Sockel dicht sind, die Tränke kein Wasser verliert, alle vier Arbeitsplätze zu Fuß erreichbar sind und auf einer erzeugten Insel Fernansicht und Chunks übereinstimmen. Platziert wurde das Haus auf allen 12 geprüften Inseln, mit der Dichte `reich` ebenso wie mit `normal`.

### Rossgöpel am Knopfschacht

In Nadelwäldern steht jetzt der **Rossgöpel am Knopfschacht**, ein begehbares Göpelhaus mit Schacht und Stollen nach dem Vorbild der Pferdegöpel im Erzgebirge und Harz. Nach den ersten Bildern wurden die violett wirkenden Dachkeile der Teervariante durch Basaltschiefer ersetzt, die zu orange Zederndeckung entfiel, und Splitter der Kegelringe in der Kehle zum Schachthaus verschwanden. Im Stollen und auf der Hängebank wurden Kohle und Sortierbank aus dem Laufweg gerückt. Das Buch „Ein Abend auf Kredit“ hat eine dritte Seite und einen Auftrag zum Göpel. Die Tests prüfen, dass Kegel und Schachthaus bis auf ihre beiden Türen geschlossen sind und dass der Stollen auch am Steilhang rundum ausgekleidet ist. Mit 16 Seeds in allen vier Drehungen und zwei Geländehöhen geht die echte Spielersteuerung um die Welle, klettert beide Leitern hinab zur Truhe und wieder hinauf. Auf einer erzeugten Insel stimmen Fernansicht und Chunks überein. Platziert wurde der Göpel auf 12 von 12 geprüften Inseln, mit der Dichte `reich` ebenso wie mit `normal`.

### Giebelzeile am Sodengang

Im Birkenhain steht jetzt die **Giebelzeile am Sodengang**, ein begehbarer Torfhof nach dem Vorbild von Glaumbær. Auf den ersten Bildern verdeckten Birken die niedrige Zeile, und ein hoher Steinsockel nahm dem Hügel die Wirkung. Vor dem Hof bleibt jetzt eine Wiese frei, der Sockel ist eine Grasböschung, und die Giebel treten einen Block vor die Soden. Dunkle Torfstellen an den Rückseiten der vorderen Häuser sind überwachsen. Das Buch „Ein Geburtstag aus Rinde“ hat eine dritte Seite und einen Auftrag zur Giebelzeile. Die Tests prüfen, dass die Soden alle Räume bis auf Türen und Rauchloch schließen und dass Hügel, Böschung und Hof auch auf geneigtem Grund überall aufliegen. Mit 16 Seeds in allen vier Drehungen und zwei Geländehöhen läuft die echte Spielersteuerung vom Zugang durch Diele, Seitenstuben, Gang, Küche, Speisekammer und hintere Stube zur Truhe und durch die Hintertür hinaus, dazu in Schmiede und Lager. Auf einer erzeugten Insel stimmen Fernansicht und Chunks überein. Platziert wurde die Giebelzeile auf 11 von 12 geprüften Inseln, mit der Dichte `reich` ebenso wie mit `normal`.

### Kerbturm der Truhenschreinerin

Im Zedernhochland steht der **Kerbturm der Truhenschreinerin**, ein gestreifter Turm aus Stein- und Zedernlagen mit auskragendem Holzgang, vier Treppenläufen und offener Bretterdarre. Er folgt der Kath-Kuni-Bauweise im Himalaya. Auf den ersten Bildern waren die Steinlagen aus Blauschiefer im Schatten kaum vom Holz zu unterscheiden, jetzt sind sie aus Kalksteinquadern. Das Pultdach der Darre zeigte Wellen und wurde durch ein Satteldach ersetzt. An den Graten des Turmdachs standen Dachkeile mit offener Seite über; diagonale Gratstücke schließen die Ecken nun bündig. Bei höchstens neun Blöcken Gefälle im Baugrund stand der Turm nur auf vier von zwölf reich erschlossenen Testinseln, mit zwölf erlaubten Blöcken auf zehn. Die Tests prüfen drei freie Blöcke über jeder Stufe, das geschlossene Dach und den Weg einer Spielfigur durch alle Stockwerke, um den Gang und zur Truhe. Das geschieht mit 16 Seeds in allen vier Drehungen auf ebenem, tieferem und geneigtem Grund. Außerdem erreichen Bewohner jeden Arbeitsplatz zu Fuß, und eine erzeugte Insel stimmt mit der Fernansicht überein.

### Stufenofen der grünen Schüsseln

Im Smaragdtal steht jetzt der **Stufenofen der grünen Schüsseln**, ein begehbarer Kammerofen am Hang nach dem Vorbild der Drachenöfen. Böden, Dächer, Sockel und Treppen werden aus der Geländehöhe berechnet, mit ein oder zwei Blöcken Gefälle je Kammer. Nach den ersten Bildern bekamen die Kammern einen rußschwarzen Boden, weil innen alles gleich rot war. Grüne Klangschalen ersetzten volle Keramikblöcke im Regal. Durch den Dachversatz schien an steilen Stufen der Himmel, dort sitzt nun eine volle Deckschicht. Das Feuermaul leuchtete nicht und erhielt einen offenen Glutablass. Das Buch „Der Preis der Kartoffel“ hat eine dritte Seite und einen Auftrag zum Ofen. Die Tests prüfen auf zehn Geländeformen von eben bis steil, mit Quergefälle, Mulde und Abbruch, dass die Dächer schließen, der Ofen nur am Feuermaul offen ist, Sockel und Schürplatz aufliegen und der Bottich dicht ist. In allen vier Drehungen geht eine Spielfigur durch Drehstube und Trockengestell, den Schürgang hinab, durch den Ofen zur Truhe und zurück. Auf einer erzeugten Insel stimmen Fernansicht und Chunks überein. Platziert wurde der Ofen auf 10 von 12 geprüften Inseln, mit der Dichte `reich` ebenso wie mit `normal`.

### Rufturm der sieben Dächer

Im Nebelwald steht der **Rufturm der sieben Dächer**, ein Holzturm mit offener Feuerhalle, zwei Böden um einen offenen Schacht und einer Trommelstube unter der Spitze. Vorbild sind die Trommeltürme der Dong. Auf den ersten Bildern standen an den Traufecken der Kupferdächer die Seiten einzelner Dachkeile über und ließen den Umriss ausgefranst wirken. Diagonale Gratstücke schließen die Ecken jetzt bündig, beim Kupfer aus Schiefer, bei den Zedernschindeln aus rotem Leder. Die Fächer mit den Kerbhölzern rückten in die Bohlenwand am Schacht, damit man sie vom ganzen Boden aus sieht. Die Trommel füllt die Öffnung in ihrem Stubenboden so weit aus, dass niemand hindurchfällt. Die Tests prüfen jede Zelle der sieben Dächer samt Ecken und die freie Sicht von der Feuerstelle zur Trommel. Eine Spielfigur geht mit 16 Seeds in allen vier Drehungen und bei zwei Geländehöhen über beide Treppen und die Leiter bis zur Truhe. Außerdem erreichen Bewohner jeden Arbeitsplatz zu Fuß, und eine erzeugte Insel stimmt mit der Fernansicht überein.

### Moorlichtglocke am Blasengrund

Im Leuchtmoor steht jetzt die **Moorlichtglocke am Blasengrund**, ein Gasbehälter aus Wasserbecken, Blechglocke und acht Führungsständern mit Laufring. Nach den ersten Bildern wuchs die Glocke auf drei bis fünf Nietreihen, weil sie mit zweien im Gerüst verschwand. Leuchtpflanzen unter Wasser erhellten den Innenraum nicht, deshalb sitzen jetzt Schaugläser im Steigrohr und Irrlichtglas im Beckenrand. Kupfernieten auf Zinnblech wirkten wie Zuckerstangen und wurden durch Eisen ersetzt. Das Buch „Geliehenes Licht“ hat eine dritte Seite und einen Auftrag zur Glocke. Die Tests prüfen runde, lückenlose Ringe im Blockraster und gehen mit 16 Seeds auf zwei Geländehöhen und in allen vier Drehungen vom Weg zum Beet, zur Truhe in der Glocke, um das Becken und den Treppenturm hinauf. Auf einer erzeugten Insel stimmen Fernansicht und Chunks überein. Dort werden alle Wasserzellen und Blöcke angestoßen, und nach 20 Sekunden Simulation steht jeder Block unverändert. Platziert wurde die Glocke auf 12 von 12 geprüften Inseln, mit der Dichte `reich` ebenso wie mit `normal`.

### Sternendach der Steuerleute

Die Südsee erhält das [Sternendach der Steuerleute](inselwelt.md#sternendach-der-steuerleute) mit offener Halle, Boden der Steuerleute, Peilhof, zwei Bewohnern und dem dritten Kapitel der Biomgeschichte. Nach den ersten Bildern wurden die Walme durchgehend 45 Grad steil, weil ein flacherer Bugwalm Löcher im Stroh hatte und gestuft aussah. Ein Firstpfosten vor dem Eingang fiel weg. Die Sparren bestehen jetzt aus Stufen statt aus halben Blöcken, die wie lose Pflöcke wirkten. Der Boden wurde heller, und Kappen und Linien der Peilsteine wechselten von bunter Keramik zu Terrakotta. Ein Auslegerboot war nicht zu erkennen und wurde durch ein Plankenboot ersetzt. Der [Test](../tests/star-roof.test.ts) prüft das geschlossene Dach in beiden Formen, Tageslicht auf dem Hallenboden, offene Seiten und den Weg einer Spielfigur vom Peilhof bis zur Truhe bei 16 Seeds und zwei Geländehöhen. Die Arbeitsplätze sind vom Eingang aus zu Fuß erreichbar. Auf einer erzeugten Insel stimmen Übersicht und Chunks überein, und die Truhe ist gefüllt. In der Messung auf je zwölf Inseln der Größe 768 mit den Dichten `reich` und `normal` stand das Sternendach jeweils auf elf. Auf einer davon fehlt der ausgeschilderte Weg vom Bootssteg.

### Zählhaus am Windturm

Die Perlenlagune erhält das [Zählhaus am Windturm](inselwelt.md#zählhaus-am-windturm) mit Hof, Siebstube, Lager, Loggia, Empfangsraum, zwei Bewohnern und dem dritten Kapitel der Biomgeschichte. Auf den ersten Bildern wirkte das Haus braun und mit seinen Zinnen wie eine Burg. Es bekam helle Kalkpfeiler auf einem Quadersockel und flache Marmorkappen statt der Zinnen. Der Turm wurde drei Blöcke höher, das Glasband zwei Blöcke hoch, und die Palme ragt jetzt über das Dach. Der [Test](../tests/windtower-counting-house.test.ts) prüft das geschlossene Dach über allen Flügeln, die acht offenen Turmschlitze, die geschlossene Turmdecke und den dichten Brunnen. Eine Spielfigur geht bei 16 Seeds und zwei Geländehöhen durch alle Räume und über das Dach in den Empfangsraum. Alle Wandfelder, Glasfarben und Turmseiten kommen dabei vor, und die Arbeitsplätze sind zu Fuß erreichbar. Auf einer erzeugten Insel stimmen Übersicht und Chunks überein, und die Truhe ist gefüllt. In der Messung auf je zwölf Inseln der Größe 768 mit den Dichten `reich` und `normal` stand das Zählhaus auf jeder.

### Schwesternwarft über dem Watt

Im Schlamm steht jetzt die **Schwesternwarft über dem Watt** nach dem Vorbild der Halligwarften, mit Langhaus, Kate, Fething und Fluchtspeicher auf einem Hügel, dessen Böschung ins Gelände ausläuft. Das erste Speicherdach sah aus wie eine Pagode und wurde zum einfachen Schieferzelt, die Kammer bekam eine hellere Wand als die Häuser. Der Außentreppe fehlte eine Stufe, und die Traufe der Kate versperrte die Tür in Kopfhöhe. Das Buch „Der Brief auf Stelzen“ hat eine dritte Seite und einen Auftrag zur Warft. Die Tests prüfen, dass die Böschung blockweise fällt, der Fething an allen Seiten und unten dicht ist und beide Reetdächer geschlossen sind. Auf 16 Seeds, in vier Drehungen und auf drei Geländeformen geht eine Spielfigur durch Kate, Stube, Küche und auf den Heuboden und steigt zur Truhe im Speicher. Auf einer erzeugten Insel stimmen Fernansicht und Chunks überein, und der Teich bleibt nach 20 Sekunden Wassersimulation unverändert. Platziert wurde die Warft auf 12 von 12 geprüften Inseln, mit der Dichte `reich` ebenso wie mit `normal`.

### Riegelgasse im Kreidehang

Der Kreidebruch erhält die [Riegelgasse im Kreidehang](inselwelt.md#riegelgasse-im-kreidehang) mit zwei Gassen, sechs Kammern, vier gemalten Türen, zwei Bewohnern und dem dritten Kapitel der Biomgeschichte. Der Bauplan misst das Gelände oberhalb der Wiese und unterhalb der Brüstung und legt seine Höhe danach fest. Hänge mit weniger als sechs Blöcken Gefälle oder einem Rücken vor den Türen lehnt er ab. Nach den ersten Bildern wurden die gemalten Türen rot, weil sie im hellen Blendkreidefries nicht als Türen zu erkennen waren. Wildpflanzen schwebten auf der alten Geländehöhe über den Gassen und werden jetzt mit ausgeräumt. Das Glockenseil und die Riegel bekamen schmalere Blöcke. Der [Test](../tests/bolt-lane.test.ts) prüft geschlossene Kammern, echte und gemalte Türen, freie Sicht auf beide Türreihen und den Weg einer Spielfigur durch alle Kammern bis zur Truhe bei zwölf Seeds, vier Drehungen und drei Gefällen. Auf einer erzeugten Insel stimmen Übersicht und Chunks überein, die Truhe ist gefüllt, und Wächter und Bäcker erreichen ihre Arbeitsplätze zu Fuß. In der Messung auf je zwölf Inseln der Größe 768 mit den Dichten `reich` und `normal` stand die Gasse auf jeder.

### Horchmauer am zweiten Ruf

Auf den Gipsdünen steht jetzt die **Horchmauer am zweiten Ruf** nach dem Vorbild der Schallspiegel von Denge. Der erste Entwurf mit 41 × 24 Blöcken fand auf keiner von 12 Inseln Platz. Der Grundriss ist jetzt schmaler, der Weg kommt von der Dünenseite, und die Wand öffnet sich zum Tal. Auf den ersten Bildern starrte der Spiegel in eine Düne, deshalb lehnt das Bauwerk Plätze ab, an denen 16 Blöcke vor der Wandmitte das Gelände mehr als fünf Blöcke über dem Boden liegt. Die Schale sah in der ersten Fassung wie eine Höhle in einem Klotz aus. Jetzt ist sie elf statt neun Blöcke breit, steht aufrecht und frei über ihrem Block und vertieft sich in drei flachen Ringen. Überhängende Steine nahmen der Schale und der Wand das Tageslicht. Dort sitzen nun Dachkeile mit der geraden Seite nach vorn, die das Licht durchlassen. Grünes Kupfer fasst die Schale ein und zeichnet Fuß und Krone der Wand nach. Beim Abgehen versperrten Streben und Segeltuch die Kronentreppe, ein zu niedriger Sturz die Rufkammer und das Wandende das Vorfeld. Das Buch „Die fehlende Strophe“ hat eine dritte Seite und einen Auftrag zur Horchmauer. Die Tests prüfen die Höhlung der Wand in Grundriss und Schnitt, den kreisrunden, geschlossenen und spiegelgleichen Aufbau der Schale, den freien Spalt über ihrem Block und die Dächer beider Räume. Auf 16 Seeds, in vier Drehungen und auf drei Geländeformen geht eine Spielfigur über das Vorfeld, durch Schlitz und Stube, auf die Krone und zur Truhe. Auf einer erzeugten Insel stimmen Fernansicht und Chunks überein. Platziert wurde die Horchmauer auf 9 von 12 geprüften Inseln mit der Dichte `reich` und auf 8 von 12 mit `normal`.

### Glashaus der stillen Steine

Im Kristallhochland steht jetzt das **Glashaus der stillen Steine**, eine Glaskuppel auf rundem Granitsockel nach dem Vorbild von Bruno Tauts Glashaus. Nach den ersten Bildern wurden die Schrägseiten der Kuppel zu Gittern und die Fäden kürzer. Zwei Laternenkronen hängen jetzt in der Kuppel, weil sie nachts dunkel blieb. Dünne Säulen in der Sockelwand ließen in einer Nische das Tageslicht durch und wurden durch volle Quarzpfeiler in der Flucht der Rippen ersetzt. Die Wassertreppe besteht aus einzelnen Becken, damit sie in der Wassersimulation nicht ausläuft. Das Buch „Was im Beutel klang“ hat eine dritte Seite und einen Auftrag zum Glashaus. Die Tests gehen mit 16 Seeds in allen vier Drehungen über beide Außentreppen, durch den Kuppelsaal, über beide Innentreppen zur Truhe und ebenerdig hinaus, auf ebenem Grund und an drei Hanglagen. Sie prüfen, dass die Kuppel über jeder Spalte schließt, die Scheiben nach außen zeigen, jeder Faden oben befestigt ist und der Sockelraum dicht bleibt. Auf einer erzeugten Insel stimmen Fernansicht und Chunks überein, und nach 20 Sekunden Wasser- und Schwerkraftsimulation steht jeder Block unverändert. Platziert wurde das Glashaus auf 8 von 12 geprüften Inseln, mit der Dichte `reich` ebenso wie mit `normal`.

## 2026-12-12 · Lokale macOS-Installation aktualisiert

Auf Franks Wunsch ersetzt der Build mit Generator 93 die bisherige Browsercraft-App im persönlichen Programme-Ordner. Beim Austausch war die App geschlossen. Die vorherige Version liegt als Sicherung unter `artifacts/desktop/backup-2026-12-12/Browsercraft.app`. Die Spielstände blieben unberührt.

Beide App-Signaturen waren nach dem Austausch gültig. Die installierten Spieldateien stimmten bytegenau mit dem Build überein. Der [Pakettest](../tools/check-desktop.mjs) prüfte mit einem temporären Spielstand die installierte Simulation, die Startseite, die Protokollauskunft, den Musikkatalog und einen MP3-Teilabruf.

## 2026-12-12 · Spiel mit Generator 93 neu gebaut

Nach den Metro-Korrekturen wurden Webclient, Spielsimulation, Rust-Server im Release-Profil und die [macOS-App für Apple Silicon](betrieb.md#desktop-app) neu gebaut. Da der separate Soundtrack-Checkout lokal fehlte, stammt die Musik für diesen Build aus der bereits installierten App. Das neue Paket liegt separat im Build-Verzeichnis. Die Installation und die Spielstände blieben unverändert.

Typecheck mit Kernprüfung und alle Builds bestanden. Signatur und App-Symbol wurden geprüft. Client, Simulation und alle 730 Soundtrack-Dateien mit 336 MP3s stimmten bytegenau mit den jeweiligen Build-Quellen überein. Der [Pakettest](../tools/check-desktop.mjs) startete die eingebettete Simulation mit einem temporären Spielstand und prüfte Startseite, Protokollauskunft, Alpen-Katalog und einen MP3-Teilabruf.

## 2026-12-12 · Durchgängige Zufahrt zum Bahnhof Südufer

Bei der Prüfung der korrigierten Aschelande fiel auf, dass auf `aschelande:Revier` hinter dem Bahnhof Südufer die Schiene von Höhe 40 direkt auf Höhe 19 sprang. Der aufgeständerte Halt lag zu nah am erforderlichen Tunnel unter dem Wasser. Ab Generator 93 erhält die Streckenplanung in diesem Fall den unterirdischen Bahnhof mit seinem ursprünglichen Eingang und den Treppen. Sie passt beide Bahnsteiggleise gemeinsam an die zulässige Steigung an. [Architektur](ARCHITECTURE.md#welt-und-koordinaten)

Auf der betroffenen Strecke liegen die Schienen bei X 12 und Z 256 sowie 257 jetzt beide auf Höhe 19. Der [Regressionstest](../tests/metro-clearing.test.ts) prüft die Steigung und die tatsächlich gesetzten Schienen beider Fahrtrichtungen. Die Spielersteuerung erreicht über die Treppe sowohl den Bahnsteig als auch den Ausgang.

Nach beiden Metro-Korrekturen bestanden Typecheck mit Kernprüfung, Clientbuild, Simulationsbuild und alle 542 ausgeführten Vitest-Tests in 79 Dateien. Der Lauf umfasste alle 64 Dateien der ersten Prüfung, sämtliche Metro-Tests und die Spielstandtests aus [save.test.ts](../tests/save.test.ts).

## 2026-12-12 · Die Metro hält die Startlichtung frei

Vier Tests scheiterten, weil in `mediterran:Lotsenholm` und `ebenholzdschungel:Revier` die Tunneldecke das Leuchterz ersetzte, in `temperate:Kohlengrund` das Gleisbett durch die Braunkohle verlief und in `aschelande:Revier` die Bahnhofstreppe den Startpunkt blockierte. Ab Generator 93 prüft die Metro bei der Wahl der Bahnhöfe, Eingänge und Pfeiler einen 15 × 15 Blöcke großen Bereich um den Ursprung. Die Streckenplanung berechnet je nach Gelände eine tiefere Unterquerung oder einen erhöhten Übergang. Ältere Generatorversionen behalten ihre Strecken. [Inselwelt](inselwelt.md#mit-der-bahn-durch-die-insel) · [Architektur](ARCHITECTURE.md#welt-und-koordinaten)

Die vier ursprünglichen Tests bestanden ohne Änderungen an ihren Erwartungen. Zusätzliche Tests prüfen auf jeder betroffenen Insel alle vier Erzblöcke, beide Schichten des Braunkohlevorkommens mit insgesamt 18 Blöcken und die beiden freien Zellen über dem Startpunkt. Auf Kohlengrund prüfen sie außerdem beide Gleise, die Bahnsteighöhen, die maximale Steigung und den bisherigen Streckenverlauf mit Generator 92. Im Birkenhain bleibt der Platz unter dem Viadukt frei.

Ein Vergleich der vier Testinseln und von `birkenhain:Sommer` erfasste je Insel das gesamte Streckennetz und die vier Spalten um den Ursprung. Mit Generator 92 waren die SHA-256-Prüfsummen vor und nach der Metro-Korrektur identisch. Mit Generator 93 stimmten auf jeder Insel zwei unabhängige Durchläufe überein.

## 2026-12-12 · Reiseproviant und Aufträge am Bootssteg

Damit sich Sammeln, Handeln und Erkunden je nach Insel anders verbinden, gibt es neun neue Ofengerichte. Jedes der 56 Biome hat eine Spezialität. Am Steg gibt es die passende Zutat, bei Marktbauern das fertige Gericht. Beim ersten Befüllen können Bauwerktruhen zusätzlich Proviant oder Zutaten enthalten. Gespeicherte und absichtlich leere Truhen bleiben unverändert. Nach dem persönlichen Hafenauftrag führt „Proviant für die Ausfahrt“ zu einem Fischer und zurück zum Steg. Je nach Wahrzeichen und Tierarten folgen eine Erkundung und eine Jagd. Bei kombinierten Aufgaben bleiben Jagdzähler nach Gesprächen erhalten und die Rückkehrmeldung wartet auf alle Ziele. Auftragsanzeige und Markierungen teilen sich die Zählung der Lieferwaren. [Spielhandbuch](spielhandbuch.md#aufträge-am-bootssteg) · [Herkunft](CLEAN_ROOM.md)

188 Tests in 26 Dateien zu Aufträgen, Kochen, Handel, Inventar und Verbindung bestanden. Geprüft wurden unter anderem die Versorgung aller Biome, die Auftragsreihenfolge und das Speichern. Wegen der neuen Gegenstands-IDs und Wetterlagen müssen Client und Simulation gemeinsam auf Protokoll 90 wechseln.

## 2026-12-12 · Regionales Wetter und günstigere Wetterberechnung

Um lange Folgen derselben Wetterlage zu vermeiden, wählt die Insel bei Wiederholungen in ungeraden Phasen eine andere, zum Klima passende Lage. Blütenregen, Perlnebel, Eiskristallnebel und Funkenwind kommen regional hinzu. Vorhersage und später beitretende Spieler können jede Phase direkt bestimmen. Bei stabilem Wetter entfällt das Mischen der Werte pro Bild. [Inselwelt](inselwelt.md) · [Wetterberechnung](../src/world/weather.ts)

Die Tests prüfen unter anderem 99 aufeinanderfolgende Wechsel je Biom sowie die manuelle Wahl. Der Test zur Regenhöhe verwendet jetzt eine definierte Bodenstufe. Auf der bisherigen Testinsel erhöhte schon im Ausgangsstand ein Mauerstein die erwartete Höhe um einen Block. Im isolierten Vergleich von 100.000 Wetterabfragen mit erzwungenem Schneefall im Frostfjord sank der Median aus sieben Läufen nach dem Aufwärmen von 194 auf 47 ms. Die Prüfsumme für Wind, Schneedecke, Blitz und Sterne blieb gleich.

## 2026-12-12 · Schnellere Spaltenerzeugung und kompaktere Inseldaten

Um beim Nachladen weniger Werte mehrfach zu berechnen, verwenden Meeresboden, Biomhöhe und Wege dieselbe Küstenentfernung. Die Geologie ermittelt Erzadern einmal je Rasterzelle und schneidet sie an den Spaltengrenzen ab. Der Cache speichert lange Folgen gleicher Block-IDs platzsparend und hält maximal 16 MiB Nutzdaten in bis zu 4.096 Einträgen. Die Fernansicht liest Wege direkt aus einer übertragbaren Hashtabelle. Die Generatorversion bleibt bei 92. [Architektur](ARCHITECTURE.md) · [Spaltencache](../src/world/generated-columns.ts) · [Wege](https://github.com/frankhildebrandt/browsercraft/blob/4c6a46295abeb5383050aa1ffc604047b346c0ad/src/world/survey-paths.ts)

Im Vergleich mit `75d3b292` stimmten die Blockdaten aller 3.072 geprüften Spalten einschließlich der Cache-Rückgaben überein. Für die Zeitmessung erzeugte der gebaute Server mit Node 26.13.0 auf vier bereits geplanten ovalen Inseln der Größe 512 × 512 jeweils die Spalten von −8 bis 7 auf beiden Achsen. Die Seeds waren `temperate:Spur`, `alpen:Spur`, `kelpkueste:Spur` und `mangroven:Spur`. Im Median aus fünf abwechselnden Läufen nach dem Aufwärmen sank die Erzeugungszeit der 1.024 Spalten von 717 auf 473 ms, das Speichern von 50 auf 37 ms. Das Auslesen stieg durch das Entpacken von 12 auf 29 ms. Für die vollständige Stichprobe mit 64 MiB Messlimit sanken die Cache-Nutzdaten von 40.386.560 auf 7.727.592 Byte. Bei 100.000 synthetischen Wegepunkten belegte die alte Map rund 10 MB, die neue Tabelle 1,2 MB. Eine Million gemischte Zugriffe dauerten im Median aus 13 Läufen 35,6 bzw. 8,6 ms. Die Messungen erfassen weder die erste Inselplanung noch den gesamten Speicherbedarf des Spiels.

137 von 141 Generatortests bestanden. Vier Fehler ließen sich in `75d3b292` unverändert reproduzieren. Die Metro überbaut geprüfte Startblöcke auf `ebenholzdschungel:Revier`, `aschelande:Revier`, `temperate:Kohlengrund` und `mediterran:Lotsenholm`. Die betreffenden Erwartungen in [Geologie](../tests/geology.test.ts), [Winterressourcen](../tests/winter-resources.test.ts) und [Biomen](../tests/biomes.test.ts) bleiben bestehen.

## 2026-12-12 · Lichtfeld, Shader und Grafikspeicher

Das Lichtfeld wechselt zwischen zwei übertragbaren Puffern, um Kopien zwischen Worker und Hauptthread zu sparen. Für 192 × 64 × 192 Zellen entfallen pro Aktualisierung zwei Kopien von je 9 MiB sowie 6,75 MiB Hilfsfelder im Hauptthread beim Workerbetrieb. Der Shader überspringt die Suche nach überlappenden Punktlichtern bei dunklen Proben. Die zeitliche Kantenglättung spart Texturzugriffe bei ungültiger Historie. MSAA spart bei unveränderten Bilddaten einen Vollbilddurchlauf. Beim Profilwechsel schrumpfen unbenutzte Renderziele auf ein Pixel. [Lichtfeld](../src/render/terrain-lighting.ts) · [Nachbearbeitung](../src/render/post/post-pipeline.ts)

65 Tests in elf Dateien bestanden. Der Lampentest prüft alle drei Koordinaten, weil mehrere Laternen dieselbe X-Position teilen. Fünf WebKit-Aufnahmen mit 480 × 270 Pixeln vor und nach dem Umbau hatten identische PNG-Prüfsummen. In der geprüften MSAA-Szene sanken die Zeichenaufrufe von 59 auf 58 und die Texturanzahl von 20 auf 19. Eine allgemeine Bildrate wurde nicht gemessen.

## 2026-12-12 · Weniger wiederholte Eingaben und Raumdaten

Im Stillstand wiederholte der Browser dieselbe Eingabe 20-mal pro Sekunde. Bei identischem Zustand genügt nun eine Meldung je Sekunde. Bewegung und gehaltene Aktionen behalten den 50-ms-Takt. Die Simulation ermittelt sichtbare NPCs und Mobs mit einer gemeinsamen Routine und legt Listen erst für tatsächliche Änderungen an. Rust prüft den Text eines Raum-Snapshots einmal und teilt den Speicher zwischen den Verbindungen. [Client](../src/multiplayer/client.ts) · [Sichtbarkeit](../server/entity-audience.ts) · [Rust-Server](../server-rust/src/rooms.rs)

In zehn simulierten Sekunden mit 60 Schritten je Sekunde sanken die Eingabemeldungen im Stand von 200 auf 10 und ihre JSON-Nutzdaten von 46.800 auf 2.340 Byte. Beim Gehen blieben es 200 Meldungen. Im isolierten Sichtbarkeitstest mit 64 NPCs, acht Spielern und 25 % bewegten NPCs sank die Zeit für 32.768 Aktualisierungen im Median aus sieben Läufen von 120 auf 35 ms. Die Zahl der gesendeten Posen blieb gleich. Der gesamte Verkehr einer Live-Partie wurde nicht gemessen.

Die erste gemeinsame Prüfung vom 12. Dezember umfasste Typecheck mit Kernprüfung, Client- und Simulationsbuild sowie 464 Vitest-Tests in 64 Dateien. Die Builds und 460 Tests bestanden. Die vier damals offenen Metro-Fälle sind mit Generator 93 behoben. Alle sechs Rust-Tests, Formatprüfung und Clippy mit Warnungen als Fehler bestanden.

## 2026-12-05 · Kampfsystem mit den neuen Inselbauwerken zusammengeführt

PR #153 und `main` ergänzten zeitgleich das Entwicklungsprotokoll. Die Konfliktauflösung erhält den Kampf-Eintrag und die acht Einträge zu den neuen Inselbauwerken. Die Inselwelt-Seite enthält das Bestiarium und die Bilder beider Änderungen. [Inselwelt](inselwelt.md#wildtiere-mobs-und-bosse)

Typecheck, Clientbuild und Simulationsbuild bestanden. 225 Vitest-Tests in 34 Dateien prüften unter anderem Mobs, Kämpfe, Jagdaufträge, Mehrspieler, Speichern, Einhörner und die acht neuen Bauwerke. Der Lauf nutzte zwei Worker und ein Zeitlimit von 30 Sekunden pro Test.

## 2026-12-05 · Mobs, Klassen, Kämpfe und Jagdaufträge

Frank wünschte sich zusätzlich zu den Einhörnern Mobs mit Verhalten, Fähigkeiten und Leben, ein Kampfsystem nach dem Vorbild großer Online-Rollenspiele mit verschiedenen Schadensarten, Nah- und Fernkampf, wählbare Klassen mit klaren Eigenschaften, Jagdaufträge im Questsystem und Mobs von klein bis riesig bis hin zu Bosskämpfen. Alles ist eine eigene Umsetzung des Genres, ohne Namen oder Inhalte eines bestehenden Spiels. [Spielhandbuch](spielhandbuch.md#klassen-und-kämpfe) · [Inselwelt](inselwelt.md#wildtiere-mobs-und-bosse) · [Architektur](ARCHITECTURE.md#mobs-und-kämpfe) · [Herkunft](CLEAN_ROOM.md)

Acht Schadensarten (Wucht, Klinge, Stich, Feuer, Frost, Sturm, Gift, Ley) treffen auf Rüstung und Widerstände. Fähigkeiten wirken im Nahkampf, im Fernkampf oder als Zauber, mit Zauberzeit, Abklingzeit, Kosten, Flächen, Effekten über Zeit, Betäubung, Verlangsamung, Spott und Rückstoß. Vier Klassen mit je sechs Fähigkeiten und eigener Kraftquelle steigen bis Stufe 15 auf: Klingenwächter, Fährtenleser, Leyweber und Quellhüter. 19 Mobarten in vier Körperbauten und sechs Größen leben in Lagern, die Seed und Gelände festlegen. Nahe am Steg leben nur friedliche oder neutrale Arten. Weiter draußen steigt die Stufe, und jedes Gebiet von 512 × 512 Blöcken hat ein Bossrevier. Fünf Bosse kämpfen in zwei Phasen mit Ausruf, Helfern, angekündigten Flächenangriffen, Raserei und Berserkerzeit. Mobs fliehen, wehren sich oder greifen auf Sicht an, rufen ihr Rudel, halten Abstand, geben an der Leine auf und erholen sich. Bewohner vergeben Jagden auf Arten aus ihrer Umgebung, Wächter und Hafenmeister Kopfgelder auf Elite und Boss. Aufträge zahlen jetzt auch Erfahrung.

Der Node-Raum entscheidet jeden Treffer. Protokoll 89 bringt drei Kampfbefehle und die Meldungen `mobs`, `combat` und `combat-events`. Im Browser zeigen gehäutete Röhrenmodelle mit prozeduralem Farb-, Normal- und Leuchtatlas die Mobs. Dazu kommen Namensschilder, Lebensbalken, Auswahlring, leuchtende Bodenkreise vor Flächenangriffen, Geschosse, schwebende Schadenszahlen, Spieler- und Zielrahmen, eine Fähigkeitenleiste, der Klassenbogen und synthetisierte Kampfgeräusche. Die Steuerung habe ich selbst festgelegt: Linksklick oder **J** greift an, **Tab** wählt ein Ziel, **X** schaltet die Kampfleiste, **1–6** lösen Fähigkeiten aus und **C** öffnet den Klassenbogen. Die Kampfleiste übernimmt die Zifferntasten nur, solange ein Ziel gewählt oder ein Kampf im Gange ist. Freies Bauen bleibt ohne Kämpfe. Die Szenenwerkstatt kann Mobs aufstellen. Die neue Szene `kampfplatz` zeigt alle 19 Arten und einen Bosskampf.

Beim Testen fielen drei Modellfehler auf und sind behoben: Die Keule der Schrate steckte im Todesbild einen Block tief im Boden, der Schweif des schwebenden Glutherzens schleifte durch den Boden, und die Riffkönigin rammte ihre Stachelkrone beim Umkippen in den Grund.

Typecheck mit Kernprüfung, Clientbuild und Serverbuild bestanden. 12 neue Testdateien mit 105 Tests bestanden: `combat-damage` (Schadensarten, Rüstung, Widerstände, Auren, Abklingzeiten), `combat-classes` (Klassen, Attribute, Stufen, Speicherstand), `combat-bestiary` (alle Arten und Lebensräume), `combat-threat` (Bedrohung, Phasen, Fähigkeitenwahl), `combat-sight`, `mob-camps` (Lager, Steg-Ruhezone, Bossreviere), `mob-room` (zehn Kämpfe im Raum mit festen Würfen, darunter Klassenwahl, Niederlage am Startpunkt, Stufenaufstieg, Bosskampf durch beide Phasen mit Helfern, Fläche und Beute sowie ein eingelöstes Kopfgeld), `quest-hunts` (Jagdplanung, Zählung, Abgabe, Speicherung), `combat-client` (Mobliste, Anvisieren, Zielwechsel, Zeitzähler, Kampfleiste, Kampftexte und Geräusche), `combat-protocol`, `mob-model` (alle 19 Modelle in allen Bewegungen und im Todesbild, geteilte Meshes, Oberflächen) und `combat-sounds`. `quest-room.test.ts` erwartet jetzt die Kopfgelder des Hafenmeisters. Die Szene `kampfplatz` bestand ihre Prüfung und lieferte fünf Bilder.

Der vollständige Vitest-Lauf meldete unter Volllast 52 Fehler in 2.139 Tests. 50 davon scheitern auf einem sauberen Export des unveränderten Stands `7b3cf360` genauso, darunter `block-geometry-contract.test.ts`, `trail-network.test.ts` und `geology.test.ts`, oder überschritten dort ebenfalls die Zeit. Die beiden übrigen, je ein Test in `island-exploration.test.ts` und `suonensteg.test.ts`, waren Zeitüberschreitungen und bestanden einzeln. Im Browser wurde das Spiel mit Kämpfen noch nicht gespielt. Ungeprüft sind damit vor allem die Bedienung der Anzeigen, die Lesbarkeit der Kampftexte und das Spielgefühl der Zahlenwerte.

## 2026-12-05 · Ankermast an der Salzpfanne

Als achtes und vorerst letztes Fantasy-Prefab steht auf der Salzpfanne der **Ankermast**. Er greift die Zeppelintürme aus *World of Warcraft* auf und folgt baulich dem Ankermast von Cardington. Zum Mast gehören ein Gitterturm mit Eckbeinen, Ringbalken und Gitterrost sowie eine Plattform mit Kabine und Ankerarm. Daran hängt ein Starrluftschiff mit Kreuzleitwerk und Gondel. Am Fuß steht ein Windenhaus. Die Wendeltreppe des Greifenhorsts wird hier wiederverwendet. Hülle und Leitwerk wechseln mit dem Seed. [Inselwelt](inselwelt.md#ankermast-an-der-salzpfanne) · [Herkunft](CLEAN_ROOM.md#ankermast-an-der-salzpfanne)

Der erste Test blieb auf der letzten Stufe hängen, weil die Plattform nach der Treppe gebaut wurde und die oberste Stufe überdeckte. Jetzt wird die Treppe zuletzt gesetzt, wie beim Greifenhorst. Auf dem ersten Bild sah das rote Leitwerk aus Signalbällen wie eine Perlenschnur aus. Jetzt besteht es aus roter Rumpfplatte.

`airship-mast.test.ts` prüft, dass die Hülle mittschiffs ihren vollen Radius erreicht und die Nase am Ankerarm sitzt. Für 12 Seeds in vier Drehungen auf ebenem und um vier Blöcke abfallendem Gelände geht der Test die Wendeltreppe hinauf bis an das Plattformgeländer unter dem Schiff und in das Windenhaus. Er prüft alle Varianten, eine Truhe und zwei Arbeitsplätze. Ein dritter Test erzeugt den Mast auf einer Salzpfanneninsel, gleicht Fernansicht und Chunks ab und findet vier Sturmnieten in der Truhe. Typecheck und `island-prefabs.test.ts` bestanden. Die Szene `ankermast` wurde für die Seeds 1 und 3 gerendert und durchgesehen. Im Browser wurde der Mast noch nicht begangen.

## 2026-12-05 · Schilfhalle der Moorfischer

Als siebtes Fantasy-Prefab steht im Sumpf die **Schilfhalle der Moorfischer**. Sie greift die Sumpfdörfer von Fantasy-Rollenspielen wie *World of Warcraft* auf und folgt baulich dem Mudhif der Marsch-Araber. Ein parabelförmiges Tonnengewölbe aus Bündelbögen mit geflochtenen Matten dazwischen steht auf einem Erdsockel. Dazu kommen vergitterte Giebel, zwei Schilftürme am Eingang, Polster, Teppiche und eine Kaffeefeuerstelle. Matten und Teppiche wechseln mit dem Seed. [Inselwelt](inselwelt.md#schilfhalle-der-moorfischer) · [Herkunft](CLEAN_ROOM.md#schilfhalle-der-moorfischer)

Auf den ersten Bildern schien Licht durch das Gewölbe. Die Spalten der Schale berührten sich nur an den Kanten. Jetzt beginnt jede Spalte auf der Höhe, auf der die nächste äußere endet. Außerdem treten die Bögen jetzt einen Block vor die Matten. Der Sockel besteht aus Wurzelerde, Strohbündel liegen nur noch an seiner Kante, damit am Hang keine Strohwand entsteht.

`reed-hall.test.ts` prüft, dass das Gewölbe von der Wand zum Scheitel nicht abfällt. Für 12 Seeds in vier Drehungen auf ebenem und um vier Blöcke abfallendem Gelände geht der Test vom Zugang an der Feuerstelle vorbei bis vor die Truhe. Er prüft beide Varianten, eine Truhe, einen Arbeitsplatz und den geschlossenen Scheitel. Ein dritter Test erzeugt die Halle auf einer Sumpfinsel, gleicht Fernansicht und Chunks ab und findet zwei Salzperlen in der Truhe. Typecheck und `island-prefabs.test.ts` bestanden. Die Szene `schilfhalle` wurde für die Seeds 0 und 3 gerendert und durchgesehen. Im Browser wurde die Halle noch nicht begangen.

## 2026-12-05 · Stabhalle am Frostfjord

Als sechstes Fantasy-Prefab steht am Frostfjord die **Stabhalle**. Sie greift die nordischen Holzbauten an den Fjorden von Fantasy-Rollenspielen wie *World of Warcraft* auf und folgt baulich der Stabkirche von Borgund. Zur Halle gehören ein Plankenschiff mit Masten und ein Umgang mit Arkade und Pultdach. Darüber liegen ein steiles Schindeldach und ein Glockentürmchen, und an allen vier Giebeln sitzen Drachenköpfe. Dazu kommen ein Glockenstuhl und zwei Runensteine. Schindeln und Wände wechseln mit dem Seed. Die neuen Bauteile `saddleAlongZ` und `skirtRoof` setzen ein Satteldach mit First längs Z und ein umlaufendes Pultdach mit Graten an den Ecken. [Inselwelt](inselwelt.md#stabhalle-am-frostfjord) · [Herkunft](CLEAN_ROOM.md#stabhalle-am-frostfjord)

Auf dem ersten Bild war der Umgang dunkel wie ein Tunnel, weil nur jede zweite Arkadenzelle offen war. Jetzt steht nur jede dritte einen Pfosten, und an den Ecken und Längsseiten hängen Laternen.

`stave-hall.test.ts` geht für 12 Seeds in vier Drehungen auf ebenem und um vier Blöcke abfallendem Gelände durch das Portal bis zum Tisch und einmal um den Umgang. Er prüft alle Varianten, eine Truhe und einen Arbeitsplatz. Ein zweiter Test prüft Drachenköpfe und Türmchen, ein dritter erzeugt die Halle auf einer Frostfjordinsel, gleicht Fernansicht und Chunks ab und findet fünf Frostschlehen in der Truhe. Typecheck und `island-prefabs.test.ts` bestanden. Die Szene `stabhalle` wurde für die Seeds 0 und 2 gerendert und durchgesehen. Im Browser wurde die Halle noch nicht begangen.

## 2026-12-05 · Mondbrunnen der Silbertreppen

Als fünftes Fantasy-Prefab liegt an den Mondseen der **Mondbrunnen der Silbertreppen**. Er verbindet die leuchtenden Mondbrunnen aus *World of Warcraft* mit dem Stufenbrunnen Chand Baori in Rajasthan. Vier Terrassen führen zu einem Becken mit Mondbeinsäule und Sternquell. Paare kurzer Läufe auf drei Seiten wechseln von Stufe zu Stufe zwischen Mitte und Ecken. Die Rückwand trägt Nischen und einen zweigeschossigen Pavillon. Dazu kommen Brüstung, vier Eckkioske und drei Steinarten. Es ist das erste Prefab dieser Reihe, das tief unter die Geländeoberkante reicht. [Inselwelt](inselwelt.md#mondbrunnen-der-silbertreppen) · [Herkunft](CLEAN_ROOM.md#mondbrunnen-der-silbertreppen)

Im ersten Entwurf waren die Terrassen nur einen Block breit. Die Läufe hätten den Umgang versperrt, und ein Lauf mit einer Stufe überwindet keine zwei Blöcke. Jetzt sind die Terrassen zwei Ringe breit. Die Läufe haben zwei Stufen und stehen auf dem äußeren Ring. Beim Mondmarmor verschwanden die weißen Quarzsäulen auf dem weißen Stein, deshalb hat diese Variante Einfassungen aus Schiefermosaik.

`moon-stepwell.test.ts` geht für 12 Seeds in vier Drehungen auf ebenem und um vier Blöcke abfallendem Gelände über alle Läufe der Vorderseite hinab zum Becken, denselben Weg zurück und in die Pavillonhalle. Er prüft alle Steinarten, eine Truhe und zwei Arbeitsplätze. Weitere Tests prüfen, dass die Wegpunkte zu den Terrassenmaßen passen und dass Becken und Säule an ihrem Platz sind. Ein letzter Test erzeugt den Brunnen auf einer Mondseeinsel, gleicht Fernansicht und Chunks ab und findet drei Silberbarren in der Truhe. Typecheck bestand. In `island-prefabs.test.ts` überschritt der Test zu wilden Inseln einmal die fünf Sekunden, als er neben anderen Dateien lief. Allein dauert er mit und ohne Mondbrunnen rund vier Sekunden und besteht. In `expeditions.test.ts` scheitern weiterhin nur der Windmesser am Fels und die Zeitüberschreitung, wie auf `7b3cf360`. Die Szene `mondbrunnen` wurde für die Seeds 1 und 4 bei Tag und bei Nacht gerendert und durchgesehen. Im Browser wurde der Brunnen noch nicht begangen.

## 2026-12-05 · Kuppelgehöft der Rostsippe

Als viertes Fantasy-Prefab steht in Savanne, Kupfercanyon und Steppe das **Kuppelgehöft der Rostsippe**. Es greift die wehrhaften Sippenlager auf, die Fantasy-Rollenspiele wie *World of Warcraft* in rotes Trockenland setzen. Baulich folgt es den Lehmkuppeln der Musgum. Eine runde Lehmmauer mit Pfählen und einem Tor zwischen Schnitzpfählen umschließt fünf spitze Kuppeln mit Rippen und Schlüssellochtüren sowie den Kornspeicher in der Mitte. Das neue Bauteil `shellDome` formt eine einen Block starke Spitzschale beliebiger Größe. Es höhlt nur Zellen aus, die die Schale seitlich und oben ganz umschließt, deshalb bleibt die Spitze dicht. Lehm und Hautfarbe wechseln mit dem Seed. [Inselwelt](inselwelt.md#kuppelgehöft-der-rostsippe) · [Herkunft](CLEAN_ROOM.md#kuppelgehöft-der-rostsippe)

Auf den ersten Bildern wirkte ein schachbrettartiges Rippenmuster wie Geröll, und der Hof war eng. Jetzt laufen acht getupfte Rippen zur Spitze, der Ring ist zwei Blöcke weiter, und die Kuppeln sind schlanker und höher.

`clan-domes.test.ts` geht für 12 Seeds in vier Drehungen auf ebenem und um vier Blöcke abfallendem Gelände vom Zugang durch das Tor in die große Kuppel, in die Küche und in eine Wohnkuppel. Er prüft beide Lehmarten, alle Hautfarben, eine Truhe und zwei Arbeitsplätze. Ein zweiter Test prüft die geschlossenen Spitzen und das Rauchloch der Küche. Ein dritter erzeugt das Gehöft auf einer Savanneninsel, gleicht Fernansicht und Chunks ab und findet vier Kupferbarren in der Truhe. Typecheck und `island-prefabs.test.ts` bestanden. In `expeditions.test.ts` scheitern weiterhin nur der Windmesser am Fels und die Zeitüberschreitung, wie auf `7b3cf360`. Die Szene `kuppelgehoeft` wurde für Savanne, Kupfercanyon und Steppe gerendert und durchgesehen. Im Browser wurde das Gehöft noch nicht begangen.

## 2026-12-05 · Stufentempel der Regenhüter

Als drittes Fantasy-Prefab steht im Regenwald und im Ebenholzdschungel der **Stufentempel der Regenhüter**. Er greift die überwucherten Tempelstädte auf, die Fantasy-Rollenspiele wie *World of Warcraft* in den Dschungel setzen. Baulich folgt er Tempel I in Tikal. Fünf Terrassen mit Gesimsen tragen eine Plattform. Eine steile Mitteltreppe führt zum Tempelhaus mit drei Kammern unter Kraggewölben und einem durchbrochenen Dachkamm mit Maske. Davor liegt ein Hof mit Stelen, Feueraltären und Regenbecken. Der Seed wählt Kalkstein, Rotputz oder Grünstein und einen freigelegten oder überwucherten Zustand. `stoneApproach` setzt jetzt auch die Stufen des Tempelhofs. [Inselwelt](inselwelt.md#stufentempel-der-regenhüter) · [Herkunft](CLEAN_ROOM.md#stufentempel-der-regenhüter)

Auf den ersten Bildern verdeckten Bäume die Ansicht der Überwucherung. Die Kamera der Szene steht jetzt höher. Die Becken liegen neben der Achse, damit der Weg vom Hof zur Treppe trocken bleibt.

`rain-temple.test.ts` geht für 12 Seeds in vier Drehungen auf ebenem und um fünf Blöcke abfallendem Gelände vom Zugang über den Hof die Treppe hinauf bis in die hinterste Kammer. Er prüft alle Varianten, eine Truhe und einen Arbeitsplatz. Ein zweiter Test prüft Gewölbe, Augen und Kammspitze. Ein dritter erzeugt den Tempel auf einer Regenwaldinsel, gleicht Fernansicht und Chunks ab und findet den Smaragd in der Truhe. Typecheck, `island-prefabs.test.ts`, `kettle-inn.test.ts` und `griffin-roost.test.ts` bestanden. In `expeditions.test.ts` scheitern weiterhin nur der Windmesser am Fels und die Zeitüberschreitung, wie auf `7b3cf360`. Die Szene `stufentempel` wurde für die Seeds 0, 5 und 6 gerendert und durchgesehen. Im Ebenholzdschungel findet der Tempel seltener Platz als im Regenwald. Im Browser wurde er noch nicht begangen.

## 2026-12-05 · Greifenhorst am Klippenwind

Als zweites Fantasy-Prefab steht auf den Klippen, am Königsgipfel und auf der Tafelkrone der **Greifenhorst**. Er greift den Horst des Flugmeisters aus *World of Warcraft* auf und folgt baulich den Taubentürmen von Isfahan. Der runde Turm aus Lehmziegel oder Bruchstein hat Kalkbänder, Fluglöcher und vier Ecktürmchen mit Ziegelkuppeln. Innen windet sich eine Treppe in zwei Runden um einen Mittelpfeiler mit Laternennischen, entlang wabenartiger Nistnischen. Oben liegen Nest, Zinnen, Sitzstangen mit Bannern und ein Landesteg über der Tür. Am Fuß steht der Futterschuppen der Horstmeisterin mit Flugbuch und Hafertruhe. Die Stufenhöhen der Wendeltreppe liefert `spiralSteps`, der Test geht dieselbe Liste ab. Die Zugangsstufen des Gasthofs sind als `stoneApproach` in ein gemeinsames Bauteil gewandert. [Inselwelt](inselwelt.md#greifenhorst-am-klippenwind) · [Herkunft](CLEAN_ROOM.md#greifenhorst-am-klippenwind)

Auf den ersten Bildern wirkten die 3 × 3 großen Ecktürme kantig wie ein Burgfried, und das Windtuch sah aus wie ein Brett. Die Türmchen haben jetzt einen Kreuzgrundriss, die Banner sind aus Leinen, Ocker oder Brokat.

`griffin-roost.test.ts` prüft, dass keine Stufe der Wendel höher als einen Block ist. Für 16 Seeds in vier Drehungen auf ebenem und um fünf Blöcke abfallendem Gelände geht der Test von der Tür über beide Runden zum Landesteg und in den Schuppen. Ein dritter Test erzeugt den Turm auf einer Klippeninsel, gleicht Fernansicht und Chunks ab und findet sechs Hafer in der Truhe. `kettle-inn.test.ts` nutzt dieselbe Begehungshilfe und besteht weiter. Typecheck bestand. Die Szene `greifenhorst` wurde für die Seeds 0 und 3 gerendert und durchgesehen. Im Browser wurde der Turm noch nicht begangen.

## 2026-12-05 · Gasthof zum Kupferkessel

Frank wünschte sich fortlaufend neue Prefabs nach Vorbildern aus der realen Welt und aus Videospielen, besonders aus der Fantasywelt von *World of Warcraft*. Den Anfang macht der **Gasthof zum Kupferkessel** im Herbstwald und auf gemäßigten Inseln. Er greift das Gasthaus im ersten Walddorf auf, das in vielen Fantasy-Rollenspielen vorkommt. Baulich folgt er dem Gasthaus *Zum Riesen* in Miltenberg und der *George Inn* in Southwark. Ein steinernes Erdgeschoss mit Gaststube trägt ein vorkragendes Fachwerkgeschoss mit zwei Gästeräumen. Ein Stallflügel mit Galerie und Außentreppe begrenzt den gepflasterten Kutschenhof mit Ziehbrunnen. Gefach, Fachwerkbild, Balkenfarbe, Dachdeckung und Brunnenseite wechseln mit dem Seed. Das neue Bauteil `frameStorey` teilt eine Wand in gleich breite Gefache und setzt Riegel, Streben und Fenster. Es kann für weitere Fachwerkbauten genutzt werden. [Inselwelt](inselwelt.md#gasthof-zum-kupferkessel) · [Herkunft](CLEAN_ROOM.md#gasthof-zum-kupferkessel)

Nach dem ersten Rendern wirkte das Fachwerk fast schwarz, weil eine 15 Blöcke breite Wand keine gleich breiten Gefache zulässt. Das Haus ist jetzt 17 Blöcke breit, mit vier Gefachen je Traufseite. Das Brunnendach erhielt einen First, und unter dem Hof liegt ein Bruchsteinsockel statt einer Pflastermauer.

`kettle-inn.test.ts` begeht alle 24 Seeds in vier Drehungen auf ebenem und um vier Blöcke abfallendem Gelände. Die Route führt vom Zugang durch die Gaststube, die Treppe hinauf, durch beide Kammern, über die Galerie und die Außentreppe zurück in den Hof. Außerdem prüft der Test alle Varianten, eine Truhe und zwei Arbeitsplätze. Ein zweiter Test erzeugt den Gasthof auf einer Herbstwaldinsel, vergleicht die Fernansicht mit den Chunks und findet drei Kupferbarren in der Truhe. Typecheck und `island-prefabs.test.ts` bestanden. In `expeditions.test.ts` scheitern der Abgleich am Windmesser am Fels und eine Zeitüberschreitung auf dem unveränderten Stand `7b3cf360` genauso. Die Szene `kupferkessel` wurde für die Seeds 0 und 3 gerendert und durchgesehen. Im Browser wurde der Gasthof noch nicht begangen.

## 2026-12-04 · Sitzen, Schlafen, Kabinentüren und Teppiche auf festem Boden

Frank meldete vom Dampfer, dass man durch die Teppiche fällt, dass den Kabinen Türen fehlen und dass Betten und Stühle benutzbar sein sollen. Die Teppiche ersetzten bisher den Decksboden, obwohl sie als dünne Auflage niemanden tragen. Jetzt liegen sie eine Zelle höher auf Eichenparkett. Kabinen, Bäder, Pantrys und Innenkammern haben Türen aus Mammutbaum, Standardholz oder Birke, je nach Klasse. [Inselwelt](inselwelt.md#rms-titanic-am-ozeankai)

Sitzblock, Flechthocker, Polsterbank, Korbsessel, Deckstuhl, das Reitgerät des Turnsaals und das Bett lassen sich auf allen Inseln benutzen. Die Figur setzt oder legt sich, sieht sich weiter um und steht mit der Leertaste oder einer Bewegungstaste wieder auf. Liegen nachts alle Spieler der Insel im Bett, wird es nach drei Sekunden Morgen. Die Nacht zu überspringen und dafür alle Spieler zu verlangen, ist meine Auslegung von »benutzbar«. Einen eigenen Schlafplatz als Startpunkt gibt es nicht. Protokoll 88 überträgt den Ruhezustand. [Spielhandbuch](spielhandbuch.md#kisten-türen-und-dekoblöcke) · [Architektur](ARCHITECTURE.md) · [Herkunft der Sitzpose](CLEAN_ROOM.md)

`ozeandampfer.test.ts` prüft mit einem dreizehnten Test, dass unter jedem Teppich ein fester Block liegt und das Schiff mehr als 300 Türen hat. Die Standfestigkeit über 600 Schritte bestand mit Türen und Teppichen. `rest.test.ts` prüft mit fünf Tests die Ruhepunkte von Hocker, Korbsessel in vier Drehungen und beiden Betthälften, die Protokollprüfung, das Setzen und Aufstehen im Raum, den besetzten Platz, das Überspringen der Nacht erst ohne wachen Mitspieler und das Ruhen am Tag. `character-motion.test.ts` bestätigt 32 unterscheidbare Sitzclips. Die neue Ansicht `kabine` der Szene `titanic` zeigt eine liegende und eine sitzende Figur, einmal mit Heldenfiguren und zur Kontrolle einmal mit den klassischen Figuren in Ruderhaltung. Typecheck, Clientbuild und Serverbuild bestanden.

Der vollständige Vitest-Lauf meldete unter Volllast 45 Fehler in 2.034 Tests. 28 davon sind Zusicherungen in zwölf Dateien, die schon vor dieser Änderung scheiterten, darunter `trail-network.test.ts` und `geology.test.ts`. `block-geometry-contract.test.ts`, `nebelkrone.test.ts`, `ray-house.test.ts` und `s3-save.test.ts` scheiterten im Gegenlauf auf `942fb68b` genauso. Die übrigen 17 sind Zeitüberschreitungen nach fünf Sekunden. Diese Dateien bestanden einzeln bis auf je einen Test in `interaction.test.ts` und `island-player-admin.test.ts`, die auch auf `main` die Zeit überschreiten. Im Browser wurde das Sitzen und Schlafen noch nicht gespielt.

## 2026-12-04 · Höhere Decks auf dem Ozeandampfer

Frank lief den Dampfer auf `RR2GNQK` ab und meldete, dass fast alle Decks mindestens einen Block zu niedrig sind. Zwischen zwei Decks blieben zwei Blöcke, und unter den Deckenlampen nur einer. Jetzt liegen die Passagierdecks vier Blöcke auseinander und lassen drei Blöcke Stehhöhe, das Salondeck D und die Maschinendecks vier. Unter jeder Deckenlampe bleiben zwei Blöcke frei. Bootsdeck, Schornsteine, Masten, Brückenfenster, Promenadenverglasung, Niedergänge an den Welldecks und der Kranausleger am Kai sind mitgewachsen. Der Kran am Vorschiff steht sieben Blöcke weiter achtern, damit sein Ausleger die Welldecktreppe freilässt. Das Schiff misst vom Kiel bis zur Schornsteinkrone 64 statt 56 Blöcke. Türen bleiben zwei Blöcke hoch. Die Generatorversion bleibt 92, weil sie noch nicht ausgeliefert ist. Testinseln dieser Version erzeugen das Schiff beim nächsten Laden neu, gespeicherte Änderungen an Bord liegen dann auf der alten Höhe. [Inselwelt](inselwelt.md#rms-titanic-am-ozeankai) · [Entwurf und Quellen](CLEAN_ROOM.md#rms-titanic-am-ozeankai)

Ein zwölfter Test in `ozeandampfer.test.ts` verlangt drei Blöcke Stehhöhe auf jedem Deck, drei freie Blöcke über jeder Treppenstufe und einen freien Block unter jeder Deckenlampe. Er fand die Schiffsglocke und die Treppenuhr, die ohne Decke über sich fielen, Lampen über dem schmalen Bug und die Kollision des Krans mit der Welldecktreppe. Typecheck sowie `ozeandampfer.test.ts`, `liner-passage.test.ts`, `liner-weather.test.ts` und `block-gravity.test.ts` bestanden mit 34 Tests. In `expeditions.test.ts` und `architecture-prefabs.test.ts` scheiterte je ein Test, beide scheitern auf dem unveränderten Stand `442113a7` genauso. Alle achtzehn Ansichten der Szene `titanic` wurden neu gerendert und durchgesehen, die zwölf Bilder der Inselwelt-Seite sind ersetzt. Im Browser wurde der Dampfer noch nicht bespielt.

## 2026-12-04 · Lampen halten an Decke und Wand

Auf Franks Wunsch fallen Lampen, Laternen und andere Leuchten nicht mehr herunter, solange ein fester Block über oder neben ihnen sitzt. Bisher hielt sie nur ein Block darunter oder eine Verbindung zu abgestütztem Material. Der Block darüber muss selbst abgestützt sein, und eine nur hängende Lampe trägt den Block über sich nicht. So bleiben Lampe und loser Block nicht gemeinsam in der Luft stehen. Entfernt jemand den Halt, fällt die Lampe wie zuvor. [Spielhandbuch](spielhandbuch.md#schwerkraft-und-wasser) · [Architektur](ARCHITECTURE.md)

Zwei neue Tests in `block-gravity.test.ts` prüfen jede Leuchte des Katalogs unter und neben einem festen Block, das Fallen einer Hängelaterne nach dem Abbau ihres Kragarms und einer Kupferlaterne nach dem Abbau ihres Wandsteins, drei ohne Halt gesetzte Leuchten und eine Laterne unter einem losen Brett. `torches.test.ts`, `construction.test.ts` und die elf Tests der Datei bestanden. Der Baumfall-Test erzeugt viermal die 2.048 Blöcke große Insel `Seed` und überschritt in zwei von vier Läufen mit sechs bis sieben Sekunden das Zeitlimit von fünf. Auf dem unveränderten Stand `442113a7` lief er mit 4,7 Sekunden knapp durch. Eine Schrittmessung zeigt die Zeit auf beiden Ständen in der Inselplanung beim Laden der Spalte, die Schwerkraftschritte brauchen jeweils unter fünf Millisekunden.

## 2026-12-04 · RMS Titanic am Ozeankai und Fernreisen mit dem Dampfer

Frank wünschte sich ein aufwändiges, recherchiertes Prefab der Titanic, die noch am Kai liegt, mit begehbaren Räumen, Maschinenraum, eigenen Blöcken, Rätseln, Shadern, Effekten und Wetter, dazu einen passenden Pier mit ausgebaggertem Becken und besonders weite Reisen mit sicherer Ankunft auf dem Schiff. Generator 92 legt den Dampfer im Maßstab ein Block je Meter an einen Kai mit Schuppen, Kränen und Hafenbecken. Der Seed bestimmt Liegeplatz, Hafenszene, Kaimaterial, Bootsprobe und beide Rätsel. 42 neue Blöcke bilden Rumpf, Decks, Kessel, Maschine, Brücke und Ausstattung. Wer den Hafenkessel feuert, das Hauptabsperrventil öffnet und dem Brückentelegrafen antwortet, setzt die Kurbeln in Bewegung und lässt den dritten Schornstein rauchen. Drei Messingtafeln öffnen den Tresor des Zahlmeisters. Über dem Kai liegt Kohlenrauch, und Ozeanhäfen kennen das Wetter **Hafendunst · Kohlenrauch**. [Inselwelt](inselwelt.md#rms-titanic-am-ozeankai) · [Entwurf und Quellen](CLEAN_ROOM.md#rms-titanic-am-ozeankai)

Am Steuerrad öffnet **T** die Seekarte mit 2.400 Metern Reichweite. Eine Entdeckungsfahrt mit dem Dampfer findet immer Land, das Ziel ist ein Ozeanhafen mit Dampfer, und die Ankunft liegt im Ruderhaus. Protokoll 87 überträgt die Kennzeichnung der Fahrt. Die Überfahrt ist eine Kamerafahrt mit Dunst. Das Schiff verlässt den Hafen dabei nicht sichtbar. [Zwischen Inseln reisen](inselwelt.md#zwischen-inseln-reisen) · [Architektur](ARCHITECTURE.md)

Damit das Schiff unter der Blockschwerkraft stehen bleibt, tragen Wangen die Treppen, die Schornsteinringe und Masten sind flächig verbunden, und die Unterwasserplatten des Rumpfs fallen nicht. Die Platzierung prüft die Grundfläche eines Liegeplatzes, bevor sie das Schiff baut. Ohne diese Prüfung dauerte die Erzeugung von `alpen:Lotsenholm` 1,38 statt 0,83 Sekunden.

Typecheck, Clientbuild und Serverbuild bestanden. `ozeandampfer.test.ts` prüft mit elf Tests auf drei Häfen den Liegeplatz, die Standfestigkeit aller Zellen über 600 Simulationsschritte, den trockenen Rumpf, beide Rätsel über die Blocknutzung der Spielfigur und die Unterschiede zwischen den Seeds. `liner-passage.test.ts` prüft mit acht Tests vierzig Entdeckungen auf einem Kurs, die Verbindung der Häfen, das Protokoll, die Ankunft am Steuerrad und die Phasen der Überfahrt. `liner-weather.test.ts` prüft Rauchzone, Wettermischung und Wetterwahl der Ozeanhäfen. Die Szene `titanic` lieferte achtzehn Ansichten von außen und innen, darunter Rauchfahnen, laufende Kurbeln, Kesselfeuer und Hafendunst.

Der vollständige Vitest-Lauf meldete unter Volllast 63 Fehler in 2.027 Tests. 26 davon sind Zusicherungen, die auf dem unveränderten Stand `442113a7` genauso scheitern, darunter `trail-network.test.ts`, `block-geometry-contract.test.ts`, `geology.test.ts` und `ray-house.test.ts`. Die übrigen sind Zeitüberschreitungen nach fünf Sekunden. Die betroffenen Dateien bestanden einzeln oder in kleinen Gruppen bis auf je einen Test in `interaction.test.ts` und `island-player-admin.test.ts`, die auch auf `442113a7` die Zeit überschreiten. Die Atlas-Tests laufen auf beiden Ständen gleich lang. Im Browser wurde der Dampfer noch nicht bespielt.

## 2026-12-03 · Launcher und LAN-Konsole im Pixel-Stil des Spiels

Auf Franks Wunsch übernehmen Launcher und LAN-Konsole die Pixelrahmen und Schaltflächen des Spiels. Hinter dem Menü liegt die Saatwerft bei Sonnenuntergang, gerendert in 1920 × 1080. Sie ersetzt die hochskalierte 960 × 540-Aufnahme. Gefundene Server zeigen Name und Adresse, das Adressfeld ist direkt sichtbar, und eine laufende Freigabe erscheint als eigene Leiste. Die Konsole ordnet Adressen, Spieler und Verbindungsereignisse in zwei Spalten an. Spielerzeilen mit Insel, Rolle und eigener Schaltfläche ersetzen die Auswahlliste. Der Server gibt jedem Ereignis eine Art mit, an der die Konsole Zeichen und Farbe festmacht. [Desktop-Betrieb](betrieb.md#desktop-app)

Typecheck, Desktop-Clientbuild, Simulationsbuild und der Vitest-Test der Hostverwaltung bestanden. Der macOS-Electron-Test mit echtem Spielserver prüfte Freigabe, Beitritt zweier Testspieler, Vergabe und Entzug der Inselrolle, Trennung und erneutes Öffnen der Konsole. Mit Testdaten wurden Kopieraktion, Tastaturfokus beim Rollenwechsel, Fehlermeldung, leere und beendete Zustände sowie schmale und große Fenster geprüft.

## 2026-12-03 · LAN-Konsole im Desktop-Launcher

Auf Franks Wunsch öffnet die LAN-Freigabe eine Konsole im Launcher-Design. Sie zeigt kopierbare IPv4-Beitrittsadressen, verbundene Spieler und die jüngsten Verbindungsereignisse. Im Fenster lassen sich gespeicherte Insel-Adminrechte für verbundene Spieler vergeben und entziehen. Die Rollenverwaltung läuft über den lokalen Electron-Prozesskanal. [Desktop-Betrieb](betrieb.md#desktop-app)

Typecheck, Desktop-Clientbuild, Simulationsbuild und 22 Vitest-Tests bestanden. Der macOS-Electron-Test prüfte das Öffnen und erneute Öffnen der Konsole, Adressanzeige und Kopieraktion mit Test-Zwischenablage, Beitritt und Trennung zweier Testspieler, Vergabe und Entzug der Inselrolle, den festen Besitzerstatus und den Wechsel vom LAN- zum lokalen Spiel.

## 2026-12-03 · U-Bahn-Trassen an Stegen, Gewässern und Wanderwegen

Auf den Kleekap-Aufnahmen verliefen Gleise durch die Fahrrinne, und Bahnbauten ragten ins Wasser. Generator 91 hält die Stegzone frei und verbindet die Station an Land über einen Fußweg. Die Höhenplanung führt Wasserquerungen unter dem Gewässergrund oder über einen Abschnitt mit Durchfahrtshöhe. Offene Gleise überspannen Wanderwege auf Viadukten. Wo die Rampen dafür keinen Platz finden, kann die Trasse unter dem Weg verlaufen. [Inselwelt](inselwelt.md#mit-der-bahn-durch-die-insel)

Regressionstests prüfen die drei Linien und den Fußanschluss auf Kleekap, die Wendeschleife einer kleinen Insel, den freien Wasserkörper über einem Tunnel auf Hochsee und die Durchfahrt zwischen Seebrückenpfeilern. Die Spielfigur geht auf Gratfahrt über den bisherigen Konfliktpunkt und am Gipfel Eisstock unter dem Viadukt hindurch.

Typecheck und 159 Vitest-Tests bestanden. Die fünf Fehler in `trail-network.test.ts` traten auch auf dem unveränderten Stand `76d089ad` auf.

## 2026-12-02 · Minimap für die Orientierung auf der Insel

Beim Erkunden zeigt eine Minimap unten links das Gelände rund um die Spielfigur. Norden bleibt oben, der Spielerpfeil dreht sich mit der Blickrichtung, und eine Raute markiert den Bootssteg. Die Minimap teilt sich das im Hintergrund berechnete Geländeraster mit der großen Inselkarte. [Spielhandbuch](spielhandbuch.md#steuerung)

Typecheck, Clientbuild und 31 Vitest-Tests in sieben Dateien bestanden. Ein Chromium-Test auf einer ovalen Insel prüfte den Kartenversatz beim Gehen, die Pfeilrichtung beim Drehen und das gleichzeitige Laden beider Karten. In acht Fenstergrößen blieb die Minimap vollständig sichtbar und die Werkzeugleiste frei.

## 2026-12-02 · Neugierige Einhörner, Gipfel- und Schneeeinhorn

Auf Franks Wunsch reagieren alle sechs Einhornarten auf Spieler. Ein sichtbarer Besucher kann ein grasendes Tier dazu bringen, den Kopf zu heben, sich zuzuwenden und mit einigen Metern Abstand stehen zu bleiben. Lässt das Interesse nach, kehrt das Tier zum Weiden zurück. Schritt, diagonaler Trab und ein kurzer Galopp auf langen offenen Strecken haben eigene Beinbewegungen. Die geprüfte Bodenfläche bestimmt, wie weit das Einhorn umherstreift. Protokoll 86 überträgt die laufende Begegnung an alle Beobachter, auch bei späterem Beitritt.

Das Gipfeleinhorn lebt auf hoch gelegenen Absätzen nahe einem Gipfel und trägt eine goldene Gratzeichnung auf schiefergrauem Fell. Das Schneeeinhorn lebt auf Schnee und hat eisblaue Schneesterne und eine lange Wintermähne. Die Galerie zeigt beide Arten auf generierten Inseln. [Spielaufnahmen und Fundorte](inselwelt.md#einhörner-der-inseln) · [Asset-Herkunft](CLEAN_ROOM.md)

Der Raumtest prüfte an der Gipfelweide, dass ein zweiter Spieler während der Annäherung dieselbe Kopfwendung und Bewegung sieht wie der erste. Weitere Tests prüften Sichtschutz, Abstand, Rückkehr nach einem Geländeeingriff sowie Takt und Schwebephase im Galopp. Auf einer generierten 512er-Hafermark wurde eine natürliche Galoppstrecke vermessen. Typecheck, Client- und Simulationsbuild, 67 Vitest-Tests in elf Dateien und fünf Rust-Tests bestanden. Alle sechs Fundorte wurden im Spielrenderer aufgenommen.

## 2026-12-02 · Wilde Einhörner der Inseln

Auf Franks Wunsch leben Alpen-, Steppen- und Grasslandeinhörner auf den Inseln. Für Waldlichtungen kam eine vierte Art mit Farnzeichnung und kupferfarbenen Samenkapseln hinzu. Jede Art hat ein eigenes Fellmuster, Horn und Mähnenschmuck. Die Tiere grasen, wenden und laufen zwischen zwei Plätzen ihrer Weide. Inselzeit und Seed bestimmen ihre Bewegung auch im Mehrspieler. Aus der Nähe zeigt die Inselanzeige den Namen des anvisierten Tiers.

Vier Spielaufnahmen auf ovalen 256er-Inseln zeigen die Arten an ihren natürlichen Fundorten. Die Tests prüfen unter anderem das Absenken des Mauls, den Freiraum beim Wenden, die Sichtlinie zum Tier und die Weidewahl nach Überschwemmung, Bauarbeiten und erneutem Laden. Typecheck, Client- und Simulationsbuild sowie 49 Vitest-Tests in neun Dateien bestanden. [Spielbilder, Seeds und Koordinaten](inselwelt.md#einhörner-der-inseln) · [Asset-Herkunft](CLEAN_ROOM.md)

## 2026-12-02 · Musikarena SHAR im Flachland

Auf Franks Wunsch gibt es in sechs Biomen gelegentlich eine Freilichtarena mit dem Schriftzug SHAR. Der Generator würfelt einmal pro geeigneter Insel und sucht dann trockenen, flachen Baugrund mit Weganschluss. Ein breiter Mittelgang trennt die Sitzränge und führt zu den spielbaren Orgeltasten und Klangschalen. Der Seed kombiniert zwei Segeldächer, drei Festivalfarben und drei Rangformen. In der ersten Spielaufnahme ging der Schriftzug im Bühnenschatten unter. Helles Mondbein macht die Buchstaben lesbar, zwei Oberlichter lassen Tageslicht auf die Instrumente fallen.

Für alle sechs Biome wurde eine natürlich platzierte Arena mit Weg vom Bootssteg gefunden. Auf zwei Inseln ging die Spielfigur vom Zuweg auf den Sitzrang, über die Bühnentreppe zu den drei Orgeltasten und zurück. Die Sichtprüfung erfasste alle Buchstaben und Zwischenräume bei beiden Dachformen in vier Drehungen. Spielaufnahmen zeigen die Arena auf der Steppe, im mediterranen Biom und neben einem Appenzeller Hof. Typecheck, Client- und Simulationsbuild sowie 78 Tests in elf Dateien bestanden. Ein zusätzlicher Expeditionstest scheiterte am „Windmesser am Fels“. Derselbe Fehler ließ sich im Ausgangsstand reproduzieren. [Standorte und Spielbilder](inselwelt.md#musikarena-shar)

## 2026-12-02 · Appenzeller Talhöfe und Hütten im Alpstein-Stil

Auf Franks Wunsch stehen im Alpenflachland begehbare Kreuzfirsthöfe und Heidenhäuser. Aufnahmen aus Gais und Unterschlatt gaben die beiden Firstrichtungen und die Reihenfenster vor. Bemaltes Täfer, Fenstergruppen, Stalllänge, Deckung und Nebenbau variieren von Hof zu Hof. Wiederholungen eines Hoftyps bekommen eigene Weganschlüsse. Nach der ersten Bildprüfung erhielten die Fenster helle Sprossen, die Dachkanten schmalere Bretter und die Höfe offene Mähwiesen. Für beide Almhütten entstanden drei Dachformen, kleine Fenster mit grünen Läden und Holzbeigen nach Fotos von der Alp Soll und den Hasenplatten. Beim Begehen zweier absteigender Wanderwege fiel die niedrige Schopftraufe auf. Sie sitzt jetzt einen Block höher.

Auf fünf dicht erschlossenen, ovalen Alpeninseln mit 768 × 768 Blöcken fanden sich zwei bis sechs Höfe. Auf `alpen:Appenzellerland 0~reich` sind es drei je Bauform. Der Spielercontroller ging bei beiden Hoftypen vom Weg durch Stube und Tenne, öffnete die Truhe im Obergeschoss und kehrte zum Weg zurück. Der Hüttentest prüfte die Silhouetten und den Durchgang am Stichweg über 24 Seeds in allen vier Drehungen. Typecheck, Client- und Simulationsbuild sowie 103 Tests in 19 betroffenen Vitest-Dateien bestanden. In einem zusätzlichen Geometrietest scheiterten dieselben acht Papierlaternen-Erwartungen wie im separat geprüften Ausgangsstand. [Spielbilder, Standorte und Szenen](inselwelt.md#appenzeller-höfe-und-almhütten) · [Fotoreferenzen](CLEAN_ROOM.md)

## 2026-12-02 · Einstieg und Umlauf der Gipfelseilbahn

Auf Franks Hinweis den Einstieg am seitlichen Bahnsteig geprüft. Dort lag die Spielerfigur außerhalb des bisherigen Radius um die Kabinentür. Die Einstiegszone folgt jetzt der Bahnsteigkante. Mit **R** steigt die Figur in die gerade wartende Gondel ein. Vier Gondeln pro Strecke fahren im Umlauf über getrennte Berg- und Talseile. Breitere Hallen und Querträger lassen Platz für beide Stränge und die Umlenkrollen. Ab Generator 87 werden vorhandene Seilbahnstrecken beim Laden nach dem neuen Bauplan berechnet. Protokoll 85 überträgt zusätzlich die Gondelnummer, damit die Sitzplätze je Kabine vergeben werden. [Inselwelt und Spielaufnahmen](inselwelt.md#mit-der-seilbahn-auf-den-gipfel)

Der Raumtest geht vom Fußweg zum Bahnsteig und prüft getrennte Gondeln, freie Ausstiegsplätze und die Rückfahrt. Eine Stichprobe über 21 generierte Strecken in neun Biomen prüfte 126 Einstiege und knapp 60.000 Sitzpositionen im Umlauf. Typecheck, Client- und Simulationsbuild, 93 Vitest-Tests, fünf Rust-Tests und beide Prüfszenen bestanden.

## 2026-12-02 · Fußwege und Wegweiser zu U-Bahn-Stationen

Auf Franks Wunsch bindet Generator 90 öffentliche U-Bahn-Eingänge an das Inselwegenetz an. Die Planung verwendet vorhandene Zuwege und legt bei Bedarf neue an. An gemeinsamen Umstiegseingängen bündeln sich die Wege, örtliche Zubringer erschließen Stationen abseits des Hafennetzes. Wegweiser und Inselkarte zeigen den Stationsnamen, Schilder am Bahnhof weisen zurück zum Bootssteg oder zum örtlichen Inselweg.

Spielertests gehen von den Zuwegen auf einen Außenbahnsteig, zu einer Viaduktstation und in einen Tunnelbahnhof. Die Kartentests prüfen gemeinsame Eingänge und örtliche Wege im Archipel. Am Nordgarten wird der vorhandene Gratweg als Zuweg ausgeschildert. Typecheck und 154 Vitest-Tests bestanden. Dieselben fünf Wegenetztests scheiterten bereits im Ausgangsstand. [Inselwelt](inselwelt.md#mit-der-bahn-durch-die-insel)

## 2026-12-02 · Gleichmäßigere Fußwege und Wegmarken

Auf Franks Wunsch bewertet Generator 89 Höhenwechsel auf Fußwegen zu trockenen Zielen stärker und prüft bei Bedarf Aufschüttungen, kurze Stege und Felstunnel. Die Tunnel lassen über Stufen und Leitern Kopffreiheit. Decken- und Wandlampen führen durch die Passagen, einzelne Portale erhalten je nach Biom und Seed einen Rahmen aus Balken oder Mauerwerk. Nach der Platzierung der Bauwerke zeigen Terrakottamarken und Windrosenmosaike den Verlauf naturnaher Wege, auch an Leiterübergängen.

Auf der ovalen Grauweite `grauweite:Landweg 6~reich` mit 768 × 768 Blöcken summieren sich Auf- und Abstiege auf dem Zubringer zum Schalenhof jetzt auf 15 statt 45 Blöcke. Der Test läuft die Strecke mit der Spielfigur in beide Richtungen und prüft Lichtabstände, Kopffreiheit, Aufschüttung und Brücke. Ein Alpentest prüft die Wegmarken an Leiterübergängen. Typecheck und 143 Vitest-Tests bestanden. Dieselben fünf Wegenetztests scheiterten im unveränderten Ausgangsstand. [Inselwelt](inselwelt.md)

## 2026-12-02 · Rezeptbuch und gemeinsam beheizte Öfen

Herstellung zeigt Rezepte mit Zutaten, Varianten, Anordnung und Ausgabe vor dem Bestätigen. Bretter, Stäbe, Werkbank, Holzspitzhacke, Kiste und Türen haben neue Mengen. Ein Schmelzofen wird mit einer Kohle angeheizt und liefert acht Einheiten für Schmelzen, Brennen, Backen oder Rösten. Die Resthitze steht allen an diesem Ofen zur Verfügung und bleibt beim Speichern erhalten. Geröstete Salzbohnen ergänzen die essbare Nahrung.

Typecheck, Client- und Simulationsbuild sowie 148 relevante Vitest-Tests bestanden. Der Raumtest prüft die gemeinsam sichtbare Resthitze, erfolglose Vorgänge und die Weiterverwendung nach einem Neuladen. Drei Fehler in den Geologie-Tests für Ebenholzdschungel, Aschelande und Salzpfanne waren bereits auf dem Ausgangsstand reproduzierbar. [Rezeptbuch und Ofen](spielhandbuch.md#herstellung-und-rezeptbuch)

## 2026-12-02 · Biommusik nach Spielpausen fortsetzen

Menüs verwarfen den laufenden Titel und ließen das Spiel danach bis zum nächsten Musikanlass stumm. Der Titel pausiert jetzt beim Öffnen eines Menüs und setzt beim Weiterspielen an derselben Stelle wieder ein. Auch beim Stummschalten und beim Tabwechsel bleibt die Position erhalten. Beim Verlassen oder Wechseln der Insel wird der bisherige Titel freigegeben.

Typecheck und 34 Vitest-Tests in sieben Dateien bestanden. Die Fälle zur Wiederaufnahme prüfen die erhaltene Wiedergabeposition, einen während der Pause eintreffenden Katalog und einen unterbrochenen Wiedergabestart. [Biommusik](inselwelt.md#biommusik)

## 2026-12-02 · Das Hospiz am bestehenden Passweg

Die bisherigen Hospizplätze auf Passlicht 162 und 104 fielen beim gemeinsamen Platzieren der zehn Alpenbauten aus. Das Hospiz sucht jetzt nach der Wegplanung einen Platz. Zwischen den Geländeproben für seinen Bauplatz dürfen bis zu zwölf Blöcke Höhenunterschied liegen. Auf Passlicht 130 steht der Dachreiter, auf Passlicht 40 der Quergiebel. In beiden Aufstellungen trug die Spielfigur die letzte Schale zum Tisch, hob den Docht und ging über die Andachtsnische zum Weg zurück. Der Voxeltest prüfte unter den 333 Bodenfeldern von Haus und Windfang die Auflage des Sockels bis zum natürlichen Hang. Zwei neue Ansichten zeigen die Talseite beider Standorte. [Testinseln und Spielbilder](inselwelt.md#hospiz-zur-letzten-schale)

## 2026-12-02 · Hospiz zur letzten Schale

Die Passgastfreundschaft der Alpen hat einen spielbaren Ort bekommen. Im gedeckten Windfang versetzt sich der Weg zur Pilgerstube. Vom Gemeinschaftstisch gelangt man in die Küche oder in die Andachtsnische. Wer Nelas letzte Portion holt und ihren Platz deckt, kann den Docht daneben heben. Auf Passlicht 162 und 104 ging die Spielfigur vom Inselpfad zur Truhe, trug die Schale in der Werkzeugleiste, stellte sie auf das violette Tuch und kehrte über die Andachtsnische zum Weg zurück. Der Docht prüft die Schale, bevor sich der Tischzustand ändert.

Der Typecheck und die Hospiz-, Alpenweg- und Architekturtests bestanden. Die Bildprüfung führte zu einem bündig aufliegenden Dachreiter, einer geschlossenen Traufe und einer eigenen Textur für die Gerstensuppe. Acht verlustfreie Aufnahmen zeigen die zwei Kapellendächer, die Räume und Nelas Platz vor und nach dem Servieren. [Testinseln und Spielbilder](inselwelt.md#hospiz-zur-letzten-schale) · [Spielertest](../tests/letzte-schale.test.ts)
## 2026-12-02 · Haus der drei Putzsterne

Für die Alpen entstand Serainas Engadinerhaus mit getäfelter Stube, Kachelofen, tiefen Trichterfenstern und einer Durchfahrt zur Heuscheune. Ein Stufensockel wich nach der ersten Begehung einer auf den Inselweg abgesenkten Torschwelle. Drei Schablonen im Haus wenden einzelne Felder des eigenen Sgraffitobands. Das Haus erhält seinen Platz nach dem Bau der Inselwege. Auf „Serainas Kalk 9“ und „Serainas Kalk 19“ stimmen Bauformen, Anker, Drehungen und die letzten sechs Wegzellen im Einzelkatalog und mit allen zehn Alpenbauten überein. Bei laufender Inselphysik wendete die Spielfigur die drei Schablonen, prüfte den gesperrten und den gelösten Stempel, holte die Medaille und ging auf den Inselweg zurück. Im Einzelkatalog bewahrten 15 Vergleichsinseln die früheren Wege, Wegweiser und Fundorte einschließlich des Quarzkamm-Aufstiegs. Typecheck und 58 Tests in neun Vitest-Dateien bestanden. Beide Szenen erfüllten ihre Sollwerte auch im Zehnerkatalog. Die acht Spielbilder stimmen pixelgenau mit den neuen Rendereraufnahmen überein. [Testinseln und acht Spielbilder](inselwelt.md#haus-der-drei-putzsterne) · [Controllerprüfung](../tests/putzsterne.test.ts)
## 2026-12-02 · Wolkenbriefwarte nach dem Bau der Inselwege

Damit der gemeinsame Alpenkatalog das Wegenetz zum Quarzkamm erhält, bekommt die Warte ihren Platz nach der Wegeplanung. Auf Wolkenpost 8 steht nun die Doppelhaube am steilen Hang, auf Wolkenpost 20 die hohe Meridiankuppel über der Küste. In der Prüfszene und im Besuchstest trifft der Rechtsklick die Grundplatte der Briefpresse aus beiden Blickrichtungen.

Auf beiden Seeds stimmen Bauanker, Drehung und Pfadanschluss im Einzelkatalog und mit allen zehn Alpenbauten überein. Der Spielercontroller erreichte beide Instrumente, druckte und las den Brief und ging zurück zum Pfad. Typecheck, Client- und Simulationsbuild bestanden. 122 von 128 Tests bestanden. Dieselben fünf Abweichungen im Wegenetz und die um einen Block höhere Niederschlagsdecke traten auch auf dem unveränderten Stand `c5693ebd` auf. Die neun WebP-Aufnahmen sind pixelgleich mit den Rendererbildern. [Standorte und Bilder](inselwelt.md#wolkenbriefwarte)

## 2026-12-02 · Wolkenbriefwarte

Die neue Gipfelwarte sammelt zwei Beobachtungen für die Passpost. Schalenmesser und Wolkenspiegel halten ihren Messzeitpunkt getrennt fest. Die Presse setzt beide Werte zu einem lesbaren, im Spielstand gespeicherten Wetterbrief zusammen. Für den Sichtvergleich bekamen die Doppelhaube ein eigenes kupfernes Windtürmchen und die Kuppeln einen durchgehenden Meridianschlitz.

Auf zwei natürlichen Inseln gingen die Spielercontroller vom markierten Pfad durch die Wetterstube auf beide Terrassen, druckten den Brief und erreichten wieder den Pfad. Die Tests wechseln das Wetter zwischen den Messungen, stellen eine Kiste ins Ausgabefach und laden den gespeicherten Brief neu. Die bisherigen beiden Graubünden-Fundorte behalten ihre Koordinaten und Ausrichtungen. Typecheck, Client- und Simulationsbuild bestanden. Von 64 Vitest-Tests in sechs Dateien bestanden 63. Der Niederschlagsdeckentest erwartet Höhe 37 und misst 38, auch auf dem unveränderten Ausgangscommit `c5693ebd`. [Spielertests](../tests/wolkenbriefwarte.test.ts) · [Neun Aufnahmen und Testseeds](inselwelt.md#wolkenbriefwarte)
## 2026-12-02 · Schichtbad im gemeinsamen Alpenkatalog

Das Schichtbad sucht nach der Wegeplanung einen freien Bauplatz mit Anschluss an seine Eingangstreppe. Unter allen zehn Alpenbauten liefern Quellstimme 27 und 7 denselben Terrassenflügel und dieselbe Klangwarte wie im Einzelstand. Der Spielcontroller prüfte auf beiden Inseln Hinweg, Bad, Klangrätsel und Rückkehr mit dem Trinkkrug. Für den steilen Zulauf zur Klangwarte berücksichtigt der Besuchstest die aufgesetzten Wegtreppen bei der erwarteten Fußhöhe. Typecheck und 53 gezielte Vitest-Tests bestanden. Der Abgleich mit `c5693ebd` bestätigte auf 15 Bestandsinseln alle bisherigen Routen, Bauplätze und Wegweiser. Die Bildsammlung zeigt acht Spielaufnahmen der neuen Testinseln, darunter die geschlossene und geöffnete Quellfuge vom selben Standpunkt. [Testinseln und Bilder](inselwelt.md#schichtbad-an-der-quellfuge)

## 2026-12-02 · Schichtbad an der Quellfuge

In den Alpen erinnert ein begehbares Quellbad an geschichtete Valser Steinwände und schmale Oberlichter. Vom Klangraum führt Adas Rätsel über ein kleines Bad in die Quellnische. Die beiden Referenztöne lassen sich anhand farbiger Nischen und unterschiedlich langer Einlagen wiedererkennen. Nach der ersten Bildprüfung bekamen die Seitenfenster auskragende Platten, die Dachaufbauten offene Lichtschächte und der Klangweiser zwei Leuchten. Ein trockener Absatz am flachen Beckenrand erleichtert den Ausstieg. [Acht Spielaufnahmen und natürliche Testinseln](inselwelt.md#schichtbad-an-der-quellfuge)

Der Spielcontroller erreichte auf „Quellstimme 2“ und „Quellstimme 17“ beide Rufnischen, betrat und verließ das Wasser, prüfte die geschlossene Fuge, öffnete sie mit dem passenden Akkord und kehrte mit dem Krug zum Wanderweg zurück. Der offene Durchlass blieb nach 240 Schritten der Inselphysik begehbar. Auf „Graubünden-3“ blieben Steinbockwarte und Lärchenjochhütte an den dokumentierten Standorten. Typecheck, 27 gezielte Vitest-Tests und die Szenenprüfungen für den offenen und geschlossenen Zustand bestanden. [Spielertest](../tests/alpen-schichtbad.test.ts)
## 2026-12-02 · Weganschluss der Gletscherherberge

Die Herberge erhält ihren Bauplatz nach den bestehenden Inselwegen. Im gemeinsamen Versuch mit zehn Alpenbauten war die Doppelfalte auf Firnglas 69 ausgefallen. Auf Gratlicht 41 und Firnglas 288 stehen jetzt in beiden Aufstellungen dieselben Dächer an denselben Weganschlüssen. Der Spielercontroller lief jeweils vom Weg über beide Treppen bis zur Galerie, taute die Glocke auf, schlug sie mit 392 Hz an und kehrte zum Weg zurück. [Testinseln und Spielbilder](inselwelt.md#oberlicht-vom-gletschergrat)

## 2026-12-02 · Oberlicht vom Gletschergrat

Für das Alpenbiom entstand Runas Gletscherherberge mit gefalteter Metallhülle, Fensterband, Trockenraum und Lärchenkojen. Ein Zug am Wärmeschacht taut die Ankunftsglocke auf. Auf Gratlicht 41 und Firnglas 69 erreichte die Spielfigur die Galerie über beide Treppenläufe, schlug den Klöppel hörbar an und ging ohne Sprung zum Inselpfad zurück. Der größere Geländeprüfradius hält den historischen Zugang zum Quarzkamm frei. Die Steinbockwarte und die Lärchenjochhütte stehen auf Graubünden-3 weiterhin an ihren dokumentierten Stellen.

Typecheck, drei Oberlicht-, sechs Alpenweg- und 18 Architekturtests bestanden. Der zusätzliche Expeditionstest zum Windmesser am Fels erwartet auf main und auf dem Feature-Stand eine Treppenstufe an derselben Quarzsäule. Acht verlustfreie Spielaufnahmen zeigen Bauformen, Räume und beide Glockenzustände. [Testinseln und Bilder](inselwelt.md#oberlicht-vom-gletschergrat) · [Spielertest](../tests/gratoberlicht.test.ts)
## 2026-12-02 · Stadel der verlorenen Hausmarke

Für die Alpen entstand ein gemeinsamer Kornspeicher auf auskragenden Steinplatten. In der breiten Langtenne oder im hohen Lüfterstadel ordnet die Spielfigur eine Garbe der Familie zu. Nach der Bildprüfung erhielt die Langtenne eine Trockengalerie und die Stiege offene Holzstützen. Auf zwei natürlichen Inseln gingen die Controller vom Weg zu den Abteilen und zurück. Beide bestehenden Alpenbauten auf Graubünden-3 behielten Lage und Ausrichtung. Typecheck, beide Szenen und 20 Architektur- und Besuchstests bestanden. In fünf weiteren Testsuiten bestanden 44 von 52 Tests. Die acht Abweichungen für Papierlaternen der Holzarten sind auf der Ausgangsbasis dokumentiert. [Testinseln und Spielbilder](inselwelt.md#stadel-der-verlorenen-hausmarke) · [Controllerprüfung](../tests/hausmarkenstadel.test.ts)

Nach Übernahme des Rochenhauses tragen neun Steinsegmente je Stadelbein eine runde, flach auskragende Mäuseplatte. Vier vergitterte Öffnungen können den Hangsockel je nach Gelände gliedern. Der Stadel erhält seinen Platz nach dem Bau der Inselwege. Auf „Graubünden-3“ und „Mines Tenne 1“ stimmen Bauformen, Anker, Drehungen und die letzten sechs Wegzellen im Einzelkatalog und mit allen zehn Alpenbauten überein. Bei laufender Inselphysik ging die Spielfigur vom Weg zu beiden Abteilen, prüfte die falsche Familienkerbe, verbuchte die Garbe im richtigen Fach und kehrte zum Weg zurück. Der Einzelkatalog bewahrte auf 15 Vergleichsinseln die früheren Wege, Wegweiser und Fundorte einschließlich des Quarzkamm-Aufstiegs. Typecheck und 57 Tests in neun Vitest-Dateien bestanden. Beide Szenen erfüllten ihre Sollwerte auch im Zehnerkatalog. Die sechs WebP-Bilder stimmen pixelgenau mit den neuen Rendereraufnahmen überein.
## 2026-12-02 · Kehrbogen nach dem Bau der Inselwege

Die Bergbahn bekommt ihren Bauplatz erst nach der Planung der Inselwege. Damit bleibt der Quarzkamm vom Anleger aus erreichbar, wenn der Alpenkatalog wächst. Auf Kehrrötel 31 führen zwei weite Bögen ins breite Depot, auf Kehrrötel 54 drei kurze Bögen ins schmale Depot. Beim zweiten Seed ändert sich durch die anderen neun Entwürfe der letzte Wegknick. Die Treppe beginnt auf beiden Katalogständen am selben Block.

Der Spielercontroller ging auf beiden Inseln im Einzelkatalog und mit allen zehn Alpenbauten vom Pfad zum Hebel, rangierte die Lore hin und zurück und erreichte wieder den Pfad. Bauanker, Drehung und Pfadanschluss sind im Besuchstest festgehalten. Typecheck und 49 Tests in fünf Dateien bestanden, darunter der Quarzkamm-Aufstieg. Die sieben neu gerenderten Aufnahmen zeigen die Bogenweiten aus gleichem Blickwinkel und den Gleiswechsel auf Kehrrötel 31. Die WebP-Dateien sind pixelgleich mit den Rendererbildern. [Standorte und Bilder](inselwelt.md#kehrbogen-der-roten-lore)

## 2026-12-02 · Kehrbogen der roten Lore

Das Alpenbiom hat eine begehbare Grubenbahn mit zwei weiten oder drei kurzen Steinbögen. Seras Depotweiche versetzt die Lore zwischen den beiden Prellböcken. Die Standortprobe verlangt am Galerieende einen Gegenhang oder ebenen Anschluss. So blieb auch der ausgeschilderte Weg zum Quarzkamm auf der historischen Jurakämme-Insel durchgehend. Nach der ersten Bildprüfung bekamen das Felswiderlager gestufte Schichten und die Treppe offene Joche.

Auf zwei natürlichen Inseln gingen Spielercontroller vom Pfad bis zur Weiche und zurück. Beide Rangierfahrten und die Ablehnung eines belegten Gleises wurden geprüft, ebenso der Freiraum entlang der geplanten Metrogleise und beide früheren Graubünden-Fundorte. Typecheck und 46 Vitest-Tests in fünf Dateien bestanden. [Test und Testseeds](../tests/kehrbogen.test.ts) · [Sieben Spielaufnahmen](inselwelt.md#kehrbogen-der-roten-lore)
## 2026-12-02 · Nevèra im gemeinsamen Alpenkatalog

Damit die bisherigen Inselwege ihren Verlauf behalten, sucht die Nevèra ihren Bauplatz nach der Wegeplanung. Auf Firnkrug 0 und 6 stimmen Bauanker, Drehung, Dachform und der letzte Wegabschnitt im Einzelstand und im Katalog aller zehn Alpenbauten überein. Der Spielcontroller holte auf beiden Inseln die Milch, kühlte sie und kehrte mit der Kanne zum Weg zurück. Der Vergleich von 15 Bestandsinseln mit `c5693ebd` bestätigte alle 164 bisherigen Routen, 482 Wegweiser und 226 Bauplätze. Die sechs neuen WebKit-Aufnahmen sind pixelgleich mit den bisherigen Renderings. [Testinseln und Bilder](inselwelt.md#nevèra-vom-letzten-schnee)

## 2026-12-02 · Nevèra vom letzten Schnee

Die Alpen haben einen runden Schneespeicher nach den Tessiner Nevère bekommen. Der Geräteanbau liefert Nelas Milchkanne. Der Weg zum Eissims erklärt den einstigen Gebrauch des Schachts. Zwei natürliche Testinseln zeigen die kurze Laube unter der Spitzkappe und die lange Remise unter der Flachkappe. Beim Begehen fiel eine überstehende Platte über der Mauertreppe auf. Nach der Korrektur gelang auf beiden Inseln der Rundgang vom Wanderweg über die Truhe und den Eissims zurück zum Weg, mit der gekühlten Kanne im Inventar. [Testinseln und sechs Spielaufnahmen](inselwelt.md#nevèra-vom-letzten-schnee)

Nach der Übernahme des Rochenhauses aus `main` wurden alle sechs Aufnahmen mit dem aktuellen Texturatlas neu gerendert. Typecheck und alle 39 Tests für Architektur, Nevèra, Rochenhaus und Interaktion bestanden. Die gekühlte Kanne ließ sich nach 240 Schritten der Inselphysik wieder aufnehmen. Beide WebKit-Szenen erfüllten ihre Sollwerte. Auf `alpen:Graubünden-3~reich` behielten Steinbockwarte und Lärchenjochhütte ihren Standort und ihre Ausrichtung. [Spielertest](../tests/alpen-nevera.test.ts)
## 2026-12-02 · Suonensteg am Dursthang

Für die Alpen entstand eine begehbare Walliser Wasserleite mit Hornkanzel oder überdachtem Hüterweg. Aus Vrenis Aufteilung der Wasserrechte wurde ein Arbeitsgang mit zwei unabhängigen Schützen. Nach der ersten Bildprüfung bekamen Felsfuß und Treppe gestaffelte Schuttbänke und freiliegende Traghölzer. Auf zwei natürlichen Inseln erreichte die Figur vom ausgeschilderten Pfad aus das Quellende und die Stube und ging anschließend zurück. Die Wasserphysik füllte nur die freigegebenen Messbecken. [Testinseln und Spielaufnahmen](inselwelt.md#suonensteg-am-dursthang)

Der Vergleich aller zehn Alpenbauten zeigte, dass zusätzliche Bauten bestehende Inselwege verlagerten. Der Suonensteg nutzt deshalb die Platzierung nach Abschluss der ursprünglichen Wege. Auf 15 Vergleichsinseln des Einzelentwurfs blieben alle 164 ursprünglichen Routen, 482 Wegweiser samt Zielen, Fundorte und Bootsanleger erhalten. Auf Wasserkehr 766 und 211 stimmen Standort, Form und Ankunft im Einzel- und Zehnerkatalog überein. In beiden Katalogen erreichte die Figur die Schützen und kam nach der Wasserzuteilung zum Pfad zurück. Typecheck, Client- und Simulationsbuild sowie 42 Tests in fünf betroffenen Dateien einschließlich Quarzkamm bestanden. Die sieben veröffentlichten Bilder wurden auf diesen Inseln neu gerendert und pixelgenau verglichen. [Spieler- und Standorttest](../tests/suonensteg.test.ts)

## 2026-12-02 · Rochenhaus am offenen Knoten

Miras Rettung aus dem Tangbogen bekommt an der Kelpküste einen besuchbaren Ort. Das Gezeitenobservatorium trägt zwei geschwungene Kupferflossen. Über Wasser liegen Koje und Kartenpult, darunter die trockene Fenstergalerie mit Haspel. Wer zur markierten Boje schwimmt und den Zug erwidert, öffnet das Rettungsfach. Spannweite, Flossenschwung und Zahl der Fensterbuchten hängen vom Seed ab. Das Rochenhaus bekommt seinen Platz, wenn die bisherigen Fundorte und Inselwege feststehen. Es ist der 466. Katalogeintrag. Der Abgleich mit `3197e948` bestätigte alle 465 bisherigen Einträge samt Pool-Zuordnung und Reihenfolge, darunter die ursprünglichen 464 und Maras Saatkammer. Auf zwölf Kelpküsteninseln behielten alle 83 früheren Fundorte ihre Koordinaten, Ausrichtung und Reihenfolge. [Testinseln und zehn Spielaufnahmen](inselwelt.md#rochenhaus-am-offenen-knoten)

Die Bildprüfung zeigte zunächst eine senkrechte Wasserfläche unmittelbar hinter den Fenstern. An der Grenze zwischen einer vollen Wasserzelle und einer quer stehenden Scheibe zeichnet der Mesher jetzt das benetzte Glas. So bleiben Tang und Korallen von der Galerie aus sichtbar. Bei laufender Inselphysik wurden die Treppe, der Flossenschwung und der abgewinkelte Schwanz abgestützt. Auf „Miras Lot 1“ und „Miras Lot 7“ lief und schwamm die Spielfigur vom Wasser zur Haspel, zur Boje, zum geöffneten Rettungsfach und zurück ins Meer. Nach dem Einholen der Marke waren alle gesetzten Baublöcke wieder im Ausgangszustand. [Spielertest](../tests/ray-house.test.ts) · [Prüfszene](../scenes/rochenhaus.ts)

Gemeinsam mit Maras Saatkammer benötigten die neuen Materialien eine 27. Reihe im Texturatlas. Acht Pixel Rand je Kachel halten ihn bei 3888 × 3888 Pixeln und schützen die Texturen bis zur dritten Mip-Stufe. Typecheck sowie Client- und Simulationsbuild bestanden. In 21 betroffenen Vitest-Dateien bestanden 239 von 251 Tests. Alle zwölf Abweichungen traten mit denselben Meldungen auf dem unveränderten `3197e948` auf. Acht betreffen die Lichthöhe der Holz-Papierlaternen, eine den Windmesser am Fels und drei die Startplätze in Aschelanden, Salzpfanne und Ebenholzdschungel. Beide Szenenprüfungen liefen mit Generator 88 über 240 Simulationstakte. Alle zehn veröffentlichten WebP-Aufnahmen sind pixelgleich mit den gerenderten Bildern.

## 2026-12-02 · Zweiradmühle am Klopfstein

Das Alpenland erhält eine begehbare Mühle nach dem Vorbild der Muglin Mall. Zwei getrennte Schützen setzen je ein Strauberrad und sein Werkzeug in Bewegung. Der Mahlgang liefert Windkornmehl, die dreifache Stampfe ein platzierbares Gerstenmaß. Zwischen den Rädern führt der Inselweg in die Kornstube. Der Seed bestimmt, ob jedes Rad eine eigene kupferne Haube trägt oder beide unter einer langen Trockenlaube laufen. Nach der ersten Bildprüfung erhielten das Gerinne einen gemeinsamen Obergraben, der Brückensockel Stützen bis ins Gelände und die Maschinen sichtbare Hammerführungen und einen festen Korntrichter. [Testinseln und Spielbilder](inselwelt.md#zweiradmühle-am-klopfstein)

Die Mühle wird nach der Planung der bestehenden Inselwege platziert. Auf `alpen:Klopftakt 17~reich` und `alpen:Klopftakt 24~reich` erreicht die Spielfigur die Korntruhe, beide Schützen und Arbeitsplätze und kehrt mit Mehl und geschälter Gerste zum Pfad zurück. Im Einzelstand sowie unter allen zehn Alpenbauten blieben Anker, Drehung und Radstube je Insel gleich. Auf der bestehenden Archipelinsel mit dem Quarzkamm erhielten sich in beiden Ständen alle zwölf Wege einschließlich der 1198 Wegpunkte zum Gipfel. Der Standorttest prüft außerdem Steinbockwarte und Lärchenjochhütte auf der Graubünden-Insel. Typecheck, Client- und Simulationsbuild, 98 Tests in elf betroffenen Vitest-Dateien sowie die sieben Mühlentests im Zehnerstand bestanden. Die acht von den beiden endgültigen Standorten stammenden WebP-Aufnahmen entsprechen pixelgenau dem Szenenrenderer. [Prüfszene](../scenes/zweiradmuehle.ts)

## 2026-12-02 · Maras Saatkammer unter Bims

Maras gerettete Mohnsaat aus der Chronik der Aschelande lässt sich jetzt selbst aussäen. Über der Kammer stehen zwei hohe oder drei gestaffelte Kupferkapseln. Unter dem Bims spannt sich Maras bestickter Rocksaum über die Saatfächer. Wer am Sortiertisch den Ausguss vom Ölkrug zum Saumsieb dreht, kann die Lade öffnen und zwei Saatbriefe holen. Auf beiden natürlichen Testinseln ging die Spielfigur vom ausgeschilderten Weg bis zur Truhe, säte auf dem Rückweg einen Brief aus und erreichte den Ausgangsweg wieder. [Testinseln und acht Spielaufnahmen](inselwelt.md#maras-saatkammer-unter-bims) · [Spielertest](../tests/maras-seed-vault-visit.test.ts)

Der Vergleich mit `734c957d` ergab 464 erhaltene Katalogeinträge in derselben Reihenfolge, einschließlich der Zuordnungen für 56 Biome, sieben Standortpools und Unterwasserbauten. Die Saatkammer ist der 465. Eintrag. Auf 16 Aschelande-Inseln behielten alle 284 bisherigen Fundorte Lage, Ausrichtung und Reihenfolge. Typecheck, Client- und Simulationsbuild sowie alle sechs Saatkammertests bestanden. In den 17 betroffenen Vitest-Dateien bestanden 163 von 176 Tests. Die acht Fehler bei Holz-Papierlaternen und fünf bei Inselwegen traten mit denselben Fehlermeldungen auf dem unveränderten Ausgangscommit auf. Die acht veröffentlichten WebP-Aufnahmen sind pixelgleich mit den Rendererbildern von Generator 88. [Prüfszene](../scenes/maras-saatkammer.ts)

## 2026-12-02 · Kronenpost und Spiegelzisterne im gemeinsamen Katalog

Für die Zusammenführung wurden beide Blockgruppen und beide Biom-Einträge übernommen. Auf dem gemeinsamen Stand umfasst der Katalog 464 Prefabs. Ein Vergleich der Katalogabfragen für alle 56 Biome bestätigte Zuordnung und Reihenfolge der 462 bisherigen Einträge. Typecheck, 58 betroffene Tests und die vier Szenenprüfungen für Kronenpost und Spiegelzisterne bestanden.

## 2026-12-02 · Spiegelzisterne unter der Karstrose

Der Marmorkarst hat einen begehbaren Stufenbrunnen bekommen. Über dem Lichtschacht steht je nach Seed eine breite Schalenrose oder ein hoher Kelch aus Rosenmarmor. Zwölf Stufen führen zu Merets Pegelkrügen und zum Vorratstank. Ein Kippspiegel beleuchtet die Silberaugen im Messbecken. Am bestehenden Soleverteiler lässt sich der Zulauf öffnen. Die Zisterne sucht erst nach den bisherigen Fundorten einen Bauplatz. Der Katalogabgleich mit `b249bef6` ergab 462 erhaltene Einträge und einen neuen. [Testinseln und sieben Spielaufnahmen](inselwelt.md#spiegelzisterne-unter-der-karstrose)

Bei der ersten Begehung verdeckte die Einfassung den Ventilgriff von der Seite. Zwei Aussparungen halten ihn jetzt vom trockenen Gang aus erreichbar. Nach der ersten Bildprüfung bekamen die drei Messmarken und der Wandspiegel gemeinsam schaltbare Einlagen. Auf „Merets Probe 6“ und „Merets Probe 119“ lief die Figur vom ausgeschilderten Weg ins Gewölbe, kippte den Spiegel, öffnete den Zulauf und brachte alle drei Krüge aus der Truhe zurück. Die Wassersimulation erreichte auf beiden Inseln alle drei Marken. Die Standorte und Ausrichtungen der bisherigen Leitbauten wurden auf diesen Inseln und auf „Himmelskuppel 0“ und „Himmelskuppel 5“ mit der Ausgangsversion verglichen. [Spielertest](../tests/mirror-cistern.test.ts)

Typecheck, Clientbuild, Build der Node-Spielsimulation und alle neun Zisternentests bestanden. Der Abgleich mit dem zwischenzeitlich veröffentlichten Generator 88 erhielt auf beiden Inseln Lage, Bauform und Wasserprobe. Die sieben Ansichten wurden damit erneut gerendert. Auf diesem Stand bestanden in 18 betroffenen Vitest-Dateien 127 von 138 Tests. Alle elf Abweichungen ließen sich auf dem unveränderten Ausgangscommit reproduzieren. Acht betreffen die Papierlaternen der Holzarten, je eine die Polarlicht-Weberei in der Fundortliste, den Windmesser am Fels und die Hütte an der negativen Chunkgrenze. [Prüfszene](../scenes/spiegelzisterne.ts)

## 2026-12-02 · Kronenpost am Roten Siegel

Die Post ergänzt die Rotholzkrone und das Wurzelhaus als nachrangiger Mammutwald-Fundort. Der Fußweg zur Hochstube führt über zwei Außentreppen. Der Fährbrief legt dieselbe Höhe am Seil zurück und entriegelt in der Sortierstube die Truhe mit der Laterne für die letzte Fähre. Jettes Siegel erklärt den neuen Besuchsauftrag am Bootssteg. Der Katalog umfasst jetzt 463 Prefabs.

Auf beiden ovalen 768er-Prüfinseln erreichte die Spielfigur die Stube vom ausgeschilderten Zugang aus ohne Sprung, holte die Laterne und ging zurück. Geprüft wurden auch die verklemmte Gegenstation, der Rückversand, die erneut geöffnete Truhe und die unterschiedlichen Stubenbreiten, Äste und Baumhöhen. Typecheck, 94 Vitest-Fälle in 15 betroffenen Suiten und beide Szenenprüfungen bestanden auf Generator 88. Drei zusätzliche Suiten meldeten zwölf auf dem unveränderten Zielstand `460496ab` reproduzierte Abweichungen bei acht Holz-Papierlaternen und vier Biom-Startplätzen. Die sechs WebP-Aufnahmen sind pixelgleich mit den gerenderten Szenen. [Prüfszene](../scenes/kronenpost.ts) · [Bildsammlung und Testinseln](inselwelt.md#kronenpost-am-roten-siegel)

## 2026-12-01 · Ruhigere U-Bahn-Fahrten durch hügeliges Gelände

Zwischen zwei gleich hohen Bahnsteigen summierten sich auf einer 256 Meter langen Teststrecke 50 Meter Anstieg und Gefälle. Generator 88 richtet die Gleise an den festen Anschlüssen aus und verteilt nötige Höhenwechsel über die freie Strecke. Über Senken tragen höhere Viadukte das Gleis, Bergrücken kann die Bahn auf gleicher Höhe durchfahren. Auch zwischen hoch gelegenen Tunnelbahnhöfen entfällt der Umweg in die Tiefe, wenn die Felsdecke ausreicht. [Streckenführung der Inselbahn](inselwelt.md#mit-der-bahn-durch-die-insel)

Für den Vergleich mit Generator 87 wurde auf allen Hin- und Rückgleisen in Ein-Meter-Schritten die Summe der Anstiege und Gefälle gemessen. Auf dem Kreidebruch-Archipel `Bergbogen~wild` sank sie von 142 auf 85 Höhenmeter pro Gleiskilometer, auf dem Alpenarchipel `GB3Z4US~reich` von 179 auf 63. Dort hat eine Talquerung 23 Meter lichte Höhe. Der Voxeltest prüft beide Pfeiler vom Boden bis zum Gleis und den Fußweg unter der Brücke mit der Spielerfigur.

Typecheck und 81 Tests aus 16 Vitest-Suiten bestanden, darunter Bahnsteiganschlüsse, Kreuzungen, Felsüberdeckung und Meeresquerungen. Der abschließende Lauf nutzte ein Zeitlimit von 20 Sekunden pro Test. Der Inselverwaltungstest zur Vergabe und Rücknahme von Rechten brauchte für beide Generatorversionen im Einzellauf rund 6,5 Sekunden.

Beim Abgleich von PR #123 mit `main` wurden die Protokolleinträge zur U-Bahn und zu den drei neuen Fundorten zusammengeführt. Auf dem gemeinsamen Stand bestanden Typecheck, Produktionsbuilds für Browser und Spielsimulation sowie 93 Tests aus 20 Vitest-Suiten, darunter auch die Prüfungen für Nachtfalterhaus, Sonnenuhr und Wellenorgel.

## 2026-12-01 · Klang von Wellenorgel und Nachtfalterhaus

Beim Zusammenführen der drei neuen Fundorte erwartete die Wellenorgel ein Klangobjekt, während Eddas Dochtzug seine Tonhöhe in Hertz angibt. Die Blockdefinition behält die Frequenz in Hertz und kann eine eigene Klangfarbe wählen. Die Orgeltasten wählen den Pfeifenklang. Dochtzug, Resonanzschalen und Siegel verwenden ihren bisherigen Klang. Im gemeinsamen Prüfstand mit allen drei Prefabs bestanden Typecheck, Client- und Simulationsbuild, 40 Vitest-Prüfungen und sechs natürliche Testszenen. [Wellenorgel](inselwelt.md#wellenorgel-am-schiefen-atem)

## 2026-12-01 · Spielbare Wellenorgel in den Sturmwerften

Die Wellenorgel am Schiefen Atem gibt der Hafenwache einen hörbaren Ruf für heimkehrende Boote. Drei Tasten spielen synthetische Pfeifentöne. Der Seed bestimmt Anzahl, Biegerichtung und Ausladung der Dachpfeifen. Ein Holzsteg verbindet die Halle mit dem Ufer. Im Inneren stehen Hörbänke, Koje, Werktisch und die Truhe der Wache.

Auf den beiden ovalen 768er-Inseln „Schiefer Atem 3“ und „Schiefer Atem 5“ ging die Testfigur vom Landsteg zum Spieltisch und zurück. Sie spielte den Ruf über die normale Interaktion. Auf Insel 3 entstanden außerdem Bootsschuppen, Hamburger Rathaus, Ankerwacht und Außenpier. Beide Szenenprüfungen und der Typecheck bestanden. Vier Ingame-Bilder wurden visuell geprüft. Von 107 Vitest-Prüfungen bestanden 98, darunter alle fünf Orgeltests. Die neun Abweichungen ließen sich auf unverändertem `main` bei `3e8af460` reproduzieren (Windmesser am Fels und acht Papierlaternenvarianten). [Testinseln und Bildsammlung](inselwelt.md#wellenorgel-am-schiefen-atem)

## 2026-12-01 · Nachtfalterhaus der Dochtzählerin

Der Dämmerhain hat mit Eddas Nachtfalterhaus eine bewohnte Werkstatt für die Beobachtung der Waldfalter bekommen. Vier gemusterte Dachflügel und zwei gekämmte Fühler markieren den Eingang. Über der Pflanzenbank hängen Seidenkokons. Ein Messingzug bringt die beiden Augen des Wandbilds zum Leuchten und öffnet Eddas Lampenvorrat.

Auf zwei natürlich generierten ovalen Inseln mit 768 × 768 Blöcken hat die Spielerfigur die Treppe vom Wanderweg genommen, das Fach geöffnet, beide Laternen entnommen, die Mechanik erneut bedient und den Rückweg bewältigt. Beide Inseln enthalten auch den Lichterhain, den Dämmerhof der Nachtblüten und das Waldhaus der Sporenkundler. Nach der ersten Bildprüfung wurden die Augenflecken im Dach verbreitert und die Eingangskamera so versetzt, dass die Fühlerspitzen im Bild liegen. Fünf Spielaufnahmen dokumentieren die beiden Dachformen, die Stube und beide Zustände des Fachs.

Nach dem Abgleich mit der Polarlicht-Weberei sucht das Nachtfalterhaus freien Baugrund erst nach den bisherigen Fundorten. Auf der dokumentierten Insel `daemmerhain:Expedition 0~reich` behalten alle drei Leitbauten ihre ursprünglichen Koordinaten und Ausrichtungen. Typecheck und Client-Produktionsbuild bestanden. Von 40 Tests in sieben betroffenen Vitest-Dateien bestanden 39. Die Abweichung beim „Windmesser am Fels“ (Block 264 statt 590) wurde auf dem Ausgangscommit `a8c2ba50` reproduziert. [Seeds und Bilder](inselwelt.md#nachtfalterhaus-der-dochtzählerin) · [Quellen](CLEAN_ROOM.md#nachtfalterhaus-der-dochtzählerin)

## 2026-12-01 · Haus der wandernden Stunde in den Sonnengeoden

Für die Sonnengeoden eine begehbare Sonnenuhr mit zwei Messquadranten und einem bewohnten Lohnarchiv gebaut. Der Worldseed bestimmt Treppenhöhe, Spannweite und Lage des Sonnenfachs. Die Stundentafel zeigt bei freier Sicht die Inselzeit an. Der Hafenmeister gibt den Besuchsauftrag „Silas Lohnbuch“ auf Inseln mit diesem Bauwerk aus. Den dreibreiten Sandsteinzugang teilen sich Eishaus und Stundenhof. [Beide Testinseln und fünf Spielaufnahmen](inselwelt.md#haus-der-wandernden-stunde)

Die erste Begehung deckte am oberen Absatz eine überschriebene Treppenstufe auf. Nach der Korrektur erreichte die Spielfigur auf beiden Testinseln die Tafel ohne Sprung, las die Mittagsstunde ab und gelangte durch das drehbare Regal an die Lohntruhe. Typecheck, Bedienungs-, Quest-, Eishaus- und Galerietests sowie beide Prüfszenen bestanden. Ein breiterer Testlauf zeigte die beiden bereits am Ausgangscommit reproduzierbaren Abweichungen beim Windmesser am Fels und bei der Mammutwald-Hütte an der negativen Chunkgrenze. [Prüfszene](../scenes/wanderstunde.ts)

## 2026-12-01 · Eishaus-Branch mit `main` abgeglichen

Für PR #117 die Saatwerft aus `main` per Merge übernommen. Eishaus und Saatwerft sind in ihren jeweiligen Biomen registriert. Die Inselwelt-Dokumentation enthält beide Bauwerke samt Spielaufnahmen. Typecheck und Produktionsbuilds für Browser-Client, Node-Spielsimulation und Rust-Server bestanden. Von 42 Vitest-Tests bestanden 40, darunter die Tests für Eishaus, Reiflinse und Saatwerft. Die beiden Fehler beim Windmesser am Fels und bei der Waldhütte an einer negativen Chunkgrenze traten mit denselben Werten auf beiden Merge-Eltern auf. [Inselwelt](inselwelt.md)

## 2026-12-01 · Mit der Seilbahn auf den Gipfel

Auf Franks Wunsch erschließt Generator 87 geeignete Gipfel in neun Berg- und Hochlandbiomen. Je nach Insel entstehen bis zu drei Strecken mit getrennten Tal- und Bergstationen. Das Seil überspannt Täler mit Durchhang und läuft über seitlich gegründete Stützen. Eine gelbe Gondel mit getönten Scheiben und eine rote Pendelbahnkabine mit Fachwerkaufhängung greifen Franks Fotoreferenzen auf. Die Kabinen bleiben waagerecht, während sich das Laufwerk an das Seil anpasst. Stationsschilder nennen den Gipfel. Auf der Inselkarte sind beide Endpunkte markiert. [Pendelbahn am Silbergrat vor dem Umbau](szenenbilder/gipfelseilbahn/silbergrat.webp)

Auf 16 generierten Strecken des Seeds `Bergfahrt~reich` (1.536 × 1.536, neun Biome) wurden beide Stationszugänge mit der Spielerfigur bergauf und bergab sowie alle vier Sitzpositionen im Abstand von 0,2 Fahrsekunden geprüft. Die Prüfung deckte zunächst unpassierbare Treppenknicke und zu niedrige Querträger auf. Mit ebenen Podesten und mehr Freiraum unter den Mastköpfen bestanden alle 64 Fußwege und die Kabinenfahrten. Ein Mehrspielertest prüfte den gemeinsamen Aufstieg zweier Spieler, zwei freie Ausstiegsplätze am Berg und die Rückfahrt. Typecheck, Produktionsbuild und 137 Tests aus 25 Vitest-Suiten bestanden.

## 2026-12-01 · Garderobe an die bemalten Heldenfiguren angepasst

Für #54 passen sich alle 14 Ausrüstungsplätze an die geladenen Figuren an. Zuvor sah ein voll gerüsteter Held im Spiel genauso aus wie in Grundkleidung. Die Anprobe misst Körper, Schädel und Gliedmaßen, lässt Hornansätze und Hufspitzen frei und bindet Knieplatten, Schuhe und Handschuhe an ihre jeweiligen Gelenke. Brustteile legen sich um den Rumpf. Die Riemen von Rucksack und Schild folgen seiner gerüsteten Oberfläche. Beim Gehen und Laufen bewegen sich Mantel und Schürze mit. In der gemeinsamen Anprobe mit der Feldvermesserin trat ihre Mähne hinten durch den Helm. Die Maske folgt jetzt dem gemessenen Helmrand und der gewählten Mähnenform. Produktionsbuild und Typecheck bestanden. 308 Tests in 31 betroffenen Vitest-Dateien bestanden, darunter die Anprobe am vollständigen Katalog auf allen fünf ausgelieferten Heldenmodellen. Sechs Bildtafeln dokumentieren die Spiel- und Editorprüfung. Zwei Schnitte je Slot sind auf beiden Referenzmännern einzeln und zusammen im Spiel und im Editor abgebildet. [Garderobe und Passform](figuren/heldenausruestung.md)

## 2026-12-01 · Wegmensch-Fährfrau mit geteilter Arbeitsschürze

Für #58 ersetzt die Fährfrau die bisherige Wegmensch-Frau. Weste und Hose übernehmen die Editorfarben. Die getrennte Schürze folgt beiden Oberschenkeln, die Seilspule bleibt am Gürtel. Ihr eigener Kopf nutzt die Hautschattierung der Konzepttafel und trägt den gewählten Haarknoten, Bart oder die Stoppeln. Im ersten Porträt fehlte Haar am Scheitel, außerdem zerfielen die Augenkonturen entlang der UV-Nähte. Sichtstrahlen an allen acht Frisuren und eine Prüfung der gemeinsamen UV-Flächen decken beide Fehler ab. Beim Arbeiten wurde ein mitgebackener Handabdruck auf der Schürze sichtbar. Die Schürze wird separat gebacken, die verdeckten Stoffstellen übernehmen benachbarte Pinselstriche. In 96 Bewegungsphasen blieb die Hand frei von der Spule. Typecheck und 224 betroffene Vitest-Tests bestanden. Das Modell hat mit Kopf 11.970 Dreiecke, die größte sichtbare Kombination lädt 1.666.665 Byte. [Fährfrau, Körperstudie und Spielbilder](figuren/wegmensch-frau.md)

## 2026-12-01 · Wegmensch-Kartenbote mit übermalter Kleidung

Für #57 die bisher prozedural bemalte Grundkleidung des Wegmenschen ersetzt. Der Kartenbote trägt eine Leinentunika, eine seitliche Gürteltasche und Wickelgamaschen. Der vorhandene Kopf behält seine Mimik, acht Frisuren und vier Bärte. Das Spiel lädt nur die gewählten Teile. Im ersten Spielbild fehlten trotz vollständiger Lehmstudie die Unterarme. Die fertigen Unterarme schließen mit neun Querschnitten direkt am äußeren Ring der projekteigenen Handform an. Die Prüfung kontrolliert Unterarmquerschnitte am ausgelieferten GLB sowie Bewegungen, beide Ich-Hände und die maximale übertragene Dateigröße. Typecheck und 161 Vitest-Tests bestanden. Die größte Kombination lädt 1.732.769 Byte. [Konzept, Spielbilder und Messwerte](figuren/wegmensch-mann.md)

## 2026-12-01 · Auerochsen-Frau als Feldvermesserin

Für #68 eine eigene Figur mit hohen Leierhörnern, kurzer Mähne, überlappender Wollweste und geschlitztem Wickelrock modelliert und in Editor und Spiel eingebunden. Beim ersten Anfärben der Weste wurden helle Manschettenpixel an der Taille sichtbar. Die Projektion prüft bei dieser Figur das Material der sichtbaren Oberfläche. Dunkle Flecken am Westensaum ließen sich auf überlappende UV-Flächen zurückführen. Nach dem Neupacken sank ihre Zahl von 298 auf null. Lehmstudie, vier bemalte Ansichten, GLB-Export und Bewegungen geprüft. In der 20-m-Aufnahme misst die Feldvermesserin 19 × 39 Pixel, der Auerochsen-Mann bei gleicher Kamera 22 × 37 Pixel. Typecheck und 169 Vitest-Tests bestanden. [Figur, Spielaufnahmen und Messwerte](figuren/auerochse-frau.md)

## 2026-12-01 · Eishaus der vier Krüge

Für die Wüste einen bewohnten Eisspeicher mit Gefrierhof und begehbarer Kammer entworfen. Eine Reiflinse lässt vier gefüllte Formen gleichzeitig zu abbaubarem Eis erstarren. Der erste Laufversuch blieb an einer vollen Blockkante hängen. Die Sandsteintreppe beginnt jetzt im Hofbelag und trifft am Fuß das Dünenniveau. Auf zwei generierten Inseln Hinweg, Keller, Rückweg und Truheninhalt geprüft. Die vier Ansichten zeigen beide Kuppelhöhen und beide Zustände der Linse. Typecheck, Bedienung im Sammelmodus, Rezept, Blockregistrierung und Atlas geprüft. [Testseeds und Spielansichten](inselwelt.md) · [Prüfszene](../scenes/eishaus.ts)

## 2026-12-01 · Auerochsen-Mann als Volksreferenz

Für #67 den Widerrist neu geformt, den Mähnensaum flach auslaufen lassen und das Fell im Spiellicht auf Rindenbraun abgestimmt. Ein Lauftest am bisherigen GLB zeigte, dass der Armschwung den Wickelrock um 13 cm mitzog. Körperbindung, Gürtelform und Fesselbüschel sind überarbeitet. Bei getrennten Hufen bleibt das Fell am jeweiligen Bein, bei einer Kopfdrehung folgen Hörner und Schnauze dem Schädel. Geprüft mit Blender-Studie, Export, Konturvergleich, Projektion, Typecheck und 160 Vitest-Tests. [Profilvergleich, Editor und Spielaufnahmen](figuren/auerochse-mann.md)

## 2026-12-01 · Inselbahn über Land, Meer und durch den Berg

Auf Franks Beispielinsel drängten sich kurze Fahrten und mehrere Zugänge im selben Inselteil. Am Hang ragten einzelne Treppenläufe aus dem Fels. Generator 86 verteilt Stationen auch auf trockenem Land abseits bestehender Wege und bemisst die Mindestfahrstrecke nach der Inselgröße. Auf der Tafelkrone-Testinsel `Rosenholm~wild` (1.536 × 1.536) stieg die Zahl der mit einem Eingang in 200 Metern Luftlinie versorgten Landpunkte im selben Prüfraster von 101 auf 323 von insgesamt 433. Zwei Linien bedienen neun verschiedene Stationen. Der kleinste Abstand zwischen aufeinanderfolgenden Halten liegt auf dieser Insel bei 168 Metern.

Im Netz wechseln sich offene Einschnitte, Viadukte und Tunnel je nach Gelände ab. Auch reine Freiluft- und Tunnelstrecken kommen vor. Die Archipelbahn sucht trockene Landzungen für ihre Kurven und kann eine Meerenge durchgehend auf Pfeilern überqueren. Auf dem Kreidebruch-Archipel `Bergbogen~wild` fährt die U3 über gut 330 Meter offenes Wasser und zwischen zwei oberirdischen Stationen durch einen geraden Felskern. Bei Hangstationen reicht die Treppeneinfassung bis zum Boden. Umstiege nutzen gemeinsame Mittelbahnsteige, Treppen oder ausgeschilderte Verbindungsgänge. Ein gemeinsamer Straßenzugang ersetzt nahe Eingangspaare. Wagenmonitor, Bahnsteig und Eingang nennen die Anschlusslinien. [Bildsammlung zur Inselbahn](inselwelt.md#mit-der-bahn-durch-die-insel)

Typecheck, Produktionsbuild und 124 Tests aus 22 betroffenen Vitest-Suiten bestanden. Die Spielerbewegung prüft Zugänge, das Umsteigen zwischen zwei Türen und den Fußweg unter dem Viadukt. Die Seebrückentests prüfen beide Fahrtrichtungen auf der Meerenge, die Pfeilerfundamente über Chunkgrenzen hinweg und das Tiefenprofil nach dem Laden. In einer Stichprobe mit 36 Inseln hielten die geprüften Eingänge den Mindestabstand ein. Die Gleise aller 52 geprüften Viadukthalte lagen auf Bahnsteighöhe. Die Spielszenen zu Umstieg, Viadukt und Meerenge bestanden ihre Prüfungen.

## 2026-12-01 · Saatwerft im Mangrovenwasser

Die Mangroven haben mit der Saatwerft einen bewohnten Ort für die Aufzucht von Bäumen am Wasser bekommen. Das neue Prefab verbindet Saatstube, Wassertreppe und einen bepflanzbaren Kahn. Liegeplatz, Keimwiegen und Dachspitze wechseln mit dem Seed. Die Weltplanung nutzt den vorhandenen regionalen Expeditionspool.

Auf den normal erschlossenen Inseln Wiegenfahrt und Wurzelpost den Weg vom Wasser zur Saattruhe und weiter zum Kahn mit der Spielersteuerung geprüft. In beiden Fällen wuchs der entnommene Keim an Bord zu Mangrovenholz. Der ältere Fundfahrt-Seed behielt Anleger und Gezeitenschwelle an ihren bisherigen Koordinaten. Typecheck und die vier Saatwerft-Tests bestanden. Im erweiterten Testlauf traten fünf auf dem Ausgangsstand reproduzierte Fehler auf, beim Windmesser, an einer Waldhütte und in drei Startgebieten. Drei WebKit-Aufnahmen zeigen Außenbau, Saatstube und den ausgewachsenen Baum. [Testinseln und Bildsammlung](inselwelt.md#saatwerft-am-keimkahn)

## 2026-12-01 · Chunkaufbau unter schwebenden Bauwerken und kompakter Violetter Kranz

Unter dem Kranz fehlten Geländeabschnitte, weil die Sortierung der Chunk-Arbeit das geschlossene Deck als Geländeoberfläche einstufen konnte. Der erste Mesh-Durchgang berücksichtigt den Boden unter Überhängen. Vollständig leere Abschnitte werden übersprungen. Für die Fernansicht überträgt der Worker zusammenhängende Baublöcke gleichen Materials als Bereiche pro Kachel. Der Renderthread übernimmt die Bereiche direkt und entpackt jeweils die für einen Fernmesh-Auftrag benötigte Kachel samt Rand. Bei unveränderter Umgebung und Spielerzelle entfallen die wiederholten Sichtprüfungen für lokale Lampen.

Generator 85 halbiert die drei Ringdurchmesser auf 128, 256 und 512 Blöcke. Der kleinste Ring erhält einen eigenen Grundriss und niedrigere Türme. Größere Städte verteilen unterschiedlich breite Grundstücke nach Seed und halten Wege zu Markthalle, Brunnen, Palast und Leytor frei. Am Mauerring liegen jetzt auch Back- und Kartenstuben. Runde Türme haben begehbare Geschosse. [Stadtansicht und Backstube](inselwelt.md#wohnen-und-handel-im-violetten-kranz)

Gemessen auf der 512er-Insel `steppe:Violetter Kranz 2~reich`. Die übertragenen Blockdaten für die Fernansicht der Bauten gingen von 19.797.472 auf 226.050 Byte zurück, die Übernahme des Inselplans im lokalen Node-Messlauf von rund 105 auf 0,4 ms. System-WebKit auf Apple-GPU, feste Kamera unter der Stadt, 49 vorgeladene Chunkspalten, 240 Bilder je Profil. Im Normalprofil bei 960 × 540 sank die mittlere Bildzeit von 2,7 auf 1,8 ms und das 95. Perzentil von 11 auf 2 ms. Im reduzierten Profil sank der Mittelwert von 2,8 auf 1,6 ms, bei einem einzelnen Ausreißer von 62 ms. Reproduzierbar mit `npm run bench -- violetter-kranz --set bereich=unterseite --profile reduced,normal --size 960x540 --frames 240`.

Typecheck und 134 betroffene Vitest-Tests bestanden. Der Test mit 240 Inselplanungen überschritt auf diesem Mac auch auf dem Ausgangsstand sein Standardlimit von fünf Sekunden. Der abschließende Lauf nutzte `--testTimeout=20000`. Beide Stadtszenen bestanden den Weg vom Runenhain zur Truhe und zurück. Stadtansicht und Backstube wurden im Spielrenderer geprüft.

## 2026-11-29 · Gesicht der Funkling-Frau

Auf Franks Rückmeldung Augenhöhlen, Brauenbogen, Wangenknochen, Lippen und Kinn direkt im Schädel modelliert und die Nase nach dem ersten Profilvergleich gekürzt. Die vier Kopfansichten neu bemalt, auf die endgültigen Konturen ausgerichtet und projiziert. Blender-Studie und Spielporträts aus drei Blickwinkeln geprüft. Der Vorsprung der Nasenspitze gegenüber der Wange sank im Grundmaß von 6,4 auf 2,5 cm. Alle vier Silhouetten-IoUs liegen über 99,9 %. Typecheck und 40 betroffene Tests bestanden. [Profilvergleich und Spielporträts](figuren/funkling-frau.md#gesicht)

## 2026-11-29 · Funkling-Frau im Spiel und im Editor

Nach #52 und #53 die vier Ansichten auf das Spielmesh projiziert, Tönung, neun Haarschöpfe, Kinnflaum, Gesichtsformen und Ohrrelief eingebunden. Die Hände separat an das Handgelenk gebunden und die Schürze an Hüfte und Beine gewichtet. Blender-Export, Konturprüfung, Typecheck, 40 Figuren-, Bewegungs- und Werkstatttests sowie Abnahmebilder im WebKit-Renderer geprüft. Das Figurenpaket belegt 1.537.874 Byte. [Varianten, Größenvergleich und Bewegungen](figuren/funkling-frau.md#spiel-und-editor)

## 2026-11-29 · Anpassbare Heldenfiguren

Für #53 bildet die Figurenanleitung alle Editorfelder und ihre Entsprechungen für 16 Völker ab. Wegmensch und Auerochse erhalten individuelle Gesichtsformen, Bemalung und Lidschlag, der Auerochse zusätzlich Mähnen- und Hornformen. Der Editor lädt die verfügbare Heldenfigur. Die Ich-Hände verwenden deren gemalte UV-Flächen. Typecheck, Figurtests, Shape-Key-Export und Reimport in Blender sowie WebKit-Aufnahmen von Editor, Spiel und Ich-Hand geprüft. Im vollständigen Vitest-Lauf schlugen 28 Tests fehl. 25 Fehler traten auch auf dem unveränderten Ausgangscommit auf, die drei weiteren Zeitüberschreitungen bestanden im gezielten Wiederholungslauf. [Vertrag und Variantenmatrizen](figuren/ANLEITUNG.md#7-anpassbares-äußeres)

## 2026-11-29 · Tönbare Figurenbemalung

Für #52 folgen Fell, Mähne, Schärpe und Rock des Auerochsen den Editorfarben. Bart und Stoppeln des Wegmenschen verwenden die Bartfarbe. Die Blender-Projektion erzeugt kompakte Texturen und schützt feste Details. Typecheck, sieben Figurtests, Bake, Größenprüfung und WebKit-Aufnahme mit vier Fellfarben bestanden. Im Gesamtlauf traten auch Fehler in anderen Bereichen auf. 20 davon ließen sich auf dem unveränderten Ausgangscommit reproduzieren. [Verfahren, Messwerte und Bildvergleich](figuren/ANLEITUNG.md#tönung-und-budget-beim-auerochsen)

## 2026-11-29 · Funkling-Kupferschmiedin

Nach dem Merge des Figurenbaukastens für #62 die [Funkling-Frau](figuren/funkling-frau.md) entworfen und modelliert. Blender-Studie und Export durchgelaufen, GLB mit 10.628 Dreiecken und 15 Gelenken geprüft. Alle vier Übermalungen erreichen über 99,95 % Silhouetten-IoU. Typecheck und vier Figurtests bestanden.

## 2026-11-29 · Figurenbaukasten

Für #51 verwenden Lehmstudie, Export, Farbvorlagen und Projektion dieselbe Figurbeschreibung. Die Auerochsen-Werkstatt dient weiteren Figuren als Szenenvorlage. Blender hat die Lehmstudie und ein bytegleiches GLB mit 11.062 Dreiecken erzeugt. Alle vier Übermalungen erreichen mindestens 99,9997 % Silhouetten-IoU. Typecheck und vier Figurtests bestanden. [Bildvergleich](figuren/ANLEITUNG.md)

## 2026-11-28 · Separater Soundtrack-Checkout

Für unabhängig ausgecheckte Musikquellen liest die Desktop-Paketierung den Pfad aus `SOUNDTRACK_CHECKOUT`. Der Workflow verwendet weiterhin denselben Soundtrack-Commit. Den vollständigen macOS-arm64-Build einschließlich Typecheck ausgeführt, die App-Signatur geprüft und alle gepackten Soundtrack-Dateien byteweise mit dem Checkout verglichen. Der Pakettest startete den eingebetteten Spielserver und prüfte die Startseite, den Protokollendpunkt, den Alpen-Katalog und einen MP3-Teilabruf. GitHub hat den Pull-Request-Schutz für `main` bestätigt.

## 2026-11-28 · Lokalen Charakter weiterspielen

Der Desktop-Inselserver speichert auch für Gastcharaktere die letzte Insel, Figur und Position. Zuvor führte der nächste lokale Beitritt zur Startinsel und verwendete den regulären Spawn. Typecheck und 19 Tests für Charakterfortschritt, Online-Client und Mehrspieler bestanden.

## 2026-11-28 · Soundtrack in den nativen Apps

Für Offline-Spiel und LAN-Freigabe enthalten macOS-App, Linux-TAR.GZ und Windows-ZIP den Soundtrack aus dem festgeschriebenen Git-Submodul einschließlich Track-Metadaten, Credits und Lizenz. Der lokale Spielserver liefert die MP3s aus dem Paket. Der Desktop-Build verwendet dafür die Musikroute des Servers auch dann, wenn für den Web-Build eine Raw-Adresse gesetzt ist. [Pakete bauen und Musikquelle](betrieb.md#desktop-app)

Alle drei Plattformpakete auf dem Mac gebaut und jeweils die 730 enthaltenen Soundtrack-Dateien bytegenau mit dem Submodul verglichen. Die macOS-Signatur sowie Katalog und MP3-Teilabruf aus der laufenden gepackten Mac-App wurden geprüft. Typecheck und 13 Vitest-Fälle für Audio und den statischen Server bestanden. Der Laufzeittest für Windows und Linux ist im Workflow vorbereitet und benötigt bei privatem Soundtrack-Repository den konfigurierten Leseschlüssel.

## 2026-11-28 · Biommusik für GitHub Raw vorbereitet

Das zunächst private Soundtrack-Repository bündelt die 336 ausgewählten Aufnahmen aller 56 Biome, ihre Generierungsdaten und die Audiolizenz CC BY 4.0. Das Spiel kann beim Build auf einen festen Soundtrack-Commit eingestellt werden und lädt dann Katalog und MP3 direkt vom statischen Host. Für die private Phase nutzt die Standardkonfiguration weiter den Spielserver. Die Audioeinstellungen nennen Herkunft und Lizenz. [Konfiguration und Export](inselwelt.md#soundtrack-aus-github-raw)

Alle 336 exportierten MP3s wurden gegen die Kataloge, Laufzeiten, Audioeigenschaften und SHA-256-Prüfsummen geprüft. Ein zweiter Export aus der Musikdatenbank war dateigleich. Der Produktionsbuild mit gepinnter Raw-Adresse, Typecheck und zwölf Vitest-Fälle für statische Kataloge, Serverstreaming und Audio bestanden.

## 2026-11-28 · Lesbare Beschriftungen vor Wolken

Wolken verdeckten Teile der Figurenbeschriftungen. Sichtbare Pixel von Namensschildern, Sprechblasen und Questmarkierungen schreiben jetzt ihre Szenentiefe. Typecheck und 29 Avatar- und Dialogtests bestanden.

## 2026-11-28 · Eigenständige Linux- und Windows-Pakete

Der Desktop-Build erzeugt für Linux x64 ein TAR.GZ und für Windows x64 ein ZIP mit ausführbarer Datei, Chromium, Node-Laufzeit, Inselserver und Spielinhalten. Beide Pakete verwenden das Insel-Icon und denselben Launcher wie die Mac-App. Ein plattformspezifischer CI-Test entpackt das jeweilige Archiv außerhalb des Checkouts, leert den Programmsuchpfad und ruft Spielseite und Protokollversion über den gestarteten Inselserver ab.

Linux- und Windows-Archiv auf dem Mac gebaut und die ausführbaren Dateien als ELF x86-64 bzw. PE32+ x86-64 identifiziert. Der Typecheck und zehn Vitest-Fälle für Client, statischen Server und WatchYT bestanden.

## 2026-11-28 · Spielmenü, App-Icon und LAN-Beitritt

Das macOS-Spielmenü zeigt den herbstlichen Bergrücken, die Spielschrift und ein eigenes Insel-Icon für Finder und Dock. Privates Spiel, LAN-Freigabe und gefundene Server öffnen jeweils ein separates Spielfenster. Für gemeinsame Inseln veröffentlicht der Host seinen Dienst über Bonjour. Der Launcher sucht automatisch nach Freigaben und die Lobby merkt sich Gastnamen je Serveradresse.

Am Apple-Silicon-Bundle wurden Menübild, eingebettetes Icon und Signatur geprüft. Mit temporärem Spielstand, eigenem Port und unabhängigem Bonjour-Prozess auf einem Mac wurden lokaler Inselbeitritt, gemerkter Name, Erreichbarkeit über die LAN-Adresse, Beitritt aus der Serverliste und Rückkehr zum privaten Server geprüft. Typecheck und zehn Vitest-Fälle für Online-Client, Server und WatchYT bestanden. [Menüansicht und Bedienung](betrieb.md#desktop-app)

## 2026-11-28 · Eigenständige macOS-App

Für den lokalen Spielstart per Doppelklick bündelt die Mac-App Chromium, WebGL2-Client und Spielsimulation. Der Launcher öffnet wahlweise die lokale Inselwelt oder einen Netzwerkserver per Spieladresse oder Einladungslink. Das Apple-Silicon-Bundle wurde gebaut und seine lokale Signatur geprüft. Im fertigen Paket wurde eine Insel mit WebGL2 betreten und anschließend über ihren Einladungslink im Netzwerkmodus auf demselben Mac erneut besucht. Typecheck und drei Vitest-Fälle für Online-Client und statischen Server bestanden.

## 2026-11-28 · Zurück zur Gesprächsauswahl nach Questannahme

Nach bestätigter Annahme eines Auftrags öffnet sich die aktualisierte Gesprächsauswahl des Bewohners. Dadurch entfällt der zusätzliche Schritt über „Zurück“. Typecheck und sieben Vitest-Tests für Dialogeinträge und Aufträge bestanden.

## 2026-11-28 · Persönliche Grafikoptionen im einfachen Menü

Für den direkten Zugriff stehen Detail-Sichtweite und die übrigen profilunabhängigen Grafikoptionen im einfachen Grafikdialog. Typecheck und 21 Tests zu Grafikstufen und Effekten bestanden.

## 2026-11-28 · Freie Startlichtung im Mammutwald

Auf der Insel `mammutwald:Revier` lag die Brücke der Totemstadt zwei Blöcke über dem Startboden. Die Standortprüfung hält jetzt den gesamten Bau einschließlich Brücke aus der Startlichtung heraus, auch bei der Suche nach einem Anschluss an das Wegenetz. Auf demselben Seed entsteht die Stadt nun bei X 0 und Z −104. Der bestehende Geologietest prüft Kopfraum und Startressourcen. Ein neuer Platzierungstest prüft zusätzlich, dass die Stadt erhalten bleibt und die Lichtung frei lässt. Produktionsbuild mit Typecheck und 191 Tests in 19 Vitest-Suiten bestanden.

## 2026-11-28 · Katalogprüfung, Hüttenfundorte und Atlasgrenze

Die Katalogprüfung erfasst die einzeln erzeugten Außenposten und berücksichtigt die eigene Platzierung von Totemstadt und Violettem Kranz. Der Chunkgrenzentest prüft die Hütte am Wildwechsel auf der Insel `Lichtung 16` in beiden Erzeugungsreihenfolgen. Biwak und Winterlager haben jetzt jeweils einen eigenen Fundorttest und aktuelle Szenen-Seeds. Zwölf Pixel Rand je Texturfeld verkleinern den Atlas bei voller Materialauflösung von 4160 auf 3952 Pixel Kantenlänge.

Produktionsbuild mit Typecheck, 109 Vitest-Fälle in 17 Suiten und alle fünf Varianten der Berghütten-Prüfszene bestanden. Bei der zusätzlichen Geologieprüfung schlug die Erwartung für freien Kopfraum im Mammutwald fehl. Derselbe Fehler trat auf dem unveränderten Toolkit-Stand auf.

## 2026-11-28 · Einrichtung und Bewohner älterer Insel-Prefabs

Auf Franks Wunsch wurden alle 456 Katalogentwürfe mit Seed 19 auf ebenem Grund erzeugt und ihre Grundrissschnitte, Silhouetten, Bewohnerrollen und Arbeitspunkte gesichtet. 136 Entwürfe deklarieren jetzt Bewohner (zuvor 104). Bei diesem Seed setzen 59 mindestens einen eigenen Arbeitspunkt (zuvor 15). Die tatsächliche Besetzung bestimmt das Inselbudget. Schlafplätze ergänzen Wohn- und Gastgeschosse, regionale Hütten und das Gästezimmer der Terrassenherberge. Tischgruppen und die Trennwand der Werft verwenden den Baukasten. Die [Innenansicht der Lärchenjochhütte](prefab-toolkit.md#sitzgruppen-und-bewohnte-räume) dokumentiert die Sichtprüfung im Spielrenderer.

Typecheck erfolgreich. Von 87 betroffenen Vitest-Fällen bestanden 83, einschließlich der neuen Prüfungen für Bettpaare und NPC-Standplätze in allen vier Drehungen. Vier Fehler waren auf dem unveränderten Toolkit-Stand `f0003e86` reproduzierbar. Sie betreffen die erwartete Kataloggröße, einen Fundort an der Chunkgrenze, die Atlasgröße und die Bergschutzhütten in den Test-Seeds.

## 2026-11-28 · Zitadellen-Innenräume im Prefab-Toolkit zusammengeführt

Die auf main ergänzten Betten, Geschossleitern, Wachräume und Palastmöbel verwenden jetzt die ausgegliederten Stadtbaupläne. Bei gedrehten und gespiegelten Straßenhäusern richten sich Bettkopf und Leiter nach der Rückwand. Geprüft mit `npm run typecheck` und 97 Vitest-Tests in 19 betroffenen Dateien.

## 2026-11-28 · Totemstadt, Violetter Kranz und einzelne Möbel im Toolkit

Um weitere Bauten aus bestehenden Entwürfen zusammenzustellen, verwenden Totemstadt und Violetter Kranz jetzt separat platzierbare Lodge-, Dach- und Bodenbauteile. Der Katalog erschließt auch Stadtgebäude, Leybogen und Sternwarte. Zehn zusätzliche Wand- und zehn Bodenrezepte ergänzen die Musterauswahl. Für die Einrichtung stehen einzelne Sitzmöbel, Tische, Theken, Regale und Trennwände bereit. [Bauteile, Platzierungsbeispiele und drei Bildtafeln](prefab-stadtbauteile.md)

Geprüft mit `npm run typecheck` und 44 Tests in acht betroffenen Dateien, darunter alle vier Drehungen der Lodgeteile und Möbelanordnung, begehbare Stadtgebäude und das Leytor. Eine bereits am Ausgangsstand veraltete Katalogerwartung berücksichtigt jetzt auch die beiden generierten Stadtlandmarken. Alle 44 Ansichten aus den Spielmeshes wurden gerendert und die drei PNG-Dateien sowie die Dokumentationsverweise geprüft.

## 2026-11-28 · Bildtafeln für Bodenbeläge, Treppen und Brücken

Für die Materialauswahl beim Prefabbau zeigt der [Bauteilkatalog](prefab-toolkit.md) jetzt alle zwölf Bodenrezepte in drei Verlegemustern sowie sieben Treppen und sieben Brücken. Die 50 Ansichten wurden aus den Spielmeshes und Spieltexturen gerendert. Geprüft wurden der Renderlauf, die neun Toolkit-Tests, die Bildausschnitte und die lokalen Bildverweise.

## 2026-11-28 · Prefab-Toolkit für Dächer, Wände und Wege

Für weitere Inselgebäude gibt es kombinierbare Dachformen, Wandfelder mit Zuständen, gemusterte Böden sowie zusammenpassende Brücken und Treppen. Bauweisen aus fünf Ländern und Fantasy-Referenzen sind mit den Materialrezepten im [illustrierten Bauteilkatalog](prefab-toolkit.md) verknüpft. Für Dachkeile, diagonal geschnittene Turmecken, Rundfirste und transparente Oberlichter nutzt der Generator platzierbare Architekturblöcke. Wegbauernhof, Mosaikvilla, Kronenfestung und Fahlstrom-Mausoleum verwenden die Komponenten im Spiel.

Geprüft mit `npm run typecheck` und 48 Vitest-Tests in elf betroffenen Dateien, darunter begehbare Wehrgänge, Mosaikinteraktion, Drehungen und die Übereinstimmung von Auswahl und Kollision am Rundfirst. Die beiden Bildtafeln zeigen 18 Dach- und 14 Wandbeispiele. Der alte Beispiel-Seed 11 der gemäßigten Mosaikvilla enthielt schon vor der Änderung keine Villa mehr. Seed 24 wurde im Generator gefunden und mit derselben Interaktionsprüfung bestätigt.

## 2026-11-28 · Stadtweiter Rundgang durch den Violetten Kranz

Bei der Prüfung der Gebäudetypen fehlten Aufstiege in mehrgeschossigen Häusern, eingerichtete Turmetagen und zugängliche Wachräume. Leitern an der Rückwand erschließen jetzt die Obergeschosse. Ebenerdige Magiertürme öffnen sich zur Stadt. Produktionsbuild mit Typecheck und 40 betroffene Vitest-Fälle bestanden, darunter Prüfungen für Leitern, Wachstuben, den Palast in allen drei Größen und den Leytorzugang.

## 2026-11-28 · Königspalast der Violetten Zitadelle

Auf Franks Wunsch erhielt die zentrale Zitadelle einen Königssaal mit erhöhtem Brokatthron und zwei durch Arkaden erreichbare Seitenflügel für Festtafel und Hofbibliothek. Typecheck und Vitest prüfen die Integration und die Raumaufteilung in allen drei Stadtgrößen. Vier Ansichten aus dem Spielrenderer dokumentieren den Palast.

## 2026-11-28 · Betten, Hängelaternen und eingerichtete Werkstuben

Frank wollte ein als Einheit baubares Bett und Innenräume mit erkennbarem Handwerk. Betten belegen zwei gekoppelte Weltzellen. Die Stadt erhielt Schlafnischen, gerahmte Bücherregale, Flaschengruppen und Leuchten an Balken und Wandarmen. Geprüft mit Typecheck, Vitest für Platzierung und Abbau über Chunkgrenzen sowie gedrehte Prefabs und gerenderten Innenansichten.

### 2026-12-01 · Polarlicht-Weberei der Winterlande

Frank wünschte sich eine aus der Ferne erkennbare, begehbare Weberei. Ihre Nadelmasten tragen ein durchhängendes Leitband. In der Halle hängen die Webgewichte unter Ennas angefangener Borte. Der Fundort erhält erst nach der bisherigen Inselplanung einen freien Platz. Hallenbreite, Seite der hohen Nadel, Färbererker und Fransen wechseln mit dem Seed.

Der Typecheck und die fünf neuen Vitest-Fälle bestanden. Beide dokumentierten Inseln wurden regulär mit Generator 87 erzeugt. Die Spielfigur erreichte den Webstuhl ohne Sprung, holte den Vorrat aus der Truhe, webte vier Leitbänder und stellte eines davon auf. Drei WebKit-Aufnahmen zeigen Nachtansicht, Färbererker und Webstube. Im erweiterten Testlauf bestanden 103 von 105 Fällen. Die beiden Fehler beim Windmesser am Fels und an der negativen Chunkgrenze der Waldhütte ließen sich auf dem unveränderten Stand `a8c2ba50` reproduzieren. [Seeds und Bilder](inselwelt.md#polarlicht-weberei-in-den-winterlanden)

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

## 2026-11-28 · Überlieferungen in NPC-Gesprächen

Auf Franks Wunsch erzählen Inselbewohner zwischen ihren Alltagsthemen Geschichten zu allen 56 Inselbiomen und zu ihrem Arbeitsplatz. Die Gebäudezuordnung bleibt auch innerhalb eines Stadtviertels erhalten. Geprüft mit Typecheck sowie den 27 Dialog- und Zensustests.

## 2026-11-28 · Lore zum Weiterschreiben aufgeteilt

Damit weitere NPC-Erzählungen direkt neben den vorhandenen ergänzt werden können, liegen die Biomtexte in fünf Landschaftsgruppen und die Ortstexte in Dateien für Einzelorte, Gebäudefamilien und Standorte. Jeder Eintrag nimmt mehrere Texte auf. Typecheck und alle 27 Dialog- und Zensustests bestanden, einschließlich der Auswahl mehrerer Geschichten am selben Ort.

## 2026-11-28 · Biomchroniken, Ortsgeschichten und Questfolgen

Frank wollte zusammenhängende Geschichten in Büchern, NPC-Gesprächen und an konkreten Schauplätzen weiterschreiben. Jedes der 56 Biome hat eine eigene Datei mit Erzählung, Buch und zwei verknüpften Aufträgen. 418 Prefab-Definitionen tragen ihre Ortsgeschichte im Design. Bewohner verleihen das Biombuch im Dialog, die Inselkarte öffnet die Ortschronik am besuchten Bauwerk. Der Hafenmeister vergibt jede Stufe abhängig von den erzeugten Fundorten und dem persönlichen Questjournal. Geprüft mit Typecheck und 165 Vitest-Tests, darunter Buchnavigation, Prefab-Katalog, Inselvermessung, gesperrte Folgeaufträge und wiederhergestellter Fortschritt.
