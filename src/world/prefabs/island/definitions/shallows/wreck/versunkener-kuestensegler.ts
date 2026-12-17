import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { boatFrame } from '../../../parts/boat-frame'

export default definePrefab({
  lore: { stories: [
    'Die Glocke des Küstenseglers war beim Sinken stumm geblieben. Ein Taucher brachte ihren Klöppel ans Licht. Am Jahrestag schlägt er damit nur einmal gegen den Stein am Ufer.',
  ] },
  id: 'wreck-3', name: 'Versunkener Küstensegler', family: 'wreck', site: 'shallows',
  profile: { width: 3, length: 8, height: 9, groundProbeReach: 8, minimumWaterDepth: 4 }, trimOffset: 2,
}, p => {
  const { y, side, l } = boatFrame(p, 'keel', 3, 6)
  const h = p.appearance('Großmast', [5, 7, 9])
  p.box(0, y + 1, -2, 0, y + h, -2, Block.TarredTimber)
  p.box(-2, y + h - 1, -2, 2, y + h - 1, -2, p.palette.beam)
  p.box(-side, y + 2, -2, -side, y + h - 2, -2, Block.CanvasLinen)
  p.cell(2 * side, y + h - 2, -2, Block.ShipBell)
  p.box(-1, y + 1, l - 1, 1, y + 1, l - 1, Block.PineDeck)
  p.cell(0, y + 2, l - 1, Block.ShipWheel + p.rotation)
  p.treasure(-side, y + 1, -1, [{ id: Block.ShipBell, count: 1 }, { id: Block.CanvasLinen, count: 2 }])
})
