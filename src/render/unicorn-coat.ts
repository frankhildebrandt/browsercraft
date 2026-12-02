import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, SRGBColorSpace, Vector2 } from 'three'
import type { UnicornVariant } from '../world/unicorn-habitats'
import { hairSheen } from './characters/hair-sheen'

export const unicornColors = {
  alpine:    { coat: 0x879aab, marking: 0xf1f1db, mane: 0x476879, lock: 0xc3e7df, horn: 0xc4e8ec, hoof: 0x394857, gem: 0x58bcb7 },
  steppe:    { coat: 0xcf994f, marking: 0x62422c, mane: 0x40312c, lock: 0xad6a36, horn: 0xe7a760, hoof: 0x49392f, gem: 0x36b7b0 },
  grassland: { coat: 0xa45536, marking: 0xffe6bf, mane: 0x663c35, lock: 0xd8a25f, horn: 0xf2d597, hoof: 0x524039, gem: 0xedb246 },
  woodland:  { coat: 0x635342, marking: 0xb5c785, mane: 0x3e4e41, lock: 0x8e9b64, horn: 0x86b9a2, hoof: 0x3d3933, gem: 0xb67345 },
  summit:    { coat: 0x504851, marking: 0xe7b56d, mane: 0x794b3c, lock: 0xc4814e, horn: 0x89747b, hoof: 0x343238, gem: 0xffc475 },
  snow:      { coat: 0xf3ecd9, marking: 0x8caecd, mane: 0xcac9dd, lock: 0xfaf1e0, horn: 0xb3cfde, hoof: 0x697388, gem: 0x446daf },
}

export type CoatTile = 'barrel' | 'fur' | 'mane' | 'horn' | 'plain'
const size = 256, tile = size / 2, tau = 2 * Math.PI
const snowStars = [[.25, .52, .11], [.50, .65, .072], [.70, .47, .085]] as const
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }

// Each tube unwraps tip-to-root or rump-to-shoulder, with its seam on the underside.
export function coatUv(surface: CoatTile, u: number, v: number): [number, number] {
  if (surface === 'plain') return [.99, .99]
  const x = surface === 'mane' || surface === 'horn' ? tile : 0
  const y = surface === 'fur' || surface === 'horn' ? tile : 0
  return [(x + 1.5 + u * (tile - 3)) / size, (y + 1.5 + v * (tile - 3)) / size]
}

function markings(kind: UnicornVariant, u: number, v: number) {
  const h = (1 - Math.cos(tau * u)) / 2
  // Slight asymmetry between the left and right flanks.
  const along = v + .026 * Math.sin(tau * (u + v))
  if (kind === 'alpine') {
    const row = Math.floor(along * 10)
    const col = Math.floor(h * 6 + row * .43)
    const seed = Math.sin(row * 17.1 + col * 11.6)
    const x = (along * 10 % 1) - .5 + .15 * Math.sin(row + col * 4)
    const y = (h * 6 + row * .43) % 1 - .5 + seed * .12
    const radius = Math.hypot(x, y * (.87 + seed * .17))
    const dapple = smooth((.36 + .075 * seed - radius) * 5) * (.68 + .32 * smooth(radius * 6))
    return dapple * (.78 + .13 * seed) * smooth((h - .28) * 6) * smooth((.87 - h) * 8) * smooth((.88 - along) * 4)
  }
  if (kind === 'steppe') {
    const bars = Math.cos(tau * (along * 7.6 + Math.sin(h * 5 + along * 4) * .23 - h * .5))
    const stripes = smooth((bars - .23 - .48 * (1 - h)) * 3) * smooth((h - .37) * 6)
    return Math.max(stripes * (.27 + .65 * smooth((along - .59) * 8)), smooth((h - .977) * 100) * .9)
  }
  if (kind === 'grassland') {
    const edge = .27 * Math.sin(tau * (u * 3 + v * 3)) + .11 * Math.sin(tau * (u * 7 - v * 8))
    const patches = Math.sin(tau * (along * 1.75 + .10 * Math.cos(tau * u))) + .67 * Math.cos(tau * (u * 2 + along)) + edge
    return smooth((patches - .34) * 8)
  }
  if (kind === 'summit') {
    // Two bands follow an asymmetric succession of ridges across each flank.
    const peaks = Math.abs(((along * 3.3 + .3) % 1) - .42)
    const ridge = .61 - .46 * peaks + .043 * Math.sin(along * 32)
    const high = smooth(1 - Math.abs(h - ridge) / .037)
    const low = smooth(1 - Math.abs(h - (ridge - .10)) / .021)
    return Math.max(high, .69 * low) * smooth(along * 12) * smooth((1 - along) * 15)
  }
  if (kind === 'snow') {
    let crystals = 0
    // Three six-armed frost stars, each with a smaller pair of branches on each ray.
    for (const [center, level, radius] of snowStars) {
      const x = (along - center) / radius, y = (h - level) / (radius * 1.65)
      const r = Math.hypot(x, y)
      if (r >= 1) continue
      const angle = Math.atan2(y, x) + Math.PI + .18
      const arm = (angle + Math.PI / 6) % (Math.PI / 3) - Math.PI / 6
      const axial = r * Math.cos(arm), side = Math.abs(r * Math.sin(arm))
      const stem = smooth((.086 - side) * 14)
      const branch = smooth((.063 - Math.abs(side - (axial - .44) * .83)) * 18) * smooth((.76 - axial) * 16)
      crystals = Math.max(crystals, Math.max(stem, branch) * smooth((1 - r) * 8))
    }
    return crystals
  }
  // A pair of tapering fern fronds, each with a midrib and alternating leaflets.
  let fern = 0
  for (const root of [.22, .58]) {
    const t = (h - .30) / .55
    if (t <= 0 || t >= 1) continue
    const x = along - (root + .13 * t * t)
    const reach = .102 * (1 - t) ** .45
    const dx = Math.abs(x) / reach
    const rib = smooth(1 - Math.abs(x) / .008) * .9
    const leaflet = Math.abs((t * 6 - dx * .68 + (x > 0 ? .25 : 0) + 1) % 1 - .5)
    fern = Math.max(fern, rib, smooth((.19 - leaflet) * 10) * smooth((1 - dx) * 7))
  }
  return fern
}

/** One mipmapped color and relief atlas per coat. All marked skin, long hair and horn share a draw. */
export function unicornMaterial(kind: UnicornVariant) {
  const p = unicornColors[kind]
  const color = new Uint8Array(size * size * 4), normal = new Uint8Array(color.length)
  const heights = new Float32Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    const u = clamp(((x % tile) - 1) / (tile - 3)), v = clamp(((y % tile) - 1) / (tile - 3))
    const barrel = x < tile && y < tile, hair = x >= tile && y < tile, horn = x >= tile && y >= tile
    const wave = .5 + .5 * Math.sin(tau * (u * 29 + .32 * Math.sin(tau * (v * 2 + u))))
    const grain = .5 + .5 * Math.sin(tau * (u * 43 + v * 11 + .44 * Math.sin(tau * (u * 4 + v * 9))))
    const tuft = .5 + .5 * Math.sin(tau * (v * 27 + u * 9 + .32 * Math.sin(tau * (u * 9 - v * 13))))
    let shade = .956 + .044 * grain * tuft, height = .067 * grain * tuft, marking = 0
    if (barrel) {
      marking = markings(kind, u, v)
      const upper = (1 - Math.cos(tau * u)) / 2
      shade += .075 * (1 - upper) - .025 * upper
    } else if (hair) {
      height = wave * .62 + grain * .18
      shade = .74 + .19 * wave + .07 * grain
    } else if (horn) {
      const ridge = kind === 'summit' ? Math.abs(Math.cos(tau * u * 2.5)) : .5 + .5 * Math.cos(tau * (u - v * 6))
      height = ridge ** 2 * .96
      shade = .69 + .31 * ridge
      // Neutral swatch for hooves, eyes, nostrils and ornaments.
      if (x > size - 12 && y > size - 12) { shade = 1; height = 0 }
    }
    heights[i] = height
    for (let c = 0; c < 3; c++) {
      const shift = (2 - c) * 8
      const base = barrel ? ((p.coat >> shift) & 255) : 255
      const accent = (p.marking >> shift) & 255
      color[4 * i + c] = Math.min(255, Math.round((base + (accent - base) * marking) * shade))
    }
    color[4 * i + 3] = 255
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    const dx = heights[y * size + Math.max(0, x - 1)] - heights[y * size + Math.min(size - 1, x + 1)]
    const dy = heights[Math.max(0, y - 1) * size + x] - heights[Math.min(size - 1, y + 1) * size + x]
    const len = Math.hypot(dx, dy, 1)
    normal.set([127.5 + 127.5 * dx / len, 127.5 + 127.5 * dy / len, 127.5 + 127.5 / len, 255], i * 4)
  }
  const map = new DataTexture(color, size, size), normalMap = new DataTexture(normal, size, size)
  map.colorSpace = SRGBColorSpace
  for (const tex of [map, normalMap]) {
    tex.magFilter = LinearFilter
    tex.minFilter = LinearMipmapLinearFilter
    tex.generateMipmaps = true
    tex.needsUpdate = true
  }
  const material = new MeshStandardMaterial({ vertexColors: true, map, normalMap, normalScale: new Vector2(.48, .48), roughness: .8 })
  material.name = `Einhornfell ${kind}`
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vMapUv.x > 0.5) roughnessFactor = 0.48;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nif (vMapUv.x > 0.5 && vMapUv.y < 0.5) {\n${hairSheen}\n}`)
  }
  return material
}
