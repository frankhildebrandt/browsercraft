import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Beim Setzen des Gipfelmals ließen die Maurer einen flachen Stein lose. Darunter lag ihre Brotzeit. Als sie Jahre später nachsahen, hatte jemand frisches Brot dort hingelegt.',
  ] },
  id: 'gipfelmal', name: 'Gipfelmal', family: 'summit-marker', site: 'mountain',
  profile: { width: 1, length: 0, height: 4, groundProbeReach: 1 }, trimOffset: 0,
}, p => {
  p.post(0, 0, 0, Block.GraniteAshlar)
  const shape = p.appearance('Gipfelmal', ['Kreuz aus Lärchenholz', 'Steinobelisk', 'Statue der Bergwacht'])
  if (shape === 'Kreuz aus Lärchenholz') {
    p.box(0, 1, 0, 0, 4, 0, Block.LarchLog)
    p.box(-1, 3, 0, 1, 3, 0, Block.LarchLog)
  } else if (shape === 'Steinobelisk') {
    p.box(0, 1, 0, 0, 3, 0, Block.GraniteColumn)
    p.cell(0, 4, 0, Block.MemorialFinial)
  } else {
    p.cell(0, 1, 0, Block.BasaltColumn)
    p.box(-1, 2, 0, 1, 2, 0, Block.GraniteAshlar)
    p.cell(0, 3, 0, Block.CarvedKeystone)
    p.cell(0, 4, 0, Block.BronzeMedallion)
  }
})
