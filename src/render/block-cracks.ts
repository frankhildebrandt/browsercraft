import { isCampfire } from '../blocks/catalog'
import { DataTexture, DoubleSide, Mesh, ShaderMaterial } from 'three'
import type { BufferGeometry, Texture } from 'three'
import { miningSurfaces } from '../world/mesh/details'
import type { SurfaceMesh } from '../world/mesher'
import type { Hit } from '../world/raycast'
import type { BlockReader } from '../world/grid'
import { CRACK_SIZE, crackPixels, crackStage } from './crack-pattern'
import { OVERLAY_LAYER } from './reflection'

const vertexShader = `
  varying vec2 vTile;
  varying vec2 vCrack;
  void main() {
    vTile = uv;
    vCrack = abs(normal.y) > .5 ? position.xz : abs(normal.x) > .5 ? position.zy : position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  uniform sampler2D atlas;
  uniform sampler2D pattern;
  uniform float stage;
  uniform bool useMask;
  varying vec2 vTile;
  varying vec2 vCrack;
  void main() {
    if (useMask && texture2D(atlas, vTile).a < .5) discard;
    vec2 line = texture2D(pattern, vCrack).rg;
    float level = floor(line.r * 255.0 + .5);
    if (level < 1.0 || level > stage) discard;
    vec3 ink = mix(vec3(.021, .014, .009), vec3(.64, .50, .31), line.g);
    gl_FragColor = vec4(ink, mix(.85, .47, line.g));
    #include <colorspace_fragment>
  }
`

export class BlockCracks {
  readonly meshes: readonly [Mesh<BufferGeometry, ShaderMaterial>, Mesh<BufferGeometry, ShaderMaterial>]
  private target = ''
  private readonly present = [false, false]

  constructor(atlas: Texture, private readonly geometry: (surface: SurfaceMesh) => BufferGeometry,
    private readonly campfire: () => BufferGeometry) {
    const pattern = new DataTexture(crackPixels(), CRACK_SIZE, CRACK_SIZE)
    pattern.needsUpdate = true
    const mesh = (useMask: boolean) => {
      const material = new ShaderMaterial({
        uniforms: { atlas: { value: atlas }, pattern: { value: pattern }, stage: { value: 0 }, useMask: { value: useMask } },
        vertexShader, fragmentShader, transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      })
      if (!useMask) material.side = DoubleSide
      const mesh = new Mesh(undefined, material)
      mesh.visible = false
      mesh.renderOrder = 3
      mesh.layers.set(OVERLAY_LAYER)
      return mesh
    }
    this.meshes = [mesh(true), mesh(false)]
  }

  mark(hit?: Pick<Hit, 'cell' | 'block'>, progress = 0, read?: BlockReader) {
    const stage = crackStage(progress)
    if (!hit || !stage || !read) {
      this.target = ''
      for (const mesh of this.meshes) mesh.visible = false
      return
    }
    const key = `${hit.cell.join(',')}:${hit.block}`
    if (this.target !== key) {
      const { land, glass } = miningSurfaces(hit.block, hit.cell, read)
      const shapes = [land && this.geometry(land), isCampfire(hit.block) ? this.campfire() : glass && this.geometry(glass)]
      for (const [index, shape] of shapes.entries()) {
        const mesh = this.meshes[index]
        if (shape) {
          mesh.geometry.dispose()
          mesh.geometry = shape
          mesh.position.set(...hit.cell)
        }
        this.present[index] = Boolean(shape)
      }
      this.target = key
    }
    for (const [index, mesh] of this.meshes.entries()) {
      mesh.visible = this.present[index]
      mesh.material.uniforms.stage.value = stage
    }
  }
}
