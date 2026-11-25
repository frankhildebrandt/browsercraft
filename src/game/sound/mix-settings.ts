export const audioChannels = {
  music: 'Musik',
  ambient: 'Umgebung & Wetter',
  movement: 'Bewegung',
  actions: 'Aktionen',
  ui: 'Menü & Erfolge',
} as const

export type AudioChannel = keyof typeof audioChannels
export const channelIds = Object.keys(audioChannels) as AudioChannel[]
export type AudioLevels = Record<AudioChannel, number>

export interface AudioSettings {
  volume: number
  muted: boolean
  audioLevels: AudioLevels
}

export function readAudioLevels(value: unknown): AudioLevels {
  const levels = value && typeof value === 'object' ? value as Partial<Record<AudioChannel, unknown>> : {}
  const read = (id: AudioChannel) => {
    const level = levels[id]
    return typeof level === 'number' && Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : id === 'music' ? .35 : 1
  }
  return { music: read('music'), ambient: read('ambient'), movement: read('movement'), actions: read('actions'), ui: read('ui') }
}
