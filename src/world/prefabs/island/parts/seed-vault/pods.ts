import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

interface Pod { x: number; z: number; lean: number; stalk: number; radius: number }

/** Cut eight seed ports below the overhanging, star-shaped stigma disc. */
function crown(p: PrefabBuilder, x: number, y: number, z: number, r: number) {
  const reach = r + 1
  for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
    const radius = Math.hypot(dx, dz)
    const spoke = Math.min(Math.abs(dx), Math.abs(dz), Math.abs(Math.abs(dx) - Math.abs(dz)))
    const edge = reach - Math.min(2, spoke * .85)
    if (radius > edge + .2) continue
    if (spoke === 0 && radius >= r * .54 && radius < r - .2) {
      p.box(x + dx, y, z + dz, x + dx, y + 1, z + dz, B.CopperPanel)
    }
    const cap = y + 2 + Number(radius < r * .48)
    p.box(x + dx, y + 2, z + dz, x + dx, cap, z + dz, spoke === 0 ? B.BrassPanel : B.BeatenCopper)
    if (radius >= r - .25 && spoke === 0) p.cell(x + dx, y + 1, z + dz, B.CopperPanel)
  }
  p.cell(x, y + 1, z, B.BrassPanel)
  p.cell(x, y, z, B.QuartzLantern)
}

/** Press the pod from tapering courses of copper and pick out its longitudinal seams. */
function capsule(p: PrefabBuilder, x: number, y: number, z: number, r: number) {
  const waist = [.34, .57, .78, .94, 1, 1, .95, .82, .64]
  const height = r + 5
  for (let layer = 0; layer < height; layer++) {
    const width = r * waist[Math.round(layer * (waist.length - 1) / (height - 1))]
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const radius = Math.hypot(dx, dz)
      if (radius > width + .25 || (layer > 0 && layer < height - 1 && radius < width - 1.5)) continue
      const rib = Math.cos(8 * Math.atan2(dz, dx)) > .88
      p.cell(x + dx, y + layer, z + dz, rib ? B.CopperPanel : B.BeatenCopper)
    }
  }
  crown(p, x, y + height, z, r)
}

/** The stalk bends out of its socket and uncurls one folded verdigris leaf on each side. */
function growPod(p: PrefabBuilder, { x, z, lean, stalk, radius }: Pod) {
  p.post(x, 2, z, B.OxidizedCopper)
  for (let y = 2; y <= stalk; y++) {
    const cx = x + Math.round(lean * (y / stalk) ** 1.6)
    p.box(cx - 1, y, z, cx + 1, y, z, B.OxidizedCopper)
    p.box(cx, y, z - 1, cx, y, z + 1, B.OxidizedCopper)
    if (y === 3 || y === stalk - 1) p.box(cx - 1, y, z - 1, cx + 1, y, z + 1, B.BrassPanel)
  }
  for (const side of [-1, 1]) for (let i = 1; i <= 7; i++) {
    const cx = x + side * i, cz = z + Math.round(i * .58)
    const cy = 3 + Math.round(i * .64 + 1.2 * Math.sin(i * .49)) + Number(side < 0)
    const spread = Math.round(2.2 * Math.sin(Math.PI * i / 7))
    p.box(cx, cy, cz - spread, cx - side, cy, cz + spread, B.OxidizedCopper)
    p.cell(cx, cy + 1, cz, B.CopperPanel)
  }
  capsule(p, x + lean, stalk + 1, z, radius)
}

export function poppyStand(p: PrefabBuilder, twin: boolean) {
  const pods: Pod[] = twin ? [
    { x: -3, z: -6, lean: -4, stalk: 15, radius: 5 }, { x: 3, z: -5, lean: 4, stalk: 12, radius: 5 },
  ] : [
    { x: -5, z: 1, lean: -2, stalk: 6, radius: 3 }, { x: 5, z: -1, lean: 3, stalk: 8, radius: 4 },
    { x: -1, z: -8, lean: -1, stalk: 10, radius: 4 },
  ]
  for (const pod of pods) growPod(p, pod)
}
