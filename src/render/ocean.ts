import { BorderStrips } from 'slop3.js/terrain/border-strips'
import { oceanPlane } from 'slop3.js/three/ocean-plane'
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
  private readonly flat = oceanPlane(1, DEPTH)
  private readonly waves = oceanPlane(SEA_GRID_RADIUS * 2 + 2, DEPTH)
  private readonly strips = new BorderStrips(SIZE)
  private dirty = true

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

  /** Column positions stay fixed until the renderer changes the set. */
  invalidateColumns() { this.dirty = true }

  /** Keep the floor outside loaded columns even when coverage masks the full water plane. */
  update(eye: Vector3, columns: Iterable<Object3D> | undefined, radius = RADIUS, maskedSurface = false, swelled = false) {
    if (columns && this.dirty) {
      this.strips.fit(columns, column => column.position)
      this.dirty = false
    }
    const border = this.strips.layout(eye.x, eye.z, radius, !!columns)
    for (let i = 0; i < border.length; i++) {
      const strip = border[i]
      const surface = this.water[i], bottom = this.bottom[i]
      surface.visible = bottom.visible = !!strip
      if (!strip) continue
      surface.scale.set(strip.width, 1, strip.depth)
      bottom.scale.copy(surface.scale)
      surface.position.set(strip.x, WATER_PLANE, strip.z)
      bottom.position.set(strip.x, MIN_Y + 1, strip.z)
    }
    if (maskedSurface) {
      const surface = this.water[0]
      surface.visible = true
      surface.scale.set(radius * 2, 1, radius * 2)
      surface.position.set(Math.floor(eye.x), WATER_PLANE, Math.floor(eye.z))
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
}
