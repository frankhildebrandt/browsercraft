import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Ein Span Zeder gehörte früher in jede Seemannstruhe. Mein Bruder sagte, so rieche sogar auf See der Sonntag nach Hause.',
  ],
  book: {
    title: 'Ein Sonntag in der Truhe',
    pages: [
      'An der Harzpfad-Warte wartete ein Junge auf seinen Bruder. Das Schiff war ohne ihn zurückgekehrt. In seiner Truhe lag ein Zedernspan mit einer frisch eingeschnittenen Kerbe.',
      'Im Passhaus erkannte die Schreinerin ihr Zeichen. Sie hatte dem Bruder auf der Nachbarinsel eine neue Truhe gebaut. Mit dem nächsten Schiff kam er heim, einen Sonntag später als versprochen.',
      'Die Brüder trugen die alte Truhe hinauf in den Kerbturm. Dort steckt für jede Truhe, die das Hochland verlassen hat, ein Span am Mittelstamm. Kommt jemand heim, schneidet die Schreinerin eine zweite Kerbe daneben. Der Span des Bruders hat seit jenem Sonntag zwei.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-zedernhochland-lookout',
      title: 'Ein Sonntag in der Truhe · Harzpfad-Warte',
      question: 'Warum glaubte der Junge trotz des leeren Schiffes an die Heimkehr?' },
    { id: 'q101', after: 'q100', prefab: 'regional-zedernhochland-refuge',
      title: 'Ein Sonntag in der Truhe · Zedernpasshaus',
      question: 'Wessen Kerbe war in dem frischen Zedernspan?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-notch-tower',
      title: 'Ein Sonntag in der Truhe · Kerbturm der Truhenschreinerin',
      question: 'Woran erkennt man im Kerbturm, wessen Truhe heimgekehrt ist?' },
  ],
} satisfies BiomeHistory
