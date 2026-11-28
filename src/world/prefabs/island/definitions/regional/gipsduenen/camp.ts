import { stationCanvas, type CanvasColor } from '../../../../../../blocks/families/station-canvas'
import { Block } from '../../../../../block-ids'
import { textileArchive } from '../../../parts/dune-station/archive'
import { sunkenCourt } from '../../../parts/dune-station/court'
import { windcatcher } from '../../../parts/dune-station/windcatcher'
import { dyeWorkshop, type DuneWorkshopRole } from '../../../parts/dune-station/workshop'
import { defineRegionalSite } from '../../../parts/regional/design'

const roles: readonly DuneWorkshopRole[] = ['loom', 'dye', 'repair', 'rest']

export default defineRegionalSite({
  id: 'gipsduenen-camp', biome: 'gipsduenen', name: 'Weiße Leinwandstation', site: 'field',
  lore: { stories: [
    'Der eine Führer sang schneller, weil er durstig war. Das Wasser blieb trotzdem gleich weit weg.',
  ] },
  profile: { width: 12, length: 13, height: 9, groundProbeReach: 15, maxGroundRelief: 19, minimumDryRise: 5, faceUphill: true },
  furnishing: Block.CeramicJug,
}, (p, { accent }) => {
  const layout = p.appearance('Hofzugang', ['Mittelhof', 'Westgasse', 'Ostgasse'])
  const depth = p.appearance('Hofabsenkung', [2, 3, 4])
  const count = p.appearance('Werkstätten', [2, 3, 4])
  const span = p.appearance('Segelbreite', [3, 5])
  const canvas: CanvasColor = p.appearance('Leinwand', ['Kreideweiß', 'Ocker']) === 'Kreideweiß' ? 'linen' : 'ochre'
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Sandgeschliffen']) === 'Sandgeschliffen'
  const old = p.appearance('Baualter', ['Alter Gipsputz', 'Jüngere Kalksteinfassung']) === 'Alter Gipsputz'
  const teal = p.appearance('Verglasung', ['Blaugrün', 'Bernstein']) === 'Blaugrün'
  const window = teal ? Block.TealAbbeyWindow : Block.AmberAbbeyWindow
  const trim = old ? Block.SandstoneCarving : Block.TravertineTile
  const masonry = old ? Block.Chalk : Block.LimestoneAshlar
  const roofTile = old ? Block.CanvasLinen : Block.HoneyClinker
  const { width: w, length: l } = p
  const archive = layout === 'Westgasse' ? -3 : layout === 'Ostgasse' ? 3 : 0
  const face = 4 - l, firstSide = archive > 0 ? 1 : -1

  sunkenCourt(p, { depth, wall: masonry, floor: Block.IvoryTile, trim })
  p.box(-w + 2, -depth, -5, w - 2, -depth, -4, Block.DelftTile)
  p.box(archive - 1, -depth, face, archive + 1, -depth, -5, Block.TravertineTile)
  p.place(textileArchive, [archive, -depth, face], { span, canvas, wall: masonry, trim, window })
  const bays = layout === 'Mittelhof' ? [[firstSide, 5], [-firstSide, 5], [firstSide, -3], [-firstSide, -3]]
    : [[firstSide, -3], [-firstSide, 5], [firstSide, 5], [-firstSide, -3]]
  for (const [i, [side, z]] of bays.slice(0, count).entries()) {
    p.place(dyeWorkshop, [side * 7, -depth, z], { role: roles[i], wall: masonry, trim, roofTile,
      fabric: stationCanvas[canvas].material, awning: stationCanvas[canvas].awning, window, worn }, side < 0 ? 3 : 1)
  }
  for (const side of [-1, 1]) {
    const x = side * (w - 1)
    const height = p.height - 3 + (side === firstSide ? 1 : 0)
    p.place(windcatcher, [x, 1, -l + 2], { height, masonry, trim })
    p.box(side * 3, 1, l - 1, side * 3, 2, l - 1, accent)
    p.cell(side * 3, 3, l - 1, Block.SaltLantern)
    p.cell(side * 3, 1 - depth, 1, Block.ClayPlanter)
    p.cell(side * 3, 2 - depth, 1, Block.ThornPearBush)
  }
})
