import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'An das Gipfelkreuz hängte ein Träger einen verlorenen Handschuh. Im Frühjahr kam ein Mädchen mit dem zweiten herauf. So lernte sie den Weg kennen, den ihr Vater gegangen war.',
  ] },
  id: 'gipfelkreuz', name: 'Gipfelkreuz', family: 'summit-marker', site: 'mountain',
  profile: { width: 1, length: 0, height: 4, groundProbeReach: 1 }, trimOffset: 0,
}, prefab => {
  const height = prefab.height
  prefab.post(0, 0, 0, prefab.palette.stone)
  prefab.box(0, 1, 0, 0, height, 0, Block.LarchLog)
  prefab.box(-1, height - 1, 0, 1, height - 1, 0, Block.LarchLog)
})
