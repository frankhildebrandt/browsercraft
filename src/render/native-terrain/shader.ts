import { frameLayout } from './frame'
import { surfaceShader } from './surface'

/** Resolve visible index spans without copying the index buffer or rebuilding a scene graph. */
export function terrainShader(bindings: string, shared: string, lightVectors: number, vertexLayout: string) {
  return /* wgsl */ `
diagnostic(off, derivative_uniformity);
${frameLayout.wgsl}
${vertexLayout}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(2) @binding(0) var<uniform> lamps: array<vec4f, ${lightVectors}>;
${bindings}

struct Surface {
  @builtin(position) clip: vec4f,
  @location(0) uv: vec2f,
  @location(1) world: vec3f,
  @location(2) exposure: f32,
  @location(3) normalView: vec3f,
  @location(4) normalWorld: vec3f,
  @location(5) view: vec3f,
  @location(6) projected: vec3f,
  @location(7) color: vec3f,
}

@vertex fn vertexMain(@builtin(vertex_index) index: u32) -> Surface {
  let v = pullVertex(index);
  let translation = mat4x4f(vec4f(1.,0.,0.,0.), vec4f(0.,1.,0.,0.), vec4f(0.,0.,1.,0.), vec4f(origin(v),1.));
  let view = frame.view;
  let local = vec4f(v.position, 1.);
  let rgba = unpack4x8unorm(v.color);
  var out: Surface;
  out.uv = v.uv;
  out.world = (translation * local).xyz;
  out.exposure = rgba.a;
  out.color = rgba.rgb;
  out.normalView = normalize((view * vec4f(normal(v), 0.)).xyz);
  out.normalWorld = normalize((vec4f(normalize(out.normalView), 0.) * view).xyz);
  out.view = ((view * translation) * local).xyz;
  out.projected = (frame.shadow * vec4f(out.world + normalize(out.normalWorld) * frame.horizon.w, 1.)).xyz;
  out.clip = frame.projection * vec4f(out.view, 1.);
  return out;
}

@fragment fn shadowMain(s: Surface) -> @location(0) vec4f {
  if (textureSample(paintAtlas, atlasSampler, s.uv).a <= .5) { discard; }
  return vec4f(0.);
}

${shared}
${surfaceShader}
`
}
