import { noise, shade, smooth, tint } from 'slop3.js/materials/patterns'
import type { RGB, Sample } from 'slop3.js/materials/patterns'

export function furnaceSurface(u: number, v: number, top = false): Sample {
  const grain = noise(u, v, 29, 741)
  const border = Math.min(u, 1 - u, v, 1 - v)
  const rim = smooth(.035, .084, border)
  const stone: RGB = tint([56, 53, 54], [151, 132, 111], rim * .7 + grain * .28)
  if (top) {
    const vent = Math.max(Math.abs(u - .5), Math.abs(v - .5))
    return { color: vent < .23 ? shade(stone, -40) : stone, height: vent < .23 ? .28 : .65, roughness: .91 }
  }
  const arch = Math.abs(u - .5) < .31 && v > .31 + Math.abs(u - .5) * .59 && v < .82
  if (!arch) return { color: stone, height: .53 + rim * .11, roughness: .93 }
  const grate = Math.abs(Math.sin((u - .5) * Math.PI * 8)) < .13
  const ember = grate ? 0 : smooth(.51, .82, v) * (.5 + grain * .5)
  return { color: tint([26, 21, 22], [234, 115, 46], ember), height: grate ? .49 : .28,
    roughness: .8, emission: ember * .5 }
}
