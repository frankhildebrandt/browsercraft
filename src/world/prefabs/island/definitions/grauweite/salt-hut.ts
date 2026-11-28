import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { tent } from '../../parts/tent'

export default definePrefab({
  lore: { stories: [
    'Das Salz kroch den Hüttenpfählen hinauf. Eine Köchin kratzte die weiße Linie täglich ab und merkte so als Erste, dass das Wasser höher stieg als im Jahr zuvor.',
    'Bei Ebbe trafen sich hier die Muschelsammler. Wer die kleinste Muschel fand, durfte den nächsten Treffpunkt bestimmen.',
  ] },
  id: 'grauweite-salzhuette', name: 'Salzhütte auf Pfählen', site: 'shallows',
  family: 'steppe-salt-hut', landmark: true, profile: { width: 4, length: 6, height: 6, groundProbeReach: 8, waterBody: 'ocean' },
  trimOffset: 3 }, p => {
  const drying = p.appearance('Trockengestell', ['Quer', 'Längs'])
  const w = p.width, l = p.length
  for (const x of [-w, 0, w]) for (const z of [-l, -1, l]) p.post(x, 0, z, Block.AcaciaLog)
  p.box(-w, 0, -l, w, 0, l, Block.AcaciaBoards)
  p.place(tent, [0, 0, -l + 3], { halfWidth: 3, halfLength: 2, ochre: true })
  for (const x of [-w, w]) {
    p.cell(x, 1, l - 1, Block.SaltLantern)
    for (const z of [1, 4]) p.box(x, 1, z, x, 3, z, Block.AcaciaLog)
    if (drying === 'Längs') p.box(x, 3, 1, x, 3, 4, Block.WindCloth)
  }
  if (drying === 'Quer') for (const z of [1, 4]) p.box(-w, 3, z, w, 3, z, Block.WindCloth)
  p.post(-2, -1, l + 1, Block.AcaciaLog)
  p.post(-1, -1, l + 1, Block.AcaciaLog)
  p.cell(0, 1, l - 2, Block.RopeCoil)
})
