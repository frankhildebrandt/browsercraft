import { Block as B, Item } from '../../../../../../block-ids'
import type { OutpostSpec } from '../catalog'
import type { IslandPrefab } from '../../../../island-prefab'

type Ring = 'Rufe' | 'Sonnenuhr' | 'Ofen' | 'Rat' | 'Leuchtkranz' | 'Peilung'

/** Leave two opposed openings on the walking axis. */
function ring(style: Ring, radius: number) {
  return (p: IslandPrefab, { accent }: OutpostSpec) => {
    const { stone } = p.palette
    const light = p.appearance('Lichtseite', ['Morgen', 'Abend']) === 'Morgen' ? 1 : -1
    for (let z = -radius; z <= radius; z++) for (let x = -radius; x <= radius; x++) {
      if (!x || Math.round(Math.hypot(x, z)) !== radius) continue
      const base = style === 'Leuchtkranz' ? B.MossCobble : accent
      const h = style === 'Ofen' ? 2 : style === 'Rufe' ? Number(x * light > 0) : 1
      p.post(x, h, z, base)
      if (style === 'Leuchtkranz') p.cell(x, 2, z, (x + z) % 2 ? B.DewcapPatch : accent)
      if (style === 'Rat' && Math.abs(z) === 2) p.cell(x, 1, z, B.WickerStool)
      if (style === 'Ofen' && !z) p.cell(x, 2, z, B.Furnace)
    }
    const x = radius * light
    if (style === 'Sonnenuhr') {
      p.box(x, 2, 0, x, 6, 0, accent)
      for (let i = 1; i < radius; i++) p.post(-i * light, 0, 0, B.BrassPanel)
      p.cell(x, 7, 0, B.SurveyStone)
    } else if (style === 'Peilung') {
      p.box(x, 2, -1, x, 4, 1, accent)
      p.cell(x, 3, 0, B.Air)
      p.cell(-x, 2, 0, B.SurveyStone)
    } else if (style === 'Rat') {
      for (const z of [-1, 1]) p.box(x, 2, z, x, 4, z, p.palette.beam)
      for (const side of [-1, 1]) {
        p.box(x + side, 5, -1, x + side, 5, 1, B.Leaves)
        p.cell(x, 4, side * 2, B.MistBerryBramble)
      }
      p.box(x, 5, -2, x, 5, 2, B.Leaves)
      p.cell(x, 6, 0, B.Leaves)
      p.cell(x, 4, 0, B.HangingLantern)
      p.cell(-x, 2, 0, B.RootTotem)
    } else {
      p.box(x, 1, 0, x, 3, 0, stone)
      p.lantern(x, 4, 0)
    }
  }
}

export const rings: readonly OutpostSpec[] = [
  {
    id: 'outpost-39', name: 'Ring der sieben Rufe', kind: 'Ring', span: 3,
    floor: B.MossCobble, accent: B.Granite, loot: Item.StormRivet,
    story: 'Vom kleinsten Stein aus rief die Hirtin ihre Tiere. Beim siebten Ruf kam auch die letzte Ziege um die Kurve und sprang auf den höchsten Block.',
    build: ring('Rufe', 2),
  },
  {
    id: 'outpost-40', name: 'Sonnenkreis der Feldmesser', kind: 'Ring', span: 5,
    floor: B.SpringLoam, accent: B.Limestone, loot: Item.Sunpods,
    story: 'Am längsten Tag treffen sich zwei Schatten auf einem einzigen Stück Messing. Dann richten die Feldmesser ihre Schnüre für das nächste Jahr aus.',
    build: ring('Sonnenuhr', 4),
  },
  {
    id: 'outpost-41', name: 'Brennkreis der Scherbenleser', kind: 'Ring', span: 3,
    floor: B.Terracotta, accent: B.FlemishBrick, loot: Item.CinderPods,
    story: 'Um den ersten Ofen sammelten die Kinder kaputte Schüsseln. Die schönsten Bruchstücke setzten sie oben auf den warmen Ring.',
    build: ring('Ofen', 2),
  },
  {
    id: 'outpost-42', name: 'Wurzelrat', kind: 'Ring', span: 5,
    floor: B.RootLoam, accent: B.RootWicker, loot: Item.MistBerries, site: 'forest',
    story: 'Jede Familie bog einen Zweig ihres ältesten Baums zum Sitz. Wer keinen Platz fand, durfte die erste Frage stellen.',
    build: ring('Rat', 3),
  },
  {
    id: 'outpost-43', name: 'Kranz der Glühpilze', kind: 'Ring', span: 7,
    floor: B.MossCobble, accent: B.GlowMoss, loot: Item.Dewcaps,
    story: 'In mondlosen Nächten sammelten die Hirten hier ihre verstreuten Tiere. Das grüne Leuchten markierte den einzigen trockenen Pfad durch die Mulde.',
    build: ring('Leuchtkranz', 4),
  },
  {
    id: 'outpost-44', name: 'Sternloch am Grat', kind: 'Ring', span: 5,
    floor: B.Granite, accent: B.Granite, loot: Item.SnowLichen, site: 'mountain',
    story: 'Legt man das Auge an die Lücke in der hohen Platte, steht in klaren Nächten ein einzelner Stern genau über dem gegenüberliegenden Stein.',
    build: ring('Peilung', 3),
  },
]
