import { Block as B, Item } from '../../../../../../block-ids'
import type { OutpostSpec } from '../catalog'
import type { IslandPrefab } from '../../../../island-prefab'
import { houseRoof } from '../../../../parts/toolkit'

type Bower = 'Frühstück' | 'Rankengang' | 'Obsttheke' | 'Pilznische' | 'Werkbank' | 'Aussichtsbank'

function bower(style: Bower, w: number, l: number, cover: 'thatch' | 'leaves' | 'earth' | 'cedar' | 'canvas') {
  return (p: IslandPrefab, { floor, accent }: OutpostSpec) => {
    const { beam } = p.palette
    const h = p.appearance('Durchgang', [3, 4])
    p.box(-w, 0, -l, w, 0, l, floor)
    for (const x of [-w, w]) p.box(x, -1, -l, x, -1, l, beam)
    for (const z of style === 'Rankengang' ? [-l, -2, 2, l] : [-l, l]) {
      for (const x of [-w, w]) p.post(x, h, z, beam)
      p.box(-w, -1, z, w, -1, z, beam)
      p.box(-w, h, z, w, h, z, beam)
    }
    for (const x of [-w, w]) p.box(x, h, -l, x, h, l, beam)
    if (cover === 'earth') {
      for (let x = -w - 1; x <= w + 1; x++) {
        const rise = h + Number(Math.abs(x) < w)
        p.box(x, h, -l, x, rise, l, accent)
        p.box(x, rise + 1, -l, x, rise + 1, l, B.SporeLoam)
        if (x % 2 === 0) p.cell(x, rise + 2, x / 2, B.VeilMushroom)
      }
    } else if (cover === 'leaves') {
      for (let z = -l; z <= l; z++) {
        const edge = w + Number(z % 2 === 0)
        p.box(-edge, h + 1, z, edge, h + 1, z, accent)
        if (z % 3 === 0) p.cell(-w, h, z, B.GlowfigBough)
      }
    } else {
      p.place(houseRoof, [0, h + 1, 0], { halfWidth: w, halfLength: l, covering: cover,
        form: style === 'Aussichtsbank' ? 'shed' : 'gable' })
    }
    if (style === 'Frühstück') {
      p.cell(1, 1, 0, B.DiningTable)
      p.cell(1, 2, 0, B.CeramicJug)
      p.cell(-1, 1, 0, B.WickerStool)
      for (const x of [-w, w]) p.cell(x, 1, 0, B.RidgeHandrail)
      for (const x of [-1, 1]) {
        p.cell(x, 1, l + 1, B.ClayPlanter)
        p.cell(x, 2, l + 1, B.Moonbell)
      }
    }
    if (style === 'Rankengang') for (const x of [-w, w]) {
      p.box(x, 1, -1, x, h - 1, 1, B.MossTrellis)
      p.cell(x, 1, 4, B.StonePlanter)
    }
    if (style === 'Obsttheke') {
      p.box(-2, 1, -2, -2, 1, 2, B.WoodPaneling)
      for (const z of [-2, 0, 2]) p.cell(-2, 2, z, B.CeramicJug)
      p.box(2, 1, -2, 2, 1, 0, B.FreightCrate)
    }
    if (style === 'Pilznische') for (const x of [-w, w]) {
      p.box(x, 1, 1 - l, x, h - 1, l - 1, accent)
      p.box(x, 1, -1, x * 2, 1, 1, B.RootLoam)
      p.box(x, 2, -1, x + Math.sign(x), 2, 1, B.SporeLoam)
      p.cell(2 * x, 2, 0, B.DewcapPatch)
      p.cell(x / 2, 1, 0, B.DewcapPatch)
      p.cell(x / 2, 2, -1, B.ShelfFungus)
    }
    if (style === 'Werkbank') {
      p.box(2, 1, -1, 2, 2, 1, B.SplitFirewood)
      p.cell(-2, 1, 0, B.Bench)
      p.cell(-2, 2, 0, B.RopeCoil)
      p.cell(-2, 1, -1, B.Driftwood)
    }
    if (style === 'Aussichtsbank') {
      p.box(-w, 1, 1 - l, -w, 1, l - 1, B.RidgeHandrail)
      p.box(-1, 1, -1, -1, 1, 1, B.WoodenSeat)
      p.cell(2, 1, 0, B.ChartPlinth)
    }
    p.lantern(1, h - 1, l)
  }
}

export const bowers: readonly OutpostSpec[] = [
  {
    id: 'outpost-15', name: 'Frühstückslaube am Feldrain', kind: 'Laube', span: 3,
    floor: B.Boards, accent: B.Leaves, loot: Item.Glowfigs,
    story: 'Der erste Gast stellt den Krug hin, der letzte bringt ihn zur Quelle. Seit ein Vogelschwarm die Brote stahl, wird unter dem Dach in zwei Schichten gegessen.',
    build: bower('Frühstück', 2, 1, 'thatch'),
  },
  {
    id: 'outpost-16', name: 'Grüner Gang der Hochzeitsgäste', kind: 'Laube', span: 7,
    floor: B.Boards, accent: B.Leaves, loot: Item.SlopePlums,
    story: 'Sechs Familien pflanzten je eine Ranke. Als sich die Spitzen zum ersten Mal über dem Weg trafen, feierte die ganze Insel Hochzeit.',
    build: bower('Rankengang', 2, 6, 'leaves'),
  },
  {
    id: 'outpost-17', name: 'Apfellaube der Einmacherin', kind: 'Laube', span: 5,
    floor: B.Boards, accent: B.AutumnLeaves, loot: Item.AmberApricots,
    story: 'Unter den letzten roten Blättern tauschte die Einmacherin einen Krug Fruchtmus gegen ein Lied. Die längsten Lieder brachten die kleinsten Kinder mit.',
    build: bower('Obsttheke', 3, 3, 'leaves'),
  },
  {
    id: 'outpost-18', name: 'Kühle Pilzkammer', kind: 'Laube', span: 5,
    floor: B.MossCobble, accent: B.MossCobble, loot: Item.Dewcaps,
    story: 'Das Moos auf dem kleinen Gewölbe bleibt bis in den Abend feucht. Hier bewahrten Sammler ihre empfindlichsten Funde auf, bis der Nachtwagen kam.',
    build: bower('Pilznische', 2, 2, 'earth'),
  },
  {
    id: 'outpost-19', name: 'Hobelbank unterm Schindeldach', kind: 'Laube', span: 3,
    floor: B.Boards, accent: B.Boards, loot: Item.ThornPear, site: 'forest',
    story: 'An stürmischen Tagen reparierte der Zimmermann hier die Kisten vorbeiziehender Händler. Für jeden Deckel behielt er einen Span des fremden Holzes.',
    build: bower('Werkbank', 2, 2, 'cedar'),
  },
  {
    id: 'outpost-20', name: 'Hanglaube der Frühaufsteher', kind: 'Laube', span: 7,
    floor: B.SpringLoam, accent: B.Leaves, loot: Item.Sunpods, site: 'mountain',
    story: 'Wer vor Sonnenaufgang heraufkam, bekam den freien Platz am Geländer. Von dort sah man, wie der Nebel zuerst die roten Dächer im Tal freigab.',
    build: bower('Aussichtsbank', 3, 2, 'canvas'),
  },
]
