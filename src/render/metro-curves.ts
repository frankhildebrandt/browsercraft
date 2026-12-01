import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../world/grid'
import { openAir, railHeight } from '../world/metro/grades'
import type { MetroLine, MetroNetwork } from '../world/metro/network'
import { metroTurnRadius, pointOnTurn, railTurn, type RailTurn } from '../world/metro/rail-turn'

const material = new MeshStandardMaterial({ color: '#3c3d35', roughness: .78, metalness: .36 })
const xAxis = new Vector3(1, 0, 0)
const arcSegments = 14

interface Curve { turn: RailTurn; line: MetroLine; height: number; mesh?: Mesh }

function curveMesh({ turn, line, height }: Curve) {
  const [x, z] = turn.pivot
  const center = (t: number) => {
    const [px, pz] = pointOnTurn(turn, t)
    return new Vector3(px - x, railHeight(line, px - .5, pz - .5) - height, pz - z)
  }
  const sample = (t: number) => {
    const direction = center(Math.min(1, t + .002)).sub(center(Math.max(0, t - .002)))
    return { at: center(t), normal: new Vector3(-direction.z, 0, direction.x).normalize() }
  }
  const geometry = (a: Vector3, b: Vector3, width: number, thickness: number, extension: number) => {
    const span = b.clone().sub(a)
    const rotation = new Quaternion().setFromUnitVectors(xAxis, span.clone().normalize())
    const mid = a.clone().lerp(b, .5)
    return new BoxGeometry(span.length() + extension, thickness, width)
      .applyQuaternion(rotation).translate(mid.x, mid.y, mid.z)
  }
  const samples = Array.from({ length: arcSegments + 1 }, (_, i) => sample(i / arcSegments))
  const pieces: BoxGeometry[] = []
  for (const side of [-.275, .275]) {
    const points = samples.map(({ at, normal }) => at.clone().addScaledVector(normal, side).add(new Vector3(0, .0925, 0)))
    for (let i = 1; i < points.length; i++) pieces.push(geometry(points[i - 1], points[i], .11, .085, .012))
  }
  for (const { at, normal } of samples.filter((_, i) => i % 3 === 1)) {
    at.y += .032
    pieces.push(geometry(at.clone().addScaledVector(normal, -.45), at.clone().addScaledVector(normal, .45), .21, .064, 0))
  }
  const mesh = new Mesh(mergeGeometries(pieces)!, material)
  pieces.forEach(piece => piece.dispose())
  mesh.position.set(x, height, z)
  return mesh
}

export class MetroCurves {
  readonly object = new Group()
  private curves: Curve[] = []

  setNetwork(network?: MetroNetwork) {
    for (const { mesh } of this.curves) mesh?.geometry.dispose()
    this.object.clear()
    this.curves = []
    for (const line of network?.lines ?? []) if (line.threeWagons) {
      for (const track of [line.track, line.reverse?.track ?? []]) for (let i = 1; i < track.length - 1; i++) {
        const turn = railTurn(track, i, metroTurnRadius(true))
        if (turn) this.curves.push({ turn, line, height: Math.round(railHeight(line, ...turn.pivot)) })
      }
    }
  }

  update([x, y, z]: Vec3) {
    for (const curve of this.curves) {
      const [cx, cz] = curve.turn.pivot
      const distance = (x - cx) ** 2 + (z - cz) ** 2
      const dy = y - curve.height
      const nearby = distance + dy ** 2 < 85 ** 2 && (Math.abs(dy) < 18 || openAir(curve.line, cx, cz))
      if (nearby && !curve.mesh) this.object.add(curve.mesh = curveMesh(curve))
      else if (!nearby && curve.mesh && distance > 110 ** 2) {
        this.object.remove(curve.mesh)
        curve.mesh.geometry.dispose()
        curve.mesh = undefined
      }
      if (curve.mesh) curve.mesh.visible = nearby
    }
  }
}
