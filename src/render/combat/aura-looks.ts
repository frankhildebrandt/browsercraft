import type { AuraId } from '../../game/combat/abilities'
import type { School } from './ability-looks'

/** How an aura shows on its bearer: rising flames, dripping poison, frost at the feet, circling stars, a shell, ropes. */
export type Clinging = 'burn' | 'drip' | 'frost' | 'stars' | 'shell' | 'roots' | 'rain' | 'aim' | 'rage'

export const auraLooks: Readonly<Record<AuraId, { readonly clings: Clinging; readonly school: School }>> = {
  'opening': { clings: 'aim', school: 'guard' },
  'steady-hand': { clings: 'aim', school: 'guard' },
  'kindled': { clings: 'aim', school: 'fire' },
  'overflow': { clings: 'aim', school: 'life' },
  'steadfast': { clings: 'shell', school: 'guard' },
  'dazed': { clings: 'stars', school: 'guard' },
  'venom-arrow': { clings: 'drip', school: 'venom' },
  'snared': { clings: 'roots', school: 'blunt' },
  'hawk-eye': { clings: 'aim', school: 'guard' },
  'smoulder': { clings: 'burn', school: 'fire' },
  'frost-bind': { clings: 'frost', school: 'frost' },
  'ley-ward': { clings: 'shell', school: 'ley' },
  'vine-grasp': { clings: 'roots', school: 'venom' },
  'dew-rain': { clings: 'rain', school: 'life' },
  'nettles': { clings: 'drip', school: 'venom' },
  'rend': { clings: 'drip', school: 'blade' },
  'shell-stance': { clings: 'shell', school: 'blunt' },
  'spores': { clings: 'drip', school: 'venom' },
  'chilled': { clings: 'frost', school: 'frost' },
  'scorched': { clings: 'burn', school: 'fire' },
  'stagger': { clings: 'stars', school: 'guard' },
  'frenzy': { clings: 'rage', school: 'fire' },
  'berserk': { clings: 'rage', school: 'fire' },
}

/** The school whose colours aura `id` shows. */
export const auraSchool = (id: AuraId) => auraLooks[id].school
