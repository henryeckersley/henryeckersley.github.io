// Both transparent plates are aligned at the eyes. A moving read head
// interleaves scan lines from them without rotating the underlying portrait.
(async () => {
  const stage = document.querySelector(".stage"),
    wrap = stage.querySelector(".exposure"),
    a = wrap.querySelector("img"),
    b = new Image(),
    portrait = wrap.querySelector("canvas"),
    c = portrait.getContext("2d"),
    wave = document.getElementById("wave"),
    g = wave.getContext("2d"),
    mix = stage.querySelector("input"),
    toggle = stage.querySelector(".cycle"),
    pref = matchMedia("(prefers-reduced-motion: reduce)");
  b.src = "/media/type.png";
  try {
    await Promise.all([a.decode(), b.decode()]);
  } catch {
    return;
  }
  const N = 1080;
  let play = !pref.matches,
    inView = true,
    frame = 0,
    last = 0,
    phase = 0,
    w,
    h,
    x = 0.65,
    y = 0.4,
    dx = x,
    dy = y,
    burst = 0,
    hold = 0,
    split = 0.25;
  const title = stage.querySelector("h1");
  function render() {
    const rect = wrap.getBoundingClientRect(),
      ref = stage.getBoundingClientRect();
    const cx = rect.left - ref.left + rect.width * 0.5,
      cy = rect.top - ref.top + rect.height * 0.458,
      r = rect.width * 0.435;
    const power = play ? burst + Math.pow(Math.max(0, Math.cos(phase * 3.15)), 24) * 0.72 : 0;
    const cut = split * N;
    c.clearRect(0, 0, N, N);
    c.drawImage(a, 0, 0);
    c.save();
    c.beginPath();
    for (let j = 0; j < N; j += 6) {
      const z = j - cut,
        grain = Math.sin(j * 122.17 + Math.floor(phase * 18) * 2.9),
        d = Math.exp(-Math.abs(z) / 90);
      if (z < d * (38 + power * 126) * grain) c.rect(0, j, N, 6);
    }
    c.clip();
    c.clearRect(0, 0, N, N);
    c.drawImage(b, 0, 0);
    c.restore();
    for (let k = 0; k < (play ? 22 : 0); k++) {
      const seed = Math.sin(k * 94.1 + Math.floor(phase * 24));
      const row = Math.max(0, Math.min(N - 20, Math.floor(cut + seed * (k < 13 ? 96 : 435))));
      const shift = Math.round((4 + power * (k < 15 ? 88 : 43)) * Math.sin(k * 24 + phase * 11));
      const band = 2 + Math.floor((k % 7) * power * 3);
      c.clearRect(0, row, N, band);
      c.drawImage(k % 3 ? b : a, 0, row, N, band, shift, row, N, band);
    }
    g.clearRect(0, 0, w, h);
    g.save();
    g.translate(cx, cy);
    const tilt = 0.8 * (x - 0.48) + 0.26 * Math.cos(phase * 0.68);
    // Project rings around a twisted torus with a moving focal plane.
    for (let i = 0; i < 72; i++) {
      const t = (i * Math.PI) / 36,
        az = t + phase * 0.18;
      g.beginPath();
      for (let k = 0; k <= 45; k++) {
        const v = (k * Math.PI * 2) / 45 + phase * 0.35;
        const big = 1.02 + 0.12 * Math.cos(3 * t + phase * 0.62) + 0.25 * Math.cos(v);
        const X = big * Math.cos(az),
          Y = big * Math.sin(az),
          Z = 0.28 * Math.sin(v) + 0.27 * Math.sin(3 * t + phase);
        const xx = X * Math.cos(tilt) + Z * Math.sin(tilt),
          zz = Z * Math.cos(tilt) - X * Math.sin(tilt),
          f = (r * 3.65) / (3.65 - zz);
        g.lineTo(xx * f, (Y + zz * (y - 0.55) * 0.7) * f);
      }
      g.strokeStyle = i % 5 ? "#b1ff89" : "#ffba84";
      g.globalAlpha = 0.13 + 0.17 * (0.5 + 0.5 * Math.cos(t * 3));
      g.lineWidth = 0.92;
      g.stroke();
    }
    g.restore();
    g.font = "12px Plex,monospace";
    g.fillStyle = "#c8f497";
    const scan = rect.top - ref.top + split * rect.height;
    for (let n = 0; n < 118; n++) {
      let sx = (n * 199.7 + phase * 17) % w,
        sy = scan + Math.sin(n * 23.71) * (32 + power * 140);
      g.globalAlpha = (0.12 + power * 0.4) * (sx < cx - r ? 0.32 : 1);
      g.fillText("01∑{}/;:+=%?"[(n + Math.floor(phase * 12)) % 12], sx, sy);
    }
    g.globalAlpha = 1;
    stage.style.setProperty("--tear", power > 0.29 ? Math.round(power * 11) + "px" : "0px");
    title.style.setProperty("--line", Math.round(48 + 36 * Math.sin(phase * 3)) + "%");
  }
  function tick(now) {
    if (!play || !inView || document.hidden) return;
    frame = requestAnimationFrame(tick);
    if (now - last < 33) return;
    phase += Math.min(0.065, (now - last) / 1000);
    last = now;
    x += (dx - x) * 0.145;
    y += (dy - y) * 0.145;
    burst *= 0.83;
    split += ((now < hold ? dy : 0.49 + 0.39 * Math.sin(phase * 1.37 - 0.63)) - split) * 0.21;
    mix.value = Math.round(split * 100);
    render();
  }
  function restart() {
    cancelAnimationFrame(frame);
    toggle.textContent = play ? "Pause" : "Play";
    toggle.classList.toggle("off", !play);
    toggle.setAttribute("aria-label", play ? "Pause signal" : "Play signal");
    if (play && inView && !document.hidden) frame = requestAnimationFrame(tick);
    else {
      render();
      stage.style.setProperty("--tear", "0px");
    }
  }
  function track(e) {
    const box = wrap.getBoundingClientRect();
    dx = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    const v = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height));
    burst = Math.min(1, burst + Math.abs(dy - v) * 2.8 + 0.09);
    dy = v;
    hold = performance.now() + 1100;
  }
  stage.onpointermove = (e) => {
    if (play && !e.target.closest(".transport")) track(e);
  };
  stage.onpointerdown = (e) => {
    if (play && !e.target.closest("a,button,input")) {
      track(e);
      burst = 1;
    }
  };
  mix.oninput = () => {
    play = false;
    split = mix.valueAsNumber / 100;
    burst = 0;
    restart();
  };
  toggle.onclick = () => {
    play = !play;
    restart();
  };
  pref.onchange = () => {
    play = !pref.matches;
    restart();
  };
  new ResizeObserver(() => {
    w = stage.clientWidth;
    h = stage.clientHeight;
    let d = Math.min(1.5, devicePixelRatio);
    wave.width = w * d;
    wave.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    render();
  }).observe(stage);
  document.addEventListener("visibilitychange", restart);
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    restart();
  }).observe(stage);
  stage.querySelector(".transport").hidden = false;
  wrap.classList.add("ready");
  restart();
})();
