import { MOB_KINDS, mobBody, species } from '../src/game/combat/bestiary'
import type { MobKind } from '../src/game/combat/bestiary'
import { MOB_MOTION } from '../src/game/combat/combat-wire'
import type { CombatEvent } from '../src/game/combat/combat-wire'
import type { MobFigure } from '../src/game/combat/mob-roster'
import type { Vec3 } from '../src/world/grid'
import { defineScene } from '../tools/scenes/scene'
import type { SceneFigure, SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const y = FLAT_FLOOR_Y + 1

/** The bestiary in groups, each in its own spot of the floor: ordinary wildlife, elites, bosses and a boss fight. */
const groups = {
  wild: { x: -80, kinds: ['mossling', 'dew-slime', 'bristle-boar', 'dusk-wolf', 'rime-wolf', 'thorn-beetle', 'tide-crab', 'scree-imp', 'emberling', 'wisp'] },
  elite: { x: -40, kinds: ['moor-troll', 'frost-maul', 'reef-crusher', 'cinder-brute'] },
  bosse: { x: 0, kinds: ['elder-boar', 'reef-queen', 'summit-colossus', 'rime-colossus', 'ember-heart'] },
} as const satisfies Record<string, { x: number; kinds: readonly MobKind[] }>

const FIGHT_X = 60
const BOSS = 900, HELPERS = [901, 902]

const mob = (id: number, kind: MobKind, position: Vec3, yaw = .45, health = 1, motion: MobFigure['motion'] = MOB_MOTION.idle): MobFigure =>
  ({ id, kind, level: species(kind).levels[1], position, yaw, motion, health })

/** The mobs of a group side by side, wide ones farther apart, in two rows when there are many. */
function lineUp(x: number, kinds: readonly MobKind[], start: number): MobFigure[] {
  const rows = kinds.length > 6 ? 2 : 1, perRow = Math.ceil(kinds.length / rows)
  return kinds.map((kind, index) => {
    const row = Math.floor(index / perRow), column = index % perRow
    const inRow = kinds.slice(row * perRow, (row + 1) * perRow)
    const spacing = Math.max(...inRow.map(other => mobBody(other).radius)) * 2 + 1.4
    return mob(start + index, kind, [x + (column - (inRow.length - 1) / 2) * spacing, y, row * 3.4])
  })
}

const runa = (position: Vec3, yaw: number, motion: SceneFigure['motion'] = 'Idle'): SceneFigure => ({ avatar: 'runa', position, yaw, motion })

export default defineScene(() => {
  const fighter = runa([FIGHT_X - 1.2, y, -2.6], Math.PI - .25)
  const views: SceneView[] = [
    { name: 'wildtiere', eye: [-78.5, y + 2.1, -5.6], target: [-80, y + .45, 1.7], time: 116 },
    { name: 'elite', eye: [-40, y + 3.6, -11.5], target: [-40, y + 1.3, 0], time: 116, figures: [runa([-40 + 8.4, y, .4], .3)] },
    { name: 'bosse', eye: [0, y + 7, -27], target: [0, y + 3, 0], time: 116, figures: [runa([16, y, -2], .2)] },
    // The boss calls out its next phase and winds up a slam; the glowing circle on the ground shows where it lands.
    { name: 'bosskampf', eye: [FIGHT_X - 4.6, y + 2.9, -7.6], target: [FIGHT_X + .2, y + 1.3, 1.2], time: 188, figures: [fighter] },
    { name: 'bosskampf-abend', eye: [FIGHT_X - 4.6, y + 2.9, -7.6], target: [FIGHT_X + .2, y + 1.3, 1.2], time: 236, figures: [fighter] },
  ]
  const figures = [
    ...lineUp(groups.wild.x, groups.wild.kinds, 1),
    ...lineUp(groups.elite.x, groups.elite.kinds, 100),
    ...lineUp(groups.bosse.x, groups.bosse.kinds, 200),
    mob(BOSS, 'elder-boar', [FIGHT_X, y, 2], Math.PI - .35, .55, MOB_MOTION.cast),
    mob(HELPERS[0], 'bristle-boar', [FIGHT_X - 4.2, y, 1.2], Math.PI - .9, 1, MOB_MOTION.run),
    mob(HELPERS[1], 'bristle-boar', [FIGHT_X + 3.8, y, -.6], Math.PI + .7, .7, MOB_MOTION.run),
  ]
  const events: CombatEvent[] = [
    ['say', BOSS, 'Der Urkeiler ruft seine Rotte!'],
    ['cast', BOSS, 'ground-slam', 2, 'figur-0', [FIGHT_X, y, 2]],
  ]
  return {
    chunks: { x: [-7, 5], z: [-3, 1] },
    views,
    expected: { arten: MOB_KINDS.length },
    build() {
      const shown = new Set<MobKind>(Object.values(groups).flatMap(group => group.kinds))
      return { arten: shown.size }
    },
    mobs: () => ({ figures, selected: BOSS, events }),
  }
})
