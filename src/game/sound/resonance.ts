const partials = [[1, .66, 5.5], [2.02, .22, 9.4], [2.76, .12, 12.3]] as const

/** Synthesize the short ring of a struck bowl with a soft onset and damped overtones. */
export function resonanceNote(context: AudioContext, frequency: number) {
  const { sampleRate } = context
  const note = context.createBuffer(1, Math.floor(sampleRate * .82), sampleRate)
  const data = note.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    const time = i / sampleRate
    const phase = time * frequency * 2 * Math.PI
    let value = 0
    for (const [ratio, gain, damping] of partials) value += Math.sin(phase * ratio) * gain * Math.exp(-time * damping)
    data[i] = value * Math.min(1, time * 170, (data.length - i - 1) / (sampleRate * .045))
  }
  return note
}
