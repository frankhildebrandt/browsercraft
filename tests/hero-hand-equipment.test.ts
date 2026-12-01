import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import { defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { HandModel } from '../src/render/hand-model'
import * as hero from '../src/render/characters/hero-figure'

afterEach(() => vi.restoreAllMocks())

test('an equipped first-person hand uses the hero grip and discards a late, superseded pose', async () => {
  const appearance = defaultAppearance()
  appearance.gear.rightHand = { piece: 2, pattern: 3, primary: 4, secondary: 6, trim: 8 }
  const avatar = encodeAppearance(appearance)
  const pending: ((mesh: Mesh<BoxGeometry, MeshStandardMaterial>) => void)[] = []
  const load = vi.spyOn(hero, 'heroViewHand').mockImplementation(() => new Promise(resolve => pending.push(resolve)))
  const model = new HandModel('right')
  model.style(avatar, 'rest')
  model.style(avatar, 'grip')
  expect(load.mock.calls.map(([, side, pose]) => [side, pose])).toEqual([[-1, 'rest'], [-1, 'grip']])
  const stale = new Mesh(new BoxGeometry(), new MeshStandardMaterial())
  const current = new Mesh(stale.geometry, new MeshStandardMaterial())
  const release = vi.spyOn(stale.material, 'dispose'), sharedGeometry = vi.spyOn(stale.geometry, 'dispose')
  pending[1](current)
  await Promise.resolve()
  pending[0](stale)
  await Promise.resolve()
  expect(current.parent?.name).toBe('Hand')
  expect(stale.parent).toBeNull()
  expect(release).toHaveBeenCalledOnce()
  expect(sharedGeometry).not.toHaveBeenCalled()
  model.style('taro', 'grip')
})
