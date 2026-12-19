import { GENERATOR_VERSION, chunkOf, type Vec3 } from '../src/world/grid'
import { moonBiomes, type MoonBiome } from '../src/world/moon/biomes'
import type { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { Terrain } from '../src/world/terrain'
import { defineScene, type SceneView } from '../tools/scenes/scene'
import eisnadeln from './moon-views/eisnadeln'
import glutgraeben from './moon-views/glutgraeben'
import kratermeer from './moon-views/kratermeer'
import type { MoonViews } from './moon-views/moon-views'
import prismenhain from './moon-views/prismenhain'
import rostplateaus from './moon-views/rostplateaus'

const cameras: Record<MoonBiome, MoonViews> = { kratermeer, eisnadeln, glutgraeben, prismenhain, rostplateaus }

/** Highest lift of a camera; a steeper look down would hide the site behind its own roof. */
const LIFT = 8

/** The highest ground within one block of a spot, so that a sight line keeps clear of what it only brushes. */
function ceiling(terrain: Terrain, x: number, z: number) {
  const around = [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dz => terrain.surface(Math.floor(x) + dx, Math.floor(z) + dz)))
  return Math.max(...around) + 2
}

/** Raise an outdoor eye until no hill stands between it and the site; eyes inside a site stay where they are. */
function raised(terrain: Terrain, site: IslandPrefab, [x, y, z]: Vec3, target: Vec3): Vec3 {
  const inside = (px: number, pz: number) => px >= site.minX && px <= site.maxX + 1 && pz >= site.minZ && pz <= site.maxZ + 1
  let height = y
  const steps = Math.ceil(Math.hypot(target[0] - x, target[2] - z))
  for (let step = 0; step < steps; step++) {
    const t = step / steps, px = x + (target[0] - x) * t, pz = z + (target[2] - z) * t
    if (inside(px, pz)) break
    height = Math.max(height, (ceiling(terrain, px, pz) - target[1] * t) / (1 - t))
  }
  return [x, height, z]
}

/** Give a camera a clear view with little lift, moving it closer to the site where a spike stands in between. */
function clearEye(terrain: Terrain, site: IslandPrefab, { eye, target }: SceneView): Vec3 {
  const tries = [0, .1, .2, .3, .4, .5].map(share => {
    const closer = eye.map((v, axis) => v + (target[axis] - v) * share) as Vec3
    const clear = raised(terrain, site, closer, target)
    return { clear, lift: clear[1] - closer[1] }
  })
  return (tries.find(({ lift }) => lift <= LIFT) ?? tries.reduce((best, next) => next.lift < best.lift ? next : best)).clear
}

export default defineScene(parameters => {
  const biome = parameters.choice('biom', 'kratermeer', Object.keys(moonBiomes) as MoonBiome[])
  const seed = `Selene-${parameters.integer('seed', 7, 0, 1000)}`
  const terrain = new Terrain(seed, GENERATOR_VERSION, 512, 'oval', biome)
  const site = terrain.prefabs[parameters.integer('fundort', 0, 0, Math.max(0, terrain.prefabs.length - 1))]
  if (!site) throw new Error('Auf diesem Mond steht kein Fundort.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = site.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const chunks = (from: number, to: number) => [Math.max(-16, chunkOf(from) - 3), Math.min(15, chunkOf(to) + 3)] as [number, number]
  const { width, length } = site.design.profile
  const span = Math.max(width * 2, length * 2, site.topY - site.y) + 8
  const middle: Vec3 = [site.x + .5, (site.y + site.topY) / 2, site.z + .5]
  const from = (dx: number, rise: number, dz: number): Vec3 => {
    const [ox, , oz] = site.world(0, 0, 0), [wx, , wz] = site.world(dx, 0, dz)
    const x = middle[0] + wx - ox, z = middle[2] + wz - oz
    return [x, Math.max(site.y + rise, terrain.surface(Math.round(x), Math.round(z)) + 4), z]
  }
  return {
    island: { seed, width: 512, shape: 'oval', biome }, lod: 'high', detailDistance: 6,
    chunks: { x: chunks(site.minX, site.maxX), z: chunks(site.minZ, site.maxZ) },
    expected: { truhen: true },
    build({ world }) {
      return {
        fundort: site.design.name, fundorte: terrain.prefabs.map(({ design }, i) => `${i} ${design.name}`).join(' · '),
        anker: [site.x, site.y, site.z].join(' / '), richtung: site.bearing,
        varianten: Array.from(site.configuration, ([name, value]) => `${name} ${value}`).join(' · '),
        truhen: site.chests.every(({ at }) => world.chests.hasItems(at)),
      }
    },
    views: [
      { name: 'schraeg', eye: from(span * .62, span * .55, span * .85), target: middle },
      { name: 'front', eye: from(0, span * .22, span * 1.05), target: middle },
      { name: 'rueckseite', eye: from(-span * .7, span * .5, -span * .8), target: middle },
      ...cameras[biome][site.design.id]?.(at, site) ?? [],
    ].map(view => ({ ...view, eye: clearEye(terrain, site, view) })),
  }
})
