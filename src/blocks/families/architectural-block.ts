import { Item } from '../../world/block-ids'
import { woodByBoards, woodVariant } from '../../world/wood-species'
import type { Wood } from '../../world/wood-species'
import { BlockType } from '../block-type'

export const architectureCategories = {
  window: 'Fenster', stairs: 'Treppen', fence: 'Zäune', gate: 'Zauntore', ladder: 'Leitern',
  roof: 'Dachblöcke', slab: 'Halbblöcke',
} as const
type Form = keyof typeof architectureCategories

const forms = {
  window: { states: 2, output: 2, suffix: 'fenster' },
  stairs: { states: 4, output: 4, suffix: 'treppe' },
  fence: { states: 1, output: 3, suffix: 'zaun' },
  gate: { states: 4, output: 1, suffix: 'zauntor' },
  ladder: { states: 4, output: 3, suffix: 'leiter' },
  roof: { states: 4, output: 4, suffix: 'schindeldach' },
  slab: { states: 3, output: 6, suffix: 'halbblock' },
} as const satisfies Record<Form, { states: number; output: number; suffix: string }>

export const Slab = { Lower: 0, Upper: 1, Full: 2 } as const
export class ArchitecturalBlock extends BlockType {
  readonly wood?: true
  readonly tint?: number

  constructor(id: number, name: string, color: string, readonly form: Form, readonly finish: number,
    options: { wood?: true; tint?: number } = {}) {
    super(id, name, color, options.wood ? .53 : .9, {
      render: 'architecture', occludes: false, solid: form !== 'ladder', tier: options.wood || form === 'window' ? 0 : 1,
      preferredTool: options.wood ? 'axe' : undefined, burnTicks: options.wood ? 22 : undefined,
    })
    this.wood = options.wood
    this.tint = options.tint
  }

  override get stateCount() { return forms[this.form].states }
  get output() { return forms[this.form].output }

  override stateAt(offset: number) {
    if (this.form === 'slab' && offset === Slab.Full) return this.secondaryState(offset, { occludes: true, dropCount: 2 })
    return super.stateAt(offset)
  }

  orientation(offset: number) {
    const gate = this.form === 'gate'
    return { block: this, direction: gate ? offset % 2 : offset, open: gate ? offset >= 2 : undefined }
  }

  forWood(wood: Wood) {
    return new ArchitecturalBlock(woodVariant(this.id, wood), wood.prefix + forms[this.form].suffix, wood.color,
      this.form, wood.boards, { wood: true, tint: this.tint })
  }

  get ingredients(): ReadonlyArray<readonly [number, number]> {
    if (this.form === 'window') return [[Item.Glass, 2], [this.finish, 2]]
    if (this.form === 'stairs' || this.form === 'roof' || this.form === 'slab') return [[this.finish, 3]]
    const rod = woodByBoards.get(this.finish)?.rod ?? Item.Rod
    if (this.form === 'ladder') return this.wood ? [[this.finish, 1], [rod, 3]] : [[this.finish, 2]]
    return this.wood ? [[this.finish, 2], [rod, 2]] : [[this.finish, 3]]
  }
}
