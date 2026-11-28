import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Meine Großmutter lernte das Dachdecken im Regenwald. Trocken war ein Dach für sie erst, wenn darunter Salz über Nacht rieselfähig blieb.',
  ],
  book: {
    title: 'Die Salzprobe',
    pages: [
      'Am Farnschrein legten die Dachdecker eine Schale Salz unter ihr frisches Flechtwerk. Am Morgen war sie nass, obwohl es kaum geregnet hatte. Der Meister wollte alles abreißen.',
      'Von der Kronenwarte sah die Lehrtochter einen Farn, der Tau genau auf den First leitete. Sie bog einen Wedel um. Beim nächsten Wolkenbruch rieselte das Salz trocken durch ihre Finger.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-regenwald-court',
      title: 'Die Salzprobe · Überwucherter Farnschrein',
      question: 'Warum war die erste Salzschale nass und die zweite trocken?' },
    { id: 'q101', after: 'q100', prefab: 'regional-regenwald-lookout',
      title: 'Die Salzprobe · Kronenwarte am Farnhang',
      question: 'Wohin lief der Tau oberhalb des Firsts?' },
  ],
} satisfies BiomeHistory
