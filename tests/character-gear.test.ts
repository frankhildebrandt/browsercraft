import { AnimationMixer, Color, Mesh, Raycaster, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { decodeAppearance, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { bodyGearPiece, bodyGearVariants } from '../src/characters/body-gear-catalog'
import { dyes, skinColors } from '../src/characters/catalog'
import { gearPairs, wardrobe } from '../src/characters/wardrobe'
import { characterModel, disposeCharacter } from '../src/render/characters/character-model'
import { followCape } from '../src/render/characters/cape-motion'
import { characterMotionClip } from '../src/render/characters/character-motion'
import { gearPart } from '../src/render/characters/gear-mesh'
import { PixelMesh } from '../src/render/characters/pixel-mesh'
import { HandModel } from '../src/render/hand-model'

const gear = { piece: 0, pattern: 3, primary: 12, secondary: 22, trim: 9 }

test('WW2 codes retain the independent shoulders and copy every shared limb onto both sides', () => {
  const header = 'ww2-000102020004000001010101020202030b'
  const parts = ['0000000000', '0703161109', '0d05161504', '0400181608', '01010f0301',
    '0304060708', '0000000000', '04021a1b1c', '06051c1d1e', '0000000000']
  const appearance = decodeAppearance(header + parts.join(''))!
  expect(appearance.gear.leftShoulder).toEqual({ piece: 7, pattern: 3, primary: 22, secondary: 17, trim: 9 })
  expect(appearance.gear.rightShoulder).toEqual({ piece: 13, pattern: 5, primary: 22, secondary: 21, trim: 4 })
  expect(appearance.gear.leftHand).toEqual({ piece: 3, pattern: 4, primary: 6, secondary: 7, trim: 8 })
  for (const category of ['wrists', 'hands', 'legs', 'feet'] as const) {
    const [left, right] = gearPairs[category]
    expect(appearance.gear[left].piece).toBeGreaterThan(0)
    expect(appearance.gear[right]).toEqual(appearance.gear[left])
    expect(appearance.gear[right]).not.toBe(appearance.gear[left])
  }
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
  parts[9] = '0700000000'
  expect(decodeAppearance(header + parts.join(''))).toBeUndefined()
})

test('the equipment variants in the remaining armor categories use distinct 3D shapes', () => {
  for (const slot of ['chest', 'leftWrist', 'leftHand', 'waist', 'leftLeg', 'leftFoot', 'back'] as const) {
    const { category } = wardrobe[slot]
    const outlines = new Set<string>()
    for (const [index, item] of bodyGearVariants[category].entries()) {
      const builder = new PixelMesh()
      gearPart(builder, slot, { ...gear, piece: index + 7 }, [0, 0, 0], [1, 1, 1], 'human', slot === 'back' ? -1 : 1)
      const { geometry } = builder.mesh()
      geometry.computeBoundingBox()
      const box = geometry.boundingBox!
      const positions = geometry.getAttribute('position')
      expect(positions.count, item.name).toBeGreaterThan(30)
      expect(box.max.z - box.min.z, item.name).toBeGreaterThan(.075)
      outlines.add(Array.from(positions.array).join(','))
      geometry.dispose()
    }
    expect(outlines.size, slot).toBe(bodyGearVariants[category].length)
  }
})

test.each(['wrapCoat', 'scaleCuirass'] as const)('%s covers the torso without patches of skin through the surface', cut => {
  const appearance = defaultAppearance()
  appearance.gear.chest = { ...gear, piece: bodyGearPiece('chest', cut) }
  const model = characterModel(appearance)
  const torso = model.getObjectByName('Oberkoerper')!.children.find(part => part instanceof Mesh)!
  const positions = torso.geometry.getAttribute('position')
  const colors = torso.geometry.getAttribute('color')
  const skin = new Color(skinColors[appearance.features.skin][1])
  const skinHeights = Array.from({ length: colors.count }, (_, i) => i)
    .filter(i => Math.abs(colors.getX(i) - skin.r) + Math.abs(colors.getY(i) - skin.g) + Math.abs(colors.getZ(i) - skin.b) < .0001)
    .map(i => positions.getY(i))
  disposeCharacter(model)
  expect(Math.min(...skinHeights)).toBeGreaterThan(1.27)
  expect(Math.max(...skinHeights)).toBeGreaterThan(1.40)
})

test('Wanderstiefel keep their side lacing outward and carry all three gear dyes', () => {
  const appearance = defaultAppearance()
  const boot = { piece: 2, primary: 6, secondary: 8, trim: 29, pattern: 3 }
  appearance.gear.leftFoot = { ...boot }
  appearance.gear.rightFoot = { ...boot }
  const model = characterModel(decodeAppearance(encodeAppearance(appearance))!)
  const colors = [6, 8, 29].map(dye => new Color(dyes[dye][1]))
  for (const [label, side] of [['left', -1], ['right', 1]] as const) {
    const matched = [0, 0, 0]
    let outsideLaces = 0
    let frontPattern = 0
    let slopedSurfaces = 0
    model.getObjectByName(`Stiefel_${label}`)!.traverse(part => {
      if (!(part instanceof Mesh)) return
      const { position, normal, color } = part.geometry.attributes
      for (let i = 0; i < position.count; i++) {
        const axis = Math.max(Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i)))
        if (axis < .98) slopedSurfaces++
        colors.forEach(({ r, g, b }, dye) => {
          if (Math.abs(color.getX(i) - r) + Math.abs(color.getY(i) - g) + Math.abs(color.getZ(i) - b) >= .0001) return
          matched[dye]++
          if (dye === 2 && side * position.getX(i) > .085) outsideLaces++
          if (dye === 1 && normal.getZ(i) > .999 && Math.abs(position.getY(i) + .21) < .041 && Math.abs(position.getX(i)) < .048) frontPattern++
        })
      }
    })
    expect(matched.every(count => count > 0), label).toBe(true)
    expect(slopedSurfaces, label).toBeGreaterThan(40)
    expect(outsideLaces, label).toBeGreaterThan(20)
    expect(frontPattern, label).toBeGreaterThan(12)
  }
  disposeCharacter(model)
})

test('the leather shaft covers the calf from behind through the ankle', () => {
  const appearance = defaultAppearance()
  const model = characterModel(appearance)
  model.updateMatrixWorld(true)
  const shaft = model.getObjectByName('Stiefel_right')!.children.find(part => part instanceof Mesh)!
  const skin = new Color(skinColors[appearance.features.skin][1])
  const ray = new Raycaster()
  let leatherHits = 0
  for (const y of [-.165, -.185, -.205, -.225, -.260, -.286]) {
    for (const x of [-.077, -.073, -.069, .069, .073, .077]) {
      ray.set(shaft.localToWorld(new Vector3(x, y, -.5)), new Vector3(0, 0, 1))
      const hit = ray.intersectObject(shaft, false)[0]
      if (!hit?.face) continue
      const color = new Color().fromBufferAttribute(shaft.geometry.getAttribute('color'), hit.face.a)
      const distance = Math.abs(color.r - skin.r) + Math.abs(color.g - skin.g) + Math.abs(color.b - skin.b)
      expect(distance).toBeGreaterThan(.001)
      leatherHits++
    }
  }
  expect(leatherHits).toBeGreaterThan(20)
  disposeCharacter(model)
})

test('left and right hands and boots retain their own pieces, dyes and patterns on the rig and in character codes', () => {
  const appearance = defaultAppearance()
  const original = characterModel(appearance)
  Object.assign(appearance.gear, {
    leftHand: { ...gear, piece: bodyGearPiece('hands', 'clawGlove') },
    rightHand: { ...gear, piece: bodyGearPiece('hands', 'sealGlove'), primary: 23, pattern: 7 },
    leftFoot: { ...gear, piece: bodyGearPiece('feet', 'scaleBoot') },
    rightFoot: { ...gear, piece: bodyGearPiece('feet', 'blockBoot'), primary: 18, pattern: 2 },
  })
  const decoded = decodeAppearance(encodeAppearance(appearance))!
  expect(decoded).toEqual(appearance)
  const customized = characterModel(decoded)
  const positions = (root: typeof original, name: string) => {
    const part = root.getObjectByName(name)!.children.find(child => child instanceof Mesh)!
    return Array.from(part.geometry.getAttribute('position').array).join(',')
  }
  for (const joint of ['Hand_right', 'Hand_left', 'Fuss_right', 'Fuss_left']) {
    expect(positions(customized, joint)).not.toBe(positions(original, joint))
  }
  expect(positions(customized, 'Hand_right')).not.toBe(positions(customized, 'Hand_left'))
  expect(positions(customized, 'Fuss_right')).not.toBe(positions(customized, 'Fuss_left'))
  disposeCharacter(original)
  disposeCharacter(customized)

  const hand = new HandModel()
  hand.style(encodeAppearance(decoded), 'rest')
  expect(hasDye(meshAt(hand.object, 'Hand'), decoded.gear.rightHand.primary)).toBe(true)
  expect(hasDye(meshAt(hand.object, 'Hand'), decoded.gear.leftHand.primary)).toBe(false)
})

function meshAt(root: ReturnType<typeof characterModel>, name: string) {
  return root.getObjectByName(name)!.children.find(part => part instanceof Mesh)!
}

function hasDye(mesh: Mesh, dye: number) {
  const color = mesh.geometry.getAttribute('color')
  const { r, g, b } = new Color(dyes[dye][1])
  for (let i = 0; i < color.count; i++) {
    if (Math.abs(color.getX(i) - r) + Math.abs(color.getY(i) - g) + Math.abs(color.getZ(i) - b) < .0001) return true
  }
  return false
}

test('the fitted work glove and layered bracer share dyes and patterns between character and tool views', () => {
  const appearance = defaultAppearance('taro')
  const glove = { ...gear, piece: bodyGearPiece('hands', 'gripGlove') }
  const wrist = { ...gear, primary: 3, piece: bodyGearPiece('wrists', 'scaleCuff') }
  appearance.gear.rightHand = glove
  appearance.gear.rightWrist = wrist
  const thirdPerson = characterModel(appearance)
  const view = new HandModel()
  view.style(encodeAppearance(appearance), 'rest')
  const firstHand = meshAt(view.object, 'Hand')
  const firstWrist = meshAt(view.object, 'Unterarm')
  for (const [piece, third, first] of [
    [glove, meshAt(thirdPerson, 'Hand_left'), firstHand],
    [wrist, meshAt(thirdPerson, 'Unterarm_left'), firstWrist],
  ] as const) {
    for (const mesh of [third, first]) {
      for (const dye of [piece.primary, piece.secondary, piece.trim]) expect(hasDye(mesh, dye)).toBe(true)
    }
  }
  expect(firstWrist.geometry.groups).toHaveLength(2)
  const openHand = firstHand.geometry.getAttribute('position').array
  view.style(encodeAppearance(appearance), 'grip')
  const grip = meshAt(view.object, 'Hand')
  expect(grip.geometry.getAttribute('position').array).not.toEqual(openHand)
  expect(meshAt(view.object, 'Unterarm')).toBe(firstWrist)
  for (const dye of [glove.primary, glove.secondary, glove.trim]) expect(hasDye(grip, dye)).toBe(true)
  const gripColors = grip.geometry.getAttribute('color').array
  glove.pattern = 5
  view.style(encodeAppearance(appearance), 'grip')
  expect(meshAt(view.object, 'Hand').geometry.getAttribute('color').array).not.toEqual(gripColors)
  disposeCharacter(thirdPerson)
  disposeCharacter(view.object)
})

test.each([[0, 0], [0, 6], [5, 6]])('the fitted leg guards follow the correct knees for folk %i and build %i', (folk, body) => {
  const appearance = defaultAppearance()
  Object.assign(appearance.features, { folk, body })
  const left = { piece: bodyGearPiece('legs', 'trailPad'), primary: 6, secondary: 5, trim: 8, pattern: 2 }
  const right = { piece: bodyGearPiece('legs', 'scaleLeg'), primary: 3, secondary: 20, trim: 9, pattern: 3 }
  expect(left.piece).toBe(8)
  expect(right.piece).toBe(9)
  appearance.gear.leftLeg = left
  appearance.gear.rightLeg = right
  const decoded = decodeAppearance(encodeAppearance(appearance))!
  expect(decoded.gear.leftLeg).toEqual(left)
  expect(decoded.gear.rightLeg).toEqual(right)
  const model = characterModel(decoded)
  for (const [side, selection] of [['right', left], ['left', right]] as const) {
    const thigh = meshAt(model, `Bein_${side}`)
    const knee = meshAt(model, `Knie_${side}`)
    const shin = meshAt(model, `Stiefel_${side}`)
    expect(knee.parent?.parent?.name).toBe(`Stiefel_${side}`)
    expect(shin.parent?.parent?.name).toBe(`Bein_${side}`)
    expect(hasDye(shin, side === 'right' ? left.secondary : right.primary)).toBe(true)
    for (const key of ['primary', 'secondary', 'trim'] as const) expect(hasDye(knee, selection[key]), key).toBe(true)
    expect(hasDye(thigh, selection.primary)).toBe(true)
    expect(hasDye(knee, side === 'right' ? right.secondary : left.secondary)).toBe(false)

    const pattern = knee.geometry.getAttribute('position').array
    decoded.gear[side === 'right' ? 'leftLeg' : 'rightLeg'].pattern = 7
    const repainted = characterModel(decoded)
    expect(meshAt(repainted, `Knie_${side}`).geometry.getAttribute('position').array).not.toEqual(pattern)
    disposeCharacter(repainted)
  }
  disposeCharacter(model)
})

test.each(['Walk', 'Run'] as const)('the knee plate stays above the flexed boot shaft during %s', motion => {
  const appearance = defaultAppearance()
  appearance.gear.rightLeg = { ...gear, piece: bodyGearPiece('legs', 'scaleLeg') }
  const model = characterModel(appearance)
  const shin = model.getObjectByName('Stiefel_left')!
  const cap = model.getObjectByName('Knie_left')!
  expect(cap.parent).toBe(shin)
  const boot = model.getObjectByName('Fuss_left')!
  expect(boot.parent).toBe(shin)
  const plate = meshAt(model, 'Knie_left').geometry.getAttribute('position')
  const vertex = new Vector3()
  const mixer = new AnimationMixer(model), clip = characterMotionClip(appearance, motion)
  mixer.clipAction(clip).play()
  let flex = 0
  for (let i = 0; i < 16; i++) {
    mixer.setTime(clip.duration * i / 16)
    flex = Math.max(flex, shin.rotation.x)
    expect(cap.rotation.x).toBeCloseTo(-.42 * shin.rotation.x, 2)
    let bottom = Infinity
    for (let j = 0; j < plate.count; j++) bottom = Math.min(bottom, vertex.fromBufferAttribute(plate, j).applyQuaternion(cap.quaternion).y)
    expect(bottom).toBeGreaterThan(-.124)
  }
  expect(flex).toBeGreaterThan(.45)
  disposeCharacter(model)
})

test('the bare Auerochsenvolk hoof keeps a physical cleft between the rounded toes', () => {
  const appearance = defaultAppearance('taro')
  Object.assign(appearance.features, { folk: 5, body: 6 })
  appearance.gear.rightFoot = { ...gear, piece: 0 }
  const model = characterModel(appearance)
  const hoof = meshAt(model, 'Fuss_left')
  const local = new Mesh(hoof.geometry, hoof.material)
  const front = (x: number) => new Raycaster(new Vector3(x, -.418, 1), new Vector3(0, 0, -1))
    .intersectObject(local)[0].point.z
  const cleft = front(0)
  for (const side of [-1, 1]) expect(front(side * .058) - cleft).toBeGreaterThan(.04)
  disposeCharacter(model)
})

test.each([[0, 0], [5, 6]])('tailored back gear fits folk %i and build %i through its existing codes and dyes', (folk, body) => {
  const appearance = defaultAppearance('taro')
  Object.assign(appearance.features, { folk, body })
  appearance.gear.leftShoulder = { ...gear, piece: 4 }
  appearance.gear.chest = { ...gear, piece: bodyGearPiece('chest', 'scaleCuirass') }
  for (const [cut, piece, name] of [['shortCape', 7, 'Mantelstoff'], ['wovenPack', 12, 'Flechtrucksack']] as const) {
    expect(bodyGearPiece('back', cut)).toBe(piece)
    appearance.gear.back = { piece, primary: 23, secondary: 20, trim: 9, pattern: 3 }
    const decoded = decodeAppearance(encodeAppearance(appearance))!
    expect(decoded.gear.back).toEqual(appearance.gear.back)
    const model = characterModel(decoded)
    const textile = model.getObjectByName(name) as Mesh
    expect(textile).toBeInstanceOf(Mesh)
    expect(textile.parent?.name).toBe('Oberkoerper')
    for (const dye of [23, 20, 9]) expect(hasDye(textile, dye)).toBe(true)
    expect(textile.geometry.getAttribute('normal').count).toBeGreaterThan(400)
    expect(model.getObjectByName('Arm_right')).toBeDefined()
    if (cut === 'shortCape') {
      const upperWidth = (mesh: Mesh) => {
        const points = mesh.geometry.getAttribute('position')
        let right = 0, left = 0
        for (let i = 0; i < points.count; i++) {
          if (points.getY(i) < 1.19 || points.getY(i) > 1.26 || points.getZ(i) > 0) continue
          left = Math.max(left, points.getX(i))
          right = Math.max(right, -points.getX(i))
        }
        return { left, right }
      }
      model.updateMatrixWorld(true)
      const torso = meshAt(model, 'Oberkoerper')
      for (const y of [1.055, 1.17, 1.22]) {
        const ray = new Raycaster(textile.localToWorld(new Vector3(0, y, -1)), new Vector3(0, 0, 1))
        expect(ray.intersectObject(textile)[0].distance).toBeLessThan(ray.intersectObject(torso)[0].distance - .004)
      }
      const armored = upperWidth(textile)
      const unequipped = characterModel({ ...decoded, gear: { ...decoded.gear, leftShoulder: { ...gear, piece: 0 } } })
      const bare = upperWidth(unequipped.getObjectByName(name) as Mesh)
      expect(bare.left - armored.left).toBeGreaterThan(.02)
      expect(bare.right).toBeCloseTo(armored.right, 5)
      disposeCharacter(unequipped)
    }

    const pattern = textile.geometry.getAttribute('position').array
    decoded.gear.back.pattern = 7
    const changed = characterModel(decoded)
    expect((changed.getObjectByName(name) as Mesh).geometry.getAttribute('position').array).not.toEqual(pattern)
    disposeCharacter(changed)
    disposeCharacter(model)
  }
})

test('the short cape keeps its shoulder seam fixed while its hem follows and settles after a run', () => {
  const appearance = defaultAppearance()
  appearance.gear.back = { ...gear, piece: bodyGearPiece('back', 'shortCape') }
  const model = characterModel(appearance)
  const cape = model.getObjectByName('Mantelstoff') as Mesh
  expect(cape?.geometry.morphAttributes.position).toHaveLength(2)
  const geometry = cape.geometry, base = geometry.getAttribute('position'), trail = geometry.morphAttributes.position![0]
  let fixed = 0, loose = 0
  for (let i = 0; i < base.count; i++) {
    if (base.getY(i) > 1.20) {
      expect(trail.getZ(i)).toBe(0)
      fixed++
    }
    if (base.getY(i) < .86 && trail.getZ(i) < -.06) loose++
  }
  expect(fixed).toBeGreaterThan(20)
  expect(loose).toBeGreaterThan(20)
  const run = characterMotionClip(appearance, 'Run')
  const bare = defaultAppearance()
  expect(run.tracks.some(track => track.name === 'Mantelzug.position')).toBe(true)
  expect(characterMotionClip(bare, 'Run').tracks.some(track => track.name === 'Mantelzug.position')).toBe(false)
  const spring = followCape(model)!
  const target = model.getObjectByName('Mantelzug')!
  const weight = () => cape.morphTargetInfluences![0]
  target.position.x = .72
  spring(.016)
  expect(weight()).toBeGreaterThan(0)
  expect(weight()).toBeLessThan(.16)
  for (let i = 0; i < 45; i++) spring(.016)
  expect(weight()).toBeCloseTo(.72, 2)
  target.position.x = 0
  spring(.016)
  expect(weight()).toBeGreaterThan(.5)
  let rebound = 0
  for (let i = 0; i < 40; i++) {
    spring(.016)
    rebound = Math.min(rebound, weight())
  }
  expect(rebound).toBeLessThan(-.06)
  expect(Math.abs(weight())).toBeLessThan(.01)
  disposeCharacter(model)
})

test.each([0, 6])('tailored waist items use the established IDs and fit a belted wrap coat on build %i', body => {
  const appearance = defaultAppearance()
  appearance.features.body = body
  appearance.gear.chest = { ...gear, piece: bodyGearPiece('chest', 'wrapCoat'), primary: 24 }
  expect(bodyGearPiece('waist', 'pouchBelt')).toBe(8)
  expect(bodyGearPiece('waist', 'hipApron')).toBe(11)
  expect(bodyGearVariants.waist[6]?.name).toBe('Werkstattschürze')
  for (const [piece, name] of [[8, 'Taschenschaerpe'], [11, 'Schuerzenstoff'], [13, 'Schuerzenstoff']] as const) {
    appearance.gear.waist = { piece, primary: 6, secondary: 23, trim: 9, pattern: 3 }
    const code = encodeAppearance(appearance)
    expect(code).toMatch(/^ww3-/)
    const decoded = decodeAppearance(code)!
    expect(decoded.gear.waist).toEqual(appearance.gear.waist)
    const model = characterModel(decoded)
    const garment = model.getObjectByName(name) as Mesh
    expect(garment).toBeInstanceOf(Mesh)
    expect(garment.parent?.name).toBe('Koerper')
    for (const dye of [6, 23, 9]) expect(hasDye(garment, dye)).toBe(true)
    expect(garment.geometry.getAttribute('position').count).toBeGreaterThan(300)
    model.updateMatrixWorld(true)
    const belt = piece === 8 ? garment : model.getObjectByName('Schuerzengurt')!
    const coat = meshAt(model, 'Oberkoerper')
    for (const x of [-.082, 0, .082]) {
      const ray = new Raycaster(garment.localToWorld(new Vector3(x, .971, 1)), new Vector3(0, 0, -1))
      expect(ray.intersectObject(belt)[0].distance).toBeLessThan(ray.intersectObject(coat)[0].distance)
    }
    decoded.gear.waist.pattern = 7
    const changed = characterModel(decoded)
    expect((changed.getObjectByName(name) as Mesh).geometry.getAttribute('position').array)
      .not.toEqual(garment.geometry.getAttribute('position').array)
    disposeCharacter(model)
    disposeCharacter(changed)
  }
})

test.each([11, 13])('the free apron lifts away from a deeply bent thigh while its waist attachment stays fixed, piece %i', piece => {
  const appearance = defaultAppearance('taro')
  appearance.gear.waist = { ...gear, piece }
  const model = characterModel(appearance)
  const apron = model.getObjectByName('Schuerzenstoff') as Mesh
  expect(apron).toBeInstanceOf(Mesh)
  const lift = apron.geometry.morphAttributes.position?.[0]
  expect(lift).toBeDefined()
  const points = apron.geometry.getAttribute('position')
  let hem = 0
  for (let i = 0; i < points.count; i++) {
    if (points.getY(i) > .94) expect(Math.abs(lift!.getZ(i))).toBe(0)
    if (points.getY(i) < .84 && lift!.getZ(i) > .05) hem++
  }
  expect(hem).toBeGreaterThan(16)
  const mixer = new AnimationMixer(model)
  const run = characterMotionClip(appearance, 'Run')
  mixer.clipAction(run).play()
  let flex = 0
  for (let i = 0; i < 20; i++) {
    mixer.setTime(run.duration * i / 20)
    flex = Math.max(flex, apron.morphTargetInfluences![0])
  }
  expect(flex).toBeGreaterThan(.40)
  expect(characterMotionClip(defaultAppearance(), 'Run').tracks.some(track => track.name.includes('Schuerzenstoff'))).toBe(false)
  disposeCharacter(model)
})

test.each([0, 6])('the two apron cuts clear the thigh surfaces in deep running and seated poses on build %i', body => {
  const appearance = defaultAppearance('taro')
  appearance.features.body = body
  appearance.gear.chest = { ...gear, piece: bodyGearPiece('chest', 'wrapCoat') }
  for (const piece of [11, 13]) {
    appearance.gear.waist = { ...gear, piece }
    const model = characterModel(appearance)
    const apron = model.getObjectByName('Schuerzenstoff') as Mesh
    const torso = model.getObjectByName('Koerper')!
    const thighs = ['Bein_left', 'Bein_right', 'Stiefel_left', 'Stiefel_right'].map(name => meshAt(model, name))
    const points = apron.geometry.getAttribute('position')
    const ray = new Raycaster(), from = new Vector3(), forward = new Vector3(), backward = new Vector3()
    for (const motion of ['Run', 'Row'] as const) {
      const clip = characterMotionClip(appearance, motion)
      const mixer = new AnimationMixer(model)
      mixer.clipAction(clip).play()
      for (const phase of [.13, .25, .38, .50, .65, .81]) {
        mixer.setTime(clip.duration * phase)
        model.updateMatrixWorld(true)
        forward.set(0, 0, 1).transformDirection(torso.matrixWorld)
        backward.copy(forward).negate()
        for (let i = 0; i < points.count; i += 9) {
          if (points.getY(i) > .891) continue
          apron.getVertexPosition(i, from)
          apron.localToWorld(from)
          ray.set(from.addScaledVector(forward, 1), backward)
          const hit = ray.intersectObjects(thighs, false)[0]
          if (hit) expect(hit.distance).toBeGreaterThan(.998)
        }
      }
      mixer.stopAllAction()
    }
    disposeCharacter(model)
  }
})
