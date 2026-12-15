import { offsetCurve, offsetPoint } from 'slop3.js/geometry/offset-curve'
import { joinParts } from 'slop3.js/three/assembly'
import { beamBetween } from 'slop3.js/three/spans'
import { type BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import type { Vec3 } from '../world/grid'
import { openAir, railHeight } from '../world/metro/grades'
import type { MetroLine, MetroNetwork } from '../world/metro/network'
import { metroTurnRadius, pointOnTurn, railTurn, type RailTurn } from '../world/metro/rail-turn'

const material = new MeshStandardMaterial({ color: '#3c3d35', roughness: .78, metalness: .36 })
const arcSegments = 14

interface Curve { turn: RailTurn; line: MetroLine; height: number; mesh?: Mesh }

function curveMesh({ turn, line, height }: Curve) {
  const [x, z] = turn.pivot
  const samples = offsetCurve(t => {
    const [px, pz] = pointOnTurn(turn, t)
    return [px - x, railHeight(line, px - .5, pz - .5) - height, pz - z]
  }, arcSegments)
  const pieces: BoxGeometry[] = []
  for (const side of [-.275, .275]) {
    const points = samples.map(sample => new Vector3(...offsetPoint(sample, side, .0925)))
    for (let i = 1; i < points.length; i++) pieces.push(beamBetween(points[i - 1], points[i], .11, .085, .012))
  }
  for (let i = 1; i < samples.length; i += 3) {
    const left = new Vector3(...offsetPoint(samples[i], -.45, .032))
    const right = new Vector3(...offsetPoint(samples[i], .45, .032))
    pieces.push(beamBetween(left, right, .21, .064))
  }
  const mesh = new Mesh(joinParts(pieces), material)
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
