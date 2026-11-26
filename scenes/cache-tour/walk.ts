import { SIMULATION_STEP } from '../../src/game/island-simulation'
import type { PlayerController } from '../../src/game/player'
import type { Vec3 } from '../../src/world/grid'

/** Walk a player straight to a cell centre and tell whether the body arrived there. */
export type Walk = (player: PlayerController, target: Vec3) => boolean

/** Face the target from the current position, as a player would before walking off. */
function face(player: PlayerController, [x, , z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
}

/** Horizontal distance between the player and the target. */
function reach(player: PlayerController, [x, , z]: Vec3) {
  return Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z)
}

/** Walk at a calm pace and give up once the player stops closing in on the target. */
export function tolerantWalk(steps = 1200): Walk {
  return (player, target) => {
    face(player, target)
    const arrived = () => reach(player, target) < .28 && Math.abs(player.pose.position[1] - target[1]) < .55
    let best = reach(player, target)
    for (let t = 0; t < steps && !arrived(); t++) {
      player.step({ forward: .72, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      const current = reach(player, target)
      if (current > best + .04 && best < .4) break
      best = Math.min(best, current)
    }
    player.stopHorizontal()
    return arrived()
  }
}

/** Walk at a fixed pace for at most `steps` ticks and only accept arriving on the target's own level. */
export function exactWalk({ steps, forward, radius }: { steps: number; forward: number; radius: number }): Walk {
  return (player, target) => {
    face(player, target)
    const arrived = () => reach(player, target) < radius && Math.abs(player.pose.position[1] - target[1]) < .15
    for (let t = 0; t < steps && !arrived(); t++) {
      player.step({ forward, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    player.stopHorizontal()
    return arrived()
  }
}
