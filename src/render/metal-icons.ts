import { ingots } from '../world/metalworking'
import { itemInfo } from '../items/catalog'
import { woodVariantOf } from '../world/wood-species'

type Point = [number, number]
function fill(context: CanvasRenderingContext2D, color: string, points: Point[]) {
  context.fillStyle = color
  context.beginPath()
  context.moveTo(...points[0])
  for (const point of points.slice(1)) context.lineTo(...point)
  context.closePath()
  context.fill()
}

export function metalIcon(context: CanvasRenderingContext2D, id: number): boolean {
  const metal = ingots.find(item => item.id === id)
  if (metal) {
    fill(context, metal.color, [[5, 27], [12, 15], [35, 12], [43, 22], [41, 32], [12, 37], [5, 33]])
    fill(context, '#ffffff87', [[5, 27], [12, 15], [35, 12], [43, 22], [13, 28]])
    fill(context, '#00000052', [[13, 28], [43, 22], [41, 32], [12, 37]])
    return true
  }
  const item = itemInfo(id)
  const tool = item?.tool
  if (!tool) return false
  fill(context, '#805438', [[6, 38], [11, 43], [35, 20], [30, 15]])
  fill(context, woodVariantOf(id)?.color ?? '#cf9c69', [[6, 38], [8, 40], [32, 17], [30, 15]])
  const shape: Record<typeof tool.kind, Point[]> = {
    pick: [[13, 8], [24, 6], [33, 11], [39, 21], [39, 33], [35, 28], [31, 19], [23, 13]],
    axe: [[19, 7], [25, 4], [41, 15], [42, 26], [35, 33], [25, 20], [16, 14]],
    shovel: [[25, 13], [34, 6], [41, 7], [42, 14], [37, 25], [30, 24]],
    hoe: [[19, 9], [25, 6], [41, 15], [43, 26], [39, 29], [34, 20], [23, 16]],
    firestarter: [[24, 13], [34, 7], [42, 13], [41, 21], [33, 26], [27, 22]],
  }
  fill(context, item.color, shape[tool.kind])
  fill(context, '#ffffff71', [shape[tool.kind][0], shape[tool.kind][1], shape[tool.kind][2], [30, 14]])
  return true
}
