import { smoothRelief } from 'slop3.js/terrain/relief'
import { hashAt } from './noise'

interface Range {
  name: string
  height: number
  width: number
  horns: number
  grass: number
  snow: number | null
}

export const alpineRanges = {
  saentis: { name: 'Kalkschichtkämme', height: .91, width: 1.1, horns: .16, grass: .27, snow: .68 },
  eiger: { name: 'Nordwand', height: 1.12, width: 1, horns: .41, grass: .13, snow: .68 },
  montblanc: { name: 'Gletschermassiv', height: 1.17, width: 1.42, horns: .27, grass: .12, snow: .46 },
  matterhorn: { name: 'Felshörner', height: 1.1, width: .82, horns: .85, grass: .16, snow: .61 },
  dreizinnen: { name: 'Kalktürme', height: .94, width: .9, horns: 0, grass: .22, snow: .92 },
  seiseralm: { name: 'Hochalmen', height: .66, width: 1.38, horns: .13, grass: .84, snow: null },
  jura: { name: 'Jurakämme', height: .56, width: 1.25, horns: 0, grass: .69, snow: null },
  graubuenden: { name: 'Bündner Hochtäler', height: .99, width: 1.18, horns: .51, grass: .38, snow: .72 },
} as const satisfies Record<string, Range>
export type AlpineRange = keyof typeof alpineRanges
export const alpineRangeIds = Object.keys(alpineRanges) as AlpineRange[]

export function alpineRange(seed: string, hash: number): AlpineRange {
  const normalized = seed.toLowerCase().replaceAll('ä', 'ae').replaceAll('ü', 'ue')
  const hint = normalized.match(/^alpen:(saentis|eiger|mont[ -]?blanc|matterhorn|drei[ -]?zinnen|seiser[ -]?alm|jura|graubuenden|engadin|bernina)(?=$|[\s:/_-])/)?.[1]
  if (hint) {
    if (hint === 'engadin' || hint === 'bernina') return 'graubuenden'
    return hint.replace(/[ -]/g, '') as AlpineRange
  }
  return alpineRangeIds[Math.floor(hashAt(0, 3201, 0, hash) * alpineRangeIds.length)]
}

/** Model contrasting summit profiles over the same connected terrain spine. */
export function alpinePeakShape(range: AlpineRange | undefined, radial: number, outward: boolean, slope: number) {
  const unit = Math.max(0, 1 - radial)
  if (range === 'montblanc') return Math.max(0, 1 - radial ** 1.69)
  if (range === 'dreizinnen') return .66 * (1 - smoothRelief(.21, .49, radial)) + .34 * unit
  if (range === 'jura') return .55 * (1 - smoothRelief(.23, .64, radial)) + .45 * unit
  if (range === 'seiseralm') return unit ** 1.5
  if (range === 'saentis') return unit ** (outward ? .89 : 1.27)
  if (range === 'eiger') return unit ** (outward ? .66 : 1.24)
  return unit ** slope
}
