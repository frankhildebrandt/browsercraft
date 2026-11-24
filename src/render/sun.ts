import { Color, DirectionalLight, HemisphereLight, Vector3 } from 'three'
import type { PerspectiveCamera } from 'three'

const SHADOW_SIZE = 1536
const SHADOW_INTERVAL = 1 / 16
const SUN_DISTANCE = 105

export class SkyLighting {
  readonly sun = new DirectionalLight()
  readonly ambient = new HemisphereLight()
  private readonly daylightSun = new Color(0xfff1dd)
  private readonly eveningSun = new Color(0xffad67)
  private readonly daylightSky = new Color(0xe2eeff)
  private readonly nightSky = new Color(0x94b9fc)
  private readonly daylightGround = new Color(0xb8a386)
  private readonly nightGround = new Color(0x6c789a)
  private readonly ahead = new Vector3()
  private readonly right = new Vector3()
  private readonly up = new Vector3()
  private readonly previousPosition = new Vector3()
  private readonly previousSun = new Vector3()
  private radius = 55
  private updated = -Infinity
  private dirty = true

  constructor() {
    const shadow = this.sun.shadow
    shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE)
    shadow.camera.near = 1
    shadow.camera.far = 210
    shadow.normalBias = .085
    shadow.bias = -.00028
    shadow.radius = 2
  }

  configure(enabled: boolean, radius: number, size = SHADOW_SIZE) {
    const shadow = this.sun.shadow
    this.sun.castShadow = enabled
    if (shadow.map && (!enabled || shadow.mapSize.x !== size)) {
      shadow.map.dispose()
      shadow.map = null
    }
    if (!shadow.map) this.updated = -Infinity
    shadow.mapSize.set(size, size)
    this.radius = radius
    const camera = this.sun.shadow.camera
    camera.left = camera.bottom = -radius
    camera.right = camera.top = radius
    camera.updateProjectionMatrix()
    this.invalidate()
  }

  invalidate() { this.dirty = true }

  /** Fit the shadow volume around the player and snap it to the light-space texel grid. */
  update(camera: PerspectiveCamera, direction: Vector3, daylight: number, now: number, cloud: number, flash: number) {
    const sunHeight = Math.max(0, direction.y)
    this.sun.intensity = .075 + Math.pow(sunHeight, .75) * 2.88 * (1 - cloud * .83) + flash * 1.45
    this.sun.color.copy(this.eveningSun).lerp(this.daylightSun, Math.min(1, sunHeight * 2.7))
    if (direction.y < 0) this.sun.color.set(0x9bb7ff)
    this.ambient.color.copy(this.nightSky).lerp(this.daylightSky, daylight)
    this.ambient.groundColor.copy(this.nightGround).lerp(this.daylightGround, daylight)
    this.ambient.intensity = .72 + daylight * (.88 - cloud * .4) + flash * .52

    camera.getWorldDirection(this.ahead)
    const focus = this.sun.target.position.copy(camera.position)
    focus.x += this.ahead.x * 17
    focus.z += this.ahead.z * 17
    focus.y = Math.max(26, focus.y - 7)
    this.right.set(0, 1, 0).cross(direction).normalize()
    this.up.crossVectors(direction, this.right)
    const texel = 2 * this.radius / this.sun.shadow.mapSize.x
    const x = focus.dot(this.right)
    const y = focus.dot(this.up)
    focus.addScaledVector(this.right, Math.round(x / texel) * texel - x)
    focus.addScaledVector(this.up, Math.round(y / texel) * texel - y)
    this.sun.position.copy(focus).addScaledVector(direction, SUN_DISTANCE)
    if (!this.sun.castShadow || now - this.updated < SHADOW_INTERVAL) return false
    if (!this.dirty && direction.dot(this.previousSun) > .9999998 && focus.distanceToSquared(this.previousPosition) < .21) return false
    this.updated = now
    this.previousPosition.copy(focus)
    this.previousSun.copy(direction)
    this.dirty = false
    return true
  }
}
