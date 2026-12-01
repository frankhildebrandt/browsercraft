/** Voice an open flue with a brief chiff, a swelling fundamental and a slow release of wind. */
export function voiceOrganPipe(data: Float32Array, sampleRate: number, frequency: number) {
  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate
    const phase = 2 * Math.PI * frequency * t + .035 * Math.sin(2 * Math.PI * 3 * t)
    const breath = (1 - Math.exp(-t * 12)) * Math.exp(-Math.max(0, t - .8) * 5)
    const flue = .72 * Math.sin(phase) + .16 * Math.sin(2 * phase) + .09 * Math.sin(3 * phase)
    const chiff = .14 * Math.exp(-22 * t) * Math.sin(phase * 5.03)
    data[i] = breath * (flue + chiff) * Math.min(1, (data.length - i - 1) / (sampleRate * .06))
  }
}

export function organNote(context: AudioContext, frequency: number) {
  const { sampleRate } = context
  const buffer = context.createBuffer(1, Math.ceil(sampleRate * 1.65), sampleRate)
  voiceOrganPipe(buffer.getChannelData(0), sampleRate, frequency)
  return buffer
}
