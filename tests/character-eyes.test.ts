import { Color, Mesh, Raycaster, Vector3 } from 'three'
import { expect, test, vi } from 'vitest'
import { changeFolk, decodeAppearance, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { eyeColors, eyes } from '../src/characters/catalog'
import { headwearPiece } from '../src/characters/headwear-catalog'
import { Avatars } from '../src/render/avatars'
import { characterModel, disposeCharacter } from '../src/render/characters/character-model'
import { blinkClosure, followBlink } from '../src/render/characters/eye-blink'
import { characterHead } from '../src/render/characters/head'
import { shade } from '../src/render/characters/pixel-mesh'

const eyeMesh = (model: ReturnType<typeof characterModel>) => {
  const object = model.getObjectByName('Augenlider')
  expect(object).toBeInstanceOf(Mesh)
  return object as Mesh
}

const put = (mesh: Mesh, half: number, shut: number) => {
  mesh.morphTargetInfluences![0] = half
  mesh.morphTargetInfluences![1] = shut
}

test.each([[9, 1, 1, 0], [15, 3, 0, 0], [15, 2, 1, 2]])(
  'folk %i has a convex globe above the socket while retaining both blink targets', (folk, form, presentation, style) => {
    const appearance = defaultAppearance()
    changeFolk(appearance, folk)
    Object.assign(appearance.features, { head: form, presentation, eyes: style })
    const head = characterHead(appearance)
    const eye = head.eyeMesh!
    const { eyeX, eyeY } = head.beast!
    const x = head.width * eyeX, y = head.height * eyeY
    const ray = new Raycaster(new Vector3(x, y, 2), new Vector3(0, 0, -1))
    const open = ray.intersectObject(eye)[0].point.z
    const depth = open - head.surface.frontAt(x, y)
    expect(depth / head.width).toBeGreaterThan(.019)
    expect(depth / head.width).toBeLessThan(.035)
    expect(eye.geometry.morphAttributes.position).toHaveLength(2)
    eye.geometry.dispose()
  },
)

test.each([[0, 3, 0], [1, 3, 0], [2, 2, 1], [3, 5, 0], [4, 2, 1], [5, 5, 1], [5, 2, 0],
  [6, 1, 0], [6, 2, 1], [7, 3, 0], [8, 2, 1], [9, 1, 1], [10, 0, 0], [11, 2, 1], [12, 3, 0],
  [13, 1, 1], [14, 3, 0], [15, 3, 0]])(
  'the fitted lids conceal the entire globe at full closure on folk %i and head %i', (folk, form, presentation) => {
    const appearance = defaultAppearance()
    changeFolk(appearance, folk)
    Object.assign(appearance.features, { head: form, presentation, eyes: 0, iris: 5 })
    const model = characterModel(appearance)
    const head = characterHead(appearance)
    const eye = eyeMesh(model)
    expect(eye.parent?.name).toBe('Kopf')
    const { geometry } = eye
    expect(geometry.morphAttributes.position).toHaveLength(2)
    const sloped = new Set<number>()
    const normal = geometry.attributes.normal
    for (let i = 0; i < normal.count; i++) {
      if (normal.getZ(i) > .10 && normal.getZ(i) < .96) sloped.add(Math.round(normal.getZ(i) * 1000))
    }
    expect(sloped.size).toBeGreaterThan(30)
    const ray = new Raycaster()
    const color = geometry.attributes.color
    const grave = head.anatomy === 'bone'
    const iris = head.beast?.lynx ? shade(eyeColors[5][1], .68).lerp(shade(0xae734a, .81), .33) : eyeColors[5][1]
    const white = head.beast ? (head.beast.lynx ? shade(iris, .43) : shade(iris, .66).lerp(shade(0xa68d76, .82), .51))
      : grave ? 0xb9aa99 : head.ox ? 0xbba78d : head.anatomy === 'stone' ? 0xc1b7a7 : 0xddd3c3
    const landmarks = head.human ?? head.elf ?? head.ox ?? head.tusked ?? head.compact ?? head.coastal ?? head.beast
    const eyeX = landmarks?.eyeX ?? .218
    const eyeY = landmarks?.eyeY ?? .575
    const opticalColors = [white, shade(white, .81), shade(iris, .59), iris,
      shade(iris, head.beast?.lynx ? 1.08 : grave ? 1.15 : 1.22), 0x242233,
      head.beast?.lynx ? 0xccaf8a : grave ? 0xd8c8ae : 0xf3e2c7]
      .map(color => new Color(color))
    const samples = () => {
      let eyeColorsShown = 0
      const position = geometry.attributes.position
      for (const side of [-1, 1]) {
        for (const u of [-.031, -.018, -.006, .006, .018, .031]) {
          for (const v of [-.039, -.023, -.010, 0, .015, .034, .048]) {
            const x = head.width * (side * eyeX + u), y = head.height * (eyeY + v)
            ray.set(new Vector3(x, y, 2), new Vector3(0, 0, -1))
            const hit = ray.intersectObject(eye)[0]
            if (!hit?.face) continue
            expect(position.getZ(hit.face.a)).toBeGreaterThan(head.surface.frontAt(x, y) - .016)
            const c = new Color().fromBufferAttribute(color, hit.face.a)
            if (opticalColors.some(({ r, g, b }) => Math.abs(c.r - r) + Math.abs(c.g - g) + Math.abs(c.b - b) < .0001)) eyeColorsShown++
          }
        }
      }
      return eyeColorsShown
    }
    const open = samples()
    put(eye, 1, 0)
    const half = samples()
    put(eye, 0, 1)
    expect(open).toBeGreaterThan(16)
    expect(half).toBeGreaterThan(3)
    expect(half).toBeLessThan(open)
    expect(samples()).toBe(0)
    disposeCharacter(model)
    head.eyeMesh?.geometry.dispose()
  },
)

test('a newly selected eye profile is appended, preserves the WW byte, and differs from the alert style', () => {
  expect(eyes.slice(0, 8)).toEqual(['Wach', 'Schmal', 'Groß', 'Streng', 'Finster', 'Zornig', 'Misstrauisch', 'Müde'])
  expect(eyes[8]).toBe('Sanft')
  const appearance = defaultAppearance()
  appearance.features.eyes = 0
  const alert = characterModel(appearance)
  appearance.features.eyes = 8
  appearance.features.brows = 2
  const relaxed = characterModel(appearance)
  const code = encodeAppearance(appearance)
  expect(code).toMatch(/^ww5-/)
  expect(decodeAppearance(code)).toEqual(appearance)
  expect(eyeMesh(alert).geometry.attributes.position.array).not.toEqual(eyeMesh(relaxed).geometry.attributes.position.array)
  const legacy = '000102020004000701010101020202030b'
  expect(decodeAppearance('ww1-' + legacy + '0000000000'.repeat(9))?.features.eyes).toBe(7)
  for (const model of [alert, relaxed]) disposeCharacter(model)
})

test('custom avatars blink across an idle-to-run transition and start open after a look change', () => {
  const appearance = defaultAppearance()
  const avatars = new Avatars()
  const frame = { avatar: encodeAppearance(appearance), pose: { position: [0, 0, 0] as [number, number, number], yaw: 0, pitch: 0 },
    motion: 'Idle' as const, strike: 0 }
  avatars.setLocal(frame)
  const pickEye = () => eyeMesh(avatars.object)
  const start = pickEye()
  const step = (dt: number) => avatars.update(dt, new Vector3())
  expect(start.morphTargetInfluences).toEqual([0, 0])
  let closed = false
  for (let i = 0; i < 380; i++) {
    if (i === 120) avatars.setLocal({ ...frame, motion: 'Run' })
    step(.01)
    if (i > 120 && start.morphTargetInfluences![1] > .98) closed = true
  }
  expect(closed).toBe(true)
  expect(start.morphTargetInfluences).toEqual([0, 0])
  appearance.gear.head = { piece: headwearPiece('storm'), primary: 13, secondary: 30, trim: 9, pattern: 2 }
  changeFolk(appearance, 4)
  avatars.setLocal({ ...frame, avatar: encodeAppearance(appearance), motion: 'Walk' })
  expect(pickEye()).not.toBe(start)
  expect(pickEye().morphTargetInfluences).toEqual([0, 0])
})

test('the blink has a short hold and a slower reopening with repeatable phase at different frame rates', () => {
  expect(blinkClosure(.05)).toBeCloseTo(.5)
  expect(blinkClosure(.10)).toBe(1)
  expect(blinkClosure(.121)).toBe(1)
  expect(blinkClosure(.232)).toBeCloseTo(.5)
  expect(blinkClosure(.342)).toBeCloseTo(0)
  const first = characterModel(defaultAppearance()), second = characterModel(defaultAppearance())
  const continuous = followBlink(first)!, stepped = followBlink(second)!
  continuous.advance(2.26)
  for (let i = 0; i < 226; i++) stepped.advance(.01)
  expect(eyeMesh(first).morphTargetInfluences![0]).toBeCloseTo(1)
  expect(eyeMesh(second).morphTargetInfluences![0]).toBeCloseTo(1)
  stepped.reset()
  expect(eyeMesh(second).morphTargetInfluences).toEqual([0, 0])
  for (const model of [first, second]) disposeCharacter(model)
})

test.each([[0, 3, 'storm'], [4, 2, 'storm'], [5, 5, 'visorOpen'], [5, 2, 'storm'],
  [6, 2, 'storm'], [6, 3, 'visorOpen']] as const)(
  'folk %i can blink inside the visible opening with head shape %i and %s', (folk, form, kind) => {
    const appearance = defaultAppearance()
    changeFolk(appearance, folk)
    Object.assign(appearance.features, { head: form, traits: 2, eyes: 0 })
    appearance.gear.head = { piece: headwearPiece(kind), primary: 13, secondary: 30, trim: 9, pattern: 2 }
    const head = characterHead(appearance)
    const model = characterModel(appearance)
    const face = model.getObjectByName('Kopf')!.children[0] as Mesh
    const blink = eyeMesh(model)
    const ray = new Raycaster()
    for (const side of [-1, 1]) {
      const landmarks = head.human ?? head.elf ?? head.ox ?? head.tusked ?? head.compact
      const x = landmarks?.eyeX ?? .218
      const y = landmarks?.eyeY ?? .575
      ray.set(new Vector3(side * head.width * x, head.height * y, 2), new Vector3(0, 0, -1))
      const fit = ray.intersectObject(face)[0]
      put(blink, 0, 0)
      const open = ray.intersectObject(blink)[0]
      put(blink, 0, 1)
      const closed = ray.intersectObject(blink)[0]
      expect(open.distance).toBeLessThan(fit.distance)
      expect(closed.distance).toBeLessThan(fit.distance)
    }
    disposeCharacter(model)
    head.eyeMesh?.geometry.dispose()
  },
)

test('another player avatar uses its own blink phase and meshes', () => {
  const context = { measureText: () => ({ width: 45 }), beginPath() {}, roundRect() {}, fill() {}, fillText() {} }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  try {
    const local = defaultAppearance(), other = defaultAppearance('taro')
    changeFolk(other, 4)
    Object.assign(other.features, { eyes: 8, head: 2 })
    const avatars = new Avatars()
    const pose = { position: [0, 0, 0] as [number, number, number], yaw: 0, pitch: 0 }
    avatars.setLocal({ avatar: encodeAppearance(local), pose, motion: 'Idle', strike: 0 })
    const localEyes = eyeMesh(avatars.object)
    avatars.sync([{ id: 'peer', name: 'Zweite Figur', avatar: encodeAppearance(other), pose, motion: 'Run', strike: 0 }])
    const otherEyes = eyeMesh(avatars.object.children[1] as ReturnType<typeof characterModel>)
    avatars.update(1.965, new Vector3())
    expect(otherEyes.morphTargetInfluences![1]).toBeCloseTo(1)
    expect(localEyes.morphTargetInfluences).toEqual([0, 0])
    avatars.update(.45, new Vector3())
    expect(otherEyes.morphTargetInfluences).toEqual([0, 0])
    expect(localEyes.morphTargetInfluences![0]).toBeGreaterThan(0)
    avatars.sync([])
  } finally {
    vi.unstubAllGlobals()
  }
})

test.each([[0, 2, 0], [0, 3, 3], [13, 1, 2]])(
  'open eyes sit within a shallow relief on folk %i, head %i and style %i', (folk, form, eyes) => {
    const appearance = defaultAppearance()
    changeFolk(appearance, folk)
    Object.assign(appearance.features, { head: form, eyes })
    const head = characterHead(appearance)
    const eye = head.eyeMesh!
    const position = eye.geometry.attributes.position
    let relief = 0
    for (let index = 0; index < position.count; index++) {
      const depth = head.surface.frontAt(position.getX(index), position.getY(index))
      relief = Math.max(relief, position.getZ(index) - depth)
    }
    expect(relief).toBeLessThan(head.width * .025)
    eye.geometry.dispose()
  },
)
