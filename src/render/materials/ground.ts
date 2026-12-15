import { cells, fraction, mix, noise, shade, smooth, tint } from 'slop3.js/materials/patterns'
import type { RGB, Sample } from 'slop3.js/materials/patterns'

export function soil(u: number, v: number): Sample {
  const clay = noise(u, v, 6, 101)
  const crumbs = noise(u, v, 36, 110)
  const grain = noise(u, v, 73, 123)
  const stone = cells(u, v, 22, 203)
  const pebble = (1 - smooth(.13, .34, stone.radius)) * smooth(.44, .76, stone.id)
  const clod = smooth(.27, .69, crumbs * .68 + clay * .32)
  const earth = tint([68, 48, 34], [128, 98, 71], clod)
  const sediment = tint([109, 99, 83], [153, 132, 105], stone.id)
  return {
    color: shade(tint(earth, sediment, pebble * .86), (grain - .5) * 20),
    height: .20 + clod * .29 + grain * .09 + pebble * .20,
    roughness: .96 - pebble * .14,
  }
}

export function furrows(u: number, v: number): Sample {
  const earth = soil(u, v)
  const wave = .055 * Math.sin(v * Math.PI * 2) + noise(u, v, 13, 313) * .14
  const ridge = smooth(.10, .48, Math.abs(fraction(u * 4 + wave) - .5))
  return { ...earth, color: shade(earth.color, -24 + ridge * 42), height: earth.height * .64 + ridge * .34 }
}

export function sand(u: number, v: number): Sample {
  const grains = noise(u, v, 86, 951)
  const patches = noise(u, v, 14, 301)
  const ripple = Math.sin((v * 5 + u + noise(u, v, 3, 405) * .55) * Math.PI * 2) * .5 + .5
  const color = tint([153, 126, 88], [216, 193, 151], .45 + (patches - .5) * .4 + (ripple - .5) * .22)
  const speck = smooth(.85, .98, grains)
  return {
    color: shade(color, (grains - .5) * 30 - speck * 14),
    height: .42 + ripple * .074 + grains * .11,
    roughness: .91 + (grains - .5) * .12,
  }
}

export function rock(u: number, v: number, kind: 'stone' | 'ore' | 'bedrock' | 'slab' = 'stone'): Sample {
  const low = noise(u, v, 4, 458)
  const grain = noise(u, v, 48, 371)
  const pore = noise(u, v, 93, 379)
  const weathering = noise(u, v, 9, 620)
  const bendX = (noise(u, v, 11, 661) - .5) * .08 + (low - .5) * .09
  const bendY = (noise(u, v, 9, 662) - .5) * .085
  const fracture = cells(u + bendX, v + bendY, 5, 651)
  const fissure = (1 - smooth(.012, .056 + weathering * .042, fracture.boundary))
    * smooth(.19, .58, weathering)
  const stratum = fraction(v * 4 + u + low * .24)
  const layers = smooth(.10, .24, stratum) * (1 - smooth(.49, .77, stratum))
  const mica = smooth(.83, .99, pore)
  const weather = smooth(.52, .82, weathering) * .43
  let color = tint([87, 96, 100], [154, 157, 151], low * .58 + fracture.id * .27 + grain * .15)
  color = tint(color, [116, 110, 86], weather)
  let height = .41 + fracture.id * .10 + layers * .10 + grain * .10 - fissure * .22
  let roughness = .85 + (grain - .5) * .13
  color = shade(color, layers * 8 + (grain - .5) * 19 + mica * 23 - fissure * 28)
  if (kind === 'bedrock') color = tint(color, [37, 43, 49], .69)
  else if (kind === 'slab') {
    const edge = Math.min(u, 1 - u, v, 1 - v, Math.abs(v - .5))
    const bevel = smooth(0, .021, edge)
    color = shade(tint(color, [153, 158, 153], .52), mix(-22, 6, bevel))
    height = mix(.22, height, bevel)
    roughness *= .84
  } else if (kind === 'ore') {
    const inclusion = cells(u + (low - .5) * .07, v, 8, 941)
    const exposed = (1 - smooth(.19, .28, inclusion.radius)) * smooth(.63, .76, inclusion.id)
    const gem: RGB = tint([35, 99, 89], [149, 219, 184], smooth(.18, .8, grain * .50 + pore * .50))
    color = tint(color, gem, exposed)
    height += exposed * .19
    roughness = mix(roughness, .38, exposed)
  }
  return { color, height, roughness }
}
