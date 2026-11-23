export type ToolTier = 0 | 1 | 2
export type Tool = (
  | { kind: 'pick'; tier: 1 | 2 }
  | { kind: 'shovel' | 'hoe' | 'axe' | 'firestarter' }
) & { speed?: number }

export function toolTier(tool?: Tool): ToolTier {
  return tool?.kind === 'pick' ? tool.tier : 0
}

export const toolName = (tier: ToolTier) => tier === 1 ? 'Holzspitzhacke' : 'Steinspitzhacke'
