import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beaconLanding } from '../../../parts/beacon-landing'

export default definePrefab({
  lore: { stories: [
    'Die Tonne trug eine Glocke, die alle beim Namen kannten. Als sie verstummte, fuhr die Lotsin selbst hinaus. Ein Netz hielt den Klöppel fest und darunter hing noch ein Delfin.',
  ] },
  id: 'beacon-2', name: 'Rote Untiefentonne', family: 'beacon', residents: ['warden'], site: 'shallows',
  profile: { width: 3, length: 3, height: 7, groundProbeReach: 5, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 1,
}, p => {
  const h = p.appearance('Glockenstuhl', [4, 5, 6])
  beaconLanding(p, 2, -2, 3, Block.TarredTimber)
  for (const x of [-1, 1]) p.post(x, h, -1, Block.FlemishBrick)
  p.box(-1, h, -1, 1, h, -1, Block.CopperPanel)
  p.cell(0, h - 1, -1, Block.ShipBell)
  p.cell(0, h + 1, -1, Block.SeaBeacon)
  p.box(-1, 2, -1, 1, 2, -1, Block.CoralCeramic)
  p.box(-1, 1, -1, 1, 1, -1, Block.Terracotta)
  p.cell(-2, 1, 0, Block.RescueReel)
  p.treasure(1, 1, 1, [{ id: Item.CopperIngot, count: 2 }, { id: Block.RopeCoil, count: 1 }])
})
