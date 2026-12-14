import { windGrassGlsl } from 'slop3.js/webgl/wind-grass'
import {
  DoubleSide, Float32BufferAttribute, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute,
  Mesh, MeshLambertMaterial, Sphere, Vector2, Vector3,
} from 'three'
import { SIZE } from '../world/grid'
import { GRASS_STRIDE } from '../world/grass-data'
import type { FireflyClusters } from './firefly-clusters'
import { snowRoofShader } from './ground-snow'
import type { GroundSnow } from './ground-snow'
import type { TerrainFog } from './terrain-fog'

const segments = 4

export const grassRange = (detailed: boolean) => detailed ? 31 : 16

export class GrassRenderer {
  private readonly meshes = new Set<Mesh>()
  private readonly clock = { value: 0 }
  private readonly range = { value: 32 }
  private readonly daylight = { value: 1 }
  private readonly wind = { value: new Vector2() }
  private readonly material = new MeshLambertMaterial({ color: 0x779c4c, side: DoubleSide })

  constructor(snow: GroundSnow, fog: TerrainFog, fireflies: FireflyClusters) {
    this.material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, snow.exposure)
      shader.uniforms.grassSnowCover = snow.cover
      shader.uniforms.grassClock = this.clock
      shader.uniforms.grassRange = this.range
      shader.uniforms.grassDaylight = this.daylight
      shader.uniforms.grassWind = this.wind
      shader.vertexShader = `
        attribute vec3 grassRoot;
        attribute vec3 grassShape;
        attribute float grassType;
        uniform float grassClock;
        uniform float grassRange;
        uniform vec2 grassWind;
        uniform float grassSnowCover;
        varying vec3 grassTone;
        varying float grassFrost;
        ${snowRoofShader}
        ${windGrassGlsl}
        ${shader.vertexShader}
      `.replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        vec2 bladeAxis = vec2(cos(grassShape.y), sin(grassShape.y));
        objectNormal = normalize(vec3(-bladeAxis.y * 0.72, 0.68, bladeAxis.x * 0.72));
      `).replace('#include <begin_vertex>', `
        vec3 root = (modelMatrix * vec4(grassRoot, 1.0)).xyz;
        grassFrost = grassSnowCover > 0.015 ? snowExposure(root, 1.0) * grassSnowCover : 0.0;
        float fade = 1.0 - smoothstep(grassRange * 0.67, grassRange, distance(cameraPosition, root));
        vec3 blade = s3GrassBlade(position.xy, root.xz, grassShape, grassWind, grassClock, grassFrost);
        vec3 transformed = grassRoot + fade * blade;
        grassTone = vec3(position.y, fract(grassShape.y * 0.73), grassType);
      `)
      shader.fragmentShader = `uniform float grassDaylight;\nvarying vec3 grassTone;\nvarying float grassFrost;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 bladeTint = mix(vec3(0.53, 0.66, 0.43), vec3(1.18, 1.11, 0.81), pow(grassTone.x, 0.72));
        if (grassTone.z > 2.5) bladeTint *= vec3(1.14, 1.08, 0.94);
        else if (grassTone.z > 1.5) bladeTint *= vec3(0.62, 1.05, 0.82);
        else if (grassTone.z > 0.5) bladeTint *= vec3(2.65, 1.12, 0.78);
        diffuseColor.rgb *= bladeTint * mix(0.82, 1.13, grassTone.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.69, 0.76, 0.82), grassFrost * smoothstep(0.08, 0.76, grassTone.x));
      `).replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance += grassDaylight * grassTone.x * vec3(0.027, 0.043, 0.011);
      `)
    }
    fog.apply(this.material, false, true)
    fireflies.apply(this.material)
  }

  create(blades: Float32Array) {
    const geometry = new InstancedBufferGeometry()
    const vertices: number[] = []
    const normals: number[] = []
    const faces: number[] = []
    for (let row = 0; row <= segments; row++) {
      const t = row / segments
      const width = (1 - t) ** .66
      vertices.push(-width, t, 0, width, t, 0)
      normals.push(0, 0, 1, 0, 0, 1)
      if (row === segments) continue
      const a = row * 2
      faces.push(a, a + 1, a + 3, a, a + 3, a + 2)
    }
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
    geometry.setIndex(faces)
    const instances = new InstancedInterleavedBuffer(blades, GRASS_STRIDE)
    geometry.setAttribute('grassRoot', new InterleavedBufferAttribute(instances, 3, 0))
    geometry.setAttribute('grassShape', new InterleavedBufferAttribute(instances, 3, 3))
    geometry.setAttribute('grassType', new InterleavedBufferAttribute(instances, 1, 6))
    geometry.instanceCount = blades.length / GRASS_STRIDE
    geometry.boundingSphere = new Sphere(new Vector3(SIZE / 2, SIZE / 2, SIZE / 2), Math.sqrt(3) * SIZE / 2 + 1)
    const mesh = new Mesh(geometry, this.material)
    this.meshes.add(mesh)
    return mesh
  }

  remove(mesh: Mesh) { this.meshes.delete(mesh) }

  update(eye: Vector3, time: number, daylight: number, detailed: boolean, east: number, south: number) {
    this.clock.value = time
    this.daylight.value = daylight
    this.range.value = grassRange(detailed)
    this.wind.value.set(east, south)
    for (const mesh of this.meshes) {
      const matrix = mesh.matrixWorld.elements
      const x = matrix[12], y = matrix[13], z = matrix[14]
      const dx = Math.max(0, Math.abs(eye.x - x - SIZE / 2) - SIZE / 2)
      const dy = Math.max(0, Math.abs(eye.y - y - SIZE / 2) - SIZE / 2 - .6)
      const dz = Math.max(0, Math.abs(eye.z - z - SIZE / 2) - SIZE / 2)
      mesh.visible = dx * dx + dy * dy + dz * dz < this.range.value ** 2
      mesh.receiveShadow = detailed
    }
  }
}
