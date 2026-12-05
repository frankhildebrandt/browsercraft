import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from 'three'
import type { MobTemper } from '../../game/combat/bestiary'

const PLATE_WIDTH = 384
const PLATE_HEIGHT = 96
const PLATE_SCALE = 1 / 300
/** Width and height of a health bar in blocks, before the size of its mob scales it. */
const BAR_WIDTH = .95
const BAR_HEIGHT = .085

/** Colours that tell at a glance whether a mob attacks on sight, fights back or runs. */
export const temperColors: Readonly<Record<MobTemper, { readonly text: string; readonly bar: number }>> = {
  hostile: { text: '#ff8d78', bar: 0xd9503c },
  neutral: { text: '#f3d27a', bar: 0xd8a83c },
  passive: { text: '#a9dd92', bar: 0x74b85a },
}

/**
 * A dark name tag with the name of a mob and its level, edged in the colour of its temper; elites and bosses get a
 * second, brighter edge. It stands on its bottom edge.
 */
export function mobNameplate(name: string, level: number, rank: string, temper: MobTemper) {
  const canvas = document.createElement('canvas')
  canvas.width = PLATE_WIDTH
  canvas.height = PLATE_HEIGHT
  const context = canvas.getContext('2d')!
  const { text } = temperColors[temper]
  context.font = '700 30px system-ui'
  const detail = `Stufe ${level}${rank ? ` · ${rank}` : ''}`
  const width = Math.min(PLATE_WIDTH - 8, Math.max(context.measureText(name).width, 150) + 48)
  const left = (PLATE_WIDTH - width) / 2
  context.beginPath()
  context.roundRect(left, 6, width, 84, 18)
  context.fillStyle = '#141a18d0'
  context.fill()
  context.strokeStyle = text
  context.lineWidth = 3
  context.stroke()
  if (rank) {
    context.beginPath()
    context.roundRect(left + 6, 12, width - 12, 72, 13)
    context.strokeStyle = rank === 'Boss' ? '#ffd870' : '#d7dde4'
    context.lineWidth = 2
    context.stroke()
  }
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = '#fbf6e6'
  context.fillText(name, PLATE_WIDTH / 2, 36, width - 28)
  context.font = '600 21px system-ui'
  context.fillStyle = text
  context.fillText(detail, PLATE_WIDTH / 2, 68, width - 28)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, alphaTest: .01, depthWrite: false, toneMapped: false }))
  sprite.center.set(.5, 0)
  sprite.scale.set(PLATE_WIDTH * PLATE_SCALE, PLATE_HEIGHT * PLATE_SCALE, 1)
  sprite.renderOrder = 4
  return sprite
}

/** Height of a name tag in blocks at scale 1. */
export const PLATE_RISE = PLATE_HEIGHT * PLATE_SCALE

/** A health bar of two plain sprites: a dark back and a fill that shrinks towards its left end. */
export function mobHealthBar(temper: MobTemper) {
  const back = new Sprite(new SpriteMaterial({ color: 0x151110, transparent: true, opacity: .82, depthWrite: false, toneMapped: false }))
  const fill = new Sprite(new SpriteMaterial({ color: temperColors[temper].bar, transparent: true, depthWrite: false, toneMapped: false }))
  back.renderOrder = 4
  fill.renderOrder = 5
  let size = 1
  const bar = {
    back, fill,
    /** Scale the bar with the size of its mob. */
    resize(scale: number) {
      size = scale
      back.scale.set(BAR_WIDTH * scale + .03, BAR_HEIGHT * scale + .03, 1)
    },
    /** Show `share` of the bar as filled, from 0 to 1. */
    set(share: number) {
      const filled = Math.min(1, Math.max(0, share))
      fill.visible = back.visible && filled > 0
      if (filled <= 0) return
      // The fill keeps its left end on the left end of the back, whatever its length.
      fill.center.set(.5 / filled, .5)
      fill.scale.set(BAR_WIDTH * size * filled, BAR_HEIGHT * size, 1)
    },
    dispose() {
      back.material.dispose()
      fill.material.dispose()
    },
  }
  bar.resize(1)
  return bar
}

export type MobHealthBar = ReturnType<typeof mobHealthBar>
