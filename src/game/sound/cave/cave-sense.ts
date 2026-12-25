import { smoothstep } from 'slop3.js/animation/interpolation'
import { blocks } from '../../../blocks/catalog'
import { Block } from '../../../world/block-ids'
import { UNKNOWN, type BlockReader, type Vec3 } from '../../../world/grid'
import { isLava } from '../../../world/lava-level'
import { WATERLINE } from '../../../world/ocean'
import { FALLING_WATER, isWater, RIVER_WATER } from '../../../world/water-level'

const heard = ['water', 'fall', 'lava', 'crystal', 'ice'] as const
/** Rails mark the metro, which has walls and a roof of its own and is no cave. */
const materials = [...heard, 'rail'] as const
type Material = typeof materials[number]

/** What an explorer hears of the rock around, every value from 0 to 1. */
export interface CaveSpace extends Readonly<Record<typeof heard[number], number>> {
  /** Thickness of the rock above. */
  readonly depth: number
  /** From a crawlway to a great hall. */
  readonly size: number
  /** Inside a mountain, above the level of the sea. */
  readonly mountain: boolean
}

const RAYS = 14
const REACH = 36
const HEARING = 24
/** Seconds over which the size of a room and the memory of a sound source follow the listener. */
const ROOM_MEMORY = 1.2
const SOURCE_MEMORY = 3.5
const RAILWAY = .25
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

const crystals = new Set<number>([Block.Amethyst, Block.LeyLight, Block.Quartz, Block.QuartzPillar])
const rails = new Set<number>([Block.MetroRailX, Block.MetroRailZ, Block.MetroCeilingLight])
const ices = new Set<number>([Block.Ice, Block.LitTidePrism, Block.RimeShale])

function materialOf(block: number): Material | undefined {
  if (block === RIVER_WATER || block === FALLING_WATER) return 'fall'
  if (isWater(block)) return 'water'
  if (isLava(block)) return 'lava'
  if (crystals.has(block)) return 'crystal'
  if (ices.has(block)) return 'ice'
  return rails.has(block) ? 'rail' : undefined
}

/** Feel out a cave with a few rays at a time. Their directions never repeat, so even a narrow fall is found soon. */
export class CaveSense {
  private ray = 0
  private openness = 0
  private readonly near = Object.fromEntries(materials.map(material => [material, 0])) as Record<Material, number>
  private fresh = true

  reset() {
    this.fresh = true
    for (const material of materials) this.near[material] = 0
  }

  /** Returns nothing inside the metro. */
  survey(read: BlockReader, eye: Vec3, roof: number, elapsed: number): CaveSpace | undefined {
    const fade = Math.exp(-elapsed / SOURCE_MEMORY)
    for (const material of materials) this.near[material] *= fade
    let open = 0
    for (let i = 0; i < RAYS; i++) open += this.cast(read, eye)
    const blend = this.fresh ? 1 : 1 - Math.exp(-elapsed / ROOM_MEMORY)
    this.openness += (open / RAYS - this.openness) * blend
    this.fresh = false
    const { rail, ...near } = this.near
    if (rail > RAILWAY) return
    return { ...near, depth: Math.min(1, roof / 200), size: smoothstep(3, 15, this.openness), mountain: eye[1] > WATERLINE + 2 }
  }

  /** Follow one ray to the first solid block, listening for liquids and crystals on the way. */
  private cast(read: BlockReader, [x, y, z]: Vec3) {
    const i = this.ray++
    const dy = 1 - 2 * ((i * .6180339887 + .5) % 1), level = Math.sqrt(1 - dy * dy), angle = i * GOLDEN_ANGLE
    const dx = Math.cos(angle) * level, dz = Math.sin(angle) * level
    for (let distance = 1; distance <= REACH; distance++) {
      const block = read(Math.floor(x + dx * distance), Math.floor(y + dy * distance), Math.floor(z + dz * distance))
      const material = materialOf(block)
      if (material) this.near[material] = Math.max(this.near[material], Math.max(0, 1 - distance / HEARING) ** 1.3)
      if (block === UNKNOWN || blocks[block]?.solid) return distance
    }
    return REACH
  }
}
