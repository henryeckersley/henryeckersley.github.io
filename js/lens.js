// The film and magnified image use the same video element. Only the lens
// needs a GPU surface. Navigation and the film work independently of it.
(() => {
  const lens = get("#lens"),
    canvas = lens.querySelector("canvas"),
    gs = window.gsap;
  if (!gs || matchMedia("(forced-colors: active)").matches) return;
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
    preserveDrawingBuffer: true,
  });
  if (!gl) return;
  const vertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0,1);
}`;
  const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D frame;
uniform vec2 center,scale;
uniform float zoom,aspect,change;
uniform int before,after;
out vec4 pixel;
float intensity(vec3 x){return dot(x,vec3(.275,.65,.075));}
float grid(vec2 st,float weight){
 vec2 f=abs(fract(st-.5)-.5)/max(fwidth(st),vec2(.001));
 return 1.-smoothstep(.0,weight,min(f.x,f.y));
}
float inkLine(float v){return 1.-smoothstep(.001,.003,abs(v));}
vec3 expose(int mode,vec2 p,vec2 pos,vec3 original){
 if(mode==0)return original;
 if(mode==1)return mix(original*vec3(1.075,.96,.84),vec3(1.,.68,.23),.11);
 float y=intensity(original);
 if(mode==2){
   vec3 c=mix(vec3(.04,.135,.41),vec3(.35,.66,1.),smoothstep(.05,1.,y));
   c+=grid(p*24.,1.)*.098;
   vec2 xy=vec2(p.x,1.-p.y);
   float x=max(0.,xy.x);
   float k=0.;
   for(int j=0;j<12;j++){k+=inkLine(xy.y-pow(x,1.+float(j)*.26));}
   c=mix(c,vec3(.65,.81,1.),min(.29,k*.25));
   c=mix(c,vec3(1.),1.-smoothstep(.002,.006,abs(xy.y-x*x)));
   return c;
 }
 if(mode==3){
   vec2 t=mat2(.87,.5,-.5,.87)*(p*158.);
   float grain=sin(t.x*6.283)*cos(t.y*6.283);
   float print=clamp((y-.43)*1.6+.42+grain*.16,.0,1.);
   return mix(vec3(.065,.056,.046),vec3(1.,.976,.89),print);
 }
 vec2 q=vec2(134.,134.);
 vec2 cell=(floor(p*q)+.5)/q;
 float grey=intensity(texture(frame,pos+(cell-p)*scale).rgb);
 float band=clamp(floor(4.7*grey+.3)/4.,0.,1.);
 vec3 c=mix(vec3(.025,.09,.07),vec3(.84,.95,.49),band);
 return c*(1.-.12*grid(p*q,1.));
}
void main(){
 vec2 v=uv*2.-1.;
 float d=length(v);
 if(d>1.){pixel=vec4(0);return;}
 float edge=smoothstep(.84,1.,d);
 float bevel=smoothstep(.948,.992,d);
 float fres=pow(d,8.);
 float k=1./zoom+.105*d*d+.055*fres+.126*edge-.36*bevel;
 vec2 sampleUV=center+.5*v*scale*k;
 vec2 spread=v*scale*(.00065+.014*edge);
 vec3 source=texture(frame,sampleUV).rgb;
 source.r=texture(frame,sampleUV-spread).r;
 source.b=texture(frame,sampleUV+spread).b;
 source=clamp((source-.46)*1.084+.465,0.,1.);
 vec3 c=expose(after,uv,sampleUV,source);
 if(change<1.){
   float f=uv.x*.72+uv.y*.28+sin(uv.y*5.)*.04;
   float split=smoothstep(f-.11,f+.11,change*1.3-.15);
   c=mix(expose(before,uv,sampleUV,source),c,split);
 }
 float light=dot(v,vec2(-.63,-.77));
 float rim=pow(max(0.,light),3.)+pow(max(0.,-light),5.)*.85;
 c*=1.-.22*edge;
 c+=vec3(.98,.97,1.)*(.092*pow(max(0.,light+.12),3.)+rim*.38*edge);
 c+=vec3(.72,.85,1.)*.17*pow(max(.0,1.-abs(d-.932)*66.),2.);
 c=mix(c,vec3(.085,.11,.135),smoothstep(.978,.99,d)*.52);
 c+=vec3(.91,.96,1.)*(.41+.59*rim)*smoothstep(.989,.998,d);
 pixel=vec4(c,1.);
}`;
  function build(type, code) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, code);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }
  const vs = build(gl.VERTEX_SHADER, vertex),
    fs = build(gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) return;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const U = Object.fromEntries(
    ["center", "scale", "zoom", "before", "after", "change"].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  );
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  let raf = 0,
    live = true,
    drag = null,
    shown = 0,
    was = 0,
    previous = null,
    lastTime = -1,
    peek = null,
    stamp = -500;
  const state = { mix: 1, zoom: 1.3, x: 0, y: 0 };
  lens.hidden = false;
  if (!reduced.matches && !paused) {
    gs.fromTo(state, { zoom: 0.95 }, { zoom: 1.3, duration: 1.45, ease: "power3.out", onUpdate: request });
    gs.fromTo(
      lens,
      { clipPath: "circle(16%)" },
      { clipPath: "circle(50%)", duration: 1.14, ease: "power3.inOut", clearProps: "clipPath" },
    );
  }
  function request() {
    if (!raf && live && !document.hidden) raf = requestAnimationFrame(draw);
  }
  function draw(now) {
    raf = 0;
    if (!live || document.hidden) return;
    const shot = shots[current],
      video = shot.querySelector("video");
    const img = video && video.readyState >= 2 ? video : shot.querySelector("img");
    const w = img.videoWidth || img.naturalWidth,
      h = img.videoHeight || img.naturalHeight;
    if (!w || !h) {
      img.addEventListener("load", request, { once: true });
      return;
    }
    const box = lens.getBoundingClientRect(),
      rect = img.getBoundingClientRect();
    if (!rect.width || !box.width) return;
    const dims = Math.min(920, Math.round(Math.min(1.65, devicePixelRatio) * box.width));
    if (canvas.width !== dims) {
      canvas.width = canvas.height = dims;
      gl.viewport(0, 0, dims, dims);
    }
    if (previous !== img || lastTime !== img.currentTime) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      previous = img;
      lastTime = img.currentTime;
    }
    const cover = Math.max(rect.width / w, rect.height / h);
    const [ax, ay] = getComputedStyle(img)
      .objectPosition.split(" ")
      .map((p) => parseFloat(p) / 100);
    const ox = rect.left + ax * (rect.width - w * cover),
      oy = rect.top + ay * (rect.height - h * cover);
    const cx = (box.left + box.width / 2 - ox) / (w * cover),
      cy = (box.top + box.height / 2 - oy) / (h * cover);
    gl.uniform2f(U.center, cx, cy);
    gl.uniform2f(U.scale, box.width / (w * cover), box.height / (h * cover));
    gl.uniform1f(U.zoom, state.zoom);
    gl.uniform1i(U.before, was);
    gl.uniform1i(U.after, shown);
    gl.uniform1f(U.change, state.mix);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!lens.classList.contains("live")) lens.classList.add("live");
    if (!paused && video && !video.paused && !("requestVideoFrameCallback" in video)) request();
  }
  for (const v of document.querySelectorAll(".shot video")) {
    v.addEventListener("playing", request);
    v.addEventListener("loadeddata", request);
    if ("requestVideoFrameCallback" in v) {
      const frame = () => {
        if (!live) return;
        if (!document.hidden && v === shots[current].querySelector("video")) request();
        v.requestVideoFrameCallback(frame);
      };
      v.requestVideoFrameCallback(frame);
    }
  }
  function move() {
    lens.style.transform = "translate(-50%,-50%) translate3d(" + state.x + "px," + state.y + "px,0)";
    request();
  }
  function shift(mode) {
    if (mode === shown) {
      request();
      return;
    }
    was = shown;
    shown = mode;
    body.dataset.look = mode;
    gs.killTweensOf(state, "zoom,mix");
    state.mix = 0;
    gs.to(state, {
      zoom: [1.3, 1.17, 1.22, 1.12, 1.35][mode],
      mix: 1,
      ease: "power2.inOut",
      duration: reduced.matches || paused ? 0 : 0.68,
      onUpdate: request,
    });
  }
  function settle() {
    gs.killTweensOf(state, "x,y");
    gs.to(state, {
      x: 0,
      y: 0,
      duration: reduced.matches || paused ? 0 : 0.78,
      ease: "power3.out",
      onUpdate: move,
    });
  }
  function update() {
    peek = null;
    shift(current);
    request();
    lens.setAttribute("aria-label", current ? "Next selected project" : "Preview selected work");
  }
  links.forEach((a, i) => {
    const reveal = () => {
      if (current || drag) return;
      peek = i + 1;
      shift(peek);
    };
    const restore = () => {
      if (peek === i + 1) {
        peek = null;
        shift(current);
      }
    };
    a.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") reveal();
    });
    a.addEventListener("pointerleave", restore);
    a.addEventListener("focus", () => {
      if (a.matches(":focus-visible")) reveal();
    });
    a.addEventListener("blur", restore);
  });
  lens.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    gs.killTweensOf(state, "x,y");
    lens.setPointerCapture(e.pointerId);
    drag = { px: e.clientX, py: e.clientY, x: state.x, y: state.y };
  };
  lens.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.px,
      dy = e.clientY - drag.py;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (!drag.moved) return;
    state.x = drag.x + dx;
    state.y = drag.y + dy;
    const r = lens.getBoundingClientRect(),
      film = shots[current].getBoundingClientRect();
    const origX = lens.offsetLeft,
      origY = lens.offsetTop;
    state.x = Math.max(r.width * 0.48 - origX, Math.min(innerWidth - r.width * 0.48 - origX, state.x));
    state.y = Math.max(r.height * 0.48 - origY, Math.min(film.height - r.height * 0.48 - origY, state.y));
    move();
  };
  lens.onlostpointercapture = () => {
    if (drag?.moved) stamp = performance.now();
    drag = null;
    settle();
  };
  lens.onclick = (e) => {
    if (e.detail && performance.now() - stamp < 260) return;
    current ? step(1) : display(1);
  };
  window.addEventListener("blur", () => {
    drag = null;
    settle();
    update();
  });
  window.addEventListener("sectionchange", update);
  window.addEventListener("motionchange", () => {
    if (paused) gs.killTweensOf(state);
    if (paused) {
      state.mix = 1;
      state.zoom = [1.3, 1.17, 1.22, 1.12, 1.35][shown];
      settle();
    }
    request();
  });
  window.addEventListener("pageshow", request);
  document.addEventListener("visibilitychange", request);
  const observer = new ResizeObserver(request);
  observer.observe(lens);
  observer.observe(body);
  function dispose() {
    live = false;
    observer.disconnect();
    gs.killTweensOf(state);
    cancelAnimationFrame(raf);
    gs.killTweensOf(lens);
    gl.deleteTexture(tex);
    gl.deleteProgram(program);
    lens.hidden = true;
  }
  canvas.addEventListener("webglcontextlost", dispose);
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) dispose();
  });
  request();
})();
