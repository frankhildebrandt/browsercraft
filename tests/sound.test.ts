import { readdirSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { Footsteps } from '../src/game/sound/footsteps'
import { sampleNames, SampleSelection } from '../src/game/sound/samples'
import { blockSound, groundSound } from '../src/game/sound/surfaces'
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
  expect(groundSound([.5, .5, .5], (_, y) => y === 0 ? Block.OakHalf : Block.Air)).toBe('wood')
  expect(groundSound([-.08, 1, .5], (x, y) => x === 0 && y === 0 ? Block.Meadow : Block.Air)).toBe('grass')
})

test('foley tracks travel, ignores flight and blocked input, and plays a single landing or splash', () => {
  const play = vi.fn()
  const footsteps = new Footsteps(play)
  const player = { pose: { position: [.5, 1, .5] as Vec3, yaw: 0, pitch: 0 }, grounded: true, swimming: false,
    flying: false, travel: { walk: 0, swim: 0, climb: 0 } }
  const read = (_: number, y: number) => y === 0 ? Block.Snow : Block.Air
  for (let i = 0; i < 15; i++) footsteps.update(player, read, true)
  expect(play).not.toHaveBeenCalled()
  player.travel.walk = .6
  footsteps.update(player, read, false)
  footsteps.update(player, read, false)
  expect(play).toHaveBeenLastCalledWith('snow', 'step', .68)

  player.travel.walk = 0
  player.grounded = false
  player.pose.position[1] = 2.1
  footsteps.update(player, read, false)
  player.pose.position[1] = 1
  player.grounded = true
  footsteps.update(player, read, false)
  footsteps.update(player, read, false)
  expect(play.mock.calls.filter(([, action]) => action === 'land')).toHaveLength(1)
  player.swimming = true
  footsteps.update(player, read, false)
  footsteps.update(player, read, false)
  expect(play.mock.calls.filter(([, action]) => action === 'splash')).toHaveLength(1)
  player.flying = true
  player.travel.swim = 20
  footsteps.update(player, read, true)
  expect(play).toHaveBeenCalledTimes(3)
})

test('all sound variants ship locally and alternate rather than repeating the same take', () => {
  const actual = readdirSync(new URL('../public/audio/', import.meta.url)).filter(file => file.endsWith('.mp3')).sort()
  expect(actual).toEqual(sampleNames.map(name => name + '.mp3').sort())
  const samples = new SampleSelection()
  expect(new Set([samples.surface('wood'), samples.surface('wood')])).toEqual(new Set(['wood-a', 'wood-b']))
})
