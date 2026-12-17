import { DiffuseSky } from 'slop3.js/three/diffuse-sky'
import { ShaderFeature } from 'slop3.js/three/shader-feature'
import type { HemisphereLight, Mesh, Scene, Vector3, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three'

/** Share of the hemisphere ambient the sky probe replaces, and the probe gain that keeps the overall exposure. */
const AMBIENT_SHARE = .55
const PROBE_GAIN = .32

/** Blurred sky radiance in the mirror direction for glossy surfaces. Skylight keeps caves from reflecting the sky. */
const skySpecular = /* glsl */ `
  #include <lights_fragment_maps>
  #if defined( USE_LIGHT_PROBES )
    radiance += getLightProbeIrradiance( lightProbe, reflect( -geometryViewDir, geometryNormal ) ) * ( RECIPROCAL_PI * voxelDaylight );
  #endif
`

export class EnvironmentLighting extends ShaderFeature {
  private capture?: DiffuseSky

  constructor(private readonly sky: Mesh, private readonly scene: Scene) {
    super('environment-lighting')
  }

  configure(enabled: boolean) {
    if (enabled && !this.capture) {
      this.capture = new DiffuseSky(this.sky, { intensity: PROBE_GAIN })
      this.scene.add(this.capture.probe)
    }
    if (!enabled && this.capture) {
      this.capture.dispose()
      this.capture = undefined
    }
    this.set(enabled)
  }

  /** Hand over part of the ambient light once the probe holds a measured sky. */
  balance(ambient: HemisphereLight) {
    if (!this.capture) return
    this.capture.probe.visible = this.capture.ready
    if (this.capture.ready) ambient.intensity *= 1 - AMBIENT_SHARE
  }

  update(gl: WebGLRenderer, position: Vector3, time: number) {
    this.capture?.update(gl, position, time)
  }

  protected patch(shader: WebGLProgramParametersWithUniforms) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', skySpecular)
  }
}
