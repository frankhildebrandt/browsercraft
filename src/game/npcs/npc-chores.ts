import type { Vec3 } from '../../world/grid'

/** Work an NPC does at a work spot of its prefab, shown with the work swing of the character rig. */
export const NPC_CHORES = ['stoke', 'hammer', 'sweep', 'harvest', 'water', 'fish', 'chop', 'mine', 'stock', 'watch', 'study'] as const
export type NpcChore = typeof NPC_CHORES[number]

interface ChoreInfo {
  /** Seconds between two work swings; 0 for chores done standing still. */
  readonly swing: number
  /** What the NPC is busy with, as a German phrase after „Ich bin gerade dabei, …“. */
  readonly doing: string
}

export const npcChores: Readonly<Record<NpcChore, ChoreInfo>> = {
  stoke: { swing: 1.9, doing: 'das Feuer zu schüren' },
  hammer: { swing: .9, doing: 'etwas auszubessern' },
  sweep: { swing: 1.3, doing: 'hier sauber zu machen' },
  harvest: { swing: 1.6, doing: 'die Beete zu pflegen' },
  water: { swing: 2.6, doing: 'Wasser zu schöpfen' },
  fish: { swing: 7, doing: 'die Angel auszuwerfen' },
  chop: { swing: 1.2, doing: 'Holz zu hacken' },
  mine: { swing: .8, doing: 'Gestein abzuklopfen' },
  stock: { swing: 2.2, doing: 'die Waren zu ordnen' },
  watch: { swing: 0, doing: 'Ausschau zu halten' },
  study: { swing: 0, doing: 'meine Aufzeichnungen zu prüfen' },
}

/** Where a prefab wants work done: the rough feet position of the worker and the point it works at. */
export interface PrefabWorkspot { readonly chore: NpcChore; readonly at: Vec3; readonly toward: Vec3 }

/** A work spot an NPC can reach: the exact stand it works on and the point it faces. */
export interface NpcWorkspot { readonly chore: NpcChore; readonly stand: Vec3; readonly face: Vec3 }

export const isNpcChore = (value: unknown): value is NpcChore => NPC_CHORES.includes(value as NpcChore)

/** Activity code of an NPC on the wire: 0 idle, 1 walking, 2 and above working at the chore with that offset. */
export type NpcActivity = number

export const WALKING: NpcActivity = 1

export const choreActivity = (chore: NpcChore): NpcActivity => 2 + NPC_CHORES.indexOf(chore)

/** The chore an activity code stands for, if the NPC is working. */
export const activityChore = (activity: NpcActivity): NpcChore | undefined => NPC_CHORES[activity - 2]
