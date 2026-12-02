/*
 * The walls and roofs of Manhattan. The model is only bare blocks, so every surface is worked out for
 * each pixel: nine kinds of building, brick and stone detail, windows set back into the wall, glass that
 * mirrors the sunset, and a real-looking room behind every pane. The rooms are not modelled. The shader
 * follows your line of sight through the window and paints whatever wall, floor or ceiling it would hit,
 * so they shift correctly as you fly past.
 */
import { MeshStandardMaterial } from 'three'
import { NOISE_GLSL } from '../sky'
import { AIR_GLSL, cityAir, HAZE_FOG, shadeLighting } from './field'

const WALLS = /* glsl */ `
/* a soft-edged box: 1 inside lo..hi, antialiased by one pixel */
float boxed(vec2 p, vec2 lo, vec2 hi, vec2 aa) {
  vec2 k = smoothstep(lo - aa, lo + aa, p) * (1.0 - smoothstep(hi - aa, hi + aa, p));
  return k.x * k.y;
}

/* what a pane of glass gives back: the evening sky, with the blocks across the way standing in it */
vec3 mirrored(vec3 r, float seed, float above) {
  float h = r.y;
  vec3 sky = mix(vec3(0.86, 0.4, 0.2), vec3(0.2, 0.15, 0.31), smoothstep(0.02, 0.24, h));
  sky = mix(sky, vec3(0.03, 0.06, 0.18), smoothstep(0.2, 0.75, h));
  float sun = max(dot(r, normalize(vec3(-0.52, 0.1, 0.85))), 0.0);
  sky += vec3(1.0, 0.55, 0.24) * (pow(sun, 22.0) * 1.1 + pow(sun, 500.0) * 9.0);
  float turn = atan(r.z, r.x) * 5.2;
  sky = mix(sky, vec3(1.0, 0.58, 0.46), smoothstep(0.55, 0.85, mNoise(vec2(turn * 0.5, h * 13.0))) * 0.45 * smoothstep(0.04, 0.2, h));
  float column = floor(turn * 1.6 + seed);
  /* the higher the pane, the fewer of the blocks opposite still stand above it */
  float roofline = (0.02 + 0.34 * mHash(vec2(column, 3.1)) * mHash(vec2(column, 9.7)) + 0.04 * mNoise(vec2(turn * 3.0, 0.0))) * mix(1.0, 0.2, smoothstep(0.7, 5.0, above)) - 0.02 * smoothstep(1.0, 5.0, above);
  if (h < roofline) {
    float sunlit = step(0.66, mHash(vec2(column, 21.0)));
    vec3 block = mix(vec3(0.09, 0.065, 0.085), vec3(0.42, 0.21, 0.1), sunlit * smoothstep(-0.05, 0.2, h));
    vec2 pane = vec2(turn * 11.0, h * 64.0);
    block += vec3(1.0, 0.62, 0.28) * step(0.9, mHash(floor(pane) + column)) * boxed(fract(pane), vec2(0.2), vec2(0.8), vec2(0.2)) * 0.7;
    sky = mix(block, vec3(0.04, 0.03, 0.035), smoothstep(0.0, -0.35, h));
  }
  return sky;
}

/* the room behind a window. p is where the sight line enters (x, y from 0 to 1), d how it travels */
vec3 roomSeen(vec3 p, vec3 d, vec2 tag, float lit) {
  float tx = d.x > 0.0 ? (1.0 - p.x) / max(d.x, 1e-4) : p.x / max(-d.x, 1e-4);
  float ty = d.y > 0.0 ? (1.0 - p.y) / max(d.y, 1e-4) : p.y / max(-d.y, 1e-4);
  float tz = 1.0 / max(d.z, 1e-4);
  float t = min(tz, min(tx, ty));
  vec3 q = p + d * t;
  float a = mHash(tag + 1.7), b = mHash(tag + 8.3), c = mHash(tag + 15.1);
  vec3 paint = a < 0.4 ? vec3(0.62, 0.48, 0.32) : a < 0.6 ? vec3(0.5, 0.5, 0.46) : a < 0.75 ? vec3(0.34, 0.4, 0.42) : a < 0.9 ? vec3(0.66, 0.6, 0.5) : vec3(0.42, 0.2, 0.13);
  vec3 col;
  if (t == tz) {
    col = paint;
    /* a sofa or a desk, something tall, and a picture */
    col *= 1.0 - 0.7 * boxed(q.xy, vec2(0.12 + b * 0.35, -0.1), vec2(0.5 + b * 0.4, 0.3 + c * 0.1), vec2(0.015));
    col = mix(col, paint * 0.35, boxed(q.xy, vec2(c * 0.7, -0.1), vec2(c * 0.7 + 0.17, 0.62), vec2(0.012)));
    col = mix(col, vec3(0.14, 0.1, 0.12) + b * 0.25, boxed(q.xy, vec2(0.16 + a * 0.5, 0.5), vec2(0.34 + a * 0.5, 0.72), vec2(0.012)));
  } else if (t == ty) {
    if (d.y > 0.0) {
      col = vec3(0.66, 0.6, 0.5);
      col += vec3(1.7, 1.5, 1.15) * boxed(q.xz, vec2(0.3, 0.28), vec2(0.7, 0.62), vec2(0.03)) * lit;
    } else {
      col = mix(vec3(0.2, 0.11, 0.055), vec3(0.1, 0.09, 0.09), step(0.6, c));
      col *= 1.0 - 0.55 * boxed(q.xz, vec2(0.2 + b * 0.3, 0.45), vec2(0.62 + b * 0.3, 0.78), vec2(0.03));
    }
  } else {
    col = paint * (d.x > 0.0 ? 0.72 : 0.58);
  }
  /* light falls off away from the lamp and into the corners */
  float glow = 1.18 - 0.62 * length((q - vec3(0.5, 0.95, 0.5)) * vec3(0.9, 0.8, 0.7));
  return col * clamp(glow, 0.25, 1.15);
}
`

const SURFACE = /* glsl */ `
#include <color_fragment>
/* the face's own direction, worked out from the pixels beside it */
vec3 face = normalize(cross(dFdx(vW), dFdy(vW)));
float roof = step(0.62, abs(face.y));
float tag = floor(vSeed + 0.5);
float tower = step(9999.5, tag);
float dice = tag - tower * 10000.0;
float k = fract(dice * 0.0001 * 37.31);
float k2 = fract(dice * 0.0001 * 91.77);
float k3 = fract(dice * 0.0001 * 53.9);
/* snapped to whole steps of a turn: the raw direction wobbles from pixel to pixel,
   which would shuffle the windows into speckle
   (offset so that walls lined up with the street grid sit safely inside a step) */
float bearing = floor(atan(face.z, face.x + 1e-5) * 7.64 + 0.1);
float angle = (bearing + 0.4) / 7.64;
vec2 run = vec2(-sin(angle), cos(angle));
vec3 outward = vec3(cos(angle), 0.0, sin(angle));
vec3 across = vec3(run.x, 0.0, run.y);
float along = dot(vW.xz - vec2(-100.0, 0.0), run);
vec3 sight = normalize(vW - cameraPosition);

/* ---- which kind of building ---- */
float kind = tower > 0.5
  ? (k < 0.34 ? 6.0 : k < 0.58 ? 7.0 : k < 0.76 ? 8.0 : 2.0)
  : (k < 0.27 ? 0.0 : k < 0.4 ? 1.0 : k < 0.58 ? 2.0 : k < 0.68 ? 3.0 : k < 0.8 ? 4.0 : k < 0.9 ? 5.0 : (k < 0.95 ? 6.0 : 8.0));
float glassy = step(5.5, kind);
vec2 cell, lo, hi;
vec3 wall, trim, mirrorTint = vec3(1.0);
float sunk = 0.013, shine = 0.07, sash = 1.0, pier = 0.0;
if (kind < 0.5) {            /* red brick */
  cell = vec2(0.118, 0.162); lo = vec2(0.25, 0.22); hi = vec2(0.75, 0.82);
  wall = mix(vec3(0.27, 0.085, 0.05), vec3(0.37, 0.15, 0.08), k2); trim = vec3(0.55, 0.47, 0.35);
} else if (kind < 1.5) {     /* brownstone */
  cell = vec2(0.13, 0.17); lo = vec2(0.28, 0.2); hi = vec2(0.72, 0.84); sunk = 0.016;
  wall = mix(vec3(0.2, 0.105, 0.065), vec3(0.28, 0.17, 0.1), k2); trim = vec3(0.34, 0.21, 0.13);
} else if (kind < 2.5) {     /* limestone, with piers running up it */
  cell = vec2(0.098 + 0.02 * k3, 0.172); lo = vec2(0.27, 0.16); hi = vec2(0.73, 0.82); pier = 1.0; sunk = 0.017;
  wall = mix(vec3(0.52, 0.42, 0.29), vec3(0.64, 0.55, 0.41), k2); trim = wall * 1.18;
} else if (kind < 3.5) {     /* pale terracotta */
  cell = vec2(0.115, 0.168); lo = vec2(0.2, 0.2); hi = vec2(0.8, 0.84);
  wall = mix(vec3(0.62, 0.55, 0.44), vec3(0.7, 0.66, 0.58), k2); trim = vec3(0.76, 0.7, 0.58);
} else if (kind < 4.5) {     /* concrete slab with ribbon windows */
  cell = vec2(0.14, 0.166); lo = vec2(0.06, 0.34); hi = vec2(0.94, 0.88); sash = 0.0; shine = 0.1; sunk = 0.01;
  wall = mix(vec3(0.3, 0.28, 0.26), vec3(0.45, 0.42, 0.36), k2); trim = wall * 1.12;
} else if (kind < 5.5) {     /* dark brick */
  cell = vec2(0.108, 0.158); lo = vec2(0.24, 0.24); hi = vec2(0.76, 0.82);
  wall = mix(vec3(0.12, 0.055, 0.04), vec3(0.17, 0.1, 0.08), k2); trim = vec3(0.3, 0.25, 0.2);
} else if (kind < 6.5) {     /* blue glass */
  cell = vec2(0.072, 0.19); lo = vec2(0.035, 0.05); hi = vec2(0.965, 0.9); sash = 0.0; sunk = 0.003; shine = 0.5;
  wall = vec3(0.07, 0.09, 0.115); trim = vec3(0.3, 0.33, 0.36); mirrorTint = vec3(0.82, 0.96, 1.18);
} else if (kind < 7.5) {     /* silver and green glass, banded floor by floor */
  cell = vec2(0.09, 0.19); lo = vec2(0.02, 0.2); hi = vec2(0.98, 0.95); sash = 0.0; sunk = 0.004; shine = 0.44;
  wall = vec3(0.36, 0.38, 0.38); trim = wall * 1.2; mirrorTint = vec3(0.78, 0.98, 0.95);
} else {                     /* bronze glass */
  cell = vec2(0.076, 0.185); lo = vec2(0.05, 0.05); hi = vec2(0.95, 0.9); sash = 0.0; sunk = 0.004; shine = 0.46;
  wall = vec3(0.09, 0.06, 0.04); trim = vec3(0.36, 0.25, 0.13); mirrorTint = vec3(1.18, 0.88, 0.58);
}

vec2 grid = vec2(along + k * 3.0, vW.y) / cell;
vec2 id = floor(grid), f = fract(grid);
vec2 aa = clamp(fwidth(grid), vec2(0.001), vec2(1.0));
/* far away the windows melt into their average, instead of shimmering */
float far = clamp(max(aa.x, aa.y) * 3.1 - 0.5, 0.0, 1.0);
float pixel = length(fwidth(vW));
float street = 1.0 - smoothstep(0.2, 0.205, vW.y);

/* ---- the wall itself ---- */
vec3 skin = wall;
skin *= 0.86 + 0.28 * mix(mNoise(vec2(along, vW.y) * 6.0), 0.5, clamp(pixel * 7.0, 0.0, 1.0));
/* bricks and stone courses, while you are close enough to pick them out */
float closeUp = 1.0 - smoothstep(0.3, 0.8, pixel / 0.0042);
if (glassy < 0.5 && closeUp > 0.0) {
  vec2 course = kind < 1.5 || (kind > 4.5 && kind < 5.5) ? vec2(0.0115, 0.0042) : vec2(0.045, 0.0135);
  vec2 b = vec2(along, vW.y) / course;
  b.x += 0.5 * mod(floor(b.y), 2.0);
  vec2 bf = fract(b), bw = fwidth(b);
  float mortar = 1.0 - boxed(bf, vec2(0.05, 0.1), vec2(0.95, 0.9), bw * 0.7);
  skin *= mix(1.0, 0.8 + 0.4 * mHash(floor(b) + tag), closeUp);
  skin = mix(skin, mix(skin * 1.5 + 0.06, skin * 0.6, step(2.5, kind)), mortar * closeUp);
}
/* years of rain: dark streaks that run down the face */
skin *= 1.0 - 0.24 * smoothstep(0.52, 0.86, mNoise(vec2(along * 9.0 + tag, vW.y * 0.9))) * (1.0 - glassy);
float detail = 1.0 - far;
if (pier > 0.5) {
  /* raised piers between the windows, darker panels under each sill, and a lit and shaded edge */
  float column = boxed(vec2(f.x, 0.5), vec2(lo.x - 0.04, 0.0), vec2(hi.x + 0.04, 1.0), vec2(aa.x, 0.01));
  skin = mix(skin * 1.12, wall * 0.6, column * detail);
  skin *= 1.0 + 0.3 * boxed(vec2(f.x, 0.5), vec2(0.17, 0.0), vec2(lo.x - 0.04, 1.0), vec2(aa.x, 0.01)) * detail;
  skin *= 1.0 - 0.34 * boxed(vec2(f.x, 0.5), vec2(hi.x + 0.04, 0.0), vec2(0.84, 1.0), vec2(aa.x, 0.01)) * detail;
}
/* a stone belt every so many floors */
float belt = step(mod(id.y + floor(k3 * 4.0), 5.0 + floor(k2 * 3.0)), 0.5) * (1.0 - smoothstep(0.09 - aa.y, 0.09 + aa.y, f.y)) * (1.0 - glassy);
skin = mix(skin, trim, belt * detail);
/* sills and lintels, with the shadow each one throws */
if (glassy < 0.5 && pier < 0.5 && kind < 5.5) {
  float sill = boxed(f, vec2(lo.x - 0.05, lo.y - 0.055), vec2(hi.x + 0.05, lo.y), aa);
  float lintel = boxed(f, vec2(lo.x - 0.04, hi.y), vec2(hi.x + 0.04, hi.y + 0.075), aa);
  skin = mix(skin, trim, max(sill, lintel * step(0.4, k3)) * detail);
  skin *= 1.0 - 0.42 * boxed(f, vec2(lo.x - 0.03, lo.y - 0.125), vec2(hi.x + 0.03, lo.y - 0.055), aa) * detail;
}
if (glassy > 0.5) {
  /* the floor plates show as thin metal lines */
  skin = mix(skin, trim, (1.0 - smoothstep(0.02, 0.02 + aa.y, abs(f.y - 0.975))) * detail);
}

/* ---- the window ---- */
float opening = boxed(f, lo, hi, aa * 0.7) * step(0.2, vW.y) * (1.0 - roof);
float covered = (hi.x - lo.x) * (hi.y - lo.y);
float pick = mHash(id + vec2(tag * 0.013, mod(bearing, 48.0) * 1.7));
float rooms = glassy > 0.5 ? 3.0 : 1.0;
vec2 room = vec2(floor(id.x / rooms), id.y) + vec2(tag * 0.017, mod(bearing, 48.0) * 2.3);
float wholeFloor = step(0.9, mHash(vec2(id.y, tag * 0.07)));
float lit = max(step(0.72 - tower * 0.04, mHash(room)), wholeFloor * step(0.2, pick));
vec3 lamp = mix(vec3(1.0, 0.66, 0.33), vec3(0.78, 0.88, 1.0), step(0.83, mHash(room + 4.2)));
lamp = mix(lamp, vec3(1.0, 0.82, 0.58), step(0.5, mHash(room + 9.4)) * 0.6);

vec3 into = vec3(dot(sight, across), sight.y, max(-dot(sight, outward), 0.07));
/* each pane sits a hair out of true, so a glass tower breaks the sunset into pieces */
vec2 tilt = (vec2(mHash(id * 3.1 + tag), mHash(id * 5.7 + k)) - 0.5) * mix(0.02, 0.055, glassy) * detail;
tilt += (vec2(mNoise(vec2(along, vW.y) * 2.2 + tag), mNoise(vec2(vW.y, along) * 2.2)) - 0.5) * 0.035;
vec3 pane = normalize(outward + across * tilt.x + vec3(0.0, tilt.y, 0.0));
float facing = clamp(dot(-sight, pane), 0.0, 1.0);
float fresnel = shine + (1.0 - shine) * pow(1.0 - facing, 5.0);
vec3 reflected = mirrored(reflect(sight, pane), dice * 0.01, vW.y) * mirrorTint * mix(1.0, 1.25, glassy);
/* low down there is more street than sky to mirror */
reflected *= mix(0.3, 1.0, smoothstep(0.2, 2.6, vW.y));
float sunOnWall = sunSeen(vW + outward * 0.13);
reflected += vec3(1.0, 0.52, 0.2) * sunOnWall * pow(max(dot(reflect(sight, pane), normalize(vec3(-0.9, 0.4, 0.2))), 0.0), 12.0) * 0.7;

vec3 windowGlow = vec3(0.0);
vec3 windowSkin = vec3(0.012);
float onGlass = opening;
if (far < 0.999 && opening > 0.001) {
  /* follow the line of sight in past the face of the wall to where the glass sits */
  vec2 shift = into.xy / into.z * sunk / cell;
  vec2 g = f + shift;
  float through = boxed(g, lo, hi, aa * 0.7);
  vec2 inPane = (g - lo) / (hi - lo);
  vec2 paneAA = aa / (hi - lo);
  float frameWide = glassy > 0.5 ? 0.025 : 0.055;
  float glassOnly = boxed(inPane, vec2(frameWide), vec2(1.0 - frameWide, 1.0 - frameWide * 0.8), paneAA);
  float bars = sash * max(1.0 - smoothstep(0.028, 0.028 + paneAA.y, abs(inPane.y - 0.52)),
                          step(0.55, k3) * (1.0 - smoothstep(0.022, 0.022 + paneAA.x, abs(inPane.x - 0.5))));
  glassOnly *= 1.0 - bars;
  vec3 start = vec3(rooms > 1.5 ? (g.x + mod(id.x, 3.0)) / 3.0 : g.x, g.y, 0.0);
  vec3 travel = vec3(into.x / (cell.x * rooms), into.y / cell.y, into.z / 0.2);
  vec3 interior = roomSeen(clamp(start, 0.001, 0.999), travel, room, lit);
  vec3 seen = interior * lamp * (lit > 0.5 ? 0.9 + 0.75 * mHash(room * 2.3) : 0.018);
  /* blinds drawn part of the way */
  float drop = step(0.52, mHash(id * 1.3 + 31.0)) * (0.15 + 0.6 * mHash(id * 2.9 + 7.0));
  float blind = smoothstep(1.0 - drop - paneAA.y, 1.0 - drop + paneAA.y, inPane.y);
  vec3 cloth = mix(vec3(0.5, 0.45, 0.36), vec3(0.3, 0.32, 0.34), step(0.6, k2));
  float slats = 0.88 + 0.12 * step(0.35, fract(inPane.y * 26.0)) * closeUp;
  seen = mix(seen, cloth * lamp * slats * (lit > 0.5 ? 0.7 : 0.025), blind);
  vec3 behind = seen * (1.0 - fresnel) + reflected * fresnel;
  vec3 frameSkin = glassy > 0.5 ? trim * 0.7 : mix(vec3(0.05, 0.045, 0.042), vec3(0.56, 0.52, 0.44), step(0.62, k2));
  /* beside the glass you see the sides of the recess: a bright sill, a dark underside */
  vec3 reveal = g.y < lo.y ? trim * 0.95 : (g.y > hi.y ? wall * 0.22 : wall * 0.55);
  vec3 nearSkin = mix(reveal, mix(frameSkin, vec3(0.012), glassOnly), through);
  vec3 nearGlow = behind * glassOnly * through;
  windowSkin = mix(nearSkin, windowSkin, far);
  windowGlow = nearGlow;
  onGlass = through * glassOnly;
}
/* the same windows seen from far off: their average */
float share = mix(0.3, 0.28, far);
vec3 farGlow = reflected * fresnel + lamp * mix(lit, share, smoothstep(0.25, 0.85, far)) * 0.5 * (1.0 - fresnel);
windowGlow = mix(windowGlow, farGlow, far);
/* floor lines can still be told apart long after single windows cannot, so far towers keep their storeys.
   The two shades average out to one, so nothing gets brighter or darker as they fade */
float storeys = far * (1.0 - clamp(aa.y * 2.4 - 0.4, 0.0, 1.0));
float storey = boxed(vec2(0.5, f.y), vec2(-1.0, lo.y), vec2(2.0, hi.y), vec2(0.01, aa.y));
float banded = mix(1.0, 0.55 + 0.45 * storey / max(hi.y - lo.y, 0.2), storeys);
windowGlow *= banded;
skin *= mix(1.0, 1.18 - 0.36 * storey, storeys);
float winArea = mix(opening, covered * step(0.2, vW.y) * (1.0 - roof), far);
float mirrorArea = mix(opening * onGlass, winArea, far);

diffuseColor.rgb = mix(skin, windowSkin, winArea);
vec3 glow = windowGlow * winArea;

/* ---- shops along the pavement ---- */
if (street > 0.0 && roof < 0.5) {
  float bay = floor(along / 0.34 + k * 5.0);
  float bx = fract(along / 0.34 + k * 5.0);
  float h = vW.y / 0.2;
  vec2 saa = vec2(fwidth(along / 0.34), fwidth(vW.y / 0.2));
  float open = step(0.24, mHash(vec2(bay, tag)));
  float front = boxed(vec2(bx, h), vec2(0.06, 0.06), vec2(0.94, 0.62), saa);
  vec3 start = vec3((bx - 0.06) / 0.88, clamp((h - 0.06) / 0.56, 0.0, 1.0), 0.0);
  vec3 travel = vec3(into.x / 0.3, into.y / 0.112, into.z / 0.26);
  vec3 shop = roomSeen(clamp(start, 0.001, 0.999), travel, vec2(bay, tag * 0.3), open);
  /* shelves and displays */
  shop *= 0.75 + 0.5 * mix(mHash(floor(vec2(bx * 14.0, h * 11.0)) + bay), 0.5, clamp(saa.x * 14.0, 0.0, 1.0));
  vec3 warmth = mix(vec3(1.0, 0.7, 0.38), vec3(0.85, 0.92, 1.0), step(0.82, mHash(vec2(bay, 4.0))));
  float mullion = (1.0 - smoothstep(0.008, 0.008 + saa.x, abs(fract(bx * 3.0) - 0.5) / 3.0)) * front;
  float awn = step(0.48, mHash(vec2(bay, tag + 11.0)));
  vec3 canvas = mHash(vec2(bay, 2.0)) < 0.3 ? vec3(0.26, 0.04, 0.03) : mHash(vec2(bay, 2.0)) < 0.55 ? vec3(0.02, 0.11, 0.09) : mHash(vec2(bay, 2.0)) < 0.8 ? vec3(0.03, 0.05, 0.14) : vec3(0.6, 0.5, 0.34);
  float scallop = 0.62 - 0.03 * abs(sin(bx * 62.0));
  float awning = awn * boxed(vec2(bx, h), vec2(0.04, scallop), vec2(0.96, 0.78), saa);
  float sign = boxed(vec2(bx, h), vec2(0.14, 0.8), vec2(0.86, 0.94), saa);
  vec3 stone = mix(wall * 0.55, vec3(0.05, 0.045, 0.045), step(0.5, k2));
  vec3 shopSkin = mix(stone, vec3(0.012), front);
  shopSkin = mix(shopSkin, vec3(0.02), mullion);
  shopSkin = mix(shopSkin, canvas * mix(1.0, 0.7, step(0.5, fract(bx * 9.0))), awning);
  shopSkin = mix(shopSkin, vec3(0.03, 0.025, 0.02), sign);
  vec3 shopGlow = shop * warmth * front * (1.0 - mullion) * (1.0 - awning) * (open > 0.5 ? 1.25 : 0.03);
  shopGlow += reflected * 0.08 * front;
  /* a lit word or two on the sign band, as shapes only */
  float letters = step(0.45, mHash(vec2(floor(bx * 34.0), bay))) * boxed(vec2(bx, h), vec2(0.24, 0.84), vec2(0.76, 0.9), saa);
  shopGlow += warmth * mix(letters, 0.25 * sign, clamp(saa.x * 40.0, 0.0, 1.0)) * open * 0.9;
  shopGlow += canvas * awning * 0.12;
  diffuseColor.rgb = mix(diffuseColor.rgb, shopSkin, street);
  glow = mix(glow, shopGlow, street);
  mirrorArea *= 1.0 - street;
}

/* ---- tar and gravel roofs, with seams, patches and stains ---- */
if (roof > 0.5) {
  float grain = mix(mNoise(vW.xz * 90.0), 0.5, clamp(pixel * 60.0, 0.0, 1.0));
  vec3 top = k2 < 0.34 ? vec3(0.055, 0.052, 0.052) : k2 < 0.62 ? vec3(0.17, 0.15, 0.13) : k2 < 0.82 ? vec3(0.3, 0.29, 0.27) : vec3(0.16, 0.075, 0.05);
  top *= 0.8 + 0.4 * grain;
  top *= 0.8 + 0.4 * mNoise(vW.xz * 4.0 + tag);
  vec2 sheet = vW.xz / 0.22;
  vec2 sw = fwidth(sheet);
  top *= 1.0 - 0.22 * (1.0 - boxed(fract(sheet), vec2(0.02), vec2(0.98), sw)) * clamp(1.0 - max(sw.x, sw.y) * 3.0, 0.0, 1.0);
  top *= 1.0 - 0.3 * smoothstep(0.6, 0.85, mNoise(vW.xz * 1.9 + 4.0));
  diffuseColor.rgb = top;
  glow = vec3(0.0);
  mirrorArea = 0.0;
}
/* the bottoms of walls are grimy and dim */
diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.0, 0.55, vW.y + roof));
`

export function buildingMaterial() {
  const material = new MeshStandardMaterial({ flatShading: true, roughness: 0.86, metalness: 0 })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, cityAir)
    shader.vertexShader =
      'attribute float _seed;\nvarying vec3 vW;\nvarying float vSeed;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vW = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vSeed = _seed;
         // the map has some walls drawn twice; a hair of depth per building settles which one shows
         gl_Position.z -= fract(floor(_seed + 0.5) * 0.1317) * 0.00003 * gl_Position.w;`,
      )
    shader.fragmentShader =
      `#define vAir vW\nvarying vec3 vW;\nvarying float vSeed;\n${NOISE_GLSL}\n${AIR_GLSL}\n${WALLS}\n` +
      shader.fragmentShader
        .replace('#include <color_fragment>', SURFACE)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(0.88, 0.5, mirrorArea);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += glow;')
        .replace('#include <lights_fragment_end>', shadeLighting('vW', 'outward * (1.0 - roof)'))
        .replace('#include <fog_fragment>', HAZE_FOG)
  }
  return material
}
