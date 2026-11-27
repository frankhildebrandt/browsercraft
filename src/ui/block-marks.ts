import { el } from './elements'
import type { BlockCollection } from './material-progress'

const SVG = 'http://www.w3.org/2000/svg'
const shapes = {
  seen: ['M1.5 8Q8 1.5 14.5 8Q8 14.5 1.5 8Z', 'M6.2 8a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0Z'],
  mined: ['M2.5 6.5Q8 1 13.5 6.5', 'M8 4l4.5 10'],
} as const
const labels = { seen: 'gesehen', mined: 'abgebaut' } as const
type Mark = keyof typeof shapes

/** A small stroked icon with a German tooltip for a seen or mined block. */
function mark(kind: Mark) {
  const node = el('span', `block-mark block-mark-${kind}`)
  node.title = labels[kind]
  const icon = document.createElementNS(SVG, 'svg')
  icon.setAttribute('viewBox', '0 0 16 16')
  icon.setAttribute('aria-hidden', 'true')
  for (const d of shapes[kind]) {
    const path = document.createElementNS(SVG, 'path')
    path.setAttribute('d', d)
    icon.append(path)
  }
  node.append(icon)
  return node
}

/** German status of a block kind for tooltips and screen readers. */
export function blockStatus(id: number, { seen, mined }: BlockCollection) {
  if (!seen.has(id)) return 'noch nicht gesehen'
  return mined.has(id) ? `${labels.seen} · ${labels.mined}` : labels.seen
}

/** The eye and pickaxe marks of a kind, or nothing for an unseen one. */
export function blockMarks(id: number, { seen, mined }: BlockCollection) {
  const marks = el('span', 'block-marks')
  if (seen.has(id)) marks.append(mark('seen'))
  if (mined.has(id)) marks.append(mark('mined'))
  return marks
}
