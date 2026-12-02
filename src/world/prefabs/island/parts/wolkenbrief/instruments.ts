import type { Vec3 } from '../../../../grid'

/** Instrument and desk centres in the same frame as the public entrance. */
export const weatherStations = {
  wind: [-10, 5, -2],
  cloud: [10, 11, -4],
  desk: [-3, 5, -5],
  sheet: [-2, 5, -5],
} as const satisfies Record<string, Vec3>
