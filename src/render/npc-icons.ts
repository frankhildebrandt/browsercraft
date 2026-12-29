import type { NpcIcon } from '../game/npcs/npc-roles'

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
  sack: context => {
    context.beginPath()
    context.moveTo(-5, -10)
    context.quadraticCurveTo(-15, 2, -11, 12)
    context.lineTo(11, 12)
    context.quadraticCurveTo(15, 2, 5, -10)
    context.moveTo(-7, -14)
    context.lineTo(7, -14)
    context.moveTo(-5, -10)
    context.lineTo(5, -10)
    context.stroke()
    context.beginPath()
    context.arc(0, 3, 4, 0, Math.PI * 2)
    context.stroke()
  },
  basket: context => {
    context.beginPath()
    context.moveTo(-14, -1)
    context.lineTo(14, -1)
    context.lineTo(10, 13)
    context.lineTo(-10, 13)
    context.closePath()
    context.moveTo(-10, -1)
    context.quadraticCurveTo(0, -18, 10, -1)
    context.moveTo(-12, 6)
    context.lineTo(12, 6)
    context.stroke()
    context.beginPath()
    context.arc(-4, -4, 3.5, 0, Math.PI * 2)
    context.arc(4, -4, 3.5, 0, Math.PI * 2)
    context.fill()
  },
  brick: context => {
    context.beginPath()
    context.rect(-14, -11, 28, 22)
    context.moveTo(-14, 0)
    context.lineTo(14, 0)
    context.moveTo(-2, -11)
    context.lineTo(-2, 0)
    context.moveTo(6, 0)
    context.lineTo(6, 11)
    context.moveTo(-8, 0)
    context.lineTo(-8, 11)
    context.stroke()
  },
  gem: context => {
    context.beginPath()
    context.moveTo(-14, -4)
    context.lineTo(-8, -12)
    context.lineTo(8, -12)
    context.lineTo(14, -4)
    context.lineTo(0, 14)
    context.closePath()
    context.moveTo(-14, -4)
    context.lineTo(14, -4)
    context.moveTo(-4, -12)
    context.lineTo(-6, -4)
    context.lineTo(0, 14)
    context.lineTo(6, -4)
    context.lineTo(4, -12)
    context.stroke()
  },
  pot: context => {
    context.beginPath()
    context.moveTo(-6, -13)
    context.lineTo(6, -13)
    context.moveTo(-4, -13)
    context.quadraticCurveTo(-4, -7, -10, -2)
    context.quadraticCurveTo(-16, 8, -7, 13)
    context.lineTo(7, 13)
    context.quadraticCurveTo(16, 8, 10, -2)
    context.quadraticCurveTo(4, -7, 4, -13)
    context.moveTo(-11, 3)
    context.lineTo(11, 3)
    context.stroke()
  },
  sprout: context => {
    context.beginPath()
    context.moveTo(0, 14)
    context.lineTo(0, -4)
    context.moveTo(0, -2)
    context.quadraticCurveTo(-14, -4, -12, -14)
    context.quadraticCurveTo(-2, -12, 0, -2)
    context.moveTo(0, 2)
    context.quadraticCurveTo(13, 0, 12, -9)
    context.quadraticCurveTo(3, -8, 0, 2)
    context.moveTo(-10, 14)
    context.lineTo(10, 14)
    context.stroke()
  },
  pine: context => {
    context.beginPath()
    context.moveTo(0, -15)
    context.lineTo(-8, -4)
    context.lineTo(-4, -4)
    context.lineTo(-12, 6)
    context.lineTo(12, 6)
    context.lineTo(4, -4)
    context.lineTo(8, -4)
    context.closePath()
    context.moveTo(0, 6)
    context.lineTo(0, 15)
    context.stroke()
  },
  pick: context => {
    context.beginPath()
    context.moveTo(-14, -6)
    context.quadraticCurveTo(0, -18, 14, -6)
    context.moveTo(0, -12)
    context.lineTo(0, 15)
    context.stroke()
  },
  lantern: context => {
    context.beginPath()
    context.arc(0, -13, 3, 0, Math.PI * 2)
    context.moveTo(-8, -9)
    context.lineTo(8, -9)
    context.moveTo(-7, -9)
    context.lineTo(-7, 9)
    context.lineTo(7, 9)
    context.lineTo(7, -9)
    context.moveTo(-10, 13)
    context.lineTo(10, 13)
    context.stroke()
    context.beginPath()
    context.ellipse(0, 1, 3, 5, 0, 0, Math.PI * 2)
    context.fill()
  },
  star: context => {
    context.beginPath()
    for (let point = 0; point < 10; point++) {
      const angle = -Math.PI / 2 + point * Math.PI / 5
      const radius = point % 2 ? 6 : 15
      context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
    }
    context.closePath()
    context.stroke()
  },
  wheel: context => {
    context.beginPath()
    context.arc(0, 0, 9, 0, Math.PI * 2)
    for (let spoke = 0; spoke < 8; spoke++) {
      const x = Math.cos(spoke * Math.PI / 4), y = Math.sin(spoke * Math.PI / 4)
      context.moveTo(x * 3, y * 3)
      context.lineTo(x * 15, y * 15)
    }
    context.stroke()
  },
  gear: context => {
    context.beginPath()
    for (let tooth = 0; tooth < 16; tooth++) {
      const angle = (tooth - .5) * Math.PI / 8
      const radius = tooth % 4 < 2 ? 14 : 10
      context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
    }
    context.closePath()
    context.moveTo(4, 0)
    context.arc(0, 0, 4, 0, Math.PI * 2)
    context.stroke()
  },
  key: context => {
    context.beginPath()
    context.arc(-8, 0, 6, 0, Math.PI * 2)
    context.moveTo(-2, 0)
    context.lineTo(15, 0)
    context.moveTo(9, 0)
    context.lineTo(9, 7)
    context.moveTo(14, 0)
    context.lineTo(14, 6)
    context.stroke()
  },
  bell: context => {
    context.beginPath()
    context.moveTo(-13, 9)
    context.quadraticCurveTo(-8, 5, -8, -3)
    context.quadraticCurveTo(-8, -12, 0, -12)
    context.quadraticCurveTo(8, -12, 8, -3)
    context.quadraticCurveTo(8, 5, 13, 9)
    context.closePath()
    context.moveTo(0, -12)
    context.lineTo(0, -15)
    context.stroke()
    context.beginPath()
    context.arc(0, 13, 2.5, 0, Math.PI * 2)
    context.fill()
  },
}

/** Draw the line icon of a role in `ink`, centred on the origin of `context` within a 40 × 40 box. */
export function drawNpcIcon(context: CanvasRenderingContext2D, icon: NpcIcon, ink: string) {
  context.strokeStyle = ink
  context.fillStyle = ink
  context.lineWidth = 3.2
  context.lineCap = context.lineJoin = 'round'
  icons[icon](context)
}

/** The role icon on a round parchment badge as an image URL, for the portrait in the trade panel. */
export function npcIconImage(icon: NpcIcon, size = 96) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  context.beginPath()
  context.arc(size / 2, size / 2, size / 2 - 3, 0, Math.PI * 2)
  context.fillStyle = '#f3e6c4'
  context.fill()
  context.strokeStyle = '#8a6a3e'
  context.lineWidth = 4
  context.stroke()
  context.translate(size / 2, size / 2)
  context.scale(size / 52, size / 52)
  drawNpcIcon(context, icon, '#3b2a1c')
  return canvas.toDataURL()
}
