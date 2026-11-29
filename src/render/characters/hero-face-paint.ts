import { Color } from 'three'
import type { MeshStandardMaterial } from 'three'
import type { Appearance } from '../../characters/appearance'
import { dyes, eyeColors, folk, hairColors } from '../../characters/catalog'

/** Project the editor's seven designs in rest space so the paint follows skinning and facial morphs. */
export function addFacePaint(material: MeshStandardMaterial, { features }: Appearance, anatomy: 'human' | 'ox' | 'gnome') {
  const funkling = anatomy === 'gnome'
  const compile = material.onBeforeCompile.bind(material)
  const reference = new Color(hairColors[folk[features.folk].hair][1])
  const horn = new Color(hairColors[features.beardColor][1])
  const browColor = new Color(hairColors[features.hairColor][1])
  const browGain = new Color(browColor.r / reference.r, browColor.g / reference.g, browColor.b / reference.b)
  const hornGain = new Color(horn.r / reference.r, horn.g / reference.g, horn.b / reference.b)
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-gesicht'
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    Object.assign(shader.uniforms, {
      marking: { value: features.markings }, ink: { value: new Color(dyes[features.paint][1]) },
      bovine: { value: anatomy === 'ox' }, copperworker: { value: funkling }, chinFuzz: { value: funkling && features.beard === 1 }, iris: { value: new Color(eyeColors[features.iris][1]) },
      hornTint: { value: hornGain }, chinTint: { value: horn }, browTint: { value: browGain },
    })
    shader.vertexShader = 'varying vec3 facePoint;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfacePoint = position;')
    shader.fragmentShader = `
      varying vec3 facePoint;
      uniform int marking;
      uniform vec3 ink, iris, hornTint, chinTint, browTint;
      uniform bool bovine, copperworker, chinFuzz;

      float pigment(vec2 p) {
        vec2 cheek = p - vec2(.49, -.32);
        if (marking == 1) {
          vec2 dotCell = fract(cheek * 14.0 + sin(floor(cheek.y * 14.0))) - .5;
          return (1.0 - smoothstep(.12, .23, length(dotCell))) * (1.0 - smoothstep(.19, .35, length(cheek)));
        }
        if (marking == 2) return step(0.0, facePoint.x) * (1.0 - smoothstep(.018, .038, abs(cheek.x - cheek.y * .35))) * step(abs(cheek.y), .47);
        if (marking == 3) return step(abs(cheek.x), .30) * step(abs(cheek.y), .31) * smoothstep(.3, .65, cos((cheek.y + cheek.x * .55) * 26.0));
        if (marking == 4) return 1.0 - smoothstep(.17, .19, p.x + abs(p.y - .42));
        if (marking == 5) return step(abs(cheek.x), .18) * (1.0 - smoothstep(.025, .047, abs(abs(cheek.x) - abs(cheek.y) * .7)));
        if (marking == 6) return 1.0 - smoothstep(.11, .15, length((p - vec2(.77, .23)) * vec2(1.0, .66)));
        if (marking == 7) return 1.0 - smoothstep(.93, 1.0, length((p - vec2(.37, .02)) * vec2(1.7, 5.0)));
        return 0.0;
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 q = facePoint;
      if (copperworker) q = (q - vec3(0.0, 1.381, 0.0)) / vec3(1.85, 1.2, 1.65);
      vec2 p = bovine ? vec2(abs(q.x) / .17, (q.y - 1.58) / .14) : vec2(abs(q.x) / .10, (q.y - .158) / .12);
      float front = bovine ? smoothstep(.12, .18, q.z) : smoothstep(.045, .075, q.z);
      float mask = pigment(p) * front;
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
