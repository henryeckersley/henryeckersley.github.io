/*
 * Henry, 5 ft 11, in the lobby. He is one smooth skin over fifteen bones, painted in the self-portrait's own few tones.
 * The front of his head is the portrait itself, wrapped over his face. The rest of his hair is painted to match it.
 * He walks out to meet you, waves, and shows you in. Now and then a slice of him slips sideways.
 * media/rooms/henry.bin has the skin and then the five small pictures of his head. Everything is in metres, and he faces -y at heading 0.
 */
const SIZE = 0.0041, // a pixel of the portrait
  CHIN = [64, 77, 1.536]; // the column and row of his chin, and its height
const J = { hips: [0, 0, 0.95], chest: [0, 0.005, 1.1], neck: [0, 0.012, 1.5], arm: [0.151, 0.012, 1.4], fore: [0.157, 0.022, 1.13], hand: [0.158, 0, 0.892], thigh: [0.088, 0, 0.925], shin: [0.094, -0.006, 0.505], foot: [0.097, 0.014, 0.088] };
// The skin was made with the arms this far out from his sides, so they start by coming down.
const OUT = 1;
const colours = (list) => new Float32Array(list.split(" ").flatMap((h) => [0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2)));
// The portrait's six tones, then three each for coat, shirt, trousers, shoes, soles and skin.
const FACE = colours("2b1b21 6b3a2f a55f49 d9936f f7c893 ffe6bd");
const CLOTH = colours("0e0f13 1b1e24 2f333c c2bfb9 eae9e5 faf9f7 2a3f5e 47668f 6886ad c3c0ba ecebe7 ffffff 9a958b d6d2c8 f3f0e9 c98662 efb98c f8cb9b");

const COLLAR = colours("121419 22262d 383d47");
const TONES = new Float32Array([...CLOTH, ...FACE, ...COLLAR]);

/* 4 x 4 matrices, column by column */
const mul = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++) o[c + r] = a[r] * b[c] + a[r + 4] * b[c + 1] + a[r + 8] * b[c + 2] + a[r + 12] * b[c + 3];
  return o;
};
const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const X = (t, c = Math.cos(t), s = Math.sin(t)) => new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]),
  Y = (t, c = Math.cos(t), s = Math.sin(t)) => new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]),
  Z = (t, c = Math.cos(t), s = Math.sin(t)) => new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/** A bone turned about its joint, carried by the one before it. */
const bend = (parent, [x, y, z], ...turns) => [move(x, y, z), ...turns, move(-x, -y, -z)].reduce(mul, parent);
const mix = (a, b, t) => a + (b - a) * t;

// One stride of a person walking, from one heel strike to the next: thigh, knee and ankle, in degrees.
const STRIDE = 1.24, // metres
  GAIT = [
    [0, 0.12, 0.3, 0.48, 0.6, 0.72, 0.86],
    [22, 17, 2, -17, -11, 10, 23],
    [5, 17, 8, 11, 40, 60, 26],
    [0, -1, 6, 9, -16, -4, 1],
  ];
function limb(row, phase) {
  const at = GAIT[0],
    v = GAIT[row],
    n = at.length,
    p = phase - Math.floor(phase);
  let i = n - 1;
  while (at[i] > p) i--;
  const get = (k) => [at[(k + n) % n] + Math.floor(k / n), v[(k + n) % n]],
    [[t0, a], [t1, b], [t2, c], [t3, d]] = [get(i - 1), get(i), get(i + 1), get(i + 2)],
    h = t2 - t1,
    s = (p - t1) / h,
    m = ((c - a) / (t2 - t0)) * h,
    q = ((d - b) / (t3 - t1)) * h;
  return ((2 * s ** 3 - 3 * s * s + 1) * b + (s ** 3 - 2 * s * s + s) * m + (3 * s * s - 2 * s ** 3) * c + (s ** 3 - s * s) * q) * (Math.PI / 180);
}

/** Every bone's place. gone is how far he has walked in metres. pace, wave and show go from 0 to 1. */
function pose({ x, y, heading, gone, pace, wave, show, yaw, nod, tilt, time }) {
  const phase = gone / STRIDE,
    beat = phase * Math.PI * 2,
    calm = 1 - pace,
    sway = Math.sin(time * 0.7) * calm,
    breath = Math.sin(time * 1.6);
  const build = (lift) => {
    const root = mul(move(x, y, lift), Z(heading)),
      hips = bend(root, J.hips, Z(-pace * 0.09 * Math.cos(beat)), Y(0.022 * calm + 0.014 * sway + 0.035 * pace * Math.sin(beat)));
    const legs = [-1, 1].map((side) => {
      const p = phase + (side > 0 ? 0.5 : 0),
        at = ([a, b, c]) => [a * side, b, c],
        [hip, knee, ankle] = [1, 2, 3].map((r) => limb(r, p) * pace),
        thigh = bend(root, at(J.thigh), Y(-0.03 * side * calm), X(-hip - (side < 0 ? 0.13 : 0.01) * calm)),
        shin = bend(thigh, at(J.shin), X(knee + (side < 0 ? 0.2 : 0.02) * calm)),
        foot = bend(shin, at(J.foot), X(-ankle - (side < 0 ? 0.07 : 0.01) * calm), Z(0.16 * side * calm));
      const low = Math.min(...[0.1, -0.12, -0.19].map((v, n) => foot[2] * 0.097 * side + foot[6] * v + foot[10] * (n > 1 ? 0.012 : 0) + foot[14]));
      return { thigh, shin, foot, low };
    });
    return { root, hips, legs };
  };
  const low = Math.min(...build(0).legs.map((l) => l.low)),
    { hips, legs } = build(-low),
    turn = pace * 0.11 * Math.cos(beat),
    chest = bend(hips, J.chest, Z(turn + yaw * 0.16), Y(-0.034 * calm - 0.024 * sway - 0.03 * pace * Math.sin(beat) + 0.03 * wave), X(0.03 * pace + 0.007 * breath + 0.02 * show)),
    neck = bend(chest, J.neck, Z(yaw * 0.84 - turn * 0.6), X(-0.03 * pace + nod), Y(tilt + 0.02 * sway));
  // The arm nearer the door shows you in. The other one waves.
  const arms = [-1, 1].map((side) => {
    const at = ([a, b, c]) => [a * side, b, c],
      w = side < 0 ? wave : 0,
      s = side > 0 ? show : 0,
      free = 1 - Math.max(w, s),
      swing = ((side > 0 ? -0.05 : 0.05) * calm - Math.cos(beat + (side > 0 ? Math.PI : 0)) * 0.42 * pace) * free,
      out = 0.1 * free + 1.02 * w + 0.42 * s,
      up = -0.04 * free + (1.86 + 0.24 * Math.sin(time * 9.4)) * w + 0.92 * s,
      flex = (0.24 + (side > 0 ? 0.16 : 0.04) * calm + pace * (0.26 + 0.18 * Math.max(0, swing / 0.42))) * free + 0.12 * w + 0.3 * s,
      twist = side * (0.12 * free + 1.5 * w + 2.3 * s);
    // These three hang straight down, and only then does the shoulder take up the way they were made.
    const arm = bend(chest, at(J.arm), Y(-side * out), X(-swing - 0.32 * w - 0.38 * s)),
      fore = bend(arm, at(J.fore), Y(-side * up), X(-flex), Z(twist * 0.45)),
      hand = bend(fore, at(J.hand), Z(twist * 0.55), Y(-side * (0.1 * Math.sin(time * 9.4 - 0.7) * w)), X(0.1 * free)),
      down = bend(move(0, 0, 0), at(J.arm), Y(side * OUT));
    return { arm: mul(arm, down), fore: mul(fore, down), hand: mul(hand, down) };
  });
  return [hips, chest, neck, ...["arm", "fore", "hand"].flatMap((n) => arms.map((a) => a[n])), ...["thigh", "shin", "foot"].flatMap((n) => legs.map((l) => l[n]))];
}

const SHARED = `uniform mat4 m;uniform mat4 bone[15];uniform float flip;uniform vec2 side;out vec3 q3;out vec3 n;out float high;
void put(vec3 w){high=w.z;w.xy+=side;q3=w;gl_Position=m*vec4(w.xy,w.z*flip,1.);}`;
const BODY = `#version 300 es
in vec3 p;in vec4 d;in vec4 b;out float shut;out vec3 rest;out vec3 was;flat out int cloth;${SHARED}
void main(){mat4 t=bone[int(b.y)]*(1.-b.w/255.)+bone[int(b.z)]*(b.w/255.);vec3 w=(t*vec4(p*1e-4,1.)).xyz;
n=mat3(t)*d.xyz;shut=d.w;cloth=int(b.x);rest=p*1e-4;was=d.xyz;put(w);}`;
const LIGHT = `uniform vec3 tint;uniform vec3 warm;uniform vec2 power;uniform float open;uniform vec3 slip;in vec3 n;in float high;out vec4 o;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// A slip: slices of him jump sideways for a few frames. slip.z says which slices are being drawn.
void slice(){if(step(1.-slip.x,hash(vec2(floor(high/.045),slip.y)))!=slip.z)discard;}
vec3 lit(vec3 c,vec3 u,float shut){vec3 l=normalize(vec3(1.,-k.x,k.y));float sun=max(0.,dot(u,l))*(open>.5?1.:beam(q3));
vec3 v=c*(mix(tint,vec3(1.),.6+.4*u.z)*power.x*(.72+.28*max(0.,-u.y))*shut+sun*power.y*warm*mix(.6,1.,shut));
v=v*(1.+v*.2)/(1.+v*.5);return pow(v,vec3(1./2.2));}`;
const SKIN = (beam) => `#version 300 es
precision highp float;${beam}${LIGHT}in float shut;in vec3 rest;in vec3 was;flat in int cloth;uniform vec3 real[27];uniform sampler2D face;uniform float blink;
float line(float x,float w){float e=fwidth(x)+1e-5;return 1.-smoothstep(w-e,w+e,abs(x));}
float dot2(vec2 p,float r){float d=length(p),e=fwidth(d);return 1.-smoothstep(r-e,r+e,d);}
// One pixel of the pictures of his head: 0 the front, 1 and 2 the sides, 3 the back, 4 from above.
int tone(int k,vec2 c){ivec2 i=clamp(ivec2(floor(c+.5)),ivec2(0),ivec2(95));return int(texelFetch(face,ivec2(i.x+96*k,i.y),0).r*255.+.5);}
void main(){slice();vec3 u=normalize(n),a=normalize(was);
float c=rest.x/${SIZE}+48.,f=(-.012-rest.y)/${SIZE}+48.,r=${CHIN[1]}.-(rest.z-${CHIN[2]})/${SIZE}; // where this is in those pictures
if(cloth==7){int t;if(r>34.5&&f>58.&&((tone(0,vec2(c,r))&7)>2||abs(c-46.6)<14.))discard; // his fringe ends where the picture's does
if(-a.y>.60){t=tone(0,vec2(c,r))&7;if(r>38.)t=min(t,1);}else t=abs(a.x)>max(a.y,a.z)?tone(a.x<0.?1:2,vec2(f,r)):a.y>a.z?tone(3,vec2(c,r)):tone(4,vec2(c,f));
o=vec4(lit(real[18+min(t,2)],u,mix(.55,1.,shut)),1.);return;}
// The picture has six flat tones and clean edges between them, so his clothes do too. His skin is softer.
bool skin=cloth==5||cloth==6;float v=(.34+.3*(.5+.5*u.z)+.62*max(0.,dot(u,normalize(vec3(.5,-.72,.48)))))*mix(.45,1.,shut),e=fwidth(v);
float neck=rest.z-1.434-5.*rest.x*rest.x;bool bare=cloth==1&&neck>0.;skin=skin||bare;int i=(cloth==8?8:bare?5:min(cloth,5))*3;e+=skin?.16:cloth<3||cloth==8?.13:.02;vec3 g=mix(mix(real[i],real[i+1],smoothstep(.56-e,.56+e,v)),real[i+2],smoothstep(.97-e,.97+e,v));
if(cloth==6){ // The portrait's light and the room's light are mixed before they are cut into three tones, so the face has no edge.
float w=smoothstep(.15,.75,-a.y)*(1.-smoothstep(13.,17.5,abs(c-46.6)))*(1.-smoothstep(69.,76.,r));int t=tone(0,vec2(c,r)),eye=t>>3;t=eye>0&&blink>.5?(eye==1?3:1):t&7;
bool drawn=t<3&&w>.45&&r>36.5&&abs(c-46.6)<15.5;if(t<3||t==5&&abs(c-46.6)>7.)t=4; // the streaks of light on his cheeks stay flat
float y=mix(v,t==3?.40:t==5?1.12:.76,r>36.5?w*(t==3?1.-.85*smoothstep(5.,17.,abs(c-46.6)):1.):0.);e=mix(.16,.03,w)+fwidth(v);
g=drawn?real[18+int(eye>0&&blink>.5?1:tone(0,vec2(c,r))&7)]:mix(mix(real[15],real[16],smoothstep(.56-e,.56+e,y)),real[17],smoothstep(.97-e,.97+e,y));}
float x=abs(rest.x),z=rest.z;vec2 q=vec2(x-${J.arm[0]},z-${J.arm[2]});float along=q.x*${Math.sin(OUT).toFixed(5)}-q.y*${Math.cos(OUT).toFixed(5)}; // how far down the arm, from the shoulder
if(cloth==0){ // the jacket: a zip, a welt pocket on each side, and seams along the hem, cuffs and shoulders
float edge=z<1.05?mix(.080,.072,(z-.84)/.21):z<1.3?mix(.072,.061,(z-1.05)/.25):mix(.061,.046,(z-1.3)/.12),front=step(rest.y,-.02),arm=smoothstep(.30,.31,along),s=(1.-arm)*line(z-.972,.0010);
s=max(s,arm*line(along-.482,.0011));s=max(s,(1.-front)*(1.-arm)*line(z-1.375,.0010));front*=(1.-arm)*step(z,1.44);s=max(s,front*line(x-edge-.020,.0009));
vec2 p=mat2(.94,-.34,.34,.94)*vec2(x-.117,z-1.030);p=abs(p)-vec2(.0055,.046);float k=max(p.x,p.y);s=max(s,front*line(k,.0010));g=mix(g,real[0]*.45,front*step(k,-.003));g=mix(g,real[2]*1.25,s*.6);
g=mix(g,vec3(.52,.53,.55)*mix(.55,1.,step(.5,fract(z/.0085))),front*line(x-edge-.0045,.0026));}
if(cloth==1&&!bare)g=mix(g,g*.80,max(line(neck+.015,.0011),line(z-.915,.0010)));
if(cloth==2){ // the jeans: worn paler down the front of the thigh and at the knee, with a seam down each side
vec2 t=vec2(x-.088,z-.60)/vec2(.036,.17),m=vec2(x-.092,z-.40)/vec2(.030,.14);g*=1.+step(rest.y,.02)*(.30*exp(-dot(t,t))+.14*exp(-dot(m,m)));
g=mix(g,g*.60,step(.10,x)*line(rest.y-.010,.0011));g=mix(g,g*1.25,step(.10,x)*line(rest.y-.0145,.0007));g=mix(g,g*.68,line(z+.10*min(rest.y,0.)-.041,.0010));}
if(cloth==3){float w=rest.y+.030+(z-.05)*.5;g=mix(g,real[i]*.8,step(.05,z)*step(abs(x-.097),.026)*max(line(w,.0016),max(line(w-.017,.0016),line(w+.017,.0016))));g=mix(g,real[v>.7?2:1],step(.052,rest.y)*step(.045,z));}
o=vec4(lit(g,u,mix(skin?.8:.7,1.,shut)),1.);}`;
const SHADE = `#version 300 es
precision mediump float;uniform float depth;out vec4 o;void main(){o=vec4(depth);}`;

function program(gl, vertex, fragment) {
  const p = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  ["p", "d", "b"].forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i);
    at[name.replace("[0]", "")] = gl.getUniformLocation(p, name);
  }
  return { p, at };
}

const UNIT = 7, // the texture slot his face uses
  PICTURE = 512,
  SPAN = 2.6; // the shadow picture covers this many metres
export async function build(gl, url, beam) {
  const file = await fetch(url),
    data = await new Response(file.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),
    [points, corners, wide, tall] = new Uint32Array(data, 0, 4);
  let from = 16;
  /** Reads numbers that were stored one kind after another, and lays them out one point after another. */
  const take = (Kind, kinds, count) => {
    const all = new Kind(data.slice(from, (from += kinds * count * Kind.BYTES_PER_ELEMENT))),
      out = new Kind(all.length);
    for (let i = 0; i < count; i++) for (let k = 0; k < kinds; k++) out[i * kinds + k] = all[k * count + i];
    return out;
  };
  const array = (at, size, kind, bytes, norm = false) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, kind, norm, 0, 0);
  };
  const body = gl.createVertexArray();
  gl.bindVertexArray(body);
  array(0, 3, gl.SHORT, take(Int16Array, 3, points));
  const facing = take(Int8Array, 3, points),
    shut = take(Uint8Array, 1, points),
    d = new Int8Array(points * 4);
  for (let i = 0; i < points; i++) d.set([facing[i * 3], facing[i * 3 + 1], facing[i * 3 + 2], shut[i] >> 1], i * 4);
  array(1, 4, gl.BYTE, d, true);
  array(2, 4, gl.UNSIGNED_BYTE, take(Uint8Array, 4, points));
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data.slice(from, (from += corners * 2))), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  const face = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, face);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, wide, tall);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, wide, tall, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(data, from, wide * tall));
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const show = program(gl, BODY, SKIN(beam)),
    shade = program(gl, BODY, SHADE);
  // His shadow, seen from the sun.
  const shadow = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadow);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, PICTURE, PICTURE);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shadow, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const bones = new Float32Array(240);
  let state;
  const paint = ({ p, at }, m, flip, light) => {
    gl.useProgram(p);
    gl.uniformMatrix4fv(at.m, false, m);
    gl.uniformMatrix4fv(at.bone, false, bones);
    gl.uniform1f(at.flip, flip);
    if (light) {
      gl.uniform3fv(at.real, TONES);
      gl.uniform1f(at.blink, state.blink ? 1 : 0);
      gl.uniform1i(at.face, UNIT);
      gl.activeTexture(gl.TEXTURE0 + UNIT);
      gl.bindTexture(gl.TEXTURE_2D, face);
      gl.activeTexture(gl.TEXTURE0);
      light(at);
    } else gl.uniform1f(at.depth, state.cast);
    gl.bindVertexArray(body);
    for (let jump = 0; jump < (light && state.slip ? 2 : 1); jump++) {
      gl.uniform3f(at.slip, state.slip, state.tick, jump);
      gl.uniform2f(at.side, jump * state.aside * Math.cos(state.heading), jump * state.aside * Math.sin(state.heading));
      gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0);
    }
  };
  return {
    shadow,
    /** Sets him up for this frame and draws his shadow picture for a sun along (-1, ky, -kz). Returns how to look it up. */
    set(next, ky, kz) {
      state = next;
      pose(next).forEach((bone, i) => bones.set(bone, i * 16));
      const n = Math.hypot(1, ky, kz),
        r = [-1 / n, ky / n, -kz / n],
        flat = Math.hypot(r[0], r[1]),
        u = [-r[1] / flat, r[0] / flat, 0],
        v = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]],
        c = [next.x, next.y, 1],
        dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
        z = 2 / SPAN;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, PICTURE, PICTURE);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      paint(shade, new Float32Array([u[0] * z, v[0] * z, 0, 0, u[1] * z, v[1] * z, 0, 0, u[2] * z, v[2] * z, 0, 0, -dot(u, c) * z, -dot(v, c) * z, 0, 1]), 1);
      gl.enable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { u: [...u.map((a) => a / SPAN), 0.5 - dot(u, c) / SPAN], v: [...v.map((a) => a / SPAN), 0.5 - dot(v, c) / SPAN], r: [...r, -dot(r, c)] };
    },
    draw(m, flip, light) {
      paint(show, m, flip, light);
    },
  };
}
