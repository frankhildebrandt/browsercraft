import { graphicsPresets } from './graphics-presets'

/** What "Optimal" prefers: richer images at 30 fps, a balance at 60 fps, or the display's full frame rate. */
export const optimalGoals = {
  look: 'Optik · 30 fps', balanced: 'Ausgewogen · 60 fps', framerate: 'Bildrate · Bildschirmfrequenz',
} as const
export type OptimalGoal = keyof typeof optimalGoals

/** Share of the frame budget a stage may use, leaving room for busier scenes, the HUD and the game logic. */
const HEADROOM = .85
const TOP = graphicsPresets.length - 1

/** Known chips by the slider stage they start the measurement at; the first match wins. */
const chipTiers: readonly [RegExp, number][] = [
  [/swiftshader|llvmpipe|software|basic render/i, 0],
  [/rtx\s*(40|50)\d\d|rx\s*(79|89|99)\d\d|apple m\d (max|ultra)/i, 5],
  [/rtx\s*(20|30)\d\d|rx\s*(6[789]|7[6-8])\d\d|apple m\d pro|arc a7/i, 4],
  [/gtx\s*1[0-6]\d\d|rx\s*(5[5-7]|6[56])\d\d|apple m\d|apple gpu|radeon pro/i, 3],
  [/iris xe|radeon(\(tm\))? graphics|vega|arc/i, 2],
  [/intel|uhd|hd graphics|adreno|mali|powervr/i, 1],
]

/** Starting stage for a WebGL renderer string; an unknown or hidden chip starts in the middle. */
export function gpuTier(renderer: string) {
  return chipTiers.find(([pattern]) => pattern.test(renderer))?.[1] ?? 2
}

/** Frame budget in milliseconds for a goal and the measured display refresh rate. */
export function targetFrameTime(goal: OptimalGoal, refreshRate: number) {
  const fps = goal === 'look' ? 30 : goal === 'balanced' ? 60 : Math.max(60, refreshRate)
  return 1000 / fps
}

/**
 * Find the heaviest stage within `budget` ms per frame, starting at `start`: climb while stages fit, otherwise step
 * down until one fits or the lightest stage is reached. `measure` renders a stage and returns its frame time.
 */
export async function chooseStage(start: number, measure: (stage: number) => Promise<number>, budget: number) {
  const fits = async (stage: number) => await measure(stage) <= budget * HEADROOM
  let stage = Math.max(0, Math.min(TOP, start))
  if (await fits(stage)) {
    while (stage < TOP && await fits(stage + 1)) stage++
    return stage
  }
  while (stage > 0) {
    stage--
    if (await fits(stage)) return stage
  }
  return stage
}
