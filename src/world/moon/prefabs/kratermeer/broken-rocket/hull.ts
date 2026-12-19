import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { RED, liveries } from './livery'
import { HULL, cellsAround, deckAt, heading, lengthOf, locate, middleAt, type Section } from './plan'

const SKIN = 1.1
/** Longest tear in the skin above the deck, and the frames that still stand where the skin is gone. */
const TEAR = 4
const STRINGERS = 8
/** Thickness of the bare frame that closes a torn end like the hoop of a barrel. */
const HOOP = 1.2
/** Length of the red cap at a closed end. */
const NOSE = 3.5
/** Smallest radius that is still drawn; a sharper tip would crumble into loose blocks. */
const BLUNT = 1.7

/** Radius of the hull at a distance from the torn end: a barrel, then a rounded cone. */
function radiusAt({ barrel }: Section, length: number, along: number) {
  const cone = Math.max(0, (along - barrel) / Math.max(1, length - barrel))
  return HULL * Math.sqrt(Math.max(0, 1 - cone ** 2))
}

/** Draw one half: painted skin, a plated bilge, a planked deck and air above it. */
export function hull(p: IslandPrefab, section: Section, livery: keyof typeof liveries) {
  const length = lengthOf(section)
  for (const cell of cellsAround(section, HULL)) {
    const { along, offset, distance } = locate(section, cell)
    const radius = radiusAt(section, length, along)
    if (along < 0 || along > length || radius < BLUNT || distance > radius) continue
    const [x, y, z] = cell, deck = deckAt(section, x)
    const turn = (Math.atan2(offset[1], offset[2]) / Math.PI + 1) / 2
    if (distance <= radius - SKIN) {
      p.cell(x, y, z, y < deck ? B.BoilerShell : y === deck ? B.PineDeckAthwart : B.Air)
    } else if (y <= deck || along > p.roll(41, Math.floor(turn * 14)) * TEAR) {
      p.cell(x, y, z, length - along < NOSE ? RED : liveries[livery](along, Math.floor(turn * 4)))
    } else if (along < HOOP || Math.floor(turn * STRINGERS * 3) % 3 === 1) p.cell(x, y, z, B.EngineCasting)
  }
  deckSteps(p, section)
}

/** A stair wherever the sloping deck climbs by one block. */
function deckSteps(p: IslandPrefab, section: Section) {
  const direction = Math.sign(heading(section)[0])
  for (let row = 0; row < section.barrel - 2; row++) {
    const x = section.torn[0] + row * direction, next = x + direction
    const rise = deckAt(section, next) - deckAt(section, x)
    if (!rise) continue
    const climbs = rise > 0 ? direction : -direction
    stairRow(p, rise > 0 ? x : next, Math.max(deckAt(section, x), deckAt(section, next)), middleAt(section, x), climbs)
  }
}

/** Stairs across the whole deck, rising to the left or the right. */
export function stairRow(p: PrefabBuilder, x: number, y: number, middle: number, climbs: number) {
  p.box(x, y, middle - 2, x, y, middle + 2, turned(p, B.GraphiteStairs, climbs < 0 ? Side.left : Side.right))
}
