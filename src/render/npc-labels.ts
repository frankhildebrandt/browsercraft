import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from 'three'
import type { NpcIcon } from '../game/npcs/npc-roles'

const PLATE_WIDTH = 384
const PLATE_HEIGHT = 112
const PLATE_SCALE = 1 / 280
const BUBBLE_WIDTH = 512
const BUBBLE_LINE = 34
const BUBBLE_PADDING = 22
const BUBBLE_TAIL = 18
const BUBBLE_SCALE = 1 / 210
const INK = '#3b2a1c'
const BUBBLE_FONT = '500 27px system-ui'
const ICON_SCALE = 1.25

type Draw = (context: CanvasRenderingContext2D) => void

/** Small line drawings for the role of an NPC, in a 40 × 40 box around the origin. */
const icons: Readonly<Record<NpcIcon, Draw>> = {
  anchor: context => {
    context.beginPath()
    context.arc(0, -13, 4, 0, Math.PI * 2)
    context.moveTo(0, -9)
    context.lineTo(0, 14)
    context.moveTo(-9, -3)
    context.lineTo(9, -3)
    context.moveTo(-13, 4)
    context.quadraticCurveTo(-11, 15, 0, 15)
    context.quadraticCurveTo(11, 15, 13, 4)
    context.stroke()
  },
  fish: context => {
    context.beginPath()
    context.ellipse(-3, 0, 11, 7, 0, 0, Math.PI * 2)
    context.moveTo(8, 0)
    context.lineTo(15, -7)
    context.lineTo(15, 7)
    context.closePath()
    context.stroke()
    context.fillRect(-9, -2, 3, 3)
  },
  house: context => {
    context.beginPath()
    context.moveTo(-13, -1)
    context.lineTo(0, -13)
    context.lineTo(13, -1)
    context.moveTo(-9, -4)
    context.lineTo(-9, 13)
    context.lineTo(9, 13)
    context.lineTo(9, -4)
    context.rect(-3, 4, 6, 9)
    context.stroke()
  },
  mug: context => {
    context.beginPath()
    context.rect(-10, -9, 14, 21)
    context.moveTo(4, -4)
    context.quadraticCurveTo(13, -4, 12, 3)
    context.quadraticCurveTo(12, 8, 4, 8)
    context.moveTo(-10, -9)
    context.quadraticCurveTo(-3, -16, 4, -9)
    context.stroke()
  },
  bread: context => {
    context.beginPath()
    context.ellipse(0, 2, 14, 9, 0, Math.PI, 0)
    context.lineTo(-14, 2)
    context.moveTo(-6, -4)
    context.lineTo(-3, 2)
    context.moveTo(1, -6)
    context.lineTo(4, 1)
    context.stroke()
  },
  wheat: context => {
    context.beginPath()
    context.moveTo(0, 15)
    context.lineTo(0, -14)
    for (const y of [-10, -3, 4]) {
      context.ellipse(-4, y, 3, 5, -.6, 0, Math.PI * 2)
      context.moveTo(7, y)
      context.ellipse(4, y, 3, 5, .6, 0, Math.PI * 2)
      context.moveTo(0, y + 6)
    }
    context.stroke()
  },
}

function canvasSprite(canvas: HTMLCanvasElement, scale: number) {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }))
  sprite.center.set(.5, 0)
  sprite.scale.set(canvas.width * scale, canvas.height * scale, 1)
  return sprite
}

/** Release the texture and material of a label sprite. */
export function disposeLabel(sprite: Sprite) {
  sprite.material.map?.dispose()
  sprite.material.dispose()
}

/** A warm parchment name tag with the role icon, the name and the job title, standing on its bottom edge. */
export function npcNameplate(name: string, title: string, icon: NpcIcon) {
  const canvas = document.createElement('canvas')
  canvas.width = PLATE_WIDTH
  canvas.height = PLATE_HEIGHT
  const context = canvas.getContext('2d')!
  context.font = '700 34px system-ui'
  const width = Math.min(PLATE_WIDTH - 8, Math.max(context.measureText(name).width, 150) + 112)
  const left = (PLATE_WIDTH - width) / 2
  context.beginPath()
  context.roundRect(left, 8, width, 96, 26)
  context.fillStyle = '#f3e6c4ee'
  context.fill()
  context.strokeStyle = '#8a6a3e'
  context.lineWidth = 3
  context.stroke()
  context.save()
  context.translate(left + 46, 56)
  context.scale(ICON_SCALE, ICON_SCALE)
  context.strokeStyle = INK
  context.fillStyle = INK
  context.lineWidth = 3.2
  context.lineCap = context.lineJoin = 'round'
  icons[icon](context)
  context.restore()
  context.fillStyle = INK
  context.textBaseline = 'middle'
  context.fillText(name, left + 88, 42, width - 104)
  context.font = '500 24px system-ui'
  context.fillStyle = '#6b5236'
  context.fillText(title, left + 88, 78, width - 104)
  return canvasSprite(canvas, PLATE_SCALE)
}

/** Break `text` into lines that fit `width` pixels with the context's current font. */
function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const line = lines.length ? `${lines[lines.length - 1]} ${word}` : word
    if (lines.length && context.measureText(line).width <= width) lines[lines.length - 1] = line
    else lines.push(word)
  }
  return lines
}

/** A white speech bubble with a tail pointing down at the speaker, standing on the tip of its tail. */
export function speechBubble(text: string) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  context.font = BUBBLE_FONT
  const lines = wrap(context, text, BUBBLE_WIDTH - BUBBLE_PADDING * 2)
  canvas.width = BUBBLE_WIDTH
  canvas.height = lines.length * BUBBLE_LINE + BUBBLE_PADDING * 2 + BUBBLE_TAIL + 4
  const bottom = canvas.height - BUBBLE_TAIL - 2
  context.beginPath()
  context.roundRect(2, 2, BUBBLE_WIDTH - 4, bottom - 2, 24)
  context.moveTo(BUBBLE_WIDTH / 2 - 16, bottom)
  context.lineTo(BUBBLE_WIDTH / 2, canvas.height - 2)
  context.lineTo(BUBBLE_WIDTH / 2 + 16, bottom)
  context.fillStyle = '#fffdf6f2'
  context.fill()
  context.strokeStyle = '#7d6a52'
  context.lineWidth = 3
  context.stroke()
  context.font = BUBBLE_FONT
  context.fillStyle = INK
  context.textAlign = 'center'
  context.textBaseline = 'top'
  lines.forEach((line, index) => context.fillText(line, BUBBLE_WIDTH / 2, BUBBLE_PADDING + index * BUBBLE_LINE))
  return canvasSprite(canvas, BUBBLE_SCALE)
}
