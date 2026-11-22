import { DirectionalLight, Group, HemisphereLight, PerspectiveCamera, Scene } from 'three'
import type { WebGLRenderer } from 'three'
import { loadModel } from './models'
import { toolAsset } from './tool-assets'

const SWING_SECONDS = .32

export class HeldTool {
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(48, 1, .055, 4)
  private readonly grip = new Group()
  private readonly fill = new HemisphereLight(0xfff2db, 0x879daf)
  private readonly key = new DirectionalLight(0xfff3dd)
  private readonly models = new Map<number, Group | null>()
  private lastStrike = -Infinity

  constructor() {
    this.key.position.set(-2, 4, 3)
    this.scene.add(this.grip, this.key, this.fill)
  }

  strike(now: number) {
    if (now - this.lastStrike >= SWING_SECONDS) this.lastStrike = now
  }

  /** Render equipment after the world so nearby blocks do not obscure the held model. */
  render(gl: WebGLRenderer, id: number, aspect: number, now: number, digging: boolean, daylight: number) {
    const model = this.model(id)
    if (!model) return
    if (this.grip.children[0] !== model) {
      this.grip.clear()
      this.grip.add(model)
    }
    if (this.camera.aspect !== aspect) {
      this.camera.aspect = aspect
      this.camera.updateProjectionMatrix()
    }
    if (digging) this.strike(now)
    const swing = now - this.lastStrike < SWING_SECONDS ? Math.sin((now - this.lastStrike) / SWING_SECONDS * Math.PI) : 0
    const scale = Math.min(.66, aspect * .70)
    this.grip.scale.setScalar(scale)
    this.grip.position.set(aspect * .33 - swing * aspect * .12, -.40 + Math.sin(now * 3) * .009 - swing * .07, -1.10 - swing * .08)
    this.grip.rotation.set(-.24 - swing * .86, -.31 + swing * .36, .22 + swing * .45)
    this.fill.intensity = .66 + daylight * .69
    this.key.intensity = .56 + daylight * 1.74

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
    const url = toolAsset(id, 'glb')
    if (!url) return null
    this.models.set(id, null)
    void loadModel(url).then(asset => {
      this.models.set(id, asset.scene)
    }).catch(error => console.warn('Werkzeugmodell konnte nicht geladen werden.', error))
    return null
  }
}
