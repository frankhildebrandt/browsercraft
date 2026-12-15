import { Block, Item } from '../world/block-ids'
import { blocks } from '../blocks/catalog'
import { ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, TreeTile, faceTile, forageTile } from '../world/tiles'
import { doorStates } from '../world/construction'
import { architectureStates } from '../world/architecture-blocks'
import { foodByItem } from '../world/foods'
import { saplings } from '../world/tree-seeds'
import { minerals } from '../world/geology-materials'
import { toolAsset } from './tool-assets'
import { metalIcon } from './metal-icons'
import { expeditionIcon } from './expedition-icons'
import { architectureIcon, glazingIcon } from './architecture-icons'
import { decorationIcon } from './decoration-icon'
import { woodBase, woodVariantOf } from '../world/wood-species'

function canvas(width: number, height = width) {
  const image = document.createElement('canvas')
  image.width = width
  image.height = height
  return image
}

/** Stop downsampling while each tile still has a full texel of its own padding. */
export function atlasMipmaps(base: HTMLCanvasElement) {
  const layers = [base]
  for (let scale = 2; scale <= TILE_GUTTER; scale *= 2) {
    const image = canvas(base.width / scale, base.height / scale)
    const context = image.getContext('2d')!
    context.imageSmoothingQuality = 'low'
    context.drawImage(layers[layers.length - 1], 0, 0, image.width, image.height)
    layers.push(image)
  }
  return layers
}

function resourceIcon(context: CanvasRenderingContext2D, id: number, color = '#ce965d') {
  const pixel = (x: number, y: number, w: number, h: number, color: string) => {
    context.fillStyle = color
    context.fillRect(x * 3, y * 3, w * 3, h * 3)
  }
  if (id === Item.Crystal) {
    pixel(6, 4, 4, 8, '#55b7a9')
    pixel(7, 2, 2, 12, '#8ef5cb')
    pixel(7, 4, 1, 6, '#e4ffdc')
    pixel(5, 6, 1, 4, '#4f8e89')
    pixel(10, 6, 1, 4, '#4f8e89')
    return
  }
  for (let y = 5; y < 14; y++) pixel(18 - y, y, 2, 1, color)
  for (let y = 6; y < 14; y++) pixel(19 - y, y, 1, 1, '#8e533d')
}

function gemIcon(context: CanvasRenderingContext2D, color: string) {
  const faces = [
    [[7, 18], [15, 9], [33, 9], [41, 18], [24, 41]],
    [[15, 9], [33, 9], [29, 18], [19, 18]],
    [[7, 18], [19, 18], [24, 41]],
    [[29, 18], [41, 18], [24, 41]],
  ]
  for (const [index, points] of faces.entries()) {
    context.beginPath()
    context.moveTo(...points[0] as [number, number])
    for (const [x, y] of points.slice(1)) context.lineTo(x, y)
    context.closePath()
    context.fillStyle = index === 0 ? color : ['','#ffffff99','#00000035','#00000060'][index]
    context.fill()
  }
}

export function makeIcons(atlas: HTMLCanvasElement) {
  const icons = new Map<number, string>()
  return (id: number) => {
    const asset = toolAsset(id, 'png')
    if (asset) return asset
    const previous = icons.get(id)
    if (previous) return previous
    const image = canvas(48)
    const context = image.getContext('2d')!
    const food = foodByItem.get(id)
    const gem = minerals.find(material => material.drop?.[0] === id)
    const door = doorStates[id]
    const architecture = architectureStates.get(id)?.block
    const base = woodBase(id)
    const wood = woodVariantOf(id)
    if (base === Block.Campfire) campfireIcon(context, wood?.color)
    else if (base === Block.Torch) torchIcon(context, wood?.color)
    else if (base === Item.Rod || id === Item.Crystal) resourceIcon(context, id, wood?.color)
    else if (id === Item.Glass) glazingIcon(context)
    else if (architecture) architectureIcon(context, architecture)
    else if (gem) gemIcon(context, gem.color)
    else if (door) {
      context.fillStyle = '#422f27'
      context.fillRect(12, 3, 25, 43)
      for (const upper of [true, false]) {
        const tile = faceTile(door.kind.stateId(0, false, upper), 0)
        const x = tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER
        const y = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER
        context.drawImage(atlas, x, y, TILE_RESOLUTION, TILE_RESOLUTION, 12, upper ? 3 : 24, 22, 21)
      }
    } else if (food || saplings.has(id)) {
      const prepared = food && 'iconBlock' in food ? food : undefined
      const tile = food ? forageTile('iconBlock' in food ? food.iconBlock : food.block) : TreeTile.Seed
      const x = tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER
      const y = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER
      context.imageSmoothingEnabled = false
      context.drawImage(atlas, x, y, TILE_RESOLUTION, TILE_RESOLUTION, 2, 0, 44, 46)
      if (prepared) {
        context.globalCompositeOperation = 'source-atop'
        context.globalAlpha = .55
        context.fillStyle = prepared.color
        context.fillRect(0, 0, 48, 48)
        context.globalAlpha = 1
        context.globalCompositeOperation = 'source-over'
      }
    } else if (!expeditionIcon(context, id) && !metalIcon(context, id)) {
      const draw = (tile: number, transform: [number, number, number, number, number, number], shade: number) => {
        const x = tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER
        const y = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER
        context.setTransform(...transform)
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        context.drawImage(atlas, x, y, TILE_RESOLUTION, TILE_RESOLUTION, 0, 0, 1, 1)
        if (shade) {
          context.fillStyle = `rgba(17,30,34,${shade})`
          context.fillRect(0, 0, 1, 1)
        }
      }
      const parts = blocks[id]?.parts
      if (parts && parts.length > 1) decorationIcon(id, parts, draw)
      else {
        const box = blocks[id]?.box
        const height = Math.max(3, (box?.[1][1] ?? 1) * 20)
        const top = 14 + (20 - height) * .45
        draw(faceTile(id, 0), [17, 9, 0, height, 7, top], .23)
        draw(faceTile(id, 0), [17, -9, 0, height, 24, top + 9], .06)
        draw(faceTile(id, 1), [17, -9, 17, 9, 7, top], 0)
      }
    }
    const url = image.toDataURL()
    icons.set(id, url)
    return url
  }
}

function torchIcon(context: CanvasRenderingContext2D, color = '#ba7e48') {
  context.translate(24, 27)
  context.rotate(.42)
  const fill = (x: number, y: number, width: number, height: number, color: string) => {
    context.fillStyle = color
    context.fillRect(x, y, width, height)
  }
  fill(-4, -8, 8, 23, '#704626')
  fill(-3, -7, 4, 20, color)
  fill(-6, -14, 12, 9, '#423333')
  fill(-5, -21, 10, 10, '#e36728')
  fill(-3, -27, 7, 14, '#ffa137')
  fill(-2, -21, 5, 9, '#ffe39a')
}

function campfireIcon(context: CanvasRenderingContext2D, color = '#a97148') {
  context.lineCap = 'round'
  context.lineWidth = 6
  for (let index = 0; index < 8; index++) {
    const angle = index * Math.PI / 4
    context.beginPath()
    context.ellipse(24 + Math.cos(angle) * 15, 33 + Math.sin(angle) * 7, 4.5, 4, angle, 0, Math.PI * 2)
    context.fillStyle = index < 4 ? '#8e9186' : '#bcb7a5'
    context.fill()
  }
  context.beginPath()
  context.strokeStyle = color
  context.moveTo(15, 26)
  context.lineTo(31, 35)
  context.moveTo(18, 34)
  context.lineTo(32, 26)
  context.stroke()
  context.beginPath()
  context.moveTo(24, 30)
  context.bezierCurveTo(10, 31, 16, 15, 21, 16)
  context.bezierCurveTo(20, 11, 25, 8, 25, 4)
  context.bezierCurveTo(35, 15, 37, 30, 24, 30)
  context.fillStyle = '#ff9e47'
  context.fill()
  context.beginPath()
  context.moveTo(24, 27)
  context.quadraticCurveTo(17, 26, 25, 16)
  context.quadraticCurveTo(31, 27, 24, 27)
  context.fillStyle = '#ffeb8c'
  context.fill()
}
