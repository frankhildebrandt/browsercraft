import { SIZE, chunkOf } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { hashAt, seedHash } from '../world/noise'
import { WATERLINE } from '../world/ocean'
import type { Terrain } from '../world/terrain'
import { CROWN_RADIUS } from '../world/tree-crowns'

const SHOTS = ['inland', 'shore', 'sea'] as const
type Shot = typeof SHOTS[number]
export interface PreviewView {
  eye: Vec3
  yaw: number
  pitch: number
  shot: Shot
}

const centerOfChunk = (coordinate: number) => (chunkOf(coordinate) + .5) * SIZE
const PITCH = -.21

/** Choose a seeded inland, coastal or offshore view while keeping land in the frame. */
export function homePreview(terrain: Terrain, seed: string): PreviewView {
  const hash = seedHash(seed)
  const start = hashAt(0, 749, 0, hash) * Math.PI * 2
  const shot = SHOTS[Math.floor(hashAt(0, 748, 0, hash) * SHOTS.length)]
  const view = findView(terrain, shot, start, hash) ?? findView(terrain, 'inland', start, hash)
  return view ?? { eye: [8, Math.max(WATERLINE, terrain.surface(8, 8)) + 12, 8], yaw: start, pitch: PITCH, shot: 'inland' }
}

function findView(terrain: Terrain, shot: Shot, start: number, seed: number): PreviewView | undefined {
  let view: PreviewView | undefined
  let best = -Infinity
  const offshore = shot === 'sea'
  const radii = shot === 'inland' ? [0, 36, 68, 104, 132] : [32, 56, 80, 104, 128, 152, 176, 200, 224]
  for (const radius of radii) {
    for (let i = 0; i < (radius === 0 ? 1 : 16); i++) {
      const direction = start + i * Math.PI / 8
      const x = centerOfChunk(radius * Math.sin(direction)), z = centerOfChunk(radius * Math.cos(direction))
      const ground = terrain.surface(x, z)
      if (offshore ? ground >= WATERLINE : ground <= WATERLINE + 1) continue
      const eye: Vec3 = [x, offshore ? WATERLINE + 5 : ground + 11, z]
      let clear = true
      terrain.visitTrees(x - CROWN_RADIUS, z - CROWN_RADIUS, x + CROWN_RADIUS, z + CROWN_RADIUS,
        tree => { if (tree.y + tree.height + CROWN_RADIUS >= eye[1]) clear = false })
      if (!clear) continue
      const offsets = shot === 'shore' ? [0, -1.05, 1.05, -2.1, 2.1] : [0, -1.05, 1.05]
      for (const offset of offsets) {
        const yaw = direction + offset
        const composition = shot === 'inland' ? inlandScore(terrain, eye, yaw) : coastScore(terrain, eye, yaw)
        const score = composition + hashAt(x, i, z, seed) * 2
        if (score <= best) continue
        best = score
        view = { eye, yaw, pitch: PITCH, shot }
      }
    }
  }
  return view
}

function inlandScore(terrain: Terrain, [x, y, z]: Vec3, yaw: number) {
  const east = Math.sin(yaw), south = Math.cos(yaw)
  let score = 0
  for (const distance of [7, 14, 23, 31]) {
    for (const across of [-.75, -.38, 0, .38, .75]) {
      const ground = terrain.surface(Math.floor(x + distance * (-east + south * across)),
        Math.floor(z + distance * (-south - east * across)))
      const slope = (ground - y) / distance
      score += ground <= WATERLINE ? -4 : 3 - Math.abs(slope - PITCH) * 4
    }
  }
  return score
}

/** Approximate what the camera sees so terrain in front cannot hide an entire bay. */
function coastScore(terrain: Terrain, [x, y, z]: Vec3, yaw: number) {
  const east = Math.sin(yaw), south = Math.cos(yaw)
  const up = Math.sin(PITCH), forward = Math.cos(PITCH)
  let land = 0, water = 0
  for (const row of [-.48, -.31, -.14, .03, .20]) {
    const depth = forward - row * up
    const rise = up + row * forward
    for (const across of [-.84, -.42, 0, .42, .84]) {
      const dx = -east * depth + south * across, dz = -south * depth - east * across
      for (const distance of [4, 8, 12, 17, 22, 27, 32]) {
        const ground = terrain.surface(Math.floor(x + distance * dx), Math.floor(z + distance * dz))
        const height = y + distance * rise
        if (ground > WATERLINE && height <= ground + 1) { land++; break }
        if (height <= WATERLINE + 1) { water++; break }
      }
    }
  }
  if (land < 4 || water < 4) return -Infinity
  return land + water - Math.abs(land - water) * .65
}
