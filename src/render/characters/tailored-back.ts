import { Float32BufferAttribute, MathUtils } from 'three'
import type { Mesh } from 'three'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { ArmorFit } from './armor-fit'
import { backMeshes } from './back-mesh-data'
import { capeMeshName } from './cape-motion'
import { PixelMesh, shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'

export type TailoredBack = 'shortCape' | 'wovenPack'

export function isTailoredBack(cut: string | undefined): cut is TailoredBack {
  return cut === 'shortCape' || cut === 'wovenPack'
}

/** Fit the exterior and its harness in torso space, with room for the selected chest piece. */
export function fitTailoredBack(cut: TailoredBack, gear: Gear, chest: Gear, width: number, depth: number,
  shoulders: readonly [right: boolean, left: boolean], straps = true) {
  const mesh = new PixelMesh()
  const dimensions: Vec3 = [width, .480, depth]
  const fit = new ArmorFit(mesh, gear, [0, 1.168, -.006], dimensions, { facing: -1, finish: 'matte' })
  const chestCut = bodyGearVariant('chest', chest.piece)?.id
  const plate = chestCut === 'scaleCuirass' || chest.piece === 3 || chest.piece === 4
  const front = plate ? .115 : chestCut === 'wrapCoat' ? .042 : 0
  const rear = chestCut === 'scaleCuirass' ? .405 : plate ? .26 : 0
  wearTailoredBack(fit, cut, { front, rear, shoulders, straps })
  const textile = mesh.mesh()
  textile.name = cut === 'shortCape' ? capeMeshName : 'Flechtrucksack'
  if (cut === 'shortCape') addHemFlex(textile, width)
  return textile
}

interface BackFit {
  front?: number
  rear?: number
  shoulders?: readonly [right: boolean, left: boolean]
  straps?: boolean
}

export function wearTailoredBack(fit: ArmorFit, cut: TailoredBack, { front = 0, rear = 0, shoulders = [false, false], straps = true }: BackFit = {}) {
  const cloth = cut === 'shortCape'
  const swatches = [shade(fit.primary, cloth ? .74 : .56), fit.primary, shade(fit.primary, cloth ? 1.14 : 1.24), fit.secondary, fit.trim]
  if (cloth) {
    fit.sculpt(fitCape(backMeshes.shortCape, shoulders, rear), swatches, true)
    fit.sculpt(fitFastening(backMeshes.capeClosure, front, y => capeClearance(y, rear)), swatches)
    fit.inlay([0, .065, .204, .105], .726 + capeClearance(.065, rear))
  } else {
    const padding = rear * .55
    fit.sculpt(shiftPack(backMeshes.wovenPack, padding), swatches)
    if (straps) fit.sculpt(fitFastening(backMeshes.packStraps, front, () => padding), swatches)
    fit.inlay([0, -.028, .123, .095], 1.319 + padding)
  }
}

function capeClearance(y: number, depth: number) {
  return depth * MathUtils.smoothstep(y, -.79, -.38) * (1 - MathUtils.smoothstep(y, .164, .295))
}

function fitCape(cape: MeshTemplate, [right, left]: readonly [boolean, boolean], depth: number): MeshTemplate {
  if (!right && !left && !depth) return cape
  const points = cape.points.map((point, i) => {
    const axis = i % 3
    const x = cape.points[i - axis], y = cape.points[i - axis + 1]
    if (axis === 2) return point + capeClearance(y, depth)
    if (axis !== 0 || !(x < 0 ? right : left)) return point
    const shoulder = MathUtils.smoothstep(y, -.45, .05)
    const edge = MathUtils.smoothstep(Math.abs(x), .175, .460)
    return x * (1 - shoulder * edge * .34)
  })
  return { points, triangles: cape.triangles }
}

function shiftPack(pack: MeshTemplate, padding: number): MeshTemplate {
  if (!padding) return pack
  return { points: pack.points.map((point, i) => i % 3 === 2 ? point + padding : point), triangles: pack.triangles }
}

function fitFastening(straps: MeshTemplate, front: number, rearAt: (y: number) => number): MeshTemplate {
  const points = straps.points.map((point, i) => i % 3 === 2
    ? point + Math.min(0, point) * front + MathUtils.smoothstep(point, .01, .53) * rearAt(straps.points[i - 1])
    : point)
  return { points, triangles: straps.triangles }
}

function addHemFlex(mesh: Mesh, width: number) {
  const { geometry } = mesh
  const { position } = geometry.attributes
  const trailing = new Float32Array(position.count * 3), sideways = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const flex = MathUtils.smoothstep(1.20 - position.getY(i), 0, .390)
    if (!flex) continue
    const x = position.getX(i) / width
    trailing.set([x * .022 * flex, .036 * flex, -.101 * flex], i * 3)
    sideways.set([width * .149 * flex, x * .035 * flex, x * .054 * flex], i * 3)
  }
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = [new Float32BufferAttribute(trailing, 3), new Float32BufferAttribute(sideways, 3)]
  mesh.updateMorphTargets()
}
