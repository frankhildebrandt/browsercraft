import { Block as B, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { COURT, FAN, PRISM, RING, STAIR_FOOT, nicheAt, onCourt } from './plan'

/** The seven colours from left to right. */
const colours = [B.CoralCeramic, B.Terracotta, B.OchreTile, B.GreenCeramic, B.OxidizedCopper, B.BlueCeramic, B.MageRoofTile]
/** What the Stillen set up at the end of each colour; the sixth niche holds the treasure instead. */
const exhibits = [B.FanCoral, B.Sunlens, B.PearlShell, B.GlowMoss, B.WeatherGlass, undefined, B.LeyLight]

/**
 * The beam from the lower edge of the lens, a slanted rod of light between the pupil and the prism.
 * Lamps carry nothing in mid-air, so every lamp rests on a step of rune ice that leans on the lamp before it.
 */
export function beam(p: PrefabBuilder) {
  for (let y = PRISM.y + 1, z = PRISM.z; z > RING.z + 1; y++, z--) {
    p.cell(0, y, z, B.Rimeglass)
    p.cell(0, y + 1, z, B.FrostBeacon)
  }
  p.box(-1, 1, PRISM.z - 1, 1, 1, PRISM.z + 1, B.SilverRelief)
  p.box(-1, 2, PRISM.z, 1, 2, PRISM.z, B.Rimeglass)
  p.box(0, 2, PRISM.z, 0, PRISM.y, PRISM.z, B.Rimeglass)
}

/** Dark polished paving; seven bands widen on it from the prism to their niches. */
export function court(p: IslandPrefab) {
  for (let x = -COURT; x <= COURT; x++) for (let z = STAIR_FOOT; z <= PRISM.z + COURT; z++) {
    if (!onCourt(x, z)) continue
    const r = Math.hypot(x, z - PRISM.z), angle = Math.atan2(x, z - PRISM.z) / FAN.step
    const index = Math.round(angle)
    const band = Math.abs(index) <= 3 && r > 1.5 && Math.abs(angle - index) < .34
    if (band) p.cell(x, 0, z, colours[index + 3])
    else if (r < COURT - 1 || p.roll(60, x, z) > .3) p.cell(x, 0, z, Math.round(r) % 6 === 5 ? B.BlackfrostIron : B.PolishedObsidian)
  }
}

/** A silver floor with a cluster of crystals round its back, which falls away from the tallest one in uneven steps. */
function niche(p: PrefabBuilder, { colour, index, spire }: { colour: number; index: number; spire: number }) {
  const angle = index * FAN.step, sin = Math.sin(angle), cos = Math.cos(angle)
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) {
    const r = Math.hypot(x, z), back = x * sin + z * cos, across = x * cos - z * sin
    if (r < 1.5) p.cell(x, 0, z, B.SilverRelief)
    else if (r <= 3.2 && back > .4) {
      const lean = across > 0 ? 1.4 : 2.2
      p.box(x, 1, z, x, Math.max(1, Math.round(spire - Math.abs(across) * lean - Math.abs(r - 2) * 2)), z, colour)
    }
  }
  p.cell(Math.round(sin * 2), 2, Math.round(cos * 2), B.FrostBeacon)
}

/** Two low crystals beside the path from the avenue; between them the view to the prism stays open. */
function gateway(p: PrefabBuilder, colour: number) {
  for (const x of [-3, 3]) for (const [z, height] of [[-1, 2], [0, 5], [1, 3]]) p.box(x, 1, z, x, height, z, colour)
  p.box(-1, 0, -1, 1, 0, 1, B.SilverRelief)
}

/** Seven colours close the court in an arc; visitors enter through the middle one. */
export function niches(p: IslandPrefab) {
  for (const [i, colour] of colours.entries()) {
    const index = i - 3, { x, z } = nicheAt(index)
    if (index) p.place(niche, [x, 0, z], { colour, index, spire: 6 + Math.round(p.roll(80 + i) * 3) })
    else p.place(gateway, [x, 0, z], colour)
    const exhibit = exhibits[i]
    if (exhibit) p.cell(x, 1, z, exhibit)
    else p.treasure(x, 1, z, [{ id: Item.Sunprism, count: 2 }, { id: Item.Diamond, count: 2 }, { id: Item.Crystal, count: 6 }])
  }
}
