import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { prefabProfiles } from '../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Die erste Hochbrücke hatte kein Geländer. Eine Seilerin knüpfte nachts eines aus ihrem ganzen Vorrat. Am Morgen lagen vor ihrer Tür Münzen von Leuten, die endlich aufrecht hinübergegangen waren.',
  ] },
  id: 'summit-bridge', name: 'Hochbrücke', family: 'summit-bridge', site: 'mountain',
  profile: prefabProfiles.grand, trimOffset: 3 }, bridge => {
  const { halfWidth: w, halfLength: l } = bridge.fit!
  const metal = bridge.appearance('railing', ['larch', 'iron']) === 'iron'
  const { stone, trim, wood, beam } = bridge.palette
  bridge.box(-w, 0, -l, w, 0, l, wood)
  for (const end of [-l, l]) {
    for (let x = -w; x <= w; x++) bridge.post(x, -1, end, stone)
    const tower = end - Math.sign(end) * 2
    for (const x of [-w, w]) bridge.box(x, 1, tower, x, 5, tower, stone)
    bridge.box(-w, 5, tower, w, 5, tower, trim)
    for (const x of [-w, w]) bridge.lantern(x, 4, tower + Math.sign(end))
  }
  for (const x of [-w, w]) {
    let previousCable = 5
    for (let z = -l + 1; z < l; z++) {
      const endDistance = l - Math.abs(z)
      bridge.cell(x, -1, z, beam)
      if (endDistance !== 2) bridge.cell(x, 1, z, metal ? Block.IronFence : Block.LarchFence)
      const cable = 2 + Math.floor(3 * (z / l) ** 2)
      if (endDistance >= 2) bridge.box(x, Math.min(cable, previousCable), z, x, Math.max(cable, previousCable), z, metal ? trim : beam)
      if ((z + l) % 11 === 0 && endDistance > 3) bridge.box(x, 1, z, x, cable, z, metal ? trim : beam)
      previousCable = cable
    }
  }
})
