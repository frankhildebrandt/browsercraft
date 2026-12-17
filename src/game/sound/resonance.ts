import { voiceBowl } from 'slop3.js/audio/partials'

export function resonanceNote(context: AudioContext, frequency: number) {
  const { sampleRate } = context
  const note = context.createBuffer(1, Math.floor(sampleRate * .82), sampleRate)
  voiceBowl(note.getChannelData(0), sampleRate, frequency)
  return note
}
