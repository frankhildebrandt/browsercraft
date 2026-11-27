import type { OutfitId } from '../../characters/outfits'
import { DAY_LENGTH } from '../../world/night-sky'
import { patterns } from '../../world/weather-patterns'
import type { Conditions } from '../../world/weather-patterns'
import { TRADER_ROLES } from '../trade/trader-roles'
import type { NpcRole } from './npc-roles'

/** Weather an NPC can see and talk about. */
export type DialogueWeather = Conditions & { label: string; rainbow: number }

/** What an NPC knows when a player talks to it. */
export interface DialogueContext {
  readonly npc: number
  readonly role: NpcRole
  readonly name: string
  readonly title: string
  readonly island: string
  /** Climate group of the island, which decides the local lore. */
  readonly climate: OutfitId
  readonly weather: DialogueWeather
  /** Island day time from 0 to {@link DAY_LENGTH}. */
  readonly time: number
  readonly hungry: boolean
  readonly player: string
  /** Whether the player builds freely and has no use for trade. */
  readonly freeBuild: boolean
}

export interface DialogueTopic {
  readonly id: string
  readonly weight: number
  readonly when: (context: DialogueContext) => boolean
  /** Lines with the placeholders {name}, {title}, {island} and {player}. */
  readonly lines: readonly string[]
}

const always = () => true
const weather = (test: (conditions: DialogueWeather) => boolean) => ({ weather }: DialogueContext) => test(weather)
const NIGHT = DAY_LENGTH / 2

/** What an NPC says to the next player who talks to it after a blast went off nearby. */
export const startledLines: readonly string[] = [
  'Was war das für ein Knall?!', 'Mir klingeln noch die Ohren! Hast du das auch gehört?',
  'Da hat doch jemand mit Sprengstoff hantiert! Pass bloß auf dich auf.',
]

export const introductions: Readonly<Record<NpcRole, string>> = {
  harbormaster: 'Willkommen auf {island}! Ich bin {name}, {title}. Wer hier anlegt, meldet sich bei mir – das hast du hiermit erledigt.',
  fisher: 'Na, {player}, auch Lust auf frischen Fang? Ich bin {name}, {title} auf {island}.',
  villager: 'Hallo {player}! Ich bin {name} und wohne schon ewig auf {island}.',
  innkeeper: 'Herein, herein! Ich bin {name}, {title} hier. Auf {island} geht keiner hungrig ins Bett.',
  baker: 'Riechst du das? Frisches Brot! Ich bin {name}, {title} von {island}.',
  farmer: 'Grüß dich, {player}. {name} mein Name, {title} auf {island}.',
  merchant: 'Hereinspaziert, {player}! Ich bin {name}, {title} von {island}. Fackeln, Werkzeug und Proviant – sieh dich ruhig um.',
  grocer: 'Frisch vom Feld und aus dem Wald! Ich bin {name}, {title} auf {island}. Früchte, Nüsse und Saatgut, alles da.',
  builder: 'Du baust etwas? Dann bist du bei mir richtig. {name}, {title} – Stein, Bretter und Ziegel von {island}.',
  curio: 'Ah, ein Kenner! Ich bin {name}, {title}. Was ich anbiete, findest du auf {island} sonst nirgends.',
}

/** Trader roles, who talk shop with players in collect mode and wave trade away in free building. */
const traderRoles = new Set<NpcRole>(TRADER_ROLES)

const moodTopics: readonly DialogueTopic[] = [
  { id: 'hunger', weight: 8, when: ({ hungry }) => hungry, lines: [
    'Du siehst hungrig aus, {player}. Iss etwas, bevor dir die Knie weich werden.',
    'Dein Magen knurrt lauter als die Brandung. Beeren am Wegesrand helfen schon.',
    'Mit leerem Bauch baut sich schlecht. Nimm etwas Essbares in die Hand und halte die rechte Maustaste gedrückt.',
    'Hunger? Pilze und Nüsse findest du oft unter den Bäumen.',
  ] },
]

const wonderTopics: readonly DialogueTopic[] = [
  { id: 'hail', weight: 6, when: weather(({ hail }) => hail > .3), lines: [
    'Hagel! Zieh den Kopf ein, die Körner sind groß wie Murmeln.',
    'Bei Hagel bleibe ich lieber unter einem Dach. Du solltest das auch.',
  ] },
  { id: 'glimmer', weight: 6, when: weather(({ glimmer }) => glimmer > .3), lines: [
    'Glimmerregen! Die Tropfen leuchten, als hätte jemand Sterne ausgeschüttet.',
    'Meine Großmutter sagte, Glimmerregen bringt Glück beim Erzsuchen.',
  ] },
  { id: 'diamond', weight: 6, when: weather(({ sparkle }) => sparkle > .3), lines: [
    'Diamantstaub in der Luft – so klar und kalt, dass sogar die Luft funkelt.',
    'Siehst du das Glitzern? Diamantstaub. Den gibt es nur an den kältesten, klarsten Tagen.',
  ] },
  { id: 'sheet', weight: 6, when: weather(({ sheet }) => sheet > .3), lines: [
    'Wetterleuchten am Horizont. Kein Donner, nur Licht – unheimlich schön.',
    'Das Wetterleuchten zeigt, wo es gerade anderswo gewittert.',
  ] },
  { id: 'cloudburst', weight: 6, when: weather(({ label }) => label === patterns.cloudburst.label), lines: [
    'Ein Wolkenbruch! Da hilft nur ein Dach und eine heiße Suppe.',
    'So viel Wasser auf einmal – morgen sind alle Bäche voll.',
  ] },
  { id: 'rainbow', weight: 6, when: weather(({ rainbow }) => rainbow > .15), lines: [
    'Schau, ein Regenbogen! Wer an seinem Ende gräbt, findet angeblich Würfeltaler.',
    'Regen und Sonne zugleich – da steht bestimmt irgendwo ein Regenbogen. Ah, da!',
  ] },
  { id: 'petals', weight: 6, when: weather(({ petals }) => petals > .3), lines: [
    'Ein Blütensturm! Die Blätter tanzen, als feierte die ganze Insel.',
  ] },
]

const weatherTopics: readonly DialogueTopic[] = [
  { id: 'sandstorm', weight: 4, when: weather(({ sand }) => sand > .4), lines: [
    'Tuch vor den Mund! Der Sand findet sonst jede Ritze.',
  ] },
  { id: 'ash', weight: 4, when: weather(({ ash, sand }) => ash > .4 && sand < .4), lines: [
    'Asche liegt in der Luft. Der Berg ist heute schlecht gelaunt.',
  ] },
  { id: 'snow', weight: 3, when: weather(({ snow }) => snow > .3), lines: [
    'Schnee! Pass auf deine Schritte, unter der Decke ist es glatt.',
    'Wenn es so schneit, wird es auf {island} ganz still.',
  ] },
  { id: 'storm', weight: 4, when: weather(({ storms }) => storms > .5), lines: [
    'Hörst du den Donner? Bleib weg von hohen Bäumen und Türmen.',
    'Gewitter. Ich zähle immer die Sekunden zwischen Blitz und Donner.',
  ] },
  { id: 'rain', weight: 3, when: weather(({ rain }) => rain > .25), lines: [
    'Regen ist gut für die Felder, aber schlecht für meine Frisur.',
    'Bei diesem Wetter bleiben selbst die Möwen zu Hause.',
  ] },
  { id: 'fog', weight: 3, when: weather(({ fog }) => fog > .6), lines: [
    'Im Nebel verläuft man sich leicht. Folge den Wegen, dann kommst du heim.',
    'Bei Nebel klingt die Brandung näher, als sie ist.',
  ] },
  { id: 'wind', weight: 2, when: weather(({ wind }) => wind > .7), lines: [
    'Ganz schön windig heute. Halt deinen Hut fest!',
    'Mit diesem Wind könnte man glatt zur nächsten Insel segeln.',
  ] },
  { id: 'clear', weight: 3, when: weather(({ cloud, rain, snow }) => cloud < .3 && rain < .1 && snow < .1), lines: [
    'Was für ein klarer Tag! Von hier sieht man fast bis zur nächsten Insel.',
    'Sonnenschein auf {island} – besser wird es nicht.',
  ] },
]

const timeTopics: readonly DialogueTopic[] = [
  { id: 'morning', weight: 2, when: ({ time }) => time < DAY_LENGTH / 12, lines: [
    'Guten Morgen! Die ersten Sonnenstrahlen sind die schönsten.',
    'So früh schon unterwegs? Der Tau ist noch nicht einmal getrocknet.',
  ] },
  { id: 'evening', weight: 2, when: ({ time }) => time >= NIGHT * 5 / 6 && time < NIGHT, lines: [
    'Die Sonne steht schon tief. Bald gehe ich nach Hause.',
    'Abendrot über {island} – das lohnt jeden Arbeitstag.',
  ] },
  { id: 'night', weight: 3, when: ({ time }) => time >= NIGHT, lines: [
    'Es ist spät. Ich schaue nur noch, ob alles in Ordnung ist.',
    'Nachts sieht man die Sterne über {island} besonders gut.',
    'Gute Nacht, {player}. Pass auf, wo du hintrittst.',
  ] },
]

const role = (id: NpcRole, lines: readonly string[]): DialogueTopic => ({ id, weight: 3, when: context => context.role === id, lines })

const roleTopics: readonly DialogueTopic[] = [
  role('harbormaster', [
    'Der Bootssteg ist das Herz jeder Insel. Von hier aus segelst du überallhin.',
    'Mit der Seekarte am Anleger findest du neue Inseln. Ich trage jede Ankunft ins Logbuch ein.',
    'Ein Boot braucht keinen Hafen, aber jeder Hafen braucht ein gutes Boot.',
  ]),
  role('fisher', [
    'Die Fische beißen am besten, wenn es leicht regnet.',
    'Gestern hatte ich einen Fang so lang wie mein Arm. Ehrlich!',
    'Wer geduldig ist, dem gibt das Meer alles. Na ja, fast alles.',
  ]),
  role('villager', [
    'Hier kennt jeder jeden. Und jeder weiß, wer wieder Blöcke vor fremden Türen abgebaut hat.',
    'Ich liebe die Gassen hier. Jede Ecke erzählt eine Geschichte.',
    'Wenn du etwas baust, bau es schön. Wir müssen es ja alle ansehen.',
  ]),
  role('innkeeper', [
    'Mein Eintopf ist auf drei Inseln berühmt. Auf zweien davon berüchtigt.',
    'Wer hier einkehrt, erzählt Geschichten. Die besten sind meistens erfunden.',
    'Ein warmes Feuer, ein voller Teller – mehr braucht man nicht.',
  ]),
  role('baker', [
    'Der Ofen brennt seit Sonnenaufgang. Ohne Brot läuft hier gar nichts.',
    'Das Geheimnis guten Brotes? Zeit. Und ein bisschen Inselsalz.',
    'Krümel auf dem Boden? Die gehören den Spatzen.',
  ]),
  role('farmer', [
    'Mit einer Hacke machst du aus Wiesenboden ein Beet. So fängt alles an.',
    'Die Erde hier ist gut. Man muss ihr nur zuhören.',
    'Vor dem Regen säen, nach dem Regen ernten – so einfach und doch so schwer.',
  ]),
  role('merchant', [
    'Ohne Fackel in die Höhle? Bei mir bekommst du welche für einen Taler.',
    'Eine gute Axt spart dir den halben Tag. Schau dir mein Werkzeug an.',
    'Erz und Barren kaufe ich gern. Bring mir, was du in den Stollen findest.',
  ]),
  role('grocer', [
    'Iss bunt, sagt meine Mutter. Bei mir gibt es Früchte von vielen Inseln.',
    'Saatgut für deinen Garten? Aus einem einzigen Samen wird ein ganzer Baum.',
    'Hast du Nüsse oder Pilze gesammelt? Die kaufe ich dir gern ab.',
  ]),
  role('builder', [
    'Gutes Mauerwerk beginnt mit gutem Stein. Und den habe ich.',
    'Glas, Ziegel, Bretter – was deinem Haus noch fehlt, bekommst du hier.',
    'Übrige Bausteine nehme ich zurück, wenn du dich verplant hast. Billiger, versteht sich.',
  ]),
  role('curio', [
    'Dieses Stück stammt von einer Insel, die kaum jemand je gesehen hat.',
    'Edelsteine, Muscheln, seltsame Ornamente – ich sammle alles, was glitzert.',
    'Bringst du mir etwas Seltenes, zahle ich gut. Mehr oder weniger gut.',
  ]),
]

const freeTradeTopic: DialogueTopic = { id: 'free-trade', weight: 8, when: ({ role, freeBuild }) => freeBuild && traderRoles.has(role), lines: [
  'Im Freibau brauchst du keinen Handel, {player} – hier liegt doch alles bereit.',
  'Handeln? Im Freibau hast du alles im Überfluss. Erzähl mir lieber, was du baust.',
  'Meine Waage ruht, solange auf {island} frei gebaut wird. Im Sammelmodus kommen wir ins Geschäft.',
] }

const climate = (id: OutfitId, lines: readonly string[]): DialogueTopic => ({ id, weight: 2, when: context => context.climate === id, lines })

const climateTopics: readonly DialogueTopic[] = [
  climate('trail', [
    'Die Wiesen von {island} riechen im Sommer nach Honig.',
    'Folge den Wanderwegen, sie führen zu den schönsten Plätzen der Insel.',
  ]),
  climate('forest', [
    'Im Wald findest du Pilze, Nüsse und manchmal einen Weg, den es gestern noch nicht gab.',
    'Die alten Bäume hier haben mehr gesehen als wir alle zusammen.',
  ]),
  climate('winter', [
    'Hier oben friert selbst der Atem. Ein Lagerfeuer wirkt Wunder.',
    'Auf {island} lernt man früh, wie man Schnee von Eis unterscheidet.',
  ]),
  climate('desert', [
    'Wasser ist hier kostbarer als Gold. Merk dir jeden Brunnen.',
    'Der Sand wandert jede Nacht ein Stück. Die Dünen von morgen sind nicht die von heute.',
  ]),
  climate('coast', [
    'Das Riff schützt unsere Lagune. Tauch ruhig hinab, da unten glitzert es.',
    'Bei Ebbe findest du Muscheln am Strand – manche sind groß wie Teller.',
  ]),
  climate('harbor', [
    'Der Wind formt die Klippen hier schon seit tausend Jahren.',
    'Halte dich von den Klippenrändern fern, die Böen sind tückisch.',
  ]),
  climate('marsh', [
    'Im Moor leuchtet es nachts. Die Alten sagen, das sind verirrte Laternen.',
    'Tritt nur auf festen Boden. Das Moor ist hungrig.',
  ]),
  climate('forge', [
    'Der Berg grollt, aber er meint es nicht böse. Meistens.',
    'Aus Lava wird Obsidian, wenn Wasser sie küsst. Die Insel baut sich selbst.',
  ]),
  climate('city', [
    'In unseren Straßen verirrt man sich gern – und findet dabei die besten Ecken.',
    'Unter der Stadt fahren Bahnen. Hast du die Haltestellen schon gefunden?',
  ]),
  climate('dusk', [
    'Die alten Steine hier flüstern, wenn der Nebel kommt.',
    'Bleib auf den Wegen. Nicht alles hier schläft so tief, wie es scheint.',
  ]),
]

const loreTopic: DialogueTopic = { id: 'lore', weight: 1.5, when: always, lines: [
  'Man erzählt sich, die Inseln seien Würfel, die ein Riese ins Meer geworfen hat.',
  'Würfeltaler findet man nicht auf der Straße. Aber wer viel entdeckt, wird belohnt.',
  'Hinter jeder Insel am Horizont wartet eine neue. Das hört nie auf.',
  'Die Stegfackeln brennen seit der ersten Landung. Niemand weiß, wer sie anzündet.',
  'Ein Seemann hat mir erzählt, es gäbe Inseln, auf denen es Glimmer regnet.',
  'Wenn du tief genug gräbst, findest du Erze in allen Farben.',
  'Pass auf Lava auf. Was hineinfällt, kommt nicht wieder heraus.',
] }

export const dialogueTopics: readonly DialogueTopic[] = [
  ...moodTopics, ...wonderTopics, ...weatherTopics, ...timeTopics, ...roleTopics, freeTradeTopic, ...climateTopics, loreTopic,
]
