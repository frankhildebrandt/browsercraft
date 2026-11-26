import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Mesh, Vector3 } from 'three'
import type { MeshStandardMaterial } from 'three'
import type { Vec3 } from '../../world/grid'
import { surfaceMaterial } from './surface-material'
import { surfaceCavity } from './painted-shading'
import type { Finish } from './surface-detail'

export type { Finish } from './surface-detail'
export type PixelColor = number | Color

const cube = new BoxGeometry().toNonIndexed()
const cubePositions = cube.getAttribute('position')
const cubeNormals = cube.getAttribute('normal')
const finishes = ['matte', 'cloth', 'leather', 'wood', 'skin', 'hair', 'metal'] as const satisfies readonly Finish[]
const materials = new Map<Finish, MeshStandardMaterial>()

function material(finish: Finish) {
  let shared = materials.get(finish)
  if (!shared) materials.set(finish, shared = surfaceMaterial(finish))
  return shared
}

/**
 * Box-project each triangle onto the model plane it faces most, in model units.
 * The detail maps repeat per unit, so every joint shows the same texel density without stretching.
 */
export function projectUvs(positions: readonly number[]) {
  const uvs = new Float32Array(positions.length / 3 * 2)
  for (let i = 0; i < positions.length; i += 9) {
    const ax = positions[i], ay = positions[i + 1], az = positions[i + 2]
    const ux = positions[i + 3] - ax, uy = positions[i + 4] - ay, uz = positions[i + 5] - az
    const vx = positions[i + 6] - ax, vy = positions[i + 7] - ay, vz = positions[i + 8] - az
    const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx)
    for (let j = 0; j < 3; j++) {
      const x = positions[i + j * 3], y = positions[i + j * 3 + 1], z = positions[i + j * 3 + 2]
      const k = (i / 3 + j) * 2
      if (nx >= ny && nx >= nz) uvs.set([z, y], k)
      else if (ny >= nz) uvs.set([x, z], k)
      else uvs.set([x, y], k)
    }
  }
  return uvs
}

export const shade = (hex: PixelColor, factor: number) => new Color(hex).multiplyScalar(factor)

interface Surface {
  positions: number[]
  normals: number[]
  colors: number[]
  /** Painted crease amount per vertex; only smooth sculpts fill it, the rest stays flat (zero). */
  cavity: number[]
}
export interface MeshTemplate {
  points: readonly number[]
  triangles: readonly number[]
  tones?: readonly number[] // Baked vertex tint, where 128 is the selected material color.
}
const surface = (): Surface => ({ positions: [], normals: [], colors: [], cavity: [] })

/** Collect joint geometry into at most one draw call per surface finish. */
export class PixelMesh {
  private readonly surfaces = Object.fromEntries(finishes.map(finish => [finish, surface()])) as Record<Finish, Surface>

  /** Fit a Blender mesh to a joint and shade its faces with the chosen dye colors. */
  sculpt(template: MeshTemplate, [x, y, z]: Vec3, [w, h, d]: Vec3, swatches: readonly PixelColor[],
    finish: Finish = 'matte', smooth = false, blendSwatches = false) {
    const { positions, normals, colors, cavity } = this.surfaces[finish]
    const { points, triangles, tones } = template
    const palette = swatches.map(color => new Color(color))
    const vertices: Vector3[] = []
    for (let i = 0; i < points.length; i += 3) {
      vertices.push(new Vector3(x + w * points[i], y + h * points[i + 1], z + d * points[i + 2]))
    }
    const mirrored = w * h * d < 0
    const normal = new Vector3(), edge = new Vector3()
    const vertexNormals = smooth ? vertices.map(() => new Vector3()) : undefined
    const vertexColors = blendSwatches ? vertices.map(() => ({ color: new Color(0, 0, 0), faces: 0 })) : undefined
    if (vertexColors) {
      for (let i = 0; i < triangles.length; i += 4) {
        const swatch = palette[triangles[i + 3]]
        for (let j = 0; j < 3; j++) {
          const assigned = vertexColors[triangles[i + j]]
          assigned.color.add(swatch)
          assigned.faces++
        }
      }
      for (const { color, faces } of vertexColors) color.multiplyScalar(1 / Math.max(1, faces))
    }
    if (vertexNormals) {
      for (let i = 0; i < triangles.length; i += 4) {
        const a = triangles[i], b = triangles[i + (mirrored ? 2 : 1)], c = triangles[i + (mirrored ? 1 : 2)]
        normal.subVectors(vertices[b], vertices[a]).cross(edge.subVectors(vertices[c], vertices[a]))
        vertexNormals[a].add(normal)
        vertexNormals[b].add(normal)
        vertexNormals[c].add(normal)
      }
      for (const vertexNormal of vertexNormals) vertexNormal.normalize()
    }
    const creases = vertexNormals && surfaceCavity(vertices, vertexNormals, triangles)
    if (creases) while (cavity.length < positions.length / 3) cavity.push(0)
    for (let i = 0; i < triangles.length; i += 4) {
      const first = triangles[i], second = triangles[i + (mirrored ? 2 : 1)], third = triangles[i + (mirrored ? 1 : 2)]
      const a = vertices[first], b = vertices[second], c = vertices[third]
      const swatch = palette[triangles[i + 3]]
      if (!vertexNormals) normal.subVectors(b, a).cross(edge.subVectors(c, a)).normalize()
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
      for (const index of [first, second, third]) {
        const { x, y, z } = vertexNormals?.[index] ?? normal
        const { r, g, b: blue } = vertexColors?.[index].color ?? swatch
        normals.push(x, y, z)
        const tint = tones ? tones[index] / 128 : 1
        colors.push(r * tint, g * tint, blue * tint)
        if (creases) cavity.push(creases[index])
      }
    }
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, hex: PixelColor, finish: Finish = 'matte') {
    const { positions, normals, colors } = this.surfaces[finish]
    const { r, g, b } = new Color(hex)
    for (let i = 0; i < cubePositions.count; i++) {
      positions.push(x + w * cubePositions.getX(i), y + h * cubePositions.getY(i), z + d * cubePositions.getZ(i))
      normals.push(cubeNormals.getX(i), cubeNormals.getY(i), cubeNormals.getZ(i))
      colors.push(r, g, b)
    }
  }

  pixel(x: number, y: number, z: number, w: number, h: number, hex: PixelColor, side = 1, finish: Finish = 'matte') {
    const { positions, normals, colors } = this.surfaces[finish]
    const { r, g, b } = new Color(hex)
    const left = x - side * w / 2, right = x + side * w / 2, low = y - h / 2, high = y + h / 2
    positions.push(left, low, z, right, low, z, right, high, z, left, low, z, right, high, z, left, high, z)
    for (let i = 0; i < 6; i++) {
      normals.push(0, 0, side)
      colors.push(r, g, b)
    }
  }

  /** Join convex XY sections, ordered counterclockwise and from back to front. */
  plate(sections: readonly (readonly Vec3[])[], hex: PixelColor, finish: Finish = 'metal') {
    const { positions, normals, colors } = this.surfaces[finish]
    const { r, g, b } = new Color(hex)
    const normal = new Vector3(), edge = new Vector3()
    const triangle = (a: Vec3, next: Vec3, c: Vec3) => {
      normal.set(next[0] - a[0], next[1] - a[1], next[2] - a[2])
      edge.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])
      normal.cross(edge).normalize()
      for (const vertex of [a, next, c]) {
        positions.push(...vertex)
        normals.push(normal.x, normal.y, normal.z)
        colors.push(r, g, b)
      }
    }
    const back = sections[0], front = sections[sections.length - 1]
    for (let i = 1; i < front.length - 1; i++) {
      triangle(front[0], front[i], front[i + 1])
      triangle(back[0], back[i + 1], back[i])
    }
    for (let i = 1; i < sections.length; i++) {
      const from = sections[i - 1], to = sections[i]
      for (let j = 0; j < to.length; j++) {
        const next = (j + 1) % to.length
        triangle(from[j], from[next], to[next])
        triangle(from[j], to[next], to[j])
      }
    }
  }

  mesh() {
    const used = finishes.filter(finish => this.surfaces[finish].positions.length)
    const positions = used.flatMap(finish => this.surfaces[finish].positions)
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('normal', new Float32BufferAttribute(used.flatMap(finish => this.surfaces[finish].normals), 3))
    geometry.setAttribute('color', new Float32BufferAttribute(used.flatMap(finish => this.surfaces[finish].colors), 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(projectUvs(positions), 2))
    geometry.setAttribute('paintCavity', new Float32BufferAttribute(used.flatMap(finish => {
      const { positions, cavity } = this.surfaces[finish]
      return cavity.concat(new Array(positions.length / 3 - cavity.length).fill(0))
    }), 1))
    if (used.length <= 1) return new Mesh(geometry, material(used[0] ?? 'matte'))
    let start = 0
    for (const [index, finish] of used.entries()) {
      const count = this.surfaces[finish].positions.length / 3
      geometry.addGroup(start, count, index)
      start += count
    }
    return new Mesh(geometry, used.map(material))
  }
}
