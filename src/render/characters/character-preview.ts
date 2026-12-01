import { AnimationMixer, Color, DirectionalLight, HemisphereLight, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three'
import type { Group } from 'three'
import type { Appearance } from '../../characters/appearance'
import { folk } from '../../characters/catalog'
import type { GearSlot } from '../../characters/wardrobe'
import { followCape } from './cape-motion'
import { characterBounds, characterModel, disposeCharacter } from './character-model'
import { characterMotionClip } from './character-motion'
import type { CharacterMotion } from './character-motion'
import { blinkOffset, followBlink } from './eye-blink'
import { disposeHeroFigure, heroFigure, isHeroAppearance } from './hero-figure'
import { chestPivotHeight, lowerLegLength } from './rig-dimensions'

const gearFocus = {
  head: ['Kopf', .20, .31],
  leftShoulder: ['Arm_right', 0, .27],
  rightShoulder: ['Arm_left', 0, .27],
  chest: ['Oberkoerper', 1.10 - chestPivotHeight, .38],
  leftWrist: ['Unterarm_right', -.08, .21],
  rightWrist: ['Unterarm_left', -.08, .21],
  leftHand: ['Hand_right', -.059, .15],
  rightHand: ['Hand_left', -.059, .15],
  waist: ['Koerper', .87, .36],
  leftLeg: ['Bein_right', -.243, .34],
  rightLeg: ['Bein_left', -.243, .34],
  leftFoot: ['Fuss_right', lowerLegLength - .26, .31],
  rightFoot: ['Fuss_left', lowerLegLength - .26, .31],
  back: ['Oberkoerper', 1.02 - chestPivotHeight, .45],
} as const satisfies Record<GearSlot, readonly [joint: string, offset: number, zoom: number]>

export class CharacterPreview {
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera()
  private readonly gl: WebGLRenderer
  private revision = 0
  private painted = false
  private model?: Group
  private appearance?: Appearance
  private mixer?: AnimationMixer
  private cape?: ReturnType<typeof followCape>
  private blink?: ReturnType<typeof followBlink>
  private motion?: CharacterMotion
  private target = new Vector3()
  private height = 2
  private breadth = 1
  private hornSpan?: Vector3

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new WebGLRenderer({ canvas, alpha: true, antialias: false })
    this.gl.setSize(216, 240, false)
    this.gl.setClearAlpha(0)
    const key = new DirectionalLight(0xffedcc, 2.05)
    key.position.set(-2, 5, 4)
    const rim = new DirectionalLight(0xaacced, 1.35)
    rim.position.set(3, 2, -3)
    const fill = new HemisphereLight(new Color(0xfff4de), new Color(0x7788a1), 1.35)
    this.scene.add(key, rim, fill)
    this.camera.near = .1
    this.camera.far = 12
  }

  async show(appearance: Appearance) {
    this.clear()
    const revision = this.revision
    let model: Group
    if (isHeroAppearance(appearance)) {
      try {
        model = await heroFigure(structuredClone(appearance))
        if (this.revision !== revision) {
          disposeHeroFigure(model)
          return false
        }
        this.painted = true
      } catch (error) {
        if (this.revision !== revision) return false
        console.warn('Heldenvorschau konnte nicht geladen werden.', error)
        model = characterModel(appearance)
      }
    } else model = characterModel(appearance)
    this.appearance = appearance
    this.model = model
    this.cape = followCape(this.model)
    this.blink = followBlink(this.model, blinkOffset(appearance.features))
    const bounds = characterBounds(this.model)
    const size = bounds.getSize(new Vector3())
    this.height = size.y
    this.breadth = Math.hypot(size.x, size.z)
    bounds.getCenter(this.target)
    const anatomy = folk[appearance.features.folk].anatomy
    this.hornSpan = anatomy === 'star' || anatomy === 'satyr'
      ? characterBounds(this.model.getObjectByName('Kopf')!).getSize(new Vector3()) : undefined
    if (this.painted && anatomy === 'ox') this.hornSpan = new Vector3(size.x, 0, size.z)
    this.scene.add(this.model)
    return true
  }

  setMotion(motion?: CharacterMotion) {
    if (!this.model || !this.appearance || this.motion === motion) return
    this.mixer?.stopAllAction()
    this.motion = motion
    if (!motion) {
      this.blink?.reset()
      return
    }
    this.mixer ??= new AnimationMixer(this.model)
    this.mixer.clipAction(characterMotionClip(this.appearance, motion)).reset().play()
    this.mixer.update(0)
  }

  advance(seconds: number) {
    this.mixer?.update(seconds)
    this.cape?.(seconds)
    this.blink?.advance(seconds)
  }

  draw(angle: number, detail: boolean | GearSlot) {
    if (!this.model) return
    const face = detail === true
    const target = new Vector3(0, this.target.y + (face ? this.height * .30 : 0), 0)
    let half = face ? this.height * .252 : Math.max(this.height * .566, this.breadth * .60)
    if (face && this.motion) this.model.getObjectByName('Kopf')!.localToWorld(target.set(0, .21, 0))
    if (typeof detail === 'string') {
      const [joint, offset, zoom] = gearFocus[detail]
      this.model.getObjectByName(joint)!.localToWorld(target.set(0, offset, 0))
      half = zoom * this.model.scale.x
    }
    if ((face || detail === 'head') && this.hornSpan) {
      const span = Math.abs(Math.cos(angle)) * this.hornSpan.x + Math.abs(Math.sin(angle)) * this.hornSpan.z
      half = Math.max(half, span * .62)
    }
    this.camera.left = -half * .9
    this.camera.right = half * .9
    this.camera.top = half
    this.camera.bottom = -half
    this.camera.updateProjectionMatrix()
    this.camera.position.set(target.x + Math.sin(angle) * 4, target.y + .72, target.z + Math.cos(angle) * 4)
    this.camera.lookAt(target)
    this.gl.render(this.scene, this.camera)
  }

  clear() {
    this.revision++
    if (!this.model) return
    this.setMotion()
    this.scene.remove(this.model)
    if (this.painted) disposeHeroFigure(this.model)
    else disposeCharacter(this.model)
    this.painted = false
    this.model = undefined
    this.appearance = undefined
    this.mixer = undefined
    this.cape = undefined
    this.blink = undefined
  }

  /** Release the temporary WebGL context once a workshop has copied its final view. */
  dispose() {
    this.clear()
    this.gl.dispose()
    this.gl.forceContextLoss()
  }
}
