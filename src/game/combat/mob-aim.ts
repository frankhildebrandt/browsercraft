import type { BlockReader, Vec3 } from '../../world/grid'
import { mobBody, mobSizes, species } from './bestiary'
import type { MobSpecies } from './bestiary'
import { TARGET_RANGE } from './combat-wire'
import { mobAlive } from './mob-roster'
import type { MobFigure } from './mob-roster'
import { sightClear } from './sight'

/** Small bodies are a little easier to hit than they are wide. */
const MIN_RADIUS = .38
const AIM_SLACK = .12
/** Blocks within which the target key looks for mobs, and the cone ahead of the player it prefers. */
const CYCLE_RANGE = 40
const CYCLE_CONE = Math.cos(1.05)
/** Blocks within which the target key also takes a mob behind the player when none is ahead. */
const NEAR_RANGE = 16

/** The upright cylinder a mob can be aimed at: its body, lifted with it when it hovers. */
export function mobHull({ kind, position: [x, y, z] }: Pick<MobFigure, 'kind' | 'position'>) {
  const { radius, height } = mobBody(kind)
  const { look, size }: MobSpecies = species(kind)
  return { x, z, low: y, high: y + height + mobHover(look.hover, size), radius }
}

/** Blocks a body of `size` floats above the ground: big bodies hover higher, but not in proportion. */
export const mobHover = (hover: number | undefined, size: MobSpecies['size']) => (hover ?? 0) * Math.min(1.6, mobSizes[size].scale)

/** The middle of a mob's body, where shots and spells arrive. */
export function mobCenter(figure: Pick<MobFigure, 'kind' | 'position'>): Vec3 {
  const { x, z, low, high } = mobHull(figure)
  return [x, low + (high - low) * .55, z]
}

/** Distance along the unit ray from `eye` in `direction` at which it enters the body of `figure`. */
export function mobEntry(eye: Vec3, direction: Vec3, figure: Pick<MobFigure, 'kind' | 'position'>): number | undefined {
  const hull = mobHull(figure)
  const radius = Math.max(MIN_RADIUS, hull.radius) + AIM_SLACK
  const ox = eye[0] - hull.x, oz = eye[2] - hull.z
  const [dx, dy, dz] = direction
  let near = 0, far = Infinity
  const a = dx * dx + dz * dz, c = ox * ox + oz * oz - radius * radius
  if (a < 1e-9) {
    if (c > 0) return
  } else {
    const b = ox * dx + oz * dz
    const root = b * b - a * c
    if (root < 0) return
    const width = Math.sqrt(root)
    near = Math.max(near, (-b - width) / a)
    far = Math.min(far, (-b + width) / a)
  }
  if (Math.abs(dy) < 1e-9) {
    if (eye[1] < hull.low || eye[1] > hull.high) return
  } else {
    const first = (hull.low - eye[1]) / dy, second = (hull.high - eye[1]) / dy
    near = Math.max(near, Math.min(first, second))
    far = Math.min(far, Math.max(first, second))
  }
  return far >= near ? near : undefined
}

/**
 * The id of the nearest living mob under the look ray: within `reach`, before the aimed block at `blockDistance`, and
 * with nothing solid between it and the eye when the island can be read.
 */
export function aimMob(eye: Vec3, direction: Vec3, figures: readonly MobFigure[], blockDistance: number, read?: BlockReader,
  reach = TARGET_RANGE): number | undefined {
  const hits: { id: number; distance: number }[] = []
  for (const figure of figures) {
    if (!mobAlive(figure)) continue
    const distance = mobEntry(eye, direction, figure)
    if (distance !== undefined && distance <= Math.min(reach, blockDistance)) hits.push({ id: figure.id, distance })
  }
  hits.sort((a, b) => a.distance - b.distance)
  for (const { id, distance } of hits) {
    const at: Vec3 = [eye[0] + direction[0] * distance, eye[1] + direction[1] * distance, eye[2] + direction[2] * distance]
    if (!read || sightClear(read, eye, at)) return id
  }
}

/**
 * The mob the target key selects after `current`: living mobs ahead of the player from near to far, those that mind
 * their own business last. With nothing ahead it takes the nearest mob close by, whatever the direction.
 */
export function nextTarget(position: Vec3, yaw: number, figures: readonly MobFigure[], current: number | null,
  visible: (figure: MobFigure) => boolean = () => true): number | undefined {
  const ahead: { figure: MobFigure; distance: number }[] = [], around: typeof ahead = []
  for (const figure of figures) {
    if (!mobAlive(figure)) continue
    const east = figure.position[0] - position[0], south = figure.position[2] - position[2]
    const distance = Math.hypot(east, south)
    if (distance > CYCLE_RANGE || Math.abs(figure.position[1] - position[1]) > CYCLE_RANGE / 2 || !visible(figure)) continue
    const facing = distance < .5 ? 1 : (-Math.sin(yaw) * east - Math.cos(yaw) * south) / distance
    if (facing >= CYCLE_CONE) ahead.push({ figure, distance })
    else if (distance <= NEAR_RANGE) around.push({ figure, distance })
  }
  const candidates = ahead.length ? ahead : around
  const shy = ({ kind }: MobFigure) => Number(species(kind).behaviour.temper === 'passive')
  candidates.sort((a, b) => shy(a.figure) - shy(b.figure) || a.distance - b.distance || a.figure.id - b.figure.id)
  if (!candidates.length) return
  const index = candidates.findIndex(({ figure }) => figure.id === current)
  return candidates[(index + 1) % candidates.length].figure.id
}
