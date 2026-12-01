import type { BufferGeometry } from 'three'
import { reshapeGear } from './gear-triangles'

/** An eight-sided lateral tunnel through a helmet, measured in the rig's sagittal plane. */
export interface HelmetOpening { y: number; z: number; height: number; depth: number; fromX: number }

type Vertex = number[]
type Plane = readonly [x: number, y: number, z: number, maximum: number]

function splitFace(vertices: Vertex[], [x, y, z, maximum]: Plane) {
  const inside: Vertex[] = [], outside: Vertex[] = []
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i], b = vertices[(i + 1) % vertices.length]
    const da = x * a[0] + y * a[1] + z * a[2] - maximum
    const db = x * b[0] + y * b[1] + z * b[2] - maximum
    const half = da <= 0 ? inside : outside
    half.push(a)
    if ((da <= 0) === (db <= 0)) continue
    const t = da / (da - db)
    const cut = a.map((value, k) => value + t * (b[k] - value))
    inside.push(cut)
    outside.push(cut)
  }
  return { inside, outside }
}

function cutTunnel(face: Vertex[], opening: HelmetOpening, side: number) {
  if (face.every(v => v[1] < opening.y - opening.height) || face.every(v => v[1] > opening.y + opening.height)
    || face.every(v => v[2] < opening.z - opening.depth) || face.every(v => v[2] > opening.z + opening.depth)) return [face]
  if (face.every(v => side * v[0] < opening.fromX)) return [face]
  const lateral = splitFace(face, [-side, 0, 0, -opening.fromX])
  const fragments = lateral.outside.length >= 3 ? [lateral.outside] : []
  let remainder = lateral.inside
  for (let i = 0; i < 8 && remainder.length >= 3; i++) {
    const theta = i * Math.PI / 4
    const y = Math.cos(theta) / opening.height, z = Math.sin(theta) / opening.depth
    const { inside, outside } = splitFace(remainder, [0, y, z, 1 + y * opening.y + z * opening.z])
    if (outside.length >= 3) fragments.push(outside)
    remainder = inside
  }
  return fragments
}

/** Cut the physical openings through the finished pattern, preserving every interpolated surface attribute. */
export function openHelmet(geometry: BufferGeometry, openings: HelmetOpening[]) {
  return reshapeGear(geometry, face => openings.reduce((faces, opening) =>
    faces.flatMap(polygon => cutTunnel(polygon, opening, -1)).flatMap(polygon => cutTunnel(polygon, opening, 1)), [face]))
}
