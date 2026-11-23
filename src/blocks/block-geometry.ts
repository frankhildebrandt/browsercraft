import type { Box, MountedModel } from './geometry'
import { missingFormGeometry, type ArchitectureForm } from './families/architecture-form'

type SimpleRender = 'empty' | 'opaque' | 'foliage' | 'water' | 'campfire'
type SpriteRender = 'forage' | 'tree-sprite'
export type RenderKind = SimpleRender | SpriteRender | 'torch' | 'furniture' | 'architecture'
export type BoxParts = readonly [Box, ...Box[]]
export type MountModel = (direction?: number) => MountedModel

interface GeometryFields {
  readonly box?: Box
  readonly parts?: readonly Box[]
  readonly sprite?: Box
  readonly mountedModel?: MountModel
  readonly design?: ArchitectureForm
}

export type BlockGeometry = GeometryFields & (
  | { readonly render?: SimpleRender }
  | { readonly render: 'torch'; readonly mountedModel: MountModel }
  | { readonly render: SpriteRender } & ({ readonly sprite: Box } | { readonly box: Box })
  | { readonly render: 'furniture' } & ({ readonly parts: BoxParts } | { readonly box: Box; readonly parts?: undefined })
  | { readonly render: 'architecture'; readonly design: ArchitectureForm }
)

function isBox(box: unknown): box is Box {
  if (!Array.isArray(box) || box.length !== 2) return false
  const [min, max] = box
  return Array.isArray(min) && Array.isArray(max) && min.length === 3 && max.length === 3 &&
    [0, 1, 2].every(axis => Number.isFinite(min[axis]) && Number.isFinite(max[axis]) && min[axis] <= max[axis])
}

export function isBoxParts(parts: unknown): parts is BoxParts {
  return Array.isArray(parts) && parts.length > 0 && Array.from(parts).every(isBox)
}

interface BlockGeometryRead extends GeometryFields {
  readonly id: number
  readonly name: string
  readonly render: RenderKind
}

function missingGeometry({ render, mountedModel, box, sprite, parts, design }: BlockGeometryRead): string | undefined {
  switch (render) {
    case 'torch':
      return typeof mountedModel === 'function' ? undefined : 'eine mountedModel-Funktion'
    case 'forage':
    case 'tree-sprite': {
      const bounds = sprite ?? box
      if (!isBox(bounds) || bounds[1][0] <= bounds[0][0] || bounds[1][1] <= 0) return 'gültige Maße (sprite oder box)'
      return
    }
    case 'furniture':
      if (parts == null ? !isBox(box) : !isBoxParts(parts)) {
        return 'eine gültige Box (box) oder mindestens einen gültigen Quader (parts)'
      }
      return
    case 'architecture':
      return missingFormGeometry(design)
  }
}

export function validateBlockGeometry(block: BlockGeometryRead) {
  const missing = missingGeometry(block)
  if (missing) throw new TypeError(`Block „${block.name}“ (${block.id}) benötigt für render: '${block.render}' ${missing}.`)
}
