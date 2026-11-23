import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { tier } from '../../../parts/tier'

export default definePrefab({
  id: 'summit-marker-6', name: 'Schneekrone', family: 'summit-marker', site: 'mountain',
  profile: prefabProfiles.roomy, trimOffset: 5,
}, prefab => {
  const shape = prefab.appearance('cairn-layout', ['scattered', 'crescent', 'spire'])
  const crownX = shape === 'scattered' ? -3 : 0
  for (const x of [-3, 0, 3]) {
    const i = x / 3 + 1
    const z = shape === 'scattered' ? Math.floor(prefab.roll(12, i) * prefab.length) - 1
      : shape === 'crescent' ? Math.abs(x) - 2 : 0
    const isCrown = x === crownX
    const height = shape === 'scattered' ? prefab.height - i
      : isCrown ? prefab.height + (shape === 'spire' ? 3 : 0) : Math.max(2, prefab.height - 3)
    prefab.post(x, 1, z, prefab.palette.stone)
    prefab.place(tier, [x, 0, z], { halfWidth: isCrown ? 2 : 1, height })
    if (isCrown) prefab.cell(x, height + 1, z, Block.SurveyStone)
  }
})
