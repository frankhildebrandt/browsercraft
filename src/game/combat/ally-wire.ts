import type { ClassId } from './classes'

/** Another fighting character on the island as its companions see it: its class and level, its health in percent and whether it fights. */
export type AllyCard = readonly [id: string, classId: ClassId, level: number, health: number, fighting: boolean]

/** Percent of the full health a companion shows; one that still lives never shows none. */
export const allyHealth = (health: number) => health <= 0 ? 0 : Math.max(1, Math.round(health))
