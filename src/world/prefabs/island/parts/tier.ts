import type { PrefabBuilder } from '../prefab-builder'

interface TierOptions {
  halfWidth: number
  height: number
}

export function tier(p: PrefabBuilder, { halfWidth, height }: TierOptions) {
  for (let y = 1; y <= height; y++) {
    const w = Math.max(0, halfWidth - Math.floor(y * (halfWidth + 1) / (height + 1)))
    p.box(-w, y, -w, w, y, w, y === height ? p.palette.trim : p.palette.stone)
  }
}
