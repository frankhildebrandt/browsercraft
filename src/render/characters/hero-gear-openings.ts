import { subtractConvex, type ClipPlane } from 'slop3.js/geometry/clip'
import { reshapeGeometry } from 'slop3.js/three/reshape'
import type { BufferGeometry } from 'three'

/** An eight-sided lateral tunnel through a helmet, measured in the rig's sagittal plane. */
export interface HelmetOpening { y: number; z: number; height: number; depth: number; fromX: number }

/** Prepare the eight rim planes once for every triangle passing near this opening. */
function tunnel(opening: HelmetOpening, side: number) {
  const planes: ClipPlane[] = [[-side, 0, 0, -opening.fromX]]
  for (let i = 0; i < 8; i++) {
    const theta = i * Math.PI / 4
    const y = Math.cos(theta) / opening.height, z = Math.sin(theta) / opening.depth
    planes.push([0, y, z, 1 + y * opening.y + z * opening.z])
  }
  return (face: number[][]) => {
    if (face.every(v => v[1] < opening.y - opening.height) || face.every(v => v[1] > opening.y + opening.height)
      || face.every(v => v[2] < opening.z - opening.depth) || face.every(v => v[2] > opening.z + opening.depth)
      || face.every(v => side * v[0] < opening.fromX)) return [face]
    return subtractConvex(face, planes)
  }
}

/** Cut both sides of the finished pattern and release the original buffers. */
export function openHelmet(geometry: BufferGeometry, openings: HelmetOpening[]) {
  const cuts = openings.flatMap(opening => [tunnel(opening, -1), tunnel(opening, 1)])
  const result = reshapeGeometry(geometry, face => cuts.reduce((parts, cut) => parts.flatMap(cut), [face]))
  geometry.dispose()
  return result
}
