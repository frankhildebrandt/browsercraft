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
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-smaragdtal-refuge',
      title: 'Der Preis der Kartoffel · Talhaus der Steinsucher',
      question: 'Warum kaufte die Steinsucherin ausgerechnet die schrumpeligen Kartoffeln?' },
    { id: 'q101', after: 'q100', prefab: 'regional-smaragdtal-terrace',
      title: 'Der Preis der Kartoffel · Smaragdterrassen der Quellfinder',
      question: 'Wie viele Knollen gingen aus ihrem ersten Sack hervor?' },
  ],
} satisfies BiomeHistory
