import { expect, test } from 'vitest'
import { ability, aura } from '../src/game/combat/abilities'
import { mobStats } from '../src/game/combat/bestiary'
import { classAbilities, classStats } from '../src/game/combat/classes'
import { CombatClient, threatOf } from '../src/game/combat/combat-client'
import { CombatControl } from '../src/game/combat/combat-control'
import type { CombatDisplay, CombatScene, CombatStage, CombatStand } from '../src/game/combat/combat-control'
import { HIT_KILL, MOB_MOTION, mobPose } from '../src/game/combat/combat-wire'
import type { CombatEvent, CombatState, MobCard } from '../src/game/combat/combat-wire'
import { aimMob, mobCenter, mobEntry, nextTarget } from '../src/game/combat/mob-aim'
import { MobRoster } from '../src/game/combat/mob-roster'
import type { MobFigure } from '../src/game/combat/mob-roster'
import { combatMix } from '../src/game/sound/combat-mix'
import type { CombatSound } from '../src/game/sound/combat-sounds'
import type { CombatCommand } from '../src/multiplayer/protocol'
import { Block, Item } from '../src/world/block-ids'
import type { BlockReader, Vec3 } from '../src/world/grid'

const air: BlockReader = () => Block.Air
const figure = (id: number, kind: MobCard['kind'], position: Vec3, health = 1, motion: MobFigure['motion'] = MOB_MOTION.idle): MobFigure =>
  ({ id, kind, level: 3, position, yaw: 0, motion, health })

test('the roster keeps the mobs in view from the cards, poses and departures the server sends', () => {
  const roster = new MobRoster()
  roster.apply({ enter: [{ id: 9, kind: 'dusk-wolf', level: 4 }, { id: 2, kind: 'mossling', level: 1 }] })
  // A mob shows only once its first pose arrived.
  expect(roster.figures).toEqual([])
  roster.apply({ poses: [mobPose(9, [1, 2, 3], 0, MOB_MOTION.run, .5), mobPose(2, [4, 5, 6], 1, MOB_MOTION.idle, 1), mobPose(7, [0, 0, 0], 0, 0, 1)] })
  expect(roster.figures.map(({ id }) => id)).toEqual([2, 9])
  expect(roster.get(9)).toEqual({ id: 9, kind: 'dusk-wolf', level: 4, position: [1, 2, 3], yaw: 0, motion: MOB_MOTION.run, health: .5 })
  const before = roster.figures
  roster.apply({ leave: [9] })
  expect(before).toHaveLength(2)
  expect(roster.figures.map(({ id }) => id)).toEqual([2])
  roster.apply({ poses: [mobPose(9, [1, 2, 3], 0, 0, 1)] })
  expect(roster.get(9)).toBeUndefined()
  roster.clear()
  expect(roster.figures).toEqual([])
})

test('the look ray finds the nearest living mob in front of the aimed block and not behind a wall', () => {
  const eye: Vec3 = [.5, 1.6, .5], east: Vec3 = [1, 0, 0]
  const near = figure(1, 'dusk-wolf', [6.5, 1, .5]), far = figure(2, 'dusk-wolf', [12.5, 1, .5])
  expect(mobEntry(eye, east, near)).toBeCloseTo(6 - .55 - .12)
  expect(mobEntry(eye, [-1, 0, 0], near)).toBeUndefined()
  expect(mobEntry(eye, [0, 1, 0], near)).toBeUndefined()
  expect(aimMob(eye, east, [far, near], Infinity, air)).toBe(1)
  // A dead mob, a mob behind the aimed block and one out of reach are not aimed at.
  expect(aimMob(eye, east, [far, { ...near, motion: MOB_MOTION.dead }], Infinity, air)).toBe(2)
  expect(aimMob(eye, east, [near], 4, air)).toBeUndefined()
  expect(aimMob(eye, east, [far], Infinity, air, 10)).toBeUndefined()
  const wall: BlockReader = (x, y, z) => x === 4 && y === 1 && z === 0 ? Block.Stone : Block.Air
  expect(aimMob(eye, east, [near], Infinity, wall)).toBeUndefined()
  // Small bodies are a little easier to hit, and a hovering one is aimed at in the air.
  expect(mobEntry(eye, east, figure(3, 'mossling', [6.5, 1.3, .9]))).toBeDefined()
  expect(mobCenter(figure(4, 'wisp', [0, 10, 0]))[1]).toBeGreaterThan(10.6)
})

test('the target key goes through the mobs ahead from near to far, shy ones last, and only then looks around', () => {
  // Facing north (-Z).
  const at: Vec3 = [0, 0, 0]
  const close = figure(1, 'dusk-wolf', [0, 0, -5]), farther = figure(2, 'dusk-wolf', [1, 0, -15]), shy = figure(3, 'mossling', [0, 0, -3])
  const behind = figure(4, 'dusk-wolf', [0, 0, 6]), distant = figure(5, 'dusk-wolf', [0, 0, 30])
  const all = [distant, behind, shy, farther, close]
  expect(nextTarget(at, 0, all, null)).toBe(1)
  expect(nextTarget(at, 0, all, 1)).toBe(2)
  expect(nextTarget(at, 0, all, 2)).toBe(3)
  expect(nextTarget(at, 0, all, 3)).toBe(1)
  // Hidden mobs are skipped, and with nothing ahead a mob close behind the player is taken.
  expect(nextTarget(at, 0, all, null, mob => mob.id !== 1)).toBe(2)
  expect(nextTarget(at, 0, [behind, distant], null)).toBe(4)
  expect(nextTarget(at, 0, [distant], null)).toBeUndefined()
  expect(nextTarget(at, Math.PI, all, null)).toBe(4)
})

const state = (change: Partial<CombatState> = {}): CombatState => ({
  class: 'weaver', level: 3, xp: 40, maxHealth: 190, resource: 60, target: null, attacking: false, fighting: false, gcd: 0,
  cooldowns: [0, 0, 0, 0, 0, 0], auras: [], pace: 1, ...change,
})

test('the client counts the reported timers down from the moment they arrived', () => {
  const client = new CombatClient()
  expect(client.view(0)).toBeUndefined()
  expect(client.classId).toBe('wanderer')
  client.receive(state({ gcd: 1.2, cooldowns: [0, 4, 0, 0, 0, 0], cast: ['ember-lance', 2, 2.2], auras: [['ley-ward', 3]] }), 10)
  const view = client.view(11)!
  expect(view).toMatchObject({ classId: 'weaver', level: 3, xp: 40, xpNeeded: 300, resource: { name: 'Leykraft', value: 60, max: 100 } })
  expect(view.cast).toEqual({ ability: 'ember-lance', left: 1, total: 2.2 })
  expect(view.auras).toEqual([{ id: 'ley-ward', left: 2 }])
  const [basic, lance, frost, storm, surge] = view.buttons
  // The basic attack never waits; the global cooldown holds back everything else.
  expect(basic).toMatchObject({ id: 'ley-spark', wait: 0, learnt: true, active: false })
  expect(lance.wait).toBeCloseTo(3)
  expect(frost.wait).toBeCloseTo(.2)
  expect(frost.span).toBe(1.2)
  expect(storm).toMatchObject({ learnt: true, affordable: true })
  expect(surge).toMatchObject({ id: 'ley-surge', learnt: false, level: 5 })
  const later = client.view(14)!
  expect(later.cast).toBeUndefined()
  expect(later.auras).toEqual([])
  expect(later.buttons[1].wait).toBe(0)
  // A button pressed early waits for its turn.
  client.receive(state({ gcd: .6, queued: 2 }), 16)
  expect(client.view(16)!.buttons.map(({ queued }) => queued)).toEqual([false, false, true, false, false, false])
  // Poor in Leykraft, the lance cannot be paid.
  client.receive(state({ resource: 20, attacking: true }), 20)
  expect(client.view(20)!.buttons[1].affordable).toBe(false)
  expect(client.view(20)!.buttons[0].active).toBe(true)
})

test('the target frame shows a mob with its health, rank, threat and the cast it winds up', () => {
  const client = new CombatClient()
  client.receive(state({ level: 6 }), 0)
  const boss = { ...figure(5, 'elder-boar', [0, 0, 0], .5), level: 8 }
  client.observe(['cast', 5, 'ground-slam', 2, 'a', [0, 0, 0]], 1)
  const view = client.targetView(boss, 1.5)
  const { maxHealth } = mobStats('elder-boar', 8)
  expect(view).toMatchObject({ name: 'Urkeiler', level: 8, rank: 'Boss', temper: 'hostile', threat: 'hard', share: .5,
    health: Math.ceil(maxHealth / 2), maxHealth, cast: { ability: 'ground-slam', left: 1.5, total: 2 } })
  client.observe(['stop', 5], 2)
  expect(client.targetView(boss, 2).cast).toBeUndefined()
  expect([threatOf(1, 10), threatOf(7, 10), threatOf(9, 10), threatOf(12, 10), threatOf(14, 10)]).toEqual(['trivial', 'easy', 'even', 'hard', 'deadly'])
})

test('a lucky effect makes its ability free and ready, and the range of the target shows on the buttons', () => {
  const client = new CombatClient()
  client.receive(state({ resource: 0, cooldowns: [0, 5, 0, 0, 0, 0], auras: [['kindled', 10]] }), 0)
  const [spark, lance, frost] = client.view(1)!.buttons
  expect(lance).toMatchObject({ id: 'ember-lance', empowered: true, affordable: true, wait: 0 })
  expect(frost).toMatchObject({ empowered: false, affordable: false })
  expect(spark).toMatchObject({ empowered: false, inRange: true })
  // Without a target nothing is out of range; far away every spell on an enemy is.
  expect(client.view(1, 60)!.buttons.slice(0, 3).map(({ inRange }) => inRange)).toEqual([false, false, false])
  // The effect wears off and the lance waits again.
  expect(client.view(11)!.buttons[1]).toMatchObject({ empowered: false, affordable: false })
})

test('the target frame counts the effects on a mob down and forgets them when it dies', () => {
  const client = new CombatClient(), mob = figure(5, 'dusk-wolf', [0, 0, 0])
  client.receive(state(), 0)
  client.observe(['aura', 5, 'smoulder'], 1)
  client.observe(['aura', 6, 'dazed'], 1)
  const [burning] = client.targetView(mob, 3).auras
  expect(client.targetView(mob, 3).auras).toHaveLength(1)
  expect(burning).toEqual({ id: 'smoulder', left: aura('smoulder').duration - 2 })
  client.observe(['die', 5], 4)
  expect(client.targetView(mob, 4).auras).toEqual([])
})

/** Take over `next` and forget what drawing the weapons and entering the fight looked and sounded like. */
function engage(control: CombatControl, recorded: ReturnType<typeof stage>, next: CombatState) {
  control.state(next, 0)
  recorded.sounds.length = recorded.floats.length = 0
}

/** A stage that records what the combat control does. */
function stage(survival = true, flight = 0) {
  const sent: CombatCommand[] = [], notices: string[] = [], sounds: [CombatSound, Vec3 | undefined, boolean | undefined][] = [], floats: string[] = [], banners: string[] = []
  const slayers: string[] = []
  const presses: [number, string | undefined][] = [], refusals: string[] = []
  const rewards: unknown[] = [], rushes: [Vec3, number][] = [], pushes: Vec3[] = [], jolts: number[] = []
  let sought: readonly string[] = []
  let armed: string | undefined, swings = 0, broken = 0, fanfares = 0, selected: number | null | undefined, rendered: Parameters<CombatDisplay['render']>[0] | undefined
  const scene: CombatScene = { sync: () => {}, select: id => { selected = id }, focus: () => {}, seek: prey => { sought = [...prey] }, top: id => [id, 3, 0], event: ([kind]) => kind === 'hit' || kind === 'miss' ? flight : 0, arm: id => { armed = id }, clear: () => {} }
  const display: CombatDisplay = {
    render: input => { rendered = input }, float: (text, tone) => floats.push(`${tone}:${text}`), floatOnSelf: (text, tone) => floats.push(`self ${tone}:${text}`),
    banner: text => banners.push(text), reward: (xp, taler, items) => rewards.push([xp, taler, items]), clear: () => {},
    press: (slot, refusal) => presses.push([slot, refusal]), refuse: reason => refusals.push(reason), breakCast: () => { broken++ },
  }
  const fake: CombatStage = {
    scene, display, send: command => { sent.push(command); return true }, self: () => 'me', survival: () => survival,
    inView: () => true, name: player => player === 'ben' ? 'Ben' : undefined, locate: player => player === 'me' ? [0, 1, 0] : player === 'ben' ? [4, 1, 0] : undefined, notice: text => notices.push(text), sound: (kind, at, critical) => sounds.push([kind, at, critical]),
    swing: () => { swings++ }, push: velocity => pushes.push(velocity), rush: (to, reach) => rushes.push([to, reach]), jolt: strength => jolts.push(strength), fanfare: () => { fanfares++ },
    slain: (name, level) => slayers.push(`${name} ${level}`),
  }
  return { fake, get sought() { return sought }, slayers, sent, notices, presses, refusals, get broken() { return broken }, sounds, floats, banners, rewards, rushes, pushes, jolts, get armed() { return armed }, get swings() { return swings }, get fanfares() { return fanfares },
    get selected() { return selected }, get rendered() { return rendered } }
}

const stand: CombatStand = { position: [0, 0, 0], yaw: 0, eye: [0, 1.6, 0], read: air }
const wolf = (control: CombatControl, id = 7, at: Vec3 = [0, 0, -6]) => control.mobs({ enter: [{ id, kind: 'dusk-wolf', level: 3 }],
  poses: [mobPose(id, at, 0, MOB_MOTION.idle, 1)] })

test('the ability bar takes the number keys while the character is in a fight and gives them back afterwards', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  wolf(control)
  expect(control.press(1, stand, 0)).toBe(false)
  control.state(state(), 0)
  expect(control.barActive).toBe(false)
  // Selecting a target arms the bar once the server confirms it.
  control.cycle(stand)
  expect(recorded.sent).toEqual([{ type: 'combat-target', mob: 7 }])
  control.state(state({ target: 7 }), 1)
  expect(recorded.selected).toBe(7)
  expect(control.barActive).toBe(true)
  expect(control.press(1, stand, 0)).toBe(true)
  expect(recorded.sent.at(-1)).toEqual({ type: 'combat-use', slot: 1 })
  // Keys beyond the six buttons are swallowed while the bar is active.
  expect(control.press(7, stand, 0)).toBe(true)
  expect(recorded.sent).toHaveLength(2)
  // X gives the keys back and lets go of the target.
  control.toggleBar()
  expect(control.barActive).toBe(false)
  expect(recorded.sent.at(-1)).toEqual({ type: 'combat-target', mob: null })
  control.toggleBar()
  expect(control.barActive).toBe(true)
  // When the fight is over, the bar steps back by itself.
  control.state(state({ target: null, fighting: false }), 2)
  expect(control.barActive).toBe(false)
  // Drawn into a fight by a mob, the bar comes up without a target.
  control.state(state({ fighting: true }), 3)
  expect(control.barActive).toBe(true)
})

test('an attack without a target takes the next mob ahead, and clicking a mob attacks it', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  engage(control, recorded, state({ fighting: true }))
  control.press(1, stand, 0)
  expect(recorded.presses).toEqual([[1, 'Kein Ziel in Sicht.']])
  expect(recorded.sounds.map(([kind]) => kind)).toEqual(['deny'])
  expect(recorded.sent).toEqual([])
  wolf(control)
  control.press(1, stand, 0)
  expect(recorded.sent).toEqual([{ type: 'combat-use', slot: 1, mob: 7 }])
  // A spell on oneself needs no target.
  control.state(state({ fighting: true, level: 7 }), 1)
  control.press(5, stand, 1)
  expect(recorded.sent.at(-1)).toEqual({ type: 'combat-use', slot: 5 })
  control.strike(7)
  expect(recorded.sent.at(-1)).toEqual({ type: 'combat-target', mob: 7, attack: true })
  expect(control.aim(stand, [0, -.25, -1].map(value => value / Math.hypot(0, .25, 1)) as Vec3)).toBe(7)
  control.choose('keeper')
  expect(recorded.sent.at(-1)).toEqual({ type: 'combat-class', class: 'keeper' })
})

test('a free builder neither aims at mobs nor fights', () => {
  const recorded = stage(false)
  const control = new CombatControl(recorded.fake)
  wolf(control)
  control.state(state({ fighting: true }), 0)
  expect(control.barActive).toBe(false)
  expect(control.press(1, stand, 0)).toBe(false)
  expect(control.aim(stand, [0, 0, -1])).toBeUndefined()
  control.cycle(stand)
  control.strike(7)
  control.toggleBar()
  expect(recorded.sent).toEqual([])
  expect(recorded.notices).toEqual(['Kämpfen kannst du im Survival-Modus.'])
  control.show(0, 100)
  expect(recorded.rendered).toEqual({ view: undefined, health: 100, target: undefined, allies: [], pointers: [], active: false })
})

test('what happens in a fight is shown as floating numbers, banners and sounds', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  wolf(control)
  control.mobs({ enter: [{ id: 9, kind: 'elder-boar', level: 8 }], poses: [mobPose(9, [0, 0, -12], 0, MOB_MOTION.idle, 1)] })
  engage(control, recorded, state({ target: 7, attacking: true, fighting: true }))
  const events: CombatEvent[] = [
    ['hit', 'me', 7, 'ember-lance', 31, 1], ['miss', 'me', 7, 'slash'], ['hit', 7, 'me', 'bite', 9, 0], ['tick', 7, 'smoulder', 4],
    ['tick', 'me', 'rend', 2], ['mend', 'me', 15], ['aura', 'me', 'dazed'], ['aura', 7, 'frost-bind'], ['say', 9, 'Der Urkeiler ruft seine Rotte!'],
    ['burst', 9, 'ground-slam', [0, 0, -12]], ['push', -6, 4.4, 0], ['reward', 46, 4, [[Item.Crystal, 1]]], ['level', 'me', 5], ['die', 7],
  ]
  control.events(events, 0)
  expect(recorded.floats).toEqual(['crit:31', 'miss:Verfehlt', 'self taken:−9', 'small:4', 'self taken small:−2', 'self heal:+15',
    'self note harm:Benommen', 'note:Frostfessel'])
  expect(recorded.sounds.map(([kind]) => kind)).toEqual(['fire', 'whiff', 'blow', 'hurt', 'mend', 'quake', 'fall'])
  expect(recorded.sounds[0][1]).toEqual(mobCenter(figure(7, 'dusk-wolf', [0, 0, -6])))
  expect(recorded.sounds.filter(([, , critical]) => critical).map(([kind]) => kind)).toEqual(['fire'])
  expect(recorded.swings).toBe(1)
  expect(recorded.banners).toEqual(['Der Urkeiler ruft seine Rotte!', 'Stufe 5 erreicht\nNeue Fähigkeit: Leywoge'])
  expect(recorded.fanfares).toBe(1)
  expect(recorded.pushes).toEqual([[-6, 4.4, 0]])
  expect(recorded.rewards).toEqual([[46, 4, [[Item.Crystal, 1]]]])
  // The selected mob died: the client lets go of it.
  expect(recorded.sent).toEqual([{ type: 'combat-target', mob: null }])
})

test('a shot is heard and counted when it arrives, not when it is fired', () => {
  const recorded = stage(true, .4)
  const control = new CombatControl(recorded.fake)
  wolf(control)
  engage(control, recorded, state({ target: 7, fighting: true }))
  expect(recorded.armed).toBe('weaver')
  control.events([['hit', 'me', 7, 'ember-lance', 31, 0], ['die', 7]], 0)
  control.show(.2, 100)
  expect(recorded.floats).toEqual([])
  control.show(.45, 100)
  expect(recorded.floats).toEqual(['plain:31'])
  control.show(.9, 100)
  expect(recorded.floats).toHaveLength(1)
})

test('a key press is answered at once, and what the client knows to be impossible is refused without asking the server', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  wolf(control)
  const fight = { target: 7, fighting: true, level: 3 } as const
  control.state(state({ ...fight, gcd: 1 }), 0)
  // During the global cooldown the server remembers the key, so it is sent.
  control.press(1, stand, 0)
  expect(recorded.presses).toEqual([[1, undefined]])
  expect(recorded.sent).toHaveLength(1)
  control.press(4, stand, 0)
  control.state(state({ ...fight, cooldowns: [0, 5, 0, 0, 0, 0] }), 0)
  control.press(1, stand, 1)
  control.state(state({ ...fight, resource: 10 }), 0)
  control.press(1, stand, 1)
  control.state(state({ ...fight, auras: [['dazed', 2]] }), 0)
  control.press(1, stand, 1)
  control.state(state(fight), 0)
  wolf(control, 7, [0, 0, -50])
  control.press(1, stand, 1)
  expect(recorded.presses.slice(1).map(([, refusal]) => refusal)).toEqual(['Leywoge lernst du auf Stufe 5.', 'Glutlanze ist noch nicht bereit.',
    'Nicht genug Leykraft.', 'Du bist benommen.', 'Zu weit entfernt.'])
  expect(recorded.sent).toHaveLength(1)
  // What only the server can tell comes back as an event.
  control.events([['refuse', 'Du musst dein Ziel ansehen.'], ['stop', 'me'], ['stop', 7]], 1)
  expect(recorded.refusals).toEqual(['Du musst dein Ziel ansehen.'])
  expect(recorded.broken).toBe(1)
})

test('a roused creature calls in its own voice from its position', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  const kinds = ['rime-wolf', 'bristle-boar', 'elder-boar', 'frost-maul', 'summit-colossus'] as const
  const enter = kinds.map((kind, index) => ({ id: index + 1, kind, level: 8 }))
  control.mobs({ enter, poses: enter.map(({ id }) => mobPose(id, [id, 0, -4], 0, MOB_MOTION.idle, 1)) })
  engage(control, recorded, state())
  control.events(enter.map(({ id }) => ['rouse', id, 'me']), 0)
  expect(recorded.sounds.map(([sound, at]) => [combatMix[sound].voice, at?.[0]])).toEqual([
    ['wolf', 1], ['boar', 2], ['boar', 3], ['bear', 4], ['giant', 5],
  ])
})

test('a mob that notices the character, a broken spell and a charge are heard and shown', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  wolf(control)
  control.mobs({ enter: [{ id: 9, kind: 'elder-boar', level: 8 }, { id: 11, kind: 'mossling', level: 1 }],
    poses: [mobPose(9, [0, 0, -12], 0, MOB_MOTION.idle, 1), mobPose(11, [3, 0, 0], 0, MOB_MOTION.idle, 1)] })
  engage(control, recorded, state({ target: 7, class: 'guardian' }))
  control.events([['rouse', 7, 'me'], ['rouse', 9, 'me'], ['cast', 7, 'ember-spit', 1.5, 'me', null]], 0)
  expect(recorded.sounds.slice(0, 2).map(([kind, , heavy]) => [kind, heavy])).toEqual([['growl', false], ['snort', true]])
  control.show(.5, 100)
  // The bash and the charge stand ready while the mob casts; only the bash is made to break it off.
  expect(recorded.rendered!.view!.buttons.map(({ timely }) => timely)).toEqual([false, false, true, false, false, false])
  expect(recorded.rendered!.target!.cast).toMatchObject({ ability: 'ember-spit', firm: false })
  control.events([['stop', 7, 'me'], ['rush', 'me', 7], ['rush', 'other', 7]], 1)
  expect(recorded.floats).toEqual(['note broken:Unterbrochen!'])
  expect(recorded.rushes).toEqual([[[0, 0, -6], expect.closeTo(2.15)]])
  // Peaceful critters do not show on the minimap, bosses are drawn large.
  expect(control.dangers.map(({ z, large }) => [z, large])).toEqual([[-6, false], [-12, true]])
  // A quest puts its prey on the map, even a peaceful one, and marks it.
  control.hunt(new Set(['mossling', 'dusk-wolf']))
  expect(recorded.sought).toEqual(['mossling', 'dusk-wolf'])
  expect(control.dangers.map(({ z, sought }) => [z, sought])).toEqual([[-6, true], [-12, false], [0, true]])
})

test('friendly spells go to the companion the player looks at or the one worst off, and the frames show how far every companion is', () => {
  const recorded = stage()
  const places: Readonly<Record<string, Vec3>> = { me: [0, 1, 0], ben: [0, 1, -8], far: [40, 1, 0] }
  const control = new CombatControl({ ...recorded.fake, locate: id => places[id], name: id => ({ ben: 'Ben', far: 'Cleo' })[id] })
  control.state(state({ class: 'keeper', level: 8, fighting: true }), 0)
  control.allies([['ben', 'guardian', 5, 30, true], ['far', 'tracker', 2, 100, false], ['gone', 'weaver', 1, 100, false]])
  const heal = classAbilities('keeper', 8).findIndex(({ ability: id }) => ability(id).aim === 'ally')
  control.aim(stand, [0, 0, -1])
  control.press(heal, stand, 1)
  expect(recorded.sent.at(-1)).toEqual({ type: 'combat-use', slot: heal, ally: 'ben' })
  control.show(1, 100)
  const { maxHealth } = classStats('guardian', 5)
  // A companion whose figure and name the client does not know is left out.
  expect(recorded.rendered?.allies.map(({ name, health, near, chosen }) => [name, health, near, chosen]))
    .toEqual([['Ben', Math.ceil(.3 * maxHealth), true, true], ['Cleo', classStats('tracker', 2).maxHealth, false, false]])
  // Looking away, it goes to whoever is worst off, the character included.
  control.aim(stand, [1, 0, 0])
  control.press(heal, stand, 2)
  expect(recorded.sent.at(-1)).toEqual({ type: 'combat-use', slot: heal, ally: 'ben' })
  control.show(2, 20)
  control.aim(stand, [1, 0, 0])
  control.press(heal, stand, 2)
  expect(recorded.sent.at(-1)).toEqual({ type: 'combat-use', slot: heal })
  control.show(2, 100)
  // A wall hides the companion.
  const wall: BlockReader = (_x, _y, z) => z === -4 ? Block.Stone : Block.Air
  control.aim({ ...stand, read: wall }, [0, 0, -1])
  control.press(heal, stand, 3)
  expect(recorded.sent.at(-1)).toEqual({ type: 'combat-use', slot: heal })
})

test('a companion that reaches a level is named and seen, without the fanfare of the own one', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  control.state(state(), 0)
  control.events([['level', 'ben', 4]], 0)
  expect(recorded.floats).toEqual(['note proc:Stufe 4!'])
  expect(recorded.notices).toEqual(['Ben hat Stufe 4 erreicht.'])
  expect(recorded.sounds.map(([kind, at]) => [kind, at])).toEqual([['proc', [4, 1, 0]]])
  expect([recorded.banners, recorded.fanfares]).toEqual([[], 0])
})

test('weapons are heard as they are drawn and put away, and a fight says when it begins and ends', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  const kinds = () => recorded.sounds.splice(0).map(([kind]) => kind)
  control.state(state({ class: 'guardian', target: 7 }), 0)
  expect(kinds()).toEqual(['unsheathe'])
  expect(recorded.floats).toEqual([])
  control.state(state({ class: 'guardian', target: 7, fighting: true }), 1)
  // The next mob of the same fight changes nothing.
  control.state(state({ class: 'guardian', target: null, fighting: true }), 2)
  expect(kinds()).toEqual([])
  expect(recorded.floats).toEqual(['self note harm:Kampf beginnt'])
  control.state(state({ class: 'guardian' }), 3)
  expect(kinds()).toEqual(['stow'])
  expect(recorded.floats.at(-1)).toBe('self note:Kampf vorbei')
  // A wanderer has no weapons to draw.
  const unarmed = stage(), wanderer = new CombatControl(unarmed.fake)
  wanderer.state(state({ class: undefined, fighting: true }), 0)
  expect(unarmed.sounds).toEqual([])
})

test('a heal is not wasted on someone unhurt, but in a fight it may be begun before the wound', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  const [mend, renewal] = (['spring-blessing', 'renewal'] as const).map(id => classAbilities('keeper', 8).findIndex(entry => entry.ability === id))
  const press = (slot: number) => { control.press(slot, stand, 0); return recorded.presses.at(-1)?.[1] }
  control.state(state({ class: 'keeper', level: 8, target: 7 }), 0)
  control.show(0, 100)
  expect(press(mend)).toBe('Niemand ist verletzt.')
  control.show(0, 60)
  expect(press(mend)).toBeUndefined()
  // Looking at an unhurt companion.
  control.allies([['ben', 'guardian', 5, 100, false]])
  control.aim(stand, [4, -.6, 0].map(value => value / Math.hypot(4, .6)) as Vec3)
  expect(press(mend)).toBe('Ben ist unverletzt.')
  control.state(state({ class: 'keeper', level: 8, target: 7, fighting: true }), 0)
  expect(press(mend)).toBeUndefined()
  expect(press(renewal)).toBe('Ben ist unverletzt.')
})

test('a companion drawn into a fight nearby is called out once, and not to someone who fights already', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  const ben = (fighting: boolean) => control.allies([['ben', 'guardian', 5, 100, fighting]])
  control.state(state(), 0)
  // Whoever is already fighting when the player arrives is no news.
  ben(true)
  expect(recorded.notices).toEqual([])
  ben(false)
  ben(true)
  ben(true)
  expect(recorded.notices).toEqual(['Ben kämpft in deiner Nähe. Mit Tab wählst du ein Ziel.'])
  ben(false)
  control.state(state({ fighting: true }), 1)
  ben(true)
  expect(recorded.notices).toHaveLength(1)
})

test('a character without a target looks at whoever hits it, and hears who struck it down', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  wolf(control)
  const bite = (flags = 0): CombatEvent => ['hit', 7, 'me', 'bite', 9, flags]
  control.state(state({ fighting: true }), 0)
  control.events([bite()], 0)
  expect(recorded.sent).toEqual([{ type: 'combat-target', mob: 7 }])
  // It keeps the target it has.
  control.state(state({ fighting: true, target: 7 }), 1)
  control.events([bite()], 1)
  expect(recorded.sent).toHaveLength(1)
  // The last blow names the winner and selects nobody any more.
  control.state(state({ fighting: true }), 2)
  control.events([bite(), bite(HIT_KILL)], 2)
  expect(recorded.slayers).toEqual(['Dämmerwolf 3'])
  expect(recorded.sent).toHaveLength(1)
  // Whoever has put the abilities away is left alone.
  control.toggleBar()
  control.events([bite()], 3)
  expect(recorded.sent).toHaveLength(1)
})

test('in mortal danger the player reads one warning and hears the heart until the fight is over or the wounds close', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  const beats = () => recorded.sounds.filter(([kind]) => kind === 'heart').length
  engage(control, recorded, state({ fighting: true }))
  control.show(0, 60)
  expect(beats()).toBe(0)
  control.show(1, 20)
  control.show(1.1, 20)
  expect(recorded.floats).toEqual(['self note peril:Wenig Leben!'])
  expect(beats()).toBe(1)
  control.show(2.1, 20)
  expect(beats()).toBe(2)
  // A small heal just above the edge is no reason for a second warning, a real recovery is.
  control.show(3, 28)
  control.show(4, 20)
  expect(recorded.floats).toHaveLength(1)
  control.show(5, 80)
  control.show(6, 5)
  expect(recorded.floats).toHaveLength(2)
  const heard = beats()
  control.state(state(), 7)
  control.show(8, 5)
  expect(beats()).toBe(heard)
})

test('in a group the target frame tells whom the target attacks, and whoever it turns to is warned', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  wolf(control)
  engage(control, recorded, state({ fighting: true, target: 7 }))
  const foe = () => { control.show(0, 100); return recorded.rendered?.foe }
  control.events([['turn', 7, 'me', null]], 0)
  // Alone, everybody knows whom the wolf is after.
  expect(foe()).toBeUndefined()
  control.allies([['ben', 'guardian', 3, 100, true]])
  expect(foe()).toBe('dich')
  control.events([['turn', 7, 'ben', 'me']], 1)
  expect(foe()).toBe('Ben')
  // Only a guardian minds losing the attention of a mob.
  expect(recorded.floats).toEqual([])
  control.events([['turn', 7, 'me', 'ben']], 2)
  control.events([['turn', 7, 'ben', 'me'], ['turn', 7, 'me', 'ben']], 3)
  expect(recorded.floats).toEqual(['self note alarm:Dämmerwolf greift dich an!'])
  expect(recorded.sounds.map(([kind]) => kind)).toEqual(['alarm'])
  control.state(state({ class: 'guardian', fighting: true, target: 7 }), 8)
  control.events([['turn', 7, 'ben', 'me']], 8)
  expect(recorded.floats.at(-1)).toBe('self note alarm:Dämmerwolf greift Ben an!')
  control.events([['evade', 7]], 9)
  expect(foe()).toBeUndefined()
})

test('arrows point at attackers off the screen and at a target the character does not face', () => {
  const recorded = stage()
  const inView = ([, , z]: Vec3) => z < 2
  const control = new CombatControl({ ...recorded.fake, inView })
  control.mobs({ enter: [1, 2, 3, 4].map(id => ({ id, kind: 'dusk-wolf' as const, level: 3 })),
    poses: [mobPose(1, [0, 0, -5], 0, MOB_MOTION.idle, 1), mobPose(2, [5, 0, 0], 0, MOB_MOTION.idle, 1), mobPose(3, [2, 0, 5], 0, MOB_MOTION.idle, 1),
      mobPose(4, [-2, 0, 5], 0, MOB_MOTION.idle, 1)] })
  control.events([['turn', 1, 'me', null], ['turn', 2, 'me', null], ['turn', 3, 'me', null], ['turn', 4, 'ben', null]], 0)
  const shown = (target: number, yaw = 0) => {
    control.state(state({ fighting: true, target }), 0)
    control.show(0, 100, { position: [0, 0, 0], yaw, eye: [0, 1.6, 0], read: air })
    return recorded.rendered?.pointers.map(({ angle, target }) => [Math.round(angle * 180 / Math.PI), target])
  }
  // Facing north, the target ahead is seen; the wolf behind is not, and the one that chases Ben is his business.
  expect(shown(1)).toEqual([[158, false]])
  // The wolf to the right is on the screen, but no blow reaches it before the character turns.
  expect(shown(2)).toEqual([[90, true], [158, false]])
  expect(shown(2, -Math.PI / 2)).toEqual([[68, false]])
})
