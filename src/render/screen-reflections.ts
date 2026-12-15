import { screenReflectionsGlsl } from 'slop3.js/webgl/screen-reflections'
import type { WebGLProgramParametersWithUniforms } from 'three'
import type { FrameHistory } from './post/frame-history'
import { screenNoiseShader } from './post/screen-pass'
import { ShaderFeature } from 'slop3.js/three/shader-feature'

/** Surfaces rougher than this keep their classic reflection; smoother ones blend in the traced one. */
const GLOSSY = .5

/**
 * March the reflected view ray through last frame's color and view distance. Returns the reflected color and a
 * confidence that fades toward screen edges, rays toward the camera and long marches. `screenMirror` traces once
 * per fragment, so glossy lighting and the rain sheen share one result. Both trace along the unperturbed surface
 * normal: a film of water is flat, and normal-mapped joints would scatter the mirror into noise.
 */
const traceShader = /* glsl */ `
  #define SCREEN_REFLECTIONS
  uniform sampler2D reflectionHistory;
  uniform mat4 reflectionReproject;
  uniform float reflectionActive;
  ${screenNoiseShader}

  #define S3_REFLECTION_MATRIX reflectionReproject
  ${screenReflectionsGlsl}

  vec4 tracedMirror = vec4(0.0);
  bool mirrorTraced = false;
  vec4 screenMirror(vec3 position, vec3 normal) {
    if (!mirrorTraced) {
      tracedMirror = s3TraceReflection(reflectionHistory, position, normal,
        reflectionActive, screenNoise(gl_FragCoord.xy));
      mirrorTraced = true;
    }
    return tracedMirror;
  }
`

const glossyReflection = /* glsl */ `
  if (material.roughness < ${GLOSSY}) {
    vec4 mirrored = screenMirror(-vViewPosition, nonPerturbedNormal);
    radiance = mix(radiance, mirrored.rgb, mirrored.a * (1.0 - smoothstep(0.12, ${GLOSSY}, material.roughness)));
  }
  #include <lights_fragment_end>
`

/**
 * Screen-space reflections on glossy and wet terrain, traced through the previous frame. The rain sheen picks
 * them up through `SCREEN_REFLECTIONS`, so puddles mirror houses and trees instead of only the horizon color.
 */
export class ScreenReflections extends ShaderFeature {
  constructor(private readonly history: FrameHistory['uniforms']) {
    super('screen-reflections')
  }

  protected patch(shader: WebGLProgramParametersWithUniforms) {
    Object.assign(shader.uniforms, this.history)
    shader.fragmentShader = traceShader +
      shader.fragmentShader.replace('#include <lights_fragment_end>', glossyReflection)
  }
}
