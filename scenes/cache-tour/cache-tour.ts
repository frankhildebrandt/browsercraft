import { blocks } from '../../src/blocks/catalog'
import { InteractionSystem } from '../../src/game/interaction'
import { bodyClear } from '../../src/game/player'
import { Session } from '../../src/game/session'
import { architectureStates } from '../../src/world/architecture-blocks'
import type { Vec3 } from '../../src/world/grid'
import type { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'
import type { SceneWorld } from '../../tools/scenes/scene-world'
import { tolerantWalk, type Walk } from './walk'

type Measurements = Record<string, number | string | boolean>

export interface TourResult {
  /** Whether the player stands at the cache, so the way back is worth walking. */
  arrived: boolean
  /** Where the tour started and must return to. */
  entrance: Vec3
  opened: boolean
  found: boolean
  /** World cell expected to hold glowing moss. */
  moss: Vec3
  /** The route must have more remembered stops than this to count as a real approach. */
  stops?: number
  /** Scene-specific progress reported after `zugang`, by default `tor: arrived`. */
  progress?: Measurements
}

/** What every cache scene expects: an approach, a reached goal, a matching gate, the find, moss and a way back. */
export function cacheExpectations(sealed: boolean, progress: Measurements = { tor: true }): Measurements {
  return { zugang: true, ...progress, torGeoeffnet: sealed, fund: true, leuchtmoos: true, rueckweg: true }
}

/** List the prefab's rolled configuration as one readable line. */
export function describeVariants(site: IslandPrefab) {
  return Array.from(site.configuration, ([key, value]) => `${key} ${value}`).join(' · ')
}

/** A collecting player who walks a prefab, opens its gate, loots its chest and retraces the way back. */
export class CacheTour {
  readonly session: Session
  readonly player: Session['player']
  /** Stops reached with `go`, retraced in reverse by `finish`. */
  readonly route: Vec3[] = []
  readonly action: InteractionSystem

  constructor(private readonly scene: SceneWorld, private readonly site: IslandPrefab, seed: string,
    private readonly pace: Walk = tolerantWalk()) {
    const { world, simulation } = scene
    this.session = new Session(world.id, site.design.name, seed, 'collect', undefined, simulation)
    this.player = this.session.player
    const session = this.session
    this.action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
      fireChanged: () => {}, useChest: cell => { session.chest = cell } })
  }

  /** Place the player at the entrance and tell whether the body fits there. */
  start(entrance: Vec3) {
    this.player.teleport({ position: [...entrance], yaw: 0, pitch: 0 })
    return bodyClear(entrance, this.scene.world.read)
  }

  /** Walk to a cell without remembering it as a stop of the route. */
  walk(cell: Vec3) {
    return this.pace(this.player, cell)
  }

  /** Walk to a cell and remember it as a route stop when the player arrives. */
  go(cell: Vec3) {
    const ok = this.walk(cell)
    if (ok) this.route.push(cell)
    return ok
  }

  /** Look at a block `height` above the bottom of its cell. */
  aim(cell: Vec3, height: number) {
    const [px, py, pz] = this.player.eye
    const dx = cell[0] + .5 - px, dz = cell[2] + .5 - pz
    this.player.pose.yaw = Math.atan2(-dx, -dz)
    this.player.pose.pitch = Math.atan2(cell[1] + height - py, Math.hypot(dx, dz))
  }

  /** Aim at a block and right-click it. */
  use(cell: Vec3, height: number) {
    this.aim(cell, height)
    this.action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
  }

  /** Use the gate at a local prefab cell and tell whether it stands open afterwards. */
  openGate(localX: number, localY: number, localZ: number) {
    const gate = this.site.world(localX, localY, localZ)
    this.use(gate, .65)
    return architectureStates.get(this.scene.world.read(...gate))?.open === true
  }

  /** Open the prefab's first chest and tell whether it holds `item`. */
  takeChest(item: number) {
    this.use(this.site.chests[0].at, .35)
    return Boolean(this.session.chestView?.slots.some(stack => stack?.id === item))
  }

  /** Tell whether the block in a world cell gives off glowing particles. */
  glows(cell: Vec3) {
    return Boolean(blocks[this.scene.world.read(...cell)]?.light?.particles)
  }

  /** Retrace the route from the cache to the entrance and report the standard cache measurements. */
  finish({ arrived, entrance, opened, found, moss, stops = 2, progress = { tor: arrived } }: TourResult): Measurements {
    let back = arrived
    for (let index = this.route.length - 2; index >= 0 && back; index--) back = this.walk(this.route[index])
    back &&= this.walk(entrance)
    return {
      zugang: this.route.length > stops, ...progress, torGeoeffnet: opened, fund: found,
      leuchtmoos: this.glows(moss), rueckweg: back, varianten: describeVariants(this.site),
    }
  }
}
