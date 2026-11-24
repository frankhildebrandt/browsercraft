export const characterEditorLayout = `
  <section id="character-editor" class="screen centered" aria-labelledby="character-title" hidden>
    <div class="panel character-panel">
      <header class="panel-head"><h2 id="character-title" tabindex="-1">Charaktereditor</h2><button id="character-close" type="button">Abbrechen</button></header>
      <div class="character-workbench">
        <div class="character-preview">
          <div class="character-stage">
            <canvas id="character-canvas" role="img" aria-label="Drehbare 3D-Vorschau der Figur"></canvas>
            <img id="character-portrait" alt="" hidden>
            <p id="character-preview-error" class="muted" hidden>Die 3D-Vorschau ist gerade nicht verfügbar.</p>
          </div>
          <div id="character-camera" class="character-camera" aria-label="Vorschau drehen und vergrößern">
            <button id="character-left" type="button" aria-label="Nach links drehen">↶</button>
            <button id="character-right" type="button" aria-label="Nach rechts drehen">↷</button>
            <button id="character-back" type="button">Rücken</button>
            <button id="character-zoom" type="button" aria-pressed="false">Gesicht</button>
          </div>
          <label id="character-motion-control">Bewegung <select id="character-motion"></select></label>
          <p id="character-origin" class="muted" aria-live="polite"></p>
          <button id="character-random" type="button">Zufallsfigur</button>
        </div>
        <div class="character-controls">
          <div class="character-tabs" aria-label="Editorbereich">
            <button id="character-body-tab" type="button" aria-controls="character-body" aria-pressed="true">Körper & Gesicht</button>
            <button id="character-gear-tab" type="button" aria-controls="character-gear" aria-pressed="false">Kleidung & Rüstung</button>
          </div>
          <div id="character-body" class="character-section">
            <label>Klassische Figuren<select id="character-preset"></select></label>
            <div id="character-features" class="character-fields"></div>
          </div>
          <div id="character-gear" class="character-section" hidden>
            <div class="character-folk-kit">
              <div class="character-outfit">
                <label>Heimatset<select id="character-folk-kit" aria-describedby="character-folk-kit-biomes character-folk-kit-design"></select></label>
                <button id="character-folk-kit-equip" type="button">Heimatset anlegen</button>
              </div>
              <p id="character-folk-kit-biomes" class="muted"></p>
              <p id="character-folk-kit-design" class="muted"></p>
            </div>
            <div class="character-outfit">
              <label>Biom-Outfit<select id="character-outfit"></select></label>
              <button id="character-outfit-equip" type="button">Outfit anlegen</button>
            </div>
            <fieldset id="character-base-clothing">
              <legend>Grundkleidung</legend>
              <div id="character-base-clothing-fields" class="character-fields"></div>
              <label class="character-base-clothing-toggle"><input id="character-base-clothing-preview" type="checkbox">Vorschau ohne Ausrüstung</label>
            </fieldset>
            <div id="character-slots" class="character-slots" aria-label="Ausrüstungsplatz"></div>
            <div id="character-gear-fields" class="character-fields"></div>
          </div>
        </div>
      </div>
      <details class="character-sharing">
        <summary>Charaktercode</summary>
        <div class="character-code">
          <label>Code zum Kopieren oder Einfügen<input id="character-code" spellcheck="false" autocomplete="off"></label>
          <button id="character-copy" type="button">Kopieren</button>
          <button id="character-import" type="button">Importieren</button>
        </div>
      </details>
      <footer class="character-footer">
        <p id="character-status" role="status" aria-live="polite"></p>
        <button id="character-apply" class="primary" type="button">Figur übernehmen</button>
      </footer>
    </div>
  </section>
`
