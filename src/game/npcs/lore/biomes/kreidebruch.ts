import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Im Bruch malten die Kinder mit Kreide Türen auf den Fels. Jeden Morgen hatte jemand von innen einen Riegel dazugemalt.',
  ],
  book: {
    title: 'Die Tür mit dem Riegel',
    pages: [
      'Unter den Ladearkaden malte ein Mädchen nach jeder Schicht eine Tür an die Wand. Jeden Morgen kam ein Riegel hinzu. Als er eines Tages fehlte, holte sie ihren Vater.',
      'Am Weißen Tor fand man den verletzten Nachtwächter. Seit seiner Rettung fügte er der gezeichneten Tür täglich ein Fenster hinzu. Bald war aus der Wand eine ganze bewohnte Straße geworden.',
      'Als die gezeichnete Straße bis ans Ende der Wand reichte, begann der Wächter, sie nachzubauen. Hinter die erste Tür schlug er eine Kammer, groß genug für ein Bett. Den Riegel setzte er innen an, links. Am Morgen kam das Mädchen mit der Kreide und fand statt der gemalten Tür eine aus Zedernholz. Sie klopfte.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-kreidebruch-arcade',
      title: 'Die Tür mit dem Riegel · Kreidehändler-Ladearkade',
      question: 'Warum fehlte plötzlich der Riegel auf der Kreidetür?' },
    { id: 'q101', after: 'q100', prefab: 'regional-kreidebruch-court',
      title: 'Die Tür mit dem Riegel · Weißes Tor über dem Kreidebruch',
      question: 'Wen fand der Vater am Tor des Bruchs?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-bolt-lane',
      title: 'Die Tür mit dem Riegel · Riegelgasse im Kreidehang',
      question: 'Wie viele Türen der Riegelgasse lassen sich wirklich öffnen?' },
  ],
} satisfies BiomeHistory
