export const TRACK_ID = /^\d{2}-[a-f0-9]{16}$/

interface Track { id: string; title: string; duration: number }

export function soundtrackCatalog(raw: string): Track[] {
  const entries: unknown = JSON.parse(raw)
  if (!Array.isArray(entries)) throw new Error('Invalid soundtrack catalog')
  return entries.filter((entry): entry is Track => entry && typeof entry.id === 'string' && TRACK_ID.test(entry.id) &&
    typeof entry.title === 'string' && typeof entry.duration === 'number' && entry.duration > 0 && entry.duration <= 360)
    .map(({ id, title, duration }) => ({ id, title, duration }))
}
