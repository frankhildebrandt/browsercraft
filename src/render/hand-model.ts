import { Group, Mesh, Vector3 } from 'three'
import { decodeAppearance, isClassicAvatar } from '../characters/appearance'
import type { Appearance, Avatar, ClassicAvatar } from '../characters/appearance'
import { baseClothingColors } from '../characters/base-clothing'
import { bodyGearPiece } from '../characters/body-gear-catalog'
import { dyes, folk, skinColors } from '../characters/catalog'
import { emptyGear } from '../characters/wardrobe'
import { gearPart, handSurface } from './characters/gear-mesh'
import type { HandPose } from './characters/hand-surfaces'
import { PixelMesh, shade } from './characters/pixel-mesh'
import { disposeHeroFigure, heroViewHand, isHeroAppearance } from './characters/hero-figure'
import { wearViewSleeve } from './characters/tailored-sleeve'

const colors = {
  runa: [0xb77f5c, 0x318476, 0x6bc5a9],
  taro: [0xc99064, 0xbd7b3e, 0xf2b665],
  mira: [0xdfa784, 0x788f54, 0xb8c676],
} satisfies Record<ClassicAvatar, [number, number, number]>

const up = new Vector3(0, 1, 0)

const taroGlove = { piece: bodyGearPiece('hands', 'gripGlove'), primary: 6, secondary: 5, trim: 9, pattern: 0 }

/** Wrist placement per pose; the grip keeps a held shaft inside the curled fingers. */
const wrists = {
  grip: { position: [-.104, -.051, .096], hand: 1.37, forearm: [.02, 0, 2.21] },
  relaxed: { position: [0, 0, 0], hand: 0, forearm: [0, 0, 0] },
  rest: { position: [.022, -.020, .006], hand: 2.88, forearm: [.02, 0, 3.03] },
} as const satisfies Record<HandPose, { position: readonly number[]; hand: number; forearm: readonly number[] }>

/** First-person forearm and hand of the player's own figure, joined at the wrist. */
export class HandModel {
  readonly object = new Group()
  private readonly forearm = new Group()
  private readonly hand = new Group()
  private readonly skin = new Group()
  private painted?: Awaited<ReturnType<typeof heroViewHand>>
  private avatar?: Avatar
  private pose?: HandPose

  constructor(private readonly side: 'left' | 'right' = 'right') {
    this.forearm.name = 'Unterarm'
    this.hand.name = 'Handhaltung'
    this.skin.name = 'Hand'
    this.hand.add(this.skin)
    this.object.add(this.forearm, this.hand)
    this.object.scale.setScalar(1.65)
    this.style('runa', 'rest')
  }

  get mirror() { return this.side === 'left' ? -1 : 1 }

  /** The posed hand frame; objects added here follow the fingers and survive restyling. */
  get palm() { return this.hand }

  style(avatar: Avatar, pose: HandPose) {
    if (avatar === this.avatar && pose === this.pose) return
    const appearance = decodeAppearance(avatar)
    const palette = isClassicAvatar(avatar) ? colors[avatar] : appearance && this.customColors(appearance)
    if (!palette) return
    const [skin, sleeve, trim] = palette
    const anatomy = appearance ? folk[appearance.features.folk].anatomy : 'human'
    const wristSlot = `${this.side}Wrist` as const
    const handSlot = `${this.side}Hand` as const
    if (avatar !== this.avatar) {
      const forearm = new PixelMesh()
      const wrist = appearance?.gear[wristSlot] ?? emptyGear()
      wearViewSleeve(forearm, sleeve, trim, wrist, appearance?.gear.chest)
      gearPart(forearm, wristSlot, wrist, [0, .052, 0], [.167, .118, .185], anatomy)
      this.replace(this.forearm, forearm)
    }

    const hand = new PixelMesh()
    const glove = appearance?.gear[handSlot] ?? (avatar === 'taro' ? taroGlove : emptyGear())
    handSurface(hand, handSlot, glove, skin, 1, anatomy, pose)
    if (this.painted) {
      this.painted.removeFromParent()
      disposeHeroFigure(this.painted)
      this.painted = undefined
    }
    this.replace(this.skin, hand)
    if (appearance && isHeroAppearance(appearance)) {
      const fallback = this.skin.children[0]
      void heroViewHand(appearance, this.side === 'right' ? -1 : 1, pose).then(mesh => {
        if (fallback.parent !== this.skin) return disposeHeroFigure(mesh)
        fallback.visible = false
        this.painted = mesh
        this.skin.add(mesh)
      }).catch(error => console.warn('Gemalte Hand konnte nicht geladen werden.', error))
    }
    const { position: [x, y, z], hand: bend, forearm: [ax, ay, az] } = wrists[pose]
    this.object.position.set(this.mirror * x, y, z)
    this.hand.rotation.set(0, 0, this.mirror * bend)
    this.forearm.rotation.set(ax, this.mirror * ay, this.mirror * az)
    this.avatar = avatar
    this.pose = pose
  }

  /** Point the sleeve from the wrist toward the elbow, as a direction in the parent's frame. */
  aimForearm(direction: Vector3) {
    this.forearm.quaternion.setFromUnitVectors(up, direction.clone().normalize())
  }

  private customColors(appearance: Appearance) {
    const { chest } = appearance.gear
    const skin = skinColors[appearance.features.skin][1]
    if (chest.piece) return [skin, dyes[chest.primary][1], dyes[chest.trim][1]] as const
    const { shirt } = baseClothingColors(appearance)
    return [skin, shirt, shade(shirt, 1.34).getHex()] as const
  }

  private replace(group: Group, source: PixelMesh) {
    for (const child of group.children) if (child instanceof Mesh) child.geometry.dispose()
    group.clear()
    group.add(source.mesh())
  }
}
