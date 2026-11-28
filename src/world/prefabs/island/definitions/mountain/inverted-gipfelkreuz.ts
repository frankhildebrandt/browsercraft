import { Block } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import type { IslandPrefab } from '../../island-prefab'
import { definePrefab } from '../../prefab-design'

type Accent = readonly [x: number, z: number, ...blocks: number[]]
interface SummitStyle {
  name: string
  base: number
  cross: number
  clasp: number
  accents: readonly Accent[]
}

const styles: readonly SummitStyle[] = [
  {
    name: 'Schieferwacht', base: Block.SlateAshlar, cross: Block.BasaltColumn, clasp: Block.PolishedObsidian,
    accents: [[-2, 1, Block.OssuaryRelief, Block.Witchglass], [2, 1, Block.SlateAshlar, Block.Witchglass],
      [2, -1, Block.CarvedKeystone], [-2, -2, Block.SurveyStone], [0, -2, Block.RunePavement]],
  },
  {
    name: 'Frostmal', base: Block.RimeShale, cross: Block.TarredTimber, clasp: Block.BlueSlate,
    accents: [[-2, 0, Block.RimeveinPillar, Block.QuartzLantern], [2, 0, Block.RimeveinPillar, Block.QuartzLantern],
      [-3, -1, Block.SnowLichen], [1, -2, Block.SnowyGranite, Block.MemorialFinial], [0, -2, Block.SnowyGranite]],
  },
  {
    name: 'Glockenrast', base: Block.GraniteAshlar, cross: Block.TarredTimber, clasp: Block.StormCopper,
    accents: [[-2, -1, Block.CryptMasonry, Block.MourningBell], [2, 1, Block.BasaltEdging, Block.CopperLantern],
      [2, -1, Block.BasaltEdging, Block.CopperLantern], [-2, 2, Block.CrownPaving, Block.CeramicJug],
      [0, -2, Block.ChartPlinth]],
  },
]
const styleOf = (prefab: IslandPrefab) => styles[Math.floor(prefab.roll(4201) * styles.length)]

export default definePrefab({
  lore: { stories: [
    'Ein Schieferstück diente der Wache als Tafel. Im Schneesturm schrieb sie die Heimwege darauf und gab jedem Wanderer ein Stück mit. Das Dach bekam im Sommer neue Platten.',
  ] },
  id: 'umgekehrtes-gipfelkreuz', name: 'Umgekehrtes Gipfelkreuz', family: 'summit-marker', site: 'mountain',
  profile: { width: 3, length: 2, height: 6, groundProbeReach: 3 }, trimOffset: 0,
}, prefab => {
  const style = styleOf(prefab)
  const beam = Math.floor((prefab.height - 1) / 2)
  prefab.describe('Fundort', style.name)
  prefab.post(0, 0, 0, style.base)
  prefab.box(0, 1, 0, 0, prefab.height, 0, style.cross)
  prefab.box(-1, beam, 0, 1, beam, 0, style.cross)
  prefab.cell(0, beam, 0, style.clasp)
})

/** Set decorations into the surveyed slope without closing the approach. */
export function decorateInvertedSummit(prefab: IslandPrefab, availableGround: (x: number, z: number) => Vec3 | undefined) {
  const { base, accents } = styleOf(prefab)
  const side = prefab.roll(4202) < .5 ? -1 : 1
  let placed = 0
  for (const [offset, z, ...blocks] of accents) {
    const x = side * offset
    const [wx, , wz] = prefab.world(x, 0, z)
    const ground = availableGround(wx, wz)
    if (!ground || Math.abs(ground[1] - prefab.y) > 4) continue
    const y = ground[1] - prefab.y
    prefab.cell(x, y, z, base)
    for (const [i, block] of blocks.entries()) prefab.cell(x, y + i + 1, z, block)
    placed++
  }
  return placed
}
