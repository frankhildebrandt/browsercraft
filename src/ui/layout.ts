import { characterEditorLayout } from './character-editor-layout'
import { ISLAND_NAME_LIMIT } from '../multiplayer/protocol'
import { MAX_VIEW_DISTANCE, MIN_VIEW_DISTANCE } from '../world/grid'
import { islandAdminLayout } from './island-admin'
import { islandMapLayout } from './island-map-layout'
import { lodProfiles } from '../world/lod-quality'
import { achievementLayout } from './achievement-layout'
import { diagnosticsPanel } from './diagnostics'

export const controls = `
  <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Bewegen</span>
  <span><kbd>Leertaste</kbd> Springen und klettern</span>
  <span><kbd>E</kbd> Inventar</span>
  <span><kbd>T</kbd> Weltkarte am Steg</span>
  <span><kbd>F6</kbd> Inselkarte</span>
  <span><kbd>F7</kbd> Erfolge</span>
  <span><kbd>Esc</kbd> Pause / weiter</span>
`

export const layout = `
  <section id="home" class="screen home" aria-label="Startansicht">
    <header class="home-header">
      <span class="brand"><i class="crest" aria-hidden="true"></i><span>Voxel-Sandbox</span></span>
      <span class="local-label" id="connection-label">Einzelspieler <span aria-hidden="true">·</span> Lokal gespeichert</span>
    </header>
    <div class="home-content">
      <div class="world-setup">
        <h1 tabindex="-1">Würfelwild<span>.</span></h1>
        <p class="tagline">Streif durch Wälder, grabe dich in den Fels und bau, was du dir vorstellst.</p>
        <form id="new-world">
          <div class="fields">
            <label>Weltname<input name="worldName" id="world-name" maxlength="42" placeholder="Meine Welt" autocomplete="off"></label>
            <label>Seed<input name="worldSeed" id="world-seed" maxlength="80" placeholder="Zufällig, wenn leer" autocomplete="off"></label>
          </div>
          <fieldset class="mode-picker">
            <legend>Spielmodus</legend>
            <label><input type="radio" name="mode" value="free" checked><span><strong>Freies Bauen</strong><small>Unbegrenztes Material und Fliegen</small></span></label>
            <label><input type="radio" name="mode" value="collect"><span><strong>Erkunden und Sammeln</strong><small>Rohstoffe, Werkbank und Werkzeuge</small></span></label>
          </fieldset>
          <div class="home-character"><button type="button" data-character="local">Figur bearbeiten</button><small id="local-character-name"></small><button type="button" data-achievements aria-keyshortcuts="F7">Erfolge</button></div>
          <button class="primary new-button" type="submit">Neue Welt</button>
        </form>
      </div>
      <aside class="world-library" aria-labelledby="worlds-title">
        <h2 id="worlds-title">Gespeicherte Welten</h2>
        <div id="worlds"></div>
        <p id="storage-warning" class="warning" role="status" hidden></p>
        <details id="online-lobby">
          <summary>Mehrspieler</summary>
          <form id="online-form">
            <p id="online-status" class="muted" role="status">Server wird geprüft …</p>
            <a id="watchyt-login" href="/api/auth/discord?returnTo=%2Fwuerfelwild%2F" hidden>Mit WatchYT anmelden</a>
            <div class="fields">
              <label>Spielername<input name="player" maxlength="24" autocomplete="nickname" required placeholder="Dein Name"></label>
              <label>Raumcode<input name="room" maxlength="7" autocomplete="off" placeholder="ABCD234"></label>
            </div>
            <label>Inselname beim Erstellen<input name="island" maxlength="${ISLAND_NAME_LIMIT}" placeholder="Automatischer Name, wenn leer" autocomplete="off"></label>
            <div class="home-character"><button type="button" data-character="lobby">Figur bearbeiten</button><small id="online-character-name"></small></div>
            <div class="actions online-actions">
              <button type="submit" id="online-host" value="host" disabled>Survival-Insel erstellen</button>
              <button type="submit" id="online-join" value="join" class="primary" disabled>Beitreten</button>
            </div>
          </form>
        </details>
      </aside>
    </div>
    <footer class="home-footer"><div class="quick-controls">${controls}</div><button type="button" data-apply-update hidden>Client-Update anwenden</button><p id="device-hint" hidden>Du brauchst eine Tastatur und eine Maus oder ein Trackpad.</p></footer>
  </section>
  ${achievementLayout}
  <section id="loading" class="screen centered" aria-label="Laden" hidden>
    <div class="panel loading-panel">
      <h2 tabindex="-1" id="loading-title">Landschaft entsteht</h2>
      <div class="boot-island" aria-hidden="true"></div>
      <div class="boot-progress" aria-hidden="true"></div>
      <p id="loading-detail" role="status"></p>
    </div>
  </section>
  <section id="pause" class="screen centered" aria-label="Pause" hidden>
    <div class="panel pause-panel">
      <header class="panel-head"><div><p id="pause-mode" class="eyebrow"></p><h2 id="pause-title" tabindex="-1">Pause</h2></div><i class="crest" aria-hidden="true"></i></header>
      <p id="pause-detail" class="muted"></p>
      <p id="pause-room" class="room-note" hidden></p>
      <p id="pause-network" class="room-note" role="status" hidden></p>
      <div class="actions resume-actions"><button type="button" data-resume="lock" class="primary" aria-keyshortcuts="Escape">Fortsetzen</button><button type="button" data-resume="drag">Mit Ziehen spielen</button><button id="fullscreen-resume" type="button" hidden>Vollbild mit Mausfang</button><button id="release-mouse" type="button" hidden>Maus freigeben</button></div>
      <div class="pause-character">
        <div><strong>Spielfigur</strong><small id="pause-character-name"></small></div>
        <button type="button" data-character="game" aria-controls="character-editor">Charaktereditor öffnen</button>
        <button type="button" data-achievements aria-keyshortcuts="F7">Erfolge</button>
      </div>
      <div class="actions"><button type="button" id="save">Speichern</button><button type="button" id="return">Zum Startpunkt</button><button id="open-admin" type="button" hidden>Adminmenü</button><button type="button" data-home>Zur Startansicht</button></div>
      <button type="button" data-apply-update hidden>Client-Update anwenden</button>
      <p id="pause-save" class="save-label" role="status"></p>
      <div class="settings" aria-label="Einstellungen">
        <label>Mausempfindlichkeit <output id="sensitivity-out"></output><input id="sensitivity" type="range" min=".06" max=".65" step=".01"></label>
        <label>Detail-Sichtweite <output id="distance-out"></output><input id="distance" type="range" min="${MIN_VIEW_DISTANCE}" max="${MAX_VIEW_DISTANCE}" step="1"></label>
        <label>LOD-Qualität<select id="lodQuality">${Object.entries(lodProfiles).map(([id, { label }]) =>
          `<option value="${id}"${id === 'standard' ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
        <label>Grafikqualität<select id="quality"><option value="normal">Realistisch</option><option value="reduced">Reduziert</option></select></label>
        <label>Kamera <kbd>V</kbd><select id="view"><option value="first">Ego-Ansicht</option><option value="third">Drittperson</option></select></label>
        <label>Lautstärke <output id="volume-out"></output><input id="volume" type="range" min="0" max="1" step=".01"></label>
        <label class="check"><input id="muted" type="checkbox"> Ton stumm</label>
        <label class="check"><input id="tutorial" type="checkbox"> Einführung anzeigen</label>
        <label class="check"><input id="debug" type="checkbox"> Leistungsdaten anzeigen</label>
      </div>
      ${diagnosticsPanel}
      <details class="control-details"><summary>Steuerung</summary>
        <div class="quick-controls">${controls}</div>
        <p>Maus zum Umsehen · Links abbauen · Rechts bauen oder Werkbank benutzen · Strg + Rechts auf die Werkbank bauen · 1–8 oder Mausrad zum Auswählen.</p>
        <p>Shift für Tempo · F oder zweimal kurz die Leertaste schaltet den Flug im freien Bauen um · Q zum Sinken · F3 für Leistungsdaten.</p>
        <p>F5 schaltet temporäres Creative im Einzelspieler und mit Insel-Adminrechten um.</p>
        <p>Mit der Leertaste springst du eine Blockstufe. Drücke sie beim Anlaufen an einer freien Kante, um bis zu zwei Blöcke hochzuklettern.</p>
        <p>An Leitern kletterst du mit W oder Leertaste hoch und mit S oder Q hinunter. Zauntore öffnest und schließt du mit Rechtsklick oder K.</p>
        <p>Mit Ziehen spielen · Linke Taste ziehen zum Umsehen · J zum Abbauen · K zum Bauen oder Benutzen · Strg + K für eine Werkbankfläche.</p>
      </details>
    </div>
  </section>
  ${characterEditorLayout}
  ${islandAdminLayout}
  <section id="inventory" class="screen centered" aria-label="Inventar" hidden>
    <div class="panel inventory-panel">
      <header class="panel-head">
        <div><p id="inventory-context" class="eyebrow"></p><h2 id="inventory-title" tabindex="-1"></h2></div>
        <div class="actions"><button type="button" id="close-inventory">Schließen</button><button type="button" id="continue-inventory" class="primary" data-resume="lock">Weiterspielen</button></div>
      </header>
      <p id="inventory-network" class="room-note" role="status" hidden></p>
      <div id="inventory-content"></div>
    </div>
  </section>
  <section id="error" class="screen centered" aria-label="Fehler" hidden>
    <div class="panel error-panel"><h2 tabindex="-1" id="error-title">Würfelwild wurde unterbrochen</h2><p id="error-detail"></p>
      <div class="actions"><button type="button" data-home>Zur Weltübersicht</button><button type="button" id="reload">Seite neu laden</button><button type="button" data-apply-update hidden>Client-Update anwenden</button></div>
      ${diagnosticsPanel}
    </div>
  </section>
  <section id="harbor" class="screen centered" aria-label="Weltkarte" hidden>
    <div class="panel harbor-panel">
      <header class="panel-head">
        <div><p class="eyebrow" id="harbor-origin"></p><h2 tabindex="-1">Weltkarte</h2></div>
        <button type="button" id="close-harbor">Schließen</button>
      </header>
      <div class="harbor-content">
        <div id="harbor-map-view" class="harbor-map-view" hidden>
          <div class="chart-tools" aria-label="Kartensteuerung">
            <button type="button" id="chart-zoom-out" aria-label="Karte verkleinern">−</button>
            <button type="button" id="chart-zoom-in" aria-label="Karte vergrößern">+</button>
            <button type="button" id="chart-home">Aktuelle Insel</button>
            <button type="button" id="chart-fit">Gesamtes Netz</button>
          </div>
          <div id="harbor-chart" role="group" tabindex="0" aria-label="Karte des Inselnetzes" aria-describedby="chart-help">
            <canvas id="harbor-chart-background" aria-hidden="true"></canvas>
          </div>
          <p id="chart-help" class="muted">Ziehen oder Pfeiltasten zum Verschieben · Mausrad oder +/− zum Zoomen · N/O/S/W für den Kurs</p>
        </div>
        <aside class="harbor-routes" aria-labelledby="harbor-routes-title">
          <div><h3 id="harbor-routes-title">Direkte Routen</h3><p class="muted" id="harbor-coordinates" hidden></p></div>
          <p class="muted" id="harbor-status" role="status"></p>
          <ul id="harbor-islands" aria-label="Zielinseln"></ul>
          <div class="actions"><button class="primary" id="harbor-explore" type="button" disabled>Erkunden</button></div>
        </aside>
      </div>
    </div>
  </section>
  ${islandMapLayout}
  <section id="sailing" class="screen" aria-label="Überfahrt" hidden>
    <div class="voyage-card">
      <p class="eyebrow" id="sailing-phase" role="status"></p>
      <h2 id="sailing-name" tabindex="-1"></h2>
      <progress max="1" value="0" id="sailing-progress" aria-label="Fortschritt der Überfahrt"></progress>
      <button id="sailing-skip" type="button">Überfahrt überspringen</button>
    </div>
  </section>
  <section id="hud" aria-label="Spielanzeigen" hidden>
    <div class="hud-top"><div class="hud-world-group"><span class="world-chip"><i class="crest" aria-hidden="true"></i><span id="hud-world"></span></span><span id="hud-weather" class="world-chip" title="Wetter"></span></div><span id="hud-room" class="world-chip" hidden></span><span id="hud-save" class="save-label"></span></div>
    <div id="dock-guide" class="world-chip" hidden><span id="dock-arrow" aria-hidden="true">↑</span><span id="dock-label"></span></div>
    <div id="hud-activity" role="status"><span id="hud-network" class="world-chip" hidden></span><span id="hud-update" class="world-chip" hidden>Client-Update bereit</span></div>
    <div id="offshore-warning" hidden>
      <strong id="offshore-text"></strong>
      <div><progress id="offshore-health" max="100" value="100" aria-label="Leben"></progress><span id="offshore-value"></span></div>
    </div>
    <p id="debug-panel" hidden></p>
    <div class="reticle" aria-hidden="true"></div>
    <div id="target-tag" hidden><strong id="target-name"></strong><span id="target-extra"></span><progress id="mine-progress" max="1" value="0" aria-label="Abbaufortschritt" hidden></progress></div>
    <div id="tutorial-card" class="tutorial-card" hidden><span id="tutorial-counter" class="eyebrow"></span><strong id="tutorial-title"></strong><span id="tutorial-body"></span></div>
    <div class="hud-bottom">
      <div id="selection-name"></div>
      <div id="hotbar" class="slots hotbar"></div>
      <div id="play-hint"></div>
    </div>
  </section>
  <div id="toast" role="status" hidden></div>
`
