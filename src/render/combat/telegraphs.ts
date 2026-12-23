import { AdditiveBlending, CircleGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three'
import type { FighterRef } from '../../game/combat/fighter'
import type { Vec3 } from '../../world/grid'
import { lightWall } from './shapes'

const DANGER = 0xff5533
/** Seconds after which an announcement goes even though nothing landed and nobody called it off. */
const GRACE = .5

interface Telegraph { readonly owner: FighterRef; readonly group: Group; readonly fill: Mesh; readonly wall: Mesh; readonly start: number; readonly until: number; readonly radius: number }

const glow = (opacity: number, vertexColors = false) => new MeshBasicMaterial({ color: DANGER, transparent: true, opacity, depthWrite: false, side: DoubleSide,
  blending: AdditiveBlending, toneMapped: false, vertexColors, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })

/** The circles on the ground that announce what a mob is about to hit. */
export class Telegraphs {
  readonly object = new Group()
  private readonly shown: Telegraph[] = []
  private readonly disc = new CircleGeometry(1, 48).rotateX(-Math.PI / 2)
  private readonly rim = new RingGeometry(.93, 1, 64).rotateX(-Math.PI / 2)
  private readonly wall = lightWall()
  private clock = 0

  /** Mark the circle an ability of `owner` will hit: it fills from the middle as the cast runs out. */
  announce(owner: FighterRef, center: Vec3, radius: number, seconds: number) {
    this.withdraw(owner)
    const group = new Group()
    group.position.set(center[0], center[1] + .07, center[2])
    const area = new Mesh(this.disc, glow(.14)), edge = new Mesh(this.rim, glow(.9)), fill = new Mesh(this.disc, glow(.3))
    const wall = new Mesh(this.wall, glow(.7, true))
    area.scale.setScalar(radius)
    edge.scale.setScalar(radius)
    wall.scale.set(radius, 1.4, radius)
    fill.position.y = .02
    group.add(area, edge, fill, wall)
    group.renderOrder = 1
    this.object.add(group)
    this.shown.push({ owner, group, fill, wall, start: this.clock, until: this.clock + seconds, radius })
  }

  /** Take back the announcement of `owner`, whose cast ended. */
  withdraw(owner: FighterRef) {
    for (let index = this.shown.length - 1; index >= 0; index--) if (this.shown[index].owner === owner) this.drop(index)
  }

  update(dt: number) {
    this.clock += dt
    for (let index = this.shown.length - 1; index >= 0; index--) {
      const { fill, wall, start, until, radius } = this.shown[index]
      if (this.clock > until + GRACE) {
        this.drop(index)
        continue
      }
      const progress = Math.min(1, (this.clock - start) / Math.max(.05, until - start))
      fill.scale.setScalar(Math.max(.02, radius * progress))
      const flicker = .75 + .25 * Math.sin(this.clock * (8 + 10 * progress));
      (wall.material as MeshBasicMaterial).opacity = .35 + .45 * progress * flicker
    }
  }

  clear() { while (this.shown.length) this.drop(this.shown.length - 1) }

  private drop(index: number) {
    const [{ group }] = this.shown.splice(index, 1)
    group.removeFromParent()
    for (const child of group.children) ((child as Mesh).material as MeshBasicMaterial).dispose()
  }
}
