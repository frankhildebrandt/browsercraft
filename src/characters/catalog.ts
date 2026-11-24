export const presentations = ['Mann', 'Frau'] as const
export const bodies = ['Zierlich', 'Schlank', 'Ausgewogen', 'Athletisch', 'Breit', 'Stämmig', 'Kräftig', 'Hager'] as const
export const heights = ['Sehr klein', 'Klein', 'Mittelgroß', 'Groß', 'Sehr groß'] as const
export const heads = ['Kantig', 'Rund', 'Schmal', 'Breit', 'Herzförmig', 'Trapez'] as const
export const hairstyles = ['Kahl', 'Kurz', 'Scheitel', 'Stachelkamm', 'Zopf', 'Schulterlang', 'Dutt', 'Doppelflechten', 'Drehknoten'] as const
export const sculptedHairStyles = { crest: 3, braids: 7, twist: 8 } as const
export const beards = ['Keiner', 'Stoppeln', 'Schnurrbart', 'Spitzbart', 'Vollbart', 'Bartflechten'] as const
export const eyes = ['Wach', 'Schmal', 'Groß', 'Streng', 'Finster', 'Zornig', 'Misstrauisch', 'Müde', 'Sanft'] as const
export const brows = ['Automatisch', 'Gerade', 'Rund', 'Kantig', 'Buschig', 'Schmal'] as const
export const markings = ['Keine', 'Sommersprossen', 'Narbe', 'Kriegsstreifen', 'Stirnraute', 'Wangenrunen', 'Schläfenflecken', 'Augenmaske'] as const
export const noses = ['Klein', 'Gerade', 'Breit', 'Stups', 'Adlernase'] as const
export const mouths = ['Gerade', 'Lächelnd', 'Schmal', 'Breit', 'Grimmig', 'Zähnefletschend', 'Spöttisch', 'Verkniffen'] as const
export const traits = ['Dezent', 'Ausgeprägt', 'Markant'] as const

export const dyes = [
  ['Leinen', 0xe9d8ad], ['Kreide', 0xf4efdf], ['Stein', 0x9ba3a6], ['Eisen', 0x596875],
  ['Kohle', 0x282c39], ['Sand', 0xc39b65], ['Umbra', 0x664433], ['Bronze', 0xac683c],
  ['Kupfer', 0xd47e52], ['Gold', 0xeabb55], ['Bernstein', 0xf09331], ['Koralle', 0xe77263],
  ['Zinnober', 0xb84337], ['Krapprot', 0x882d4d], ['Pflaume', 0x572d64], ['Lavendel', 0xb898db],
  ['Amethyst', 0x8656ae], ['Nebellila', 0x7074a3], ['Nachtblau', 0x293c76], ['Kobalt', 0x416fbe],
  ['Gletscher', 0x8cbedc], ['Eisminze', 0xb0e3dc], ['Türkis', 0x459b9d], ['Petrol', 0x246473],
  ['Seegras', 0x285c48], ['Tanne', 0x3d7850], ['Moos', 0x6c843e], ['Farn', 0x95bd6c],
  ['Olive', 0xa29d48], ['Schwefel', 0xdddb6d], ['Altrosa', 0xc88aa4], ['Birnenholz', 0x805d54],
] as const

export const skinColors = [
  ['Porzellan', 0xf0cfb9], ['Pfirsich', 0xe5aa8b], ['Sand', 0xc98e66], ['Kupfer', 0xa76046],
  ['Kastanie', 0x865141], ['Mahagoni', 0x653b36], ['Mokka', 0x4b3231], ['Ebenholz', 0x382829],
  ['Salbei', 0x99aa73], ['Moos', 0x637e51], ['Jade', 0x548a75], ['Smaragd', 0x366354],
  ['Brandrot', 0xa55449], ['Ocker', 0xb47849], ['Rindenbraun', 0x695a49], ['Knochenweiß', 0xbeb7a6],
  ['Aschgrau', 0x848989], ['Frostblau', 0x8fb1c4], ['Schieferblau', 0x536e91], ['Schimmerblau', 0x647abd],
  ['Flieder', 0xab8bc0], ['Tintenlila', 0x72548b], ['Dämmergrau', 0x524d71], ['Rosé', 0xcf93a5],
] as const

export const hairColors = [
  ['Tiefschwarz', 0x29242d], ['Dunkelbraun', 0x493039], ['Kastanie', 0x704037], ['Rotbraun', 0x984b39],
  ['Kupferrot', 0xc86638], ['Honigblond', 0xd69e54], ['Flachsblond', 0xe3c88c], ['Silber', 0xb9bec7],
  ['Schneeweiß', 0xe8e4e4], ['Taubengrau', 0x7b7882], ['Moosgrün', 0x546244], ['Meeresgrün', 0x386b69],
  ['Saphir', 0x445995], ['Violett', 0x784b93], ['Rosenrot', 0xa84a68], ['Nebelrosa', 0xd18ea5],
] as const

export const eyeColors = [
  ['Dunkelbraun', 0x433036], ['Haselnuss', 0x865333], ['Bernstein', 0xbd852e], ['Smaragd', 0x4d975b],
  ['Moosgrün', 0x666f3f], ['Himmelblau', 0x528fc4], ['Eisblau', 0x76cacf], ['Grau', 0x6b7786],
  ['Violett', 0x8b65af], ['Rubin', 0xb84559], ['Goldlicht', 0xeacb56], ['Perlmutt', 0xe2e0d1],
] as const

export const folk = [
  { name: 'Wegmenschen', description: 'Gerade Ohren und ausgewogene Züge', anatomy: 'human', skin: 2, hair: 2, scale: 1, width: 1 },
  { name: 'Karruk', description: 'Breiter Unterkiefer und sichtbare Hauer', anatomy: 'tusk', skin: 9, hair: 1, scale: 1.04, width: 1.13 },
  { name: 'Funklinge', description: 'Klein mit seitlich abstehenden Ohren', anatomy: 'gnome', skin: 1, hair: 5, scale: .85, width: .91 },
  { name: 'Basaltzwerge', description: 'Kompakt mit kräftigem Kinn', anatomy: 'dwarf', skin: 3, hair: 3, scale: .9, width: 1.19 },
  { name: 'Lichthain-Elfen', description: 'Lange, hoch angesetzte Spitzohren', anatomy: 'elf', skin: 0, hair: 6, scale: 1.05, width: .9 },
  { name: 'Auerochsenvolk', description: 'Hörner, breite Schnauze und gespaltene Hufe', anatomy: 'ox', skin: 14, hair: 1, scale: 1.08, width: 1.19 },
  { name: 'Grabwache', description: 'Markante Augenhöhlen und Knochenzüge', anatomy: 'bone', skin: 15, hair: 8, scale: .99, width: .91 },
  { name: 'Sterngeweihte', description: 'Gestufte Stirnhörner und Kinnzapfen', anatomy: 'star', skin: 19, hair: 7, scale: 1.06, width: 1.01 },
  { name: 'Moorhauer', description: 'Lange Ohren, gebogene Hauer und eine breite Nase', anatomy: 'troll', skin: 18, hair: 11, scale: 1.05, width: .95 },
  { name: 'Stollenwichtel', description: 'Große Ohren und spitz zulaufende Schnauze', anatomy: 'kobold', skin: 13, hair: 2, scale: .86, width: .87 },
  { name: 'Dorngänger', description: 'Seitlich geschwungene Hörner und Ziegenhufe', anatomy: 'satyr', skin: 12, hair: 3, scale: 1.02, width: .98 },
  { name: 'Korallenleute', description: 'Breite Kiemen und seitliche Flossen', anatomy: 'reef', skin: 10, hair: 11, scale: .99, width: .93 },
  { name: 'Glutschuppen', description: 'Eckige Schuppenschnauze und Rückenstacheln', anatomy: 'scale', skin: 12, hair: 0, scale: 1.03, width: 1.08 },
  { name: 'Pilzhütler', description: 'Gestufte Schirmkrone mit farbigen Sporenflecken', anatomy: 'spore', skin: 23, hair: 14, scale: .92, width: 1.03 },
  { name: 'Felsgeborene', description: 'Facettierte Schläfen und Steinplatten', anatomy: 'stone', skin: 16, hair: 9, scale: 1.02, width: 1.16 },
  { name: 'Dämmerluchse', description: 'Hoch sitzende Pinselohren und helle Wangen', anatomy: 'lynx', skin: 5, hair: 0, scale: .98, width: .97 },
] as const

export type FolkId = typeof folk[number]['anatomy']

// The original feature order is shared by every character code version.
const codedFeatures = {
  folk, presentation: presentations, body: bodies, height: heights, head: heads, hair: hairstyles, beard: beards,
  eyes, nose: noses, mouth: mouths, markings, traits, skin: skinColors, hairColor: hairColors, beardColor: hairColors,
  iris: eyeColors, paint: dyes,
} as const

export const legacyFeatureKeys = Object.keys(codedFeatures) as (keyof typeof codedFeatures)[]
export const features = { ...codedFeatures, brows } as const
export type Feature = keyof typeof features
