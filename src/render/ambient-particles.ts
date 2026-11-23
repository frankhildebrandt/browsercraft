import type { EffectId } from '../world/island-effects'

interface ParticleStyle {
  color: number
  direction: number
  glow: number
  low: number
  coast: number
  scale: number
}

export const ambientParticles: Partial<Record<EffectId, ParticleStyle>> = {
  pollen: { color: 0xffe4a2, direction: -.38, glow: 0, low: .64, coast: 0, scale: .76 },
  fireflies: { color: 0xeaff75, direction: .28, glow: .95, low: 1, coast: 0, scale: 1.04 },
  wisps: { color: 0x77f9b7, direction: .33, glow: 1, low: 1, coast: 0, scale: 1.42 },
  spores: { color: 0xd6adff, direction: .46, glow: .78, low: .78, coast: 0, scale: 1.08 },
  seaSpray: { color: 0xb7ecfa, direction: 1.68, glow: 0, low: 1, coast: 1, scale: .71 },
  iceDust: { color: 0xe0f7ff, direction: -.87, glow: .14, low: .10, coast: 0, scale: .95 },
  sand: { color: 0xe3b284, direction: -.42, glow: 0, low: 1, coast: 0, scale: .76 },
  embers: { color: 0xff7e26, direction: 1.06, glow: .90, low: .85, coast: 0, scale: .74 },
}
