import type { IslandBiome } from './biomes'
import { rockTerraces, smoothRelief } from 'slop3.js/terrain/relief'
import { hashAt, noise } from './noise'

type Form = 'hills' | 'terraces' | 'ravines' | 'mesas' | 'dunes' | 'channels' | 'lagoons' | 'karst' | 'fjords' | 'caldera'
export const REGIONAL_TERRAIN_HEIGHT = 240
const woods = ['hills', 'terraces', 'ravines'] as const
const wetlands = ['channels', 'lagoons', 'hills'] as const
const dry = ['dunes', 'mesas', 'ravines'] as const
const tropical = ['lagoons', 'karst', 'ravines'] as const
const highlands = ['terraces', 'karst', 'ravines'] as const
const volcanic = ['caldera', 'mesas', 'ravines'] as const
const cold = ['fjords', 'terraces', 'ravines'] as const

const forms: Record<Exclude<IslandBiome, 'alpen'>, readonly Form[]> = {
  temperate: woods, mediterran: ['hills', 'terraces', 'lagoons'], sumpf: wetlands, wueste: dry,
  steppe: ['hills', 'mesas', 'ravines'], vulkan: volcanic, urban: ['hills', 'terraces', 'ravines'],
  regenwald: tropical, nadelwald: woods, schlamm: wetlands, winterlande: cold,
  klippen: ['terraces', 'fjords', 'karst'], suedsee: ['lagoons', 'karst', 'hills'],
  birkenhain: woods, herbstwald: woods, mammutwald: ['hills', 'karst', 'ravines'], mangroven: wetlands,
  savanne: ['mesas', 'hills', 'ravines'], zedernhochland: highlands, nebelwald: ['ravines', 'hills', 'lagoons'],
  ebenholzdschungel: tropical, basaltwueste: volcanic, aschelande: volcanic, salzpfanne: ['lagoons', 'mesas', 'dunes'],
  gipsduenen: dry, marmorkarst: highlands, kupfercanyon: ['ravines', 'mesas', 'terraces'],
  smaragdtal: highlands, frostfjord: cold, kristallhochland: ['terraces', 'karst', 'fjords'],
  mondseen: ['terraces', 'lagoons', 'hills'], leuchtmoor: wetlands,
  kelpkueste: ['fjords', 'hills', 'terraces'], perlenlagune: ['lagoons', 'karst', 'lagoons'],
  koenigsgipfel: woods, kreidebruch: ['terraces', 'hills'], tafelkrone: ['ravines', 'terraces'],
  hafermark: ['hills', 'terraces'], sporendelta: wetlands, reifgrat: ['fjords', 'ravines'],
  flutgarten: ['lagoons', 'channels'], nebelterrassen: ['terraces', 'hills'], windnadeln: ['karst', 'mesas'],
  kupferarkaden: ['hills', 'terraces'], sturmwerften: ['fjords', 'channels'], daemmerhain: ['ravines', 'hills'],
  donnerweiden: ['hills', 'mesas'], sonnengeoden: ['karst', 'lagoons'], wurzelwildnis: tropical,
  nordwerk: ['terraces', 'fjords'],
  windklamm: ['hills', 'terraces'],
  rotbruch: ['terraces', 'mesas'],
  nebelkrone: ['channels', 'terraces', 'ravines'],
  grauweite: ['terraces', 'hills', 'ravines'],
  kronenfall: ['hills', 'terraces', 'ravines'],
}

export class BiomeVariation {
  private readonly form: Form
  private readonly stretch: number
  private readonly amplitude: number
  private readonly sin: number
  private readonly cos: number
  private readonly phase: number

  constructor(id: Exclude<IslandBiome, 'alpen'>, private readonly seed: number, scale: number,
    private readonly origin: readonly [number, number]) {
    const choice = (slot: number) => hashAt(slot, 1037, 0, seed)
    const list = forms[id]
    this.form = list[Math.floor(choice(0) * list.length)]
    this.stretch = Math.sqrt(scale)
    this.amplitude = (.73 + .54 * choice(1)) * (1 + .24 * Math.log2(scale))
    const angle = choice(2) * Math.PI * 2
    this.sin = Math.sin(angle)
    this.cos = Math.cos(angle)
    this.phase = choice(3) * Math.PI * 2
  }

  /** Add one coherent landform and a smaller regional relief to the biome's base terrain. */
  height(base: number, x: number, z: number) {
    const dx = x - this.origin[0], dz = z - this.origin[1]
    const u = (dx * this.cos + dz * this.sin) / this.stretch
    const v = (dz * this.cos - dx * this.sin) / this.stretch
    const region = noise(u / 71, v / 65, this.seed + 1036)
    const folds = noise(u / 24, v / 27, this.seed + 1051)
    const country = region * .72 + folds * .28
    const rolling = base + (country - .48) * 19 * this.amplitude
    const channel = Math.abs(Math.sin((u + Math.sin(v / 34) * 22 + (region - .5) * 24) / 48))
    switch (this.form) {
      case 'hills': return rolling + smoothRelief(.49, .85, country) * 27 * this.amplitude
      case 'terraces': {
        const height = rolling + smoothRelief(.38, .77, country) * 36 * this.amplitude
        return height + (rockTerraces(height, 7 + this.amplitude * 2) - height) * smoothRelief(.42, .70, country)
      }
      case 'ravines': return rolling + (14 * smoothRelief(.38, .79, country) - 25 * (1 - smoothRelief(.08, .35, channel))) * this.amplitude
      case 'mesas': return rolling + (44 * smoothRelief(.55, .69, country) + 6 * folds) * this.amplitude
      case 'dunes': return base + (6 + 21 * (.5 + .5 * Math.sin(u * .09 + Math.sin(v / 27) * 1.4 + region * 4 + this.phase)) ** 4) * this.amplitude
      case 'channels': {
        const tributary = Math.abs(Math.sin((v + Math.sin(u / 29) * 14) / 65 + this.phase))
        return base + (8 * country - 15 * (1 - smoothRelief(.05, .27, Math.min(channel, tributary * 1.5)))) * this.amplitude
      }
      case 'lagoons': {
        const basin = Math.hypot(u / 48, v / 32)
        const pools = 1 - smoothRelief(.10, .34, country)
        return rolling + (8 * country - 21 * Math.max((1 - smoothRelief(.27, 1, basin)), pools)) * this.amplitude
      }
      case 'karst': return rolling + smoothRelief(.57, .81, region * .60 + folds * .40) * 59 * this.amplitude
      case 'fjords': return rolling + (18 * country - 37 * (1 - smoothRelief(.11, .46, channel))) * this.amplitude
      case 'caldera': {
        const radius = Math.hypot(u / 44, v / 40) + (folds - .5) * .18
        const rim = smoothRelief(.29, .68, radius) * (1 - smoothRelief(.82, 1.4, radius))
        return rolling + (rim * 35 + smoothRelief(.57, .83, country) * 20) * this.amplitude
      }
    }
  }

  treeCover(x: number, z: number) {
    const patches = noise(x / (37 * this.stretch), z / (39 * this.stretch), this.seed + 1081)
    return .47 + smoothRelief(.24, .68, patches) * .87
  }
}
