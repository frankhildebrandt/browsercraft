import { DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene } from 'three'
import type { WebGLRenderer } from 'three'
import { loadModel } from './models'
import { toolAsset } from './tool-assets'
import { metalToolById } from '../world/metalworking'
import type { Avatar } from '../multiplayer/protocol'
import { HandModel } from './hand-model'
import type { HandTorchModels } from './hand-torch-model'
import { woodBase, woodVariantOf } from '../world/wood-species'
import { foodByItem } from '../world/foods'
import { foodModel } from './food-model'

const SWING_SECONDS = .32
/** Chews per bite, matching the munch sounds of one eaten item. */
const CHEWS = 4

/** Lift towards the mouth while eating: zero at rest, one at the mouth, with a chewing bob over the bite `progress`. */
export function eatingLift(progress: number) {
  return 1 - .16 * Math.max(0, Math.sin(progress * CHEWS * Math.PI * 2))
}

/** Reach the block quickly and ease the hand back to its rest position. */
export function handReach(elapsed: number) {
  const phase = elapsed / SWING_SECONDS
  if (phase <= 0 || phase >= 1) return 0
  return phase < .27 ? (phase / .27) ** 2 : ((1 - phase) / .73) ** 2
}

export class HeldItem {
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(48, 1, .055, 4)
  private readonly grip = new Group()
  private readonly tool = new Group()
  private readonly hand = new HandModel()
  private readonly offhand = new Group()
  private readonly torch = new Group()
  private readonly leftHand = new HandModel('left')
  private torchId?: number
  private readonly fill = new HemisphereLight(0xfff2db, 0x879daf)
  private readonly key = new DirectionalLight(0xfff3dd)
  private readonly models = new Map<number, Group | null>()
  private lastStrike = -Infinity
  private gait = 0
  private gaitWeight = 0
  private eatWeight = 0

  constructor(private readonly torches: HandTorchModels) {
    this.key.position.set(-2, 4, 3)
    this.grip.add(this.tool, this.hand.object)
    this.offhand.add(this.torch, this.leftHand.object)
    this.scene.add(this.grip, this.offhand, this.key, this.fill)
  }

  strike(now: number) {
    if (now - this.lastStrike < SWING_SECONDS) return false
    this.lastStrike = now
    return true
  }

  reset() {
    this.lastStrike = -Infinity
    this.gait = this.gaitWeight = 0
  }

  /** Render the arm and any equipment after clearing the world's depth buffer. */
  render(gl: WebGLRenderer, id: number, avatar: Avatar, aspect: number, now: number, daylight: number,
    underwater: boolean, exposure: number, elapsed: number, walkingSpeed: number, offhandTorch?: number, bite?: number) {
    const model = this.model(id)
    if (this.tool.children[0] !== (model ?? undefined)) {
      this.tool.clear()
      if (model) this.tool.add(model)
    }
    this.hand.style(avatar, Boolean(model))
    if (this.camera.aspect !== aspect) {
      this.camera.aspect = aspect
      this.camera.updateProjectionMatrix()
    }
    const swing = handReach(now - this.lastStrike)
    this.gait = (this.gait + walkingSpeed * elapsed * 2.8) % (Math.PI * 2)
    this.gaitWeight += (Math.min(1, walkingSpeed / 5) - this.gaitWeight) * -Math.expm1(-elapsed * 15)
    const sway = Math.sin(this.gait) * this.gaitWeight * (1 - swing)
    const rise = Math.cos(this.gait * 2) * this.gaitWeight * (1 - swing)
    const scale = Math.min(.66, aspect * .70)
    this.offhand.visible = offhandTorch !== undefined
    if (offhandTorch !== this.torchId) {
      this.torch.clear()
      if (offhandTorch !== undefined) this.torch.add(this.torches.create(offhandTorch))
      this.torchId = offhandTorch
    }
    if (this.offhand.visible) {
      this.leftHand.style(avatar, true)
      this.offhand.scale.setScalar(scale)
      this.offhand.position.set(-aspect * .32 - sway * .014, -.405 + Math.sin(now * 3) * .009 - rise * .010, -1.18)
      this.offhand.rotation.set(-.19, .31, -.20 - sway * .026)
    }
    this.eatWeight += ((bite === undefined ? 0 : 1) - this.eatWeight) * -Math.expm1(-elapsed * 12)
    const eat = this.eatWeight * eatingLift(bite ?? 0)
    this.tool.scale.setScalar(1 - (bite ?? 0) * .3 * this.eatWeight)
    this.grip.scale.setScalar(scale)
    this.grip.position.set(aspect * (.33 - eat * .25) - swing * aspect * .19 + sway * .014,
      -.325 + Math.sin(now * 3) * .009 + swing * .10 + rise * .012 + eat * .17, -1.10 - swing * .37 + eat * .42)
    this.grip.rotation.set(-.24 - swing * .77 + eat * .55, -.31 + swing * .34 + eat * .62, .26 + swing * .59 + sway * .026 + eat * .35)
    this.fill.intensity = (.66 + daylight * .69) * exposure
    this.key.intensity = (.56 + daylight * 1.74) * exposure
    this.fill.color.setHex(underwater ? 0xa9dce2 : 0xfff2db)
    this.key.color.setHex(underwater ? 0x8cc7d6 : 0xfff3dd)

    const autoClear = gl.autoClear
    const autoReset = gl.info.autoReset
    gl.autoClear = false
    gl.info.autoReset = false
    try {
      gl.clearDepth()
      gl.render(this.scene, this.camera)
    } finally {
      gl.autoClear = autoClear
      gl.info.autoReset = autoReset
    }
  }

  private model(id: number) {
    const cached = this.models.get(id)
    if (cached !== undefined) return cached
    const food = foodByItem.get(id)
    if (food) {
      const model = foodModel(food)
      this.models.set(id, model)
      return model
    }
    const url = toolAsset(id, 'glb')
    this.models.set(id, null)
    if (!url) return null
    void loadModel(url).then(asset => {
      const metal = metalToolById.get(woodBase(id))
      const wood = woodVariantOf(id)
      if (metal || wood) asset.scene.traverse(object => {
        if (!(object instanceof Mesh)) return
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (!(material instanceof MeshStandardMaterial)) continue
          if (metal && (material.name === 'Blaugrauer Stein' || material.name === 'Polierte Steinkante')) {
            material.color.set(metal.color)
            material.metalness = .65
            material.roughness = .35
          }
          if (wood && ['Esche', 'Helle Holzfaser', 'Dunkles Hartholz'].includes(material.name)) {
            material.color.set(wood.color).multiplyScalar(material.name === 'Esche' ? .8 : material.name === 'Helle Holzfaser' ? 1.12 : .66)
          }
        }
      })
      this.models.set(id, asset.scene)
    }).catch(error => console.warn('Werkzeugmodell konnte nicht geladen werden.', error))
    return null
  }
}
