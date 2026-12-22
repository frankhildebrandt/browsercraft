import { characterEditorLayout } from './character-editor-layout'
import { islandAdminLayout } from './island-admin'
import { islandMapLayout } from './island-map-layout'
import { achievementLayout } from './achievement-layout'
import { classSheetLayout } from './class-sheet'
import { diagnosticsPanel } from './diagnostics'
import { controls, pauseSettingsLayout } from './pause-settings-layout'
import { talerChip } from './taler-icon'

export const layout = `
  <section id="home" class="screen home" aria-label="Startansicht">
    <header class="home-header">
      <span class="brand"><i class="crest" aria-hidden="true"></i><span>Voxel-Sandbox</span></span>
      <span class="connection-label" id="connection-label">Spielserver</span>
    </header>
    <div class="home-content">
      <div class="world-setup">
        <h1 tabindex="-1">Browsercraft<span>.</span></h1>
        <p class="tagline">Streif durch Wälder, grabe dich in den Fels und bau, was du dir vorstellst.</p>
        <button type="button" data-achievements aria-keyshortcuts="F7">Erfolge</button>
      </div>
      <section class="server-lobby" aria-labelledby="lobby-title">
        <h2 id="lobby-title">Dem Spiel beitreten</h2>
        <p id="online-status" class="muted" role="status">Server wird geprüft …</p>
        <a id="watchyt-login" href="/api/auth/discord?returnTo=%2Fwuerfelwild%2F" hidden>Mit WatchYT anmelden</a>
        <button type="button" id="online-retry" hidden>Verbindung erneut prüfen</button>
        <form id="online-form">
          <label>Spielername<input name="player" maxlength="24" autocomplete="nickname" required placeholder="Dein Name"></label>
          <div class="home-character"><button type="button" data-character="lobby">Figur bearbeiten</button><small id="online-character-name"></small></div>
          <button type="submit" id="online-join" class="primary" disabled>Beitreten</button>
        </form>
      </section>
    </div>
    <footer class="home-footer"><div class="quick-controls">${controls}</div><button type="button" data-apply-update hidden>Client-Update anwenden</button><p id="device-hint" hidden>Du brauchst eine Tastatur und eine Maus oder ein Trackpad.</p></footer>
  </section>
  ${achievementLayout}
  ${classSheetLayout}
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
      <div class="actions"><button type="button" id="open-island-map" aria-controls="island-map" aria-keyshortcuts="F6 M">Inselkarte</button><button type="button" id="open-classes" aria-controls="classes" aria-keyshortcuts="C">Klasse</button><button type="button" id="return">Zum Startpunkt</button><button type="button" data-home>Zur Startansicht</button></div>
      <button type="button" data-apply-update hidden>Client-Update anwenden</button>
      ${pauseSettingsLayout}
    </div>
  </section>
  ${characterEditorLayout}
  ${islandAdminLayout}
  <section id="inventory" class="screen centered" aria-label="Inventar" hidden>
    <div class="panel inventory-panel">
      <header class="panel-head">
        <div><p id="inventory-context" class="eyebrow"></p><h2 id="inventory-title" tabindex="-1"></h2></div>
        <div class="actions">${talerChip('inventory-taler', 'inventory-taler')}<button type="button" id="close-inventory">Schließen</button><button type="button" id="continue-inventory" class="primary" data-resume="lock">Weiterspielen</button></div>
      </header>
      <p id="inventory-network" class="room-note" role="status" hidden></p>
      <div id="inventory-content"></div>
    </div>
  </section>
  <section id="error" class="screen centered" aria-label="Fehler" hidden>
    <div class="panel error-panel"><h2 tabindex="-1" id="error-title">Browsercraft wurde unterbrochen</h2><p id="error-detail"></p>
      <div class="actions"><button type="button" data-home>Zur Startansicht</button><button type="button" id="reload">Seite neu laden</button><button type="button" data-apply-update hidden>Client-Update anwenden</button></div>
      ${diagnosticsPanel}
    </div>
  </section>
  <section id="harbor" class="screen centered" aria-labelledby="harbor-title" hidden>
    <div class="panel harbor-panel">
      <header class="panel-head">
        <div><p class="eyebrow" id="harbor-origin"></p><h2 id="harbor-title" tabindex="-1">Weltkarte</h2></div>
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
          <ul id="harbor-islands" aria-label="Reiseziele"></ul>
          <div class="actions"><button class="primary" id="harbor-explore" type="button" disabled>Erkunden</button></div>
        </aside>
      </div>
    </div>
  </section>
  ${islandMapLayout}
  <section id="sailing" class="screen" aria-label="Reise" hidden>
    <div class="voyage-card">
      <p class="eyebrow" id="sailing-phase" role="status"></p>
      <h2 id="sailing-name" tabindex="-1"></h2>
      <progress max="1" value="0" id="sailing-progress" aria-label="Fortschritt der Reise"></progress>
      <button id="sailing-skip" type="button" aria-keyshortcuts="Space">Überfahrt überspringen · Leertaste</button>
    </div>
  </section>
  <section id="dialogue" class="screen" aria-label="Gespräch" hidden>
    <div class="dialogue-panel" role="dialog" aria-labelledby="dialogue-name" aria-describedby="dialogue-text">
      <header class="dialogue-head">
        <img id="dialogue-portrait" class="dialogue-portrait" alt="">
        <div><h2 id="dialogue-name" tabindex="-1"></h2><span id="dialogue-role" class="dialogue-role"></span></div>
      </header>
      <p id="dialogue-text" class="dialogue-text"></p>
      <div id="dialogue-quest" class="dialogue-quest" hidden></div>
      <ol id="dialogue-options" class="dialogue-options"></ol>
      <p class="dialogue-keys muted"><kbd>1</kbd>–<kbd>9</kbd> wählen · <kbd>Leertaste</kbd> weiter · <kbd>Esc</kbd> beenden</p>
    </div>
  </section>
  <section id="hud" aria-label="Spielanzeigen" hidden>
    <div class="hud-top"><div class="hud-world-group"><span class="world-chip"><i class="crest" aria-hidden="true"></i><span id="hud-world"></span></span><span id="hud-weather" class="world-chip" title="Wetter"></span><span id="hud-flight" class="world-chip" title="Gleitschirm · Höhe, Geschwindigkeit über Grund, Steigrate und Wind relativ zur Blickrichtung" hidden></span></div><div class="hud-side">${talerChip('hud-taler', 'world-chip')}<span id="hud-room" class="world-chip" hidden></span></div></div>
    <div id="dock-guide" class="world-chip" hidden><span id="dock-arrow" aria-hidden="true">↑</span><span id="dock-label"></span></div>
    <div id="hud-activity" role="status"><span id="hud-network" class="world-chip" hidden></span><span id="hud-update" class="world-chip" hidden>Client-Update bereit</span></div>
    <div id="offshore-warning" hidden>
      <strong id="offshore-text"></strong>
      <div><progress id="offshore-health" max="100" value="100" aria-label="Leben"></progress><span id="offshore-value"></span></div>
    </div>
    <div id="combat-frames" hidden>
      <section id="combat-player" class="unit-frame" aria-label="Deine Figur">
        <header><strong id="combat-class"></strong><span id="combat-level"></span></header>
        <div class="unit-bar health"><i id="combat-health-fill"></i><span id="combat-health-text"></span></div>
        <div class="unit-bar resource" id="combat-resource"><i id="combat-resource-fill"></i><span id="combat-resource-text"></span></div>
        <div class="unit-bar experience"><i id="combat-xp-fill"></i><span id="combat-xp-text"></span></div>
        <ul id="combat-auras" class="aura-list" aria-label="Effekte"></ul>
        <p id="combat-hint" class="unit-hint" hidden><kbd>C</kbd> Klasse wählen</p>
      </section>
      <section id="combat-target" class="unit-frame" aria-label="Ziel" hidden>
        <header><strong id="combat-target-name"></strong><span id="combat-target-level"></span></header>
        <div class="unit-bar health"><i id="combat-target-fill"></i><span id="combat-target-text"></span></div>
        <div class="unit-bar cast" id="combat-target-cast" hidden><i id="combat-target-cast-fill"></i><span id="combat-target-cast-text"></span></div>
        <ul id="combat-target-auras" class="aura-list" aria-label="Effekte auf dem Ziel"></ul>
      </section>
    </div>
    <div id="combat-wound" aria-hidden="true"></div>
    <div id="combat-text" aria-hidden="true"></div>
    <p id="combat-banner" role="status" hidden></p>
    <aside id="quest-tracker" aria-label="Aufträge" hidden></aside>
    <p id="debug-panel" hidden></p>
    <section id="metro-journey" aria-label="U-Bahn-Fahrt" hidden>
      <span id="metro-line"></span>
      <div id="metro-leg"><strong id="metro-location"></strong><span id="metro-upcoming"></span></div>
    </section>
    <div class="reticle" aria-hidden="true"></div>
    <div id="target-tag" hidden><strong id="target-name"></strong><span id="target-extra"></span><progress id="mine-progress" max="1" value="0" aria-label="Abbaufortschritt" hidden></progress></div>
    <div id="tutorial-card" class="tutorial-card" hidden><span id="tutorial-counter" class="eyebrow"></span><strong id="tutorial-title"></strong><span id="tutorial-body"></span></div>
    <div class="hud-bottom">
      <div id="minimap" role="img" aria-label="Minimap der Umgebung mit Standort und Blickrichtung, Norden oben" hidden>
        <canvas id="minimap-canvas" width="192" height="192"></canvas>
        <span id="minimap-player" class="island-map-self"></span>
        <span class="minimap-north">N</span>
      </div>
      <div id="satiation-meter" hidden><span>Sättigung</span><progress id="satiation-bar" max="100" value="100" aria-label="Sättigung"></progress><span id="satiation-value"></span></div>
      <p id="combat-log" role="status" hidden></p>
      <div id="combat-cast" class="unit-bar cast" hidden><i id="combat-cast-fill"></i><span id="combat-cast-text"></span></div>
      <div id="combat-bar" class="ability-bar" aria-label="Fähigkeiten" hidden></div>
      <div id="selection-name"></div>
      <div id="hotbar" class="slots hotbar"></div>
      <div id="play-hint"></div>
    </div>
  </section>
  <div id="toast" role="status" hidden></div>
`
