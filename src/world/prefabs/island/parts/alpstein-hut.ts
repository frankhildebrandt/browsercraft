import { Block as B } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import type { PrefabBuilder } from '../prefab-builder'
import { hillsideFooting } from './hillside-footing'

const coverings = {
  Schindeln: { pitch: B.ShinglePitch, deck: B.WeatheredShingles, ridge: B.ShingleRidge },
  Lärche: { pitch: B.LarchShinglePitch, deck: B.LarchShingles, ridge: B.LarchShingleRidge },
  Schiefer: { pitch: B.SlateRoof, deck: B.SlateMosaic, ridge: B.SlateRidge },
} as const
type Covering = typeof coverings[keyof typeof coverings]

/** Project the light roof skin past both gables. Only the inset wall carries full-height boards. */
function hutRoof(p: PrefabBuilder, { w, l, pitch, roof, wall }: {
  w: number; l: number; pitch: number; roof: Covering; wall: number
}) {
  const rise = (run: number) => Math.round(run * pitch)
  for (let x = -w - 1; x <= w + 1; x++) {
    const run = w + 1 - Math.abs(x), y = rise(run)
    if (x === 0) {
      p.box(x, y - 1, -l - 1, x, y - 1, l + 1, B.Deadwood + p.rotation % 2)
      p.box(x, y, -l - 1, x, y, l + 1, roof.ridge + (p.rotation + 1) % 4)
    } else if (rise(run + 1) > y) {
      p.box(x, y, -l - 1, x, y, l + 1, roof.pitch + (p.rotation + (x < 0 ? 3 : 1)) % 4)
    } else {
      p.box(x, y - 1, -l - 1, x, y - 1, l + 1, roof.deck)
    }
    if (Math.abs(x) > w || y <= 0) continue
    for (const z of [-l, l]) p.box(x, 0, z, x, y - 1, z, wall)
    if (Math.abs(x) === w) p.box(x, 0, -l, x, y - 1, l, wall)
  }
}

/** One heated room on a stone footing. The public threshold stays at (0, 0, l) for all three rooflines. */
export function alpsteinHut(p: IslandPrefab, w: number, l: number) {
  const form = p.appearance('Bauform', ['Traufhütte', 'Giebelstube', 'Giebelschopf'])
  const roof = coverings[p.appearance('Dach', ['Schindeln', 'Lärche', 'Schiefer'])]
  const cladding = p.appearance('Schalung', ['Verwitterte Bretter', 'Dunkle Bohlen'])
  const wall = cladding === 'Verwitterte Bretter' ? B.WeatheredBarnBoards : B.TarredTimber
  const eaves = form === 'Giebelstube' ? 3 : 4
  const stone = p.palette.stone

  hillsideFooting(p, w, l, stone, l + 1)
  p.box(-w, 0, l + 1, w, 0, l + 1, stone)
  p.box(-w, 0, -l, w, 0, l, B.LarchBoards)
  p.box(-w, 1, -l, w, eaves + 2, l + 1, B.Air)
  for (const x of [-w, w]) {
    p.box(x, 1, -l, x, eaves - 1, l, wall)
    for (const z of [-l, l]) p.box(x, 1, z, x, eaves - 1, z, B.CedarLog)
    p.cell(x, 2, 0, B.AlpineShutterWindow + (p.rotation + 1) % 2)
    if (l === 3) p.cell(x, 2, 1, B.BirchWindow + (p.rotation + 1) % 2)
  }
  for (const z of [-l, l]) {
    p.box(1 - w, 1, z, w - 1, eaves - 1, z, wall)
    p.box(-w, eaves, z, w, eaves, z, B.TarredTimber)
    for (const x of [1 - w, w - 1]) p.cell(x, 2, z, B.AlpineShutterWindow + p.rotation % 2)
  }
  for (const x of [-w, w]) p.box(x, eaves, -l, x, eaves, l, B.TarredTimber)
  p.box(0, 1, l, 0, 2, l, B.Air)

  if (form === 'Traufhütte') {
    p.place(hutRoof, [0, eaves, 0], { w: l, l: w, pitch: .6, roof, wall }, 1)
  } else {
    const setback = Number(form === 'Giebelschopf')
    p.place(hutRoof, [0, eaves, -setback], { w, l: l - setback, pitch: setback ? .8 : 1, roof, wall })
    const gableZ = l - 2 * setback
    // A little loft window catches light above the lower kitchen and the projecting porch roof.
    p.cell(0, eaves + 1, gableZ, B.BirchWindow + p.rotation % 2)
    if (setback) {
      // The trail can descend a whole tread onto the doorstep, requiring a fourth block of clearance.
      p.box(-w, 4, l, w, 4, l, roof.deck)
      p.box(-w, 4, l + 1, w, 4, l + 1, roof.pitch + (p.rotation + 2) % 4)
    }
  }

  // Keep the firewood and the milk crock off the walking line on the sheltered doorstep.
  p.cell(1 - w, 1, l + 1, B.SplitFirewood + p.rotation % 2)
  p.cell(w - 1, 1, l + 1, B.CeramicJug)
  return eaves
}

/** A masonry throat and a thin stone cap, set to one side of the ridge. */
export function hutHearth(p: IslandPrefab, x: number, z: number, eaves: number) {
  p.cell(x, 0, z, B.GraniteAshlar)
  p.cell(x, 1, z, B.Campfire)
  p.box(x, 1, z - 1, x, eaves, z - 1, B.GraniteAshlar)
  p.box(x, 3, z, x, eaves + 3, z, B.SlateAshlar)
  p.cell(x, eaves + 4, z, B.StoneHalf)
}
