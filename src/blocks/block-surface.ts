import type { Tile } from '../world/atlas-layout'

export type SurfaceName = keyof typeof Tile

export type FaceTextures = SurfaceName | { side: SurfaceName; top?: SurfaceName; bottom?: SurfaceName; x?: SurfaceName; z?: SurfaceName }
