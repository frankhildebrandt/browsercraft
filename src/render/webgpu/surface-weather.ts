import type { Node } from 'three/webgpu'
import { wgslFn } from 'three/tsl'
import { emissiveTilesWgsl } from 'slop3.js/webgpu/emissive-tiles'
import { weatherCoatWgsl } from 'slop3.js/webgpu/surface-weather'
import { causticsWgsl as createCaustics } from 'slop3.js/webgpu/caustics'
import { Block } from '../../world/block-ids'
import { OCEAN_SURFACE } from '../../world/ocean'
import { faceTile } from '../../world/tiles'
import { atlasRect } from '../atlas-rect'
import { lavaAtlasBounds } from '../lava'
import { PRECIPITATION_GRID } from '../precipitation'

const [left, bottom] = atlasRect(faceTile(Block.LitBoilerFurnace, 0))
export const fireGlowWgsl = emissiveTilesWgsl({ flow: lavaAtlasBounds, flicker: [left, bottom, lavaAtlasBounds[2]] })
export const fireGlow = wgslFn<Node[]>(fireGlowWgsl)

export const coatingWgsl = weatherCoatWgsl({ grid: PRECIPITATION_GRID, waterline: OCEAN_SURFACE, exclude: lavaAtlasBounds })
export const coating = wgslFn<Node[]>(coatingWgsl)

export const causticsWgsl = createCaustics()
export const caustics = wgslFn<Node[]>(causticsWgsl)
