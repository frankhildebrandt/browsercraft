import type { IslandBiome } from '../../biomes'
import { Block } from '../../block-ids'
import { caveCharacter } from '../cave-biomes'

export const caveZones = ['dripstone', 'garden', 'fungus', 'crystal', 'frost', 'ember', 'fossil'] as const
export type CaveZone = typeof caveZones[number]

/** Rock faces of a zone. The rest of the natural rock shows through between them. */
export interface ZoneRock {
  readonly wall: number
  readonly floor: number
  readonly accent: number
  /** Share of the faces covered in patches, and the share of single accent blocks among them. */
  readonly cover: number
  readonly accents: number
}

export const zoneRock: Record<CaveZone, ZoneRock> = {
  dripstone: { wall: Block.Travertine, floor: Block.Limestone, accent: Block.LimeRib, cover: .52, accents: .05 },
  garden: { wall: Block.Moss, floor: Block.Moss, accent: Block.MossCobble, cover: .64, accents: .16 },
  fungus: { wall: Block.VioletTuff, floor: Block.SporeLoam, accent: Block.RootLoam, cover: .74, accents: .12 },
  crystal: { wall: Block.VioletTuff, floor: Block.GlassScree, accent: Block.Amethyst, cover: .7, accents: .06 },
  frost: { wall: Block.Ice, floor: Block.Snow, accent: Block.RimeShale, cover: .76, accents: .14 },
  ember: { wall: Block.Basalt, floor: Block.Cinder, accent: Block.Emberstone, cover: .8, accents: .05 },
  fossil: { wall: Block.GraveShale, floor: Block.PaleScree, accent: Block.FossilImprint, cover: .72, accents: .05 },
}

type Shares = Partial<Record<CaveZone, number>>

/** Zones that belong to the climate above. Shares of one row add up to one. */
const regional: Record<ReturnType<typeof caveCharacter>, Shares> = {
  volcanic: { ember: .62, crystal: .18, fossil: .2 },
  wet: { garden: .42, fungus: .36, dripstone: .22 },
  cold: { frost: .5, crystal: .24, dripstone: .26 },
  ancient: { fossil: .42, dripstone: .32, fungus: .26 },
  crystal: { crystal: .56, dripstone: .22, garden: .22 },
  mild: { dripstone: .24, garden: .22, fungus: .2, crystal: .18, fossil: .16 },
}
const molten: Shares = { ember: .58, crystal: .22, fossil: .2 }

function pick(shares: Shares, roll: number): CaveZone {
  for (const zone of caveZones) {
    roll -= shares[zone] ?? 0
    if (roll < 0) return zone
  }
  return 'dripstone'
}

/** Nothing green or frozen grows beside a lava lake. */
export const zoneOf = (biome: IslandBiome, overLava: boolean, roll: number) =>
  pick(overLava ? molten : regional[caveCharacter(biome)], roll)
