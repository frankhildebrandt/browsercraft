import { hashAt, seedHash } from '../noise'

/** Lunar regions are chosen only when a moon is discovered. */
export const moonBiomes = {
  kratermeer: 'Kratermeer',
  eisnadeln: 'Eisnadeln',
  glutgraeben: 'Glutgräben',
  prismenhain: 'Prismenhain',
  rostplateaus: 'Rostplateaus',
} as const

export type MoonBiome = keyof typeof moonBiomes
export const isMoonBiome = (id: unknown): id is MoonBiome => typeof id === 'string' && Object.hasOwn(moonBiomes, id)

const regions = Object.keys(moonBiomes) as MoonBiome[]
const roots = ['Al', 'Bel', 'Cal', 'Der', 'El', 'Far', 'Gal', 'Hel', 'Is', 'Jun', 'Kyr', 'Lum', 'Mer', 'Ner', 'Or', 'Per', 'Sel', 'Tal', 'Ves', 'Zir']
const endings = ['ara', 'ion', 'ith', 'ea', 'os', 'una', 'alis', 'en', 'ys', 'on', 'ora', 'iel', 'ios', 'iris', 'elis', 'ia']

export function moonIdentity(seed: string) {
  const hash = seedHash(seed)
  const pick = <T>(list: T[], axis: number) => list[Math.floor(hashAt(0, axis, 0, hash) * list.length)]
  return { name: pick(roots, 1) + pick(endings, 2), biome: pick(regions, 3) }
}
