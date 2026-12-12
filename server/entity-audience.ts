import type { Vec3 } from '../src/world/grid'

interface Tracked<Pose> { pose: Pose; seen: number }
interface Present<Card, Pose> { readonly card: Card; readonly pose: Pose }
type Delta<Type, Card, Pose> = { type: Type; enter?: Card[]; poses?: Pose[]; leave?: number[] }

/** Track the last pose sent to each listener. A pass number replaces a fresh set of visible IDs per update. */
export class EntityAudience<Type extends 'npcs' | 'mobs', Card extends { id: number },
  Pose extends [number, number, number, number, ...number[]]> {
  private readonly known = new Map<string, Map<number, Tracked<Pose>>>()
  private pass = 0

  constructor(private readonly type: Type, private readonly enterRange: number, private readonly leaveRange: number,
    private readonly samePose: (a: Pose, b: Pose) => boolean) {}

  sees(listener: string, id: number) { return this.known.get(listener)?.has(id) ?? false }

  forget(listener: string) { this.known.delete(listener) }

  update(listener: string, position: Vec3, present: readonly Present<Card, Pose>[]) {
    let known = this.known.get(listener)
    if (!known) {
      if (!present.length) return
      known = new Map()
      this.known.set(listener, known)
    }
    const pass = ++this.pass
    let delta: Delta<Type, Card, Pose> | undefined
    let visible = 0
    for (const { card, pose } of present) {
      const dx = position[0] - pose[1], dz = position[2] - pose[3]
      const previous = known.get(card.id)
      const range = previous ? this.leaveRange : this.enterRange
      if (dx * dx + dz * dz > range * range) continue
      visible++
      if (previous) {
        previous.seen = pass
        if (this.samePose(previous.pose, pose)) continue
        previous.pose = pose
      } else {
        known.set(card.id, { pose, seen: pass })
        delta ??= { type: this.type }
        ;(delta.enter ??= []).push(card)
      }
      delta ??= { type: this.type }
      ;(delta.poses ??= []).push(pose)
    }
    if (visible < known.size) {
      for (const [id, tracked] of known) {
        if (tracked.seen === pass) continue
        known.delete(id)
        delta ??= { type: this.type }
        ;(delta.leave ??= []).push(id)
      }
    }
    return delta
  }
}
