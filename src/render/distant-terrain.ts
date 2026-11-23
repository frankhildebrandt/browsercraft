import {
  BufferAttribute, BufferGeometry, DataTexture, DoubleSide, Group, LinearFilter, Mesh, MeshLambertMaterial, RedFormat,
} from 'three'
import type { InstancedMesh, Texture } from 'three'
import { SIZE } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { LodQuality } from '../world/lod-quality'
import { lodProfiles } from '../world/lod-quality'
import type { IslandOverview } from '../world/terrain-overview'
import type { OverviewRequest } from '../world/terrain-overview.worker'
import type { World } from '../world/world'
import { distantTrees } from './distant-trees'
import { DistantConstructions } from './distant-constructions'
import { distantBlockTextures } from './distant-block-textures'
import { fadeVoyageLand } from './voyage-fade'

export class DistantTerrain {
  readonly object = new Group()
  private readonly coverage = { value: null as DataTexture | null }
  private readonly width = { value: 1 }
  private readonly material = new MeshLambertMaterial({ vertexColors: true })
  private readonly treeMaterial = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  private readonly constructions: DistantConstructions
  private readonly textured = { value: false }
  private world?: World
  private quality: LodQuality = 'standard'
  private trees: InstancedMesh[] = []
  private worker?: Worker
  private mesh?: Mesh
  private depth?: DataTexture

  constructor(private readonly palette: Uint8Array, atlas: Texture, voyageVisibility: { value: number }) {
    const constructionMaterial = new MeshLambertMaterial({
      vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    })
    this.constructions = new DistantConstructions(palette, constructionMaterial)
    this.object.add(this.constructions.object)
    for (const material of [this.material, this.treeMaterial, constructionMaterial]) {
      const inset = material === constructionMaterial ? '.002' : '0.0'
      material.customProgramCacheKey = () => `overview-mask-${inset}`
      material.onBeforeCompile = shader => {
        shader.uniforms.chunkCoverage = this.coverage
        shader.uniforms.islandWidth = this.width
        shader.vertexShader = 'varying vec2 islandPosition;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vec4 islandWorld = vec4(transformed - normal * ${inset}, 1.0);
          #ifdef USE_INSTANCING
            islandWorld = instanceMatrix * islandWorld;
          #endif
          islandPosition = (modelMatrix * islandWorld).xz;
        `)
        shader.fragmentShader = `
          varying vec2 islandPosition;
          uniform sampler2D chunkCoverage;
          uniform float islandWidth;
        ` + shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
          #include <clipping_planes_fragment>
          if (texture2D(chunkCoverage, islandPosition / islandWidth + 0.5).r > 0.5) discard;
        `)
      }
      fadeVoyageLand(material, voyageVisibility)
    }
    distantBlockTextures(constructionMaterial, atlas, this.textured)
  }

  get ready() { return this.mesh !== undefined }
  get preparing() { return !this.ready && this.worker !== undefined }
  get coastDepth() { return this.depth ?? null }
  get chunkMask() { return this.coverage.value }

  setSource(world?: World) {
    this.constructions.setSource(world)
    this.world = world
    this.clearOverview()
    this.coverage.value?.dispose()
    this.coverage.value = null
    if (world) {
      this.width.value = world.width
      const side = world.width / SIZE
      const coverage = new DataTexture(new Uint8Array(side * side), side, side, RedFormat)
      coverage.needsUpdate = true
      this.coverage.value = coverage
    }
    this.requestOverview()
  }

  setQuality(quality: LodQuality) {
    if (quality === this.quality) return
    this.quality = quality
    this.textured.value = lodProfiles[quality].textured
    this.requestOverview()
  }

  private clearOverview() {
    if (this.mesh) {
      this.object.remove(this.mesh)
      this.mesh.geometry.dispose()
      this.mesh = undefined
    }
    for (const tree of this.trees) {
      this.object.remove(tree)
      tree.dispose()
      tree.geometry.dispose()
    }
    this.trees = []
    this.depth?.dispose()
    this.depth = undefined
  }

  private requestOverview() {
    this.worker?.terminate()
    this.worker = undefined
    const { world, quality } = this
    if (!world) return
    try {
      const worker = new Worker(new URL('../world/terrain-overview.worker.ts', import.meta.url), { type: 'module' })
      this.worker = worker
      const complete = () => {
        if (this.worker !== worker) return false
        worker.terminate()
        this.worker = undefined
        return true
      }
      worker.onmessage = ({ data }: MessageEvent<IslandOverview>) => {
        if (complete()) this.install(data)
      }
      worker.onerror = worker.onmessageerror = () => { complete() }
      const { width, shape, biome, version: generator } = world.terrain
      worker.postMessage({ seed: world.seed, width, shape, biome, generator, palette: this.palette, quality } satisfies OverviewRequest)
    } catch {
      this.worker?.terminate()
      this.worker = undefined
    }
  }

  updateConstructions(now: number, eye: Vec3) { this.constructions.update(now, eye) }

  /** A detailed chunk masks its generated backdrop even when players have removed the terrain. */
  setColumn(x: number, z: number, drawn: boolean) {
    const map = this.coverage.value
    if (!map) return
    const { data, width: side } = map.image
    if (!data) return
    const col = x + side / 2, row = z + side / 2
    if (col < 0 || col >= side || row < 0 || row >= side) return
    const index = row * side + col
    const value = drawn ? 255 : 0
    if (data[index] === value) return
    data[index] = value
    map.needsUpdate = true
    this.constructions.setColumn(x, z, drawn)
  }

  private install(data: IslandOverview) {
    this.clearOverview()
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(data.positions, 3))
    geometry.setAttribute('normal', new BufferAttribute(data.normals, 3))
    geometry.setAttribute('color', new BufferAttribute(data.colors, 3, true))
    geometry.setIndex(new BufferAttribute(data.indices, 1))
    geometry.computeBoundingSphere()
    this.mesh = new Mesh(geometry, this.material)
    this.object.add(this.mesh)
    this.trees = data.forest.map(batch => distantTrees(batch, this.palette, this.treeMaterial, lodProfiles[this.quality].crownSides))
    for (const tree of this.trees) this.object.add(tree)
    this.depth = new DataTexture(data.depth, data.side, data.side, RedFormat)
    this.depth.minFilter = this.depth.magFilter = LinearFilter
    this.depth.needsUpdate = true
  }
}
