import { DataTexture, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, SRGBColorSpace } from 'three'

const WIDTH = 384, HEIGHT = 560
const ivory = 0xfff4db, vermilion = 0xe44532, steel = 0x3c5062, brass = 0xffb647

/** Four gasketed windows, with highlights drawn into the curved blue glass. */
function windowGlass(x: number, y: number, radius: number) {
  if (radius > 28) return steel
  if (radius > 24) return y > 0 ? 0xffda73 : brass
  if (radius > 21) return 0x10233a
  if (Math.hypot(x + 7, y - 10) < 5 || Math.abs(y - x - 6) < 2 && y > 0) return 0xe8ffff
  return y < -12 ? 0x80eaf7 : y < -5 ? 0x27b7de : y > 12 ? 0x0d315a : 0x14648b
}

/** Pixel coordinates are measured from the engine up, at forty texels per block. */
function paint(u: number, v: number) {
  const x = (u + 48) % 96 - 48, dx = Math.abs(x)
  const radius = Math.hypot(dx, v - 355)
  if (radius <= 30) return windowGlass(x, v - 355, radius)
  if (v >= 435) return v > 536 ? brass : vermilion
  if (v >= 419) return steel
  if (v >= 408) return brass
  if (v < 52) return u % 8 < 6 ? 0x1e2d3e : steel
  if (v < 66 || v >= 106 && v < 112) return steel
  if (v < 102) return (u + v) % 32 < 16 ? vermilion : ivory
  if (v >= 182 && v < 198 || v >= 204 && v < 209) return vermilion
  if (v >= 294 && v < 300) return steel
  if (dx < 16 && v >= 124 && v < 160) return v % 6 < 4 ? steel : 0x89969f
  const badge = Math.hypot(x, v - 252)
  if (badge < 30) {
    if (badge > 26) return brass
    if (dx + Math.abs(v - 252) * .68 < 13) return ivory
    return Math.abs(v - 252 - x * .45) < 3 ? 0x67deda : 0x164155
  }
  return ivory
}

function texture(data: Uint8Array) {
  const map = new DataTexture(data, WIDTH, HEIGHT)
  map.wrapS = RepeatWrapping
  map.magFilter = NearestFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

/** Recess the plating seams and raise the rivets and porthole rims without extra geometry. */
export function rocketPaint() {
  const pixels = new Uint8Array(WIDTH * HEIGHT * 4)
  const relief = new Float32Array(WIDTH * HEIGHT)
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    const radius = Math.hypot((x + 48) % 96 - 48, y - 355)
    const panel = (x + 16) % 32, row = y % 56
    const seam = radius > 30 && (row === 0 || panel === 0)
    const rivet = radius > 30 && (panel === 3 || panel === 29) && (row === 3 || row === 53)
    const rgb = paint(x, y)
    const light = seam ? .72 : rivet ? .54 : row === 1 ? 1.05 : 1
    const i = y * WIDTH + x
    for (let c = 0; c < 3; c++) pixels[i * 4 + c] = Math.min(255, ((rgb >> (16 - 8 * c)) & 255) * light)
    pixels[i * 4 + 3] = 255
    relief[i] = seam ? -.34 : rivet ? .5 : radius < 22 ? -.55 : radius < 29 ? .75 : 0
  }
  const normals = new Uint8Array(pixels.length)
  for (let i = 0; i < relief.length; i++) {
    const dx = (relief[i - 1] ?? 0) - (relief[i + 1] ?? 0)
    const dy = (relief[i - WIDTH] ?? 0) - (relief[i + WIDTH] ?? 0)
    const scale = 127 / Math.hypot(dx, dy, 1)
    normals.set([128 + dx * scale, 128 + dy * scale, 128 + scale, 255], i * 4)
  }
  const map = texture(pixels)
  map.colorSpace = SRGBColorSpace
  return { map, normalMap: texture(normals) }
}
