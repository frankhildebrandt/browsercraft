import { islandTrailChart } from '../world/island-trail-chart'
import type { ChartTrailSign } from '../world/island-trail-chart'
import type { TrailDirection } from '../world/trail-signs'
import type { World } from '../world/world'
import type { ChartViewport } from 'slop3.js/navigation/viewport'
import { by, el } from './elements'

const compass = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW']
const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖']

function description({ dx, dz, name, distance, pathType }: TrailDirection) {
  const angle = Math.round(Math.atan2(dx, -dz) * 4 / Math.PI)
  const bearing = (angle % 8 + 8) % 8
  return `${arrows[bearing]} ${name} · ${distance} m ${compass[bearing]}${pathType ? ` · ${pathType}` : ''}`
}

export class IslandTrailLayer {
  private readonly pins = by('island-map-signs')
  private readonly trailKey = by('island-map-trail-key')
  private readonly signKey = by('island-map-sign-key')
  private readonly detail = by('island-map-sign-info')
  private readonly entries: { sign: ChartTrailSign; button: HTMLButtonElement }[] = []
  private route?: Path2D

  load(world: World) {
    this.clear()
    const { paths, signs } = islandTrailChart(world.terrain, world.blockEdits())
    if (paths.length) {
      this.route = new Path2D()
      for (const [[x, z], ...points] of paths) {
        this.route.moveTo(x, z)
        for (const [px, pz] of points) this.route.lineTo(px, pz)
      }
      this.trailKey.hidden = false
    }
    this.signKey.hidden = !signs.length
    for (const sign of signs) {
      const label = sign.directions.map(description).join('   |   ')
      const button = el('button', 'island-map-sign', sign.directions.some(direction => direction.pathType) ? '▲' : '⚑')
      button.type = 'button'
      button.title = label
      button.dataset.mapSign = ''
      button.setAttribute('aria-label', `Wegweiser. ${label}`)
      button.setAttribute('aria-pressed', 'false')
      button.addEventListener('click', () => {
        for (const entry of this.entries) entry.button.setAttribute('aria-pressed', String(entry.button === button))
        this.detail.textContent = label
        this.detail.hidden = false
      })
      this.entries.push({ sign, button })
      this.pins.append(button)
    }
  }

  clear() {
    this.route = undefined
    this.entries.length = 0
    this.pins.replaceChildren()
    this.trailKey.hidden = this.signKey.hidden = this.detail.hidden = true
    this.detail.textContent = ''
  }

  draw(context: CanvasRenderingContext2D, view: ChartViewport) {
    if (this.route) {
      context.save()
      context.translate(...view.project([0, 0]))
      context.scale(view.scale, view.scale)
      context.lineCap = context.lineJoin = 'round'
      context.strokeStyle = '#292419'
      context.lineWidth = 4.6 / view.scale
      context.stroke(this.route)
      context.strokeStyle = '#ffbc78'
      context.lineWidth = 2.25 / view.scale
      context.stroke(this.route)
      context.restore()
    }
    for (const { sign, button } of this.entries) {
      const [left, top] = view.project(sign.point)
      button.hidden = left < 0 || top < 0 || left > view.width || top > view.height
      button.style.left = `${Math.round(left)}px`
      button.style.top = `${Math.round(top)}px`
    }
  }
}
