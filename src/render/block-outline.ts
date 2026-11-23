import { BoxGeometry, BufferGeometry, EdgesGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments } from 'three'
import { doorStates } from '../world/construction'
import { unitBox } from '../blocks/geometry'
import { blockShapes } from '../world/collision-shape'
import type { BlockReader } from '../world/grid'
import type { Hit } from '../world/raycast'
import { architectureStates } from '../world/architecture-blocks'
import type { SlopeGeometry } from '../blocks/families/architectural-block'
import { OVERLAY_LAYER } from './reflection'

const empty: BlockReader = () => 0

export class BlockOutline {
  private readonly material: LineBasicMaterial
  private readonly box: EdgesGeometry
  private readonly slopes = new Map<SlopeGeometry, BufferGeometry>()
  readonly lines: LineSegments[]

  constructor(private readonly size: number, color: number, opacity: number) {
    const box = new BoxGeometry(size, size, size)
    this.box = new EdgesGeometry(box)
    box.dispose()
    this.material = new LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false })
    this.lines = Array.from({ length: 5 }, () => {
      const line = new LineSegments(this.box, this.material)
      line.visible = false
      line.renderOrder = 2
      line.layers.set(OVERLAY_LAYER)
      return line
    })
  }

  color(hex: number) { this.material.color.setHex(hex) }

  private slopeOutline(slope: SlopeGeometry) {
    let outline = this.slopes.get(slope)
    if (!outline) {
      const positions = slope.edges.flatMap(edge => edge.flatMap(index => slope.vertices[index].map(value => (value - .5) * this.size)))
      outline = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3))
      this.slopes.set(slope, outline)
    }
    return outline
  }

  mark(target?: Pick<Hit, 'cell' | 'block'>, read: BlockReader = empty) {
    const parts = target && (blockShapes(target.block, target.cell, read) ?? [unitBox])
    const door = target && doorStates[target.block]
    const shape = target && architectureStates.get(target.block)
    for (const [index, line] of this.lines.entries()) {
      const part = parts?.[index]
      line.visible = Boolean(part)
      if (!part || !target) continue
      const [x, y, z] = target.cell
      const slope = shape?.block.design.slope
      line.geometry = slope ? this.slopeOutline(slope) : this.box
      line.rotation.y = slope ? shape.direction * -Math.PI / 2 : 0
      const [min, max] = part
      const height = door ? 2 : max[1] - min[1]
      line.position.set(x + (min[0] + max[0]) * .5, y + min[1] + height * .5 - Number(Boolean(door?.upper)),
        z + (min[2] + max[2]) * .5)
      line.scale.set(max[0] - min[0], height, max[2] - min[2])
    }
  }
}
