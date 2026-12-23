/*
 * The building. Five rooms stand in a line behind the front wall, and each page of the site hangs on the wall of its room.
 * On the home page scrolling walks you along a path: through each door, across the room, round to face the work, and on.
 * Henry (js/henry.js) comes out to meet you in the lobby, waves, and steps aside to show you in.
 * Opening a page brings you up to it, and its end lets you step back and walk on.
 * The soft light is baked into the textures. The sun is worked out as you go: it is morning at the entrance and
 * low and golden by the last room, and its light through each window slides across the walls as you walk.
 * Every page is also an ordinary page at its own address. Without WebGL2, with reduced motion, or without this file,
 * the site is those pages and six still pictures.
 */
import * as show from "./portrait.js?v=56";
import { build } from "./henry.js?v=56";
const V = "?v=56";
const SITE = new URL("..", import.meta.url).href;
const root = document.documentElement;
const $ = (query, scope = document) => scope.querySelector(query);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const portrait = matchMedia("(max-aspect-ratio: 9/10)");
const canvas = $("#walk");

// Metres. The same numbers built the model.
const T = 0.62,
  PITCH = 9.22,
  STAND = 8.45, // how far from the front wall you start
  EYE = 1.6,
  FAR = 90,
  NEAR = 0.06;
const face = (i) => i * PITCH; // front face of wall i
const SKY = [0.741, 0.788, 0.847];
// The sun's rays run along (-1, ky, -kz). It starts high and ends low.
const sun = () => {
  const u = clamp(walk.x / 5);
  return [u, mix(0.8, 0.72, u), mix(0.52, 0.34, u)];
};
// The thing on each wall: left edge, top edge, width and height, and how far its front stands off the wall.
const LEFT = -7.05,
  WIDE = 3.3,
  TOP = [4.35, 4, 3.75, 4.35, 4.35, 3.8],
  TALL = [3.9, 2, 2, 3.9, 3.9, 2.08],
  DEEP = [0, 0.1, 0.2, 0.035, 0.08, 0.06];

// The flag outside the last window: each red stripe is as long as someone's age. The About page says whose.
const AGES = ["38.", "39.", "39.", "55.4", "57.5", "64.7", "66."],
  POLE = [-0.72, 4.82]; // its foot and its top, across and up

const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t));
const span = (t, a, b) => clamp((t - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

// Critically damped springs. They keep their speed when the goal moves, so each turn of a wheel joins the last.
const spring = (x, w) => ({ x, v: 0, to: x, w });
const FOLLOW = matchMedia("(pointer: coarse)").matches ? 13 : 7.5; // a finger expects the room to stay with it
// walk counts rooms: 0 at the entrance, 1 in front of the first room's wall, 1.5 on the way to the next.
const walk = { ...spring(0, FOLLOW), goal: 0, pace: 0 },
  up = spring(0, 8), // 0 in the room, 1 at the thing on the wall
  lean = spring(0, 9),
  glance = [spring(0, 5), spring(0, 5)];
const springs = [walk, up, lean, ...glance];
function step(s, dt) {
  const off = s.x - s.to,
    push = (s.v + s.w * off) * dt,
    fade = Math.exp(-s.w * dt);
  s.x = s.to + (off + push) * fade;
  s.v = (s.v - s.w * push) * fade;
  if (Math.abs(s.x - s.to) + Math.abs(s.v) * 0.05 < 0.0004) {
    s.x = s.to;
    s.v = 0;
    return false;
  }
  return true;
}
// The books you point at, latest first: how far each is off its shelf, and where it stands.
const picked = [0, 1, 2].map(() => ({ ...spring(0, 14), box: [0, 0, 0, 0] }));
const settle = () => springs.forEach((s) => ((s.x = s.to), (s.v = 0)));

let gl, programs, meshes, man, view, raf, ready, last;
let mode = $(".stop") ? "walk" : "read", // what the document is now
  room = +document.body.dataset.room, // the room its page belongs to
  near = room, // the room whose wall you are close to
  arriving = false, // on the way to a page
  ghost = null, // the page you are leaving
  inside = -1,
  y = 0, // how far into the building you are, in metres
  shot = {}; // the camera for this frame

/* Lens. css/site.css places the still pictures with the same numbers: m is one metre on the wall you face. */
function measure() {
  const w = canvas.clientWidth,
    h = innerHeight,
    tall = portrait.matches,
    bar = getComputedStyle($(".bar")),
    edge = parseFloat(bar.paddingLeft),
    top = parseFloat(getComputedStyle(root).getPropertyValue("--top"));
  view = { w, h, full: canvas.clientHeight, tall, edge, top, sheet: w - 2 * edge };
  if (tall) {
    // A tall screen fits the whole front wall first, with the five signs at its foot, then the thing on the wall with its label below.
    const front = Math.min(w * 0.222, (h - 190) / 6.95),
      m = Math.min((w - 44) / 3.3, (h - 316) / 3.95),
      f = Math.min(w * 1.5, h * 0.74);
    view.front = { m: front, line: Math.max(Math.min(h * 0.7, h - 118 - 1.6 * front), 72 + 5.35 * front), axis: w * 0.05 + 1.99 * front, f: front * STAND };
    view.inner = { m, line: 76 + Math.max(0, (h - 316 - 3.95 * m) * 0.4) + 2.75 * m, axis: w / 2, f, off: f / m, x: LEFT + WIDE / 2, yaw: 0 };
  } else {
    const m = Math.min(Math.max(w * 0.1024, Math.min(w * 0.13, 104)), h * 0.1728),
      line = Math.max(h * 0.615, 72 + 2.96 * m),
      x = Math.min(edge, (w - 8.3 * m) / 2);
    view.front = { m, line, axis: x + 6 * m, f: m * STAND };
    // In a room you stand to the right of the work and look a little to the left, with the next door at the edge of your eye.
    const off = 6.2,
      yaw = -0.13,
      f = m * off,
      q = (x + 0.12 * m - w / 2) / f,
      [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    view.inner = { m, line, axis: w / 2, f, off, yaw, x: LEFT - (off * (sin + q * cos)) / (cos - q * sin) };
  }
  plot();
  const dpr = Math.min(devicePixelRatio || 1, 2, 2600 / w);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(view.full * dpr);
}

/* The path. From the place you stand in one room, round through the door, to the place you stand in the next. */
let legs = [];
function plot() {
  const { inner } = view,
    stand = (i) => (i ? { x: inner.x, y: face(i) - inner.off, yaw: inner.yaw } : { x: 0, y: -STAND, yaw: 0 });
  let gone = 0;
  legs = [0, 1, 2, 3, 4].map((i) => {
    const a = stand(i),
      b = stand(i + 1),
      door = { x: 0, y: face(i) + T / 2 },
      far = (p, q) => Math.hypot(q.x - p.x, q.y - p.y),
      one = far(a, door),
      two = far(door, b);
    // Two smooth curves, both square to the wall in the doorway.
    const curve = (p, q, u, v, t) => {
      const t2 = t * t,
        t3 = t2 * t;
      return p * (2 * t3 - 3 * t2 + 1) + u * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + v * (t3 - t2);
    };
    const points = [];
    for (let k = 0; k <= 48; k++) {
      const t = k / 48;
      points.push({ x: curve(a.x, 0, -a.x * 0.9, 0, t), y: curve(a.y, door.y, (door.y - a.y) * 0.9, one * 1.05, t) });
    }
    for (let k = 1; k <= 48; k++) {
      const t = k / 48;
      points.push({ x: curve(0, b.x, 0, b.x * 0.9, t), y: curve(door.y, b.y, two * 1.05, (b.y - door.y) * 0.6, t) });
    }
    let sum = 0;
    points.forEach((p, k) => (p.at = sum += k ? far(points[k - 1], p) : 0));
    points.forEach((p, k) => {
      const n = points[Math.min(k + 1, 96)],
        o = points[Math.max(k - 1, 0)],
        t = (p.at /= sum),
        from = 1 - ease(span(t, 0, 0.3)),
        to = ease(span(t, 0.62, 0.98));
      // You look where you are going, then at the work.
      const ahead = clamp(Math.atan2(n.x - o.x, n.y - o.y), -0.5, 0.95);
      p.yaw = ahead * (1 - from) * (1 - to) + a.yaw * from + b.yaw * to;
    });
    const leg = { points, long: sum, before: gone };
    gone += sum;
    return leg;
  });
}
function path(u) {
  const i = clamp(Math.floor(u), 0, 4),
    t = clamp(u - i),
    { points, long, before } = legs[i];
  let k = Math.min(95, Math.floor(t * 96));
  while (k > 0 && points[k].at > t) k--;
  while (k < 95 && points[k + 1].at < t) k++;
  const p = points[k],
    q = points[k + 1],
    s = clamp((t - p.at) / (q.at - p.at)),
    at = mix(p.y, q.y, s),
    { front, inner } = view,
    lens = i ? 1 : ease(span(at, -STAND + 0.3, -1.2)); // outside, the lens is set for the front wall
  return { x: mix(p.x, q.x, s), y: at, yaw: mix(p.yaw, q.yaw, s), f: mix(front.f, inner.f, lens), axis: mix(front.axis, inner.axis, lens), line: mix(front.line, inner.line, lens), gone: before + t * long };
}

/* The camera: where you are on the path, moved toward the wall by how far you have stepped up. */
function aim() {
  const p = path(walk.x),
    free = 1 - up.x,
    tread = clamp(Math.abs(walk.v) * 1.6) * free;
  let { x: cx, y: at, yaw, f, axis, line } = p;
  yaw += glance[0].x * free;
  cx += Math.sin(yaw) * lean.x * free;
  at += lean.x * free;
  let cz = EYE + glance[1].x * free + 0.014 * tread * Math.sin((p.gone * Math.PI * 2) / 0.8); // your own steps
  y = at;
  shot = { f, line, k: 0 };
  const plane = face(near) - DEEP[near];
  if (near && up.x > 0 && plane - at < 2) up.x = up.v = 0; // already past it
  if (near && up.x > 0) {
    // Between the view across the room and the view up close, the scale grows evenly, you turn square to the wall,
    // and the top of the thing goes straight from where you saw it to where the page has it.
    const px = LEFT + WIDE / 2 - cx,
      py = plane - at,
      d0 = Math.sin(yaw) * px + Math.cos(yaw) * py,
      x0 = axis + (f * (Math.cos(yaw) * px - Math.sin(yaw) * py)) / d0,
      y0 = line - (f * (TOP[near] - cz)) / d0,
      s0 = f / d0,
      s1 = view.sheet / WIDE,
      s = s0 * (s1 / s0) ** up.x,
      k = (s - s0) / (s1 - s0),
      d = f / s;
    yaw *= 1 - ease(clamp(up.x));
    const aside = (mix(x0, view.edge + view.sheet / 2, k) - axis) / s,
      [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    cx = LEFT + WIDE / 2 - cos * aside - sin * d;
    at = plane + sin * aside - cos * d;
    cz = TOP[near] + (mix(y0, view.top, k) - line) / s;
    shot.k = k;
  }
  Object.assign(shot, { axis, cx, cz, y: at, yaw, sin: Math.sin(yaw), cos: Math.cos(yaw) });
}
/** Where a point in the building is on the screen, and how far ahead of you. */
function see(x, py, z) {
  const { f, axis, line, cx, cz, y: at, sin, cos } = shot,
    dx = x - cx,
    dy = py - at,
    d = sin * dx + cos * dy;
  return [axis + (f * (cos * dx - sin * dy)) / d, line - (f * (z - cz)) / d, d];
}
/** Lays a flat element on a wall. Its corner is at (x, z) and k is metres to its pixel. ox and oy are where it already is on the screen, and skip is how much of its top is scrolled away. */
function hang(plane, x, z, k, ox = 0, oy = 0, skip = 0) {
  const { f, axis, line, cx, cz, y: at, sin, cos } = shot,
    dx = x - cx,
    dy = plane - at,
    d = sin * dx + cos * dy;
  const w = sin * k,
    X = (axis - ox) * d + f * (cos * dx - sin * dy),
    Y = (line - oy) * d - f * (z - cz + k * skip);
  const n = [(axis - ox) * w + f * cos * k, (line - oy) * w, 0, w, 0, f * k, 0, 0, 0, 0, d, 0, X, Y, 0, d].map((v) => +(v / d).toFixed(7));
  return `matrix3d(${n.join()})`;
}

/* Scroll position to a place on the path. Nothing else moves you, and nothing ever moves the page for you. */
const stops = () => [...document.querySelectorAll(".stop")];
// You move from the first turn of the wheel, walk steadily between rooms, and linger in front of the work.
const gait = (p) => 0.24 * p + 0.76 * p * p * p * (p * (p * 6 - 15) + 10);
function locate() {
  root.classList.toggle("down", scrollY > 24 && !($(".onward")?.getBoundingClientRect().top < 64));
  if (mode === "read") {
    // While you read, nothing behind the page moves. Past its last line it stays where it is, and you step back from it.
    const sheet = $("main .sheet"),
      last = innerHeight - sheet.offsetHeight;
    sheet.style.top = `${Math.min(view.top, last)}px`;
    if (arriving) return;
    const end = $(".onward").getBoundingClientRect().top,
      from = Math.min(innerHeight, view.top + sheet.offsetHeight);
    up.w = 14;
    up.to = near ? 1 - ease(span(end, from * 0.97, from * 0.12)) : 1;
    if (end <= 1 && room) onward();
    return;
  }
  const list = stops();
  let i = list.length - 1;
  while (i > 0 && list[i].offsetTop > scrollY) i--;
  walk.to = i + (i === list.length - 1 ? 0 : gait(clamp((scrollY - list[i].offsetTop) / list[i].offsetHeight)));
}
/** The scroll position of a room. */
const top = (i) => stops()[i].offsetTop;

// Where the direct sun falls. y is the wall behind you, k the sun. Back along the ray, does it leave by the window?
const BEAM = `
in vec3 q3;uniform float y;uniform vec2 k;uniform sampler2D sky;uniform float first;
uniform sampler2D him;uniform vec4 hu;uniform vec4 hv;uniform vec4 hr;uniform vec3 feet;
float shade(vec3 p){vec4 q=vec4(p,1.);vec2 a=vec2(dot(hu,q),dot(hv,q));return dot(hr,q)<.05?1.:1.-textureLod(him,a,0.).r*step(max(abs(a.x-.5),abs(a.y-.5)),.5);}
float press(vec3 p){vec2 d=p.xy-feet.xy;return 1.-feet.z*exp(-d.x*d.x*3.-d.y*d.y*11.)*(1.-smoothstep(.0,.05,p.z));}
float gate(float v,float a,float b,float s){return smoothstep(a-s,a+s,v)*smoothstep(b+s,b-s,v);}
float city(vec2 at){return textureLod(sky,vec2((at.x+15.)/30.,at.y/2.75),1.).r*step(0.,at.y);}
float window(vec3 p,float a){float t=${2.75.toFixed(2)}-p.x,s=.012+.007*t;
vec3 i=p+t*vec3(1.,-k.x,k.y),o=i+.62*vec3(1.,-k.x,k.y),m=i+.33*vec3(1.,-k.x,k.y);
float l=gate(i.y,a+2.7,a+6.9,s)*gate(o.y,a+2.7,a+6.9,s)*(1.-smoothstep(4.2-s,4.2+s,o.z))*step(0.,t+.01);
vec2 b=abs(m.y-a-vec2(4.1,5.5));float w=.036*k.x+.03;
return l*(1.-smoothstep(w+s,w-s,min(b.x,b.y)))*(1.-smoothstep(.034+s,.034-s,abs(m.z-2.88)));}
float beam(vec3 p){float a=y+.62,l=window(p,a);
float d=max(0.,p.y-y)/k.x;vec3 b=p+d*vec3(1.,-k.x,k.y);vec3 c=p+max(0.,p.y-a)/k.x*vec3(1.,-k.x,k.y);
float door=gate(b.x,-1.25,1.25,.02)*gate(c.x,-1.25,1.25,.02)*(1.-smoothstep(3.48,3.52,b.z));
return shade(p)*max(l,door*(first>.5?city(b.xz):window(b,y-8.6)));}
`;
// In the green room the numbers get out: they run down the walls and over the floor, wherever the sun does not reach.
const SPILL = `
uniform vec2 spill;uniform sampler2D tape;
float rnd(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 leak(vec3 p,float l){if(spill.x<=0.)return vec3(0.);vec3 n=abs(normalize(cross(dFdx(p),dFdy(p))));float t=spill.y,end=y+9.22;
vec2 a=n.z>.7?vec2(p.x,end-p.y+3.):n.x>.7?vec2(p.y+50.,4.9-p.z):vec2(p.x,4.9-p.z);a=(a+20.)/vec2(.12,.18);
vec2 cell=floor(a),e=fract(a);float s=rnd(cell),r=t*(.35+3.2*s*s*s)+s*10.,w=floor(r)+smoothstep(.72,1.,fract(r)),g=textureLod(tape,vec2(e.x,(w+e.y)/10.),1.).r;
float c=rnd(vec2(cell.x,3.)),m=rnd(vec2(cell.x,8.)),v=cell.y/(14.+20.*m)-t*(.06+.13*c)-c*9.,k=floor(v),f=fract(v);
float b=step(.5,rnd(vec2(cell.x,k)))*(pow(f,4.)*.8+step(.95,f)*.8)*step(.15,rnd(cell+k));
return vec3(.42,.95,.45)*g*(b+.05)*spill.x*(1.-l)*exp(-.2*distance(p,vec3(-5.4,end,2.)));}
`;
const SHADERS = {
  // Two pictures of each room: out of the sun, and in it.
  wall: ["in vec2 u;out vec2 q;out vec3 q3;", "q=u;q3=w0;", `in vec2 q;uniform sampler2D map;uniform sampler2D lit;uniform float soft;${BEAM}${SPILL}`, "float l=beam(q3);o=vec4(mix(texture(map,q,soft).rgb,texture(lit,q,soft).rgb,l)+leak(q3,l),1.);"],
  floor: [
    "in vec2 u;out vec2 q;out vec3 e;out vec3 q3;uniform vec3 eye;",
    "q=u;e=w-eye;q3=w0;",
    `in vec2 q;in vec3 e;uniform sampler2D map;uniform sampler2D lit;uniform float soft;${BEAM}${SPILL}`,
    "float c=abs(normalize(e).z),l=beam(q3);o=vec4(mix(texture(map,q).rgb,texture(lit,q).rgb,l)*press(q3)+leak(q3,l),1.-.36*pow(1.-c,2.2)*(1.-.45*l));",
  ],
  // The front wall, with the shadow of the city across the street.
  front: ["in vec2 u;out vec2 q;out vec3 q3;", "q=u;q3=w0;", `in vec2 q;uniform sampler2D map;uniform sampler2D lit;uniform float soft;${BEAM}`, "vec3 b=q3+(q3.y/k.x)*vec3(1.,-k.x,k.y);o=vec4(mix(texture(map,q).rgb,texture(lit,q).rgb,city(b.xz+vec2(y,0.))*shade(q3))*press(q3),1.);"],
  // What hangs on the walls. A book you point at comes off its shelf.
  art: [
    "in vec2 u;out vec2 q;out vec3 q3;uniform vec4 pick[3];uniform float lift[3];",
    "q=u;q3=w0;for(int i=0;i<3;i++)if(w0.x>pick[i].x&&w0.x<pick[i].y&&w0.z>pick[i].z&&w0.z<pick[i].w){w.y-=.2*lift[i];w.z+=.035*lift[i]*flip;}",
    `in vec2 q;uniform sampler2D map;uniform float soft;uniform vec3 warm;${BEAM}`,
    "float l=beam(q3);vec3 c=texture(map,q,soft).rgb;o=vec4(mix(c,c*1.9/(1.+.9*c)*warm,l),1.);",
  ],
  tex: ["in vec2 u;out vec2 q;", "q=u;", "in vec2 q;uniform sampler2D map;uniform float soft;", "o=vec4(texture(map,q,soft).rgb,1.);"],
  // The screen in the green room.
  play: ["in vec2 u;out vec2 q;", "q=u;", `in vec2 q;${show.SCREEN}`, "vec2 g=vec2(q.x*528.,(1.-q.y)*624.);o=vec4(screen(g),1.);"],
  // The shadow of the room's name, which comes with it.
  fade: ["in vec2 u;out vec2 q;", "q=u;", "in vec2 q;uniform sampler2D map;uniform vec3 g;", "vec2 e=smoothstep(0.,.07,q)*smoothstep(1.,.93,q);o=vec4(texture(map,q).rgb,e.x*e.y*smoothstep(0.,1.,g.x*(1.+g.z)-g.z*q.x));"],
  // Atlanta, far off, wherever a window has nothing else behind it: the half of the city that the last window doesn't show.
  far: [
    "out vec2 at;",
    "at=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);",
    "in vec2 at;uniform sampler2D map;uniform vec4 lens;uniform vec4 turn;",
    "vec2 s=vec2(at.x-lens.x,at.y-lens.y)*lens.zw;float a=atan(s.x)+turn.x,e=s.y*cos(atan(s.x));vec3 c=textureLod(map,vec2(1.-abs(.65-abs(a)/1.7),.5+e*1.02),0.).rgb;c=mix(c,turn.yzw,smoothstep(.36,.8,e));c=mix(c,vec3(.07,.09,.1),smoothstep(-.4,-.6,e));o=vec4(c,1.);",
    "gl_Position=vec4(at,.99999,1.);",
  ],
  // The flag outside the last window. Its red stripes are as long as the ages in "Old Glory", and the white ones stop at the typical American's.
  flag: [
    "in vec2 u;out vec2 q;out float fold;flat out float row;uniform float wind;",
    `q=vec2(u.x*70.,u.y*13.);row=p.w;fold=0.;if(row<13.){float s=u.x,t=max(0.,q.x-39.)/27.,a=s*11.-wind*2.6+u.y*1.3,b=s*17.-wind*3.7+row*2.1;
w.y+=.17*s*sin(a)+.13*t*sin(b);w.x-=.10*s*s;w.z+=flip*(-.16*s*s+.035*s*sin(a*.8+1.)+.05*t*sin(b*.7+row));fold=cos(a)*min(1.,s*2.5)*.8+cos(b)*t*.7;}`,
    "in vec2 q;in float fold;flat in float row;uniform vec3 warm;",
    `const float ages[7]=float[7](${AGES.join()});vec3 c=vec3(.78,.78,.76);if(row<13.){int n=int(row);bool red=n%2==0;float end=red?ages[n/2]:39.;
if(q.x>end-.55*fract(sin(floor(q.y*70.)*91.7)*437.5))discard;c=red?vec3(.62,.07,.11):vec3(.90,.88,.84);
if(q.x<26.4&&row<7.){c=vec3(.09,.11,.27);vec2 g=vec2(q.x/2.2,q.y/.7);
for(int a=0;a<4;a++){vec2 j=floor(g)+vec2(a&1,a>>1);if(mod(j.x+j.y,2.)<.5&&j.x>.5&&j.x<11.5&&j.y>.5&&j.y<9.5){vec2 d=(g-j)*vec2(.0733,.0624);
float l=length(d),e=abs(mod(atan(d.x,-d.y)+.62832,1.25664)-.62832)/.62832,w=.5*(fwidth(q.x)*.033+fwidth(q.y)*.089);c=mix(vec3(.93,.92,.88),c,smoothstep(-w,w,l-mix(.033,.0125,pow(e,.62))));}}}
c*=1.-.22*(1.-smoothstep(.0,.06,min(fract(q.y),1.-fract(q.y))));}
o=vec4(c*(.86+.22*fold)*mix(vec3(1.),warm,.6)*1.1,1.);`,
  ],
  col: ["in vec4 c;out vec3 q;", "q=c.rgb;", "in vec3 q;", "o=vec4(q,1.);"],
  // Raised pieces that come out of the wall as you arrive: the room's name, and the votes on the board.
  grow: [
    "in vec4 c;out vec3 q;out vec3 q3;uniform vec3 g;",
    "q=c.rgb;q3=w0;w.y+=.09*(1.-smoothstep(0.,1.,clamp(g.x*(1.+g.z)-g.z*clamp((w0.x-g.y)/2.4,0.,1.),0.,1.)));",
    `in vec3 q;uniform vec3 warm;${BEAM}`,
    "o=vec4(mix(q,q*1.9/(1.+.9*q)*warm,beam(q3)),1.);",
  ],
};
function program([vin, vmain, fin, fmain, place = "gl_Position=m*vec4(w,1.);"]) {
  const p = gl.createProgram();
  [
    [
      gl.VERTEX_SHADER,
      `#version 300 es\nin vec4 p;uniform mat4 m;uniform float y;uniform float flip;${vin}void main(){vec3 w0=p.xyz*.001+vec3(0.,y,0.);vec3 w=vec3(w0.xy,w0.z*flip);${vmain}${place}}`,
    ],
    [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;${fin}out vec4 o;void main(){${fmain}}`],
  ].forEach(([type, source]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
  });
  ["p", "u", "c"].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const at = {};
  ["m", "y", "flip", "map", "lit", "sky", "soft", "eye", "k", "first", "g", "warm", "pick", "lift", "him", "hu", "hv", "hr", "feet", "lens", "turn", "spill", "tones", "tape", "face", "beat", "fault", "finger", "wind"].forEach((n) => (at[n] = gl.getUniformLocation(p, n)));
  return { p, at };
}

async function texture(name, small) {
  const blob = await (await fetch(`${SITE}media/rooms/${name}.webp${V}`)).blob();
  let image = await createImageBitmap(blob, { imageOrientation: "flipY" });
  if (small && image.width > 1300) {
    const half = { resizeWidth: image.width >> 1, resizeHeight: image.height >> 1, resizeQuality: "medium" };
    image = await createImageBitmap(image, half).catch(() => image);
  }
  const t = upload(image);
  image.close();
  return t;
}
function upload(image) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 5);
  const more = gl.getExtension("EXT_texture_filter_anisotropic");
  if (more) gl.texParameterf(gl.TEXTURE_2D, more.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}

/* The screen in the green room plays the self-portrait from the Technology page. On the wall it is 528 by 624 pixels. */
const screen4 = { w: 528, h: 624, to: null, at: null };
function play(now) {
  const d = face(4) - y;
  if (!screen4.maps || d < 0.5 || d > PITCH + 3 || (mode === "read" && up.x > 0.98 && up.to === 1) || resting(now)) return false;
  // Up close the face moves to its place on the page. From across the room it is still putting itself together,
  // and at the end of the page it waits until you have stepped back.
  const k = near === 4 ? ease(span(up.x, 0, 0.22)) : 0,
    [cx, top, size] = screen4.to || [0.5, 0, 1],
    { w } = screen4,
    here = mode === "read" ? 1 - span(up.x, 0.1, 0.45) : span(walk.x, 3.3, 3.95);
  screen4.at = { cx: mix(0.5, cx, k) * w, top: mix(0.12, top, k) * w, size: mix(1, size, k) * w, here, rain: 0.55 };
  return show.advance(now);
}

async function load() {
  const file = await fetch(`${SITE}media/rooms/rooms.bin${V}`);
  const data = await new Response(file.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const size = new DataView(data).getUint32(0, true),
    list = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))),
    base = 4 + size;
  const sunny = (m) => m.k === "wall" || m.k === "floor" || m.k === "front";
  const names = [...new Set(list.filter((m) => m.t && (!m.v || m.v === (view.tall ? "p" : "l"))).flatMap((m) => (sunny(m) ? [m.t, m.t + "s"] : m.t))), "city", "skyline"];
  const small = Math.min(screen.width, screen.height) < 700;
  const textures = {};
  await Promise.all(names.map(async (n) => (textures[n] = n === "screen" ? null : await texture(n, small))));
  const buffer = (kind, bytes) => {
    const b = gl.createBuffer();
    gl.bindBuffer(kind, b);
    gl.bufferData(kind, bytes, gl.STATIC_DRAW);
  };
  // The view from the last window: the towers of Atlanta, a street away, with more sky above and more street below.
  const city = { k: "tex", r: 5, y: face(5) + 30, t: "city", n: 18, w: 2 };
  city.data = {
    p: new Int16Array([-9400, 0, -10400, 0, 32600, 0, -10400, 0, 32600, 0, 13200, 0, -9400, 0, 13200, 0, 32600, 0, 32000, 0, -9400, 0, 32000, 0, -9400, 0, -32000, 0, 32600, 0, -32000, 0]),
    u: new Uint16Array([0, 200, 65535, 200, 65535, 65400, 0, 65400, 65535, 65400, 0, 65400, 0, 200, 65535, 200]),
    i: new Uint16Array([0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5, 6, 7, 1, 6, 1, 0]),
  };
  // Thirteen strips of cloth, each free of the others past its thirty-ninth year, and a pole.
  const cloth = { k: "flag", r: 5, y: face(5) + T + 1.9, t: "flag", w: 2, data: { p: [], u: [], i: [] } };
  const strip = (row, points) => {
    const { p, u, i } = cloth.data;
    points.forEach(([x, z, a, b], n) => {
      if (n > 1) i.push(...[n - 2, n - 1, n].map((q) => q + p.length / 4 - n));
      p.push(x * 1000, 0, z * 1000, row);
      u.push(a * 65535, b * 65535);
    });
  };
  for (let row = 0; row < 13; row++) strip(row, Array.from({ length: 82 }, (_, n) => [POLE[0] + ((n >> 1) / 40) * 2.33, POLE[1] - 0.08 - ((row + (n & 1)) / 13) * 1.16, (n >> 1) / 40, (row + (n & 1)) / 13]));
  strip(20, [[POLE[0], POLE[1], 0, 0], [POLE[0] - 0.045, POLE[1], 0, 0], [POLE[0], -8, 0, 0], [POLE[0] - 0.045, -8, 0, 0]]);
  cloth.n = cloth.data.i.length;
  cloth.data = { p: new Int16Array(cloth.data.p), u: new Uint16Array(cloth.data.u), i: new Uint16Array(cloth.data.i) };
  meshes = [...list, city, cloth].map((m) => {
    const count = m.data ? 0 : (m.t ? m.u : m.c) - m.p;
    const part = (o, bytes) => new Uint8Array(data, base + o, bytes);
    if (m.t === "screen") m.k = "play";
    m.vao = gl.createVertexArray();
    gl.bindVertexArray(m.vao);
    buffer(gl.ARRAY_BUFFER, m.data ? m.data.p : part(m.p, count));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.SHORT, false, 0, 0);
    if (m.t) {
      buffer(gl.ARRAY_BUFFER, m.data ? m.data.u : part(m.u, count / 2));
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 0, 0);
      m.map = textures[m.t];
      if (sunny(m)) m.lit = textures[m.t + "s"];
    } else {
      buffer(gl.ARRAY_BUFFER, part(m.c, count / 2));
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    }
    buffer(gl.ELEMENT_ARRAY_BUFFER, m.data ? m.data.i : part(m.i, m.n * m.w));
    return m;
  });
  gl.bindVertexArray(null);
  // The city's shadow and the sunlit pictures keep their own texture units.
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, textures.skyline);
  gl.activeTexture(gl.TEXTURE0);
  screen4.maps = await show.textures(gl);
  gl.activeTexture(gl.TEXTURE4);
  gl.bindTexture(gl.TEXTURE_2D, screen4.maps.tones);
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_2D, screen4.maps.tape);
  gl.activeTexture(gl.TEXTURE0);
  // The rooms work without him.
  man = await build(gl, `${SITE}media/rooms/henry.bin${V}`, BEAM).catch((e) => console.info("Henry could not be drawn.", e));
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, man ? man.shadow : meshes.find((q) => q.t === "city").map);
  gl.activeTexture(gl.TEXTURE0);
}

/* Henry, in the lobby. He walks out of the first room to meet you, waves, and as you set off he steps aside and shows you the door. */
// The light that comes off the walls and floor, in the lobby and in the first room.
const LOBBY = [0.86, 0.9, 1],
  BOUNCE = [1, 0.72, 0.36];
// Where he waves, and where he steps to: beside the door, or on a phone, where you see no further than the door, just inside it.
const places = () => (view.tall ? { meet: [0, -0.4], aside: [-0.92, 1.3] } : { meet: [0, -2.2], aside: [-1.62, -1.35] });
const him = { x: -0.45, y: 2.7, heading: 0, gone: 0, speed: 0, pace: 0, wave: 0, show: 0, yaw: 0, nod: 0, tilt: 0, waves: Infinity, met: false, slips: Infinity, until: 0, aside: 0, blink: 0, here: false, state: null };
const round = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** You can see him from the lobby, and until you are through the door. */
const nearby = () => man && up.x < 0.7 && shot.y < places().aside[1] + 1.9;
function follow(now, dt) {
  const easy = (v, to, w) => v + (to - v) * (1 - Math.exp(-dt * w)),
    leave = walk.x > 0.035 || walk.to > 0.035,
    { meet, aside } = places(),
    goal = !leave ? meet : aside[1] < 0 && him.y > -0.5 ? [-0.55, -0.9] : aside; // through the door, not the wall
  if (!him.here) {
    // The first time he comes out of the room. After that he is where you left him, beside the door.
    if (him.met || leave) Object.assign(him, { x: aside[0], y: aside[1], heading: 0, speed: 0 });
    him.here = true;
  }
  const dx = goal[0] - him.x,
    dy = goal[1] - him.y,
    left = Math.hypot(dx, dy),
    // How long until you get to the door. He is out of the way before that.
    time = leave ? Math.max(0.25, (him.y - 1 - shot.y) / Math.max(0.1, walk.v * 9)) : 9,
    most = clamp((left / time) * 1.3, 1.45, 4.2),
    off = left > 0.02 ? round(Math.atan2(dx, -dy) - him.heading) : 0;
  him.speed = easy(him.speed, left > 0.02 ? Math.min(most, left * 3.4 + 0.12) * Math.max(0.15, Math.cos(off)) : 0, 9);
  const stride = Math.min(left, him.speed * dt);
  if (left > 0.002) {
    him.x += (dx / left) * stride;
    him.y += (dy / left) * stride;
    him.gone += stride;
  }
  him.pace = easy(him.pace, clamp(him.speed / 0.9), 9);
  // On his way he looks where he is going. Then he turns to you, his head more than his shoulders.
  const seen = Math.atan2(shot.cx - him.x, him.y - shot.y),
    there = left < 0.22,
    turn = round((there ? seen * 0.7 : Math.atan2(dx, -dy)) - him.heading);
  him.heading = round(him.heading + turn * (1 - Math.exp(-dt * (there ? 5 : 7 + him.speed * 2))));
  if (!leave && left < 0.9 && him.waves === Infinity) him.waves = now + 100;
  if (leave && him.waves < Infinity && now > him.waves + 2600) him.waves = -Infinity;
  him.met ||= left < 0.9;
  const hello = now > him.waves && now < him.waves + 2300;
  him.wave = easy(him.wave, +hello, 6.5);
  him.show = easy(him.show, +(leave && left < 0.5 && him.y - shot.y > 2.2), 5);
  him.yaw = easy(him.yaw, clamp(round(seen - him.heading) + glance[0].to * 4, -0.95, 0.95), 6);
  him.nod = easy(him.nod, glance[1].to * 0.9 + (hello ? 0.05 * Math.sin(now / 190) : 0), 8);
  him.tilt = easy(him.tilt, hello ? 0.07 : 0.015 * Math.sin(now / 1900), 4);
  if (now > him.blink + 130) him.blink = now + 1800 + Math.random() * 3600;
  // Now and then a slice of him slips, for a moment.
  if (now > him.slips) {
    him.until = now + 120 + Math.random() * 150;
    him.slips = now + 3800 + Math.random() * 5200;
    him.aside = (Math.random() < 0.5 ? -1 : 1) * (0.03 + 0.05 * Math.random());
  }
  him.state = { ...him, cast: span(him.y, -1, -0.2), blink: now > him.blink, slip: now < him.until ? 0.16 : 0, tick: Math.floor(now / 75) % 997, time: (now / 1000) % 3600 };
  return left > 0.02 || him.wave > 0.01;
}

function draw() {
  const { w, full: h } = view,
    { f, axis, line, cx, cz, y: at, sin, cos } = shot;
  const a = (2 * f) / w,
    b = (2 * axis) / w - 1,
    c = (2 * f) / h,
    d = 1 - (2 * line) / h,
    e = (FAR + NEAR) / (FAR - NEAR),
    g = (-2 * FAR * NEAR) / (FAR - NEAR);
  const [day, ky, kz] = sun();
  const seenHim = nearby() && him.here,
    cast = seenHim ? man.set(him.state, ky, kz) : null;
  // At yaw 0 straight ahead is +y. The lens shifts but never tilts, so upright lines stay upright.
  const X = [a * cos + b * sin, d * sin, e * sin, sin],
    Y = [b * cos - a * sin, d * cos, e * cos, cos],
    m = new Float32Array([...X, ...Y, 0, c, 0, 0, ...X.map((v, i) => -v * cx - Y[i] * at - (i === 1 ? c * cz : 0) + (i === 2 ? g : 0))]);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(...SKY, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const here = Math.floor(at / PITCH) + 1; // room the camera is in, 0 outside
  const v = view.tall ? "p" : "l";
  const seen = meshes.filter((q) => (q.r ? q.r >= here : here <= 0 || at < T + 0.1) && (!q.v || q.v === v));
  const pass = (kinds, flip, soft) => {
    for (const kind of kinds) {
      const { p, at: u } = programs[kind];
      gl.useProgram(p);
      gl.uniformMatrix4fv(u.m, false, m);
      gl.uniform1f(u.flip, flip);
      if (u.soft) gl.uniform1f(u.soft, soft);
      if (u.eye) gl.uniform3f(u.eye, cx, at, cz);
      if (u.lit) gl.uniform1i(u.lit, 1);
      if (u.sky) {
        gl.uniform1i(u.sky, 2);
        gl.uniform1i(u.him, 3);
        gl.uniform4f(u.hu, ...(cast?.u || [0, 0, 0, 0]));
        gl.uniform4f(u.hv, ...(cast?.v || [0, 0, 0, 0]));
        gl.uniform4f(u.hr, ...(cast?.r || [0, 0, 0, -99]));
        if (u.feet) gl.uniform3f(u.feet, him.x, him.y, cast ? 0.4 : 0);
      }
      if (u.warm) gl.uniform3f(u.warm, 1.03, mix(1, 0.95, day), mix(0.95, 0.8, day));
      if (u.wind) gl.uniform1f(u.wind, (last / 1000) % 3600);
      if (u.pick) {
        gl.uniform4fv(u.pick, picked.flatMap((b) => b.box));
        gl.uniform1fv(u.lift, picked.map((b) => b.x));
      }
      for (const q of seen) {
        if (q.k !== kind || (flip < 0 && !q.r)) continue;
        const far = q.y + PITCH - y - view.inner.off; // how much further than the place you stand to look at it
        gl.uniform1f(u.y, q.y + (flip < 0 && q.t === "city" ? 1 : 0)); // the city in the floor stays behind the city outside
        if (u.k) {
          // The light is still coming round as you walk in.
          gl.uniform2f(u.k, ky + (q.r ? 0.55 * clamp(far / PITCH) : 0), kz);
          gl.uniform1f(u.first, q.r === 1 ? 1 : 0);
          if (q.lit) {
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, q.lit);
            gl.activeTexture(gl.TEXTURE0);
          }
        }
        if (u.g) {
          const seat = q.g === 2;
          if (far > 4.4) continue; // still inside the wall
          // Up close there is only the thing on the wall, so the name beside it goes back in.
          const shown = q.r === near && !seat ? 1 - span(up.x, 0.4, 0.85) : 1;
          gl.uniform3f(u.g, (1 - span(far, seat ? 0.2 : 0.8, seat ? 3.4 : 4.4)) * shown, seat ? -5.4 : -3.6, seat ? 1.2 : 0.6);
        }
        if (u.spill) {
          gl.uniform1i(u.tape, 5);
          gl.uniform2f(u.spill, q.r === 4 ? (0.8 + 0.9 * show.portrait.fault) * span(far, 7, 1) * (1 - span(up.x, 0.55, 1)) : 0, show.portrait.t);
        }
        if (kind === "play") {
          gl.uniform1i(u.tones, 4);
          gl.uniform1i(u.tape, 5);
          show.send(gl, u, screen4.at || { cx: 264, top: 63, size: 528, here: 0 });
        }
        if (q.t === "city") {
          // Only the last window looks out on it.
          const [l, r] = [-1.3, 1.3].map((x) => {
            const [across, , , deep] = [0, 1, 2, 3].map((i) => m[i] * x + m[i + 4] * face(5) + m[i + 12]);
            return clamp(0.5 + across / Math.max(0.01, deep) / 2) * canvas.width;
          });
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(l, 0, Math.ceil(r - l), canvas.height);
        }
        if (q.map) gl.bindTexture(gl.TEXTURE_2D, q.map);
        gl.bindVertexArray(q.vao);
        gl.drawElements(gl.TRIANGLES, q.n, q.w === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
        gl.disable(gl.SCISSOR_TEST);
      }
    }
  };
  const figure = (flip) => {
    if (!seenHim) return;
    const inside = him.y > T / 2,
      t = span(him.y, -0.4, 1);
    man.draw(m, flip, (at) => {
      gl.uniform1i(at.sky, 2);
      gl.uniform1i(at.him, 3);
      gl.uniform4f(at.hr, 0, 0, 0, -99); // no shadow on himself
      gl.uniform1f(at.y, inside ? 0 : -PITCH);
      gl.uniform2f(at.k, ky, kz);
      gl.uniform1f(at.first, +inside);
      gl.uniform1f(at.open, +!inside);
      gl.uniform3f(at.warm, 1, 0.95, 0.86);
      gl.uniform3f(at.tint, ...LOBBY.map((v, n) => mix(v, BOUNCE[n], t)));
      gl.uniform2f(at.power, mix(1.06, 0.98, t), mix(0.5, 0.75, t));
    });
  };
  gl.disable(gl.BLEND);
  pass(["wall", "art", "tex", "flag", "play", "col", "grow"], -1, 2.4); // the rooms again, upside down, for the polished floor
  if (him.y > -0.3) figure(-1);
  gl.enable(gl.BLEND);
  pass(["floor"], 1, 0);
  gl.disable(gl.BLEND);
  pass(["front", "wall", "art", "tex", "flag", "play", "col", "grow"], 1, 0);
  figure(1);
  const { p, at: u } = programs.far;
  gl.useProgram(p);
  gl.uniform4f(u.lens, b, d, w / 2 / f, h / 2 / f);
  gl.uniform4f(u.turn, shot.yaw, ...SKY);
  gl.bindTexture(gl.TEXTURE_2D, meshes.find((q) => q.t === "city").map);
  gl.bindVertexArray(null);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND);
  pass(["fade"], 1, 0);
}

/* The page moves with the thing on the wall it belongs to. The part of it you were reading is what hangs there:
   it is as long as the thing on the wall when you are across the room, and fills the window up close. */
const scrolled = () => Math.max(0, Math.min(scrollY, view.top + $("main .sheet").offsetHeight - innerHeight));
function pin(sheet, skip, opacity) {
  const { edge, top } = view,
    k = shot.k * shot.k;
  sheet.style.opacity = opacity.toFixed(3);
  if (!near) return void (sheet.style.transform = `translateY(${(40 * (1 - up.x)).toFixed(2)}px)`);
  sheet.style.transform = hang(face(near) - DEEP[near], LEFT, TOP[near], WIDE / view.sheet, edge, top - skip, skip);
  const from = Math.max(0, skip - top * k),
    to = skip + mix(view.sheet * (TALL[near] / WIDE), innerHeight - top + 60, k);
  sheet.style.clipPath = `inset(${from.toFixed(1)}px 0 calc(100% - ${to.toFixed(1)}px) 0)`;
}
function sheets() {
  const sheet = $("main .sheet");
  if (arriving) {
    pin(sheet, scrolled(), near === room ? span(up.x, near === 4 ? 0.16 : near ? 0.1 : 0.3, near ? 0.5 : 0.9) : 0);
    if (up.x > 0.9992 && near === room) land();
  } else if (mode === "read" && near) {
    // The end of a page: it goes back to the wall as you do.
    const away = up.x < 1;
    if (away !== sheet.classList.contains("moving")) sheet.classList.toggle("moving", away);
    if (away) pin(sheet, scrolled(), span(up.x, 0.22, 0.62));
    else if (sheet.style.transform) sheet.style.transform = sheet.style.opacity = sheet.style.clipPath = "";
  }
  if (ghost) {
    const seen = near ? span(up.x, 0.25, 0.7) : span(up.x, 0.4, 1);
    pin(ghost.sheet, ghost.scroll, seen);
    if (!seen) {
      ghost.box.remove();
      ghost = null;
    }
  }
}
function land() {
  arriving = false;
  ghost?.box.remove();
  ghost = null;
  up.x = up.to = 1;
  const sheet = $("main .sheet");
  sheet.classList.remove("moving");
  sheet.removeAttribute("style");
  locate();
  watch.disconnect();
  watch.observe(sheet);
}

// A page can grow or shrink while you read it.
const watch = new ResizeObserver(() => {
  if (mode !== "read" || !ready) return;
  locate();
  wake();
});

/* Keep each room's words on its wall. */
function words() {
  const { y: at } = shot,
    away = 1 - span(up.x, 0, 0.25),
    u = walk.x;
  if (mode === "read") return post($(".onward .way"), room, view.tall ? 0 : away * +(near === room));
  stops().forEach((stop, i) => {
    const text = $(".words, .label", stop),
      list = $(".dir", stop),
      off = Math.abs(u - i),
      open = off < 0.24 && !arriving,
      // You read a wall once you are in its room, and lose it as you pass.
      here = (i ? span(at, face(i - 1) + 0.5, face(i - 1) + 2) : 1) * clamp((face(i) - at - 1.7) / 1.6) * away;
    const lay = (el, x, z, m, deep = 0) => {
      const clear = see(x, face(i) - deep, z)[2] > 0.6 ? here : 0;
      if (clear) el.style.transform = hang(face(i) - deep, x, z, 1 / m);
      el.style.opacity = clear;
      el.style.pointerEvents = clear > 0.5 && off < 0.4 ? "" : "none";
    };
    // Words in other rooms go out of sight but stay in the page, for the Tab key and for screen readers.
    if (!i) lay(text, view.tall ? -1.99 : -6, view.tall ? 5.22 : 2.58, view.front.m);
    else if (!view.tall) lay(text, -3.5, 3.1, view.inner.m);
    else {
      const n = (1 - span(off, 0.1, 0.2)) * away;
      text.style.transform = `translateY(${((1 - n) * 24).toFixed(1)}px)`;
      text.style.opacity = n;
      text.style.pointerEvents = n > 0.5 ? "" : "none";
    }
    if (list && !view.tall) lay(list, 1.55, 3.5, view.front.m, 0.05);
    const near = (1 - span(off, 0.05, 0.16)) * away;
    if (list && view.tall) Object.assign(list.style, { opacity: near, pointerEvents: near > 0.5 ? "" : "none" });
    for (const look of stop.querySelectorAll(".look, .picks")) {
      if (open && here > 0.5) Object.assign(look.style, { width: "1000px", height: `${(1000 * TALL[i]) / WIDE}px`, transform: hang(face(i) - DEEP[i], LEFT, TOP[i], WIDE / 1000) });
      look.style.visibility = open && here > 0.5 ? "" : "hidden";
    }
    post($(".way", stop), i, i && view.tall ? 0 : (1 - span(off, 0.04, 0.2)) * away);
  });
}
/** The doorway, with a sign in it. */
function post(way, i, seen) {
  if (seen) {
    const wall = face(i),
      [l, t] = see(-1.25, wall, i === 5 ? 4.2 : 3.5),
      [r] = see(i === 5 ? 2.45 : 1.25, wall, 3.5),
      [, b] = see(0, wall, 0),
      head = i ? (i === 5 ? see(0.2, wall, 1.2) : see(-0.05, face(i) + 1.35, 2.24)) : see(0, -2.2, view.tall ? 2.3 : 2.17);
    Object.assign(way.style, { width: r - l + "px", height: b - t + "px", transform: `translate(${l}px,${t}px)` });
    way.style.setProperty("--x", `${(clamp(head[0], 110, view.w - 130) - l).toFixed(1)}px`);
    way.style.setProperty("--y", `${(head[1] - t).toFixed(1)}px`);
  }
  way.style.opacity = seen;
  way.style.pointerEvents = seen > 0.5 ? "" : "none";
}

/* Say which room you are in. */
function sign() {
  const at = clamp((y + 0.6) / PITCH + 1, 0, 5.4);
  $(".mini circle").style.transform = `translateX(${(clamp(walk.x, 0, 5) * 13).toFixed(2)}px)`;
  const now = Math.floor(at);
  if (now === inside) return;
  inside = now;
  document.body.className = document.body.className.replace(/\br\d\b/, "r" + (mode === "read" ? room : now));
  if (mode === "walk") {
    document.querySelectorAll("#map .rooms a").forEach((a, i) => (i === now ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
    prefetch(document.querySelectorAll("#map .rooms a")[now].href);
    if (!walk.far) remember(now ? "#" + stops()[now].id : " ");
  }
}

function frame(now) {
  raf = 0;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  if (arriving || walk.far) steer(dt);
  const before = walk.x;
  let moving = [...springs, ...picked].map((s) => step(s, dt)).includes(true);
  // However hard you scroll, you walk or run there. The further it is, the faster you go.
  const most = (walk.far ? 0.95 : 1.15) * Math.max(1, Math.abs(walk.to - before) * 1.1) * dt;
  if (Math.abs(walk.x - before) > most) {
    walk.x = before + Math.sign(walk.x - before) * most;
    walk.v = Math.sign(walk.v) * (most / dt);
    moving = true;
  }
  aim();
  const alive = nearby();
  if (alive) moving = follow(now, dt) || moving;
  else him.here = false;
  moving = play(now) || moving;
  draw();
  sheets();
  words();
  sign();
  if (moving || arriving || ghost) wake();
  else if ((alive || flying()) && !resting(now)) {
    // Only he moves, or the flag, so half the frames will do. After a while without you they keep still.
    clearTimeout(wake.timer);
    wake.timer = setTimeout(wake, 24);
  } else last = 0;
}
const flying = () => mode === "walk" && walk.x > 4.2; // near enough to the last window to see the flag move
let touched = 0;
const resting = (now) => mode === "walk" && now - touched > 24000; // nobody has moved for a while
const wake = () => {
  if (!raf && ready && !document.hidden) raf = requestAnimationFrame(frame);
};

/* Walk to another room by yourself: step back from this wall, set off gently, go through the doors, step up to the next one. */
function steer(dt) {
  if (walk.far) {
    if (up.x < 0.3) {
      walk.pace = Math.min(1, walk.pace + dt / 0.5);
      const left = walk.goal - walk.to,
        speed = 0.62 * Math.max(1, Math.abs(walk.goal - walk.x) * 0.95) * ease(walk.pace);
      walk.to += Math.sign(left) * Math.min(Math.abs(left), speed * dt);
      walk.w = 6;
    }
    if (up.x < 0.02) near = room;
    if (Math.abs(walk.goal - walk.x) < 0.012) {
      walk.far = false;
      walk.w = FOLLOW;
      if (mode === "walk") remember(inside ? "#" + stops()[inside].id : " ");
    }
  }
  if (arriving) {
    if (!walk.far || Math.abs(walk.goal - walk.x) < 0.14) {
      near = room;
      up.w = 6.5;
      up.to = 1;
    } else up.to = 0;
  }
}

/* Pages. They are fetched and exchanged in place, so the building never goes away. */
const shelf = new Map();
const clean = (url) => new URL(url, location.href).pathname.replace(/index\.html$/, "");
function prefetch(url) {
  const key = clean(url);
  if (!shelf.has(key))
    shelf.set(
      key,
      fetch(url).then((r) => {
        if (!r.ok) throw Error(r.status);
        return r.text();
      }),
    );
  shelf.get(key).catch(() => shelf.delete(key));
  return shelf.get(key);
}
let running,
  trip = 0,
  here = clean(location.href);
const scripts = {};
function run() {
  running?.abort();
  running = new AbortController();
  const { signal } = running;
  for (const name of $("[data-run]")?.dataset.run.split(" ") || [])
    if (scripts[name]) scripts[name].start(signal); // at once, so the page has its final length before it scrolls
    else import(`./${name}.js${V}`).then((it) => ((scripts[name] = it), signal.aborted || it.start(signal)));
}
const say = Object.assign(document.createElement("p"), { className: "sr" });
say.setAttribute("role", "status");

function remember(hash) {
  if (clean(location.href) !== here) return; // already on the way to another page
  try {
    history.replaceState({ y: scrollY }, "", hash === " " ? location.pathname + location.search : hash);
  } catch {}
}
/** Puts another page in the document. The canvas and the bar stay. */
function exchange(doc, url) {
  document.title = doc.title;
  for (const q of ['meta[name="description"]', 'link[rel="canonical"]', 'meta[name="theme-color"]']) {
    const from = $(q, doc);
    if (from) $(q)?.replaceWith(from);
  }
  document.body.className = doc.body.className;
  root.classList.remove("down");
  $("main").replaceWith($("main", doc));
  $(".bar .back")?.remove();
  if ($(".bar .back", doc)) $(".bar .home").after($(".bar .back", doc));
  $("#map").hidePopover?.();
  $("#map").replaceChildren(...$("#map", doc).childNodes);
  mode = $(".stop") ? "walk" : "read";
  room = +doc.body.dataset.room;
  here = clean(url);
  inside = -1;
  say.textContent = doc.title;
}
/** Goes to an address: a page on a wall, or a place in the walk. */
async function visit(url, { y: scroll = 0, back = false, quick = false, stay = false } = {}) {
  const turn = ++trip,
    to = new URL(url, location.href);
  let doc;
  try {
    doc = new DOMParser().parseFromString(await prefetch(to.pathname + to.search), "text/html");
  } catch {}
  if (turn !== trip) return;
  if (!doc || !$("#walk", doc)) return location.assign(url);
  const from = { mode, room, scroll: mode === "read" ? scrolled() : 0, sheet: $("main .sheet"), arrived: !arriving };
  const next = { mode: $(".stop", doc) ? "walk" : "read", room: +doc.body.dataset.room };
  if (!back) {
    remember();
    try {
      history.pushState({ y: scroll }, "", to.href);
    } catch {}
  }
  const settleScroll = () => {
    const target = to.hash.length > 1 && document.getElementById(decodeURIComponent(to.hash.slice(1)));
    if (mode === "walk") {
      const i = Math.max(0, stops().indexOf(target));
      scrollTo({ top: scroll || top(i), behavior: "instant" });
    } else if (target && !scroll) target.scrollIntoView({ behavior: "instant" });
    else {
      // Never come back to the very end of a page, where it hands over to the walk.
      const most = $(".onward").offsetTop - innerHeight;
      scrollTo({ top: Math.min(scroll, Math.max(0, most)), behavior: "instant" });
    }
  };
  // The keyboard and screen readers go on from where you now are.
  const focus = () => {
    const at = mode === "walk" ? stops().findLast((s) => s.offsetTop <= scrollY + 2) || $("main") : $("main");
    at.tabIndex = -1;
    at.focus({ preventScroll: true });
  };
  // From one page to another on the same wall, only the page changes.
  if (from.mode === "read" && next.mode === "read" && from.room === next.room && from.arrived) {
    const change = () => {
      exchange(doc, to);
      run();
      settleScroll();
      up.to = up.x = 1;
      locate();
      wake();
      focus();
    };
    if (quick || !document.startViewTransition) change();
    else document.startViewTransition(change);
    return;
  }
  ghost?.box.remove();
  ghost = null;
  if (from.mode === "read" && !quick && !stay && up.x > 0.5) {
    const box = Object.assign(document.createElement("div"), { className: "ghost r" + from.room, inert: true });
    box.setAttribute("aria-hidden", "true");
    from.sheet.classList.add("moving");
    Object.assign(from.sheet.style, { position: "relative", top: 0, marginTop: view.top - from.scroll + "px" });
    box.append(from.sheet);
    ghost = { box, sheet: from.sheet, scroll: from.scroll };
  }
  exchange(doc, to);
  if (ghost) document.body.insertBefore(ghost.box, $("main"));
  run();
  settleScroll();
  up.w = 8;
  if (mode === "read") {
    arriving = true;
    locate();
    walk.goal = room;
    $("main .sheet").classList.add("moving");
    up.to = from.mode === "read" ? 0 : up.x;
  } else {
    arriving = false;
    up.to = 0;
    locate();
    walk.goal = walk.to;
  }
  walk.far = Math.abs(walk.goal - walk.x) > 0.3;
  if (walk.far) {
    walk.to = walk.x;
    walk.pace = 0;
  } else {
    walk.to = walk.goal;
    walk.w = FOLLOW;
    if (from.mode === "walk" || !from.room) near = room;
  }
  if (quick) {
    walk.far = false;
    walk.w = FOLLOW;
    walk.to = walk.goal;
    near = room;
    up.to = mode === "read" ? 1 : 0;
    settle();
  }
  if (near === 4 || room === 4) frameFace();
  wake();
  sign();
  focus();
}
/** Where on the page the portrait sits, so the one on the wall can move there. */
function frameFace() {
  const plate = $(".stage .plate");
  if (!plate) return (screen4.to = null);
  const w = plate.offsetWidth || plate.offsetHeight;
  screen4.to = [(plate.offsetLeft - (getComputedStyle(plate).translate === "none" ? 0 : w / 2) + w / 2) / view.sheet, plate.offsetTop / view.sheet, w / view.sheet];
}
/** The end of a page hands over to the walk, in the same room and the same view. */
function onward() {
  if (onward.busy) return;
  onward.busy = true;
  visit($("#map .rooms a").href + "#" + ["front", "current-work", "research", "journalism", "technology", "about"][room], { stay: true }).finally(() => (onward.busy = false));
}

function listen() {
  for (const kind of ["pointermove", "pointerdown", "wheel", "keydown", "touchstart"]) addEventListener(kind, () => ((touched = performance.now()), wake()), { passive: true });
  addEventListener("click", (e) => {
    const link = e.target.closest?.("a[href]");
    if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target || link.hasAttribute("download")) return;
    const url = new URL(link.href);
    const key = clean(url);
    if (url.origin !== location.origin && url.protocol !== "file:") return;
    if (!key.endsWith("/")) return;
    const quick = e.detail === 0; // from the keyboard there is no walk to watch
    if (key === here) {
      const i = stops().findIndex((s) => "#" + s.id === url.hash);
      if (mode === "walk" && (i >= 0 || !url.hash)) {
        e.preventDefault();
        $("#map").hidePopover?.();
        stroll(Math.max(0, i), quick);
      }
      return;
    }
    e.preventDefault();
    visit(url.href, { quick });
  });
  addEventListener("popstate", (e) => {
    const url = location.href;
    if (clean(url) !== here) visit(url, { y: e.state?.y || 0, back: true });
    else {
      trip++; // back where you are, so a page still on its way is no longer wanted
      if (mode === "walk" && e.state?.y != null) scrollTo({ top: e.state.y, behavior: "instant" });
    }
  });
  addEventListener("keydown", (e) => {
    // In the walk, the keys that turn a page take you to the next room.
    const turn = { ArrowDown: 1, PageDown: 1, " ": e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (turn && ready && mode === "walk" && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey && !$(":popover-open") && !e.target.closest("button, input, textarea, select")) {
      const now = walk.far ? walk.goal : walk.to,
        next = turn > 0 ? Math.floor(now + 1.02) : Math.ceil(now - 1.02);
      if (next >= 0 && next <= 5 && !(turn < 0 && scrollY > top(5) + 4)) {
        e.preventDefault();
        stroll(next);
      }
    }
    if (e.key === "Escape" && mode === "read" && !e.defaultPrevented && !$("dialog[open], :popover-open") && !e.target.closest("input, textarea, select")) $(".bar .back")?.click();
  });
  addEventListener(
    "scroll",
    () => {
      if (!ready) return root.classList.toggle("down", scrollY > 24);
      touched = performance.now();
      // Your own scrolling takes over from a walk that is under way.
      if (mode === "walk" && Math.abs(scrollY - walk.set) > 2) {
        walk.far = false;
        walk.w = FOLLOW;
        walk.set = NaN;
      }
      if (!walk.far) locate();
      wake();
      clearTimeout(remember.timer);
      remember.timer = setTimeout(remember, 200);
    },
    { passive: true },
  );
  let width = innerWidth,
    height = innerHeight;
  addEventListener("resize", () => {
    // Ignore the address bar sliding away on phones.
    if (innerWidth === width && Math.abs(innerHeight - height) < (view.tall ? 140 : 1)) return;
    if (innerHeight < 520 || portrait.matches !== view.tall) return location.reload();
    width = innerWidth;
    height = innerHeight;
    measure();
    if (arriving) {
      walk.far = false;
      walk.w = FOLLOW;
      walk.x = walk.to = walk.goal;
      near = room;
      land();
    }
    locate();
    wake();
  });
  if (matchMedia("(hover: hover)").matches) {
    addEventListener("pointermove", (e) => {
      if (mode !== "walk") return;
      glance[0].to = (e.clientX / innerWidth - 0.5) * 0.09;
      glance[1].to = -(e.clientY / innerHeight - 0.5) * 0.16;
      wake();
    });
    // Point at a doorway or at the wall and you lean toward it.
    addEventListener("pointerover", (e) => {
      const to = mode === "walk" && e.pointerType === "mouse" && e.target.closest?.(".way, .look, .picks a, .label .go") ? 0.42 : 0;
      if (to !== lean.to) {
        lean.to = to;
        wake();
      }
      // Books come off their shelf.
      const book = mode === "walk" && e.target.closest?.(".picks a[data-at]");
      if (book && picked[0].el !== book) {
        const [x, top, w, h] = book.dataset.at.split(" ").map((v) => v * WIDE);
        picked.unshift(Object.assign(picked.pop(), { el: book, x: 0, v: 0, box: [LEFT + x - 0.05, LEFT + x + w + 0.05, TOP[2] - top - h - 0.05, TOP[2] - top + 0.05] }));
      }
      picked.forEach((b) => (b.to = +(b.el === book)));
      wake();
    });
  }
  // Tabbing to a link in another room takes you there, and tabbing past the end of a page steps back into the room.
  addEventListener("focusin", (e) => {
    if (mode === "read") return void (e.target.closest(".onward") && scrollTo({ top: $(".onward").offsetTop - view.h * 0.15, behavior: "instant" }));
    const i = stops().indexOf(e.target.closest(".stop"));
    if (i >= 0 && e.target.matches("a:focus-visible") && Math.abs(i - walk.to) > 0.1) stroll(i, true);
  });
  document.addEventListener("visibilitychange", wake);
  still.addEventListener("change", () => location.reload());
  canvas.addEventListener("webglcontextlost", () => location.reload());
}
/** Takes you to a room. The page is there at once, and you walk after it. */
function stroll(i, quick) {
  const before = walk.to;
  scrollTo({ top: top(i), behavior: "instant" });
  walk.set = scrollY;
  locate();
  if (quick) settle();
  else {
    if (!walk.far) walk.pace = 0;
    walk.goal = walk.to;
    walk.to = walk.far ? before : walk.x;
    walk.far = true;
  }
  touched = performance.now();
  wake();
}

function start() {
  // The rooms are longer to walk through than to look at, so keep the reader's place when they grow.
  const list = stops();
  let open = list.findIndex((s) => "#" + s.id === location.hash);
  if (scrollY > 40) open = list.findLastIndex((s) => s.offsetTop <= scrollY + innerHeight / 2);
  root.classList.add("live");
  measure();
  history.scrollRestoration = "manual";
  if (mode === "walk") {
    if (history.state?.y) scrollTo({ top: history.state.y, behavior: "instant" });
    else if (open > 0) scrollTo({ top: top(open), behavior: "instant" });
  } else {
    walk.to = room;
    up.to = 1;
    if (history.state?.y) scrollTo({ top: Math.min(history.state.y, $(".onward").offsetTop - innerHeight), behavior: "instant" });
  }
  near = room;
  document.body.append(say);
  ready = true;
  locate();
  settle();
  listen();
  touched = performance.now();
  him.slips = touched + 7000;
  frame(performance.now());
  canvas.classList.add("on");
  requestAnimationFrame(wake); // drawn once more now that it shows
  // The walk and the next page are ready before you ask.
  const links = mode === "read" ? [$("#map .rooms a").href] : [];
  setTimeout(() => links.forEach(prefetch), 600);
}

async function begin() {
  if (!canvas || still.matches || innerHeight < 520 || navigator.connection?.saveData) return;
  gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) return;
  try {
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    programs = Object.fromEntries(Object.entries(SHADERS).map(([k, s]) => [k, program(s)]));
    measure();
    await load();
  } catch (error) {
    console.warn("The rooms could not be drawn, so the site shows still pictures.", error);
    return;
  }
  start();
}
run();
if (document.readyState === "complete") begin();
else addEventListener("load", begin, { once: true });
