export const islandMapLayout = `
  <section id="island-map" class="screen centered" role="dialog" aria-modal="true" aria-labelledby="island-map-title" hidden>
    <div class="panel island-map-panel">
      <header class="panel-head">
        <div><p id="island-map-label" class="eyebrow">Inselkarte</p><h2 id="island-map-title" tabindex="-1"></h2></div>
        <button type="button" id="close-island-map" aria-keyshortcuts="F6 M Escape">Schließen</button>
      </header>
      <div class="island-map-tools">
        <p class="muted" id="island-map-detail"></p>
        <div class="chart-tools">
          <button type="button" id="island-map-out" aria-label="Herauszoomen">−</button>
          <button type="button" id="island-map-in" aria-label="Hineinzoomen">+</button>
          <button type="button" id="island-map-fit">Ganze Insel</button>
        </div>
      </div>
      <div id="island-map-viewport" role="group" tabindex="0" aria-label="Geländekarte" aria-describedby="island-map-help">
        <canvas id="island-map-canvas" aria-hidden="true"></canvas>
        <div id="island-map-peers" aria-label="Mitspieler"></div>
        <div id="island-map-signs" aria-label="Wegweiser"></div>
        <div id="island-map-metro-stations" role="group" aria-label="U-Bahn-Zugänge"></div>
        <span class="island-map-north" aria-label="Norden">N ↑</span>
        <p id="island-map-status" role="status"></p>
      </div>
      <div id="island-map-metro-key" class="island-map-tools" hidden>
        <div id="island-map-metro-lines" role="group" aria-label="U-Bahn-Linien"></div>
        <p class="muted" id="island-map-metro-info" role="status" hidden></p>
      </div>
      <details id="island-map-local-history" hidden>
        <summary id="island-map-history-title"></summary>
        <div id="island-map-history-text"></div>
      </details>
      <footer class="island-map-tools">
        <ul class="island-map-legend" aria-label="Kartenlegende">
          <li data-marker="player">Du</li><li data-marker="peer" id="island-map-peer-key" hidden>Mitspieler</li>
          <li data-marker="dock" id="island-map-dock-key">Bootssteg</li><li data-marker="lake" id="island-map-lake-key">Bergsee</li>
          <li data-marker="rocket" id="island-map-rocket-key" hidden>Raketenstation</li>
          <li data-marker="trail" id="island-map-trail-key" hidden>Wanderweg</li>
          <li data-marker="cableway" id="island-map-cableway-key" hidden>Seilbahn · ▲ Bergstation</li>
          <li data-marker="sign" id="island-map-sign-key" hidden>Wegweiser</li>
        </ul>
        <p class="muted" id="island-map-help">Ziehen oder Pfeiltasten zum Verschieben · Mausrad oder +/− zum Zoomen</p>
      </footer>
      <p class="muted" id="island-map-sign-info" role="status" hidden></p>
    </div>
  </section>`
