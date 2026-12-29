import { LinerPassage } from '../../src/game/liner-passage'
import type { IslandMoment } from '../../src/game/island-clock'
import type { Pose } from '../../src/game/player'
import { LINER_ID, linerHelm, linerMooring } from '../../src/world/liner-port'
import type { WeatherFrame } from '../../src/world/weather'
import type { World } from '../../src/world/world'

/** A moment of a liner passage: the leg and the seconds into it. */
export interface ScenePassage { leg: 'departure' | 'sea' | 'arrival'; seconds: number }

const EYE_HEIGHT = 1.62
const STEP = .05

/** The liner moored on the island of a scene. */
export function sceneLiner(world: World) {
  const liner = world.terrain.prefabs.find(prefab => prefab.design.id === LINER_ID)
  if (!liner) throw new Error('Die Szene hat keinen Ozeandampfer für eine Überfahrt.')
  return liner
}

/** The shot of a liner passage at `moment`, departing from and arriving at the berth of the scene's island. */
export function passageShot(world: World, { leg, seconds }: ScenePassage, weather: WeatherFrame, moment: IslandMoment) {
  const liner = sceneLiner(world)
  const { position: [x, y, z], yaw } = linerHelm(liner)
  const helm: Pose = { position: [x, y + EYE_HEIGHT, z], yaw, pitch: 0 }
  const mooring = linerMooring(liner)
  const passage = new LinerPassage({ explore: 90, liner: true }, [0, 0], weather, moment)
  if (leg !== 'departure') {
    while (passage.advance(STEP, false) !== 'transfer') passage.view(helm, mooring)
    passage.view(helm, mooring)
  }
  if (leg === 'arrival') {
    passage.accepted = true
    while (!passage.berthing) passage.advance(1, true)
  }
  passage.advance(seconds, true)
  return { ...passage.view(helm, mooring), mooring }
}
