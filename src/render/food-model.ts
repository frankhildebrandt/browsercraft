import { ConeGeometry, CylinderGeometry, DataTexture, Group, Mesh, MeshStandardMaterial, RepeatWrapping, SphereGeometry } from 'three'
import type { BufferGeometry } from 'three'
import type { FoodPlant } from '../blocks/families/forage-block'

type Part = [geometry: BufferGeometry, material: MeshStandardMaterial,
  position: [number, number, number], scale: [number, number, number], tilt?: number]

const sphere = new SphereGeometry(1, 14, 10)
const stalk = new CylinderGeometry(1, 1, 1, 7)
const crown = new ConeGeometry(1, 1, 6)
const LEAF = '#4f8a45'
const STEM = '#7b5a35'
const GILL = '#e6d3ab'
const SPECKLE_SIZE = 32

/** A tiling grain of tiny dimples that keeps the simple food shapes from looking like polished plastic. */
function speckle() {
  const data = new Uint8Array(SPECKLE_SIZE * SPECKLE_SIZE * 4)
  let state = 0x2545f491
  for (let i = 0; i < data.length; i += 4) {
    state = Math.imul(state ^ state >>> 15, 0x2c1b3c6d) ^ Math.imul(state ^ state >>> 12, 0x297a2d39)
    data[i] = data[i + 1] = data[i + 2] = 96 + ((state >>> 0) % 160)
    data[i + 3] = 255
  }
  const texture = new DataTexture(data, SPECKLE_SIZE, SPECKLE_SIZE)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(2, 2)
  texture.needsUpdate = true
  return texture
}

const bump = speckle()
const surface = (color: string, roughness: number, bumpScale = .35) =>
  new MeshStandardMaterial({ color, roughness, bumpMap: bump, bumpScale })

/** The few primitive parts of each food silhouette, sized to rest in the closed first-person hand. */
function parts(food: FoodPlant): Part[] {
  const flesh = surface(food.color, .46)
  const leaf = surface(LEAF, .7)
  const stem = surface(STEM, .8)
  switch (food.shape) {
    case 'brush': return [
      [sphere, flesh, [-.05, .02, 0], [.075, .075, .075]], [sphere, flesh, [.055, .03, .02], [.07, .07, .07]],
      [sphere, flesh, [0, .1, -.01], [.068, .068, .068]], [sphere, flesh, [.01, .03, .075], [.062, .062, .062]],
      [sphere, leaf, [-.02, .165, -.03], [.06, .012, .035], .5],
    ]
    case 'pod': return [
      [sphere, flesh, [0, .06, 0], [.085, .13, .085], .35], [stalk, stem, [.04, .19, 0], [.012, .06, .012], .35],
    ]
    case 'mushroom': return [
      [stalk, surface(GILL, .75), [0, .02, 0], [.042, .13, .042]],
      [sphere, flesh, [0, .1, 0], [.12, .07, .12]], [sphere, surface(GILL, .75), [0, .088, 0], [.105, .03, .105]],
    ]
    case 'grain': return [-.5, 0, .5].flatMap((fan): Part[] => [
      [sphere, flesh, [fan * .07, .14, 0], [.03, .085, .03], -fan * .5],
      [stalk, stem, [fan * .025, .02, 0], [.008, .14, .008], -fan * .5],
    ])
    case 'rosette': return [
      [sphere, flesh, [0, .05, 0], [.1, .1, .1]], [crown, leaf, [0, .17, 0], [.055, .09, .055]],
    ]
    case 'cactus': return [
      [sphere, flesh, [0, .06, 0], [.075, .1, .075]], [crown, leaf, [0, .16, 0], [.03, .03, .03]],
    ]
  }
}

/** Build the first-person model of one food from a handful of primitives with a shared bumpy surface. */
export function foodModel(food: FoodPlant): Group {
  const model = new Group()
  for (const [geometry, material, position, scale, tilt = 0] of parts(food)) {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(...position)
    mesh.scale.set(...scale)
    mesh.rotation.z = tilt
    model.add(mesh)
  }
  model.name = food.name
  return model
}
