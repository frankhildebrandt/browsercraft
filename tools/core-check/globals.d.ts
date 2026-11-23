import type { Pose } from '../../src/game/player'

declare global {
  function structuredClone(value: Pose): Pose

  interface ImportMeta {
    glob<T>(patterns: readonly string[], options: { eager: true; import: 'default' }): Record<string, T>
  }
}
