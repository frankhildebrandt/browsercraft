import {
  AdditiveBlending, BufferGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh,
  MeshBasicMaterial, RingGeometry, SphereGeometry, Vector3,
} from 'three'
import type { Sprite } from 'three'
import { ability } from '../../game/combat/abilities'
import type { AbilityDefinition, AbilityId, BoltLook } from '../../game/combat/abilities'
import { mobRanks, species } from '../../game/combat/bestiary'
import type { MobSpecies } from '../../game/combat/bestiary'
import { MOB_MOTION } from '../../game/combat/combat-wire'
import type { CombatEvent } from '../../game/combat/combat-wire'
import { damageKinds } from '../../game/combat/damage'
import type { FighterRef } from '../../game/combat/fighter'
import { mobAlive } from '../../game/combat/mob-roster'
import type { MobFigure } from '../../game/combat/mob-roster'
import type { Vec3 } from '../../world/grid'
import { disposeLabel, speechBubble } from '../npc-labels'
import { PLATE_RISE, mobHealthBar, mobNameplate, temperColors } from './mob-labels'
import type { MobHealthBar } from './mob-labels'
import { createMobModel } from './mob-model'
import type { MobModel } from './mob-model'
import { mobPulse } from './mob-skin'

/** Seconds over which a mob glides from one confirmed position to the next; the server sends ten a second. */
const BLEND_SECONDS = .12
/** A mob that moved farther than this at once was put somewhere else and does not glide there. */
const SNAP_DISTANCE = 8
/** Radians of the gait per block walked at medium size. */
const STRIDE = 4
const PLATE_RANGE = 12
/** Beyond this distance bones keep their last pose; beyond `HIDE_BEYOND` a mob is not drawn. */
const POSE_RANGE = 60
const HIDE_BEYOND = 96
const ATTACK_SECONDS = .5
const HURT_SECONDS = .3
const FALL_SECONDS = .7
/** A corpse starts to sink into the ground after this many seconds. */
const SINK_AFTER = 3.4
const SINK_SPEED = .4
const BUBBLE_SECONDS = 5
const BUBBLE_FADE = .6
const BURST_SECONDS = .45
/** Blocks a second a shot or spell flies; it is drawn after the hit is decided, so it is quick. */
const BOLT_SPEED = 46
const DANGER = 0xff5533

const boltColors: Readonly<Record<BoltLook, number>> = {
  arrow: 0x8a6a45, stone: 0x8d8a83, fire: 0xff8a3c, frost: 0x9fdcff, storm: 0xfff07a, ley: 0xc79bff, venom: 0x9fe05a,
}

const smooth = (value: number) => { const t = Math.min(1, Math.max(0, value)); return t * t * (3 - 2 * t) }

interface Shown {
  figure: MobFigure
  readonly model: MobModel
  /** Where the mob stands; the model below it turns and is scaled, the labels are not. */
  readonly root: Group
  readonly labels: Group
  readonly from: Vector3
  readonly to: Vector3
  blend: number
  yaw: number
  stride: number
  gait: number
  attack: number
  hurt: number
  fall: number
  deadFor: number
  cast?: { readonly start: number; readonly until: number }
  plate?: Sprite
  bar?: MobHealthBar
  bubble?: { readonly sprite: Sprite; age: number }
}

interface Telegraph { readonly owner: FighterRef; readonly group: Group; readonly fill: Mesh; readonly wall: Mesh; readonly start: number; readonly until: number; readonly radius: number }
interface Burst { readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>; readonly radius: number; age: number }
interface Bolt { readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>; readonly from: Vector3; readonly to: Vector3; readonly duration: number; age: number }

/** A wall of light around the unit circle that fades towards its upper edge. */
function lightWall(segments = 48) {
  const positions: number[] = [], colors: number[] = [], faces: number[] = []
  for (let segment = 0; segment <= segments; segment++) {
    const angle = segment / segments * Math.PI * 2
    positions.push(Math.cos(angle), 0, Math.sin(angle), Math.cos(angle), 1, Math.sin(angle))
    colors.push(1, 1, 1, .55, 1, 1, 1, 0)
    if (segment < segments) faces.push(segment * 2, segment * 2 + 1, segment * 2 + 2, segment * 2 + 1, segment * 2 + 3, segment * 2 + 2)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 4))
  geometry.setIndex(faces)
  return geometry
}

const flat = <T extends BufferGeometry>(geometry: T) => geometry.rotateX(-Math.PI / 2)
const glow = (color: number, opacity: number) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: DoubleSide,
  blending: AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })

/**
 * The mobs of an island in the scene: skinned models that glide between the positions the server confirms, name tags
 * and health bars, a ring under the selected mob, and the effects of a fight: the area a mob is about to hit, shots
 * and spells on their way, and rings where an area ability lands.
 */
export class MobFigures {
  readonly object = new Group()
  private readonly shown = new Map<number, Shown>()
  private readonly telegraphs: Telegraph[] = []
  private readonly bursts: Burst[] = []
  private readonly bolts: Bolt[] = []
  private readonly disc = flat(new CircleGeometry(1, 48))
  private readonly rim = flat(new RingGeometry(.93, 1, 64))
  private readonly wall = lightWall()
  private readonly wave = flat(new RingGeometry(.8, 1, 64))
  private readonly orb = new SphereGeometry(.13, 10, 8)
  private readonly shaft = new CylinderGeometry(.03, .03, 1, 6).rotateX(Math.PI / 2)
  private readonly rock = new IcosahedronGeometry(.17, 0)
  private readonly ring = new Mesh(flat(new RingGeometry(.84, 1, 48)), glow(0xffffff, .8))
  private readonly scratch = new Vector3()
  private clock = 0
  private selected?: number
  private focused?: number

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

  /** The middle of the body of mob `id` as it is drawn, where shots arrive. */
  center(id: number): Vec3 | undefined {
    const shown = this.shown.get(id)
    if (!shown) return
    const { x, y, z } = shown.root.position
    return [x, y + shown.model.height * .55, z]
  }

  /** A place just above the head of mob `id`, for text that floats up from it. */
  top(id: number): Vec3 | undefined {
    const shown = this.shown.get(id)
    if (!shown) return
    const { x, y, z } = shown.root.position
    return [x, y + shown.model.height + .2, z]
  }

  /**
   * Show what a fight event looks like: strikes, flinches, casts with the area they announce, shots on their way and
   * the ring of an area ability that lands. `locate` gives the chest of a player.
   */
  event(event: CombatEvent, locate: (player: string) => Vec3 | undefined) {
    const where = (fighter: FighterRef) => typeof fighter === 'number' ? this.center(fighter) : locate(fighter)
    const mob = (fighter: FighterRef) => typeof fighter === 'number' ? this.shown.get(fighter) : undefined
    if (event[0] === 'hit' || event[0] === 'miss') {
      const [type, from, to, id] = event
      const definition: AbilityDefinition = ability(id)
      const attacker = mob(from)
      if (attacker && attacker.attack <= 0) attacker.attack = attacker.cast ? .45 : .01
      if (attacker) attacker.cast = undefined
      const victim = mob(to)
      if (victim && type === 'hit') victim.hurt = 1
      const start = where(from), end = where(to)
      if (definition.bolt && !definition.radius && start && end) this.shoot(definition.bolt, start, end, type === 'miss')
    } else if (event[0] === 'cast') {
      const [, from, id, seconds, , center] = event
      const caster = mob(from)
      if (caster) caster.cast = { start: this.clock, until: this.clock + seconds }
      const { radius }: AbilityDefinition = ability(id)
      if (center && radius && typeof from === 'number') this.announce(from, center, radius, seconds)
    } else if (event[0] === 'burst') {
      const [, from, id, center] = event
      const caster = mob(from)
      if (caster) {
        caster.attack = .45
        caster.cast = undefined
      }
      this.land(from, id, center, where(from))
    } else if (event[0] === 'stop' || event[0] === 'die' || event[0] === 'evade') {
      const caster = mob(event[1])
      if (caster) caster.cast = undefined
      this.withdraw(event[1])
    } else if (event[0] === 'say') this.say(event[1], event[2])
  }

  /** Let mob `id` call out `text` in a bubble above it. */
  say(id: number, text: string) {
    const shown = this.shown.get(id)
    if (!shown) return
    this.silence(shown)
    const sprite = speechBubble(text)
    sprite.position.y = PLATE_RISE + .3
    sprite.renderOrder = 6
    shown.labels.add(sprite)
    shown.bubble = { sprite, age: 0 }
  }

  update(dt: number, eye: Vector3) {
    this.clock += dt
    mobPulse.value = this.clock
    for (const shown of this.shown.values()) this.animate(shown, dt, eye)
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
    this.effects(dt)
  }

  /** Remove every mob and effect, as when the island changes. */
  clear() {
    for (const shown of [...this.shown.values()]) this.remove(shown)
    for (const telegraph of this.telegraphs.splice(0)) this.dropTelegraph(telegraph)
    for (const { mesh } of [...this.bursts.splice(0), ...this.bolts.splice(0)]) this.dropMesh(mesh)
    this.selected = this.focused = undefined
    this.ring.visible = false
  }

  private add(figure: MobFigure) {
    const model = createMobModel(figure.kind)
    const root = new Group(), labels = new Group()
    root.position.set(...figure.position)
    model.object.rotation.y = figure.yaw
    labels.position.y = model.height + .18
    labels.scale.setScalar(Math.min(2.2, .85 + .2 * model.object.scale.x))
    root.add(model.object, labels)
    this.object.add(root)
    const dead = !mobAlive(figure)
    this.shown.set(figure.id, { figure, model, root, labels, from: root.position.clone(), to: root.position.clone(), blend: 1, yaw: figure.yaw,
      stride: figure.id * 1.7, gait: 0, attack: 0, hurt: 0, fall: dead ? 1 : 0, deadFor: dead ? SINK_AFTER : 0 })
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
    this.silence(shown)
    if (shown.plate) disposeLabel(shown.plate)
    shown.bar?.dispose()
    shown.model.dispose()
    shown.root.removeFromParent()
    this.withdraw(shown.figure.id)
  }

  private silence(shown: Shown) {
    if (!shown.bubble) return
    shown.bubble.sprite.removeFromParent()
    disposeLabel(shown.bubble.sprite)
    shown.bubble = undefined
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
    shown.yaw += Math.atan2(Math.sin(figure.yaw - shown.yaw), Math.cos(figure.yaw - shown.yaw)) * Math.min(1, dt * 12)
    model.object.rotation.y = shown.yaw
    const dead = figure.motion === MOB_MOTION.dead
    const pace = dead ? 0 : figure.motion === MOB_MOTION.walk ? 1 : figure.motion === MOB_MOTION.run || figure.motion === MOB_MOTION.evade ? 2 : 0
    shown.gait += (pace - shown.gait) * Math.min(1, dt * 8)
    if (shown.attack > 0) shown.attack = shown.attack + dt / ATTACK_SECONDS >= 1 ? 0 : shown.attack + dt / ATTACK_SECONDS
    shown.hurt = Math.max(0, shown.hurt - dt / HURT_SECONDS)
    shown.deadFor = dead ? shown.deadFor + dt : 0
    shown.fall = dead ? Math.min(1, shown.fall + dt / FALL_SECONDS) : 0
    model.object.position.y = -Math.max(0, shown.deadFor - SINK_AFTER) * SINK_SPEED
    if (shown.cast && (dead || this.clock > shown.cast.until + .4)) shown.cast = undefined
    // A mob seen in the middle of a cast that was never announced still winds up.
    const cast = shown.cast ? smooth((this.clock - shown.cast.start) / (shown.cast.until - shown.cast.start))
      : figure.motion === MOB_MOTION.cast ? .6 : 0
    if (distance < POSE_RANGE + model.height * 6) {
      model.pose({ time: this.clock + figure.id * .37, stride: shown.stride, gait: shown.gait, attack: shown.attack, cast, hurt: shown.hurt,
        fall: smooth(shown.fall) })
    }
    this.label(shown, distance)
    if (shown.bubble) {
      shown.bubble.age += dt
      shown.bubble.sprite.material.opacity = Math.min(1, (BUBBLE_SECONDS - shown.bubble.age) / BUBBLE_FADE)
      if (shown.bubble.age >= BUBBLE_SECONDS) this.silence(shown)
    }
  }

  /** Show the name tag near the player and for mobs in a fight, and the health bar once a mob is hurt or chosen. */
  private label(shown: Shown, distance: number) {
    const { figure, labels } = shown
    const alive = mobAlive(figure)
    const chosen = figure.id === this.selected || figure.id === this.focused
    const showBar = alive && (chosen || figure.health < 1)
    const showPlate = alive && (showBar || distance < PLATE_RANGE)
    if (showPlate && !shown.plate) {
      const { name, rank, behaviour }: MobSpecies = species(figure.kind)
      shown.plate = mobNameplate(name, figure.level, mobRanks[rank].name, behaviour.temper)
      shown.plate.position.y = .12
      labels.add(shown.plate)
    }
    if (shown.plate) shown.plate.visible = showPlate
    if (showBar && !shown.bar) {
      shown.bar = mobHealthBar((species(figure.kind) as MobSpecies).behaviour.temper)
      labels.add(shown.bar.back, shown.bar.fill)
    }
    if (shown.bar) {
      shown.bar.back.visible = showBar
      shown.bar.set(figure.health)
    }
  }

  /** Mark the circle an ability of `owner` will hit: it fills from the middle as the cast runs out. */
  private announce(owner: FighterRef, center: Vec3, radius: number, seconds: number) {
    this.withdraw(owner)
    const group = new Group()
    group.position.set(center[0], center[1] + .07, center[2])
    const area = new Mesh(this.disc, glow(DANGER, .14)), edge = new Mesh(this.rim, glow(DANGER, .9))
    const fill = new Mesh(this.disc, glow(DANGER, .3))
    const wall = new Mesh(this.wall, glow(DANGER, .7))
    wall.material.vertexColors = true
    area.scale.setScalar(radius)
    edge.scale.setScalar(radius)
    wall.scale.set(radius, 1.4, radius)
    fill.position.y = .02
    group.add(area, edge, fill, wall)
    group.renderOrder = 1
    this.object.add(group)
    this.telegraphs.push({ owner, group, fill, wall, start: this.clock, until: this.clock + seconds, radius })
  }

  /** Take back the announcement of `owner`, whose cast ended. */
  private withdraw(owner: FighterRef) {
    for (let index = this.telegraphs.length - 1; index >= 0; index--) {
      if (this.telegraphs[index].owner === owner) this.dropTelegraph(this.telegraphs.splice(index, 1)[0])
    }
  }

  private dropTelegraph({ group }: Telegraph) {
    group.removeFromParent()
    for (const child of group.children) ((child as Mesh).material as MeshBasicMaterial).dispose()
  }

  private dropMesh(mesh: Mesh<BufferGeometry, MeshBasicMaterial>) {
    mesh.removeFromParent()
    mesh.material.dispose()
  }

  /** An area ability lands: its announcement goes, a ring runs outward, and what was thrown arrives from `from`. */
  private land(owner: FighterRef, id: AbilityId, center: Vec3, from?: Vec3) {
    this.withdraw(owner)
    const definition: AbilityDefinition = ability(id)
    const strike = definition.effects.find(effect => effect.kind === 'damage')
    const color = strike?.kind === 'damage' ? Number.parseInt(damageKinds[strike.type].color.slice(1), 16) : 0xffffff
    const mesh = new Mesh(this.wave, glow(color, .85))
    mesh.position.set(center[0], center[1] + .1, center[2])
    this.object.add(mesh)
    this.bursts.push({ mesh, radius: definition.radius ?? 3, age: 0 })
    if (definition.bolt && from && definition.center === 'target') this.shoot(definition.bolt, [from[0], from[1] + 1, from[2]], center, false)
  }

  /** Send a shot or spell from `from` to `to`; a miss flies past above its target. */
  private shoot(look: BoltLook, from: Vec3, to: Vec3, miss: boolean) {
    const solid = look === 'arrow' || look === 'stone'
    const material = solid ? new MeshBasicMaterial({ color: boltColors[look], toneMapped: false })
      : new MeshBasicMaterial({ color: boltColors[look], transparent: true, opacity: .95, depthWrite: false, blending: AdditiveBlending, toneMapped: false })
    const mesh = new Mesh(look === 'arrow' ? this.shaft : look === 'stone' ? this.rock : this.orb, material)
    const start = new Vector3(...from), end = new Vector3(...to)
    if (miss) end.add(new Vector3(.6, .9, .6))
    mesh.position.copy(start)
    mesh.lookAt(end)
    // Spells stretch into a streak along their flight.
    if (!solid) mesh.scale.set(1, 1, 3.2)
    this.object.add(mesh)
    this.bolts.push({ mesh, from: start, to: end, age: 0, duration: Math.min(.4, Math.max(.07, start.distanceTo(end) / BOLT_SPEED)) })
  }

  private effects(dt: number) {
    for (let index = this.telegraphs.length - 1; index >= 0; index--) {
      const telegraph = this.telegraphs[index]
      const { fill, wall, start, until, radius } = telegraph
      // A cast that neither landed nor was called off is over shortly after its time.
      if (this.clock > until + .5) {
        this.dropTelegraph(this.telegraphs.splice(index, 1)[0])
        continue
      }
      const progress = Math.min(1, (this.clock - start) / Math.max(.05, until - start))
      fill.scale.setScalar(Math.max(.02, radius * progress))
      const flicker = .75 + .25 * Math.sin(this.clock * (8 + 10 * progress));
      (wall.material as MeshBasicMaterial).opacity = .35 + .45 * progress * flicker
    }
    for (let index = this.bursts.length - 1; index >= 0; index--) {
      const burst = this.bursts[index]
      burst.age += dt
      const progress = burst.age / BURST_SECONDS
      if (progress >= 1) {
        this.dropMesh(this.bursts.splice(index, 1)[0].mesh)
        continue
      }
      burst.mesh.scale.setScalar(burst.radius * (.25 + .75 * smooth(progress)))
      burst.mesh.material.opacity = .85 * (1 - progress)
    }
    for (let index = this.bolts.length - 1; index >= 0; index--) {
      const bolt = this.bolts[index]
      bolt.age += dt
      if (bolt.age >= bolt.duration) {
        this.dropMesh(this.bolts.splice(index, 1)[0].mesh)
        continue
      }
      bolt.mesh.position.lerpVectors(bolt.from, bolt.to, bolt.age / bolt.duration)
    }
  }
}
