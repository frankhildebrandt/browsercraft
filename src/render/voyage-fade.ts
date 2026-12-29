import { Vector3 } from 'three'
import type { Material } from 'three'
import type { WorldBox } from '../world/liner-port'

/** Boxes a mooring may name; a shader loops over all of them. */
const BOXES = 3
/** Screen-door grain of a fragment: the same value for every surface drawn at one pixel. */
export const voyageGrain = 'fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))'

const declarations = `
  uniform float voyageVisibility;
  uniform float voyageMoored;
  uniform vec3 voyageBerthMin[${BOXES}];
  uniform vec3 voyageBerthMax[${BOXES}];
`

/** Whether a world point lies in the space of the moored liner. */
const berthTest = `
  bool voyageBerthed(vec3 point) {
    for (int box = 0; box < ${BOXES}; box++) {
      if (all(greaterThan(point, voyageBerthMin[box])) && all(lessThan(point, voyageBerthMax[box]))) return true;
    }
    return false;
  }
`

/** GLSL for a shader of its own: `voyageMooredShare(point)` is the share of a light at a world point that still shows. */
export const voyageMooredShader = `${declarations}${berthTest}
  float voyageMooredShare(vec3 point) { return voyageBerthed(point) ? voyageMoored : 1.0; }
`

/**
 * How much of an island shows during a crossing: all of its land at once, sinking into the marine haze, and the
 * liner at her berth on her own, who gives her place to a model that sails. Both fade as a screen-door pattern, so
 * depth sorting stays as it is.
 */
export class VoyageFade {
  private readonly uniforms = {
    voyageVisibility: { value: 1 }, voyageMoored: { value: 1 },
    voyageBerthMin: { value: Array.from({ length: BOXES }, () => new Vector3()) },
    voyageBerthMax: { value: Array.from({ length: BOXES }, () => new Vector3()) },
  }

  /** The uniform behind {@link land}, for a renderer that fades the island with shaders of its own. */
  get landShare() { return this.uniforms.voyageVisibility }
  get land() { return this.uniforms.voyageVisibility.value }
  set land(visibility: number) { this.uniforms.voyageVisibility.value = visibility }

  /** Show `visibility` of whatever stands inside the boxes of a moored `hull`; without a hull nothing is hidden. */
  moor(hull: readonly WorldBox[] | undefined, visibility: number) {
    const { voyageMoored, voyageBerthMin, voyageBerthMax } = this.uniforms
    voyageMoored.value = hull ? visibility : 1
    hull?.slice(0, BOXES).forEach(([min, max], box) => {
      voyageBerthMin.value[box].set(...min)
      voyageBerthMax.value[box].set(...max)
    })
  }

  /** Let a lit material fade with the land and leave out the moored liner while her model is under way. */
  apply(material: Material) {
    const compile = material.onBeforeCompile
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.uniforms)
      shader.fragmentShader = declarations + berthTest + shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
        #include <clipping_planes_fragment>
        if (voyageVisibility < 1.0 || voyageMoored < 1.0) {
          float grain = ${voyageGrain};
          if (grain >= voyageVisibility) discard;
          if (grain >= voyageMoored && voyageBerthed(cameraPosition - vViewPosition * mat3(viewMatrix))) discard;
        }
      `)
    }
  }

  /** Bind the uniforms of {@link voyageMooredShader} to a shader that includes it. */
  bind(uniforms: Record<string, { value: unknown }>) { Object.assign(uniforms, this.uniforms) }
}
