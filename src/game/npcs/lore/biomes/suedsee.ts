import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Ein Steuermann legte seine ganze Reiseroute aus Muscheln. Seine Tochter konnte sie mit geschlossenen Augen lesen.',
  ],
  book: {
    title: 'Die Karte in der Hand',
    pages: [
      'Im Riffhof rüttelte eine Welle die Muschelkarte auseinander. Der Steuermann griff nach den größten Schalen. Seine Tochter sammelte zuerst die kleinste ein.',
      'Am Korallenpier legte sie die Route aus dem Gedächtnis neu. Die kleine Schale war die einzige Untiefe vor der Einfahrt. An diesem Morgen überließ ihr der Vater zum ersten Mal das Ruder.',
      'Unter dem Sternendach band die Tochter die kleine raue Schale an den dritten Sparren von der Seeseite. Sie hängt tiefer als alle anderen, damit man sie im Dunkeln mit der Hand findet. Wer heute die Einfahrt lernt, liegt darunter auf der Matte und zeigt mit dem Fuß auf den Peilstein dazu.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-suedsee-reef',
      title: 'Die Karte in der Hand · Riffhof der Muschelsammler',
      question: 'Welche Muschel rettete die Tochter vor der nächsten Welle?' },
    { id: 'q101', after: 'q100', prefab: 'regional-suedsee-waterfront',
      title: 'Die Karte in der Hand · Korallenpier mit Sonnenhalle',
      question: 'Warum überließ der Vater ihr bei der Einfahrt das Ruder?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-star-roof',
      title: 'Die Karte in der Hand · Sternendach der Steuerleute',
      question: 'An welchem Sparren hängt die kleine Schale?' },
  ],
} satisfies BiomeHistory
