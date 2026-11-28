import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { drownedPortico } from '../../../parts/drowned-portico'
import { reefChamber } from '../../../parts/reef-chamber'

const basins = ['Langbecken', 'Apsisbecken', 'Doppelbecken'] as const
const mosaics = ['Wellenband', 'Muschelrosette', 'Schachbrett'] as const

export default definePrefab({
  lore: { stories: [
    'Auf der tiefsten Bank des versunkenen Bades fand ein Taucher einen steinernen Spielwürfel. Er war an einer Seite abgeschliffen. Hier hatte einst jemand selbst beim Baden geschummelt.',
  ] },
  id: 'sunken-sanctuary-4', name: 'Versunkenes Badehaus', family: 'sunken-sanctuary', site: 'reef',
  profile: { ...prefabProfiles.grand, height: 5, maxGroundRelief: 4 }, trimOffset: 3,
}, p => {
  const w = p.width, l = p.length
  const shape = p.appearance('Beckenform', basins)
  const depth = p.appearance('Beckentiefe', [1, 2])
  const mosaic = p.appearance('Badmosaik', mosaics)
  const condition = p.appearance('Erhaltung', ['Erhaltene Einfassung', 'Abgesackte Rückwand', 'Korallenbewuchs'])
  const annex = p.appearance('Fundkammer', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  p.box(-w, 1, -l, w, 4, l, Block.Water)
  for (let z = -l; z <= l; z++) {
    for (let x = -w; x <= w; x++) {
      if (Math.abs(x) === w && Math.abs(z) === l) continue
      if (inBasin(shape, w - 3, l - 2, x, z)) {
        p.post(x, -depth, z, bathTile(mosaic, x, z))
        p.box(x, 1 - depth, z, x, 0, z, Block.Water)
      } else {
        p.post(x, 0, z, Math.abs(x) === w || Math.abs(z) === l ? Block.TideLimestone : Block.Travertine)
      }
    }
  }
  for (const x of [-1, 0, 1]) p.post(x, 0, l + 1, Block.Travertine)
  p.place(drownedPortico, [0, 0, l], { width: 2 })
  p.place(drownedPortico, [0, 0, -l], { width: 2, broken: condition === 'Abgesackte Rückwand' })
  p.box(-1, 0, l - 1, 1, 0, l - 1, Block.TideMosaic)
  for (const side of [-1, 1]) {
    p.box(side * w, 1, -l + 1, side * w, 1, l - 1, p.palette.stone)
    p.box(side * (w - 1), 1, l - 2, side * (w - 1), 1, l - 1, Block.MarbleFrieze)
    p.cell(side * w, 2, l - 1, Block.Lanternweed)
    p.cell(side * w, 2, -l + 1, condition === 'Korallenbewuchs' ? Block.FanCoral : Block.ShellRelief)
    p.cell(side * (w - 1), 1, -l, Block.CeramicJug)
  }
  for (let z = -3; z <= -1; z++) p.post(annex * (w - 3), 0, z, Block.Travertine)
  for (let x = w - 2; x <= w + 1; x++) {
    for (let z = -4; z <= 0; z++) p.post(annex * x, 0, z, Block.TideLimestone)
  }
  p.place(reefChamber, [annex * (w - 2), 0, -2], {
    room: 'depot', damaged: condition === 'Abgesackte Rückwand', pearls: 1 + Math.floor(p.roll(26) * 3), seal: Block.SluiceSeal,
  }, annex > 0 ? 3 : 1)
  p.cell(annex * (w - 1), 1, -2 + annex, Block.Lanternweed)
})

/** Leave a dry-era divider or shape an apse into the end of the submerged basin. */
function inBasin(shape: typeof basins[number], w: number, l: number, x: number, z: number) {
  if (Math.abs(x) > w || Math.abs(z) > l) return false
  if (shape === 'Doppelbecken') return x !== 0
  if (shape === 'Apsisbecken' && z < 0) return (x / w) ** 2 + (z / l) ** 2 <= 1
  return true
}

/** Lay a continuous pattern that stays legible beneath the water. */
function bathTile(mosaic: typeof mosaics[number], x: number, z: number): number {
  if (mosaic === 'Schachbrett') return (x + z) % 2 === 0 ? Block.IvoryTile : Block.SlateMosaic
  if (mosaic === 'Wellenband') return (Math.abs(x) + z) % 3 === 0 ? Block.TideMosaic : Block.IvoryTile
  if (x === 0 && z === 0) return Block.CompassMosaic
  return Math.abs(x) + Math.abs(z) <= 2 ? Block.CoralCeramic : Block.Marble
}
