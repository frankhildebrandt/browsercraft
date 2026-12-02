import { Block as B } from '../../world/block-ids'
import { sameCell, type Vec3 } from '../../world/grid'
import { weatherStations } from '../../world/prefabs/island/parts/wolkenbrief/instruments'
import type { Session } from '../session'

const windWords = ['schwacher Wind', 'mäßiger Wind', 'starker Wind']
const cloudWords = ['wenige Wolken', 'aufgelockerte Wolken', 'geschlossene Wolkendecke']
const grade = (strength: number) => strength < 1 / 3 ? 0 : strength < 2 / 3 ? 1 : 2
const letter = (wind: number, cloud: number) => `Wolkenbrief an den Pass: ${windWords[wind]}, ${cloudWords[cloud]}.`

/** Keep each observation in its instrument until the desk stamps both into a persistent dispatch. */
export function useWeatherRecorder({ world, weather, weatherTime, time }: Session, cell: Vec3): string {
  const site = [...world.terrain.nearbySurfacePrefabs(cell[0], cell[2], 1)]
    .find(p => p.design.id === 'alpen-wolkenbriefwarte' && p.contains(cell))
  if (!site) return 'Dieses Instrument gehört zu keiner Wolkenbriefwarte.'
  const wind = site.world(...weatherStations.wind), cloud = site.world(...weatherStations.cloud), desk = site.world(...weatherStations.desk)
  const id = world.read(...cell)
  for (const [at, base, field, words] of [[wind, B.WindRecorder, 'wind', windWords], [cloud, B.CloudMirror, 'cloud', cloudWords]] as const) {
    if (!sameCell(cell, at) || id < base || id > base + 3) continue
    const sample = grade(weather.sample(weatherTime, time)[field])
    const next = base + 1 + sample
    if (id !== next && !world.replaceBlockStates([{ cell, from: id, block: next }])) return 'Das Messblatt ließ sich nicht einspannen.'
    return `Auf dem Messblatt steht „${words[sample]}“.`
  }
  const sheet = site.world(...weatherStations.sheet), sheetId = world.read(...sheet)
  const last = sheetId - B.WeatherDispatch
  const previous = last >= 0 && last < 9 ? letter(Math.floor(last / 3), last % 3) : undefined
  if (sameCell(cell, sheet) && previous) return previous
  if (!sameCell(cell, desk) || id !== B.WeatherPress) return 'Hier fehlt das passende Instrument.'
  const windId = world.read(...wind), cloudId = world.read(...cloud)
  const w = windId - B.WindRecorder - 1, c = cloudId - B.CloudMirror - 1
  if (w < 0 || w > 2 || c < 0 || c > 2) {
    const missing = w < 0 || w > 2 ? 'die Windmessung unten' : 'die Wolkenmessung oben'
    return `Für den nächsten Brief fehlt ${missing}.`
  }
  if (sheetId !== B.Air && !previous) return 'Das Ausgabefach neben der Briefpresse ist belegt.'
  const stamped = world.replaceBlockStates([
    { cell: wind, from: windId, block: B.WindRecorder },
    { cell: cloud, from: cloudId, block: B.CloudMirror },
    { cell: sheet, from: sheetId, block: B.WeatherDispatch + w * 3 + c },
  ])
  return stamped ? letter(w, c) : 'Ein Messblatt wurde gerade gewechselt. Prüfe den Tisch noch einmal.'
}
