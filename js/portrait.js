// All four exposures share one framing in the original 975 × 1225 coordinates.
(async () => {
  const stage = document.querySelector(".stage"),
    figure = stage.querySelector(".exposure"),
    photo = figure.querySelector("img"),
    c = figure.querySelector("canvas").getContext("2d"),
    buttons = [...stage.querySelectorAll(".formats button")],
    cycle = stage.querySelector(".cycle"),
    wave = stage.querySelector("#wave"),
    pen = wave.getContext("2d"),
    reduce = matchMedia("(prefers-reduced-motion: reduce)");
  try {
    await photo.decode();
  } catch {
    return;
  }
  const N = 1080;
  function layer() {
    const out = document.createElement("canvas");
    out.width = out.height = N;
    return out.getContext("2d");
  }
  function align(ctx) {
    ctx.setTransform(0.984, 0, 0, 0.984, 132, -19);
  }
  // The foreground is drawn exactly once, through a silhouette. Background pixels
  // outside that path never enter the portrait resampler.
  const source = layer();
  align(source);
  const mask = new Path2D(
    "M-5 904L261 781Q285 765 303 732L296 652Q259 622 252 553Q216 564 200 511L195 454L186 459 174 427 174 400 160 404 164 360 155 340 170 317 160 292 166 264 181 240Q172 195 240 180L259 147 287 125 313 119 331 104 376 103 329 77 372 91 402 107 440 85 456 86 463 112 514 97 498 115 536 106 516 124 565 147 577 161 605 174 623 206Q675 234 666 295L680 334 676 347 690 368 665 395 663 418 648 448Q660 491 632 532Q605 560 580 544L576 569 576 648 580 678Q626 732 694 781L982 905V1228H-5Z",
  );
  source.clip(mask);
  source.drawImage(photo, 0, 0);

  const colors = ["#caef83", "#ffb78b", "#abc5ff", "#80e3d1", "#f1dec0"];
  // Sample only colour. The same pixels stay on the same coordinates at every exposure.
  function sample(w, h) {
    const screen = document.createElement("canvas");
    screen.width = w;
    screen.height = h;
    const ctx = screen.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source.canvas, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
  }
  const light = (d, k) => 0.29 * d[k] + 0.57 * d[k + 1] + 0.14 * d[k + 2];
  function raster(type) {
    const W = type ? 128 : 126,
      H = type ? 90 : 126;
    const data = sample(W, H).data;
    const out = layer(),
      dx = N / W,
      dy = N / H;
    const tones = type
      ? ["#2e1b24", "#703d35", "#ab624b", "#dc936e", "#ffcf96", "#ffe9bf"]
      : ["#18281f", "#384e31", "#677d45", "#95a75e", "#bfd580", "#e2eca0"];
    out.font = "bold 13px monospace";
    out.textBaseline = "middle";
    out.textAlign = "center";
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const k = 4 * (y * W + x);
        if (data[k + 3] < 122) continue;
        const L = light(data, k);
        const n = Math.min(5, Math.max(0, Math.round((L - 20) / 41)));
        out.fillStyle = tones[n];
        const X = Math.round(x * dx),
          Y = Math.round(y * dy);
        out.fillRect(X, Y, Math.round((x + 1) * dx) - X, Math.round((y + 1) * dy) - Y);
        if (type) {
          out.fillStyle = tones[[1, 0, 1, 2, 3, 4][n]];
          const alphabet = [" .:", "M#@", "@#%", "0?+", "+*:", ". :"][n];
          out.fillText(alphabet[(x * 7 + y * 11 + x * y) % 3], X + dx * 0.5, Y + dy * 0.56);
        }
      }
    return out.canvas;
  }
  function tint(ink) {
    const out = layer(),
      size = ink ? 360 : 680;
    const img = sample(size, size),
      d = img.data;
    const tones = ink
      ? [
          [34, 59, 105],
          [240, 233, 211],
        ]
      : [
          [6, 25, 27],
          [152, 237, 225],
        ];
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const level = light(d, i);
      let shade = ink
        ? Math.min(1, Math.max(0, (level - 110) / 14))
        : Math.min(1, Math.max(0, (level - 13) / 223));
      for (let j = 0; j < 3; j++) d[i + j] = tones[0][j] + (tones[1][j] - tones[0][j]) * shade;
    }
    const temp = document.createElement("canvas");
    temp.width = temp.height = size;
    temp.getContext("2d").putImageData(img, 0, 0);
    out.drawImage(temp, 0, 0, N, N);
    return out.canvas;
  }
  const frames = [raster(false), raster(true), tint(true), tint(false), source.canvas];
  const holds = [1220, 570, 590, 515, 1320];
  let width,
    height,
    index = 0,
    last = 0,
    nextAt = 0,
    running = !reduce.matches,
    inView = true,
    raf = 0,
    phase = 0,
    mouse = 0,
    aim = 0;
  function sync() {
    stage.style.setProperty("--signal", colors[index]);
    buttons.forEach((el, i) => el.setAttribute("aria-pressed", i === index));
    cycle.textContent = running ? "Pause" : "Play";
    cycle.classList.toggle("off", !running);
    cycle.setAttribute("aria-label", running ? "Pause portrait animation" : "Play portrait animation");
  }

  function paint() {
    c.clearRect(0, 0, N, N);
    c.drawImage(frames[index], 0, 0);
  }
  function field(t) {
    pen.clearRect(0, 0, width, height);
    const mobile = width < 601;
    const x0 = mobile ? width * 0.5 : width * 0.675,
      y0 = height * (mobile ? 0.71 : 0.53),
      r = Math.min(width * (mobile ? 0.43 : 0.247), height * 0.41);
    const hue = colors[index];
    pen.save();
    pen.translate(x0, y0);
    pen.lineWidth = 0.8;
    for (let n = 0; n < 37; n++) {
      const u = n / 36,
        theta = phase * 0.36 + u * 3.7 + mouse;
      pen.beginPath();
      pen.strokeStyle = hue;
      pen.globalAlpha = 0.06 + 0.28 * Math.sin(Math.PI * u);
      for (let i = 0; i <= 156; i++) {
        const q = (i * Math.PI) / 78;
        const d =
          r * (0.85 + u * 0.56 + 0.102 * Math.cos(q * 3 + theta) + 0.064 * Math.cos(7 * q - theta * 0.8));
        const x = d * Math.cos(q) * (1.01 + Math.sin(theta) * 0.18),
          y = d * Math.sin(q) * 0.87;
        if (i === 0) pen.moveTo(x, y);
        else pen.lineTo(x, y);
      }
      pen.stroke();
    }
    pen.restore();
  }
  function resize() {
    const d = Math.min(devicePixelRatio, 1.5);
    width = stage.clientWidth;
    height = stage.clientHeight;
    wave.width = width * d;
    wave.height = height * d;
    pen.setTransform(d, 0, 0, d, 0, 0);
    field(1);
  }

  function select(i) {
    index = i;
    sync();
    nextAt = performance.now() + holds[index];
    paint();
    field(1);
  }
  function tick(now) {
    if (!running || !inView || document.hidden) return;
    raf = requestAnimationFrame(tick);
    if (now - last < 32) return;
    phase += Math.min(60, now - last) / 1000;
    last = now;
    mouse += (aim - mouse) * 0.09;
    if (now > nextAt) select((index + 1) % frames.length);
    else field(1);
  }
  function plan() {
    cancelAnimationFrame(raf);
    select(index);
    if (running && inView && !document.hidden) raf = requestAnimationFrame(tick);
  }
  stage.addEventListener("pointermove", (e) => {
    aim = (e.clientX / width - 0.5) * 2;
  });
  cycle.onclick = () => {
    running = !running;
    plan();
  };
  buttons.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        running = false;
        index = i;
        plan();
      }),
  );
  document.addEventListener("visibilitychange", plan);
  reduce.onchange = () => {
    running = !reduce.matches;
    plan();
  };
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
    plan();
  }).observe(stage);
  stage.querySelector(".transport").hidden = false;
  figure.classList.add("ready");
  resize();
  plan();
})();
