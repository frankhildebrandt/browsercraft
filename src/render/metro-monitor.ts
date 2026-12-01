import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { drawMetroTransfers, metroLineColors, metroTransferLines } from '../ui/metro-wayfinding'
import type { MetroStop } from '../world/metro/network'
import type { MetroTimetable } from '../world/metro/timetable'

const screen = new PlaneGeometry(1.76, .88)

/** Share the live timetable texture between both screens of every wagon in a train. */
export class MetroMonitor {
  private readonly canvas = document.createElement('canvas')
  private readonly texture: CanvasTexture
  private readonly material: MeshBasicMaterial
  private readonly context: CanvasRenderingContext2D
  private signature = ''

  constructor(private readonly line: number) {
    this.canvas.width = 512
    this.canvas.height = 256
    this.context = this.canvas.getContext('2d')!
    this.texture = new CanvasTexture(this.canvas)
    this.texture.colorSpace = SRGBColorSpace
    this.material = new MeshBasicMaterial({ map: this.texture, toneMapped: false })
  }

  mount(wagonHalfLength: number) {
    const group = new Group()
    for (const end of [-1, 1]) {
      const display = new Mesh(screen, this.material)
      display.position.set(0, 2.61, end * (wagonHalfLength - .325))
      display.rotation.y = end > 0 ? Math.PI : 0
      group.add(display)
    }
    return group
  }

  update(journey: ReturnType<MetroTimetable['journey']>, stops: readonly MetroStop[]) {
    const { previous, atStation, upcoming } = journey
    const signature = `${previous}/${atStation}/${upcoming.join(',')}`
    if (signature === this.signature) return
    this.signature = signature
    const ctx = this.context
    const accent = metroLineColors[this.line] ?? '#addfd4'
    const station = (id: number, x: number, y: number, prefix = '') => {
      const stop = stops[id]
      const badges = drawMetroTransfers(ctx, metroTransferLines(stop, stops), 480, y - 2, 'Umstieg', 'right')
      ctx.fillText(prefix + stop.name, x, y, 480 - x - badges)
    }
    ctx.fillStyle = '#101e21'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, 6, 256)
    ctx.fillRect(20, 16, 62, 37)
    ctx.font = 'bold 25px system-ui'
    ctx.fillStyle = '#101e21'
    ctx.fillText(`U${this.line + 1}`, 32, 43, 42)
    ctx.fillStyle = '#add0d3'
    ctx.font = 'bold 17px system-ui'
    ctx.fillText(atStation ? 'AKTUELL' : 'ZULETZT', 96, 29)
    ctx.fillStyle = '#eef7f4'
    ctx.font = 'bold 26px system-ui'
    station(previous, 96, 56)

    ctx.fillStyle = '#233436'
    ctx.fillRect(20, 70, 472, 70)
    ctx.fillStyle = accent
    ctx.font = 'bold 17px system-ui'
    ctx.fillText('NÄCHSTER HALT', 32, 95)
    ctx.fillStyle = '#fff5da'
    ctx.font = 'bold 31px system-ui'
    if (upcoming.length) station(upcoming[0], 32, 128)

    ctx.font = '600 23px system-ui'
    ctx.fillStyle = '#b7d7db'
    upcoming.slice(1).forEach((id, index) => station(id, 32, 168 + index * 32, '›  '))
    this.texture.needsUpdate = true
  }

  dispose() {
    this.material.dispose()
    this.texture.dispose()
  }
}
