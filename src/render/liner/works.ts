import { sliderCrank } from 'slop3.js/animation/slider-crank'
import { Mesh, MeshStandardMaterial, type BufferGeometry } from 'three'
import type { BlockTextureAtlas } from '../block-texture-atlas'
import { CRANK_THROW, ROD_LENGTH, SHAFT_HEIGHT, connectingRod, crankWebs, crosshead } from './crank-gear'
import { SMOKING_CROWN } from '../../world/liner-works'
import { FunnelSmoke } from './funnel-smoke'

/** Radians a second at the slow turns of an engine warming through in port. */
const TURNING = 2.3
const pin = sliderCrank(CRANK_THROW, ROD_LENGTH)

/**
 * The moving machinery of the ocean liner: crank webs, connecting rods and crossheads above every crank bearing,
 * turning while its block state runs, and the smoke plume over a funnel crown under steam.
 */
export class LinerWorks {
  private readonly material: MeshStandardMaterial
  private readonly smoke = new FunnelSmoke()
  private readonly motion = new Map<Mesh, (angle: number) => void>()

  constructor(atlas: Pick<BlockTextureAtlas, 'color' | 'normal'>) {
    this.material = new MeshStandardMaterial({ map: atlas.color, normalMap: atlas.normal, roughness: .5, metalness: .35 })
  }

  *create(cells: Uint8Array) {
    for (let i = 0; i < cells.length; i += 4) {
      const x = cells[i] + .5, y = cells[i + 1], z = cells[i + 2] + .5, kind = cells[i + 3]
      if (kind === SMOKING_CROWN) yield this.smoke.plume(x, y + 1, z)
      else yield* this.crank(x, y + SHAFT_HEIGHT, z, kind % 2, kind >= 2, (cells[i] + cells[i + 2] >> 2) * Math.PI / 2)
    }
  }

  /** One crank with rod and crosshead. `across` turns the shaft from Z to X. */
  private *crank(x: number, y: number, z: number, across: number, running: boolean, phase: number) {
    const mesh = (geometry: BufferGeometry) => {
      if (across) geometry.rotateY(Math.PI / 2)
      const model = new Mesh(geometry, this.material)
      model.position.set(x, y, z)
      model.castShadow = model.receiveShadow = true
      return model
    }
    const webs = mesh(crankWebs()), rod = mesh(connectingRod()), head = mesh(crosshead())
    const spin = across ? 'x' : 'z'
    const pose = (angle: number) => {
      const { reach, lift, height, tilt } = pin(angle)
      webs.rotation[spin] = angle
      rod.position.set(across ? x : x + reach, y + lift, across ? z - reach : z)
      rod.rotation[spin] = tilt
      head.position.y = y + height
    }
    pose(phase)
    if (running) this.motion.set(webs, time => pose(phase + time * TURNING))
    yield webs
    yield rod
    yield head
  }

  update(time: number, daylight: number, east: number, south: number) {
    for (const animate of this.motion.values()) animate(time)
    this.smoke.update(time, daylight, east, south)
  }

  /** Whether the funnels of the moored ship smoke; her model brings its own smoke when it takes her place. */
  set smoking(visible: boolean) { this.smoke.rising = visible }

  remove(mesh: Mesh) { this.motion.delete(mesh) }
}
