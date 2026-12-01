import { hashAt } from '../noise'

/** Give each island a repeatable mix of tunnel, daylight and mixed services. */
export function railMode(seed: number, line: number) {
  const variant = (Math.floor(hashAt(0, 386, 0, seed) * 8) + line * 3) % 8
  if (variant === 0) return 'underground'
  if (variant === 4 || variant === 5) return 'overground'
  return 'mixed'
}
