import { mobBody, mobStats, species } from '../src/game/combat/bestiary'
import type { MobKind } from '../src/game/combat/bestiary'
import { MOB_MOTION } from '../src/game/combat/combat-wire'
import { Fighter } from '../src/game/combat/fighter'
import type { Roll } from '../src/game/combat/fighter'
import { CAMP_SIZE } from '../src/game/combat/mob-camps'
import type { MobCamp, MobCamps } from '../src/game/combat/mob-camps'
import { ThreatTable } from '../src/game/combat/threat'
import { findStand } from '../src/game/npcs/npc-ground'
import type { BlockReader, Vec3 } from '../src/world/grid'
import type { MobFoe } from './champion'
import { horizontal } from './mob-body'
import type { Mob } from './mob-body'
import type { MobWalk } from './mob-walk'

export type ColumnLoader = (fromX: number, fromZ: number, toX: number, toZ: number) => void

/** Camps this close to a player are populated. */
const SPAWN_RANGE = 64
/** Mobs farther than this from every player leave the room unless they fight. */
const DESPAWN_RANGE = 96
/** Seconds after which a camp member without a stand looks for one again. */
const SETTLE_RETRY = 30
/** Blocks around a camp or an awake mob whose columns are loaded, so it finds its footing. */
export const FOOTING = 10

/** Fills the camps of an island with their mobs while players are near and brings the dead back after a while. */
export class MobCampsKeeper {
  /** When a dead mob of a camp may come back. */
  private readonly graves = new Map<number, number>()
  /** When to look for a stand for a camp member again. */
  private readonly unsettled = new Map<number, number>()

  constructor(private readonly camps: MobCamps, private readonly read: BlockReader, private readonly walk: MobWalk,
    private readonly load: ColumnLoader, private readonly roll: Roll) {}

  /** Keep the place of the dead mob `id` empty until `until`. */
  bury(id: number, until: number) { this.graves.set(id, until) }

  /** A mob of species `kind` that stands at its `home`; a `summoned` one was called by an ability of its `owner`. */
  create(id: number, kind: MobKind, level: number, home: Vec3, now: number, summoned = false, owner?: number): Mob {
    const stats = mobStats(kind, level)
    return { id, kind, species: species(kind), level, body: mobBody(kind), fighter: new Fighter(stats), threat: new ThreatTable(),
      home, summoned, owner, position: [...home], yaw: this.roll() * Math.PI * 2 - Math.PI, health: stats.maxHealth, state: 'idle',
      motion: MOB_MOTION.idle, swingAt: 0, phase: -1, fightStart: 0, phaseStart: 0, uses: new Map(), fled: false, since: 0, stuck: 0,
      pathAt: 0, roamAt: now + 2 + this.roll() * 8, lookAt: now + this.roll() * .3, loadAt: 0, awake: false }
  }

  /**
   * Let the members of the camps near a player appear and send away those nobody is near any more. Settling a camp
   * loads its columns, so at most one camp is settled per step.
   */
  populate(mobs: Map<number, Mob>, foes: readonly MobFoe[], now: number) {
    let settled: MobCamp | undefined
    for (const { pose: { position: [x, , z] } } of foes) {
      for (const camp of this.camps.near(x, z, SPAWN_RANGE)) {
        if (settled && settled !== camp) continue
        for (let index = 0; index < camp.count; index++) {
          const id = camp.id * CAMP_SIZE + index
          if (mobs.has(id) || now < (this.graves.get(id) ?? 0) || now < (this.unsettled.get(id) ?? 0)) continue
          settled = camp
          const home = this.settle(camp, index)
          if (!home) {
            this.unsettled.set(id, now + SETTLE_RETRY)
            continue
          }
          this.graves.delete(id)
          mobs.set(id, this.create(id, camp.kind, camp.level, home, now))
        }
      }
    }
    for (const mob of mobs.values()) {
      if (mob.state === 'fight' || mob.state === 'flee') continue
      if (foes.every(foe => horizontal(foe.pose.position, mob.position) > DESPAWN_RANGE)) mobs.delete(mob.id)
    }
  }

  /** A stand for member `index` of `camp`: the first at its anchor, the others on a ring around it. */
  private settle(camp: MobCamp, index: number): Vec3 | undefined {
    const [x, y, z] = camp.anchor
    this.load(x - FOOTING, z - FOOTING, x + FOOTING, z + FOOTING)
    const { radius, height } = mobBody(camp.kind)
    const ring = index ? 1.5 + radius * 2 + index * .7 : 0, angle = index * 2.4 + camp.id
    const stand = findStand(this.read, [x + Math.cos(angle) * ring, y, z + Math.sin(angle) * ring], 4, 6)
    return stand && this.walk.fits(radius, height, stand) ? stand : undefined
  }
}
