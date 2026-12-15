/** Use the same page capacities for the native and Three.js terrain renderers. */
export const terrainPage = {
  verticesPerPage: 512 * 1024,
  indicesPerPage: 768 * 1024,
  meshesPerPage: 16 * 1024,
} as const
