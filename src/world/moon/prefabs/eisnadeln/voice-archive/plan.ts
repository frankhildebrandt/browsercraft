/** Heights and radii of the hollow needle. Everything turns around the local axis; the entrance faces local +Z. */
export const NEEDLE = {
  /** Floor block of the lookout gallery and of the spire above it, and the highest course of the tip. */
  gallery: 45, spire: 52, tip: 82,
  /** Where the tip broke off on some moons. */
  fracture: 69,
  /** Clear radius inside and the outer radius at the foot and under the gallery. */
  room: 5.6, foot: 12, neck: 7.2,
  /** Outer edge of the balconies. */
  walk: 10.4,
} as const

/** Whether a wall opens to one of the four balconies; the ribs stand between them and run up unbroken. */
export const opensOut = (panel: number) => panel % 2 === 0

/** Whether a column belongs to the lookout, its inner floor or a balcony. */
export function onLookout(x: number, z: number) {
  const { radius, panel, toRib } = facet(x, z)
  return radius <= NEEDLE.room || (opensOut(panel) && radius < NEEDLE.walk && toRib >= .8)
}

/** Half the width of the visitors' passage, and the reach of the petals that stand round the needle. */
export const PASSAGE = 1
export const FLOWER = 21

const PANELS = 8
const PANEL_ANGLE = Math.PI * 2 / PANELS

/** Outer radius of the needle without its ribs: a swelling foot, a slender shaft and a concave spire. */
export function outerRadius(y: number) {
  const { gallery, spire, tip, foot, neck } = NEEDLE
  if (y < spire) return neck + (foot - neck) * Math.max(0, 1 - y / gallery) ** 1.5
  return neck * Math.max(0, 1 - (y - spire) / (tip - spire)) ** 1.2
}

/** The wall panel of a column, its distance from the panel's middle line and from the nearest rib. */
export function facet(x: number, z: number) {
  const radius = Math.hypot(x, z), turn = Math.atan2(x, z) / PANEL_ANGLE
  const panel = Math.round(turn), offset = turn - panel
  return {
    radius, panel: (panel + PANELS) % PANELS,
    across: Math.sin(offset * PANEL_ANGLE) * radius,
    toRib: Math.sin((.5 - Math.abs(offset)) * PANEL_ANGLE) * radius,
  }
}
