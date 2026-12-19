import { Block, Item } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { coreDrill } from './core-drill'
import { crates, flag, footprints } from './field-kit'
import { rover } from './rover'
import { seismometer } from './seismometer'

const ENTRANCE = 6
const instruments = { Mondwagen: rover, Seismometer: seismometer, Kernbohrer: coreDrill }

const design = definePrefab({
  id: 'mond-messpunkt', name: 'Messpunkt der Wanderstern', family: 'moon-survey', site: 'field', trimOffset: 0,
  profile: { width: 6, length: ENTRANCE, height: 12, groundProbeReach: 6, requiresAccess: true },
  lore: { stories: [
    'Jorin Falk vergab für jeden Messpunkt eine Nummer und einen Namen. Dieser heißt „Nur kurz“. Laut Protokoll dauerte der Aufenthalt elf Stunden.',
    'In der Probenkiste liegt ein Zettel: „Stein, grau. Stein, grau. Stein, grau. Stein, hellgrau!“ Die letzte Zeile ist zweimal unterstrichen.',
    'Die Fahne steht schief, seit Tamo Reck beim Salutieren dagegen gelaufen ist. Auf dem Foto sieht man nur die Fahne und einen Stiefel.',
  ] },
}, p => {
  instruments[p.appearance('Gerät', ['Mondwagen', 'Seismometer', 'Kernbohrer'])](p)
  flag(p, p.appearance('Fahne', ['Leinen', 'Ocker']))
  crates(p, p.appearance('Proben', ['Bimsstein', 'Basalt', 'Mondbein']))
  footprints(p, ENTRANCE)
  p.treasure(4, 1, 2, [{ id: Item.Crystal, count: 1 }, { id: Block.Pumice, count: 4 }, { id: Item.OatCakes, count: 2 }])
  p.access(0, ENTRANCE)
})

export default { design, siting: plain(8, 5), pads: [{ halfWidth: 6, halfLength: 5, blend: 4 }], copies: 3, distinct: 'Gerät' } satisfies LunarPrefab
