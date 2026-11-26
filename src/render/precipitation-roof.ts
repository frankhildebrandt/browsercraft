/**
 * The roof height map shared by rain, snow and grass. The guard declares it once per shader, so materials with
 * both wet and snowy ground spend a single texture unit on it.
 */
export const precipitationRoofShader = /* glsl */ `
  #ifndef PRECIPITATION_ROOF
  #define PRECIPITATION_ROOF
  uniform sampler2D rainCeiling;
  uniform vec2 rainOrigin;
  #endif
`
