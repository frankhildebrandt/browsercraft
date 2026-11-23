import { toolTier } from '../items/tool'
import type { Tool, ToolTier } from '../items/tool'
import type { FaceTextures } from './block-surface'

export type CraftStation = 'bench' | 'furnace'
type RenderKind = 'empty' | 'opaque' | 'foliage' | 'water' | 'campfire' | 'torch' | 'forage' | 'furniture' | 'architecture'

export type BlockOptions = Partial<Pick<BlockType,
  'drop' | 'dropCount' | 'build' | 'creative' | 'solid' | 'target' | 'occludes' | 'render' | 'tier' |
  'preferredTool' | 'burnTicks' | 'glows' | 'tree' | 'dock' | 'falls' | 'creativeRemoval' | 'use' | 'textures' | 'grass' | 'tilled'>>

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
  readonly glows?: boolean
  readonly tree?: 'trunk' | 'canopy'
  readonly dock: boolean
  readonly falls: boolean
  readonly creativeRemoval: boolean
  readonly use?: CraftStation | 'chest'
  readonly textures?: FaceTextures
  readonly grass?: 'meadow' | 'dry' | 'tropical' | 'alpine'
  readonly tilled?: number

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
    this.glows = options.glows
    this.tree = options.tree
    this.dock = options.dock ?? false
    this.falls = options.falls ?? !this.dock
    this.creativeRemoval = options.creativeRemoval ?? Number.isFinite(hardness)
    this.use = options.use
    this.textures = options.textures
    this.grass = options.grass
    this.tilled = options.tilled
  }

  get stateCount(): number { return 1 }

  /** Secondary states drop the canonical item and stay out of the material catalog. */
  stateAt(offset: number): BlockType {
    return offset === 0 ? this : this.secondaryState(offset)
  }

  protected secondaryState(offset: number, overrides: BlockOptions = {}): BlockType {
    return new BlockType(this.id + offset, this.name, this.color, this.hardness,
      { ...this, build: false, creative: false, ...overrides })
  }

  acceptsTool(tool?: Tool) { return toolTier(tool) >= this.tier }

  miningSeconds(tool?: Tool) {
    if (!this.acceptsTool(tool)) return Infinity
    if (tool && tool.kind === this.preferredTool) return this.hardness / (tool.speed ?? 2.75)
    if (this.tier && tool?.kind === 'pick') return this.hardness / (tool.speed ?? (tool.tier === 2 ? 1.85 : 1))
    return this.hardness
  }

  get station(): CraftStation | undefined {
    return this.use === 'bench' || this.use === 'furnace' ? this.use : undefined
  }
}
