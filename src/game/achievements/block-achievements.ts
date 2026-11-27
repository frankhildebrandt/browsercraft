import { materialGroups, type MaterialGroup } from '../../world/material-groups'
import { blockKinds, minableKind } from './block-kinds'
import type { Achievement } from './catalog'

const MIN_GROUP = 3
const titles: Readonly<Record<string, readonly [seen: string, mined: string]>> = {
  basic: ['Alles schon mal gesehen', 'Rohstoffsammler'],
  window: ['Fenster zur Welt', 'Scherbenhaufen'],
  stairs: ['Stufe um Stufe', 'Treppenwitz'],
  fence: ['Über den Zaun geschaut', 'Zaunkönig'],
  gate: ['Tor um Tor', 'Torschlusspanik'],
  ladder: ['Leiterspiel', 'Sprosse für Sprosse'],
  roof: ['Unter allen Dächern', 'Dachdecker auf Abwegen'],
  slab: ['Halbe Sachen', 'Halbe-halbe'],
  quarter: ['Viertel vor', 'Aufs Viertel genau'],
  bridge: ['Brückenschlag', 'Brücken hinter mir abgerissen'],
  wood: ['Holzauge, sei wachsam', 'Holzwurm'],
  masonry: ['Mauerblümchen', 'Mauerbrecher'],
  stone: ['Steinreich', 'Bildhauer mit Spitzhacke'],
  ceramic: ['Kachelkunde', 'Scherben bringen Glück'],
  metal: ['Gitterblick', 'Schrotthändler'],
  interior: ['Schöner Wohnen', 'Umzugshelfer'],
  garden: ['Gartenschau', 'Wegbereiter'],
  light: ['Ein Licht geht auf', 'Lichtsammler'],
  shore: ['Strandgutsucher', 'Riffräumer'],
  ornaments: ['Schnörkelkenner', 'Stuckateur a. D.'],
  rural: ['Landpartie', 'Zeltabbau'],
}

/** Kinds that survival tools can break. */
export const minableKinds: readonly number[] = blockKinds.filter(minableKind)

/** Round a goal to a friendly step so that tier targets read like 60 or 180 instead of 61 or 182. */
export function friendlyGoal(value: number) {
  const step = value >= 100 ? 10 : value >= 20 ? 5 : 1
  return Math.max(1, Math.round(value / step) * step)
}

/** Tier goals as friendly shares of a total. */
export const shareGoals = (total: number, shares: readonly number[]) => shares.map(share => friendlyGoal(total * share))

function sectionGoals({ key, name, ids }: MaterialGroup): Achievement[] {
  const [seenTitle, minedTitle] = titles[key] ?? [`Kenner · ${name}`, `Abbau · ${name}`]
  const base = { scope: 'global', category: 'Blöcke', group: key, tier: 2 } as const
  const seen: Achievement = { ...base, id: `global-blocks-seen-${key}`, metric: 'blocksSeen', goal: ids.length,
    title: seenTitle, detail: `Alle ${ids.length} Blockarten aus „${name}“ sehen.` }
  const minable = ids.filter(minableKind).length
  if (minable < MIN_GROUP) return [seen]
  const goal = Math.ceil(minable / 2)
  return [seen, { ...base, id: `global-blocks-mined-${key}`, metric: 'blocksMined', goal,
    title: minedTitle, detail: `${goal} verschiedene Blockarten aus „${name}“ im Sammelmodus abbauen.` }]
}

/** One goal per material catalog section to see all of its kinds and one to mine half of its minable kinds. */
export function sectionAchievements(): Achievement[] {
  return materialGroups.filter(group => group.ids.length >= MIN_GROUP).flatMap(sectionGoals)
}
