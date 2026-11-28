import type { OutfitId } from '../../characters/outfits'
import { TRADER_ROLES } from '../trade/trader-roles'

export const NPC_ROLES = ['harbormaster', 'fisher', 'villager', 'innkeeper', 'baker', 'farmer', ...TRADER_ROLES] as const
export type NpcRole = typeof NPC_ROLES[number]

/** Icon drawn beside an NPC's name tag. */
export type NpcIcon = 'anchor' | 'fish' | 'house' | 'mug' | 'bread' | 'wheat' | 'sack' | 'basket' | 'brick' | 'gem'

interface NpcRoleInfo {
  /** German job title for a woman and for a man. */
  readonly titles: readonly [female: string, male: string]
  readonly icon: NpcIcon
  /** How many columns around its home the NPC strolls. */
  readonly radius: number
  /** Work clothes the role wears instead of the island's everyday outfit. */
  readonly outfit?: OutfitId
  /** Whether the role keeps the headwear of its outfit. */
  readonly headwear?: true
}

export const npcRoles: Readonly<Record<NpcRole, NpcRoleInfo>> = {
  harbormaster: { titles: ['Hafenmeisterin', 'Hafenmeister'], icon: 'anchor', radius: 3, outfit: 'harbor', headwear: true },
  fisher: { titles: ['Fischerin', 'Fischer'], icon: 'fish', radius: 3, outfit: 'coast', headwear: true },
  villager: { titles: ['Inselbewohnerin', 'Inselbewohner'], icon: 'house', radius: 10 },
  innkeeper: { titles: ['Wirtin', 'Wirt'], icon: 'mug', radius: 4 },
  baker: { titles: ['Bäckerin', 'Bäcker'], icon: 'bread', radius: 4 },
  farmer: { titles: ['Bäuerin', 'Bauer'], icon: 'wheat', radius: 8, outfit: 'trail' },
  merchant: { titles: ['Krämerin', 'Krämer'], icon: 'sack', radius: 2 },
  grocer: { titles: ['Marktbäuerin', 'Marktbauer'], icon: 'basket', radius: 3, outfit: 'trail' },
  builder: { titles: ['Baustoffhändlerin', 'Baustoffhändler'], icon: 'brick', radius: 3 },
  curio: { titles: ['Kuriositätenhändlerin', 'Kuriositätenhändler'], icon: 'gem', radius: 3 },
}

export const isNpcRole = (value: unknown): value is NpcRole => NPC_ROLES.includes(value as NpcRole)

/** Job title of `role`, matching the presentation of the character (0 man, 1 woman). */
export function npcTitle(role: NpcRole, presentation: number) {
  return npcRoles[role].titles[presentation === 1 ? 0 : 1]
}
