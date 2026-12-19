import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane } from '../../drawing/bearings'
import { FRONT, HALL, vault } from './plan'

interface Cladding { readonly sheet: number; readonly patch: number }

/** Bays between the ribs are three blocks wide; the one in the middle has sagged by a block. */
const BAY = 4
/** Row between the machines and the front wall, laid out with linoleum. */
const AISLE = 3
const isRib = (x: number) => (x - HALL.west) % BAY === 0
const sag = (x: number) => x > HALL.west + 2 * BAY && x < HALL.west + 3 * BAY ? 1 : 0

/** A riveted barrel vault on ochre ribs, sealed where it gave way. */
export function turbineHall(p: PrefabBuilder, { sheet, patch }: Cladding) {
  p.box(HALL.west, 0, HALL.axis - HALL.half, HALL.east, 0, FRONT, B.GraphiteClinker)
  p.box(HALL.west + 1, 0, HALL.axis + AISLE - 1, HALL.east - 1, 0, HALL.axis + AISLE + 1, B.Linoleum)
  for (let x = HALL.west; x <= HALL.east; x++) bay(p, x, sag(x) ? patch : sheet)
  for (const x of [HALL.west, HALL.east]) gable(p, x)
  door(p)
  p.place(serviceDoor, [HALL.service, 0, HALL.axis - HALL.half], undefined, 2)
  for (let x = HALL.west + BAY / 2; x < HALL.east; x += BAY) if (!sag(x)) for (const row of [0, AISLE]) {
    p.cell(x, vault(row) - 1, HALL.axis + row, B.ElectricLamp)
  }
}

/** One slice of wall and roof. Ribs stand a block proud of the sheets and reach a block below them to hold the sagging ones. */
function bay(p: PrefabBuilder, x: number, sheet: number) {
  const rib = isRib(x)
  for (let row = -HALL.half; row <= HALL.half; row++) {
    const top = vault(row) - sag(x), next = vault(Math.abs(row) + 1) - sag(x), z = HALL.axis + row
    p.box(x, Math.abs(row) === HALL.half ? 1 : Math.min(top, next + 1) - Number(rib), z, x, top, z, rib ? B.FunnelPlate : sheet)
    if (rib) p.cell(x, top + 1, z, B.FunnelPlate)
  }
  for (const z of [HALL.axis - HALL.half, FRONT]) {
    p.cell(x, 1, z, B.BoilerShell)
    if (!rib && x !== HALL.door) p.cell(x, 3, z, pane(p, B.PromenadeWindow))
  }
}

/** A round window in a steel frame closes each end. */
function gable(p: PrefabBuilder, x: number) {
  for (let row = 1 - HALL.half; row < HALL.half; row++) {
    const z = HALL.axis + row
    p.box(x, 1, z, x, vault(row), z, B.BoilerShell)
    const half = 2 - Math.max(0, Math.abs(row) - 1)
    if (half >= 0 && Math.abs(row) < 4) p.box(x, 5 - half, z, x, 5 + half, z, pane(p, B.PromenadeWindow, true))
  }
}

function door(p: PrefabBuilder) {
  p.box(HALL.door - 2, 1, FRONT, HALL.door + 2, 4, FRONT, B.FunnelPlate)
  p.box(HALL.door - 1, 1, FRONT, HALL.door + 1, 3, FRONT, B.Air)
  p.box(HALL.door - 1, 0, FRONT + 1, HALL.door + 1, 0, 14, B.SteelGrating)
  for (const x of [HALL.door - 2, HALL.door + 2]) p.cell(x, 1, FRONT + 1, B.CopperLantern)
  p.access(HALL.door, 15)
}

/** The back door beside the boilers faces the station. A lit grating leads up to it. */
function serviceDoor(p: PrefabBuilder) {
  p.box(-2, 1, 0, 1, 4, 0, B.FunnelPlate)
  p.box(-1, 1, 0, 0, 3, 0, B.Air)
  p.box(-1, 0, 1, 0, 0, 7, B.SteelGrating)
  for (const x of [-2, 1]) p.cell(x, 1, 1, B.CopperLantern)
  p.access(0, 8)
}
