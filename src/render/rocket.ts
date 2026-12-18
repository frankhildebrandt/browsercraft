import {
  AdditiveBlending, BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Group,
  IcosahedronGeometry, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, Vector2,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { RocketFrame } from '../game/rocket-flight'
import type { RocketStation } from '../world/moon/rocket-station'
import { rocketPaint } from './rocket-paint'

/** One turned hull. The UV height follows the actual height of the plating along the profile. */
function fuselage() {
  const profile = [
    [0, .6], [1.01, .6], [.75, 1.24], [1.22, 1.34], [1.42, 2.25], [1.55, 3.65],
    [1.55, 9.85], [1.44, 10.85], [1.26, 11.6], [.95, 12.48], [.6, 13.17], [.14, 13.86], [0, 14],
  ]
  const hull = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 24)
  const { uv, position } = hull.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / 14)
  return new Mesh(hull, new MeshStandardMaterial({ ...rocketPaint(), roughness: .53, metalness: .18, emissive: 0x141920 }))
}

/** Four swept fins double as landing legs. Batch the coloured pieces into one draw. */
function landingGear() {
  const fin = new Shape()
  fin.moveTo(1.24, 1.48)
  fin.lineTo(1.36, 5.14)
  fin.lineTo(2.56, 2.45)
  fin.lineTo(2.85, .44)
  fin.lineTo(2.35, .44)
  fin.lineTo(2.02, 1.48)
  const pieces = [
    [new ExtrudeGeometry(fin, { depth: .34, bevelEnabled: false }).translate(0, 0, -.17), 0xd93e2e],
    [new BoxGeometry(.46, .52, .33).translate(2.59, .39, 0).toNonIndexed(), 0x647384],
    [new BoxGeometry(.87, .21, .71).translate(2.59, .105, 0).toNonIndexed(), 0x233349],
    [new BoxGeometry(.46, .18, .38).translate(2.54, .82, 0).toNonIndexed(), 0xffc258],
  ] as const
  const solids = pieces.flatMap(([piece, paint]) => {
    const color = new Color(paint)
    const rgb = new Float32BufferAttribute(new Float32Array(piece.attributes.position.count * 3), 3)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, color.r, color.g, color.b)
    piece.setAttribute('color', rgb)
    return [1, 3, 5, 7].map(n => piece.clone().rotateY(n * Math.PI / 4))
  })
  return new Mesh(mergeGeometries(solids), new MeshStandardMaterial({ vertexColors: true, roughness: .62, emissive: 0x100b09 }))
}

function plume(radius: number, length: number, color: number, opacity: number) {
  const cone = new CylinderGeometry(radius, .04, length, 12).translate(0, -length / 2, 0)
  return new Mesh(cone, new MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, blending: AdditiveBlending }))
}

export class Rocket {
  readonly object = new Group()
  private readonly ship = new Group()
  private readonly flame = new Group()
  private readonly dust = new InstancedMesh(new IcosahedronGeometry(1, 0),
    new MeshBasicMaterial({ color: 0xe3dae0, transparent: true, opacity: .46, depthWrite: false }), 48)
  private readonly transform = new Matrix4()

  constructor() {
    this.ship.name = 'rocket'
    this.ship.add(fuselage(), landingGear())
    for (const mesh of this.ship.children) mesh.castShadow = mesh.receiveShadow = true
    this.flame.name = 'exhaust'
    this.flame.add(plume(1.1, 1, 0xff6a18, .54), plume(.82, .8, 0xffb52c, .94), plume(.68, .47, 0xa2f9ff, 1))
    this.dust.frustumCulled = false
    this.object.add(this.ship, this.flame, this.dust)
  }

  update(station: RocketStation | undefined, frame: RocketFrame | undefined, time: number) {
    this.object.visible = Boolean(station)
    if (!station) return
    this.object.position.set(...station.rocket)
    const height = frame?.height ?? 0, thrust = frame?.thrust ?? 0
    this.ship.position.y = height
    this.flame.visible = thrust > .01
    this.flame.position.y = height + .6
    const length = Math.min(height + .56, thrust * (8.5 + .66 * Math.sin(time * 31)))
    this.flame.scale.set(thrust, length, thrust)
    this.dust.visible = thrust > .01 && height < 14
    if (this.dust.visible) this.disperse(time, thrust * (1 - height / 14))
  }

  private disperse(time: number, power: number) {
    this.dust.material.opacity = .53 * power
    for (let i = 0; i < this.dust.count; i++) {
      const t = (time * .76 + i * .38197) % 1
      const angle = i * 2.4
      const radius = .72 + (4 + power * 5) * t
      const scale = (.42 + 1.1 * t) * Math.sin(t * Math.PI)
      this.transform.makeScale(scale * 1.45, scale, scale * 1.45)
      this.transform.setPosition(radius * Math.sin(angle), .34 + t * t * (2 + i % 4), radius * Math.cos(angle))
      this.dust.setMatrixAt(i, this.transform)
    }
    this.dust.instanceMatrix.needsUpdate = true
  }
}
