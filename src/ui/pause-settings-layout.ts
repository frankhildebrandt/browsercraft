import { audioChannels, channelIds } from '../game/sound/mix-settings'
import { graphicsAdvancedLayout, graphicsSimpleLayout } from './graphics-settings-layout'
import { range, subdialog, subdialogButton } from './settings-fields'

export const controls = `
  <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Bewegen</span>
  <span><kbd>Leertaste</kbd> Springen und klettern</span>
  <span><kbd>E</kbd> Inventar</span>
  <span><kbd>G</kbd> Fackel in der linken Hand</span>
  <span><kbd>T</kbd> Weltkarte am Steg</span>
  <span><kbd>F6</kbd> oder <kbd>M</kbd> Inselkarte</span>
  <span><kbd>F7</kbd> Erfolge</span>
  <span><kbd>F2</kbd> Foto in Wahnsinnsqualität</span>
  <span><kbd>Esc</kbd> Pause / weiter</span>
`

/**
 * The settings part of the pause menu: one button per area, each opening a subdialog. Island administration opens
 * its own screen and shows only for island admins.
 */
export const pauseSettingsLayout = `
  <nav class="settings-menu" aria-label="Einstellungen">
    ${subdialogButton('gameplay', 'Gameplay')}
    ${subdialogButton('graphics', 'Grafik')}
    ${subdialogButton('audio', 'Audio')}
    ${subdialogButton('character', 'Charakter')}
    <button id="open-admin" type="button" aria-controls="admin" hidden>Inselverwaltung</button>
  </nav>
  ${subdialog('gameplay', 'Gameplay', `
    <div class="settings">
      ${range('sensitivity', 'Mausempfindlichkeit', .06, .65)}
      <label>Kamera <kbd>V</kbd><select id="view"><option value="first">Ego-Ansicht</option><option value="third">Drittperson</option></select></label>
      <label class="check"><input id="tutorial" type="checkbox"> Einführung anzeigen</label>
    </div>
    <details class="control-details"><summary>Steuerung</summary>
      <div class="quick-controls">${controls}</div>
      <p>Maus zum Umsehen · Links abbauen · Rechts bauen oder Werkbank benutzen · Strg + Rechts auf die Werkbank bauen · 1–8 oder Mausrad zum Auswählen.</p>
      <p>Shift für Tempo · F öffnet und schließt den Gleitschirm in der Luft · W abtauchen · S aufrichten · A/D lenken.</p>
      <p>2× Leertaste schaltet den Creative-Flug um · Q zum Sinken · F3 für Leistungsdaten.</p>
      <p>F5 schaltet temporäres Creative mit Insel-Adminrechten um.</p>
      <p>Mit der Leertaste springst du eine Blockstufe. Drücke sie beim Anlaufen an einer freien Kante, um bis zu zwei Blöcke hochzuklettern.</p>
      <p>An Leitern kletterst du mit W oder Leertaste hoch und mit S oder Q hinunter. Zauntore öffnest und schließt du mit Rechtsklick oder K.</p>
      <p>Mit Ziehen spielen · Linke Taste ziehen zum Umsehen · J zum Abbauen · K zum Bauen oder Benutzen · Strg + K für eine Werkbankfläche.</p>
    </details>
  `)}
  ${graphicsSimpleLayout}
  ${graphicsAdvancedLayout}
  ${subdialog('audio', 'Audio', `
    <div class="settings">
      ${range('volume', 'Gesamtlautstärke')}
      <label class="check"><input id="muted" type="checkbox"> Ton stumm</label>
      ${channelIds.map(id => range(`sound-${id}`, audioChannels[id])).join('')}
    </div>
    <p>Musik: <a href="https://github.com/frankhildebrandt/browsercraft-soundtrack" target="_blank" rel="noopener noreferrer">Browsercraft Soundtrack</a>
      · erzeugt mit YuE2 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p>
  `)}
  ${subdialog('character', 'Charakter', `
    <div class="pause-character">
      <div><strong>Spielfigur</strong><small id="pause-character-name"></small></div>
      <button type="button" data-character="game" aria-controls="character-editor">Charaktereditor öffnen</button>
      <button type="button" data-achievements aria-keyshortcuts="F7">Erfolge</button>
    </div>
  `)}
`
