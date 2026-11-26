import type { WebGLProgramParametersWithUniforms } from 'three'
import type { FrameHistory } from './post/frame-history'
import { screenNoiseShader } from './post/screen-pass'
import { ShaderFeature } from './shader-feature'

const STEPS = 40
const REFINEMENTS = 5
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

  vec2 reflectionUv(vec3 point, out float distance) {
    vec4 clip = reflectionReproject * vec4(point, 1.0);
    distance = clip.w;
    return clip.xy / max(clip.w, 1e-4) * 0.5 + 0.5;
  }

  bool offScreen(vec2 uv) { return any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0))); }

  vec4 traceScreenReflection(vec3 position, vec3 normal) {
    vec3 ray = reflect(normalize(position), normal);
    float facing = 1.0 - smoothstep(0.1, 0.55, ray.z);
    if (reflectionActive < 0.5 || facing <= 0.0) return vec4(0.0);
    float viewDistance = -position.z;
    float stride = 0.1 + viewDistance * 0.03;
    vec3 point = position + normal * (0.02 + viewDistance * 0.004) + ray * stride * screenNoise(gl_FragCoord.xy);
    for (int i = 0; i < ${STEPS}; i++) {
      point += ray * stride;
      float rayDistance;
      vec2 uv = reflectionUv(point, rayDistance);
      if (rayDistance <= 0.0 || offScreen(uv)) break;
      float behind = rayDistance - texture2D(reflectionHistory, uv).a;
      if (behind > 0.0 && behind < stride * 2.5 + 0.15) {
        vec3 front = point - ray * stride;
        for (int j = 0; j < ${REFINEMENTS}; j++) {
          vec3 middle = (front + point) * 0.5;
          vec2 middleUv = reflectionUv(middle, rayDistance);
          if (rayDistance > texture2D(reflectionHistory, middleUv).a) point = middle; else front = middle;
        }
        uv = reflectionUv(point, rayDistance);
        vec2 edge = smoothstep(vec2(0.0), vec2(0.08), min(uv, 1.0 - uv));
        return vec4(texture2D(reflectionHistory, uv).rgb, facing * edge.x * edge.y * (1.0 - float(i) / float(${STEPS})));
      }
      stride *= 1.06;
    }
    return vec4(0.0);
  }

  vec4 tracedMirror = vec4(0.0);
  bool mirrorTraced = false;
  vec4 screenMirror(vec3 position, vec3 normal) {
    if (!mirrorTraced) {
      tracedMirror = traceScreenReflection(position, normal);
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
