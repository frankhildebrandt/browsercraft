import { channelIds, readAudioLevels } from '../game/sound/mix-settings'
import { effectKeys, gradeKeys, type GradeKey } from '../render/graphics-effects'
import { readGraphics } from '../render/graphics-quality'
import type { Preferences } from '../save/preferences'
import { SIZE } from '../world/grid'
import { readLodQuality } from '../world/lod-quality'
import type { ElementCache } from './element-cache'

type Change = <K extends keyof Preferences>(key: K, value: Preferences[K]) => void
const numberSettings = ['sensitivity', 'distance', 'volume'] as const
const switches = ['muted', 'tutorial', 'debug', 'rayTracing'] as const
const graphicsSelects = [
  'quality', 'shader', 'renderScale', 'shadowResolution', 'shadowSoftness', 'textureQuality', 'textureFilter', 'antialiasing',
  'imageLook', 'weatherQuality', 'photoScale', ...effectKeys,
] as const

/** Show a grading slider as EV offset, signed temperature shift or percentage of neutral. */
function gradeLabel(key: GradeKey, value: number) {
  const sign = value > 0 ? '+' : ''
  if (key === 'exposure') return `${sign}${value.toFixed(1)} EV`
  if (key === 'whiteBalance') return `${sign}${Math.round(value * 100)}`
  return `${Math.round(value * 100)} %`
}

export class PauseSettings {
  private readonly tabs: HTMLButtonElement[]
  private selected: HTMLButtonElement

  constructor(private readonly dom: ElementCache, change: Change) {
    this.tabs = [...dom.get('pause').querySelectorAll<HTMLButtonElement>('[role="tab"]')]
    this.selected = this.tabs[0]
    for (const tab of this.tabs) {
      tab.addEventListener('click', () => this.select(tab))
      tab.addEventListener('keydown', event => this.navigate(event))
    }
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
    const admin = this.dom.get<HTMLButtonElement>('settings-tab-admin')
    if (!allowed && this.selected === admin) this.select(this.tabs[0], this.dom.get('pause').contains(document.activeElement))
    admin.hidden = !allowed
  }

  render(preferences: Preferences) {
    const { dom } = this
    for (const key of [...numberSettings, ...graphicsSelects, ...gradeKeys, 'lodQuality', 'view'] as const) {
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

  private select(tab: HTMLButtonElement, focus = false) {
    this.selected = tab
    for (const button of this.tabs) {
      const selected = button === tab
      button.setAttribute('aria-selected', String(selected))
      button.tabIndex = selected ? 0 : -1
      this.dom.get(button.getAttribute('aria-controls')!).hidden = !selected
    }
    if (focus) tab.focus()
  }

  private navigate(event: KeyboardEvent) {
    const visible = this.tabs.filter(tab => !tab.hidden)
    const index = visible.indexOf(this.selected)
    const last = visible.length - 1
    const next = event.key === 'ArrowRight' ? (index + 1) % visible.length
      : event.key === 'ArrowLeft' ? (index + last) % visible.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? last : undefined
    if (next === undefined) return
    event.preventDefault()
    this.select(visible[next], true)
  }
}
