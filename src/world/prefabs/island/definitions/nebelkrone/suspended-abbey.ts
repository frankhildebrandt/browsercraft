import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import type { IslandPrefab } from '../../island-prefab'
import { abbeyChambers } from '../../parts/abbey/chambers'
import { abbeyNave } from '../../parts/abbey/nave'
import { planAbbey } from '../../parts/abbey/plan'

function stairway(p: IslandPrefab, landing: number, deck: number) {
  const stairs = Block.CryptStairs + (p.rotation + 2) % 4
  const width = 2
  for (let step = 0; step <= deck + 9; step++) {
    const z = landing + step
    const y = deck - step
    if ([-width, 0, width].every(x => p.ground(x, z) >= y)) {
      p.access(0, z)
      break
    }
    for (let x = -width; x <= width; x++) {
      p.post(x, y - 1, z, Block.CryptMasonry)
      p.cell(x, y, z, stairs)
    }
    if (step % 4 === 0) {
      for (const x of [-width - 1, width + 1]) {
        p.post(x, y, z, Block.ArcadePier)
        p.cell(x, y + 1, z, Block.Witchglass)
      }
    }
  }
}

export default definePrefab({
  lore: { stories: [
    'Zur Abtei stieg einst Brot in einem Korb hinauf. Als unten Hunger ausbrach, kam der Korb zum ersten Mal voller zurück. Die Mönche hatten ihren Wintervorrat geteilt.',
  ] },
  id: 'nebelkrone-abbey', name: 'Schwebende Abtei', site: 'field',
  family: 'necropolis-abbey', landmark: true, profile: { width: 13, length: 12, height: 45, groundProbeReach: 19, maxGroundRelief: 8 }, trimOffset: 1 }, p => {
  const plan = planAbbey(p)
  const spires = p.appearance('Turmform', ['Doppelnadeln', 'Kronenzinnen', 'Gestaffelte Spitzen'])
  abbeyNave(p, plan)
  abbeyChambers(p, plan)
  for (const x of [-plan.halfNave + 2, plan.halfNave - 2]) {
    const z = p.length - 1
    const tower = plan.deck + plan.eaves + (spires === 'Doppelnadeln' ? 9 : spires === 'Kronenzinnen' ? 4 : x < 0 ? 11 : 5)
    p.box(x - 1, plan.deck + 4, z - 1, x + 1, tower, z + 1, Block.CryptMasonry)
    p.box(x - 2, tower - 1, z - 2, x + 2, tower - 1, z + 2, Block.OssuaryRelief)
    if (spires === 'Kronenzinnen') {
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) p.cell(x + dx, tower + 1, z + dz, Block.ArcadePier)
    } else p.box(x, tower + 1, z, x, tower + 3, z, Block.ArcadePier)
    p.cell(x, tower + (spires === 'Kronenzinnen' ? 1 : 4), z, Block.Witchglass)
  }
  stairway(p, p.length + 1, plan.deck)
})
