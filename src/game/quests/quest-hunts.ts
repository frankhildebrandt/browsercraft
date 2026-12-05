import { hashAt, seedHash } from '../../world/noise'
import { species } from '../combat/bestiary'
import type { MobKind } from '../combat/bestiary'
import type { Wildlife } from '../combat/mob-camps'
import type { NpcProfile } from '../npcs/npc-census'
import type { NpcRole } from '../npcs/npc-roles'
import { Item } from '../../world/block-ids'
import type { QuestDefinition } from './quest-types'

/** Share of the residents with a fitting role who send players hunting. */
const HUNT_SHARE = .8
/** First id of the hunts, above the residents' own quests and the lore quests. */
const HUNT_IDS = 200
const BOSS_BOUNTY = 'q300'
const ELITE_BOUNTY = 'q301'

interface Grievance {
  /** Why the giver wants the mobs gone; `{mobs}` names them in the plural, `{count}` how many. */
  readonly reason: string
  readonly thanks: string
}

/** Residents whose work the wildlife gets in the way of. */
const grievances: Partial<Readonly<Record<NpcRole, Grievance>>> = {
  forester: { reason: 'Im Unterholz sind mir zu viele {mobs} unterwegs. Sie verbeißen den Jungwald. Besiegst du {count} von ihnen?',
    thanks: 'Der Wald atmet auf. Hab Dank für deine Mühe!' },
  warden: { reason: 'Auf den Wegen wird es unsicher: {mobs} überall. Schaff mir {count} davon vom Hals, dann schlafe ich ruhiger.',
    thanks: 'Gute Arbeit. So kommen die Leute wieder sicher nach Hause.' },
  farmer: { reason: 'Die {mobs} trampeln mir die Felder nieder. Wenn du {count} von ihnen vertreibst, bleibt etwas für die Ernte übrig.',
    thanks: 'Endlich Ruhe auf dem Acker. Das vergesse ich dir nicht!' },
  fisher: { reason: 'Kaum lege ich die Netze aus, sind die {mobs} da. Besiege {count} von ihnen, dann fange ich wieder etwas.',
    thanks: 'Die Netze bleiben heil. Dank dir gibt es heute Abend Fisch.' },
  miner: { reason: 'Vor dem Stollen lauern {mobs}. Ich traue mich kaum noch hinein. Kümmerst du dich um {count} von ihnen?',
    thanks: 'Glück auf! Jetzt kann ich wieder in Ruhe einfahren.' },
  gardener: { reason: 'Die {mobs} fressen mir die Beete kahl. Hilfst du mir und besiegst {count} von ihnen?',
    thanks: 'Meine Beete danken es dir. Und ich erst recht!' },
}

const huntReward = (kind: MobKind, count: number) => {
  const [, high] = species(kind).levels
  return { taler: Math.round(count * (3 + high)), items: [], xp: Math.round(count * (14 + 6 * high)) }
}

/**
 * Hunts the residents of an island hand out for the wildlife that actually lives around them, as `wildlifeOf` tells:
 * residents whose work the mobs disturb ask for a number of one species, and bounties are out for an elite and for
 * the boss that has its lair nearest.
 */
export function huntQuests(seed: string, residents: readonly NpcProfile[], wildlifeOf: (resident: NpcProfile) => Wildlife): QuestDefinition[] {
  const islandSeed = seedHash(`${seed}:hunts`)
  const quests: QuestDefinition[] = []
  for (const giver of residents) {
    const grievance = grievances[giver.role]
    const draw = (index: number) => hashAt(index, giver.id, 7919, islandSeed)
    if (!grievance || draw(0) >= HUNT_SHARE) continue
    const prey = wildlifeOf(giver).common.filter(kind => species(kind).behaviour.temper !== 'passive')
    if (prey.length) {
      const kind = prey[Math.floor(draw(1) * prey.length)]
      const { plural } = species(kind)
      const count = 3 + Math.floor(draw(2) * 4)
      quests.push({
        id: `q${HUNT_IDS + giver.id}`, giver: giver.id, title: `Jagd auf ${plural}`,
        offer: grievance.reason.replace('{mobs}', plural).replace('{count}', String(count)),
        reminder: `Sind die ${plural} schon weniger geworden? ${count} sollten es sein.`,
        thanks: grievance.thanks,
        objectives: [{ kind: 'slay', mob: kind, name: `${count} ${plural}`, count }],
        reward: huntReward(kind, count),
      })
    }
  }
  const herald = residents.find(resident => resident.role === 'harbormaster') ?? residents[0]
  const sheriff = residents.find(resident => resident.role === 'warden') ?? herald
  const elite = sheriff && wildlifeOf(sheriff).elite, boss = herald && wildlifeOf(herald).boss
  if (sheriff && elite) {
    const { name, levels: [, high] } = species(elite)
    quests.push({
      id: ELITE_BOUNTY, giver: sheriff.id, title: `Kopfgeld: ${name}`,
      offer: `Draußen geht etwas um, dem keiner von uns gewachsen ist: ${name}. Wer das Untier besiegt, bekommt das Kopfgeld. Geh nicht unvorbereitet.`,
      reminder: `${name} treibt noch immer sein Unwesen. Sieh dich vor, das Untier schlägt hart zu.`,
      thanks: `${name} ist wirklich besiegt? Das Kopfgeld gehört dir, und unser Dank dazu.`,
      objectives: [{ kind: 'slay', mob: elite, name, count: 1 }],
      reward: { taler: 40 + 6 * high, items: [{ id: Item.Crystal, count: 2 }], xp: 90 + 30 * high },
    })
  }
  if (herald && boss) {
    const { name, levels: [level] } = species(boss)
    quests.push({
      id: BOSS_BOUNTY, giver: herald.id, title: `Der Schrecken der Insel: ${name}`,
      offer: `Fern vom Hafen haust der Schrecken dieser Insel: ${name}. Allein wirst du kaum bestehen. Such dir Gefährten, werde stärker und befreie uns von ihm.`,
      reminder: `${name} herrscht noch über sein Revier. Geh nicht allein, und weiche aus, wenn der Boden unter dir aufleuchtet.`,
      thanks: `${name} ist besiegt! Davon wird man auf den Inseln noch lange erzählen.`,
      objectives: [{ kind: 'slay', mob: boss, name, count: 1 }],
      reward: { taler: 150 + 10 * level, items: [{ id: Item.Diamond, count: 1 }], xp: 400 + 60 * level },
    })
  }
  return quests
}
