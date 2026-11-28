import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Früher rief der Bäcker die Straßennamen aus, wenn das Brot fertig war. So kam die Krustengasse zu ihrem Namen.',
  ],
  book: {
    title: 'Die Krustengasse',
    pages: [
      'An der Klinkerbrennerei hing im Hungerwinter eine Liste mit Hausnummern. Manche Familien hatten ihre Wohnung verloren und standen auf keiner Liste mehr. Der Bäcker ließ die Kreide stecken.',
      'Am Güterhof rief er fortan Straßennamen aus und brach die Laibe vor aller Augen. Auch die Leute ohne Schlüssel konnten sich anstellen. Den Namen Krustengasse hat keine Behörde erfunden.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-urban-kiln',
      title: 'Die Krustengasse · Städtische Klinkerbrennerei',
      question: 'Wer fehlte auf der Liste der Klinkerbrennerei?' },
    { id: 'q101', after: 'q100', prefab: 'regional-urban-warehouse',
      title: 'Die Krustengasse · Güterhof am Stadtrand',
      question: 'Warum rief der Bäcker am Güterhof ganze Straßen aus?' },
  ],
} satisfies BiomeHistory
