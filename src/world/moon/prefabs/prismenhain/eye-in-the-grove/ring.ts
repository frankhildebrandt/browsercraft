import { Block as B } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane } from '../../drawing/bearings'
import { line } from '../../drawing/line'
import { sculpt } from '../../drawing/sculpt'
import { BULB, PUPIL, RING, radial } from './plan'

/** The colour of the blades and the light at their edges, which also runs round the iris. */
interface Iris { readonly blade: number; readonly edge: number }
export const irises = {
  Silber: { blade: B.WhiteStrake, edge: B.FrostBeacon },
  Amethystglas: { blade: B.MageRoofTile, edge: B.LeyGate },
  Gold: { blade: B.FunnelPlate, edge: B.Glow },
} satisfies Record<string, Iris>
/** How far a blade of the shutter turns on its way from the pupil to the rim, in radians per block. */
export const shutters = { Wirbel: .13, Gegenwirbel: -.13, Strahlenkranz: .03 }

interface Lash { readonly spike: number; readonly light: number }
export const spikes = {
  Amethyst: { spike: B.Amethyst, light: B.LitLeyRune },
  Silber: { spike: B.SilverRelief, light: B.Glow },
  Runeneis: { spike: B.Rimeglass, light: B.FrostBeacon },
} satisfies Record<string, Lash>

const SECTORS = 12
/** Inner edge of the shining ring in which the iris ends. */
const LIMBUS = RING.inner - 1.5
const TURN = Math.PI * 2

/** Position within one of twelve equal sectors, from 0 to 1. */
function sector(x: number, y: number, twist: number) {
  const turns = (Math.atan2(x, y - RING.y) + twist) / TURN + 2
  return turns * SECTORS % 1
}

/** A heavy dark hoop with a raised silver course in the middle and a clasp on every twelfth. */
export function rim(p: PrefabBuilder) {
  const { y, radius, inner, z } = RING
  sculpt(p, [-radius, y - radius, z - 2], [radius, y + radius, z + 2], (x, cy, cz) => {
    const r = radial(x, cy), depth = Math.abs(cz - z)
    if (r >= radius + .5 || r < inner - .5) return
    const clasp = Math.abs(sector(x, cy, TURN / SECTORS / 2) - .5) < .11
    if (depth === 2) return r > inner + .5 && r < radius - .5 ? clasp ? B.BlackfrostIron : B.IronCasement : undefined
    if (r < inner + .5) return B.IronCasement
    return clasp ? B.SilverRelief : B.PolishedObsidian
  })
}

/**
 * Blades like those of a camera shutter round the pupil; their leading edges glow and the sky shows through the gaps.
 * A ring of the same light encloses them, shows their colour and parts them from the dark rim.
 */
export function iris(p: PrefabBuilder, { blade, edge }: Iris, twist: number) {
  const { y, inner, z } = RING
  sculpt(p, [-inner, y - inner, z - 1], [inner, y + inner, z], (x, cy, cz) => {
    const r = radial(x, cy)
    if (r < PUPIL.frame - .5 || r >= inner - .5) return
    if (r >= LIMBUS) return cz === z ? edge : undefined
    const place = sector(x, cy, r * twist)
    if (place < .14) return edge
    if (place < .8 && cz === z) return blade
  })
}

/** The pupil: clear panes in a ring of light, framed in silver that stands out to the front. */
export function lens(p: PrefabBuilder) {
  const { y, z } = RING, { frame, lens: glass } = PUPIL
  sculpt(p, [-frame, y - frame, z - 1], [frame, y + frame, z + 1], (x, cy, cz) => {
    const r = radial(x, cy)
    if (r >= frame + .5) return
    if (r >= frame - .6) return cz === z + 1 ? B.IronCasement : B.PolishedObsidian
    if (cz === z) return r < glass + .5 ? pane(p, B.ClearBasaltWindow) : B.FrostBeacon
    if (cz < z) return cy > BULB.floor ? B.Air : B.RunePavement
  })
}

/** Crystal lashes on the upper half of the rim; their shining outer halves stand above the pillars of the grove. */
export function lashes(p: IslandPrefab, { spike, light }: Lash) {
  for (let i = -3; i <= 3; i++) {
    const angle = i * Math.PI / 10, length = 9 - Math.abs(i) - Math.round(p.roll(40 + i) * 2)
    const at = (r: number): Vec3 => [Math.round(Math.sin(angle) * r), RING.y + Math.round(Math.cos(angle) * r), RING.z]
    const cells = [...line(at(RING.radius), at(RING.radius + length))]
    for (const [step, [x, y, z]] of cells.entries()) {
      p.box(x, y, z - 1, x, y, z + 1, step * 2 < cells.length ? spike : light)
      p.cell(x, y, z, spike)
    }
  }
}
