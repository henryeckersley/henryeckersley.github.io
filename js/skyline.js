// The actual aerial supplies a moving foreground matte over the type.
(() => {
  const title = get("h1"),
    m = get("#matte"),
    vid = shots[0].querySelector("video"),
    still = shots[0].querySelector("img");
  function fit() {
    title.style.removeProperty("font-size");
    if (getComputedStyle(title).display !== "flex") return;
    const natural = [...title.children].reduce((sum, x) => sum + x.getBoundingClientRect().width, 0);
    title.style.fontSize =
      (parseFloat(getComputedStyle(title).fontSize) * title.clientWidth) /
        (natural + title.clientWidth * 0.055) +
      "px";
  }
  document.fonts.ready.then(fit);
  addEventListener("resize", fit);
  addEventListener("sectionchange", () => {
    if (!current) fit();
  });
  if (!paused && window.gsap) {
    gsap.from(title.children, {
      duration: 1.18,
      yPercent: 26,
      opacity: 0,
      stagger: 0.09,
      ease: "power4.out",
      clearProps: "all",
    });
    gsap.from("#home p,#start,.places a", {
      opacity: 0,
      y: 22,
      duration: 0.84,
      stagger: 0.063,
      delay: 0.15,
      ease: "power3.out",
      clearProps: "all",
    });
  }
  const gl = m.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const prog = gl.createProgram();
  for (const [kind, src] of [
    [
      gl.VERTEX_SHADER,
      `#version 300 es
out vec2 uv;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=vec2(p.x,1.-p.y);gl_Position=vec4(2.*p-1.,0.,1.);}`,
    ],
    [
      gl.FRAGMENT_SHADER,
      `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D frame;uniform vec2 ratio;out vec4 color;
void main(){
 vec2 pt=vec2(.5+(uv.x-.5)*ratio.x,(uv.y-.08/.46)*ratio.y);
 vec3 c=texture(frame,pt).rgb;
 float t=smoothstep(.197,.26,pt.y)*(1.-smoothstep(.89,1.,uv.y));
 float lum=dot(c,vec3(.3,.56,.14));
 float mask=1.-smoothstep(.49,.72,lum);
 color=vec4(c,t*mask);
}`,
    ],
  ]) {
    const sh = gl.createShader(kind);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return;
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  const u = gl.getUniformLocation(prog, "ratio"),
    tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  function paint() {
    if (current || !m.clientWidth || document.hidden || !still.naturalWidth) return;
    const w = m.clientWidth,
      h = m.clientHeight,
      d = Math.min(1.5, devicePixelRatio, 2200 / w);
    if (m.width !== Math.round(w * d) || m.height !== Math.round(h * d)) {
      m.width = Math.round(w * d);
      m.height = Math.round(h * d);
      gl.viewport(0, 0, m.width, m.height);
    }
    const sw = Math.max(w, (still.clientHeight * 16) / 9);
    gl.uniform2f(u, w / sw, h / ((sw * 9) / 16));
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      vid.readyState >= 2 && vid.classList.contains("ready") ? vid : still,
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  still
    .decode()
    .then(paint)
    .catch(() => {});
  if (vid.requestVideoFrameCallback) {
    const next = () => {
      paint();
      vid.requestVideoFrameCallback(next);
    };
    vid.requestVideoFrameCallback(next);
  } else vid.addEventListener("timeupdate", paint);
  new ResizeObserver(paint).observe(m);
  addEventListener("sectionchange", paint);
  document.addEventListener("visibilitychange", paint);
})();
