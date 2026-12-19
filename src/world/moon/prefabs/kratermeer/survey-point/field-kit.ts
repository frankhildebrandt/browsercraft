import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane } from '../../drawing/bearings'

const cloths = { Leinen: B.LinenCurtain, Ocker: B.OchreCurtain } as const
const samples = { Bimsstein: B.Pumice, Basalt: B.Basalt, Mondbein: B.MoonIvory } as const

/** The expedition's flag beside the samples, clear of the instrument; its pole has been leaning since Tamo Reck saluted it. */
export function flag(p: PrefabBuilder, cloth: keyof typeof cloths) {
  p.box(6, 1, 3, 6, 3, 3, B.IronFence)
  p.box(6, 3, 4, 6, 5, 4, B.IronFence)
  p.box(6, 5, 5, 6, 7, 5, B.IronFence)
  p.box(4, 6, 5, 5, 7, 5, pane(p, cloths[cloth]))
  p.cell(6, 8, 5, B.QuartzLantern)
}

/** Labelled samples next to the chest, one still waiting for its lid. */
export function crates(p: PrefabBuilder, rock: keyof typeof samples) {
  p.box(5, 1, 1, 5, 1, 2, B.FreightCrate)
  p.cell(5, 2, 1, samples[rock])
  p.cell(3, 1, 4, samples[rock])
  p.cell(5, 1, 4, B.SurveyStone)
}

/** Boots have pressed the dust down to the dark ground, one step left and one step right. */
export function footprints(p: IslandPrefab, entrance: number) {
  for (let z = entrance; z > 2; z--) p.cell(z % 2, p.ground(z % 2, z), z, B.GraveShale)
  for (let x = 1; x < 4; x++) p.cell(x, 0, 2 + x % 2, B.GraveShale)
}
