import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { entranceSteps } from '../../parts/entrance-steps'
import { slateGable } from '../../parts/slate-gable'

export default definePrefab({
  lore: { stories: [
    'Hier dankte ein Bauer einst mit leeren Händen für seine Ernte. Er hatte alles an hungernde Nachbarn gegeben. Seitdem bringen die Leute zur Kapelle eine leere Schale mit.',
  ] },
  id: 'kronenfall-kapelle', name: 'Kapelle der stillen Ernte', site: 'field',
  family: 'crown-chapel', landmark: true, profile: { width: 6, length: 8, height: 12, groundProbeReach: 11 },
  trimOffset: 1 }, p => {
  const { width: w, length: l } = p
  const roof = p.appearance('Schieferdach', ['Geschlossen', 'Seitenschiff offen'])
  const naves = p.appearance('Fensterachsen', [2, 3])
  const glass = Block.PilgrimWindow + (p.rotation + 1) % 2
  p.foundation(w, l, Block.MossedAshlar, -1)
  p.box(-w, 0, -l, w, 0, l, Block.CrownPaving)
  p.box(-1, 0, -l, 1, 0, l + 2, Block.MossedAshlar)
  p.place(entranceSteps, [-1, 0, l + 2], { width: 2 })
  p.box(-w, 1, -l, w, 6, -l, Block.CrownAshlar)
  p.box(-1, 2, -l, 1, 5, -l, Block.PilgrimWindow + p.rotation % 2)
  p.box(-w, 1, l, w, 6, l, Block.CrownAshlar)
  p.box(-1, 1, l, 1, 3, l, Block.Air)
  p.cell(0, 5, l, Block.BrambleRelief)
  for (const x of [-w, w]) {
    p.box(x, 1, -l, x, 6, l, Block.CrownAshlar)
    p.box(x, 1, -l, x, 1, l, Block.MossedAshlar)
    for (let lane = 0; lane < naves; lane++) {
      const z = -l + 3 + lane * 5
      p.box(x, 3, z, x, 5, z + 1, glass)
      p.box(x + Math.sign(x), 0, z - 1, x + Math.sign(x), 3, z - 1, Block.MossedAshlar)
    }
    for (const z of [-4, 0, 4]) p.box(x - Math.sign(x) * 3, 1, z, x - Math.sign(x), 1, z, Block.WoodenSeat)
    p.cell(x - Math.sign(x), 1, -l + 2, Block.WardLantern)
  }
  p.box(-2, 1, -l + 1, 2, 1, -l + 2, Block.MossedAshlar)
  p.cell(0, 2, -l + 1, Block.BrambleRelief)
  p.place(slateGable, [0, 0, 0], { width: w, length: l, eaves: 7, breach: roof === 'Seitenschiff offen' })
})
