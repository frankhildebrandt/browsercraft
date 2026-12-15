import { boxUvs } from 'slop3.js/geometry'
import { surfaceCavity } from 'slop3.js/geometry/cavity'
import { loftContours } from 'slop3.js/geometry/loft'
import { sculpt, type SculptSurface, type SculptTemplate as MeshTemplate } from 'slop3.js/geometry/sculpt'
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, Mesh } from 'three'
import type { MeshStandardMaterial } from 'three'
import type { Vec3 } from '../../world/grid'
import { surfaceMaterial } from './surface-material'
import { finishes as recipes, type Finish } from './surface-detail'

export type { MeshTemplate }
export type { Finish } from './surface-detail'
export type PixelColor = number | Color

const cube = new BoxGeometry().toNonIndexed()
const cubePositions = cube.getAttribute('position')
const cubeNormals = cube.getAttribute('normal')
const finishes = Object.keys(recipes) as Finish[]
const materials = new Map<Finish, MeshStandardMaterial>()

function material(finish: Finish) {
  let shared = materials.get(finish)
  if (!shared) materials.set(finish, shared = surfaceMaterial(finish))
  return shared
}

export const shade = (hex: PixelColor, factor: number) => new Color(hex).multiplyScalar(factor)

const surface = (): SculptSurface => ({ positions: [], normals: [], colors: [], cavity: [] })

/** Collect joint geometry into at most one draw call per surface finish. */
export class PixelMesh {
  private readonly surfaces = Object.fromEntries(finishes.map(finish => [finish, surface()])) as Record<Finish, SculptSurface>

  /** Fit a mesh template to a joint and shade its faces with the chosen dye colors. */
  sculpt(template: MeshTemplate, offset: Vec3, scale: Vec3, swatches: readonly PixelColor[],
    finish: Finish = 'matte', smooth = false, blendSwatches = false) {
    sculpt(template, swatches.map(color => new Color(color)), {
      offset, scale, blendSwatches, cavity: smooth ? surfaceCavity : undefined,
    }, this.surfaces[finish])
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
    this.sculpt(loftContours(sections), [0, 0, 0], [1, 1, 1], [hex], finish)
  }

  mesh() {
    const used = finishes.filter(finish => this.surfaces[finish].positions.length)
    const positions = used.flatMap(finish => this.surfaces[finish].positions)
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('normal', new Float32BufferAttribute(used.flatMap(finish => this.surfaces[finish].normals), 3))
    geometry.setAttribute('color', new Float32BufferAttribute(used.flatMap(finish => this.surfaces[finish].colors), 3))
    geometry.setAttribute('uv', new BufferAttribute(boxUvs(positions), 2))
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
