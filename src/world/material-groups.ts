import { catalog } from '../blocks/catalog'
import { architectureBlocks, architectureCategories, architectureStates } from './architecture-blocks'
import { decorationById, decorationCategories, decorativeBlocks } from './decorations'

export interface MaterialGroup {
  readonly key: string
  readonly name: string
  readonly ids: readonly number[]
}

/** The block sections of the material catalog; each creative block belongs to exactly one of them. */
export const materialGroups: readonly MaterialGroup[] = [
  { key: 'basic', name: 'Baumaterial', ids: catalog.filter(id => !decorationById.has(id) && !architectureStates.has(id)) },
  ...Object.entries(architectureCategories).map(([key, name]) => ({
    key, name, ids: architectureBlocks.filter(spec => spec.form === key).map(spec => spec.id),
  })),
  ...Object.entries(decorationCategories).map(([key, name]) => ({
    key, name, ids: decorativeBlocks.filter(spec => spec.category === key).map(spec => spec.id),
  })),
]

/** Tell whether a catalog section belongs to the decorative blocks. */
export const isDecorationGroup = (key: string) => Object.hasOwn(decorationCategories, key)
