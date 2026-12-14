import { DoubleSide, MeshLambertNodeMaterial } from 'three/webgpu'
import type { BufferGeometry, DataTexture, MeshBasicNodeMaterial, Node, Texture } from 'three/webgpu'
import { attribute, normalWorldGeometry, positionGeometry, positionWorld, renderGroup, smoothstep, texture, uniform, vec2, vec3 } from 'three/tsl'
import { SIZE } from '../../world/grid'
import type { DistantTerrain } from '../distant-terrain'
import { overviewBlocks } from './overview-blocks'

type OverviewWorld = Pick<DistantTerrain, 'projection' | 'detailEye' | 'rockPalette' | 'showBlockTextures' | 'transitionMask'>

/** Leave a two-block skirt of coarse terrain beneath the edge of each transition patch. */
function covered(mask: DataTexture, uv: Node<'vec2'>, size: Node<'vec2'>) {
  const dx = vec2(2, 0).div(size), dz = vec2(0, 2).div(size)
  const filled = (point: Node<'vec2'>) => texture(mask, point).r.greaterThan(.5)
  return filled(uv).and(filled(uv.sub(dx))).and(filled(uv.add(dx))).and(filled(uv.sub(dz))).and(filled(uv.add(dz)))
}

/** All passes, including the mirror, must agree on which sections the main camera loaded. */
export class WebGpuOverview {
  readonly terrain = new MeshLambertNodeMaterial()
  readonly trees = new MeshLambertNodeMaterial({ vertexColors: true, side: DoubleSide })
  readonly construction = new MeshLambertNodeMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  readonly transition = new MeshLambertNodeMaterial({ side: DoubleSide })
  readonly materials = [this.terrain, this.trees, this.construction, this.transition]
  readonly sea: MeshBasicNodeMaterial
  readonly radius = uniform(0).setGroup(renderGroup)
  readonly transitionMask

  constructor(readonly columns: DataTexture, water: DataTexture, world: OverviewWorld, atlas: Texture, surface: MeshBasicNodeMaterial) {
    this.transitionMask = world.transitionMask
    const eye = uniform(world.detailEye).setGroup(renderGroup)
    const origin = uniform(world.projection.islandOrigin.value).setGroup(renderGroup)
    const size = uniform(world.projection.islandSize.value).setGroup(renderGroup)
    const coords = (p: Node<'vec3'>) => p.xz.sub(origin).div(size)
    const distance = (p: Node<'vec3'>) => {
      const corner = p.div(SIZE).floor().mul(SIZE)
      return corner.add(eye.sub(corner).clamp(0, SIZE)).distance(eye)
    }
    const visible = (mask: DataTexture, point: Node<'vec3'>) => {
      const uv = coords(point)
      return distance(point).greaterThan(this.radius).or(uv.x.lessThan(0)).or(uv.y.lessThan(0))
        .or(uv.x.greaterThanEqual(1)).or(uv.y.greaterThanEqual(1)).or(texture(mask, uv).r.lessThan(.5))
    }

    const block = overviewBlocks(atlas, world, false)
    this.construction.colorNode = block.rgb
    this.construction.maskNode = visible(columns, positionWorld.sub(normalWorldGeometry.mul(.002))).and(block.a.greaterThanEqual(.5))
    this.trees.maskNode = visible(columns, positionWorld)

    const cell = attribute<'float'>('transitionColumn', 'float').round()
    const grid = size.div(SIZE)
    const patch = vec2(cell.mod(grid.x), cell.div(grid.x).floor()).add(.5).div(grid)
    this.transition.maskNode = texture(columns, patch).r.lessThan(.5)
    this.transition.colorNode = overviewBlocks(atlas, world, true).rgb

    const land = positionGeometry.sub(vec3(0, .002, 0))
    const uv = coords(land)
    const resident = texture(columns, uv).r.greaterThan(.5)
    const blend = this.radius.sub(this.radius.mul(.28).clamp(12, 64))
    const bias = smoothstep(blend, this.radius.add(SIZE), land.distance(eye)).oneMinus().mul(3)
    this.terrain.positionNode = positionGeometry.sub(vec3(0, resident.select(bias, 0), 0))
    const interior = this.radius.mul(.43).max(blend.sub(SIZE))
    const keep = resident.not().or(distance(land).greaterThanEqual(interior))
    this.terrain.maskNode = this.transitionMask ? keep.and(covered(this.transitionMask, uv, size).not()) : keep
    this.terrain.colorNode = attribute('color', 'vec3')

    this.sea = surface.clone()
    this.sea.lights = false
    const uncovered = visible(water, positionWorld.sub(vec3(0, .002, 0)))
    this.sea.maskNode = surface.maskNode ? uncovered.and(surface.maskNode as Node<'bool'>) : uncovered
  }

  material(geometry: BufferGeometry) {
    if (geometry.hasAttribute('snowRetention')) return this.terrain
    if (geometry.hasAttribute('transitionColumn')) return this.transition
    if (geometry.hasAttribute('constructionTile')) return this.construction
    return this.trees
  }

  dispose() {
    for (const material of this.materials) material.dispose()
    this.sea.dispose()
  }
}
