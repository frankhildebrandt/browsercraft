import { LINER_ID } from '../../../../../liner-port'
import { hashAt } from '../../../../../noise'
import { buildLiner } from '../../../parts/titanic/liner'
import { definePrefab } from '../../../prefab-design'

/** One island in six with room for her has the liner in port. A liner-port seed always has. */
export const LINER_CHANCE = 1 / 6
export const LINER_TAG = 1912

export function linerAppears(seed: number) {
  return hashAt(0, LINER_TAG, 0, seed) < LINER_CHANCE
}

export default definePrefab({
  lore: { stories: [
    'Am zehnten April liegt sie mit der Backbordseite am Kai. Der Sonderzug aus der Hauptstadt hält neben dem Schuppen, und auf dem Bootsdeck zählt ein Offizier die Riemen für die Bootsprobe.',
    'Im Krähennest fehlen die Gläser. Der Schlüssel zu ihrem Spind fuhr mit einem Offizier von Bord, der kurz vor der Abfahrt versetzt wurde.',
    'Der vierte Schornstein hat nie Rauch geführt. Er lüftet Maschinenraum und Küchen, und die Reederei fand, vier sähen besser aus als drei.',
    'Im Hafen brennt ein einziger Kessel. Er reicht für das Licht, die Winden und die Küche. Wer mehr will, muss heizen und dem Maschinentelegrafen antworten.',
  ] },
  id: LINER_ID, name: 'RMS Titanic am Ozeankai', family: 'ocean-liner', site: 'shallows',
  landmark: true, fixedSite: true, trimOffset: 0,
  profile: { width: 30, length: 146, height: 74, groundProbeReach: 40, waterBody: 'ocean', maxGroundRelief: 40 },
}, buildLiner)
