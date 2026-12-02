import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Nach jedem Sturm flocht unsere Nachbarin den längsten Tang zum Kranz. Der größte passte erst um die dritte Haustür.',
  ],
  book: {
    title: 'Der offene Knoten',
    pages: [
      'Im Tangbogen verfing sich der Kranz, mit dem die Kinder den Frühlingsfang begrüßen wollten. Als Mira hinabtauchte, zog die Strömung das Geflecht um ihren Arm.',
      'Der Wächter erkannte an der gespannten Leine, dass sie Hilfe brauchte. Er schnitt seinen schönsten Kranz auf und zog sie heraus. Seither lassen die Kinder in jedem Kranz eine Handbreit offen.',
      'Mira brachte den aufgeschnittenen Kranz ins Rochenhaus. Noch heute setzt die Wache vor den Tangfenstern eine rote Marke. Erst wenn draußen jemand an der Leine zieht, brennt am Bug das Licht.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-kelpkueste-reef',
      title: 'Der offene Knoten · Bogengang im Tangwald',
      question: 'Welche Schlinge konnte Mira unter Wasser nicht öffnen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-kelpkueste-waterfront',
      title: 'Der offene Knoten · Küstenpfahlwacht der Taucher',
      question: 'Warum haben die Festkränze heute eine Lücke?' },
    { id: 'q102', after: 'q101', prefab: 'kelp-ray-house',
      title: 'Der offene Knoten · Antwort von der Boje',
      question: 'Woran erkennt die Wache, dass jemand die Boje erreicht hat?' },
  ],
} satisfies BiomeHistory
