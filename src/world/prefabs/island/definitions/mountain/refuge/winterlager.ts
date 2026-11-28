import { Block, Item } from '../../../../../block-ids'
import { doorKinds } from '../../../../../construction'
import { refugeHearth, refugeShell } from '../../../parts/mountain-refuge'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Ein Junge grub sein erstes Winterlager zu niedrig. Die Erwachsenen krochen trotzdem hinein. Am Morgen hatte der Sturm alle höheren Zelte abgetragen.',
  ] },
  id: 'refuge-6', name: 'Winterlager', family: 'refuge', residents: ['warden'], site: 'mountain',
  profile: { width: 4, length: 4, height: 7, groundProbeReach: 7, maxGroundRelief: 10,
    faceUphill: 'back', requiresAccess: true }, trimOffset: 5,
}, p => {
  const w = (p.appearance('Breite', [7, 9]) - 1) / 2
  const l = (p.appearance('Länge', [7, 9]) - 1) / 2
  const entry = p.appearance('Grundriss', ['Stube', 'Stube mit Windfang']) === 'Stube mit Windfang'
  const repaired = p.appearance('Erhaltungszustand', ['Gepflegt', 'Ausgebessert']) === 'Ausgebessert'
  const copper = p.appearance('Dachdeckung', ['Schieferplatten', 'Kupferdeckung']) === 'Kupferdeckung'
  const mats = p.appearance('Liegeplätze', [2, 3])
  const side = p.appearance('Kaminseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const { wood, food } = p.palette
  const door = doorKinds.find(kind => kind.timber.boards === wood) ?? doorKinds[0]
  const facing = (2 + p.rotation) % 4
  refugeShell(p, { halfWidth: w, halfLength: l, tile: copper ? Block.CopperRoof : Block.SlateRoof,
    flatCourse: copper ? Block.CopperPanel : Block.BlueSlate, timber: false, repaired })
  p.box(1 - w, 1, l, w - 1, 2, l, wood)
  p.cell(0, 1, l, door.stateId(facing, false, false))
  p.cell(0, 2, l, door.stateId(facing, false, true))
  p.cell(-side * w, 2, 0, Block.StoneWindow + (p.rotation + 1) % 2)
  if (entry) {
    p.box(1 - w, 1, l - 2, w - 1, 3, l - 2, wood)
    p.box(-1, 1, l - 2, 1, 2, l - 2, Block.Air)
  }
  const hearthX = side * (w - 1)
  refugeHearth(p, hearthX, 1 - l)
  p.cell(hearthX, 1, 3 - l, Block.StoneHalf)
  p.cell(hearthX, 1, l - 1, Block.CeramicJug)
  for (let z = 1; z <= mats; z++) p.cell(-hearthX, 1, z - l, Block.BlueCarpet)
  p.treasure(-hearthX, 1, l - 1, [{ id: Item.Firestarter, count: 1 },
    { id: Block.Coal, count: repaired ? 2 : 4 }, { id: food.item, count: 3 }])
})
