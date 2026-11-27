import { encodeAppearance, randomAppearance } from '../../characters/appearance'
import type { Appearance, CustomAvatar } from '../../characters/appearance'
import { dyes } from '../../characters/catalog'
import { outfitForBiome, outfits, presetGear } from '../../characters/outfits'
import { emptyGear } from '../../characters/wardrobe'
import type { GearSlot } from '../../characters/wardrobe'
import type { IslandBiome } from '../../world/biomes'
import { npcRoles } from './npc-roles'
import type { NpcRole } from './npc-roles'

const armorSlots: readonly GearSlot[] = ['leftShoulder', 'rightShoulder', 'leftHand', 'rightHand']

const pick = (count: number, random: () => number) => Math.floor(random() * count)

/**
 * Everyday clothes of an island resident: the role's or island's outfit without armour. Work clothes keep their colours;
 * everyday clothes swap one of them for a personal colour, so neighbours look alike but not identical.
 */
function dress(appearance: Appearance, role: NpcRole, biome: IslandBiome, random: () => number) {
  const { outfit = outfitForBiome(biome), headwear } = npcRoles[role]
  const { pieces, pattern, colors } = outfits[outfit]
  const personal = [...colors] as [number, number, number]
  if (!npcRoles[role].outfit) personal[pick(3, random)] = pick(dyes.length, random)
  appearance.gear = presetGear({ pieces, pattern, colors: personal })
  for (const slot of armorSlots) appearance.gear[slot] = emptyGear()
  if (!headwear) appearance.gear.head = emptyGear()
}

/** A complete character code for an NPC of `role` on a `biome` island, drawn from `random`. */
export function npcAvatar(role: NpcRole, biome: IslandBiome, random: () => number): CustomAvatar {
  const appearance = randomAppearance(random)
  dress(appearance, role, biome, random)
  return encodeAppearance(appearance)
}
