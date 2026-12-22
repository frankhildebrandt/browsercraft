import { ParticlePool, type Particle } from 'slop3.js/animation/particles'
import { AdditiveBlending, CanvasTexture, Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, NormalBlending, PlaneGeometry, Vector3 } from 'three'
import type { Camera } from 'three'
import type { Vec3 } from '../../world/grid'

/** One soft sprite that always faces the camera. */
export interface Mote extends Particle {
  readonly color: Color
  /** Width in blocks when it appears and when it is gone. */
  readonly size: number
  readonly last: number
  /** Share of its speed it loses per second. */
  readonly drag: number
  /** How many times longer than wide it is along its flight; 1 is round. */
  readonly stretch: number
}

/** How a handful of motes is thrown: numbers are blocks and seconds. */
export interface Spray {
  readonly count: number
  readonly color: number
  /** Factor on the colour; above 1 it blooms. */
  readonly bright?: number
  readonly size: number
  readonly last?: number
  readonly life: number
  /** Half the width of the box the motes start in. */
  readonly spread?: number
  /** Random speed in every direction, and a common velocity on top. */
  readonly speed?: number
  readonly drift?: Vec3
  readonly gravity?: number
  readonly drag?: number
  readonly stretch?: number
}

const TEXTURE_SIZE = 64
/** Share of its life a mote takes to appear, and the share after which it fades. */
const FADE_IN = .12
const FADE_FROM = .45

/** A round spot that is brightest in the middle and gone at the edge. */
function softSpot() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = TEXTURE_SIZE
  const context = canvas.getContext('2d')!
  const half = TEXTURE_SIZE / 2
  const gradient = context.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, '#ffffffff')
  gradient.addColorStop(.22, '#ffffffc8')
  gradient.addColorStop(.55, '#ffffff38')
  gradient.addColorStop(1, '#ffffff00')
  context.fillStyle = gradient
  context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
  return new CanvasTexture(canvas)
}

const scatter = (half: number) => (Math.random() * 2 - 1) * half

/** How visible a mote is at `progress` through its life. */
export function moteFade(progress: number) {
  return Math.min(1, progress / FADE_IN) * (progress < FADE_FROM ? 1 : 1 - (progress - FADE_FROM) / (1 - FADE_FROM))
}

/** A bounded cloud of camera-facing sprites drawn in one call: glowing sparks and flames, or dull dust and smoke. */
export class Billboards {
  readonly object: InstancedMesh<PlaneGeometry, MeshBasicMaterial>
  private readonly motes: ParticlePool<Mote>
  private readonly matrix = new Matrix4()
  private readonly right = new Vector3()
  private readonly up = new Vector3()
  private readonly ahead = new Vector3()
  private readonly x = new Vector3()
  private readonly y = new Vector3()
  private readonly tint = new Color()

  constructor(capacity: number, private readonly glowing: boolean) {
    this.motes = new ParticlePool<Mote>(capacity, 0)
    this.object = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
      map: softSpot(), transparent: true, depthWrite: false, toneMapped: !glowing, fog: !glowing, opacity: glowing ? 1 : .55,
      blending: glowing ? AdditiveBlending : NormalBlending,
    }), capacity)
    this.object.instanceMatrix.setUsage(DynamicDrawUsage)
    this.object.setColorAt(0, this.tint)
    this.object.frustumCulled = false
    this.object.renderOrder = 3
    this.object.count = 0
  }

  get count() { return this.motes.items.length }

  /** Throw the motes of `spray` from around `from`, evenly in every direction. */
  spray(from: Vec3, { count, color, bright = 1, size, last = 0, life, spread = 0, speed = 0, drift = [0, 0, 0], gravity = 0, drag = 0, stretch = 1 }: Spray) {
    for (let index = 0; index < count; index++) {
      const turn = Math.random() * Math.PI * 2, height = scatter(1), flat = Math.sqrt(1 - height * height), pace = speed * (.35 + Math.random() * .65)
      this.motes.add({
        position: [from[0] + scatter(spread), from[1] + scatter(spread), from[2] + scatter(spread)],
        velocity: [drift[0] + Math.cos(turn) * flat * pace, drift[1] + height * pace, drift[2] + Math.sin(turn) * flat * pace],
        age: 0, lifetime: life * (.6 + Math.random() * .4), size: size * (.7 + Math.random() * .6), last, gravity, drag, stretch,
        color: new Color(color).multiplyScalar(bright * (.8 + Math.random() * .3)),
      })
    }
  }

  update(dt: number, camera: Camera) {
    if (dt > 0) {
      for (const { velocity, drag } of this.motes.items) {
        if (!drag) continue
        const kept = Math.exp(-drag * dt)
        for (let axis = 0; axis < 3; axis++) velocity[axis] *= kept
      }
      this.motes.update(dt)
    }
    camera.matrixWorld.extractBasis(this.right, this.up, this.ahead)
    const { items } = this.motes
    for (let index = 0; index < items.length; index++) this.place(items[index], index)
    this.object.count = items.length
    if (!items.length) return
    this.object.instanceMatrix.needsUpdate = true
    this.object.instanceColor!.needsUpdate = true
  }

  clear() {
    this.motes.clear()
    this.object.count = 0
  }

  /** Turn a mote towards the camera. Glowing ones fade by getting darker, dull ones by shrinking. */
  private place({ position, velocity, age, lifetime, size, last, stretch, color }: Mote, index: number) {
    const progress = age / lifetime
    const fade = moteFade(progress)
    const width = (size + (last - size) * progress) * (this.glowing ? 1 : Math.max(.05, fade))
    this.x.copy(this.right)
    this.y.copy(this.up)
    if (stretch > 1) this.follow(velocity)
    this.matrix.makeBasis(this.x.multiplyScalar(width), this.y.multiplyScalar(width * stretch), this.ahead).setPosition(...position)
    this.object.setMatrixAt(index, this.matrix)
    this.object.setColorAt(index, this.glowing ? this.tint.copy(color).multiplyScalar(fade) : color)
  }

  /** Lay the long side of a mote along its flight as the camera sees it. */
  private follow([vx, vy, vz]: Vec3) {
    const across = this.right.x * vx + this.right.y * vy + this.right.z * vz
    const along = this.up.x * vx + this.up.y * vy + this.up.z * vz
    const speed = Math.hypot(across, along)
    if (speed < .01) return
    this.y.copy(this.up).multiplyScalar(along / speed).addScaledVector(this.right, across / speed)
    this.x.copy(this.right).multiplyScalar(along / speed).addScaledVector(this.up, -across / speed)
  }
}
