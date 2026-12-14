import { Color, DirectionalLight, Frustum, HemisphereLight, Vector3 } from 'three'
import type { Box3, PerspectiveCamera } from 'three'

const SHADOW_SIZE = 1536
const SHADOW_SOFTNESS = 2
const SHADOW_INTERVAL = 1 / 16
const SUN_DISTANCE = 105
/** A shadow tip may drift this far (blocks) before the map is redrawn for the turning sun. */
const SHADOW_TIP_DRIFT = .25
/** Height (blocks) of the tall casters whose shadow tips set the drift budget. */
const SHADOW_CASTER_HEIGHT = 12
/** The focus may wander this share of the shadow radius before the map is redrawn, at least MIN_FOCUS_DRIFT blocks. */
const FOCUS_DRIFT_SHARE = .03
const MIN_FOCUS_DRIFT = .46

/**
 * How far (blocks) the shadow focus may move before the map is redrawn. Shadows are anchored to the world, so a
 * wide map stays valid while the player walks a few blocks; only its far edge shifts slightly.
 */
export function focusDrift(radius: number) {
  return Math.max(MIN_FOCUS_DRIFT, radius * FOCUS_DRIFT_SHARE)
}

/**
 * Return how far (radians) the sun may turn before the shadow tip of a tall caster drifts noticeably.
 * A shadow of length H / tan(e) moves by H / sin²(e) per radian of elevation, so low suns need frequent redraws.
 */
export function sunTurnTolerance(elevationSine: number) {
  return SHADOW_TIP_DRIFT * elevationSine ** 2 / SHADOW_CASTER_HEIGHT
}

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
  /** The shadow camera's volume at the last redraw, or undefined before the first one. */
  private coverage?: Frustum

  constructor() {
    const shadow = this.sun.shadow
    shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE)
    shadow.camera.near = 1
    shadow.camera.far = 210
    shadow.normalBias = .085
    shadow.bias = -.00028
    shadow.radius = SHADOW_SOFTNESS
  }

  /** Cover `radius` blocks around the player with a `size`² map filtered over `softness` texels. */
  configure(enabled: boolean, radius: number, size = SHADOW_SIZE, softness = SHADOW_SOFTNESS) {
    const shadow = this.sun.shadow
    this.sun.castShadow = enabled
    shadow.radius = softness
    if (!enabled || shadow.mapSize.x !== size) this.releaseMap()
    if (!shadow.map) this.updated = -Infinity
    this.coverage = undefined
    shadow.mapSize.set(size, size)
    this.radius = radius
    const camera = this.sun.shadow.camera
    camera.left = camera.bottom = -radius
    camera.right = camera.top = radius
    camera.updateProjectionMatrix()
    this.invalidate()
  }

  invalidate() { this.dirty = true }

  /** Drop the WebGL depth target when changing engines or resizing the map. */
  releaseMap() {
    this.sun.shadow.map?.dispose()
    this.sun.shadow.map = null
    this.updated = -Infinity
  }

  /** Mark the map stale only if the changed `box` lies inside the volume the last shadow map was drawn from. */
  invalidateWithin(box: Box3) {
    if (!this.coverage || this.coverage.intersectsBox(box)) this.dirty = true
  }

  /**
   * Whether the current shadow map was drawn at least once. Without one, the terrain materials sample an empty
   * placeholder and draw as plain fog, so an island entered at night draws its map once with the sun below.
   */
  private get hasMap() { return this.updated > -Infinity }

  /**
   * Fit the shadow volume around the player and snap it to the light-space texel grid.
   * Return whether the shadow map needs a redraw: at most every SHADOW_INTERVAL, while the sun is below the horizon
   * only if no map exists yet, and only after the focus moved past its drift budget, the scene changed inside the
   * shadow volume or the sun turned past its
   * tolerance.
   */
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
    if (!this.sun.castShadow || (direction.y <= 0 && this.hasMap) || now - this.updated < SHADOW_INTERVAL) return false
    const wandered = focus.distanceTo(this.previousPosition) >= focusDrift(this.radius)
    if (!this.dirty && !this.sunTurned(direction) && !wandered) return false
    this.updated = now
    this.previousPosition.copy(focus)
    this.previousSun.copy(direction)
    this.dirty = false
    this.rememberCoverage()
    return true
  }

  /** Store the shadow camera's volume for this redraw, so changes outside it can leave the map alone. */
  private rememberCoverage() {
    this.sun.updateMatrixWorld()
    this.sun.target.updateMatrixWorld()
    this.sun.shadow.updateMatrices(this.sun)
    this.coverage = (this.coverage ?? new Frustum()).copy(this.sun.shadow.getFrustum())
  }

  private sunTurned(direction: Vector3) {
    return direction.angleTo(this.previousSun) > sunTurnTolerance(direction.y)
  }
}
