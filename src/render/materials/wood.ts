import { field, fraction, mix, noise, shade, smooth, tint } from 'slop3.js/materials/patterns'
import type { RGB, Sample } from 'slop3.js/materials/patterns'

export function bark(u: number, v: number): Sample {
  const warp = field(u, v, 5, 6, 441)
  const grooves = field(u + (warp - .5) * .095, v, 37, 5, 553)
  const fiber = field(u + (warp - .5) * .024, v, 80, 16, 811)
  const ridge = smooth(.22, .76, grooves)
  const moss = smooth(.69, .91, noise(u, v, 5, 402)) * smooth(.23, .6, fiber)
  const wood = tint([55, 38, 28], [132, 97, 70], ridge * .68 + warp * .21 + fiber * .11)
  return {
    color: shade(tint(wood, [94, 103, 68], moss * .75), (fiber - .5) * 18),
    height: .21 + ridge * .50 + fiber * .075,
    roughness: .84 + (1 - ridge) * .13,
  }
}

export function rings(u: number, v: number): Sample {
  const x = u - .47
  const y = v - .51
  const warp = noise(u, v, 6, 228)
  const distance = Math.hypot(x, y)
  const ring = fraction((distance + (warp - .5) * .027) * 19)
  const pitch = smooth(.28, .68, ring) * (1 - smooth(.79, .98, ring))
  const border = Math.min(u, v, 1 - u, 1 - v)
  const shell = 1 - smooth(.03, .077, border + (warp - .5) * .045)
  const end = tint([164, 115, 73], [218, 179, 118], 1 - pitch * .57 - distance * .40)
  const wood = bark(distance + warp * .18, v)
  return {
    color: tint(shade(end, (noise(u, v, 68, 740) - .5) * 15), wood.color, shell),
    height: mix(.51 - pitch * .11, wood.height, shell), roughness: .75,
  }
}

export function planks(u: number, v: number, kind: 'boards' | 'bench' | 'benchTop' = 'boards', palette?: RGB, species = 0): Sample {
  const row = fraction(v * 4)
  const seam = smooth(0, .085, Math.min(row, 1 - row))
  const weather = field(u, v, 5, 9, 501 + species * 31)
  const knotX = u - (.62 - species * .049)
  const knotY = (v - .36) * 3.2
  const knot = Math.exp(-(knotX * knotX + knotY * knotY) * 89)
  const bend = (weather - .5) * .062 + knot * .048
  const grain = field(u, v + bend, 8, 67 + species * 2, 762 + species * 17)
  const stripe = field(u, v + bend, 3, 27, 875 + species * 19)
  const timber = tint(palette ? shade(palette, -27) : [126, 81, 48], palette ? shade(palette, 27) : [187, 143, 91],
    grain * .38 + stripe * .43 + weather * .19)
  const jointColor = palette ? shade(palette, -65) : [61, 42, 30] as const
  let color = shade(tint(jointColor, timber, seam), -knot * 34)
  let height = mix(.32, .49 + (grain - .5) * .12, seam) - knot * .055
  if (kind === 'bench') {
    const frame = 1 - smooth(.085, .125, Math.min(u, 1 - u, v))
    color = tint(color, palette ? shade(timber, -35) : shade(bark(u, v).color, -2), frame)
    height += frame * .12
  } else if (kind === 'benchTop') {
    const column = fraction(u * 4)
    const joint = 1 - smooth(.024, .06, Math.min(column, 1 - column))
    color = tint(color, palette ? jointColor : [84, 59, 42], joint * .72)
    height -= joint * .10
  }
  return { color, height, roughness: .79 - grain * .16 }
}

export function lantern(u: number, v: number, frame: RGB = [105, 72, 40]): Sample {
  const border = Math.min(u, v, 1 - u, 1 - v)
  const glass = smooth(.078, .095, border)
  const panel = smooth(.46, .68, 1 - Math.hypot((u - .5) * 1.1, (v - .5) * 1.1))
  const mottling = noise(u, v, 14, 471)
  const ornament = 1 - smooth(.015, .031, Math.min(Math.abs(u + v - 1), Math.abs(u - v)))
  const brass = shade(frame, (mottling - .5) * 45 + smooth(.022, .055, border) * 22)
  const enamel = tint([190, 123, 53], [255, 228, 150], panel * .82 + mottling * .18)
  return {
    color: tint(brass, tint(enamel, [167, 105, 50], ornament * .19), glass),
    height: mix(.64, .42 + ornament * .04, glass),
    roughness: mix(.49, .34, glass), emission: glass * (.48 + panel * .48),
  }
}
