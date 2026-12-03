# Serverbetrieb

## Desktop-App

![Spielmenü der macOS-App mit lokaler Insel, laufender LAN-Freigabe und gefundenen Servern](szenenbilder/launcher/spielmenue.jpg)

Alle Pakete enthalten Chromium, die Node.js-Laufzeit von Electron, den Client und die lokale Spielsimulation samt Abhängigkeiten. Zum Spielen genügt das entpackte Paket. Der Rechner benötigt weder eine separate Installation von Node.js noch npm oder Rust.

| System | Build-Befehl | Start nach dem Entpacken | Spielstände |
| --- | --- | --- | --- |
| macOS (Architektur des Build-Macs) | `npm run desktop:mac` | `Browsercraft.app` | `~/Library/Application Support/Browsercraft/islands/` |
| Linux x64 | `npm run desktop:linux` | `./Browsercraft` | `${XDG_CONFIG_HOME:-~/.config}/Browsercraft/islands/` |
| Windows x64 | `npm run desktop:windows` | `Browsercraft.exe` | `%APPDATA%\Browsercraft\islands\` |

Zum **Bauen** zuerst `npm ci` ausführen und den Soundtrack separat klonen, etwa mit `git clone git@github.com:frankhildebrandt/browsercraft-soundtrack.git ../browsercraft-soundtrack`. Vor dem Build den Pfad per `export SOUNDTRACK_CHECKOUT="../browsercraft-soundtrack"` setzen (PowerShell: `$env:SOUNDTRACK_CHECKOUT = "../browsercraft-soundtrack"`). Die Paketierung verwendet den Commit am HEAD dieses Checkouts. Während das Soundtrack-Repository privat ist, benötigt der Build-Rechner Lesezugriff darauf. Die Pakete landen unter `artifacts/desktop/`. Für Linux das gesamte TAR.GZ-Archiv entpacken, für Windows das gesamte ZIP-Archiv. Der Ordner neben der ausführbaren Datei enthält Laufzeit und Spielinhalte. Der macOS-Build benötigt für die lokale Signatur einen Mac.

Alle drei Pakete enthalten die 56 Biom-Kataloge mit ihren 336 MP3s (rund 758 MB), Metadaten und CC-BY-4.0-Lizenz. Beim lokalen Spiel und beim LAN-Hosting liefert der eingebettete Server die Musik aus dem Paket. Der Desktop-Client verwendet dafür auch bei gesetzter Web-Build-Variable `VITE_SOUNDTRACK_BASE_URL` seinen Spielserver. Beim Beitritt zu einem externen Server liefert dieser seinen eigenen Client mit der dort konfigurierten Musikquelle.

Die GitHub-Actions-Paketierung verwendet den im Desktop-Workflow festgeschriebenen Soundtrack-Commit in einem separaten Checkout. Für das private Repository ist das Actions-Secret `SOUNDTRACK_READ_KEY` im Browsercraft-Repository vorgesehen. Es enthält den privaten Teil eines SSH-Deploy-Keys mit reinem Lesezugriff auf `frankhildebrandt/browsercraft-soundtrack`. Der Checkout verwendet den Schlüssel ausschließlich beim Build.

**Lokal spielen** startet die gebündelte Node-Spielsimulation auf `127.0.0.1:41681`. Gib in der Lobby einen Spielernamen ein und wähle **Beitreten**. Die Lobby merkt sich den zuletzt verwendeten Gastnamen für den nächsten Beitritt. Mit demselben Spielernamen setzt du auf der zuletzt besuchten Insel an deiner gespeicherten Position fort. Inventar im Sammelmodus und Erfolge gehören weiterhin zu deinem Charakter. Das gilt auch für lokal per LAN freigegebene Inseln.

**Im LAN hosten** gibt dieselben Inseln auf allen IPv4-Netzwerkschnittstellen frei. Andere Browsercraft-Apps im selben LAN zeigen den Rechner unter **Im LAN beitreten** an. Ein Klick öffnet die Lobby. macOS benötigt dafür Zugriff auf das lokale Netzwerk. Die Erkennung verwendet Bonjour (`_browsercraft._tcp`, UDP 5353). Der Spielverkehr läuft über TCP 41681. Bei Bedarf lässt sich der Port beim Start mit `WUERFELWILD_DESKTOP_PORT` ändern.

Beim Start der Freigabe öffnet sich neben dem Spielfenster die **LAN-Konsole**. Unter **Beitrittsadressen** kannst du eine Spieladresse kopieren und weitergeben. Die Verbindungskonsole zeigt die jüngsten Beitritte (**+**), Abgänge (**−**), Rollenwechsel (**★**) und Fehler (**!**). Unter **Spieler online** stehen die verbundenen Spieler mit Insel und Rolle. Über die Schaltfläche in der Zeile gibst du einem Spieler für seine aktuelle Insel Adminrechte oder entziehst sie. Die Rolle bleibt für seinen Charakter auf dieser Insel gespeichert. Feste Rechte, etwa die des Inselbesitzers, bleiben bestehen. Die Verwaltung funktioniert auch, wenn du selbst gerade keiner Insel beigetreten bist.

Die Freigabe bleibt beim Schließen des Spielfensters aktiv. Ein Wechsel zu **Lokal spielen** beendet sie und trennt verbundene Mitspieler. Beim Beenden der App stoppt der Server ebenfalls. Bei getrennten Netzsegmenten oder blockiertem Multicast können Mitspieler die erreichbare Spieladresse direkt eingeben.

![LAN-Konsole mit Beitrittsadressen, Spielerliste und Verbindungskonsole](szenenbilder/launcher/lan-konsole.jpg)

Über **LAN-Konsole öffnen** kommst du während einer laufenden Freigabe aus dem Spielmenü zurück zur Konsole.

**Mit Server verbinden** öffnet die HTTP- oder HTTPS-Spieladresse des Servers im App-Fenster. Pfad und Raumcode aus Einladungslinks bleiben erhalten. Der Server liefert seinen eigenen passenden Client aus. Schließe das Spielfenster, um wieder zur Serverauswahl zu gelangen.

## Mehrspieler

```sh
npm run multiplayer
```

Wähle auf der Startseite einen Spielernamen und eine Figur und klicke **Beitreten**. Gäste betreten die gemeinsame Startinsel. WatchYT-Spieler kehren auf ihre zuletzt besuchte Insel zurück, sofern sie noch existiert. Beim ersten Beitritt auf einem leeren Server wird eine Survival-Startinsel angelegt. Für Mitspieler im LAN starte mit `HOST=0.0.0.0 npm run multiplayer` und teile die LAN-Adresse mit Port 4180. Bestehende Einladungslinks führen direkt zur Zielinsel. [Lokale Spielseite](http://127.0.0.1:4180/)

Neu angelegte oder entdeckte Inseln erhalten automatisch einen freien Kurznamen wie **Falkenbucht** oder **Schattenhain**. Bei vergebenen Wunschnamen vergibt der Server einen eindeutigen Zusatz wie **Falkenbucht · K7M4**. Die Zusätze unterstützen einen 128-Bit-Namensraum und wachsen bei Überschneidungen. Der Name wird im Inselspielstand gespeichert. Bei bereits bestehenden doppelten Namen behält eine Insel den bisherigen Namen. Die anderen erhalten je einen Zusatz.

Bis zu acht Personen teilen eine Raumwelt. Im Survival sammelt jede Person für ihr eigenes Inventar und kann gemeinsame Werkbänke benutzen. Nur die Person, deren Abbau zuerst abgeschlossen ist, erhält den Rohstoff. Beim Setzen wird ein Block verbraucht. Das offene Meer kostet wie im Einzelspieler Leben. Nach dem Ertrinken behältst du dein Inventar. Mitspieler sehen deine Figur und deinen Spielernamen.

Blöcke, Feuer und Tageszeit gehören dem Raum. **Esc** pausiert die eigene Steuerung und setzt sie wieder fort. Die Raumwelt läuft weiter, solange jemand verbunden ist. Der Server speichert Welten und Survival-Rucksäcke in `.multiplayer/`. Beim Wiederbeitritt mit demselben Browserprofil und Spielernamen erhältst du deinen Rucksack zurück. `PORT` und `WUERFELWILD_DATA` können Serverport und Speicherordner ändern.

### Mehrspielerwelten in S3 sichern

Ohne S3-Konfiguration arbeitet der Server mit seinem lokalen Speicherverzeichnis. Mit `WUERFELWILD_S3_BUCKET` sichert er Mehrspielerwelten, Survival-Inventare und WatchYT-Charakterprofile zusätzlich in einem privaten S3-Bucket. Bestehende lokale Spielstände werden dabei übernommen. Mit einem leeren Datenverzeichnis stellt der Server die gesicherten Inseln aus dem Bucket wieder her.

| Einstellung | Bedeutung |
| --- | --- |
| `WUERFELWILD_S3_BUCKET` | Name des privaten Buckets |
| `WUERFELWILD_S3_ENDPOINT` | Eigener Endpoint für kompatible Dienste wie RustFS. Ohne Angabe nutzt das SDK AWS S3. |
| `WUERFELWILD_S3_PREFIX` | Pfad im Bucket. Standard ist `wuerfelwild/v1`. |
| `AWS_REGION` | Standard ist `us-east-1`. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, optional `AWS_SESSION_TOKEN` | Zugangsdaten aus der Umgebung oder einer vom AWS SDK unterstützten Identität |

Der Server benötigt Zugriff zum Auflisten, Lesen und Schreiben der eigenen Objekte. Betreibe pro Kombination aus Bucket und Präfix eine schreibende Instanz mit dauerhaftem lokalem Datenverzeichnis. Bei einem Ausfall während des Spiels bleiben neue Stände lokal unter `.s3-pending/` erhalten und werden bei der nächsten Sicherungsrunde erneut übertragen. Beim Start mit konfiguriertem S3 prüft der Server den Bucket, bevor er Beitritte annimmt. Wenn zwei unterschiedliche bestehende Kopien denselben Schlüssel verwenden, bricht er den Start ab und bewahrt beide.

## Updates während des Spielens

```sh
npm run update:client
```

Der Befehl baut und veröffentlicht den Browser-Client bei laufendem Server. Offene Tabs laden die neue Version im Hintergrund und übernehmen sie automatisch, sobald der aktuelle Stand sicher gespeichert und der Mehrspieler-Server kompatibel ist. Laufende Überfahrten und das Bearbeiten von Textfeldern verzögern den Wechsel. Danach öffnet sich dieselbe Welt oder Insel. Die Maussteuerung wird über **Fortsetzen** wieder aktiviert.

Für Änderungen am Spielserver baust du zuerst mit `npm run build:server` und startest den Prozess kontrolliert neu. Der Server speichert vor dem Beenden die Inseln. Verbundene Browser bleiben in der Welt und verbinden sich automatisch erneut. Bei unterbrochener Verbindung pausiert das Spiel, bis der Browser wieder mit der Insel verbunden ist.

## WatchYT und Deployment

Browsercraft kann direkt als eigenständige Anwendung oder in WatchYT gespielt werden. WatchYT stellt die eingebettete und die eigenständige Kontoansicht unter `/wuerfelwild/` bereit. Beide verwenden denselben Server, dieselbe Discord-ID aus der WatchYT-Anmeldung und damit denselben Survival-Rucksack. Die zuletzt benutzte Insel und Figur stehen nach der Anmeldung wieder zur Auswahl. Vorhandene Gastcharaktere behalten ihre eigene Identität.

Der Browsercraft-Dienst läuft standardmäßig auf Port 4180. Rust nimmt die Verbindungen an und startet den Node-Spielprozess. Für einen gemeinsamen lokalen Start gelten diese Einstellungen.

| Dienst | Einstellung |
| --- | --- |
| Browsercraft | `WATCHYT_URL=http://127.0.0.1:3000` |
| WatchYT | `WUERFELWILD_UPSTREAM=http://127.0.0.1:4180` |

Im Hosting verwendest du für beide Variablen die intern erreichbaren Origins. Der WatchYT-Proxy muss HTTP und WebSocket-Upgrades weiterleiten. Er entfernt `/wuerfelwild` aus dem Pfad und reicht die öffentliche Origin und die WatchYT-Sitzung an den Game-Dienst weiter. Das Frontend des Spiels bleibt am WatchYT-Origin. Der Game-Dienst braucht keine Discord-Zugangsdaten und kein WatchYT-Sitzungsgeheimnis.

Der WatchYT-iframe verwendet `/wuerfelwild/?embed=watchyt`. Seine Sandbox erlaubt Skripte, dieselbe Origin, Formulare, Pointer Lock und die durch einen Nutzerklick ausgelöste Navigation des Hauptfensters zum Login.

Im iframe verbindet Browsercraft ein bestätigtes WatchYT-Profil automatisch mit seiner zuletzt besuchten Insel. Der Server speichert die Position und Blickrichtung der Figur beim Autosave und beim Trennen der Verbindung. Nach dem Neuladen kehrt der Charakter dorthin zurück. Ohne freien gespeicherten Standort erscheint er am Startpunkt der Insel. Ist keine letzte Insel bekannt, führt ein Neuladen zur vorhandenen Startinsel am Kartenursprung. Beim ersten Besuch und nach einem fehlgeschlagenen Beitritt bleibt die Mehrspielerlobby verfügbar. Einladungen mit `?room=RAUMCODE` und die eigenständige Ansicht verwenden weiterhin den manuellen Beitritt.

```sh
docker build -t wuerfelwild .
docker run --rm -p 127.0.0.1:4180:4180 -v wuerfelwild-data:/data wuerfelwild
```

Für einen eingebetteten Container setze zusätzlich `WATCHYT_URL` auf die über das gemeinsame Netz erreichbare WatchYT-Origin. Binde `/data` dauerhaft ein und sichere es zusammen mit den Welten. Betreibe eine schreibende Browsercraft-Instanz pro Datenverzeichnis. Für den Healthcheck steht `GET /healthz` bereit.

## Privater Betrieb hinter WatchYT

Setze in Produktion `WUERFELWILD_WATCHYT_ONLY=1`. Der Dienst benötigt dann `WATCHYT_URL` und liefert Spielseite, Inhalte und WebSocket nur mit einer bestätigten Discord-Sitzung von WatchYT aus. Ein Browser ohne Sitzung wird beim Öffnen der Spielseite zur WatchYT-Anmeldung geführt. `/healthz` bleibt für den internen Healthcheck offen.

Laufen beide Dienste auf demselben Host, binde Browsercraft mit `HOST=127.0.0.1` und setze in WatchYT `WUERFELWILD_UPSTREAM=http://127.0.0.1:4180`. Bei getrennten Containern laufen beide im selben privaten Netzwerk. Verwende für `WUERFELWILD_UPSTREAM` den internen Game-Dienstnamen und veröffentliche keinen Game-Port. Die öffentliche URL ist ausschließlich `/wuerfelwild/` auf der vorhandenen WatchYT-Origin. Nutze für den finalen Funktionstest ein gültiges WatchYT-Konto und prüfe zusätzlich den Zugriff ohne Sitzung sowie die externe Unerreichbarkeit des Game-Ports.
