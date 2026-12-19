import { SIZE, chunkOf, type Vec3 } from '../../grid'
import { hashAt, seedHash } from '../../noise'
import { IndexedIslandPrefab } from '../../prefabs/indexed-island-prefab'
import type { IslandPrefab } from '../../prefabs/island/island-prefab'
import type { PrefabPalette, TerrainHeight } from '../../prefabs/island/prefab-builder'
import type { LunarPrefab } from './lunar-prefab'
import { apart, footprint, laidOut, levelled, type Footprint, type GradedPad } from './pads'
import { UNREACHABLE, bearings, type Seat } from './siting'
import { LunarSurvey } from './survey'

/** The levelled approach round the rocket station, which every site leaves free. */
const STATION_CLEARING = 44
/** The mountain rim along the edge of a moon. */
const RIM = 30
const CANDIDATES = 900
const GAP = 4
/** An anchor closer than this to the ground of another find costs one per block, so that each find stays a discovery. */
const SOLITUDE = 40
/** Landmarks stand at most this far from the station, and each lookout that cannot see them counts against a place. */
const LANDMARK_DISTANCE = 150
const HIDDEN = 12
/** Share of a landmark's height that should show above the hills. */
const VISIBLE = .7

interface Candidate extends Seat { readonly x: number; readonly z: number; readonly facing: number }

/** The quarter turn that points the front of a site towards the rocket station, where its visitors come from. */
function facingStation(x: number, z: number) {
  return bearings.findIndex(([dx, dz]) => Math.abs(x) > Math.abs(z) ? dx === -Math.sign(x) : dz === -Math.sign(z))
}

/** Plan all finds of a moon from its natural relief and grade the ground they need. */
export class LunarSites {
  readonly features: readonly IslandPrefab[]
  private readonly pads: GradedPad[] = []
  private readonly claims: Footprint[] = []
  private surveyed?: LunarSurvey

  constructor(private readonly natural: TerrainHeight, private readonly half: number, private readonly seed: number,
    private readonly palette: PrefabPalette, prefabs: readonly LunarPrefab[]) {
    this.features = prefabs.flatMap(prefab => this.settle(prefab))
  }

  /** A moon without finds never needs its survey. */
  private get survey() { return this.surveyed ??= new LunarSurvey(this.natural, this.half) }

  /** The ground after grading, given its natural height. */
  surface(x: number, z: number, natural: number) { return levelled(this.pads, x, z, natural) }

  at(cx: number, cz: number) {
    const minX = cx * SIZE, minZ = cz * SIZE
    return this.features.filter(site => site.maxX >= minX && site.minX < minX + SIZE && site.maxZ >= minZ && site.minZ < minZ + SIZE)
  }

  featureAt(position: Vec3) {
    return this.at(chunkOf(position[0]), chunkOf(position[2])).find(site => site.contains(position))
  }

  /** Build the copies of a design on the best free ground; a repeated look is accepted only as the last choice. */
  private settle(prefab: LunarPrefab) {
    const { copies = 1, distinct } = prefab, settled: IslandPrefab[] = []
    for (let copy = 0; copy < copies; copy++) {
      const candidates = this.candidates(prefab, copy)
      const fresh = (site: IslandPrefab) => !distinct ||
        settled.every(other => other.configuration.get(distinct) !== site.configuration.get(distinct))
      const site = this.first(prefab, candidates, fresh) ?? this.first(prefab, candidates, () => true)
      if (site) settled.push(site)
    }
    return settled
  }

  /** Landmarks stay within sight of the station; the other finds spread over the whole moon. */
  private candidates({ design, siting, turn = 0 }: LunarPrefab, copy: number) {
    const { survey } = this, seed = this.seed ^ seedHash(design.id)
    const distance = design.landmark ? LANDMARK_DISTANCE : Infinity, reach = Math.min(this.half - RIM, distance)
    const found: Candidate[] = []
    for (let attempt = 0; attempt < CANDIDATES; attempt++) {
      const roll = (tag: number) => hashAt(attempt, tag, copy, seed)
      const x = Math.round((roll(1) * 2 - 1) * reach), z = Math.round((roll(2) * 2 - 1) * reach)
      const away = Math.hypot(x, z)
      if (away < STATION_CLEARING || away > distance) continue
      const seat = siting((dx, dz) => survey.height(x + dx, z + dz))
      if (!seat) continue
      const detour = survey.reachable(x, z) ? 0 : UNREACHABLE
      const crowding = Math.max(0, SOLITUDE - Math.min(...this.claims.map(claim => apart(claim, x, z))))
      const unseen = design.landmark ? survey.hiddenFrom(x, seat.y + design.profile.height * VISIBLE, z) * HIDDEN : 0
      const facing = seat.facing ?? (facingStation(x, z) + turn) % 4
      found.push({ ...seat, x, z, facing, cost: seat.cost + unseen + crowding + detour + roll(3) * 4 })
    }
    return found.sort((a, b) => a.cost - b.cost)
  }

  /**
   * The first candidate that can be built, preferring those whose visitors find the way there and back. Unreachable anchors
   * are tried only until one can be built: drafting them all found no better entrance on 190 rough moons, but took a second.
   */
  private first(prefab: LunarPrefab, candidates: readonly Candidate[], wanted: (site: IslandPrefab) => boolean) {
    let remote: ReturnType<typeof this.draft>
    for (const candidate of candidates) {
      if (remote && candidate.cost >= UNREACHABLE) break
      const draft = this.draft(prefab, candidate)
      if (!draft || !wanted(draft.site)) continue
      if (this.accessible(draft.site)) return this.claim(draft)
      remote ??= draft
    }
    if (remote) return this.claim(remote)
  }

  private draft({ design, pads = [] }: LunarPrefab, candidate: Candidate) {
    const ground = pads.map(pad => laidOut(pad, candidate))
    if (!ground.every(pad => this.vacant(footprint(pad)))) return
    const surface: TerrainHeight = (x, z) => levelled(ground, x, z, this.survey.height(x, z))
    const { x, y, z, facing } = candidate
    const site = new IndexedIslandPrefab(design, [x, y, z], this.seed, this.palette, surface, undefined, facing)
    if (this.vacant(site)) return { site, ground }
  }

  private claim({ site, ground }: NonNullable<ReturnType<LunarSites['draft']>>) {
    this.pads.push(...ground)
    this.claims.push(...ground.map(footprint), { minX: site.minX, maxX: site.maxX, minZ: site.minZ, maxZ: site.maxZ })
    return site
  }

  /** Whether the natural ground leads to every entrance; the pads of the site itself are not graded yet. */
  private accessible({ accessPoints }: IslandPrefab) {
    return accessPoints.length > 0 && accessPoints.every(({ at: [x, , z] }) => this.survey.reachable(x, z))
  }

  private vacant({ minX, maxX, minZ, maxZ }: Footprint) {
    const edge = this.half - RIM
    if (minX < -edge || maxX >= edge || minZ < -edge || maxZ >= edge) return false
    if (apart({ minX, maxX, minZ, maxZ }, 0, 0) < STATION_CLEARING) return false
    return !this.claims.some(other => other.minX <= maxX + GAP && other.maxX >= minX - GAP &&
      other.minZ <= maxZ + GAP && other.maxZ >= minZ - GAP)
  }
}
