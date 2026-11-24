import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three'
import { decodeAppearance, isClassicAvatar } from '../characters/appearance'
import type { Avatar, ClassicAvatar } from '../characters/appearance'
import { bodyGearVariant } from '../characters/body-gear-catalog'
import { dyes, folk, skinColors } from '../characters/catalog'
import type { FolkId } from '../characters/catalog'
import type { Gear } from '../characters/wardrobe'
import { isArmor } from './characters/armor-fit'
import { gearPart } from './characters/gear-mesh'
import { PixelMesh } from './characters/pixel-mesh'

const colors = {
  runa: [0xb77f5c, 0x318476, 0x6bc5a9],
  taro: [0xc99064, 0xbd7b3e, 0xf2b665],
  mira: [0xdfa784, 0x788f54, 0xb8c676],
} satisfies Record<ClassicAvatar, [number, number, number]>

export class HandModel {
  readonly object = new Group()
  private avatar?: Avatar
  private armor?: Mesh
  private readonly sleeve = new MeshStandardMaterial({ roughness: 1 })
  private readonly trim = new MeshStandardMaterial({ roughness: .9 })
  private readonly glove = new MeshStandardMaterial({ roughness: .85 })
  private readonly knuckles = new MeshStandardMaterial({ roughness: .93 })

  constructor() {
    const part = (material: MeshStandardMaterial, width: number, height: number, depth: number,
      x: number, y: number, z: number) => {
      const box = new Mesh(new BoxGeometry(width, height, depth), material)
      box.position.set(x, y, z)
      this.object.add(box)
    }
    part(this.sleeve, .243, .55, .242, .025, -.307, .008)
    part(this.trim, .247, .082, .25, .022, -.026, .006)
    part(this.glove, .215, .21, .219, .014, .110, .009)
    part(this.glove, .098, .129, .112, -.086, .079, .084)
    part(this.knuckles, .162, .037, .010, .019, .173, .121)
  }

  style(avatar: Avatar, gripping: boolean) {
    this.object.position.set(gripping ? .063 : 0, gripping ? -.18 : 0, gripping ? .034 : 0)
    if (avatar === this.avatar) return
    this.avatar = avatar
    if (this.armor) {
      this.object.remove(this.armor)
      this.armor.geometry.dispose()
      this.armor = undefined
    }
    if (isClassicAvatar(avatar)) {
      const [skin, sleeve, trim] = colors[avatar]
      this.glove.color.setHex(skin)
      this.sleeve.color.setHex(sleeve)
      this.trim.color.setHex(trim)
      this.knuckles.color.copy(this.glove.color).multiplyScalar(1.12)
      return
    }
    const appearance = decodeAppearance(avatar)
    if (!appearance) return
    const { chest, rightWrist: wrists, rightHand: hands } = appearance.gear
    const skin = skinColors[appearance.features.skin][1]
    this.glove.color.setHex(hands.piece ? dyes[hands.primary][1] : skin)
    this.sleeve.color.setHex(chest.piece ? dyes[chest.primary][1] : skin)
    this.trim.color.setHex(wrists.piece ? dyes[wrists.primary][1] : chest.piece ? dyes[chest.trim][1] : skin)
    this.knuckles.color.setHex(hands.piece ? dyes[hands.trim][1] : skin).multiplyScalar(1.12)
    this.fitArmor(wrists, hands, folk[appearance.features.folk].anatomy)
  }

  private fitArmor(wrists: Gear, hands: Gear, anatomy: FolkId) {
    const wristMesh = isArmor(wrists) || bodyGearVariant('wrists', wrists.piece)
    const handMesh = isArmor(hands) || bodyGearVariant('hands', hands.piece)
    if (!wristMesh && !handMesh) return
    const mesh = new PixelMesh()
    if (wristMesh) gearPart(mesh, 'rightWrist', wrists, [.022, -.12, .006], [.25, .27, .251], anatomy)
    if (handMesh) gearPart(mesh, 'rightHand', hands, [.014, .11, .009], [.213, .196, .231], anatomy)
    this.armor = mesh.mesh()
    this.object.add(this.armor)
  }
}
