import type { MoonViews } from './moon-views'

export default {
  'mond-stimmenarchiv': at => [
    { name: 'portal', eye: at(6, 3, 30), target: at(0, 14, 0) },
    { name: 'saal', eye: at(0, 3, 6), target: at(0, 9, -4) },
    { name: 'brunnen', eye: at(-1, 3, 4), target: at(0, 26, -2) },
    { name: 'nische', eye: at(1, 5, 1), target: at(7, 4, -4) },
    { name: 'galerie', eye: at(4, 48, 0), target: at(-9, 47, 1) },
    { name: 'aussicht', eye: at(0, 48, 8), target: at(6, 44, 40) },
    { name: 'fern', eye: at(34, 34, 62), target: at(0, 38, 0) },
  ],
  'mond-tiefenbohrung': at => [
    { name: 'hof', eye: at(-9, 6, 20), target: at(1, 9, 0) },
    { name: 'schacht', eye: at(3, -2, 3), target: at(-3, -11, -3) },
    { name: 'see', eye: at(3, -27.4, -4), target: at(0, -37, -17) },
    { name: 'hoehle', eye: at(9, -31, -20), target: at(-1, -32, -6) },
    { name: 'winde', eye: at(-9, 4, 2), target: at(-13, 2, -4) },
    { name: 'bohrkerne', eye: at(-9, 4, 14), target: at(-13, 3, 6) },
    { name: 'huette', eye: at(13, 3, 4), target: at(15, 2, -4) },
  ],
  'mond-eisharfe': at => [
    { name: 'buehne', eye: at(5, 4, 22), target: at(-1, 14, 0) },
    { name: 'durchgang', eye: at(6, 3, 9), target: at(-5, 12, -2) },
    { name: 'saiten', eye: at(10, 6, -10), target: at(-3, 15, 0) },
    { name: 'nische', eye: at(9, 4, 7), target: at(12, 3, 0) },
  ],
  'mond-reifbiwak': at => [
    { name: 'eingang', eye: at(1, 5, 17), target: at(-1, 3, 0) },
    { name: 'lager', eye: at(-15, 9, 18), target: at(-5, 2, -2) },
    { name: 'innen', eye: at(0, 3, 3), target: at(0, 1, -2) },
  ],
} satisfies MoonViews
