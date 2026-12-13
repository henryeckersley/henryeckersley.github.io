// Every frame uses the same source photo, mask and camera. No changes to facial geometry.
(async function () {
  const figure = document.querySelector(".portraitlab");
  const original = figure.querySelector("img");
  try {
    await original.decode();
  } catch {
    return;
  }
  const screen = figure.querySelector("canvas"),
    ctx = screen.getContext("2d");
  const buttons = [...figure.querySelectorAll(".formats button")],
    cycle = figure.querySelector(".cycle");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const size = 960;
  function surface() {
    let c = document.createElement("canvas");
    c.width = c.height = size;
    return c.getContext("2d", { willReadFrequently: true });
  }
  const frame = surface(),
    photo = surface();
  const setCamera = (c) => c.setTransform(0.99, 0, 0, 0.99, 0, -38);
  setCamera(frame);
  setCamera(photo);
  photo.drawImage(original, 0, 0);
  const shape = new Path2D(
    "M-140 987L0 905 260 780Q290 756 304 727L296 653Q254 612 252 555Q198 569 195 455L185 456 163 397 157 362 167 325 160 290 178 241Q169 196 239 175L263 139 291 116 349 99 317 75 377 99 404 98 457 76 463 107 529 95 524 116 570 145 613 174 620 196Q679 230 668 300L689 367 653 447Q660 542 600 552L579 584 577 672 604 705 695 777 980 903 1130 979 1130 1200 -140 1200Z",
  );
  frame.clip(shape);
  frame.drawImage(original, 0, 0);
  frame.resetTransform();
  // For the two-ink edition, keep the bow tie and mask out the dark jacket.
  const inkMask = new Path2D(
    "M0 0 H975 V666 H577 L578 719 536 810 521 828 556 827 568 924 548 992 492 974 447 927 404 923 370 965 296 992 277 912 288 828 333 833 304 750 301 666 H0 Z",
  );
  const pixels = frame.canvas;
  function sample(width, height) {
    const tmp = document.createElement("canvas");
    tmp.width = width;
    tmp.height = height;
    const c = tmp.getContext("2d");
    c.imageSmoothingQuality = "high";
    c.drawImage(pixels, 0, 0, width, height);
    return c.getImageData(0, 0, width, height).data;
  }
  function shade(mode) {
    const c = surface();
    const isType = mode === 1,
      isInk = mode === 2,
      W = isType ? 96 : isInk ? 480 : 120,
      H = isType ? 64 : W;
    const data = sample(W, H),
      dx = size / W,
      dy = size / H;
    const dither = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const palette =
      mode === 0
        ? ["#14291d", "#3b5634", "#8b9d58", "#d8e89f", "#ecf2bd"]
        : mode === 1
          ? ["#271a23", "#6e3932", "#a9614b", "#ffcda0", "#fff0c4"]
          : ["#203b68", "#f7f0da"];
    const bg = isInk ? palette[1] : palette[2];
    c.fillStyle = bg;
    c.fillRect(0, 0, size, size);
    if (isInk) {
      setCamera(c);
      c.clip(inkMask);
      c.resetTransform();
    }
    c.font = "bold 16px monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    const chars = "@#MW8%$B*+=:;..";
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const idx = (y * W + x) * 4;
        if (data[idx + 3] < 105) continue;
        const lum = data[idx] * 0.23 + data[idx + 1] * 0.63 + data[idx + 2] * 0.14;
        if (isInk) {
          if (lum >= (y / H < 0.32 ? 93 : 111)) continue;
          c.fillStyle = palette[0];
          c.fillRect(x * dx, y * dy, dx, dy);
          continue;
        }
        const d = dither[(x % 4) + 4 * (y % 4)] / 16 - 0.5;
        const level = Math.max(0, Math.min(4, Math.round((lum - 24) / 55 + d * 0.92)));
        c.fillStyle = palette[level];
        if (isType) {
          if (lum < 40 || lum > 201) c.fillRect(x * dx, y * dy, dx, dy);
          const id = (x * 13 + y * 7) % 5;
          c.fillStyle =
            lum < 40
              ? id === 0
                ? palette[1]
                : palette[0]
              : lum < 132
                ? palette[0]
                : lum > 201
                  ? palette[3]
                  : palette[4];
          c.fillText(chars[Math.min(14, Math.floor(lum / 23) + id)], (x + 0.5) * dx, (y + 0.55) * dy);
        } else c.fillRect(x * dx, y * dy, dx, dy);
      }
    return c.canvas;
  }
  const images = [shade(0), shade(1), shade(2), photo.canvas];
  let current = 0,
    playing = !reduce.matches,
    waiting,
    animation,
    seen = true;
  function plan() {
    clearTimeout(waiting);
    if (playing && seen && !document.hidden)
      waiting = setTimeout(() => select((current + 1) % images.length), 3600);
  }
  function controls() {
    cycle.classList.toggle("off", !playing);
    cycle.setAttribute("aria-label", playing ? "Pause portrait animation" : "Play portrait animation");
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === current)));
  }
  function select(index, immediate = false) {
    cancelAnimationFrame(animation);
    const from = images[current],
      to = images[index];
    current = index;
    controls();
    const start = performance.now();
    function step(t) {
      const u = Math.min(1, Math.max(0, (t - start) / 540));
      if (immediate || reduce.matches || u >= 1) {
        ctx.drawImage(to, 0, 0);
        return;
      }
      ctx.drawImage(from, 0, 0);
      const end = Math.round(size * (0.5 - Math.cos(Math.PI * u) * 0.5));
      if (end > 0) ctx.drawImage(to, 0, 0, size, end, 0, 0, size, end);
      animation = requestAnimationFrame(step);
    }
    step(start);
    plan();
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        playing = false;
        select(i);
      }),
  );
  cycle.onclick = () => {
    playing = !playing;
    controls();
    plan();
  };
  reduce.onchange = () => {
    playing = !reduce.matches;
    select(current, true);
  };
  document.addEventListener("visibilitychange", plan);
  new IntersectionObserver((entries) => {
    seen = entries[0].isIntersecting;
    plan();
  }).observe(figure);
  select(0, true);
  figure.querySelector("figcaption").hidden = false;
  figure.classList.add("ready");
})();
