import { Group, Mesh } from 'three'
import { decodeAppearance, isClassicAvatar } from '../characters/appearance'
import type { Appearance, Avatar, ClassicAvatar } from '../characters/appearance'
import { baseClothingColors } from '../characters/base-clothing'
import { bodyGearPiece } from '../characters/body-gear-catalog'
import { dyes, folk, skinColors } from '../characters/catalog'
import { emptyGear } from '../characters/wardrobe'
import { gearPart, handSurface } from './characters/gear-mesh'
import { handMeshes } from './characters/hand-mesh-data'
import { armSwatches } from './characters/hand-surfaces'
import { PixelMesh, shade } from './characters/pixel-mesh'
import { wearBaseCloth } from './characters/wardrobe-cloth'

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

  constructor() {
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
    if (avatar !== this.avatar) {
      const forearm = new PixelMesh()
      const wrist = appearance?.gear.rightWrist ?? emptyGear()
      forearm.sculpt(handMeshes.forearm, [0, .364, 0], [1, 2.62, 1], armSwatches(skin), 'matte', true)
      wearBaseCloth(forearm, 'sleeve', [0, .380, 0], [.157, .526, .177], sleeve)
      if (!wrist.piece) wearBaseCloth(forearm, 'sleeve', [0, .107, 0], [.134, .052, .149], trim)
      gearPart(forearm, 'rightWrist', wrist, [0, .052, 0], [.167, .118, .185], anatomy)
      this.replace(this.forearm, forearm)
    }

    const hand = new PixelMesh()
    const glove = appearance?.gear.rightHand ?? (avatar === 'taro' ? taroGlove : emptyGear())
    handSurface(hand, 'rightHand', glove, skin, 1, anatomy, gripping)
    this.replace(this.hand, hand)

    // Keep the shaft inside the curled fingers while the sleeve follows the wrist.
    this.object.position.set(gripping ? -.104 : .022, gripping ? -.051 : -.020, gripping ? .096 : .006)
    this.object.scale.setScalar(1.65)
    this.forearm.rotation.set(.02, 0, gripping ? 2.21 : 3.03)
    this.hand.rotation.set(0, 0, gripping ? 1.37 : 2.88)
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
