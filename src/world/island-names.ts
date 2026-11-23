import { ISLAND_NAME_LIMIT } from './sea-chart'

const ROOTS = [
  'Bernstein', 'Amsel', 'Aschen', 'Birken', 'Blaubeer', 'Brunnen', 'Buchen', 'Drossel',
  'Dünen', 'Ebereschen', 'Efeu', 'Eiben', 'Eichen', 'Erlen', 'Eulen', 'Falken',
  'Farn', 'Felsen', 'Fichten', 'Flieder', 'Fuchs', 'Glut', 'Gold', 'Hagebutten',
  'Hasen', 'Hasel', 'Heide', 'Hirsch', 'Iris', 'Kiefern', 'Klee', 'Korallen',
  'Kranich', 'Kupfer', 'Lärchen', 'Lilien', 'Linden', 'Luchs', 'Mond', 'Moos',
  'Morgen', 'Möwen', 'Nebel', 'Nessel', 'Otter', 'Perlen', 'Pinien', 'Raben',
  'Reiher', 'Rosen', 'Salz', 'Sanddorn', 'Schatten', 'Schilf', 'Schwalben', 'Silber',
  'Sonnen', 'Sperber', 'Sternen', 'Sturm', 'Tau', 'Wacholder', 'Weiden', 'Wolken',
]
const ENDINGS = ['aue', 'berg', 'bogen', 'bucht', 'grund', 'hain', 'hafen', 'höhe',
  'holm', 'insel', 'kap', 'klippen', 'riff', 'strand', 'ufer', 'wald']
const SHORT_NAMES = ROOTS.flatMap(root => ENDINGS.map(ending => root + ending))
const TAG_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const TAG_LENGTH = 26
const NAME_SPACE = 1n << 128n

export const islandNameKey = (name: string) => name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toUpperCase()

function randomNameId() {
  const words = crypto.getRandomValues(new Uint32Array(4))
  return words.reduce((id, word) => (id << 32n) | BigInt(word), 0n)
}

/** Prefer unclaimed words and grow a suffix only when disambiguation is needed. */
export function allocateIslandName(taken: ReadonlySet<string>, preferred?: string,
  id = randomNameId()): string {
  const start = Number(id % BigInt(SHORT_NAMES.length))
  const base = preferred?.trim() || SHORT_NAMES[start]
  if (!taken.has(islandNameKey(base))) return base
  if (!preferred) {
    for (let offset = 1; offset < SHORT_NAMES.length; offset++) {
      const name = SHORT_NAMES[(start + offset) % SHORT_NAMES.length]
      if (!taken.has(islandNameKey(name))) return name
    }
  }
  const tag = nameTag(id)
  for (let length = 4; length < TAG_LENGTH; length++) {
    const name = withTag(base, tag.slice(-length))
    if (!taken.has(islandNameKey(name))) return name
  }
  for (let offset = 0n; offset < NAME_SPACE; offset++) {
    const name = withTag(base, nameTag((id + offset) % NAME_SPACE))
    if (!taken.has(islandNameKey(name))) return name
  }
  throw new Error('Für diese Insel ist kein Name mehr verfügbar.')
}

/** Encode all 128 bits without losing leading zeros. */
function nameTag(id: bigint) {
  let tag = ''
  for (let i = 0; i < TAG_LENGTH; i++, id >>= 5n) tag = TAG_ALPHABET[Number(id & 31n)] + tag
  return tag
}

function withTag(base: string, tag: string) {
  const separator = ' · '
  const stem = base.slice(0, ISLAND_NAME_LIMIT - separator.length - tag.length).replace(/[\ud800-\udbff]$/u, '').trimEnd()
  return stem + separator + tag
}
