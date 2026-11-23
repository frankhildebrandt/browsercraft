import { biomes, validIslandBiome } from '../world/biomes'
import { ISLAND_SEED_LIMIT, validIslandSeed } from '../world/island-admin'
import type { IslandAdminCommand, IslandEnvironment, IslandLayout } from '../world/island-admin'
import { islandSizes, validIslandSize, validIslandWidth } from '../world/island-size'
import { islandOutlines, validOutline } from '../world/island-outlines'
import { DAY_LENGTH, skyPresets, timeForSky, validSkyOverride } from '../world/night-sky'
import type { SkyPreset } from '../world/night-sky'
import { randomIslandSettings } from '../world/random-island'
import { validWeatherOverride, weatherChoices } from '../world/weather'
import type { PatternId } from '../world/weather'
import { by, el } from './elements'

export const islandAdminLayout = `
  <section id="admin" class="screen centered" aria-label="Inselverwaltung" hidden>
    <div class="panel admin-panel">
      <header class="panel-head">
        <div><p id="admin-island" class="eyebrow"></p><h2 tabindex="-1">Inselverwaltung</h2></div>
        <button id="admin-close" type="button">Zurück</button>
      </header>
      <label id="admin-creative-setting" class="admin-creative" hidden>
        <span>Temporäres Creative<small id="admin-creative-help">Für deinen Charakter auf dieser Insel. Im Spiel auch mit F5.</small></span>
        <input id="admin-creative" type="checkbox" role="switch" aria-label="Temporäres Creative" aria-describedby="admin-creative-help">
      </label>
      <form id="admin-time-form" class="admin-setting">
        <label>Tageszeit<input id="admin-time" type="time" required></label>
        <button type="submit">Zeit übernehmen</button>
      </form>
      <form id="admin-weather-form" class="admin-setting">
        <label>Wetter<select id="admin-weather"><option value="">Automatischer Wetterwechsel</option></select></label>
        <button type="submit">Wetter übernehmen</button>
      </form>
      <form id="admin-sky-form" class="admin-setting">
        <label>Himmel<select id="admin-sky" aria-describedby="admin-sky-help"><option value="">Automatische Himmelsereignisse</option></select></label>
        <button type="submit">Himmel übernehmen</button>
        <small id="admin-sky-help" class="muted">Für den gewählten Himmel springt die Uhr bei Bedarf zur passenden Tageszeit.</small>
      </form>
      <form id="admin-reset-form" class="admin-reset">
        <button id="admin-island-random" type="button">Zufällige Insel</button>
        <div class="admin-setting">
          <label>Seed<input id="admin-seed" type="text" maxlength="${ISLAND_SEED_LIMIT}" pattern=".*\\S.*" required autocomplete="off" spellcheck="false"></label>
          <button id="admin-seed-random" type="button" aria-label="Zufälligen Seed erzeugen">Zufällig</button>
        </div>
        <label>Biom<select id="admin-biome" required></select></label>
        <label>Inselgröße (Ost–West × Nord–Süd)<select id="admin-width" required></select></label>
        <label>Inselform<select id="admin-shape" required></select></label>
        <p>Beim Zurücksetzen gehen Bauten, Kisten samt Inhalt und Geländeänderungen dieser Insel verloren. Alle Spieler starten am neuen Bootssteg. Ihre Inventare reisen mit.</p>
        <label class="admin-confirm"><input id="admin-confirm" type="checkbox" required> Ich möchte diese Insel zurücksetzen.</label>
        <button id="admin-reset" type="submit" disabled>Insel zurücksetzen</button>
      </form>
      <p id="admin-status" class="room-note" role="status" hidden></p>
    </div>
  </section>`

const minutesPerDay = 24 * 60
const sunrise = 6 * 60
const randomSeed = () => Array.from(crypto.getRandomValues(new Uint32Array(2)), word => word.toString(16).padStart(8, '0')).join('')

export class IslandAdminView {
  private readonly creative = by<HTMLInputElement>('admin-creative')
  private readonly time = by<HTMLInputElement>('admin-time')
  private readonly weather = by<HTMLSelectElement>('admin-weather')
  private readonly sky = by<HTMLSelectElement>('admin-sky')
  private readonly seed = by<HTMLInputElement>('admin-seed')
  private readonly biome = by<HTMLSelectElement>('admin-biome')
  private readonly width = by<HTMLSelectElement>('admin-width')
  private readonly shape = by<HTMLSelectElement>('admin-shape')
  private readonly confirmation = by<HTMLInputElement>('admin-confirm')
  private readonly reset = by<HTMLButtonElement>('admin-reset')
  private randomDraft = false

  constructor(action: (command: IslandAdminCommand) => void, close: () => void) {
    const option = (value: string, name: string) => {
      const node = el('option', '', name)
      node.value = value
      return node
    }
    this.weather.append(...weatherChoices.map(([id, label]) => option(id, label)))
    this.sky.append(...Object.entries(skyPresets).map(([id, { label }]) => option(id, label)))
    this.biome.append(option('temperate', 'Gemäßigte Insel'), ...Object.entries(biomes)
      .sort(([, a], [, b]) => a.name.localeCompare(b.name, 'de')).map(([id, { name }]) => option(id, name)))
    this.width.append(...islandSizes.map(([width, depth]) => option(`${width}/${depth}`,
      `${width.toLocaleString('de-DE')} × ${depth.toLocaleString('de-DE')} Blöcke`)))
    this.shape.append(...Object.entries(islandOutlines).map(([id, label]) => option(id, label)))
    by('admin-close').addEventListener('click', close)
    this.creative.addEventListener('change', () => {
      const enabled = this.creative.checked
      this.setCreative(!enabled)
      action({ type: 'player-creative', enabled })
    })
    by('admin-time-form').addEventListener('submit', event => {
      event.preventDefault()
      const time = this.selectedTime()
      if (Number.isFinite(time)) action({ type: 'island-time', time })
    })
    by('admin-weather-form').addEventListener('submit', event => {
      event.preventDefault()
      const weather = this.weather.value || null
      if (validWeatherOverride(weather)) action({ type: 'island-weather', weather })
    })
    by('admin-sky-form').addEventListener('submit', event => {
      event.preventDefault()
      const sky = this.sky.value || null
      if (validSkyOverride(sky)) action({ type: 'island-sky', sky })
    })
    by('admin-seed-random').addEventListener('click', () => { this.seed.value = randomSeed() })
    by('admin-island-random').addEventListener('click', () => this.rollIsland())
    by('admin-reset-form').addEventListener('submit', event => {
      event.preventDefault()
      const layout = this.selectedLayout()
      if (!layout || !this.confirmation.checked) return
      const environment = this.randomDraft ? this.selectedEnvironment() : undefined
      if (this.randomDraft && !environment) {
        this.status('Wähle eine gültige Tageszeit für die neue Insel.', true)
        this.time.focus()
        return
      }
      this.confirmation.checked = false
      this.refreshReset()
      action({ type: 'island-reset', ...layout, ...(environment && { environment }) })
    })
    this.confirmation.addEventListener('change', this.refreshReset)
  }

  show(name: string, layout: IslandLayout, time: number, weather: PatternId | null,
    sky: SkyPreset | null, creative?: boolean) {
    by('admin-island').textContent = name
    by('admin-creative-setting').hidden = creative === undefined
    this.setCreative(creative ?? false)
    this.randomDraft = false
    this.fillSky(sky, time)
    this.weather.value = weather ?? ''
    this.fillLayout(layout)
    this.confirmation.checked = false
    this.refreshReset()
    this.status()
  }

  setCreative(enabled: boolean) { this.creative.checked = enabled }

  setSky(sky: SkyPreset | null, time: number) {
    if (!this.randomDraft) this.fillSky(sky, time)
  }

  status(detail = '', failed = false) {
    const node = by('admin-status')
    node.textContent = detail
    node.classList.toggle('warning', failed)
    node.hidden = !detail
  }

  private rollIsland() {
    const { environment, ...layout } = randomIslandSettings(randomSeed())
    this.fillLayout(layout)
    this.fillSky(environment.skyOverride, environment.time)
    this.weather.value = environment.weatherOverride ?? ''
    this.randomDraft = true
    this.confirmation.checked = false
    this.refreshReset()
    this.status('Zufallsvorschlag bereit. Prüfe die Einstellungen und bestätige das Zurücksetzen.')
  }

  private fillLayout({ seed, biome, width, depth = width, shape }: IslandLayout) {
    this.seed.value = seed
    this.biome.value = biome
    this.width.value = `${width}/${depth}`
    this.shape.value = shape
  }

  private fillSky(sky: SkyPreset | null, time: number) {
    this.sky.value = sky ?? ''
    this.time.valueAsNumber = Math.floor((time / DAY_LENGTH * minutesPerDay + sunrise) % minutesPerDay) * 60_000
  }

  private selectedTime() {
    const minutes = this.time.valueAsNumber / 60_000
    return ((minutes - sunrise + minutesPerDay) % minutesPerDay) / minutesPerDay * DAY_LENGTH
  }

  private selectedEnvironment(): IslandEnvironment | undefined {
    const time = this.selectedTime()
    const weatherOverride = this.weather.value || null
    const skyOverride = this.sky.value || null
    if (!Number.isFinite(time) || !validWeatherOverride(weatherOverride) || !validSkyOverride(skyOverride)) return
    return { time: timeForSky(time, skyOverride), weatherOverride, skyOverride }
  }

  private selectedLayout(): IslandLayout | undefined {
    const seed = this.seed.value.trim()
    const biome = this.biome.value
    const [width, depth] = this.width.value.split('/').map(Number)
    const shape = this.shape.value
    if (!validIslandSeed(seed) || !validIslandBiome(biome) || !validIslandWidth(width) || !validIslandWidth(depth) || !validIslandSize(width, depth) || !validOutline(shape)) return
    return { seed, biome, width, depth, shape }
  }

  private refreshReset = () => {
    this.reset.disabled = !this.confirmation.checked
  }
}
