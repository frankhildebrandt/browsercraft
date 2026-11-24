import { mkdtempSync, rmSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AnimationMixer, Color, Mesh, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test, vi } from 'vitest'
import { Room } from '../server/room'
import { RoomStore } from '../server/room-store'
import { changeFolk, decodeAppearance, defaultAppearance, dyeCombinations, encodeAppearance, randomAppearance } from '../src/characters/appearance'
import { bodyGearPiece } from '../src/characters/body-gear-catalog'
import { dyes, folk } from '../src/characters/catalog'
import { equippedFolkTier, equipFolkArmor, folkArmorFor, folkKitsFor, folkTierIds } from '../src/characters/folk-armory'
import { changePiece, equipOutfit, outfitForBiome, outfitIds, outfits } from '../src/characters/outfits'
import { headwearCatalog, headwearPiece } from '../src/characters/headwear-catalog'
import { shoulderCatalog, shoulderPiece } from '../src/characters/shoulder-catalog'
import { emptyGear, gearMaterial, gearSlots, wardrobe } from '../src/characters/wardrobe'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { ServerMessage } from '../src/multiplayer/protocol'
import { characterBounds, characterModel, disposeCharacter } from '../src/render/characters/character-model'
import { gearPart, headGear } from '../src/render/characters/gear-mesh'
import { characterHead } from '../src/render/characters/head'
import { PixelMesh } from '../src/render/characters/pixel-mesh'
import { readAvatar, writeAvatar } from '../src/save/character-preference'
import { embeddedIslandJoin } from '../src/ui/online-lobby'
import { GENERATOR_VERSION } from '../src/world/grid'
import { biomes } from '../src/world/biomes'

test('a biome outfit survives copy and import with all equipped pieces, patterns and dyes', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 5)
  equipOutfit(appearance, 'winter')
  expect(appearance.features.skin).toBe(14)
  expect(appearance.gear.chest).toEqual({ piece: 5, pattern: 2, primary: 19, secondary: 21, trim: 1 })
  appearance.gear.leftFoot.trim = 31
  changePiece(appearance, 'head', 0, 'winter')
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
  const code = encodeAppearance(appearance)
  expect(decodeAppearance(code + '0')).toBeUndefined()
  expect(decodeAppearance(code.replace(/^ww3-../, 'ww3-ff'))).toBeUndefined()
  expect(decodeAppearance(code.replace(/^(ww3-.{34}00)../, '$101'))).toBeUndefined()
  expect(dyeCombinations).toBe(1n << 210n)
})

test('an undershirt and trousers can be dyed independently and retain their colors in a character code', () => {
  const appearance = defaultAppearance()
  expect(appearance.baseClothing).toEqual({ shirt: 0, trousers: 0 })
  appearance.baseClothing.shirt = 13
  appearance.baseClothing.trousers = 32
  equipOutfit(appearance, 'winter')
  equipFolkArmor(appearance, 'casual')
  const code = encodeAppearance(appearance)
  expect(code).toMatch(/^ww4-.*0d20$/)
  expect(decodeAppearance(code)).toEqual(appearance)
  expect(decodeAppearance(code.slice(0, -2) + '21')).toBeUndefined()
})

test('eyebrows round-trip independently of the existing body and clothing bytes', () => {
  const face = '000102020004000001010101020202030b'
  const empty = '0000000000'
  const layouts = ['ww1-' + face + empty.repeat(9), 'ww2-' + face + empty.repeat(10),
    'ww3-' + face + empty.repeat(14), 'ww4-' + face + empty.repeat(14) + '0d20']
  for (const value of layouts) expect(decodeAppearance(value)?.features.brows).toBe(0)
  expect(encodeAppearance(decodeAppearance(layouts[2])!)).toBe(layouts[2])
  expect(encodeAppearance(decodeAppearance(layouts[3])!)).toBe(layouts[3])

  const appearance = decodeAppearance(layouts[3])!
  appearance.features.brows = 5
  const avatar = encodeAppearance(appearance)
  expect(avatar).toBe('ww5-' + layouts[3].slice(4) + '05')
  expect(decodeAppearance(avatar)).toEqual(appearance)
  expect(decodeAppearance(avatar.slice(0, -2) + '06')).toBeUndefined()
  expect(decodeAppearance(avatar.slice(0, -2))).toBeUndefined()
})

test('every eyebrow profile changes the face geometry while retaining the eyes and mouth', () => {
  const appearance = defaultAppearance()
  const fullFaces = new Set<string>()
  const lowerFaces = new Set<string>()
  for (let brows = 0; brows <= 5; brows++) {
    appearance.features.brows = brows
    const head = characterHead(appearance)
    const { geometry } = head.mesh.mesh()
    const points = geometry.getAttribute('position')
    const lower = []
    for (let i = 0; i < points.count; i++) {
      if (points.getY(i) < head.height * .63) lower.push(points.getX(i), points.getY(i), points.getZ(i))
    }
    fullFaces.add(points.array.join(','))
    lowerFaces.add(lower.join(','))
    geometry.dispose()
  }
  expect(fullFaces.size).toBe(6)
  expect(lowerFaces.size).toBe(1)
})

test('the character model shows both base clothing dyes with outer gear removed', () => {
  const appearance = defaultAppearance()
  for (const slot of gearSlots) appearance.gear[slot] = emptyGear()
  appearance.baseClothing = { shirt: 14, trousers: 19 }
  const model = characterModel(appearance)
  const present = new Set<number>()
  const expected = [new Color(0x882d4d), new Color(0x293c76)]
  model.traverse(part => {
    if (!(part instanceof Mesh)) return
    const colors = part.geometry.getAttribute('color')
    for (let i = 0; i < colors.count; i++) {
      expected.forEach(({ r, g, b }, dye) => {
        if (Math.abs(colors.getX(i) - r) + Math.abs(colors.getY(i) - g) + Math.abs(colors.getZ(i) - b) < .0001) present.add(dye)
      })
    }
  })
  disposeCharacter(model)
  expect([...present].sort()).toEqual([0, 1])
})

test('every island biome recommends an outfit and regional examples equip appropriate materials', () => {
  expect(outfitForBiome('reifgrat')).toBe('winter')
  expect(outfitForBiome('rotbruch')).toBe('forge')
  expect(outfitForBiome('flutgarten')).toBe('coast')
  expect(outfitForBiome('sporendelta')).toBe('marsh')
  for (const biome of Object.keys(biomes)) {
    const count = outfitIds.filter(id => (outfits[id].biomes as readonly string[]).includes(biome)).length
    expect(count, biome).toBe(1)
  }
})

test('all sixteen folk produce distinct model geometry with the same neutral outfit and colors', () => {
  const appearance = defaultAppearance()
  const meshes = new Set<string>()
  for (const index of folk.keys()) {
    appearance.features.folk = index
    const model = characterModel(appearance)
    const bounds = characterBounds(model)
    expect(bounds.min.y).toBeCloseTo(0, 1)
    expect(bounds.max.y).toBeGreaterThan(1.45)
    const head = model.getObjectByName('Kopf')?.children[0]
    expect(head).toBeInstanceOf(Mesh)
    if (head instanceof Mesh) meshes.add(Array.from(head.geometry.getAttribute('position').array).join(','))
    disposeCharacter(model)
  }
  expect(meshes.size).toBe(16)
})

test('bald faces retain a shaped brow, jaw and rounded temple in both presentations', () => {
  const appearance = defaultAppearance()
  Object.assign(appearance.features, { hair: 0, beard: 0, markings: 0 })
  for (const presentation of [0, 1]) {
    appearance.features.presentation = presentation
    const head = characterHead(appearance)
    const { geometry } = head.mesh.mesh()
    const surface = geometry.getAttribute('position')
    const normals = geometry.getAttribute('normal')
    const sideFacets = (from: number, to: number) => Array.from({ length: surface.count }, (_, i) => i).filter(i => {
      const height = surface.getY(i) / head.height
      const x = Math.abs(normals.getX(i)), z = normals.getZ(i)
      return height > from && height < to && x > .24 && z > .24
    })
    expect(sideFacets(.04, .30).length).toBeGreaterThan(20)
    expect(sideFacets(.48, .79).length).toBeGreaterThan(20)
    geometry.dispose()
  }
})

test('every equipment slot contributes all three dye channels to the assembled model', () => {
  const appearance = defaultAppearance()
  for (const slot of gearSlots) appearance.gear[slot] = { piece: 3, pattern: 2, primary: 30, secondary: 31, trim: 29 }
  const expected = [30, 31, 29].map(index => new Color(dyes[index][1]))
  for (const slot of gearSlots) {
    const target = { ...appearance, gear: { ...defaultAppearance().gear, [slot]: appearance.gear[slot] } }
    for (const other of gearSlots) if (other !== slot) target.gear[other].piece = 0
    const model = characterModel(target)
    const seen = new Set<number>()
    model.traverse(part => {
      if (!(part instanceof Mesh)) return
      const colors = part.geometry.getAttribute('color')
      for (let i = 0; i < colors.count; i++) {
        expected.forEach(({ r, g, b }, index) => {
          if (Math.abs(colors.getX(i) - r) + Math.abs(colors.getY(i) - g) + Math.abs(colors.getZ(i) - b) < .0001) seen.add(index)
        })
      }
    })
    expect([...seen].sort(), slot).toEqual([0, 1, 2])
    disposeCharacter(model)
  }
})

test('classic figures can still run and sit with their shipped clips', async () => {
  const bytes = await readFile(new URL('../public/characters/runa.glb', import.meta.url))
  const { animations, scene: model } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const mixer = new AnimationMixer(model)
  const run = animations.find(clip => clip.name === 'Run')!
  const leg = model.getObjectByName('Bein_left')!
  mixer.clipAction(run).play()
  mixer.update(0)
  const start = leg.quaternion.clone()
  mixer.update(run.duration / 2)
  expect(leg.quaternion.angleTo(start)).toBeGreaterThan(.35)
  mixer.stopAllAction()
  mixer.clipAction(animations.find(clip => clip.name === 'Row')!).play()
  mixer.update(0)
  expect(model.getObjectByName('Koerper')!.position.y).toBeLessThan(-.35)
  disposeCharacter(model)
})

test('a custom avatar broadcasts to peers and persists for a returning WatchYT account', () => {
  const avatar = encodeAppearance(randomAppearance(() => .61))
  const code = 'A234567'
  const account = 'a'.repeat(64)
  const change = readClientMessage(JSON.stringify({ type: 'appearance', avatar }))
  expect(change).toEqual({ type: 'appearance', avatar })
  expect(readClientMessage(JSON.stringify({ type: 'appearance', avatar: avatar.slice(0, 4) + 'ff' + avatar.slice(6) }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ type: 'join', code, avatar, name: 'Mira' }))).toMatchObject({ avatar })

  const room = new Room({ code, seed: 'temperate:Samenfund', generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [] })
  const messages: ServerMessage[] = []
  room.join('one', { name: 'Mira', avatar: 'mira' }, () => {}, account)
  room.join('two', { name: 'Runa', avatar: 'runa' }, message => messages.push(message))
  if (change?.type !== 'appearance') throw new Error('Appearance change was rejected')
  room.setAppearance('one', change.avatar)
  room.tick(.05)
  expect(messages).toContainEqual(expect.objectContaining({ type: 'state', peers: expect.arrayContaining([
    expect.objectContaining({ id: 'one', avatar }), expect.objectContaining({ id: 'two', avatar: 'runa' }),
  ]) }))

  const data = mkdtempSync(join(tmpdir(), 'wuerfelwild-avatar-'))
  try {
    new RoomStore(data).rememberProfile(account, { code, avatar })
    const saved = new RoomStore(data).profile(account)!
    expect(embeddedIslandJoin({ enabled: true, profile: { name: 'Mira', ...saved } }, true, false))
      .toEqual({ type: 'join', code, name: 'Mira', avatar, account: 'watchyt' })
  } finally { rmSync(data, { recursive: true, force: true }) }
})

test('the local figure survives reading the browser preference and invalid values fall back to Runa', () => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => data.get(key), setItem: (key: string, value: string) => data.set(key, value) })
  try {
    expect(readAvatar()).toBe('runa')
    const appearance = defaultAppearance('mira')
    appearance.baseClothing = { shirt: 4, trousers: 0 }
    appearance.features.brows = 2
    const avatar = encodeAppearance(appearance)
    expect(writeAvatar(avatar)).toBe(true)
    expect(readAvatar()).toBe(avatar)
    data.set([...data.keys()][0], 'invalid')
    expect(readAvatar()).toBe('runa')
  } finally { vi.unstubAllGlobals() }
})

test('a cuirass projects farther than a tunic and has beveled metal surfaces', () => {
  const appearance = defaultAppearance()
  for (const slot of gearSlots) appearance.gear[slot].piece = 0
  const fit = (piece: number) => {
    changePiece(appearance, 'chest', piece, 'forge')
    const model = characterModel(appearance)
    const torso = model.getObjectByName('Oberkoerper')!.children.find(part => part instanceof Mesh)!
    torso.geometry.computeBoundingBox()
    const depth = torso.geometry.boundingBox!.max.z
    const normals = torso.geometry.getAttribute('normal')
    const sloped = Array.from({ length: normals.count }, (_, i) =>
      Math.max(Math.abs(normals.getX(i)), Math.abs(normals.getY(i)), Math.abs(normals.getZ(i))))
      .filter(dominant => dominant < .98).length
    disposeCharacter(model)
    return { depth, sloped }
  }
  const tunic = fit(1), lamellar = fit(3), plate = fit(4)
  expect(lamellar.depth - tunic.depth).toBeGreaterThan(.07)
  expect(plate.depth - lamellar.depth).toBeGreaterThan(.10)
  expect(plate.sloped).toBeGreaterThan(60)
})

test('existing character codes keep their expressions after migrating to the new format', () => {
  const empty = '0000000000', leather = '0200181608'
  const olderCode = 'ww1-000102020004000001010101020202030b' + empty + empty + leather + leather +
    empty + leather.repeat(4)
  const appearance = decodeAppearance(olderCode)!
  expect(appearance.features).toMatchObject({ eyes: 0, mouth: 1 })
  expect(appearance.baseClothing).toEqual({ shirt: 0, trousers: 0 })
  expect(encodeAppearance(appearance)).toMatch(/^ww3-/)
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)

  const variants = [[0, 1], [4, 4], [5, 5], [6, 6], [7, 7]]
  const outlines = new Set<string>()
  for (const [eyes, mouth] of variants) {
    Object.assign(appearance.features, { eyes, mouth })
    const avatar = encodeAppearance(appearance)
    expect(decodeAppearance(avatar)!.features).toMatchObject({ eyes, mouth })
    expect(readClientMessage(JSON.stringify({ type: 'appearance', avatar }))).toEqual({ type: 'appearance', avatar })
    const model = characterModel(appearance)
    const head = model.getObjectByName('Kopf')!.children.find(part => part instanceof Mesh)!
    outlines.add(Array.from(head.geometry.getAttribute('position').array).join(','))
    disposeCharacter(model)
  }
  expect(outlines.size).toBe(variants.length)
})

test('every folk has a shareable homeland set equipped for real island biomes', () => {
  const names = new Set<string>()
  const codes = new Set<string>()
  for (const index of folk.keys()) {
    const appearance = defaultAppearance()
    changeFolk(appearance, index)
    const features = { ...appearance.features }
    const kit = folkArmorFor(appearance)
    for (const biome of kit.biomes) expect(biome, kit.name).toSatisfy((id: string) => id in biomes)
    equipFolkArmor(appearance)
    expect(appearance.features).toEqual(features)
    expect(['Lamellen', 'Platte']).toContain(gearMaterial('chest', appearance.gear.chest.piece))
    expect([3, 4]).toContain(appearance.gear.leftShoulder.piece)
    codes.add(JSON.stringify(appearance.gear))
    names.add(kit.name)
    expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
  }
  expect(names.size).toBe(16)
  expect(codes.size).toBe(16)

  const reef = defaultAppearance()
  changeFolk(reef, 11)
  equipFolkArmor(reef)
  expect(folkArmorFor(reef)).toMatchObject({ name: 'Riffschale', biomes: ['flutgarten', 'perlenlagune'] })
  expect(reef.gear.chest).toEqual({ piece: bodyGearPiece('chest', 'shellCuirass'), pattern: 4, primary: 22, secondary: 23, trim: 21 })
  expect(reef.gear.leftFoot.piece).toBe(bodyGearPiece('feet', 'strapSandal'))
  expect(reef.gear.rightFoot).toEqual(reef.gear.leftFoot)
})

test('folk armor changes breastplate and shoulder geometry independently of the palette and proportions', () => {
  const gear = { piece: 4, pattern: 3, primary: 3, secondary: 23, trim: 9 }
  const silhouettes = { chest: new Set<string>(), leftShoulder: new Set<string>() }
  for (const { anatomy } of folk) {
    for (const slot of ['chest', 'leftShoulder'] as const) {
      const builder = new PixelMesh()
      gearPart(builder, slot, gear, [0, 0, 0], [1, 1, 1], anatomy)
      const mesh = builder.mesh()
      const positions = mesh.geometry.getAttribute('position')
      const normals = mesh.geometry.getAttribute('normal')
      expect(positions.count, `${anatomy} ${slot}`).toBeGreaterThan(150)
      expect(Array.from(normals.array).every(Number.isFinite)).toBe(true)
      silhouettes[slot].add(Array.from(positions.array).join(','))
      mesh.geometry.dispose()
    }
  }
  expect(silhouettes.chest.size).toBe(16)
  expect(silhouettes.leftShoulder.size).toBe(16)
})

test('each folk offers four distinct local outfits from everyday clothes to heavy plate', () => {
  const names = new Set<string>()
  for (const index of folk.keys()) {
    const appearance = defaultAppearance()
    changeFolk(appearance, index)
    const signature = folkArmorFor(appearance)
    const kits = folkKitsFor(appearance)
    expect(new Set(folkTierIds.map(tier => kits[tier].pieces[2])).size).toBe(4)
    expect(['Stoff', 'Fell', 'Geflecht']).toContain(gearMaterial('chest', kits.casual.pieces[2]))
    expect(gearMaterial('chest', kits.light.pieces[2])).toBe('Leder')
    expect(gearMaterial('chest', kits.lamellar.pieces[2])).toBe('Lamellen')
    expect(gearMaterial('chest', kits.heavy.pieces[2])).toBe('Platte')
    expect(new Set(folkTierIds.map(tier => kits[tier].pieces[1])).size).toBe(4)
    expect(new Set(folkTierIds.map(tier => kits[tier].pieces[0])).size).toBe(4)
    expect(new Set(folkTierIds.flatMap(tier => kits[tier].biomes))).toEqual(new Set(signature.biomes))
    for (const tier of folkTierIds) {
      const kit = kits[tier]
      names.add(kit.name)
      expect(kit.biomes.every(biome => signature.biomes.includes(biome)), kit.name).toBe(true)
      equipFolkArmor(appearance, tier)
      const decoded = decodeAppearance(encodeAppearance(appearance))!
      expect(decoded).toEqual(appearance)
      expect(equippedFolkTier(decoded)).toBe(tier)
      expect(decoded.gear.head.piece).toBe(kit.pieces[0])
      expect(decoded.gear.chest.piece).toBe(kit.pieces[2])
    }
  }
  expect(names.size).toBe(64)
})

test('all shoulder cuts have their own outlines and can be worn on either side', () => {
  const gear = { piece: 1, pattern: 3, primary: 3, secondary: 23, trim: 9 }
  const outlines = new Set<string>()
  function shoulder(piece: number, side: number) {
    const mesh = new PixelMesh()
    const slot = side > 0 ? 'leftShoulder' : 'rightShoulder'
    gearPart(mesh, slot, { ...gear, piece }, [0, 0, 0], [1, 1, 1], 'human')
    const { geometry } = mesh.mesh()
    geometry.computeBoundingBox()
    const b = geometry.boundingBox!
    const width = b.max.x - b.min.x
    const height = b.max.y - b.min.y
    const vertices = Array.from(geometry.getAttribute('position').array).join(',')
    geometry.dispose()
    return { width, height, vertices }
  }
  for (const { kind } of shoulderCatalog) {
    const piece = shoulderPiece(kind)
    const right = shoulder(piece, 1), left = shoulder(piece, -1)
    expect(Math.min(right.width, right.height, left.width, left.height), kind).toBeGreaterThan(.1)
    outlines.add(right.vertices + left.vertices)
  }
  expect(outlines.size).toBe(13)
  expect(shoulder(shoulderPiece('crest'), 1).height).toBeGreaterThan(shoulder(shoulderPiece('brace'), 1).height * 2)
  for (const side of [-1, 1]) {
    expect(shoulder(shoulderPiece('shield'), side).width).toBeGreaterThan(shoulder(shoulderPiece('brace'), side).width * 1.5)
    expect(shoulder(shoulderPiece('mantle'), side).width).toBeGreaterThan(shoulder(shoulderPiece('brooch'), side).width * 1.5)
  }
})

test('helm and independently dyed shoulders round-trip through saves and multiplayer', () => {
  const appearance = defaultAppearance()
  appearance.gear.head = { piece: headwearPiece('visor'), pattern: 2, primary: 2, secondary: 17, trim: 9 }
  appearance.gear.leftShoulder = { piece: shoulderPiece('thorns'), pattern: 4, primary: 24, secondary: 27, trim: 5 }
  appearance.gear.rightShoulder = { piece: shoulderPiece('shield'), pattern: 3, primary: 17, secondary: 7, trim: 4 }
  const avatar = encodeAppearance(appearance)
  expect(decodeAppearance(avatar)).toEqual(appearance)
  expect(readClientMessage(JSON.stringify({ type: 'appearance', avatar }))).toEqual({ type: 'appearance', avatar })
  appearance.gear.chest.piece = shoulderPiece('brooch')
  expect(decodeAppearance(encodeAppearance(appearance))).toBeUndefined()
  appearance.gear.chest.piece = 2
  appearance.gear.rightShoulder.piece = wardrobe.rightShoulder.pieces.length + 1
  expect(decodeAppearance(encodeAppearance(appearance))).toBeUndefined()
})

test('legacy shoulder pairs preserve both the side and palette of asymmetric pieces', () => {
  const prefix = 'ww1-000102020004000001010101020202030b' + '0000000000'
  const clothes = '0000000000'.repeat(7)
  const shoulders = (piece: string) => decodeAppearance(prefix + piece + '03161109' + clothes)!.gear
  const trim = { pattern: 3, primary: 22, secondary: 17, trim: 9 }
  expect(shoulders('04')).toMatchObject({ leftShoulder: { ...trim, piece: 4 }, rightShoulder: { ...trim, piece: 4 } })
  expect(shoulders('07')).toMatchObject({
    leftShoulder: { ...trim, piece: shoulderPiece('mantle') }, rightShoulder: { ...trim, piece: shoulderPiece('brooch') },
  })
  expect(shoulders('0b')).toMatchObject({
    leftShoulder: { ...trim, piece: shoulderPiece('brace') }, rightShoulder: { ...trim, piece: shoulderPiece('shield') },
  })
  expect(decodeAppearance(prefix + '0d03161109' + clothes)).toBeUndefined()
})

test('each shoulder is attached independently to its own arm on the player model', () => {
  const appearance = defaultAppearance()
  const model = characterModel(appearance)
  appearance.gear.leftShoulder = { piece: shoulderPiece('shield'), pattern: 2, primary: 10, secondary: 16, trim: 9 }
  appearance.gear.rightShoulder = emptyGear()
  const fitted = characterModel(appearance)
  const armSize = (group: typeof model, name: string) => group.getObjectByName(name)!.children.find(part => part instanceof Mesh)!
    .geometry.getAttribute('position').count
  // The modeled front is +Z; the rig uses view-relative joint names.
  expect(armSize(fitted, 'Arm_right')).toBeGreaterThan(armSize(model, 'Arm_right'))
  expect(armSize(fitted, 'Arm_left')).toBe(armSize(model, 'Arm_left'))
  disposeCharacter(model)
  disposeCharacter(fitted)
})

test('all headwear cuts add distinct 3D geometry to both human and horned characters', () => {
  for (const folkIndex of [0, 5]) {
    const appearance = defaultAppearance()
    changeFolk(appearance, folkIndex)
    const headShape = (piece: number) => {
      appearance.gear.head = { piece, pattern: 3, primary: 3, secondary: 23, trim: 9 }
      const model = characterModel(appearance)
      const head = model.getObjectByName('Kopf')!.children.find(child => child instanceof Mesh)!
      const positions = head.geometry.getAttribute('position').array
      const verts = Array.from(positions).join(',')
      disposeCharacter(model)
      return verts
    }
    const bare = headShape(0)
    const equipped = headwearCatalog.map((_, index) => headShape(index + 1))
    expect(equipped.includes(bare)).toBe(false)
    expect(new Set(equipped).size).toBe(headwearCatalog.length)
  }
})

test('the closed visor covers the lower face while the wearer can be seen through the eye slit', () => {
  const appearance = defaultAppearance()
  function faceDepth(piece: number, x: number, y: number) {
    const head = characterHead(appearance)
    headGear(head, { piece, pattern: 3, primary: 3, secondary: 23, trim: 9 })
    const mesh = head.mesh.mesh()
    const ray = new Raycaster(new Vector3(head.width * x, head.height * y, 1), new Vector3(0, 0, -1))
    const depth = ray.intersectObject(mesh)[0].point.z
    mesh.geometry.dispose()
    return depth
  }
  const visor = headwearPiece('visor')
  expect(faceDepth(visor, .22, .575)).toBeCloseTo(faceDepth(0, .22, .575), 2)
  expect(faceDepth(visor, 0, .30) - faceDepth(0, 0, .30)).toBeGreaterThan(.10)
})

test('weather hood and visor codes keep their piece numbers and the raised visor uses the next slot', () => {
  expect(headwearPiece('storm')).toBe(7)
  expect(headwearPiece('visor')).toBe(11)
  const variants = [[7, 'Wetterkapuze'], [11, 'Visierhelm'], [13, 'Visierhelm (offen)']] as const
  for (const [piece, label] of variants) {
    expect(wardrobe.head.pieces[piece - 1]).toBe(label)
    const appearance = defaultAppearance()
    appearance.gear.head = { piece, primary: 2, secondary: 20, trim: 9, pattern: 5 }
    for (const brows of [0, 4]) {
      appearance.features.brows = brows
      const code = encodeAppearance(appearance)
      expect(code).toMatch(brows ? /^ww5-/ : /^ww3-/)
      expect(decodeAppearance(code)?.gear.head).toEqual(appearance.gear.head)
    }
  }
  const face = '000102020004000001010101020202030b'
  expect(decodeAppearance('ww1-' + face + '0403021409' + '0000000000'.repeat(8))?.gear.head)
    .toEqual({ piece: 4, pattern: 3, primary: 2, secondary: 20, trim: 9 })
})

test.each([[0, 1, 1], [4, 2, 1], [5, 3, 0], [7, 5, 0], [9, 2, 1], [15, 5, 1]])(
  'fitted headwear clears the eyes and opened face for folk %i and head %i', (folkIndex, form, presentation) => {
    const appearance = defaultAppearance()
    changeFolk(appearance, folkIndex)
    Object.assign(appearance.features, { hair: 0, traits: 2, head: form, presentation })
    const head = characterHead(appearance)
    const color = { primary: 3, secondary: 20, trim: 9, pattern: 5 }
    const geometry = (piece: number) => {
      const mesh = new PixelMesh()
      headGear({ ...head, mesh }, { ...color, piece })
      return mesh.mesh()
    }
    const frontalHit = (mesh: Mesh, x: number, y: number) =>
      new Raycaster(new Vector3(head.width * x, head.height * y, 2), new Vector3(0, 0, -1)).intersectObject(mesh)[0]?.point.z ?? -1
    const face = head.mesh.mesh()
    const hood = geometry(7), visor = geometry(11), raised = geometry(13)
    const landmarks = head.human ?? head.elf ?? head.ox ?? head.beast
    const eyeX = landmarks?.eyeX ?? .218
    const eyeY = landmarks?.eyeY ?? .575
    for (const x of [-eyeX, eyeX]) {
      const eye = frontalHit(face, x, eyeY)
      for (const piece of [hood, visor, raised]) expect(frontalHit(piece, x, eyeY)).toBeLessThan(eye)
    }
    const mouthY = head.muzzle ? head.muzzle.y / head.height : .218
    const mouth = frontalHit(face, 0, mouthY)
    for (const piece of [hood, raised]) expect(frontalHit(piece, 0, mouthY)).toBeLessThan(mouth)
    expect(frontalHit(visor, 0, mouthY)).toBeGreaterThan(mouth + .018)
    if (head.muzzle) {
      for (const side of [-1, 1]) {
        const x = side * head.muzzle.width / head.width * .38
        expect(frontalHit(visor, x, mouthY)).toBeGreaterThan(frontalHit(face, x, mouthY) + .012)
      }
    }
    for (const [x, y] of [[0, .91], [.17, .86], [-.21, .78]]) {
      const ray = new Raycaster(new Vector3(head.width * x, head.height * y, -2), new Vector3(0, 0, 1))
      expect(ray.intersectObject(hood)[0]?.point.z).toBeLessThan(ray.intersectObject(face)[0].point.z)
    }
    const hoodPositions = hood.geometry.getAttribute('position')
    expect(hoodPositions.count).toBeGreaterThan(480)
    expect(hoodPositions.array.some((value, index) => index % 3 === 1 && value < -head.height * .17)).toBe(true)
    for (const piece of [face, hood, visor, raised]) piece.geometry.dispose()
  },
)

test.each(['storm', 'visor', 'visorOpen'] as const)('%s keeps the three dyes and the selected pattern', kind => {
  const head = characterHead(defaultAppearance())
  const gear = { piece: headwearPiece(kind), primary: 23, secondary: 20, trim: 9, pattern: 2 }
  const marked = (pattern: number) => {
    const mesh = new PixelMesh()
    headGear({ ...head, mesh }, { ...gear, pattern })
    return mesh.mesh().geometry
  }
  const first = marked(gear.pattern)
  const second = marked(6)
  const colors = first.getAttribute('color')
  const swatches = new Set<string>()
  for (let i = 0; i < colors.count; i++) swatches.add(new Color().fromBufferAttribute(colors, i).getHexString())
  for (const dye of [gear.primary, gear.secondary, gear.trim]) expect(swatches.has(new Color(dyes[dye][1]).getHexString())).toBe(true)
  expect(first.getAttribute('position').array).not.toEqual(second.getAttribute('position').array)
  first.dispose()
  second.dispose()
})
