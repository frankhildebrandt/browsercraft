import type { Vec3 } from '../../world/grid'
import { Block } from '../../world/block-ids'
import type { NpcProfile } from '../npcs/npc-census'
import { decodeAppearance } from '../../characters/appearance'
import { npcTitle } from '../npcs/npc-roles'
import type { QuestContext, QuestDraft, QuestPlace } from './quest-context'

const VISIT_RADIUS = 6
/** Sights closer than this to the giver are too close to be worth a trip. */
const MIN_TRIP = 24
const CANDIDATES = 3
const VISIT_BASE = 12
const ERRAND_BASE = 8
/** Blocks of distance per extra Taler. */
const TAXI_RATE = 9

const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2])

/** One of the few nearest entries of `options` at least {@link MIN_TRIP} away from `from`, drawn by `draw`. */
function nearby<T>(options: readonly T[], at: (option: T) => Vec3, from: Vec3, draw: () => number): T | undefined {
  const near = options.filter(option => distance(at(option), from) >= MIN_TRIP)
    .sort((a, b) => distance(at(a), from) - distance(at(b), from)).slice(0, CANDIDATES)
  return near[Math.floor(draw() * near.length)]
}

/** A trip to a sight of the island that the giver wants news of. */
export function visitQuest({ giver, places, draw }: QuestContext): QuestDraft | undefined {
  const place = nearby<QuestPlace>(places, ({ at }) => at, giver.anchor, draw)
  if (!place) return
  return {
    title: `Nachricht von ${place.name}`,
    offer: `Ich komme hier nicht weg, aber ich möchte wissen, wie es um ${place.name} steht. Gehst du für mich hin und siehst nach?`,
    reminder: `Warst du schon bei ${place.name}? Folge den Wegen, sie führen fast überallhin.`,
    thanks: `Gut zu hören, dass bei ${place.name} alles in Ordnung ist. Danke für den Weg!`,
    objectives: [{ kind: 'visit', place: place.name, at: place.at, radius: VISIT_RADIUS }],
    reward: { taler: VISIT_BASE + Math.round(distance(place.at, giver.anchor) / TAXI_RATE), items: [{ id: Block.Torch, count: 4 }] },
  }
}

/** A word the giver asks a player to pass on to another resident and to report back. */
export function errandQuest({ giver, residents, draw }: QuestContext): QuestDraft | undefined {
  const others = residents.filter(resident => resident.id !== giver.id)
  const target = nearby<NpcProfile>(others, ({ anchor }) => anchor, giver.anchor, draw) ??
    others[Math.floor(draw() * others.length)]
  if (!target) return
  const presentation = decodeAppearance(target.avatar)?.features.presentation ?? 0
  const title = npcTitle(target.role, presentation)
  return {
    title: `Grüße an ${target.name}`,
    offer: `Richtest du ${target.name} etwas von mir aus? Sag einfach, dass ich an ${presentation === 1 ? 'sie' : 'ihn'} denke – und komm danach zu mir zurück.`,
    reminder: `Hast du ${target.name} schon gefunden? Frag dich durch, man kennt sich hier.`,
    thanks: `${target.name} lässt grüßen? Wie schön. Danke, dass du den Weg gemacht hast!`,
    message: `Grüße von ${giver.name}? Das freut mich. Sag ${giver.name}, dass es mir gut geht.`,
    objectives: [{ kind: 'errand', npc: target.id, name: `${target.name} (${title})` }],
    reward: { taler: ERRAND_BASE + Math.round(distance(target.anchor, giver.anchor) / TAXI_RATE), items: [] },
  }
}
