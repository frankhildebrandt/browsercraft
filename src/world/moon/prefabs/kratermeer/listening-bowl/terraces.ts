import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { eachInDisc } from '../../drawing/disc'
import { RIM, RISE, SHOULDER, STAGE, TIERS, TIER_DEPTH, TIER_RISE, ivory, terrace } from './plan'

const SKIN = 3

/** Lay the terraces into the crater: dark risers, worn treads and an ivory ring along every edge. */
export function terraces(p: PrefabBuilder, stone: number) {
  eachInDisc(Math.floor(RIM), (x, z) => {
    const distance = Math.hypot(x, z), top = terrace(distance), ground = p.ground(x, z)
    p.box(x, Math.min(ground, top - SKIN), z, x, top, z, stone)
    if (ground > top) p.box(x, top + 1, z, x, ground, z, B.Air)
    const edge = terrace(distance - 1) < top
    p.cell(x, top, z, edge ? ivory : top ? B.SlateMosaic : stone)
  })
  stage(p)
  shoulder(p)
}

/** Ripples of ivory on the stage around the grille that breathes into the chamber below. */
function stage(p: PrefabBuilder) {
  eachInDisc(Math.floor(STAGE), (x, z) => {
    if (Math.round(Math.hypot(x, z)) % 2) p.cell(x, 0, z, ivory)
  })
}

/** Cut or bank up loose scree so that no cliff stands behind the rim. */
function shoulder(p: PrefabBuilder) {
  eachInDisc(SHOULDER, (x, z) => {
    const distance = Math.hypot(x, z)
    if (distance <= RIM) return
    const ground = p.ground(x, z), slope = Math.ceil(distance - RIM)
    const level = Math.max(RISE - slope, Math.min(RISE + slope, ground))
    if (level < ground) p.box(x, level + 1, z, x, ground, z, B.Air)
    if (level !== ground) p.box(x, Math.min(ground + 1, level), z, x, level, z, B.PaleScree)
  })
}

/** A stair down through the terraces on the front axis, with lamps set into the cheeks. */
export function aisle(p: PrefabBuilder, stone: number) {
  for (let tier = 0; tier < TIERS; tier++) {
    const z = Math.ceil(STAGE) + tier * TIER_DEPTH, y = tier * TIER_RISE
    for (let step = 1; step <= TIER_RISE; step++) {
      p.box(-1, y, z + step - 1, 1, y + step - 1, z + step - 1, stone)
      p.box(-1, y + step, z + step - 1, 1, y + step, z + step - 1, turned(p, B.MarbleStairs, Side.front))
      p.box(-1, y + step + 1, z + step - 1, 1, y + TIER_RISE, z + step - 1, B.Air)
    }
    for (const x of [-2, 2]) p.cell(x, y + TIER_RISE, z, B.QuartzLantern)
  }
}

/** Two lit posts where the path leaves the open ground. */
export function gateposts(p: PrefabBuilder) {
  const z = Math.ceil(RIM)
  for (const x of [-2, 2]) {
    p.post(x, RISE + 2, z, ivory)
    p.cell(x, RISE + 3, z, B.QuartzLantern)
  }
}

/** Jorin Falk measured the silence from here, clear of any rib that might come down, and left his seat behind. */
export function falksSeat(p: PrefabBuilder) {
  p.cell(8, 5, -6, B.WickerStool)
  p.cell(7, 5, -7, B.FreightCrate)
  p.cell(7, 6, -7, B.WeatherGlass)
  p.cell(9, 5, -4, B.SurveyStone)
}
