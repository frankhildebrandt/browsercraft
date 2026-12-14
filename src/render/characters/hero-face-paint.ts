import { markingsGlsl } from 'slop3.js/webgl/face-markings'
import { Color } from 'three'
import type { PaintedHeroMaterial } from './hero-material'
import type { Appearance } from '../../characters/appearance'
import { dyes, eyeColors, folk, hairColors } from '../../characters/catalog'

export type FacePaint = ReturnType<typeof facePaint>

function facePaint({ features }: Appearance, anatomy: 'human' | 'ox' | 'gnome') {
  const funkling = anatomy === 'gnome'
  const reference = new Color(hairColors[folk[features.folk].hair][1])
  const horn = new Color(hairColors[features.beardColor][1])
  const browColor = new Color(hairColors[features.hairColor][1])
  const browGain = new Color(browColor.r / reference.r, browColor.g / reference.g, browColor.b / reference.b)
  const hornGain = new Color(horn.r / reference.r, horn.g / reference.g, horn.b / reference.b)
  return {
    marking: features.markings, ink: new Color(dyes[features.paint][1]), iris: new Color(eyeColors[features.iris][1]),
    bovine: anatomy === 'ox', copperworker: funkling, chinFuzz: funkling && features.beard === 1,
    hornTint: hornGain, chinTint: horn, browTint: browGain,
  }
}

/** Project the editor's seven designs in rest space so the paint follows skinning and facial morphs. */
export function addFacePaint(material: PaintedHeroMaterial, appearance: Appearance, anatomy: 'human' | 'ox' | 'gnome') {
  const face = facePaint(appearance, anatomy)
  material.face = face
  const compile = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-gesicht'
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    for (const [key, value] of Object.entries(face)) shader.uniforms[key] = { value }
    shader.vertexShader = 'varying vec3 facePoint;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfacePoint = position;')
    shader.fragmentShader = `
      varying vec3 facePoint;
      uniform int marking;
      uniform vec3 ink, iris, hornTint, chinTint, browTint;
      uniform bool bovine, copperworker, chinFuzz;

      ${markingsGlsl}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 q = facePoint;
      if (copperworker) q = (q - vec3(0.0, 1.381, 0.0)) / vec3(1.85, 1.2, 1.65);
      vec2 p = bovine ? vec2(abs(q.x) / .17, (q.y - 1.58) / .14) : vec2(abs(q.x) / .10, (q.y - .158) / .12);
      float front = bovine ? smoothstep(.12, .18, q.z) : smoothstep(.045, .075, q.z);
      float mask = s3FoldedMarking(p, facePoint.x, marking) * front;
      diffuseColor.rgb = mix(diffuseColor.rgb, ink * (.45 + .65 * shade.r), mask * .86 * (bovine ? 1.0 : region.r));
      if (copperworker) {
        float browX = (abs(facePoint.x) - .069) / .044;
        float browY = (facePoint.y - 1.605 + .009 * browX * browX) / .009;
        float browMask = (1.0 - smoothstep(.63, 1.05, length(vec2(browX, browY)))) * front;
        diffuseColor.rgb = mix(diffuseColor.rgb, shade.rgb * browTint, browMask);
        if (chinFuzz) {
          vec2 chin = (q.xy - vec2(0.0, .039)) / vec2(.059, .031);
          float stipple = smoothstep(.64, .92, fract(sin(dot(floor(q.xy * 680.0), vec2(23.7, 51.3))) * 4375.5));
          float fuzz = (1.0 - smoothstep(.57, 1.0, length(chin))) * front * region.r;
          diffuseColor.rgb = mix(diffuseColor.rgb, chinTint, fuzz * (.10 + stipple * .26));
        }
        float pupil = length((vec2(abs(q.x), q.y) - vec2(.038, .158)) * vec2(1.7, 1.0));
        float ring = smoothstep(.002, .0055, pupil) * (1.0 - smoothstep(.007, .011, pupil));
        vec3 luminance = vec3(.2126, .7152, .0722);
        float value = dot(diffuseColor.rgb, luminance);
        vec3 tintedIris = iris * value / max(.015, dot(iris, luminance));
        diffuseColor.rgb = mix(diffuseColor.rgb, tintedIris, ring * front * .82);
      }
      if (bovine) {
        float eye = 1.0 - smoothstep(.017, .025, distance(vec3(abs(q.x), q.yz), vec3(.112, 1.58, .19)));
        diffuseColor.rgb = mix(diffuseColor.rgb, iris * (.35 + shade.r), eye * .85);
        float horn = smoothstep(.15, .22, abs(q.x)) * smoothstep(1.612, 1.66, q.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * sqrt(hornTint), horn * .65);
      }
    `)
  }
}
