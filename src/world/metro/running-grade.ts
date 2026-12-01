import { rampEnvelope } from './rail-grade-envelope'

interface Point { x: number; z: number }
const preferredRun = 24
const surveyRadius = 160
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

/** Average the terrain along the railway so a single hill or hollow does not set the track elevation. */
export function terrainGuide(points: readonly Point[], targets: readonly number[]) {
  const halfCircuit = Math.floor((points.length - 1) / 2)
  const average = points.map((point, i) => {
    let sum = targets[i], weight = 1
    for (const dir of [-1, 1]) {
      let distance = 0, previous = point, j = i
      for (let step = 1; step <= halfCircuit; step++) {
        j = (j + dir + points.length) % points.length
        distance += gap(previous, points[j])
        if (distance >= surveyRadius) break
        const influence = 1 - distance / surveyRadius
        sum += influence * targets[j]
        weight += influence
        previous = points[j]
      }
    }
    return sum / weight
  })
  return rampEnvelope(points, average, 'ceiling', preferredRun)
}

/** Join successive fixed levels along the closed track, spreading any unavoidable climb over the entire run. */
export function alignRunningGrade(points: readonly Point[], anchors: readonly (number | undefined)[], guide?: readonly number[]) {
  const heights = [...(guide ?? [])]
  const fixed = anchors.flatMap((height, i) => height === undefined ? [] : [i])
  if (!fixed.length) return heights
  const count = points.length
  const distances = [0]
  for (let i = 1; i <= count; i++) distances.push(distances[i - 1] + gap(points[i - 1], points[i % count]))
  const along = (i: number) => i < count ? distances[i] : distances[count] + distances[i - count]
  for (const [k, start] of fixed.entries()) {
    const end = fixed[k + 1] ?? fixed[0] + count
    const from = anchors[start]!, to = anchors[end % count]!
    const length = along(end) - along(start)
    const slope = Math.max(1 / preferredRun, Math.abs(to - from) / length)
    heights[start] = from
    for (let j = start + 1; j < end; j++) {
      const i = j % count, distance = along(j) - along(start), remaining = length - distance
      const lower = Math.max(from - slope * distance, to - slope * remaining)
      const upper = Math.min(from + slope * distance, to + slope * remaining)
      heights[i] = guide ? Math.max(lower, Math.min(upper, guide[i])) : from + (to - from) * distance / length
    }
  }
  return heights
}
