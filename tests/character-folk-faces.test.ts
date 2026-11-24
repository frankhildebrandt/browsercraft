import { Mesh, Raycaster, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { changeFolk, decodeAppearance, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { headwearPiece } from '../src/characters/headwear-catalog'
import { characterBuild } from '../src/render/characters/character-build'
import { characterModel, disposeCharacter } from '../src/render/characters/character-model'
import { followBlink } from '../src/render/characters/eye-blink'
import { headGear } from '../src/render/characters/gear-mesh'
import { characterHead } from '../src/render/characters/head'
import { PixelMesh } from '../src/render/characters/pixel-mesh'

function appearanceFor(folk: number, head: number, presentation: number) {
  const appearance = defaultAppearance()
  changeFolk(appearance, folk)
  Object.assign(appearance.features, { head, presentation, hair: 0, beard: 0, traits: 2, markings: 0 })
  return appearance
}

test.each([[0, 2, 1], [0, 3, 0], [15, 3, 0]])(
  'folk %i head %i seats the eye behind the brow and the nasal sidewall', (folk, form, presentation) => {
    const head = characterHead(appearanceFor(folk, form, presentation))
    const at = (x: number, y: number) => head.surface.frontAt(head.width * x, head.height * y) / head.depth
    const orbit = at(.224, .553)
    expect(at(.211, .654) - orbit).toBeGreaterThan(.113)
    expect(at(.04, .486) - orbit).toBeGreaterThan(folk === 15 ? .211 : .157)
    if (folk === 15) {
      expect(at(.119, .254) - at(0, .229)).toBeGreaterThan(.080)
      expect(at(.12, .247) - at(.02, .091)).toBeGreaterThan(.142)
    }
    head.eyeMesh?.geometry.dispose()
  },
)

test.each([[1, 0], [2, 1]])('Grabwache head %i has a recessed orbit and a cheekbone above the hollow', (form, presentation) => {
  const look = appearanceFor(6, form, presentation)
  const head = characterHead(look)
  const { width, height, depth, surface } = head
  const at = (x: number, y: number) => surface.frontAt(x * width, y * height)
  expect(at(.234, .663) - at(.221, .555)).toBeGreaterThan(depth * .105)
  expect(at(.327, .482) - at(.342, .307)).toBeGreaterThan(depth * .072)
  expect(at(.132, .048) - at(0, .137)).toBeGreaterThan(depth * .005)
  expect(decodeAppearance(encodeAppearance(look))).toEqual(look)
  head.eyeMesh?.geometry.dispose()
})

test('Sterngeweihte retain separated swept tips and short chin spurs across existing profiles', () => {
  for (const [form, presentation] of [[3, 0], [2, 1]]) {
    const look = appearanceFor(7, form, presentation)
    const head = characterHead(look)
    const face = head.mesh.mesh()
    const position = face.geometry.attributes.position
    const tipHeights = [0, 0]
    const chin = new Set<number>()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) / head.width, y = position.getY(i) / head.height, z = position.getZ(i) / head.depth
      if (x > .51 && y > 1.02) {
        const shaft = z > .085 ? 0 : 1
        tipHeights[shaft] = Math.max(tipHeights[shaft], y)
      }
      if (y < .022 && Math.abs(x) > .105 && Math.abs(x) < .232) {
        const jaw = head.surface.frontAt(x * head.width, y * head.height) / head.depth
        if (z - jaw > .010) chin.add(Math.sign(x))
      }
    }
    expect(tipHeights[0]).toBeGreaterThan(1.31)
    expect(tipHeights[1]).toBeGreaterThan(1.12)
    expect(tipHeights[0] - tipHeights[1]).toBeGreaterThan(.13)
    expect(chin.size).toBe(2)
    expect(decodeAppearance(encodeAppearance(look))).toEqual(look)
    face.geometry.dispose()
    head.eyeMesh?.geometry.dispose()
  }
})

test('Dorngänger have rearward descending horn tips outside their cupped ears with full hair', () => {
  const look = appearanceFor(10, 0, 0)
  look.features.hair = 5
  const head = characterHead(look)
  const face = head.mesh.mesh()
  const { position, normal } = face.geometry.attributes
  const hook = new Set<number>(), ear = new Set<number>()
  let reach = 0, earReach = 0, crest = 0
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) / head.width, y = position.getY(i) / head.height, z = position.getZ(i) / head.depth
    if (x > .61 && y > .69 && y < .98 && z < -.58) {
      reach = Math.max(reach, x)
      hook.add(Math.round(normal.getY(i) * 100))
    }
    if (x > .53 && y > .31 && y < .62 && z > -.29) {
      earReach = Math.max(earReach, x)
      ear.add(Math.round(normal.getZ(i) * 100))
    }
    if (x > .51 && z < -.22) crest = Math.max(crest, y)
  }
  expect(crest).toBeGreaterThan(1.20)
  expect(hook.size).toBeGreaterThan(9)
  expect(ear.size).toBeGreaterThan(9)
  expect(reach - earReach).toBeGreaterThan(.09)
  expect(decodeAppearance(encodeAppearance(look))).toEqual(look)
  face.geometry.dispose()
  head.eyeMesh?.geometry.dispose()
})

test('Pilzhütler keep three different crown silhouettes and shaped underside gills across old hair IDs', () => {
  const look = appearanceFor(13, 1, 1)
  const crowns = [0, 5, 8].map(hair => {
    look.features.hair = hair
    const head = characterHead(look)
    const model = head.mesh.mesh()
    const { position, normal } = model.geometry.attributes
    let width = 0, height = 0
    const gillAngles = new Set<number>()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) / head.width, y = position.getY(i) / head.height
      if (y < .82) continue
      width = Math.max(width, Math.abs(x))
      height = Math.max(height, y)
      if (y < 1.15 && Math.abs(x) > .43 && normal.getY(i) < -.35) {
        gillAngles.add(Math.round(normal.getX(i) * 60))
      }
    }
    model.geometry.dispose()
    head.eyeMesh?.geometry.dispose()
    expect(decodeAppearance(encodeAppearance(look))).toEqual(look)
    return { width, height, turns: gillAngles.size }
  })
  const [bare, broad, twist] = crowns
  expect(broad.width - bare.width).toBeGreaterThan(.075)
  expect(broad.turns).toBeGreaterThan(15)
  expect(twist.height - bare.height).toBeGreaterThan(.095)
  expect(twist.width).toBeLessThan(broad.width)
  for (const kind of ['storm', 'visorOpen', 'visor'] as const) {
    look.gear.head.piece = headwearPiece(kind)
    const head = characterHead(look)
    const model = head.mesh.mesh()
    const position = model.geometry.attributes.position
    let crown = 0
    for (let i = 0; i < position.count; i++) crown = Math.max(crown, position.getY(i) / head.height)
    model.geometry.dispose()
    head.eyeMesh?.geometry.dispose()
    expect(crown, kind).toBeLessThan(1.023)
  }
})

test('Felsgeborene have broad bevels on the cheek and relief low at the back of the skull', () => {
  const look = appearanceFor(14, 3, 0)
  const head = characterHead(look)
  const model = head.mesh.mesh()
  const { position, normal, color } = model.geometry.attributes
  const bevels = new Set<number>(), weathering = new Set<number>()
  let nape = 0
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(position.getX(i) / head.width), y = position.getY(i) / head.height, z = position.getZ(i) / head.depth
    if (y > .22 && y < .48 && x > .31 && z > .20) {
      bevels.add(Math.round(normal.getX(i) * 100))
      weathering.add(Math.round(color.getX(i) * 1000))
    }
    if (y < .24 && z < -.48) nape = Math.max(nape, x)
  }
  expect(bevels.size).toBeGreaterThan(24)
  expect(weathering.size).toBeGreaterThan(13)
  expect(nape).toBeGreaterThan(.27)
  model.geometry.dispose()
  head.eyeMesh?.geometry.dispose()
  expect(decodeAppearance(encodeAppearance(look))).toEqual(look)
})

test.each([[3, 0], [2, 1]])('lynx head %i carries a compact ruff down into the sides of the neck', (form, presentation) => {
  const head = characterHead(appearanceFor(15, form, presentation))
  const mesh = head.mesh.mesh()
  const position = mesh.geometry.attributes.position
  let cheek = 0, belowJaw = 0
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(position.getX(i)), y = position.getY(i) / head.height
    if (y >= -.18 && y < .52) cheek = Math.max(cheek, x)
    if (y < -.026) belowJaw = Math.max(belowJaw, x)
  }
  expect(cheek / (head.width * head.beast!.eyeX)).toBeLessThan(2.56)
  expect(belowJaw / head.width).toBeGreaterThan(.345)
  expect(Number.isFinite(head.surface.frontAt(head.width * .42, head.height * .24, NaN))).toBe(true)
  mesh.geometry.dispose()
  head.eyeMesh?.geometry.dispose()
})

test('fitted lynx headwear tucks the side fur into the neck opening', () => {
  const appearance = appearanceFor(15, 3, 0)
  const ruffBase = () => {
    const { mesh, eyeMesh, width, height, depth } = characterHead(appearance)
    const face = mesh.mesh()
    const position = face.geometry.attributes.position
    let bottom = Infinity
    for (let i = 0; i < position.count; i++) {
      const z = position.getZ(i)
      if (Math.abs(position.getX(i)) > width * .29 && z < .02 && z > -depth * .32) {
        bottom = Math.min(bottom, position.getY(i) / height)
      }
    }
    face.geometry.dispose()
    eyeMesh?.geometry.dispose()
    return bottom
  }
  const bare = ruffBase()
  expect(bare).toBeLessThan(-.05)
  for (const kind of ['storm', 'visorOpen', 'visor'] as const) {
    appearance.gear.head.piece = headwearPiece(kind)
    const covered = ruffBase()
    expect(Number.isFinite(covered), kind).toBe(true)
    expect(covered - bare, kind).toBeGreaterThan(.05)
  }
})

test.each([9, 15])('folk %i has a neck that widens above the collar and still reaches the jaw', folk => {
  const look = appearanceFor(folk, 3, 0)
  look.gear.back.piece = 0
  const model = characterModel(look)
  const torso = model.getObjectByName('Oberkoerper')!.children.find(child => child instanceof Mesh) as Mesh
  const position = torso.geometry.attributes.position
  const span = (y: number) => {
    let width = 0
    for (let i = 0; i < position.count; i++) {
      if (Math.abs(position.getY(i) - y) < .016) width = Math.max(width, Math.abs(position.getX(i)) * 2)
    }
    return width
  }
  expect(span(1.319)).toBeGreaterThan(characterBuild(look.features).neck * 1.11)
  expect(span(1.424)).toBeGreaterThan(.075)
  expect(span(1.424)).toBeLessThan(span(1.319) * .95)
  disposeCharacter(model)
})

test('Stollenwichtel retain the raised open ear silhouette across the existing trait choices', () => {
  const appearance = appearanceFor(9, 1, 1)
  const details = (traits: number) => {
    appearance.features.traits = traits
    const head = characterHead(appearance)
    const mesh = head.mesh.mesh()
    const { position, normal } = mesh.geometry.attributes
    let top = 0
    const turns = new Set<number>()
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i) / head.height
      if (y < 1.08 || position.getX(i) < head.width * .32) continue
      top = Math.max(top, y)
      turns.add(Math.round(normal.getZ(i) * 24))
    }
    mesh.geometry.dispose()
    head.eyeMesh?.geometry.dispose()
    return { top, turns }
  }
  const subtle = details(0), marked = details(2)
  expect(subtle.top).toBeGreaterThan(1.37)
  expect(marked.top - subtle.top).toBeGreaterThan(.14)
  expect(marked.turns.size).toBeGreaterThan(12)
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
})

test.each([[2, 1], [3, 0]])('Dämmerluchs head %i separates the two whisker pads from the set-back chin', (form, presentation) => {
  const appearance = appearanceFor(15, form, presentation)
  const head = characterHead(appearance)
  const y = head.height * .254
  const left = head.surface.frontAt(-head.width * .096, y)
  const right = head.surface.frontAt(head.width * .096, y)
  const split = head.surface.frontAt(0, y)
  const chin = head.surface.frontAt(0, head.height * .068)
  expect(left).toBeGreaterThan(split + .0025)
  expect(right).toBeCloseTo(left, 3)
  expect(right - chin).toBeGreaterThan(head.depth * .12)
  head.eyeMesh?.geometry.dispose()
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
})

test('reef fins emerge from the storm hood with curved faces and a trait-dependent span', () => {
  const look = appearanceFor(11, 2, 1)
  look.gear.head.piece = headwearPiece('storm')
  const fins = (traits: number) => {
    look.features.traits = traits
    const head = characterHead(look)
    const face = head.mesh.mesh()
    const { position, normal } = face.geometry.attributes
    const slopes = new Set<number>()
    let span = 0
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      if (x < head.width * .58 || position.getY(i) < head.height * .43) continue
      span = Math.max(span, x)
      slopes.add(Math.round(normal.getZ(i) * 32))
    }
    face.geometry.dispose()
    head.eyeMesh?.geometry.dispose()
    return { span, slopes }
  }
  const mild = fins(0), marked = fins(2)
  expect(marked.span - mild.span).toBeGreaterThan(.025)
  expect(marked.slopes.size).toBeGreaterThan(8)
  expect(decodeAppearance(encodeAppearance(look))).toEqual(look)
})

test.each([[2, 1], [3, 0]])('scale head %i carries the snout and jaw in its fitted facial surface', (form, presentation) => {
  const look = appearanceFor(12, form, presentation)
  const head = characterHead(look)
  const { surface, width, height, depth } = head
  const bridge = surface.frontAt(0, height * .56)
  const upperJaw = surface.frontAt(0, height * .315)
  const lip = surface.frontAt(0, height * .245)
  expect(upperJaw - bridge).toBeGreaterThan(depth * .16)
  expect(Math.abs(upperJaw - lip)).toBeLessThan(depth * .10)
  expect(surface.frontAt(width * .23, height * .245)).toBeGreaterThan(bridge)
  head.eyeMesh?.geometry.dispose()
  expect(decodeAppearance(encodeAppearance(look))).toEqual(look)
})

test('reef gills move outward a little while their roots stay still', () => {
  const look = appearanceFor(11, 5, 1)
  look.gear.head.piece = 0
  const model = characterModel(look)
  const gills = model.getObjectByName('Kiemendeckel') as Mesh
  expect(gills?.parent?.name).toBe('Kopf')
  expect(gills.geometry.morphAttributes.position).toHaveLength(1)
  const motion = gills.geometry.morphAttributes.position![0]
  const values = Array.from(motion.array)
  expect(values.some(value => Math.abs(value) > .001)).toBe(true)
  expect(Math.max(...values.map(Math.abs))).toBeLessThan(.003)
  expect(values.some((value, i) => i % 3 === 0 && value === 0)).toBe(true)
  const rig = followBlink(model)!
  rig.advance(.65)
  const first = gills.morphTargetInfluences![0]
  expect(first).toBeGreaterThan(0)
  rig.reset()
  expect(gills.morphTargetInfluences![0]).toBe(0)
  rig.advance(.65)
  expect(gills.morphTargetInfluences![0]).toBe(first)
  disposeCharacter(model)
})

test.each([[11, 1, 1], [12, 3, 0]])('coastal folk %i keeps an eye line through each fitted headwear cut', (folk, form, presentation) => {
  const look = appearanceFor(folk, form, presentation)
  const head = characterHead(look)
  const eye = head.eyeMesh!
  const { eyeX, eyeY, mouthY } = head.coastal!
  const frontal = (x: number, y: number) => new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1))
  const target = frontal(head.width * eyeX, head.height * eyeY).intersectObject(eye)[0].point
  const toward = new Vector3(-1, 0, -1).normalize()
  const diagonal = new Raycaster(target.addScaledVector(toward, -1), toward)
  const mouth = frontal(0, head.height * mouthY)
  for (const kind of ['storm', 'visorOpen', 'visor'] as const) {
    const mesh = new PixelMesh()
    headGear({ ...head, mesh }, { ...look.gear.head, piece: headwearPiece(kind) })
    const helmet = mesh.mesh()
    expect(diagonal.intersectObjects([eye, helmet])[0]?.object === eye, kind).toBe(true)
    const shell = mouth.intersectObject(helmet)[0]?.point.z ?? -1
    const face = head.surface.frontAt(0, head.height * mouthY)
    expect(kind === 'visor' ? shell > face + .009 : shell < face, kind).toBe(true)
    helmet.geometry.dispose()
  }
  head.gillMesh?.geometry.dispose()
  eye.geometry.dispose()
})

test.each([[2, 1, 1], [3, 3, 0]])('folk %i has an adult chin and a rising jaw behind it', (folk, form, presentation) => {
  const head = characterHead(appearanceFor(folk, form, presentation))
  const face = head.mesh.mesh()
  const position = face.geometry.attributes.position
  let chin = Infinity, nape = Infinity
  for (let i = 0; i < position.count; i++) {
    if (position.getZ(i) > head.depth * .23) chin = Math.min(chin, position.getY(i))
    if (position.getZ(i) < -head.depth * .29) nape = Math.min(nape, position.getY(i))
  }
  expect(nape - chin).toBeGreaterThan(head.height * .10)
  expect(head.surface.frontAt(head.width * (folk === 3 ? .28 : .17), head.height * .075))
    .toBeGreaterThan(head.depth * .24)
  face.geometry.dispose()
  head.eyeMesh?.geometry.dispose()
})

test.each([3, 5])('basalt head %i leaves the upper lip free with a moustache, full beard or plaits during a smile', form => {
  const appearance = appearanceFor(3, form, 0)
  appearance.features.mouth = 1
  const renders = [0, 2, 4, 5].map(beard => {
    appearance.features.beard = beard
    const head = characterHead(appearance)
    const surface = head.mesh.mesh()
    head.eyeMesh?.geometry.dispose()
    return { head, surface }
  })
  const y = renders[0].head.height * .248
  for (const x of [-.020, 0, .020]) {
    const ray = new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1))
    const lip = ray.intersectObject(renders[0].surface)[0].point.z
    for (const { surface } of renders.slice(1)) {
      expect(ray.intersectObject(surface)[0].point.z).toBeCloseTo(lip, 3)
    }
  }
  const jaw = renders[0].head
  const cheek = new Raycaster(new Vector3(jaw.width * .27, jaw.height * .152, 1), new Vector3(0, 0, -1))
  expect(cheek.intersectObject(renders[3].surface)[0].point.z)
    .toBeGreaterThan(cheek.intersectObject(renders[0].surface)[0].point.z + .003)
  for (const { surface } of renders) surface.geometry.dispose()
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
})

test('a narrow Funkling can expose the rounded ear through the storm hood at the marked trait level', () => {
  const appearance = appearanceFor(2, 2, 1)
  appearance.gear.head.piece = headwearPiece('storm')
  const marked = characterHead(appearance)
  appearance.features.traits = 0
  const discreet = characterHead(appearance)
  const faces = [marked.mesh.mesh(), discreet.mesh.mesh()]
  const ray = new Raycaster(new Vector3(1, marked.height * .464, marked.depth * .073), new Vector3(-1, 0, 0))
  const ears = faces.map(face => ray.intersectObject(face)[0].point.x)
  const mesh = new PixelMesh()
  headGear({ ...marked, mesh }, appearance.gear.head)
  const hood = mesh.mesh()
  expect(ears[0] - ears[1]).toBeGreaterThan(.018)
  expect(ears[0]).toBeGreaterThan(ray.intersectObject(hood)[0]?.point.x ?? 0)
  for (const face of [...faces, hood, marked.eyeMesh!, discreet.eyeMesh!]) face.geometry.dispose()
})

test.each([[1, 3, 0], [8, 2, 1]])('folk %i has tapered tusks rooted at the lower lip with trait-dependent length', (folk, form, presentation) => {
  const appearance = appearanceFor(folk, form, presentation)
  const sample = (traits: number, mouth: number) => {
    Object.assign(appearance.features, { traits, mouth, nose: 2 })
    const head = characterHead(appearance)
    const face = head.mesh.mesh()
    const { position, normal, color } = face.geometry.attributes
    const enamel = []
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i)
      if (x <= 0 || y > head.height * .56 || color.getX(i) < .39 || color.getX(i) < color.getZ(i) + .12) continue
      enamel.push({ x, y, z: position.getZ(i), slope: Math.round(normal.getZ(i) * 40) })
    }
    expect(enamel.length).toBeGreaterThan(120)
    expect(new Set(enamel.map(p => p.slope)).size).toBeGreaterThan(20)
    const ground = Math.min(...enamel.map(p => p.y))
    const tops = Math.max(...enamel.map(p => p.y))
    const root = enamel.filter(p => p.y < ground + .008)
    expect(root.some(p => p.z < head.surface.frontAt(p.x, p.y))).toBe(true)
    const tip = enamel.filter(p => p.y > tops - .005)
    const tipFront = Math.max(...tip.map(p => p.z))
    const middleFront = Math.max(...enamel.filter(p => p.y > ground + (tops - ground) * .42
      && p.y < ground + (tops - ground) * .74).map(p => p.z))
    face.geometry.dispose()
    head.eyeMesh?.geometry.dispose()
    return { height: tops - ground, pitch: tipFront - middleFront, ground }
  }
  const mild = sample(0, 0), pronounced = sample(2, 0), smile = sample(2, 1)
  expect(pronounced.height).toBeGreaterThan(mild.height * 1.25)
  expect(Math.sign(pronounced.pitch)).toBe(folk === 1 ? 1 : -1)
  expect(smile.ground - pronounced.ground).toBeGreaterThan(.0015)
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
})

test.each([[1, 3, 0], [8, 2, 1]])('folk %i keeps the near eye and an unobstructed mouth with suitable headwear', (folk, form, presentation) => {
  const appearance = appearanceFor(folk, form, presentation)
  Object.assign(appearance.features, { eyes: 0, mouth: 1, nose: 2 })
  const head = characterHead(appearance)
  const eye = head.eyeMesh!
  const { eyeX, eyeY, mouthY } = head.tusked!
  const frontal = (x: number, y: number) => new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1))
  const eyeTarget = frontal(head.width * eyeX, head.height * eyeY).intersectObject(eye)[0].point
  const direction = new Vector3(-1, 0, -1).normalize()
  const sight = new Raycaster(eyeTarget.addScaledVector(direction, -1), direction)
  const mouthRay = frontal(0, head.height * mouthY)
  const mouthDepth = head.surface.frontAt(0, head.height * mouthY)
  for (const kind of ['storm', 'visorOpen', 'visor'] as const) {
    const mesh = new PixelMesh()
    headGear({ ...head, mesh }, { ...appearance.gear.head, piece: headwearPiece(kind) })
    const gear = mesh.mesh()
    const near = sight.intersectObjects([eye, gear])[0]
    expect(near?.object === eye, kind).toBe(true)
    const hit = mouthRay.intersectObject(gear)[0]?.point.z ?? -1
    if (kind === 'visor') expect(hit).toBeGreaterThan(mouthDepth + .015)
    else expect(hit).toBeLessThan(mouthDepth)
    if (folk === 1 && kind === 'storm') {
      const cheek = new Raycaster(new Vector3(1, head.height * .14, head.depth * .032), new Vector3(-1, 0, 0))
      const skin = head.mesh.mesh()
      expect(cheek.intersectObject(gear)[0].distance).toBeLessThan(cheek.intersectObject(skin)[0].distance)
      skin.geometry.dispose()
    }
    gear.geometry.dispose()
  }
  eye.geometry.dispose()
})

test.each([[2, 1], [3, 0]])('elf head %i has a high tapered ear with a curved shell', (form, presentation) => {
  const head = characterHead(appearanceFor(4, form, presentation))
  const face = head.mesh.mesh()
  const { position, normal } = face.geometry.attributes
  const ear = []
  for (let i = 0; i < position.count; i++) {
    if (position.getX(i) > head.width * .53) ear.push(i)
  }
  const furthest = Math.max(...ear.map(i => position.getX(i)))
  const tip = ear.filter(i => position.getX(i) > furthest - head.width * .045)
  const heights = tip.map(i => position.getY(i) / head.height)
  expect(Math.min(...heights)).toBeGreaterThan(.71)
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(.12)
  const slopes = new Set(ear.map(i => Math.round(normal.getZ(i) * 60)))
  expect(slopes.size).toBeGreaterThan(20)
  face.geometry.dispose()
  head.eyeMesh?.geometry.dispose()
})

test.each([[2, 1], [3, 0]])('elf head %i separates nose and upper lip and turns the jaw into the nape', (form, presentation) => {
  const appearance = appearanceFor(4, form, presentation)
  Object.assign(appearance.features, { nose: 4, mouth: 0 })
  const head = characterHead(appearance)
  const face = head.mesh.mesh()
  const depth = (x: number, y: number) => new Raycaster(
    new Vector3(x * head.width, y * head.height, 1), new Vector3(0, 0, -1),
  ).intersectObject(face)[0]?.point.z ?? -Infinity
  const philtrumY = .251
  const philtrum = depth(0, philtrumY)
  expect(Math.abs(philtrum - head.surface.frontAt(0, philtrumY * head.height))).toBeLessThan(.004)
  expect(depth(0, .385) - head.surface.frontAt(0, head.height * .385)).toBeGreaterThan(.012)
  expect(depth(.175, .060)).toBeGreaterThan(head.depth * .24)

  const vertices = face.geometry.attributes.position
  let chin = Infinity, nape = Infinity
  for (let i = 0; i < vertices.count; i++) {
    if (vertices.getZ(i) > head.depth * .23) chin = Math.min(chin, vertices.getY(i))
    if (vertices.getZ(i) < -head.depth * .29) nape = Math.min(nape, vertices.getY(i))
  }
  expect(nape - chin).toBeGreaterThan(head.height * .11)
  const code = encodeAppearance(appearance)
  expect(decodeAppearance(code)).toEqual(appearance)
  face.geometry.dispose()
  head.eyeMesh?.geometry.dispose()
})

test.each([[2, 1], [3, 0]])('the near elf eye remains visible at 45 degrees with head shape %i', (form, presentation) => {
  const appearance = appearanceFor(4, form, presentation)
  appearance.features.eyes = 0
  const head = characterHead(appearance)
  const eye = head.eyeMesh!
  const x = head.width * head.elf!.eyeX, y = head.height * head.elf!.eyeY
  const frontal = new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1))
  const target = frontal.intersectObject(eye)[0].point
  const toward = new Vector3(-1, 0, -1).normalize()
  const ray = new Raycaster(target.addScaledVector(toward, -1), toward)
  for (const kind of ['storm', 'visorOpen', 'visor'] as const) {
    const mesh = new PixelMesh()
    headGear({ ...head, mesh }, { ...appearance.gear.head, piece: headwearPiece(kind) })
    const gear = mesh.mesh()
    expect(ray.intersectObjects([eye, gear])[0]?.object === eye, kind).toBe(true)
    gear.geometry.dispose()
  }
  eye.geometry.dispose()
})

test('ox profiles model the nose bridge and pad in one surface, with a longer narrow face', () => {
  const broad = characterHead(appearanceFor(5, 3, 0))
  const narrow = characterHead(appearanceFor(5, 2, 0))
  const slope = (head: typeof broad, from: number, to: number) =>
    (head.surface.frontAt(0, from * head.height) - head.surface.frontAt(0, to * head.height)) / head.depth
  for (const head of [broad, narrow]) {
    expect(head.surface.frontAt(0, head.height * .24)).toBeCloseTo(
      head.muzzle!.surface.frontAt(0, head.height * .24), 4,
    )
    expect(slope(head, .42, .64)).toBeGreaterThan(.12)
    expect(slope(head, .26, .42)).toBeGreaterThan(.09)
    const eye = head.eyeMesh!.geometry.attributes.position
    const right = Array.from({ length: eye.count }, (_, i) => eye.getX(i)).filter(x => x > 0)
    expect((Math.min(...right) + Math.max(...right)) * .5).toBeGreaterThan(head.width * .28)
    head.eyeMesh!.geometry.dispose()
  }
  expect(slope(narrow, .26, .64)).toBeGreaterThan(slope(broad, .26, .64) + .07)
})

test('cattle and buffalo carry distinct muzzles, with a rounded nasal roll over a supported lower lip', () => {
  const cattle = characterHead(appearanceFor(5, 2, 0))
  const buffalo = characterHead(appearanceFor(5, 3, 0))
  const at = (head: typeof cattle, x: number, y: number) =>
    head.surface.frontAt(head.width * x, head.height * y) / head.depth

  // The flatter buffalo brow stays broad across the front. At the same relative
  // height the more tapered cattle forehead turns away toward the temple.
  expect(at(buffalo, .32, .787) / at(buffalo, 0, .787))
    .toBeGreaterThan(at(cattle, .32, .787) / at(cattle, 0, .787) + .07)
  for (const head of [cattle, buffalo]) {
    // The lip is carried by the lower mandible, below the projecting nasal pad.
    expect(at(head, 0, .08)).toBeGreaterThan(at(head, 0, .239) * .87)
    expect(at(head, .24, .155)).toBeGreaterThan(at(head, 0, .155) * .72)
    expect(at(head, 0, .239) - at(head, 0, .12)).toBeGreaterThan(.03)
    head.eyeMesh!.geometry.dispose()
  }
})

test.each([[3, 0], [2, 1]])('ox head %i fits recessed nostrils, expression and closed visor', (form, presentation) => {
  const appearance = appearanceFor(5, form, presentation)
  Object.assign(appearance.features, { nose: 2, mouth: 1 })
  const head = characterHead(appearance)
  const muzzle = head.muzzle!
  const trough = (sign: number) => Math.max(...[.245, .265, .285, .305, .325].flatMap(u => [.253, .272, .293].map(v => {
    const x = sign * muzzle.width * u, y = head.height * v
    const rim = Math.min(muzzle.surface.frontAt(x, y - head.height * .053),
      muzzle.surface.frontAt(x, y + head.height * .053))
    return rim - muzzle.surface.frontAt(x, y)
  })))
  expect(trough(-1)).toBeGreaterThan(.012)
  expect(trough(1)).toBeGreaterThan(.012)
  expect(Math.abs(trough(1) - trough(-1))).toBeLessThan(.005)

  const surface = head.mesh.mesh()
  const fitted = (kind: 'storm' | 'visor' | 'visorOpen') => {
    const mesh = new PixelMesh()
    headGear({ ...head, mesh }, { ...appearance.gear.head, piece: headwearPiece(kind) })
    return mesh.mesh()
  }
  const front = (mesh: Mesh, x: number, y: number) =>
    new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObject(mesh)[0]?.point.z ?? -1
  const closed = fitted('visor'), open = fitted('visorOpen'), hood = fitted('storm')
  for (const sign of [-1, 1]) {
    const x = sign * head.width * head.ox!.eyeX, y = head.height * head.ox!.eyeY
    expect(front(head.eyeMesh!, x, y)).toBeGreaterThan(front(surface, x, y))
  }
  const x = head.width * head.ox!.eyeX, y = head.height * head.ox!.eyeY
  const iris = new Vector3(x, y, front(head.eyeMesh!, x, y))
  const toward = new Vector3(-1, 0, -1).normalize()
  const ray = new Raycaster(iris.addScaledVector(toward, -1), toward)
  for (const [name, gear] of [['raised visor', open], ['storm hood', hood]] as const) {
    const hit = ray.intersectObjects([head.eyeMesh!, gear])[0]
    expect(hit?.object === head.eyeMesh, `${name} at ${hit?.faceIndex} ${hit?.point.toArray()}`).toBe(true)
  }
  for (const u of [0, -.31, .31]) {
    const x = muzzle.width * u
    const z = front(surface, x, muzzle.y)
    expect(front(closed, x, muzzle.y)).toBeGreaterThan(z + .010)
    expect(front(open, x, muzzle.y)).toBeLessThan(z)
  }
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
  for (const mesh of [surface, open, closed, hood, head.eyeMesh!]) mesh.geometry.dispose()
})
