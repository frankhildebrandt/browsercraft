import { graphicsPresets } from '../render/graphics-presets'
import {
  antialiasingModes, graphicsProfiles, imageLooks, lightSourceCounts, lightSourceSteps, lightSpreads, materialShaders, photoScales,
  renderScaleSteps, renderScales,
  shadowResolutionSteps, shadowResolutions, shadowSoftnesses, textureFilters, textureQualities, weatherChoices,
} from '../render/graphics-quality'
import { optimalGoals } from '../render/optimal-graphics'
import { TILE_RESOLUTION } from '../world/atlas-layout'
import { MAX_VIEW_DISTANCE, MIN_VIEW_DISTANCE } from '../world/grid'
import { lodProfiles } from '../world/lod-quality'
import { diagnosticsPanel } from './diagnostics'
import { effect, grade, heading, labels, ordered, range, select, subdialog, subdialogButton } from './settings-fields'

/** Names under a stepped slider, each centered on its stop. */
const stops = (names: readonly string[]) => `<div class="preset-scale" aria-hidden="true">${names.map((name, index) =>
  `<span style="--stop: ${index / (names.length - 1)}">${name}</span>`).join('')}</div>`

/** Keep the engine selector and the shared controls available with either renderer. */
export const graphicsSimpleLayout = subdialog('graphics', 'Grafik', `
  <div class="graphics-simple">
    <div class="settings">
      ${select('engine', 'Grafik-Engine', { webgl: 'WebGL 2', webgpu: 'WebGPU (Prototyp)' })}
      <small id="graphics-engine-status" role="status">WebGL 2 ist aktiv.</small>
    </div>
    <small id="graphics-webgpu-help" class="muted" hidden>Einige Effekte sehen unter WebGPU anders aus. MSAA nutzt maximal vier Abtastungen. Figuren und Fahrzeuge nutzen bis zu 16 direkte Punktlichter.</small>
    <div class="graphics-simple">
      <label class="preset-slider">Grafikstufe <output id="graphics-preset-out" for="graphics-preset"></output>
        <input id="graphics-preset" type="range" min="0" max="${graphicsPresets.length - 1}" step="1" aria-describedby="graphics-preset-help">
      </label>
      ${stops(graphicsPresets.map(({ label }) => label))}
      <small id="graphics-preset-help" class="muted">Die Grafikstufe bündelt die Qualitätseinstellungen. Deine persönlichen Einstellungen kannst du hier separat anpassen.</small>
    </div>
    <label class="preset-slider">Renderauflösung <output id="render-scale-out" for="render-scale"></output>
      <input id="render-scale" type="range" min="0" max="${renderScaleSteps.length - 1}" step="1" aria-describedby="render-scale-help">
    </label>
    ${stops(renderScaleSteps.map(step => step === 'auto' ? 'Auto' : `${step} %`))}
    <small id="render-scale-help" class="muted">„Auto“ folgt der gespeicherten Grafikstufe. Unter 100 % rendert das Spiel kleiner und skaliert hoch, darüber glättet Supersampling die Kanten.</small>
    <div class="optimal-row">
      ${select('optimalTarget', 'Optimal ausrichten auf', optimalGoals)}
      <button type="button" id="graphics-optimal" class="primary">Optimal</button>
    </div>
    <p id="graphics-optimal-status" class="muted" role="status"></p>
    <div class="settings">
      ${range('distance', 'Detail-Sichtweite', MIN_VIEW_DISTANCE, MAX_VIEW_DISTANCE, 1)}
      ${select('lodQuality', 'LOD-Qualität', labels(lodProfiles))}
      ${select('photoScale', 'Fotoauflösung · F2', photoScales)}
      <label class="check"><input id="debug" type="checkbox"> Leistungsdaten anzeigen</label>
    </div>
    <div class="settings">
      ${select('imageLook', 'Bildlook', imageLooks)}
      ${grade('exposure')}
      ${grade('whiteBalance')}
      ${grade('saturation')}
      ${grade('contrast')}
    </div>
    <div class="actions">${subdialogButton('graphics-advanced', 'Erweiterte Einstellungen')}</div>
    ${diagnosticsPanel}
  </div>
`)

/** Both renderers share the same profile, render scale and sun shadow controls. */
export const graphicsAdvancedLayout = subdialog('graphics-advanced', 'Erweiterte Grafik', `
  <div class="settings">
    ${heading('Profil und Bild')}
    ${select('quality', 'Grafikprofil', labels(graphicsProfiles))}
    ${select('renderScale', 'Renderauflösung', ordered(renderScales, renderScaleSteps))}
    ${select('antialiasing', 'Kantenglättung', antialiasingModes)}
    ${effect('sharpening')}
    <small class="settings-note muted">„Automatisch“ folgt dem Grafikprofil: In „Kino“ ist jeder Effekt an, in „Wahnsinn“ auf der stärksten Stufe, in den übrigen Profilen aus.</small>
    ${heading('Licht')}
    ${effect('bloom')}
    ${effect('lightShafts')}
    ${effect('volumetricLight')}
    ${effect('indirectLight')}
    ${effect('autoExposure')}
    ${effect('nightVision')}
    ${effect('environmentLighting')}
    ${effect('heatHaze')}
    ${select('lightSources', 'Beleuchtende Lichtquellen', ordered(lightSourceCounts, lightSourceSteps))}
    ${select('lightSpread', 'Lichtausbreitung', labels(lightSpreads))}
    <small class="settings-note muted">Die nächsten Lichtquellen beleuchten als Punktlichter. Mit Lichtausbreitung im Freien erhellt jede weitere Laterne, Fackel und Feuer im gewählten Umkreis ihre Umgebung über das Lichtfeld.</small>
    ${heading('Schatten')}
    <small class="settings-note muted">Ab dem Profil „Realistisch“ spiegelt sich die Landschaft bei aktiven Schatten im Wasser.</small>
    ${select('shadowResolution', 'Schattenauflösung', ordered(shadowResolutions, shadowResolutionSteps))}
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
    <small class="settings-note muted" id="texture-detail-help">Bis 128 px gilt die Auflösung pro Blockseite. Nahdetails ergänzen feine Körnung.
      HiRes erzeugt Texturen pro Material. Höhere Stufen brauchen mehr Grafikspeicher.
      <span id="texture-status" role="status"></span></small>
    <small class="settings-note muted">Parallax-Relief, Spiegelungen und Umgebungsreflexionen auf dem Gelände benötigen den PBR-Materialshader.</small>
    ${heading('Kamera und Look')}
    ${effect('depthOfField')}
    ${effect('motionBlur')}
    ${effect('lensFlare')}
    ${effect('lensWeather')}
    ${effect('filmLook')}
    ${effect('vignette')}
    ${effect('filmGrain')}
    ${effect('chromaticAberration')}
    ${heading('Wetter')}
    ${select('weatherQuality', 'Wetterqualität', weatherChoices)}
  </div>
`)
