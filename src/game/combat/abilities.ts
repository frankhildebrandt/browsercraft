import type { DamageKind } from './damage'

/** How an ability reaches its target, which decides the attack power it scales with. */
export type Delivery = 'melee' | 'ranged' | 'spell'

/** Damage of one hit or tick: `base` plus `scale` times the attack power of the ability's delivery. */
export interface Strike { readonly type: DamageKind; readonly base: number; readonly scale: number }
/** Healing of one cast or tick, scaled like a {@link Strike}. */
export interface Mend { readonly base: number; readonly scale: number }

/** A lasting effect on a fighter: periodic damage or healing, changed strength, slowed feet or a stun. */
export interface AuraDefinition {
  readonly name: string
  readonly harmful: boolean
  readonly duration: number
  readonly tick?: { readonly every: number; readonly damage?: Strike; readonly heal?: Mend }
  /** Factor on the damage the bearer deals. */
  readonly dealt?: number
  /** Factor on the damage the bearer takes. */
  readonly taken?: number
  /** Factor on the walking speed of the bearer; 0 roots it to the spot. */
  readonly pace?: number
  /** Factor on how fast the bearer swings and casts. */
  readonly haste?: number
  /** The bearer can neither move nor act. */
  readonly stun?: true
  /** The next use of this ability costs nothing, takes no time and ignores its cooldown; it uses the aura up. */
  readonly empowers?: string
}

export const auras = {
  // Player effects
  'opening': { name: 'Blöße', harmful: false, duration: 10, empowers: 'heavy-blow' },
  'steady-hand': { name: 'Ruhige Hand', harmful: false, duration: 10, empowers: 'aimed-shot' },
  'kindled': { name: 'Glutfunke', harmful: false, duration: 10, empowers: 'ember-lance' },
  'overflow': { name: 'Überquellen', harmful: false, duration: 10, empowers: 'spring-blessing' },
  'steadfast': { name: 'Standhaft', harmful: false, duration: 8, taken: .6 },
  'dazed': { name: 'Benommen', harmful: true, duration: 2.5, stun: true },
  'venom-arrow': { name: 'Pfeilgift', harmful: true, duration: 12, tick: { every: 2, damage: { type: 'venom', base: 2, scale: .34 } } },
  'snared': { name: 'Fußangel', harmful: true, duration: 4, pace: 0 },
  'hawk-eye': { name: 'Falkenblick', harmful: false, duration: 10, dealt: 1.25 },
  'smoulder': { name: 'Schwelbrand', harmful: true, duration: 8, tick: { every: 2, damage: { type: 'fire', base: 2, scale: .26 } } },
  'frost-bind': { name: 'Frostfessel', harmful: true, duration: 6, pace: .5 },
  'ley-ward': { name: 'Leyschild', harmful: false, duration: 6, taken: .4 },
  'vine-grasp': { name: 'Rankengriff', harmful: true, duration: 4, pace: 0,
    tick: { every: 1, damage: { type: 'venom', base: 1, scale: .2 } } },
  'dew-rain': { name: 'Tauregen', harmful: false, duration: 12, tick: { every: 2, heal: { base: 4, scale: .34 } } },
  'nettles': { name: 'Nesselschwarm', harmful: true, duration: 8, tick: { every: 2, damage: { type: 'venom', base: 2, scale: .3 } } },
  // Mob effects
  'rend': { name: 'Risswunde', harmful: true, duration: 8, tick: { every: 2, damage: { type: 'blade', base: 1, scale: .22 } } },
  'shell-stance': { name: 'Panzerhaltung', harmful: false, duration: 5, taken: .5 },
  'spores': { name: 'Sporenwolke', harmful: true, duration: 8, tick: { every: 2, damage: { type: 'venom', base: 2, scale: .2 } } },
  'chilled': { name: 'Durchgefroren', harmful: true, duration: 5, pace: .55 },
  'scorched': { name: 'Versengt', harmful: true, duration: 6, tick: { every: 2, damage: { type: 'fire', base: 2, scale: .18 } } },
  'stagger': { name: 'Aus dem Tritt', harmful: true, duration: 1.5, stun: true },
  'frenzy': { name: 'Raserei', harmful: false, duration: 3600, dealt: 1.35, haste: 1.3 },
  'berserk': { name: 'Entfesselt', harmful: false, duration: 3600, dealt: 3, haste: 1.5 },
} as const satisfies Readonly<Record<string, AuraDefinition>>

export type AuraId = keyof typeof auras
export const AURA_IDS = Object.keys(auras) as readonly AuraId[]
export const aura = (id: AuraId): AuraDefinition => auras[id]

/**
 * One thing an ability does when it lands. Damage, harmful auras, taunts and pushes go to the enemies it hits; healing
 * and helpful auras go to the fighter it is meant for, or to the user with `self`.
 */
export type AbilityEffect =
  ({ readonly kind: 'damage' } & Strike) |
  ({ readonly kind: 'heal' } & Mend) |
  { readonly kind: 'aura'; readonly aura: AuraId; readonly self?: true } |
  /** Force the target to attack the user for `seconds`, taking the lead in its threat table. */
  { readonly kind: 'taunt'; readonly seconds: number } |
  /** Break off the spell the target is casting, unless it holds on to it. */
  { readonly kind: 'interrupt' } |
  /** Extra threat on top of the damage dealt. */
  { readonly kind: 'threat'; readonly amount: number } |
  /** Carry the user to the side of the target. */
  { readonly kind: 'rush' } |
  /** Throw the hit players `force` blocks per second away from the user. */
  { readonly kind: 'knockback'; readonly force: number } |
  /** Call `count` helpers of species `mob` to the side of the user. */
  { readonly kind: 'summon'; readonly mob: string; readonly count: number }

/** Picture on the button of an ability. */
export type AbilityIcon = 'sword' | 'hammer' | 'shield' | 'horn' | 'whirl' | 'guard' | 'arrow' | 'mark' | 'drop' | 'snare' |
  'volley' | 'eye' | 'spark' | 'flame' | 'frost' | 'bolt' | 'surge' | 'ward' | 'thorn' | 'spring' | 'vine' | 'rain' | 'swarm' |
  'leaf' | 'fist' | 'charge'

/** How a thrown or shot ability looks on its way. */
export type BoltLook = 'arrow' | 'stone' | 'fire' | 'frost' | 'storm' | 'ley' | 'venom'

/**
 * Something a fighter can do in combat, for players and mobs alike. An ability with a `radius` hits everything in a
 * circle: around the user, or around the place its target stood at when the cast began, which mobs announce on the
 * ground for as long as they cast.
 */
export interface AbilityDefinition {
  readonly name: string
  /** What the ability does, for the class sheet and the button's tooltip. */
  readonly text: string
  readonly icon: AbilityIcon
  readonly delivery: Delivery
  /** Whom it is used on: the selected enemy, a friendly player or the user. */
  readonly aim: 'enemy' | 'ally' | 'self'
  /** Largest distance to the target in blocks, measured to the edge of its body. */
  readonly range: number
  /** Seconds of standing still before it goes off; 0 is instant. */
  readonly cast: number
  readonly cooldown: number
  /** Class resource it uses up. */
  readonly cost: number
  /** Class resource it builds up. */
  readonly gain?: number
  /** Repeats on its own while the fighter keeps attacking its target. */
  readonly auto?: true
  readonly radius?: number
  /** Where an area ability lands. */
  readonly center?: 'self' | 'target'
  /** The user charges to the edge of the area it hits. */
  readonly dash?: true
  readonly bolt?: BoltLook
  /** A hit may give the user the aura with this chance; a critical hit always does. */
  readonly luck?: { readonly aura: AuraId; readonly chance: number }
  readonly effects: readonly AbilityEffect[]
}

/** Reach of a melee weapon beyond the edge of the target's body. */
export const MELEE_RANGE = 3.2

const melee = { delivery: 'melee', aim: 'enemy', range: MELEE_RANGE, cast: 0 } as const
const shot = { delivery: 'ranged', aim: 'enemy', cast: 0 } as const
const spell = { delivery: 'spell', aim: 'enemy' } as const
const selfCast = { aim: 'self', range: 0, cast: 0 } as const

export const abilities = {
  // Wanderer: a character without a class
  'punch': { ...melee, name: 'Hieb', icon: 'fist', cooldown: 2, cost: 0, auto: true,
    text: 'Ein einfacher Schlag mit dem, was du gerade in der Hand hast.', effects: [{ kind: 'damage', type: 'blunt', base: 4, scale: .8 }] },

  // Klingenwächter
  'slash': { ...melee, name: 'Klingenhieb', icon: 'sword', cooldown: 1.8, cost: 0, gain: 9, auto: true,
    text: 'Dein Grundangriff. Jeder Treffer baut Schwung auf und kann eine Blöße für einen freien Wuchtschlag öffnen.', luck: { aura: 'opening', chance: .2 }, effects: [{ kind: 'damage', type: 'blade', base: 4, scale: .9 }] },
  'heavy-blow': { ...melee, name: 'Wuchtschlag', icon: 'hammer', cooldown: 6, cost: 25,
    text: 'Ein schwerer Schlag, der Rüstungen eindrückt.', effects: [{ kind: 'damage', type: 'blunt', base: 10, scale: 1.9 }] },
  'shield-bash': { ...melee, name: 'Schildstoß', icon: 'shield', cooldown: 14, cost: 15,
    text: 'Unterbricht einen Zauber, stößt den Gegner benommen und zieht seinen Zorn auf dich.',
    effects: [{ kind: 'damage', type: 'blunt', base: 6, scale: .8 }, { kind: 'interrupt' }, { kind: 'aura', aura: 'dazed' }, { kind: 'threat', amount: 60 }] },
  'charge': { delivery: 'melee', aim: 'enemy', range: 20, cast: 0, name: 'Ansturm', icon: 'charge', cooldown: 12, cost: 0, gain: 20,
    text: 'Du stürmst zum Gegner, bringst ihn aus dem Tritt und zwingst ihn, dich anzugreifen. Der Anlauf gibt dir Schwung.',
    effects: [{ kind: 'rush' }, { kind: 'aura', aura: 'stagger' }, { kind: 'taunt', seconds: 4 }] },
  'whirl': { delivery: 'melee', aim: 'self', range: 0, cast: 0, name: 'Wirbelklinge', icon: 'whirl', cooldown: 10, cost: 35, radius: 4.5, center: 'self',
    text: 'Trifft alle Gegner um dich herum.', effects: [{ kind: 'damage', type: 'blade', base: 8, scale: 1.3 }] },
  'steadfast': { ...selfCast, delivery: 'melee', name: 'Standhaft', icon: 'guard', cooldown: 45, cost: 0,
    text: 'Du erleidest acht Sekunden lang deutlich weniger Schaden.', effects: [{ kind: 'aura', aura: 'steadfast', self: true }] },

  // Fährtenleser
  'arrow': { ...shot, range: 30, name: 'Pfeilschuss', icon: 'arrow', cooldown: 2, cost: 0, auto: true, bolt: 'arrow',
    text: 'Dein Grundangriff aus der Ferne. Treffer schenken dir manchmal einen sofortigen Zielschuss.', luck: { aura: 'steady-hand', chance: .2 }, effects: [{ kind: 'damage', type: 'pierce', base: 4, scale: .95 }] },
  'aimed-shot': { delivery: 'ranged', aim: 'enemy', range: 34, cast: 1.6, name: 'Zielschuss', icon: 'mark', cooldown: 8, cost: 30, bolt: 'arrow',
    text: 'Ein ruhig gezielter Schuss mit großer Wucht.', effects: [{ kind: 'damage', type: 'pierce', base: 14, scale: 2.4 }] },
  'venom-arrow': { ...shot, range: 30, name: 'Giftpfeil', icon: 'drop', cooldown: 10, cost: 20, bolt: 'venom',
    text: 'Vergiftet das Ziel für zwölf Sekunden.',
    effects: [{ kind: 'damage', type: 'pierce', base: 3, scale: .5 }, { kind: 'aura', aura: 'venom-arrow' }] },
  'snare': { ...shot, range: 24, name: 'Fußangel', icon: 'snare', cooldown: 18, cost: 20,
    text: 'Reißt das Ziel aus seinem Zauber und hält es vier Sekunden an Ort und Stelle fest.', effects: [{ kind: 'aura', aura: 'snared' }, { kind: 'interrupt' }] },
  'arrow-rain': { delivery: 'ranged', aim: 'enemy', range: 30, cast: 1.2, name: 'Pfeilhagel', icon: 'volley', cooldown: 16, cost: 40,
    radius: 5, center: 'target', text: 'Pfeile regnen auf alle Gegner rund um dein Ziel.',
    effects: [{ kind: 'damage', type: 'pierce', base: 8, scale: 1.4 }] },
  'hawk-eye': { ...selfCast, delivery: 'ranged', name: 'Falkenblick', icon: 'eye', cooldown: 50, cost: 0,
    text: 'Zehn Sekunden lang richtest du deutlich mehr Schaden an.', effects: [{ kind: 'aura', aura: 'hawk-eye', self: true }] },

  // Leyweber
  'ley-spark': { ...spell, range: 28, cast: 1.5, name: 'Leyfunke', icon: 'spark', cooldown: 0, cost: 0, auto: true, bolt: 'ley',
    text: 'Dein Grundangriff: ein Funke gebündelter Leykraft. Manchmal entzündet er eine sofortige Glutlanze.', luck: { aura: 'kindled', chance: .2 }, effects: [{ kind: 'damage', type: 'ley', base: 6, scale: 1.25 }] },
  'ember-lance': { ...spell, range: 30, cast: 2.2, name: 'Glutlanze', icon: 'flame', cooldown: 6, cost: 30, bolt: 'fire',
    text: 'Eine Lanze aus Glut, die ihr Ziel weiterschwelen lässt.',
    effects: [{ kind: 'damage', type: 'fire', base: 14, scale: 2.3 }, { kind: 'aura', aura: 'smoulder' }] },
  'frost-bind': { ...spell, range: 28, cast: 0, name: 'Frostfessel', icon: 'frost', cooldown: 10, cost: 20, bolt: 'frost',
    text: 'Verlangsamt das Ziel sechs Sekunden lang.',
    effects: [{ kind: 'damage', type: 'frost', base: 5, scale: .8 }, { kind: 'aura', aura: 'frost-bind' }] },
  'storm-strike': { ...spell, range: 26, cast: 0, name: 'Sturmschlag', icon: 'bolt', cooldown: 14, cost: 25, bolt: 'storm',
    text: 'Ein Blitz aus heiterem Himmel. Er unterbricht einen Zauber des Ziels.',
    effects: [{ kind: 'damage', type: 'storm', base: 12, scale: 1.8 }, { kind: 'interrupt' }] },
  'ley-surge': { delivery: 'spell', aim: 'self', range: 0, cast: 0, name: 'Leywoge', icon: 'surge', cooldown: 20, cost: 35, radius: 6, center: 'self',
    text: 'Eine Woge aus Leykraft trifft alle Gegner um dich herum.', effects: [{ kind: 'damage', type: 'ley', base: 10, scale: 1.5 }] },
  'ley-ward': { ...selfCast, delivery: 'spell', name: 'Leyschild', icon: 'ward', cooldown: 40, cost: 20,
    text: 'Ein Schild aus Leykraft fängt sechs Sekunden lang den Großteil des Schadens ab.',
    effects: [{ kind: 'aura', aura: 'ley-ward', self: true }] },

  // Quellhüter
  'thorn-toss': { ...spell, range: 26, cast: 1.4, name: 'Dornenwurf', icon: 'thorn', cooldown: 0, cost: 0, auto: true, bolt: 'venom',
    text: 'Dein Grundangriff: ein Bündel giftiger Dornen. Manchmal fließt dir ein sofortiger Quellsegen zu.', luck: { aura: 'overflow', chance: .2 }, effects: [{ kind: 'damage', type: 'venom', base: 5, scale: 1.05 }] },
  'spring-blessing': { delivery: 'spell', aim: 'ally', range: 28, cast: 1.8, name: 'Quellsegen', icon: 'spring', cooldown: 0, cost: 25,
    text: 'Heilt die Figur, die du ansiehst, sonst die am schwersten verletzte in der Nähe oder dich.', effects: [{ kind: 'heal', base: 22, scale: 2.2 }] },
  'vine-grasp': { ...spell, range: 26, cast: 0, name: 'Rankengriff', icon: 'vine', cooldown: 12, cost: 20,
    text: 'Ranken unterbrechen einen Zauber, halten das Ziel fest und vergiften es.',
    effects: [{ kind: 'aura', aura: 'vine-grasp' }, { kind: 'interrupt' }] },
  'dew-rain': { delivery: 'spell', aim: 'ally', range: 28, cast: 0, name: 'Tauregen', icon: 'rain', cooldown: 8, cost: 20,
    text: 'Heilt zwölf Sekunden lang nach und nach.', effects: [{ kind: 'aura', aura: 'dew-rain' }] },
  'nettle-swarm': { delivery: 'spell', aim: 'enemy', range: 26, cast: 0, name: 'Nesselschwarm', icon: 'swarm', cooldown: 15, cost: 35,
    radius: 5, center: 'target', text: 'Vergiftet alle Gegner rund um dein Ziel.',
    effects: [{ kind: 'damage', type: 'venom', base: 4, scale: .6 }, { kind: 'aura', aura: 'nettles' }] },
  'renewal': { delivery: 'spell', aim: 'ally', range: 28, cast: 0, name: 'Erneuerung', icon: 'leaf', cooldown: 60, cost: 30,
    text: 'Eine große Heilung ohne Wartezeit.', effects: [{ kind: 'heal', base: 40, scale: 3.2 }] },

  // Mobs
  'bite': { ...melee, name: 'Biss', icon: 'fist', cooldown: 2, cost: 0, text: '', effects: [{ kind: 'damage', type: 'pierce', base: 3, scale: 1 }] },
  'claw': { ...melee, name: 'Krallenhieb', icon: 'fist', cooldown: 1.8, cost: 0, text: '', effects: [{ kind: 'damage', type: 'blade', base: 3, scale: 1 }] },
  'gore': { ...melee, name: 'Hauerstoß', icon: 'fist', cooldown: 2.2, cost: 0, text: '', effects: [{ kind: 'damage', type: 'pierce', base: 4, scale: 1.1 }] },
  'pincer': { ...melee, name: 'Scherenzwick', icon: 'fist', cooldown: 2.2, cost: 0, text: '', effects: [{ kind: 'damage', type: 'blade', base: 3, scale: 1 }] },
  'slap': { ...melee, name: 'Klatscher', icon: 'fist', cooldown: 2.4, cost: 0, text: '', effects: [{ kind: 'damage', type: 'blunt', base: 2, scale: 1 }] },
  'club': { ...melee, name: 'Keulenhieb', icon: 'fist', cooldown: 2.6, cost: 0, text: '', effects: [{ kind: 'damage', type: 'blunt', base: 6, scale: 1.2 }] },
  'rend': { ...melee, name: 'Reißbiss', icon: 'fist', cooldown: 9, cost: 0, text: '',
    effects: [{ kind: 'damage', type: 'blade', base: 4, scale: 1.1 }, { kind: 'aura', aura: 'rend' }] },
  'boar-rush': { delivery: 'melee', aim: 'enemy', range: 14, cast: 1.2, name: 'Sturmlauf', icon: 'fist', cooldown: 12, cost: 0, radius: 2.6, center: 'target',
    dash: true, text: '', effects: [{ kind: 'damage', type: 'blunt', base: 8, scale: 1.7 }, { kind: 'knockback', force: 7 }] },
  'spine-volley': { ...shot, range: 16, name: 'Dornensalve', icon: 'fist', cooldown: 7, cost: 0, bolt: 'arrow', text: '',
    effects: [{ kind: 'damage', type: 'pierce', base: 4, scale: 1.2 }] },
  'shell-stance': { ...selfCast, delivery: 'melee', name: 'Panzerhaltung', icon: 'fist', cooldown: 16, cost: 0, text: '',
    effects: [{ kind: 'aura', aura: 'shell-stance', self: true }] },
  'ember-spit': { ...spell, range: 18, cast: 1.5, name: 'Glutspucke', icon: 'fist', cooldown: 3, cost: 0, bolt: 'fire', text: '',
    effects: [{ kind: 'damage', type: 'fire', base: 5, scale: 1.3 }, { kind: 'aura', aura: 'scorched' }] },
  'wisp-spark': { ...spell, range: 18, cast: 1.3, name: 'Funkenschlag', icon: 'fist', cooldown: 2.6, cost: 0, bolt: 'storm', text: '',
    effects: [{ kind: 'damage', type: 'storm', base: 4, scale: 1.3 }] },
  'stone-throw': { ...shot, range: 16, name: 'Steinwurf', icon: 'fist', cooldown: 5, cost: 0, bolt: 'stone', text: '',
    effects: [{ kind: 'damage', type: 'blunt', base: 4, scale: 1.1 }] },
  'ground-slam': { delivery: 'melee', aim: 'self', range: 0, cast: 2, name: 'Erdstoß', icon: 'fist', cooldown: 14, cost: 0, radius: 5.5, center: 'self',
    text: '', effects: [{ kind: 'damage', type: 'blunt', base: 10, scale: 2 }, { kind: 'knockback', force: 8 }] },
  'spore-cloud': { delivery: 'spell', aim: 'enemy', range: 16, cast: 1.8, name: 'Sporenwolke', icon: 'fist', cooldown: 13, cost: 0, radius: 4, center: 'target',
    text: '', effects: [{ kind: 'damage', type: 'venom', base: 4, scale: .8 }, { kind: 'aura', aura: 'spores' }] },
  'frost-breath': { delivery: 'spell', aim: 'enemy', range: 10, cast: 1.6, name: 'Frostatem', icon: 'fist', cooldown: 11, cost: 0, radius: 4, center: 'target',
    text: '', effects: [{ kind: 'damage', type: 'frost', base: 7, scale: 1.4 }, { kind: 'aura', aura: 'chilled' }] },
  'colossus-fist': { ...melee, range: MELEE_RANGE + 1, name: 'Felsfaust', icon: 'fist', cooldown: 2.8, cost: 0, text: '',
    effects: [{ kind: 'damage', type: 'blunt', base: 10, scale: 1.2 }] },
  'boulder': { delivery: 'ranged', aim: 'enemy', range: 34, cast: 2.2, name: 'Felswurf', icon: 'fist', cooldown: 9, cost: 0, radius: 4.5, center: 'target',
    bolt: 'stone', text: '', effects: [{ kind: 'damage', type: 'blunt', base: 14, scale: 1.8 }, { kind: 'aura', aura: 'stagger' }] },
  'quake': { delivery: 'melee', aim: 'self', range: 0, cast: 2.6, name: 'Bergsturz', icon: 'fist', cooldown: 18, cost: 0, radius: 9, center: 'self',
    text: '', effects: [{ kind: 'damage', type: 'blunt', base: 18, scale: 2.4 }, { kind: 'knockback', force: 10 }] },
  'call-scree': { ...selfCast, delivery: 'spell', cast: 1.5, name: 'Geröll wecken', icon: 'fist', cooldown: 40, cost: 0, text: '',
    effects: [{ kind: 'summon', mob: 'scree-imp', count: 2 }] },
  'call-sounder': { ...selfCast, delivery: 'spell', cast: 1.5, name: 'Ruf der Rotte', icon: 'fist', cooldown: 40, cost: 0, text: '',
    effects: [{ kind: 'summon', mob: 'bristle-boar', count: 2 }] },
  'tide-surge': { delivery: 'spell', aim: 'enemy', range: 30, cast: 2.2, name: 'Brandungswelle', icon: 'fist', cooldown: 10, cost: 0, radius: 5, center: 'target',
    text: '', effects: [{ kind: 'damage', type: 'frost', base: 12, scale: 1.7 }, { kind: 'aura', aura: 'chilled' }, { kind: 'knockback', force: 6 }] },
  'call-brood': { ...selfCast, delivery: 'spell', cast: 1.5, name: 'Brut rufen', icon: 'fist', cooldown: 40, cost: 0, text: '',
    effects: [{ kind: 'summon', mob: 'tide-crab', count: 3 }] },
  'ember-burst': { delivery: 'spell', aim: 'self', range: 0, cast: 2.4, name: 'Glutausbruch', icon: 'fist', cooldown: 15, cost: 0, radius: 7, center: 'self',
    text: '', effects: [{ kind: 'damage', type: 'fire', base: 14, scale: 2 }, { kind: 'aura', aura: 'scorched' }] },
  'ember-rain': { delivery: 'spell', aim: 'enemy', range: 32, cast: 2, name: 'Glutregen', icon: 'fist', cooldown: 8, cost: 0, radius: 4.5, center: 'target',
    bolt: 'fire', text: '', effects: [{ kind: 'damage', type: 'fire', base: 12, scale: 1.6 }, { kind: 'aura', aura: 'scorched' }] },
  'call-embers': { ...selfCast, delivery: 'spell', cast: 1.5, name: 'Funken säen', icon: 'fist', cooldown: 40, cost: 0, text: '',
    effects: [{ kind: 'summon', mob: 'emberling', count: 2 }] },
  'rime-fist': { ...melee, range: MELEE_RANGE + 1, name: 'Reiffaust', icon: 'fist', cooldown: 2.8, cost: 0, text: '',
    effects: [{ kind: 'damage', type: 'frost', base: 10, scale: 1.2 }] },
  'ice-shards': { delivery: 'spell', aim: 'enemy', range: 32, cast: 2, name: 'Eissplitter', icon: 'fist', cooldown: 8, cost: 0, radius: 4.5, center: 'target',
    bolt: 'frost', text: '', effects: [{ kind: 'damage', type: 'frost', base: 12, scale: 1.6 }, { kind: 'aura', aura: 'chilled' }] },
  'enrage': { ...selfCast, delivery: 'melee', name: 'Raserei', icon: 'fist', cooldown: 3600, cost: 0, text: '',
    effects: [{ kind: 'aura', aura: 'frenzy', self: true }] },
} as const satisfies Readonly<Record<string, AbilityDefinition>>

export type AbilityId = keyof typeof abilities
export const ABILITY_IDS = Object.keys(abilities) as readonly AbilityId[]
export const ability = (id: AbilityId): AbilityDefinition => abilities[id]
export const isAbilityId = (value: unknown): value is AbilityId => typeof value === 'string' && Object.hasOwn(abilities, value)

/** Seconds after an ability during which a player cannot start another one. */
export const GLOBAL_COOLDOWN = 1.2

/** Blocks beyond the range of an ability at which it still reaches, since both sides may move. */
export const RANGE_SLACK = .4
