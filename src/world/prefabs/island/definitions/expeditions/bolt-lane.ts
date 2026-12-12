import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { boltLane } from '../../parts/bolt-lane/lane'
import { fitHill } from '../../parts/bolt-lane/plan'

const frames = { Zeder: Block.CedarLog, Feuerstein: Block.Flint, Ziegel: Block.Brick } as const

export default definePrefab({
  id: 'expedition-bolt-lane', name: 'Riegelgasse im Kreidehang', family: 'bolt-lane', site: 'mountain',
  landmark: true, residents: ['warden', 'baker'], trimOffset: 0,
  profile: { width: 16, length: 13, height: 8, groundProbeReach: 13, maxGroundRelief: 28, faceUphill: true, requiresAccess: true },
  lore: { stories: [
    'Die Kammern sind aus dem Hang gehauen, nicht gemauert. Was herauskam, wurde unten als Kreide verkauft. So hatte jede Stube ihren Preis schon eingebracht, bevor jemand einzog.',
    'Wer von oben kommt, sieht zuerst nur vier Schlote in der Wiese. Die Ziegen wissen, welcher vom Backofen kommt, und liegen im Winter um ihn herum.',
    'An den beiden Gassen sind zehn Türen. Sechs gehen auf. Die anderen vier hat das Mädchen gemalt, und der Wächter hat sie beim Ausbau stehen lassen. Fremde klopfen meist zuerst an einer gemalten.',
  ] },
}, p => {
  const frame = frames[p.appearance('Türfassung', ['Zeder', 'Feuerstein', 'Ziegel'])]
  const side = p.appearance('Treppenseite', ['Ost', 'West']) === 'Ost' ? 1 : -1
  const landmark = p.appearance('Dachzeichen', ['Glockentürmchen', 'Hoher Backschlot'])
  const { meadow, open } = fitHill(p)
  p.place(boltLane, [0, meadow, 0], { frame, side, landmark, open })
})
