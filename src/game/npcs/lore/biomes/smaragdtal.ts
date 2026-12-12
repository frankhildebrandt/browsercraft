import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Meine Tante tauschte ihren ersten Smaragd gegen Saatkartoffeln. Von den Kartoffeln hat sie noch drei Winter später erzählt.',
  ],
  book: {
    title: 'Der Preis der Kartoffel',
    pages: [
      'Im Talhaus gab eine Steinsucherin ihren ersten Smaragd für einen Sack schrumpeliger Kartoffeln her. Selbst ihre Kinder hielten den Tausch für schlecht. Sie schnitt die Knollen so, dass jedes Stück ein Auge behielt.',
      'Auf den Quellterrassen setzte sie die Stücke in feuchte Erde. Jahre später kam der Händler wieder. Von seinem Smaragd erzählte niemand mehr, während am Tisch für ihn schon eine Schüssel dampfte.',
      'Die Schüssel, die für den Händler dampfte, kam aus dem Stufenofen am Hang. Dort brennt das Tal einmal im Jahr für jedes Kind eine grüne Schüssel. Die Tante hatte eine mehr bestellt. In ihrem Boden stand kein Name, nur ein eingeritztes Kartoffelauge wie bei allen anderen.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-smaragdtal-refuge',
      title: 'Der Preis der Kartoffel · Talhaus der Steinsucher',
      question: 'Warum kaufte die Steinsucherin ausgerechnet die schrumpeligen Kartoffeln?' },
    { id: 'q101', after: 'q100', prefab: 'regional-smaragdtal-terrace',
      title: 'Der Preis der Kartoffel · Smaragdterrassen der Quellfinder',
      question: 'Wie viele Knollen gingen aus ihrem ersten Sack hervor?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-dragon-kiln',
      title: 'Der Preis der Kartoffel · Stufenofen der grünen Schüsseln',
      question: 'Was ritzt die Töpferin in den Boden jeder Schüssel?' },
  ],
} satisfies BiomeHistory
