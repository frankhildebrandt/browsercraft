import { toggledGate } from '../src/world/architecture-blocks'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const open = parameters.choice('muschel', 'offen', ['offen', 'geschlossen']) === 'offen'
  const island = { seed: 'flutgarten:Expedition 5~reich', width: 1024, shape: 'oval', biome: 'flutgarten' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'expedition-pearl-court')
  if (!p) throw new Error('Der Perlenhof fehlt in dieser Szene.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const floor = -Number(p.configuration.get('Beckenstufe'))
  const bank = p.configuration.get('Bergungslager') === 'Links' ? -1 : 1
  const storeZ = p.configuration.get('Hofplan') === 'Geteilte Höfe' ? -2 : -3
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const views = [
    { name: 'perlenhof', eye: at(-8, Math.min(10, WATERLINE - p.y - 1), p.length + 6), target: at(0, 1, 0), time: 138, weather: 'clear' as const },
    { name: 'leuchtmuschel', eye: at(.85, floor + 2.4, .5), target: at(2, floor + 1.3, -1), time: 138, weather: 'clear' as const },
    { name: 'bergungslager', eye: at(bank * (p.width - 3.1), floor + 2.4, storeZ),
      target: at(bank * (p.width - 1), floor + 1.7, storeZ), time: 138, weather: 'clear' as const },
  ]
  return {
    island, detailDistance: 6, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { blickUnterWasser: true, tauchgaenge: true, riffkammern: 4, fundkiste: true, muschelOffen: open },
    build(scene) {
      const { world } = scene
      const clam = p.world(2, floor + 1, -1), gate = p.world(bank * (p.width - 4), floor + 1, storeZ)
      if (open) world.set(...clam, Block.OpenPearlClam)
      const openGate = toggledGate(world.baseAt(...gate))
      if (openGate !== undefined) world.set(...gate, openGate)
      scene.advance(60)
      return {
        blickUnterWasser: views.every(view => world.submerged(...view.eye)),
        tauchgaenge: [-p.length, p.length].every(z => world.submerged(...at(0, 1.4, z))),
        riffkammern: Number(p.configuration.get('Riffkammern')),
        fundkiste: p.chests.some(({ at }) => world.baseAt(...at) === Block.Chest && world.chests.hasItems(at)),
        muschelOffen: world.baseAt(...clam) === Block.OpenPearlClam,
      }
    },
    views,
  }
})
