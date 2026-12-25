import { readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { blockAudioProfiles } from '../src/blocks/block-audio'
import { Footsteps } from '../src/game/sound/footsteps'
import { sampleNames, SampleSelection, stepLevels, type SoundSurface } from '../src/game/sound/samples'
import { footstepLayers, groundWeather } from '../src/game/sound/footing'
import { blockAudio, blockSound, groundContact } from '../src/game/sound/surfaces'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { flowingWater } from '../src/world/water-level'

test('surface sounds follow material states and actual foot contact', () => {
  expect(blockSound(Block.Meadow)).toBe('grass')
  expect(blockSound(Block.Dock)).toBe('wood')
  expect(blockSound(Block.DockCopper)).toBe('metal')
  expect(blockSound(Block.OakStairs + 2)).toBe('wood')
  expect(blockSound(Block.DuneSand)).toBe('sand')
  expect(blockSound(Block.SnowyGranite)).toBe('snow')
  expect(blockSound(flowingWater(4))).toBe('water')
  expect(blockAudio(Block.SnowyGranite)).toBe(blockAudioProfiles.snow)
  expect(blockAudio(Block.OakStairs + 2)).toBe(blockAudio(Block.Boards))
  expect(blockAudio(Block.DockCopper)).toBe(blockAudio(Block.OxidizedCopper))
  expect(blockSound(Block.PaleScree)).toBe('gravel')
  expect(blockSound(Block.RedCarpet)).toBe('cloth')
  expect(groundContact([.5, .5, .5], (_, y) => y === 0 ? Block.OakHalf : Block.Air)).toEqual({ cell: [0, 0, 0], id: Block.OakHalf })
  expect(groundContact([-.08, 1, .5], (x, y) => x === 0 && y === 0 ? Block.Meadow : Block.Air)?.id).toBe(Block.Meadow)
})

test.each([Block.RedCarpet, Block.BlueCarpet, Block.MossCarpet])('carpet %i covers the floor only under the foot', carpet => {
  const read = (x: number, y: number) => y === 0 ? Block.Stone : x === 0 && y === 1 ? carpet : Block.Air
  expect(groundContact([.95, 1, .5], read)).toEqual({ cell: [0, 1, 0], id: carpet })
  expect(groundContact([1.05, 1, .5], read)?.id).toBe(Block.Stone)
})

test('foley tracks travel, ignores flight and blocked input, and plays a single landing or splash', () => {
  const footsteps = new Footsteps()
  const player = { pose: { position: [.5, 1, .5] as Vec3, yaw: 0, pitch: 0 }, grounded: true, swimming: false,
    flying: false, takeoff: false, travel: { walk: 0, swim: 0, climb: 0 } }
  const read = (_: number, y: number) => y === 0 ? Block.Snow : Block.Air
  for (let i = 0; i < 15; i++) expect(footsteps.update(player, read, true)).toBeUndefined()
  player.travel.walk = .91
  expect(footsteps.update(player, read, false)).toBeUndefined()
  expect(footsteps.update(player, read, false)).toMatchObject({ event: 'step', strength: .68, ground: { id: Block.Snow } })

  player.travel.walk = 0
  player.grounded = false
  player.pose.position[1] = 2.1
  footsteps.update(player, read, false)
  player.pose.position[1] = 1
  player.grounded = true
  expect(footsteps.update(player, read, false)?.event).toBe('land')
  expect(footsteps.update(player, read, false)).toBeUndefined()
  player.swimming = true
  expect(footsteps.update(player, read, false)?.event).toBe('splash')
  expect(footsteps.update(player, read, false)).toBeUndefined()
  player.flying = true
  player.travel.swim = 20
  expect(footsteps.update(player, read, true)).toBeUndefined()
})

test.each([
  { fast: false, speed: 4.7, contacts: 26 },
  { fast: true, speed: 7.5, contacts: 37 },
])('ten seconds at $speed blocks per second produce $contacts foot contacts', ({ fast, speed, contacts }) => {
  const footsteps = new Footsteps()
  const player = { pose: { position: [.5, 1, .5] as Vec3, yaw: 0, pitch: 0 }, grounded: true, swimming: false,
    flying: false, takeoff: false, travel: { walk: speed / 60, swim: 0, climb: 0 } }
  const events = Array.from({ length: 600 }, () => footsteps.update(player, () => Block.Meadow, fast))
  expect(events.filter(cue => cue?.event === 'step')).toHaveLength(contacts)
})

test('a jump pushes off from the ground it leaves', () => {
  const player = { pose: { position: [.5, 1.11, .5] as Vec3, yaw: 0, pitch: 0 }, grounded: false, swimming: false,
    flying: false, takeoff: true, travel: { walk: 0, swim: 0, climb: 0 } }
  expect(new Footsteps().update(player, (_, y) => y === 0 ? Block.Boards : Block.Air, false))
    .toMatchObject({ event: 'step', ground: { id: Block.Boards } })
})

test('all sound variants ship locally', () => {
  const actual = readdirSync(new URL('../public/audio/', import.meta.url)).filter(file => file.endsWith('.mp3')).sort()
  expect(actual).toEqual(sampleNames.map(name => name + '.mp3').sort())
})

test('each surface has four dedicated steps and never replays either of the last two', () => {
  const samples = new SampleSelection()
  for (const material of Object.keys(stepLevels) as SoundSurface[]) {
    const clips = ['a', 'b', 'c', 'd'].map(take => `step-${material}-${take}`)
    expect(sampleNames).toEqual(expect.arrayContaining(clips))
    const recent: string[] = []
    for (let i = 0; i < 20; i++) {
      const clip = samples.surface(material)
      expect(clips).toContain(clip)
      expect(recent.slice(-2)).not.toContain(clip)
      recent.push(clip)
    }
  }
})

test('wet ground retains its material, and snow masks it as the coat thickens', () => {
  const dry = { pooled: false, wetness: 0, snowCover: 0 }
  const wet = { ...dry, wetness: .64 }
  const audible = (id: number, weather = dry) =>
    footstepLayers(blockAudio(id), weather).filter(layer => layer.weight > .04).map(layer => layer.sample)
  expect(audible(Block.Meadow)).toEqual(['grass'])
  expect(audible(Block.Earth)).toEqual(['earth'])
  expect(audible(Block.Ice)).toEqual(['ice'])
  expect(audible(Block.Meadow, wet)).toEqual(['wet-grass'])
  expect(audible(Block.PaleScree, wet)).toEqual(['wet-gravel'])
  expect(audible(Block.Stone, wet)).toEqual(['wet-stone'])
  expect(audible(Block.Sand, wet)).toEqual(['wet-sand'])
  expect(audible(Block.Dock, wet)).toEqual(['wood', 'puddle'])
  expect(audible(Block.Ice, wet)).toEqual(['ice', 'slush'])
  expect(audible(Block.Snow, wet)).toEqual(['slush'])
  expect(audible(Block.Dock, { ...dry, snowCover: .42 })).toEqual(['snow', 'wood'])
  expect(audible(Block.Dock, { ...dry, snowCover: .9 })).toEqual(['snow'])
  expect(audible(Block.Stone, { ...wet, snowCover: .9 })).toEqual(['slush'])
})

test('contact-column shelter, real water at the feet and wet shores are sampled separately', () => {
  const contact = { id: Block.Sand, cell: [0, 30, 0] as Vec3 }
  const position: Vec3 = [.5, 31, .5]
  const climate = { wetness: .85, snowCover: .8 }
  const sand = blockAudio(Block.Sand)
  const covered = { precipitationCeiling: () => 34, submerged: () => false }
  expect(groundWeather(covered, position, contact, climate, sand)).toEqual({ wetness: 0, snowCover: 0, pooled: false })
  const ground = { precipitationCeiling: () => 31, submerged: (x: number, y: number) => x === 1.5 && y < 31 }
  expect(groundWeather(ground, position, contact, { wetness: 0, snowCover: 0 }, sand)).toEqual({ wetness: .58, snowCover: 0, pooled: false })
  const slab = { id: Block.OakHalf, cell: [0, 30, 0] as Vec3 }
  expect(groundWeather(ground, [.5, 30.5, .5], slab, climate, blockAudio(Block.OakHalf))).toEqual({ ...climate, pooled: false })
  const puddle = { ...ground, submerged: (x: number) => x === .5 }
  const pooled = groundWeather(puddle, position, contact, climate, sand)
  expect(footstepLayers(sand, pooled).map(layer => layer.sample)).toEqual(['puddle', 'sand'])
})

test('tool strikes, breaking and placing hard blocks have distinct attacks', () => {
  const samples = new SampleSelection()
  for (const material of ['stone', 'wood'] as const) {
    const clips = (['chip', 'mine', 'place'] as const).map(event => samples.block(material, event))
    expect(new Set(clips).size).toBe(3)
    expect(clips).not.toContain(samples.surface(material))
  }
  expect(samples.block('metal', 'chip')).toBe('metal-hit')
})
