import type { Achievement, Metric } from '../game/achievements/catalog'
import { biomes, type Biome } from '../world/biomes'
import { seedHash } from '../world/noise'

type Motif = readonly [hue: number, pixels: string]
const art = {
  coin: [45, '...11111.../.112222211./.122232221./12223332221/12233333221/12243334221/12244344221/12224442221/.122242221./.112222211./...11111...'],
  boot: [34, '....1111.../....1221.../....1221.../...11221.../...12221.../..112221.../.11222211../1122332211./12222222221/11111111111/.111111111.'],
  rope: [33, '....111..11/...1221.111/..1221.1121/.1221.1121./1221.1121../12211121.../.1222221.../..11111..1./......1.11./......111../.......1...'],
  wave: [197, '.........../......111../.....12331./....1231.../...1231..1./..12211111./.1222222221/12223322221/11111111111/.122111221./..11...11..'],
  bricks: [19, '...11111.../..1222221../.122323221./11111111111/12222122221/12222122221/11111111111/12212221221/12212221221/11111111111/...........'],
  pick: [206, '....1111.../...1223311./.....111321/.....141121/....1441.11/...1441..../..1441...../.1441....../1441......./141......../.1.........'],
  anvil: [213, '11111111111/12333332221/.122222221./..1111111../....121..../....121..../...12221.../..1222221../..1111111../.........../...........'],
  flame: [15, '.....1...../....121..../....121.1../...1231121./..11232121./.121233221./.1223332221/12233333221/.123333321./..1222221../...11111...'],
  sail: [185, '.....11..../.....121.../....1121.../...121221../..1221221../.122212221./11111111111/12222322221/.122222221./..1111111../.33.....33.'],
  hill: [128, '.....1...../....121..../...1231..../..123221.../..1122221../.122422221./12244222221/11111111111/...........'],
  ridge: [211, '.......1.../......121../...1..131../..12113321./.1231133221/12332112221/13222142221/12222112221/11111111111/...........'],
  clouds: [203, '...1......./..121....3./.12321..333/1233221..3./13332221.../122222221../111111111../..333..33../.333333333./..333..33..'],
  crystal: [278, '.....1...../....121..../....131...1/...12321121/1..12321131/21.12321321/3211231321./232121321../.2321321.../..11111....'],
  flag: [28, '..11111111./..12222221./..1233221../..12222221./..11111111./..141....../..141....../..141....../..141....../.11111.....'],
  atlas: [37, '11111111111/12222122221/12332122321/12232123321/12222123221/12322122221/12332122321/12222122321/11111111111/.....1.....'],
  cavern: [258, '...11111.../..1222221../.122232221./12221212221/12211.11221/121.....121/121..3..121/121.333.121/11111111111/...........'],
  pine: [143, '.....1...../....121..../...12321.../..1222221../...11111.../..1232221../.122222221./12222222221/11111411111/....141....'],
  palm: [85, '...111111../.112322111./12221112221/.11.141.11./....141..../....141..../...1441..../...141...../..11111..../.1222221...'],
  willow: [112, '...11111.../..1232221../.123322221./12222222221/12121412121/11.1141.111/...1441..../...1441..../..1111111../.222222222.'],
  tower: [40, '..1.1.1..../..11111..../..12221..../..12121..../..12221..../..122211111/..122212221/..121212121/..111111111/...........'],
  bridge: [30, '1.........1/11.......11/121.....121/12111111121/12222222221/11111111111/121.....121/121.....121/111.....111/...........'],
  crown: [49, '1....1....1/11..121..11/121.121.121/12211211221/12222222221/12323232321/.122222221./..1111111../...........'],
  ruins: [258, '.....1...../....121..../.111111111./.122212221./..121.121../..131.131../..121.121../..111.111../.111111111.'],
  glider: [196, '..1111111../.123333321./12222122221/1...1.1...1/....1.1..../.....1...../....121..../....111..../.....1.....'],
  updraft: [34, '.....1...../....121..../...12321.../..1112111../.....2...../..1112111../.12333221../..11121111./....123321./.....1111..'],
  metro: [219, '..1111111../.122222221./.123333321./.123121321./.123333321./.122222221./.132222231./..1111111../..1.....1../.11.....11.'],
  eye: [168, '.........../...11111.../.113333311./13332223331/13321112331/13321312331/13321112331/13332223331/.113333311./...11111...'],
  station: [178, '...11111.../..1222221../.111111111./.13.1.1.31./..1.1.1.1../..1211121../.122222221./11111111111/..1.....1..'],
} as const satisfies Record<string, Motif>

type Design = keyof typeof art
const metricArt: Record<Metric, Design> = {
  walk: 'boot', climb: 'rope', swim: 'wave', placed: 'bricks', mined: 'pick', crafted: 'anvil', fires: 'flame',
  voyages: 'sail', summit: 'hill', depth: 'crystal', landmarks: 'flag', biomes: 'atlas', caves: 'cavern',
  glide: 'glider', longGlide: 'glider', thermals: 'updraft', cloudGlide: 'clouds', ridgeGlide: 'ridge',
  metroTrips: 'metro', metroDistance: 'metro', metroStops: 'station', metroSurface: 'station',
  purchases: 'coin', sales: 'coin', traded: 'coin', blocksSeen: 'eye', blocksMined: 'pick', blasts: 'flame', chainBlast: 'flame',
}
const trees: Partial<Record<Biome['tree'], Design>> = {
  spruce: 'pine', 'pine-scrub': 'pine', palm: 'palm', willow: 'willow',
}
const sites: Record<string, Design> = {
  gipfelmal: 'ridge', 'summit-bridge': 'bridge', 'fjord-windstone-tower': 'tower', 'fjord-drowned-mooring': 'sail',
  'rift-split-needle': 'crystal', 'rift-slag-fort': 'tower', 'nebelkrone-abbey': 'ruins',
  'nebelkrone-ossuary': 'cavern', 'kronenfall-feste': 'crown',
}

function design(entry: Achievement): Design {
  if (entry.site) return sites[entry.site] ?? 'flag'
  if (entry.metric === 'summit') return entry.tier === 3 ? 'clouds' : entry.tier === 2 ? 'ridge' : 'hill'
  switch (entry.biome) {
    case 'alpen': case 'klippen': case 'frostfjord': case 'windklamm': return 'ridge'
    case 'kronenfall': return 'crown'
    case 'nebelkrone': return 'ruins'
    case 'urban': return 'tower'
    case 'vulkan': case 'rotbruch': return 'flame'
    case 'mondseen': return 'crystal'
  }
  if (entry.biome === 'temperate') return 'hill'
  if (entry.biome) return trees[biomes[entry.biome].tree] ?? 'atlas'
  return metricArt[entry.metric]
}

export function medalArt(entry: Achievement) {
  const motif = design(entry)
  const [base, pixels] = art[motif]
  const salt = seedHash(entry.id) >>> 0
  const biomeHue = entry.biome ? (seedHash(entry.biome) >>> 0) % 69 - 34 : 0
  const hue = base + biomeHue
  const frame = entry.site ? 'relic' : entry.biome ? 'crest'
    : entry.category === 'Bewegung' ? 'shield' : entry.category === 'Handwerk' ? 'forged' : 'compass'
  return { motif, frame, hue, pixels, salt }
}
