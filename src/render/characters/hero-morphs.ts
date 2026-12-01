import { Float32BufferAttribute, MathUtils } from 'three'
import type { BufferGeometry, Mesh } from 'three'
import type { Appearance } from '../../characters/appearance'

type Features = Appearance['features']
type Delta = readonly [number, number, number]

/** Signed weights for the relative shape keys, in the editor's catalog order. */
export function heroMorphWeights(f: Features, ox: boolean) {
  return {
    skull: [0, .6, -.95, 1, .35, -.3][f.head],
    jaw: [0, -.3, -.45, .65, -1, 1][f.head],
    noseWidth: [-.65, 0, 1, -.4, -.2][f.nose],
    noseTip: [-.4, 0, .2, -.95, 1][f.nose],
    lips: [0, .2, -.9, 1, .12, .75, -.1, -.65][f.mouth],
    smile: [0, 1, .1, .05, -.85, -.5, .8, -.35][f.mouth],
    sneer: f.mouth === 6 ? 1 : 0,
    aperture: [0, -.8, 1, -.35, -.55, -.25, -.45, -.7, .3][f.eyes],
    tilt: [0, .1, 0, .5, .7, 1, -.6, -.4, -.2][f.eyes],
    brow: [0, -.4, .8, .5, .25, -.7][f.brows],
    browArch: [[0, -.15, .3, -.6, -.7, -.9, .45, -.35, .1][f.eyes], -.55, 1, -.8, .2, .05][f.brows],
    relief: f.traits - 1,
    maneHeight: ox ? [-1, -.65, -.2, 1, .25, .35, .9, .55, .7][f.hair] : 0,
    maneWidth: ox ? [-.6, -.25, .5, -.7, -.4, 1, -.45, .75, .15][f.hair] : 0,
    hornSpan: ox ? [0, -.95, -.5, -.3, .8, .4][f.beard] : 0,
    hornRise: ox ? [0, -.75, .7, 1, -.6, .8][f.beard] : 0,
  }
}

const bell = (distance: number) => Math.exp(-distance * distance)

/** Follow the narrowing pelt from the withers to the poll between the ears and horn roots. */
function oxMane(x: number, y: number, z: number) {
  const halfWidth = MathUtils.lerp(.25, .14, MathUtils.smoothstep(y, 1.43, 1.55))
  const edge = 1 - MathUtils.smoothstep(Math.abs(x), halfWidth - .05, halfWidth)
  return edge * bell(x / .16) * MathUtils.smoothstep(y, 1.22, 1.47) * (1 - MathUtils.smoothstep(z, .08, .18))
}

/** Brush envelopes use the same rest-space landmarks as hero_bust.py and auerochse_body.py. */
function deltas(x: number, y: number, z: number, ox: boolean): Record<keyof ReturnType<typeof heroMorphWeights> | 'blink', Delta> {
  const ax = Math.abs(x)
  const eyeX = ox ? .112 : .036
  const eyeY = ox ? 1.58 : .158
  const dy = y - eyeY
  const eye = bell((ax - eyeX) / (ox ? .034 : .025)) * bell(dy / .025)
    * MathUtils.smoothstep(z, ox ? .14 : .055, ox ? .19 : .085)
  const noseY = ox ? 1.48 : .118
  const nose = bell(x / (ox ? .12 : .034)) * bell((y - noseY) / .042) * MathUtils.smoothstep(z, ox ? .22 : .085, ox ? .30 : .11)
  const mouth = bell((y - (ox ? 1.433 : .071)) / .023) * bell(x / (ox ? .12 : .053))
    * MathUtils.smoothstep(z, ox ? .20 : .06, ox ? .28 : .095)
  const brow = bell((ax - eyeX) / .045) * bell((dy - .027) / .016) * MathUtils.smoothstep(z, ox ? .12 : .045, ox ? .17 : .08)
  const head = ox ? Math.max(MathUtils.smoothstep(z, .02, .15), MathUtils.smoothstep(y, 1.46, 1.58)) : 1
  const skull = ox ? head * MathUtils.smoothstep(y, 1.38, 1.56) : MathUtils.smoothstep(y, -.014, .085)
  const jaw = ox ? MathUtils.smoothstep(z, .035, .15) * bell((y - 1.46) / .054) : bell((y - .051) / .054)
  const mane = ox ? oxMane(x, y, z) : 0
  const horn = ox ? MathUtils.smoothstep(y, 1.61, 1.67) * Math.max(0, ax - .12) : 0
  return {
    skull: [x * .17 * skull, 0, 0], jaw: [x * .32 * jaw, 0, 0],
    noseWidth: [x * .7 * nose, 0, 0], noseTip: [0, -.014 * nose, .022 * nose],
    lips: [x * .58 * mouth, 0, 0], smile: [0, ax * .49 * mouth, 0], sneer: [0, x * .45 * mouth, 0],
    aperture: [0, dy * .8 * eye, 0], tilt: [0, (ax - eyeX) * .6 * eye, 0],
    brow: [0, brow * .012, brow * .008], browArch: [0, (ax - eyeX) * brow * .5, 0],
    relief: [0, 0, .014 * (brow + nose)],
    maneHeight: [0, .09 * mane, -.034 * mane], maneWidth: [x * .7 * mane, 0, 0],
    hornSpan: [Math.sign(x) * horn * .63, 0, 0], hornRise: [0, horn * .48, horn * .31],
    blink: [0, -dy * 1.45 * eye, -.007 * eye],
  }
}

/** Build shared relative targets once during GLB import; individual meshes own only their weights. */
export function prepareHeroMorphs(geometry: BufferGeometry, anatomy: 'human' | 'ox' | 'gnome', accessory = false) {
  const ox = anatomy === 'ox', funkling = anatomy === 'gnome'
  const positions = geometry.getAttribute('position')
  const buffers = new Map<string, Float32Array>()
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i)
    if ((ox && y < 1.2) || (funkling && y < 1.37)) continue
    const offsets = funkling ? deltas(x / 1.85, (y - 1.381) / 1.2, z / 1.65, false) : deltas(x, y, z, ox)
    if (funkling) {
      const ear = MathUtils.smoothstep(Math.abs(x), .145, .25) * bell((y - 1.56) / .09)
      offsets.relief = [Math.sign(x) * .034 * ear, .023 * ear, .013 * ear]
    }
    for (const [name, delta] of Object.entries(offsets)) {
      if (accessory && name !== 'skull' && name !== 'jaw') continue
      if (delta.every(value => Math.abs(value) < .00001)) continue
      let buffer = buffers.get(name)
      if (!buffer) buffers.set(name, buffer = new Float32Array(positions.count * 3))
      buffer.set(delta, i * 3)
    }
  }
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = Array.from(buffers, ([name, values]) => {
    const attribute = new Float32BufferAttribute(values, 3)
    attribute.name = name
    return attribute
  })
}

export function applyHeroMorphs(mesh: Mesh, features: Features, ox: boolean) {
  for (const [name, weight] of Object.entries(heroMorphWeights(features, ox))) {
    const index = mesh.morphTargetDictionary?.[name]
    if (index !== undefined) mesh.morphTargetInfluences![index] = weight
  }
}
