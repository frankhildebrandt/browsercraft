export interface PrefabProfile {
  readonly width: number
  readonly length: number
  readonly maxGroundRelief?: number
  readonly waterBody?: 'freshwater' | 'ocean'
  readonly faceWater?: true | 'coast'
  readonly faceUphill?: true | 'back'
  /** Clear depth across the footprint of a shallow-water building with rooms below the surface. */
  readonly minimumWaterDepth?: number
  readonly minimumDryRise?: number
  readonly requiresAccess?: true
  readonly height: number
  readonly groundProbeReach: number
}

/** Base dimensions for drawing and the reach of terrain probes around the anchor, in blocks. */
export const prefabProfiles = {
  compact: { width: 2, length: 2, height: 3, groundProbeReach: 4 },
  shallow: { width: 3, length: 1, height: 4, groundProbeReach: 4 },
  square: { width: 3, length: 3, height: 5, groundProbeReach: 5 },
  broad: { width: 4, length: 2, height: 4, groundProbeReach: 5 },
  deep: { width: 2, length: 4, height: 6, groundProbeReach: 6 },
  roomy: { width: 4, length: 3, height: 5, groundProbeReach: 6 },
  wide: { width: 5, length: 2, height: 6, groundProbeReach: 7 },
  grand: { width: 5, length: 4, height: 7, groundProbeReach: 7 },
} as const satisfies Record<string, PrefabProfile>
