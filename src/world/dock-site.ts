import { hashAt } from './noise'
import { WATERLINE } from './ocean'

export interface DockSite { readonly x: number; readonly shore: number }
type Surface = (x: number, z: number) => number

function coastalShore(x: number, boundary: number, surface: Surface, nearLand: (x: number, z: number) => boolean) {
  const dry = (z: number) => nearLand(x, z) &&
    Math.max(surface(x - 1, z), surface(x, z), surface(x + 1, z)) > WATERLINE
  let z = boundary
  while (z > 20 && !dry(z)) z -= 6
  if (z <= 20) return
  for (let next = Math.min(boundary, z + 5); next > z; next--) if (dry(next)) return next
  return z
}

/** Favor a walkable entrance and a low horizon in the berth's inland view. */
export function chooseDockSite(seed: number, width: number, boundary: number, surface: Surface, nearLand: (x: number, z: number) => boolean) {
  const score = (x: number, shore: number) => {
    const floor = (distance: number, lateral = 0) => surface(x + lateral, shore - distance)
    const foothold = floor(2)
    if (foothold <= WATERLINE || foothold > WATERLINE + 8 || floor(14) <= WATERLINE) return Infinity
    let entrance = 0, skyline = 0, shoulders = 0, gaps = 0
    let previous = foothold
    for (let inland = 3; inland <= 14; inland++) {
      const y = floor(inland)
      if (y <= WATERLINE) return Infinity
      entrance += Math.max(0, y - previous - 1) ** 2
      previous = y
    }
    for (const inland of [18, 28, 42, 60, 88, 120]) {
      const highest = Math.max(floor(inland, -4), floor(inland), floor(inland, 4))
      if (inland <= 42 && highest <= WATERLINE) gaps++
      skyline = Math.max(skyline, (highest - WATERLINE - 5) / (inland + 10))
      const span = Math.round((inland + 24) * .44)
      const sides = Math.max(floor(inland, -span), floor(inland, span),
        floor(inland, -Math.round(span / 2)), floor(inland, Math.round(span / 2)))
      shoulders = Math.max(shoulders, (sides - WATERLINE - 5) / (inland + 24))
    }
    if (gaps >= 2) return Infinity
    return skyline * 63 + shoulders * 45 + entrance * 1.7 + gaps * 14 + Math.max(0, foothold - WATERLINE - 3) * 3
  }

  const choices = [0]
  for (let i = -7; i <= 7; i++) {
    if (i) choices.push(Math.round(width * ((i + .42 * hashAt(i, 7811, 0, seed)) * .048)))
  }
  let best: DockSite | undefined
  let bestScore = Infinity
  for (const x of choices) {
    const shore = coastalShore(x, boundary, surface, nearLand)
    if (shore === undefined) continue
    const rating = score(x, shore) + hashAt(x, 7812, shore, seed) * 4
    if (rating < bestScore) {
      best = { x, shore }
      bestScore = rating
    }
  }
  return best
}
