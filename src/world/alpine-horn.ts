import type { MountainPoint } from 'slop3.js/terrain/ridge'

/** Three glacial faces meet in a summit and extend down the mountain as arêtes. */
export class AlpineHorn {
  readonly rise: number
  private readonly radius: number
  private readonly faces: readonly MountainPoint[]

  constructor(mountainHeight: number, mountainRadius: number, character: number, angle: number) {
    this.rise = mountainHeight * (.17 + .18 * character)
    this.radius = Math.min(mountainRadius * (.24 + .09 * character), this.rise * 1.8)
    this.faces = Array.from({ length: 3 }, (_, face) => {
      const direction = angle + face * Math.PI * 2 / 3
      return [Math.cos(direction), Math.sin(direction)]
    })
  }

  height(along: number, across: number) {
    const x = along < 0 ? along * .77 : along
    if (Math.abs(x) >= this.radius * 2 || Math.abs(across) >= this.radius * 2) return 0
    let faceDistance = 0
    for (const [nx, nz] of this.faces) faceDistance = Math.max(faceDistance, x * nx + across * nz)
    return this.rise * Math.max(0, 1 - faceDistance / this.radius)
  }
}
