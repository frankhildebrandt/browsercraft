import { angleDifference } from 'slop3.js/animation/interpolation'
import type { Vec3 } from '../world/grid'
import type { TransitRide } from '../world/cableway/service'
import { AnimationMixer, CanvasTexture, Group, LoopOnce, Quaternion, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three'
import type { AnimationAction } from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import type { AnimationClip } from 'three'
import { decodeAppearance, isClassicAvatar } from '../characters/appearance'
import type { Avatar, ClassicAvatar } from '../characters/appearance'
import { followCape } from './characters/cape-motion'
import { characterBounds, characterModel, disposeCharacter } from './characters/character-model'
import { disposeHeroFigure, heroFigure, isHeroAppearance } from './characters/hero-figure'
import { characterMotionClip, characterMotions } from './characters/character-motion'
import { blinkOffset, followBlink } from './characters/eye-blink'
import type { Motion, Peer } from '../multiplayer/protocol'
import { loadModel } from './models'
import { mediaUrl } from '../update/version'
import { rowingHands } from './rowing-pose'
import type { RowingPose } from './rowing-pose'
import type { Rest } from '../game/rest'
import { GliderView } from './glider-view'
import type { HandTorchModels } from './hand-torch-model'
import { FightingFigure } from './combat/fighting-figure'
import { sizeLabel } from './label-size'

export type AvatarFrame = Pick<Peer, 'avatar' | 'pose' | 'strike' | 'glide' | 'offhandTorch'> & {
  motion: Motion | 'Row'
  /** Sitting or lying: the body keeps this heading and pose whatever the figure looks at. */
  rest?: Rest
  rowing?: RowingPose
  /** Playback speed of the motion clip, for figures that move slower than a player. */
  pace?: number
}
/** A figure the avatars follow: a remote player or anything else drawn with a character rig. */
export type AvatarPeer = Pick<Peer, 'id' | 'name' | 'avatar' | 'pose' | 'motion' | 'strike' | 'ride' | 'glide' | 'rest' | 'offhandTorch'> &
  Pick<AvatarFrame, 'pace'>

/** How a set of avatars labels and culls its figures; remote players use the defaults. */
export interface AvatarOptions {
  /** Build the name tag of the figure `id`. */
  nameplate?: (id: string, name: string) => Sprite
  /** Whether the name tag of the figure `id` shows at the squared distance from the eye. */
  showLabel?: (id: string, distanceSquared: number) => boolean
  /** Figures farther from the eye than this are hidden and not animated. */
  hideBeyond?: number
}

const classicBlinkOffsets: Record<ClassicAvatar, number> = { runa: 0, taro: .096, mira: .168 }

interface Puppet {
  id?: string
  node: Group
  avatar: Avatar
  label?: Sprite
  ride?: TransitRide
  target: Vector3
  yaw: number
  motion: AvatarFrame['motion']
  rest?: Rest
  strike: number
  work: number
  customModel?: Group
  heroModel?: Group
  mixer?: AnimationMixer
  cape?: ReturnType<typeof followCape>
  blink?: ReturnType<typeof followBlink>
  clips?: Map<string, AnimationAction>
  current?: AnimationAction
  rowing?: RowingPose
  pace?: number
  hands?: ReturnType<typeof rowingHands>
  glider?: GliderView
  torchGrip?: Group
  torchId?: number
  fight?: FightingFigure
}

function nameplate(name: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 64
  const context = canvas.getContext('2d')!
  context.font = '600 28px system-ui'
  const width = Math.min(250, context.measureText(name).width + 30)
  context.beginPath()
  context.roundRect((256 - width) / 2, 10, width, 44, 14)
  context.fillStyle = '#192f2de8'
  context.fill()
  context.textBaseline = 'middle'
  context.textAlign = 'center'
  context.fillStyle = '#eff6da'
  context.fillText(name, 128, 31, 222)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  const label = new Sprite(new SpriteMaterial({ map: texture, transparent: true, alphaTest: 0.01, depthWrite: true, toneMapped: false }))
  label.position.y = 1.97
  label.scale.set(1.25, .3125, 1)
  return label
}

/** Height by which the oarsman's pose of a figure without a seated clip hovers above its seat. */
const ROWING_SEAT = .31

/** The heading of the body: along the glider, as the figure rests, or else where it looks. */
function heading({ glide, rest, pose }: Pick<AvatarFrame, 'glide' | 'rest' | 'pose'>) {
  return (glide?.yaw ?? rest?.yaw ?? pose.yaw) + Math.PI
}

/** Tip a figure in bed onto its back, the head away from where it faces. */
const recline = (rest?: Rest) => rest?.kind === 'bed' ? -Math.PI / 2 : 0

/** Figures loaded without a seated clip sit as they do at the oars, with the stroke held still. */
const sitsAtOars = ({ rest, clips }: Puppet) => rest?.kind === 'seat' && clips?.has('Sit') === false

const seatDrop = (puppet: Puppet) => sitsAtOars(puppet) ? -ROWING_SEAT : 0

/** The clip of a resting figure: seated on a chair, and standing still before it is tipped into bed. */
function restMotion(puppet: Puppet) {
  if (!puppet.rest) return
  return puppet.rest.kind === 'bed' ? 'Idle' : sitsAtOars(puppet) ? 'Row' : 'Sit'
}

export class Avatars {
  readonly object = new Group()
  private readonly puppets = new Map<string, Puppet>()
  private readonly models = new Map<ClassicAvatar, Promise<GLTF>>()
  private local?: Puppet
  private cockpit?: GliderView
  private readonly gripRotation = new Quaternion()
  private heroFigures = false
  /** Share of the island gravity; a jump clip stretches with the time the figures stay in the air. */
  gravity = 1

  constructor(private readonly torches?: HandTorchModels, private readonly options: AvatarOptions = {}) {}

  /** The scene node of the figure `id` and the height of its name tag, for attaching speech bubbles. */
  anchor(id: string): { node: Group; top: number } | undefined {
    const puppet = this.puppets.get(id)
    return puppet && { node: puppet.node, top: puppet.label?.position.y ?? 1.97 }
  }

  /** The figure `id` as it stands in the scene, or the own one without an `id`; undefined while it is not drawn. */
  figure(id?: string): { readonly node: Group; readonly fight?: FightingFigure } | undefined {
    const puppet = id === undefined ? this.local : this.puppets.get(id)
    return puppet?.node.visible ? puppet : undefined
  }

  /** Switch Wegmenschen between the modular figures and the painted hero figures; puppets are rebuilt. */
  useHeroFigures(enabled: boolean) {
    if (enabled === this.heroFigures) return
    this.heroFigures = enabled
    for (const puppet of this.puppets.values()) this.remove(puppet)
    this.puppets.clear()
    if (this.local) this.remove(this.local)
    this.local = undefined
  }

  setLocal(frame?: AvatarFrame, firstPerson = false) {
    if (firstPerson && frame?.glide) {
      if (!this.cockpit) {
        this.cockpit = new GliderView()
        this.object.add(this.cockpit.object)
      }
      this.cockpit.object.position.set(...frame.pose.position)
      this.cockpit.object.rotation.y = frame.glide.yaw + Math.PI
      this.cockpit.show(frame.glide)
    } else this.cockpit?.show()
    if (!frame || firstPerson) {
      if (this.local) this.local.node.visible = false
      return
    }
    if (!this.local || this.local.avatar !== frame.avatar) {
      if (this.local) this.remove(this.local)
      this.local = this.create(frame)
    }
    const puppet = this.local
    if (!puppet.node.visible) {
      puppet.strike = frame.strike
      puppet.work = 0
    }
    puppet.node.visible = true
    this.move(puppet, frame)
    puppet.node.position.set(...frame.pose.position).y += seatDrop(puppet)
    puppet.node.rotation.y = heading(frame)
    puppet.node.rotation.x = recline(frame.rest)
  }

  sync(peers: readonly AvatarPeer[]) {
    const current = new Set(peers.map(peer => peer.id))
    for (const [id, puppet] of this.puppets) {
      if (current.has(id)) continue
      this.remove(puppet)
      this.puppets.delete(id)
    }
    for (const peer of peers) {
      let puppet = this.puppets.get(peer.id)
      if (!puppet || puppet.avatar !== peer.avatar) {
        const old = puppet
        if (old) this.remove(old)
        puppet = this.create(peer, peer.name, peer.id)
        if (old) {
          puppet.node.position.copy(old.node.position)
          puppet.node.rotation.copy(old.node.rotation)
        }
        this.puppets.set(peer.id, puppet)
      }
      puppet.ride = peer.ride
      this.move(puppet, peer)
      puppet.target.set(...peer.pose.position).y += seatDrop(puppet)
      puppet.yaw = heading(peer)
      puppet.node.rotation.x = recline(peer.rest)
    }
  }

  update(dt: number, eye: Vector3, ridePosition?: (ride: TransitRide) => Vec3 | undefined) {
    const weight = 1 - Math.exp(-dt * 19)
    for (const puppet of this.puppets.values()) {
      const rider = puppet.ride && ridePosition?.(puppet.ride)
      if (rider) puppet.node.position.set(...rider)
      else if (puppet.node.position.distanceToSquared(puppet.target) > 36) puppet.node.position.copy(puppet.target)
      else puppet.node.position.lerp(puppet.target, weight)
      puppet.node.rotation.y += angleDifference(puppet.node.rotation.y, puppet.yaw) * weight
      const distance = puppet.node.position.distanceToSquared(eye)
      if (puppet.label) {
        puppet.label.visible = this.labelShown(puppet, distance)
        sizeLabel(puppet.label, eye)
      }
      if (this.options.hideBeyond !== undefined) puppet.node.visible = distance < this.options.hideBeyond ** 2
      if (puppet.node.visible) this.animate(puppet, dt)
    }
    if (this.local?.node.visible) this.animate(this.local, dt)
    this.cockpit?.update(dt)
  }

  private labelShown({ id = '' }: Puppet, distanceSquared: number) {
    return this.options.showLabel?.(id, distanceSquared) ?? (distanceSquared < 35 ** 2 && distanceSquared > .55)
  }

  private remove(puppet: Puppet) {
    this.object.remove(puppet.node)
    puppet.mixer?.stopAllAction()
    puppet.glider?.dispose()
    puppet.fight?.dispose()
    puppet.torchGrip?.removeFromParent()
    if (puppet.customModel) disposeCharacter(puppet.customModel)
    if (puppet.heroModel) disposeHeroFigure(puppet.heroModel)
    puppet.label?.material.map?.dispose()
    puppet.label?.material.dispose()
  }

  private move(puppet: Puppet, frame: AvatarFrame) {
    puppet.motion = frame.motion
    puppet.rest = frame.rest
    puppet.rowing = frame.rowing
    puppet.pace = frame.pace
    if (frame.glide && !puppet.glider) {
      puppet.glider = new GliderView()
      puppet.node.add(puppet.glider.object)
    }
    puppet.glider?.show(frame.glide)
    if (puppet.torchId !== frame.offhandTorch) {
      puppet.torchId = frame.offhandTorch
      this.updateTorch(puppet)
    }
    if (puppet.strike === frame.strike) return
    puppet.strike = frame.strike
    this.swing(puppet)
  }

  /** Play one work swing of the figure `id`, for figures whose swings are not counted by the server. */
  strike(id: string) {
    const puppet = this.puppets.get(id)
    if (puppet) this.swing(puppet)
  }

  /** An armed figure strikes as its fight tells, everyone else swings a tool. */
  private swing(puppet: Puppet) {
    if (puppet.fight?.armed) return
    puppet.work = .43
    if (puppet.clips?.get('Work') === puppet.current) puppet.current?.reset().play()
  }

  private animate(puppet: Puppet, dt: number) {
    const glide = puppet.glider?.object.visible
    const flight = puppet.clips?.has('Glide') ? 'Glide' : 'Fly'
    const next = puppet.clips?.get(glide ? flight : puppet.work > 0 ? 'Work' : restMotion(puppet) ?? puppet.motion)
    if (next && next !== puppet.current) {
      puppet.current?.fadeOut(.12)
      next.reset().setEffectiveWeight(1).fadeIn(.12).play()
      puppet.current = next
    }
    puppet.work = Math.max(0, puppet.work - dt)
    if (next && puppet.rowing) {
      next.setEffectiveTimeScale(0)
      next.time = ((puppet.rowing.phase + .25) % 1) * next.getClip().duration
    } else if (next && sitsAtOars(puppet)) next.setEffectiveTimeScale(0)
    else if (next && puppet.pace !== undefined) next.setEffectiveTimeScale(puppet.pace)
    else if (next && next === puppet.clips?.get('Jump')) next.setEffectiveTimeScale(this.gravity)
    puppet.mixer?.update(dt)
    puppet.fight?.apply(dt)
    puppet.cape?.(dt)
    puppet.blink?.advance(dt)
    puppet.glider?.update(dt)
    if (puppet.rowing) puppet.hands?.(puppet.rowing)
    const grip = puppet.torchGrip
    if (grip?.visible && grip.parent) grip.quaternion.copy(grip.parent.getWorldQuaternion(this.gripRotation)).invert()
  }

  private create(frame: AvatarFrame, name?: string, id?: string) {
    const node = new Group()
    node.rotation.order = 'YXZ'
    node.position.set(...frame.pose.position)
    node.rotation.y = heading(frame)
    const label = name ? this.options.nameplate?.(id ?? '', name) ?? nameplate(name) : undefined
    if (label) node.add(label)
    this.object.add(node)
    const puppet: Puppet = {
      id, node, label, avatar: frame.avatar, target: node.position.clone(), yaw: node.rotation.y, motion: frame.motion, strike: frame.strike, work: 0,
      torchId: frame.offhandTorch,
    }
    const appearance = decodeAppearance(frame.avatar)
    if (appearance && this.heroFigures && isHeroAppearance(appearance)) {
      void heroFigure(appearance).then(model => {
        if (node.parent !== this.object) return disposeHeroFigure(model)
        puppet.heroModel = model
        puppet.cape = followCape(model)
        puppet.blink = followBlink(model, blinkOffset(appearance.features))
        if (label) label.position.y = characterBounds(model).max.y + .17
        node.add(model)
        this.animateModel(puppet, model, characterMotions.map(motion => characterMotionClip(appearance, motion)))
      }).catch(modelError)
    } else if (appearance) {
      const model = puppet.customModel = characterModel(appearance)
      puppet.cape = followCape(model)
      puppet.blink = followBlink(model, blinkOffset(appearance.features))
      if (label) label.position.y = characterBounds(model).max.y + .17
      node.add(model)
      this.animateModel(puppet, model, characterMotions.map(motion => characterMotionClip(appearance, motion)))
    } else if (isClassicAvatar(frame.avatar)) {
      const avatar = frame.avatar
      void this.asset(avatar).then(({ scene, animations }) => {
        if (node.parent !== this.object) return
        const model = scene.clone(true)
        puppet.blink = followBlink(model, classicBlinkOffsets[avatar])
        node.add(model)
        this.animateModel(puppet, model, animations)
      }).catch(modelError)
    }
    return puppet
  }

  private asset(avatar: ClassicAvatar) {
    let asset = this.models.get(avatar)
    if (!asset) {
      asset = loadModel(mediaUrl(`characters/${avatar}.glb`))
      this.models.set(avatar, asset)
    }
    return asset
  }

  private animateModel(puppet: Puppet, model: Group, animations: readonly AnimationClip[]) {
    if (puppet.node.parent !== this.object) return
    puppet.hands = rowingHands(model)
    puppet.fight = new FightingFigure(model)
    if (this.torches) {
      const hand = model.getObjectByName('Hand_right')
      const socket = hand ?? model.getObjectByName('Unterarm_right')
      if (socket) {
        const grip = puppet.torchGrip = new Group()
        grip.position.set(0, hand ? -.051 : -.184, .044)
        grip.scale.setScalar(.76)
        socket.add(grip)
        this.updateTorch(puppet)
      }
    }
    const mixer = new AnimationMixer(model)
    puppet.mixer = mixer
    puppet.clips = new Map(animations.map(clip => {
      const action = mixer.clipAction(clip)
      if (clip.name === 'Jump' || clip.name === 'Work') {
        action.setLoop(LoopOnce, 1)
        action.clampWhenFinished = true
      }
      return [clip.name, action]
    }))
  }

  private updateTorch(puppet: Puppet) {
    const { torchGrip, torchId } = puppet
    if (!torchGrip || !this.torches) return
    torchGrip.clear()
    torchGrip.visible = torchId !== undefined
    if (torchId !== undefined) torchGrip.add(this.torches.create(torchId))
  }
}

function modelError(error: unknown) { console.warn('Figurenanimation konnte nicht geladen werden.', error) }
