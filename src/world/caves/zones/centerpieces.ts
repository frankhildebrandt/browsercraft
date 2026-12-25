import { Block } from '../../block-ids'
import type { Vec3 } from '../../grid'
import type { Draw } from '../cave-walk'
import type { CaveZone } from './cave-zone'
import { RockSegment, type SegmentShape } from './rock-segment'

/** The open middle of a cavern that a centrepiece is placed in. */
export interface Hall {
  readonly center: Vec3
  readonly floor: number
  readonly radius: number
  readonly height: number
}

type Compose = (hall: Hall, draw: Draw) => SegmentShape[]

const ROOT = 5

/** Points around the middle of a hall. The middle itself stays free for the passages that start there. */
function around({ center: [x, , z], floor, radius }: Hall, draw: Draw, count: number, near = .5, far = .86): Vec3[] {
  const first = draw() * Math.PI * 2
  return Array.from({ length: count }, (_, i) => {
    const angle = first + (i + draw() * .5) / count * Math.PI * 2
    const distance = radius * (near + draw() * (far - near))
    return [x + Math.cos(angle) * distance, floor, z + Math.sin(angle) * distance]
  })
}

/** Clusters of leaning shafts with a glowing or clear point. */
const shafts = (count: number, block: number, tip: number): Compose => (hall, draw) => around(hall, draw, count).flatMap(([x, y, z]) => {
  const size = hall.height * (.42 + draw() * .3)
  return Array.from({ length: 3 + Math.floor(draw() * 2) }, (_, i): SegmentShape => {
    const length = i ? size * (.4 + draw() * .35) : size, angle = draw() * Math.PI * 2, lean = length * (i ? .3 + draw() * .3 : .16)
    return {
      from: [x, y - 2, z], to: [x + Math.cos(angle) * lean, y + length, z + Math.sin(angle) * lean],
      radii: [i ? 1.2 : 1.7, .9], block, tip,
    }
  })
})

/** Mushrooms taller than a house, each with a glowing crown. */
const mushrooms: Compose = (hall, draw) => around(hall, draw, 5, .46).flatMap(([x, y, z]): SegmentShape[] => {
  const height = 5 + (hall.height - 4) * (.2 + draw() * .45), width = 2.4 + height * .17
  const top: Vec3 = [x + draw() * 2 - 1, y + height, z + draw() * 2 - 1]
  return [
    { from: [x, y - ROOT, z], to: top, radii: [1.35, .9], block: Block.MoonIvory },
    { from: top, to: [top[0], top[1] + 2.4, top[2]], radii: [width, width * .4], flat: true, block: Block.RoseMarble, tip: Block.SporeLantern },
  ]
})

/** Columns that join the floor and the ceiling and are thinnest in the middle. */
const pillars: Compose = (hall, draw) => around(hall, draw, 5, .52).flatMap(([x, y, z]): SegmentShape[] => {
  const waist: Vec3 = [x, y + hall.height * (.4 + draw() * .2), z], width = 1.3 + draw()
  return [
    { from: [x, y - ROOT, z], to: waist, radii: [width + .5, width * .5], block: Block.Limestone },
    { from: [x, y + hall.height + ROOT, z], to: waist, radii: [width + .9, width * .5], block: Block.Travertine },
  ]
})

/** Moss-grown rock needles between the pools of an underground garden. */
const needles: Compose = (hall, draw) => around(hall, draw, 6).map(([x, y, z]): SegmentShape => ({
  from: [x, y - ROOT, z], to: [x + draw() * 2 - 1, y + hall.height * (.3 + draw() * .4), z + draw() * 2 - 1],
  radii: [2.4 + draw(), .5], block: Block.MossCobble, tip: Block.Moss,
}))

/** Steps of six-sided basalt columns that rise towards the walls. */
const causeway: Compose = (hall, draw) => around(hall, draw, 3, .62).flatMap(([x, y, z]) => {
  const columns: SegmentShape[] = []
  for (let row = -3; row <= 3; row++) for (let i = -3; i <= 3; i++) {
    const dx = i * 1.9 + (row % 2) * .95, dz = row * 1.7, distance = Math.hypot(dx, dz)
    if (distance > 5.6) continue
    const rise = 1 + (5.6 - distance) * (.7 + draw() * .5)
    columns.push({ from: [x + dx, y - ROOT, z + dz], to: [x + dx, y + rise, z + dz], radii: [.95, .95], block: Block.BasaltColumn })
  }
  return columns
})

/** The ribs of a giant animal span a path, its skull lies in front of them. */
const skeleton: Compose = (hall, draw) => {
  const { center: [cx, , cz], floor } = hall
  const heading = draw() * Math.PI * 2, ax = Math.cos(heading), az = Math.sin(heading)
  const scale = Math.min(1.25, hall.height / 11)
  const place = (along: number, side: number, up: number): Vec3 =>
    [cx + ax * along - az * side, floor + up * scale, cz + az * along + ax * side]
  const half = hall.radius * .56
  const bones: SegmentShape[] = [
    { from: place(-half, 0, 6.6), to: place(half, 0, 7.2), radii: [.8, 1], block: Block.MoonIvory },
    { from: place(-half, 0, 6.6), to: place(-half - 5, 0, 0), radii: [.8, .4], block: Block.MoonIvory },
    { from: place(half, 0, 7.2), to: place(half + 3, 0, 4), radii: [1, 1.2], block: Block.MoonIvory },
    { from: place(half + 3, 0, 1.5), to: place(half + 7, 0, .8), radii: [2.7, 1.3], block: Block.MoonIvory },
  ]
  for (let along = -half + 1; along < half; along += 3) {
    const width = 4.6 * Math.sqrt(1 - (along / half * .8) ** 2)
    for (const side of [-1, 1]) {
      const path = [place(along, side * width, -1.5), place(along, side * width * 1.1, 2.6), place(along, side * width * .72, 5.6), place(along, 0, 6.9)]
      for (let i = 1; i < path.length; i++) bones.push({ from: path[i - 1], to: path[i], radii: [.62, .62], block: Block.MoonIvory })
    }
  }
  return bones
}

const compose: Record<CaveZone, Compose> = {
  dripstone: pillars, garden: needles, fungus: mushrooms, ember: causeway, fossil: skeleton,
  crystal: shafts(4, Block.Amethyst, Block.LeyLight), frost: shafts(4, Block.Ice, Block.LitTidePrism),
}

export const centerpiece = (zone: CaveZone, hall: Hall, draw: Draw) => compose[zone](hall, draw).map(shape => new RockSegment(shape))

/** A natural arch across the lake of a cavern. */
export function stoneArch({ center: [x, , z], floor, radius }: Hall, lake: Vec3, draw: Draw) {
  const heading = Math.atan2(lake[2] - z, lake[0] - x) + Math.PI / 2, reach = radius + 6
  const middle: Vec3 = [(x + lake[0]) / 2, floor + 4 + draw() * 2, (z + lake[2]) / 2]
  const at = (t: number): Vec3 => [middle[0] + Math.cos(heading) * reach * t, middle[1] - t * t * 5, middle[2] + Math.sin(heading) * reach * t]
  return Array.from({ length: 10 }, (_, i) => new RockSegment({ from: at(i / 5 - 1), to: at((i + 1) / 5 - 1), radii: [1.7, 1.7], block: Block.Stone }))
}
