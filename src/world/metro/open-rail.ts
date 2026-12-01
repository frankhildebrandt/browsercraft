import type { Terrain } from '../terrain'
import { METRO_RUNNING_GRADE_GENERATOR_VERSION } from '../grid'
import { transferAreas } from './interchange'
import type { MetroCrossing, MetroLine, MetroRailProfile, MetroStop, RailPoint } from './network'
import { stationFootprint } from './network'
import { railMode } from './open-rail-mode'
import { rampEnvelope } from './rail-grade-envelope'
import { surveyTrack, type SurveyPoint, type TrackSurvey } from './rail-survey'
import { alignRunningGrade, terrainGuide } from './running-grade'
import { planTunnelRail } from './tunnel-rail'

const deckHeight = 9

function box(a: RailPoint, b: RailPoint, margin: number): MetroCrossing {
  return [Math.min(a[0], b[0]) - margin, Math.min(a[1], b[1]) - margin,
    Math.max(a[0], b[0]) + margin, Math.max(a[1], b[1]) + margin]
}

function gradeCircuit(samples: SurveyPoint[]) {
  const grades = rampEnvelope(samples, samples.map(p => p.height), 'ceiling')
  samples.forEach((point, i) => { point.height = grades[i] })
}

function desiredHeights(circuit: SurveyPoint[], share: number, steady: boolean) {
  const targets = circuit.map(point => point.ground + (point.district <= share ? deckHeight : -12))
  if (!steady) return circuit.map((point, i) => point.coastalHeight ?? targets[i])
  const anchors = circuit.map(point => point.fixed ?? (point.seabed === undefined ? undefined : point.coastalHeight))
  return alignRunningGrade(circuit, anchors, terrainGuide(circuit, targets))
}

function design({ circuit, sections }: TrackSurvey, share: number, steady: boolean): MetroRailProfile[] {
  const desired = desiredHeights(circuit, share, steady)
  for (const [i, point] of circuit.entries()) {
    point.tunnel = point.enclosed
    point.height = point.fixed ?? Math.max(point.base, Math.min(desired[i], point.ceiling ?? Infinity))
  }
  gradeCircuit(circuit)
  // If a viaduct cannot clear a path, lower both approaches to carry the path over the railway.
  let lowered = false
  for (const point of circuit) {
    if (point.fixed !== undefined || point.path === undefined || Math.max(point.height, point.minimum) >= point.path + 6) continue
    point.height = Math.max(point.base, Math.min(point.height, point.path - 10))
    point.tunnel = true
    lowered = true
  }
  if (lowered) gradeCircuit(circuit)
  return sections.map(({ from, to, length, samples }) => {
    const heights = samples.map(point => Math.round(Math.max(point.height, point.minimum) * 100) / 100)
    const daylight: [number, number][] = []
    for (let u = 0; u <= length; u++) {
      const pos = u * (samples.length - 1) / length
      const i = Math.min(samples.length - 2, Math.floor(pos)), t = pos - i
      const a = samples[i], b = samples[i + 1]
      if (a.tunnel || b.tunnel || heights[i] * (1 - t) + heights[i + 1] * t < a.sky * (1 - t) + b.sky * t) continue
      const last = daylight.at(-1)
      if (last && last[1] === u - 1) last[1] = u
      else daylight.push([u, u])
    }
    return { from, to, heights, daylight }
  })
}

const openLength = (profile: MetroRailProfile[]) => profile.reduce((sum, section) =>
  sum + section.daylight.reduce((meters, [a, b]) => meters + b - a, 0), 0)

/** Fit both tracks between stations and balance the distance spent above and below ground across the network. */
export function planOpenRail(terrain: Terrain, lines: MetroLine[], stops: MetroStop[], seed: number) {
  const steady = terrain.version >= METRO_RUNNING_GRADE_GENERATOR_VERSION
  const protectedAreas: MetroCrossing[] = terrain.surfacePrefabs.map(p => [p.minX - 4, p.minZ - 4, p.maxX + 4, p.maxZ + 4])
  protectedAreas.push(...transferAreas(stops))
  const routes = lines.map(line => [line.track, ...(line.reverse ? [line.reverse.track] : [])])
  const mixed: { line: MetroLine; surveys: TrackSurvey[] }[] = []
  let length = 0, fixedOpen = 0
  for (const line of lines) {
    const paths = routes[line.id], mode = railMode(seed, line.id)
    for (const path of paths) for (let i = 1; i < path.length; i++) {
      length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])
    }
    if (mode === 'underground' && (!steady || !line.mountain?.length)) continue
    const locked = [...protectedAreas]
    // Later lines pass under earlier ones. Preserve the separation through ramps and station throats.
    for (const paths of routes.slice(0, line.id)) for (const path of paths) {
      for (let i = 1; i < path.length; i++) locked.push(box(path[i - 1], path[i], 12))
    }
    const stations = stops.filter(stop => stop.line === line.id).map(stop => ({ area: stationFootprint(stop), stop }))
    if (mode === 'underground') {
      line.profile = planTunnelRail(terrain, line, locked, stations, seed)
      continue
    }
    const surveys = paths.map(track => surveyTrack(terrain, line, track, locked, stations, mode === 'overground', seed))
    if (mode === 'overground') {
      line.profile = surveys.flatMap(survey => design(survey, 1, steady))
      fixedOpen += openLength(line.profile)
    } else mixed.push({ line, surveys })
  }
  if (!mixed.length) return
  const designDistricts = (fraction: number) => mixed.map(({ surveys }) => surveys.flatMap(survey => design(survey, fraction, steady)))
  const share = (profiles: MetroRailProfile[][]) =>
    (fixedOpen + profiles.reduce((sum, profile) => sum + openLength(profile), 0)) / length
  const imbalance = (daylight: number) => Math.max(0, .30 - daylight, daylight - .75)
  let profiles = designDistricts(.72)
  const daylight = share(profiles)
  if (imbalance(daylight) > 0) {
    const alternative = designDistricts(daylight < .30 ? 1 : .45)
    if (imbalance(share(alternative)) < imbalance(daylight)) profiles = alternative
  }
  mixed.forEach(({ line }, i) => { line.profile = profiles[i] })
}
