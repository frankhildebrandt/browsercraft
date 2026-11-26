import { Group } from 'three'
import type { Mesh } from 'three'
import { oak, woodVariantOf } from '../world/wood-species'
import { loft } from './characters/loft'
import type { Ring } from './characters/loft'
import { PixelMesh, shade } from './characters/pixel-mesh'
import { torchFlame } from './torch-flame'

/** Height of the flame base above the grip, in torch units. */
export const TORCH_FLAME_HEIGHT = .6

// A slightly irregular shaft that thickens toward the head.
const shaft: Ring[] = [
  { y: -.27, radius: [0, 0] },
  { y: -.265, radius: [.028, .028] },
  { y: -.25, radius: [.036, .035] },
  { y: -.05, radius: [.039, .040] },
  { y: .16, radius: [.043, .041] },
  { y: .30, radius: [.044, .046] },
  { y: .44, radius: [.047, .047] },
]
// Pitch-soaked cloth wound around the head, charred toward the flame.
const wrap: Ring[] = [
  { y: .39, radius: [.050, .050], swatch: 1 },
  { y: .42, radius: [.066, .064], swatch: 1 },
  { y: .47, radius: [.074, .072], swatch: 2 },
  { y: .53, radius: [.077, .076], swatch: 2 },
  { y: .58, radius: [.070, .071], swatch: 3 },
  { y: .615, radius: [.048, .050], swatch: 3 },
  { y: .63, radius: [0, 0] },
]
const band = (y: number, radius: number): Ring[] => [
  { y: y - .012, radius: [radius - .004, radius - .004] },
  { y: y - .008, radius: [radius, radius] },
  { y: y + .008, radius: [radius, radius] },
  { y: y + .012, radius: [radius - .004, radius - .004] },
]
const grip: Ring[] = [
  { y: -.12, radius: [.040, .041] }, { y: -.11, radius: [.044, .045] },
  { y: .08, radius: [.046, .045] }, { y: .09, radius: [.041, .042] },
]

function torchBody(wood: number) {
  const mesh = new PixelMesh()
  mesh.sculpt(loft(shaft, 9), [0, 0, 0], [1, 1, 1], [shade(wood, .78)], 'wood', true)
  mesh.sculpt(loft(grip, 10), [0, 0, 0], [1, 1, 1], [0x5a3b26], 'leather', true)
  const pitch = [0x2b201a, 0x4a3628, 0x3a2a20, 0x1e1713]
  mesh.sculpt(loft(wrap, 12, 3), [0, 0, 0], [1, 1, 1], pitch, 'cloth', true)
  for (const y of [.445, .515]) mesh.sculpt(loft(band(y, .079), 12), [0, 0, 0], [1, 1, 1], [0x6c5640], 'cloth', true)
  return mesh.mesh()
}

/** Carried torches share one body per wood species and get their own animated flame. */
export class HandTorchModels {
  private readonly bodies = new Map<number, Mesh>()
  private count = 0

  create(id: number) {
    const wood = Number.parseInt((woodVariantOf(id) ?? oak).color.slice(1), 16)
    let body = this.bodies.get(wood)
    if (!body) this.bodies.set(wood, body = torchBody(wood))
    const torch = new Group()
    torch.name = 'Handfackel'
    const flame = torchFlame(this.count++ * 1.7)
    flame.position.y = TORCH_FLAME_HEIGHT
    torch.add(body.clone(), flame)
    return torch
  }
}
