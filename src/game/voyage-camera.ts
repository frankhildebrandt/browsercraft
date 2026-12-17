import { pickLandmark } from 'slop3.js/camera/landmark'
import { gazeAt as look } from 'slop3.js/camera/tracking'
import type { Terrain } from '../world/terrain'
import type { Vec3 } from '../world/grid'
import { WATERLINE } from '../world/ocean'
import { mix, smooth } from 'slop3.js/animation/interpolation'

export { mixAngle } from 'slop3.js/camera/tracking'
export const mixPoint = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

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
  const best = pickLandmark({ minX, maxX, minZ, maxZ, stepX, stepZ, hint: [0, Math.floor(dock[2] - 32)] },
    (x, z) => terrain.surface(x, z),
    (x, height, z) => height <= WATERLINE ? -Infinity : height - (Math.abs(x - dock[0]) + Math.abs(z - dock[2]) * .4) * .13)
  return best ? [best[0] + .5, best[1] + 1, best[2] + .5] : [0, WATERLINE + 6, dock[2] - 32]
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
