export interface LoreQuest {
  /** Permanent journal key within the island. q0–q63 belong to resident errands. */
  readonly id: string
  readonly after?: string
  readonly question: string
  readonly prefab: string
  readonly title: string
}

export interface BiomeHistory {
  readonly stories: readonly string[]
  readonly book: { readonly title: string; readonly pages: readonly [string, ...string[]] }
  readonly quests: readonly LoreQuest[]
}
