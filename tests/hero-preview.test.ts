import { Group, Mesh, BoxGeometry } from 'three'
import { expect, test, vi } from 'vitest'
import { defaultAppearance } from '../src/characters/appearance'
import { CharacterPreview } from '../src/render/characters/character-preview'
import * as heroes from '../src/render/characters/hero-figure'

vi.mock('three', async importOriginal => ({
  ...await importOriginal<typeof import('three')>(),
  WebGLRenderer: class { setSize() {} setClearAlpha() {} },
}))

test('a late hero load cannot replace the current preview or reopen a cleared preview', async () => {
  const loads: ((model: Group) => void)[] = []
  const loader = vi.spyOn(heroes, 'heroFigure').mockImplementation(() => new Promise(resolve => loads.push(resolve)))
  const dispose = vi.spyOn(heroes, 'disposeHeroFigure')
  const model = () => new Group().add(new Mesh(new BoxGeometry()))
  try {
    const preview = new CharacterPreview({} as HTMLCanvasElement)
    const a = preview.show(defaultAppearance())
    const b = preview.show(defaultAppearance())
    const current = model()
    loads[1](current)
    expect(await b).toBe(true)
    const stale = model()
    loads[0](stale)
    expect(await a).toBe(false)
    expect(dispose).toHaveBeenCalledWith(stale)
    expect(current.parent).toBeTruthy()
    const c = preview.show(defaultAppearance())
    preview.clear()
    loads[2](model())
    expect(await c).toBe(false)
    expect(current.parent).toBeNull()
    expect(dispose).toHaveBeenCalledTimes(3)
  } finally {
    loader.mockRestore()
    dispose.mockRestore()
  }
})
