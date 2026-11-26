import { Vector3 } from 'three'
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { FrameView } from './frame-view'
import { viewDepthShader } from './frame-view'
import { ScreenPainter, screenMaterial, screenNoiseShader, textureSlot } from './screen-pass'

const CONTACT_STEPS = 14

const fragmentShader = /* glsl */ `
  ${viewDepthShader}
  ${screenNoiseShader}
  uniform sampler2D tColor;
  uniform sampler2D tOcclusion;
  uniform vec3 sunView;
  uniform float sunStrength;
  varying vec2 vUv;

  /** Face normal from screen derivatives; call it outside divergent branches, where derivatives stay valid. */
  vec3 faceNormal(vec3 position) { return safeNormalize(cross(dFdx(position), dFdy(position))); }

  /** Darken lit faces whose short ray toward the sun hits nearby geometry in the depth buffer. */
  float contactShadow(vec3 position, vec3 normal, float distance) {
    float facing = dot(normal, sunView);
    if (sunStrength <= 0.0 || facing <= 0.04) return 1.0;
    float reach = clamp(distance * 0.025, 0.12, 0.9);
    vec3 stride = sunView * reach / float(${CONTACT_STEPS});
    vec3 ray = position + normal * (0.004 * distance + 0.01) + stride * screenNoise(gl_FragCoord.xy);
    float thickness = 0.18 + distance * 0.012;
    for (int i = 0; i < ${CONTACT_STEPS}; i++) {
      ray += stride;
      vec2 uv = projectView(ray);
      if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) break;
      float behind = -ray.z - viewDistance(sceneDepth(uv));
      if (behind > 0.012 && behind < thickness) {
        float fade = (1.0 - smoothstep(28.0, 70.0, distance)) * smoothstep(0.04, 0.25, facing);
        return 1.0 - 0.62 * sunStrength * fade;
      }
    }
    return 1.0;
  }

  /** Share of the pixel that is lit surface rather than fog in front of it, as the terrain fog wrote it to alpha. */
  float surfaceShare(vec4 color) { return clamp(color.a, 0.0, 1.0); }

  void main() {
    vec4 color = texture2D(tColor, vUv);
    float depth = sceneDepth(vUv);
    vec3 position = viewPosition(vUv, depth);
    vec3 normal = faceNormal(position);
    if (depth >= 1.0) { gl_FragColor = color; return; }
    float distance = -position.z;
    float shade = 1.0;
    #ifdef USE_OCCLUSION
      float occlusion = texture2D(tOcclusion, vUv).r;
      shade *= mix(1.0, occlusion, 0.92 * (1.0 - smoothstep(60.0, 140.0, distance)));
    #endif
    #ifdef USE_CONTACT
      shade *= contactShadow(position, normal, distance);
    #endif
    gl_FragColor = vec4(color.rgb * mix(1.0, shade, surfaceShare(color)), color.a);
  }
`

/** Apply ambient occlusion and screen-space contact shadows to the HDR color in one pass. */
export class ScreenShading {
  private readonly uniforms
  private readonly material
  private readonly painter = new ScreenPainter()

  constructor(private readonly view: FrameView) {
    this.uniforms = {
      ...view.uniforms, tColor: textureSlot(), tOcclusion: textureSlot(),
      sunView: { value: new Vector3() }, sunStrength: { value: 0 },
    }
    this.material = screenMaterial('screen shading', fragmentShader, this.uniforms)
  }

  /** Recompile for the active effects; returns whether the pass has anything to do. */
  configure(occlusion: boolean, contact: boolean) {
    const defines = { ...occlusion && { USE_OCCLUSION: '' }, ...contact && { USE_CONTACT: '' } }
    if (Object.keys(defines).join() !== Object.keys(this.material.defines).join()) {
      this.material.defines = defines
      this.material.needsUpdate = true
    }
    return occlusion || contact
  }

  render(gl: WebGLRenderer, input: Texture, occlusion: Texture | null, output: WebGLRenderTarget) {
    const { uniforms, view } = this
    uniforms.tColor.value = input
    uniforms.tOcclusion.value = occlusion
    uniforms.sunView.value.copy(view.sunView)
    uniforms.sunStrength.value = view.sunStrength
    this.painter.draw(gl, this.material, output)
  }

  dispose() {
    this.material.dispose()
    this.painter.dispose()
  }
}
