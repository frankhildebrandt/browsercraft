import { cloudDensityGlsl, cloudProfileGlsl } from 'slop3.js/webgl/cloud-density'

export const cloudDensityShader = /* glsl */ `
  uniform highp sampler3D cloudNoise;
  ${cloudProfileGlsl}
  ${cloudDensityGlsl}
`
