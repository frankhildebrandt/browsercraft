import type { Node, TextureNode } from 'three/webgpu'
import { int, positionGeometry, uniform, vec3, wgsl, wgslFn } from 'three/tsl'
import { markingsWgsl } from 'slop3.js/webgpu/face-markings'
import type { FacePaint } from '../characters/hero-face-paint'

/** Project the seven editor markings on the original vertex positions, before morphs and skinning. */
const paint = wgslFn<Node[]>(`
  fn heroFace(base: vec3f, point: vec3f, shade: vec3f, skin: f32, marking: i32, ink: vec3f,
      ox: bool, gnome: bool, fuzz: bool, iris: vec3f, hornTint: vec3f, chinTint: vec3f, browTint: vec3f) -> vec3f {
    let q = select(point, (point - vec3f(0., 1.381, 0.)) / vec3f(1.85, 1.2, 1.65), gnome);
    let p = select(vec2f(q.x / .10, (q.y - .158) / .12), vec2f(q.x / .17, (q.y - 1.58) / .14), ox);
    let front = select(smoothstep(.045, .075, q.z), smoothstep(.12, .18, q.z), ox);
    let pigment = faceMarking(p, marking);
    var color = mix(base, ink * (.45 + .65 * shade.r), pigment * front * .86 * select(skin, 1., ox));
    if (gnome) {
      let x = (abs(point.x) - .069) / .044;
      let y = (point.y - 1.605 + .009 * x * x) / .009;
      let brow = (1. - smoothstep(.63, 1.05, length(vec2f(x, y)))) * front;
      color = mix(color, shade * browTint, brow);
      if (fuzz) {
        let chin = (q.xy - vec2f(0., .039)) / vec2f(.059, .031);
        let stipple = smoothstep(.64, .92, fract(sin(dot(floor(q.xy * 680.), vec2f(23.7, 51.3))) * 4375.5));
        let beard = (1. - smoothstep(.57, 1., length(chin))) * front * skin;
        color = mix(color, chinTint, beard * (.10 + stipple * .26));
      }
      let pupil = length((vec2f(abs(q.x), q.y) - vec2f(.038, .158)) * vec2f(1.7, 1.));
      let ring = smoothstep(.002, .0055, pupil) * (1. - smoothstep(.007, .011, pupil));
      let luma = vec3f(.2126, .7152, .0722);
      let eye = iris * dot(color, luma) / max(.015, dot(iris, luma));
      color = mix(color, eye, ring * front * .82);
    }
    if (ox) {
      let eye = 1. - smoothstep(.017, .025, distance(vec3f(abs(q.x), q.yz), vec3f(.112, 1.58, .19)));
      color = mix(color, iris * (.35 + shade.r), eye * .85);
      let horn = smoothstep(.15, .22, abs(q.x)) * smoothstep(1.612, 1.66, q.y);
      color = mix(color, color * sqrt(hornTint), horn * .65);
    }
    return color;
  }`, [wgsl(markingsWgsl)])

export function paintFace(color: Node<'vec3'>, shade: TextureNode, region: TextureNode, face: FacePaint) {
  return vec3(paint(color, positionGeometry, shade.rgb, region.r, int(uniform(face.marking)), uniform(face.ink),
    uniform(face.bovine), uniform(face.copperworker), uniform(face.chinFuzz), uniform(face.iris),
    uniform(face.hornTint), uniform(face.chinTint), uniform(face.browTint)))
}
