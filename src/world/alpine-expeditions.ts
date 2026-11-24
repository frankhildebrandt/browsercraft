import { architectureDirections } from '../blocks/geometry'
import { surveyAlpineSummits } from './alpine-summits'
import type { Vec3 } from './grid'
import { hashAt } from './noise'
import gipfelmal from './prefabs/island/definitions/mountain/gipfelmal'
import { IslandPrefab } from './prefabs/island/island-prefab'
import { prefabPalette } from './prefabs/island/palette'
import { summitName } from './summit-name'
import type { Terrain } from './terrain'
import type { TrailNetwork } from './trail-network'

interface SummitStop { readonly at: Vec3; readonly name: string; readonly path: readonly Vec3[] }

/** Mark actual peaks that have an approach, then traverse neighbouring crests where the relief allows it. */
export function planAlpineExpeditions(terrain: Terrain, seed: number, network: TrailNetwork,
  old: readonly SummitStop[], blocked: (x: number, z: number) => boolean, register: (prefab: IslandPrefab) => void) {
  const stops = [...old]
  const names = new Set(old.map(stop => stop.name))
  const density = terrain.discoveryDensity
  const limit = density === 'reich' ? 8 : density === 'normal' ? 6 : 4
  for (const peak of surveyAlpineSummits(terrain)) {
    if (stops.length >= limit) break
    const [x, y, z] = peak
    if (stops.some(({ at: [px, py, pz] }) => py >= y - 3 && Math.hypot(x - px, z - pz) < 29) || blocked(x, z)) continue
    const style = Math.floor(hashAt(x, y + 4303, z, seed) * 24)
    const marker = new IslandPrefab(gipfelmal, peak, seed, prefabPalette('alpen', gipfelmal, style),
      (x, z) => terrain.surface(x, z))
    const open = (x: number, z: number) => x < marker.minX || x > marker.maxX || z < marker.minZ || z > marker.maxZ
    const landings = architectureDirections.flatMap(([dx, dz]) => [1, 2, 3].flatMap(distance => {
      const px = x + dx * distance, pz = z + dz * distance, ground = terrain.surface(px, pz)
      return open(px, pz) && !blocked(px, pz) && ground >= y - 7 && ground <= y ? [[px, ground, pz] as Vec3] : []
    })).sort((a, b) => b[1] - a[1]).slice(0, 3)
    const name = summitName(peak, seed, names)
    const complete = landings.slice(0, 2).map(landing => () => network.connectSummit(name, landing, open))
    const local = landings.slice(0, 2).map(landing => () =>
      network.connectSummit(name, landing, open, mountainTrailheads(peak, terrain, blocked)))
    for (const connect of [...complete, ...local]) {
      const route = connect()
      if (!route) continue
      marker.describe('Gipfelname', name)
      marker.describe('Höhe', `${y} m`)
      marker.describe('Zugang', route.cells.some(cell => cell.ladder) ? 'Ausgeschilderter Klettersteig'
        : route.cells.some(cell => cell.work === 'tunnel') ? 'Bergpfad mit Felstunnel' : 'Ausgeschilderter Bergpfad')
      marker.describe(route.local ? 'Ab Einstieg' : 'Vom Bootssteg', `${route.path.length - 1} m`)
      register(marker)
      stops.push({ at: peak, name, path: route.path })
      names.add(name)
      break
    }
  }
  network.connectSummitRidges(stops)
}

function mountainTrailheads([x, y, z]: Vec3, terrain: Terrain, blocked: (x: number, z: number) => boolean) {
  const candidates: Vec3[] = []
  for (const radius of [28, 46, 68]) for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8
    const px = x + Math.round(radius * Math.cos(angle)), pz = z + Math.round(radius * Math.sin(angle))
    if (blocked(px, pz)) continue
    const floor = terrain.surface(px, pz)
    if (floor >= y - 120 && floor <= y - 10 && floor > terrain.waterlineAt(px, pz)) {
      candidates.push([px, floor, pz])
    }
  }
  return candidates.sort((a, b) => Math.abs(y - a[1] - 42) - Math.abs(y - b[1] - 42)).slice(0, 5)
}
