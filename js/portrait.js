/*
 * The Technology screen. The self-portrait is 126 pixels wide, and here it is made of the numbers behind it:
 * they tick over, settle into the four greens of a Game Boy, and come up in color, tile by tile, by themselves.
 * Sometimes it faults for a moment, and the fault gets into the page: a heading, a score or a picture turns into numbers and back.
 * js/rooms.js draws the same screen on the wall of the room, so it carries on as you walk up to it.
 */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const DIGITS = "0123456789";
const state = { t: 40, pixels: 0, color: 0, slip: 0, seed: 1, last: 0, playing: !calm.matches, x: 0, y: 0, near: 0, toNear: 0, step: 0, until: 0, fault: 0, next: 0, shuffle: 0 };
export const portrait = state;

/* The picture as a drawing function. px is measured from the top left of the screen, and face is where he is: center, top, size, and how much of him has arrived. */
export const SCREEN = `
uniform sampler2D tones;uniform sampler2D tape;uniform vec4 face;uniform vec4 beat;uniform vec4 fault;uniform vec4 finger;
const vec3 LCD[6]=vec3[6](vec3(.102,.157,.122),vec3(.208,.298,.18),vec3(.412,.498,.271),vec3(.588,.655,.373),vec3(.749,.839,.498),vec3(.882,.925,.624));
const vec3 HUE[6]=vec3[6](vec3(.169,.106,.129),vec3(.42,.227,.184),vec3(.647,.373,.286),vec3(.851,.576,.435),vec3(.969,.784,.576),vec3(1.,.902,.741));
const vec3 GLASS=vec3(.027,.078,.063);
float rnd(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// One digit on a wheel of ten. It holds, then rolls over to the next.
float digit(vec2 cell,vec2 in_,float t){float n=rnd(cell),r=t*(.35+3.2*n*n*n)+n*10.,p=floor(r)+smoothstep(.72,1.,fract(r));
return texture(tape,vec2(in_.x,(p+in_.y)/10.)).r;}
// Runs of numbers down a column, each at its own pace, with gaps.
float run(vec2 cell,float t){float n=rnd(vec2(cell.x,3.)),m=rnd(vec2(cell.x,8.)),l=16.+26.*m,v=cell.y/l-t*(.05+.11*n)-n*9.,k=floor(v),f=fract(v);
return step(.42,rnd(vec2(cell.x,k)))*(pow(f,5.)*.8+step(.965,f)*.9)*step(.16,rnd(cell+k));}
vec3 screen(vec2 px){
float t=beat.x,u=face.z/126.;vec2 g=(px-vec2(face.x-face.z*.5,face.y))/u;
if(fault.x>0.){float row=floor(g.y/(3.+floor(6.*rnd(vec2(fault.y,1.)))));
if(rnd(vec2(row,fault.y))<fault.x*.3)g.x+=floor((rnd(vec2(row,fault.y+1.))-.5)*34.);
vec2 q=floor(g/8.);if(rnd(q+fault.y)<fault.x*.1)g+=8.*floor((vec2(rnd(q+fault.y+2.),rnd(q+fault.y+5.))-.5)*9.);}
vec2 tile=floor(g/8.),cell=floor(g/vec2(2.,3.)),in_=fract(g/vec2(2.,3.));
bool in_face=g.x>=0.&&g.x<126.&&g.y>=0.&&g.y<126.;
int tone=in_face?int(texelFetch(tones,ivec2(g),0).r*255.+.5):0;
float a=rnd(tile),b=rnd(tile+40.),c=rnd(cell+7.);
// He arrives in pieces, and his coat comes apart into numbers at the foot of the screen.
if(a*.75+.25*tile.y/16.>=face.w*1.02||c<smoothstep(92.,121.,g.y)*1.05)tone=0;
float glyph=digit(cell,in_,t),fw=clamp((u-1.6)/2.5,0.,1.);
float calm=mix(.3,1.,smoothstep(-22.,6.,g.x))*(1.-.75*smoothstep(104.,122.,g.y));
vec3 far=GLASS+vec3(.5,.86,.42)*glyph*(run(cell,t)*finger.w+.03)*calm;
if(tone<1)return far;
vec3 green=LCD[tone-1],warm=HUE[tone-1];
vec3 number=GLASS+mix(green,vec3(.79,.94,.59),.22)*(glyph*1.25+.13)*(.8+.35*rnd(cell+floor(t*5.)));
vec2 e=fract(g);vec3 dot_=vec3(1.-.2*fw*step(min(e.x,e.y),.13));
float back=finger.z*(1.-smoothstep(4.,17.,length(g-finger.xy)+5.*c));
bool solid=a*.6+.4*b<beat.y*1.02-back*1.2,lit=b*.62+.38*(1.-tile.y/16.)<beat.z*1.02-back;
if(fault.x>0.&&rnd(tile+fault.y+9.)<fault.x*.34)lit=false;
if(fault.x>0.&&rnd(tile+fault.y+12.)<fault.x*.14)solid=false;
return solid?(lit?warm:green)*dot_:number;}
`;

/* The two pictures it needs: which of six tones each pixel of the portrait is, and the wheel of digits. */
let plates;
export const ready = () =>
  (plates ||= (async () => {
    const image = new Image();
    image.src = "/media/pixel.png";
    await Promise.all([image.decode(), document.fonts.load("600 40px Plex", DIGITS).catch(() => {})]);
    const small = Object.assign(document.createElement("canvas"), { width: 126, height: 126 }),
      g = small.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    g.drawImage(image, 0, 0, 126, 126);
    const { data } = g.getImageData(0, 0, 126, 126),
      greens = [0x1a281f, 0x354c2e, 0x697f45, 0x96a75f, 0xbfd67f, 0xe1ec9f].map((h) => [h >> 16, (h >> 8) & 255, h & 255]),
      tones = new Uint8Array(126 * 126);
    for (let i = 0; i < tones.length; i++) {
      if (data[i * 4 + 3] < 128) continue;
      const far = greens.map((c) => c.reduce((sum, v, k) => sum + Math.abs(v - data[i * 4 + k]), 0));
      tones[i] = 1 + far.indexOf(Math.min(...far));
    }
    const wheel = Object.assign(document.createElement("canvas"), { width: 32, height: 480 }),
      d = wheel.getContext("2d");
    d.fillRect(0, 0, 32, 480);
    d.fillStyle = "#fff";
    d.font = "600 45px Plex, monospace";
    d.textAlign = "center";
    d.textBaseline = "middle";
    [...DIGITS].forEach((n, i) => d.fillText(n, 16, i * 48 + 25));
    return { tones, wheel };
  })());
export async function textures(gl) {
  const { tones, wheel } = await ready();
  const make = (fill, filter, wrap) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    fill();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? filter : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  };
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  return {
    tones: make(
      () => {
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 126, 126, 0, gl.RED, gl.UNSIGNED_BYTE, tones);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      },
      gl.NEAREST,
      gl.CLAMP_TO_EDGE,
    ),
    tape: make(
      () => {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, wheel);
        gl.generateMipmap(gl.TEXTURE_2D);
      },
      gl.LINEAR_MIPMAP_LINEAR,
      gl.REPEAT,
    ),
  };
}
/** Sends the state of the screen to a program that uses SCREEN. */
export function send(gl, u, { cx, top, size, here = 1, rain = 0.5 }) {
  const s = state;
  gl.uniform4f(u.face, cx, top, size, here);
  gl.uniform4f(u.beat, s.t, s.pixels, s.color, 0);
  gl.uniform4f(u.fault, s.fault, s.seed, 0, 0);
  gl.uniform4f(u.finger, s.x, s.y, s.near, rain);
}

/* What it does by itself: numbers, then greens, then color for a while, then back. Faults come when they like. */
const ACTS = [
  { pixels: 0, color: 0, for: 2.4 },
  { pixels: 1, color: 0, for: 3 },
  { pixels: 1, color: 1, for: 8 },
  { pixels: 1, color: 0, for: 1.8 },
];
const heard = new Set(); // what else a fault can get into
export function advance(now) {
  const s = state;
  if (!s.playing) return false;
  if (now === s.last) return true;
  const dt = Math.min(0.065, (now - s.last) / 1000);
  s.last = now;
  s.t = (s.t + dt) % 3000;
  if (now > s.until) {
    s.until = now + ACTS[s.step].for * 1000 * (0.75 + Math.random() * 0.6);
    s.act = ACTS[s.step];
    s.step = (s.step + 1) % ACTS.length;
  }
  for (const k of ["pixels", "color"]) s[k] += Math.max(-dt / 1.1, Math.min(dt / 1.5, s.act[k] - s[k]));
  s.near += (s.toNear - s.near) * 0.12;
  if (!s.next) s.next = now + 2600;
  if (now > s.next) {
    const long = Math.random() < 0.3;
    s.end = now + (long ? 420 : 150) + Math.random() * 160;
    s.power = long ? 1 : 0.45 + Math.random() * 0.4;
    s.next = s.end + 2400 + Math.random() * 5200;
    for (const f of heard) f(long);
  }
  s.fault = now < (s.end || 0) ? s.power : 0;
  if (now > s.shuffle) {
    s.seed = 1 + Math.floor(Math.random() * 90);
    s.shuffle = now + 55 + Math.random() * 60;
  }
  return true;
}

/* The page. */
const VERTEX = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`;
export async function start(signal) {
  const stage = document.querySelector(".stage"),
    canvas = stage.querySelector("canvas"),
    still = stage.querySelector(".plate"),
    toggle = stage.querySelector(".cycle"),
    gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
  if (!gl) return; // the picture stays
  await ready();
  if (signal.aborted) return;
  const p = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;${SCREEN}uniform vec2 area;uniform float dpr;out vec4 o;void main(){vec2 px=vec2(gl_FragCoord.x,area.y-gl_FragCoord.y)/dpr;o=vec4(screen(px),1.);}`],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return console.info("The screen could not be drawn.", gl.getProgramInfoLog(p));
  gl.useProgram(p);
  const u = {};
  for (const n of ["tones", "tape", "face", "beat", "fault", "finger", "area", "dpr"]) u[n] = gl.getUniformLocation(p, n);
  const maps = await textures(gl);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, maps.tape);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, maps.tones);
  gl.uniform1i(u.tones, 0);
  gl.uniform1i(u.tape, 1);

  let frame = 0,
    seen = true,
    at;
  const render = () => {
    if (!at) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.area, canvas.width, canvas.height);
    gl.uniform1f(u.dpr, at.dpr);
    send(gl, u, at);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = (now) => {
    frame = 0;
    if (signal.aborted || !state.playing || !seen || document.hidden) return;
    frame = requestAnimationFrame(tick);
    advance(now);
    render();
  };
  const restart = () => {
    if (signal.aborted) return;
    toggle.textContent = state.playing ? "Pause" : "Play";
    toggle.classList.toggle("off", !state.playing);
    if (!frame && state.playing && seen && !document.hidden) frame = requestAnimationFrame(tick);
    else if (!state.playing) render();
  };
  // Near your pointer he goes back to numbers.
  stage.addEventListener(
    "pointermove",
    (e) => {
      const box = still.getBoundingClientRect();
      state.x = ((e.clientX - box.left) / box.width) * 126;
      state.y = ((e.clientY - box.top) / box.width) * 126;
      state.toNear = 1;
    },
    { signal, passive: true },
  );
  for (const kind of ["pointerleave", "pointerup"]) stage.addEventListener(kind, (e) => (kind === "pointerleave" || e.pointerType === "touch") && (state.toNear = 0), { signal });
  const watch = new ResizeObserver(() => {
    const box = still.getBoundingClientRect(),
      ref = canvas.getBoundingClientRect(),
      k = canvas.offsetWidth / ref.width || 1, // the page may be shrunk while you walk up to it
      dpr = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    at = { cx: (box.left - ref.left + box.width / 2) * k, top: (box.top - ref.top) * k, size: box.width * k, dpr };
    render();
  });
  watch.observe(canvas);
  const eye = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    restart();
  });
  eye.observe(stage);
  document.addEventListener("visibilitychange", restart, { signal });
  signal.addEventListener("abort", () => {
    watch.disconnect();
    eye.disconnect();
    cancelAnimationFrame(frame);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  });
  toggle.onclick = () => {
    state.playing = !state.playing;
    restart();
  };
  stage.querySelector(".transport").hidden = false;
  stage.classList.add("lit");
  spread(signal, () => seen && !document.hidden);
}

/* The fault in the page. The real words never change: numbers tick over on top of them for a moment. */
function spread(signal, onStage) {
  const sheet = document.querySelector(".crt"),
    inView = (el) => {
      const b = el.getBoundingClientRect();
      return b.width && b.top > 60 && b.bottom < innerHeight - 20;
    };
  const words = () => [...sheet.querySelectorAll("h1, h2, .directory a, .go, #points, .tasks button, pre code, .part .actions a")].filter(inView),
    pictures = () => [...sheet.querySelectorAll(".shot img")].filter((el) => inView(el) && el.complete);
  const strike = (long) => {
    if (signal.aborted || !state.playing || document.hidden) return;
    const pool = [...words(), ...pictures()],
      hit = pool[Math.floor(Math.random() * pool.length)];
    if (hit) hit.tagName === "IMG" ? tiles(hit) : numbers(hit, long ? 900 : 480, 0.6);
  };
  heard.add(strike);
  // Once the portrait is out of view the faults carry on down the page.
  let next = 0;
  const beat = setInterval(() => {
    if (onStage() || performance.now() < next || !state.playing) return;
    next = performance.now() + 2600 + Math.random() * 4600;
    strike(Math.random() < 0.35);
  }, 400);
  // Each heading works itself out of numbers the first time you reach it.
  const met = new IntersectionObserver(
    (list) => {
      for (const e of list)
        if (e.isIntersecting) {
          met.unobserve(e.target);
          if (state.playing) e.target.tagName === "IMG" ? e.target.decode().then(() => tiles(e.target, 700), () => {}) : numbers(e.target, 800, 1);
        }
    },
    { threshold: 0.6 },
  );
  sheet.querySelectorAll(".part h2, .shot img").forEach((el) => met.observe(el));
  const county = document.getElementById("county");
  county?.addEventListener("change", () => state.playing && numbers(document.getElementById("points"), 620, 1), { signal });
  signal.addEventListener("abort", () => {
    heard.delete(strike);
    clearInterval(beat);
    met.disconnect();
  });
}
/** Covers each letter of an element with a ticking digit, and takes them away again one by one. */
function numbers(el, ms, share) {
  if (!el || el.ticking || !el.isConnected) return;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT),
    range = document.createRange(),
    home = el.getBoundingClientRect(),
    marks = [];
  for (let node; (node = walk.nextNode()); )
    for (let i = 0; i < node.length && marks.length < 90; i++) {
      if (!node.data[i].trim()) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const b = range.getBoundingClientRect();
      if (b.width) marks.push(b);
    }
  if (!marks.length) return;
  const style = getComputedStyle(el),
    cover = document.createElement("span"),
    k = el.offsetWidth ? home.width / el.offsetWidth : 1,
    size = parseFloat(style.fontSize) * 0.96;
  cover.className = "ticks";
  cover.ariaHidden = "true";
  cover.style.cssText = `font-size:${size}px;font-weight:${style.fontWeight};color:${style.color}`;
  // A steady run of letters, not all of them unless it is new to you. Digits are all one width, so each word gets as many as fit.
  const from = share < 1 ? Math.floor(Math.random() * marks.length * (1 - share)) : 0,
    some = marks.slice(from, from + Math.ceil(marks.length * share)),
    runs = [];
  for (const b of some) {
    const run = runs.at(-1);
    if (run && Math.abs(run.top - b.top) < 4 && b.left - run.right < size * k * 0.14) run.right = b.right;
    else runs.push({ left: b.left, right: b.right, top: b.top, height: b.height });
  }
  const spots = runs.flatMap((b) => {
    const n = Math.max(1, Math.round((b.right - b.left) / (0.6 * size * k))),
      w = (b.right - b.left) / n;
    return Array.from({ length: n }, (_, i) => ({ left: b.left + i * w, top: b.top, w, h: b.height }));
  });
  const cells = spots.map((b, i) => {
    const cell = document.createElement("i");
    cell.style.cssText = `left:${(b.left - home.left) / k}px;top:${(b.top - home.top) / k}px;width:${b.w / k + 1}px;height:${b.h / k}px`;
    cell.end = ms * (0.35 + 0.5 * (i / spots.length) + 0.15 * Math.random());
    cell.textContent = DIGITS[Math.floor(Math.random() * 10)];
    cover.append(cell);
    return cell;
  });
  // Each digit sits on the color behind the letter, so the text itself is never touched.
  let ground = el;
  while (ground && getComputedStyle(ground).backgroundColor === "rgba(0, 0, 0, 0)") ground = ground.parentElement;
  cover.style.setProperty("--ground", ground ? getComputedStyle(ground).backgroundColor : "transparent");
  el.ticking = true;
  const base = el.closest(".part, .stage");
  base.append(cover);
  const ref = base.getBoundingClientRect();
  cover.style.left = `${(home.left - ref.left) / k}px`;
  cover.style.top = `${(home.top - ref.top) / k}px`;
  const began = performance.now();
  const turn = setInterval(() => {
    const t = performance.now() - began;
    if (t > ms || !el.isConnected) {
      clearInterval(turn);
      cover.remove();
      el.ticking = false;
      return;
    }
    for (const c of cells) {
      if (t > c.end) c.remove();
      else if (Math.random() < 0.6) c.textContent = DIGITS[Math.floor(Math.random() * 10)];
    }
  }, 55);
}
/** Shows a picture as Game Boy tiles for a moment, which clear one by one. */
function tiles(img, ms = 420) {
  if (img.ticking || !img.naturalWidth) return;
  const w = 160,
    h = Math.round((w * img.clientHeight) / img.clientWidth) || 90,
    cover = Object.assign(document.createElement("canvas"), { width: w, height: h, className: "tiles" }),
    g = cover.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const shot = g.getImageData(0, 0, w, h),
    four = [
      [26, 40, 31],
      [105, 127, 69],
      [150, 167, 95],
      [225, 236, 159],
    ];
  for (let i = 0; i < shot.data.length; i += 4) {
    const v = ((shot.data[i] * 0.3 + shot.data[i + 1] * 0.59 + shot.data[i + 2] * 0.11) / 255) ** 3, // small print is pale at this size
      n = i / 4,
      c = four[Math.max(0, Math.min(3, Math.floor(v * 4 + (((n % w) + Math.floor(n / w)) % 2 ? 0.12 : -0.12))))];
    shot.data.set(c, i);
  }
  g.putImageData(shot, 0, 0);
  img.ticking = true;
  img.parentNode.append(cover);
  const left = [];
  for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) left.push([x, y]);
  left.sort(() => Math.random() - 0.5);
  const began = performance.now(),
    all = left.length;
  const turn = setInterval(() => {
    const gone = Math.max(0, (performance.now() - began) / ms - 0.35) / 0.65;
    while (left.length && left.length > all * (1 - gone)) g.clearRect(...left.pop(), 8, 8);
    if (left.length && img.isConnected) return;
    clearInterval(turn);
    cover.remove();
    img.ticking = false;
  }, 40);
}
