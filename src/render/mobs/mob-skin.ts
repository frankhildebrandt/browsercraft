import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, SRGBColorSpace, Vector2 } from 'three'
import type { MobLook, MobSkin } from '../../game/combat/bestiary'
import { hairSheen } from '../characters/hair-sheen'

const SIZE = 256, TILE = SIZE / 2, TAU = 2 * Math.PI
/** Side of the neutral corner swatch that eyes and glowing cores are mapped to. */
const SWATCH = 12
/** How brightly eyes shine by themselves, so a mob can be made out at night. */
const EYE_SHINE = .45

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const fraction = (value: number) => value - Math.floor(value)
const hash = (x: number, y: number, seed: number) => fraction(Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453)

/** Value noise with `cells` cells per tile that repeats around the body, so the seam of a tube does not show. */
function noise(u: number, v: number, cells: number, seed: number) {
  const x = u * cells, y = v * cells
  const column = Math.floor(x), row = Math.floor(y), fx = smooth(x - column), fy = smooth(y - row)
  const at = (i: number, j: number) => hash(((i % cells) + cells) % cells, j, seed)
  return mix(mix(at(column, row), at(column + 1, row), fx), mix(at(column, row + 1), at(column + 1, row + 1), fx), fy)
}

/**
 * Scattered points, one per cell of a grid that repeats around the body: the distance to the nearest point, how far
 * the place is from the border to the next cell, and a number that names the cell.
 */
function scatter(u: number, v: number, cells: number, seed: number): [nearest: number, edge: number, id: number] {
  const x = u * cells, y = v * cells
  const column = Math.floor(x), row = Math.floor(y)
  let nearest = 9, second = 9, id = 0
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const wrapped = (((column + i) % cells) + cells) % cells
    const px = column + i + .15 + .7 * hash(wrapped, row + j, seed), py = row + j + .15 + .7 * hash(wrapped, row + j, seed + 1)
    const distance = Math.hypot(x - px, y - py)
    if (distance < nearest) {
      second = nearest
      nearest = distance
      id = wrapped * 57 + (row + j) * 131
    } else if (distance < second) second = distance
  }
  return [nearest, second - nearest, id]
}

/** One texel of a surface: its brightness, its relief, how much of the marking colour shows and how much it glows. */
interface Texel { shade: number; height: number; marking: number; glow: number }

/**
 * A surface pattern by where a texel lies on the body: `u` around and `v` along the tube, `top` from the underside (0)
 * to the back or the crown (1) and `front` towards the head or the face (1).
 */
type Pattern = (u: number, v: number, top: number, front: number) => Texel

const strands = (u: number, v: number, density: number) => .5 + .5 * Math.sin(TAU * (u * density + .3 * Math.sin(TAU * (v * 3 + u * 2))))

const patterns: Readonly<Record<MobSkin, Pattern>> = {
  // Short fur with a pale underside and a darker saddle.
  fur: (u, v, top) => {
    const grain = strands(u, v, 37) * (.5 + .5 * noise(u, v, 16, 3))
    return { shade: .9 + .1 * grain - .14 * smooth((top - .72) * 5), height: .5 * grain, marking: .85 * smooth((.36 - top) * 5), glow: 0 }
  },
  // Coarse bristles in long streaks with a dark stripe along the spine.
  bristle: (u, v, top) => {
    const streak = strands(u, v, 23), coarse = noise(u, v * .35, 12, 5)
    const stripe = smooth((top - .86) * 12)
    return { shade: .82 + .18 * streak - .3 * stripe, height: .8 * streak,
      marking: .7 * smooth((coarse - .55) * 6) * smooth((top - .25) * 4) * (1 - stripe), glow: 0 }
  },
  // Fur under hoarfrost: patches of ice on the back and crystals that catch the light.
  rime: (u, v, top) => {
    const grain = strands(u, v, 33)
    const frost = smooth((noise(u, v, 7, 11) - .5) * 5) * smooth((top - .2) * 3)
    const sparkle = hash(Math.floor(u * 90), Math.floor(v * 90), 7) > .972 ? 1 : 0
    return { shade: .9 + .1 * grain + .12 * sparkle, height: .4 * grain + .5 * sparkle, marking: .8 * frost, glow: .6 * sparkle + .3 * frost }
  },
  // Broken rock: facets of different brightness with deep cracks between them, some overgrown with lichen.
  stone: (u, v) => {
    const [, edge, id] = scatter(u, v, 6, 2)
    const crack = 1 - smooth(edge * 14), facet = hash(id, 3, 9)
    return { shade: (.72 + .3 * facet) * (1 - .55 * crack) * (.94 + .06 * noise(u, v, 40, 4)), height: (1 - crack) * (.6 + .4 * facet),
      marking: facet > .72 ? .8 * (1 - crack) : 0, glow: crack }
  },
  // Overlapping plates with raised rims, ribbed across and speckled on top.
  shell: (u, v, top) => {
    const band = fraction(v * 5)
    const rim = smooth((band - .82) * 9), rib = .5 + .5 * Math.cos(TAU * u * 9)
    const speck = smooth((noise(u, v, 22, 6) - .62) * 9) * smooth((top - .5) * 4)
    return { shade: .86 + .1 * rib * top + .1 * rim - .12 * (1 - top), height: .7 * rim + .25 * rib * top + .2 * band,
      marking: Math.max(.9 * rim, .7 * speck), glow: 0 }
  },
  // Clear jelly with bubbles drifting in it and a bright crown where the light passes through.
  slime: (u, v, top) => {
    const [near, , id] = scatter(u, v, 5, 8)
    const size = .1 + .12 * hash(id, 1, 2)
    const bubble = smooth((size - near) * 30) * (1 - smooth((size * .6 - near) * 30))
    const crown = smooth((top - .6) * 2.5)
    return { shade: .92 + .1 * crown, height: .5 * bubble + .15 * noise(u, v, 6, 3), marking: Math.max(.8 * bubble, .35 * crown),
      glow: .35 + .4 * bubble }
  },
  // A dark crust that has burst open over the glow inside.
  ember: (u, v) => {
    const [, edge, id] = scatter(u, v, 5, 12)
    const crack = 1 - smooth(edge * 9), crust = .45 + .5 * hash(id, 5, 1)
    return { shade: mix(crust, 1.05, crack), height: (1 - crack) * (.5 + .5 * crust), marking: crack * (.7 + .3 * noise(u, v, 14, 9)), glow: crack }
  },
  // Cushions of moss with pale tips and a few tiny blossoms.
  moss: (u, v) => {
    const clump = noise(u, v, 9, 4)
    const tuft = smooth((clump - .35) * 3) * (.6 + .4 * noise(u, v, 34, 7))
    const bloom = hash(Math.floor(u * 46), Math.floor(v * 46), 13) > .975 ? 1 : 0
    return { shade: .74 + .3 * tuft, height: .9 * tuft, marking: Math.max(.75 * smooth((clump - .62) * 7), bloom), glow: 0 }
  },
}

/** How each surface catches the light: roughness, depth of the relief, strand highlights and a glow around the outline. */
const finishes: Readonly<Record<MobSkin, { roughness: number; relief: number; sheen: number; rim: number }>> = {
  fur: { roughness: .86, relief: .5, sheen: .6, rim: 0 },
  bristle: { roughness: .8, relief: .7, sheen: .7, rim: 0 },
  rime: { roughness: .7, relief: .5, sheen: .8, rim: .3 },
  stone: { roughness: .95, relief: 1.1, sheen: 0, rim: 0 },
  shell: { roughness: .38, relief: .8, sheen: 0, rim: .2 },
  slime: { roughness: .16, relief: .5, sheen: 0, rim: .9 },
  ember: { roughness: .7, relief: .9, sheen: 0, rim: .4 },
  moss: { roughness: .92, relief: .9, sheen: 0, rim: 0 },
}

/** Seconds of animation, shared by all mob materials for the flicker of glowing skins. */
export const mobPulse = { value: 0 }

/** The pixels of a mob's three maps, kept apart from the GPU textures so tests can look at them. */
export interface MobSkinPixels { readonly color: Uint8Array; readonly normal: Uint8Array; readonly glow: Uint8Array }

/**
 * Paint the atlas of a look. It has four tiles: the trunk with the markings of the species baked in, the same surface
 * without markings for limbs and heads that are tinted per vertex, strands for manes, tufts and frills, and ridged
 * horn for hard parts with a plain swatch in the corner for eyes. `upright` bodies run from the crown down instead of
 * from the rump forward, which decides where the underside of the pattern lies.
 */
export function paintMobSkin(look: MobLook, upright: boolean): MobSkinPixels {
  const color = new Uint8Array(SIZE * SIZE * 4), normal = new Uint8Array(color.length), glow = new Uint8Array(color.length)
  const heights = new Float32Array(SIZE * SIZE)
  const pattern = patterns[look.skin]
  const radiance = look.glow ?? 0
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x
    const u = clamp(((x % TILE) - 1) / (TILE - 3)), v = clamp(((y % TILE) - 1) / (TILE - 3))
    const around = (1 - Math.cos(TAU * u)) / 2
    const trunk = x < TILE && y < TILE, hide = x < TILE && y >= TILE, soft = x >= TILE && y < TILE
    let texel: Texel, light = 0
    if (trunk || hide) {
      texel = pattern(u, v, upright ? 1 - v : around, upright ? around : v)
      light = radiance * texel.glow * (trunk ? 1 : .8)
    } else if (soft) {
      const wave = .5 + .5 * Math.sin(TAU * (u * 29 + .32 * Math.sin(TAU * (v * 2 + u))))
      const grain = .5 + .5 * Math.sin(TAU * (u * 43 + v * 11))
      texel = { shade: .74 + .19 * wave + .07 * grain, height: .62 * wave + .18 * grain, marking: 0, glow: 0 }
      light = radiance * (look.skin === 'ember' ? .55 + .45 * v : .12)
    } else {
      const ridge = .5 + .5 * Math.cos(TAU * (u - v * 6))
      texel = { shade: .69 + .31 * ridge, height: .96 * ridge * ridge, marking: 0, glow: 0 }
      light = radiance * .1
      if (x > SIZE - SWATCH && y > SIZE - SWATCH) {
        texel = { shade: 1, height: 0, marking: 0, glow: 0 }
        light = Math.max(EYE_SHINE, radiance)
      }
    }
    heights[i] = texel.height
    for (let c = 0; c < 3; c++) {
      // The colours of a look are sRGB values, and the texture stores them as they are.
      const shift = (2 - c) * 8
      const base = trunk ? (look.coat >> shift) & 255 : 255
      const accent = (look.marking >> shift) & 255
      color[4 * i + c] = Math.min(255, Math.round((base + (trunk ? (accent - base) * clamp(texel.marking) : 0)) * texel.shade))
      glow[4 * i + c] = Math.round(255 * clamp(light))
    }
    color[4 * i + 3] = glow[4 * i + 3] = 255
  }
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = heights[y * SIZE + Math.max(0, x - 1)] - heights[y * SIZE + Math.min(SIZE - 1, x + 1)]
    const dy = heights[Math.max(0, y - 1) * SIZE + x] - heights[Math.min(SIZE - 1, y + 1) * SIZE + x]
    const length = Math.hypot(dx, dy, 1)
    normal.set([127.5 + 127.5 * dx / length, 127.5 + 127.5 * dy / length, 127.5 + 127.5 / length, 255], (y * SIZE + x) * 4)
  }
  return { color, normal, glow }
}

function texture(pixels: Uint8Array, srgb = false) {
  const map = new DataTexture(pixels, SIZE, SIZE)
  if (srgb) map.colorSpace = SRGBColorSpace
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

/**
 * The material of a look: one colour, relief and glow atlas, so a whole mob is a single draw. Fur gets strand
 * highlights, jelly and embers a bright outline, and whatever glows flickers slowly in its own colour.
 */
export function mobMaterial(name: string, look: MobLook, upright: boolean) {
  const pixels = paintMobSkin(look, upright)
  const { roughness, relief, sheen, rim } = finishes[look.skin]
  const material = new MeshStandardMaterial({
    vertexColors: true, map: texture(pixels.color, true), normalMap: texture(pixels.normal), normalScale: new Vector2(relief, relief),
    roughness, emissive: 0xffffff, emissiveMap: texture(pixels.glow), emissiveIntensity: 1 + (look.glow ?? 0) * .8,
  })
  material.name = `Mob ${name}`
  const hard = 'vMapUv.x > 0.5 && vMapUv.y > 0.5'
  material.onBeforeCompile = shader => {
    shader.uniforms.mobPulse = mobPulse
    shader.fragmentShader = `uniform float mobPulse;\n${shader.fragmentShader}`
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nif (${hard}) roughnessFactor = min(roughnessFactor, 0.42);`)
      // Glowing parts shine in their own colour and flicker out of step along the body.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance *= diffuseColor.rgb * (0.84 + 0.16 * sin(mobPulse * 3.1 + vMapUv.y * 19.0 + vMapUv.x * 7.0));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        ${sheen ? `if (!(${hard})) {
          vec3 plainSpecular = reflectedLight.directSpecular;
          ${hairSheen}
          reflectedLight.directSpecular = plainSpecular + (reflectedLight.directSpecular - plainSpecular) * ${sheen.toFixed(2)};
        }` : ''}
        ${rim ? `{
          float outline = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
          reflectedLight.indirectDiffuse *= 1.0 + outline * ${(rim * 3).toFixed(2)};
          totalEmissiveRadiance += diffuseColor.rgb * outline * ${(rim * (look.glow ?? 0) * .6).toFixed(3)};
        }` : ''}`)
  }
  // Materials of different skins share the text of the hook above, so the program cache needs to tell them apart.
  material.customProgramCacheKey = () => `mob-${look.skin}-${(look.glow ?? 0).toFixed(2)}`
  return material
}

/** Release a material made by {@link mobMaterial} with its three maps. */
export function disposeMobMaterial(material: MeshStandardMaterial) {
  material.map?.dispose()
  material.normalMap?.dispose()
  material.emissiveMap?.dispose()
  material.dispose()
}
