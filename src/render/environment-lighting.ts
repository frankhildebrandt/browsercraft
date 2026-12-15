import { CubeCamera, HalfFloatType, LightProbe, Mesh, Scene, WebGLCubeRenderTarget } from 'three'
import type { HemisphereLight, Vector3, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three'
import { projectCubeFaces } from 'slop3.js/three/sky-harmonics'
import { ShaderFeature } from 'slop3.js/three/shader-feature'

const CUBE_SIZE = 16
/** Seconds between two sky captures; the sky changes slowly, weather and time of day included. */
const REFRESH_INTERVAL = .5
/** Share of the hemisphere ambient the sky probe replaces, and the probe gain that keeps the overall exposure. */
const AMBIENT_SHARE = .55
const PROBE_GAIN = .32

/** Blurred sky radiance in the mirror direction for glossy surfaces; skylight keeps caves from reflecting the sky. */
const skySpecular = /* glsl */ `
  #include <lights_fragment_maps>
  #if defined( USE_LIGHT_PROBES )
    radiance += getLightProbeIrradiance( lightProbe, reflect( -geometryViewDir, geometryNormal ) ) * ( RECIPROCAL_PI * voxelDaylight );
  #endif
`

interface SkyCapture {
  cube: WebGLCubeRenderTarget
  camera: CubeCamera
  faces: Uint16Array[]
}

/**
 * Image-based lighting from the live sky, without a texture unit: the sky is rendered into a small cube, projected
 * onto spherical harmonics and fed to a light probe. Every lit material receives directional sky color; the
 * detailed terrain also reflects the blurred sky. The first capture reads back synchronously, later ones async.
 */
export class EnvironmentLighting extends ShaderFeature {
  private readonly probe = new LightProbe()
  private readonly skyScene = new Scene()
  private readonly sky: Mesh
  private capture?: SkyCapture
  private updated = -Infinity
  private reading = false
  private projected = false

  constructor(sky: Mesh, private readonly scene: Scene) {
    super('environment-lighting')
    this.sky = new Mesh(sky.geometry, sky.material)
    this.skyScene.add(this.sky)
    this.probe.intensity = PROBE_GAIN
  }

  configure(enabled: boolean) {
    if (enabled && !this.capture) {
      const cube = new WebGLCubeRenderTarget(CUBE_SIZE, { type: HalfFloatType })
      const faces = Array.from({ length: 6 }, () => new Uint16Array(CUBE_SIZE * CUBE_SIZE * 4))
      this.capture = { cube, camera: new CubeCamera(1, 400, cube), faces }
      this.updated = -Infinity
      this.projected = false
      this.scene.add(this.probe)
    }
    if (!enabled && this.capture) {
      this.capture.cube.dispose()
      this.capture = undefined
      this.scene.remove(this.probe)
    }
    this.set(enabled)
  }

  /** Hand part of the hemisphere ambient over to the sky probe once it holds a measured sky. */
  balance(ambient: HemisphereLight) {
    if (this.capture && this.projected) ambient.intensity *= 1 - AMBIENT_SHARE
    this.probe.visible = this.projected
  }

  /** Recapture the sky around `position` when the last capture is older than REFRESH_INTERVAL. */
  update(gl: WebGLRenderer, position: Vector3, time: number) {
    const { capture } = this
    if (!capture || this.reading || Math.abs(time - this.updated) < REFRESH_INTERVAL) return
    this.updated = time
    this.sky.position.copy(position)
    this.sky.updateMatrixWorld()
    capture.camera.position.copy(position)
    capture.camera.update(gl, this.skyScene)
    if (this.projected) {
      void this.readAsync(gl, capture)
      return
    }
    capture.faces.forEach((pixels, face) => gl.readRenderTargetPixels(capture.cube, 0, 0, CUBE_SIZE, CUBE_SIZE, pixels, face))
    this.project(capture)
  }

  protected patch(shader: WebGLProgramParametersWithUniforms) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', skySpecular)
  }

  private async readAsync(gl: WebGLRenderer, capture: SkyCapture) {
    this.reading = true
    try {
      for (const [face, pixels] of capture.faces.entries()) {
        await gl.readRenderTargetPixelsAsync(capture.cube, 0, 0, CUBE_SIZE, CUBE_SIZE, pixels, face)
      }
      if (capture === this.capture) this.project(capture)
    } catch {
      // A lost context or a disposed target ends this capture; the next interval tries again.
    } finally {
      this.reading = false
    }
  }

  private project(capture: SkyCapture) {
    projectCubeFaces(capture.faces, CUBE_SIZE, this.probe.sh)
    this.projected = true
  }
}
