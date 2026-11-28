import { Block, Item } from '../../../../../block-ids'
import type { PrefabBuilder } from '../../../prefab-builder'
import { definePrefab } from '../../../prefab-design'
import { approach } from '../../../parts/regional/fittings'

type Lintel = 'Ganz' | 'Gestuft' | 'Gebrochen'

export default definePrefab({
  lore: { stories: [
    'Eine Bäuerin säte erst, wenn Licht durch das Tor auf ihre Schwelle fiel. Beim Umbau verschob man den Stein. Ihre leere Saatfurche überzeugte den Rat, ihn zurückzustellen.',
  ] },
  id: 'monument-1', name: 'Sonnentor', family: 'monument', site: 'field',
  profile: { width: 5, length: 4, height: 6, groundProbeReach: 7, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const { width: w, length: l } = p
  const form = p.appearance('Torform', ['Steinjoch', 'Portalhof', 'Gebrochener Sturz'])
  const locked = p.appearance('Fundzugang', ['Offene Nische', 'Lichtschloss']) === 'Lichtschloss'
  const color = p.appearance('Fensterglas', ['Bernstein', 'Violett', 'Waldgrün'])
  const side = p.appearance('Fundseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const glass = color === 'Bernstein' ? Block.RootAmberGlass : color === 'Violett' ? Block.RootVioletGlass : Block.RootGreenGlass
  const stone = p.appearance('Bauart', ['Heller Kalkstein', 'Roter Sandstein']) === 'Heller Kalkstein'
    ? Block.LimestoneAshlar : Block.SandstoneAshlar
  p.foundation(w, l, stone)
  p.box(-w, 1, -l, w, 6, l, Block.Air)
  p.box(-1, 0, -l, 1, 0, l, Block.TideMosaic)
  for (const z of [-l, 0, l]) p.cell(0, 0, z, Block.CompassMosaic)

  const lintel: Lintel = form === 'Gebrochener Sturz' ? 'Gebrochen' : form === 'Portalhof' ? 'Gestuft' : 'Ganz'
  p.place(sunPortal, [0, 0, l - 1], { stone, lintel })
  if (form === 'Portalhof') p.place(sunPortal, [0, 0, 1 - l], { stone, lintel: 'Ganz' }, 2)
  p.place(sunCache, [side * (w - 1), 0, -2], { stone, glass, locked, crystals: 1 + Math.floor(p.roll(40) * 3) })
  p.cell(-side * (w - 2), 1, 1, Block.OxidizedCopper)
  p.cell(-side * (w - 2), 2, 1, Block.MemorialFinial)
  approach(p, l + 1)
})

/** Frame the road with a carved stone lintel and intact jambs. */
function sunPortal(p: PrefabBuilder, { stone, lintel }: { stone: number; lintel: Lintel }) {
  for (const x of [-2, 2]) {
    p.cell(x, 1, 0, Block.TideLimestone)
    p.box(x, 2, 0, x, 4, 0, stone)
  }
  if (lintel === 'Gebrochen') {
    p.box(-2, 5, 0, -1, 5, 0, stone)
    p.cell(-1, 5, 0, Block.SandstoneCarving)
    p.cell(2, 1, 1, Block.StoneHalf)
    return
  }
  p.box(-1, 4, 0, 1, 4, 0, stone)
  p.cell(0, 4, 0, Block.SandstoneCarving)
  if (lintel === 'Ganz') p.box(-2, 5, 0, 2, 5, 0, stone)
  else p.box(-1, 5, 0, 1, 5, 0, Block.SunstoneBrick)
  p.cell(0, 6, 0, Block.BronzeMedallion)
}

/** Put the votive goods behind an optional light lock away from the public passage. */
function sunCache(p: PrefabBuilder, { stone, glass, locked, crystals }: {
  stone: number; glass: number; locked: boolean; crystals: number
}) {
  p.box(-1, 1, -2, 1, 3, -2, stone)
  for (const x of [-1, 1]) {
    p.box(x, 1, -1, x, 3, 0, stone)
    p.cell(x, 2, -1, glass + (p.rotation + 1) % 2)
  }
  p.box(-1, 4, -2, 1, 4, 0, Block.SunstoneBrick)
  p.cell(0, 3, 0, locked ? Block.SolarLock : Block.CompassMosaic)
  if (locked) p.cell(0, 1, 0, Block.SunstoneBrick)
  p.treasure(0, 1, -1, [{ id: Item.Sunprism, count: 1 }, { id: Item.Crystal, count: crystals }])
}
