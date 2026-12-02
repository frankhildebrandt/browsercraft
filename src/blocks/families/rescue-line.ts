import { Block as B } from '../../world/block-ids'
import type { Vec3 } from '../../world/grid'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { architectureDirections, enclosingBox, oriented, type Box } from '../geometry'
import { DecorativeBlock } from './decorative-block'

export const reelAt: Vec3 = [0, -4, 7]
export const cleatAt: Vec3 = [0, 1, 15]
export const shutterAt: Vec3 = [-4, -4, 4]

type LineStage = 'stowed' | 'sent' | 'answered'
const stages: readonly LineStage[] = ['stowed', 'sent', 'answered']

/** Resolve every station in the same frame so a signal can cross the hull in any bearing. */
function link(origin: Vec3, target: Vec3, facing: number, from: number, to: number): BlockUseLink {
  const x = target[0] - origin[0], z = target[2] - origin[2]
  const [dx, dz] = architectureDirections[facing]
  return { offset: [dz * x + dx * z, target[1] - origin[1], dz * z - dx * x], from, to }
}

/** Hoist the ball, receive a pull from the float, then lower the ball and close the locker. */
function station(stage: LineStage, facing: number, atBuoy: boolean) {
  const reel = B.RescueReel + facing, cleat = B.BuoyCleat + facing
  const masthead: Vec3 = [cleatAt[0], cleatAt[1] + 2, cleatAt[2]]
  if (atBuoy) return {
    useReplacement: B.RopeCoil,
    useLinks: [link(cleatAt, reelAt, facing, reel + 4, reel + 8),
      link(cleatAt, masthead, facing, B.SignalBall, B.SeaBeacon),
      link(cleatAt, shutterAt, facing, B.OxidizedCopper, B.Air)],
  }
  if (stage === 'sent') return {}
  const sending = stage === 'stowed'
  const links = [link(reelAt, cleatAt, facing, B.RopeCoil, sending ? cleat : B.RopeCoil),
    link(reelAt, masthead, facing, sending ? B.Air : B.SeaBeacon, sending ? B.SignalBall : B.Air)]
  if (!sending) links.push(link(reelAt, shutterAt, facing, B.Air, B.OxidizedCopper))
  return { useReplacement: sending ? reel + 4 : reel, useLinks: links }
}

function spool(facing: number, stage: LineStage): BoxParts {
  const length = stage === 'stowed' ? .61 : .39
  const parts: [Box, ...Box[]] = [
    [[.06, 0, .13], [.94, .13, .87]],
    [[.13, .12, .23], [.24, .69, .77]], [[.76, .12, .23], [.87, .69, .77]],
    [[.03, .44, .45], [.96, .54, .55]],
    [[.25, .48 - length / 2, .5 - length / 2], [.75, .48 + length / 2, .5 + length / 2]],
    [[.87, .47, .44], [.95, .88, .56]], [[.75, .83, .43], [.99, .94, .57]],
  ]
  return parts.map(box => oriented(box, facing)) as [Box, ...Box[]]
}

const horn: BoxParts = [
  [[.09, 0, .16], [.91, .12, .84]], [[.42, .12, .4], [.58, .48, .6]],
  [[.12, .43, .39], [.88, .54, .61]], [[.1, .52, .39], [.23, .65, .61]],
  [[.77, .52, .39], [.90, .65, .61]],
]

/** A pair of mechanical controls; the waiting reel can only receive the swimmer's answer. */
export class RescueLineStation extends DecorativeBlock {
  constructor(private readonly atBuoy: boolean) {
    super(atBuoy ? B.BuoyCleat : B.RescueReel, atBuoy ? 'Antwortklampe · Zug erwidern' : 'Rettungshaspel', atBuoy ? '#dc7b50' : '#b88550', {
      category: 'shore', pattern: atBuoy ? 'signal' : 'rope', build: false, drop: B.RopeCoil,
      shape: atBuoy ? horn : spool(0, 'stowed'), ...station('stowed', 0, atBuoy),
      useBlockedNotice: 'Die Leine klemmt. Prüfe Klampe, Mast und Rettungsfach.',
    })
  }
  override get stateCount() { return this.atBuoy ? 4 : 12 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const facing = offset % 4, stage = stages[Math.floor(offset / 4)]
    const parts = this.atBuoy ? horn.map(box => oriented(box, facing)) as [Box, ...Box[]] : spool(facing, stage)
    const properties = station(stage, facing, this.atBuoy)
    return this.secondaryState(offset, { useReplacement: undefined, useLinks: undefined, ...properties },
      { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
