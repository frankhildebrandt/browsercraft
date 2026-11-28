import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Auf dem flachen Gipfel deckten früher zwei verfeindete Familien gemeinsam den Tisch. Beim Abstieg waren alle Schüsseln leer.',
  ],
  book: {
    title: 'Zwei Schüsseln',
    pages: [
      'Auf der Zinnenwarte trafen sich zwei Schwestern, deren Familien seit Jahren um die Weide stritten. Beide hatten Suppe mitgebracht, jede für sich. Der Wind schlug einer die Schüssel aus der Hand.',
      'Im Terrassenlager aßen sie aus der verbliebenen Schüssel. Für die zweite Portion mussten sie den Streit kurz unterbrechen. Als der Topf leer war, hatten sie längst über etwas anderes gesprochen.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-tafelkrone-lookout',
      title: 'Zwei Schüsseln · Zinnenwarte auf der Tafelkrone',
      question: 'Wo landete die Schüssel, die der Wind mitnahm?' },
    { id: 'q101', after: 'q100', prefab: 'regional-tafelkrone-terrace',
      title: 'Zwei Schüsseln · Terrassenlager der Rotkante',
      question: 'Wie beendeten die Schwestern den Streit um die Weide?' },
  ],
} satisfies BiomeHistory
