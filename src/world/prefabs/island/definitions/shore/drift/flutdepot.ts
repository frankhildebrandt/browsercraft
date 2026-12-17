import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beachFind } from '../../../parts/beach-find'

export default definePrefab({
  lore: { stories: [
    'Das Flutdepot legte eine Sammlerin für magere Winter an. Nach ihrem Tod fand das Dorf für jeden Balken einen Namen im Verzeichnis. Es waren die Namen derer, die ihn brauchen würden.',
  ] },
  id: 'drift-2', name: 'Flutdepot', family: 'drift', site: 'shore',
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 5,
    maxGroundRelief: 5, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 1,
}, p => {
  const { side, timber } = beachFind(p)
  const w = p.appearance('Stapelbreite', [2, 3, 4])
  for (const x of [-w, -1, 1, w]) {
    p.post(x, 0, 0, Block.FjordShingle)
    p.post(x, 0, 2, Block.FjordShingle)
    p.box(x, 1, 0, x, 1, 2, p.palette.wood)
  }
  for (const z of [0, 1, 2]) {
    p.box(-w, 2, z, -1, 2, z, timber)
    p.box(1, 2, z, w, 2, z, timber)
  }
  p.box(-w, 3, 1, -1, 3, 1, Block.Driftwood)
  p.cell(1, 3, 1, Block.RopeCoil)
  p.treasure(side, 1, -1, [{ id: Block.RopeCoil, count: 1 }, { id: timber, count: w }])
})
