export const achievementLayout = `
  <section id="achievements" class="screen centered" aria-labelledby="achievement-title" hidden>
    <div class="panel achievement-panel">
      <header class="panel-head">
        <div><p id="achievement-character" class="eyebrow"></p><h2 id="achievement-title" tabindex="-1">Erfolgsjournal</h2></div>
        <button id="achievement-close" type="button">Schließen</button>
      </header>
      <div class="achievement-tabs" role="group" aria-label="Geltungsbereich">
        <button id="achievement-global" type="button" aria-pressed="true">Weltweit</button>
        <button id="achievement-island" type="button" aria-pressed="false">Diese Insel</button>
        <strong id="achievement-count" aria-live="polite"></strong>
      </div>
      <div class="achievement-filters">
        <label>Suche<input id="achievement-search" type="search" placeholder="Erfolg suchen" autocomplete="off"></label>
        <label>Kategorie<select id="achievement-category"><option value="">Alle</option><option>Reise</option><option>Bewegung</option><option>Handwerk</option><option>Handel</option><option>Biome</option><option>Blöcke</option></select></label>
        <label>Status<select id="achievement-status"><option value="">Alle</option><option value="earned">Erreicht</option><option value="open">Offen</option></select></label>
      </div>
      <div id="achievement-list" class="achievement-list" role="list" aria-label="Erfolge"></div>
    </div>
  </section>
  <aside id="achievement-announcement" class="achievement-announcement" role="status" aria-live="polite" aria-atomic="true" hidden></aside>
`
