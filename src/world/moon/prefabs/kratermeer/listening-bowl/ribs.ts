import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { eachInDisc } from '../../drawing/disc'
import { column } from '../../drawing/sculpt'
import { FOCUS, RIM, RISE, ivory, terrace } from './plan'

/** Height of the crown above the rim. */
const SPAN = 24
export const CROWN = RISE + SPAN
const SAMPLES = 72
const FOOT = RIM - 1.5
/** Where a broken rib ends, as a share of its curve. */
const BREAK = .78
/** Shares of the curve where a light sits in the inner face. */
const NODES = [.12, .3, .48, .66, .84]

/** Bearings of the ribs: one behind the stage, two framing the view from the gate. */
export const ribBearings = { Hinten: Math.PI, Links: -Math.PI / 3, Rechts: Math.PI / 3 } as const
export type BrokenRib = keyof typeof ribBearings | 'Keine'

interface Sample { readonly reach: number; readonly height: number; readonly share: number }

/** Each rib leans outwards from the rim before it sweeps over the stage. */
const curve: readonly Sample[] = Array.from({ length: SAMPLES + 1 }, (_, i) => {
  const share = i / SAMPLES, angle = share * Math.PI / 2
  return { share, reach: FOOT * Math.cos(angle) + 3 * Math.sin(2 * angle), height: RISE + SPAN * Math.sin(angle) }
})

/** Middle of the lost end in its old place, and where and how steeply it came to rest on the terraces. */
const torn = curve[Math.round((BREAK + 1) / 2 * SAMPLES)]
const LANDING = { at: { reach: 11, height: 8 }, tilt: .75 } as const

const tapered = (foot: number, tip: number, share: number) => foot + (tip - foot) * share

/** Material of a rib at a point of its plane between two shares of its curve, or undefined outside the blade. */
function ribBlock(reach: number, height: number, across: number, start: number, end: number) {
  let nearest = curve[0], distance = Infinity
  for (const sample of curve) {
    const gap = Math.hypot(reach - sample.reach, height - sample.height)
    if (gap < distance) [nearest, distance] = [sample, gap]
  }
  const { share } = nearest
  if (share < start || share > end || distance > tapered(2.8, 1.3, share) || across > tapered(1.6, .8, share)) return
  const inside = Math.hypot(reach, height - FOCUS) < Math.hypot(nearest.reach, nearest.height - FOCUS) - .6
  return inside ? B.SlateAshlar : ivory
}

/** One blade of moon ivory; the lights in its dark inner face lead the eye from the rim to the crown. */
function rib(p: PrefabBuilder, bearing: number, end: number) {
  const sin = Math.sin(bearing), cos = Math.cos(bearing), bound = Math.ceil(RIM + 5)
  for (let x = -bound; x <= bound; x++) for (let z = -bound; z <= bound; z++) {
    const reach = x * sin + z * cos, across = Math.abs(x * cos - z * sin)
    if (across > 1.6 || reach < -1) continue
    column(p, x, z, RISE - 1, CROWN + 2, y => ribBlock(reach, y, across, 0, end))
  }
  for (const node of NODES) if (node < end) {
    const { reach, height } = innerFace(node)
    p.cell(Math.round(reach * sin), Math.round(height), Math.round(reach * cos), B.FrostBeacon)
  }
}

/** Point of the dark inner face beside a share of the curve, in the plane of the rib. */
function innerFace(node: number) {
  const { reach, height, share } = curve[Math.round(node * SAMPLES)]
  const inward = tapered(2.8, 1.3, share) / Math.hypot(reach, height - FOCUS)
  return { reach: reach * (1 - inward), height: height - (height - FOCUS) * inward }
}

/** Three ribs rise from the rim and meet above the stage; one may have come down long ago. */
export function ribs(p: PrefabBuilder, broken: BrokenRib) {
  for (const [name, bearing] of Object.entries(ribBearings)) {
    rib(p, bearing, name === broken ? BREAK : 1)
    if (name === broken) fallenEnd(p, bearing)
  }
  p.box(-1, CROWN - 2, -1, 1, CROWN + 1, 1, ivory)
  p.cell(0, CROWN + 2, 0, B.FrostBeacon)
}

/** The lost end of a rib lies arched across the terraces where it struck, one light still burning in its dark face. */
function fallenEnd(p: PrefabBuilder, bearing: number) {
  const sin = Math.sin(bearing), cos = Math.cos(bearing), { at, tilt } = LANDING
  const lean = { cos: Math.cos(tilt), sin: Math.sin(tilt) }
  eachInDisc(Math.floor(RIM), (x, z) => {
    const reach = x * sin + z * cos, across = Math.abs(x * cos - z * sin)
    if (reach < 0) return
    column(p, x, z, terrace(Math.hypot(x, z)) + 1, RISE + 6, height => {
      const out = reach - at.reach, up = height - at.height
      return ribBlock(torn.reach + out * lean.cos + up * lean.sin,
        torn.height - out * lean.sin + up * lean.cos, across, BREAK, 1)
    })
  })
  const light = innerFace(NODES[NODES.length - 1])
  const out = light.reach - torn.reach, up = light.height - torn.height, reach = at.reach + out * lean.cos - up * lean.sin
  p.cell(Math.round(reach * sin), Math.round(at.height + out * lean.sin + up * lean.cos), Math.round(reach * cos), B.FrostBeacon)
}
