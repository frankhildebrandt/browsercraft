import { blocks } from '../../blocks/catalog'
import type { BlockChange } from '../../world/block-change'
import { Block } from '../../world/block-ids'
import { cellCoordinates, cellIndex } from '../../world/grid'
import type { Vec3 } from '../../world/grid'
import { hashAt, seedHash } from '../../world/noise'
import type { World } from '../../world/world'
import type { Fires } from '../fire'
import { BLAST_RADIUS, planBlast } from './blast'
import type { BlastCell } from './blast'
import { blastShelter } from './blast-shelter'
import { flameSuspects, neighborsOf, touchesFlame } from './flame-contact'
import { chainFuse, FUSE_SECONDS } from './fuse'
import { serverPrimedBudget } from './primed-budget'
import type { FuseHolder, PrimedBudget } from './primed-budget'

export const MAX_PRIMED_PER_PLAYER = 8
export const MAX_PRIMED_PER_ISLAND = 128
/** Blasts resolved in one simulation step; later ones go off a step after their time. */
const MAX_BLASTS_PER_STEP = 4
const FLAME_CHECK_SECONDS = .5
const CRATER_FIRE_CHANCE = .15
const MAX_CRATER_FIRES = 6

/** A burning charge as players see it: where it lies and at which island weather time it goes off. */
export interface TntFuse { readonly id: number; readonly cell: Vec3; readonly detonateAt: number }
/** A charge that went off, the blocks it broke and the player who lit the first charge of its chain, if any. */
export interface TntBlast {
  readonly id: number
  readonly cell: Vec3
  readonly radius: number
  readonly removed: readonly BlastCell[]
  readonly igniter?: string
  /** How many charges of the same chain have gone off so far, this one included. */
  readonly chainSize: number
}
export interface ExplosivesEvents {
  primed?(fuse: TntFuse): void
  exploded?(blast: TntBlast): void
}

interface Fuse extends TntFuse { readonly igniter?: string; readonly chain: number }

const view = ({ id, cell, detonateAt }: Fuse): TntFuse => ({ id, cell: [...cell], detonateAt })

/**
 * The burning charges of one island. Players light charges directly; fire, lava and other blasts light them on their
 * own. Fuses run on the island's weather clock `now`, and blasts break blocks through `World.blast`.
 */
export class Explosives implements FuseHolder {
  events: ExplosivesEvents = {}
  private readonly fuses = new Map<number, Fuse>()
  private readonly chains = new Map<number, number>()
  private readonly suspects = new Set<number>()
  private shelter?: (cell: Vec3) => boolean
  private readonly seed: number
  private nextId = 1
  private sinceFlameCheck = 0

  constructor(private readonly world: World, private readonly fire: Fires, private readonly now: () => number,
    private readonly budget: PrimedBudget = serverPrimedBudget) {
    this.seed = seedHash(world.seed)
    budget.join(this)
  }

  get primedCount() { return this.fuses.size }
  /** The protected zones, surveyed at the first blast because the metro plan is costly to build. */
  private get sheltered() { return this.shelter ??= blastShelter(this.world) }
  get burning(): TntFuse[] { return Array.from(this.fuses.values(), view) }

  /**
   * Why the charge at `cell` cannot be lit by `igniter` right now, or an empty string when it can. Only charges a player
   * lights by hand count towards that player's limit; a chain reaction is bounded by the island and server limits.
   */
  refusal(cell: Vec3, igniter?: string): string {
    if (this.world.baseAt(...cell) !== Block.Tnt) return 'Hier liegt kein TNT.'
    if (igniter && [...this.fuses.values()].filter(fuse => fuse.igniter === igniter).length >= MAX_PRIMED_PER_PLAYER) {
      return `Du hast schon ${MAX_PRIMED_PER_PLAYER} Ladungen gezündet. Warte, bis eine hochgeht.`
    }
    if (this.fuses.size >= MAX_PRIMED_PER_ISLAND) return 'Auf dieser Insel brennen schon zu viele Lunten.'
    if (this.budget.full) return 'Gerade brennen überall zu viele Lunten. Versuch es gleich noch einmal.'
    return ''
  }

  /** Light the charge at `cell` with a full fuse; returns the refusal reason, or an empty string once it burns. */
  prime(cell: Vec3, igniter?: string): string {
    return this.light(cell, FUSE_SECONDS, igniter)
  }

  /** Note a block change that may have brought a charge into contact with lava or fire. */
  watch(change: BlockChange) {
    for (const cell of flameSuspects(change)) this.suspects.add(cellIndex(...cell))
  }

  /** Light charges touched by flames and set off the fuses that have burnt down; returns whether anything happened. */
  advance(dt: number): boolean {
    const lit = this.fuses.size
    this.checkFlames(dt)
    let blasts = 0
    for (const fuse of this.due()) {
      if (blasts++ === MAX_BLASTS_PER_STEP) break
      this.detonate(fuse)
    }
    return blasts > 0 || this.fuses.size !== lit
  }

  /** Put out every fuse without a blast, e.g. when the island is replaced. */
  clear() {
    this.fuses.clear()
    this.chains.clear()
    this.suspects.clear()
  }

  private light(cell: Vec3, seconds: number, igniter?: string, chain?: number): string {
    const reason = this.refusal(cell, chain === undefined ? igniter : undefined)
    if (reason) return reason
    if (!this.world.blast(cell)) return 'Das TNT lässt sich hier nicht zünden.'
    const id = this.nextId++
    const fuse: Fuse = { id, cell: [...cell], detonateAt: this.now() + seconds, igniter, chain: chain ?? id }
    this.fuses.set(id, fuse)
    this.events.primed?.(view(fuse))
    return ''
  }

  private due(): Fuse[] {
    const now = this.now()
    return [...this.fuses.values()].filter(fuse => fuse.detonateAt <= now).sort((a, b) => a.detonateAt - b.detonateAt || a.id - b.id)
  }

  /** Every half second, mark the cells beside active fires; then light the marked charges touching a flame. */
  private checkFlames(dt: number) {
    this.sinceFlameCheck += dt
    if (this.sinceFlameCheck >= FLAME_CHECK_SECONDS) {
      this.sinceFlameCheck = 0
      for (const { cell } of this.fire.flames(false)) for (const next of neighborsOf(cell)) this.suspects.add(cellIndex(...next))
    }
    for (const index of this.suspects) {
      const cell = cellCoordinates(index)
      if (this.world.baseAt(...cell) === Block.Tnt && touchesFlame(cell, this.world, this.fire)) this.light(cell, FUSE_SECONDS)
    }
    this.suspects.clear()
  }

  private detonate(fuse: Fuse) {
    this.fuses.delete(fuse.id)
    const plan = planBlast(fuse.cell, { read: this.world.read, sheltered: this.sheltered }, this.seed + fuse.id)
    const removed = plan.removed.filter(([x, y, z]) => this.world.blast([x, y, z]))
    for (const charge of plan.charges) this.light(charge, chainFuse(charge, this.seed), fuse.igniter, fuse.chain)
    this.kindleCrater(removed)
    const chainSize = (this.chains.get(fuse.chain) ?? 0) + 1
    if ([...this.fuses.values()].some(other => other.chain === fuse.chain)) this.chains.set(fuse.chain, chainSize)
    else this.chains.delete(fuse.chain)
    this.events.exploded?.({ id: fuse.id, cell: fuse.cell, radius: BLAST_RADIUS, removed, igniter: fuse.igniter, chainSize })
  }

  /** Set a few flammable blocks at the crater edge on fire, chosen by a seeded roll per cell. */
  private kindleCrater(removed: readonly BlastCell[]) {
    let fires = 0
    for (const [x, y, z] of removed) for (const cell of neighborsOf([x, y, z])) {
      if (fires === MAX_CRATER_FIRES) return
      const flammable = blocks[this.world.baseAt(...cell)]?.burnTicks !== undefined
      if (flammable && hashAt(...cell, this.seed + 7717) < CRATER_FIRE_CHANCE && this.fire.light(cell)) fires++
    }
  }
}
