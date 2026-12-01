import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Gold follows the midrib; a coral streak branches into the stone lining. */
function petalStone(t: number, across: number, edge: number, inner: boolean) {
  if (across < .55 && t > .19 && t < .92) return B.GoldFiligree
  if (edge > .78) return B.Marble
  if (Math.abs(edge - (.18 + .44 * t)) < .11 && t > .24 && t < .8) return B.CoralCeramic
  return inner || t < .6 ? B.RoseMarble : B.MoonIvory
}

/** Carve one whorl. Each petal cups around its midrib and curls upward at the lip. */
function whorl(p: PrefabBuilder, petals: number, reach: number, rise: number, twist: number, inner: boolean) {
  const sector = 2 * Math.PI / petals
  for (let z = -reach; z <= reach; z++) for (let x = -reach; x <= reach; x++) {
    const curl = twist + Math.hypot(x, z) / reach * (inner ? .55 : .32)
    const angle = Math.atan2(z, x) - curl
    const bearing = curl + sector * Math.round(angle / sector)
    const length = x * Math.cos(bearing) + z * Math.sin(bearing)
    const across = Math.abs(z * Math.cos(bearing) - x * Math.sin(bearing))
    const t = (length - 1) / (reach - 1)
    if (t < 0 || t > 1) continue
    const breadth = .65 + Math.sin(Math.PI * t) ** .68 * reach * (inner ? .46 : .34)
    if (across > breadth) continue
    const edge = across / breadth
    const top = 4 + Math.round(rise * t * (.45 + .55 * t) + 1.6 * edge * edge * Math.sin(Math.PI * t))
    const bottom = top - Math.ceil(1 + rise * t / reach)
    p.box(x, bottom, z, x, top - 1, z, inner ? B.RoseMarble : B.Marble)
    p.cell(x, top, z, petalStone(t, across, edge, inner))
  }
}

/** Four fluted feet leave daylight between the stone corolla and the well mouth. */
export function karstRose(p: PrefabBuilder, { petals, reach, rise }: { petals: number; reach: number; rise: number }) {
  for (const x of [-3, 3]) for (const z of [-3, 3]) {
    p.box(x - 1, 1, z - 1, x + 1, 1, z + 1, B.JadeInlay)
    p.box(x, 2, z, x, 4, z, B.QuartzPillar)
    p.box(x, 4, z, Math.sign(x), 5, Math.sign(z), B.OxidizedCopper)
  }
  whorl(p, petals, reach, rise, .25, false)
  whorl(p, 4, 8, rise + 2, -.8, true)
  for (const [x, z, height] of [[-2, 0, 7], [1, -2, 9], [1, 2, 6]]) {
    p.box(x, 5, z, x, 5 + height, z, B.BrassPanel)
    p.cell(x, 6 + height, z, B.SunstoneBrick)
    p.cell(x, 7 + height, z, B.Sunlens)
  }
}
