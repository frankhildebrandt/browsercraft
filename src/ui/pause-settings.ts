import { channelIds, readAudioLevels } from '../game/sound/mix-settings'
import { effectKeys, gradeKeys, type GradeKey } from '../render/graphics-effects'
import { graphicsPresets, matchPreset } from '../render/graphics-presets'
import { readGraphics, renderScaleSteps, renderScales, type GraphicsSettings } from '../render/graphics-quality'
import { optimalGoals, type OptimalGoal } from '../render/optimal-graphics'
import type { Preferences } from '../save/preferences'
import { SIZE } from '../world/grid'
import { readLodQuality } from '../world/lod-quality'
import type { ElementCache } from './element-cache'
import { Subdialogs } from './subdialogs'

type Change = <K extends keyof Preferences>(key: K, value: Preferences[K]) => void
export interface SettingsActions {
  setting: Change
  /** Apply a stage of the simple graphics slider. */
  graphicsPreset(index: number): void
  /** Measure and apply the best stage for this hardware. */
  graphicsOptimal(): void
  /** The drawing buffer size the canvas would get with `settings`. */
  renderSize(settings: GraphicsSettings): [number, number]
}
const numberSettings = ['sensitivity', 'distance', 'volume'] as const
const switches = ['muted', 'tutorial', 'debug', 'rayTracing'] as const
const graphicsSelects = [
  'quality', 'shader', 'renderScale', 'shadowResolution', 'shadowSoftness', 'lightSources', 'lightSpread', 'textureQuality',
  'textureFilter', 'antialiasing',
  'imageLook', 'weatherQuality', 'photoScale', ...effectKeys,
] as const

/** Where the slider rests for custom settings: at the stage of the same profile. */
const profileStage: Record<GraphicsSettings['quality'], number> = { reduced: 1, normal: 2, ultra: 3, cinema: 5, insane: 6 }

/** Show a grading slider as EV offset, signed temperature shift or percentage of neutral. */
function gradeLabel(key: GradeKey, value: number) {
  const sign = value > 0 ? '+' : ''
  if (key === 'exposure') return `${sign}${value.toFixed(1)} EV`
  if (key === 'whiteBalance') return `${sign}${Math.round(value * 100)}`
  return `${Math.round(value * 100)} %`
}

/** The pause menu settings: subdialogs per area, the simple graphics slider and every individual control. */
export class PauseSettings {
  private readonly subdialogs: Subdialogs
  private custom = false
  private shown?: Preferences
  private switching = false
  private optimizing = false

  constructor(private readonly dom: ElementCache, private readonly actions: SettingsActions) {
    const change = actions.setting
    const engine = dom.get<HTMLSelectElement>('engine')
    engine.addEventListener('change', () => {
      if (engine.value === 'webgl' || engine.value === 'webgpu') change('engine', engine.value)
    })
    const scale = dom.get<HTMLInputElement>('render-scale')
    scale.addEventListener('input', () => this.scaleLabel(renderScaleSteps[scale.valueAsNumber]))
    scale.addEventListener('change', () => change('renderScale', renderScaleSteps[scale.valueAsNumber]))
    addEventListener('resize', () => this.resolutions())
    this.subdialogs = new Subdialogs(dom.get('pause'))
    const preset = dom.get<HTMLInputElement>('graphics-preset')
    preset.addEventListener('input', () => this.presetLabel(preset.valueAsNumber, false))
    preset.addEventListener('change', () => actions.graphicsPreset(preset.valueAsNumber))
    dom.get('graphics-optimal').addEventListener('click', actions.graphicsOptimal)
    const goal = dom.get<HTMLSelectElement>('optimalTarget')
    goal.addEventListener('change', () => {
      if (Object.hasOwn(optimalGoals, goal.value)) change('optimalTarget', goal.value as OptimalGoal)
    })
    for (const key of numberSettings) {
      const input = dom.get<HTMLInputElement>(key)
      input.addEventListener('input', () => change(key, input.valueAsNumber))
    }
    for (const key of switches) {
      const input = dom.get<HTMLInputElement>(key)
      input.addEventListener('change', () => change(key, input.checked))
    }
    for (const id of channelIds) {
      dom.get(`sound-${id}`).addEventListener('input', () => change('audioLevels',
        readAudioLevels(Object.fromEntries(channelIds.map(channel => [channel, this.number(`sound-${channel}`)])))))
    }
    for (const key of graphicsSelects) {
      const input = dom.get<HTMLSelectElement>(key)
      input.addEventListener('change', () =>
        change(key, readGraphics({ [key]: key === 'textureFilter' ? Number(input.value) : input.value })[key]))
    }
    for (const key of gradeKeys) {
      const input = dom.get<HTMLInputElement>(key)
      input.addEventListener('input', () => change(key, readGraphics({ [key]: input.valueAsNumber })[key]))
    }
    const lod = dom.get<HTMLSelectElement>('lodQuality')
    lod.addEventListener('change', () => change('lodQuality', readLodQuality(lod.value)))
    const view = dom.get<HTMLSelectElement>('view')
    view.addEventListener('change', () => change('view', view.value === 'third' ? 'third' : 'first'))
  }

  adminAccess(allowed: boolean) {
    this.dom.get<HTMLButtonElement>('open-admin').hidden = !allowed
  }

  /** Close the topmost subdialog; false when none was open. */
  closeSubdialog() { return this.subdialogs.closeTop() }

  closeSubdialogs() { this.subdialogs.closeAll() }

  /** Keep the selected engine visible while the previous renderer is still active. */
  engineStatus(active: Preferences['engine'], message: string, busy: boolean) {
    this.switching = busy
    const name = active === 'webgpu' ? 'WebGPU' : 'WebGL 2'
    this.dom.text('graphics-engine-status', `${name} ist aktiv. ${message}`.trim())
    this.dom.get('graphics-webgpu-help').hidden = active !== 'webgpu'
    this.graphicsLocks()
  }

  /** Show the progress or result of the "Optimal" measurement. */
  optimalStatus(text: string, busy: boolean) {
    this.optimizing = busy
    this.dom.text('graphics-optimal-status', text)
    this.graphicsLocks()
  }

  private graphicsLocks() {
    const busy = this.switching || this.optimizing
    this.dom.get<HTMLSelectElement>('engine').disabled = busy
    this.dom.get<HTMLButtonElement>('graphics-optimal').disabled = busy
    this.dom.get<HTMLSelectElement>('optimalTarget').disabled = busy
    this.dom.get<HTMLInputElement>('graphics-preset').disabled = busy
  }

  render(preferences: Preferences) {
    const { dom } = this
    this.shown = preferences
    this.value('render-scale', renderScaleSteps.indexOf(preferences.renderScale))
    this.resolutions()
    const stage = matchPreset(preferences)
    this.custom = stage < 0
    this.value('graphics-preset', this.custom ? profileStage[preferences.quality] : stage)
    this.presetLabel(this.custom ? -1 : stage, true)
    if (!this.switching) this.value('engine', preferences.engine)
    for (const key of [...numberSettings, ...graphicsSelects, ...gradeKeys, 'lodQuality', 'view', 'optimalTarget'] as const) {
      this.value(key, preferences[key])
    }
    for (const key of gradeKeys) this.dom.get(`${key}-out`).textContent = gradeLabel(key, preferences[key])
    for (const key of switches) dom.get<HTMLInputElement>(key).checked = preferences[key]
    for (const id of channelIds) {
      const level = preferences.audioLevels[id]
      this.value(`sound-${id}`, level)
      this.output(`sound-${id}`, level)
    }
    this.output('sensitivity', preferences.sensitivity)
    this.output('volume', preferences.volume)
    dom.get('distance-out').textContent = `${preferences.distance * SIZE} m`
    dom.get('debug-panel').hidden = !preferences.debug
  }

  private value(id: string, next: string | number) {
    const input = this.dom.get<HTMLInputElement | HTMLSelectElement>(id)
    const text = String(next)
    if (input.value !== text) input.value = text
  }

  private output(id: string, level: number) {
    this.dom.get(`${id}-out`).textContent = `${Math.round(level * 100)} %`
  }

  private number(id: string) { return this.dom.get<HTMLInputElement>(id).valueAsNumber }

  /** Show the pixel size of every render scale for the current window, in the slider label and the advanced list. */
  private resolutions() {
    const preferences = this.shown
    if (!preferences) return
    this.scaleLabel(preferences.renderScale)
    for (const option of this.dom.get<HTMLSelectElement>('renderScale').options) {
      const step = option.value as GraphicsSettings['renderScale']
      option.textContent = `${renderScales[step]} · ${this.size(step)}`
    }
  }

  private scaleLabel(step: GraphicsSettings['renderScale']) {
    this.dom.text('render-scale-out', `${step === 'auto' ? 'Auto' : `${step} %`} · ${this.size(step)}`)
  }

  private size(step: GraphicsSettings['renderScale']) {
    const [width, height] = this.actions.renderSize({ ...this.shown!, renderScale: step })
    return `${width} × ${height}`
  }

  /** Name the stage under the slider; a custom combination reads as such until the slider moves. */
  private presetLabel(stage: number, settled: boolean) {
    const custom = stage < 0 || (settled && this.custom)
    this.dom.text('graphics-preset-out', custom ? 'Benutzerdefiniert' : graphicsPresets[stage].label)
  }
}
