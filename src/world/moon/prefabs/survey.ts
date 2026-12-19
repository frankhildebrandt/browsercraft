import type { TerrainHeight } from '../../prefabs/island/prefab-builder'

/** Highest step that counts as walkable. A lunar jump would manage three, but nobody should depend on it. */
const LEDGE = 2
const EYE = 2
/** Spots round the station from which a landmark should show. */
const LOOKOUTS = 8
const LOOKOUT_DISTANCE = 34

/** The natural heights of a whole moon, with the ground visitors can walk to from the station and return from. */
export class LunarSurvey {
  private readonly heights: Int16Array
  private readonly trodden: Uint8Array

  constructor(private readonly natural: TerrainHeight, private readonly half: number) {
    const width = half * 2
    this.heights = Int16Array.from({ length: width * width }, (_, i) => natural(i % width - half, Math.floor(i / width) - half))
    const outward = this.flood((from, to) => to - from <= LEDGE)
    const homeward = this.flood((from, to) => from - to <= LEDGE)
    this.trodden = outward.map((reached, i) => reached & homeward[i])
  }

  height(x: number, z: number) {
    return this.covers(x, z) ? this.heights[this.address(x, z)] : this.natural(x, z)
  }

  /** Whether a visitor can walk here from the station and back again. */
  reachable(x: number, z: number) { return this.covers(x, z) && this.trodden[this.address(x, z)] === 1 }

  /** How many of the lookouts round the station lose sight of a point behind a hill. */
  hiddenFrom(x: number, y: number, z: number) {
    let hidden = 0
    for (let i = 0; i < LOOKOUTS; i++) {
      const angle = i / LOOKOUTS * Math.PI * 2
      if (!this.sees(Math.round(LOOKOUT_DISTANCE * Math.cos(angle)), Math.round(LOOKOUT_DISTANCE * Math.sin(angle)), x, y, z)) hidden++
    }
    return hidden
  }

  private sees(fromX: number, fromZ: number, x: number, y: number, z: number) {
    const eye = this.height(fromX, fromZ) + EYE, steps = Math.ceil(Math.hypot(x - fromX, z - fromZ) / 2)
    for (let step = 1; step < steps; step++) {
      const t = step / steps
      if (this.height(Math.round(fromX + (x - fromX) * t), Math.round(fromZ + (z - fromZ) * t)) > eye + (y - eye) * t) return false
    }
    return true
  }

  private flood(passable: (from: number, to: number) => boolean) {
    const { heights, half } = this, width = half * 2
    const reached = new Uint8Array(heights.length), start = this.address(0, 0), queue = [start]
    reached[start] = 1
    for (const cell of queue) {
      const x = cell % width
      for (const next of [x > 0 ? cell - 1 : cell, x < width - 1 ? cell + 1 : cell, cell - width, cell + width]) {
        if (heights[next] === undefined || reached[next] || !passable(heights[cell], heights[next])) continue
        reached[next] = 1
        queue.push(next)
      }
    }
    return reached
  }

  private covers(x: number, z: number) { return x >= -this.half && x < this.half && z >= -this.half && z < this.half }
  private address(x: number, z: number) { return x + this.half + (z + this.half) * this.half * 2 }
}
