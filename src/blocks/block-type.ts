import { toolTier } from '../items/tool'
import type { Tool, ToolTier } from '../items/tool'
import type { FaceTextures } from './block-surface'
import { validateBlockGeometry, type BlockGeometry, type MountModel, type RenderKind } from './block-geometry'
import type { ArchitectureForm } from './families/architecture-form'
import type { Box } from './geometry'
import type { LightEmission } from './light'
import type { Vec3 } from '../world/grid'
import { blockAudioProfiles, type BlockAudio } from './block-audio'

export type CraftStation = 'bench' | 'furnace' | 'mill' | 'market' | 'loom' | 'stamp'
export type InstrumentVoice = 'bowl' | 'pipe'
export interface BlockUseLink { readonly offset: Vec3; readonly from: number; readonly to: number }
/**
 * How a figure rests on a block: the height of the seat or mattress above the cell floor and, for furniture
 * with a back, the yaw of the sitter.
 */
export interface BlockRest { readonly kind: 'seat' | 'bed'; readonly height: number; readonly yaw?: number }

/** Rungs of a block that is no ladder itself, on the wall towards the architecture direction `side`. */
export interface BlockRungs { readonly side: number; readonly box: Box }

export type BlockProperties = Partial<Pick<BlockType,
  'drop' | 'dropCount' | 'build' | 'creative' | 'solid' | 'target' | 'occludes' | 'tier' |
  'preferredTool' | 'burnTicks' | 'light' | 'litLight' | 'tree' | 'dock' | 'falls' | 'floats' | 'skyTransmission' | 'transmitsLocalLight' |
  'creativeRemoval' | 'use' | 'useReplacement' | 'useLinks' | 'useTone' | 'toneVoice' | 'useBlockedNotice' |
  'inspection' | 'rest' | 'textures' | 'grass' | 'tilled' | 'aquatic' | 'plantingSurface' |
  'rootsOnPlanter' | 'audio' | 'rungs'>>
export type BlockOptions = BlockProperties & BlockGeometry

/** One shared definition per voxel state. Chunks and saves hold only its numeric ID. */
export class BlockType {
  readonly drop: number
  readonly dropCount?: number
  readonly build: boolean
  readonly creative: boolean
  readonly solid: boolean
  readonly target: boolean
  readonly occludes: boolean
  readonly render: RenderKind
  readonly tier: ToolTier
  readonly preferredTool?: 'axe' | 'shovel'
  readonly burnTicks?: number
  readonly light?: LightEmission
  readonly litLight?: LightEmission
  readonly aquatic?: boolean
  readonly plantingSurface?: number
  readonly rootsOnPlanter: boolean
  readonly tree?: 'trunk' | 'canopy'
  readonly dock: boolean
  readonly falls: boolean
  readonly floats: boolean
  readonly skyTransmission?: number
  readonly transmitsLocalLight?: boolean
  readonly creativeRemoval: boolean
  readonly use?: CraftStation | 'chest'
  readonly useReplacement?: number
  readonly useLinks?: readonly BlockUseLink[]
  readonly useTone?: number
  readonly toneVoice?: InstrumentVoice
  readonly useBlockedNotice?: string
  readonly inspection?: 'weather' | 'ley' | 'sundial' | 'weather-record'
  readonly rest?: BlockRest
  readonly textures?: FaceTextures
  readonly box?: Box
  readonly parts?: readonly Box[]
  readonly sprite?: Box
  readonly mountedModel?: MountModel
  readonly design?: ArchitectureForm
  readonly grass?: 'meadow' | 'dry' | 'tropical' | 'alpine'
  readonly tilled?: number
  readonly audio: BlockAudio
  readonly rungs?: BlockRungs
  readonly #options: BlockOptions

  constructor(readonly id: number, readonly name: string, readonly color: string,
    readonly hardness: number, options: BlockOptions = {}) {
    this.drop = options.drop ?? id
    this.dropCount = options.dropCount
    this.build = options.build ?? true
    this.creative = options.creative ?? this.build
    this.solid = options.solid ?? true
    this.target = options.target ?? true
    this.occludes = options.occludes ?? true
    this.render = options.render ?? 'opaque'
    this.tier = options.tier ?? 0
    this.preferredTool = options.preferredTool
    this.burnTicks = options.burnTicks
    this.light = options.light
    this.litLight = options.litLight
    this.aquatic = options.aquatic
    this.plantingSurface = options.plantingSurface
    this.rootsOnPlanter = options.rootsOnPlanter ?? options.tree === 'canopy'
    this.tree = options.tree
    this.dock = options.dock ?? false
    this.falls = options.falls ?? !this.dock
    this.floats = options.floats ?? false
    this.skyTransmission = options.skyTransmission
    this.transmitsLocalLight = options.transmitsLocalLight
    this.creativeRemoval = options.creativeRemoval ?? Number.isFinite(hardness)
    this.use = options.use
    this.useReplacement = options.useReplacement
    this.useLinks = options.useLinks
    this.useTone = options.useTone
    this.toneVoice = options.toneVoice
    this.useBlockedNotice = options.useBlockedNotice
    this.inspection = options.inspection
    this.rest = options.rest
    this.textures = options.textures
    this.box = options.box
    this.parts = options.parts
    this.sprite = options.sprite
    this.mountedModel = options.mountedModel
    this.design = options.design
    this.grass = options.grass
    this.tilled = options.tilled
    this.rungs = options.rungs
    this.audio = options.audio ?? blockAudioProfiles[this.defaultAudioMaterial()]
    validateBlockGeometry(this)
    this.#options = { ...options }
  }

  get stateCount(): number { return 1 }

  placementState(_facing: number): number { return this.id }

  private defaultAudioMaterial() {
    if (this.render === 'water') return 'water'
    if (this.grass || this.tree === 'canopy' || this.render === 'foliage') return 'grass'
    if (this.preferredTool === 'shovel') return 'earth'
    if (this.preferredTool === 'axe' || this.burnTicks !== undefined) return 'wood'
    return 'stone'
  }

  /** Secondary states drop the canonical item and stay out of the material catalog. */
  stateAt(offset: number): BlockType {
    return offset === 0 ? this : this.secondaryState(offset)
  }

  protected optionsWith(properties: BlockProperties, geometry?: BlockGeometry): BlockOptions {
    if (!geometry) return { ...this.#options, ...properties }
    const { render, box, parts, sprite, mountedModel, design, ...shared } = this.#options
    return { ...shared, ...properties, ...geometry }
  }

  protected secondaryState(offset: number, overrides: BlockProperties = {}, geometry?: BlockGeometry): BlockType {
    return new BlockType(this.id + offset, this.name, this.color, this.hardness,
      this.optionsWith({ drop: this.drop, build: false, creative: false, ...overrides }, geometry))
  }

  acceptsTool(tool?: Tool) { return toolTier(tool) >= this.tier }

  miningSeconds(tool?: Tool) {
    if (!this.acceptsTool(tool)) return Infinity
    if (tool && tool.kind === this.preferredTool) return this.hardness / (tool.speed ?? 2.75)
    if (this.tier && tool?.kind === 'pick') return this.hardness / (tool.speed ?? (tool.tier === 2 ? 1.85 : 1))
    return this.hardness
  }

  get station(): CraftStation | undefined {
    return this.use === 'chest' ? undefined : this.use
  }
}
