import { expeditionResources } from '../items/expedition-resources'
import { Item } from '../world/block-ids'

type Point = readonly [number, number]
type Polygon = readonly [Point, ...Point[]]

function fill(context: CanvasRenderingContext2D, color: string, [first, ...rest]: Polygon) {
  context.beginPath()
  context.moveTo(...first)
  for (const point of rest) context.lineTo(...point)
  context.closePath()
  context.fillStyle = color
  context.fill()
}

export function expeditionIcon(context: CanvasRenderingContext2D, id: number) {
  const resource = expeditionResources.get(id)
  if (!resource) return false
  switch (id) {
    case Item.Sunprism:
      fill(context, '#673d32', [[22, 4], [34, 12], [40, 26], [32, 40], [22, 45], [10, 36], [8, 21], [14, 11]])
      fill(context, resource.color, [[22, 7], [31, 14], [37, 26], [30, 38], [22, 42], [12, 34], [11, 22], [17, 12]])
      fill(context, '#fff0b1', [[22, 7], [25, 22], [16, 32], [11, 22], [17, 12]])
      fill(context, '#d78e52', [[25, 22], [37, 26], [30, 38], [22, 42], [16, 32]])
      break
    case Item.BrinePearl:
      fill(context, '#28454b', [[17, 7], [30, 7], [39, 14], [42, 25], [36, 37], [27, 42], [14, 39], [7, 30], [8, 17]])
      fill(context, resource.color, [[18, 10], [29, 10], [36, 16], [39, 25], [34, 35], [26, 39], [15, 36], [10, 29], [11, 19]])
      fill(context, '#527ea0', [[39, 25], [34, 35], [26, 39], [15, 36], [10, 29], [18, 33], [29, 32]])
      fill(context, '#f7fff2', [[17, 15], [25, 13], [28, 17], [19, 23], [14, 21]])
      break
    case Item.StormRivet:
      fill(context, '#303b57', [[25, 5], [38, 7], [44, 16], [40, 27], [32, 29], [17, 43], [9, 42], [4, 34], [18, 19], [18, 11]])
      fill(context, resource.color, [[26, 8], [36, 10], [41, 17], [37, 24], [29, 25], [16, 39], [10, 39], [8, 34], [23, 19], [21, 13]])
      fill(context, '#c0e3e9', [[26, 8], [36, 10], [33, 13], [25, 16], [21, 13]])
      fill(context, '#547582', [[29, 25], [16, 39], [10, 39], [24, 24]])
      break
  }
  return true
}
