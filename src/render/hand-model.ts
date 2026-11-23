import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three'
import type { Avatar } from '../multiplayer/protocol'

const colors = {
  runa: [0xb77f5c, 0x318476, 0x6bc5a9],
  taro: [0xc99064, 0xbd7b3e, 0xf2b665],
  mira: [0xdfa784, 0x788f54, 0xb8c676],
} satisfies Record<Avatar, [number, number, number]>

export class HandModel {
  readonly object = new Group()
  private avatar?: Avatar
  private readonly skin = new MeshStandardMaterial({ roughness: .93 })
  private readonly sleeve = new MeshStandardMaterial({ roughness: 1 })
  private readonly trim = new MeshStandardMaterial({ roughness: .9 })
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
    part(this.skin, .215, .21, .219, .014, .110, .009)
    part(this.skin, .098, .129, .112, -.086, .079, .084)
    part(this.knuckles, .162, .037, .010, .019, .173, .121)
  }

  style(avatar: Avatar, gripping: boolean) {
    this.object.position.set(gripping ? .063 : 0, gripping ? -.18 : 0, gripping ? .034 : 0)
    if (avatar === this.avatar) return
    this.avatar = avatar
    const [skin, sleeve, trim] = colors[avatar]
    this.skin.color.setHex(skin)
    this.sleeve.color.setHex(sleeve)
    this.trim.color.setHex(trim)
    this.knuckles.color.copy(this.skin.color).multiplyScalar(1.12)
  }
}
