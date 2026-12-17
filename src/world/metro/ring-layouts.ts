import { REGIONAL_METRO_HEIGHT, type MetroStop, type RailPoint } from './network'

interface RingLayout {
  corners: RailPoint[]
  interchange: MetroStop
  parallel?: RailPoint
}

function rectangle(west: number, north: number, east: number, south: number): RailPoint[] {
  return [[west, north], [east, north], [east, south], [west, south]]
}

/** Try a shared straight edge before the conventional crossing with the east-west line. */
export function* ringLayouts(eastWest: readonly MetroStop[], center: RailPoint, bounds: number[][],
  tracksApart: number, spacing: number, allowParallel: boolean, alternatives = false): Generator<RingLayout> {
  const [rx, rz] = bounds.map(([min, max]) => (max - min) * .29)
  const [cx, cz] = center
  if (allowParallel) {
    const regular = eastWest.filter(stop => !stop.transfer && stop.rail[1] === REGIONAL_METRO_HEIGHT)
      .sort((a, b) => Math.abs(a.rail[0] - cx) - Math.abs(b.rail[0] - cx))
    for (const stop of regular) {
      const px = Math.floor(stop.rail[0]), pz = Math.floor(stop.rail[2]) + stop.side * (tracksApart + 10)
      const west = Math.round(Math.max(bounds[0][0], Math.min(cx - rx, px - spacing)))
      const east = Math.round(Math.min(bounds[0][1], Math.max(cx + rx, px + spacing)))
      const end = Math.round(pz + (bounds[1][stop.side === 1 ? 1 : 0] - pz) * .74)
      if (Math.abs(end - pz) < spacing || Math.min(px - west, east - px) < 70) continue
      yield { corners: rectangle(west, Math.min(end, pz), east, Math.max(end, pz)), interchange: stop, parallel: [px, pz] }
    }
  }
  const rims = eastWest.filter(stop => Math.abs(stop.rail[0] - cx) > rx * .72)
    .sort((a, b) => Math.abs(Math.abs(a.rail[0] - cx) - rx) - Math.abs(Math.abs(b.rail[0] - cx) - rx))
  for (const scale of alternatives ? [1, .8, .6] : [1]) for (const rim of rims) {
    const west = rim.rail[0] < cx ? Math.floor(rim.rail[0]) : Math.round(cx - rx * scale)
    const east = rim.rail[0] > cx ? Math.floor(rim.rail[0]) : Math.round(cx + rx * scale)
    yield { corners: rectangle(west, Math.round(cz - rz * scale), east, Math.round(cz + rz * scale)), interchange: rim }
    if (!alternatives) return
  }
}
