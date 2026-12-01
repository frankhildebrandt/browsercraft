import { readFile, stat } from 'node:fs/promises'
import { AnimationMixer, Color, Mesh, Raycaster, SRGBColorSpace, Texture, TextureLoader, Vector3 } from 'three'
import type { BufferGeometry, MeshStandardMaterial, SkinnedMesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { changeFolk, defaultAppearance } from '../src/characters/appearance'
import { dyes, eyeColors, hairColors, skinColors } from '../src/characters/catalog'
import { characterMotionClip } from '../src/render/characters/character-motion'
import { followBlink } from '../src/render/characters/eye-blink'
import { heroMorphWeights } from '../src/render/characters/hero-morphs'

type Surface = Mesh<BufferGeometry, MeshStandardMaterial>
let hero: typeof import('../src/render/characters/hero-figure')
const requested = new Set<string>()
function shipped(url: string) {
  const file = url.slice(url.lastIndexOf('/') + 1)
  requested.add(file)
  return new URL('../public/characters/' + file, import.meta.url)
}

beforeEach(async () => {
  vi.resetModules()
  requested.clear()
  hero = await import('../src/render/characters/hero-figure')
  vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(async url => {
    const bytes = await readFile(shipped(url))
    return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  })
  vi.spyOn(TextureLoader.prototype, 'loadAsync').mockImplementation(async url => {
    const texture = new Texture<HTMLImageElement>()
    texture.name = shipped(url).pathname.split('/').pop()!
    return texture
  })
})
afterEach(() => vi.restoreAllMocks())

function wayfarer(hair: number, beard: number, presentation = 0) {
  const appearance = defaultAppearance()
  changeFolk(appearance, 0)
  Object.assign(appearance.features, { presentation, hair, beard, head: 5, nose: 4, mouth: 6, brows: 2, eyes: 5, traits: 2 })
  return appearance
}

function triangles(mesh: Mesh) {
  return (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3
}

function uniforms(material: MeshStandardMaterial) {
  type Compile = Parameters<MeshStandardMaterial['onBeforeCompile']>
  const shader = { uniforms: {}, fragmentShader: '', vertexShader: '' } as Compile[0]
  material.onBeforeCompile(shader, {} as Compile[1])
  return shader.uniforms
}

test.each([0, 1])('wayfarer %i wears the painted body atlas on the body and both first-person hands', async presentation => {
  const appearance = wayfarer(0, 0, presentation)
  const figure = await hero.heroFigure(appearance)
  const body = figure.getObjectByName('Heldenfigur') as Surface
  expect(uniforms(body.material).regionColors.value).toEqual(Array(4).fill(new Color(1, 1, 1)))
  for (const side of [-1, 1]) {
    const hand = await hero.heroViewHand(appearance, side, 'grip')
    expect(hand.material.map).toBe(body.material.map)
    expect(hand.material.map?.name).toBe(`wegmensch-${presentation}-schatten.webp`)
    expect(hand.material.map?.colorSpace).toBe(SRGBColorSpace)
    expect(hand.material.normalMap?.name).toBe(`wegmensch-${presentation}-normal.webp`)
  }
})

test.each([0, 1])('wayfarer %i has solid forearms between both cuffs and wrists', async presentation => {
  const figure = await hero.heroFigure(wayfarer(0, 0, presentation))
  const { geometry } = figure.getObjectByName('Heldenfigur') as SkinnedMesh
  const indices = geometry.index!, positions = geometry.attributes.position
  for (const side of [-1, 1]) {
    for (const height of [.96, .99, 1.02, 1.05]) {
      const xs: number[] = [], zs: number[] = []
      for (let i = 0; i < indices.count; i += 3) {
        for (let edge = 0; edge < 3; edge++) {
          const a = indices.getX(i + edge), b = indices.getX(i + (edge + 1) % 3)
          const ay = positions.getY(a), by = positions.getY(b)
          if ((ay < height) === (by < height)) continue
          const t = (height - ay) / (by - ay)
          const x = positions.getX(a) + t * (positions.getX(b) - positions.getX(a))
          if (side * x <= (presentation ? .22 : .24)) continue
          xs.push(x)
          zs.push(positions.getZ(a) + t * (positions.getZ(b) - positions.getZ(a)))
        }
      }
      expect(Math.max(...xs) - Math.min(...xs), `arm width at ${height} m`).toBeGreaterThan(.04)
      expect(Math.max(...zs) - Math.min(...zs), `arm depth at ${height} m`).toBeGreaterThan(.04)
    }
  }
})

test.each([0, 1])('wayfarer %i and every sculpted hairstyle and beard fit their rendering budgets', async presentation => {
  for (let hair = 1; hair <= 8; hair++) {
    const beard = 2 + (hair % 4)
    const appearance = wayfarer(hair, beard, presentation)
    const figure = await hero.heroFigure(appearance)
    const head = figure.getObjectByName('Modellierter Kopf') as Mesh
    const body = figure.getObjectByName('Heldenfigur') as Mesh
    expect(head).toBeInstanceOf(Mesh)
    expect(triangles(body) + triangles(head)).toBeLessThanOrEqual(12_000)
    for (const name of [`Haar_${hair}`, `Bart_${beard}`]) {
      const part = head.parent!.getObjectByName(name) as Mesh
      expect(part, name).toBeInstanceOf(Mesh)
      expect(triangles(part), name).toBeLessThanOrEqual(2500)
      expect(part.geometry.attributes.position.count, name).toBeLessThan(2 * triangles(part))
      expect(part.morphTargetDictionary?.skull).toBeDefined()
    }
    for (const [name, weight] of Object.entries(heroMorphWeights(appearance.features, false))) {
      if (weight !== 0) expect(head.morphTargetInfluences?.[head.morphTargetDictionary![name]], name).toBe(weight)
    }
    followBlink(head)!.advance(2.32)
    expect(head.morphTargetInfluences?.[head.morphTargetDictionary!.blink]).toBe(1)
  }
})

test("the ferrywoman's portrait keeps neighbouring face triangles on shared UV charts", async () => {
  const figure = await hero.heroFigure(wayfarer(0, 0, 1))
  const head = figure.getObjectByName('Modellierter Kopf') as Mesh
  // Splitting the face into individual tiny triangles breaks the painted lids and triples the vertex payload.
  expect(head.geometry.attributes.position.count).toBeLessThan(triangles(head))
})

test('all ferrywoman hair choices cover the crown and temples, and her bun sits at the nape', async () => {
  const center = new Vector3(0, .15, .01)
  for (let style = 1; style <= 8; style++) {
    const figure = await hero.heroFigure(wayfarer(style, 0, 1))
    const skull = new Mesh((figure.getObjectByName('Modellierter Kopf') as Mesh).geometry)
    const hair = new Mesh((figure.getObjectByName(`Haar_${style}`) as Mesh).geometry)
    for (const [azimuth, polar] of [[0, .3], [-.55, .65], [.55, .65], [-1.4, 1.15], [1.4, 1.15], [2.4, .8]]) {
      const direction = new Vector3(Math.sin(azimuth) * Math.sin(polar), Math.cos(polar), Math.cos(azimuth) * Math.sin(polar))
      const ray = new Raycaster(center.clone().addScaledVector(direction, .4), direction.negate())
      const skin = ray.intersectObject(skull)[0], visibleHair = ray.intersectObject(hair)[0]
      expect(visibleHair?.distance ?? Infinity, `hair ${style} at ${azimuth}/${polar}`).toBeLessThan(skin.distance)
    }
  }
  const figure = await hero.heroFigure(wayfarer(6, 0, 1))
  const hair = figure.getObjectByName('Haar_6') as Mesh
  const position = hair.geometry.attributes.position
  let back = 0, knotHeight = 0
  for (let i = 0; i < position.count; i++) {
    if (position.getZ(i) < back) {
      back = position.getZ(i)
      knotHeight = position.getY(i)
    }
  }
  expect(knotHeight).toBeLessThan(.17)
  expect(back).toBeLessThan(-.14)
})

async function largestPart(presentation: number, kind: string, choices: number[]) {
  const sizes = await Promise.all(choices.map(async choice => {
    const path = new URL(`../public/characters/wegmensch-${presentation}-${kind}-${choice}.glb`, import.meta.url)
    return { choice, bytes: (await stat(path)).size }
  }))
  return sizes.reduce((largest, part) => part.bytes > largest.bytes ? part : largest).choice
}

test.each([0, 1])('a cold load of wayfarer %i with the largest hairstyle and beard downloads at most two megabytes', async presentation => {
  const hair = await largestPart(presentation, 'haar', [1, 2, 3, 4, 5, 6, 7, 8])
  const beard = await largestPart(presentation, 'bart', [2, 3, 4, 5])
  await hero.heroFigure(wayfarer(hair, beard, presentation))
  const accessories = [...requested].filter(file => /-(haar|bart)-/.test(file))
  expect(accessories.sort()).toEqual([`wegmensch-${presentation}-bart-${beard}.glb`, `wegmensch-${presentation}-haar-${hair}.glb`])
  const files = await Promise.all([...requested].map(file => stat(new URL('../public/characters/' + file, import.meta.url))))
  expect(files.reduce((sum, file) => sum + file.size, 0)).toBeLessThanOrEqual(2_000_000)
})

test.each([0, 1])('wayfarer %i renders stubble and facial markings without downloading hair meshes', async presentation => {
  const look = wayfarer(0, 1, presentation)
  Object.assign(look.features, { skin: 6, iris: 3, hairColor: 2, beardColor: 4, paint: 11, markings: 7 })
  const stubble = await hero.heroFigure(look)
  const head = stubble.getObjectByName('Modellierter Kopf') as Surface
  const face = uniforms(head.material)
  expect(face.stubble.value).toBeGreaterThan(0)
  expect(face.regionColors.value).toEqual([skinColors[6][1], hairColors[2][1], eyeColors[3][1], hairColors[4][1]].map(hex => new Color(hex)))
  expect(face.marking.value).toBe(7)
  expect(face.ink.value).toEqual(new Color(dyes[11][1]))
  expect([...requested].some(file => /-(bart|haar|frisuren)-/.test(file))).toBe(false)
})

test('a failed haircut retries once for concurrent figures', async () => {
  await hero.heroFigure(wayfarer(0, 0))
  vi.mocked(GLTFLoader.prototype.loadAsync).mockRejectedValueOnce(new Error('Unterbrochen'))
  const appearance = wayfarer(2, 1)
  await expect(hero.heroFigure(appearance)).rejects.toThrow('Unterbrochen')
  const [first, second] = await Promise.all([hero.heroFigure(appearance), hero.heroFigure(appearance)])
  expect((first.getObjectByName('Haar_2') as Mesh).geometry).toBe((second.getObjectByName('Haar_2') as Mesh).geometry)
  const calls = vi.mocked(GLTFLoader.prototype.loadAsync).mock.calls.filter(([url]) => url.endsWith('-haar-2.glb'))
  expect(calls).toHaveLength(2)
})

const nearSleeve = (v: Vector3) => v.y > 1.06 && v.y < 1.28 && Math.abs(v.x) > .18 && Math.abs(v.x) < .33
const nearSeat = (v: Vector3) => v.y > .60 && v.y < 1 && Math.abs(v.x) < .18
const strides = [
  { part: 'male sleeve', presentation: 0, includes: (a: Vector3, b: Vector3) => nearSleeve(a) && nearSleeve(b) },
  { part: 'female sleeve', presentation: 1, includes: (a: Vector3, b: Vector3) => nearSleeve(a) && nearSleeve(b) },
  { part: 'ferrywoman’s apron and trouser seams', presentation: 1,
    includes: (a: Vector3, b: Vector3) => nearSeat(a) && nearSeat(b) && a.distanceTo(b) < .035 },
]

test.each(strides)('the $part deforms continuously through a running stride', async ({ presentation, includes }) => {
  const appearance = wayfarer(0, 0, presentation)
  const figure = await hero.heroFigure(appearance)
  const body = figure.getObjectByName('Heldenfigur') as SkinnedMesh
  const indices = body.geometry.index!
  const positions = body.geometry.attributes.position
  const rest = Array.from({ length: positions.count }, (_, i) => new Vector3().fromBufferAttribute(positions, i))
  const mixer = new AnimationMixer(figure)
  const clip = characterMotionClip(appearance, 'Run')
  mixer.clipAction(clip).play()
  let maxStretch = 0
  for (let frame = 0; frame < 8; frame++) {
    mixer.setTime(clip.duration * frame / 8)
    figure.updateMatrixWorld(true)
    const posed = rest.map((_, i) => body.getVertexPosition(i, new Vector3()))
    for (let i = 0; i < indices.count; i += 3) {
      for (let edge = 0; edge < 3; edge++) {
        const a = indices.getX(i + edge), b = indices.getX(i + (edge + 1) % 3)
        if (!includes(rest[a], rest[b])) continue
        maxStretch = Math.max(maxStretch, posed[a].distanceTo(posed[b]) - rest[a].distanceTo(rest[b]))
      }
    }
  }
  expect(maxStretch).toBeGreaterThan(0)
  expect(maxStretch).toBeLessThan(.06)
})
