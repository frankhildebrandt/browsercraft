import { BackSide, BoxGeometry, Data3DTexture, Group, LinearFilter, Mesh, RedFormat, RepeatWrapping, ShaderMaterial, Vector2, Vector3 } from 'three'
import { STREET_HALF_LENGTH, STREET_HALF_WIDTH, type CloudStreet } from '../game/cloud-streets'
import type { Vec3 } from '../world/grid'
import { hashAt } from '../world/noise'
import type { WeatherFrame } from '../world/weather'
import type { Atmosphere } from './environment'
import { cloudLayers } from './cloud-layers'
import { cloudVolumeFragment, cloudVolumeVertex } from './cloud-volumes-shader'

const DECK_RANGE = 3800
const STREET_LIMIT = 10
const box = new BoxGeometry(2, 2, 2)
let noise: Data3DTexture | undefined

export interface CloudSunlight {
  cloudNoise: { value: Data3DTexture }
  solarCloudDeck: { value: Vector3 }
}

function noiseVolume() {
  const size = 64
  const bytes = new Uint8Array(size ** 3)
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    bytes[x + size * (y + z * size)] = Math.floor(hashAt(x, y, z, 71391) * 256)
  }
  const texture = new Data3DTexture(bytes, size, size, size)
  texture.format = RedFormat
  texture.minFilter = texture.magFilter = LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping
  texture.needsUpdate = true
  return texture
}

class CloudBox {
  private readonly uniforms = {
    cloudNoise: { value: noise ??= noiseVolume() },
    cloudCenter: { value: new Vector3() },
    cloudHalfSize: { value: new Vector3() },
    cloudAxis: { value: new Vector2(1, 0) },
    cloudStreet: { value: false },
    cloudCover: { value: 0 },
    cloudWeight: { value: 0 },
    cloudOffset: { value: 0 },
  }
  readonly mesh

  constructor(air: Atmosphere, steps: { value: number }, street = false) {
    const { cloudDrift, skyOrigin, worldSunDirection, solarWarmth, solarCloudLight, daylight, stormFlash, weatherMist, ash, mistColor } = air
    this.uniforms.cloudStreet.value = street
    this.mesh = new Mesh(box, new ShaderMaterial({
      name: 'Browsercraft volumetric clouds', side: BackSide, transparent: true, depthWrite: false,
      uniforms: { ...this.uniforms, cloudSteps: steps, cloudDrift, skyOrigin, worldSunDirection, solarWarmth, solarCloudLight,
        daylight, stormFlash, weatherMist, ash, mistColor },
      vertexShader: cloudVolumeVertex, fragmentShader: cloudVolumeFragment,
    }))
    this.mesh.frustumCulled = false
    this.mesh.visible = false
  }

  set(x: number, z: number, base: number, thickness: number, cover: number, weight: number, offset: number, street?: CloudStreet) {
    const { mesh, uniforms: u } = this
    mesh.visible = weight > .03 && cover > .025
    if (!mesh.visible) return
    mesh.position.set(x, base + thickness / 2, z)
    mesh.scale.set(street ? STREET_HALF_LENGTH : DECK_RANGE, thickness / 2, street ? STREET_HALF_WIDTH : DECK_RANGE)
    mesh.rotation.y = street ? Math.atan2(-street.south, street.east) : 0
    u.cloudAxis.value.set(street?.east ?? 1, street?.south ?? 0)
    u.cloudCenter.value.copy(mesh.position)
    u.cloudHalfSize.value.copy(mesh.scale)
    u.cloudCover.value = cover
    u.cloudWeight.value = weight
    u.cloudOffset.value = offset
  }
}

function distanceToStreet({ x, z, ceiling, east, south }: CloudStreet, [px, py, pz]: Vec3) {
  const dx = px - x, dz = pz - z
  return Math.hypot(Math.max(0, Math.abs(dx * east + dz * south) - STREET_HALF_LENGTH * .8),
    py - ceiling - 16, Math.max(0, Math.abs(dz * east - dx * south) - STREET_HALF_WIDTH * .7))
}

/** Share a small number of ray-marched cloud volumes across the game and its mirror view. */
export class VolumetricClouds {
  readonly object = new Group()
  readonly sunlight: CloudSunlight = {
    cloudNoise: { value: noise ??= noiseVolume() },
    solarCloudDeck: { value: new Vector3() },
  }
  private readonly steps = { value: 5 }
  private readonly decks: CloudBox[]
  private readonly streets: CloudBox[] = []

  constructor(private readonly air: Atmosphere) {
    this.decks = Array.from({ length: 2 }, () => new CloudBox(air, this.steps))
    this.object.add(...this.decks.map(({ mesh }) => mesh))
  }

  get texture() { return this.sunlight.cloudNoise.value }
  get sample() { return this.decks[0].mesh }

  update([x, , z]: Vec3, weather: WeatherFrame, detail: number, visible: boolean) {
    this.object.visible = visible
    if (!visible) {
      this.sunlight.solarCloudDeck.value.set(0, 0, 0)
      return
    }
    this.steps.value = detail > 1 ? 12 : detail > 0 ? 8 : 5
    const layers = cloudLayers(weather)
    const lower = layers[0]
    this.sunlight.solarCloudDeck.value.set(lower.base, lower.thickness, lower.cover)
    for (const [i, { base, thickness, cover, weight }] of layers.entries()) {
      this.decks[i].set(x, z, base, thickness, cover, weight, i * 21.29)
    }
  }

  setStreets(streets: readonly CloudStreet[], eye: Vec3) {
    const nearby = streets.map(street => ({ street, distance: distanceToStreet(street, eye) }))
      .filter(({ distance }) => distance < 1600).sort((a, b) => a.distance - b.distance).slice(0, STREET_LIMIT)
    for (const [i, { street, distance }] of nearby.entries()) {
      let volume = this.streets[i]
      if (!volume) {
        volume = new CloudBox(this.air, this.steps, true)
        this.streets.push(volume)
        this.object.add(volume.mesh)
      }
      const { x, z, ceiling, strength } = street
      const fade = Math.min(1, (1600 - distance) / 260)
      volume.set(x, z, ceiling - 6, 41 + strength * 4, .68, fade * Math.min(1, strength / 2.9), (x * .024 + z * .013) % 64, street)
    }
    for (let i = nearby.length; i < this.streets.length; i++) this.streets[i].mesh.visible = false
  }

  clearStreets() { for (const { mesh } of this.streets) mesh.visible = false }
}
