/**
 * Weather as blendable strengths from 0 to 1. Beyond the classic values: `hail` pellets, `petals` of a blossom storm,
 * `glimmer` for glowing rain, `sparkle` for diamond dust glittering in the sun and `sheet` for silent sheet lightning.
 */
export interface Conditions {
  cloud: number; fog: number; rain: number; snow: number; ash: number; sand: number; embers: number; wind: number; storms: number
  hail: number; petals: number; glimmer: number; sparkle: number; sheet: number
}
export const conditionKeys = ['cloud', 'fog', 'rain', 'snow', 'ash', 'sand', 'embers', 'wind', 'storms',
  'hail', 'petals', 'glimmer', 'sparkle', 'sheet'] as const satisfies readonly (keyof Conditions)[]

/** Strongest falling or floating rare phenomenon: hail, blossom petals, glimmer rain or diamond dust. */
export function wonderStrength(conditions: Pick<Conditions, 'hail' | 'petals' | 'glimmer' | 'sparkle'>) {
  return Math.max(conditions.hail, conditions.petals, conditions.glimmer, conditions.sparkle)
}

interface Pattern extends Conditions { label: string }
const pattern = (label: string, overrides: Partial<Conditions> = {}): Pattern => ({
  label, cloud: .06, fog: 0, rain: 0, snow: 0, ash: 0, sand: 0, embers: 0, wind: .14, storms: 0,
  hail: 0, petals: 0, glimmer: 0, sparkle: 0, sheet: 0, ...overrides,
})

export const patterns = {
  clear: pattern('Klarer Himmel'),
  clouds: pattern('Leicht bewölkt', { cloud: .37, wind: .24 }),
  overcast: pattern('Stark bewölkt', { cloud: .78, fog: .18, wind: .28 }),
  graveMist: pattern('Grabdunst', { cloud: .61, fog: .72, wind: .29 }),
  moorSquall: pattern('Moorböen · Nebelregen', { cloud: .88, fog: .51, wind: .74, rain: .36 }),
  fog: pattern('Nebel', { cloud: .45, fog: .86, wind: .08 }),
  wind: pattern('Windig · Leicht bewölkt', { cloud: .38, wind: .8 }),
  drizzle: pattern('Leichter Regen', { cloud: .73, fog: .24, rain: .34, wind: .28 }),
  mistRain: pattern('Nebel · Leichter Regen', { cloud: .77, fog: .68, rain: .3, wind: .09 }),
  rain: pattern('Starker Regen · Wind', { cloud: .92, fog: .46, rain: .78, wind: .61 }),
  monsoon: pattern('Monsun · Starker Wind', { cloud: .97, fog: .6, rain: 1, wind: .93 }),
  thunder: pattern('Gewitter · Starker Regen', { cloud: 1, fog: .43, rain: .82, wind: .76, storms: .92 }),
  monsoonStorm: pattern('Monsun · Gewitter', { cloud: 1, fog: .61, rain: 1, wind: 1, storms: 1 }),
  snow: pattern('Schneefall', { cloud: .7, fog: .28, snow: .58, wind: .2 }),
  blizzard: pattern('Schnee · Starker Wind', { cloud: .93, fog: .67, snow: 1, wind: .86 }),
  sleet: pattern('Schneeregen · Nebel', { cloud: .81, fog: .57, snow: .44, rain: .33, wind: .26 }),
  coastalGale: pattern('Küstensturm · Gischt', { cloud: .85, fog: .29, rain: .49, wind: .94 }),
  heatHaze: pattern('Hitze · Trockener Dunst', { cloud: .08, fog: .23, wind: .17 }),
  sandstorm: pattern('Sandsturm', { cloud: .66, fog: .55, wind: .91, ash: .69, sand: 1 }),
  dust: pattern('Rotstaubsturm', { cloud: .62, fog: .55, wind: .93, ash: .86 }),
  ashfall: pattern('Ascheregen', { cloud: .71, fog: .32, wind: .34, ash: .54 }),
  dryStorm: pattern('Glutgewitter', { cloud: .82, fog: .48, wind: 1, ash: .72, embers: .76, storms: .76 }),
  showers: pattern('Regenschauer · Böen', { cloud: .74, fog: .18, rain: .56, wind: .58 }),
  cloudburst: pattern('Wolkenbruch', { cloud: 1, fog: .52, rain: 1, wind: .44, storms: .22 }),
  sunShower: pattern('Sonnenregen', { cloud: .22, fog: .06, rain: .42, wind: .16 }),
  hail: pattern('Hagelschauer', { cloud: .9, fog: .24, rain: .3, hail: .86, wind: .62, storms: .16 }),
  hailStorm: pattern('Hagelgewitter', { cloud: 1, fog: .34, rain: .62, hail: .72, wind: .84, storms: .88 }),
  petalStorm: pattern('Blütensturm', { cloud: .18, fog: .04, wind: .66, petals: 1 }),
  petalShower: pattern('Blütenregen', { cloud: .31, rain: .26, wind: .34, petals: .74 }),
  pearlMist: pattern('Perlnebel', { cloud: .46, fog: .63, rain: .12, glimmer: .84, wind: .08 }),
  frostMist: pattern('Eiskristallnebel', { cloud: .2, fog: .43, snow: .16, sparkle: .82, wind: .07 }),
  emberWind: pattern('Funkenwind', { cloud: .26, fog: .14, ash: .24, embers: .8, wind: .69 }),
  glimmerRain: pattern('Glimmerregen', { cloud: .7, fog: .34, rain: .36, wind: .12, glimmer: 1 }),
  diamondDust: pattern('Diamantstaub', { cloud: .02, fog: .1, snow: .05, wind: .05, sparkle: 1 }),
  heatLightning: pattern('Wetterleuchten', { cloud: .56, fog: .12, wind: .22, sheet: .9 }),
  harbourHaze: pattern('Hafendunst · Kohlenrauch', { cloud: .46, fog: .36, ash: .22, wind: .1 }),
}

export type PatternId = keyof typeof patterns
export const weatherChoices = (Object.keys(patterns) as PatternId[]).map(id => [id, patterns[id].label] as const)
export const validWeatherOverride = (value: unknown): value is PatternId | null =>
  value === null || (typeof value === 'string' && Object.hasOwn(patterns, value))
