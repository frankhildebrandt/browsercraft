# Würfelwild

Eine eigenständige Voxel-Sandbox für den Desktopbrowser. Erkunde eine generierte Insel, trage Gelände ab und baue mit echten, kollidierbaren Blöcken. Die Baufläche ist 256 × 256 Blöcke groß und 96 Blöcke hoch. Strände verbinden die Insel mit dem offenen Meer.

## Lokal starten

Vorausgesetzt sind Node.js 24 LTS und npm. Die CI-unabhängigen Prüfungen liefen mit Node.js 26.12.0 und npm 11.20.0. Die ebenfalls unterstützten Node-Versionen stehen in `package.json`.

```sh
npm ci
npm run dev
```

Öffne die von Vite angezeigte URL in einem Desktopbrowser mit WebGL2 und Web-Worker-Unterstützung. `npm run build` erstellt `dist/`. `npm run preview` startet einen lokalen HTTP-Server für diesen Build. Zur statischen Bereitstellung genügt der Inhalt von `dist/` auf einem HTTP(S)-Server. Im Einzelspieler laufen Spiel und Speicherung lokal im Browser.

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

## Mehrspieler

```sh
npm run multiplayer
```

Öffne [http://127.0.0.1:4180/](http://127.0.0.1:4180/) und klappe **Mehrspieler** auf. Wähle einen Spielernamen und eine Figur. Die Person, die den Raum erstellt, wählt **Freies Bauen** oder **Survival** und gibt den siebenstelligen Code weiter. Die anderen treten mit dem Code bei und übernehmen den Modus des Raums. Für Mitspieler im selben LAN starte mit `HOST=0.0.0.0 npm run multiplayer` und teile die LAN-Adresse des Servers mit Port 4180 sowie den Code. Ein Link mit `?room=RAUMCODE` füllt das Codefeld vor.

Bis zu acht Personen teilen eine Raumwelt. Im Survival sammelt jede Person für ihr eigenes Inventar und kann gemeinsame Werkbänke benutzen. Nur die Person, deren Abbau zuerst abgeschlossen ist, erhält den Rohstoff. Beim Setzen wird ein Block verbraucht. Das offene Meer kostet wie im Einzelspieler Leben. Nach dem Ertrinken behältst du dein Inventar. Mitspieler sehen deine Figur und deinen Spielernamen.

Blöcke, Feuer und Tageszeit gehören dem Raum. **Esc** pausiert die eigene Steuerung. Die Raumwelt läuft weiter, solange jemand verbunden ist. Der Server speichert Welt und persönliche Survival-Inventare in `.multiplayer/`. Beim Wiederbeitritt mit demselben Browserprofil und Spielernamen erhältst du dein Inventar zurück. Der Raumcode funktioniert auch nach einem Serverneustart. Bestehende Kreativräume behalten ihren Modus. Lokale Einzelspielerwelten bleiben in IndexedDB. `PORT` und `WUERFELWILD_DATA` können Serverport und Speicherordner ändern.

## Spielmodi

- **Freies Bauen** ist vorausgewählt. Die Werkzeugleiste enthält acht Plätze mit unbegrenztem Material. Im Katalog kannst du die Plätze neu belegen. Mit **F** oder zweimal kurzem Tippen auf die **Leertaste** schaltest du den Flug um.
- **Erkunden und Sammeln** beginnt mit leeren Taschen. Holz und Wiesenboden kannst du mit der Hand abbauen. Verarbeite Holz zu Brettern und Stäben, platziere eine Werkbank und benutze sie. Die Holzspitzhacke erschließt Naturstein, mit der Steinspitzhacke gewinnst du Leuchtkristalle aus Leuchterz. Ein Leuchtblock entsteht an der Werkbank aus einem Kristall und zwei Brettern.

Modus und Seed gehören zur Welt. Ein leerer Seed erzeugt beim Anlegen einen Zufallsseed. **Morgenbucht** ist der Seed der Startvorschau. Die Einführung reagiert auf ausgeführte Aktionen und lässt sich in der Pause ausblenden.

## Steuerung

| Eingabe | Aktion |
| --- | --- |
| **W A S D**, Maus | Bewegen und umsehen |
| **Leertaste**, **Shift** | Springen oder schwimmen, mit Shift schneller bewegen |
| **F** oder **2× Leertaste** | Flug im freien Bauen ein- oder ausschalten |
| **Leertaste**, **Q** im Flug | Steigen oder sinken |
| **Linksklick** | Abbauen. Im Sammelmodus gedrückt halten. |
| **Rechtsklick**, **Strg + Rechtsklick** | Platzieren oder Werkbank benutzen. Mit Strg auf die Werkbankfläche bauen. |
| **1–8**, **Mausrad** | Werkzeugleistenplatz auswählen |
| **V** | Zwischen Ego- und Drittpersonansicht wechseln |
| **E**, **Esc** | Inventar oder Katalog öffnen, pausieren und Maus freigeben |
| **F3** | Leistungsdaten ein- oder ausblenden |

Wähle **Mit Ziehen spielen**, wenn der Browser die Mausfreigabe einschränkt oder du lieber mit gedrückter linker Maustaste schaust. **J** baut ab, **K** platziert oder benutzt die Werkbank, **Strg + K** baut an ihr.

In der Drittpersonansicht siehst du deine Spielfigur über die Schulter. Im Mehrspieler erscheint die gewählte Figur, im Einzelspieler Runa. Bei sehr engen Stellen wechselt die Kamera vorübergehend in die Ego-Ansicht. Die Kameraeinstellung findest du auch im Pausenmenü.

## Werkzeuge

Drücke im **Freien Bauen** auf **E** und weise unter **Werkzeuge** ein Modell einem Leistenplatz zu. Im Sammelmodus stellst du Werkzeuge an der platzierten Werkbank her. Wähle den Leistenplatz mit **1–8**, um das Werkzeug in der Ich-Perspektive zu sehen.

| Werkzeug | Rezept und Einsatz |
| --- | --- |
| Holzspitzhacke | 2 Bretter und 2 Holzstäbe. Baut Naturstein ab. |
| Steinspitzhacke | 3 Natursteine und 2 Holzstäbe. Baut Naturstein schneller ab und erschließt Leuchterz. |
| Steinschaufel | 1 Naturstein und 2 Holzstäbe. Baut Wiesenboden, Erde und Sand im Sammelmodus schneller ab. |
| Gartenhacke | 2 Natursteine und 2 Holzstäbe. Rechtsklick oder **K** auf die freie Oberseite von Wiesenboden oder Erde erzeugt Ackerboden. |
| Holzfälleraxt | 3 Natursteine und 2 Holzstäbe. Baut Stämme, Bretter und Werkbänke im Sammelmodus schneller ab. |
| Feueranzünder | 1 Naturstein und 1 Holzstab. Entzündet Holz, Laub und Lagerfeuer per Rechtsklick oder **K**. |

## Feuer und Bäume

Stelle ein **Lagerfeuer** im Inventar aus 3 Stämmen und 4 Natursteinen her. Im freien Bauen findest du es unter **Baumaterial**. Platziere es und benutze den **Feueranzünder** darauf. Mit **Strg + Rechtsklick** oder **Strg + K** löschst du es mit dem Feueranzünder in der Hand. Im Sammelmodus geht das auch mit leerer Hand. Wasser an der Seite oder von oben löscht ebenfalls.

Holzstämme, Bretter, Werkbänke und Laub brennen ab. Offene Brände greifen auf benachbarte Holzblöcke über. Die Feuerstelle hält ein Lagerfeuer in seiner Steinrunde. Feuer pausiert in entladenen Bereichen und setzt sich nach der Rückkehr fort.

Neu angelegte Welten enthalten Eichen, stufige Fichten, schmale Pappeln und breitkronige Weiden. Bestehende Welten behalten ihre ursprüngliche Baumverteilung und können alle neuen Werkzeuge und Feuerfunktionen nutzen.

## Grafik und Wasser

Im Pausenmenü unter **Grafikqualität** ist **Realistisch** vorausgewählt. Dieser Modus nutzt dynamische Sonnenschatten, Materialrelief und Landschaftsspiegelungen im Wasser. **Reduziert** senkt die Renderauflösung und verwendet einfachere Beleuchtung und Himmelsspiegelungen.

Auf freiem Wiesenboden wachsen dreidimensionale Grashalme, die sich in Böen biegen.

## Schwerkraft und Wasser

Holz, Stein, Erde und alle weiteren beweglichen Blöcke fallen, sobald ihnen die Abstützung fehlt. Eine Verbindung zu einer tragenden Wand, einem Pfeiler oder anderen abgestützten Blöcken hält auch einen Überhang. Grundgestein bleibt fest. Fallende Blöcke verdrängen Wasser.

Wasser fließt nach unten und gleicht seine Höhe in verbundenen Becken aus, auch durch einen untergetauchten Durchlass. Die vorhandene Wassermenge bleibt beim Fließen und Verdrängen erhalten. Im **Freien Bauen** füllt **Wasser** aus dem Katalog eine Zielzelle einmalig. Mit dem ausgewählten Wasserwerkzeug kannst du eine anvisierte Zelle auch leeren. Der äußere Ozean liegt außerhalb der Flüssigkeitssimulation. Blockpositionen und Wasserstände werden gespeichert. Im Mehrspieler berechnet der Server dieselben Regeln für alle.

Jenseits der Baugrenze kannst du weiterschwimmen und im **Freien Bauen** weiterfliegen. Im Sammelmodus kostet das offene Meer nach vier Sekunden im Wasser langsam Leben. Innerhalb der Baufläche erholst du dich. Beim Ertrinken startest du mit deinem Inventar am Startpunkt.

## Speichern

IndexedDB speichert jede Welt unter einer eigenen ID. Blockänderungen einschließlich Luft, Inventar, Blickrichtung, Position, Werkzeugleiste, Einführung, Weltzeit und aktive Feuer werden zusammen gespeichert. Autosave bündelt Aktionen nach etwa zweieinhalb Sekunden und speichert spätestens im regulären 18-Sekunden-Takt. Im Pausenmenü kannst du zusätzlich ausdrücklich speichern. **Gespeichert** erscheint nach dem Abschluss der Transaktion.

Spielstände sind an Browserprofil und Website-Origin gebunden. Ein anderer Port oder Browser hat seinen eigenen Speicher. Bei blockiertem Speicher weist das Spiel auf den Fehler hin und hält den Fortschritt beim Wechsel zur Weltübersicht im Speicher des geöffneten Tabs. Beschädigte oder fremd versionierte Einträge führen auf einen Fehlerbildschirm mit Rückkehr zur Weltübersicht.

Spielstände aus der ersten Generatorversion übernehmen beim Öffnen die Küstenform der zweiten Version. Gespeicherte Blockänderungen und Inventare werden übernommen. Das neu erzeugte Gelände im Küstenstreifen kann die Umgebung bestehender Bauten verändern.

Die [Architektur](ARCHITECTURE.md), [Abnahme](VERIFICATION.md), [Asset-Herkunft](CLEAN_ROOM.md) und [Lizenzhinweise](public/THIRD-PARTY-LICENSES.txt) stehen im Repository.

## Assets mit Blender erstellen

Mit `npm run blender -- tools/blender/smoke.py` erzeugst du eine editierbare Szene, ein GLB-Modell, eine Holztextur und ein Vorschaubild. Die [Blender-Anleitung](tools/blender/README.md) beschreibt den lokalen Workflow für weitere Assets.
