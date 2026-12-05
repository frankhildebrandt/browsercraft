import { Bone, Group, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import type { BufferGeometry, MeshStandardMaterial } from 'three'
import { mobBody, mobSizes, species } from '../../game/combat/bestiary'
import type { MobFamily, MobKind, MobLook, MobSpecies, MobTrait } from '../../game/combat/bestiary'
import { mobHover } from '../../game/combat/mob-aim'
import type { Vec3 } from '../../world/grid'
import type { CoatTile } from '../unicorn-coat'
import { UnicornGeometry } from '../unicorn-geometry'
import type { Joint } from '../unicorn-geometry'
import { disposeMobMaterial, mobMaterial } from './mob-skin'

/** What a mob is doing at one moment, for its bones. */
export interface MobPoseInput {
  /** Seconds, for breathing and other idle motion. */
  readonly time: number
  /** Phase of the gait, which advances with the distance covered. */
  readonly stride: number
  /** 0 while standing, 1 while walking and 2 while running. */
  readonly gait: number
  /** Progress of a strike from just above 0 to 1; 0 when it does not strike. */
  readonly attack: number
  /** How far an ability is wound up, from 0 to 1. */
  readonly cast: number
  /** How strongly it flinches from a hit, from 0 to 1. */
  readonly hurt: number
  /** How far it has fallen after its death, from 0 to 1. */
  readonly fall: number
}

/** The bones of one mob with their rest positions, and the group that tips it over when it dies. */
interface Rig { readonly bones: readonly Bone[]; readonly rest: readonly Vec3[]; readonly pivot: Group }
type Poser = (rig: Rig, input: MobPoseInput) => void

const TAU = 2 * Math.PI
const smooth = (value: number) => { const t = Math.min(1, Math.max(0, value)); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const brightness = (color: number) => ((color >> 16) & 255) * .3 + ((color >> 8) & 255) * .59 + (color & 255) * .11
const darker = (a: number, b: number) => brightness(a) <= brightness(b) ? a : b
const hasTrait = (look: MobLook, trait: MobTrait) => look.traits?.includes(trait) ?? false

/** Move a bone away from where it rests. */
function shift({ bones, rest }: Rig, bone: number, x: number, y: number, z: number) {
  bones[bone].position.set(rest[bone][0] + x, rest[bone][1] + y, rest[bone][2] + z)
}

/** A rounded lump on any tile of the atlas; `bead` of the geometry always uses the glowing swatch. */
function lump(g: UnicornGeometry, tile: CoatTile, color: number, bone: number, x: number, y: number, z: number,
  rx: number, ry: number, rz: number, sides = 7) {
  g.tube(tile, color, bone, sides, [
    [x, y - ry, z, rx * .25, rz * .25], [x, y - .52 * ry, z, rx * .85, rz * .85], [x, y, z, rx, rz],
    [x, y + .56 * ry, z, rx * .82, rz * .82], [x, y + ry, z, .18 * rx, .18 * rz],
  ])
}

/** A strike in three beats: wind up from 0 to `high`, come down to `low` and recover to 0. */
function arc(attack: number, high: number, low: number) {
  if (attack <= 0) return 0
  if (attack < .45) return high * smooth(attack / .45)
  if (attack < .7) return mix(high, low, smooth((attack - .45) / .25))
  return mix(low, 0, smooth((attack - .7) / .3))
}

/** Proportions of the four-legged beasts: slender hunters, stocky boars and heavy bears. */
const beasts = {
  wolf: { bodyY: .66, girth: .2, chest: .235, waist: .84, limb: .095, headY: .86, headZ: -.74, snout: 1, pointed: true },
  boar: { bodyY: .56, girth: .29, chest: .31, waist: 1, limb: .105, headY: .56, headZ: -.76, snout: 1.1, pointed: true },
  bear: { bodyY: .64, girth: .31, chest: .33, waist: 1, limb: .14, headY: .76, headZ: -.72, snout: .7, pointed: false },
}

/** A four-legged body: trunk, neck, head with a jaw that opens, tail and four legs with a knee each. */
function beast(g: UnicornGeometry, look: MobLook): Poser {
  const has = (trait: MobTrait) => hasTrait(look, trait)
  const { bodyY, girth, chest, waist, limb, headY, headZ, snout, pointed } = has('tusks') ? beasts.boar : has('brush') ? beasts.wolf : beasts.bear
  const { coat, marking, trim, hard, eye } = look
  const nose = darker(trim, hard), muzzle = headZ - .07
  const body = g.joint('Rumpf', [0, 0, 0])
  const neck = g.joint('Hals', [0, bodyY + .05, -.4], body)
  const head = g.joint('Kopf', [0, headY, headZ + .14], neck)
  const jaw = g.joint('Kiefer', [0, headY - .07, headZ + .02], head)
  const tail = g.joint('Schweif', [0, bodyY + .08, .5], body)
  // The trunk runs from the rump forward, so the seam of its texture lies along the belly.
  g.tube('barrel', 0xffffff, body, 12, [
    [0, bodyY + .02, .56, .06, .07], [0, bodyY + .01, .46, girth * .8, girth * .82], [0, bodyY, .2, girth, girth],
    [0, bodyY - .01, -.1, girth * waist * .96, girth * waist * .94], [0, bodyY + .02, -.34, chest, chest * 1.05],
    [0, bodyY + .05, -.5, chest * .72, chest * .8], [0, bodyY + .07, -.56, .08, .1],
  ])
  g.tube('fur', coat, neck, 10, [
    [0, bodyY + .04, -.4, chest * .7, chest * .78, undefined, body, .9],
    [0, (bodyY + headY) / 2 + .01, (headZ - .26) / 2, chest * .56, chest * .62],
    [0, headY - .02, headZ + .14, .125, .135, undefined, head, .5],
  ])
  g.tube('fur', coat, head, 10, [
    [0, headY, headZ + .16, .09, .1], [0, headY + .01, headZ + .05, .145, .15], [0, headY - .01, muzzle, .13, .125],
    [0, headY - .04, muzzle - .13 * snout, .085, .08, marking], [0, headY - .06, muzzle - .27 * snout, .065, .06, marking],
    [0, headY - .065, muzzle - .33 * snout, .035, .035, nose],
  ])
  g.tube('fur', marking, jaw, 8, [
    [0, headY - .1, headZ + .02, .09, .04], [0, headY - .12, muzzle - .12 * snout, .07, .03], [0, headY - .115, muzzle - .26 * snout, .04, .02],
  ])
  for (const side of [-1, 1]) {
    const x = side * .09
    if (pointed) g.tube('fur', coat, head, 6, [
      [x, headY + .1, headZ + .07, .05, .03], [x * 1.15, headY + .21, headZ + .08, .032, .02, trim], [x * 1.2, headY + .29, headZ + .09, .004, .004, trim],
    ])
    else lump(g, 'fur', coat, head, x * 1.35, headY + .15, headZ + .08, .055, .06, .03)
    g.bead(eye, head, side * .107, headY + .03, muzzle - .03, .02, .028, .03)
  }
  if (has('brush')) g.tube('mane', trim, tail, 8, [
    [0, bodyY + .1, .5, .05, .05], [0, bodyY + .07, .68, .1, .1], [0, bodyY - .06, .9, .11, .11, marking], [0, bodyY - .2, 1.08, .012, .012, marking],
  ])
  else g.tube('fur', coat, tail, 6, [
    [0, bodyY + .1, .5, .035, .035], [0, bodyY + .02, .64, .03, .03], [0, bodyY - .1, .7, .02, .02, trim], [0, bodyY - .16, .72, .004, .004, trim],
  ])
  const legs = [-1, 1].flatMap(side => [true, false].map(fore => {
    const x = side * girth * .72, z = fore ? -.34 : .3
    const hipY = bodyY - .04, kneeY = hipY * .5, kneeZ = z + (fore ? -.01 : .06), footZ = z + (fore ? -.03 : .02)
    const upper = g.joint(fore ? 'Schulter' : 'Hüfte', [x, hipY, z], body)
    const lower = g.joint(fore ? 'Vorderlauf' : 'Hinterlauf', [x, kneeY, kneeZ], upper)
    g.tube('fur', coat, upper, 8, [
      [x * .8, hipY + .12, z, limb * .9, limb * 1.3], [x, hipY, z, limb * 1.15, limb * (fore ? 1.35 : 1.7)],
      [x, kneeY + .09, kneeZ, limb * .78, limb * .9], [x, kneeY, kneeZ, limb * .64, limb * .7, undefined, lower, .5],
      [x, .1, footZ, limb * .5, limb * .56, trim, lower, 1], [x, .035, footZ - .03, limb * .72, limb * .9, trim, lower, 1],
      [x, 0, footZ - .03, limb * .64, limb * .84, nose, lower, 1],
    ])
    return { upper, lower, fore, side }
  }))
  if (has('tusks')) for (const side of [-1, 1]) g.tube('horn', hard, head, 6, [
    [side * .06, headY - .1, muzzle - .2 * snout, .024, .024], [side * .11, headY - .06, muzzle - .28 * snout, .022, .022],
    [side * .135, headY + .04, muzzle - .29 * snout, .004, .004],
  ])
  if (has('mane')) for (let tuft = 0; tuft < 6; tuft++) {
    const t = tuft / 5, z = -.52 + .78 * t, y = bodyY + mix(chest, girth, t) * .95
    g.tube('mane', tuft % 2 ? trim : darker(trim, coat), body, 6, [
      [0, y - .04, z - .05, .05, .08], [0, y + .1, z, .04, .07], [0, y + .17, z + .09, .005, .008],
    ])
  }
  if (has('antlers')) for (const side of [-1, 1]) {
    const x = side * .08, y = headY + .13, z = headZ + .06
    g.tube('horn', hard, head, 6, [
      [x, y - .03, z, .035, .035], [x * 2.2, y + .18, z + .04, .03, .03], [x * 3.4, y + .36, z - .02, .022, .022], [x * 3.8, y + .56, z - .12, .004, .004],
    ])
    g.tube('horn', hard, head, 5, [[x * 2.2, y + .18, z + .04, .024, .024], [x * 2.6, y + .3, z - .12, .016, .016], [x * 2.7, y + .4, z - .2, .003, .003]])
    g.tube('horn', hard, head, 5, [[x * 3.4, y + .36, z - .02, .02, .02], [x * 4.4, y + .44, z + .04, .012, .012], [x * 5, y + .54, z + .06, .003, .003]])
  }
  return (rig, { time, stride, gait, attack, cast, hurt, fall }) => {
    const { bones, pivot } = rig
    const walk = Math.min(1, gait), run = Math.max(0, gait - 1)
    const lunge = Math.sin(Math.min(1, attack) * Math.PI), breath = Math.sin(time * 1.7)
    shift(rig, body, 0, walk * (.015 + .035 * run) * (1 - Math.cos(2 * stride)) + .012 * breath * (1 - walk), -.3 * lunge + .1 * cast + .08 * hurt)
    bones[body].rotation.set(.2 * cast - .08 * lunge - .05 * run * Math.sin(stride), 0, .12 * hurt)
    bones[neck].rotation.set(.25 * cast - .2 * lunge + .03 * breath + .05 * walk * Math.sin(2 * stride), .08 * Math.sin(time * .6) * (1 - walk), 0)
    bones[head].rotation.set(.2 * cast - .3 * lunge, .12 * Math.sin(time * .47) * (1 - walk), 0)
    bones[jaw].rotation.x = -(.55 * lunge + .3 * cast + .04 * (1 + Math.sin(time * 5)) * (1 - walk))
    bones[tail].rotation.set(.15 * Math.cos(time * 1.4) + .35 * run - .3 * cast, .3 * Math.sin(time * 2.3) * (1 - .5 * walk), 0)
    for (const { upper, lower, fore, side } of legs) {
      // Diagonal pairs move together, as in a trot.
      const phase = stride + ((side > 0) === fore ? 0 : Math.PI)
      bones[upper].rotation.x = Math.sin(phase) * (.42 + .3 * run) * walk + (fore ? .25 : -.1) * cast
      bones[lower].rotation.x = -Math.max(0, Math.cos(phase)) * (.5 + .35 * run) * walk
    }
    // A dead beast lies on its side.
    pivot.rotation.set(0, 0, fall * Math.PI / 2)
    pivot.position.set(fall * bodyY * .5, fall * girth, 0)
  }
}

/** An upright body with a hunched trunk, a small head, long arms that end in fists and short legs. */
function brute(g: UnicornGeometry, look: MobLook): Poser {
  const has = (trait: MobTrait) => hasTrait(look, trait)
  const { coat, marking, trim, hard, eye } = look
  const body = g.joint('Rumpf', [0, 0, 0])
  const torso = g.joint('Brust', [0, .78, .04], body)
  const head = g.joint('Kopf', [0, 1.5, -.1], torso)
  // The trunk runs from the shoulders down, so the seam of its texture lies along the spine.
  g.tube('barrel', 0xffffff, torso, 12, [
    [0, 1.6, -.02, .16, .14], [0, 1.5, -.04, .46, .3], [0, 1.24, -.08, .5, .37], [0, .96, -.03, .41, .32, undefined, body, .35],
    [0, .76, .03, .37, .29, undefined, body, .8], [0, .6, .05, .31, .25, undefined, body, 1], [0, .5, .05, .1, .1, undefined, body, 1],
  ])
  g.tube('fur', coat, head, 10, [
    [0, 1.56, .1, .1, .11], [0, 1.6, -.02, .175, .18], [0, 1.57, -.18, .165, .16], [0, 1.52, -.3, .12, .11, marking], [0, 1.49, -.36, .05, .05, marking],
  ])
  g.tube('fur', darker(coat, trim), head, 8, [[0, 1.45, -.06, .14, .06], [0, 1.42, -.26, .13, .06], [0, 1.44, -.37, .07, .035]])
  for (const side of [-1, 1]) g.bead(eye, head, side * .08, 1.585, -.31, .032, .034, .04)
  const arms = [-1, 1].map(side => {
    const x = side * .47
    const shoulder = g.joint('Schulter', [x, 1.4, -.03], torso)
    const elbow = g.joint('Ellbogen', [x * 1.2, .98, -.05], shoulder)
    g.tube('fur', coat, shoulder, 9, [
      [x * .86, 1.5, -.03, .12, .13], [x, 1.4, -.03, .17, .18], [x * 1.1, 1.18, -.04, .125, .135],
      [x * 1.2, .98, -.05, .1, .11, undefined, elbow, .5], [x * 1.22, .76, -.1, .115, .125, undefined, elbow, 1],
      [x * 1.22, .56, -.14, .135, .145, marking, elbow, 1], [x * 1.22, .42, -.16, .16, .17, trim, elbow, 1],
      [x * 1.22, .3, -.16, .14, .15, trim, elbow, 1], [x * 1.22, .25, -.16, .05, .05, hard, elbow, 1],
    ])
    return { shoulder, elbow, side }
  })
  const legs = [-1, 1].map(side => {
    const x = side * .2
    const hip = g.joint('Hüfte', [x, .64, .04], body)
    const knee = g.joint('Knie', [x * 1.08, .34, 0], hip)
    g.tube('fur', coat, hip, 9, [
      [x, .72, .04, .14, .15], [x, .6, .04, .17, .18], [x * 1.08, .34, 0, .12, .13, undefined, knee, .5],
      [x * 1.08, .16, .02, .11, .12, undefined, knee, 1], [x * 1.08, .05, -.05, .15, .21, trim, knee, 1], [x * 1.08, 0, -.06, .14, .2, hard, knee, 1],
    ])
    return { hip, knee, side }
  })
  if (has('boulders')) {
    for (const side of [-1, 1]) {
      lump(g, 'horn', marking, torso, side * .5, 1.58, .02, .17, .14, .17)
      lump(g, 'horn', darker(coat, hard), torso, side * .26, 1.5, .26, .15, .13, .14)
    }
    lump(g, 'horn', marking, torso, 0, 1.34, .34, .2, .17, .16)
  }
  if (has('horns')) for (const side of [-1, 1]) g.tube('horn', hard, head, 6, [
    [side * .12, 1.7, -.06, .05, .05], [side * .22, 1.83, -.1, .037, .037], [side * .25, 1.97, -.2, .004, .004],
  ])
  // Shards that rise from the shoulders and the back like a crown; they glow in the colour of the markings.
  if (has('crown')) for (let shard = 0; shard < 7; shard++) {
    const angle = Math.PI * (.08 + .84 * shard / 6)
    const x = Math.cos(angle) * .44, z = Math.sin(angle) * .3 + .02, tall = .34 + .2 * Math.sin(angle)
    g.tube('plain', marking, torso, 5, [[x, 1.5, z, .07, .07], [x * 1.08, 1.5 + tall * .55, z * 1.15, .05, .05], [x * 1.12, 1.5 + tall, z * 1.3, .004, .004]])
  }
  if (has('brush')) for (const [x, y, z] of [[-.4, 1.56, .06], [.42, 1.55, .1], [0, 1.44, .34], [-.2, 1.6, .2], [.22, 1.62, .18]]) {
    g.tube('mane', trim, torso, 6, [[x, y - .05, z, .1, .1], [x * 1.05, y + .09, z + .03, .08, .08], [x * 1.1, y + .2, z + .08, .008, .008]])
  }
  if (has('club')) {
    const x = .47 * 1.22
    g.tube('horn', darker(hard, trim), arms[1].elbow, 7, [
      [x, .36, -.1, .045, .045], [x, .44, -.36, .05, .05], [x, .54, -.66, .11, .11], [x, .58, -.84, .125, .125], [x, .6, -.93, .03, .03],
    ])
  }
  return (rig, { time, stride, gait, attack, cast, hurt, fall }) => {
    const { bones, pivot } = rig
    const walk = Math.min(1, gait), run = Math.max(0, gait - 1)
    const breath = Math.sin(time * 1.3)
    // Winding up an ability lifts both arms overhead, trembling.
    const raise = cast * (1 + .03 * Math.sin(time * 31))
    shift(rig, body, 0, walk * .03 * (1 - Math.cos(2 * stride)), 0)
    bones[torso].rotation.set(-.12 + .03 * breath + .22 * raise + arc(attack, .2, -.45) + .2 * hurt - .1 * run, .1 * Math.sin(stride) * walk, 0)
    bones[head].rotation.set(.1 - .15 * raise + arc(attack, -.1, .2) + .03 * Math.sin(time * .9), .2 * Math.sin(time * .5) * (1 - walk), 0)
    for (const { shoulder, elbow, side } of arms) {
      const swing = side * Math.sin(stride) * .45 * walk
      // The right arm strikes: up and back, then down in front of the body.
      const lifted = side > 0 ? arc(attack, 2.7, .8) : 0
      bones[shoulder].rotation.set(swing + 2.8 * raise + lifted, 0, side * (.08 + .25 * raise))
      bones[elbow].rotation.x = .3 + .25 * walk + .5 * raise + (side > 0 ? arc(attack, .5, .15) : 0)
      // Falling, the striking hand turns its club outwards, so it lies flat beside the body instead of in the ground.
      bones[elbow].rotation.y = side > 0 ? -fall * Math.PI / 2 : 0
    }
    for (const { hip, knee, side } of legs) {
      const phase = stride + (side > 0 ? Math.PI : 0)
      bones[hip].rotation.x = Math.sin(phase) * (.5 + .2 * run) * walk
      bones[knee].rotation.x = -Math.max(0, Math.cos(phase)) * (.7 + .2 * run) * walk
    }
    // A dead brute falls on its face.
    pivot.rotation.set(-fall * Math.PI / 2 * .96, 0, 0)
    pivot.position.set(0, fall * .28, 0)
  }
}

/** A flat armoured body on six legs with eyes on stalks, and with pincers that snap when it has them. */
function crawler(g: UnicornGeometry, look: MobLook): Poser {
  const has = (trait: MobTrait) => hasTrait(look, trait)
  const { coat, marking, trim, hard, eye } = look
  const body = g.joint('Rumpf', [0, 0, 0])
  const shell = g.joint('Panzer', [0, .3, 0], body)
  g.tube('barrel', 0xffffff, shell, 14, [
    [0, .3, .52, .08, .05], [0, .33, .42, .34, .16], [0, .36, .18, .5, .22], [0, .37, -.08, .52, .23],
    [0, .34, -.3, .42, .19], [0, .3, -.44, .24, .12], [0, .28, -.5, .06, .05],
  ])
  for (const side of [-1, 1]) {
    g.tube('fur', coat, shell, 6, [[side * .13, .4, -.4, .035, .035], [side * .16, .56, -.47, .028, .028]])
    g.bead(eye, shell, side * .16, .6, -.48, .045, .05, .045)
    g.tube('horn', hard, shell, 5, [[side * .07, .24, -.46, .03, .03], [side * .05, .2, -.58, .02, .02], [side * .02, .2, -.64, .004, .004]])
  }
  const legs = [-1, 1].flatMap(side => [-.26, .04, .32].map((z, index) => {
    const splay = (index - 1) * .1
    const hip = g.joint('Beinansatz', [side * .32, .3, z], shell)
    const knee = g.joint('Beinknie', [side * .62, .38, z + splay], hip)
    g.tube('fur', coat, hip, 6, [
      [side * .3, .3, z, .06, .06], [side * .46, .37, z + splay * .5, .055, .055], [side * .62, .38, z + splay, .05, .05, undefined, knee, .5],
      [side * .72, .17, z + splay * 1.3, .04, .04, trim, knee, 1], [side * .77, 0, z + splay * 1.45, .014, .014, hard, knee, 1],
    ])
    return { hip, knee, side, index }
  }))
  const claws = has('pincers') ? [-1, 1].map(side => {
    const arm = g.joint('Scherenarm', [side * .3, .3, -.36], shell)
    const claw = g.joint('Schere', [side * .46, .32, -.7], arm)
    g.tube('fur', coat, arm, 7, [[side * .3, .3, -.36, .07, .07], [side * .44, .32, -.54, .075, .075], [side * .46, .32, -.7, .07, .07, undefined, claw, .5]])
    g.tube('horn', marking, claw, 8, [
      [side * .46, .32, -.68, .08, .075], [side * .45, .34, -.86, .135, .1], [side * .39, .34, -1.02, .09, .07, hard], [side * .35, .34, -1.14, .01, .01, hard],
    ])
    g.tube('horn', hard, claw, 6, [[side * .5, .27, -.84, .05, .04], [side * .46, .26, -1, .035, .03], [side * .42, .27, -1.1, .006, .006]])
    return { arm, claw, side }
  }) : []
  if (has('spines')) for (let row = -1; row <= 1; row++) for (let spine = 0; spine < 4; spine++) {
    const z = .3 - .2 * spine, x = row * (.24 - .02 * Math.abs(spine - 1.5))
    const y = .35 + .21 * Math.sqrt(Math.max(0, 1 - (x / .52) ** 2))
    g.tube('horn', hard, shell, 5, [[x, y - .03, z, .05, .05], [x * 1.08, y + (row ? .13 : .2), z + .05, .004, .004]])
  }
  // A fan of long spikes along the rear rim; it glows in the colour of the markings. With it, a dead crawler cannot
  // roll onto its back and sinks down with its legs drawn in instead.
  const rolls = !has('crown')
  if (has('crown')) for (let spike = 0; spike < 7; spike++) {
    const angle = Math.PI * (.12 + .76 * spike / 6)
    const x = Math.cos(angle) * .42, z = .18 + Math.sin(angle) * .2, tall = .3 + .22 * Math.sin(angle)
    g.tube('plain', marking, shell, 5, [[x, .46, z, .055, .055], [x * 1.15, .46 + tall * .6, z + .1, .04, .04], [x * 1.25, .46 + tall, z + .22, .004, .004]])
  }
  return (rig, { time, stride, gait, attack, cast, hurt, fall }) => {
    const { bones, pivot } = rig
    const walk = Math.min(1, gait)
    const lunge = Math.sin(Math.min(1, attack) * Math.PI)
    shift(rig, shell, 0, .012 * Math.sin(time * 2) + .02 * walk * Math.abs(Math.sin(stride * 2)) + .1 * cast, -.22 * lunge + .06 * hurt)
    bones[shell].rotation.set(.32 * cast * (1 + .04 * Math.sin(time * 33)) - .1 * lunge, 0, .1 * hurt + .03 * walk * Math.sin(stride * 2))
    for (const { hip, knee, side, index } of legs) {
      // Neighbouring legs step in turn, three at a time.
      const phase = stride * 2 + ((index + (side > 0 ? 0 : 1)) % 2 ? Math.PI : 0)
      bones[hip].rotation.y = side * Math.sin(phase) * .32 * walk
      bones[hip].rotation.z = side * (Math.max(0, Math.cos(phase)) * .3 * walk - .12 * cast + .5 * fall)
      bones[knee].rotation.z = -side * .9 * fall
    }
    for (const { arm, claw, side } of claws) {
      // The pincers open wide and snap shut in front of the body.
      const snap = arc(attack, -.35, .55)
      bones[arm].rotation.set(.3 * cast, side * (snap + .04 * Math.sin(time * 1.3 + side)), 0)
      bones[claw].rotation.y = side * (.1 + .1 * Math.sin(time * 1.7 + side) + .6 * snap)
    }
    // A dead crawler lies on its back.
    pivot.rotation.set(0, 0, rolls ? fall * Math.PI : fall * .12)
    pivot.position.set(0, rolls ? fall * .62 : -fall * .07, 0)
  }
}

/**
 * A soft dome that squashes and stretches: it hops when it has no legs and no wings, and drifts when it hovers. The
 * wispy tail of a hovering dome ends above the ground, `clearance` below its body in model units.
 */
function blob(g: UnicornGeometry, look: MobLook, clearance: number): Poser {
  const has = (trait: MobTrait) => hasTrait(look, trait)
  const { marking, trim, eye } = look
  const hovering = Boolean(look.hover)
  const body = g.joint('Rumpf', [0, 0, 0])
  const top = g.joint('Kuppe', [0, .5, 0], body)
  // The dome runs from the crown down, so the seam of its texture lies at the back.
  g.tube('barrel', 0xffffff, body, 14, [
    [0, .8, 0, .04, .04, undefined, top, 1], [0, .76, 0, .2, .2, undefined, top, 1], [0, .62, 0, .36, .36, undefined, top, .7],
    [0, .4, 0, .44, .44, undefined, top, .25], [0, .2, 0, .45, .46], [0, .06, 0, .38, .38], [0, 0, 0, .2, .2],
  ])
  for (const side of [-1, 1]) g.bead(eye, top, side * .16, .5, -.38, .05, .07, .05)
  if (has('core')) g.bead(marking, top, 0, .68, -.27, .07, .08, .06)
  if (has('brush')) for (const [x, z, lean] of [[0, 0, 0], [-.1, .04, -1], [.11, -.02, 1]]) g.tube('mane', trim, top, 6, [
    [x, .76, z, .06, .06], [x + lean * .08, .92, z, .05, .03, marking], [x + lean * .16, 1.04, z + .02, .004, .004, marking],
  ])
  if (has('crown')) for (let tongue = 0; tongue < 8; tongue++) {
    const x = Math.cos(TAU * tongue / 8), z = Math.sin(TAU * tongue / 8)
    g.tube('mane', marking, top, 5, [[x * .24, .66, z * .24, .08, .08], [x * .33, .88, z * .33, .055, .055], [x * .3, 1.08, z * .3, .004, .004]])
  }
  if (hovering) {
    const tail = Math.min(.4, clearance - .05)
    g.tube('mane', trim, body, 7, [[0, .08, 0, .22, .22], [0, .08 - (tail + .08) * .6, .08, .11, .11], [0, -tail, .16, .004, .004]])
  }
  return ({ bones, pivot }, { time, stride, gait, attack, cast, hurt, fall }) => {
    const walk = Math.min(1, gait)
    const lunge = Math.sin(Math.min(1, attack) * Math.PI)
    const hop = hovering ? 0 : Math.abs(Math.sin(stride)) * walk
    const stretch = 1 + .05 * Math.sin(time * 2.2) + .24 * (hop - .45 * walk) + .3 * lunge - .25 * hurt
    const swell = 1 + .16 * cast * (1 + .08 * Math.sin(time * 34))
    const wide = swell / Math.sqrt(Math.max(.3, stretch)) * (1 + .5 * fall)
    bones[body].scale.set(wide, stretch * swell * (1 - .86 * fall), wide)
    bones[body].position.set(0, .2 * hop, -.24 * lunge)
    bones[body].rotation.set(-.45 * lunge - (hovering ? .18 : .06) * walk + .2 * hurt, 0, 0)
    bones[top].rotation.set(.07 * Math.sin(time * 2.3) - .15 * hop, 0, .08 * Math.sin(time * 3.1))
    pivot.rotation.set(0, 0, 0)
    pivot.position.set(0, 0, 0)
  }
}

const builders: Readonly<Record<MobFamily, (g: UnicornGeometry, look: MobLook, clearance: number) => Poser>> = { beast, brute, crawler, blob }

interface Shape {
  readonly geometry: BufferGeometry
  readonly material: MeshStandardMaterial
  readonly joints: readonly Joint[]
  readonly pose: Poser
  users: number
}

/** Build the skinned surface of species `kind` at medium size, with its feet on Y = 0 and facing -Z. */
export function buildMobShape(kind: MobKind): Shape {
  const { family, look, name, size }: MobSpecies = species(kind)
  const g = new UnicornGeometry()
  const pose = builders[family](g, look, mobHover(look.hover, size) / mobSizes[size].scale)
  return { geometry: g.finish(), material: mobMaterial(name, look, family === 'brute' || family === 'blob'), joints: g.joints, pose, users: 0 }
}

const shared = new Map<MobKind, Shape>()

/**
 * A mob of species `kind` for the scene: feet on the ground at the origin of `object`, facing -Z and scaled to the
 * size of the species. All mobs of a species share one skinned surface and one material.
 */
export function createMobModel(kind: MobKind) {
  const shape = shared.get(kind) ?? buildMobShape(kind)
  if (shape.users++ === 0) shared.set(kind, shape)
  const { size, look }: MobSpecies = species(kind)
  const scale = mobSizes[size].scale
  const mesh = new SkinnedMesh(shape.geometry, shape.material)
  const bones = shape.joints.map(({ name }) => { const bone = new Bone(); bone.name = name; return bone })
  const rest = shape.joints.map(({ center, parent }, index): Vec3 => {
    const origin = index ? shape.joints[parent].center : [0, 0, 0]
    return [center[0] - origin[0], center[1] - origin[1], center[2] - origin[2]]
  })
  for (const [index, joint] of shape.joints.entries()) {
    bones[index].position.set(...rest[index])
    if (index === 0) mesh.add(bones[index])
    else bones[joint.parent].add(bones[index])
  }
  mesh.bind(new Skeleton(bones))
  // Skinning moves the surface, so the mesh is culled by a sphere that holds every pose.
  mesh.boundingSphere = new Sphere(new Vector3(0, .8, -.1), 2.4)
  mesh.castShadow = true
  mesh.receiveShadow = true
  const pivot = new Group(), lift = new Group(), object = new Group()
  pivot.add(mesh)
  lift.add(pivot)
  object.add(lift)
  object.name = `Mob ${kind}`
  object.scale.setScalar(scale)
  const hover = mobHover(look.hover, size) / scale
  const rig: Rig = { bones, rest, pivot }
  let disposed = false
  return {
    object,
    /** Blocks from the feet to the top of the body, for labels above it. */
    height: mobBody(kind).height + mobHover(look.hover, size),
    radius: mobBody(kind).radius,
    pose(input: MobPoseInput) {
      shape.pose(rig, input)
      // Hovering bodies bob in the air and sink to the ground when they die.
      lift.position.y = hover ? (hover + .08 * Math.sin(input.time * 1.9)) * (1 - input.fall) : 0
    },
    dispose() {
      if (disposed) return
      disposed = true
      object.removeFromParent()
      mesh.skeleton.dispose()
      if (--shape.users === 0) {
        shape.geometry.dispose()
        disposeMobMaterial(shape.material)
        shared.delete(kind)
      }
    },
  }
}

export type MobModel = ReturnType<typeof createMobModel>
