import { Block as B } from '../block-ids'
import { hashAt } from '../noise'
import type { Place } from './launch-pad'

const accents = [B.StormCopper, B.FunnelPlate, B.OxidizedCopper, B.CoralCeramic, B.BlueCeramic, B.VioletTuff]

/** A lit habitat with an open airlock facing the launch pad and a stepped pressure dome. */
function habitat(put: Place, radius: number, accent: number, high: boolean) {
  const edge = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .64)
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    const reach = edge(x, z)
    if (reach > radius) continue
    put(x, 0, z, B.TinPlate)
    const wall = reach > radius - 1
    if (wall && (z < radius || Math.abs(x) > 1)) {
      put(x, 1, z, B.HullPlate)
      const window = (Math.abs(z) === radius || Math.abs(x) === radius) && Math.abs(x + z) % 4 !== 0
      for (let y = 2; y <= 3; y++) put(x, y, z, window ? B.PromenadeWindow + Number(Math.abs(x) === radius) : B.WhiteStrake)
    }
    if (wall) put(x, 4, z, accent)
    const cap = Math.round(Math.sqrt(1 - (reach / radius) ** 2) * (high ? 4 : 2))
    const rib = x === 0 || z === 0
    for (let y = 5; y <= 5 + cap; y++) {
      if (y === 5 || y >= 4 + cap) put(x, y, z, rib ? B.TinPlate : B.WhiteStrake)
    }
  }
  put(0, 4, 0, B.ElectricLamp)
  put(0, 1, 1 - radius, B.EngineCasting)
  for (const side of [-1, 1]) {
    put(2 * side, 1, 2 - radius, B.FreightCrate)
    put(2 * side, 2, 2 - radius, B.QuartzLantern)
    put(2 * side, 1, radius, accent)
  }
  put(0, high ? 10 : 8, 0, B.FrostBeacon)
}

/** A stepped reflector on a short metal pedestal, with a receiver at the focus. */
function dish(put: Place, roof: number) {
  for (let y = 1; y <= 2; y++) put(0, roof + y, 0, B.EngineCasting)
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) {
    const r = Math.hypot(x, z)
    if (r > 3.5) continue
    const y = roof + (r < 1.5 ? 3 : r < 2.7 ? 4 : 5)
    put(x, y, z, B.WhiteStrake)
    if (r >= 1.5) put(x, y - 1, z, B.TinPlate)
  }
  for (let y = 4; y <= 6; y++) put(0, roof + y, 0, B.IronFence)
  put(0, roof + 7, 0, B.FrostBeacon)
}

/** A control room with a projecting window band and either a dish or three aerials. */
function tower(put: Place, height: number, accent: number, reflector: boolean) {
  for (let y = 0; y <= height + 4; y++) {
    const cabin = y >= height && y < height + 4
    const radius = cabin ? 3 : y < 2 || y === height + 4 ? 2 : 1
    for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
      if (radius > 1 && Math.abs(x) + Math.abs(z) > radius + 1) continue
      const pane = cabin && (y === height + 1 || y === height + 2)
      if (pane && Math.abs(x) < 3 && Math.abs(z) < 3 && Math.abs(x) + Math.abs(z) < 4) continue
      const side = Math.abs(x) === 3 || Math.abs(z) === 3
      put(x, y, z, pane && side ? B.PromenadeWindow + Number(Math.abs(x) === 3) : y === height || y === 1 ? accent :
        y === height + 3 || y === 0 ? B.HullPlate : B.WhiteStrake)
    }
  }
  put(0, height + 2, 0, B.ElectricLamp)
  if (reflector) return dish(put, height + 4)
  for (let x = -1; x <= 1; x++) for (let i = 0; i < (x ? 2 : 5); i++) put(x, height + 5 + i, 0, B.IronFence)
  put(0, height + 10, 0, B.FrostBeacon)
}

/** Parallel photovoltaic banks on short metal trestles. */
function arrays(put: Place, rows: number) {
  for (let row = 0; row < rows; row++) {
    const z = row * 5 - 4
    for (const x of [-3, 3]) for (let y = 0; y < 3; y++) put(x, y, z, B.EngineCasting)
    for (let x = -5; x <= 5; x++) {
      put(x, 2, z, B.TinPlate)
      for (let step = -1; step <= 1; step++) put(x, 3, z + step, B.SolarPanel)
    }
  }
}

/** Seed the footprint, room dimensions, colour bands and skyline independently of the rocket. */
export function lunarBase(put: Place, seed: number) {
  const roll = (slot: number, range: number) => Math.floor(hashAt(slot, 9641, 0, seed) * range)
  const accent = accents[roll(0, accents.length)]
  const side = roll(1, 2) ? 1 : -1
  const distance = 13 + roll(2, 3)
  const radius = 4 + roll(3, 3)
  const towerZ = roll(4, 7) - 6
  const east: Place = (x, y, z, id) => put(side * (distance + x), y, z + towerZ, id)
  const west: Place = (x, y, z, id) => put(-side * (distance + x), y, z, id)
  for (let i = 6; i <= distance; i++) for (let j = -1; j <= 1; j++) {
    const floor = j ? B.TinPlate : accent
    put(j, 0, -i, floor)
    put(i * side, 0, j, floor)
    put(-i * side, 0, j, floor)
  }
  for (let z = -2; z >= towerZ; z--) for (let x = -1; x <= 1; x++) {
    put(side * distance + x, 0, z, x ? B.TinPlate : accent)
  }
  habitat((x, y, z, id) => put(x, y, z - distance - 2, id), radius, accent, roll(5, 2) === 1)
  tower(east, 5 + roll(6, 6), accent, roll(9, 2) === 1)
  if (roll(7, 2)) {
    habitat((x, y, z, id) => west(-z, y, x, id === B.PromenadeWindow || id === B.PromenadeWindow + 1 ? id ^ 1 : id),
      4 + roll(8, 2), accent, false)
    arrays((x, y, z, id) => west(x, y, z - 11, id), 2)
  } else arrays(west, 3)
}
