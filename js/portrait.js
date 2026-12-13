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
  const colors = ["#c9ee87", "#ffb78b", "#b0caff", "#f1dec0"];
  function stipple(type) {
    const W = type ? 118 : 136,
      H = type ? 82 : 136;
    const tiny = document.createElement("canvas");
    tiny.width = W;
    tiny.height = H;
    const buffer = tiny.getContext("2d");
    buffer.imageSmoothingQuality = "high";
    buffer.drawImage(source.canvas, 0, 0, W, H);
    const data = buffer.getImageData(0, 0, W, H).data;
    const out = layer(),
      dx = N / W,
      dy = N / H;
    const shades = type
      ? ["#381f20", "#884334", "#c76649", "#ffbe88", "#ffedc1"]
      : ["#12251c", "#365137", "#7c9953", "#c0dc83", "#e3f4a3"];
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const chars = "█▓@#W&8B90M*%+:-.";
    out.font = "bold 15px monospace";
    out.textBaseline = "middle";
    out.textAlign = "center";
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        let k = (j * W + i) * 4;
        if (data[k + 3] < 100) continue;
        const d = bayer[(j % 4) * 4 + (i % 4)] / 16 - 0.5;
        const lum = data[k] * 0.25 + data[k + 1] * 0.6 + data[k + 2] * 0.15;
        const n = Math.max(0, Math.min(4, Math.round((lum - 19) / 54 + d * 0.95)));
        out.fillStyle = shades[n];
        out.fillRect(Math.floor(i * dx), Math.floor(j * dy), Math.ceil(dx) + 1, Math.ceil(dy) + 1);
        if (type) {
          out.fillStyle = shades[n > 2 ? 2 : n === 2 ? 4 : n === 1 ? 0 : 1];
          out.fillText(
            chars[Math.max(0, Math.min(16, Math.round(lum / 18 + d * 8)))],
            (i + 0.5) * dx,
            (j + 0.57) * dy,
          );
        }
      }
    return out.canvas;
  }
  function ink() {
    // Two inks. Smooth contours follow the reference stencil's hairline,
    // brows, nose, mouth, chin and bow tie rather than thresholding highlights.
    const out = layer();
    align(out);
    function fill(path, color = "#243f77") {
      out.fillStyle = color;
      out.fill(new Path2D(path), "evenodd");
    }
    fill(
      "M194 434L216 371L286 237L547 207L633 375L643 440Q664 507 612 545L580 552L567 574L577 703Q574 770 525 835L414 882L303 844L303 713L298 654Q267 632 253 551Q188 551 194 434Z",
      "#f7efd6",
    );
    fill(
      "M194 455L176 413L177 389L155 357L163 288L177 255L177 226L207 198L232 201L255 173L280 135L332 108L401 105Q440 69 457 95L457 119L481 123L496 104L527 130L562 146L605 189L646 227L665 246L661 282L675 314L673 350L692 370L675 390L651 453L638 450L633 426Q607 417 590 446L587 377L574 360L571 321L545 317L516 305L491 305Q473 335 447 313Q485 312 450 284L434 268L413 275Q396 256 381 276Q361 300 414 319L386 316L360 301Q294 299 260 319L243 350L287 343L316 337Q346 334 364 355L359 363L304 363L253 378L239 414L239 455ZM300 164L312 156L317 165L331 161L322 171L309 168ZM452 270Q470 270 474 285L456 283Z",
    );
    fill(
      "M415 361Q427 338 483 344Q525 348 545 364L514 362L470 363L444 367ZM272 415Q297 391 331 399L356 398L363 408L349 432L343 420L316 420L303 415L285 421ZM434 405L453 396L477 402Q504 394 527 415L511 419L490 417L475 424L459 415L449 435L440 428ZM353 497Q369 487 380 516Q350 518 353 497ZM407 502Q416 491 427 505L424 515Q410 520 407 502ZM321 566Q331 556 350 566L384 567L406 572L460 563Q478 563 472 578L447 580L427 587L405 586L390 581L350 582L360 599Q342 598 321 576ZM253 570Q271 617 301 641L308 701L297 704L290 655L270 632ZM322 660Q400 704 535 623Q488 695 375 702Q337 695 322 660ZM575 570L581 563L585 641L592 658L580 652Z",
    );
    fill(
      "M284 834Q286 813 308 823L386 855L429 862L522 823Q552 812 558 834L567 906Q561 937 523 927L443 903L400 904L323 937Q275 931 281 905Z",
    );
    return out.canvas;
  }
  const frames = [stipple(false), stipple(true), ink(), source.canvas];
  let width,
    height,
    index = 0,
    last = 0,
    start = 0,
    nextAt = 0,
    from = 0,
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
  function paint(t) {
    c.clearRect(0, 0, N, N);
    if (t >= 1) {
      c.drawImage(frames[index], 0, 0);
      return;
    }
    // Resolve horizontal strips in staggered groups, from the same source coordinates.
    const seam = (1.12 * t - 0.06) * N;
    for (let y = 0; y < N; y += 12) {
      let k = seam - y + Math.sin(y * 23.6) * 31;
      if (Math.abs(k) < 43) {
        const shift = Math.sin(y * 4.6) * 20 * (1 - Math.abs(k) / 43);
        c.drawImage(frames[k > 0 ? index : from], 0, y, N, 12, shift, y, N, 12);
      } else c.drawImage(frames[k > 0 ? index : from], 0, y, N, 12, 0, y, N, 12);
    }
    const line = c.createLinearGradient(0, seam - 50, 0, seam + 45);
    line.addColorStop(0, "#00000000");
    line.addColorStop(0.52, colors[index] + "69");
    line.addColorStop(1, "#00000000");
    c.fillStyle = line;
    c.fillRect(0, seam - 50, N, 95);
    c.fillStyle = colors[index];
    c.fillRect(0, seam, N, 2);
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
    if (t < 1) {
      pen.fillStyle = hue;
      pen.globalAlpha = 0.36;
      pen.fillRect(0, figure.offsetTop + (1.12 * t - 0.06) * figure.clientWidth, width, 1);
      pen.globalAlpha = 1;
    }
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
  function select(i, animate) {
    from = index;
    index = i;
    sync();
    start = animate ? performance.now() : 0;
    nextAt = performance.now() + 1800;
    if (!start) {
      paint(1);
      field(1);
    }
  }
  function tick(now) {
    if (!running || !inView || document.hidden) return;
    raf = requestAnimationFrame(tick);
    if (now - last < 30) return;
    phase += Math.min(60, now - last) / 1000;
    last = now;
    mouse += (aim - mouse) * 0.09;
    if (now > nextAt) select((index + 1) % 4, true);
    let t = start ? Math.min(1, Math.max(0, (now - start) / 455)) : 1;
    if (start) {
      paint(t);
      if (t === 1) start = 0;
    }
    field(t);
  }
  function plan() {
    cancelAnimationFrame(raf);
    select(index, false);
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
