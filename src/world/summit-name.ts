import type { Vec3 } from './grid'
import { hashAt } from './noise'

const bases = ['Adler', 'Steinbock', 'Falken', 'Gams', 'Silber', 'Mond', 'Wind', 'Raben', 'Eis', 'Morgen',
  'Firn', 'Drachen', 'Wolken', 'Donner', 'Hirsch', 'Schiefer', 'Nebel', 'Sonnen', 'Schatten', 'Quarz']
const forms = ['spitze', 'grat', 'horn', 'kamm', 'zahn', 'stock', 'kuppel', 'kopf']

/** Keep names stable for one island configuration and distinct within its trail network. */
export function summitName([x, y, z]: Vec3, seed: number, taken: ReadonlySet<string>) {
  const first = Math.floor(hashAt(x, y + 3941, z, seed) * bases.length * forms.length)
  for (let offset = 0; offset < bases.length * forms.length; offset++) {
    const index = (first + offset) % (bases.length * forms.length)
    const name = `Gipfel ${bases[Math.floor(index / forms.length)]}${forms[index % forms.length]}`
    if (!taken.has(name)) return name
  }
  return `Gipfel ${x}/${z}`
}
