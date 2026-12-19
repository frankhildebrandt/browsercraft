import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { disc, hoop } from '../../drawing/disc'

interface Tower { readonly x: number; readonly z: number; readonly height: number; readonly lean: 0 | 1 }

/** Rows that share one sideways step of a leaning tower. */
const LEAN = 5
const WIDE = 4
const NARROW = 3

/** A waisted condenser of red and white plates that glows through its louvres and at the open top. */
export function condenser(p: PrefabBuilder, { x, z, height, lean }: Tower) {
  for (let y = 0; y <= height; y++) {
    const at = [x + lean * Math.floor(y / LEAN), y, z] as const
    p.place(ring, [...at], { radius: waist(y / height), block: plating(y, height), glow: glowAt(y, height) })
  }
  p.cell(x, 1, z, B.LitBoilerFurnace)
  p.place(brazier, [x + lean * Math.floor((height - 2) / LEAN), height - 2, z], { radius: NARROW - 1 })
}

const waist = (share: number) => share < .25 || share > .85 ? WIDE : NARROW
const plating = (y: number, height: number) =>
  y === 0 || y === height ? B.BoilerShell : Math.floor((height - y) / 3) % 2 ? B.WhiteStrake : B.AntifoulingPlate

/** Furnace light shows through the louvres at the foot, a brighter band just below the rim. */
function glowAt(y: number, height: number) {
  if (y === 1 || y === 2) return B.LitBoilerFurnace
  if (y === height - 1 || y === height - 2) return B.Glow
}

function ring(p: PrefabBuilder, { radius, block, glow }: { radius: number; block: number; glow?: number }) {
  hoop(p, radius, 0, block)
  if (glow) for (const side of [-radius, radius]) {
    p.box(-1, 0, side, 1, 0, side, B.CopperGrille)
    p.box(side, 0, -1, side, 0, 1, B.CopperGrille)
  }
  if (radius === WIDE) hoop(p, NARROW, 0, glow ?? block)
}

/** The hot grate below the rim, with steam rising around its fire. */
function brazier(p: PrefabBuilder, { radius }: { radius: number }) {
  disc(p, radius, 0, B.Emberstone)
  p.cell(0, 1, 0, B.LitCoastLens)
  for (const [x, z] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) p.cell(x, 1, z, B.SteamingBathStone)
}
