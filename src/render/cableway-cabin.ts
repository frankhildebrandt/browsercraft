import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { CABLEWAY_ROPE_HEIGHT } from '../world/cableway/route'

const finish = (color: string, metalness = .1) => new MeshStandardMaterial({ color, roughness: .55, metalness })
const graphite = finish('#242a2c'), aluminium = finish('#bac5c7', .48), cushion = finish('#4a4741')
const red = finish('#cf3833'), amber = finish('#edb52c'), ivory = finish('#ede7d4')
const glass = new MeshStandardMaterial({ color: '#728d98', roughness: .2, metalness: .13, transparent: true, opacity: .48, depthWrite: false })
const smoked = new MeshStandardMaterial({ color: '#3e5964', roughness: .25, metalness: .18, transparent: true, opacity: .56, depthWrite: false })
type Pieces = Map<MeshStandardMaterial, BufferGeometry[]>

function part(parts: Pieces, material: MeshStandardMaterial, geometry: BufferGeometry) {
  const others = parts.get(material)
  if (others) others.push(geometry)
  else parts.set(material, [geometry])
}

function box(parts: Pieces, mat: MeshStandardMaterial, x: number, y: number, z: number, w: number, h: number, d: number) {
  part(parts, mat, new BoxGeometry(w, h, d).translate(x, y, z))
}

export function cableRod(a: Vector3, b: Vector3, radius: number, sides = 6) {
  const delta = b.clone().sub(a)
  const geometry = new CylinderGeometry(radius, radius, delta.length(), sides, 1)
  geometry.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize()))
  const center = a.clone().lerp(b, .5)
  return geometry.translate(center.x, center.y, center.z)
}

/** A bevelled enamel skirt and matching roof give the two car bodies different silhouettes. */
function shell(w: number, d: number, y: number, h: number, taper: number, bevel: number) {
  const corners = [[-w + bevel, -d], [-w, -d + bevel], [-w, d - bevel], [-w + bevel, d],
    [w - bevel, d], [w, d - bevel], [w, -d + bevel], [w - bevel, -d]]
  const xyz: number[] = []
  for (const [i, [x, z]] of corners.entries()) {
    const [nx, nz] = corners[(i + 1) % corners.length]
    const bottom = [x * taper, y, z * taper], next = [nx * taper, y, nz * taper], top = [x, y + h, z], nextTop = [nx, y + h, nz]
    xyz.push(...bottom, ...next, ...nextTop, ...bottom, ...nextTop, ...top,
      0, y + h, 0, ...top, ...nextTop, 0, y, 0, ...next, ...bottom)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  geo.computeVertexNormals()
  return geo
}

function assembled(pieces: Pieces) {
  const group = new Group()
  for (const [mat, geometries] of pieces) {
    const faces = geometries.map(g => {
      const geometry = g.index ? g.toNonIndexed() : g
      geometry.deleteAttribute('uv')
      return geometry
    })
    group.add(new Mesh(mergeGeometries(faces)!, mat))
    for (const g of new Set([...geometries, ...faces])) g.dispose()
  }
  return group
}

const prototypes = new Map<boolean, { body: Group; door: Group; carriage: Group }>()

function model(compact: boolean) {
  const parts: Pieces = new Map(), doors: Pieces = new Map()
  const color = compact ? amber : red, glazing = compact ? smoked : glass
  const w = compact ? 1.14 : 1.24, d = compact ? 1.27 : 1.57, cut = compact ? .32 : .12
  const roof = compact ? 2.45 : 2.57
  const beam = (a: number[], b: number[], r: number) => part(parts, aluminium,
    cableRod(new Vector3(...a), new Vector3(...b), r))
  part(parts, graphite, shell(w, d, -.11, .13, .91, cut))
  part(parts, color, shell(w, d, .02, .38, compact ? .83 : .97, cut))
  part(parts, graphite, shell(w, d, roof - .13, .14, 1.03, cut))
  if (!compact) part(parts, red, shell(w * .94, d * .98, roof, .09, 1.05, cut))
  const walls = (side: number, span: number, center: number) => {
    box(parts, color, side * w, .60, center, .07, .42, span)
    box(parts, glazing, side * w, (roof + .69) / 2, center, .04, roof - .93, span)
    box(parts, graphite, side * w, .84, center, .08, .08, span)
    if (!compact) box(parts, ivory, side * w, .64, center, .082, .095, span)
  }
  walls(-1, 2 * (d - cut), 0)
  for (const end of [-1, 1]) {
    const span = d - cut - .64
    walls(1, span, end * (.64 + span / 2))
    box(parts, color, 0, .60, end * d, 2 * (w - cut), .42, .07)
    box(parts, glazing, 0, (roof + .69) / 2, end * d, 2 * (w - cut), roof - .93, .05)
    box(parts, graphite, 0, .84, end * d, 2 * (w - cut), .08, .08)
    if (!compact) {
      box(parts, ivory, 0, .64, end * d, 2 * (w - cut), .095, .09)
      box(parts, aluminium, 0, .15, end * d, 1.94, .08, .10)
    }
    box(parts, cushion, 0, .49, end * (d - .36), 1.87, .19, .40)
    box(parts, cushion, 0, .70, end * (d - .14), 1.87, .41, .095)
    for (const side of [-1, 1]) {
      const corner = new BoxGeometry(.1, roof - .40, cut * Math.SQRT2 + .07)
      corner.rotateY(side * end * -.7854)
      part(parts, graphite, corner.translate(side * (w - cut / 2), (roof + .40) / 2, end * (d - cut / 2)))
    }
  }
  box(parts, graphite, -w, 1.55, -.05, .09, 1.55, .08)
  // Two glazed sliding leaves share their geometry and move apart at the platform.
  box(doors, color, w + .025, .61, 0, .085, .44, .64)
  box(doors, glazing, w + .025, (roof + .69) / 2, 0, .05, roof - .93, .60)
  if (!compact) box(doors, ivory, w + .025, .64, 0, .095, .095, .63)
  for (const z of [-.30, .30]) box(doors, graphite, w + .025, (roof + .40) / 2, z, .08, roof - .40, .045)
  if (compact) {
    beam([.52, roof, -.38], [.60, 3.75, -.36], .10)
    beam([.60, 3.75, -.36], [.29, 4.43, -.10], .10)
    beam([.29, 4.43, -.10], [0, CABLEWAY_ROPE_HEIGHT, 0], .10)
  } else {
    for (const side of [-1, 1]) {
      const joint = [side * .16, CABLEWAY_ROPE_HEIGHT, 0]
      beam([side * .65, roof + .08, -.77], joint, .065)
      beam([side * .65, roof + .08, .77], joint, .065)
      beam([side * .41, 3.81, -.38], [side * .41, 3.81, .38], .047)
      beam([side * .65, roof + .08, -.77], [side * .41, 3.81, .38], .046)
    }
  }
  const truck: Pieces = new Map()
  for (const z of [-.47, .47]) {
    part(truck, graphite, new CylinderGeometry(.18, .18, .22, 12).rotateZ(Math.PI / 2).translate(0, .19, z))
    part(truck, aluminium, new CylinderGeometry(.080, .080, .30, 10).rotateZ(Math.PI / 2).translate(0, .19, z))
  }
  for (const side of [-1, 1]) box(truck, aluminium, side * .17, .15, 0, .07, .13, 1.20)
  box(truck, graphite, 0, .04, 0, .35, .22, .39)
  return { body: assembled(parts), door: assembled(doors), carriage: assembled(truck) }
}

export function cablewayCabin(compact: boolean) {
  let prototype = prototypes.get(compact)
  if (!prototype) prototypes.set(compact, prototype = model(compact))
  const body = prototype.body.clone(), doors = [-1, 1].map(() => prototype.door.clone())
  const carriage = prototype.carriage.clone()
  carriage.position.y = CABLEWAY_ROPE_HEIGHT
  body.add(carriage, ...doors)
  return { body, doors, carriage }
}
