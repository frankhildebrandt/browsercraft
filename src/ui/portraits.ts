import { mobRanks, species } from '../game/combat/bestiary'
import type { MobKind, MobLook, MobSpecies, MobTrait } from '../game/combat/bestiary'
import { classInfo } from '../game/combat/classes'
import type { ClassId } from '../game/combat/classes'
import type { AbilityIcon } from '../game/combat/abilities'
import { abilityIcon } from './combat-icons'

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`

/** The colours of a look and its body parts, ready for a drawing. */
interface Palette {
  readonly coat: string
  readonly marking: string
  readonly trim: string
  readonly hard: string
  readonly eye: string
  has(trait: MobTrait): boolean
}

const palette = ({ coat, marking, trim, hard, eye, traits }: MobLook): Palette => ({
  coat: css(coat), marking: css(marking), trim: css(trim), hard: css(hard), eye: css(eye), has: trait => traits?.includes(trait) ?? false,
})

/** Draw `half` as it is and mirrored, so a face only needs its left side. */
const mirrored = (half: string) => `${half}<g transform="matrix(-1 0 0 1 48 0)">${half}</g>`
const glare = (color: string, x: number, y: number) => `<path d="M${x} ${y}l6.2 2.6-1 3.2-4.6-1.2z" fill="${color}"/><path d="M${x - 1} ${y - 1.4}l7.6 3" stroke="#0009" stroke-width="1.6"/>`
const horns = (color: string) => mirrored(`<path d="M15 15C9 14 6 9 7 3c3 4 7 6 12 7z" fill="${color}"/>`)
const crown = (color: string) => `<path d="M14 12l1-8 5 5 4-7 4 7 5-5 1 8z" fill="${color}" stroke="#0006" stroke-width=".8"/>`

function beastFace({ coat, marking, trim, hard, eye, has }: Palette) {
  const pointed = has('tusks') || has('brush')
  return (has('mane') ? `<path d="M24 3l5 5 7-2 1 7 7 3-3 7 4 6-6 4 0 8-8-1-7 6-7-6-8 1 0-8-6-4 4-6-3-7 7-3 1-7 7 2z" fill="${trim}"/>` : '') +
    (has('antlers') ? mirrored(`<path d="M17 15C12 13 8 9 8 1M9 8L3 6M12 12L4 13" fill="none" stroke="${hard}" stroke-width="2.4" stroke-linecap="round"/>`) : '') +
    mirrored(pointed ? `<path d="M10 21L9 5l10 8z" fill="${coat}"/><path d="M11.5 16l-.6-7 4.6 4z" fill="${trim}"/>`
      : `<circle cx="13" cy="14" r="5" fill="${coat}"/><circle cx="13" cy="14" r="2.5" fill="${trim}"/>`) +
    `<path d="M24 11c9 0 14 5 14 12 0 5-3 8-6 11-2 5-4 8-8 8s-6-3-8-8c-3-3-6-6-6-11 0-7 5-12 14-12z" fill="${coat}"/>` +
    `<path d="M24 25c5 0 7 4 7 8s-3 8-7 8-7-4-7-8 2-8 7-8z" fill="${marking}"/>` +
    `<path d="M20.5 27h7l-3.5 4.5z" fill="${trim}"/><path d="M24 31v4M19.5 37c2-2 7-2 9 0" stroke="${trim}" stroke-width="1.3" fill="none"/>` +
    mirrored(glare(eye, 13, 20)) +
    (has('tusks') ? mirrored(`<path d="M17 38c-5 0-7-4-6-9 2 3 5 4 8 5z" fill="${hard}" stroke="#0005" stroke-width=".7"/>`) : '')
}

function bruteFace({ coat, marking, trim, hard, eye, has }: Palette) {
  return (has('horns') ? horns(hard) : '') + (has('crown') ? crown(hard) : '') +
    (has('boulders') ? mirrored(`<path d="M4 46l2-11 8-4 6 6-2 9z" fill="${marking}" stroke="#0004"/>`) : '') +
    `<path d="M24 9c10 0 14 5 14 13l-1 12c-1 6-6 9-13 9s-12-3-13-9l-1-12C10 14 14 9 24 9z" fill="${coat}"/>` +
    `<path d="M12 33c4 5 20 5 24 0-1 7-6 10-12 10s-11-3-12-10z" fill="${marking}" opacity=".75"/>` +
    (has('brush') ? `<path d="M11 18c2-8 24-8 26 0-3-2-4 1-6-1-2 2-4-1-7 1-3-2-5 1-7-1-2 2-3-1-6 1z" fill="${trim}"/>` : `<path d="M11 17l26 0-2 5H13z" fill="${trim}"/>`) +
    mirrored(glare(eye, 14, 22)) + `<path d="M21 29h6l-1 3h-4z" fill="#0005"/><path d="M16 36h16" stroke="#0009" stroke-width="1.6"/>` +
    mirrored(`<path d="M17 36.5l1.5-5 2 5z" fill="${hard}"/>`)
}

function crawlerFace({ coat, marking, trim, hard, eye, has }: Palette) {
  return (has('crown') ? crown(hard) : '') +
    (has('spines') ? `<path d="M9 24l-3-9 7 4 1-9 6 6 4-10 4 10 6-6 1 9 7-4-3 9z" fill="${hard}"/>` : '') +
    (has('pincers') ? mirrored(`<path d="M8 38C1 35 0 25 5 19c0 5 2 7 5 8 0-4 1-6 3-8 3 7 1 15-5 19z" fill="${coat}" stroke="${trim}"/>`) : '') +
    `<path d="M8 31c0-10 7-16 16-16s16 6 16 16c0 6-7 9-16 9S8 37 8 31z" fill="${coat}" stroke="${trim}" stroke-width="1.5"/>` +
    mirrored(`<path d="M12 27c1-5 4-8 9-9-1 4-4 7-9 9z" fill="${marking}"/>`) +
    mirrored(`<path d="M18 32v-5" stroke="${trim}" stroke-width="2.5"/><circle cx="18" cy="26" r="3.4" fill="${hard}"/><circle cx="18.6" cy="26.3" r="1.8" fill="${eye}"/>`) +
    `<path d="M17 35c4 3 10 3 14 0" stroke="${trim}" stroke-width="1.8" fill="none"/>`
}

function blobFace({ coat, marking, trim, hard, eye, has }: Palette, glowing: boolean) {
  return (glowing ? `<path d="M24 1c3 6 10 8 13 15 5 11 0 28-13 28S6 27 11 16C14 11 17 12 18 8c2 2 3 1 6-7z" fill="${trim}"/>` : '') +
    (has('crown') ? crown(hard) : '') +
    `<path d="M24 10c8 3 14 11 14 19 0 9-6 13-14 13s-14-4-14-13c0-8 6-16 14-19z" fill="${coat}"/>` +
    (has('core') ? `<circle cx="24" cy="29" r="9" fill="${marking}" opacity=".6"/>` : '') +
    (has('brush') ? `<path d="M12 22c1-6 6-10 12-13 6 3 11 7 12 13-3-2-4 1-6-1-2 2-4-1-6 1-2-2-4 1-6-1-2 2-3-1-6 1z" fill="${trim}"/>` : `<path d="M16 21c1-3 3-5 6-6" stroke="#fff9" stroke-width="2" fill="none" stroke-linecap="round"/>`) +
    mirrored(`<ellipse cx="18.5" cy="28" rx="2.4" ry="3.4" fill="${eye}"/>`) + `<path d="M20 35c2 2 6 2 8 0" stroke="${eye}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
}

/** The face of a mob for its frame, drawn in the colours and with the horns, tusks and shells of its model. */
export function mobPortrait(kind: MobKind) {
  const { family, look }: MobSpecies = species(kind), colors = palette(look)
  const face = family === 'beast' ? beastFace(colors) : family === 'brute' ? bruteFace(colors) : family === 'crawler' ? crawlerFace(colors)
    : blobFace(colors, look.skin === 'ember')
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" fill="${css(look.trim)}" opacity=".35"/>${face}</svg>`
}

/** The rank of a mob as the edge of its portrait shows it. */
export const portraitRank = (kind: MobKind) => mobRanks[species(kind).rank].name.toLowerCase()

const crests: Readonly<Record<ClassId, AbilityIcon>> = { wanderer: 'fist', guardian: 'guard', tracker: 'arrow', weaver: 'spark', keeper: 'leaf' }

/** The crest of a class for the frame of a character, on a ground in the colour of the class. */
export function classCrest(id: ClassId) {
  return `<span class="crest-ground" style="--class:${classInfo(id).color}">${abilityIcon(crests[id])}</span>`
}
