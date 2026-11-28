import { Block } from '../../block-ids'
import { definePrefab } from '../island/prefab-design'
import { district, doorway, quarters } from './district'
import { canalForum, FORUM_X, FORUM_Z } from './forum'
import { mausoleum } from './mausoleum'
import { gallery } from './vault'

export const FORUM = { x: 12, z: 32 }
const spans = [128, 136, 144] as const
const chapelCounts = [2, 3, 4] as const

export const undercity = definePrefab({
  lore: { stories: [
    'Im tiefsten Gang fand der Nachtwächter eine umgedrehte Grabplatte. Auf der Rückseite hatten die Steinmetze die Namen ihrer Kinder eingeritzt. Er ließ sie so liegen, damit auch die Lebenden dort einen Platz behielten.',
  ] },
  id: 'ossuary-undercity', name: 'Nekropole am Fahlstrom', family: 'undercity', site: 'field',
  landmark: true, underground: true, trimOffset: 0, profile: { width: 144, length: 144, height: 18, groundProbeReach: 8 },
}, p => {
  const hx = p.appearance('Halbbreite', spans), hz = p.appearance('Halblänge', spans)
  const chapels = p.appearance('Seitenkapellen', chapelCounts)
  const firstTrade = quarters.indexOf(p.appearance('Westviertel', quarters))
  const accent = p.appearance('Fries', ['Knochen', 'Runen']) === 'Knochen' ? Block.OssuaryRelief : Block.RunePavement
  const flights = 2 * Math.ceil((p.y + 80 + Math.floor(p.roll(72) * 16)) / 20)
  const y = -10 * flights
  const xs = [FORUM.x - hx + 16, FORUM.x, FORUM.x + hx - 16]
  const zs = [FORUM.z - hz + 16, FORUM.z, FORUM.z + hz - 16]
  for (const x of xs) p.place(gallery, [x, y, zs[0]], zs[2] - zs[0])
  for (const z of zs) p.place(gallery, [xs[0], y, z], xs[2] - xs[0], 3)

  let n = 0
  for (const [i, x] of xs.entries()) for (const [j, z] of zs.entries()) {
    const central = i === 1 && j === 1
    const w = central ? FORUM_X : i === 1 ? 13 + Math.floor(p.roll(82, x, z) * 6) : 16
    const l = central ? FORUM_Z : j === 1 ? 12 + Math.floor(p.roll(83, x, z) * 5) : 16
    if (central) p.place(canalForum, [x, y, z], accent)
    else p.place(district, [x, y, z], { w, l, trade: quarters[(n++ + firstTrade) % 4], accent })
    if (i > 0) p.place(doorway, [x - w, y, z], undefined, 1)
    if (i < 2) p.place(doorway, [x + w, y, z], undefined, 3)
    if (j > 0) p.place(doorway, [x, y, z - l], undefined)
    if (j < 2) p.place(doorway, [x, y, z + l], undefined)
  }
  // Each outer side has two eligible stretches of gallery with space for a chapel.
  const bays = Array.from({ length: 8 }, (_, index) => ({ index, rank: p.roll(96, index) }))
    .sort((a, b) => a.rank - b.rank).slice(0, chapels)
  for (const { index } of bays) {
    const northSouth = index >= 4, half = index % 2, outer = index % 4 < 2 ? 0 : 2
    const along = northSouth ? zs : xs
    const offset = Math.round(along[half] + (along[half + 1] - along[half]) * (.35 + .3 * p.roll(97, index)))
    const x = northSouth ? xs[outer] : offset, z = northSouth ? offset : zs[outer]
    p.place(district, [x, y, z], { w: 10, l: 11, trade: quarters[(firstTrade + index) % 4], accent })
    for (const side of [-1, 1]) {
      if (northSouth) p.place(doorway, [x, y, z + side * 11], undefined)
      else p.place(doorway, [x + side * 10, y, z], undefined, 1)
    }
  }
  mausoleum(p, flights)
  p.place(doorway, [0, y, FORUM.z - FORUM_Z], undefined)
  p.describe('Unterstadtbreite', 2 * hx + 1)
  p.describe('Unterstadtlänge', 2 * hz + 1)
  p.describe('Saalzahl', 9 + chapels)
  p.describe('Sohlhöhe', p.y + y)
})
