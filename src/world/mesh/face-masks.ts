import { FaceMask } from 'slop3.js/voxel/face-mask'
import { SectionOcclusion } from 'slop3.js/voxel/occlusion'
import { blocks } from '../../blocks/catalog'
import { SIZE } from '../grid'
import { isLava } from '../lava-level'
import { isWater } from '../water-level'
import { OCCLUDES } from './occlusion'

export const sectionFaces = new SectionOcclusion(SIZE, OCCLUDES)
export const cellFaces = new FaceMask(SIZE)

/** Only unconditional blockers belong here. Planters, panes and partial shapes need a neighbour test. */
export const opaque = Uint8Array.from(blocks, block => Number(!!block?.occludes && !block.rootsOnPlanter))
export const water = Uint8Array.from(blocks, (_, id) => Number(isWater(id)))
export const lava = Uint8Array.from(blocks, (_, id) => Number(isLava(id)))
