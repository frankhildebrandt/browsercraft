import { VoxelSections, type VoxelSection } from 'slop3.js/voxel/sections'
import { SIZE } from '../../world/grid'
import type { SurfaceMesh } from '../../world/mesher'
import { terrainPage } from '../terrain-page'
import type { TerrainFrame } from './frame'
import { TerrainProgram, type TerrainPass, type TerrainTextures } from './program'

export interface LandSection extends VoxelSection {
  surface: SurfaceMesh
}

/** Apply the game's reflection cutoff and material bindings to the visible voxel pages. */
export class NativeTerrain {
  private readonly sections
  private readonly program

  constructor(device: GPUDevice, sharedShader: string, lightVectors: number) {
    this.sections = new VoxelSections(device, { ...terrainPage, sectionSize: SIZE, group: 1 })
    this.program = new TerrainProgram(device, sharedShader, lightVectors, this.sections.layout, this.sections.wgsl)
  }

  draw(pass: TerrainPass, sections: readonly LandSection[], frame: TerrainFrame, textures: TerrainTextures,
    minimumHeight: number) {
    return this.sections.draw(pass.encoder, sections, {
      projection: frame.projection, view: frame.view,
      include: minimumHeight === -Infinity ? undefined : section => section.y > minimumHeight,
      bind: () => this.program.bind(pass, frame, textures),
    })
  }

  remove(section: LandSection) {
    this.sections.remove(section)
  }

  dispose() {
    this.sections.dispose()
    this.program.dispose()
  }
}
