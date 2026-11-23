import {
  BufferAttribute, BufferGeometry, DataTexture, DoubleSide, Group, LinearFilter, Mesh, MeshLambertMaterial, RedFormat, Vector2,
} from 'three'
import type { InstancedMesh, Texture } from 'three'
import { SIZE } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { TREE_LOD_ROOT_DEPTH } from '../world/forest-overview'
import type { ForestBatch } from '../world/forest-overview'
import type { LodQuality } from '../world/lod-quality'
import { lodProfiles } from '../world/lod-quality'
import type { IslandOverview, TerrainOverview } from '../world/terrain-overview'
import type { OverviewReply, OverviewRequest } from '../world/terrain-overview.worker'
import type { World } from '../world/world'
import type { AlpineRockPalette } from './alpine-rock-palette'
import { detailGrainShader, detailRangeShader } from './detail-range'
import type { DetailRange } from './detail-range'
import { distantTrees } from './distant-trees'
import { DistantConstructions } from './distant-constructions'
import { distantBlockTextures } from './distant-block-textures'
import type { GroundSnow } from './ground-snow'
import type { TerrainFog } from './terrain-fog'
import { LodCoverage } from './lod-coverage'
import { LodGround } from './lod-ground'
import { TerrainTransitionView } from './terrain-transition'
import { fadeVoyageLand } from './voyage-fade'

export type BuildOverview = (world: World, palette: Uint8Array, quality: LodQuality) => IslandOverview

export class DistantTerrain {
  readonly object = new Group()
  private readonly coverage = new LodCoverage()
  readonly ground: LodGround
  private readonly material = new MeshLambertMaterial({ vertexColors: true })
  private readonly treeMaterial = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  private readonly constructions: DistantConstructions
  private readonly transition: TerrainTransitionView
  private readonly textured = { value: false }
  private world?: World
  private quality: LodQuality = 'standard'
  private trees: InstancedMesh[] = []
  private worker?: Worker
  private mesh?: Mesh
  private depth?: DataTexture
  readonly coastUvScale = { value: new Vector2(1, 1) }

  constructor(private readonly rock: AlpineRockPalette, atlas: Texture, voyageVisibility: { value: number },
    detail: DetailRange, snow: GroundSnow, fog: TerrainFog, private readonly buildOverview?: BuildOverview) {
    this.ground = new LodGround(this.coverage, rock.forBiome(), detail)
    this.transition = new TerrainTransitionView(rock, atlas, voyageVisibility, detail, snow, fog)
    const constructionMaterial = new MeshLambertMaterial({
      vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    })
    this.constructions = new DistantConstructions(rock, constructionMaterial, detail, this.coverage)
    this.object.add(this.constructions.object, this.transition.mesh)
    for (const material of [this.material, this.treeMaterial, constructionMaterial]) {
      const tree = material === this.treeMaterial
      const terrain = material === this.material
      const offset = terrain ? 'vec3(0.0, 0.002, 0.0)' : 'normal * 0.002'
      material.customProgramCacheKey = () => `overview-mask-${tree ? 'tree' : terrain ? 'land' : 'build'}`
      material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, detail.uniforms)
        shader.uniforms.chunkCoverage = this.coverage.mask
        Object.assign(shader.uniforms, this.coverage.projection)
        if (terrain) Object.assign(shader.uniforms, this.transition.uniforms)
        if (tree) shader.uniforms.treeLodEdge = this.coverage.edge
        shader.vertexShader = `varying vec3 islandPosition;
          ${tree ? 'varying vec3 treePosition;' : ''}
          ${terrain ? `${detailRangeShader}\nuniform sampler2D chunkCoverage; uniform vec2 islandSize; uniform vec2 islandOrigin;` : ''}
        ` + shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vec4 islandWorld = vec4(transformed - ${offset}, 1.0);
          #ifdef USE_INSTANCING
            ${tree ? `
                treePosition = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
                islandWorld = instanceMatrix * vec4(0.0, ${TREE_LOD_ROOT_DEPTH} / instanceMatrix[1].y, 0.0, 1.0);`
              : 'islandWorld = instanceMatrix * islandWorld;'}
          #endif
          islandPosition = (modelMatrix * islandWorld).xyz;
          ${terrain ? `
            // Keep a lowered strip of the coarse terrain behind the edges of whole voxel sections.
            vec2 coverageUV = (islandPosition.xz - islandOrigin) / islandSize;
            if (texture2D(chunkCoverage, coverageUV).r > 0.5) {
              float bias = 1.0 - smoothstep(detailBlendStart(), detailRadius + ${SIZE}.0, distance(islandPosition, detailEye));
              transformed.y -= 3.0 * bias;
            }
          ` : ''}
        `)
        shader.fragmentShader = `
          ${detailRangeShader}
          varying vec3 islandPosition;
          uniform sampler2D chunkCoverage;
          uniform vec2 islandSize; uniform vec2 islandOrigin;
          ${terrain ? `
            uniform bool transitionActive;
            uniform sampler2D transitionCoverage;

            // Keep the overview under the rim of a strip. A steep seam can expose it
            // between adjacent surfaces that meet at different projected heights.
            bool coveredByTransition(vec2 uv) {
              if (!transitionActive || texture2D(transitionCoverage, uv).r <= 0.5) return false;
              const float overlap = 2.0;
              vec2 dx = vec2(overlap / islandSize.x, 0.0);
              vec2 dz = vec2(0.0, overlap / islandSize.y);
              return texture2D(transitionCoverage, uv - dx).r > 0.5 &&
                texture2D(transitionCoverage, uv + dx).r > 0.5 &&
                texture2D(transitionCoverage, uv - dz).r > 0.5 &&
                texture2D(transitionCoverage, uv + dz).r > 0.5;
            }
          ` : ''}
          ${tree ? `${detailGrainShader}\nvarying vec3 treePosition; uniform sampler2D treeLodEdge;` : ''}
        ` + shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
          #include <clipping_planes_fragment>
          vec2 coverageUV = (islandPosition.xz - islandOrigin) / islandSize;
          bool residentColumn = texture2D(chunkCoverage, coverageUV).r > 0.5;
          ${!tree ? `if (residentColumn && ${terrain ? 'inDetailInterior(islandPosition)' : 'inDetailSection(islandPosition)'}) discard;` : ''}
          ${terrain ? 'if (coveredByTransition(coverageUV)) discard;' : ''}
          ${tree ? `
            float outside = 0.5 - texture2D(treeLodEdge, coverageUV).r;
            float distanceToTree = distance(treePosition, detailEye);
            float edgeWeight = detailTransitionWeight(distanceToTree - detailRadius);
            float visibility = residentColumn && inDetailSection(islandPosition)
              ? detailFade(distanceToTree)
              : 1.0 - 0.18 * edgeWeight * (1.0 - smoothstep(0.0, 0.14, outside));
            if (visibility < 1.0 && detailGrain() >= visibility) discard;
          ` : ''}
        `)
      }
      fadeVoyageLand(material, voyageVisibility)
    }
    this.ground.apply(this.material, false)
    snow.apply(this.material, 'overview')
    distantBlockTextures(constructionMaterial, atlas, this.textured, rock)
    snow.apply(constructionMaterial, 'construction')
    for (const material of [this.material, this.treeMaterial, constructionMaterial]) fog.apply(material)
  }

  get ready() { return this.mesh !== undefined }
  get preparing() { return !this.ready && this.worker !== undefined }
  get coastDepth() { return this.depth ?? null }
  get projection() { return this.coverage.projection }
  get waterMask() { return this.coverage.water.value }

  setSource(world?: World) {
    this.constructions.setSource(world)
    this.world = world
    this.clearOverview()
    this.clearTrees()
    this.coverage.reset(world?.width, world?.depth)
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
    this.depth?.dispose()
    this.depth = undefined
    this.ground.setAppearance()
    this.transition.setSource()
  }

  private clearTrees() {
    for (const tree of this.trees) {
      this.object.remove(tree)
      tree.dispose()
      tree.geometry.dispose()
    }
    this.trees = []
  }

  private requestOverview() {
    this.worker?.terminate()
    this.worker = undefined
    const { world, quality } = this
    if (!world) return
    const palette = this.rock.forBiome(world.terrain.biome)
    if (this.buildOverview) {
      const overview = this.buildOverview(world, palette, quality)
      this.install(overview, overview.forest)
      return
    }
    try {
      const worker = new Worker(new URL('../world/terrain-overview.worker.ts', import.meta.url), { type: 'module' })
      this.worker = worker
      const complete = () => {
        if (this.worker !== worker) return false
        worker.terminate()
        this.worker = undefined
        return true
      }
      worker.onmessage = ({ data }: MessageEvent<OverviewReply>) => {
        if (this.worker !== worker) return
        if (data.final) complete()
        if (data.terrain) this.install(data.terrain)
        if (data.forest) this.installTrees(data.forest)
      }
      worker.onerror = worker.onmessageerror = () => { complete() }
      const { width, depth, shape, biome, version: generator } = world.terrain
      worker.postMessage({ seed: world.seed, width, depth, shape, biome, generator, palette, quality,
        boot: !this.ready } satisfies OverviewRequest)
    } catch {
      this.worker?.terminate()
      this.worker = undefined
    }
  }

  update(now: number, eye: Vec3, visible: boolean, rangeChanged: boolean) {
    const coverageChanged = this.coverage.update()
    this.transition.update(this.coverage.columns, this.coverage.active, coverageChanged, visible)
    this.ground.setActive(visible)
    this.constructions.update(now, eye, rangeChanged || coverageChanged)
  }

  /** A detailed chunk masks its generated backdrop even when players have removed the terrain. */
  setColumn(x: number, z: number, drawn: boolean, openSea = false) {
    const changed = this.coverage.setColumn(x, z, drawn, openSea)
    if (!changed && drawn && this.coverage.isBorder(x, z)) this.transition.invalidate(x, z)
  }

  private install(data: TerrainOverview, forest?: ForestBatch[]) {
    this.clearOverview()
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(data.positions, 3))
    geometry.setAttribute('normal', new BufferAttribute(data.normals, 3))
    geometry.setAttribute('snowRetention', new BufferAttribute(data.snowRetention, 1, true))
    geometry.setAttribute('color', new BufferAttribute(data.colors, 3, true))
    geometry.setIndex(new BufferAttribute(data.indices, 1))
    geometry.computeBoundingSphere()
    this.mesh = new Mesh(geometry, this.material)
    this.object.add(this.mesh)
    if (forest) this.installTrees(forest)
    this.depth = new DataTexture(data.depth, data.side, data.rows, RedFormat)
    this.depth.minFilter = this.depth.magFilter = LinearFilter
    this.depth.needsUpdate = true
    const { islandSize } = this.coverage.projection
    this.coastUvScale.value.set(islandSize.value.x / ((data.side - 1) * data.edges.step),
      islandSize.value.y / ((data.rows - 1) * data.edges.step))
    this.ground.setAppearance(data.appearance)
    this.transition.setSource(this.world, data)
  }

  private installTrees(forest: ForestBatch[]) {
    this.clearTrees()
    this.trees = forest.map(batch => distantTrees(batch, this.rock.forBiome(), this.treeMaterial, lodProfiles[this.quality].crownSides))
    for (const tree of this.trees) this.object.add(tree)
  }
}
