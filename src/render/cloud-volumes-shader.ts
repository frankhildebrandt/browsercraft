import { cloudDensityShader } from './cloud-density-shader'

export const cloudVolumeVertex = /* glsl */ `
  varying vec3 vCloudWorld;
  void main() {
    vec4 point = modelMatrix * vec4(position, 1.0);
    vCloudWorld = point.xyz;
    gl_Position = projectionMatrix * viewMatrix * point;
    gl_Position.z = min(gl_Position.z, gl_Position.w * .999999);
  }
`

export const cloudVolumeFragment = /* glsl */ `
  ${cloudDensityShader}
  uniform mat4 projectionMatrix;
  uniform vec3 cloudCenter;
  uniform vec3 cloudHalfSize;
  uniform vec2 cloudAxis;
  uniform vec2 cloudDrift;
  uniform vec2 skyOrigin;
  uniform bool cloudStreet;
  uniform float cloudCover;
  uniform float cloudWeight;
  uniform float cloudOffset;
  uniform int cloudSteps;
  uniform vec3 worldSunDirection;
  uniform float solarWarmth;
  uniform float solarCloudLight;
  uniform float daylight;
  uniform float stormFlash;
  uniform float weatherMist;
  uniform float ash;
  uniform vec3 mistColor;
  varying vec3 vCloudWorld;

  vec3 localPoint(vec3 p) {
    return vec3(dot(p.xz, cloudAxis), p.y, dot(p.xz, vec2(-cloudAxis.y, cloudAxis.x)));
  }

  float cloudField(vec3 worldPoint) {
    vec3 local = localPoint(worldPoint - cloudCenter) / cloudHalfSize;
    float height = local.y * .5 + .5;
    vec2 wind = cloudStreet ? vec2(dot(cloudDrift, cloudAxis), 0.0) : cloudDrift;
    vec2 deckPoint = (worldPoint.xz + skyOrigin - cloudCenter.xz) / 218.0;
    vec3 p = cloudStreet ? vec3(local.x * 3.2, height * 1.28, local.z * .72)
      : vec3(deckPoint.x, height * 1.02, deckPoint.y);
    p.xz -= wind / (cloudStreet ? 84.0 : 218.0);
    p += vec3(cloudOffset, .23, -cloudOffset * .77);
    vec2 profile = cloudNoiseProfile(p);
    if (cloudSteps > 8) {
      profile.y += (texture(cloudNoise, (p * 7.1 + 9.0) / 64.0).r - .5) * .11;
    }
    float shape = cloudDensity(profile, height, cloudCover);
    if (cloudStreet) {
      shape *= (1.0 - smoothstep(.30, 1.0, abs(local.z))) * (1.0 - smoothstep(.7, 1.0, abs(local.x)));
    }
    return shape;
  }

  void main() {
    vec3 ray = normalize(vCloudWorld - cameraPosition);
    vec3 origin = localPoint(cameraPosition - cloudCenter);
    vec3 course = localPoint(ray);
    vec3 safeCourse = mix(vec3(-1.0), vec3(1.0), step(0.0, course)) * max(abs(course), vec3(.00001));
    vec3 lower = (-cloudHalfSize - origin) / safeCourse;
    vec3 upper = (cloudHalfSize - origin) / safeCourse;
    vec3 first = min(lower, upper), last = max(lower, upper);
    float enter = max(.08, max(first.x, max(first.y, first.z)));
    float leave = min(last.x, min(last.y, last.z));
    if (leave <= enter) discard;

    float distanceFade = 1.0 - smoothstep(cloudStreet ? 1150.0 : 2600.0, cloudStreet ? 1850.0 : 3700.0, enter);
    if (distanceFade <= .001) discard;
    float densityScale = cloudWeight * distanceFade * (cloudStreet ? .054 : .041);
    float span = min(leave - enter, cloudStreet ? 330.0 : 980.0);
    float stepFraction = 1.0 / float(cloudSteps);
    float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    float sunAngle = max(0.0, dot(ray, worldSunDirection));
    float facing = pow(sunAngle, 7.0);
    vec3 rim = mix(vec3(.95, 1.03, 1.14), vec3(1.34, 1.05, .77), facing * .67);
    float backlight = pow(sunAngle, 4.0) * solarCloudLight;
    float amber = solarWarmth * backlight;
    vec3 scatter = vec3(0.0);
    float opacity = 0.0;
    float depth = enter;
    for (int i = 0; i < 12; ++i) {
      if (i >= cloudSteps || opacity >= .975) break;
      float stepPosition = (float(i) + .42 + dither * .16) * stepFraction;
      float travel = enter + span * stepPosition * (.53 + .47 * stepPosition);
      float stride = span * stepFraction * (.53 + .94 * stepPosition);
      vec3 p = cameraPosition + ray * travel;
      float density = cloudField(p);
      if (density < .009) continue;
      float absorb = 1.0 - exp(-density * densityScale * stride);
      if (opacity <= .017) depth = max(enter, travel - stride * .27);
      float height = (p.y - cloudCenter.y) / cloudHalfSize.y * .5 + .5;
      float shade = clamp(.25 + height * .85 - density * .36, 0.0, 1.0);
      float sunlit = 1.0;
      if ((cloudSteps > 5 || amber > .08) && daylight > .13) {
        sunlit -= cloudField(p + worldSunDirection * 23.0) * .66;
        shade *= .57 + .43 * sunlit;
      }
      vec3 dayCloud = mix(vec3(.31, .39, .50), rim, shade) * mix(1.0, .51, cloudCover * cloudCover);
      dayCloud = mix(dayCloud, dayCloud * vec3(1.19, .82, .62), solarWarmth * solarCloudLight * .73);
      float edgeLight = sunlit * pow(1.0 - density, 2.1);
      dayCloud += mix(vec3(.37, .38, .41), vec3(1.50, .65, .22), solarWarmth) * edgeLight * backlight * (.19 + amber * .58);
      dayCloud = mix(dayCloud, mix(vec3(.18, .058, .04), vec3(.46, .21, .054), shade), ash);
      vec3 nightCloud = mix(vec3(.027, .039, .062), vec3(.079, .102, .148), shade);
      scatter += (1.0 - opacity) * absorb * (mix(nightCloud, dayCloud, daylight) + vec3(.21, .28, .4) * stormFlash);
      opacity += (1.0 - opacity) * absorb;
    }
    if (opacity <= .012) discard;

    float haze = smoothstep(.11, .88, weatherMist) * smoothstep(16.0, 630.0, enter);
    vec3 color = mix(scatter / opacity, mistColor, haze * .78);
    vec4 projected = projectionMatrix * viewMatrix * vec4(cameraPosition + ray * depth, 1.0);
    gl_FragDepth = min(.999999, projected.z / projected.w * .5 + .5);
    gl_FragColor = vec4(color, opacity * (1.0 - haze * .5));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
