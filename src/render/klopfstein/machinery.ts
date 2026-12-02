import { BoxGeometry, CylinderGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Block as B } from '../../world/block-ids'
import { faceTile } from '../../world/tiles'
import { atlasRect } from '../atlas-rect'

/** Unwrap each mechanical part onto an existing project material before batching the moving assembly. */
function finish(geometry: BufferGeometry, block: number, top = false) {
  const [u0, v0, u1, v1] = atlasRect(faceTile(block, top ? 1 : 0))
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
  return geometry
}

function join(parts: BufferGeometry[]) {
  const model = mergeGeometries(parts)!
  for (const part of parts) part.dispose()
  return model
}

/** Two polygonal felloes tie the radiating planks to four through-spokes on a horizontal axle. */
export function strauberWheel() {
  const parts = [finish(new CylinderGeometry(.36, .36, 1.7, 12).rotateX(Math.PI / 2), B.TarredTimber)]
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6
    parts.push(finish(new BoxGeometry(.15, .95, .96).translate(0, 1.91, 0).rotateZ(angle), B.LarchBoards))
    for (const z of [-.38, .38]) {
      parts.push(finish(new BoxGeometry(.9, .18, .16).translate(0, 1.62, z).rotateZ(angle), B.CedarBoards))
    }
    if (i < 4) parts.push(finish(new BoxGeometry(.18, 3.2, .22).rotateZ(i * Math.PI / 4), B.TarredTimber))
  }
  for (const z of [-.71, .71]) parts.push(finish(new CylinderGeometry(.23, .23, .16, 10)
    .rotateX(Math.PI / 2).translate(0, 0, z), B.DockCopper))
  return join(parts)
}

export function runningStone() {
  return join([finish(new CylinderGeometry(1.05, 1.13, .39, 20).translate(0, .28, 0), B.Millstone, true),
    finish(new CylinderGeometry(.15, .17, .45, 10).translate(0, .57, 0), B.TarredTimber)])
}

export function pestle() {
  return join([finish(new BoxGeometry(.27, 1.38, .27).translate(0, 1.13, 0), B.LarchBoards),
    finish(new BoxGeometry(.41, .47, .41).translate(0, .43, 0), B.DockGranite),
    finish(new BoxGeometry(.48, .13, .37).translate(0, 1.29, 0), B.CopperPanel)])
}

/** Four tapering panels form an open grain hopper, with two feet and a narrow feed shoe below. */
export function hopper() {
  const parts: BufferGeometry[] = []
  for (const side of [-1, 1]) {
    parts.push(finish(new BoxGeometry(.1, .95, 1.18).rotateZ(-side * .46).translate(side * .48, 1.43, 0), B.HoneyClinker))
    parts.push(finish(new BoxGeometry(1.18, .95, .1).rotateX(side * .46).translate(0, 1.43, side * .48), B.CedarBoards))
    parts.push(finish(new BoxGeometry(.16, 1.62, .2).translate(side * 1.27, .7, 0), B.TarredTimber))
  }
  parts.push(finish(new BoxGeometry(2.7, .16, .32).translate(0, 1.48, -.35), B.LarchBoards))
  parts.push(finish(new BoxGeometry(.45, .2, .75).rotateX(-.2).translate(0, .96, .14), B.LarchBoards))
  return join(parts)
}

/** Fixed guide rails catch the three stems; the off-centre cams lift their iron-shod feet. */
export function stampFrame() {
  const parts: BufferGeometry[] = []
  for (const end of [-1, 1]) {
    parts.push(finish(new BoxGeometry(.2, 2.45, .52).translate(end * 1.03, .86, -.15), B.TarredTimber))
    parts.push(finish(new BoxGeometry(2.22, .21, .16).translate(0, 1.66, end * .25), B.LarchBoards))
    parts.push(finish(new BoxGeometry(2.25, .26, .12).translate(0, -.01, end * .44), B.GraniteAshlar))
  }
  return join(parts)
}

export function camshaft() {
  const parts = [finish(new CylinderGeometry(.13, .13, 2.25, 10).rotateZ(Math.PI / 2), B.TarredTimber)]
  for (const pin of [-1, 0, 1]) parts.push(finish(new BoxGeometry(.18, .48, .24).translate(pin * .62, .12, 0)
    .rotateX(pin * 2 * Math.PI / 3), B.CopperPanel))
  return join(parts)
}
