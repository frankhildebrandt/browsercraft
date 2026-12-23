import { angleDifference, smooth } from 'slop3.js/animation/interpolation'
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three'
import type { Object3D, PerspectiveCamera } from 'three'
import { species } from '../../game/combat/bestiary'
import type { MobKind, MobSpecies } from '../../game/combat/bestiary'
import { HIT_CRITICAL, MOB_MOTION } from '../../game/combat/combat-wire'
import type { CombatEvent } from '../../game/combat/combat-wire'
import type { FighterRef } from '../../game/combat/fighter'
import { mobAlive } from '../../game/combat/mob-roster'
import type { MobFigure } from '../../game/combat/mob-roster'
import type { Vec3 } from '../../world/grid'
import type { FighterBody } from '../combat/fighter-body'
import { temperColors } from './mob-labels'
import { createMobModel } from './mob-model'
import type { MobModel } from './mob-model'
import { mobPulse } from './mob-skin'
import { MobTag, TAG_RISE } from './mob-tag'
import { clearance, tagHeight } from './tag-place'
import { stackTags } from './tag-stack'

/** Seconds over which a mob glides from one confirmed position to the next; the server sends ten a second. */
const BLEND_SECONDS = .12
/** A mob that moved farther than this at once was put somewhere else and does not glide there. */
const SNAP_DISTANCE = 8
/** Radians of the gait per block walked at medium size. */
const STRIDE = 4
const PLATE_RANGE = 12
/** The mobs a quest asks for are named from farther away. */
const PREY_RANGE = 28
/**
 * Labels keep their size on the screen up to a distance and only then get smaller: that of the chosen mob, whose
 * health and spells must stay readable across a whole fight, much farther than the others.
 */
const PLATE_NEAR = 4.5
const PLATE_FAR = 7
const CHOSEN_FAR = 16
const PLATE_RATE = 10
/** Space between the head of a mob and its tag, and how fast a tag makes room for another. */
const TAG_LIFT = .3
const STACK_RATE = 9
/** How far arms, horns and antlers stand out from the body, as a multiple of its radius. */
const BODY_REACH = 1.6
/** Beyond this distance bones keep their last pose; beyond `HIDE_BEYOND` a mob is not drawn. */
const POSE_RANGE = 60
const HIDE_BEYOND = 96
const ATTACK_SECONDS = .5
const HURT_SECONDS = .3
const FALL_SECONDS = .7
/** A corpse starts to sink into the ground after this many seconds. */
const SINK_AFTER = 3.4
const SINK_SPEED = .4
/** Blocks a heavy blow throws a body back, and how fast it comes forward again. */
const RECOIL = .28
const RECOIL_RATE = 9

interface Shown {
  figure: MobFigure
  readonly model: MobModel
  /** Where the mob stands; the model below it turns and is scaled, the labels are not. */
  readonly root: Group
  readonly tag: MobTag
  readonly from: Vector3
  readonly to: Vector3
  blend: number
  /** Distance up to which the labels keep their size on the screen right now. */
  reach: number
  /** Blocks the tag is lifted to leave another one free. */
  lift: number
  yaw: number
  stride: number
  gait: number
  attack: number
  hurt: number
  fall: number
  deadFor: number
  cast?: { readonly start: number; readonly until: number }
  /** A blow on its way: the seconds until it arrives, how hard it throws the body back and from which heading it comes. */
  blow?: { left: number; readonly force: number; readonly away: readonly [number, number] }
  readonly recoil: Vector3
}

const flatRing = new RingGeometry(.84, 1, 48).rotateX(-Math.PI / 2)

/**
 * The mobs of an island in the scene: skinned models that glide between the positions the server confirms, strike and
 * flinch in a fight, with name tags, health bars and a ring under the selected mob.
 */
export class MobFigures {
  readonly object = new Group()
  /** Receives the model of every mob that enters, before it is drawn for the first time. */
  onEnter?: (model: Object3D) => void
  /** Hears of every mob that leaves the scene. */
  onLeave?: (id: number) => void
  private readonly shown = new Map<number, Shown>()
  private readonly ring = new Mesh(flatRing, new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false,
    side: DoubleSide, blending: AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  private readonly scratch = new Vector3()
  private clock = 0
  private selected?: number
  private focused?: number
  private prey: ReadonlySet<MobKind> = new Set()

  constructor() {
    this.object.name = 'Mobs'
    this.ring.visible = false
    this.ring.renderOrder = 2
    this.object.add(this.ring)
  }

  /** Show exactly `figures`, keeping the models of those that were already there. */
  sync(figures: readonly MobFigure[]) {
    const leaving = new Set(this.shown.keys())
    for (const figure of figures) {
      leaving.delete(figure.id)
      const shown = this.shown.get(figure.id)
      if (shown && shown.figure.kind === figure.kind && shown.figure.level === figure.level) this.move(shown, figure)
      else {
        if (shown) this.remove(shown)
        this.add(figure)
      }
    }
    for (const id of leaving) this.remove(this.shown.get(id)!)
  }

  /** Mark the mob the player has selected with a ring on the ground. */
  select(id?: number | null) { this.selected = id ?? undefined }

  /** Show the name tag of the mob the player aims at, whatever its distance. */
  focus(id?: number) { this.focused = id }

  /** Mark every mob of these species as prey of a quest. */
  seek(prey: ReadonlySet<MobKind>) { this.prey = prey }

  /** Where mob `id` is drawn and how big it is; undefined while it is not in the scene. */
  body(id: number): FighterBody | undefined {
    const shown = this.shown.get(id)
    if (!shown) return
    const { root: { position: { x, y, z } }, model: { height, radius }, yaw } = shown
    const reach = radius * .95 + .1
    return { feet: [x, y, z], height, radius, yaw, hands: [[x - Math.sin(yaw) * reach, y + height * .62, z - Math.cos(yaw) * reach]] }
  }

  /** A place just above the name tag of mob `id`, for text that floats up from it. */
  top(id: number): Vec3 | undefined {
    const shown = this.shown.get(id)
    if (!shown) return
    const { root: { position }, tag: { object: tag } } = shown, { x, y, z } = this.scratch.addVectors(position, tag.position)
    return [x, y + TAG_RISE * tag.scale.y, z]
  }

  /** Let mobs act out a fight event: strikes, casts, and flinches `delay` seconds later, when a shot arrives. */
  event(event: CombatEvent, delay = 0) {
    const mob = (fighter: FighterRef) => typeof fighter === 'number' ? this.shown.get(fighter) : undefined
    if (event[0] === 'hit' || event[0] === 'miss') {
      const attacker = mob(event[1]), victim = mob(event[2])
      if (attacker) {
        if (attacker.attack <= 0) attacker.attack = attacker.cast ? .45 : .01
        attacker.cast = undefined
      }
      if (victim && event[0] === 'hit') {
        const yaw = victim.figure.yaw
        victim.blow = { left: delay, force: event[5] & HIT_CRITICAL ? 1.7 : 1, away: [Math.sin(yaw), Math.cos(yaw)] }
      }
    } else if (event[0] === 'cast') {
      const caster = mob(event[1])
      if (!caster) return
      caster.cast = { start: this.clock, until: this.clock + event[3] }
      caster.tag.winds(event[2])
    } else if (event[0] === 'burst') {
      const caster = mob(event[1])
      if (!caster) return
      caster.attack = .45
      caster.cast = undefined
    } else if (event[0] === 'stop' || event[0] === 'die' || event[0] === 'evade') {
      const caster = mob(event[1])
      if (caster) caster.cast = undefined
    } else if (event[0] === 'rouse') this.shown.get(event[1])?.tag.startle()
  }

  update(dt: number, camera: PerspectiveCamera) {
    const eye = camera.position
    this.clock += dt
    mobPulse.value = this.clock
    for (const shown of this.shown.values()) this.animate(shown, dt, eye)
    this.stack(dt, camera)
    const target = this.selected === undefined ? undefined : this.shown.get(this.selected)
    this.ring.visible = Boolean(target && mobAlive(target.figure))
    if (target && this.ring.visible) {
      const { behaviour }: MobSpecies = species(target.figure.kind)
      this.ring.position.copy(target.root.position)
      this.ring.position.y += .07
      this.ring.scale.setScalar(target.model.radius * 1.2 + .28 + .03 * Math.sin(this.clock * 4))
      this.ring.rotation.y = this.clock * .6
      this.ring.material.color.set(temperColors[behaviour.temper].bar)
    }
  }

  /** Put every tag over the head of its mob or lower to stay in view, free of the body, and those that would cover each other above one another. */
  private stack(dt: number, camera: PerspectiveCamera) {
    const eye = camera.position
    const tagged = [...this.shown.values()].filter(({ root, tag }) => root.visible && tag.extent)
    const boxes = tagged.map(({ figure, root, model, tag }) => {
      const { width, above, below } = tag.extent!, scale = tag.object.scale.x
      const rest = tagHeight(camera, root.position, model.height, model.height + TAG_LIFT, above * scale)
      const place = root.position.clone().setY(root.position.y + rest)
      return { place, width: width * scale, above: above * scale, below: below * scale, chosen: figure.id === this.selected }
    })
    const lifts = stackTags(boxes, eye)
    tagged.forEach((shown, index) => {
      shown.lift += (lifts[index] - shown.lift) * Math.min(1, dt * STACK_RATE)
      const { place } = boxes[index], { tag: { object: tag }, root, model } = shown
      place.y += shown.lift
      const nearer = clearance(place, eye, model.radius * BODY_REACH)
      tag.position.copy(place).lerp(eye, nearer).sub(root.position)
      tag.scale.multiplyScalar(1 - nearer)
    })
  }

  /** Remove every mob, as when the island changes. */
  clear() {
    for (const shown of [...this.shown.values()]) this.remove(shown)
    this.selected = this.focused = undefined
    this.ring.visible = false
  }

  private add(figure: MobFigure) {
    const model = createMobModel(figure.kind)
    const root = new Group(), tag = new MobTag(figure)
    root.position.set(...figure.position)
    model.object.rotation.y = figure.yaw
    tag.object.position.y = model.height + TAG_LIFT
    root.add(model.object, tag.object)
    this.object.add(root)
    this.onEnter?.(model.object)
    const dead = !mobAlive(figure)
    this.shown.set(figure.id, { figure, model, root, tag, from: root.position.clone(), to: root.position.clone(), blend: 1, reach: PLATE_FAR, lift: 0, yaw: figure.yaw,
      stride: figure.id * 1.7, gait: 0, attack: 0, hurt: 0, fall: dead ? 1 : 0, deadFor: dead ? SINK_AFTER : 0,
      recoil: new Vector3() })
  }

  private move(shown: Shown, figure: MobFigure) {
    const [x, y, z] = figure.position
    if (shown.to.x !== x || shown.to.y !== y || shown.to.z !== z) {
      shown.from.copy(shown.root.position)
      shown.to.set(x, y, z)
      shown.blend = shown.from.distanceTo(shown.to) > SNAP_DISTANCE ? 1 : 0
    }
    shown.figure = figure
  }

  private remove(shown: Shown) {
    this.shown.delete(shown.figure.id)
    shown.tag.dispose()
    shown.model.dispose()
    shown.root.removeFromParent()
    this.onLeave?.(shown.figure.id)
  }

  private animate(shown: Shown, dt: number, eye: Vector3) {
    const { figure, model, root } = shown
    const before = this.scratch.copy(root.position)
    shown.blend = Math.min(1, shown.blend + dt / BLEND_SECONDS)
    root.position.lerpVectors(shown.from, shown.to, shown.blend)
    const moved = Math.hypot(root.position.x - before.x, root.position.z - before.z)
    const distance = root.position.distanceTo(eye)
    root.visible = distance < HIDE_BEYOND
    if (!root.visible) return
    const scale = model.object.scale.x
    shown.stride += moved * STRIDE / scale
    shown.yaw += angleDifference(shown.yaw, figure.yaw) * Math.min(1, dt * 12)
    model.object.rotation.y = shown.yaw
    this.flinch(shown, dt)
    // The blow that kills a mob is seen to arrive before it falls.
    const dead = figure.motion === MOB_MOTION.dead && !shown.blow
    const pace = dead ? 0 : figure.motion === MOB_MOTION.walk ? 1 : figure.motion === MOB_MOTION.run || figure.motion === MOB_MOTION.evade ? 2 : 0
    shown.gait += (pace - shown.gait) * Math.min(1, dt * 8)
    if (shown.attack > 0) shown.attack = shown.attack + dt / ATTACK_SECONDS >= 1 ? 0 : shown.attack + dt / ATTACK_SECONDS
    shown.hurt = Math.max(0, shown.hurt - dt / HURT_SECONDS)
    shown.deadFor = dead ? shown.deadFor + dt : 0
    shown.fall = dead ? Math.min(1, shown.fall + dt / FALL_SECONDS) : 0
    model.object.position.copy(shown.recoil).y = -Math.max(0, shown.deadFor - SINK_AFTER) * SINK_SPEED
    if (shown.cast && (dead || this.clock > shown.cast.until + .4)) shown.cast = undefined
    // A mob seen in the middle of a cast that was never announced still winds up.
    const cast = shown.cast ? smooth((this.clock - shown.cast.start) / (shown.cast.until - shown.cast.start))
      : figure.motion === MOB_MOTION.cast ? .6 : 0
    if (distance < POSE_RANGE + model.height * 6) {
      model.pose({ time: this.clock + figure.id * .37, stride: shown.stride, gait: shown.gait, attack: shown.attack, cast, hurt: shown.hurt,
        fall: smooth(shown.fall) })
    }
    this.label(shown, distance, dt)
  }

  /** Let a blow that arrives throw the body back for a moment; bigger bodies hardly move. */
  private flinch(shown: Shown, dt: number) {
    const { recoil, blow, model } = shown
    recoil.multiplyScalar(Math.exp(-dt * RECOIL_RATE))
    if (!blow || (blow.left -= dt) > 0) return
    shown.blow = undefined
    shown.hurt = Math.min(1.5, blow.force)
    const force = RECOIL * blow.force / Math.max(1, model.radius * 1.6)
    recoil.set(blow.away[0] * force, 0, blow.away[1] * force)
  }

  /** Show the name near the player and for mobs in a fight, and the health once a mob is hurt, casts or is chosen. */
  private label(shown: Shown, distance: number, dt: number) {
    const { figure, tag, model, cast } = shown
    shown.reach += ((figure.id === this.selected ? CHOSEN_FAR : PLATE_FAR) - shown.reach) * Math.min(1, dt * PLATE_RATE)
    tag.object.scale.setScalar(Math.min(2.2, .85 + .2 * model.object.scale.x) * Math.min(distance, shown.reach) / PLATE_NEAR)
    const alive = mobAlive(figure)
    const casting = alive && cast ? Math.min(1, (this.clock - cast.start) / (cast.until - cast.start)) : undefined
    const health = alive && (casting !== undefined || figure.id === this.selected || figure.id === this.focused || figure.health < 1)
    const prey = this.prey.has(figure.kind)
    tag.update({ name: alive && (health || distance < (prey ? PREY_RANGE : PLATE_RANGE)), health, cast: casting, prey }, figure.health, dt)
  }
}
