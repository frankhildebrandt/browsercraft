import { mix, smooth } from '../game/voyage-camera'

export const rowPhase = (time: number) => (time / 1.13) % 1

/** The lowered blade pushes toward the stern. The raised blade recovers forward. */
export function oarStroke(side: number, cycle: number, strength: number) {
  const travel = smooth((cycle - .04) / .44) - smooth((cycle - .61) / .32)
  const submerged = 1 - smooth((cycle - .49) / .12) + smooth((cycle - .94) / .06)
  return {
    sweep: side * mix(.1, mix(-.65, .68, travel), strength),
    lift: side * mix(-.08, mix(.11, -.54, submerged), strength),
  }
}
