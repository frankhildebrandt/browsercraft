import type { Terrain } from '../world/terrain'
import type { Vec3 } from '../world/grid'
import { WATERLINE } from '../world/ocean'

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}
export const mixAngle = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t
export const mixPoint = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

function look(eye: Vec3, target: Vec3) {
  const x = target[0] - eye[0], z = target[2] - eye[2]
  return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(target[1] - eye[1], Math.hypot(x, z)) }
}

export function bowShot([x, y, z]: Vec3, side: number, departure: number, search: number, time: number) {
  const angle = side * mix(.21, 2.19, departure) + Math.sin(time * 1.8) * search * .86
  const radius = mix(9.2, 10.6, search)
  const eye: Vec3 = [x + Math.sin(angle) * radius, y + mix(3.7, 5.2, departure) + search * 2.7, z - Math.cos(angle) * radius]
  const target: Vec3 = [x + Math.sin(time * 1.62 + .4) * search * 19,
    y + mix(1.25, 3.25, departure) + search * 1.8, z + mix(6, -16, departure) + search * 24]
  return { eye, ...look(eye, target) }
}

/** Find a readable skyline target without loading or meshing any extra chunks. */
export function islandFocus(terrain: Terrain, dock: Vec3): Vec3 {
  const { width, depth, minX, maxX, minZ, maxZ } = terrain
  const stepX = Math.max(8, Math.floor(width / 22)), stepZ = Math.max(8, Math.floor(depth / 22))
  let best: Vec3 = [0, WATERLINE + 6, dock[2] - 32]
  let score = -Infinity
  const probe = (x: number, z: number) => {
    const height = terrain.surface(x, z)
    if (height <= WATERLINE) return
    const candidate = height - (Math.abs(x - dock[0]) + Math.abs(z - dock[2]) * .4) * .13
    if (candidate <= score) return
    best = [x + .5, height + 1, z + .5]
    score = candidate
  }
  for (let z = minZ; z <= maxZ; z += stepZ) {
    for (let x = minX; x <= maxX; x += stepX) probe(x, z)
  }
  const [x, , z] = best.map(Math.floor)
  for (let dz = -stepZ; dz <= stepZ; dz += Math.max(1, Math.floor(stepZ / 5))) {
    for (let dx = -stepX; dx <= stepX; dx += Math.max(1, Math.floor(stepX / 5))) {
      if (x + dx >= minX && x + dx <= maxX && z + dz >= minZ && z + dz <= maxZ) probe(x + dx, z + dz)
    }
  }
  return best
}

export function approachLook(eye: Vec3, summit: Vec3) {
  const top = look(eye, summit)
  const water = look(eye, [summit[0], WATERLINE, summit[2]])
  return { yaw: top.yaw, pitch: mix(water.pitch, top.pitch, .54) }
}

/** Follow the skyline on approach and shift the view down the pier before docking. */
export function arrivalLook(eye: Vec3, mooring: Vec3, summit: Vec3, progress: number) {
  const harbor = smooth((progress - .45) / .47)
  const pier: Vec3 = [mooring[0], mooring[1] + 1.4, mooring[2] - 22]
  const { yaw, pitch } = look(eye, mixPoint(summit, pier, harbor))
  return { yaw: Math.max(-.72, Math.min(.72, yaw)), pitch: Math.min(.49, pitch) }
}
