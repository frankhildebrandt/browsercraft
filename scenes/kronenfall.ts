import { Block } from '../src/world/block-ids'
import { chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'

const names = ['feste', 'thronsaal', 'kapelle', 'brachenhof', 'zisterne', 'zollhaus', 'wegschrein'] as const
const families = {
  feste: ['crown-fort', Block.CrownPaving], thronsaal: ['crown-fort', Block.ThronePlinth],
  kapelle: ['crown-chapel', Block.BrambleRelief], brachenhof: ['crown-farm', Block.GreyBarleyPatch],
  zisterne: ['crown-cistern', Block.WardLantern], zollhaus: ['crown-toll', Block.CrownPaving],
  wegschrein: ['crown-shrine', Block.BrambleRelief],
} as const
const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

export default defineScene(parameters => {
  const name = parameters.choice('fundort', 'feste', names)
  const island = { seed: 'kronenfall:Dornmark 0~reich', biome: 'kronenfall', shape: 'oval', width: 768 } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const features = terrain.prefabs.filter(p => p.design.family.startsWith('crown-'))
  const [family, representative] = families[name]
  const site = features.find(p => p.design.family === family)!
  const { x, z, length } = site
  const fort = name === 'feste' ? {
    open: parameters.choice('siegel', 'offen', ['offen', 'geschlossen']) === 'offen',
    bank: site.configuration.get('Wappenkammer') === 'Linker Flügel' ? -1 : 1,
    curtain: Number(site.configuration.get('Ringmauer')),
  } : undefined
  const shot: SceneView = {
    name, eye: center(site.world(-13, 6, length + 16)), target: center(site.world(0, 3, 0)),
    time: 177, weather: 'clouds', weatherTime: 63, effect: 'mist',
  }
  switch (name) {
    case 'feste':
      shot.eye = center(site.world(-23, 22, length + 23))
      shot.target = center(site.world(0, 4, -2))
      break
    case 'thronsaal':
      shot.eye = center(site.world(0, 2.7, -3))
      shot.target = center(site.world(0, 2.8, -length + 3))
      shot.time = 151
      break
    case 'kapelle':
      shot.eye = center(site.world(-1, 2.75, length - 2))
      shot.target = center(site.world(.7, 3.65, -length + 1))
      shot.weather = 'clear'
      shot.time = 147
      break
    case 'zisterne': {
      const depth = Number(site.configuration.get('Kellertiefe'))
      shot.eye = center(site.world(0, -depth + 1.65, -1))
      shot.target = center(site.world(3, -depth + 1.1, -length + 2))
      break
    }
    case 'brachenhof':
      shot.eye = center(site.world(-13, 6, 17))
      shot.target = center(site.world(0, 2, -1))
      shot.time = 157
      break
    case 'wegschrein':
      shot.eye = center(site.world(-7, 3.4, 9))
      shot.target = center(site.world(0, 2.5, 0))
      break
  }
  const cx = chunkOf(x), cz = chunkOf(z)
  const views = [shot]
  if (fort) {
    const wall = -site.width + 1, inside = fort.bank * (site.width - 8), vaultZ = -length + 5
    views.push({ ...shot, name: 'wehrgang', eye: center(site.world(wall, fort.curtain + 2.55, length - fort.curtain - 3)),
      target: center(site.world(wall + 4, fort.curtain + 1.3, -length + 3)), time: 159, weather: 'clear' },
    { ...shot, name: 'wappenkammer', eye: center(site.world(inside, 2.62, vaultZ)),
      target: center(site.world(fort.bank * (site.width - 4), 1.6, vaultZ)), time: 195, weather: 'clear' })
  }
  return {
    island, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] }, lod: 'standard', detailDistance: 6,
    views,
    expected: { fundorte: 6, fluesse: 1, intakt: true, unterWasser: false,
      ...(fort && { fundkisten: 2, siegelOffen: fort.open, wehrgang: true }) },
    build(scene) {
      const seal = fort && site.world(fort.bank * (site.width - 7), 1, -length + 5)
      if (fort?.open && seal) scene.world.set(...seal, Block.Air)
      scene.advance(120)
      return {
        fundorte: features.length, fluesse: terrain.rivers.length, name: site.design.name,
        unterWasser: scene.world.submerged(...shot.eye),
        intakt: [...site.overview()].some(([cell, block]) => block === representative && scene.world.baseAt(...cell) === block),
        konfiguration: [...site.configuration].map(entry => entry.join(' ')).join(', '),
        ...(fort && seal && {
          fundkisten: site.chests.filter(({ at }) => scene.world.baseAt(...at) === Block.Chest && scene.world.chests.hasItems(at)).length,
          siegelOffen: scene.world.baseAt(...seal) === Block.Air,
          wehrgang: scene.world.baseAt(...site.world(-site.width + 1, fort.curtain, 0)) === Block.CrownPaving,
        }),
      }
    },
  }
})
