export interface Conditions { cloud: number; fog: number; rain: number; snow: number; ash: number; sand: number; embers: number; wind: number; storms: number }
interface Pattern extends Conditions { label: string }
const pattern = (label: string, overrides: Partial<Conditions> = {}): Pattern => ({
  label, cloud: .06, fog: 0, rain: 0, snow: 0, ash: 0, sand: 0, embers: 0, wind: .14, storms: 0, ...overrides,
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
}

export type PatternId = keyof typeof patterns
export const weatherChoices = (Object.keys(patterns) as PatternId[]).map(id => [id, patterns[id].label] as const)
export const validWeatherOverride = (value: unknown): value is PatternId | null =>
  value === null || (typeof value === 'string' && Object.hasOwn(patterns, value))
