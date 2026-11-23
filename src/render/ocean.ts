import {
  CanvasTexture, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial, PlaneGeometry,
  RepeatWrapping, SRGBColorSpace,
} from 'three'
import type { Object3D, ShaderMaterial, Vector3 } from 'three'
import { MIN_Y, SIZE } from '../world/grid'
import { WATERLINE } from '../world/ocean'
import { ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, Tile } from '../world/tiles'
import { WATER_LAYER, WATER_PLANE } from './reflection'
import { applySkylight } from './skylight-material'
import { SEA_GRID_RADIUS } from './sea-state'

const RADIUS = 320
const DEPTH = WATERLINE - MIN_Y

function oceanSurface(cells: number) {
  const plane = new PlaneGeometry(1, 1, cells, cells).rotateX(-Math.PI / 2)
  const vertices = plane.attributes.position.count
  plane.setAttribute('waterDepth', new Float32BufferAttribute(new Float32Array(vertices).fill(-DEPTH), 1))
  plane.setAttribute('waterFlow', new Float32BufferAttribute(new Float32Array(vertices * 3), 3))
  plane.setAttribute('waterSwell', new Float32BufferAttribute(new Float32Array(vertices).fill(1), 1))
  plane.setAttribute('skylight', new Float32BufferAttribute(new Float32Array(vertices).fill(1), 1))
  return plane
}

function seaFloor(atlas: HTMLCanvasElement, tile: number) {
  const sand = document.createElement('canvas')
  sand.width = sand.height = TILE_RESOLUTION
  const left = tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER
  const top = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER
  sand.getContext('2d')!.drawImage(atlas, left, top, TILE_RESOLUTION, TILE_RESOLUTION, 0, 0, TILE_RESOLUTION, TILE_RESOLUTION)
  const map = new CanvasTexture(sand)
  map.wrapS = map.wrapT = RepeatWrapping
  map.colorSpace = SRGBColorSpace
  const material = new MeshLambertMaterial({ color: 0xe1e1db, map })
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vec3 sandPosition = (modelMatrix * vec4(position, 1.0)).xyz;
      vMapUv = vec2(sandPosition.x, -sandPosition.z);
    `)
  }
  return material
}

export class OceanRenderer {
  readonly object = new Group()
  readonly water: Mesh[] = []
  private readonly bottom: Mesh[] = []
  private readonly flat = oceanSurface(1)
  private readonly waves = oceanSurface(SEA_GRID_RADIUS * 2 + 2)

  constructor(material: ShaderMaterial, atlas: HTMLCanvasElement) {
    const floor = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    floor.setAttribute('skylight', new Float32BufferAttribute(new Float32Array(4), 1))
    const bedrock = seaFloor(atlas, Tile.Bedrock)
    applySkylight(bedrock)
    for (let index = 0; index < 4; index++) {
      const surface = new Mesh(this.flat, material)
      surface.layers.set(WATER_LAYER)
      surface.frustumCulled = false
      this.water.push(surface)
      const bottom = new Mesh(floor, bedrock)
      this.bottom.push(bottom)
      this.object.add(surface, bottom)
    }
  }

  /** With a coverage map, the water plane can fill gaps between individual loaded columns. */
  update(eye: Vector3, columns: Iterable<Object3D>, radius = RADIUS, maskedSurface = false, swelled = false) {
    const left = Math.floor(eye.x) - radius
    const right = left + radius * 2
    const north = Math.floor(eye.z) - radius
    const south = north + radius * 2
    let landLeft = Infinity, landRight = -Infinity, landNorth = Infinity, landSouth = -Infinity
    for (const column of columns) {
      const { x, z } = column.position
      landLeft = Math.min(landLeft, x)
      landRight = Math.max(landRight, x + SIZE)
      landNorth = Math.min(landNorth, z)
      landSouth = Math.max(landSouth, z + SIZE)
    }
    if (landLeft === Infinity) {
      this.strip(0, left, right, north, south)
      for (let index = 1; index <= 3; index++) this.water[index].visible = this.bottom[index].visible = false
    } else {
      const insideLeft = Math.max(left, landLeft)
      const insideRight = Math.min(right, landRight)
      this.strip(0, left, Math.min(landLeft, right), north, south)
      this.strip(1, Math.max(landRight, left), right, north, south)
      this.strip(2, insideLeft, insideRight, north, Math.min(landNorth, south))
      this.strip(3, insideLeft, insideRight, Math.max(landSouth, north), south)
    }
    if (maskedSurface) {
      const surface = this.water[0]
      surface.visible = true
      surface.scale.set(right - left, 1, south - north)
      surface.position.set((left + right) / 2, WATER_PLANE, (north + south) / 2)
      for (let i = 1; i < this.water.length; i++) this.water[i].visible = false
    }
    for (const surface of this.water) {
      if (!surface.visible) continue
      const { position, scale } = surface
      const nearby = Math.abs(position.x - eye.x) < scale.x / 2 + SEA_GRID_RADIUS &&
        Math.abs(position.z - eye.z) < scale.z / 2 + SEA_GRID_RADIUS
      surface.geometry = swelled && nearby ? this.waves : this.flat
    }
    this.object.updateMatrixWorld(true)
  }

  private strip(index: number, left: number, right: number, north: number, south: number) {
    const surface = this.water[index]
    const bottom = this.bottom[index]
    const width = right - left
    const depth = south - north
    surface.visible = bottom.visible = width > 0 && depth > 0
    if (!surface.visible) return
    const x = (left + right) / 2
    const z = (north + south) / 2
    surface.scale.set(width, 1, depth)
    bottom.scale.copy(surface.scale)
    surface.position.set(x, WATER_PLANE, z)
    bottom.position.set(x, MIN_Y + 1, z)
  }
}
