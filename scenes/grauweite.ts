import { Block } from '../src/world/block-ids'
import { chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'

const names = ['rippenrast', 'quellgarten', 'kalkgratwarte', 'salzhuette', 'wellenhof'] as const
const families = {
  rippenrast: ['steppe-fossil', Block.LimeRib],
  quellgarten: ['steppe-oasis', Block.BasinMosaic],
  kalkgratwarte: ['steppe-watch', Block.WindAshlar],
  salzhuette: ['steppe-salt-hut', Block.SaltLantern],
  wellenhof: ['steppe-drowned', Block.WaveCarving],
} as const

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

export default defineScene(parameters => {
  const view = parameters.choice('fundort', 'rippenrast', names)
  const island = { seed: 'grauweite:Windbecken 0~reich', width: 512, shape: 'oval', biome: 'grauweite' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const features = terrain.prefabs.filter(p => p.design.id.startsWith('grauweite-'))
  const [family, representative] = families[view]
  const site = features.find(p => p.design.family === family)!
  const { x, z, length } = site
  const garden = view === 'quellgarten' ? {
    rise: Number(site.configuration.get('Terrassenstufen')),
    open: parameters.choice('schieber', 'offen', ['offen', 'geschlossen']) === 'offen',
    store: (site.configuration.get('Samenlager') === 'Links' ? -1 : 1) * (site.width - 2),
  } : undefined
  const shot: SceneView = {
    name: view, eye: center(site.world(-30, 6, length + 9)), target: center(site.world(0, 4, 0)),
    time: 132, weather: 'clouds', weatherTime: 46,
  }
  switch (view) {
    case 'quellgarten': {
      shot.eye = center(site.world(-16, 14, length + 16))
      shot.target = center(site.world(0, 2, 0))
      shot.weather = 'clear'
      shot.effect = 'pollen'
      break
    }
    case 'kalkgratwarte':
      shot.eye = center(site.world(16, 8, length + 16))
      shot.target = center(site.world(0, 7, 0))
      shot.effect = 'sand'
      break
    case 'salzhuette':
      shot.eye = center(site.world(-11, 3, length + 12))
      shot.target = center(site.world(0, 1, 0))
      shot.effect = 'seaSpray'
      break
    case 'wellenhof':
      shot.eye = center(site.world(-2, 3.3, length + 4))
      shot.target = center(site.world(0, 1.8, -2))
      shot.weather = 'clear'
      break
  }
  const cx = chunkOf(x), cz = chunkOf(z)
  const range = (at: number, limit: number): [number, number] => [Math.max(-limit, at - 4), Math.min(limit - 1, at + 4)]
  const views = [shot]
  if (garden) views.push({ ...shot, name: 'quelllauf', eye: center(site.world(-2, 3.4, 4)),
    target: center(site.world(0, garden.rise, -length + 2)) },
  { ...shot, name: 'samenlager', eye: center(site.world(garden.store, 2.65, length - 4.7)),
    target: center(site.world(garden.store, 1.65, length - 1)) })
  return {
    island, chunks: { x: range(cx, 16), z: range(cz, 16) }, lod: 'standard', detailDistance: 7,
    views,
    expected: { fundorte: 5, intakt: true, unterWasser: view === 'wellenhof',
      ...(garden && { beckenAktiv: garden.open, fundkiste: true, beeteTrocken: true }) },
    build(scene) {
      if (garden?.open) scene.world.set(...site.world(0, garden.rise, -length + 3), Block.Air)
      scene.advance(120)
      return {
        fundorte: features.length, quelleAufY: terrain.lakes[0].level, name: site.design.name,
        unterWasser: scene.world.submerged(...shot.eye),
        intakt: [...site.overview()].some(([cell, block]) => block === representative && scene.world.baseAt(...cell) === block),
        konfiguration: [...site.configuration].map(entry => entry.join(' ')).join(', '),
        ...(garden && {
          beckenAktiv: waterStrength(scene.world.voxelAt(...site.world(0, 0, 1))) > 0,
          beeteTrocken: [-4, 4].every(x => waterStrength(scene.world.voxelAt(...site.world(x, 1, 1))) === 0),
          fundkiste: site.chests.some(({ at }) => scene.world.baseAt(...at) === Block.Chest && scene.world.chests.hasItems(at)),
        }),
      }
    },
  }
})
