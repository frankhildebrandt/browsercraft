import { BufferAttribute, BufferGeometry, DataTexture, DoubleSide, Mesh, MeshLambertMaterial, RedFormat } from 'three'
import type { Texture } from 'three'
import { Block } from '../world/block-ids'
import { SIZE } from '../world/grid'
import { SUBMERGED_EDGE } from '../world/overview-edges'
import type { TerrainOverview } from '../world/terrain-overview'
import { TerrainTransition } from '../world/terrain-transition'
import type { World } from '../world/world'
import type { AlpineRockPalette } from './alpine-rock-palette'
import type { DetailRange } from './detail-range'
import { distantBlockTextures } from './distant-block-textures'
import type { GroundSnow } from './ground-snow'
import type { TerrainFog } from './terrain-fog'
import { fadeVoyageLand } from './voyage-fade'

/** Publish the transition geometry and its matching overview mask together. */
export class TerrainTransitionView {
  readonly uniforms = {
    transitionCoverage: { value: null as DataTexture | null }, transitionActive: { value: false },
  }
  readonly mesh: Mesh
  private transition?: TerrainTransition
  private dirty = false

  constructor(private readonly rock: AlpineRockPalette, atlas: Texture, visibility: { value: number },
    private readonly detail: DetailRange, snow: GroundSnow, fog: TerrainFog) {
    const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
    material.customProgramCacheKey = () => 'terrain-transition-atlas'
    distantBlockTextures(material, atlas, { value: true }, rock, true)
    snow.apply(material, 'transition')
    fadeVoyageLand(material, visibility)
    fog.apply(material)
    this.mesh = new Mesh(new BufferGeometry(), material)
    this.mesh.visible = false
  }

  setSource(world?: World, overview?: TerrainOverview) {
    const { transitionCoverage, transitionActive } = this.uniforms
    transitionCoverage.value?.dispose()
    transitionCoverage.value = null
    transitionActive.value = false
    this.mesh.geometry.dispose()
    this.mesh.geometry = new BufferGeometry()
    this.mesh.visible = false
    this.transition = undefined
    this.dirty = false
    if (!world || !overview) return
    const { terrain } = world
    const side = terrain.width / SIZE
    transitionCoverage.value = new DataTexture(new Uint8Array(side * terrain.depth / SIZE), side, terrain.depth / SIZE, RedFormat)
    transitionCoverage.value.needsUpdate = true
    const surface = (x: number, z: number) => terrain.sampleSurface(x, z)
    this.transition = new TerrainTransition(terrain.width, overview, this.rock.forBiome(terrain.biome), surface, (x, z) => {
      const [height, block] = surface(x, z)
      if (height < SUBMERGED_EDGE || block === Block.Water || world.baseAt(x, height, z) !== block) return
      return height + 1
    }, terrain.depth)
    this.dirty = true
  }

  invalidate(x: number, z: number) {
    this.transition?.invalidateVoxel(x, z)
    this.dirty = true
  }

  update(columns: Uint8Array, active: Iterable<number>, changed: boolean, visible: boolean) {
    this.dirty ||= changed
    if (visible && this.dirty && this.transition) this.publish(columns, active, this.transition)
    const bounds = this.mesh.geometry.boundingBox
    this.mesh.visible = this.uniforms.transitionActive.value = visible && bounds !== null && this.detail.intersects(
      bounds.min.x - SIZE, bounds.min.y - SIZE, bounds.min.z - SIZE,
      bounds.max.x - bounds.min.x + 2 * SIZE, bounds.max.y - bounds.min.y + 2 * SIZE, bounds.max.z - bounds.min.z + 2 * SIZE)
  }

  private publish(columns: Uint8Array, active: Iterable<number>, transition: TerrainTransition) {
    this.dirty = false
    const data = transition.build(columns, active)
    const geometry = new BufferGeometry()
    if (data.indices.length) {
      geometry.setAttribute('position', new BufferAttribute(Float32Array.from(data.positions), 3))
      geometry.setAttribute('color', new BufferAttribute(Uint8Array.from(data.colors), 3, true))
      geometry.setAttribute('constructionTile', new BufferAttribute(Uint16Array.from(data.tiles), 1))
      geometry.setAttribute('constructionShade', new BufferAttribute(new Uint8Array(data.tiles.length).fill(219), 1, true))
      geometry.setAttribute('textureWeight', new BufferAttribute(Uint8Array.from(data.textureWeights), 1, true))
      geometry.setIndex(new BufferAttribute(Uint32Array.from(data.indices), 1))
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      geometry.computeBoundingBox()
    }
    this.mesh.geometry.dispose()
    this.mesh.geometry = geometry
    const mask = this.uniforms.transitionCoverage.value!
    mask.image.data = data.mask
    mask.needsUpdate = true
  }
}
