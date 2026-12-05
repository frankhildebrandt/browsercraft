import { Item } from '../../world/block-ids'
import type { AbilityId, AuraId } from './abilities'
import type { Resistances } from './damage'
import type { CombatStats } from './fighter-stats'

/** The body plan of a mob, which decides its model, its footprint and who comes to its aid. */
export type MobFamily = 'beast' | 'brute' | 'crawler' | 'blob'

/** Body sizes from a hand-high critter to a boss that towers over the trees. */
export const mobSizes = {
  tiny: { name: 'winzig', scale: .5 },
  small: { name: 'klein', scale: .75 },
  medium: { name: 'mittelgroß', scale: 1 },
  large: { name: 'groß', scale: 1.5 },
  huge: { name: 'riesig', scale: 2.3 },
  colossal: { name: 'kolossal', scale: 3.4 },
} as const
export type MobSize = keyof typeof mobSizes

/** How strong a mob is for its level: bosses are meant for a group or a much stronger character. */
export const mobRanks = {
  normal: { name: '', health: 1, power: 1, xp: 1 },
  elite: { name: 'Elite', health: 3.2, power: 1.35, xp: 3 },
  boss: { name: 'Boss', health: 40, power: 1.6, xp: 14 },
} as const
export type MobRank = keyof typeof mobRanks

/** Passive mobs run when attacked, neutral ones fight back, hostile ones attack on sight. */
export type MobTemper = 'passive' | 'neutral' | 'hostile'

/** Half width and height of each body plan at medium size, in blocks. */
export const mobBodies: Readonly<Record<MobFamily, { readonly radius: number; readonly height: number }>> = {
  beast: { radius: .55, height: 1.05 },
  brute: { radius: .5, height: 1.9 },
  crawler: { radius: .62, height: .62 },
  blob: { radius: .45, height: .8 },
}

/** Surface pattern painted into the texture atlas of a mob. */
export type MobSkin = 'fur' | 'bristle' | 'stone' | 'shell' | 'slime' | 'ember' | 'moss' | 'rime'
/** Optional body parts that change the silhouette of a body plan. */
export type MobTrait = 'tusks' | 'mane' | 'brush' | 'horns' | 'boulders' | 'pincers' | 'spines' | 'crown' | 'core' | 'antlers' | 'club'

/** How a mob looks: the renderer builds its simple skinned mesh and its texture from this. */
export interface MobLook {
  readonly skin: MobSkin
  readonly coat: number
  readonly marking: number
  /** Mane, moss, frills and other soft trim. */
  readonly trim: number
  /** Tusks, claws, horns, shell rims and other hard parts. */
  readonly hard: number
  readonly eye: number
  readonly traits?: readonly MobTrait[]
  /** How strongly the body glows by itself, from 0 to 1. */
  readonly glow?: number
  /** Blocks the body floats above the ground. */
  readonly hover?: number
}

/** A special ability in a mob's rotation with the conditions for using it; earlier entries go first. */
export interface MobMove {
  readonly ability: AbilityId
  /** Seconds between two uses; the ability's own cooldown when absent. */
  readonly every?: number
  /** Seconds into the fight before the first use. */
  readonly first?: number
  /** Only against a target at least this many blocks away. */
  readonly beyond?: number
  /** Only against a target at most this many blocks away. */
  readonly within?: number
  /** Only once its own health is at or below this share. */
  readonly below?: number
  /** Aim at a random player of the fight instead of the one it attacks. */
  readonly pick?: 'random'
}

/** A stage of a boss fight that starts once the boss's health falls to a share of its full health. */
export interface MobPhase {
  readonly below: number
  /** What the boss calls out when the phase begins. */
  readonly say?: string
  /** The specials of this phase, replacing those of the phase before. */
  readonly moves: readonly MobMove[]
  /** An effect the boss gains for the rest of the fight. */
  readonly aura?: AuraId
}

/** How a mob behaves outside of and in a fight. */
export interface MobBehaviour {
  readonly temper: MobTemper
  /** Blocks at which a hostile mob notices a character of its own level. */
  readonly sight: number
  /** Blocks from its home after which it gives up the chase, walks back and recovers. */
  readonly leash: number
  /** Blocks it strolls around its home while nothing happens; 0 stands guard. */
  readonly roam: number
  /** Share of its health below which it runs from the fight once. */
  readonly fleeBelow?: number
  /** Blocks within which mobs of the same family join its fight. */
  readonly rally?: number
  /** Blocks a ranged mob tries to keep between itself and its target. */
  readonly keep?: number
}

/** A possible drop: `chance` from 0 to 1 for a stack of `count` of `item`. */
export interface MobDrop { readonly item: number; readonly chance: number; readonly count: readonly [number, number] }
export interface MobLoot { readonly taler: readonly [number, number]; readonly drops?: readonly MobDrop[] }

/** A species of mob: its body, strength, behaviour, abilities and what it leaves behind. */
export interface MobSpecies {
  readonly name: string
  readonly plural: string
  /** One line for the bestiary in the manual. */
  readonly lore: string
  readonly family: MobFamily
  readonly look: MobLook
  readonly size: MobSize
  readonly rank: MobRank
  /** Lowest and highest level; mobs far from the dock are stronger. */
  readonly levels: readonly [number, number]
  /** Health and attack power of a level 1 specimen of normal rank. */
  readonly health: number
  readonly power: number
  readonly armor: number
  readonly resist?: Resistances
  /** Running speed in blocks per second; it strolls at under half of that. */
  readonly speed: number
  /** How many live together in a camp. */
  readonly pack: readonly [number, number]
  /** The basic attack it uses whenever nothing else is ready. */
  readonly attack: AbilityId
  readonly moves: readonly MobMove[]
  readonly phases?: readonly MobPhase[]
  /** Seconds of fighting after which it goes berserk and the fight is as good as lost. */
  readonly berserk?: number
  readonly behaviour: MobBehaviour
  /** Stuns, roots, slows and taunts do not work on it. */
  readonly unshakable?: true
  /** Seconds until it is back after its death. */
  readonly respawn: number
  readonly loot: MobLoot
}

const critter: MobBehaviour = { temper: 'passive', sight: 0, leash: 24, roam: 6 }
const grazer: MobBehaviour = { temper: 'neutral', sight: 0, leash: 30, roam: 7 }
const hunter: MobBehaviour = { temper: 'hostile', sight: 11, leash: 36, roam: 8, rally: 9 }
const lairBoss: MobBehaviour = { temper: 'hostile', sight: 16, leash: 42, roam: 3 }

export const bestiary = {
  'mossling': {
    name: 'Moosling', plural: 'Mooslinge', lore: 'Ein handgroßer Moosball, der bei Gefahr davonhüpft.',
    family: 'blob', size: 'tiny', rank: 'normal', levels: [1, 1], health: 26, power: 3, armor: 0, speed: 3.6, pack: [2, 4],
    look: { skin: 'moss', coat: 0x6f9a45, marking: 0x9fc65f, trim: 0x4f7a34, hard: 0x3a4a2a, eye: 0x1c2416, traits: ['brush'] },
    attack: 'slap', moves: [], behaviour: critter, respawn: 45, loot: { taler: [0, 1] },
  },
  'dew-slime': {
    name: 'Tauschleim', plural: 'Tauschleime', lore: 'Ein träger Tropfen aus Tau, der zurückklatscht, wenn man ihn stört.',
    family: 'blob', size: 'small', rank: 'normal', levels: [1, 3], health: 60, power: 5, armor: 0, speed: 3, pack: [1, 3],
    resist: { blunt: .3, frost: -.3 },
    look: { skin: 'slime', coat: 0x63b8c9, marking: 0xb9eef2, trim: 0x3f8fa3, hard: 0xe9fbff, eye: 0x173a44, traits: ['core'] },
    attack: 'slap', moves: [], behaviour: grazer, respawn: 60, loot: { taler: [1, 3] },
  },
  'bristle-boar': {
    name: 'Borstenkeiler', plural: 'Borstenkeiler', lore: 'Wühlt friedlich im Unterholz, bis ihm jemand zu nahe tritt. Dann nimmt er Anlauf.',
    family: 'beast', size: 'medium', rank: 'normal', levels: [2, 5], health: 84, power: 6, armor: 14, speed: 5.4, pack: [1, 3],
    look: { skin: 'bristle', coat: 0x5b4636, marking: 0x8a6c4f, trim: 0x2f2620, hard: 0xe8dfc8, eye: 0x1a1512, traits: ['tusks', 'mane'] },
    attack: 'gore', moves: [{ ability: 'boar-rush', first: 2, beyond: 5 }],
    behaviour: { ...grazer, rally: 8 }, respawn: 75, loot: { taler: [2, 5] },
  },
  'dusk-wolf': {
    name: 'Dämmerwolf', plural: 'Dämmerwölfe', lore: 'Jagt im Rudel und greift an, sobald er Witterung aufnimmt.',
    family: 'beast', size: 'medium', rank: 'normal', levels: [3, 6], health: 74, power: 6, armor: 8, speed: 6.4, pack: [2, 3],
    look: { skin: 'fur', coat: 0x5d6470, marking: 0xbfc4c8, trim: 0x32363f, hard: 0xece6d6, eye: 0xf2c14e, traits: ['brush'] },
    attack: 'bite', moves: [{ ability: 'rend', first: 3 }],
    behaviour: { ...hunter, fleeBelow: .18 }, respawn: 90, loot: { taler: [3, 6] },
  },
  'rime-wolf': {
    name: 'Reifwolf', plural: 'Reifwölfe', lore: 'Der weiße Vetter des Dämmerwolfs, zäh gegen Frost und empfindlich gegen Feuer.',
    family: 'beast', size: 'medium', rank: 'normal', levels: [3, 6], health: 78, power: 6, armor: 10, speed: 6.2, pack: [2, 3],
    resist: { frost: .6, fire: -.4 },
    look: { skin: 'rime', coat: 0xe6edf2, marking: 0x9fc0d8, trim: 0xb9cbd8, hard: 0xf6f6f0, eye: 0x6fc3e8, traits: ['brush', 'mane'] },
    attack: 'bite', moves: [{ ability: 'rend', first: 3 }],
    behaviour: hunter, respawn: 90, loot: { taler: [3, 6] },
  },
  'thorn-beetle': {
    name: 'Dornkäfer', plural: 'Dornkäfer', lore: 'Ein gepanzerter Käfer, der Stacheln verschießt. Klingen gleiten an ihm ab, Wucht knackt ihn.',
    family: 'crawler', size: 'small', rank: 'normal', levels: [2, 4], health: 66, power: 5, armor: 46, speed: 3.6, pack: [1, 3],
    resist: { blade: .35, pierce: .35, blunt: -.3 },
    look: { skin: 'shell', coat: 0x6b4a2a, marking: 0xc98b3c, trim: 0x3c2a18, hard: 0xe4c98a, eye: 0x120d08, traits: ['spines'] },
    attack: 'pincer', moves: [{ ability: 'spine-volley', beyond: 4 }],
    behaviour: { ...grazer, keep: 7 }, respawn: 70, loot: { taler: [2, 4], drops: [{ item: Item.Rod, chance: .25, count: [1, 2] }] },
  },
  'tide-crab': {
    name: 'Gezeitenkrabbe', plural: 'Gezeitenkrabben', lore: 'Sonnt sich am Ufer und zieht sich bei Gefahr in die Panzerhaltung zurück.',
    family: 'crawler', size: 'small', rank: 'normal', levels: [1, 3], health: 58, power: 5, armor: 34, speed: 4, pack: [2, 4],
    resist: { blade: .25, frost: .3, storm: -.4 },
    look: { skin: 'shell', coat: 0xb5533c, marking: 0xf0a868, trim: 0x7a2f24, hard: 0xf7e3c0, eye: 0x1a1010, traits: ['pincers'] },
    attack: 'pincer', moves: [{ ability: 'shell-stance', below: .5 }],
    behaviour: grazer, respawn: 60, loot: { taler: [1, 3] },
  },
  'scree-imp': {
    name: 'Geröllwicht', plural: 'Geröllwichte', lore: 'Ein kleiner Kerl aus Geröll, der mit Steinen wirft und nie allein kommt.',
    family: 'brute', size: 'small', rank: 'normal', levels: [2, 5], health: 62, power: 6, armor: 30, speed: 5, pack: [2, 3],
    resist: { blade: .3, pierce: .3, blunt: -.25, venom: .6 },
    look: { skin: 'stone', coat: 0x7d7a72, marking: 0xa9a59a, trim: 0x5f7a4a, hard: 0x4c4a45, eye: 0xffb347, traits: ['boulders'], glow: .15 },
    attack: 'claw', moves: [{ ability: 'stone-throw', beyond: 5 }],
    behaviour: { ...hunter, sight: 10 }, respawn: 80, loot: { taler: [2, 5], drops: [{ item: Item.Crystal, chance: .08, count: [1, 1] }] },
  },
  'emberling': {
    name: 'Glutling', plural: 'Glutlinge', lore: 'Ein schwebender Funke aus der Tiefe, der Glut spuckt. Frost bringt ihn zum Verlöschen.',
    family: 'blob', size: 'small', rank: 'normal', levels: [4, 7], health: 56, power: 7, armor: 0, speed: 4.6, pack: [1, 3],
    resist: { fire: .8, frost: -.5, venom: .5 },
    look: { skin: 'ember', coat: 0xd8552a, marking: 0xffc04a, trim: 0x7a2416, hard: 0x2a1a16, eye: 0xfff2b0, traits: ['core'], glow: .85, hover: .7 },
    attack: 'ember-spit', moves: [],
    behaviour: { ...hunter, sight: 12, keep: 9, rally: 7 }, respawn: 90, loot: { taler: [4, 7] },
  },
  'wisp': {
    name: 'Irrlicht', plural: 'Irrlichter', lore: 'Ein Licht über dem Moor. Wer es reizt, bekommt Funken zu spüren.',
    family: 'blob', size: 'small', rank: 'normal', levels: [3, 6], health: 48, power: 7, armor: 0, speed: 4.4, pack: [1, 2],
    resist: { storm: .8, blade: .3, pierce: .3, ley: -.4 },
    look: { skin: 'ember', coat: 0x7fd6e8, marking: 0xe9ffff, trim: 0x3f8fb0, hard: 0x1f3a4a, eye: 0xffffff, traits: ['core'], glow: .9, hover: 1 },
    attack: 'wisp-spark', moves: [],
    behaviour: { ...grazer, keep: 9 }, respawn: 90, loot: { taler: [3, 6] },
  },
  'moor-troll': {
    name: 'Moorschrat', plural: 'Moorschrate', lore: 'Ein moosbewachsener Riese mit Keule. Wenn er ausholt, hilft nur ein Schritt zur Seite.',
    family: 'brute', size: 'large', rank: 'elite', levels: [5, 8], health: 90, power: 8, armor: 40, speed: 4.6, pack: [1, 1],
    resist: { venom: .5, fire: -.3 },
    look: { skin: 'moss', coat: 0x55683c, marking: 0x8a9a52, trim: 0x33451f, hard: 0x6b5a3c, eye: 0xf0d060, traits: ['horns', 'brush', 'club'] },
    attack: 'club', moves: [{ ability: 'ground-slam', first: 6 }, { ability: 'spore-cloud', first: 3, beyond: 4 }],
    behaviour: { temper: 'hostile', sight: 12, leash: 40, roam: 5 }, respawn: 240,
    loot: { taler: [14, 22], drops: [{ item: Item.Crystal, chance: .5, count: [1, 2] }] },
  },
  'frost-maul': {
    name: 'Frostpranke', plural: 'Frostpranken', lore: 'Ein Bär aus dem ewigen Eis, dessen Atem die Glieder lähmt.',
    family: 'beast', size: 'large', rank: 'elite', levels: [6, 9], health: 96, power: 8, armor: 34, speed: 5.6, pack: [1, 1],
    resist: { frost: .7, fire: -.4 },
    look: { skin: 'rime', coat: 0xdfe8ee, marking: 0x8fb4cc, trim: 0xc3d4df, hard: 0x39424c, eye: 0x7fd0f0, traits: ['mane'] },
    attack: 'claw', moves: [{ ability: 'frost-breath', first: 4 }, { ability: 'rend', first: 2 }],
    behaviour: { temper: 'hostile', sight: 12, leash: 40, roam: 6 }, respawn: 240,
    loot: { taler: [16, 24], drops: [{ item: Item.Sapphire, chance: .12, count: [1, 1] }] },
  },
  'reef-crusher': {
    name: 'Riffknacker', plural: 'Riffknacker', lore: 'Eine Krabbe so groß wie ein Ruderboot. Ihr Panzer hält fast alles aus.',
    family: 'crawler', size: 'large', rank: 'elite', levels: [5, 8], health: 92, power: 8, armor: 70, speed: 4.4, pack: [1, 1],
    resist: { blade: .3, frost: .4, storm: -.4 },
    look: { skin: 'shell', coat: 0x3f6f8a, marking: 0x8fd0d8, trim: 0x244a5c, hard: 0xf2ead0, eye: 0x101820, traits: ['pincers', 'spines'] },
    attack: 'pincer', moves: [{ ability: 'shell-stance', below: .6 }, { ability: 'ground-slam', first: 7 }],
    behaviour: { temper: 'hostile', sight: 11, leash: 38, roam: 5 }, respawn: 240,
    loot: { taler: [14, 22], drops: [{ item: Item.BrinePearl, chance: .4, count: [1, 1] }] },
  },
  'cinder-brute': {
    name: 'Schlackenschrat', plural: 'Schlackenschrate', lore: 'Erstarrte Schlacke, in der noch Glut arbeitet. Er platzt gern aus allen Nähten.',
    family: 'brute', size: 'large', rank: 'elite', levels: [6, 9], health: 92, power: 9, armor: 48, speed: 4.4, pack: [1, 1],
    resist: { fire: .8, frost: -.4, blade: .2 },
    look: { skin: 'ember', coat: 0x3a2f2c, marking: 0xff7a2a, trim: 0x6a2a18, hard: 0x1c1716, eye: 0xffd070, traits: ['boulders', 'horns', 'club'], glow: .5 },
    attack: 'club', moves: [{ ability: 'ember-burst', first: 6 }],
    behaviour: { temper: 'hostile', sight: 12, leash: 40, roam: 5 }, respawn: 240,
    loot: { taler: [16, 24], drops: [{ item: Item.Garnet, chance: .12, count: [1, 1] }] },
  },
  'elder-boar': {
    name: 'Urkeiler', plural: 'Urkeiler', lore: 'Der Alte des Waldes, groß wie ein Heuwagen. Er ruft seine Rotte und walzt nieder, was im Weg steht.',
    family: 'beast', size: 'huge', rank: 'boss', levels: [8, 8], health: 80, power: 7, armor: 60, speed: 5.8, pack: [1, 1],
    look: { skin: 'bristle', coat: 0x3d3028, marking: 0x8c7658, trim: 0x1f1915, hard: 0xf2e6c4, eye: 0xd94a2a, traits: ['tusks', 'mane', 'antlers'] },
    attack: 'gore', moves: [{ ability: 'boar-rush', first: 5, beyond: 5, every: 10, pick: 'random' }],
    phases: [
      { below: .7, say: 'Der Urkeiler ruft seine Rotte!', moves: [{ ability: 'call-sounder', first: 0 },
        { ability: 'boar-rush', beyond: 5, every: 9, pick: 'random' }, { ability: 'ground-slam', first: 4, every: 16 }] },
      { below: .3, say: 'Der Urkeiler gerät in Raserei!', aura: 'frenzy',
        moves: [{ ability: 'boar-rush', beyond: 4, every: 7, pick: 'random' }, { ability: 'ground-slam', first: 2, every: 12 }] },
    ],
    berserk: 360, behaviour: lairBoss, unshakable: true, respawn: 600,
    loot: { taler: [90, 130], drops: [{ item: Item.Garnet, chance: 1, count: [1, 2] }, { item: Item.IronIngot, chance: .6, count: [2, 4] }] },
  },
  'summit-colossus': {
    name: 'Gipfelkoloss', plural: 'Gipfelkolosse', lore: 'Ein wandelnder Felssturz. Wo seine Faust den Boden trifft, bleibt keiner stehen.',
    family: 'brute', size: 'colossal', rank: 'boss', levels: [10, 10], health: 86, power: 7, armor: 90, speed: 4.8, pack: [1, 1],
    resist: { blade: .35, pierce: .35, blunt: -.2, venom: .7 },
    look: { skin: 'stone', coat: 0x77736c, marking: 0xb5b0a4, trim: 0x5d7a45, hard: 0x45423d, eye: 0xffa53a, traits: ['boulders', 'horns', 'crown'], glow: .25 },
    attack: 'colossus-fist', moves: [{ ability: 'ground-slam', first: 6, every: 14 }],
    phases: [
      { below: .7, say: 'Der Gipfelkoloss reißt Brocken aus dem Fels!', moves: [{ ability: 'call-scree', first: 1 },
        { ability: 'boulder', first: 3, every: 8, pick: 'random' }, { ability: 'ground-slam', first: 6, every: 14 }] },
      { below: .35, say: 'Der Berg bebt unter dem Gipfelkoloss!', aura: 'frenzy',
        moves: [{ ability: 'quake', first: 2, every: 16 }, { ability: 'boulder', first: 5, every: 7, pick: 'random' }] },
    ],
    berserk: 420, behaviour: lairBoss, unshakable: true, respawn: 600,
    loot: { taler: [120, 170], drops: [{ item: Item.Diamond, chance: .5, count: [1, 1] }, { item: Item.Crystal, chance: 1, count: [2, 4] },
      { item: Item.TitaniumIngot, chance: .4, count: [1, 2] }] },
  },
  'rime-colossus': {
    name: 'Reifkoloss', plural: 'Reifkolosse', lore: 'Ein Koloss aus Firn und Gletschereis. Feuer bricht ihn, Frost nährt ihn.',
    family: 'brute', size: 'colossal', rank: 'boss', levels: [10, 10], health: 84, power: 7, armor: 70, speed: 4.8, pack: [1, 1],
    resist: { frost: .85, fire: -.4, pierce: .3 },
    look: { skin: 'rime', coat: 0xcfe2ee, marking: 0x7fb6d8, trim: 0xf2f8fb, hard: 0x3f5a70, eye: 0x9fe6ff, traits: ['boulders', 'crown'], glow: .3 },
    attack: 'rime-fist', moves: [{ ability: 'ice-shards', first: 4, every: 9, pick: 'random' }],
    phases: [
      { below: .65, say: 'Der Reifkoloss lässt den Boden gefrieren!', moves: [{ ability: 'ground-slam', first: 2, every: 13 },
        { ability: 'ice-shards', first: 5, every: 7, pick: 'random' }] },
      { below: .3, say: 'Der Reifkoloss bricht in Splitter aus!', aura: 'frenzy',
        moves: [{ ability: 'quake', first: 2, every: 16 }, { ability: 'ice-shards', first: 5, every: 6, pick: 'random' }] },
    ],
    berserk: 420, behaviour: lairBoss, unshakable: true, respawn: 600,
    loot: { taler: [120, 170], drops: [{ item: Item.Sapphire, chance: 1, count: [1, 2] }, { item: Item.SilverIngot, chance: .6, count: [2, 3] }] },
  },
  'reef-queen': {
    name: 'Riffkönigin', plural: 'Riffköniginnen', lore: 'Die Mutter aller Gezeitenkrabben. Sie ruft ihre Brut und schickt die Brandung los.',
    family: 'crawler', size: 'huge', rank: 'boss', levels: [8, 8], health: 78, power: 7, armor: 100, speed: 4.6, pack: [1, 1],
    resist: { blade: .3, frost: .5, storm: -.35 },
    look: { skin: 'shell', coat: 0x7a2f4a, marking: 0xf2a0a8, trim: 0x4a1a2c, hard: 0xfbe9c8, eye: 0x120a10, traits: ['pincers', 'spines', 'crown'] },
    attack: 'pincer', moves: [{ ability: 'tide-surge', first: 4, every: 10, pick: 'random' }],
    phases: [
      { below: .7, say: 'Die Riffkönigin ruft ihre Brut!', moves: [{ ability: 'call-brood', first: 0 },
        { ability: 'tide-surge', first: 4, every: 9, pick: 'random' }, { ability: 'shell-stance', first: 8, every: 20 }] },
      { below: .3, say: 'Die Riffkönigin schlägt wild um sich!', aura: 'frenzy',
        moves: [{ ability: 'ground-slam', first: 2, every: 11 }, { ability: 'tide-surge', first: 5, every: 7, pick: 'random' }] },
    ],
    berserk: 360, behaviour: lairBoss, unshakable: true, respawn: 600,
    loot: { taler: [90, 130], drops: [{ item: Item.BrinePearl, chance: 1, count: [2, 4] }, { item: Item.Opal, chance: .5, count: [1, 1] }] },
  },
  'ember-heart': {
    name: 'Glutherz', plural: 'Glutherzen', lore: 'Ein Klumpen lebender Glut aus dem Krater. Was ihm zu nahe kommt, verbrennt.',
    family: 'blob', size: 'colossal', rank: 'boss', levels: [10, 10], health: 80, power: 7, armor: 30, speed: 4.2, pack: [1, 1],
    resist: { fire: .9, frost: -.45, venom: .6 },
    look: { skin: 'ember', coat: 0xc23a1c, marking: 0xffb03a, trim: 0x5a1a10, hard: 0x241412, eye: 0xfff0a8, traits: ['core', 'crown'], glow: 1, hover: .5 },
    attack: 'ember-spit', moves: [{ ability: 'ember-rain', first: 4, every: 9, pick: 'random' }],
    phases: [
      { below: .7, say: 'Das Glutherz sät Funken!', moves: [{ ability: 'call-embers', first: 0 },
        { ability: 'ember-rain', first: 4, every: 8, pick: 'random' }, { ability: 'ember-burst', first: 7, every: 15 }] },
      { below: .3, say: 'Das Glutherz lodert auf!', aura: 'frenzy',
        moves: [{ ability: 'ember-burst', first: 2, every: 11 }, { ability: 'ember-rain', first: 4, every: 6, pick: 'random' }] },
    ],
    berserk: 420, behaviour: { ...lairBoss, keep: 8 }, unshakable: true, respawn: 600,
    loot: { taler: [120, 170], drops: [{ item: Item.Ruby, chance: 1, count: [1, 2] }, { item: Item.GoldIngot, chance: .6, count: [1, 3] }] },
  },
} as const satisfies Readonly<Record<string, MobSpecies>>

export type MobKind = keyof typeof bestiary
export const MOB_KINDS = Object.keys(bestiary) as readonly MobKind[]
export const isMobKind = (value: unknown): value is MobKind => typeof value === 'string' && Object.hasOwn(bestiary, value)
export const species = (kind: MobKind): MobSpecies => bestiary[kind]

const HEALTH_PER_LEVEL = .2
const POWER_PER_LEVEL = .13
const MOB_CRIT = .05

/** Half width and height of the body of species `kind`, in blocks. */
export function mobBody(kind: MobKind) {
  const { family, size } = bestiary[kind]
  const { radius, height } = mobBodies[family], { scale } = mobSizes[size]
  return { radius: radius * scale, height: height * scale }
}

/** What a mob of species `kind` at `level` brings into a fight. */
export function mobStats(kind: MobKind, level: number): CombatStats {
  const { health, power, armor, rank, resist }: MobSpecies = bestiary[kind]
  const { health: toughness, power: strength } = mobRanks[rank]
  const attack = power * (1 + POWER_PER_LEVEL * (level - 1)) * strength
  return {
    level, maxHealth: Math.round(health * (1 + HEALTH_PER_LEVEL * (level - 1)) * toughness),
    power: { melee: attack, ranged: attack, spell: attack }, crit: MOB_CRIT,
    armor: armor * (1 + .1 * (level - 1)), resist: resist ?? {},
  }
}

/** Experience a character of `playerLevel` earns for a mob of `rank` at `level`: little for mobs far below it. */
export function mobXp(rank: MobRank, level: number, playerLevel: number) {
  const gap = playerLevel - level
  const share = gap > 0 ? Math.max(.1, 1 - .18 * Math.max(0, gap - 1)) : Math.min(1.4, 1 - .1 * gap)
  return Math.round((18 + 7 * level) * mobRanks[rank].xp * share)
}
