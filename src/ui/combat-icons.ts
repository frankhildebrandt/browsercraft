import type { AbilityIcon, AbilityId, AuraId } from '../game/combat/abilities'
import { abilityLook, schoolLooks } from '../render/combat/ability-looks'
import type { School } from '../render/combat/ability-looks'
import { auraSchool } from '../render/combat/aura-looks'

/** The pictures on the ability buttons, drawn as outlines on a 24-unit grid. */
const drawings: Readonly<Record<AbilityIcon, string>> = {
  sword: '<path d="M18.5 4 20 5.5 10.5 15 9 13.5Z"/><path d="M6.5 12.5l5 5M8 16l-3.5 3.5"/>',
  hammer: '<path d="M13 4l7 7-3 3-7-7z"/><path d="M11.5 9.5 4 17l3 3 7.5-7.5"/>',
  shield: '<path d="M12 3l7 3v6c0 4.5-3.5 7.5-7 9-3.5-1.5-7-4.5-7-9V6z"/><path d="M12 7v10"/>',
  horn: '<path d="M4 10c5 0 9-2 13-5v12c-4-3-8-4-13-4z"/><path d="M20 8.5v5M4 13v4h3v-3.5"/>',
  whirl: '<path d="M12 12a1.5 1.5 0 1 1 3 0 4 4 0 1 1-8 0 6.5 6.5 0 1 1 13 0"/><path d="M4 9a9 9 0 0 1 3-4.5"/>',
  guard: '<path d="M12 3l7 3v6c0 4.5-3.5 7.5-7 9-3.5-1.5-7-4.5-7-9V6z"/><path d="M8.8 12l2.3 2.3 4.4-4.8"/>',
  arrow: '<path d="M4 20 18 6M12 5h7v7M4 20l1-4M4 20l4-1"/>',
  mark: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/><circle cx="12" cy="12" r="1"/>',
  drop: '<path d="M12 3s-6 7.5-6 12a6 6 0 0 0 12 0c0-4.5-6-12-6-12z"/><path d="M9.5 15.5a2.6 2.6 0 0 0 2.3 2.4"/>',
  snare: '<path d="M4 20c3-6 4-10 8-10a3.6 3.6 0 1 1-3.6 3.6"/><path d="M15 4.5 12.5 8M19 7l-3.5 2.5M9.5 4l.8 3.6"/>',
  volley: '<path d="M7 4v12M4.5 13.5 7 16l2.5-2.5M12 6v14M9.5 17.5 12 20l2.5-2.5M17 4v12M14.5 13.5 17 16l2.5-2.5"/>',
  eye: '<path d="M2.5 12c3.5-5.5 15.5-5.5 19 0-3.5 5.5-15.5 5.5-19 0z"/><circle cx="12" cy="12" r="3"/>',
  spark: '<path d="M12 3l1.8 7.2L21 12l-7.2 1.8L12 21l-1.8-7.2L3 12l7.2-1.8z"/>',
  flame: '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2.5-6.5 1.5 1 2-1.5 2.5-4.5z"/><path d="M12 13.5c1 1.5 2 2 2 3.5a2 2 0 0 1-4 0c0-1 .8-1.7 2-3.5z"/>',
  frost: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
  bolt: '<path d="M13 2.5 6 13.5h5.5L10 21.5 18 10h-5.5z"/>',
  surge: '<circle cx="12" cy="12" r="2.2"/><path d="M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4.5a11 11 0 0 0 0 15M20 4.5a11 11 0 0 1 0 15"/>',
  ward: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 8l4 2.2v4.6L12 17l-4-2.2v-4.6z"/>',
  thorn: '<path d="M4 20c5-4 10-9 16-16"/><path d="M8.5 16.5 6 12.5M12 13l3.5 1.5M15 9.5 12.5 6"/>',
  spring: '<path d="M12 3s-4 5-4 8a4 4 0 0 0 8 0c0-3-4-8-4-8z"/><path d="M4 17.5c2-1.5 4-1.5 6 0s4 1.5 6 0 2-1 4 0M6 21c2-1.5 4-1.5 6 0s4 1.5 6 0"/>',
  vine: '<path d="M5 20c0-8 7-6 7-11a3 3 0 1 1 3 3"/><path d="M7 15.5l-3-1M10.5 12.5l1-3M5.5 18.5l3 .5"/>',
  rain: '<path d="M7 13a4 4 0 0 1 .8-7.9A5 5 0 0 1 17.5 7a3 3 0 0 1-.5 6z"/><path d="M8 16l-1 3.5M12 16l-1 3.5M16 16l-1 3.5"/>',
  swarm: '<circle cx="7" cy="8" r="1.6"/><circle cx="14" cy="6" r="1.6"/><circle cx="18" cy="11.5" r="1.6"/><circle cx="10.5" cy="13" r="1.6"/><circle cx="6" cy="17.5" r="1.6"/><circle cx="15.5" cy="17.5" r="1.6"/>',
  leaf: '<path d="M5 19C5 9 11 5 20 4c-1 9-5 15-15 15z"/><path d="M5 19l9-9"/>',
  charge: '<path d="M10 5l7 7-7 7"/><path d="M14.5 5l7 7-7 7" opacity=".6"/><path d="M2.5 8h5M2.5 12h9M2.5 16h5"/>',
  fist: '<path d="M7 11.5V8.5a1.5 1.5 0 0 1 3 0V7a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v1.5a1.5 1.5 0 0 1 3 0V15a5.5 5.5 0 0 1-5.5 5.5H11A5 5 0 0 1 6 15.5V13"/><path d="M10 8.5v3M13 8v3.5M16 9.5V12"/>',
}

/** The markup of the picture for `icon`, in the colour of the surrounding text. */
export function abilityIcon(icon: AbilityIcon) {
  return `<svg class="ability-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ` +
    `stroke-linejoin="round" aria-hidden="true">${drawings[icon]}</svg>`
}

const auraDrawings: Readonly<Record<AuraId, AbilityIcon>> = {
  'opening': 'hammer', 'steady-hand': 'mark', 'kindled': 'flame', 'overflow': 'spring', 'steadfast': 'guard', 'dazed': 'whirl',
  'venom-arrow': 'drop', 'snared': 'snare', 'hawk-eye': 'eye', 'smoulder': 'flame', 'frost-bind': 'frost', 'ley-ward': 'ward',
  'vine-grasp': 'vine', 'dew-rain': 'rain', 'nettles': 'swarm', 'rend': 'drop', 'shell-stance': 'shield', 'spores': 'swarm',
  'chilled': 'frost', 'scorched': 'flame', 'stagger': 'whirl', 'frenzy': 'surge', 'berserk': 'surge',
}
/** The markup of the picture for aura `id`. */
export const auraIcon = (id: AuraId) => abilityIcon(auraDrawings[id])

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`

/** Paint `node` in the colours of a school: its icon in the bright one, the ground behind it in the deep one. */
function tint(node: HTMLElement, school: School) {
  node.style.setProperty('--core', css(schoolLooks[school].core))
  node.style.setProperty('--glow', css(schoolLooks[school].glow))
}

/** Colour what stands for ability `id` like its effects in the world. */
export const tintAbility = (node: HTMLElement, id: AbilityId) => tint(node, abilityLook(id).school)
/** Colour what stands for aura `id` like its effects in the world. */
export const tintAura = (node: HTMLElement, id: AuraId) => tint(node, auraSchool(id))
