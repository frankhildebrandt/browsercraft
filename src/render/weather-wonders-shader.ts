import { FIREFLY_RANGE } from './firefly-clusters'
import { PRECIPITATION_GRID } from './precipitation'

/** Particle kinds of the rarer weather phenomena, one instanced layer each. */
export const wonderKinds = { hail: 0, petals: 1, glimmer: 2, sparkle: 3 } as const
export type Wonder = keyof typeof wonderKinds

const RADIUS = FIREFLY_RANGE
/** Seconds a hailstone keeps bouncing after it hits the ground. */
const HAIL_BOUNCE = .55

export const wonderVertex = `
  attribute vec3 offset;
  uniform float clock;
  uniform float kind;
  uniform float amount;
  uniform float brightness;
  uniform vec2 wind;
  uniform vec2 drift;
  uniform sampler2D rainCeiling;
  uniform vec2 rainOrigin;
  varying vec2 shape;
  varying float opacity;
  varying vec3 tint;

  float ceilingAt(vec2 xz) {
    return texture2D(rainCeiling, (floor(xz) - rainOrigin + .5) / ${PRECIPITATION_GRID}.0).r;
  }

  vec3 iridescence(float hue) {
    return .55 + .45 * cos(6.2832 * (hue + vec3(0.0, .33, .67)));
  }

  void main() {
    bool hail = kind == 0.0, petal = kind == 1.0, glimmer = kind == 2.0, sparkle = kind == 3.0;
    float rate = hail ? mix(13.0, 19.0, offset.x) : petal ? mix(.55, 1.25, offset.x) :
      glimmer ? mix(3.2, 5.6, offset.x) : mix(.06, .22, offset.x);
    float phase = offset.y * 61.0 + offset.z * 17.0;
    vec3 span = vec3(${RADIUS * 2}.0, 23.0, ${RADIUS * 2}.0);
    vec3 motion = vec3(drift.x, -clock * rate, drift.y);
    if (petal) motion += vec3(sin(clock * 1.3 + phase) * 1.4, sin(clock * 2.3 + phase) * .55, cos(clock * .9 + phase) * 1.1);
    if (sparkle) motion += vec3(sin(clock * .21 + phase), sin(clock * .37 + phase) * .6, cos(clock * .17 + phase)) * 1.6;
    vec3 relative = mod(offset * span + motion - cameraPosition + span * .5, span) - span * .5;
    vec3 world = cameraPosition + relative;
    float ceiling = ceilingAt(world.xz);
    float life = 1.0;
    if (hail && world.y < ceiling) {
      // A stone that reached the ground bounces a few times and rolls a little with the wind.
      float since = (ceiling - world.y) / rate;
      float bounce = abs(sin(since * 11.0)) * exp(-since * 6.5) * mix(.18, .42, offset.z);
      world = vec3(world.x + wind.x * since * .7, ceiling + .03 + bounce, world.z + wind.y * since * .7);
      life = 1.0 - smoothstep(${(HAIL_BOUNCE * .6).toFixed(2)}, ${HAIL_BOUNCE.toFixed(2)}, since);
      relative = world - cameraPosition;
    }
    vec4 p = viewMatrix * vec4(world, 1.0);
    shape = position.xy;
    if (world.y < ceiling - .01 || p.z > -.3 || life <= 0.0) {
      opacity = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float size = mix(.7, 1.25, offset.z);
    vec2 extent = vec2(hail ? .05 : petal ? .11 : glimmer ? .02 : .055) * size;
    vec2 axis = vec2(0.0, 1.0);
    if ((glimmer || hail) && life >= 1.0 && world.y > ceiling + .05) {
      // Fast drops and stones smear along their fall in one frame.
      axis = normalize((viewMatrix * vec4(wind.x * 5.0, -rate, wind.y * 5.0, 0.0)).xy + vec2(1e-5));
      extent.y = (glimmer ? .3 : .13) * size;
    } else if (petal) {
      float spin = clock * mix(1.4, 3.6, offset.y) + phase;
      axis = vec2(sin(spin), cos(spin));
      extent.x *= mix(.22, 1.0, abs(cos(clock * mix(2.0, 4.4, offset.z) + phase)));
      extent.y *= 1.35;
    }
    vec2 across = vec2(-axis.y, axis.x);
    p.xy += axis * position.y * extent.y + across * position.x * extent.x;
    float twinkle = sparkle ? pow(max(sin(clock * mix(2.5, 7.0, offset.x) + phase), 0.0), 10.0) : 1.0;
    tint = hail ? vec3(.86, .92, 1.0) :
      petal ? mix(mix(vec3(1.0, .52, .7), vec3(1.0, .86, .92), offset.x), vec3(1.0, .88, .5), step(.88, offset.y)) :
      glimmer ? iridescence(offset.x + clock * .07 + world.y * .04) * 2.2 :
      mix(vec3(1.0), iridescence(offset.y), .35) * (1.1 + twinkle * 5.0);
    float edge = max(max(abs(relative.x), abs(relative.z)) / ${RADIUS}.0, abs(relative.y) / 11.5);
    opacity = (1.0 - smoothstep(.57, 1.0, edge)) * smoothstep(.3, 1.6, -p.z) * amount * life *
      (glimmer || sparkle ? 1.0 : brightness) * (sparkle ? .55 + twinkle * .45 : 1.0);
    gl_Position = projectionMatrix * p;
  }
`

export const wonderFragment = `
  uniform float kind;
  varying vec2 shape;
  varying float opacity;
  varying vec3 tint;
  void main() {
    float radius = length(shape);
    float mask;
    vec3 color = tint;
    if (kind == 0.0) {
      vec2 stone = vec2(shape.x, shape.y * .6);
      mask = (1.0 - smoothstep(.55, 1.0, length(stone))) * (.55 + .45 * smoothstep(-1.0, .4, shape.y));
      color *= .85 + .35 * (1.0 - smoothstep(0.0, .45, length(stone - vec2(-.25, .3))));
    } else if (kind == 1.0) {
      float petal = length(vec2(shape.x * (1.25 - shape.y * .35), shape.y));
      mask = 1.0 - smoothstep(.72, 1.0, petal);
      color *= .82 + .18 * smoothstep(0.0, .3, abs(shape.x)) + .12 * shape.y;
    } else if (kind == 2.0) {
      mask = (1.0 - smoothstep(.1, 1.0, abs(shape.x))) * (1.0 - smoothstep(.35, 1.0, abs(shape.y)));
    } else {
      float star = max(exp(-abs(shape.x) * 9.0) * (1.0 - abs(shape.y)), exp(-abs(shape.y) * 9.0) * (1.0 - abs(shape.x)));
      mask = max(star, 1.0 - smoothstep(.0, .3, radius));
    }
    gl_FragColor = vec4(color, opacity * mask);
    #include <colorspace_fragment>
  }
`
