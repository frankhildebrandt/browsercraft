import { Block } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import { definePrefab } from '../../prefab-design'
import { callingGround, fireHall } from '../../parts/call-tower/hall'
import { lofts } from '../../parts/call-tower/lofts'
import { SPIRE, sevenRoofs, type RoofSkin } from '../../parts/call-tower/roofs'
import { stairs, steppedShaft } from '../../parts/call-tower/shaft'

const skins = {
  Zedernschindeln: { shell: Block.CedarBoards, pitch: Block.CedarRoof, hip: Block.RussetHideToe },
  Schiefer: { shell: Block.SlateMosaic, pitch: Block.SlateRoof, hip: Block.SlateHipToe },
  Kupfer: { shell: Block.OxidizedCopper, pitch: Block.CopperRoof, hip: Block.SlateHipToe },
} as const satisfies Record<string, RoofSkin>

export default definePrefab({
  id: 'expedition-call-tower', name: 'Rufturm der sieben Dächer', family: 'call-tower', site: 'forest',
  landmark: true, residents: ['forester', 'villager'], trimOffset: 0,
  profile: { width: 9, length: 12, height: 30, groundProbeReach: 11, maxGroundRelief: 5, requiresAccess: true },
  lore: { stories: [
    'Der Turm hat sieben Dächer und keinen einzigen Nagel. Die Zimmerleute sagen, sie hätten ihn nach einer Zeder gebaut, nur ohne Nadeln. Bei Nebel sieht man von unten bloß die untersten drei Dächer und glaubt ihnen das.',
    'Die Trommel schlägt nur, wenn jemand bis zum Abend nicht zurück ist. Drei Schläge, der letzte klingt lange nach. Wer gemeint ist, erkennt es nicht am Schlag, sondern daran, dass er noch im Wald ist.',
    'An der Feuerstelle sitzt, wer wartet. Es gibt drei Bänke, im Herbst reichen sie nicht. Dann rückt man zusammen, und die mit den vollen Körben stehen.',
  ] },
}, p => {
  const skin = skins[p.appearance('Dachhaut', ['Zedernschindeln', 'Schiefer', 'Kupfer'])]
  const spire = p.appearance('Spitze', ['Tauperle', 'Krugstapel'])
  fireHall(p)
  callingGround(p)
  steppedShaft(p)
  sevenRoofs(p, skin)
  lofts(p)
  stairs(p)
  const tip = SPIRE.y + SPIRE.eave + 1
  p.cell(0, tip, 0, spire === 'Tauperle' ? regionalBlockIds.nebelwald : Block.CeramicJug)
  p.cell(0, tip + 1, 0, spire === 'Tauperle' ? Block.QuartzLantern : Block.CeramicJug)
})
