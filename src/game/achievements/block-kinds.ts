import { blockRegistry, blocks, catalog } from '../../blocks/catalog'
import { materialGroups } from '../../world/material-groups'

const catalogIds = new Set(catalog)
const groupByKind = new Map(materialGroups.flatMap(group => group.ids.map(id => [id, group.key] as const)))
const kindById = new Map<number, number>()

/** Resolve the catalog entry of a registered type: itself when creative, otherwise the catalog block it drops. */
function typeKind(base: number) {
  const type = blocks[base]
  if (type.creative) return base
  return catalogIds.has(type.drop) ? type.drop : undefined
}

blockRegistry.baseIds.forEach((base, id) => {
  const kind = typeKind(base)
  if (kind !== undefined) kindById.set(id, kind)
})

/** Every distinct block kind in ascending ID order, one per material catalog entry. */
export const blockKinds: readonly number[] = [...catalogIds].sort((a, b) => a - b)

/**
 * Map a voxel ID to the material catalog entry it shows: orientation and state variants collapse onto their
 * base block, lit or opened variants onto the block they drop. Air and technical blocks have no kind.
 */
export function blockKind(id: number): number | undefined {
  return kindById.get(id)
}

/** Tell whether an ID is itself a block kind. */
export const isBlockKind = (id: number) => catalogIds.has(id)

/** The material catalog section of a kind. */
export const kindGroup = (kind: number) => groupByKind.get(kind)

/** Tell whether survival players can break a kind at all. */
export const minableKind = (kind: number) => Number.isFinite(blocks[kind]?.hardness)
