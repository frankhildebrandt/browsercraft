import { Mesh, MeshStandardMaterial, type BufferGeometry } from 'three'
import { Block as B } from '../../world/block-ids'
import type { BlockTextureAtlas } from '../block-texture-atlas'
import { camshaft, hopper, pestle, runningStone, stampFrame, strauberWheel } from './machinery'

/** Attach the moving assembly to its streamed bearing. The stored block state supplies power and orientation. */
export class MillDrives {
  private readonly material: MeshStandardMaterial
  private readonly motion = new Map<Mesh, (phase: number) => void>()

  constructor(atlas: Pick<BlockTextureAtlas, 'color' | 'normal'>) {
    this.material = new MeshStandardMaterial({ map: atlas.color, normalMap: atlas.normal, roughness: .87 })
  }

  *create(parts: Uint8Array) {
    for (let i = 0; i < parts.length; i += 4) {
      const state = parts[i + 3], axis = state % 2
      const isWheel = state < B.MillRunner - B.StrauberAxle
      const active = isWheel ? state >= 4 : state % 4 >= 2
      const x = parts[i] + .5, y = parts[i + 1] + .5, z = parts[i + 2] + .5
      const mesh = (geometry: BufferGeometry) => {
        if (axis) geometry.rotateY(Math.PI / 2)
        const model = new Mesh(geometry, this.material)
        model.position.set(x, y, z)
        model.receiveShadow = true
        return model
      }
      if (isWheel) {
        const wheel = mesh(strauberWheel())
        const direction = [1, -1, -1, 1][state % 4]
        if (active) this.motion.set(wheel, t => { wheel.rotation[axis ? 'x' : 'z'] = direction * t })
        yield wheel
      } else if (state < B.BarleyStamp - B.StrauberAxle) {
        const runner = mesh(runningStone())
        if (active) this.motion.set(runner, t => { runner.rotation.y = 2 * t })
        yield runner
        yield mesh(hopper())
      } else {
        yield mesh(stampFrame())
        const cams = mesh(camshaft())
        cams.position.y += 1.04
        cams.position[axis ? 'x' : 'z'] -= .24
        if (active) this.motion.set(cams, t => { cams.rotation[axis ? 'z' : 'x'] = t * 2 })
        yield cams
        for (const pin of [-1, 0, 1]) {
          const hammer = mesh(pestle())
          hammer.position[axis ? 'z' : 'x'] += pin * .62
          if (active) this.motion.set(hammer, t => { hammer.position.y = y + .68 * ((t / Math.PI + (pin + 1) / 3) % 1) })
          yield hammer
        }
      }
    }
  }

  update(time: number) { for (const animate of this.motion.values()) animate(time * 1.8) }
  remove(mesh: Mesh) { this.motion.delete(mesh) }
}
