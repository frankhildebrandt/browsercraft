import { BoxGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { drawMetroTransfers, metroLineColors } from '../ui/metro-wayfinding'
import type { Vec3 } from '../world/grid'
import type { MetroNetwork } from '../world/metro/network'
import { stationSigns, type MetroSignSpec } from './metro-station-signs'
import { tunnelSigns } from './metro-tunnel-signs'

type Placard = Mesh<PlaneGeometry, MeshBasicMaterial>
const facade = new PlaneGeometry(2.92, 2.92 * 144 / 512)
const interchangeFacade = new PlaneGeometry(3.48, 3.48 * 144 / 512)
const hanger = new BoxGeometry(.075, 1, .075)
const iron = new MeshBasicMaterial({ color: '#344247' })

function placard({ position, line, title, subtitle, yaw, transfers = [], direct }: MetroSignSpec): Placard {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 144
  const ctx = canvas.getContext('2d')!
  const accent = metroLineColors[line]
  ctx.fillStyle = '#172c28'
  ctx.fillRect(0, 0, 512, 144)
  ctx.strokeStyle = accent
  ctx.lineWidth = 6
  ctx.strokeRect(3, 3, 506, 138)
  ctx.fillStyle = accent
  ctx.fillRect(18, 24, 82, 96)
  ctx.font = 'bold 48px system-ui'
  ctx.fillStyle = '#172c28'
  ctx.textAlign = 'center'
  ctx.fillText(`U${line + 1}`, 59, 90)
  ctx.fillStyle = '#f9efce'
  ctx.textAlign = 'left'
  ctx.font = 'bold 40px system-ui'
  ctx.fillText(title, 116, transfers.length ? 54 : 72, 378)
  ctx.fillStyle = accent
  ctx.font = '600 23px system-ui'
  ctx.fillText(subtitle, 116, transfers.length ? 89 : 108, 378)
  drawMetroTransfers(ctx, transfers, 116, 122, direct ? 'Direkt gegenüber' : 'Umstieg')
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  const sign = new Mesh(transfers.length ? interchangeFacade : facade, new MeshBasicMaterial({ map, toneMapped: false }))
  sign.position.set(...position)
  sign.rotation.y = yaw
  return sign
}

function hang(sign: Placard, ceiling: number) {
  const top = sign.geometry.parameters.height / 2
  const height = ceiling - sign.position.y - top
  for (const side of [-1, 1]) {
    const rod = new Mesh(hanger, iron)
    rod.scale.y = height
    rod.position.set(side * 1.14, top + height / 2, -.04)
    sign.add(rod)
  }
}

export class MetroSigns {
  readonly object = new Group()
  private specs: MetroSignSpec[] = []
  private readonly signs = new Map<number, Placard>()

  setNetwork(network?: MetroNetwork) {
    for (const { material } of this.signs.values()) {
      material.map?.dispose()
      material.dispose()
    }
    this.signs.clear()
    this.object.clear()
    this.specs = network ? [...stationSigns(network), ...tunnelSigns(network)] : []
  }

  update([x, y, z]: Vec3) {
    for (const [id, spec] of this.specs.entries()) {
      const [sx, sy, sz] = spec.position
      const near = (x - sx) ** 2 + (z - sz) ** 2 < 45 ** 2 && Math.abs(y - sy) < 9
      let sign = this.signs.get(id)
      if (!sign && near) {
        sign = placard(spec)
        if (spec.ceiling !== undefined) hang(sign, spec.ceiling)
        this.signs.set(id, sign)
        this.object.add(sign)
      }
      if (sign) sign.visible = near
    }
  }
}
