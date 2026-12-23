import { AdditiveBlending, CanvasTexture, CatmullRomCurve3, Group, Mesh, MeshStandardMaterial, Sprite, SpriteMaterial, TubeGeometry, Vector3 } from 'three'
import { aura } from '../../game/combat/abilities'
import type { AuraId } from '../../game/combat/abilities'
import type { FighterRef } from '../../game/combat/fighter'
import type { Vec3 } from '../../world/grid'
import { schoolLooks } from './ability-looks'
import { auraLooks } from './aura-looks'
import type { Billboards } from './billboards'
import { heightOf } from './fighter-body'
import type { BodyOf, FighterBody } from './fighter-body'

/** Puffs a second an aura gives off. */
const RATE = 16
const STARS = 4
const RAGE = 0xff2a14

interface Shown { readonly bearer: FighterRef; readonly id: AuraId; until: number; puff: number; readonly mesh?: Mesh | Sprite }

const BUBBLE_SIZE = 256

/** White light of varying strength from the middle to the edge of a round patch at `x`, `y`, in shares of half the picture. */
interface Patch { readonly x: number; readonly y: number; readonly radius: number; readonly stops: readonly (readonly [at: number, light: number])[] }

/** A picture of light that sprites tint in the colour of their aura. */
function lightPicture(patches: readonly Patch[]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = BUBBLE_SIZE
  const context = canvas.getContext('2d')!
  const half = BUBBLE_SIZE / 2
  for (const { x, y, radius, stops } of patches) {
    const gradient = context.createRadialGradient(x * half, y * half, 0, x * half, y * half, radius * half)
    for (const [at, light] of stops) gradient.addColorStop(at, `rgba(255, 255, 255, ${light})`)
    context.fillStyle = gradient
    context.fillRect(0, 0, BUBBLE_SIZE, BUBBLE_SIZE)
  }
  return new CanvasTexture(canvas)
}

/** A thin bubble as seen from any side: clear in the middle, bright at its rim, with a glint at the upper left. */
const bubble = () => lightPicture([
  { x: 1, y: 1, radius: 1, stops: [[0, .05], [.55, .09], [.82, .3], [.93, .85], [.965, .5], [1, 0]] },
  { x: .62, y: .5, radius: .3, stops: [[0, .5], [.4, .16], [1, 0]] },
])

/** A soft glow that surrounds the outline of the body standing in it. */
const halo = () => lightPicture([{ x: 1, y: 1, radius: 1, stops: [[0, .9], [.45, .6], [.75, .18], [1, 0]] }])

/** Three ropes that wind around a unit body from the ground to its chest. */
function ropes() {
  const strands = [0, 1, 2].map(strand => {
    const points = Array.from({ length: 12 }, (_, step) => {
      const angle = strand * Math.PI * 2 / 3 + step * .62, share = step / 11
      const radius = 1.35 - .35 * Math.min(1, share * 2.4)
      return new Vector3(Math.cos(angle) * radius, share * .75, Math.sin(angle) * radius)
    })
    return new TubeGeometry(new CatmullRomCurve3(points), 28, .075, 5)
  })
  return strands
}

/** Shows the lasting effects on fighters for as long as they last. */
export class AuraEffects {
  readonly object = new Group()
  private readonly shown: Shown[] = []
  private readonly bubble = bubble()
  private readonly halo = halo()
  private readonly strands = ropes()
  private clock = 0

  constructor(private readonly glow: Billboards, private readonly dust: Billboards, private readonly bodyOf: BodyOf) {
    this.object.add(this.sample())
  }

  get count() { return this.shown.length }

  /** Aura `id` came over `bearer`, or was refreshed. */
  add(bearer: FighterRef, id: AuraId) {
    const until = this.clock + aura(id).duration
    const active = this.shown.find(shown => shown.bearer === bearer && shown.id === id)
    if (active) active.until = until
    else this.shown.push({ bearer, id, until, puff: 0, mesh: this.build(id) })
  }

  /** Every aura left `bearer`, as when it dies or gives up. */
  strip(bearer: FighterRef) {
    for (let index = this.shown.length - 1; index >= 0; index--) if (this.shown[index].bearer === bearer) this.drop(index)
  }

  update(dt: number) {
    this.clock += dt
    for (let index = this.shown.length - 1; index >= 0; index--) {
      const shown = this.shown[index]
      if (this.clock >= shown.until) {
        this.drop(index)
        continue
      }
      const body = this.bodyOf(shown.bearer)
      if (shown.mesh) shown.mesh.visible = Boolean(body)
      if (!body) continue
      this.wrap(shown, body)
      shown.puff += dt * RATE
      const puffs = Math.min(3, Math.floor(shown.puff))
      shown.puff -= Math.floor(shown.puff)
      for (let puff = 0; puff < puffs; puff++) this.puff(shown.id, body)
    }
  }

  clear() { while (this.shown.length) this.drop(this.shown.length - 1) }

  private build(id: AuraId) {
    const { clings, school } = auraLooks[id]
    const { glow } = schoolLooks[school]
    if (clings === 'shell' || clings === 'rage') {
      const light = clings === 'rage' ? { map: this.halo, color: RAGE } : { map: this.bubble, color: glow }
      const sprite = new Sprite(new SpriteMaterial({ ...light, depthWrite: false, blending: AdditiveBlending, toneMapped: false }))
      sprite.renderOrder = 2
      this.object.add(sprite)
      return sprite
    }
    if (clings !== 'roots') return
    const mesh = this.tangle(school === 'venom' ? 0x4a7a2c : 0x8a6a45)
    this.object.add(mesh)
    return mesh
  }

  /** Ropes too small to see that keep their shader in use, so the first snare does not wait for it. */
  private sample() {
    const mesh = this.tangle(0)
    mesh.scale.setScalar(0)
    mesh.traverse(strand => { strand.frustumCulled = false })
    return mesh
  }

  private tangle(color: number) {
    const material = new MeshStandardMaterial({ color, roughness: .85 })
    const mesh = new Mesh(this.strands[0], material)
    mesh.add(new Mesh(this.strands[1], material), new Mesh(this.strands[2], material))
    return mesh
  }

  /** Keep the mesh of an aura around its bearer. */
  private wrap({ id, mesh, until }: Shown, { feet, height, radius }: FighterBody) {
    if (!mesh) return
    const left = Math.min(1, (until - this.clock) / .35)
    if (auraLooks[id].clings === 'shell') {
      const breath = 1 + .025 * Math.sin(this.clock * 5)
      mesh.position.set(feet[0], feet[1] + height * .52, feet[2])
      mesh.scale.set((radius + .62) * 2 * breath * left, height * 1.42 * breath * left, 1)
      return
    }
    if (auraLooks[id].clings === 'rage') {
      const beat = 1 + .07 * Math.sin(this.clock * 7)
      mesh.position.set(feet[0], feet[1] + height * .5, feet[2])
      mesh.scale.set((radius * 3.4 + .6) * beat * left, height * 1.6 * beat * left, 1)
      return
    }
    mesh.position.set(...feet)
    mesh.scale.set(radius + .1, height * left, radius + .1)
  }

  private puff(id: AuraId, body: FighterBody) {
    const { clings, school } = auraLooks[id]
    const { core, glow, bits } = schoolLooks[school]
    const { feet: [x, y, z], height, radius } = body
    const middle = heightOf(body, .5)
    const angle = Math.random() * Math.PI * 2
    const beside: Vec3 = [x + Math.cos(angle) * radius, y + Math.random() * height * .8, z + Math.sin(angle) * radius]
    if (clings === 'burn') {
      this.glow.spray(beside, { count: 1, color: glow, bright: 1.2, size: .34, last: .05, life: .55, spread: .1, drift: [0, 1.5, 0], speed: .3 })
      if (Math.random() < .25 && bits) this.dust.spray(beside, { count: 1, color: bits, size: .2, last: .5, life: 1, drift: [0, 1.2, 0] })
    } else if (clings === 'drip') {
      if (Math.random() < .6) this.glow.spray(beside, { count: 1, color: school === 'blade' ? 0xc0201a : glow, bright: .9, size: .16, life: .6, spread: .06, gravity: school === 'blade' ? 5 : -.8 })
    } else if (clings === 'frost') {
      this.dust.spray([beside[0], y + .1, beside[2]], { count: 1, color: 0xd6f1ff, size: .3, last: .6, life: .8, speed: .3 })
      if (Math.random() < .4) this.glow.spray(beside, { count: 1, color: core, size: .08, life: .7, speed: .3, gravity: .8 })
    } else if (clings === 'stars') {
      const star = Math.floor(Math.random() * STARS), turn = this.clock * 5 + star / STARS * Math.PI * 2
      this.glow.spray([x + Math.cos(turn) * (radius + .1), y + height + .2, z + Math.sin(turn) * (radius + .1)],
        { count: 1, color: 0xffe14a, bright: 1.6, size: .17, life: .3 })
    } else if (clings === 'shell') {
      this.glow.spray([middle[0] + Math.cos(angle) * (radius + .5), y + Math.random() * height, middle[2] + Math.sin(angle) * (radius + .5)],
        { count: 1, color: core, size: .09, life: .5, drift: [0, .6, 0] })
    } else if (clings === 'rain') {
      if (Math.random() < .7) this.glow.spray([beside[0], y + height + .7, beside[2]], { count: 1, color: Math.random() < .5 ? core : 0x7fe6ff, size: .09, life: .7, gravity: 5, stretch: 2.4 })
    } else if (clings === 'aim') {
      const turn = this.clock * 3
      this.glow.spray([x + Math.cos(turn) * .6, y + height * .95, z + Math.sin(turn) * .6], { count: 1, color: glow, size: .13, life: .5 })
    } else if (clings === 'rage') {
      this.glow.spray(beside, { count: Math.ceil(radius), color: RAGE, bright: 1.1, size: .3 + radius * .2, last: .05, life: .7, spread: radius * .5, drift: [0, 1.8, 0] })
    }
  }

  private drop(index: number) {
    const [{ mesh }] = this.shown.splice(index, 1)
    if (!mesh) return
    mesh.removeFromParent()
    mesh.material instanceof Array || mesh.material.dispose()
  }
}
