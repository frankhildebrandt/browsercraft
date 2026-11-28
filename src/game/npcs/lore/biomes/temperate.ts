import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Früher pflanzte man für jedes neue Haus einen Apfelbaum. Meine Mutter kannte das Dorf noch an seinen Äpfeln.',
  ],
  book: {
    title: 'Der Baum vor der Tür',
    pages: [
      'Bei der Heckenhütte stand nach dem Hochwasser nur noch ein Apfelbaum. Drei Heimkehrer beanspruchten den Platz. Die Schreiberin schnitt eine Frucht auf und gab jedem ein Stück.',
      'Am Birnweghof erkannte ein Kind den säuerlichen Geschmack aus dem Kuchen seiner Großmutter. Die Frau bekam den Platz zurück. Für die beiden anderen Häuser veredelte sie im Frühjahr je einen jungen Baum.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-temperate-refuge',
      title: 'Der Baum vor der Tür · Heckenhütte',
      question: 'Wer konnte nach der Flut einen Hausplatz am Geschmack erkennen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-temperate-terrace',
      title: 'Der Baum vor der Tür · Birnweghof',
      question: 'Woher kamen die Bäume für die beiden anderen Familien?' },
  ],
} satisfies BiomeHistory
