import { audioChannels, channelIds } from '../game/sound/mix-settings'
import { effectSettings, gradeRanges, type EffectKey, type GradeKey } from '../render/graphics-effects'
import {
  antialiasingModes, graphicsProfiles, imageLooks, materialShaders, photoScales, renderScales, shadowResolutions, shadowSoftnesses,
  textureFilters, textureQualities, weatherChoices,
} from '../render/graphics-quality'
import { TILE_RESOLUTION } from '../world/atlas-layout'
import { MAX_VIEW_DISTANCE, MIN_VIEW_DISTANCE } from '../world/grid'
import { lodProfiles } from '../world/lod-quality'
import { diagnosticsPanel } from './diagnostics'

const sections = { gameplay: 'Gameplay', video: 'Video', audio: 'Audio', character: 'Charakter', admin: 'Admin' }
const selectOptions = (options: Readonly<Record<string, string>>) =>
  Object.entries(options).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')
const range = (id: string, label: string, min = 0, max = 1, step = .01) =>
  `<label>${label}<output id="${id}-out" for="${id}"></output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}"></label>`
const select = (id: string, label: string, options: Readonly<Record<string, string>>) =>
  `<label>${label}<select id="${id}">${selectOptions(options)}</select></label>`
const effect = (id: EffectKey) => select(id, effectSettings[id].label, effectSettings[id].options)
const grade = (id: GradeKey) => {
  const { label, min, max, step } = gradeRanges[id]
  return range(id, label, min, max, step)
}
const heading = (title: string) => `<h3 class="settings-heading">${title}</h3>`
const labels = (options: Readonly<Record<string, { label: string }>>) =>
  Object.fromEntries(Object.entries(options).map(([id, { label }]) => [id, label]))
const panel = (id: keyof typeof sections, content: string) =>
  `<section id="settings-${id}" class="settings-panel" role="tabpanel" aria-labelledby="settings-tab-${id}"${id === 'gameplay' ? '' : ' hidden'}>${content}</section>`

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

export const pauseSettingsLayout = `
  <div class="settings-tabs" role="tablist" aria-label="Einstellungen">
    ${Object.entries(sections).map(([id, name]) => `
      <button id="settings-tab-${id}" type="button" role="tab" aria-selected="${id === 'gameplay'}"
        aria-controls="settings-${id}" tabindex="${id === 'gameplay' ? 0 : -1}"${id === 'admin' ? ' hidden' : ''}>${name}</button>
    `).join('')}
  </div>
  ${panel('gameplay', `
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
  ${panel('video', `
    <div class="settings">
      ${heading('Profil und Bild')}
      ${select('quality', 'Grafikprofil', labels(graphicsProfiles))}
      ${select('renderScale', 'Renderauflösung', renderScales)}
      ${select('antialiasing', 'Kantenglättung', antialiasingModes)}
      ${effect('sharpening')}
      ${range('distance', 'Detail-Sichtweite', MIN_VIEW_DISTANCE, MAX_VIEW_DISTANCE, 1)}
      ${select('lodQuality', 'LOD-Qualität', labels(lodProfiles))}
      <small class="settings-note muted">„Automatisch“ folgt dem Grafikprofil: In „Kino“ ist jeder Effekt an, in „Wahnsinn“ auf der stärksten Stufe, in den übrigen Profilen aus.</small>
      ${heading('Licht')}
      ${select('imageLook', 'Bildlook', imageLooks)}
      ${grade('exposure')}
      ${effect('bloom')}
      ${effect('lightShafts')}
      ${effect('volumetricLight')}
      ${effect('indirectLight')}
      ${effect('autoExposure')}
      ${effect('nightVision')}
      ${effect('environmentLighting')}
      ${effect('heatHaze')}
      ${heading('Schatten')}
      ${select('shadowResolution', 'Schattenauflösung', shadowResolutions)}
      ${select('shadowSoftness', 'Schattenweichheit', labels(shadowSoftnesses))}
      ${effect('ambientOcclusion')}
      ${effect('contactShadows')}
      <label class="check"><input id="rayTracing" type="checkbox" aria-describedby="terrain-shadow-help"> Raytracing · Geländeschatten</label>
      <small class="settings-note muted" id="terrain-shadow-help">Berechnet weiche Sonnenschatten von Bergen und Gelände. Kostet zusätzliche GPU-Leistung.</small>
      ${heading('Material und Texturen')}
      ${select('shader', 'Materialshader', materialShaders)}
      ${effect('parallax')}
      ${effect('screenReflections')}
      <label>Texturauflösung<select id="textureQuality" aria-describedby="texture-detail-help">${Object.entries(textureQualities).map(([id, { label, mip, detail }]) =>
        `<option value="${id}">${label} · ${detail || TILE_RESOLUTION / 2 ** mip} px</option>`).join('')}</select></label>
      <label>Texturfilter<select id="textureFilter">${textureFilters.map(value =>
        `<option value="${value}">${value}× anisotrop</option>`).join('')}</select></label>
      <small class="settings-note muted" id="texture-detail-help">Bis 128 px gilt die Auflösung pro Blockseite. Ab 256 px erhalten Stein, Holz und Boden zusätzliche Nahdetails.</small>
      <small class="settings-note muted">Parallax-Relief, Spiegelungen und Umgebungsreflexionen auf dem Gelände benötigen den PBR-Materialshader.</small>
      ${heading('Kamera und Look')}
      ${effect('depthOfField')}
      ${effect('motionBlur')}
      ${effect('lensFlare')}
      ${effect('lensWeather')}
      ${effect('filmLook')}
      ${grade('whiteBalance')}
      ${effect('vignette')}
      ${effect('filmGrain')}
      ${effect('chromaticAberration')}
      ${grade('saturation')}
      ${grade('contrast')}
      ${heading('Wetter und Diagnose')}
      ${select('weatherQuality', 'Wetterqualität', weatherChoices)}
      ${select('photoScale', 'Fotoauflösung · F2', photoScales)}
      <label class="check"><input id="debug" type="checkbox"> Leistungsdaten anzeigen</label>
    </div>
    ${diagnosticsPanel}
  `)}
  ${panel('audio', `
    <div class="settings">
      ${range('volume', 'Gesamtlautstärke')}
      <label class="check"><input id="muted" type="checkbox"> Ton stumm</label>
      ${channelIds.map(id => range(`sound-${id}`, audioChannels[id])).join('')}
    </div>
  `)}
  ${panel('character', `
    <div class="pause-character">
      <div><strong>Spielfigur</strong><small id="pause-character-name"></small></div>
      <button type="button" data-character="game" aria-controls="character-editor">Charaktereditor öffnen</button>
      <button type="button" data-achievements aria-keyshortcuts="F7">Erfolge</button>
    </div>
  `)}
  ${panel('admin', `
    <div class="actions"><button id="open-admin" type="button" aria-controls="admin">Inselverwaltung öffnen</button></div>
  `)}
`
