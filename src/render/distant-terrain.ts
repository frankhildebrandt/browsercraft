import {
  DataTexture, DoubleSide, Group, LinearFilter, MeshLambertMaterial, RedFormat, Vector2,
} from 'three'
import type { InstancedMesh, Mesh, Texture } from 'three'
import { SIZE, chunkOf } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { TREE_LOD_ROOT_DEPTH } from '../world/forest-overview'
import type { ForestBatch } from '../world/forest-overview'
import type { LodQuality } from '../world/lod-quality'
import { lodProfiles } from '../world/lod-quality'
import type { IslandOverview, TerrainOverview } from '../world/terrain-overview'
import type { OverviewReply, OverviewRequest } from '../world/terrain-overview.worker'
import type { World } from '../world/world'
import type { AlpineRockPalette } from './alpine-rock-palette'
import { terrainGrainGlsl } from 'slop3.js/webgl/terrain-blend'
import { detailRangeShader } from './detail-range'
import type { DetailRange } from './detail-range'
import { DistantForest } from './distant-trees'
import { distantLand } from './distant-land'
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
  private pendingSurvey?: Pick<OverviewReply, 'survey' | 'surveyMs'>
  private surveyFallback = false
  surveyTime = 0
  seamTime = 0
  private pendingTerrain?: TerrainOverview
  private pendingForest?: { batches: ForestBatch[]; next: number; builder: DistantForest }
  private terrain?: Group
  private refreshVisibility = false
  private depth?: DataTexture
  readonly coastUvScale = { value: new Vector2(1, 1) }

  constructor(private readonly rock: AlpineRockPalette, atlas: Texture, voyageVisibility: { value: number },
    private readonly detail: DetailRange, snow: GroundSnow, fog: TerrainFog, private readonly buildOverview?: BuildOverview) {
    this.ground = new LodGround(this.coverage, rock.forBiome(), detail)
    this.transition = new TerrainTransitionView(rock, atlas, voyageVisibility, detail, this.coverage, snow, fog,
      this.ground.rayShadows, !buildOverview)
    const constructionMaterial = new MeshLambertMaterial({
      vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    })
    this.constructions = new DistantConstructions(rock, constructionMaterial, detail, this.coverage)
    this.object.add(this.constructions.object, this.transition.object)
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
          ${tree ? `${terrainGrainGlsl}\nvarying vec3 treePosition; uniform sampler2D treeLodEdge;` : ''}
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
            if (visibility < 1.0 && s3TerrainGrain(gl_FragCoord.xy) >= visibility) discard;
          ` : ''}
        `)
      }
      fadeVoyageLand(material, voyageVisibility)
    }
    this.ground.apply(this.material, false)
    snow.apply(this.material, 'overview')
    distantBlockTextures(constructionMaterial, atlas, this.textured, rock)
    snow.apply(constructionMaterial, 'construction')
    for (const material of [this.material, this.treeMaterial, constructionMaterial]) {
      fog.apply(material)
      this.ground.rayShadows.apply(material, material === this.material ? 'terrain' : 'structure')
    }
  }

  get ready() { return this.terrain !== undefined }
  get preparing() { return !this.ready && Boolean(this.worker || this.pendingSurvey || this.pendingTerrain) }
  get coastDepth() { return this.depth ?? null }
  get projection() { return this.coverage.projection }
  get columnMask() { return this.coverage.mask.value }
  get waterMask() { return this.coverage.water.value }
  get transitionMask() { return this.transition.uniforms.transitionCoverage.value }
  get detailEye() { return this.detail.uniforms.detailEye.value }
  get showBlockTextures() { return this.textured.value }
  get rockPalette() { return this.rock.uniforms }

  setSource(world?: World) {
    this.surveyTime = 0
    this.pendingSurvey = undefined
    this.surveyFallback = false
    if (!this.buildOverview) world?.expectSurvey()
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
    if (this.terrain) {
      this.object.remove(this.terrain)
      for (const mesh of this.terrain.children as Mesh[]) mesh.geometry.dispose()
      this.terrain = undefined
    }
    this.depth?.dispose()
    this.depth = undefined
    this.ground.setAppearance()
    this.transition.setSource()
  }

  private clearTrees() {
    const models = new Set(this.trees.map(tree => tree.geometry))
    for (const tree of this.trees) {
      this.object.remove(tree)
      tree.dispose()
    }
    for (const model of models) model.dispose()
    this.trees = []
  }

  private requestOverview() {
    this.worker?.terminate()
    this.worker = undefined
    this.pendingTerrain = undefined
    this.pendingForest = undefined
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
        if (data.terrain) this.pendingTerrain = data.terrain
        if (data.survey) this.pendingSurvey = { survey: data.survey, surveyMs: data.surveyMs }
        if (data.forest) this.pendingForest = { batches: data.forest, next: 0,
          builder: new DistantForest(palette, this.treeMaterial, lodProfiles[quality].crownSides) }
      }
      worker.onerror = worker.onmessageerror = () => {
        if (complete() && world.needsSurvey && !this.pendingSurvey) this.surveyFallback = true
      }
      const { width, depth, shape, worldBiome: biome, version: generator } = world.terrain
      worker.postMessage({ seed: world.seed, width, depth, shape, biome, generator, palette, quality,
        boot: !this.ready, survey: world.needsSurvey && !this.pendingSurvey } satisfies OverviewRequest)
    } catch {
      this.worker?.terminate()
      this.worker = undefined
      if (world.needsSurvey && !this.pendingSurvey) this.surveyFallback = true
    }
  }

  /** Install overview geometry and foliage in separate draw intervals. */
  prepareFrame() {
    if (this.surveyFallback) {
      this.surveyFallback = false
      this.world?.cancelSurvey()
      this.constructions.reload()
      return 'Inselplan ohne Worker'
    }
    if (this.pendingSurvey?.survey) {
      const { survey, surveyMs } = this.pendingSurvey
      this.pendingSurvey = undefined
      this.surveyTime = surveyMs ?? 0
      this.world?.installSurvey(survey)
      this.constructions.reload()
      return 'Inselplan'
    }
    if (this.pendingTerrain) {
      const data = this.pendingTerrain
      this.pendingTerrain = undefined
      this.install(data)
      return 'Gelände'
    }
    const forest = this.pendingForest
    if (!forest) return
    if (!forest.next) this.clearTrees()
    const deadline = performance.now() + 3
    const end = Math.min(forest.next + 4, forest.batches.length)
    while (forest.next < end) {
      this.addTree(forest.builder.create(forest.batches[forest.next++]))
      if (performance.now() >= deadline) break
    }
    if (forest.next === forest.batches.length) this.pendingForest = undefined
    return 'Bäume'
  }

  update(now: number, eye: Vec3, visible: boolean, rangeChanged: boolean) {
    const coverageChanged = this.coverage.update()
    if (this.refreshVisibility || rangeChanged || coverageChanged) this.updateLandVisibility()
    const started = performance.now()
    this.transition.update(visible)
    this.seamTime = performance.now() - started
    this.ground.setActive(visible)
    this.constructions.update(now, eye, rangeChanged || coverageChanged)
  }

  private updateLandVisibility() {
    this.refreshVisibility = false
    for (const mesh of this.terrain?.children as Mesh[] ?? []) {
      const bounds = mesh.geometry.boundingBox!
      if (!this.detail.containsOverviewInterior(bounds)) {
        mesh.visible = true
        continue
      }
      const x = chunkOf(bounds.min.x), z = chunkOf(bounds.min.z)
      mesh.visible = !this.coverage.covers(x, z, chunkOf(bounds.max.x) - x + 1, chunkOf(bounds.max.z) - z + 1)
    }
  }

  /** A detailed chunk masks its generated backdrop even when players have removed the terrain. */
  setColumn(x: number, z: number, drawn: boolean, openSea = false) {
    const changed = this.coverage.setColumn(x, z, drawn, openSea)
    if (changed) this.transition.coverageChanged(x, z)
    else if (drawn && this.coverage.isBorder(x, z)) this.transition.invalidate(x, z)
  }

  private install(data: TerrainOverview, forest?: ForestBatch[]) {
    this.clearOverview()
    this.terrain = distantLand(data, this.material)
    this.refreshVisibility = true
    this.object.add(this.terrain)
    if (forest) this.installTrees(forest)
    this.depth = new DataTexture(data.depth, data.side, data.rows, RedFormat)
    this.depth.minFilter = this.depth.magFilter = LinearFilter
    this.depth.needsUpdate = true
    const { islandSize } = this.coverage.projection
    this.coastUvScale.value.set(islandSize.value.x / ((data.side - 1) * data.edges.step),
      islandSize.value.y / ((data.rows - 1) * data.edges.step))
    this.ground.setAppearance(data.appearance)
    this.ground.rayShadows.setPeak(data.regions.reduce((peak, region) => Math.max(peak, region.maxY), 0))
    this.transition.setSource(this.world, data)
  }

  private installTrees(forest: ForestBatch[]) {
    this.clearTrees()
    const builder = new DistantForest(this.rock.forBiome(), this.treeMaterial, lodProfiles[this.quality].crownSides)
    for (const batch of forest) this.addTree(builder.create(batch))
  }

  private addTree(tree: InstancedMesh) {
    this.trees.push(tree)
    this.object.add(tree)
  }
}
