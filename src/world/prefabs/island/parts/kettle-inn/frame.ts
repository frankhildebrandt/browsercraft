import type { PrefabBuilder } from '../../prefab-builder'

export type Bracing = 'Streben' | 'Brustriegel' | 'Fußstreben'

export interface TimberFrame {
  readonly infill: number
  readonly timber: number
  readonly bracing: Bracing
}

/**
 * A storey of half-timbering along one wall. Posts divide the run into fields about three blocks wide;
 * each field gets braces after the frame's pattern and, where `glazed` says so, a window in its middle.
 */
export function frameStorey(p: PrefabBuilder, frame: TimberFrame, run: {
  from: number; to: number; y: number; rows: number
  /** Map a position on the run to the local column of the wall. */
  at: (u: number) => readonly [x: number, z: number]
  glazed?: (field: number, fields: number) => boolean
  pane?: number
}) {
  const { from, to, y, rows, at, glazed = () => false, pane } = run
  const posts = framePosts(from, to)
  for (let field = 0; field < posts.length - 1; field++) {
    const left = posts[field], width = posts[field + 1] - left - 1
    const window = pane !== undefined && width > 0 && glazed(field, posts.length - 1)
    for (let k = 1; k <= width; k++) {
      const [x, z] = at(left + k)
      for (let v = 0; v < rows; v++) {
        const middle = Math.abs(k - (width + 1) / 2) < 1 && v > 0 && v < rows - 1
        p.cell(x, y + v, z, window && middle ? pane : brace(frame.bracing, k, width, v, rows, field)
          ? frame.timber : frame.infill)
      }
    }
  }
  for (const u of posts) {
    const [x, z] = at(u)
    p.box(x, y, z, x, y + rows - 1, z, frame.timber)
  }
}

/** Post positions along a run: both ends and evenly spaced posts between them, about four blocks apart. */
export function framePosts(from: number, to: number) {
  const fields = Math.max(1, Math.round((to - from) / 4))
  return Array.from({ length: fields + 1 }, (_, i) => from + Math.round(i * (to - from) / fields))
}

function brace(bracing: Bracing, k: number, width: number, v: number, rows: number, field: number) {
  switch (bracing) {
    case 'Brustriegel': return v === Math.floor(rows / 2)
    // One diagonal per field, alternating so neighbouring fields lean against each other.
    case 'Streben': {
      const t = (k - .5) / width
      return Math.floor((field % 2 ? 1 - t : t) * rows) === v
    }
    case 'Fußstreben': return v === 0 && (k === 1 || k === width)
  }
}
