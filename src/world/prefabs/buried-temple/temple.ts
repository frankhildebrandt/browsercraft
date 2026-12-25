import { Block as B, Item } from '../../block-ids'
import type { PrefabBuilder } from '../island/prefab-builder'
import { definePrefab } from '../island/prefab-design'

/** Extent in the local frame. The facade stands at z = 0 and looks along +z into the caves. */
export const TEMPLE = { half: 9, back: -19, front: 9, height: 16, mouth: [0, 5, 6] } as const

const HALL = { half: 6, back: -12, height: 6 } as const
const TREASURY = { half: 3, back: -17, front: -14 } as const

/** Cut from living rock around a forecourt that the natural passage opens into. */
export const buriedTemple = definePrefab({
  id: 'buried-temple', name: 'Verschütteter Felsentempel', family: 'ancient-temple', site: 'field',
  landmark: true, underground: true, trimOffset: 0,
  profile: { width: 19, length: 28, height: 16, groundProbeReach: 1 },
  lore: { stories: [
    'Die Steinmetze begannen oben an der Urne und arbeiteten sich nach unten. Wer unten eine Säule verpfuschte, konnte nur noch behaupten, sie sei so gewollt.',
    'Als der Berg rutschte, waren alle beim Markt. Seitdem sagen die Alten, man solle nie zu fromm sein, um einkaufen zu gehen.',
    'Hinter dem Altar steht eine Wand, vor der die Lampen nie flackern. Dahinter soll es ganz still sein. Oder jemand hat dort nur sehr gründlich abgedichtet.',
  ] },
}, p => {
  const stone = p.appearance('Gestein', ['Rosenfels', 'Kalkstein', 'Sandstein'])
  const rock = { Rosenfels: B.Terracotta, Kalkstein: B.LimestoneAshlar, Sandstein: B.SandstoneAshlar }[stone]
  forecourt(p, rock)
  hall(p, rock)
  treasury(p)
  facade(p, rock)
})

/** A vaulted cavity with a level floor in front of the facade. */
function forecourt(p: PrefabBuilder, rock: number) {
  const { half, front, height } = TEMPLE
  p.box(-half, -1, -1, half, 0, front, rock)
  for (let y = 1; y <= height; y++) {
    const inset = Math.max(0, Math.ceil((y - 9) * .8))
    p.box(1 + inset - half, y, 1, half - 1 - inset, y, front - Math.ceil(inset / 2), B.Air)
  }
  p.box(-1, 0, 1, 1, 0, front, B.RunePavement)
  for (const x of [-7, 7]) {
    p.box(x, 1, 5, x, 2, 5, B.SandstoneCarving)
    p.cell(x, 3, 5, B.CopperLantern)
  }
}

/** Two storeys of columns under a broken pediment with a round pavilion between its halves. */
function facade(p: PrefabBuilder, rock: number) {
  const { half, height } = TEMPLE
  p.box(-half, 1, -1, half, height, 0, rock)
  for (const x of [-7, -3, 3, 7]) {
    p.box(x, 1, 1, x, 6, 1, B.LimeRib)
    p.cell(x, 7, 1, B.SandstoneCarving)
  }
  p.box(-8, 8, 1, 8, 8, 1, B.StuccoCornice)
  for (const side of [-1, 1]) {
    for (const x of [4, 7]) p.box(side * x, 9, 1, side * x, 11, 1, B.LimeRib)
    p.box(side * 3, 12, 1, side * 7, 12, 1, B.StuccoCornice)
    p.box(side * 4, 13, 1, side * 6, 13, 1, B.SandstoneCarving)
    p.cell(side * 5, 10, 0, B.TotemEye)
    p.box(side * 5, 2, 0, side * 5, 4, 0, B.CutStone)
  }
  p.box(-1, 9, 1, 1, 12, 1, B.LimeRib)
  p.cell(0, 10, 1, B.LitCryptLantern)
  p.box(-1, 13, 1, 1, 13, 1, B.StuccoCornice)
  p.cell(0, 14, 1, B.MemorialFinial)
  for (const x of [-5, 5]) p.cell(x, 9, 1, B.CopperLantern)
  p.box(-1, 1, -1, 1, 4, 0, B.Air)
  p.box(-1, 5, 0, 1, 5, 0, B.CarvedKeystone)
}

function hall(p: PrefabBuilder, rock: number) {
  const { half, back, height } = HALL
  p.box(-half - 1, -1, back - 1, half + 1, height + 1, -2, rock)
  p.box(-half, 1, back, half, height, -2, B.Air)
  p.box(-1, 0, back, 1, 0, -2, B.RunePavement)
  for (const x of [-4, 4]) for (const z of [-4, -7, -10]) {
    p.box(x, 1, z, x, height, z, B.LimeRib)
    p.cell(x, height, z, B.SandstoneCarving)
  }
  for (const x of [-half, half]) for (const z of [-5, -9]) p.cell(x, 3, z, B.CopperLantern)
  p.box(-2, 1, back + 1, 2, 1, back + 2, B.SandstoneAshlar)
  p.box(-1, 1, -8, 1, 1, -4, B.RedCarpet)
  for (const x of [-2, 2]) p.cell(x, 2, back + 2, B.CopperLantern)
  p.cell(0, 2, back + 2, B.BronzeMedallion)
  for (const x of [-half, half]) p.cell(x, 1, back, B.CeramicJug)
}

/** The store behind the back wall. A pivoting panel in the corner beside the altar leads in. */
function treasury(p: PrefabBuilder) {
  const { half, back, front } = TREASURY
  const door = 3
  p.box(-half - 2, 0, back - 1, half + 2, 4, HALL.back - 1, B.CutStone)
  p.box(-half, 1, back, half, 3, front, B.Air)
  for (const y of [1, 2]) p.cell(door, y, HALL.back - 1, B.TurningWall + (p.rotation + 2) % 4 + (y === 2 ? 8 : 0))
  p.cell(0, 3, back + 1, B.CopperLantern)
  p.treasure(0, 1, back, [{ id: Item.GoldIngot, count: 4 }, { id: Item.Diamond, count: 1 }, { id: B.TurningWall, count: 2 }])
  p.treasure(-half, 1, back, [{ id: Item.SilverIngot, count: 5 }, { id: B.Dripstone, count: 12 }])
  p.cell(half, 1, back, B.OssuaryRelief)
}
