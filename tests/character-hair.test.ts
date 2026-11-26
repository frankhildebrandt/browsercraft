import { Color, Mesh, Raycaster, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { changeFolk, decodeAppearance, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { hairColors, hairstyles, legacyFeatureKeys } from '../src/characters/catalog'
import { headwearCatalog, headwearPiece } from '../src/characters/headwear-catalog'
import { characterModel, disposeCharacter } from '../src/render/characters/character-model'
import { headGear } from '../src/render/characters/gear-mesh'
import { characterHead } from '../src/render/characters/head'
import { PixelMesh } from '../src/render/characters/pixel-mesh'

const gear = { primary: 23, secondary: 20, trim: 9, pattern: 3 }
const hairMesh = (model: ReturnType<typeof characterModel>) => model.getObjectByName('Frisur') as Mesh | undefined
const headMesh = (model: ReturnType<typeof characterModel>) => model.getObjectByName('Kopf')!.children[0] as Mesh

test('the two old hairstyle bytes and the appended knot use the existing character-code layouts', () => {
  expect(hairstyles.slice(0, 8)).toEqual(['Kahl', 'Kurz', 'Scheitel', 'Stachelkamm', 'Zopf', 'Schulterlang', 'Dutt', 'Doppelflechten'])
  expect(hairstyles[8]).toBe('Drehknoten')
  const appearance = defaultAppearance()
  const readHair = (code: string) => code.slice(4 + legacyFeatureKeys.indexOf('hair') * 2, 6 + legacyFeatureKeys.indexOf('hair') * 2)
  for (const cut of [3, 7, 8]) {
    appearance.features.hair = cut
    const code = encodeAppearance(appearance)
    expect(code).toMatch(/^ww3-/)
    expect(readHair(code)).toBe(`0${cut}`)
    expect(decodeAppearance(code)).toEqual(appearance)
    appearance.features.brows = 1
    expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
    appearance.features.brows = 0
  }
  const legacy = '000102020007000001010101020202030b'
  expect(decodeAppearance('ww1-' + legacy + '0000000000'.repeat(9))?.features.hair).toBe(7)
})

test.each([[0, 3, 0], [4, 2, 1], [5, 5, 1], [7, 4, 0], [10, 1, 1], [15, 5, 0]])(
  'folk %i and head %i retain a clear brow, both long braids and three silhouettes', (folk, form, presentation) => {
    const appearance = defaultAppearance()
    changeFolk(appearance, folk)
    Object.assign(appearance.features, { traits: 2, head: form, presentation, hairColor: 12 })
    const head = characterHead(appearance)
    const silhouettes = new Set<string>()
    for (const cut of [3, 7, 8]) {
      appearance.features.hair = cut
      const model = characterModel(appearance)
      const hair = hairMesh(model)!
      expect(hair).toBeInstanceOf(Mesh)
      expect(hair.parent?.name).toBe('Kopf')
      const { position, normal, color } = hair.geometry.attributes
      const dyed = new Color(hairColors[12][1])
      let dyedVertices = 0, sloped = 0
      const tailSides = new Set<number>()
      for (let i = 0; i < position.count; i++) {
        const rgb = new Color().fromBufferAttribute(color, i)
        if (Math.abs(rgb.r - dyed.r) + Math.abs(rgb.g - dyed.g) + Math.abs(rgb.b - dyed.b) < .0001) dyedVertices++
        if (Math.max(Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))) < .98) sloped++
        if (position.getY(i) < -head.height * .07) tailSides.add(Math.sign(position.getX(i)))
      }
      expect(dyedVertices).toBeGreaterThan(40)
      expect(sloped).toBeGreaterThan(300)
      if (cut === 7) expect(tailSides).toEqual(new Set([-1, 1]))
      else expect(tailSides.size).toBe(0)
      for (const x of [-.22, 0, .22]) {
        const eye = new Vector3(head.width * x, head.height * .59, 2)
        expect(new Raycaster(eye, new Vector3(0, 0, -1)).intersectObject(hair)[0]?.point.z ?? -1)
          .toBeLessThan(head.surface.frontAt(eye.x, eye.y))
      }
      silhouettes.add(position.array.join(','))
      disposeCharacter(model)
    }
    expect(silhouettes.size).toBe(3)
  },
)

test('covered hairstyles keep only the flattened hairline and braids under shallow caps, the open wreath keeps the full style', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 4)
  appearance.features.head = 2
  const head = characterHead(appearance)
  for (const { kind } of headwearCatalog) {
    appearance.gear.head = { ...gear, piece: headwearPiece(kind) }
    const mount = new PixelMesh()
    headGear({ ...head, mesh: mount }, appearance.gear.head)
    const cap = mount.mesh()
    for (const cut of [3, 7, 8]) {
      appearance.features.hair = cut
      const model = characterModel(appearance)
      const hair = hairMesh(model)
      if (kind === 'reed') expect(hair, 'the open wreath leaves the hairstyle visible').toBeDefined()
      else if (['linen', 'brim'].includes(kind)) {
        expect(hair).toBeDefined()
        hair!.geometry.computeBoundingBox()
        const box = hair!.geometry.boundingBox!
        expect(box.max.y).toBeLessThan(head.height * 1.018)
        expect(box.min.y < 0).toBe(cut === 7)
        const points = hair!.geometry.attributes.position
        const ray = new Raycaster()
        for (let i = 0; i < points.count; i += 9) {
          const y = points.getY(i)
          if (y < head.height * .972) continue
          ray.set(new Vector3(points.getX(i), 2, points.getZ(i)), new Vector3(0, -1, 0))
          expect(ray.intersectObject(cap)[0]?.point.y ?? 0).toBeGreaterThan(y)
        }
      } else expect(hair, kind).toBeUndefined()
      disposeCharacter(model)
    }
    cap.geometry.dispose()
  }
})

test.each([[4, 2, 7], [5, 3, 3], [7, 5, 3], [10, 1, 8]])(
  'hair stays behind the visible ear or horn silhouette of folk %i', (folk, form, cut) => {
    const appearance = defaultAppearance()
    changeFolk(appearance, folk)
    Object.assign(appearance.features, { traits: 2, head: form, hair: cut })
    const head = characterHead(appearance)
    const model = characterModel(appearance)
    const ray = new Raycaster()
    // The buffalo's horns rise from the temples and curve back inward.
    const levels = folk === 4 ? [.45, .51, .58, .65]
      : folk === 5 ? [1.015, 1.05, 1.09, 1.14, 1.18, 1.22] : [1.05, 1.15, 1.25, 1.35, 1.45]
    const widths = folk === 4 ? [.52, .62, .72, .82]
      : folk === 5 ? [.61, .66, .71, .75, .79, .83, .87, .91] : [.26, .39, .52, .65, .78]
    let hits = 0
    for (const height of levels) for (const width of widths) for (const sign of [-1, 1]) {
      ray.set(new Vector3(sign * head.width * width, head.height * height, 2), new Vector3(0, 0, -1))
      const trait = ray.intersectObject(headMesh(model))[0]
      if (!trait) continue
      const hair = ray.intersectObject(hairMesh(model)!)[0]
      if (hair) expect(hair.point.z).toBeLessThan(trait.point.z)
      hits++
    }
    expect(hits).toBeGreaterThan(8)
    head.hairMesh?.geometry.dispose()
    disposeCharacter(model)
  },
)

test.each([[4, 2, 1], [7, 5, 0]])('the fitted plait scalp covers the back of the crown on folk %i', (folk, form, presentation) => {
  const appearance = defaultAppearance()
  changeFolk(appearance, folk)
  Object.assign(appearance.features, { head: form, presentation, hair: 7 })
  const head = characterHead(appearance)
  const skull = head.mesh.mesh()
  const ray = new Raycaster()
  for (const y of [.83, .855, .88, .905]) for (const x of [-.18, -.14, 0, .14, .18]) {
    ray.set(new Vector3(x * head.width, y * head.height, -2), new Vector3(0, 0, 1))
    const skin = ray.intersectObject(skull)[0]
    const hair = ray.intersectObject(head.hairMesh!)[0]
    expect(hair.point.z).toBeLessThan(skin.point.z)
  }
  skull.geometry.dispose()
  head.hairMesh!.geometry.dispose()
})

test('the ninth hair setting becomes a distinct mushroom crown and survives switching folk', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 13)
  appearance.features.hair = 8
  const restored = decodeAppearance(encodeAppearance(appearance))!
  const coiled = characterModel(restored)
  expect(hairMesh(coiled)).toBeUndefined()
  restored.features.hair = 7
  const wide = characterModel(restored)
  expect(headMesh(coiled).geometry.attributes.position.array).not.toEqual(headMesh(wide).geometry.attributes.position.array)
  restored.features.hair = 8
  changeFolk(restored, 10)
  const horned = characterModel(restored)
  expect(hairMesh(horned)).toBeDefined()
  for (const model of [coiled, wide, horned]) disposeCharacter(model)
})
