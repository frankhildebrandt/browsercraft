import { expect, test } from 'vitest'
import { species } from '../src/game/combat/bestiary'
import { islandFauna } from '../src/game/combat/fauna'
import { CALM_DOCK, CAMP_SIZE, MobCamps, SAFE_DOCK } from '../src/game/combat/mob-camps'
import type { MobCamp } from '../src/game/combat/mob-camps'
import { GENERATOR_VERSION } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'

const SEED = 'temperate:Wildwechsel'
const terrain = new Terrain(SEED, GENERATOR_VERSION, 512, 'oval')
const [dockX, , dockZ] = terrain.dock.position
const fromDock = ({ anchor }: MobCamp) => Math.hypot(anchor[0] - dockX, anchor[2] - dockZ)
const everywhere = (camps: MobCamps) => camps.near(0, 0, 2000)
const all = everywhere(new MobCamps(terrain, SEED))
const camps = all.filter(camp => !camp.lair), lairs = all.filter(camp => camp.lair)

test('the camps of an island follow from its seed alone, whatever is asked first', () => {
  expect(camps.length).toBeGreaterThan(20)
  expect(everywhere(new MobCamps(terrain, SEED))).toEqual(all)
  // Asking for one corner first plans the same camps as asking for everything at once.
  const piecewise = new MobCamps(terrain, SEED)
  const corner = piecewise.near(120, -90, 70)
  expect(corner.length).toBeGreaterThan(0)
  expect(corner).toEqual(all.filter(({ anchor }) => Math.hypot(anchor[0] - 120, anchor[2] + 90) <= 70))
  expect(everywhere(piecewise)).toEqual(all)
  const other = everywhere(new MobCamps(terrain, `${SEED}~anders`))
  expect(other.map(camp => [camp.kind, camp.anchor])).not.toEqual(all.map(camp => [camp.kind, camp.anchor]))
})

test('every camp stands on dry land of the island with members of one species of its wildlife', () => {
  const { common, elite } = islandFauna(terrain.biome)
  expect(new Set(all.map(camp => camp.id)).size).toBe(all.length)
  for (const camp of camps) {
    const [x, y, z] = camp.anchor
    const label = `${camp.kind} at ${x}, ${z}`
    expect(terrain.edgeDistance(x, z), label).toBeGreaterThanOrEqual(5)
    expect(terrain.surface(Math.floor(x), Math.floor(z)), label).toBeGreaterThan(WATERLINE)
    expect(y, label).toBe(terrain.surface(Math.floor(x), Math.floor(z)) + 1)
    expect([...common, elite], label).toContain(camp.kind)
    const { pack, levels } = species(camp.kind)
    expect(camp.count, label).toBeGreaterThanOrEqual(pack[0])
    expect(camp.count, label).toBeLessThanOrEqual(Math.min(CAMP_SIZE, pack[1]))
    expect(camp.level, label).toBeGreaterThanOrEqual(levels[0])
    expect(camp.level, label).toBeLessThanOrEqual(levels[1])
  }
  // Several species share the island, and each square of it holds at most one camp.
  expect(new Set(camps.map(camp => camp.kind)).size).toBeGreaterThanOrEqual(3)
  for (const camp of camps) {
    const neighbours = camps.filter(other => other !== camp && Math.hypot(other.anchor[0] - camp.anchor[0], other.anchor[2] - camp.anchor[2]) < 10)
    expect(neighbours, `${camp.kind} ${camp.id}`).toEqual([])
  }
})

test('the dock is safe: no camp next to it, and around it only mobs that leave a passer-by alone', () => {
  expect(camps.every(camp => fromDock(camp) >= SAFE_DOCK)).toBe(true)
  const calm = camps.filter(camp => fromDock(camp) < CALM_DOCK)
  expect(calm.length).toBeGreaterThan(0)
  for (const camp of calm) expect(species(camp.kind).behaviour.temper, `${camp.kind} ${fromDock(camp)}`).not.toBe('hostile')
  expect(calm.every(camp => species(camp.kind).rank === 'normal')).toBe(true)
  // Farther out the hunters live.
  expect(camps.some(camp => species(camp.kind).behaviour.temper === 'hostile')).toBe(true)
})

test('mobs are stronger the farther their camp lies from the dock', () => {
  const ranged = camps.filter(camp => species(camp.kind).levels[0] < species(camp.kind).levels[1])
  expect(ranged.length).toBeGreaterThan(8)
  for (const camp of ranged) {
    // Every farther camp of the same species is at least as strong.
    const weaker = ranged.filter(other => other.kind === camp.kind && fromDock(other) > fromDock(camp) && other.level < camp.level)
    expect(weaker, `${camp.kind} ${camp.id}`).toEqual([])
  }
  const share = (camp: MobCamp) => {
    const [low, high] = species(camp.kind).levels
    return (camp.level - low) / (high - low)
  }
  const sorted = [...ranged].sort((a, b) => fromDock(a) - fromDock(b))
  const mean = (list: MobCamp[]) => list.reduce((sum, camp) => sum + share(camp), 0) / list.length
  expect(mean(sorted.slice(Math.floor(sorted.length / 2)))).toBeGreaterThan(mean(sorted.slice(0, Math.floor(sorted.length / 2))))
})

test('the boss of the island has its lair far from the dock, on level ground and away from the ordinary camps', () => {
  expect(lairs).toHaveLength(1)
  const [lair] = lairs
  const { boss } = islandFauna(terrain.biome)
  expect(lair).toMatchObject({ kind: boss, count: 1, lair: true, level: species(boss).levels[0] })
  expect(fromDock(lair)).toBeGreaterThanOrEqual(100)
  const [x, , z] = lair.anchor
  const height = terrain.surface(Math.floor(x), Math.floor(z))
  expect(height).toBeGreaterThan(WATERLINE)
  for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
    expect(Math.abs(terrain.surface(Math.floor(x) + dx, Math.floor(z) + dz) - height)).toBeLessThanOrEqual(3)
  }
  expect(camps.filter(camp => Math.hypot(camp.anchor[0] - x, camp.anchor[2] - z) < 26)).toEqual([])
  const source = new MobCamps(terrain, SEED)
  expect(source.lairsNear(x + 30, z, 40)).toEqual([lair])
  expect(source.lairsNear(x + 30, z, 20)).toEqual([])
})

test('residents know the wildlife around them: the species of nearby camps, an elite and the nearest boss', () => {
  const source = new MobCamps(terrain, SEED)
  const { elite } = islandFauna(terrain.biome)
  const [x, , z] = camps[Math.floor(camps.length / 2)].anchor
  const near = source.wildlifeNear(x, z)
  const around = camps.filter(camp => Math.hypot(camp.anchor[0] - x, camp.anchor[2] - z) <= 220)
  expect([...near.common].sort()).toEqual([...new Set(around.map(camp => camp.kind).filter(kind => kind !== elite))].sort())
  expect(near.common).not.toContain(elite)
  expect(near.elite).toBe(around.some(camp => camp.kind === elite) ? elite : undefined)
  expect(near.boss).toBe(lairs[0].kind)
  // Nothing lives out at sea, and the boss is too far away to have been heard of.
  expect(source.wildlifeNear(5000, 5000)).toEqual({ common: [], elite: undefined, boss: undefined })
  expect(source.wildlifeNear(x + 3, z, 1, 0)).toEqual({ common: [], elite: undefined, boss: undefined })
})

test('a small island keeps its calm ring and its camps in proportion', () => {
  const small = new Terrain('temperate:Kiesel', GENERATOR_VERSION, 256, 'oval')
  const [x, , z] = small.dock.position
  const found = new MobCamps(small, 'temperate:Kiesel').near(0, 0, 1000).filter(camp => !camp.lair)
  expect(found.length).toBeGreaterThan(3)
  const distance = (camp: MobCamp) => Math.hypot(camp.anchor[0] - x, camp.anchor[2] - z)
  expect(found.every(camp => distance(camp) >= SAFE_DOCK)).toBe(true)
  // The calm ring shrinks with the island, so hunters still find room on it.
  for (const camp of found.filter(camp => distance(camp) < 256 * .55 / 2)) expect(species(camp.kind).behaviour.temper).not.toBe('hostile')
  // Levels reach their top within the island instead of beyond its shore.
  const strongest = Math.max(...found.map(camp => (camp.level - species(camp.kind).levels[0]) / Math.max(1, species(camp.kind).levels[1] - species(camp.kind).levels[0])))
  expect(strongest).toBeGreaterThan(.6)
})
