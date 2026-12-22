import { Vector3 } from 'three'
import type { Object3D } from 'three'
import type { ClassId } from '../../game/combat/classes'
import type { Vec3 } from '../../world/grid'
import { FightPoser } from '../characters/fight-poses'
import type { Gesture, Hold } from './ability-looks'
import { FOCUS, classWeapons, disposeWeapon } from './class-weapons'
import type { ClassWeapons } from './class-weapons'

/** Distance from the elbow to the grip on rigs without hands of their own. */
const FOREARM_GRIP = -.2
const HAND_GRIP = -.045

/** The fighting side of a character figure: the weapons of its class in its hands and its poses in a fight. */
export class FightingFigure {
  private readonly poser: FightPoser
  private readonly hands: readonly [Object3D | undefined, Object3D | undefined]
  private readonly grip: number
  private readonly place = new Vector3()
  private classId?: ClassId
  private weapons: ClassWeapons = {}

  constructor(private readonly model: Object3D) {
    this.poser = new FightPoser(model)
    const hand = (side: string) => model.getObjectByName(`Hand_${side}`) ?? model.getObjectByName(`Unterarm_${side}`)
    this.hands = [hand('left'), hand('right')]
    this.grip = model.getObjectByName('Hand_left') ? HAND_GRIP : FOREARM_GRIP
  }

  /** Whether the figure has its weapons drawn. */
  get armed() { return this.classId !== undefined }

  /** Draw the weapons of class `id` and stand ready, or put them away. Asking for what already shows costs nothing. */
  arm(id?: ClassId) {
    if (id === this.classId) return
    this.disarm()
    this.classId = id
    this.weapons = id === undefined ? {} : classWeapons(id)
    this.poser.stand(id && (this.weapons.bow ? 'bow' : 'close'))
    this.hold(this.weapons.weapon, this.hands[0], this.grip)
    this.hold(this.weapons.bow, this.hands[1], this.grip)
    this.hold(this.weapons.shield, this.model.getObjectByName('Unterarm_right'), -.1)
  }

  play(gesture: Gesture) { this.poser.play(gesture) }
  keep(hold?: Hold) { this.poser.keep(hold) }
  apply(dt: number) { this.poser.apply(dt) }

  /** Where the power of the figure leaves it in the world: the stone of its staff, or else its hands with the weapon hand first. */
  get reach(): Vec3[] {
    const focus = this.weapons.weapon?.getObjectByName(FOCUS)
    if (focus) return [focus.getWorldPosition(this.place).toArray() as Vec3]
    return this.hands.flatMap(hand => hand ? [hand.localToWorld(this.place.set(0, this.grip, .06)).toArray() as Vec3] : [])
  }

  dispose() { this.disarm() }

  private hold(weapon: Object3D | undefined, socket: Object3D | undefined, grip: number) {
    if (!weapon || !socket) return
    weapon.position.y += grip
    socket.add(weapon)
  }

  private disarm() {
    for (const weapon of Object.values(this.weapons) as Object3D[]) disposeWeapon(weapon)
    this.weapons = {}
    this.classId = undefined
  }
}
