import {
  BackSide, BufferGeometry, Color, DataTexture, Float32BufferAttribute, Group, LinearFilter,
  Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3,
} from 'three'
import { smoothstep } from 'slop3.js/animation/interpolation'
import { hashAt, noise } from '../world/noise'

const backdrop = { transparent: true, depthWrite: false, fog: false, toneMapped: false }

/** A faint inclined star band over the black sky, with a little reflected light near the horizon. */
function firmament() {
  const globe = new SphereGeometry(1, 120, 64)
  const position = globe.attributes.position
  const colors = new Float32BufferAttribute(new Float32Array(position.count * 3), 3)
  const night = new Color(0x030615), horizon = new Color(0x263855), band = new Color(0x36437e)
  const rgb = new Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const dust = noise(x * 9 + z, y * 11, 112) * .75 + noise(x * 25, z * 25, 322) * .25
    const stripe = Math.abs(x * .42 + y + z * .5 + (dust - .5) * .18)
    rgb.copy(night).lerp(horizon, smoothstep(.3, -.14, y)).lerp(band, smoothstep(.24, 0, stripe) * dust * .48)
    colors.setXYZ(i, rgb.r, rgb.g, rgb.b)
  }
  globe.setAttribute('color', colors)
  return new Mesh(globe, new MeshBasicMaterial({ ...backdrop, side: BackSide, vertexColors: true }))
}

/** Tiny camera-facing diamonds on the celestial sphere, batched into one mesh. */
function stars() {
  const positions: number[] = [], colors: number[] = []
  const normal = new Vector3(), east = new Vector3(), north = new Vector3()
  for (let i = 0; i < 5200; i++) {
    const y = hashAt(i, 1, 0, 703) * 1.65 - .65
    const angle = hashAt(i, 2, 0, 703) * 2 * Math.PI
    const side = Math.sqrt(1 - y * y)
    normal.set(side * Math.sin(angle), y, side * Math.cos(angle))
    const bright = hashAt(i, 3, 0, 703) ** 5
    const size = .00105 + bright * .0019
    east.set(Math.cos(angle), 0, -Math.sin(angle)).multiplyScalar(size)
    north.crossVectors(normal, east).multiplyScalar(1 + .6 * bright)
    const hue = i % 11 === 0 ? 0xffd5aa : i % 3 === 0 ? 0x94caff : 0xe6eaff
    const tint = new Color(hue).multiplyScalar(.25 + .75 * bright)
    for (const [a, b] of [[-1, 0], [0, 1], [1, 0], [-1, 0], [1, 0], [0, -1]]) {
      positions.push(normal.x + a * east.x + b * north.x, y + b * north.y, normal.z + a * east.z + b * north.z)
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new Float32BufferAttribute(positions, 3))
  mesh.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return new Mesh(mesh, new MeshBasicMaterial({ ...backdrop, vertexColors: true }))
}

/** Project a sunlit ocean world onto a disc. Sample the cloud bands and coastlines on its curved surface. */
function planet() {
  const size = 512
  const pixels = new Uint8ClampedArray(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size + .5) / size - .5) * 2.4, y = ((Math.floor(i / size) + .5) / size - .5) * 2.4
    const r = Math.hypot(x, y)
    if (r > 1) {
      pixels.set([97, 190, 255, 202 * Math.exp((1 - r) * 28)], i * 4)
      continue
    }
    const z = Math.sqrt(1 - r * r)
    const u = Math.atan2(x, z), v = Math.asin(y)
    const light = smoothstep(-.19, .8, -.8 * x + .47 * y + .33 * z)
    const fine = noise(u * 64, v * 49, 87)
    const coast = noise(u * 2.9, v * 3.8, 151) * .61 + noise(u * 10, v * 9, 23) * .25 + fine * .14
    const land = smoothstep(.53, .58, coast)
    const currents = v + .075 * Math.sin(u * 5 + v * 6) + .1 * noise(u * 8, v * 4, 34)
    const cloud = smoothstep(.52, .78, noise(u * 4, currents * 17, 7) * .65 + noise(u * 17, currents * 51, 24) * .24 + fine * .11)
    const rim = r ** 14, haze = (cloud + .69 * rim) * (43 + 133 * light)
    pixels.set([9 + (15 + land * 76) * light + haze, 23 + (68 + coast * 66 + land * 51) * light + haze + rim * 44,
      57 + (151 - land * 87) * light + haze + rim * 85, 255], i * 4)
  }
  const map = new DataTexture(new Uint8Array(pixels.buffer), size, size)
  map.colorSpace = SRGBColorSpace
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  const globe = new Mesh(new PlaneGeometry(.40, .40), new MeshBasicMaterial({ ...backdrop, map }))
  globe.position.set(-.86, .51, -1).setLength(.81)
  globe.lookAt(0, 0, 0)
  return globe
}

export class OrbitalSky {
  readonly object = new Group()
  private readonly layers = [firmament(), stars(), planet()]

  constructor() {
    this.object.renderOrder = -100
    this.layers.forEach((layer, index) => {
      layer.renderOrder = index - 100
      this.object.add(layer)
    })
  }

  update(eye: Vector3, far: number, strength: number) {
    this.object.visible = strength > 0
    if (!this.object.visible) return
    this.object.position.copy(eye)
    this.object.scale.setScalar(far * .91)
    for (const layer of this.layers) layer.material.opacity = strength
  }
}
