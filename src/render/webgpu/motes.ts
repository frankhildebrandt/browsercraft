import { Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial } from 'three/webgpu'
import type { Material, Node, Object3D, ShaderMaterial } from 'three/webgpu'
import {
  attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, mix, positionGeometry, reference, smoothstep,
  uint, vec4, viewportSize,
} from 'three/tsl'
import type { FireEffects } from '../fire-effects'
import type { DistantLights } from '../distant-lights'
import { FUNNEL_SMOKE } from '../liner/funnel-smoke'
import { TORCH_FLAME, TORCH_GLOW } from '../torch-flame'
import { funnelSmoke, torchLayer } from './flame-smoke'
import { fireColor, fireMotion } from './mote-shaders'
import { aerialTransmission } from './weather/aerial'

type Emitter = FireEffects['object'] | DistantLights['object']

/** Expand a point into a screen-aligned quad with the exact pixel diameter of the source effect. */
function billboard(center: Node<'vec4'>, diameter: Node<'float'>) {
  const clip = cameraProjectionMatrix.mul(center)
  return clip.add(vec4(positionGeometry.xy.mul(diameter).div(viewportSize).mul(clip.w), 0, 0))
}

function moteMaterial(source: ShaderMaterial, fire: boolean) {
  const u = source.uniforms
  const scalar = (key: string) => reference('value', 'float', u[key])
  const clock = scalar('clock')
  const scale = scalar('pixelScale')
  const transmission = (point: Node<'vec3'>) => aerialTransmission(cameraPosition, point, reference('value', 'vec2', u.fogDistances),
    reference('value', 'vec2', u.lowlandDrift), scalar('aerialWeatherDetail'), scalar('precipitationHaze'),
    scalar('lowlandMist'), reference('value', 'bool', u.fogUnderwater)) as Node<'float'>
  const center = attribute<'vec3'>('center', 'vec3')
  const corner = positionGeometry.xy.toVarying()
  const material = new MeshBasicNodeMaterial({ lights: false, transparent: true, depthWrite: false, fog: false, blending: source.blending })
  if (fire) {
    const animation = fireMotion(attribute('shape', 'vec4'), clock)
    const column = (index: number) => animation.element(uint(index)) as Node<'vec3'>
    const world = center.add(column(0))
    const view = cameraViewMatrix.mul(vec4(world, 1))
    const size = column(2).x.mul(scale).div(view.z.negate().max(.12)).clamp(1, 130)
    material.vertexNode = billboard(view, size)
    material.fragmentNode = fireColor(corner, column(1).toVarying(), attribute('moteColor', 'vec3'), transmission(world).toVarying())
  } else {
    const sparkle = attribute<'vec3'>('sparkle', 'vec3')
    const view = cameraViewMatrix.mul(vec4(center, 1))
    const flicker = sparkle.x.greaterThan(.5).select(clock.mul(6).add(sparkle.y.mul(32)).sin().mul(.06).add(.94), 1)
    const haze = transmission(center)
    const visibility = smoothstep(8, 22, center.distance(cameraPosition)).mul(haze).mul(haze)
    const strength = visibility.mul(flicker).mul(mix(1, .58, scalar('daylight'))).mul(sparkle.z).mul(scalar('islandVisibility'))
    const minimum = scale.mul(.0065).clamp(3.5, 6)
    const size = scale.mul(.62).div(view.z.negate().max(1)).max(minimum).mul(sparkle.z.sqrt()).clamp(2, 20)
    material.vertexNode = strength.greaterThan(.006).select(billboard(view, size), vec4(2, 2, 2, 1))
    const radius = corner.length()
    const core = smoothstep(.06, .55, radius).oneMinus()
    const halo = smoothstep(.05, 1, radius).oneMinus()
    const color = mix(attribute<'vec3'>('glowColor', 'vec3'), attribute<'vec3'>('glowCore', 'vec3'), core)
    material.fragmentNode = vec4(color, strength.toVarying().mul(halo.mul(halo).mul(.26).add(core.mul(.74))))
  }
  return material
}

/** Reuse the emitters' float arrays and upload the active range only when their layout changes. */
class Billboards {
  private readonly geometry = new InstancedBufferGeometry()
  private readonly attributes
  readonly mesh

  constructor(private readonly source: Emitter, fire: boolean) {
    this.geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    this.geometry.setIndex([0, 1, 2, 0, 2, 3])
    this.attributes = Object.entries(source.geometry.attributes).map(([name, original]) => {
      if (!('version' in original)) throw new Error('Interleaved point attributes cannot be used as particle instances.')
      const view = new InstancedBufferAttribute(original.array, original.itemSize)
      this.geometry.setAttribute(name === 'position' ? 'center' : name, view)
      return { original, view, version: original.version }
    })
    this.mesh = new Mesh(this.geometry, moteMaterial(source.material, fire))
  }

  update() {
    const count = this.source.geometry.drawRange.count
    this.geometry.instanceCount = count
    for (const attr of this.attributes) {
      if (attr.original.version === attr.version) continue
      attr.version = attr.original.version
      attr.view.clearUpdateRanges()
      attr.view.addUpdateRange(0, count * attr.view.itemSize)
      attr.view.needsUpdate = true
    }
    return this.mesh
  }

  dispose() {
    this.geometry.dispose()
    this.mesh.material.dispose()
  }
}

export class WebGpuMotes {
  private readonly emitters = new Map<Object3D, Billboards>()
  private readonly materials = new Map([
    [TORCH_FLAME, torchLayer(false)],
    [TORCH_GLOW, torchLayer(true)],
    [FUNNEL_SMOKE, funnelSmoke()],
  ])

  constructor(fire: FireEffects, lights: DistantLights) {
    this.emitters.set(fire.object, new Billboards(fire.object, true))
    this.emitters.set(lights.object, new Billboards(lights.object, false))
  }

  mesh(object: Object3D) {
    return this.emitters.get(object)?.update()
  }

  material(source: Material) { return this.materials.get(source.name) }

  dispose() {
    for (const emitter of this.emitters.values()) emitter.dispose()
    this.emitters.clear()
    for (const material of this.materials.values()) material.dispose()
    this.materials.clear()
  }
}
