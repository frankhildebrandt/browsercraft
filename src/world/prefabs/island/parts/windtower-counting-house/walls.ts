import { Block as B } from '../../../../block-ids'
import { acacia, woodVariant } from '../../../../wood-species'
import { stoneApproach } from '../entrance-steps'
import { COURT, HOUSE, UPPER, type CountingStyle, type HouseFrame } from './plan'

export const acaciaWindow = woodVariant(B.OakWindow, acacia)
/** Limewash covers everything that carries a load. Its feet stay bare coral stone. */
export const PIER = B.Limewash
const PLINTH = B.LimestoneAshlar
const BAY = 5

/** Pale piers carry the house. Plastered fields, set back by one block, fill the bays between them. */
export function courtHouse(f: HouseFrame, style: CountingStyle) {
  const { x: w, z: d, roof } = HOUSE
  for (let x = -w; x <= w; x++) for (let z = -d; z <= d; z++) {
    f.post(x, 0, z, Math.abs(x) <= COURT.x && Math.abs(z) <= COURT.z ? B.TravertineTile : B.IvoryTile)
  }
  f.box(-w, 1, -d, w, roof, d, style.infill)
  f.box(-w + 1, 1, -d + 1, w - 1, roof - 1, d - 1, B.Air)
  roofDeck(f)
  for (const s of [-1, 1]) {
    f.box(s * w, 1, -d, s * w, 1, d, PLINTH)
    f.box(-w, 1, s * d, w, 1, s * d, PLINTH)
    for (const z of [-d, d]) f.box(s * w, 2, z, s * w, roof - 1, z, PIER)
    for (const z of [-BAY, 0, BAY]) pier(f, s * (w + 1), z)
    for (const x of [-6, -3, 3, 6]) pier(f, x, s * (d + 1))
    f.box(s * w, roof, -d, s * w, roof, d, B.ShellRelief)
    f.box(-w, roof, s * d, w, roof, s * d, B.ShellRelief)
    for (const z of [-8, -7, -3, -2, 2, 3, 7, 8]) f.box(s * w, 2, z, s * w, 3, z, f.pane(acaciaWindow, 'z'))
    for (const x of [-7, -5, -4, 4, 5, 7]) f.box(x, 2, s * d, x, 3, s * d, f.pane(acaciaWindow, 'x'))
  }
  courtWalls(f, style)
  entrance(f)
  stoneApproach(f.p, d + 2, { tread: B.MarbleStairs, footing: PLINTH })
}

/** A pier that stands proud of the wall and ends in a small pinnacle above the parapet. */
function pier(f: HouseFrame, x: number, z: number) {
  f.post(x, 0, z, PLINTH)
  f.cell(x, 1, z, PLINTH)
  f.box(x, 2, z, x, HOUSE.roof + 1, z, PIER)
  f.cell(x, HOUSE.roof + 2, z, B.MarbleHalf)
}

/** A walkable roof round the open court with a parapet outside and a railing inside. */
function roofDeck(f: HouseFrame) {
  const { x: w, z: d, roof } = HOUSE
  f.box(-w + 1, roof, -d + 1, w - 1, roof, d - 1, B.TravertineTile)
  f.box(-COURT.x, roof, -COURT.z, COURT.x, roof, COURT.z, B.Air)
  for (const z of [-8, -6, 6, 8]) f.box(-w + 1, roof - 1, z, w - 1, roof - 1, z, B.AcaciaLog)
  for (const z of [-3, 0, 3]) for (const s of [-1, 1]) f.box(s * (COURT.x + 2), roof - 1, z, s * (w - 1), roof - 1, z, B.AcaciaLog)
  for (const s of [-1, 1]) {
    f.box(s * w, roof + 1, -d, s * w, roof + 1, d, B.ShellRelief)
    f.box(-w, roof + 1, s * d, w, roof + 1, s * d, B.ShellRelief)
  }
  const rim = { x: COURT.x + 1, z: COURT.z + 1 }
  for (const x of [-rim.x, rim.x]) f.box(x, roof + 1, -rim.z, x, roof + 1, COURT.z, B.CopperFence)
  f.box(-rim.x, roof + 1, -rim.z, rim.x, roof + 1, -rim.z, B.CopperFence)
}

/** Round the court the walls dissolve into doors and tall windows, so every wing takes its light from there. */
function courtWalls(f: HouseFrame, { infill }: CountingStyle) {
  const { x, z } = { x: COURT.x + 1, z: COURT.z + 1 }
  const top = HOUSE.roof - 1
  for (const s of [-1, 1]) {
    f.box(s * x, 1, -z, s * x, top, z, infill)
    for (const at of [-z, -1, 1, z]) f.box(s * x, 1, at, s * x, top, at, PIER)
    for (const at of [-4, -3, -2, 2, 3, 4]) f.box(s * x, 1, at, s * x, 3, at, f.pane(acaciaWindow, 'z'))
    f.box(s * x, 1, 0, s * x, 3, 0, B.Air)
    f.box(s * x, 1, z, s * (HOUSE.x - 1), top, z, infill)
    f.box(s * (x + 2), 1, z, s * (x + 3), 3, z, B.Air)
  }
  f.box(-COURT.x, 1, z, COURT.x, top, z, infill)
  for (const at of [-2, 2]) f.box(at, 1, z, at, top, z, PIER)
  f.box(-1, 1, z, 1, 3, z, B.Air)
  // The rear wing is an open loggia on quartz pillars.
  f.box(-COURT.x, top, -z, COURT.x, top, -z, B.ShellRelief)
  for (const at of [-1, 1]) f.box(at, 1, -z, at, top - 1, -z, B.QuartzPillar)
  f.box(x + 1, 1, -z, HOUSE.x - 1, top, -z, infill)
  f.box(x + 2, 1, -z, x + 3, 3, -z, B.Air)
}

/** The street door: a quartz frame between the two middle piers, with lanterns hung under its lintel. */
function entrance(f: HouseFrame) {
  const { z: d } = HOUSE
  for (const x of [-1, 0, 1]) f.post(x, 0, d + 1, PLINTH)
  for (const x of [-2, 2]) {
    f.post(x, 0, d + 1, PLINTH)
    f.box(x, 1, d, x, 4, d + 1, B.QuartzPillar)
  }
  f.box(-2, 5, d + 1, 2, 5, d + 1, B.ShellRelief)
  f.box(-1, 1, d, 1, 4, d, B.Air)
  f.box(-1, 4, d, 1, 4, d, B.ShellRelief)
  f.cell(0, 4, d + 1, B.HangingLantern)
}

/** The reception room over the entrance wing: a band of windows with coloured panes above them. */
export function upperMajlis(f: HouseFrame, { infill, glass }: CountingStyle) {
  const { x: w, z0, z1, roof } = UPPER, floor = HOUSE.roof
  f.box(-w, floor + 1, z0, w, roof - 1, z1, infill)
  f.box(-w + 1, floor + 1, z0 + 1, w - 1, roof - 1, z1 - 1, B.Air)
  f.box(-w + 1, floor, z0 + 1, w - 1, floor, z1 - 1, B.AcaciaBoards)
  f.box(-w, roof, z0, w, roof, z1, B.ShellRelief)
  f.box(-w + 1, roof, z0 + 1, w - 1, roof, z1 - 1, B.TravertineTile)
  const bay = (x: number, z: number, along: 'x' | 'z', pierced: boolean) => {
    if (!pierced) return f.box(x, floor + 1, z, x, roof - 1, z, PIER)
    f.cell(x, floor + 2, z, f.pane(acaciaWindow, along))
    f.box(x, floor + 3, z, x, floor + 4, z, f.pane(glass, along))
  }
  for (const z of [z0, z1]) for (let x = -w; x <= w; x++) bay(x, z, 'x', Math.abs(x) % 3 !== 1)
  for (const x of [-w, w]) for (let z = z0 + 1; z < z1; z++) bay(x, z, 'z', z === z0 + 2 || z === z0 + 3)
  for (let x = -w; x <= w; x += 2) for (const z of [z0, z1]) f.cell(x, roof + 1, z, B.MarbleHalf)
  for (const x of [-w, w]) for (const z of [z0 + 2, z0 + 3]) f.cell(x, roof + 1, z, B.MarbleHalf)
  f.box(w - 1, floor + 1, z0, w - 1, floor + 3, z0, B.Air)
}
