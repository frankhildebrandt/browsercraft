import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import { ScreenPainter, screenMaterial, textureSlot } from './screen-pass'

export type ToneCurve = 'filmic' | 'natural' | 'neutral'

const curves: Record<ToneCurve, string> = {
  filmic: 'ACESFilmicToneMapping', natural: 'AgXToneMapping', neutral: 'NeutralToneMapping',
}

/** Per-frame grading inputs; `exposure` already includes the manual EV offset. */
export interface Grade {
  curve: ToneCurve
  exposure: number
  adaptation: Texture | null
  saturation: number
  contrast: number
  vignette: boolean
  aberration: boolean
  /** The first-person hand and tool with coverage in alpha, or null when none was drawn. */
  equipment: Texture | null
}

const fragmentShader = (curve: ToneCurve) => /* glsl */ `
  #include <tonemapping_pars_fragment>
  uniform sampler2D tColor;
  uniform sampler2D tAdaptation;
  uniform sampler2D tEquipment;
  uniform float equipmentActive;
  uniform float exposure;
  uniform float saturation;
  uniform float contrast;
  uniform float vignette;
  uniform float aberration;
  uniform float aspect;
  varying vec2 vUv;

  /** The world with the first-person equipment layered on top. */
  vec3 sceneColor(vec2 uv) {
    vec3 color = texture2D(tColor, uv).rgb;
    if (equipmentActive <= 0.0) return color;
    vec4 equipment = texture2D(tEquipment, uv);
    return mix(color, equipment.rgb, equipment.a);
  }

  /** Shift red outward and blue inward toward the frame edge, like an uncorrected lens. */
  vec3 lensColor(vec2 uv) {
    vec2 offset = (uv - 0.5) * aberration * dot(uv - 0.5, uv - 0.5);
    return vec3(sceneColor(uv + offset).r, sceneColor(uv).g, sceneColor(uv - offset).b);
  }

  /** Saturation around luminance, then an S-curve around middle gray in display space. */
  vec3 gradeDisplay(vec3 color) {
    float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = max(mix(vec3(luminance), color, saturation), 0.0);
    return clamp((color - 0.46) * contrast + 0.46, 0.0, 1.0);
  }

  void main() {
    vec3 color = aberration > 0.0 ? lensColor(vUv) : sceneColor(vUv);
    #ifdef USE_ADAPTATION
      color *= texture2D(tAdaptation, vec2(0.5)).r;
    #endif
    color = ${curves[curve]}(color * exposure);
    color = sRGBTransferOETF(vec4(color, 1.0)).rgb;
    color = gradeDisplay(color);
    vec2 edge = (vUv - 0.5) * vec2(aspect, 1.0);
    color *= mix(1.0, 1.0 - smoothstep(0.35, 1.05, length(edge)) * 0.55, vignette);
    gl_FragColor = vec4(color, 1.0);
  }
`

/** HDR to display: equipment layer, eye adaptation, tone curve, sRGB, saturation, contrast, vignette and lens fringes. */
export class ColorGrade {
  private readonly painter = new ScreenPainter()
  private readonly uniforms = {
    tColor: textureSlot(), tAdaptation: textureSlot(), tEquipment: textureSlot(), equipmentActive: { value: 0 },
    toneMappingExposure: { value: 1 },
    exposure: { value: 1 }, saturation: { value: 1 }, contrast: { value: 1 },
    vignette: { value: 0 }, aberration: { value: 0 }, aspect: { value: 1 },
  }
  private readonly materials = new Map<string, ReturnType<typeof screenMaterial>>()

  render(gl: WebGLRenderer, grade: Grade, input: Texture, output: WebGLRenderTarget) {
    const { uniforms } = this
    uniforms.tColor.value = input
    uniforms.tAdaptation.value = grade.adaptation
    uniforms.tEquipment.value = grade.equipment
    uniforms.equipmentActive.value = grade.equipment ? 1 : 0
    uniforms.exposure.value = grade.exposure
    uniforms.saturation.value = grade.saturation
    uniforms.contrast.value = grade.contrast
    uniforms.vignette.value = grade.vignette ? 1 : 0
    uniforms.aberration.value = grade.aberration ? .012 : 0
    uniforms.aspect.value = output.width / Math.max(1, output.height)
    this.painter.draw(gl, this.material(grade.curve, grade.adaptation !== null), output)
  }

  private material(curve: ToneCurve, adaptation: boolean) {
    const key = `${curve}-${adaptation}`
    let material = this.materials.get(key)
    if (!material) {
      material = screenMaterial(`color grade ${key}`, fragmentShader(curve), this.uniforms,
        { defines: adaptation ? { USE_ADAPTATION: '' } : {} })
      this.materials.set(key, material)
    }
    return material
  }

  dispose() {
    for (const material of this.materials.values()) material.dispose()
    this.materials.clear()
    this.painter.dispose()
  }
}
