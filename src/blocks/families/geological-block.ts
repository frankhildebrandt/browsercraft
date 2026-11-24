import { Block } from '../../world/block-ids'
import type { BlockOptions } from '../block-type'
import { BlockType } from '../block-type'
import { blockAudioProfiles } from '../block-audio'

type Finish = 'rock' | 'sand' | 'soil' | 'lava' | 'ore' | 'gem' | 'wood' | 'leaves'
type Gem = readonly [id: number, name: string]
type GeologyOptions = BlockOptions & { hardness?: number; gem?: Gem }

const profiles = {
  lava: { hardness: Infinity, solid: false, falls: false, creativeRemoval: true, drop: Block.Air },
  wood: { hardness: .68, preferredTool: 'axe', burnTicks: 26, tree: 'trunk' },
  leaves: { hardness: .24, render: 'foliage', occludes: false, burnTicks: 12, tree: 'canopy' },
  ore: { hardness: 1.2, tier: 1 },
  gem: { hardness: 1.35, tier: 2 },
  soil: { hardness: .34, preferredTool: 'shovel' },
  sand: { hardness: .32, preferredTool: 'shovel', audio: blockAudioProfiles.sand },
  rock: { hardness: 1.08, tier: 1 },
} as const satisfies Record<Finish, GeologyOptions>

export class GeologicalBlock extends BlockType {
  readonly gem?: Gem

  constructor(id: number, name: string, color: string, readonly finish: Finish, options: GeologyOptions = {}) {
    const profile = profiles[finish]
    super(id, name, color, options.hardness ?? profile.hardness, {
      ...profile, ...options, ...(options.gem && { drop: options.gem[0] }),
    })
    this.gem = options.gem
  }
}
