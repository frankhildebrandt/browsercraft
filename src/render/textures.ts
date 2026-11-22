import { Block, Item } from '../world/blocks'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, Tile, faceTile } from '../world/tiles'
import { makeSurfaces } from './materials'
import { pixel } from './materials/surface'
import type { Surface } from './materials/surface'
import { toolAsset } from './tool-assets'

function canvas(width: number, height = width) {
  const image = document.createElement('canvas')
  image.width = width
  image.height = height
  return image
}

function channelAtlas() {
  const image = canvas(ATLAS_SIZE)
  const context = image.getContext('2d')!
  return { image, context, buffer: context.createImageData(ATLAS_SIZE, ATLAS_SIZE) }
}

function reliefNormal(surface: Surface, tile: number, x: number, y: number): [number, number, number, number] {
  const scale = tile === Tile.Bark ? 2.8 : tile === Tile.Sand ? .9 : 1.9
  const height = surface.heights
  const dx = (height[pixel(x - 1, y)] - height[pixel(x + 1, y)]) * scale
  const dy = (height[pixel(x, y + 1)] - height[pixel(x, y - 1)]) * scale
  const length = Math.hypot(dx, dy, 1)
  return [127.5 * (1 + dx / length), 127.5 * (1 + dy / length), 127.5 * (1 + 1 / length), 255]
}

export function makeAtlas() {
  const color = channelAtlas()
  const normal = channelAtlas()
  const roughness = channelAtlas()
  const light = channelAtlas()
  for (const [id, surface] of Object.entries(makeSurfaces())) {
    const tile = Number(id)
    const left = tile % ATLAS_TILES * TILE_STRIDE
    const top = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE
    for (let py = 0; py < TILE_STRIDE; py++) {
      for (let px = 0; px < TILE_STRIDE; px++) {
        const x = px - TILE_GUTTER
        const y = py - TILE_GUTTER
        const source = pixel(x, y)
        const index = 4 * (left + px + (top + py) * ATLAS_SIZE)
        const offset = source * 4
        color.buffer.data.set(surface.colors.subarray(offset, offset + 4), index)
        normal.buffer.data.set(reliefNormal(surface, tile, x, y), index)
        const matte = surface.roughness[source]
        const glow = surface.emission[source]
        roughness.buffer.data.set([matte, matte, matte, 255], index)
        light.buffer.data.set([glow, glow * .78, glow * .43, 255], index)
      }
    }
  }
  for (const channel of [color, normal, roughness, light]) channel.context.putImageData(channel.buffer, 0, 0)
  return { image: color.image, normal: normal.image, roughness: roughness.image, light: light.image }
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

function resourceIcon(context: CanvasRenderingContext2D, id: number) {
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
  for (let y = 5; y < 14; y++) pixel(18 - y, y, 2, 1, '#ce965d')
  for (let y = 6; y < 14; y++) pixel(19 - y, y, 1, 1, '#8e533d')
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
    if (id === Block.Campfire) campfireIcon(context)
    else if (id >= 32) resourceIcon(context, id)
    else {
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
      draw(faceTile(id, 0), [17, 9, 0, 20, 7, 14], .23)
      draw(faceTile(id, 0), [17, -9, 0, 20, 24, 23], .06)
      draw(faceTile(id, 1), [17, -9, 17, 9, 7, 14], 0)
    }
    const url = image.toDataURL()
    icons.set(id, url)
    return url
  }
}

function campfireIcon(context: CanvasRenderingContext2D) {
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
  context.strokeStyle = '#a97148'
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
