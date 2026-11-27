import { planNpcs } from '../src/game/npcs/npc-census'
import type { NpcSettlement, NpcSiteKind } from '../src/game/npcs/npc-census'
import { NpcConversation } from '../src/game/npcs/npc-dialogue'
import { npcTitle } from '../src/game/npcs/npc-roles'
import type { NpcFigure } from '../src/game/npcs/npc-roster'
import { decodeAppearance } from '../src/characters/appearance'
import { patterns } from '../src/world/weather-patterns'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { defineScene } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const y = FLAT_FLOOR_Y + 1
const kinds: NpcSiteKind[] = ['harbor', 'pier', 'stall', 'square', 'market', 'market', 'bazaar', 'inn', 'bakery', 'farm']
const village: NpcSettlement = { name: 'Werkstatt', budget: kinds.length, sites: kinds.map((kind, index) => ({ kind, at: [index, y, 0] })) }

/** One NPC of every role in a row, one of them walking and the general store talking, seen up close and further away. */
export default defineScene(parameters => {
  const seed = `Inselvolk ${parameters.integer('seed', 1, 0, 9999)}`
  const npcs = planNpcs(seed, 'temperate', [village])
  const figures: NpcFigure[] = npcs.map((npc, index) => ({
    ...npc, strike: 0, motion: index === 4 ? 'Walk' : 'Idle',
    pose: { position: [(index - 4.5) * 1.3, y, index % 2 * -.6] as Vec3, yaw: Math.PI - (index - 4.5) * .1, pitch: 0 },
  }))
  const speaker = npcs.find(npc => npc.role === 'merchant')!
  const presentation = decodeAppearance(speaker.avatar)!.features.presentation
  const line = new NpcConversation(1).next({ npc: speaker.id, role: speaker.role, name: speaker.name, island: 'Kiesel',
    title: npcTitle(speaker.role, presentation), climate: 'trail', weather: { ...patterns.clear, rainbow: 0 }, time: 100, hungry: false,
    player: 'Runa', freeBuild: false }).text
  return {
    chunks: { x: [-1, 0], z: [-1, 0] },
    build(scene) {
      scene.fill([-12, y - 1, -12], [12, y - 1, 12], Block.Meadow)
      scene.fill([-12, y, -8], [12, y + 3, -8], Block.Boards)
    },
    npcs: () => ({ figures, speech: [{ npc: speaker.id, text: line }] }),
    views: [
      { name: 'nah', eye: [0, y + 1.5, 4.2], target: [0, y + 1.2, -1] },
      { name: 'reihe', eye: [0, y + 2.4, 10], target: [0, y + 1, -1] },
    ],
  }
})
