import { Euler, Quaternion } from 'three'
import type { Object3D } from 'three'
import type { Vec3 } from '../../world/grid'
import type { Gesture, Hold } from '../combat/ability-looks'
import { TAU, smooth } from './motion-pose'

/** Rotations of the upper body in a fight; the weapon arm is the one at the figure's right, called `left` in the rig. */
interface FightPose {
  chest: Vec3
  head: Vec3
  weapon: { arm: Vec3; forearm: Vec3 }
  shield: { arm: Vec3; forearm: Vec3 }
  /** Radians the whole figure is turned around its own axis. */
  turn: number
}

/** Ready for the next blow: knees aside, the weapon up and the other arm in front of the body. */
function guard(time: number): FightPose {
  const breath = Math.sin(time * 2.6) * .035
  return {
    chest: [.06 + breath * .4, .24, 0], head: [-.03, -.2, 0],
    weapon: { arm: [-.62 + breath, .12, -.2], forearm: [-1.0 - breath, 0, 0] },
    shield: { arm: [-.72 - breath, -.5, .16], forearm: [-1.15, 0, 0] }, turn: 0,
  }
}

/** How a figure stands ready between its blows. */
export type Stance = 'close' | 'bow'

const stances: Readonly<Record<Stance, (time: number) => FightPose>> = {
  close: guard,
  /** The bow lowered at the side, the other hand free to take an arrow. */
  bow(time) {
    const breath = Math.sin(time * 2.6) * .035
    return {
      chest: [.05 + breath * .4, -.3, 0], head: [-.03, .28, 0],
      weapon: { arm: [-.3 + breath, .2, -.24], forearm: [-.95, 0, 0] },
      shield: { arm: [-.62 - breath, .1, .62], forearm: [-.62, 0, 0] }, turn: 0,
    }
  },
}

/** From 0 to 1 while the arm is cocked, back to 0 as the blow comes down, and how far the blow is through, from 0 to 1. */
const blow = (phase: number, cocked = .3, through = .56) => ({
  load: phase < cocked ? smooth(phase / cocked) : phase < through ? 1 - smooth((phase - cocked) / (through - cocked)) : 0,
  cut: phase < cocked ? 0 : phase < through ? smooth((phase - cocked) / (through - cocked)) : 1,
})

const mix = (from: number, to: number, share: number) => from + (to - from) * share

type GesturePose = (phase: number, pose: FightPose, flip: boolean) => void

const gestures: Readonly<Record<Gesture, { readonly seconds: number; readonly pose: GesturePose }>> = {
  slash: { seconds: .46, pose(phase, pose, flip) {
    const { load, cut } = blow(phase)
    const side = flip ? -1 : 1
    pose.chest = [.08 + cut * .2, .24 - side * load * .95 + side * cut * .75, 0]
    pose.weapon.arm = [mix(-.62, flip ? -1.25 : -2.05, load) - cut * .75, .12 - side * load * .95 + side * cut * 1.05, -.2 - load * .35]
    pose.weapon.forearm[0] = mix(mix(-1, -1.45, load), -.22, cut)
  } },
  smash: { seconds: .62, pose(phase, pose) {
    const { load, cut } = blow(phase, .42, .62)
    pose.chest = [.06 - load * .42 + cut * .55, .1, 0]
    pose.head[0] = load * .2 - cut * .3
    pose.weapon.arm = [mix(-.62, -2.95, load) - cut * .55, .25, -.12]
    pose.weapon.forearm[0] = mix(mix(-1, -.95, load), -.12, cut)
    pose.shield.arm = [mix(-.72, -2.5, load) - cut * .5, -.4, .1]
  } },
  bash: { seconds: .44, pose(phase, pose) {
    const { load, cut } = blow(phase, .26, .5)
    pose.chest = [.1 + cut * .22, .24 + load * .7 - cut * .85, 0]
    pose.shield.arm = [-.72 + load * .4 - cut * .75, -.5 + cut * .35, .16]
    pose.shield.forearm[0] = -1.15 - load * .6 + cut * .85
  } },
  spin: { seconds: .56, pose(phase, pose) {
    const out = Math.sin(Math.PI * Math.min(1, phase * 1.05))
    pose.turn = -TAU * 1.5 * smooth(phase)
    pose.weapon = { arm: [-.35 - out * .9, -.2, -.2 - out * 1.1], forearm: [-1 + out * .9, 0, 0] }
    pose.shield.arm = [-.72, -.5 + out * .4, .16 + out * .9]
  } },
  shoot: { seconds: .5, pose(phase, pose) {
    aimed(pose, 0)
    const loose = Math.sin(Math.PI * Math.min(1, phase * 1.4))
    pose.weapon.arm[1] -= loose * .8
    pose.weapon.forearm[0] += loose * .7
    pose.shield.arm[0] -= loose * .14
  } },
  release: { seconds: .5, pose(phase, pose) {
    const { load, cut } = blow(phase, .16, .36)
    const back = phase > .7 ? smooth((phase - .7) / .3) : 0
    const thrust = cut * (1 - back)
    pose.chest = [.04 - load * .2 + thrust * .28, .24 - load * .3 + thrust * .1, 0]
    pose.weapon = { arm: [-.75 - thrust * .85, .15, -.12], forearm: [-1.35 + thrust * 1.2, 0, 0] }
    pose.shield = { arm: [-.75 - thrust * .8, -.2, .12], forearm: [-1.35 + thrust * 1.15, 0, 0] }
  } },
  raise: { seconds: .72, pose(phase, pose) {
    const up = Math.sin(Math.PI * Math.min(1, phase * 1.02)) ** .6
    pose.chest = [.04 - up * .24, .24 * (1 - up), 0]
    pose.head[0] = -up * .28
    pose.weapon = { arm: [-.62 - up * 2.1, .1, -.2 - up * .2], forearm: [-1 + up * .75, 0, 0] }
    pose.shield = { arm: [-.72 - up * 1.8, -.5 * (1 - up), .16 + up * .35], forearm: [-1.15 + up * .85, 0, 0] }
  } },
}

/** The bow arm straight ahead, the other hand at the cheek; `strain` trembles the draw. */
function aimed(pose: FightPose, strain: number) {
  pose.chest = [.02, -.72, 0]
  pose.head[1] = .66
  pose.shield = { arm: [-1.5 + strain, .42, .04], forearm: [-.06, 0, 0] }
  pose.weapon = { arm: [-1.42, .95 + strain, -.3], forearm: [-2.05, 0, 0] }
}

const holds: Readonly<Record<Hold, (time: number, pose: FightPose) => void>> = {
  aim: (time, pose) => aimed(pose, Math.sin(time * 21) * .008),
  channel(time, pose) {
    const sway = Math.sin(time * 4.2), lift = Math.sin(time * 2.7) * .06
    pose.chest = [-.06, .1 + sway * .05, 0]
    pose.head[0] = .05
    pose.weapon = { arm: [-1.12 + lift, .1 + sway * .08, -.3], forearm: [-.8 - lift, 0, 0] }
    pose.shield = { arm: [-1.2 - lift, -.12 + sway * .08, .3], forearm: [-.75 + lift, 0, 0] }
  },
}

/** Seconds in which a pose takes over from another one. */
const BLEND_IN = .07
const BLEND_OUT = .16
const angles = new Euler(0, 0, 0, 'YXZ')
const goal = new Quaternion()

/**
 * Lays fight poses over whatever the legs of a figure are doing, so it can strike, shoot and cast on the run. Call
 * `apply` after the locomotion clip of the frame.
 */
export class FightPoser {
  private readonly joints: Readonly<Record<'body' | 'chest' | 'head' | 'weaponArm' | 'weaponForearm' | 'shieldArm' | 'shieldForearm', Object3D | undefined>>
  private gesture?: { readonly name: Gesture; age: number; readonly flip: boolean }
  private hold?: Hold
  private stance?: Stance
  private weight = 0
  private time = 0
  private flip = false

  constructor(model: Object3D) {
    const joint = (name: string) => model.getObjectByName(name)
    this.joints = { body: joint('Koerper'), chest: joint('Oberkoerper'), head: joint('Kopf'), weaponArm: joint('Arm_left'),
      weaponForearm: joint('Unterarm_left'), shieldArm: joint('Arm_right'), shieldForearm: joint('Unterarm_right') }
  }

  /** How the figure stands ready to fight between its blows, undefined at peace. */
  stand(stance?: Stance) { this.stance = stance }

  /** Play one blow, shot or spell; slashes come from alternating sides. */
  play(name: Gesture) {
    this.flip = !this.flip
    this.gesture = { name, age: 0, flip: this.flip }
    this.hold = undefined
  }

  /** Keep casting or aiming until told otherwise. */
  keep(hold?: Hold) { this.hold = hold }

  /** Whether a fight pose shows. */
  get busy() { return this.weight > .01 }

  apply(dt: number) {
    this.time += dt
    if (this.gesture && (this.gesture.age += dt) >= gestures[this.gesture.name].seconds) this.gesture = undefined
    const wanted = this.gesture || this.hold ? 1 : this.stance ? .85 : 0
    this.weight += (wanted - this.weight) * -Math.expm1(-dt / (wanted > this.weight ? BLEND_IN : BLEND_OUT))
    if (!this.busy) return
    const pose = stances[this.stance ?? 'close'](this.time)
    if (this.gesture) gestures[this.gesture.name].pose(this.gesture.age / gestures[this.gesture.name].seconds, pose, this.gesture.flip)
    else if (this.hold) holds[this.hold](this.time, pose)
    this.lay(pose)
  }

  private lay({ chest, head, weapon, shield, turn }: FightPose) {
    const { joints } = this
    this.turn(joints.chest, chest)
    this.turn(joints.head, head)
    this.turn(joints.weaponArm, weapon.arm)
    this.turn(joints.weaponForearm, weapon.forearm)
    this.turn(joints.shieldArm, shield.arm)
    this.turn(joints.shieldForearm, shield.forearm)
    if (turn && joints.body) joints.body.quaternion.premultiply(goal.setFromEuler(angles.set(0, turn, 0)))
  }

  private turn(joint: Object3D | undefined, rotation: Vec3) {
    joint?.quaternion.slerp(goal.setFromEuler(angles.set(...rotation)), this.weight)
  }
}
