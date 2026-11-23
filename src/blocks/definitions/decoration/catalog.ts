import { sortDefinitions } from '../../sort-definitions'
import type { DecorativeBlock } from '../../families/decorative-block'

// These published slots also determine the decoration atlas. New IDs follow them in ID order.
const atlasOrder = [
  257, 258, 259, 260, 261, 262, 263, 264, 480, 481, 482, 483,
  484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494, 495,
  496, 497, 498, 499, 500, 501, 502, 503, 504, 505, 506, 507,
  508, 509, 510, 511, 512, 513, 514, 516, 517, 531, 515, 518,
  519, 520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530,
  1513, 1515, 1545, 1546, 1551, 1553, 2537, 2539, 2569, 2570, 2575, 2577,
  3561, 3563, 3593, 3594, 3599, 3601, 4585, 4587, 4617, 4618, 4623, 4625,
  5609, 5611, 5641, 5642, 5647, 5649, 6633, 6635, 6665, 6666, 6671, 6673,
  7657, 7659, 7689, 7690, 7695, 7697, 8681, 8683, 8713, 8714, 8719, 8721,
  536, 537, 538, 539, 540, 541, 542, 543, 544, 545, 546, 547,
  548, 549, 550, 551, 552, 553, 554,
]
const slotById = new Map(atlasOrder.map((id, slot) => [id, slot]))

export const decorativeBlocks = sortDefinitions(Object.values(import.meta.glob<DecorativeBlock>([
  './**/*.ts', '!./**/catalog.ts',
], { eager: true, import: 'default' })),
  block => slotById.get(block.id) ?? atlasOrder.length)
