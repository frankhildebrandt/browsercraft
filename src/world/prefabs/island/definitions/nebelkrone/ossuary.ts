import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { entranceSteps } from '../../parts/entrance-steps'
import { lancet } from '../../parts/lancet'

export default definePrefab({
  lore: { stories: [
    'Unter den Arkaden redete der junge Wächter mit den Toten, damit er wach blieb. Eines Nachts antwortete ein Kind aus einer Nische. Er brachte es noch vor Tagesanbruch nach Hause.',
  ] },
  id: 'nebelkrone-ossuary', name: 'Arkaden der Stille', site: 'field',
  family: 'necropolis-ossuary', landmark: true, profile: { width: 9, length: 9, height: 15, groundProbeReach: 12 }, trimOffset: 0 }, p => {
  const { width: w, length: l } = p
  const bays = p.appearance('Arkaden', [2, 3])
  const bell = p.appearance('Innenhof', ['Glockengarten', 'Lichtergang']) === 'Glockengarten'
  p.foundation(w, l, Block.GraveShale, -1)
  p.box(-w, 0, -l, w, 0, l, Block.CryptMasonry)
  p.box(-2, 0, -l + 2, 2, 0, l, Block.RunePavement)
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
  p.place(lancet, [0, 1, l], { halfSpan: 4, shoulder: 4 })
  p.box(-w, 1, -l, w, 4, -l, Block.CryptMasonry)
  p.box(-w, 4, -l, w, 4, -l, Block.OssuaryRelief)
  for (const x of [-w + 2, w - 2]) for (let bay = 0; bay < bays; bay++) {
    const z = (bay - 1) * 5
    p.place(lancet, [x, 1, z], { halfSpan: 2, shoulder: 4 }, 1)
    p.cell(x, 2, z - 2, Block.Witchglass)
    p.cell(x - Math.sign(x), 1, z, Block.OssuaryRelief)
  }
  p.box(-2, 1, -l + 2, 2, 1, -l + 4, Block.ArcadePier)
  p.cell(0, 2, -l + 3, bell ? Block.MourningBell : Block.Witchglass)
})
