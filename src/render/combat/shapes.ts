import {
  AdditiveBlending, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
} from 'three'
import type { Vec3 } from '../../world/grid'

type GlowMesh = Mesh<BufferGeometry, MeshBasicMaterial>

/** A shape that lives for a moment; `move` sets it to `progress` through its life. */
interface Fleeting { readonly mesh: GlowMesh; readonly life: number; age: number; readonly move: (mesh: GlowMesh, progress: number) => void }

const easeOut = (progress: number) => 1 - (1 - progress) ** 3
const paint = (color: number, bright = 1) => {
  const material = new MeshBasicMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, toneMapped: false,
    fog: false, vertexColors: true })
  material.color.setHex(color).multiplyScalar(bright)
  return material
}

/** A geometry from rows of `[x, y, z, brightness]` points, joined into quads from row to row. */
function ribbon(rows: readonly (readonly (readonly [number, number, number, number])[])[]) {
  const positions: number[] = [], colors: number[] = [], faces: number[] = []
  const width = rows[0].length
  rows.forEach((row, index) => {
    for (const [x, y, z, light] of row) {
      positions.push(x, y, z)
      colors.push(light, light, light, light)
    }
    if (!index) return
    for (let column = 1; column < width; column++) {
      const here = index * width + column, before = here - width
      faces.push(before - 1, before, here - 1, before, here, here - 1)
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 4))
  geometry.setIndex(faces)
  return geometry
}

const ARC_STEPS = 28
/** Half the angle a blade sweeps through. */
const ARC_REACH = 1.25

/** How far the front of a cut is lifted, so it is seen as an arc from behind the fighter and not as a line. */
const ARC_LIFT = .62

/** The trail of a blade in the XZ plane around the origin: a crescent ahead (-Z), brightest at its leading edge. */
function crescent(reach = ARC_REACH) {
  return ribbon(Array.from({ length: ARC_STEPS + 1 }, (_, step) => {
    const share = step / ARC_STEPS, angle = (share * 2 - 1) * reach
    const thick = .62 * Math.sin(Math.PI * share) ** .7, light = share ** 1.6
    const at = (radius: number, bright: number) => [Math.sin(angle) * radius, 0, -Math.cos(angle) * radius, bright] as const
    return [at(1 - thick, 0), at(1 - thick * .25, light * .7), at(1, light), at(1.03, 0)]
  }))
}

/** A flat ring around the unit circle that is bright at its outer edge and fades inwards. */
function shockRing() {
  return ribbon(Array.from({ length: 65 }, (_, step) => {
    const angle = step / 64 * Math.PI * 2
    const at = (radius: number, light: number) => [Math.cos(angle) * radius, 0, Math.sin(angle) * radius, light] as const
    return [at(.55, 0), at(.86, .45), at(.97, 1), at(1.02, 0)]
  }))
}

/** A wall of light around the unit circle that fades towards its upper edge. */
export function lightWall() {
  return ribbon(Array.from({ length: 49 }, (_, step) => {
    const angle = step / 48 * Math.PI * 2
    return [[Math.cos(angle), 0, Math.sin(angle), .55], [Math.cos(angle), 1, Math.sin(angle), 0]] as const
  }))
}

/** An upright sheet of light one block high, brightest along its middle and at its foot. */
function beam() {
  return ribbon(Array.from({ length: 9 }, (_, step) => {
    const height = step / 8, light = (1 - height) ** 1.4 * Math.min(1, height * 8 + .2)
    return [[-1, height, 0, 0], [-.35, height, 0, light * .5], [0, height, 0, light], [.35, height, 0, light * .5], [1, height, 0, 0]] as const
  }))
}

/** Give a plain geometry the same brightness everywhere, so it shares the material of the others. */
function lit<T extends BufferGeometry>(geometry: T, light = 1) {
  geometry.setAttribute('color', new Float32BufferAttribute(new Array(geometry.getAttribute('position').count * 4).fill(light), 4))
  return geometry
}

/** The points of a jagged line from `from` to `to`, whose kinks grow with its length. */
export function lightningPath(from: Vec3, to: Vec3, random = Math.random): Vec3[] {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const steps = Math.max(4, Math.min(16, Math.round(length * 1.4)))
  return Array.from({ length: steps + 1 }, (_, step) => {
    const share = step / steps, kink = step === 0 || step === steps ? 0 : Math.min(.55, length * .05)
    return [0, 1, 2].map(axis => from[axis] + (to[axis] - from[axis]) * share + (random() * 2 - 1) * kink) as Vec3
  })
}

/** Two crossed ribbons along `path`, so a flash is seen from every side. */
function flashGeometry(path: readonly Vec3[], width: number) {
  const across = (dx: number, dz: number) => ribbon(path.map(([x, y, z]) =>
    [[x - dx * width, y, z - dz * width, 0], [x, y, z, 1], [x + dx * width, y, z + dz * width, 0]] as const))
  return [across(1, 0), across(0, 1)]
}

/**
 * The short-lived glowing shapes of a fight: the trail of a blade, rings that run over the ground, pillars of light,
 * flashes and ice that breaks out of the ground. They share a few geometries and one kind of material.
 */
export class Shapes {
  readonly object = new Group()
  private readonly living: Fleeting[] = []
  private readonly arc = crescent()
  private readonly sweep = crescent(Math.PI * .96)
  private readonly ring = shockRing()
  private readonly beam = beam()
  private readonly spike = lit(new ConeGeometry(.16, 1, 5).translate(0, .5, 0), .8)
  private readonly shaft = lit(new CylinderGeometry(.025, .025, 1, 5), .9)
  private readonly shared = new Set<BufferGeometry>([this.arc, this.sweep, this.ring, this.beam, this.spike, this.shaft])
  /** Keeps the shader of every shape in use while none is seen, so the first blow does not wait for it. */
  private readonly sample: GlowMesh = new Mesh(this.ring, paint(0))

  constructor() {
    this.sample.scale.setScalar(0)
    this.sample.frustumCulled = false
    this.object.add(this.sample)
  }

  get count() { return this.living.length }

  /** The trail of a blade around `center` towards `yaw`; `tilt` leans it and `mirror` lets it run the other way. */
  slash(center: Vec3, yaw: number, radius: number, color: number, tilt: number, mirror: boolean) {
    const mesh = this.add(this.arc, color, 3, center, .3, (arc, progress) => {
      arc.scale.set((mirror ? -1 : 1) * radius * (.8 + .25 * easeOut(progress)), 1, radius * (.8 + .25 * easeOut(progress)))
      arc.material.opacity = Math.sin(Math.PI * Math.min(1, progress + .25)) ** .8
    })
    mesh.rotation.set(ARC_LIFT, yaw, tilt, 'YXZ')
  }

  /** Three claws or a row of teeth tear through `at` from the side of `yaw`. */
  claws(at: Vec3, yaw: number, size: number, color: number) {
    for (const row of [-1, 0, 1]) {
      const mesh = this.add(this.arc, color, 2.4, [at[0], at[1] + row * size * .3, at[2]], .26, (arc, progress) => {
        arc.scale.set(size, 1, size * .5)
        arc.material.opacity = progress < .2 ? progress / .2 : 1 - (progress - .2) / .8
      })
      mesh.rotation.set(0, yaw, .75, 'YXZ')
    }
  }

  /** A blade swung all the way round. */
  whirl(center: Vec3, radius: number, color: number) {
    for (const [lift, delay] of [[.15, 0], [.55, .5], [-.2, 1]] as const) {
      this.add(this.sweep, color, 1.8, [center[0], center[1] + lift, center[2]], .5, (arc, progress) => {
        arc.rotation.y = delay * 2.1 - progress * Math.PI * 3
        arc.scale.set(radius * (.6 + .4 * easeOut(progress)), 1, radius * (.6 + .4 * easeOut(progress)))
        arc.material.opacity = 1 - progress ** 2
      })
    }
  }

  /** A ring that runs over the ground out to `radius`. */
  shock(center: Vec3, radius: number, color: number, life = .5) {
    this.add(this.ring, color, 1.6, [center[0], center[1] + .12, center[2]], life, (ring, progress) => {
      ring.scale.setScalar(Math.max(.01, radius * easeOut(progress)))
      ring.material.opacity = 1 - progress ** 1.5
    })
  }

  /** A pillar of light that shoots up around `center` and thins out. */
  pillar(center: Vec3, radius: number, height: number, color: number, life = .8) {
    for (let sheet = 0; sheet < 3; sheet++) {
      this.add(this.beam, color, 1, center, life, (beam, progress) => {
        beam.scale.set(radius * (1.2 - .7 * progress), height * easeOut(Math.min(1, progress * 2)), 1)
        beam.rotation.y = sheet * Math.PI / 3 + progress
        beam.material.opacity = (1 - progress) * .8
      })
    }
  }

  /** A flash between two places that flickers out. */
  lightning(from: Vec3, to: Vec3, color: number, width = .16) {
    for (let strand = 0; strand < 2; strand++) {
      for (const geometry of flashGeometry(lightningPath(from, to), width * (strand ? .45 : 1))) {
        this.add(geometry, color, 3, [0, 0, 0], .3, (flash, progress) => {
          flash.material.opacity = (1 - progress) * (progress > .25 && progress < .4 ? .25 : 1)
        })
      }
    }
  }

  /** Ice breaks out of the ground all around `center` and sinks back. */
  shards(center: Vec3, radius: number, color: number, count: number) {
    for (let index = 0; index < count; index++) {
      const angle = index * 2.4, reach = radius * Math.sqrt((index + .5) / count), height = .5 + Math.random() * .9
      const mesh = this.add(this.spike, color, .8, [center[0] + Math.cos(angle) * reach, center[1], center[2] + Math.sin(angle) * reach], 1.1,
        (spike, progress) => {
          const rise = progress < .15 ? progress / .15 : progress > .7 ? (1 - progress) / .3 : 1
          spike.scale.set(1.1, Math.max(.01, height * rise), 1.1)
          spike.material.opacity = Math.min(1, (1 - progress) * 2) * .85
        })
      mesh.rotation.set(Math.sin(angle) * .45, 0, -Math.cos(angle) * .45)
    }
  }

  /** Arrows fall on the whole area around `center`. */
  arrows(center: Vec3, radius: number, color: number, count: number) {
    for (let index = 0; index < count; index++) {
      const angle = Math.random() * Math.PI * 2, reach = radius * Math.sqrt(Math.random()), wait = Math.random() * .45
      const place: Vec3 = [center[0] + Math.cos(angle) * reach, center[1], center[2] + Math.sin(angle) * reach]
      const mesh = this.add(this.shaft, color, 1.4, place, .75, (shaft, progress) => {
        const fall = Math.min(1, Math.max(0, (progress - wait) / .3))
        shaft.visible = progress >= wait
        shaft.position.y = place[1] + .35 + (1 - fall) * 9
        shaft.scale.set(1, fall < 1 ? 2.4 : .8, 1)
        shaft.material.opacity = fall < 1 ? .9 : (1 - progress) * 2
      })
      mesh.rotation.z = .12
    }
  }

  /** A ring that closes around a fighter from its feet to its head. */
  embrace(center: Vec3, radius: number, height: number, color: number) {
    this.add(this.ring, color, 1.2, center, .7, (halo, progress) => {
      halo.position.y = center[1] + height * easeOut(progress)
      halo.scale.setScalar(radius * (1.25 - .35 * progress))
      halo.material.opacity = Math.sin(Math.PI * progress)
    })
  }

  update(dt: number) {
    for (let index = this.living.length - 1; index >= 0; index--) {
      const shape = this.living[index]
      shape.age += dt
      if (shape.age >= shape.life) this.drop(this.living.splice(index, 1)[0])
      else shape.move(shape.mesh, shape.age / shape.life)
    }
  }

  clear() { for (const shape of this.living.splice(0)) this.drop(shape) }

  private add(geometry: BufferGeometry, color: number, bright: number, at: Vec3, life: number, move: Fleeting['move']) {
    const mesh: GlowMesh = new Mesh(geometry, paint(color, bright))
    mesh.position.set(...at)
    mesh.renderOrder = 2
    mesh.frustumCulled = false
    move(mesh, 0)
    this.object.add(mesh)
    this.living.push({ mesh, life, age: 0, move })
    return mesh
  }

  private drop({ mesh }: Fleeting) {
    mesh.removeFromParent()
    mesh.material.dispose()
    if (!this.shared.has(mesh.geometry)) mesh.geometry.dispose()
  }
}
