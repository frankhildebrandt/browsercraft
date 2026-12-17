import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import type { IslandPrefab } from '../../island-prefab'
import { courtWing, type CourtUse } from '../../parts/crown-fort/court-wing'
import { crownRamparts } from '../../parts/crown-fort/ramparts'
import { crownThroneHall } from '../../parts/crown-fort/throne-hall'

/** Continue the paved gate approach down to the surrounding ground. */
function gateRoad(p: IslandPrefab, front: number) {
  for (let z = front + 1; z <= front + 2; z++) {
    for (let x = -2; x <= 2; x++) {
      p.post(x, 0, z, Block.MossedAshlar)
      p.cell(x, 0, z, Block.CrownPaving)
    }
  }
  const tread = Block.CrownStairs + (p.rotation + 2) % 4
  for (let step = 0; step < 12; step++) {
    const z = front + 3 + step, y = -step
    if ([-1, 0, 1].every(x => p.ground(x, z) >= y)) {
      p.access(0, z)
      return
    }
    for (const x of [-1, 0, 1]) {
      p.post(x, y - 1, z, Block.MossedAshlar)
      p.cell(x, y, z, tread)
    }
  }
}

export default definePrefab({
  lore: { stories: [
    'Der letzte Wächter der Dornkrone stellte seinen Helm zwischen die Dornen. Im Frühjahr zog dort ein Vogel seine Jungen groß. Keiner der Rückkehrer brachte es über sich, den Helm abzunehmen.',
  ] },
  id: 'kronenfall-feste', name: 'Feste Dornkrone', site: 'field',
  family: 'crown-fort', landmark: true, profile: { width: 16, length: 14, height: 15, groundProbeReach: 19, maxGroundRelief: 9 },
  trimOffset: 0 }, p => {
  const { width: w, length: l } = p
  const curtain = p.appearance('Ringmauer', [5, 6, 7])
  const tower = p.appearance('Torwacht', [9, 11])
  const hall = p.appearance('Saalzustand', ['Gedeckter Thronsaal', 'Offener Dachstuhl', 'Gebrochene Seitenwand'])
  const rooms = p.appearance('Hofräume', [3, 4, 5, 6])
  const age = p.appearance('Baualter', ['Jüngerer Amtssitz', 'Alte Grenzfeste', 'Uralter Königssitz'])
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Bemoost', 'Verfallen'])
  const side = p.appearance('Wappenkammer', ['Linker Flügel', 'Rechter Flügel']) === 'Linker Flügel' ? -1 : 1
  const breach = hall === 'Gebrochene Seitenwand' || condition === 'Verfallen'
  const tile = age === 'Jüngerer Amtssitz' ? Block.ClayRoof : age === 'Alte Grenzfeste' ? Block.CopperRoof : Block.SlateRoof
  p.foundation(w, l, Block.MossedAshlar, -1)
  p.box(-w, 0, -l, w, 0, l, Block.CrownMarl)
  p.box(-2, 0, -l, 2, 0, l + 2, Block.CrownPaving)
  p.box(-w, 1, -l, w, curtain, -l, Block.CrownAshlar)
  gateRoad(p, l)
  for (const x of [-w, w]) {
    p.box(x, 1, -l, x, curtain, l, Block.CrownAshlar)
    p.box(x, 1, -l, x, 1, l, Block.MossedAshlar)
    for (let z = -l; z <= l; z += 3) p.cell(x, curtain + 1, z, Block.CrownAshlar)
    const edge = Math.sign(x) * 3
    p.box(Math.min(x, edge), 1, l, Math.max(x, edge), curtain, l, Block.CrownAshlar)
    const towerX = Math.sign(x) * 6
    for (const side of [-2, 2]) {
      p.box(towerX + side, 1, l - 5, towerX + side, tower, l - 1, Block.CrownAshlar)
      p.box(towerX - 2, 1, l - 3 + side, towerX + 2, tower, l - 3 + side, Block.CrownAshlar)
      p.cell(towerX + side, tower + 1, l - 5, Block.CrownAshlar)
      p.cell(towerX + side, tower + 1, l - 1, Block.CrownAshlar)
    }
    p.box(towerX - 2, tower, l - 5, towerX + 2, tower, l - 1, Block.CrownPaving)
    p.box(towerX, 1, l - 5, towerX, 3, l - 5, Block.Air)
    p.box(towerX, 1, l - 2, towerX, tower + 1, l - 2, Block.IronLadder + p.rotation)
    p.cell(towerX, tower + 1, l - 1, Block.CrownAshlar)
    p.cell(towerX, tower + 2, l - 1, Block.WardLantern)
    p.cell(towerX, 4, l, Block.BrambleRelief)
  }
  if (breach) {
    p.box(w, 3, -7, w, curtain + 1, -4, Block.Air)
    p.box(w - 1, 1, -7, w - 1, 1, -5, Block.MossedAshlar)
  }
  p.box(-3, curtain - 1, l, 3, curtain + 1, l, Block.CrownAshlar)
  p.cell(0, curtain + 2, l, Block.BrambleRelief)
  p.cell(-3, 1, l - 1, Block.WardLantern)
  p.cell(3, 1, l - 1, Block.WardLantern)
  crownThroneHall(p, { breach, tile: hall === 'Gedeckter Thronsaal' ? tile : undefined })
  const bays = [[side, -l + 5], [-side, l - 5], [side, 0], [-side, 0], [-side, -l + 5], [side, l - 5]]
  const uses: readonly CourtUse[] = ['treasury', 'stores', 'charts', 'kitchen', 'mess', 'smithy']
  for (const [i, [bank, z]] of bays.slice(0, rooms).entries()) {
    const x = bank * (w - 5)
    p.box(0, 0, z, x, 0, z, Block.CrownPaving)
    p.place(courtWing, [x, 0, z], { use: uses[i], tile, weathered: condition !== 'Gepflegt',
      count: 2 + Math.floor(p.roll(335, bank, z) * 4) }, bank < 0 ? 3 : 1)
  }
  crownRamparts(p, curtain, breach)
})
