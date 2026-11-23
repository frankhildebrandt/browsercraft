export const lodProfiles = {
  low: { label: 'Sparsam', terrainStep: 8, forestGrid: 96, textured: false, fullDetail: false, crownSides: 4 },
  standard: { label: 'Standard', terrainStep: 4, forestGrid: 144, textured: false, fullDetail: false, crownSides: 4 },
  high: { label: 'Hoch', terrainStep: 2, forestGrid: 192, textured: true, fullDetail: false, crownSides: 4 },
  ultra: { label: 'Sehr hoch', terrainStep: 2, forestGrid: 256, textured: true, fullDetail: true, crownSides: 8 },
  cinematic: { label: 'Panorama', terrainStep: 1, forestGrid: 410, textured: true, fullDetail: false, crownSides: 8 },
} as const

export type LodQuality = keyof typeof lodProfiles

export function readLodQuality(value: unknown): LodQuality {
  return typeof value === 'string' && Object.hasOwn(lodProfiles, value) ? value as LodQuality : 'standard'
}
