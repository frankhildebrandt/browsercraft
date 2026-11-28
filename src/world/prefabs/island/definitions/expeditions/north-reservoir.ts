import { Block } from '../../../../block-ids'
import { defineLandmark, roofBeacon } from '../../parts/building/landmark'
import { reservoirBasement } from '../../parts/reservoir-basement'

export default defineLandmark({
  lore: { stories: [
    'Der Speicherwart trug im langen Frost Getreide als Brennstoff aus. Bei der Inventur legte er den Schlüssel hin. Die Empfänger legten ihre im Frühjahr nachgezogenen Säcke daneben.',
    'Hier ließen die Träger beim Aufstieg ein Stück Brot zurück. Auf dem Rückweg hatten sie dann selbst im Schneetreiben etwas zu essen.',
  ] },
  id: 'expedition-north-reservoir', name: 'Nordwerk-Speicher', site: 'mountain', family: 'expedition-reservoir',
  size: [6, 6], levels: 2, facades: ['Gesims', 'Werkstatttore'], roofs: ['Flachdach'], interior: ['Lesesaal', 'Werkstatt'] },
(p, { storey, floors }) => {
  reservoirBasement(p)
  roofBeacon(p, [2, storey * floors + 1, -2], Block.RimeveinPillar)
  const footing = p.appearance('Sicherungen', ['Kobaltblau', 'Sonnenkupfer']) === 'Kobaltblau' ? Block.CobaltVane : Block.Sunlens
  for (const side of [-1, 1]) {
    const x = side * (p.width - 1)
    p.post(x, 1, p.length + 1, Block.RimeveinPillar)
    p.cell(x, 2, p.length + 1, Block.StormCopper)
    p.cell(x, 3, p.length + 1, footing)
  }
})
