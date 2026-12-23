import type { Vec3 } from '../world/grid'
import { el } from './elements'

interface Floater {
  readonly node: HTMLElement
  /** The place in the world it rises from, or a place on the screen in percent. */
  readonly at?: Vec3
  readonly screen?: readonly [number, number]
  /** Where it drifts to: percent of the screen to the side at the end of its life. */
  readonly drift: number
  age: number
}

const FLOAT_SECONDS = 1.3
/** Blocks a text rises above the place it started at. */
const FLOAT_RISE = 1.1
const MOST_FLOATERS = 28
/** A text over a fighter whose head is above the view starts this far down the screen, in percent. */
const HIGHEST = 22
/** How far up such a text rises at most, so that it stays below the frames of the fighters. */
const CEILING = 16
/** Percent of the screen a number drifts sideways, so a quick series fans out. */
const FLOAT_DRIFT = 3
/** Columns to the side of the figure for what happens to it, in percent: damage on the left, everything else on the right. */
const TAKEN_AT = 31
const GAINED_AT = 61
/** Where such a text starts, how far it rises, the room it keeps to the one before it and how low a burst may reach, in percent. */
const COLUMN_TOP = 58
const COLUMN_RISE = 9
const LINE = 3.6
const COLUMN_END = 76
/** Share of its drift a text over a fighter has from the start, so that those of one moment stand apart. */
const FAN_START = .6

type Project = (point: Vec3) => readonly [number, number] | undefined

/** Where a text over a fighter is on the screen after `progress` of its life; it never leaves the view at the top before it has been read. */
function overHead(at: Vec3, progress: number, project: Project) {
  const start = project(at), now = project([at[0], at[1] + FLOAT_RISE * progress, at[2]])
  if (!start || !now) return
  const lowered = Math.max(0, HIGHEST - start[1])
  return [now[0], Math.max(CEILING, now[1] + lowered)] as const
}

/** How far down the screen a text beside the figure is by now, in percent. */
const heightOnScreen = ({ screen, age }: Floater) => screen![1] - COLUMN_RISE * age / FLOAT_SECONDS

/** The numbers and words that rise where something is hit, healed or changed. */
export class CombatText {
  private readonly floaters: Floater[] = []
  private spread = 0

  constructor(private readonly layer: HTMLElement) {}

  /** Let `text` rise from the place `at` in the world; `tone` names its style and `color` overrides its colour. */
  float(text: string, tone: string, at: Vec3, color?: string) {
    this.add({ node: this.word(text, tone, color), at, drift: this.fan(), age: 0 })
  }

  /** Let `text` rise in front of the player, for what happens to the own character. */
  floatOnSelf(text: string, tone: string, color?: string) {
    const column = tone.startsWith('taken') ? TAKEN_AT : GAINED_AT
    this.add({ node: this.word(text, `${tone} own`, color), screen: [column, this.below(column)], drift: 0, age: 0 })
  }

  /** Move the texts; `project` gives the place of a point of the world on the screen in percent. */
  frame(dt: number, project: Project) {
    for (let index = this.floaters.length - 1; index >= 0; index--) {
      const floater = this.floaters[index]
      floater.age += dt
      const progress = floater.age / FLOAT_SECONDS
      if (progress >= 1) {
        floater.node.remove()
        this.floaters.splice(index, 1)
        continue
      }
      const { at, screen, node } = floater
      const place = at ? overHead(at, progress, project) : [screen![0], heightOnScreen(floater)] as const
      if (!place) {
        node.style.opacity = '0'
        continue
      }
      node.style.left = `${(place[0] + floater.drift * (FAN_START + (1 - FAN_START) * progress)).toFixed(2)}%`
      node.style.top = `${place[1].toFixed(2)}%`
      node.style.opacity = String(progress < .7 ? 1 : Math.max(0, (1 - progress) / .3))
    }
  }

  clear() {
    for (const { node } of this.floaters.splice(0)) node.remove()
  }

  /** The first free line of the `column` beside the figure: texts of one moment line up below each other. */
  private below(column: number) {
    const last = this.floaters.filter(({ screen }) => screen?.[0] === column).at(-1)
    const free = last ? Math.max(COLUMN_TOP, heightOnScreen(last) + LINE) : COLUMN_TOP
    return free > COLUMN_END ? COLUMN_TOP : free
  }

  /** The sideways drift of the next text: five lanes in turn, never next to the one before. */
  private fan() {
    this.spread = (this.spread + 2) % 5
    return (this.spread - 2) * FLOAT_DRIFT
  }

  private word(text: string, tone: string, color?: string) {
    const node = el('span', `combat-float ${tone}`, text)
    if (color) node.style.color = color
    return node
  }

  private add(floater: Floater) {
    if (this.floaters.length >= MOST_FLOATERS) this.floaters.shift()!.node.remove()
    floater.node.style.opacity = '0'
    this.layer.append(floater.node)
    this.floaters.push(floater)
  }
}
