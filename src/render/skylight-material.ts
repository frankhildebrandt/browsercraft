import { ShaderChunk } from 'three'
import type { Material } from 'three'

/** three's lighting chunk with the outdoor lights scaled by the voxel's daylight; read at compile time, after patches. */
function skylitLighting() {
  return ShaderChunk.lights_fragment_begin
    .replace('getDirectionalLightInfo( directionalLight, directLight );',
      'getDirectionalLightInfo( directionalLight, directLight );\n directLight.color *= voxelDaylight;')
    .replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );',
      'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor ) * voxelDaylight;')
    .replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );',
      'getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal ) * voxelDaylight;')
    .replace('irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );',
      'irradiance += getLightProbeIrradiance( lightProbe, geometryNormal ) * voxelDaylight;')
}

/** Attenuate the outdoor lights and the sky probe alone. Keep point lights and emissive textures in caves. */
export function applySkylight(material: Material) {
  const previous = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    shader.vertexShader = 'attribute float skylight;\nvarying float voxelDaylight;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvoxelDaylight = skylight;')
    shader.fragmentShader = 'varying float voxelDaylight;\n' +
      shader.fragmentShader.replace('#include <lights_fragment_begin>', skylitLighting())
  }
}
