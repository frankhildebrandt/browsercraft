import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Meine Großmutter konnte die Namen der Toten bis zum Hafen aufsagen. An nebligen Tagen, meinte sie, wollten auch die Toten den Heimweg hören.',
  ],
  book: {
    title: 'Der ausgelassene Name',
    pages: [
      'Am Gang der Totenlaternen stockte die alte Frau bei einem Namen. Im Register war eine Zeile ausgeschabt. Der Mann hatte einst die Stadt verraten sollen.',
      'Im aufgebrochenen Kreuzgang lag seine letzte Nachricht. Er hatte das Tor geöffnet, damit die Kinder hinauskonnten. Beim nächsten Nebel sprach die Frau seinen Namen zuerst.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-nebelkrone-arcade',
      title: 'Der ausgelassene Name · Wachtgang der Totenlaternen',
      question: 'Welcher Name fehlt im Register der Totenlaternen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-nebelkrone-court',
      title: 'Der ausgelassene Name · Aufgebrochener Kreuzgang',
      question: 'Was stand in der Nachricht aus dem Kreuzgang?' },
  ],
} satisfies BiomeHistory
