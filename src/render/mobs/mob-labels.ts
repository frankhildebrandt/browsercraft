import { Group, Sprite, SpriteMaterial } from 'three'
import { canvasSprite } from 'slop3.js/three/canvas-sprite'
import type { MobTemper } from '../../game/combat/bestiary'

const PLATE_WIDTH = 420
const PLATE_HEIGHT = 46
const PLATE_SCALE = 1 / 230
const INK = '#120d0b'
/** Seconds the part of a bar that was just lost stays before it follows, and how fast it does. */
const LOST_WAITS = .3
const LOST_RATE = 7

/** Colours that tell at a glance whether a mob attacks on sight, fights back or runs. */
export const temperColors: Readonly<Record<MobTemper, { readonly text: string; readonly bar: number }>> = {
  hostile: { text: '#ff8d78', bar: 0xd9503c },
  neutral: { text: '#f3d27a', bar: 0xd8a83c },
  passive: { text: '#a9dd92', bar: 0x74b85a },
}

interface Part { readonly text: string; readonly color: string; readonly font: string }

/** Outlined words side by side without a ground, so they hide nothing of the fight; they stand on their bottom edge. */
function words(parts: readonly Part[]) {
  const canvas = document.createElement('canvas')
  canvas.width = PLATE_WIDTH
  canvas.height = PLATE_HEIGHT
  const context = canvas.getContext('2d')!
  const widths = parts.map(({ text, font }) => { context.font = font; return context.measureText(text).width })
  const full = widths.reduce((sum, width) => sum + width, 0), squeeze = Math.min(1, (PLATE_WIDTH - 12) / full)
  context.translate((PLATE_WIDTH - full * squeeze) / 2, PLATE_HEIGHT / 2)
  context.scale(squeeze, 1)
  context.textBaseline = 'middle'
  context.lineJoin = 'round'
  context.lineWidth = 7
  context.strokeStyle = INK
  let left = 0
  parts.forEach(({ text, color, font }, index) => {
    context.font = font
    context.strokeText(text, left, 0)
    context.fillStyle = color
    context.fillText(text, left, 0)
    left += widths[index]
  })
  const sprite = canvasSprite(canvas, PLATE_SCALE, false)
  sprite.renderOrder = 6
  sprite.userData.width = (full * squeeze + 12) * PLATE_SCALE
  return sprite
}

const ranks: Readonly<Record<string, string>> = { Elite: '#dfe5ee', Boss: '#ffcf4d' }

/** The name of a mob in the colour of its temper behind its level; elites and bosses wear a star in silver or gold, the `prey` of a quest a golden target. */
export function mobNameplate(name: string, level: number, rank: string, temper: MobTemper, prey = false) {
  return words([
    ...(prey ? [{ text: '◎ ', color: '#ffd34a', font: '800 33px system-ui' }] : []),
    ...(rank ? [{ text: '★ ', color: ranks[rank], font: '700 27px system-ui' }] : []),
    { text: `${level}  `, color: '#fff2c9', font: '750 25px system-ui' },
    { text: name, color: temperColors[temper].text, font: '750 31px system-ui' },
  ])
}

/** The name of the spell a mob is casting, for the bar below its health. */
export const castLabel = (name: string) => words([{ text: name, color: '#fff7e0', font: '700 25px system-ui' }])

/** The sign over a mob that has just noticed its foe. */
export const alertSign = () => words([{ text: '!', color: '#ff4a36', font: '900 46px system-ui' }])

/** Height of a name tag in blocks at scale 1. */
export const PLATE_RISE = PLATE_HEIGHT * PLATE_SCALE

const plain = (color: number, order: number, opacity = 1) => {
  const sprite = new Sprite(new SpriteMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false }))
  sprite.renderOrder = order
  return sprite
}

/** A bar of plain sprites over a mob: a dark back, a fill that shrinks towards its left end and the part just lost behind it. */
export class LabelBar {
  readonly object = new Group()
  private readonly back = plain(0x120d0b, 4, .85)
  private readonly lost = plain(0xffe7b0, 5)
  private readonly level = plain(0xffffff, 6)
  private share = -1
  private trail = 0
  private waits = 0

  constructor(private readonly width: number, private readonly height: number, color: number) {
    this.back.scale.set(width + .04, height + .04, 1)
    this.level.material.color.set(color)
    this.object.add(this.back, this.lost, this.level)
  }

  set color(color: number) { this.level.material.color.set(color) }

  /** Show `share` of the bar as filled, from 0 to 1, `dt` seconds after the last time. */
  set(share: number, dt: number) {
    const filled = Math.min(1, Math.max(0, share))
    if (this.share < 0 || filled > this.trail) this.trail = filled
    if (filled < this.share) this.waits = LOST_WAITS
    this.share = filled
    this.waits -= dt
    if (this.waits <= 0) this.trail += (filled - this.trail) * Math.min(1, dt * LOST_RATE)
    this.stretch(this.level, filled)
    this.stretch(this.lost, this.trail)
  }

  dispose() { for (const { material } of [this.back, this.lost, this.level]) material.dispose() }

  /** Let `sprite` fill `share` of the bar from its left end, whatever its length. */
  private stretch(sprite: Sprite, share: number) {
    sprite.visible = share > .002
    if (!sprite.visible) return
    sprite.center.set(.5 / share, .5)
    sprite.scale.set(this.width * share, this.height, 1)
  }
}
