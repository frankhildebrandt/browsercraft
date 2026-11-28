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
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-zedernhochland-lookout',
      title: 'Ein Sonntag in der Truhe · Harzpfad-Warte',
      question: 'Warum glaubte der Junge trotz des leeren Schiffes an die Heimkehr?' },
    { id: 'q101', after: 'q100', prefab: 'regional-zedernhochland-refuge',
      title: 'Ein Sonntag in der Truhe · Zedernpasshaus',
      question: 'Wessen Kerbe war in dem frischen Zedernspan?' },
  ],
} satisfies BiomeHistory
