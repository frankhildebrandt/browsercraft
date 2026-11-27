import { Item } from '../../world/block-ids'
import { woodByBoards, woodVariant } from '../../world/wood-species'
import type { Wood } from '../../world/wood-species'
import { BlockType } from '../block-type'
import type { ArchitectureForm, Orientation } from './architecture-form'

export { architectureCategories } from './architecture-form'
export type { ArchitectureForm, GlassGeometry, SlopeGeometry } from './architecture-form'

export const Slab = { Lower: 0, Upper: 1, Full: 2 } as const
export class ArchitecturalBlock extends BlockType {
  declare readonly design: ArchitectureForm
  readonly wood?: true
  readonly tint?: number

  constructor(id: number, name: string, color: string, design: ArchitectureForm, readonly finish: number,
    options: { wood?: true; tint?: number; solid?: boolean } = {}) {
    const form = design?.kind
    super(id, name, color, options.wood ? .53 : .9, {
      render: 'architecture', design, occludes: false, solid: options.solid ?? form !== 'ladder', tier: options.wood || form === 'window' ? 0 : 1,
      preferredTool: options.wood ? 'axe' : undefined, burnTicks: options.wood ? 22 : undefined, audio: finish,
      aquatic: form === 'ladder',
    })
    this.wood = options.wood
    this.tint = options.tint
  }

  get form() { return this.design.kind }
  override get stateCount() { return this.design.states }
  get output() { return this.design.output }

  shape(orientation: Orientation, connections = 0, mesh = false) {
    return this.design.boxes?.(orientation, connections, mesh)
  }

  override stateAt(offset: number) {
    if (this.form === 'slab' && offset === Slab.Full) return this.secondaryState(offset, { occludes: true, dropCount: 2 })
    return super.stateAt(offset)
  }

  orientation(offset: number) {
    const gate = this.form === 'gate'
    return { block: this, direction: gate ? offset % 2 : offset, open: gate ? offset >= 2 : undefined }
  }

  forWood(wood: Wood) {
    return new ArchitecturalBlock(woodVariant(this.id, wood), wood.prefix + this.design.suffix, wood.color,
      this.design, wood.boards, { wood: true, tint: this.tint })
  }

  get ingredients(): ReadonlyArray<readonly [number, number]> {
    if (this.form === 'window') return [[Item.Glass, 2], [this.finish, 2]]
    if (this.form === 'quarter') return [[this.finish, 1]]
    if (this.form === 'stairs' || this.form === 'roof' || this.form === 'slab') return [[this.finish, 3]]
    const rod = woodByBoards.get(this.finish)?.rod ?? Item.Rod
    if (this.form === 'ladder') return this.wood ? [[this.finish, 1], [rod, 3]] : [[this.finish, 2]]
    return this.wood ? [[this.finish, 2], [rod, 2]] : [[this.finish, 3]]
  }
}
