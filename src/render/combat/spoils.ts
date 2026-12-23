import { CylinderGeometry, InstancedMesh, MeshStandardMaterial, Object3D } from 'three'
import type { Vec3 } from '../../world/grid'
import type { Billboards } from './billboards'

const GOLD = 0xffc83d
const MOST_COINS = 48
/** Coins one fight shows at most, and the Taler each of them stands for. */
const COINS_PER_FIGHT = 14
const TALER_PER_COIN = 2
const GRAVITY = 14
/** Seconds a coin tumbles over the fallen body and then flies to the winner. */
const TUMBLE = .8
const FLIGHT = .5
/** Seconds between the starts of two coins, so that they come in as a string of rings instead of all at once. */
const COIN_GAP = .035

interface Coin {
  readonly at: [number, number, number]
  readonly speed: Vec3
  /** Where it left the ground of its tumble for the winner. */
  from?: Vec3
  age: number
}

/** The coins a won fight throws up: they jump out of the fallen body, come down around it and fly to the winner. */
export class Spoils {
  readonly object = new InstancedMesh(new CylinderGeometry(.13, .13, .035, 12).rotateX(Math.PI / 2),
    new MeshStandardMaterial({ color: GOLD, metalness: .55, roughness: .32, emissive: 0xc07a08, emissiveIntensity: .7 }), MOST_COINS)
  private coins: Coin[] = []
  private readonly place = new Object3D()

  constructor(private readonly glow: Pick<Billboards, 'spray'>, private readonly winner: () => Vec3 | undefined) {
    this.object.frustumCulled = false
    this.object.count = 0
  }

  /** Throw up coins worth `taler` at `from`. */
  spill(from: Vec3, taler: number) {
    const count = Math.min(COINS_PER_FIGHT, Math.ceil(taler / TALER_PER_COIN), MOST_COINS - this.coins.length)
    for (let index = 0; index < count; index++) {
      const turn = (index + Math.random()) / count * Math.PI * 2, pace = 1.1 + Math.random() * 1.2
      this.coins.push({ at: [...from], speed: [Math.cos(turn) * pace, 5.2 + Math.random() * 1.6, Math.sin(turn) * pace], age: -index * COIN_GAP })
    }
  }

  update(dt: number) {
    if (!this.coins.length) return
    const goal = this.winner()
    this.coins = goal ? this.coins.filter(coin => this.move(coin, goal, dt)) : []
    this.coins.forEach((coin, index) => this.draw(coin, index))
    this.object.count = this.coins.length
    this.object.instanceMatrix.needsUpdate = true
  }

  clear() {
    this.coins = []
    this.object.count = 0
  }

  /** Move `coin` on; false once it has reached the winner at `goal`. */
  private move(coin: Coin, goal: Vec3, dt: number) {
    coin.age += dt
    if (coin.age <= 0) return true
    if (coin.age < TUMBLE) {
      const { at, speed } = coin
      at[0] += speed[0] * dt
      at[1] += (speed[1] - GRAVITY * coin.age) * dt
      at[2] += speed[2] * dt
      return true
    }
    coin.from ??= [...coin.at]
    const share = (coin.age - TUMBLE) / FLIGHT, pull = share * share
    if (share >= 1) {
      this.glow.spray(goal, { count: 3, color: GOLD, bright: 1.3, size: .16, last: .02, life: .28, spread: .12, speed: 1.6 })
      return false
    }
    for (let axis = 0; axis < 3; axis++) coin.at[axis] = coin.from[axis] + (goal[axis] - coin.from[axis]) * pull
    this.glow.spray(coin.at, { count: 1, color: GOLD, bright: .8, size: .15, last: .02, life: .2 })
    return true
  }

  private draw({ at, age }: Coin, index: number) {
    this.place.position.set(...at)
    this.place.rotation.set(age * 9, index + age * 13, 0)
    this.place.scale.setScalar(age <= 0 ? 0 : 1)
    this.place.updateMatrix()
    this.object.setMatrixAt(index, this.place.matrix)
  }
}
