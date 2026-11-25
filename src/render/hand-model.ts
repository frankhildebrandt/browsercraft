import { Group, Mesh } from 'three'
import { decodeAppearance, isClassicAvatar } from '../characters/appearance'
import type { Appearance, Avatar, ClassicAvatar } from '../characters/appearance'
import { baseClothingColors } from '../characters/base-clothing'
import { bodyGearPiece } from '../characters/body-gear-catalog'
import { dyes, folk, skinColors } from '../characters/catalog'
import { emptyGear } from '../characters/wardrobe'
import { gearPart, handSurface } from './characters/gear-mesh'
import { PixelMesh, shade } from './characters/pixel-mesh'
import { wearViewSleeve } from './characters/tailored-sleeve'

const colors = {
  runa: [0xb77f5c, 0x318476, 0x6bc5a9],
  taro: [0xc99064, 0xbd7b3e, 0xf2b665],
  mira: [0xdfa784, 0x788f54, 0xb8c676],
} satisfies Record<ClassicAvatar, [number, number, number]>

const taroGlove = { piece: bodyGearPiece('hands', 'gripGlove'), primary: 6, secondary: 5, trim: 9, pattern: 0 }

export class HandModel {
  readonly object = new Group()
  private readonly forearm = new Group()
  private readonly hand = new Group()
  private avatar?: Avatar
  private gripping?: boolean

  constructor(private readonly side: 'left' | 'right' = 'right') {
    this.forearm.name = 'Unterarm'
    this.hand.name = 'Hand'
    this.object.add(this.forearm, this.hand)
    this.style('runa', false)
  }

  style(avatar: Avatar, gripping: boolean) {
    if (avatar === this.avatar && gripping === this.gripping) return
    const appearance = decodeAppearance(avatar)
    const palette = isClassicAvatar(avatar) ? colors[avatar] : appearance && this.customColors(appearance)
    if (!palette) return
    const [skin, sleeve, trim] = palette
    const anatomy = appearance ? folk[appearance.features.folk].anatomy : 'human'
    const side = this.side === 'left' ? -1 : 1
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
    handSurface(hand, handSlot, glove, skin, 1, anatomy, gripping)
    this.replace(this.hand, hand)

    // Keep the shaft inside the curled fingers while the sleeve follows the wrist.
    this.object.position.set(side * (gripping ? -.104 : .022), gripping ? -.051 : -.020, gripping ? .096 : .006)
    this.object.scale.setScalar(1.65)
    this.forearm.rotation.set(.02, 0, side * (gripping ? 2.21 : 3.03))
    this.hand.rotation.set(0, 0, side * (gripping ? 1.37 : 2.88))
    this.avatar = avatar
    this.gripping = gripping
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
