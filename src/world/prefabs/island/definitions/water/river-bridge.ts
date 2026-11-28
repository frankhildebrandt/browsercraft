import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { prefabProfiles } from '../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Der erste Fährmann verlor mit der Brücke seine Arbeit. Die Zimmerleute gaben ihm den Schlüssel zum Geräteschuppen. Niemand kannte die Stellen besser, an denen die Strömung an den Pfeilern nagte.',
  ] },
  id: 'river-bridge', name: 'Flussbrücke', family: 'river-bridge', site: 'shore',
  profile: prefabProfiles.roomy, trimOffset: 2 }, bridge => {
  const { halfWidth: w, halfLength: l } = bridge.fit!
  const stone = bridge.appearance('deck', ['timber', 'stone']) === 'stone'
  const deck = stone ? bridge.palette.stone : bridge.palette.wood
  const rail = stone ? Block.StoneFence : Block.OakFence
  bridge.box(-w, 0, -l, w, 0, l, deck)
  for (const z of [-l, l]) for (let x = -w; x <= w; x++) bridge.post(x, -1, z, bridge.palette.stone)
  for (const x of [-w, w]) {
    bridge.box(x, 1, -l + 1, x, 1, l - 1, rail)
    for (const z of [-l + 1, l - 1]) {
      bridge.cell(x, 1, z, stone ? bridge.palette.trim : bridge.palette.beam)
      bridge.lantern(x, 2, z)
    }
    for (const z of [-l + 2, l - 2]) bridge.post(x, -1, z, bridge.palette.stone)
  }
})
