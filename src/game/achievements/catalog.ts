import { biomeName, biomes, type IslandBiome } from '../../world/biomes'
import { minableKinds, sectionAchievements, shareGoals } from './block-achievements'
import { blockKinds } from './block-kinds'

export const counters = ['walk', 'climb', 'swim', 'placed', 'mined', 'crafted', 'fires', 'voyages', 'summit', 'depth', 'landmarks', 'biomes', 'caves',
  'glide', 'longGlide', 'thermals', 'cloudGlide', 'ridgeGlide', 'metroTrips', 'metroDistance', 'metroStops', 'metroSurface',
  'purchases', 'sales', 'traded', 'blasts', 'chainBlast'] as const
export type Counter = typeof counters[number]
export const blockMetrics = ['blocksSeen', 'blocksMined'] as const
export type BlockMetric = typeof blockMetrics[number]
export type Metric = Counter | BlockMetric
export type Scope = 'global' | 'island'
export type Category = 'Reise' | 'Bewegung' | 'Handwerk' | 'Handel' | 'Biome' | 'Blöcke'
export interface Achievement {
  id: string
  title: string
  detail: string
  scope: Scope
  category: Category
  metric: Metric
  goal: number
  tier: 1 | 2 | 3
  biome?: IslandBiome
  site?: string
  /** Material catalog section whose distinct kinds a block goal counts. */
  group?: string
}

/** Tell whether a metric counts distinct block kinds instead of a running total. */
export const isBlockMetric = (metric: Metric): metric is BlockMetric => metric === 'blocksSeen' || metric === 'blocksMined'

const entries: Achievement[] = []
const describe: Record<Metric, (amount: string) => string> = {
  walk: n => `${n} m zu Fuß zurücklegen.`, climb: n => `${n} m aufwärts klettern.`,
  swim: n => `${n} m schwimmen.`, placed: n => `${n} Blöcke platzieren.`,
  mined: n => `${n} Blöcke abbauen.`, crafted: n => `${n} Gegenstände herstellen.`,
  fires: n => `${n} Feuer entzünden.`, voyages: n => `${n} Überfahrten abschließen.`,
  summit: n => `Natürliches Gelände auf mindestens ${n} m Höhe zu Fuß erreichen.`,
  depth: n => `Bis Y −${n} unter die Oberfläche vordringen.`,
  landmarks: n => `${n} unterschiedliche Fundorte aus der Nähe entdecken.`,
  biomes: n => `${n} verschiedene Biome betreten.`,
  caves: n => `${n} natürliche Höhleneingänge aus der Nähe entdecken.`,
  glide: n => `${n} m mit dem Gleitschirm zurücklegen.`,
  longGlide: n => `${n} m bei einem einzigen Gleitflug zurücklegen.`,
  thermals: n => `${n} m Höhe in Thermik gewinnen.`,
  cloudGlide: n => `${n} m im Aufwind von Wolkenstraßen gleiten.`,
  ridgeGlide: n => `${n} m im Hangaufwind gleiten.`,
  metroTrips: n => `${n} U-Bahn-Fahrten an einer anderen Haltestelle abschließen.`,
  metroDistance: n => `${n} m mit der U-Bahn fahren.`,
  metroStops: n => `An ${n} verschiedenen U-Bahn-Stationen ein- oder aussteigen.`,
  metroSurface: () => 'Bei einer U-Bahn-Fahrt an einem oberirdischen Halt ein- oder aussteigen.',
  purchases: n => `${n} Einkauf bei einem Händler abschließen.`,
  sales: n => `${n} Verkauf an einen Händler abschließen.`,
  traded: n => `Waren für insgesamt ${n} Taler kaufen oder verkaufen.`,
  blasts: n => `${n === '1' ? 'Eine Ladung' : `${n} Ladungen`} TNT selbst zünden und hochgehen lassen.`,
  chainBlast: n => `${n} TNT-Ladungen in einer einzigen Kettenreaktion hochgehen lassen.`,
  blocksSeen: n => `${n} verschiedene Blockarten sehen.`,
  blocksMined: n => `${n} verschiedene Blockarten im Sammelmodus abbauen.`,
}
export const formatAmount = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format
const line = (scope: Scope, category: Category, metric: Metric, goals: number[], names: string[], key = String(metric)) => {
  goals.forEach((goal, index) => entries.push({ id: `${scope}-${key}-${index + 1}`, scope, category, metric, goal,
    title: names[index], detail: describe[metric](formatAmount(goal)), tier: (index + 1) as Achievement['tier'] }))
}

line('global', 'Bewegung', 'walk', [100, 1500, 12000], ['Schuhsohlenprobe', 'Der lange Weg', 'Zu Fuß um die Welt'])
line('global', 'Bewegung', 'climb', [10, 100, 750], ['Festhalten!', 'Senkrecht nach oben', 'Gipfel ohne Aufzug'])
line('global', 'Bewegung', 'swim', [60, 600, 4000], ['Nasse Stiefel', 'Gegen die Strömung', 'Die Inseln sind nur Pausen'])
line('global', 'Bewegung', 'glide', [250, 2500, 15000], ['Wind unter dem Schirm', 'Über alle Täler', 'Die Welt von oben'])
line('global', 'Bewegung', 'thermals', [40, 300, 1500], ['Erste Spirale', 'Im Kern', 'Thermikmeister'])
line('global', 'Bewegung', 'cloudGlide', [150, 850, 3500], ['Unter der Wolkenreihe', 'Wolkenpendler', 'Quer durch den Himmel'])
line('global', 'Bewegung', 'ridgeGlide', [180, 1000], ['An der Windkante', 'Von Grat zu Grat'])
line('global', 'Reise', 'metroTrips', [1, 8, 30], ['Bitte einsteigen', 'Mit der U-Bahn unterwegs', 'Stammgast auf der Schiene'])
line('global', 'Reise', 'metroDistance', [1000, 5000, 20000], ['Der erste Schienenkilometer', 'Kilometerfresser', 'Das ganze Netz'])
line('global', 'Reise', 'landmarks', [1, 12, 60], ['Vom Weg abgekommen', 'Neugier kennt keine Karte', 'Lebendes Reiselexikon'])
line('global', 'Reise', 'biomes', [3, 10, 30], ['Andere Ufer', 'Ein bunter Atlas', 'Alle Wetter'])
line('global', 'Reise', 'voyages', [1, 8, 30], ['Leinen los!', 'Inselhüpfer', 'Kapitän der Kartenränder'])
line('global', 'Reise', 'caves', [1, 6, 20], ['Das Loch im Berg', 'Wo Licht selten ist', 'Unter Tage zu Hause'])
line('global', 'Handwerk', 'placed', [25, 500, 5000], ['Grundstein', 'Baugerüst im Gepäck', 'Block für Block'])
line('global', 'Handwerk', 'mined', [25, 400, 2500], ['Erster Durchbruch', 'Klopfzeichen', 'Der Berg wird kleiner'])
line('global', 'Handwerk', 'crafted', [5, 40, 250], ['Selbst gemacht', 'Werkbank ohne Feierabend', 'Alles aus eigener Hand'])
line('global', 'Handwerk', 'fires', [1, 8, 30], ['Ein warmer Abend', 'Hüter der Glut', 'Unter tausend Funken'])
line('global', 'Handwerk', 'blasts', [1], ['Sprengmeister·in'])
entries.push({ id: 'global-chainBlast-1', scope: 'global', category: 'Handwerk', metric: 'chainBlast', goal: 5, tier: 2,
  title: 'Kettenreaktion', detail: describe.chainBlast(formatAmount(5)) })
line('global', 'Handel', 'purchases', [1], ['Erster Einkauf'])
line('global', 'Handel', 'sales', [1], ['Erster Verkauf'])
line('global', 'Handel', 'traded', [250, 2500, 25000], ['Ins Geschäft gekommen', 'Gern gesehene Kundschaft', 'Handelshaus auf Reisen'])
line('global', 'Blöcke', 'blocksSeen', shareGoals(blockKinds.length, [.1, .3, .6]),
  ['Blockkunde', 'Augen auf, Blöcke kommen', 'Wandelndes Materiallexikon'])
line('global', 'Blöcke', 'blocksMined', shareGoals(minableKinds.length, [.05, .15, .4]),
  ['Abbaulehrling', 'Abbaugeselle', 'Abbaumeister'])
entries.push(...sectionAchievements())

line('island', 'Bewegung', 'walk', [50, 500, 2500], ['Erste Spuren', 'Jede Bucht zu Fuß', 'Hier kenn ich jeden Stein'])
line('island', 'Bewegung', 'climb', [5, 35, 150], ['Fester Griff', 'Kein Blick nach unten', 'An der Felswand daheim'])
line('island', 'Bewegung', 'swim', [30, 200], ['In die Fluten', 'Die Küste von unten'])
line('island', 'Bewegung', 'longGlide', [300, 750, 1600], ['Ein langer Gleitflug', 'Über die ganze Bucht', 'In einem Zug durch die Luft'])
line('island', 'Bewegung', 'thermals', [35, 120, 400], ['Warme Luft', 'Kreise über der Insel', 'Der Aufstieg im Schirm'])
line('island', 'Bewegung', 'cloudGlide', [140, 330], ['Auf der Wolkenstraße', 'Mit den Wolken'])
line('island', 'Bewegung', 'ridgeGlide', [100, 450], ['Der Hang trägt', 'Am Grat entlang'])
line('island', 'Reise', 'metroStops', [2, 4, 8], ['Nächster Halt', 'Hier kenn ich den Fahrplan', 'Station für Station'])
line('island', 'Reise', 'metroSurface', [1], ['Mit Aussicht'])
line('island', 'Reise', 'summit', [100, 300, 650], ['Über den Baumwipfeln', 'Wo die Luft dünn wird', 'Über den Wolken'], 'height')
line('island', 'Reise', 'depth', [1, 35, 100], ['Unter Null', 'Schwarze Tiefe', 'Der Erde auf den Grund'])
line('island', 'Reise', 'landmarks', [1, 4, 12], ['Was ist denn da?', 'Abstecher erwünscht', 'Kein Fleck zu viel'])
line('island', 'Reise', 'caves', [1, 2], ['Einstieg unter Tage', 'Die zweite Öffnung'])
line('island', 'Handwerk', 'placed', [25, 250], ['Ein Platz zum Bleiben', 'Ganz schön verbaut'])
line('island', 'Handwerk', 'mined', [25, 250], ['Kratz die Oberfläche', 'Eigener Stollen'])
line('island', 'Handwerk', 'crafted', [5, 40], ['Werkzeug aus der Region', 'Inselmanufaktur'])
line('island', 'Handwerk', 'fires', [1, 5], ['Ein Licht im Dunkeln', 'Feuerschein am Horizont'])

const scenic: Partial<Record<IslandBiome, string>> = {
  alpen: 'Zwischen Kreuz und Grat', frostfjord: 'Wo der Fjord heult', rotbruch: 'Hinter dem Ascheregen',
  mondseen: 'Spuren im Mondschein', urban: 'Hinter jeder Ecke', suedsee: 'Postkarte aus der Südsee',
  leuchtmoor: 'Irrlichtern auf der Spur', nebelkrone: 'Stimmen im Gemäuer', kronenfall: 'Erinnerungen in Stein',
}

for (const biome of ['temperate', ...Object.keys(biomes)] as IslandBiome[]) {
  const name = biomeName(biome)
  for (const [scope, goals] of [['global', [1, 4, 8]], ['island', [1, 3]]] as const) {
    goals.forEach((goal, index) => entries.push({ id: `${scope}-biome-${biome}-${index + 1}`, scope, category: 'Biome',
      biome, metric: 'landmarks', goal, tier: (index + 1) as Achievement['tier'],
      title: scope === 'island' ? `${index ? 'Ortskundig' : 'Erster Fundort'} · ${name}`
        : index === 0 ? scenic[biome] ?? `Auf Spurensuche · ${name}` : `${index === 1 ? 'Kenner' : 'Atlas'} · ${name}`,
      detail: `${goal} unterschiedliche Bauwerke oder Naturdenkmäler im Biom ${name} aus der Nähe entdecken.`,
    }))
  }
}

const landmarks: readonly [IslandBiome, string, string, string][] = [
  ['alpen', 'gipfelmal', 'Die letzten Meter', 'Ein Gipfelmal in den Alpen erreichen.'],
  ['alpen', 'summit-bridge', 'Über dem Abgrund', 'Eine alpine Hochbrücke aus der Nähe entdecken.'],
  ['windklamm', 'fjord-windstone-tower', 'Gruß an den Wind', 'Die Windsteinwarte in Windklamm entdecken.'],
  ['windklamm', 'fjord-drowned-mooring', 'Der versunkene Anleger', 'Den versunkenen Kettenkai in Windklamm entdecken.'],
  ['rotbruch', 'rift-split-needle', 'Gespaltener Himmel', 'Die gespaltene Brandnadel auf Rotbruch entdecken.'],
  ['rotbruch', 'rift-slag-fort', 'Festung im Feuerland', 'Die Schlackenfeste auf Rotbruch entdecken.'],
  ['nebelkrone', 'nebelkrone-abbey', 'Als die Abtei abhob', 'Die Schwebende Abtei in Nebelkrone entdecken.'],
  ['nebelkrone', 'nebelkrone-ossuary', 'Hier flüstert der Stein', 'Die Arkaden der Stille in Nebelkrone entdecken.'],
  ['kronenfall', 'kronenfall-feste', 'Die Dornen der Krone', 'Die Feste Dornkrone in Kronenfall entdecken.'],
]
for (const [biome, site, title, detail] of landmarks) {
  entries.push({ id: `global-site-${site}`, scope: 'global', category: 'Biome', metric: 'landmarks', goal: 1, tier: 2,
    biome, site, title, detail })
}

export const achievements: readonly Achievement[] = entries
export const achievementById = new Map(entries.map(entry => [entry.id, entry]))
