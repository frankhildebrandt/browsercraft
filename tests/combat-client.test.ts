import { expect, test } from 'vitest'
import { aura } from '../src/game/combat/abilities'
import { mobStats } from '../src/game/combat/bestiary'
import { CombatClient, threatOf } from '../src/game/combat/combat-client'
import { CombatControl } from '../src/game/combat/combat-control'
import type { CombatDisplay, CombatScene, CombatStage, CombatStand } from '../src/game/combat/combat-control'
import { MOB_MOTION, mobPose } from '../src/game/combat/combat-wire'
import type { CombatEvent, CombatState, MobCard } from '../src/game/combat/combat-wire'
import { aimMob, mobCenter, mobEntry, nextTarget } from '../src/game/combat/mob-aim'
import { MobRoster } from '../src/game/combat/mob-roster'
import type { MobFigure } from '../src/game/combat/mob-roster'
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
    health: Math.ceil(maxHealth / 2), maxHealth, cast: { ability: 'ground-slam', name: 'Erdstoß', left: 1.5, total: 2 } })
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

/** A stage that records what the combat control does. */
function stage(survival = true, flight = 0) {
  const sent: CombatCommand[] = [], notices: string[] = [], sounds: [CombatSound, Vec3 | undefined, boolean | undefined][] = [], floats: string[] = [], banners: string[] = []
  const logs: string[] = [], pushes: Vec3[] = [], jolts: number[] = []
  let armed: string | undefined, swings = 0, fanfares = 0, selected: number | null | undefined, rendered: Parameters<CombatDisplay['render']>[0] | undefined
  const scene: CombatScene = { sync: () => {}, select: id => { selected = id }, focus: () => {}, top: id => [id, 3, 0], event: ([kind]) => kind === 'hit' || kind === 'miss' ? flight : 0, arm: id => { armed = id }, clear: () => {} }
  const display: CombatDisplay = {
    render: input => { rendered = input }, float: (text, tone) => floats.push(`${tone}:${text}`), floatOnSelf: (text, tone) => floats.push(`self ${tone}:${text}`),
    banner: text => banners.push(text), log: text => logs.push(text), clear: () => {},
  }
  const fake: CombatStage = {
    scene, display, send: command => { sent.push(command); return true }, self: () => 'me', survival: () => survival,
    locate: player => player === 'me' ? [0, 1, 0] : undefined, notice: text => notices.push(text), sound: (kind, at, critical) => sounds.push([kind, at, critical]),
    swing: () => { swings++ }, push: velocity => pushes.push(velocity), jolt: strength => jolts.push(strength), fanfare: () => { fanfares++ },
  }
  return { fake, sent, notices, sounds, floats, banners, logs, pushes, jolts, get armed() { return armed }, get swings() { return swings }, get fanfares() { return fanfares },
    get selected() { return selected }, get rendered() { return rendered } }
}

const stand: CombatStand = { position: [0, 0, 0], yaw: 0, eye: [0, 1.6, 0], read: air }
const wolf = (control: CombatControl, id = 7, at: Vec3 = [0, 0, -6]) => control.mobs({ enter: [{ id, kind: 'dusk-wolf', level: 3 }],
  poses: [mobPose(id, at, 0, MOB_MOTION.idle, 1)] })

test('the ability bar takes the number keys while the character is in a fight and gives them back afterwards', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  wolf(control)
  expect(control.press(1, stand)).toBe(false)
  control.state(state(), 0)
  expect(control.barActive).toBe(false)
  // Selecting a target arms the bar once the server confirms it.
  control.cycle(stand)
  expect(recorded.sent).toEqual([{ type: 'combat-target', mob: 7 }])
  control.state(state({ target: 7 }), 1)
  expect(recorded.selected).toBe(7)
  expect(control.barActive).toBe(true)
  expect(control.press(1, stand)).toBe(true)
  expect(recorded.sent.at(-1)).toEqual({ type: 'combat-use', slot: 1 })
  // Keys beyond the six buttons are swallowed while the bar is active.
  expect(control.press(7, stand)).toBe(true)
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
  control.state(state({ fighting: true }), 0)
  control.press(1, stand)
  expect(recorded.notices).toEqual(['Kein Ziel in Sicht.'])
  expect(recorded.sent).toEqual([])
  wolf(control)
  control.press(1, stand)
  expect(recorded.sent).toEqual([{ type: 'combat-use', slot: 1, mob: 7 }])
  // A spell on oneself needs no target.
  control.state(state({ fighting: true, level: 7 }), 1)
  control.press(5, stand)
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
  expect(control.press(1, stand)).toBe(false)
  expect(control.aim(stand, [0, 0, -1])).toBeUndefined()
  control.cycle(stand)
  control.strike(7)
  control.toggleBar()
  expect(recorded.sent).toEqual([])
  expect(recorded.notices).toEqual(['Kämpfen kannst du im Survival-Modus.'])
  control.show(0, 100)
  expect(recorded.rendered).toEqual({ view: undefined, health: 100, target: undefined, active: false })
})

test('what happens in a fight is shown as floating numbers, banners and sounds', () => {
  const recorded = stage()
  const control = new CombatControl(recorded.fake)
  wolf(control)
  control.mobs({ enter: [{ id: 9, kind: 'elder-boar', level: 8 }], poses: [mobPose(9, [0, 0, -12], 0, MOB_MOTION.idle, 1)] })
  control.state(state({ target: 7, attacking: true, fighting: true }), 0)
  const events: CombatEvent[] = [
    ['hit', 'me', 7, 'ember-lance', 31, 1], ['miss', 'me', 7, 'slash'], ['hit', 7, 'me', 'bite', 9, 0], ['tick', 7, 'smoulder', 4],
    ['tick', 'me', 'rend', 2], ['mend', 'me', 15], ['aura', 'me', 'dazed'], ['aura', 7, 'frost-bind'], ['say', 9, 'Der Urkeiler ruft seine Rotte!'],
    ['burst', 9, 'ground-slam', [0, 0, -12]], ['push', -6, 4.4, 0], ['reward', 46, 4, [[Item.Crystal, 1]]], ['level', 5], ['die', 7],
  ]
  control.events(events, 0)
  expect(recorded.floats).toEqual(['crit:31', 'miss:Verfehlt', 'self taken:−9', 'small:4', 'self taken small:−2', 'self heal:+15',
    'self note harm:Benommen', 'note:Frostfessel'])
  expect(recorded.sounds.map(([kind]) => kind)).toEqual(['fire', 'whiff', 'blow', 'hurt', 'mend', 'quake', 'fall'])
  expect(recorded.sounds[0][1]).toEqual(mobCenter(figure(7, 'dusk-wolf', [0, 0, -6])))
  expect(recorded.sounds.filter(([, , critical]) => critical).map(([kind]) => kind)).toEqual(['fire'])
  expect(recorded.swings).toBe(1)
  expect(recorded.banners).toEqual(['Urkeiler: Der Urkeiler ruft seine Rotte!', 'Stufe 5 erreicht'])
  expect(recorded.fanfares).toBe(1)
  expect(recorded.notices).toEqual(['Neue Fähigkeit: Leywoge'])
  expect(recorded.pushes).toEqual([[-6, 4.4, 0]])
  expect(recorded.logs).toEqual(['+46 EP · +4 Taler · 1 × Leuchtkristall'])
  // The selected mob died: the client lets go of it.
  expect(recorded.sent).toEqual([{ type: 'combat-target', mob: null }])
})

test('a shot is heard and counted when it arrives, not when it is fired', () => {
  const recorded = stage(true, .4)
  const control = new CombatControl(recorded.fake)
  wolf(control)
  control.state(state({ target: 7, fighting: true }), 0)
  expect(recorded.armed).toBe('weaver')
  control.events([['hit', 'me', 7, 'ember-lance', 31, 0], ['die', 7]], 0)
  control.show(.2, 100)
  expect(recorded.floats).toEqual([])
  control.show(.45, 100)
  expect(recorded.floats).toEqual(['plain:31'])
  control.show(.9, 100)
  expect(recorded.floats).toHaveLength(1)
})
