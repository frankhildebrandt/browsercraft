import type { Vec3 } from '../../world/grid'
import type { Box, Face } from '../geometry'

export const architectureCategories = {
  window: 'Fenster', stairs: 'Treppen', fence: 'Zäune', gate: 'Zauntore', ladder: 'Leitern',
  roof: 'Dachblöcke', slab: 'Halbblöcke', quarter: 'Viertelblöcke', bridge: 'Brückenteile',
} as const

export interface Orientation { direction: number; open?: boolean }
export interface SlopeGeometry {
  readonly parallelSides?: true
  readonly vertices: readonly Vec3[]
  readonly edges: readonly number[][]
  readonly faces: readonly (readonly (Face & { alternateUv: boolean; uv?: number[][] })[])[]
  clearance(direction: number, min: Vec3, max: Vec3, cell: Vec3): number
  intersect(direction: number, cell: Vec3, origin: Vec3, delta: Vec3, start: number, end: number, axis: number):
    { distance: number; axis: number; slope: boolean } | undefined
}

export interface GlassGeometry {
  readonly frame: readonly (readonly Box[])[]
  readonly panes: readonly Face[]
  point(cell: Vec3, vertex: Vec3, direction: number): Vec3
}

interface FormProfile {
  readonly states: number
  readonly output: number
  readonly suffix: string
  placement?(facing: number): number
  coversFace?(direction: number, normal: readonly number[]): boolean
}

type Boxes = (orientation: Orientation, connections: number, mesh: boolean) => readonly Box[]
type BoxForm = Exclude<keyof typeof architectureCategories, 'roof' | 'window'>

export type ArchitectureForm = FormProfile & (
  | { readonly kind: BoxForm; readonly boxes: Boxes; readonly faces?: (orientation: Orientation) => readonly Face[];
      readonly glass?: never; readonly slope?: never }
  | { readonly kind: 'window'; readonly boxes: Boxes; readonly glass: GlassGeometry; readonly slope?: never; readonly faces?: never }
  | { readonly kind: 'roof'; readonly boxes?: never; readonly glass?: never; readonly slope: SlopeGeometry; readonly faces?: never }
)

export function missingFormGeometry(design: ArchitectureForm | undefined): string | undefined {
  if (!design || !Object.hasOwn(architectureCategories, design.kind)) return 'ein Formprofil (design)'
  if (design.kind === 'roof') {
    const { slope } = design
    if (!slope || !Array.isArray(slope.vertices) || !Array.isArray(slope.edges) || !Array.isArray(slope.faces) ||
      typeof slope.clearance !== 'function' || typeof slope.intersect !== 'function') return 'eine Dachgeometrie (design.slope)'
  } else {
    if (typeof design.boxes !== 'function') return 'eine Quaderfunktion (design.boxes)'
    if (design.kind === 'window') {
      const { glass } = design
      if (!glass || !Array.isArray(glass.frame) || !Array.isArray(glass.panes) ||
        typeof glass.point !== 'function') return 'eine Fenstergeometrie (design.glass)'
    }
  }
}
