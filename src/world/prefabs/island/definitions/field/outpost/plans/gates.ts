import { Block as B, Item } from '../../../../../../block-ids'
import type { OutpostSpec } from '../catalog'
import type { IslandPrefab } from '../../../../island-prefab'
import { houseRoof } from '../../../../parts/toolkit'

type Gate = 'Lesenische' | 'Heuboden' | 'Doppelbogen' | 'Zollfenster' | 'Laubdach' | 'Windzeichen'

function portal(style: Gate, w: number, h: number) {
  return (p: IslandPrefab, { accent }: OutpostSpec) => {
    const { beam, wood } = p.palette
    const open = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Offen'
    for (const z of style === 'Doppelbogen' ? [-3, 0, 3] : [0]) {
      for (const x of [-w, w]) {
        p.post(x, h, z, accent)
        p.cell(x, h + 1, z, p.palette.trim)
      }
      p.box(-w, h, z, w, h, z, beam)
      if (w > 1) for (const x of [1 - w, w - 1]) p.cell(x, h - 1, z, accent)
      if (style === 'Doppelbogen') p.box(-1, h + 1, z, 1, h + 1, z, B.Moss)
    }
    if (!open) {
      for (const side of [-1, 1]) for (let i = 1; i < w; i++) {
        if (i > 1) p.post(i * side, 0, 0, p.palette.stone)
        p.cell(i * side, 1, 0, B.OakFence)
      }
      p.cell(0, 1, 0, B.OakGate + p.rotation % 2)
    }
    if (style === 'Lesenische') {
      p.post(-2, 2, 0, B.Bookcase)
      p.lantern(-2, 3, 0)
      p.post(-2, 0, 1, wood)
      p.cell(-2, 1, 1, B.WoodenSeat)
    }
    if (style === 'Heuboden') {
      p.box(-w, h, -1, w, h, 1, wood)
      p.box(-2, h + 1, -1, 1, h + 1, 1, B.HayBale)
      p.place(houseRoof, [0, h + 2, 0], { halfWidth: w, halfLength: 1, covering: 'thatch', form: 'gable' })
    }
    if (style === 'Zollfenster') {
      for (const x of [3, 4]) for (const z of [-1, 0, 1]) p.post(x, 0, z, wood)
      p.box(4, 1, -1, 4, 3, 1, accent)
      p.box(2, 1, 1, 3, 1, 1, B.WoodPaneling)
      p.cell(3, 2, 1, B.MarketScale)
      p.place(houseRoof, [3, 4, 0], { halfWidth: 1, halfLength: 1, covering: 'tile', form: 'shed' })
    }
    if (style === 'Laubdach') {
      p.box(-3, h + 1, -1, 3, h + 1, 1, B.Leaves)
      p.box(-1, h + 2, -1, 2, h + 2, 0, B.Leaves)
      p.cell(2, h, 1, B.GlowfigBough)
    }
    if (style === 'Windzeichen') for (const side of [-1, 1]) {
      p.box(side * w, h + 1, 0, side * w, h + 4, 0, beam)
      p.box(side * w, h + 4, side, side * w, h + 4, side * 3, B.WindCloth)
      p.cell(side * w, h + 3, side * 3, B.WindCloth)
    }
  }
}

export const gates: readonly OutpostSpec[] = [
  {
    id: 'outpost-9', name: 'Das schmale Lesetor', kind: 'Tor', span: 3,
    floor: B.MossCobble, accent: B.FlemishBrick, loot: Item.Windgrain,
    story: 'Zwei Schulkinder lasen hier bei Laternenlicht, während die Eltern das Feld bestellten. Ihre eingeritzten Buchstaben wurden zur ersten Fibel im Tal.',
    build: portal('Lesenische', 1, 3),
  },
  {
    id: 'outpost-10', name: 'Durchlass der Heuwagen', kind: 'Tor', span: 5,
    floor: B.SpringLoam, accent: B.Limestone, loot: Item.GreyBarley,
    story: 'Als der erste Heuwagen mit einem Rad stecken blieb, rückten die Nachbarn die Pfeiler nach außen. Der alte Torflügel schließt jetzt nur noch den Fußweg.',
    build: portal('Heuboden', 3, 5),
  },
  {
    id: 'outpost-11', name: 'Moospforte am alten Rain', kind: 'Tor', span: 7,
    floor: B.MossCobble, accent: B.MossCobble, loot: Item.Dewcaps,
    story: 'Einmal im Jahr wird das Moos von den Trittsteinen gekehrt. Die Bögen bleiben grün. Dort überwintern die Käfer, die im Mai die Obstblüten besuchen.',
    build: portal('Doppelbogen', 2, 4),
  },
  {
    id: 'outpost-12', name: 'Zolltor der Ofenstadt', kind: 'Tor', span: 5,
    floor: B.Terracotta, accent: B.FlemishBrick, loot: Item.AmberApricots,
    story: 'Wer Ton hereinbrachte, nahm einen gebrannten Becher mit hinaus. Das kleine Fenster neben dem Tor wurde mit der Zeit größer als die Zollstube.',
    build: portal('Zollfenster', 2, 4),
  },
  {
    id: 'outpost-13', name: 'Blättertor der Vogelfänger', kind: 'Tor', span: 3,
    floor: B.RootLoam, accent: B.Log, loot: Item.CloudHaws, site: 'forest',
    story: 'Am Tag, als die letzte Falle abgebaut wurde, ließen die Fänger das Laub über den Querbalken wachsen. Heute nisten dort ganze Familien.',
    build: portal('Laubdach', 2, 3),
  },
  {
    id: 'outpost-14', name: 'Windjoch der Passgänger', kind: 'Tor', span: 7,
    floor: B.Granite, accent: B.Granite, loot: Item.StormRivet, site: 'mountain',
    story: 'Zwei Tücher hängen am Joch. Zeigen sie in verschiedene Richtungen, kehren die Träger um und schlafen noch eine Nacht im Tal.',
    build: portal('Windzeichen', 3, 4),
  },
]
