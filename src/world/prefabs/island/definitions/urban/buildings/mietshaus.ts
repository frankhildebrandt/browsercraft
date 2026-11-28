import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Im Mietshaus fiel an einem Winterabend der Ofen aus. Jede Familie brachte einen Topf in die noch warme Küche im Erdgeschoss. Bald konnten sich alle am gemeinsamen Abendessen beteiligen.',
  ] },
  id: 'urban-mietshaus', residents: ['villager'], name: 'Mietshaus am Boulevard', site: 'urban', family: 'town-housing',
  size: [6, 6], levels: 3, finish: 'brick', facades: ['Gesims', 'Loggia', 'Erker'], roofs: ['Flachdach', 'Dachgarten'],
  interior: ['Wohnräume'] }, (p, { w, l }) => {
  for (const x of [-w, w]) {
    p.post(x, 2, l + 2, Block.IronFence)
    p.cell(x, 3, l + 2, Block.CopperLantern)
  }
})
