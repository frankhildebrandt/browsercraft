import { DirectionalLight, Group, HemisphereLight, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, PointLight, Quaternion, Scene, Vector3 } from 'three'
import type { Object3D } from 'three'
import type { WebGLRenderer } from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { loadModel } from './models'
import { toolAsset } from './tool-assets'
import { metalToolById } from '../world/metalworking'
import type { Avatar } from '../multiplayer/protocol'
import { HandModel } from './hand-model'
import { TORCH_FLAME_HEIGHT } from './hand-torch-model'
import type { HandTorchModels } from './hand-torch-model'
import { HeldBlocks } from './held-block'
import type { BlockTextureAtlas } from './block-texture-atlas'
import { woodBase, woodVariantOf } from '../world/wood-species'
import { foodByItem } from '../world/foods'
import { foodModel } from './food-model'
import { heldWeapon } from './combat/class-weapons'
import type { ClassId } from '../game/combat/classes'

const SWING_SECONDS = .32
const basis = new Matrix4()
const axes = [new Vector3(), new Vector3(), new Vector3()] as const
// The free right hand points ahead and a little up and inward, its palm turned to the left.
const relaxedFingers = new Vector3(-.5, .22, -.85)
const relaxedPalm = new Vector3(-.75, -.55, -.35)
const yAxis = new Vector3(0, 1, 0)
// The torch fist is turned around the shaft so the knuckles lead and the back of the hand faces out.
const TORCH_HAND_TURN = -1.3
const torchKnuckles = new Vector3(-Math.cos(TORCH_HAND_TURN) * .98, -.2, Math.sin(TORCH_HAND_TURN) * .98)
// In view space the left forearm rises from the lower left corner into the scene and the shaft stands across it.
const torchReach = new Vector3(.45, .16, -.88)
const torchForearm = new Vector3(-.55, -.62, .56)

/** Rotation whose +y axis points along `up` and whose -z axis leans toward `ahead`. */
function frame(up: Vector3, ahead: Vector3) {
  const [x, y, z] = axes
  y.copy(up).normalize()
  z.copy(ahead).negate().addScaledVector(y, ahead.dot(y)).normalize()
  x.crossVectors(y, z)
  return new Quaternion().setFromRotationMatrix(basis.makeBasis(x, y, z))
}

/** Orient a hand frame so its fingers (-y) point along `fingers` and its palm (-z) faces `palm`. */
export function orientHand(target: Object3D, fingers: Vector3, palm: Vector3) {
  target.quaternion.copy(frame(fingers.clone().negate(), palm))
}

/** Stand the torch across the reaching fist: the shaft stays perpendicular to the knuckle direction. */
function torchPose() {
  const reach = torchReach.clone().normalize()
  const shaft = yAxis.clone().addScaledVector(reach, -reach.y).normalize()
  const world = frame(shaft, reach)
  const local = frame(yAxis, torchKnuckles).invert()
  return world.multiply(local)
}
const torchRest = torchPose()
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
  private readonly torchHand = new Group()
  private readonly carried = new Group()
  private readonly blocks: HeldBlocks
  private readonly torchLight = new PointLight(0xff9a4a, 0, 4, 1.2)
  private torchId?: number
  private readonly fill = new HemisphereLight(0xfff2db, 0x879daf)
  private readonly key = new DirectionalLight(0xfff3dd)
  private readonly models = new Map<number, Group | null>()
  private readonly weapons = new Map<ClassId, Object3D | null>()
  private lastStrike = -Infinity
  private gait = 0
  private gaitWeight = 0
  private eatWeight = 0

  constructor(private readonly torches: HandTorchModels, atlas: BlockTextureAtlas) {
    this.blocks = new HeldBlocks(atlas)
    this.key.position.set(-2, 4, 3)
    this.grip.add(this.tool, this.hand.object)
    this.hand.palm.add(this.carried)
    this.carried.position.set(.004, -.098, -.096)
    this.carried.rotation.set(.12, .5, .06)
    this.carried.scale.setScalar(.13)
    this.torch.add(this.torchLight)
    this.torchLight.position.y = TORCH_FLAME_HEIGHT + .08
    // Turn the fist around the shaft so the knuckles face ahead and the wrist sits toward the body.
    this.torchHand.rotation.y = TORCH_HAND_TURN
    this.torchHand.add(this.leftHand.object)
    this.offhand.add(this.torch, this.torchHand)
    const forearm = torchForearm.clone().applyQuaternion(torchRest.clone().invert()).applyAxisAngle(yAxis, -TORCH_HAND_TURN)
    this.leftHand.aimForearm(forearm)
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

  /** Render the arm and any equipment after clearing the world's depth buffer; in a fight the weapon of the class `fightsAs`. */
  render(gl: WebGLRenderer | WebGPURenderer, id: number, avatar: Avatar, aspect: number, now: number, daylight: number,
    underwater: boolean, exposure: number, elapsed: number, walkingSpeed: number, offhandTorch?: number, bite?: number, fightsAs?: ClassId) {
    const model = (fightsAs && this.weapon(fightsAs)) ?? this.model(id)
    if (this.tool.children[0] !== (model ?? undefined)) {
      this.tool.clear()
      if (model) this.tool.add(model)
    }
    this.hand.style(avatar, model ? 'grip' : 'relaxed')
    this.holdBlock(model ? undefined : id)
    if (this.camera.aspect !== aspect || this.camera.coordinateSystem !== gl.coordinateSystem) {
      this.camera.coordinateSystem = gl.coordinateSystem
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
      this.leftHand.style(avatar, 'grip')
      this.offhand.scale.setScalar(scale)
      this.offhand.position.set(-aspect * .28 - sway * .014, -.31 + Math.sin(now * 3 + 1) * .008 - rise * .010, -1.3)
      // Lean the torch forward and slightly inward, as if carried ahead of the body.
      this.offhand.quaternion.copy(torchRest)
      this.offhand.rotateZ(-sway * .03)
      this.torchLight.intensity = (1.6 - daylight * 1.1) * (.92 + Math.sin(now * 13) * .05 + Math.sin(now * 7.3) * .05)
    }
    this.eatWeight += ((bite === undefined ? 0 : 1) - this.eatWeight) * -Math.expm1(-elapsed * 12)
    const eat = this.eatWeight * eatingLift(bite ?? 0)
    this.tool.scale.setScalar(1 - (bite ?? 0) * .3 * this.eatWeight)
    this.grip.scale.setScalar(scale)
    if (model) {
      this.grip.position.set(aspect * (.33 - eat * .25) - swing * aspect * .19 + sway * .014,
        -.325 + Math.sin(now * 3) * .009 + swing * .10 + rise * .012 + eat * .17, -1.10 - swing * .37 + eat * .42)
      this.grip.rotation.set(-.24 - swing * .77 + eat * .55, -.31 + swing * .34 + eat * .62, .26 + swing * .59 + sway * .026 + eat * .35)
    } else {
      // The free hand rests low on the right with the fingers loosely curled toward the view.
      this.grip.position.set(aspect * .22 - swing * aspect * .12 + sway * .014,
        -.32 + Math.sin(now * 3) * .009 + swing * .12 + rise * .012, -1.08 - swing * .3)
      orientHand(this.grip, relaxedFingers, relaxedPalm)
      this.grip.rotateX(-swing * .55)
      this.grip.rotateZ(sway * .026)
    }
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

  private weapon(id: ClassId) {
    let weapon = this.weapons.get(id)
    if (weapon === undefined) this.weapons.set(id, weapon = heldWeapon(id) ?? null)
    return weapon ?? undefined
  }

  private holdBlock(id?: number) {
    const block = id === undefined ? undefined : this.blocks.create(id)
    if (this.carried.children[0] === block) return
    this.carried.clear()
    if (block) this.carried.add(block)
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
