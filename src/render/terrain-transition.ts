import { TileUpdates } from 'slop3.js/terrain/tiles'
import { BufferAttribute, BufferGeometry, DataTexture, DoubleSide, Group, Mesh, MeshLambertMaterial, RedFormat } from 'three'
import type { Texture } from 'three'
import { Block } from '../world/block-ids'
import { SIZE, islandMin } from '../world/grid'
import { SUBMERGED_EDGE } from '../world/overview-edges'
import type { TerrainOverview } from '../world/terrain-overview'
import { appendTransitionPatch, emptyTransitionPatch, TerrainTransition } from '../world/terrain-transition'
import type { TransitionPatch } from '../world/terrain-transition'
import type { World } from '../world/world'
import type { AlpineRockPalette } from './alpine-rock-palette'
import type { DetailRange } from './detail-range'
import { distantBlockTextures } from './distant-block-textures'
import type { GroundSnow } from './ground-snow'
import type { LodCoverage } from './lod-coverage'
import type { TerrainFog } from './terrain-fog'
import type { TerrainRayShadows } from 'slop3.js/three/height-shadows'
import { fadeVoyageLand } from './voyage-fade'

const TILE = 4
const FRAME_MS = 3

/** Rebuild border tiles independently and publish their geometry and coverage together. */
export class TerrainTransitionView {
  readonly uniforms = {
    transitionCoverage: { value: null as DataTexture | null }, transitionActive: { value: false },
  }
  readonly object = new Group()
  private readonly material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  private readonly installed = new Map<number, Mesh>()
  private tiles?: TileUpdates<TransitionPatch>
  private transition?: TerrainTransition
  private side = 0
  private minX = 0
  private minZ = 0

  constructor(private readonly rock: AlpineRockPalette, atlas: Texture, visibility: { value: number },
    private readonly detail: DetailRange, private readonly coverage: LodCoverage, snow: GroundSnow, fog: TerrainFog,
    rayShadows: TerrainRayShadows, private readonly budgeted: boolean) {
    const material = this.material
    material.customProgramCacheKey = () => 'terrain-transition-atlas'
    material.onBeforeCompile = shader => {
      shader.uniforms.voxelCoverage = this.coverage.mask
      shader.uniforms.islandChunkGrid = this.coverage.projection.islandSize
      shader.vertexShader = 'attribute float transitionColumn; varying float transitionCell;\n' + shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransitionCell = transitionColumn;')
      shader.fragmentShader = `
        uniform sampler2D voxelCoverage;
        uniform vec2 islandChunkGrid;
        varying float transitionCell;
      ` + shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
        #include <clipping_planes_fragment>
        vec2 grid = islandChunkGrid / ${SIZE}.0;
        float cell = floor(transitionCell + 0.5);
        vec2 voxelUV = (vec2(mod(cell, grid.x), floor(cell / grid.x)) + 0.5) / grid;
        if (texture2D(voxelCoverage, voxelUV).r > 0.5) discard;
      `)
    }
    distantBlockTextures(material, atlas, { value: true }, rock, true)
    snow.apply(material, 'transition')
    fadeVoyageLand(material, visibility)
    fog.apply(material)
    rayShadows.apply(material)
    this.object.visible = false
  }

  setSource(world?: World, overview?: TerrainOverview) {
    const { transitionCoverage, transitionActive } = this.uniforms
    transitionCoverage.value?.dispose()
    transitionCoverage.value = null
    transitionActive.value = false
    for (const mesh of this.installed.values()) mesh.geometry.dispose()
    this.installed.clear()
    this.tiles = undefined
    this.object.clear()
    this.object.visible = false
    this.transition = undefined
    if (!world || !overview) return
    const { terrain } = world
    this.side = terrain.width / SIZE
    const rows = terrain.depth / SIZE
    this.tiles = new TileUpdates(this.side, rows, TILE)
    this.minX = islandMin(terrain.width) / SIZE
    this.minZ = islandMin(terrain.depth) / SIZE
    transitionCoverage.value = new DataTexture(new Uint8Array(this.side * rows), this.side, rows, RedFormat)
    transitionCoverage.value.needsUpdate = true
    const surface = (x: number, z: number) => world.overviewSurface(x, z)
    this.transition = new TerrainTransition(terrain.width, overview, this.rock.forBiome(terrain.biome), surface, (x, z, height, block) => {
      if (height < SUBMERGED_EDGE || block === Block.Water || world.baseAt(x, height, z) !== block) return
      return height + 1
    }, terrain.depth)
    for (const index of this.coverage.active) {
      this.queue(index % this.side, Math.floor(index / this.side), 1)
    }
  }

  invalidate(x: number, z: number) {
    this.transition?.invalidateVoxel(x, z)
    this.queue(x - this.minX, z - this.minZ, 1)
  }

  coverageChanged(x: number, z: number) {
    this.transition?.invalidateVoxel(x, z)
    const col = x - this.minX, row = z - this.minZ
    const index = col + row * this.side
    if (this.coverage.columns[index]) this.maskColumn(index, 0)
    this.queue(col, row, 2)
  }

  private queue(x: number, z: number, reach: number) {
    this.tiles?.queue(x, z, reach, this.coverage.columns)
  }

  update(visible: boolean) {
    if (visible && this.transition) this.flush(this.transition)
    this.object.visible = this.uniforms.transitionActive.value = visible && this.installed.size > 0
    for (const [tile, mesh] of this.installed) {
      const bounds = mesh.geometry.boundingBox!
      const shown = this.detail.intersects(bounds.min.x - SIZE, bounds.min.y - SIZE, bounds.min.z - SIZE,
        bounds.max.x - bounds.min.x + 2 * SIZE, bounds.max.y - bounds.min.y + 2 * SIZE, bounds.max.z - bounds.min.z + 2 * SIZE)
      if (shown === mesh.visible) continue
      mesh.visible = shown
      this.maskTile(tile, mesh)
    }
  }

  private maskColumn(index: number, value: number) {
    const texture = this.uniforms.transitionCoverage.value
    if (!texture || texture.image.data![index] === value) return
    texture.image.data![index] = value
    texture.needsUpdate = true
  }

  private maskTile(tile: number, mesh?: Mesh) {
    const filled = mesh?.visible ? Number(mesh.userData.transitionColumns) : 0
    this.tiles?.forTile(tile, (index, slot) => {
      this.maskColumn(index, filled & (1 << slot) && !this.coverage.columns[index] ? 255 : 0)
    })
  }

  private flush(transition: TerrainTransition) {
    const deadline = this.budgeted ? performance.now() + FRAME_MS : Infinity
    this.tiles?.flush((x, z) => transition.patchAt(this.coverage.columns, x, z),
      tile => this.publish(tile), () => performance.now() < deadline)
  }

  private publish(tile: number) {
    const data = emptyTransitionPatch()
    const cells: number[] = []
    let filled = 0
    this.tiles?.forTile(tile, (index, slot, patch) => {
      if (!patch) return
      filled |= 1 << slot
      appendTransitionPatch(data, patch)
      for (let i = 0; i < patch.tiles.length; i++) cells.push(index)
    })
    const previous = this.installed.get(tile)
    previous?.geometry.dispose()
    if (!data.indices.length) {
      if (previous) this.object.remove(previous)
      this.installed.delete(tile)
      this.maskTile(tile)
      return
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(Float32Array.from(data.positions), 3))
    geometry.setAttribute('color', new BufferAttribute(Uint8Array.from(data.colors), 3, true))
    geometry.setAttribute('constructionTile', new BufferAttribute(Uint16Array.from(data.tiles), 1))
    geometry.setAttribute('constructionShade', new BufferAttribute(new Uint8Array(data.tiles.length).fill(219), 1, true))
    geometry.setAttribute('textureWeight', new BufferAttribute(Uint8Array.from(data.textureWeights), 1, true))
    geometry.setAttribute('transitionColumn', new BufferAttribute(Float32Array.from(cells), 1))
    geometry.setIndex(new BufferAttribute(Uint32Array.from(data.indices), 1))
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    geometry.computeBoundingBox()
    if (previous) previous.geometry = geometry
    else {
      const mesh = new Mesh(geometry, this.material)
      this.installed.set(tile, mesh)
      this.object.add(mesh)
    }
    const mesh = this.installed.get(tile)!
    mesh.userData.transitionColumns = filled
    this.maskTile(tile, mesh)
  }
}
