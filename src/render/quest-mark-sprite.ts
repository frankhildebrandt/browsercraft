import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from 'three'
import type { QuestMark } from '../game/quests/quest-marks'

const WIDTH = 96
const HEIGHT = 144
/** World height of a mark in blocks. */
const SIZE = .62

const looks: Readonly<Record<QuestMark, { glyph: string; fill: string; rim: string }>> = {
  available: { glyph: '!', fill: '#ffd23a', rim: '#5a3d00' },
  ready: { glyph: '?', fill: '#ffd23a', rim: '#5a3d00' },
  active: { glyph: '?', fill: '#c9c3b6', rim: '#38332c' },
}

const materials = new Map<QuestMark, SpriteMaterial>()

/** The shared material of a mark: a bold glyph with a dark rim, readable against sky and foliage alike. */
function material(mark: QuestMark) {
  let shared = materials.get(mark)
  if (shared) return shared
  const { glyph, fill, rim } = looks[mark]
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')!
  context.font = '900 124px Georgia, serif'
  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  context.lineJoin = 'round'
  context.lineWidth = 14
  context.strokeStyle = rim
  context.strokeText(glyph, WIDTH / 2, HEIGHT - 16)
  context.fillStyle = fill
  context.fillText(glyph, WIDTH / 2, HEIGHT - 16)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  shared = new SpriteMaterial({ map: texture, transparent: true, alphaTest: 0.01, depthWrite: true, toneMapped: false })
  materials.set(mark, shared)
  return shared
}

/** A quest mark standing on its bottom edge; its material is shared, so removing the sprite needs no disposal. */
export function questMarkSprite(mark: QuestMark) {
  const sprite = new Sprite(material(mark))
  sprite.center.set(.5, 0)
  sprite.scale.set(SIZE * WIDTH / HEIGHT, SIZE, 1)
  sprite.userData.mark = mark
  return sprite
}
