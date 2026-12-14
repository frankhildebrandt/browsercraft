import type { Node } from 'three/webgpu'
import { wgsl, wgslFn } from 'three/tsl'
import { tileTintWgsl } from 'slop3.js/webgpu/atlas-tiles'
import { terrainBlendWgsl } from 'slop3.js/webgpu/terrain-blend'
import { ATLAS_TILES } from '../../world/atlas-layout'
import { MIN_Y, SIZE } from '../../world/grid'

export const rockColorWgsl = tileTintWgsl
export const rockColor = wgsl(rockColorWgsl)

/** Blend natural tiles into the survey at streaming boundaries. Preserve buildings and deep cave walls. */
export const groundColorWgsl = terrainBlendWgsl({ columns: ATLAS_TILES, sectionSize: SIZE, base: MIN_Y })
export const groundColor = wgslFn<Node[]>(groundColorWgsl, [rockColor])
