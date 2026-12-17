import { ShadowMap } from 'slop3.js/three/shadow-map'
import { Color, HemisphereLight, Vector3 } from 'three'
import type { PerspectiveCamera } from 'three'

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

export class SkyLighting extends ShadowMap {
  readonly ambient = new HemisphereLight()
  private readonly daylightSun = new Color(0xfff1dd)
  private readonly eveningSun = new Color(0xffad67)
  private readonly daylightSky = new Color(0xe2eeff)
  private readonly nightSky = new Color(0x94b9fc)
  private readonly daylightGround = new Color(0xb8a386)
  private readonly nightGround = new Color(0x6c789a)
  private readonly ahead = new Vector3()
  private readonly focus = new Vector3()
  private drift = focusDrift(55)

  constructor() {
    super(SHADOW_INTERVAL, SUN_DISTANCE)
    const shadow = this.sun.shadow
    shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE)
    shadow.camera.near = 1
    shadow.normalBias = .085
    shadow.bias = -.00028
    shadow.radius = SHADOW_SOFTNESS
  }

  /** Cover `radius` blocks around the player with a `size`² map filtered over `softness` texels. */
  override configure(enabled: boolean, radius: number, size = SHADOW_SIZE, softness = SHADOW_SOFTNESS) {
    super.configure(enabled, radius, size, softness)
    this.drift = focusDrift(radius)
  }

  /** Keep the sun aligned to whole shadow texels, even on frames that reuse the previous map. */
  update(camera: PerspectiveCamera, direction: Vector3, daylight: number, now: number, cloud: number, flash: number) {
    const sunHeight = Math.max(0, direction.y)
    this.sun.intensity = .075 + Math.pow(sunHeight, .75) * 2.88 * (1 - cloud * .83) + flash * 1.45
    this.sun.color.copy(this.eveningSun).lerp(this.daylightSun, Math.min(1, sunHeight * 2.7))
    if (direction.y < 0) this.sun.color.set(0x9bb7ff)
    this.ambient.color.copy(this.nightSky).lerp(this.daylightSky, daylight)
    this.ambient.groundColor.copy(this.nightGround).lerp(this.daylightGround, daylight)
    this.ambient.intensity = .72 + daylight * (.88 - cloud * .4) + flash * .52

    camera.getWorldDirection(this.ahead)
    const focus = this.focus.copy(camera.position)
    focus.x += this.ahead.x * 17
    focus.z += this.ahead.z * 17
    focus.y = Math.max(26, focus.y - 7)
    return this.aim(focus, direction, now, this.drift, sunTurnTolerance(direction.y))
  }
}
