import type { IslandBiome } from './biomes'
import type { EffectId } from './island-effects'
import type { SkyChances } from './night-sky'
import type { PatternId } from './weather-patterns'

type WeatherChances = Partial<Record<PatternId, number>>
type Palette = readonly [zenith: number, horizon: number, light: number, shore: number, strength: number]

export interface BiomeAtmosphere {
  name: string
  weather: WeatherChances
  sky: SkyChances
  effects: readonly [EffectId, ...EffectId[]]
  palette: Palette
}

const mild: WeatherChances = { clear: 25, clouds: 21, overcast: 11, fog: 9, wind: 10, drizzle: 13, mistRain: 6, rain: 8, thunder: 5,
  showers: 8, sunShower: 4, hail: 3, heatLightning: 2 }
const cold: WeatherChances = { clear: 17, clouds: 11, overcast: 13, fog: 13, wind: 8, snow: 25, blizzard: 13, sleet: 8, diamondDust: 14, frostMist: 8 }
const dry: WeatherChances = { clear: 41, clouds: 16, wind: 16, heatHaze: 14, sandstorm: 8, drizzle: 3, thunder: 1, heatLightning: 9, sunShower: 2 }
const tropical: WeatherChances = { clear: 17, clouds: 18, fog: 8, drizzle: 10, mistRain: 8, rain: 12, thunder: 9, monsoon: 13, monsoonStorm: 8,
  sunShower: 10, cloudburst: 8, heatLightning: 6 }

const profiles = {
  mild: { name: 'Gemäßigt', palette: [0x447cb4, 0xe0dad0, 0xffeed2, 0x8e9990, .28],
    weather: mild, sky: { night: { galaxy: .10, meteors: .06, moonHalo: .05 }, dusk: { sunset: .16, goldSunset: .25 } },
    effects: ['none', 'mist', 'pollen', 'fireflies'] },
  forest: { name: 'Waldlicht', palette: [0x4d7798, 0xc1d5ae, 0xf0e8c0, 0x777f61, .41],
    weather: { ...mild, mistRain: 16, fog: 19, petalStorm: 9, sunShower: 6, petalShower: 10 }, sky: { night: { moonHalo: .14, galaxy: .10, nightClouds: .09 }, dusk: { goldSunset: .42 } },
    effects: ['none', 'pollen', 'mist', 'fireflies', 'mist'] },
  maritime: { name: 'Küstenklima', palette: [0x4d81a4, 0xb7ced6, 0xe4f1f5, 0x6b8791, .42],
    weather: { ...mild, clear: 16, wind: 26, mistRain: 14, coastalGale: 18, showers: 12, heatLightning: 0 },
    sky: { night: { moonHalo: .11, nightClouds: .24, aurora: .07 }, dusk: { sunset: .29 } },
    effects: ['none', 'mist', 'seaSpray', 'seaSpray'] },
  tropical: { name: 'Tropische Lagunen', palette: [0x318db7, 0x9fdddd, 0xfff0cc, 0x81afa0, .48],
    weather: tropical, sky: { day: { pearlSky: .22 }, dusk: { sunset: .29, goldSunset: .18 }, night: { nightClouds: .16, meteors: .08 } },
    effects: ['none', 'seaSpray', 'pollen', 'fireflies'] },
  humid: { name: 'Feuchtwälder und Sümpfe', palette: [0x527d80, 0xb8cead, 0xd6ebcf, 0x718969, .57],
    weather: { ...tropical, clear: 9, fog: 24, mistRain: 24, monsoon: 9, sunShower: 3, glimmerRain: 4 },
    sky: { night: { nightClouds: .20, moonHalo: .18 }, dusk: { sunset: .13 } },
    effects: ['mist', 'none', 'mist', 'fireflies', 'pollen'] },
  dry: { name: 'Trocken und warm', palette: [0x698fbb, 0xe9b980, 0xffd49c, 0xaa8869, .59],
    weather: dry, sky: { day: { pearlSky: .10 }, dusk: { goldSunset: .40, sunset: .13 }, night: { galaxy: .20, meteors: .13, copperMoon: .14 } },
    effects: ['none', 'sand', 'sand', 'none'] },
  polar: { name: 'Polar und alpin', palette: [0x4273b0, 0xc1d8f0, 0xd8edff, 0x7e9bb4, .49],
    weather: cold, sky: { day: { sunDogs: .25 }, dusk: { sunset: .30 }, night: { aurora: .22, violetAurora: .12, moonHalo: .09, nightClouds: .10 } },
    effects: ['none', 'iceDust', 'mist', 'iceDust'] },
  alpine: { name: 'Alpines Gratlicht', palette: [0x477cb8, 0xcad9e3, 0xffeedb, 0x93a0aa, .46],
    weather: { ...cold, clear: 28, clouds: 24, wind: 15, sleet: 10, blizzard: 6, thunder: 7, hail: 9, hailStorm: 5, diamondDust: 7 },
    sky: { day: { sunDogs: .20 }, dusk: { goldSunset: .23, sunset: .19 }, night: { moonHalo: .15, galaxy: .21, aurora: .13 } },
    effects: ['none', 'mist', 'iceDust', 'none'] },
  highForest: { name: 'Kühle Hochwälder', palette: [0x466d93, 0xb5c8c4, 0xd7e2ca, 0x788685, .49],
    weather: { ...mild, clear: 16, fog: 21, mistRain: 21, snow: 11, sleet: 9, diamondDust: 3, heatLightning: 0 },
    sky: { night: { nightClouds: .21, moonHalo: .21 }, dusk: { goldSunset: .27, sunset: .18 } },
    effects: ['mist', 'none', 'pollen', 'mist'] },
  monsoonForest: { name: 'Monsunwald', palette: [0x3b727f, 0xaacba8, 0xe4e9bf, 0x688e75, .55],
    weather: { ...tropical, rain: 20, monsoon: 23, monsoonStorm: 15, fog: 16, cloudburst: 15 },
    sky: { day: { pearlSky: .19 }, night: { nightClouds: .27, moonHalo: .13 }, dusk: { sunset: .28 } },
    effects: ['mist', 'fireflies', 'pollen', 'none'] },
  saltDesert: { name: 'Grelles Salz- und Dünenlicht', palette: [0x759cc4, 0xefe1c5, 0xfff4d4, 0xc0af98, .57],
    weather: { ...dry, clear: 46, fog: 8, heatHaze: 22, dust: 11, sandstorm: 7, heatLightning: 8 },
    sky: { day: { pearlSky: .27 }, dusk: { goldSunset: .30, sunset: .28 }, night: { galaxy: .27, moonHalo: .15 } },
    effects: ['none', 'sand', 'none', 'mist'] },
  canyon: { name: 'Warmer Fels und Staubwind', palette: [0x677d9f, 0xe2a176, 0xffcc98, 0xa06c52, .57],
    weather: { ...dry, clear: 34, wind: 24, dust: 19, dryStorm: 9, heatLightning: 12 },
    sky: { dusk: { goldSunset: .51, sunset: .21 }, night: { copperMoon: .26, meteors: .15, galaxy: .15 } },
    effects: ['sand', 'none', 'sand', 'none'] },
  stormCoast: { name: 'Wetterküste', palette: [0x496985, 0xa7c6d0, 0xdbe8df, 0x587883, .53],
    weather: { ...mild, clear: 15, overcast: 22, wind: 25, coastalGale: 25, thunder: 11, rain: 13, showers: 14, hail: 6, hailStorm: 5 },
    sky: { dusk: { sunset: .29 }, night: { nightClouds: .29, moonHalo: .16 } },
    effects: ['seaSpray', 'mist', 'seaSpray', 'none'] },
  moonWater: { name: 'Silberlicht über Bergseen', palette: [0x5e77a1, 0xb2c8cd, 0xe2e0f6, 0x748faa, .54],
    weather: { ...mild, clear: 31, fog: 20, mistRain: 15, wind: 6, glimmerRain: 16, hail: 0, heatLightning: 0, pearlMist: 14 },
    sky: { day: { pearlSky: .18 }, dusk: { sunset: .47 }, night: { moonHalo: .29, sporeSky: .21, violetAurora: .15 } },
    effects: ['mist', 'fireflies', 'none', 'mist'] },
  luminous: { name: 'Leuchtende Nächte', palette: [0x4e6096, 0xbabade, 0xe1dcff, 0x8589b0, .51],
    weather: { ...mild, clear: 29, fog: 24, mistRain: 14, wind: 5, glimmerRain: 22, hail: 0, sunShower: 0, heatLightning: 0 },
    sky: { day: { pearlSky: .17 }, dusk: { sunset: .48 }, night: { sporeSky: .35, violetAurora: .11, nightClouds: .12, moonHalo: .07 } },
    effects: ['none', 'spores', 'mist', 'spores', 'fireflies'] },
  urban: { name: 'Warmes Stadtlicht', palette: [0x64729d, 0xe5c8b9, 0xffdac3, 0x968888, .38],
    weather: { ...mild, overcast: 19, drizzle: 17, petalStorm: 3 },
    sky: { dusk: { sunset: .22, goldSunset: .32 }, night: { copperMoon: .18, moonHalo: .09, nightClouds: .07 } },
    effects: ['none', 'mist', 'none'] },
  volcanic: { name: 'Vulkanisch', palette: [0x675375, 0xe1a272, 0xffbe94, 0x9c7068, .54],
    weather: { clear: 27, clouds: 17, wind: 16, heatHaze: 11, ashfall: 19, dryStorm: 8, rain: 2, emberWind: 10 },
    sky: { day: { sulfurSky: .35 }, dusk: { goldSunset: .28 }, night: { emberNight: .39, copperMoon: .12, meteors: .08 } },
    effects: ['none', 'embers', 'sand', 'embers'] },
  crownMarch: { name: 'Bewölkte Auen und Brachen', palette: [0x576e89, 0xc2c1a2, 0xf1ddb7, 0x819480, .54],
    weather: { clear: 14, clouds: 24, overcast: 24, graveMist: 8, fog: 14, mistRain: 21, wind: 11, rain: 9, showers: 8, hail: 4 },
    sky: { dusk: { goldSunset: .43, sunset: .14 }, night: { nightClouds: .19, moonHalo: .15, copperMoon: .11 } },
    effects: ['mist', 'pollen', 'none', 'mist', 'fireflies'] },
  coastalSteppe: { name: 'Trockene Kalkküste', palette: [0x6e8a9b, 0xd0c8aa, 0xffe2b5, 0x79a9a1, .56],
    weather: { clear: 35, clouds: 21, wind: 20, heatHaze: 13, sandstorm: 8, coastalGale: 6, drizzle: 4, heatLightning: 7 },
    sky: { dusk: { goldSunset: .38, sunset: .22 }, night: { galaxy: .14, meteors: .12, moonHalo: .11 } },
    effects: ['none', 'sand', 'seaSpray', 'pollen'] },
  necropolis: { name: 'Dämmerung im Grabschiefermoor', palette: [0x596482, 0x91a9a1, 0xc4d4c8, 0x657f76, .76],
    weather: { clear: 14, overcast: 19, graveMist: 35, moorSquall: 20, mistRain: 9, thunder: 5, glimmerRain: 7 },
    sky: { day: { eclipse: .16 }, dusk: { sunset: .50 }, night: { graveSky: .54, copperMoon: .12, moonHalo: .12 } },
    effects: ['mist', 'wisps', 'wisps', 'none', 'mist'] },
  rift: { name: 'Schwefel und Rotstaub', palette: [0x655178, 0xe2a064, 0xffb983, 0xa8765b, .68],
    weather: { clear: 26, clouds: 13, wind: 15, dust: 22, ashfall: 16, dryStorm: 11, drizzle: 2, rain: 1, heatLightning: 10, emberWind: 10 },
    sky: { day: { sulfurSky: .50 }, dusk: { goldSunset: .30 }, night: { emberNight: .56, copperMoon: .13, galaxy: .06 } },
    effects: ['embers', 'embers', 'sand', 'none'] },
} as const satisfies Record<string, BiomeAtmosphere>

const biomeProfiles = {
  temperate: 'mild', mediterran: 'dry', sumpf: 'humid', wueste: 'dry', steppe: 'dry', vulkan: 'volcanic', urban: 'urban',
  regenwald: 'monsoonForest', nadelwald: 'highForest', schlamm: 'humid', winterlande: 'polar', alpen: 'alpine', klippen: 'stormCoast', suedsee: 'tropical',
  birkenhain: 'forest', herbstwald: 'forest', mammutwald: 'highForest', mangroven: 'humid', savanne: 'dry', zedernhochland: 'highForest',
  nebelwald: 'humid', ebenholzdschungel: 'monsoonForest', basaltwueste: 'volcanic', aschelande: 'volcanic', salzpfanne: 'saltDesert', gipsduenen: 'saltDesert',
  marmorkarst: 'maritime', kupfercanyon: 'canyon', smaragdtal: 'forest', frostfjord: 'polar', kristallhochland: 'alpine',
  mondseen: 'moonWater', leuchtmoor: 'luminous', kelpkueste: 'maritime', perlenlagune: 'tropical',
  koenigsgipfel: 'alpine', kreidebruch: 'maritime', tafelkrone: 'canyon',
  hafermark: 'mild', sporendelta: 'luminous', reifgrat: 'polar', flutgarten: 'tropical', nebelterrassen: 'humid',
  windnadeln: 'canyon', kupferarkaden: 'urban', sturmwerften: 'stormCoast', daemmerhain: 'luminous', donnerweiden: 'mild',
  sonnengeoden: 'saltDesert', wurzelwildnis: 'monsoonForest', nordwerk: 'polar', windklamm: 'maritime', rotbruch: 'rift', nebelkrone: 'necropolis', grauweite: 'coastalSteppe', kronenfall: 'crownMarch',
} as const satisfies Record<IslandBiome, keyof typeof profiles>

const weatherVariations: Partial<Record<IslandBiome, WeatherChances>> = {
  temperate: { ...mild, petalShower: 7 },
  perlenlagune: { ...tropical, pearlMist: 15 },
  mediterran: { ...dry, sandstorm: 0, clear: 51, fog: 8, mistRain: 5 },
  sturmwerften: { ...profiles.stormCoast.weather, coastalGale: 29, thunder: 16 },
  windklamm: { ...profiles.maritime.weather, fog: 20, mistRain: 22, sleet: 8 },
  donnerweiden: { ...mild, wind: 24, thunder: 21 },
  nebelterrassen: { ...profiles.humid.weather, fog: 32, mistRain: 28 },
}

const byBiome = new Map<IslandBiome, BiomeAtmosphere>(
  (Object.entries(biomeProfiles) as [IslandBiome, keyof typeof profiles][]).map(([biome, key]) => {
    const profile = profiles[key]
    const weather = weatherVariations[biome]
    return [biome, weather ? { ...profile, weather } : profile]
  }),
)

export function atmosphereForBiome(biome: IslandBiome): BiomeAtmosphere {
  return byBiome.get(biome) ?? profiles.mild
}

type FogLook = readonly [density: number, lowland: number, tint: number]
const biomeFogLooks: Record<keyof typeof profiles, FogLook> = {
  mild: [.88, .71, 0xc2ccbf], forest: [.86, .93, 0xaec1ad], maritime: [.93, .84, 0xa9c4cb],
  tropical: [.82, .68, 0xa8ced0], humid: [.94, 1, 0xa6bdb3], dry: [.69, .34, 0xcbad8b],
  polar: [.95, .73, 0xd2dce9], alpine: [.83, .61, 0xc0d3df], highForest: [.87, .87, 0xb2c3bd],
  monsoonForest: [.92, .92, 0xa1bcb1], saltDesert: [.71, .41, 0xd9c9af], canyon: [.73, .33, 0xd7ae92],
  stormCoast: [.92, .93, 0xaabdc5], moonWater: [.86, .92, 0xabbdd3], luminous: [.92, .95, 0xafb8cb],
  urban: [.79, .58, 0xc7bcb4], volcanic: [.81, .49, 0xb39a92], crownMarch: [.87, .87, 0xb9c0ac],
  coastalSteppe: [.75, .50, 0xc7c5ad], necropolis: [1, 1, 0x9aada7], rift: [.79, .49, 0xba9a8b],
}

export const fogLookForBiome = (biome?: IslandBiome): FogLook => biomeFogLooks[biome ? biomeProfiles[biome] : 'mild']
