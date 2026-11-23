import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import type { IslandPrefab } from '../../island-prefab'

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
    if ([-1, 0, 1].every(x => p.ground(x, z) >= y)) return
    for (const x of [-1, 0, 1]) {
      p.post(x, y - 1, z, Block.MossedAshlar)
      p.cell(x, y, z, tread)
    }
  }
}

function throneHall(p: IslandPrefab, rear: number, breach: boolean) {
  p.box(-7, 0, rear, 7, 0, -1, Block.CrownPaving)
  p.box(-1, 0, rear, 1, 0, -1, Block.BrambleRelief)
  p.box(-7, 1, rear, 7, 5, rear, Block.CrownAshlar)
  p.box(-5, 2, rear, 5, 3, rear, Block.PilgrimWindow + p.rotation % 2)
  for (const x of [-7, 7]) {
    p.box(x, 1, rear, x, breach && x > 0 ? 2 : 5, -1, Block.CrownAshlar)
    for (const z of [rear + 1, -4]) {
      p.box(x, 1, z, x, 7, z, Block.MossedAshlar)
      p.cell(x, 3, z + 1, Block.BrambleRelief)
    }
    p.box(Math.min(x, 3 * Math.sign(x)), 1, -1, Math.max(x, 3 * Math.sign(x)), 5, -1, Block.CrownAshlar)
  }
  p.box(-3, 5, -1, 3, 6, -1, Block.CrownAshlar)
  p.cell(0, 7, -1, Block.BrambleRelief)
  p.box(-7, 6, rear, 7, 6, rear + 2, Block.MossedAshlar)
  p.box(-2, 1, rear + 1, 2, 1, rear + 3, Block.CrownAshlar)
  p.box(-1, 1, rear + 4, 1, 1, rear + 4, Block.CrownStairs + (p.rotation + 2) % 4)
  p.cell(0, 2, rear + 1, Block.ThronePlinth)
  p.cell(0, 3, rear + 1, Block.BrambleRelief)
  for (const x of [-3, 3]) p.cell(x, 1, rear + 2, Block.WardLantern)
}

export default definePrefab({ id: 'kronenfall-feste', name: 'Feste Dornkrone', site: 'field',
  family: 'crown-fort', landmark: true, profile: { width: 16, length: 14, height: 15, groundProbeReach: 19, maxGroundRelief: 9 },
  trimOffset: 0 }, p => {
  const { width: w, length: l } = p
  const curtain = p.appearance('Ringmauer', [5, 6, 7])
  const tower = p.appearance('Torwacht', [9, 11])
  const breach = p.appearance('Zustand des Saals', ['Offener Dachstuhl', 'Gebrochene Seitenwand']) === 'Gebrochene Seitenwand'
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
    p.cell(towerX, tower + 1, l - 1, Block.WardLantern)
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
  throneHall(p, -l + 2, breach)
})
