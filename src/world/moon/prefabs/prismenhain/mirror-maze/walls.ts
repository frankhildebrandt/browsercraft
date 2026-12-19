import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { pane } from '../../drawing/bearings'
import type { Mineral } from '../minerals'
import { ENTRANCE, inCourt, innermost, isPath, type Cell, type Maze } from './maze'
import { EAST, WEST, cellOf, corner, isWall } from './plan'

/** Every mirror and window sits in the same dark frame. */
export const FRAME = B.BlackfrostIron

/** Runic ice is the only solid block smooth enough to pass for a mirror. */
export const MIRROR = B.Rimeglass
/** The surface of a mirror with the slanted glint that repeats along it. */
export const reflection = (along: number, y: number) => (y + along - WEST) % 4 === 0 ? B.FrostBeacon : MIRROR

export const panes = { Klar: B.ClearBasaltWindow, Violett: B.RootVioletGlass, Türkis: B.TealAbbeyWindow }

interface PassageLook { readonly glass: number; readonly mineral: Mineral }

const inside = (cell: Cell) => isPath(cell) || inCourt(cell)

const fromCourt = (x: number, z: number) => Math.max(Math.abs(x - .5), Math.abs(z - .5))

/** Walls rise in steps from the rim towards the court. */
const wallHeight = (x: number, z: number) => fromCourt(x, z) < 5 ? 7 : 5

/** The cells that meet at a column: one on a path, two at a wall and four where walls cross. */
function cellsAt(x: number, z: number): Cell[] {
  const right = cellOf(x), front = cellOf(z)
  const columns = isWall(x) ? [right, right - 1] : [right], rows = isWall(z) ? [front, front - 1] : [front]
  return columns.flatMap(cx => rows.map((cz): Cell => [cx, cz]))
}

/** Floor, posts and walls of all paths; the way out to the portal stays open. */
export function passages(p: IslandPrefab, maze: Maze, look: PassageLook) {
  for (let x = WEST; x <= EAST; x++) for (let z = WEST; z <= EAST; z++) {
    const cells = cellsAt(x, z)
    if (!cells.some(inside)) continue
    const [[cx, cz]] = cells
    p.cell(x, 0, z, paving(cells[0], look))
    if (cells.every(inCourt)) continue
    if (cells.length === 4) mast(p, x, z, look)
    else if (cells.length === 2 && !maze.connects(cells[0], cells[1])) {
      const outer = !cells.every(inside), lengthwise = isWall(x)
      panel(p, x, z, lengthwise, outer ? 1 : p.roll(30, cx * 2 + Number(lengthwise), cz), look)
    }
  }
  const [left, back] = corner(ENTRANCE)
  p.box(left, 1, back + 2, left + 1, 5, back + 2, B.Air)
}

/** Dark polish that mirrors the walls; round the court it turns bright, so that visitors notice how close they are. */
function paving([x, z]: Cell, { mineral }: PassageLook) {
  const odd = (x + z) % 2 !== 0
  return innermost([x, z]) ? odd ? B.MarbleTiles : mineral.body : odd ? B.PolishedObsidian : B.SlateMosaic
}

/** A slender dark post at a crossing of walls; all of those round the court end in a lamp, and some of the others. */
function mast(p: IslandPrefab, x: number, z: number, { mineral }: PassageLook) {
  const height = wallHeight(x, z), lit = fromCourt(x, z) < 8 || p.roll(40, x, z) < .25
  p.box(x, 1, z, x, height, z, FRAME)
  if (lit) p.cell(x, height, z, mineral.light)
}

/** One block of wall; `kind` from 0 to 1 picks window or mirror. Facing mirrors show the same slanted glint. */
function panel(p: IslandPrefab, x: number, z: number, lengthwise: boolean, kind: number, { glass }: PassageLook) {
  const height = wallHeight(x, z), along = lengthwise ? z : x
  if (kind < .25) p.box(x, 1, z, x, height - 1, z, pane(p, glass, lengthwise))
  else for (let y = 1; y < height; y++) p.cell(x, y, z, reflection(along, y))
  p.cell(x, height, z, B.BasaltHalf)
}
