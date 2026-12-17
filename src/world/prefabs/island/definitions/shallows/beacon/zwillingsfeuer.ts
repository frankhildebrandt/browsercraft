import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beaconLanding } from '../../../parts/beacon-landing'

export default definePrefab({
  lore: { stories: [
    'Zwei Schwestern hüteten je eines der Feuer. Bei Nebel zündete jede erst an, wenn sie die andere rufen hörte. Einmal blieb der Ruf aus und gerade das rettete ein Leben.',
  ] },
  id: 'beacon-5', name: 'Zwillingsfeuer', family: 'beacon', residents: ['warden'], site: 'shallows',
  profile: { width: 4, length: 3, height: 9, groundProbeReach: 6, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 4,
}, p => {
  const w = p.appearance('Feuerabstand', [2, 3, 4])
  const lead = p.appearance('Hohes Feuer', ['Links', 'Rechts']) === 'Links' ? -w : w
  beaconLanding(p, w, -2, 3, p.palette.wood)
  for (const x of [-w, w]) {
    const h = x === lead ? 7 : 4
    p.post(x, h, -1, Block.LimestoneAshlar)
    p.box(x, h - 2, -1, x, h - 1, -1, x === lead ? Block.CoralCeramic : Block.GreenCeramic)
    p.cell(x, h + 1, -1, Block.SeaBeacon)
    p.cell(x, h + 2, -1, Block.BrassPanel)
  }
  p.box(-w, 1, -2, w, 1, -2, Block.IronFence)
  p.cell(-1, 1, 1, Block.ShipBell)
  p.treasure(1, 1, 1, [{ id: Item.Glass, count: 2 }, { id: Block.RopeCoil, count: 1 }])
})
