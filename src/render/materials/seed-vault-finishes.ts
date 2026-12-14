import { cells, fraction, noise, shade, tint } from 'slop3.js/materials/patterns'
import type { DecorationFinish } from './expedition-finishes'

/** The archive seal repeats the five soft lobes and black seed heart of a poppy. */
function poppy(x: number, y: number) {
  const radius = Math.hypot(x, y), angle = Math.atan2(y, x)
  if (radius > .76 + .16 * Math.cos(angle * 5)) return
  const heart = radius < .24 + .04 * Math.cos(angle * 9)
  return heart ? shade([57, 34, 39], 16 * Math.cos(angle * 11)) :
    shade([211, 57, 46], 29 * Math.sin(angle * 5 + radius * 2) + radius * 16)
}

export const seedVaultFinishes = {
  beatenCopper: ({ u, v, color, id }) => {
    const dent = cells(u, v, 9, id)
    const shadow = 26 * (dent.radius - .4) + (dent.id - .5) * 16
    const patina = Math.max(0, noise(u, v, 4, id) - .59)
    return { color: tint(shade(color, shadow), [86, 137, 116], patina * 1.45),
      height: .50 + dent.radius * .17, roughness: .40 + dent.id * .18 }
  },
  seedDrawers: ({ u, v, id, color }) => {
    const x = fraction(u * 2), y = fraction(v * 2)
    const edge = Math.min(x, y, 1 - x, 1 - y)
    const label = Math.abs(x - .5) < .29 && y > .48 && y < .78
    const pull = Math.hypot((x - .5) * .8, (y - .26) * 1.2) < .095
    const seal = label && poppy((x - .33) * 8, (y - .64) * 8)
    const ink = label && x > .46 && x < .70 && (Math.abs(y - .61) < .018 || Math.abs(y - .68) < .016)
    const wood = noise(u * .4, v, 15, id) * 23
    return { color: seal || (label ? ink ? [76, 63, 49] : [228, 205, 157] :
      pull ? [196, 146, 72] : shade(color, edge < .047 ? -51 : wood - 7)),
      height: pull ? .9 : edge < .047 ? .25 : .58, roughness: pull ? .35 : .79 }
  },
  seedEnvelope: ({ u, v, id }) => {
    const flower = poppy((u - .5) * 3.9, (v - .52) * 3.9)
    const stitch = Math.abs(Math.abs(v - .5) - .39) < .022 && fraction(u * 13) < .65
    return { color: flower ?? shade(stitch ? [158, 53, 47] : [214, 186, 139], noise(u, v, 21, id) * 15),
      roughness: .92, height: stitch ? .72 : .5 }
  },
  poppyHem: ({ u, v, id }) => {
    const petals = poppy((u - .47) * 3.2, (v - .40) * 3.6)
    const vine = .71 + .06 * Math.sin(u * Math.PI * 2)
    const stem = Math.abs(v - vine) < .02 || (Math.abs(u - .47) < .018 && v > .49 && v < vine)
    const stitch = Math.abs(Math.abs(v - .5) - .42) < .025 && fraction(u * 8 + v * 3) < .7
    const nap = (noise(u, v, 32, id) - .5) * 16
    return { color: shade(petals ?? (stem || stitch ? [216, 173, 105] : [106, 49, 52]), nap),
      height: petals || stem || stitch ? .62 : .46, roughness: .91 }
  },
  hemSieve: ({ u, v, id }) => {
    const rim = Math.min(u, v, 1 - u, 1 - v) < .11
    const seed = cells(u, v, 12, id)
    const grain = seed.radius < .23 && seed.id > .32 && v > .60 - .35 * u
    const mesh = Math.cos(u * 106) * Math.cos(v * 106)
    return { color: rim ? [128, 53, 47] : grain ? [53, 46, 61] : shade([188, 156, 110], 23 * mesh),
      height: rim || grain ? .76 : .47 + mesh * .06, roughness: .86 }
  },
  ashPoppies: ({ u, v }) => {
    const tall = poppy((u - .44) * 4.2, (v - .22) * 4.2)
    const small = poppy((u - .74) * 6.2, (v - .49) * 6.2)
    const stem = Math.abs(u - .44 - (v - .22) * .095) < .018 && v > .22
    const twig = Math.abs(u - .74 + (v - .49) * .82) < .016 && v > .49 && v < .81
    const leaf = Math.abs(v - .71 - (u - .34) * .82) < .065 * Math.max(0, 1 - Math.abs(u - .34) * 6)
    return { color: tall ?? small ?? [94, 128, 83], alpha: Number(Boolean(tall || small || stem || twig || leaf)),
      height: .5, roughness: .87 }
  },
} satisfies Record<string, DecorationFinish>
