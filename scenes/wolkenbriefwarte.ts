import { InteractionSystem } from '../src/game/interaction'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { weatherStations } from '../src/world/prefabs/island/parts/wolkenbrief/instruments'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 11, 0, 1000)
  const printed = parameters.choice('brief', 'gesiegelt', ['leer', 'gesiegelt']) === 'gesiegelt'
  const island = { seed: `alpen:Wolkenpost ${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(p => p.design.id === 'alpen-wolkenbriefwarte')
  if (!p) throw new Error(`Keine Wolkenbriefwarte auf ${island.seed}`)
  const pt = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const day = { time: 160, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { briefGesiegelt: printed, messblaetterLeer: true },
    build({ world, simulation }) {
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const player = session.player, notices: string[] = []
      const use = new InteractionSystem(session, { changed() {}, useStation() {}, fireChanged() {}, notice: msg => notices.push(msg) })
      function measure(from: Vec3, at: Vec3, height: number) {
        player.teleport({ position: from, yaw: 0, pitch: 0 })
        const target = pt(at[0], at[1] + height, at[2]), eye = player.eye
        player.pose.yaw = headingTo(eye, target)
        player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
        use.step({ mine: false, place: true, interact: true, force: false }, .25)
      }
      const { desk, wind, cloud } = weatherStations
      if (printed) {
        measure(pt(-8, 4, -2), wind, .7)
        measure(pt(8, 10, -4), cloud, .63)
        measure(pt(-2, 4, -3), desk, .08)
      }
      return { form: String(p.configuration.get('Dachform')), anker: [p.x, p.y, p.z].join(' / '),
        meldung: notices.at(-1) ?? 'Noch kein Wetterbrief', briefGesiegelt: world.read(...p.world(...weatherStations.sheet)) >= B.WeatherDispatch,
        messblaetterLeer: world.read(...p.world(...wind)) === B.WindRecorder && world.read(...p.world(...cloud)) === B.CloudMirror }
    },
    views: [
      { ...day, name: 'warte', eye: pt(14, 14, 25), target: pt(0, 8.5, -2) },
      { ...day, name: 'messterrassen', eye: pt(-18, 21, -22), target: pt(0, 8.5, -3) },
      { ...day, name: 'wetterstube', eye: pt(0, 5.85, 2.8), target: pt(-2, 5.25, -5.2) },
      { ...day, name: 'briefpresse', eye: pt(-1.4, 6.0, -3.1), target: pt(-2.8, 5.28, -5.05) },
      { ...day, name: 'windmesser', eye: pt(-6.3, 6.7, 1.8), target: pt(-9.6, 6.65, -3.1) },
      { ...day, name: 'wolkenspiegel', eye: pt(7.7, 11.8, -2.1), target: pt(10.2, 11.5, -4.1) },
      { ...day, name: 'kuppelsaal', eye: pt(2, 11.3, -1.6), target: pt(-1.7, 13.1, -4.4) },
    ],
  }
})
