import { DataTexture, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping, RGBAFormat, Vector2 } from 'three'

/** Surface families of the character meshes; each gets its own tileable detail and normal map. */
export type Finish = 'matte' | 'metal' | 'skin' | 'hair' | 'leather' | 'cloth' | 'wood'

const SIZE = 128

type Field = (x: number, y: number) => number

function hash(x: number, y: number, seed: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2147483647)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Value noise with lattice cells across (and optionally down) the tile, wrapping seamlessly at the edges. */
export function tileNoise(cells: number, seed: number, rows = cells): Field {
  return (x, y) => {
    const fx = x / SIZE * cells, fy = y / SIZE * rows
    const ix = Math.floor(fx), iy = Math.floor(fy)
    const tx = fx - ix, ty = fy - iy
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty)
    const at = (i: number, j: number) => hash(((ix + i) % cells + cells) % cells, ((iy + j) % rows + rows) % rows, seed)
    const top = at(0, 0) + (at(1, 0) - at(0, 0)) * sx
    const bottom = at(0, 1) + (at(1, 1) - at(0, 1)) * sx
    return top + (bottom - top) * sy
  }
}

const octaves = (seed: number, ...cells: number[]): Field => {
  const layers = cells.map((count, index) => tileNoise(count, seed + index * 17))
  return blend(layers)
}

/** Streaks run along the tile's v axis, as in hair strands or brushed metal. */
const streaks = (seed: number, ...cells: number[]): Field =>
  blend(cells.map((count, index) => tileNoise(count, seed + index * 17, Math.max(1, count / 16))))

function blend(layers: Field[]): Field {
  const weights = layers.map((_, index) => .5 ** index)
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  return (x, y) => layers.reduce((sum, layer, index) => sum + layer(x, y) * weights[index], 0) / total
}

interface Recipe {
  /** Brightness multiplier and warm shift of the dye or skin color, both around zero. */
  tone(x: number, y: number): [light: number, warm: number]
  height: Field
  normalScale: number
  roughness: number
  metalness?: number
  /** Texture repeats per model unit (roughly per meter). */
  density: number
}

const skinMottle = octaves(3, 4, 8)
const skinPores = tileNoise(64, 7)
const skinLines = octaves(11, 16, 32)
const strands = streaks(19, 32, 64)
const hairClumps = tileNoise(6, 23)
const clothSlub = octaves(31, 8, 16)
const leatherGrain = octaves(41, 12, 24)
const leatherCells = tileNoise(20, 47)
const brushed = streaks(53, 64)
const grain = streaks(61, 16, 48)
const knots = tileNoise(5, 67)
const metalDents = octaves(59, 6, 12)

function weave(x: number, y: number) {
  const threads = 32, step = SIZE / threads
  const column = Math.floor(x / step), row = Math.floor(y / step)
  const over = (column + row) % 4 < 2
  const u = (x % step) / step, v = (y % step) / step
  const ridge = over ? Math.sin(v * Math.PI) : Math.sin(u * Math.PI)
  return .35 + ridge * .65
}

const recipes: Record<Finish, Recipe> = {
  skin: {
    tone: (x, y) => [(skinMottle(x, y) - .5) * .08 - Math.max(0, .8 - skinPores(x, y)) * .08, (skinMottle(y, x) - .5) * .1],
    height: (x, y) => .3 * skinLines(x, y) - Math.max(0, .76 - skinPores(x, y)) * .8,
    normalScale: .07, roughness: .6, density: 4,
  },
  hair: {
    tone: (x, y) => [(strands(x, y) - .5) * .46 + (hairClumps(x, y) - .5) * .16, 0],
    height: (x, y) => strands(x, y) + hairClumps(x, y) * .4,
    normalScale: .9, roughness: .5, density: 9,
  },
  matte: {
    tone: (x, y) => [(skinMottle(x, y) - .5) * .06, 0],
    height: skinLines,
    normalScale: .12, roughness: .82, density: 6,
  },
  cloth: {
    tone: (x, y) => [(weave(x, y) - .7) * .18 + (clothSlub(x, y) - .5) * .12, 0],
    height: (x, y) => weave(x, y) * .7 + clothSlub(x, y) * .3,
    normalScale: .45, roughness: .9, density: 14,
  },
  leather: {
    tone: (x, y) => [(leatherGrain(x, y) - .5) * .2 - Math.max(0, .3 - leatherCells(x, y)) * .3, 0],
    height: (x, y) => leatherGrain(x, y) * .6 + Math.min(.4, leatherCells(x, y)),
    normalScale: .5, roughness: .7, density: 8,
  },
  wood: {
    tone: (x, y) => [(grain(x, y) - .5) * .34 - Math.max(0, knots(x, y) - .8) * .5, 0],
    height: (x, y) => grain(x, y) + Math.max(0, knots(x, y) - .8) * 1.5,
    normalScale: .55, roughness: .84, density: 9,
  },
  metal: {
    tone: (x, y) => [(brushed(x, y) - .5) * .16 + (metalDents(x, y) - .5) * .1, 0],
    height: (x, y) => brushed(x, y) * .3 + metalDents(x, y) * .7,
    normalScale: .3, roughness: .4, metalness: .34, density: 6,
  },
}

function texture(pixels: Uint8Array, density: number) {
  const map = new DataTexture(pixels, SIZE, SIZE, RGBAFormat)
  map.wrapS = map.wrapT = RepeatWrapping
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.repeat.set(density, density)
  map.needsUpdate = true
  return map
}

/** Bake the multiplier map and the tangent-space normal map of one surface family. */
export function bakeSurface(finish: Finish) {
  const { tone, height, density } = recipes[finish]
  const color = new Uint8Array(SIZE * SIZE * 4), normal = new Uint8Array(SIZE * SIZE * 4)
  const heights = new Float32Array(SIZE * SIZE)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) heights[y * SIZE + x] = height(x, y)
  const at = (x: number, y: number) => heights[((y + SIZE) % SIZE) * SIZE + (x + SIZE) % SIZE]
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4
    const [light, warm] = tone(x, y)
    // The map multiplies the vertex color, so it stays close to white with a slightly darker average.
    const base = Math.min(1, .93 + light)
    color.set([base * (1 + warm * .5), base, base * (1 - warm * .6), 1].map(value => Math.round(Math.min(1, Math.max(0, value)) * 255)), i)
    const dx = at(x + 1, y) - at(x - 1, y), dy = at(x, y + 1) - at(x, y - 1)
    const length = Math.hypot(dx, dy, 1)
    normal.set([-dx / length, -dy / length, 1 / length].map(value => Math.round((value * .5 + .5) * 255)).concat(255), i)
  }
  return { map: texture(color, density), normalMap: texture(normal, density) }
}

/** Shared vertex-colored material for one surface family, with its detail maps baked on first use. */
export function surfaceMaterial(finish: Finish) {
  const { normalScale, roughness, metalness = 0 } = recipes[finish]
  const { map, normalMap } = bakeSurface(finish)
  const material = new MeshStandardMaterial({ vertexColors: true, roughness, metalness, map, normalMap,
    normalScale: new Vector2(normalScale, normalScale) })
  material.name = `Figur ${finish}`
  return material
}
