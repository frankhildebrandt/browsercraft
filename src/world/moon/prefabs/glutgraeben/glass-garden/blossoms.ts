import { Block as B } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import { inDisc } from '../../../../prefabs/island/parts/glass-bud/plan'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { eachInDisc } from '../../drawing/disc'
import { line } from '../../drawing/line'
import { limb, type Joint } from '../limb'

/** Smooth glass for the petals and the drops of a second colour that melted on at their tips. */
export interface Melting { readonly body: number; readonly tip: number }
/** A blossom always has a warm heart. */
interface Blossom extends Melting { readonly height: number }

const STALK = B.Serpentine
const HEART = B.Glow
/** Glowing glass cannot carry its neighbours, so a vein of plain glass runs through every petal. */
const VEIN = B.Rimeglass

/** A swaying stalk of dark green glass with two leaves. It ends at the local axis. */
function stalk(p: PrefabBuilder, height: number, bow = 1.5) {
  const middle = height * .55
  limb(p, [[0, 0, 0, 1.3], [bow, middle, 0, 1], [0, height, 0, 1]], STALK)
  limb(p, [[0, 1, 0, 1], [-2.5, 3, 1, 1.1], [-4.5, 3, 1.5, .95]], STALK)
  limb(p, [[bow, middle - 2, 0, 1], [bow + 2.5, middle, -.5, 1.1], [bow + 4, middle - .5, -1, .95]], STALK)
}

/** Petals of a daisy, their length from its heart and where their second colour begins. */
const RAYS = 8
const DAISY = 7.5
const DAISY_TIP = 5.4

/** The tallest blossom turns its round face with eight long petals to the visitors. */
export function daisy(p: PrefabBuilder, { height, body, tip }: Blossom) {
  const middle = height - DAISY
  stalk(p, middle, 2)
  for (let ray = 0; ray < RAYS; ray++) {
    const angle = ray / RAYS * Math.PI * 2, [x, y] = [Math.sin(angle), Math.cos(angle)]
    const along = (reach: number, z: number, radius: number): Joint => [x * reach, middle + y * reach, z, radius]
    limb(p, [along(2, 1, .95), along(5, 1.6, 1.5)], body)
    limb(p, [along(DAISY_TIP, 1.5, 1.4), along(DAISY, 1, .95)], tip)
    for (const at of line([0, Math.round(middle), 1], [Math.round(x * 7), Math.round(middle + y * 7), 1])) p.cell(...at, VEIN)
  }
  limb(p, [[0, middle, 0, 2.3], [0, middle, 2, 2.3]], B.GoldFiligree)
  limb(p, [[0, middle, 1.5, 1.6], [0, middle, 3.4, 1.6]], HEART)
}

/** Visit the wall of a hollow bowl row by row. Each row reaches in over the one before it, so that their cells share faces. */
function eachInBowl(radii: readonly number[], visit: (x: number, row: number, z: number) => void) {
  for (const [row, radius] of radii.entries()) eachInDisc(radius, (x, z) => {
    if (!row || !inDisc(Math.min(radius, radii[row - 1]) - 1, x, z)) visit(x, row, z)
  })
}

/** Radii of a tulip from its two green rows of calyx to the tips. */
const cup = [2, 3, 4, 4, 4, 4, 4, 4] as const
/** Row of the cup where its second colour begins. */
const TULIP_TIP = 5
/** How far the rim has split into four pointed petals in each of the upper rows. */
const splits = [.3, .55, .8, .95] as const

/** A closed cup with pointed petals and its light deep inside. */
export function tulip(p: PrefabBuilder, { height, body, tip }: Blossom) {
  const foot = height - cup.length + 1
  stalk(p, foot, -1.5)
  eachInBowl(cup, (x, row, z) => {
    const split = splits[row - cup.length + splits.length] ?? 0
    if (Math.abs(Math.cos(Math.atan2(z, x) * 2)) >= split) p.cell(x, foot + row, z, row < 2 ? STALK : row < TULIP_TIP ? body : tip)
  })
  p.box(0, foot + 1, 0, 0, foot + 4, 0, HEART)
}

/** Radii of a bell from its crown to the flared hem. */
const bell = [1, 2, 3, 3, 3, 4] as const

/** A bent stalk lets a wide bell hang over the ground, its clapper still alight. */
export function bellFlower(p: PrefabBuilder, { height, body, tip }: Blossom) {
  limb(p, [[0, 0, 0, 1.3], [-1, height * .6, 0, 1], [0, height - 1, 2, 1], [0, height, 4.5, 1], [0, height - 2, 6, .95]], STALK)
  limb(p, [[0, 1, 0, 1], [3, 3.5, 0, 1.1], [5, 3, 0, .95]], STALK)
  eachInBowl(bell, (x, row, z) => p.cell(x, height - 3 - row, z + 6, row === bell.length - 1 ? tip : row ? body : STALK))
  p.box(0, height - 8, 6, 0, height - 4, 6, HEART)
}

/** A dandelion clock: thin spokes in every direction from a warm ball, each with a bright seed at its end. */
export function seedHead(p: PrefabBuilder, { height, tip: seed }: Blossom) {
  const reach = 5, middle = height - reach
  stalk(p, middle - 1)
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const length = Math.hypot(x, y, z)
    if (!length) continue
    const tip = [x, y, z].map(v => Math.round(v / length * reach)) as Vec3
    for (const [dx, dy, dz] of line([0, 0, 0], tip)) p.cell(dx, middle + dy, dz, B.PolishedObsidian)
    for (const [dx, dy, dz] of line(tip, tip.map(v => Math.trunc(v * .8)) as Vec3)) p.cell(dx, middle + dy, dz, seed)
  }
  limb(p, [[0, middle - .4, 0, 1.9], [0, middle + .4, 0, 1.9]], HEART)
}

/** A glass bead on a short stalk, as if it had only just come up. */
export function sprout(p: PrefabBuilder, { height, tip }: Blossom) {
  p.box(0, 1, 0, 0, height, 0, STALK)
  p.cell(0, height + 1, 0, tip)
}
