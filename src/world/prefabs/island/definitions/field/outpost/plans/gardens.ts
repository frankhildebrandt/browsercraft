import { Block as B, Item } from '../../../../../../block-ids'
import type { OutpostSpec } from '../catalog'
import type { IslandPrefab } from '../../../../island-prefab'

type Bed = 'Keimling' | 'Rinnen' | 'Kisten' | 'Sonnenschirm' | 'Spalier' | 'Stufen'

function bed(style: Bed, rows: [x: number, z: number, width: number, depth: number][]) {
  return (p: IslandPrefab, { accent, floor }: OutpostSpec) => {
    const ripe = p.appearance('Ernte', ['Erste Triebe', 'Voll im Saft']) === 'Voll im Saft'
    for (const [index, [x, z, width, depth]] of rows.entries()) {
      const level = style === 'Stufen' ? index : style === 'Kisten' ? 1 : 0
      for (let i = 0; i < width; i++) for (let j = 0; j < depth; j++) {
        p.post(x + i, level - 1, z + j, style === 'Kisten' ? p.palette.wood : p.palette.stone)
        p.cell(x + i, level, z + j, floor)
        if (ripe || (i + j) % 2 === 0) p.cell(x + i, level + 1, z + j, accent)
      }
      if (style === 'Rinnen') {
        const outer = x > 0 ? 4 : -4
        for (let u = -6; u <= 6; u++) {
          p.post(outer, -1, u, B.Terracotta)
          p.post(outer + Math.sign(outer), 0, u, B.Terracotta)
          p.cell(outer, 0, u, Math.abs(u) === 6 ? B.Terracotta : B.Water)
        }
      }
      if (style === 'Sonnenschirm' || style === 'Spalier') {
        const outer = x + Math.sign(x)
        for (const u of [z, z + depth - 1]) p.post(outer, 3, u, p.palette.beam)
        p.box(outer, 3, z, outer, 3, z + depth - 1, p.palette.beam)
        if (style === 'Spalier') p.box(outer, 1, z + 1, outer, 2, z + depth - 2, B.MossTrellis)
        else {
          for (let u = z; u < z + depth; u++) {
            p.box(outer, 4, u, -2, 4, u, u % 2 ? B.CanvasLinen : B.CanvasOchre)
          }
          p.cell(-3, 4, z + 1, B.Air)
          p.cell(-2, 3, z + depth - 1, B.HangingLantern)
        }
      }
    }
    p.cell(-1, 1, 1, B.CeramicJug)
    if (style === 'Keimling') for (const z of [-2, 2]) p.post(2, 1, z, B.MossCobble)
    if (style === 'Stufen') p.cell(-1, 1, 3, B.MarketScale)
  }
}

export const gardens: readonly OutpostSpec[] = [
  {
    id: 'outpost-21', name: 'Farnwiege am Wegrand', kind: 'Beet', span: 3,
    floor: B.SpringLoam, accent: B.BogFern, loot: Item.Duskberries,
    story: 'Die Gärtnerin setzte die ersten Farne in den Schatten zweier flacher Steine. Wer heute ein Blatt mitnimmt, steckt eine frische Spitze in die Erde zurück.',
    build: bed('Keimling', [[2, -1, 1, 3]]),
  },
  {
    id: 'outpost-22', name: 'Saatrinnen am Dreschplatz', kind: 'Beet', span: 7,
    floor: B.SpringLoam, accent: B.BogFern, loot: Item.HarborOats,
    story: 'Das Wasser aus dem Spülkrug lief früher achtlos in die Erde. Jetzt folgt es zwei Rinnen und erreicht noch den letzten Halm am Weg.',
    build: bed('Rinnen', [[2, -5, 2, 11], [-3, -5, 2, 11]]),
  },
  {
    id: 'outpost-23', name: 'Pilzkeller unter freiem Himmel', kind: 'Beet', span: 5,
    floor: B.SporeLoam, accent: B.DewcapPatch, loot: Item.Dewcaps,
    story: 'Die gespaltene Kiste eines Pilzhändlers blieb nach dem Regen am Wegrand liegen. Eine Woche später war sein halber Vorrat nachgewachsen.',
    build: bed('Kisten', [[-3, -3, 2, 2], [-3, 1, 2, 3], [2, -1, 2, 2]]),
  },
  {
    id: 'outpost-24', name: 'Schattentisch der Schleierpilze', kind: 'Beet', span: 5,
    floor: B.SporeLoam, accent: B.VeilMushroom, loot: Item.MistBerries, site: 'forest',
    story: 'Eine geflickte Matte schützt die blassen Hüte vor der Mittagssonne. Die Sammler erkennen das Beet am Licht, das nachts durch die Löcher fällt.',
    build: bed('Sonnenschirm', [[-4, -2, 3, 5]]),
  },
  {
    id: 'outpost-25', name: 'Dornspalier der Nascher', kind: 'Beet', span: 3,
    floor: B.RootLoam, accent: B.MistBerryBramble, loot: Item.ThornPear,
    story: 'Kein Zaun hielt die Kinder von den Früchten fern. Also zog die Gärtnerin die Ranken so niedrig, dass die Kleinen beim Pflücken das Unkraut mit ausrissen.',
    build: bed('Spalier', [[2, -2, 1, 5], [-2, -1, 1, 3]]),
  },
  {
    id: 'outpost-26', name: 'Pflaumentreppe', kind: 'Beet', span: 7,
    floor: B.SpringLoam, accent: B.SlopePlumBush, loot: Item.SlopePlums,
    story: 'Für jedes Enkelkind legte der alte Bauer eine Stufe an. Heute verkaufen die sechs ihre Pflaumen gemeinsam am unteren Ende der Treppe.',
    build: bed('Stufen', [[2, -5, 2, 2], [2, -1, 2, 2], [2, 3, 2, 2]]),
  },
]
