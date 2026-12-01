import { readFile } from 'node:fs/promises'
import { Texture, TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { afterAll, beforeAll, vi } from 'vitest'
import { changeFolk, defaultAppearance } from '../src/characters/appearance'
import { emptyGear, gearSlots } from '../src/characters/wardrobe'

/** Read the shipped GLBs with the game loader; geometry checks do not need a GPU texture. */
export function usePaintedHeroAssets() {
  beforeAll(() => {
    vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(async url => {
      const bytes = await readFile(new URL('../public/characters/' + url.split('/').pop(), import.meta.url))
      return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
    })
    vi.spyOn(TextureLoader.prototype, 'loadAsync').mockResolvedValue(new Texture())
  })
  afterAll(() => vi.restoreAllMocks())
}

export function unequippedHero(folk: number, presentation = 0) {
  const appearance = defaultAppearance()
  changeFolk(appearance, folk)
  Object.assign(appearance.features, { presentation, hair: 0, beard: 0 })
  for (const slot of gearSlots) appearance.gear[slot] = emptyGear()
  return appearance
}
