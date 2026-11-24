import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'

type Side = -1 | 1
export type ChamberUse = 'reliquary' | 'archive' | 'sacristy' | 'belfry' | 'vestry'
export interface Chamber { side: Side; z: number; use: ChamberUse }
export interface AbbeyPlan {
  deck: number
  halfNave: number
  eaves: number
  age: 'Jung' | 'Alt' | 'Uralte Stiftung'
  condition: 'Gepflegt' | 'Verwittert' | 'Aufgebrochen'
  panes: readonly [number, number, number]
  emblem: 'Nebelkrone' | 'Sturmstern' | 'Abendsonne'
  chambers: readonly Chamber[]
}

const chambers = ['reliquary', 'archive', 'sacristy', 'belfry', 'vestry'] as const
const sides = [-1, 1] as const

export function planAbbey(p: IslandPrefab): AbbeyPlan {
  const deck = p.appearance('Höhe der Galerie', [11, 13, 15])
  const halfNave = p.appearance('Halbe Breite des Langhauses', [7, 8, 9])
  const eaves = p.appearance('Traufhöhe', [12, 14, 16])
  const age = p.appearance('Baualter', ['Jung', 'Alt', 'Uralte Stiftung'])
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Verwittert', 'Aufgebrochen'])
  const emblem = p.appearance('Fensterbild', ['Nebelkrone', 'Sturmstern', 'Abendsonne'])
  const count = p.appearance('Seitenräume', [2, 3, 4, 5])
  const reach = p.length - 4
  const bays = sides.flatMap(side => [-reach, 0, reach].map(z => ({ side, z, order: p.roll(79, side, z) })))
    .sort((a, b) => a.order - b.order)
  const selected = bays.slice(0, count).map(({ side, z }, i) => ({ side, z, use: chambers[i] }))
  const chapel = selected[0]
  p.describe('Reliquienkammer', `${chapel.side < 0 ? 'links' : 'rechts'}, ${chapel.z < 0 ? 'am Chor' : chapel.z > 0 ? 'am Eingang' : 'in der Mitte'}`)
  const { AmberAbbeyWindow: amber, VioletAbbeyWindow: violet, TealAbbeyWindow: teal } = Block
  const panes = emblem === 'Nebelkrone' ? [teal, violet, amber] as const : emblem === 'Sturmstern'
    ? [violet, amber, teal] as const : [amber, teal, violet] as const
  return { deck, halfNave, eaves, age, condition, panes, emblem, chambers: selected }
}
