import { voiceOrganPipe } from 'slop3.js/audio/partials'
export { voiceOrganPipe }

export function organNote(context: AudioContext, frequency: number) {
  const { sampleRate } = context
  const buffer = context.createBuffer(1, Math.ceil(sampleRate * 1.65), sampleRate)
  voiceOrganPipe(buffer.getChannelData(0), sampleRate, frequency)
  return buffer
}
