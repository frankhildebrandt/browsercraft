import type { BufferGeometry } from 'three'
import { faceTile } from '../world/tiles'
import { atlasRect } from './atlas-rect'

/** Unwrap a model part onto the atlas tile of an existing block before the parts are batched. */
export function finish(geometry: BufferGeometry, block: number, top = false) {
  const [u0, v0, u1, v1] = atlasRect(faceTile(block, top ? 1 : 0))
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
  return geometry
}

export { joinParts as join } from 'slop3.js/three/assembly'
