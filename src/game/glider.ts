import type { WindSample } from 'slop3.js/physics/airflow'
export { GliderFlight, type GliderPose } from 'slop3.js/physics/glider'
export type { WindSample as FlightAir } from 'slop3.js/physics/airflow'

export const stillAir: WindSample = { east: 0, south: 0, up: 0 }
