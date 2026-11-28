import { defineLandmark, portico } from '../../../parts/building/landmark'
import { hiddenArchive } from '../../../parts/library/hidden-archive'
import { readingHall } from '../../../parts/library/reading-hall'

export default defineLandmark({
  lore: { stories: [
    'Die Bibliothekarin fand nach der großen Flut ihr ältestes Buch aufgequollen vor. Die Kinder kannten seine Geschichte vom Vorlesen. Jedes schrieb eine Seite aus dem Gedächtnis neu.',
  ] },
  id: 'urban-bibliothek', name: 'Stadtbibliothek', site: 'urban', family: 'town-civic',
  size: [7, 7], levels: 2, storey: 5, finish: 'brick', facades: ['Arkaden', 'Gesims'], roofs: ['Walmdach', 'Dachgarten'],
  interior: ['Lesesaal'] }, (p, plan) => {
  const opening = p.appearance('Lichtraumbreite', [5, 7])
  const old = p.appearance('Baualter', ['Ältere Sammlung', 'Jüngere Stiftung']) === 'Ältere Sammlung'
  const faded = p.appearance('Erhaltungszustand', ['Gepflegt', 'Ausgeblichen']) === 'Ausgeblichen'
  const rooms = p.appearance('Archivkammern', [1, 2, 3])
  const entries = [-2, 0, 2]
  const entry = entries[Math.floor(p.roll(315) * entries.length)]
  portico(p, 5, plan.l + 2, 4, plan.trim)
  readingHall(p, plan, { opening, old, faded })
  hiddenArchive(p, plan, { rooms, entry })
})
