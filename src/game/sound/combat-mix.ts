import type { CombatSound } from './combat-sounds'
import type { Clip, CreatureVoice } from './samples'

export interface EffectMix {
  level: number
  rate: number
  accent?: Clip
}

/** Tune the body of each sound and add a close recording for physical contact. */
export const combatMix: Record<CombatSound, EffectMix & { voice?: CreatureVoice }> = {
  blow: { level: .59, rate: .94, accent: 'impact' },
  cut: { level: .48, rate: .9, accent: 'blade' },
  thud: { level: .56, rate: .93, accent: 'wood-b' },
  shot: { level: .51, rate: 1.06, accent: 'sail-fold' },
  draw: { level: .37, rate: .86, accent: 'cloth-b' },
  spell: { level: .43, rate: .95 },
  charge: { level: .32, rate: .92 },
  cast: { level: .39, rate: .95, accent: 'sail-fold' },
  fire: { level: .52, rate: .94, accent: 'ignite' },
  frost: { level: .4, rate: .88, accent: 'ice-b' },
  storm: { level: .57, rate: .93, accent: 'break-stone' },
  venom: { level: .46, rate: .86, accent: 'mud' },
  hurt: { level: .64, rate: .96, accent: 'impact' },
  mend: { level: .48, rate: .94 },
  proc: { level: .39, rate: .94 },
  quake: { level: .69, rate: .91, accent: 'debris' },
  whiff: { level: .37, rate: .9 },
  fall: { level: .56, rate: .88, accent: 'earth-a' },
  deny: { level: .31, rate: .94 },
  snap: { level: .46, rate: .87, accent: 'ice-a' },
  rush: { level: .53, rate: 1.04, accent: 'sail-open' },
  defeat: { level: .62, rate: .93 },
  growl: { level: .56, rate: .93, voice: 'wolf' },
  snort: { level: .58, rate: .97, voice: 'boar' },
  bellow: { level: .57, rate: 1, voice: 'bear' },
  roar: { level: .54, rate: .95, voice: 'giant' },
  chitter: { level: .42, rate: .9, accent: 'gravel-dry-a' },
  gurgle: { level: .46, rate: .87, accent: 'puddle-a' },
  unsheathe: { level: .38, rate: .86, accent: 'draw-steel' },
  stow: { level: .37, rate: .96, accent: 'cloth-a' },
  heart: { level: .53, rate: .94 },
  alarm: { level: .46, rate: .96 },
}
