import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { tier } from '../../../parts/tier'

export default definePrefab({
  id: 'summit-marker-7', name: 'Wolkenobelisk', family: 'summit-marker', site: 'mountain',
  profile: prefabProfiles.wide, trimOffset: 6,
}, prefab => {
  const cairnCount = 1
  for (let i = 0; i < cairnCount; i++) {
    const x = (i - Math.floor(cairnCount / 2)) * 3
    const z = Math.floor(prefab.roll(12, i) * prefab.length) - 1
    prefab.post(x, 1, z, prefab.palette.stone)
    prefab.place(tier, [x, 0, z], { halfWidth: i === 0 ? 2 : 1, height: prefab.height - i })
    if (i === 0) prefab.cell(x, prefab.height + 1, z, Block.SurveyStone)
  }
})
