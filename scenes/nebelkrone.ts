import { Block } from '../src/world/block-ids'
import { chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'

const sites = ['abtei', 'gruft', 'arkaden', 'warte', 'finsternis'] as const
const families = {
  abtei: 'necropolis-abbey', gruft: 'necropolis-crypt', arkaden: 'necropolis-ossuary',
  warte: 'necropolis-watch', finsternis: 'necropolis-abbey',
} as const

const details = {
  abtei: Block.OssuaryRelief, gruft: Block.CryptMasonry, arkaden: Block.RunePavement,
  warte: Block.MourningBell, finsternis: Block.Witchglass,
} as const

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

export default defineScene(parameters => {
  const name = parameters.choice('fundort', 'abtei', sites)
  const island = { seed: 'nebelkrone:Glockenmoor 1~reich', biome: 'nebelkrone', shape: 'oval', width: 512 } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const regional = terrain.prefabs.filter(p => p.design.id.startsWith('nebelkrone-'))
  const site = regional.find(p => p.design.family === families[name])!
  const { length, x, z } = site
  const deck = Number(site.configuration.get('Höhe der Galerie'))
  const depth = Number(site.configuration.get('Treppenabstieg'))
  const view: SceneView = {
    name, eye: center(site.world(-14, 7, length + 16)), target: center(site.world(0, 5, 0)),
    time: 338, weather: 'clouds', sky: 'graveSky', effect: 'wisps', weatherTime: 51,
  }
  if (name === 'abtei') {
    view.eye = center(site.world(29, 12, length + 25))
    view.target = center(site.world(0, deck + 8, 0))
    view.time = 117
    view.sky = 'quiet'
  } else if (name === 'gruft') {
    view.eye = center(site.world(0, -depth + 1.65, -3))
    view.target = center(site.world(-2, -depth + 1, -length + 1))
    view.sky = 'quiet'
  } else if (name === 'finsternis') {
    view.eye = [x - 35.5, site.y + 7, z + 31.5]
    view.target = [x + 1.5, site.y + 31, z - 1.5]
    view.time = 52
    view.weather = 'clear'
    view.sky = 'eclipse'
    view.effect = 'mist'
  } else if (name === 'warte') {
    view.eye = center(site.world(-12, 4, length + 10))
    view.target = center(site.world(0, 5, 0))
    view.weather = 'graveMist'
  }
  const cx = chunkOf(x), cz = chunkOf(z)
  const views = [view]
  if (name === 'abtei') {
    views.push({ ...view, name: 'langhaus', eye: center(site.world(0, deck + 2.8, length - 2)),
      target: center(site.world(0, deck + 7, -length)), time: 127, weather: 'clear', sky: 'quiet' })
  }
  return {
    island, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] }, lod: 'standard', detailDistance: 7,
    views,
    expected: { fundorte: 4, block: true },
    build(scene) {
      scene.advance(120)
      return { fundorte: regional.length, block: [...site.overview()].some(([cell, block]) =>
        block === details[name] && scene.world.baseAt(...cell) === block),
      name: site.design.name, konfiguration: [...site.configuration].map(pair => pair.join(' ')).join(', ') }
    },
  }
})
