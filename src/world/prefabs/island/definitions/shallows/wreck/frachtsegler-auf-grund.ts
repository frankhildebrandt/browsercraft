import { Block, Item } from '../../../../../block-ids'
import { cargoDeckLevel, cargoHull } from '../../../parts/cargo-wreck'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'In einem Fass des Frachters lag noch eine Nachricht an den Empfänger. Statt der Ware lieferte der Finder den einzigen trockenen Gruß aus. Dafür bekam er den versprochenen Fuhrlohn.',
  ] },
  id: 'wreck-8', name: 'Frachtsegler auf Grund', family: 'wreck', site: 'shallows',
  profile: { width: 4, length: 8, height: 8, groundProbeReach: 9, minimumWaterDepth: 4 }, trimOffset: 7,
}, p => {
  const w = (p.appearance('Breite', [7, 9]) - 1) / 2
  const l = (p.appearance('Länge', [11, 15, 17]) - 1) / 2
  const tapered = p.appearance('Rumpfform', ['Rundbug', 'Spitzbug']) === 'Spitzbug'
  const breach = p.appearance('Bordöffnung', ['Backbord', 'Steuerbord']) === 'Steuerbord' ? 1 : -1
  const holds = p.appearance('Laderäume', [1, 2])
  const cargo = p.appearance('Ladung', ['Eisenfracht', 'Keramik', 'Segelmacherbedarf'])
  const worn = p.appearance('Rumpfzustand', ['Deckreste', 'Freiliegende Spanten']) === 'Freiliegende Spanten'
  const deck = cargoDeckLevel(p, l)
  const load = cargo === 'Eisenfracht' ? Item.IronIngot : cargo === 'Keramik' ? Block.CeramicJug : Block.CanvasLinen
  const store = -breach * (w - 2)
  p.place(cargoHull, [0, deck, 0], { halfWidth: w, halfLength: l, breach, worn, tapered, clearance: Math.min(7, 1 - deck) })
  p.cell(breach * w, deck + 1, 2, Block.Lanternweed)
  p.cell(-breach * (w - 1), deck + 1, -1, Block.Lanternweed)
  p.cell(store, deck + 1, -3, Block.FreightCrate)
  p.treasure(store, deck + 1, -2, [{ id: load, count: worn ? 2 : 4 }, { id: Block.RopeCoil, count: 2 }])
  if (holds === 2) {
    p.box(1 - w, deck + 1, 2, w - 1, deck + 2, 2, p.palette.wood)
    p.box(-1, deck + 1, 2, 1, deck + 2, 2, Block.Water)
    p.treasure(store, deck + 1, Math.min(4, l - 2), [{ id: load, count: 2 }, { id: Block.CopperLantern, count: 1 }])
  }
})
