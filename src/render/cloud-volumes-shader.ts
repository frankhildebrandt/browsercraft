import { cloudFieldGlsl, cloudMarchGlsl } from 'slop3.js/webgl/volumetric-clouds'
import { cloudDensityShader } from './cloud-density-shader'

export const cloudVolumeVertex = /* glsl */ `
  varying vec3 vCloudWorld;
  void main() {
    vec4 point = modelMatrix * vec4(position, 1.0);
    vCloudWorld = point.xyz;
    gl_Position = projectionMatrix * viewMatrix * point;
    gl_Position.z = min(gl_Position.z, gl_Position.w * .999999);
  }
`

export const cloudVolumeFragment = /* glsl */ `
  ${cloudDensityShader}
  uniform mat4 projectionMatrix;
  uniform vec3 cloudCenter;
  uniform vec3 cloudHalfSize;
  uniform vec2 cloudAxis;
  uniform vec2 cloudDrift;
  uniform vec2 skyOrigin;
  uniform bool cloudStreet;
  uniform float cloudCover;
  uniform float cloudWeight;
  uniform float cloudOffset;
  uniform int cloudSteps;
  uniform vec3 worldSunDirection;
  uniform float solarWarmth;
  uniform float solarCloudLight;
  uniform float daylight;
  uniform float stormFlash;
  uniform float weatherMist;
  uniform float ash;
  uniform vec3 mistColor;
  varying vec3 vCloudWorld;

  ${cloudFieldGlsl}
  ${cloudMarchGlsl}

  void main() {
    S3CloudBank bank = S3CloudBank(cloudCenter, cloudHalfSize, cloudAxis, cloudDrift, skyOrigin,
      cloudStreet, cloudCover, cloudWeight, cloudOffset, cloudSteps);
    S3CloudSun sun = S3CloudSun(worldSunDirection, solarWarmth, solarCloudLight, daylight, stormFlash, ash);
    vec3 ray = normalize(vCloudWorld - cameraPosition);
    S3CloudHit hit = s3MarchCloud(cloudNoise, bank, sun, cameraPosition, ray, gl_FragCoord.xy);
    if (hit.color.a <= 0.0) discard;
    vec4 projected = projectionMatrix * viewMatrix * vec4(cameraPosition + ray * hit.depth, 1.0);
    gl_FragDepth = min(.999999, projected.z / projected.w * .5 + .5);
    gl_FragColor = s3CloudHaze(hit, mistColor, weatherMist);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
