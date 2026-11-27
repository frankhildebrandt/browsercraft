import type { ArchitectureBlock } from '../world/architecture-blocks'

export function glazingIcon(ctx: CanvasRenderingContext2D, tint = '#b9dfed') {
  ctx.fillStyle = tint
  ctx.globalAlpha = .78
  ctx.fillRect(7, 7, 34, 34)
  ctx.globalAlpha = 1
  ctx.strokeStyle = '#effbff'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(10, 32)
  ctx.lineTo(31, 11)
  ctx.moveTo(18, 34)
  ctx.lineTo(34, 18)
  ctx.stroke()
}

function polygon(ctx: CanvasRenderingContext2D, points: [number, number][]) {
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  ctx.closePath()
  ctx.fill()
}

function roofIcon(ctx: CanvasRenderingContext2D) {
  polygon(ctx, [[4, 34], [27, 16], [44, 15], [44, 28], [24, 42]])
  ctx.fillStyle = '#ffffff44'
  polygon(ctx, [[4, 34], [24, 42], [44, 15], [27, 16]])
  ctx.fillStyle = '#372c2548'
  polygon(ctx, [[24, 42], [44, 15], [44, 28]])
}

function quarterIcon(ctx: CanvasRenderingContext2D) {
  polygon(ctx, [[4, 30], [24, 22], [44, 30], [44, 36], [24, 44], [4, 36]])
  ctx.fillStyle = '#ffffff44'
  polygon(ctx, [[4, 30], [24, 22], [44, 30], [24, 38]])
}

function slabIcon(ctx: CanvasRenderingContext2D) {
  polygon(ctx, [[4, 23], [24, 12], [44, 23], [44, 32], [24, 43], [4, 32]])
  ctx.fillStyle = '#ffffff44'
  polygon(ctx, [[4, 23], [24, 12], [44, 23], [24, 34]])
  ctx.fillStyle = '#372c2548'
  polygon(ctx, [[24, 34], [44, 23], [44, 32], [24, 43]])
}

export function architectureIcon(ctx: CanvasRenderingContext2D, block: ArchitectureBlock) {
  ctx.fillStyle = block.color
  if (block.form === 'window') {
    glazingIcon(ctx, '#' + block.tint!.toString(16).padStart(6, '0'))
    ctx.strokeStyle = ctx.fillStyle = block.color
    ctx.lineWidth = 5
    ctx.strokeRect(8, 8, 32, 32)
    ctx.fillRect(22, 9, 4, 30)
    ctx.fillRect(9, 22, 30, 4)
  } else if (block.form === 'ladder') {
    ctx.fillRect(10, 5, 5, 38)
    ctx.fillRect(33, 5, 5, 38)
    for (const y of [9, 18, 27, 36]) ctx.fillRect(15, y, 18, 4)
  } else if (block.form === 'gate') {
    ctx.fillRect(5, 7, 5, 34)
    ctx.fillRect(38, 7, 5, 34)
    ctx.fillRect(10, 13, 28, 5)
    ctx.fillRect(10, 28, 28, 5)
    ctx.fillRect(22, 17, 4, 13)
    ctx.fillStyle = '#e4ba7c'
    ctx.fillRect(21, 19, 6, 4)
  } else if (block.form === 'fence') {
    ctx.fillRect(4, 15, 40, 6)
    ctx.fillRect(4, 27, 40, 6)
    ctx.fillRect(18, 6, 12, 36)
    ctx.fillStyle = '#ffffff35'
    ctx.fillRect(20, 7, 3, 32)
  } else if (block.form === 'roof') {
    roofIcon(ctx)
  } else if (block.form === 'slab') {
    slabIcon(ctx)
  } else if (block.form === 'quarter') {
    quarterIcon(ctx)
  } else {
    ctx.beginPath()
    ctx.moveTo(5, 39)
    ctx.lineTo(5, 29)
    ctx.lineTo(19, 29)
    ctx.lineTo(19, 18)
    ctx.lineTo(32, 9)
    ctx.lineTo(43, 14)
    ctx.lineTo(43, 31)
    ctx.lineTo(30, 42)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#ffffff44'
    ctx.beginPath()
    ctx.moveTo(19, 18)
    ctx.lineTo(32, 9)
    ctx.lineTo(43, 14)
    ctx.lineTo(30, 22)
    ctx.fill()
  }
}
