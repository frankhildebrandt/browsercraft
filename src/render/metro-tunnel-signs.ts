import type { Vec3 } from '../world/grid'
import { railHeight } from '../world/metro/grades'
import type { MetroNetwork } from '../world/metro/network'

export interface MetroSignSpec {
  position: Vec3
  line: number
  title: string
  subtitle: string
  yaw: number
  ceiling?: number
}

/** Place wayfinding on the tunnel wall between station halls, in track travel order. */
export function tunnelSigns({ lines, stops }: MetroNetwork): MetroSignSpec[] {
  const signs: MetroSignSpec[] = []
  for (const line of lines) {
    if (!stops.some(stop => stop.line === line.id && stop.wide)) continue
    for (const { track, stops: visits } of line.reverse ? [line, line.reverse] : [line]) {
      const lengths = [0]
      for (let i = 1; i < track.length; i++) lengths.push(lengths[i - 1] +
        Math.abs(track[i][0] - track[i - 1][0]) + Math.abs(track[i][1] - track[i - 1][1]))
      let visit = 0, nextSign = 25
      for (let i = 1; i < track.length; i++) {
        const [x, z] = track[i - 1], [tx, tz] = track[i]
        while (visit + 1 < visits.length && visits[visit + 1].point < i) {
          visit++
          nextSign = lengths[visits[visit].point] + 25
        }
        const last = visits[visit], next = visits[visit + 1] ?? visits[0]
        if (last.id === next.id) continue
        const arrival = visit + 1 < visits.length ? lengths[next.point] : lengths.at(-1)!
        const [dx, dz] = [Math.sign(tx - x), Math.sign(tz - z)]
        const width = (line.style === 2 ? 4 : 3) + .49
        const yaw = dx > 0 ? 0 : dx < 0 ? Math.PI : dz > 0 ? Math.PI / 2 : -Math.PI / 2
        let start = Math.max(lengths[i - 1] + 3, nextSign)
        const end = Math.min(lengths[i] - 3, arrival - 23)
        for (; start <= end; start += 106) {
          const along = start - lengths[i - 1]
          const [px, pz] = [x + along * dx, z + along * dz]
          if (line.surface) {
            const { area: [left, top, right, bottom] } = line.surface
            if (px >= left && px <= right && pz >= top && pz <= bottom) continue
          }
          signs.push({ line: line.id, title: `${dx ? '→' : '←'} ${stops[next.id].name}`,
            subtitle: `Seit ${stops[last.id].name} · Noch ${Math.round(arrival - start)} m`, yaw,
            position: [px + .5 - dz * width, Math.round(railHeight(line, px, pz)) + 2.65, pz + .5 - dx * width] })
          nextSign = start + 106
        }
      }
    }
  }
  return signs
}
