export const controls = `
  <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Bewegen</span>
  <span><kbd>Leertaste</kbd> Springen</span>
  <span><kbd>E</kbd> Inventar</span>
  <span><kbd>Esc</kbd> Pause</span>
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
            <div class="fields">
              <label>Spielername<input name="player" maxlength="24" autocomplete="nickname" required placeholder="Dein Name"></label>
              <label>Raumcode<input name="room" maxlength="7" autocomplete="off" placeholder="ABCD234"></label>
            </div>
            <div class="fields">
              <label>Inselname beim Erstellen<input name="island" maxlength="42" placeholder="Name wird vorgeschlagen" autocomplete="off"></label>
              <label>Modus beim Erstellen<select name="roomMode">
                <option value="free">Freies Bauen</option><option value="collect">Survival</option>
              </select></label>
            </div>
            <fieldset class="avatar-picker">
              <legend>Figur</legend>
              <div id="avatar-options"></div>
            </fieldset>
            <div class="actions online-actions">
              <button type="submit" id="online-host" value="host" disabled>Insel erstellen</button>
              <button type="submit" id="online-join" value="join" class="primary" disabled>Beitreten</button>
            </div>
          </form>
        </details>
      </aside>
    </div>
    <footer class="home-footer"><div class="quick-controls">${controls}</div><p id="device-hint" hidden>Du brauchst eine Tastatur und eine Maus oder ein Trackpad.</p></footer>
  </section>
  <section id="loading" class="screen centered" aria-label="Laden" hidden>
    <div class="panel loading-panel"><i class="crest" aria-hidden="true"></i><h2 tabindex="-1" id="loading-title">Landschaft entsteht</h2><p id="loading-detail" role="status"></p></div>
  </section>
  <section id="pause" class="screen centered" aria-label="Pause" hidden>
    <div class="panel pause-panel">
      <header class="panel-head"><div><p id="pause-mode" class="eyebrow"></p><h2 id="pause-title" tabindex="-1">Pause</h2></div><i class="crest" aria-hidden="true"></i></header>
      <p id="pause-detail" class="muted"></p>
      <p id="pause-room" class="room-note" hidden></p>
      <div class="actions resume-actions"><button type="button" data-resume="lock" class="primary">Fortsetzen</button><button type="button" data-resume="drag">Mit Ziehen spielen</button></div>
      <div class="actions"><button type="button" id="save">Speichern</button><button type="button" id="return">Zum Startpunkt</button><button type="button" data-home>Zur Startansicht</button></div>
      <p id="pause-save" class="save-label" role="status"></p>
      <div class="settings" aria-label="Einstellungen">
        <label>Mausempfindlichkeit <output id="sensitivity-out"></output><input id="sensitivity" type="range" min=".06" max=".65" step=".01"></label>
        <label>Sichtweite <output id="distance-out"></output><input id="distance" type="range" min="2" max="6" step="1"></label>
        <label>Grafikqualität<select id="quality"><option value="normal">Realistisch</option><option value="reduced">Reduziert</option></select></label>
        <label>Kamera <kbd>V</kbd><select id="view"><option value="first">Ego-Ansicht</option><option value="third">Drittperson</option></select></label>
        <label>Lautstärke <output id="volume-out"></output><input id="volume" type="range" min="0" max="1" step=".01"></label>
        <label class="check"><input id="muted" type="checkbox"> Ton stumm</label>
        <label class="check"><input id="tutorial" type="checkbox"> Einführung anzeigen</label>
        <label class="check"><input id="debug" type="checkbox"> Leistungsdaten anzeigen</label>
      </div>
      <details class="control-details"><summary>Steuerung</summary>
        <div class="quick-controls">${controls}</div>
        <p>Maus zum Umsehen · Links abbauen · Rechts bauen oder Werkbank benutzen · Strg + Rechts auf die Werkbank bauen · 1–8 oder Mausrad zum Auswählen.</p>
        <p>Shift für Tempo · F oder zweimal kurz die Leertaste schaltet den Flug im freien Bauen um · Q zum Sinken · F3 für Leistungsdaten.</p>
        <p>Mit Ziehen spielen · Linke Taste ziehen zum Umsehen · J zum Abbauen · K zum Bauen oder Benutzen · Strg + K für eine Werkbankfläche.</p>
      </details>
    </div>
  </section>
  <section id="inventory" class="screen centered" aria-label="Inventar" hidden>
    <div class="panel inventory-panel">
      <header class="panel-head">
        <div><p id="inventory-context" class="eyebrow"></p><h2 id="inventory-title" tabindex="-1"></h2></div>
        <div class="actions"><button type="button" id="close-inventory">Schließen</button><button type="button" id="continue-inventory" class="primary" data-resume="lock">Weiterspielen</button></div>
      </header>
      <div id="inventory-content"></div>
    </div>
  </section>
  <section id="error" class="screen centered" aria-label="Fehler" hidden>
    <div class="panel error-panel"><h2 tabindex="-1" id="error-title">Würfelwild wurde unterbrochen</h2><p id="error-detail"></p>
      <div class="actions"><button type="button" data-home>Zur Weltübersicht</button><button type="button" id="reload">Seite neu laden</button></div>
    </div>
  </section>
  <section id="harbor" class="screen centered" aria-label="Inselkarte" hidden>
    <div class="panel harbor-panel">
      <header class="panel-head">
        <div><p class="eyebrow" id="harbor-origin"></p><h2 tabindex="-1">Wohin soll es gehen?</h2></div>
        <button type="button" id="close-harbor">Schließen</button>
      </header>
      <p class="muted">Dein Inventar und deine Bauten bleiben auf der jeweiligen Insel.</p>
      <p class="muted" id="harbor-status" role="status"></p>
      <ul id="harbor-islands" aria-label="Zielinseln"></ul>
    </div>
  </section>
  <section id="sailing" class="screen" aria-label="Überfahrt" hidden>
    <div class="voyage-card">
      <p class="eyebrow" id="sailing-phase" role="status"></p>
      <h2 id="sailing-name" tabindex="-1"></h2>
      <progress max="1" value="0" id="sailing-progress" aria-label="Fortschritt der Überfahrt"></progress>
    </div>
  </section>
  <section id="hud" aria-label="Spielanzeigen" hidden>
    <div class="hud-top"><span class="world-chip"><i class="crest" aria-hidden="true"></i><span id="hud-world"></span></span><span id="hud-room" class="world-chip" hidden></span><span id="hud-save" class="save-label"></span></div>
    <div id="dock-guide" class="world-chip" hidden><span id="dock-arrow" aria-hidden="true">↑</span><span id="dock-label"></span></div>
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
