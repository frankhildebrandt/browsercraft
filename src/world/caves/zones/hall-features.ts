import type { VoxelPrefab } from 'slop3.js/voxel/brush'
import { Block } from '../../block-ids'
import type { Vec3 } from '../../grid'
import type { CaveHub } from '../cave-hub'
import type { Draw } from '../cave-walk'
import { CaveFall } from './cave-fall'
import { centerpiece, stoneArch, type Hall } from './centerpieces'

const ARCHES = .6
const LAKE_FALLS = .7
const DRY_FALLS: Record<CaveHub['depth'], number> = { mountain: .55, upper: .3, deep: 0 }

export interface Lake { readonly middle: Vec3; readonly radius: number }

type Feature = VoxelPrefab & Readonly<Record<'minX' | 'maxX' | 'minZ' | 'maxZ', number>>

/** Everything that makes a main cavern worth the way: its centrepiece, a fall and an arch across the lake. */
export function hallFeatures({ zone, liquid, depth }: CaveHub, hall: Hall, lake: Lake | undefined, draw: Draw): Feature[] {
  if (!zone) return []
  const features: Feature[] = [...centerpiece(zone, hall, draw)]
  if (lake && draw() < ARCHES) features.push(...stoneArch(hall, lake.middle, draw))
  const fall = lake && liquid ? lakeFall(hall, lake, liquid.level, liquid.block === Block.Lava, draw)
    : dryFall(hall, zone === 'garden' ? 1 : zone === 'ember' ? 0 : DRY_FALLS[depth], draw)
  return fall ? [...features, fall] : features
}

const ceiling = ({ center, height }: Hall) => Math.ceil(center[1] + height) + 2

/** Let the lake be fed from the ceiling above its deepest part. */
function lakeFall(hall: Hall, { middle: [x, , z], radius }: Lake, level: number, lava: boolean, draw: Draw) {
  if (draw() > LAKE_FALLS) return
  const angle = draw() * Math.PI * 2, offset = radius * .3
  return new CaveFall({
    foot: [Math.round(x + Math.cos(angle) * offset), level + 1, Math.round(z + Math.sin(angle) * offset)],
    top: ceiling(hall), lava, pool: false,
  })
}

/** Drop a stream into a pool of its own on dry ground. */
function dryFall(hall: Hall, chance: number, draw: Draw) {
  if (draw() > chance) return
  const { center: [x, , z], floor, radius } = hall
  const angle = draw() * Math.PI * 2, distance = radius * .48
  return new CaveFall({
    foot: [Math.round(x + Math.cos(angle) * distance), floor, Math.round(z + Math.sin(angle) * distance)],
    top: ceiling(hall), lava: false, pool: true,
  })
}
