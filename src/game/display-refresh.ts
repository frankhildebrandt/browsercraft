/** Measure the display refresh rate from the median interval of `frames` animation frames. */
export function measureRefreshRate(frames = 24): Promise<number> {
  return new Promise(resolve => {
    const intervals: number[] = []
    let last = 0
    const tick = (now: number) => {
      if (last) intervals.push(now - last)
      last = now
      if (intervals.length < frames) {
        requestAnimationFrame(tick)
        return
      }
      intervals.sort((a, b) => a - b)
      resolve(1000 / Math.max(1, intervals[intervals.length >> 1]))
    }
    requestAnimationFrame(tick)
  })
}

/** Resolve on the next animation frame, so the page can paint a status update between long measurements. */
export const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
