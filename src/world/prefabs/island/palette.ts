import { Block } from '../../block-ids'
import { biomes } from '../../biomes'
import type { IslandBiome } from '../../biomes'
import { expansionProfile } from '../../expanded-biomes'
import { foodForBiome } from '../../foods'
import type { PrefabDesign } from './prefab-design'
import type { PrefabPalette } from './prefab-builder'

type Stone = readonly [stone: number, trim: number]
const styles: Partial<Record<IslandBiome, Stone>> = {
  mediterran: [Block.LimestoneAshlar, Block.Terracotta], wueste: [Block.Sandstone, Block.SandstoneCarving],
  gipsduenen: [Block.Gypsum, Block.IvoryTile], salzpfanne: [Block.Sandstone, Block.SaltCrust],
  steppe: [Block.Sandstone, Block.OchreTile], savanne: [Block.Ruststone, Block.RedClay],
  sumpf: [Block.MossCobble, Block.Shale], schlamm: [Block.Shale, Block.Brick], mangroven: [Block.MossCobble, Block.Travertine],
  vulkan: [Block.BasaltBricks, Block.Emberstone], basaltwueste: [Block.BasaltColumn, Block.Obsidian],
  aschelande: [Block.TuffBricks, Block.Pumice], urban: [Block.FlemishBrick, Block.CopperPanel],
  regenwald: [Block.MossCobble, Block.JadeInlay], ebenholzdschungel: [Block.Serpentine, Block.JadeInlay],
  nebelwald: [Block.MossCobble, Block.GreenCeramic], birkenhain: [Block.LimestoneAshlar, Block.Travertine],
  herbstwald: [Block.CutStone, Block.AmberClay], mammutwald: [Block.GraniteAshlar, Block.MossCobble],
  nadelwald: [Block.Shale, Block.CutStone], zedernhochland: [Block.BlueSlate, Block.CutStone],
  alpen: [Block.GraniteAshlar, Block.BlueSlate], smaragdtal: [Block.Serpentine, Block.Granite],
  winterlande: [Block.Granite, Block.MarbleFrieze], frostfjord: [Block.BlueSlate, Block.Quartz],
  kristallhochland: [Block.GraniteColumn, Block.Amethyst], marmorkarst: [Block.Marble, Block.Travertine],
  kupfercanyon: [Block.Ruststone, Block.OxidizedCopper], suedsee: [Block.Limestone, Block.CoralCeramic],
  klippen: [Block.Chalk, Block.Shale],
  mondseen: [Block.SlateMosaic, Block.QuartzPillar], leuchtmoor: [Block.MossCobble, Block.Serpentine],
  kelpkueste: [Block.BlueSlate, Block.OxidizedCopper], perlenlagune: [Block.Travertine, Block.ShellRelief],
  hafermark: [Block.LimestoneAshlar, Block.SunstoneBrick], sporendelta: [Block.VioletTuff, Block.RootWicker],
  reifgrat: [Block.RimeShale, Block.RimeveinPillar], flutgarten: [Block.TideLimestone, Block.TideMosaic],
  nebelterrassen: [Block.TideLimestone, Block.GreenCeramic], windnadeln: [Block.SunstoneBrick, Block.StormCopper],
  kupferarkaden: [Block.SunstoneBrick, Block.StormCopper], sturmwerften: [Block.TideLimestone, Block.StormCopper],
  daemmerhain: [Block.VioletTuff, Block.RootWicker], donnerweiden: [Block.SunstoneBrick, Block.CompassMosaic],
  sonnengeoden: [Block.VioletTuff, Block.SunstoneBrick], wurzelwildnis: [Block.MossCobble, Block.RootWicker],
  nordwerk: [Block.RimeShale, Block.StormCopper],
  windklamm: [Block.FjordStonework, Block.KnotworkStone],
  rotbruch: [Block.SlagBrick, Block.ScorchedKeystone],
  nebelkrone: [Block.CryptMasonry, Block.OssuaryRelief],
  grauweite: [Block.WindAshlar, Block.WaveCarving],
  kronenfall: [Block.CrownAshlar, Block.BrambleRelief],
}
const boards: Partial<Record<number, number>> = {
  [Block.BirchLog]: Block.BirchBoards, [Block.LarchLog]: Block.LarchBoards, [Block.RedwoodLog]: Block.RedwoodBoards,
  [Block.MangroveLog]: Block.MangroveBoards, [Block.AcaciaLog]: Block.AcaciaBoards, [Block.CedarLog]: Block.CedarBoards,
  [Block.MapleLog]: Block.MapleBoards, [Block.EbonyLog]: Block.EbonyBoards,
}
const shoreWood: Partial<Record<IslandBiome, number>> = {
  alpen: Block.LarchLog, wueste: Block.AcaciaLog, suedsee: Block.MangroveLog, sumpf: Block.MangroveLog,
  regenwald: Block.EbonyLog, nadelwald: Block.CedarLog, winterlande: Block.LarchLog, mediterran: Block.AcaciaLog,
}

export function prefabPalette(biome: IslandBiome, design: Pick<PrefabDesign, 'family' | 'trimOffset'>, hue: number): PrefabPalette {
  const [stone, accent] = styles[biome] ?? [Block.CutStone, Block.Limestone]
  const beam = expansionProfile(biome)?.log ?? shoreWood[biome] ?? Block.Log
  const trims = [accent, stone, accent, Block.OxidizedCopper, accent, stone, accent, Block.CutStone]
  const trim = trims[(hue + design.trimOffset) % trims.length]
  const reef = design.family === 'reef'
  const growth = reef ? (biome === 'suedsee' || biome === 'mediterran' || biome === 'perlenlagune' ? Block.Coral : Block.Serpentine)
    : biome === 'wueste' || biome === 'gipsduenen' || biome === 'salzpfanne' ? Block.Cactus
    : biome === 'rotbruch' ? Block.CinderThorn
    : biome === 'nebelkrone' ? Block.MistBerryBramble
    : biome === 'grauweite' ? Block.ThornPearBush
    : biome === 'kronenfall' ? Block.GreyBarleyPatch
    : biome === 'temperate' ? Block.Leaves : biomes[biome].leaves
  const light = biome === 'windklamm' ? Block.FjordBeacon : biome === 'rotbruch' ? Block.SulfurGlass :
    biome === 'nebelkrone' ? Block.Witchglass : biome === 'grauweite' ? Block.SaltLantern :
    biome === 'kronenfall' ? Block.WardLantern : [Block.CopperLantern, Block.QuartzLantern, Block.Glow][hue % 3]
  return { stone, trim, beam, wood: boards[beam] ?? Block.Boards, growth, light, food: foodForBiome.get(biome)! }
}
