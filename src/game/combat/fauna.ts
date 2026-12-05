import type { IslandBiome } from '../../world/biomes'
import type { MobKind } from './bestiary'

/** Kinds of landscape with their own wildlife. */
export type Habitat = 'forest' | 'meadow' | 'steppe' | 'mountain' | 'frost' | 'marsh' | 'coast' | 'ember' | 'ruin'

const habitats: Partial<Readonly<Record<IslandBiome, Habitat>>> = {
  birkenhain: 'forest', herbstwald: 'forest', nadelwald: 'forest', nebelwald: 'forest', mammutwald: 'forest', regenwald: 'forest',
  ebenholzdschungel: 'forest', daemmerhain: 'forest', wurzelwildnis: 'forest', zedernhochland: 'forest',
  temperate: 'meadow', hafermark: 'meadow', donnerweiden: 'meadow', mediterran: 'meadow', kronenfall: 'meadow', smaragdtal: 'meadow',
  flutgarten: 'meadow', nebelterrassen: 'meadow',
  steppe: 'steppe', savanne: 'steppe', grauweite: 'steppe', wueste: 'steppe', basaltwueste: 'steppe', salzpfanne: 'steppe',
  gipsduenen: 'steppe', kupfercanyon: 'steppe', rotbruch: 'steppe', sonnengeoden: 'steppe',
  alpen: 'mountain', koenigsgipfel: 'mountain', tafelkrone: 'mountain', kreidebruch: 'mountain', marmorkarst: 'mountain',
  kristallhochland: 'mountain', windnadeln: 'mountain', windklamm: 'mountain', klippen: 'mountain',
  winterlande: 'frost', frostfjord: 'frost', reifgrat: 'frost', nordwerk: 'frost',
  sumpf: 'marsh', schlamm: 'marsh', leuchtmoor: 'marsh', sporendelta: 'marsh', mondseen: 'marsh', mangroven: 'marsh',
  suedsee: 'coast', kelpkueste: 'coast', perlenlagune: 'coast', sturmwerften: 'coast',
  vulkan: 'ember', aschelande: 'ember',
  urban: 'ruin', nebelkrone: 'ruin', kupferarkaden: 'ruin',
}

/** The wildlife of a habitat: the species of its camps, the rare elite and the boss of its lairs. */
export interface Fauna {
  /** Species of ordinary camps, drawn evenly. At least two of them leave passers-by alone and settle near the dock. */
  readonly common: readonly MobKind[]
  readonly elite: MobKind
  readonly boss: MobKind
}

export const fauna: Readonly<Record<Habitat, Fauna>> = {
  forest: { common: ['mossling', 'bristle-boar', 'dusk-wolf', 'dew-slime'], elite: 'moor-troll', boss: 'elder-boar' },
  meadow: { common: ['mossling', 'dew-slime', 'bristle-boar', 'thorn-beetle', 'dusk-wolf'], elite: 'moor-troll', boss: 'elder-boar' },
  steppe: { common: ['thorn-beetle', 'scree-imp', 'bristle-boar'], elite: 'reef-crusher', boss: 'summit-colossus' },
  mountain: { common: ['scree-imp', 'dusk-wolf', 'thorn-beetle', 'bristle-boar'], elite: 'frost-maul', boss: 'summit-colossus' },
  frost: { common: ['rime-wolf', 'wisp', 'scree-imp', 'mossling'], elite: 'frost-maul', boss: 'rime-colossus' },
  marsh: { common: ['dew-slime', 'mossling', 'wisp', 'tide-crab', 'dusk-wolf'], elite: 'moor-troll', boss: 'elder-boar' },
  coast: { common: ['tide-crab', 'dew-slime', 'thorn-beetle', 'scree-imp'], elite: 'reef-crusher', boss: 'reef-queen' },
  ember: { common: ['emberling', 'scree-imp', 'thorn-beetle', 'wisp'], elite: 'cinder-brute', boss: 'ember-heart' },
  ruin: { common: ['wisp', 'scree-imp', 'dusk-wolf', 'thorn-beetle'], elite: 'cinder-brute', boss: 'summit-colossus' },
}

export const habitatOf = (biome: IslandBiome): Habitat => habitats[biome] ?? 'meadow'
/** The wildlife of an island with `biome`. */
export const islandFauna = (biome: IslandBiome): Fauna => fauna[habitatOf(biome)]
