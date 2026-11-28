import { Block } from '../../../../../block-ids'
import { reefBank } from '../../../parts/reef-bank'
import { definePrefab } from '../../../prefab-design'

const banks = {
  'Parallele Bänke': [[-5, -2], [5, -2], [-5, 3], [5, 3]],
  'Offener Halbkreis': [[-5, 1], [5, 1], [0, -5], [6, -4]],
  'Gestaffelte Kante': [[-5, 2], [0, -2], [5, -5], [6, 2]],
} as const

export default definePrefab({
  lore: { stories: [
    'Eine Sammlerin gab ihre kleinste Perle für einen Platz im Boot her. Als die anderen übers Riff tauchten, blieb sie bei den Leinen und zog beim Sturm alle wieder an Bord.',
  ] },
  id: 'reef-3', name: 'Perlenriff', family: 'reef', site: 'reef',
  profile: { width: 9, length: 8, height: 3, groundProbeReach: 9 }, trimOffset: 2,
}, p => {
  const shape = p.appearance('Riffform', ['Parallele Bänke', 'Offener Halbkreis', 'Gestaffelte Kante'])
  const count = p.appearance('Muschelbänke', [2, 3, 4])
  const width = (p.appearance('Bankbreite', [5, 7]) - 1) / 2
  const type = p.appearance('Bewuchs', ['Fächerkorallen', 'Röhrenkorallen', 'Leuchtender Tang'])
  const coral = type === 'Fächerkorallen' ? Block.FanCoral : type === 'Röhrenkorallen' ? Block.TubeCoral : Block.Lanternweed
  for (const [index, [x, z]] of banks[shape].slice(0, count).entries()) {
    p.place(reefBank, [x, 0, z], { width, length: 2, coral, sample: (dx, dz) => p.roll(40 + index, x + dx, z + dz) })
  }
})
