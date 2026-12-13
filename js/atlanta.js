// A small perspective renderer. The street plane and each roof corner share a camera.
(() => {
  const scene = document.querySelector(".scene"),
    plane = scene.querySelector(".plane"),
    sky = scene.querySelector("#skyline"),
    traffic = scene.querySelector("#traffic"),
    ctx = sky.getContext("2d"),
    tc = traffic.getContext("2d"),
    pause = document.querySelector("#motion"),
    prefers = matchMedia("(prefers-reduced-motion: reduce)");
  let w,
    h,
    mobile,
    stopped = prefers.matches,
    frame = 0,
    last = 0,
    clock = 0,
    dirty = true;
  let seed = 9016;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  let aim = [0, 0],
    angle = [0, 0],
    paths = [];
  const towers = [];
  const light = ["#ffcf91", "#ffebbf", "#a7d8ff", "#88caff", "#ffd495"];
  function block(x, y, r, z, spire = false) {
    const windows = [[], []];
    const col = Math.max(2, Math.round(r / 2.35)),
      row = Math.floor(z / 2.5);
    for (let f = 0; f < 2; f++)
      for (let i = 0; i < row; i++) {
        const occupancy = random() * 0.85;
        for (let j = 0; j < col; j++)
          if (random() < occupancy)
            windows[f].push([
              j / col,
              i / row,
              light[Math.floor(random() * light.length)],
              0.25 + random() * 0.75,
            ]);
      }
    towers.push({ x, y, r, z, spire, windows, col, row });
  }
  // Simplified Downtown and Midtown skylines. Heights are exaggerated.
  for (const [x, y, r, z, s] of [
    [837, 355, 25, 169, 1],
    [841, 436, 23, 122, 0],
    [853, 470, 25, 106, 0],
    [846, 499, 24, 137, 0],
    [798, 475, 27, 117, 0],
    [824, 204, 26, 98, 0],
    [801, 257, 23, 98, 0],
    [774, 199, 19, 82, 0],
    [818, 543, 21, 83, 0],
    [885, 453, 26, 100, 0],
    [868, 327, 17, 79, 0],
    [902, 520, 23, 75, 0],
  ])
    block(x, y, r, z, s);
  for (let i = 0; i < 730; i++) {
    const center = i < 160 ? [825, 463] : i < 280 ? [838, 260] : [819, 435],
      base = i < 280 ? 104 : 305;
    const x = center[0] + (random() + random() - 1) * base * 1.4,
      y = center[1] + (random() + random() - 1) * base * 1.6,
      r = 4 + random() * 13;
    if (y < 138 || y > 827) continue;
    if (towers.some((t) => Math.abs(t.x - x) < (t.r + r) * 0.55 && Math.abs(t.y - y) < (t.r + r) * 0.55))
      continue;
    block(x, y, r, 4 + random() ** 2 * (i < 280 ? 69 : 21));
  }
  // Camera settles from a high aerial view. The same projection governs the
  // towers, route overlays and street plane, including during a change of focus.
  const flight = document.querySelector("#flight"),
    trail = flight.getContext("2d");
  const markers = [...document.querySelectorAll(".pin")];
  const ink = ["#ffc563", "#b5acff", "#94d9ff", "#79f8cc"];
  const bearings = [
    [-0.17, 0.07],
    [0.15, -0.06],
    [0.09, 0.04],
    [-0.12, -0.085],
  ];
  const stops = [
    [837, 355, 205],
    [885, 453, 100],
    [846, 499, 137],
    [818, 543, 83],
  ];
  let active = -1,
    approach = stopped ? 1 : 0,
    turn = 0,
    pitchBias = 0,
    focus = 0,
    streak = 0,
    horizon = [],
    origins = [],
    mapToScreen;
  function transit() {
    trail.clearRect(0, 0, w, h);
    if (!origins.length || !mapToScreen || (mobile && active < 0)) return;
    trail.save();
    for (let n = 0; n < 4; n++) {
      if (active !== -1 && active !== n) continue;
      const [endX, endY] = origins[n],
        [tx, ty] = horizon[n];
      const alpha = active === n ? 1 : 0.32;
      trail.globalAlpha = alpha * approach;
      trail.strokeStyle = ink[n];
      trail.lineWidth = active === n ? 1.55 : 0.8;
      const points = [
        [tx, ty],
        [tx - 28, ty - 36],
        [endX - 16, endY],
        [endX, endY],
      ];
      const at = (t) =>
        [0, 1].map((k) =>
          points.reduce((sum, p, i) => sum + p[k] * [1, 3, 3, 1][i] * t ** i * (1 - t) ** (3 - i), 0),
        );
      trail.beginPath();
      trail.moveTo(tx, ty);
      trail.bezierCurveTo(...points[1], ...points[2], endX, endY);
      trail.stroke();
      const u = (clock * 0.00036 + 0.24 * n) % 1;
      const [a, b] = at(u);
      trail.drawImage(glow, a - 6, b - 6, 12, 12);
      if (active !== n) continue;
      // Curved paths from street level to the selected rooftop.
      for (let j = 0; j < 9; j++) {
        const target = stops[n],
          theta = j * 2.4 + n,
          rad = 170 + 50 * (j % 4);
        const point = (t) =>
          mapToScreen(
            target[0] + Math.cos(theta) * rad * (1 - t),
            target[1] + Math.sin(theta) * rad * (1 - t),
            target[2] * t + Math.sin(Math.PI * t) * (70 + 16 * (j % 3)),
          );
        const head = Math.min(1, streak * 1.9 - j * 0.072),
          tail = Math.max(0, (streak - 1) * 1.4);
        if (head < 0 || tail >= 1) continue;
        trail.lineWidth = 0.85;
        trail.globalAlpha = 0.45;
        trail.beginPath();
        for (let i = 0; i <= 30; i++) trail.lineTo(...point(tail + ((head - tail) * i) / 30));
        trail.stroke();
        const [x, y] = point(head);
        trail.globalAlpha = 0.95;
        trail.drawImage(glow, x - 6, y - 6, 12, 12);
      }
    }
    trail.restore();
  }
  function render() {
    const q = (1 - approach) ** 3;
    const s =
      (mobile ? Math.max(w / 850, h / 535) : Math.max(w / 1040, h / 548)) * (1 - q * 0.38 + focus * 0.083);
    const theta = -0.37 + angle[0] * 0.16 + q * 0.57 + turn,
      co = Math.cos(theta),
      si = Math.sin(theta);
    const pitch = 0.85 + angle[1] * 0.074 - q * 0.59 + pitchBias,
      cos = Math.cos(pitch),
      sin = Math.sin(pitch);
    const cx = mobile ? w * 0.79 : w * 0.627,
      cy = mobile ? h * 0.69 : h * 0.59;
    const k = 1 / 1260;
    // Coordinates in the 1400 by 900 Census map plane.
    const X = -830 * co + 435 * si,
      Y = -830 * si - 435 * co;
    const x = (a, b) => s * a - cx * k * sin * b,
      y = (b) => (s * cos - cy * k * sin) * b;
    plane.style.transform =
      "matrix3d(" +
      [
        x(co, si),
        y(si),
        0,
        -k * sin * si,
        x(-si, co),
        y(co),
        0,
        -k * sin * co,
        0,
        0,
        1,
        0,
        cx + x(X, Y),
        cy + y(Y),
        0,
        1 - k * sin * Y,
      ].join(",") +
      ")";
    function project(u, v, z) {
      const b = si * u + co * v + Y,
        scale = s / (1 - k * (sin * b + cos * z));
      return [cx + scale * (co * u - si * v + X), cy + scale * (cos * b - sin * z)];
    }
    mapToScreen = project;
    horizon = stops.map((s) => project(...s));
    ctx.clearRect(0, 0, w, h);
    function paint(vertices, fill, edge) {
      ctx.beginPath();
      ctx.moveTo(...vertices[0]);
      for (let i = 1; i < vertices.length; i++) ctx.lineTo(...vertices[i]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }
    for (const t of towers) t.depth = t.x * si + t.y * co;
    towers.sort((a, b) => a.depth - b.depth);
    for (const t of towers) {
      const { x: u, y: v, r, z, windows, spire, col, row } = t;
      const [mx, my] = project(u, v, 0);
      if (mx < -80 || mx > w + 70 || my < -10 || my > h + z * 3) continue;
      const a = r * 0.5,
        corners = [
          [-a, -a],
          [a, -a],
          [a, a],
          [-a, a],
        ];
      const top = corners.map(([i, j]) => project(u + i, v + j, z)),
        base = corners.map(([i, j]) => project(u + i, v + j, 0));
      // The Westin's cylindrical facade breaks up the downtown grid.
      if (u === 846 && v === 499) {
        const roof = project(u, v, z),
          radius = (top[1][0] - top[0][0]) * 0.57;
        const cylinder = ctx.createLinearGradient(roof[0] - radius, 0, roof[0] + radius, 0);
        for (const [stop, c] of [
          [0, "#0a1424"],
          [0.34, "#193475"],
          [0.6, "#0b2149"],
          [0.93, "#050e20"],
          [1, "#204c88"],
        ])
          cylinder.addColorStop(stop, c);
        const yy = my - roof[1];
        for (let rowIndex = 0; rowIndex < 64; rowIndex++) {
          const t = (63 - rowIndex) / 63,
            xx = roof[0] + (mx - roof[0]) * t,
            y0 = roof[1] + t * yy;
          ctx.fillStyle = cylinder;
          ctx.beginPath();
          ctx.ellipse(xx, y0, radius, radius * 0.57, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = rowIndex > 60 ? 1.6 : 0.9;
          ctx.strokeStyle = rowIndex > 60 ? "#ffe2a4" : rowIndex % 5 ? "#41629b" : "#a9c5f2";
          ctx.beginPath();
          ctx.ellipse(xx, y0, radius, radius * 0.57, 0, 0, Math.PI);
          ctx.stroke();
        }
        continue;
      }
      for (let f = 0; f < 2; f++) {
        const l = f === 0 ? 3 : 0,
          rt = f === 0 ? 2 : 3,
          A = top[l],
          B = top[rt],
          D = base[l],
          C = base[rt];
        paint([A, B, C, D], f ? "#081731" : "#102750", "#2b537a");
        if (z < 8) continue;
        const ww = Math.max(0.75, (Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.45) / col);
        const wh = Math.max(0.8, ((D[1] - A[1]) * 0.35) / row);
        for (const [j, i, c, alpha] of windows[f]) {
          const e = j + 0.3 / col,
            g = i + 0.36 / row;
          ctx.globalAlpha = alpha * (f ? 0.57 : 0.9);
          ctx.fillStyle = c;
          ctx.fillRect(
            (A[0] * (1 - e) + B[0] * e) * (1 - g) + (D[0] * (1 - e) + C[0] * e) * g,
            (A[1] * (1 - e) + B[1] * e) * (1 - g) + (D[1] * (1 - e) + C[1] * e) * g,
            ww,
            wh,
          );
        }
        ctx.globalAlpha = 1;
      }
      if (z > 72) {
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = i === 3 ? "#8cbbfdad" : "#7597c44f";
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(...base[i]);
          ctx.lineTo(...top[i]);
          ctx.stroke();
        }
        ctx.strokeStyle = "#a1cdffd9";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(...top[3]);
        ctx.lineTo(...top[2]);
        ctx.stroke();
      }
      paint(top, "#163466", z > 72 ? "#a5d0ff" : "#37587b");
      if (spire) {
        const peak = project(u, v, z + 21);
        const glow = ctx.createRadialGradient(...peak, 0, ...peak, 51);
        glow.addColorStop(0, "#ffb26244");
        glow.addColorStop(1, "#ffbc6500");
        ctx.fillStyle = glow;
        ctx.fillRect(peak[0] - 51, peak[1] - 51, 102, 102);
        for (let j = 0; j < 4; j++)
          paint([top[j], top[(j + 1) % 4], peak], j % 2 ? "#aa6224" : "#f7b055", "#ffe4ac");
        ctx.strokeStyle = "#ffe8ba";
        ctx.lineWidth = 0.75;
        for (let t = 0.08; t <= 1; t += 0.14) {
          ctx.beginPath();
          for (const [x1, y1] of top) ctx.lineTo(peak[0] * (1 - t) + x1 * t, peak[1] * (1 - t) + y1 * t);
          ctx.closePath();
          ctx.stroke();
        }
        const tip = project(u, v, z + 36);
        ctx.beginPath();
        ctx.moveTo(...peak);
        ctx.lineTo(...tip);
        ctx.strokeStyle = "#ffe0a3";
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = "#ff795c";
        ctx.fillRect(tip[0] - 1.4, tip[1] - 1.4, 2.8, 2.8);
      }
    }
  }
  function resize() {
    w = scene.clientWidth;
    h = scene.clientHeight;
    mobile = w <= 760;
    const d = Math.min(2, devicePixelRatio);
    sky.width = w * d;
    sky.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    flight.width = w * d;
    flight.height = h * d;
    trail.setTransform(d, 0, 0, d, 0, 0);
    const bounds = scene.getBoundingClientRect();
    origins = markers.map((el) => {
      const r = el.querySelector(".beacon").getBoundingClientRect();
      return [r.left + r.width / 2 - bounds.left, r.top + r.height / 2 - bounds.top];
    });
    render();
  }
  const glow = document.createElement("canvas");
  glow.width = glow.height = 24;
  const pen = glow.getContext("2d"),
    grad = pen.createRadialGradient(12, 12, 0, 12, 12, 12);
  grad.addColorStop(0, "#fffbe3");
  grad.addColorStop(0.2, "#ffcf81");
  grad.addColorStop(0.45, "#ffac4f55");
  grad.addColorStop(1, "#ffad5000");
  pen.fillStyle = grad;
  pen.fillRect(0, 0, 24, 24);
  tc.setTransform(1800 / 1400, 0, 0, 1157 / 900, 0, 0);
  tc.globalCompositeOperation = "lighter";
  function lights() {
    tc.clearRect(0, 0, 1400, 900);
    for (const { points, length, speed, offset } of paths) {
      let d = (offset + clock * speed) % length;
      for (let i = 1; i < points.length; i++) {
        let [x, y, dist] = points[i],
          a = points[i - 1];
        if (d > dist) {
          d -= dist;
          continue;
        }
        const t = d / dist,
          size = 6.4;
        tc.drawImage(glow, a[0] + (x - a[0]) * t - size / 2, a[1] + (y - a[1]) * t - size / 2, size, size);
        break;
      }
    }
  }
  fetch("/media/routes.json")
    .then((r) => r.json())
    .then((data) => {
      for (const [kind, , points] of data) {
        let length = 0;
        for (let i = 1; i < points.length; i++) {
          const p = points[i],
            q = points[i - 1];
          p[2] = Math.hypot(p[0] - q[0], p[1] - q[1]) || 0.01;
          length += p[2];
        }
        for (let n = 0; n < Math.min(12, length / 47); n++)
          paths.push({
            points,
            length,
            speed: (kind + 1) * 0.0045 + random() * 0.009,
            offset: random() * length,
          });
      }
      lights();
    })
    .catch(() => {});
  function loop(now) {
    if (stopped || document.hidden) return;
    frame = requestAnimationFrame(loop);
    if (now - last < 32) return;
    const delta = Math.min(85, now - last);
    clock += delta;
    if (approach < 1) {
      approach = Math.min(1, approach + delta / 2100);
      dirty = true;
    }
    const [x, y] = bearings[active] || [0, 0];
    if (active >= 0) streak += delta / 1250;
    if (
      Math.abs(x - turn) > 0.001 ||
      Math.abs(y - pitchBias) > 0.001 ||
      Math.abs(focus - Number(active >= 0)) > 0.001
    ) {
      const k = 1 - Math.exp(-delta / 265);
      turn += (x - turn) * k;
      pitchBias += (y - pitchBias) * k;
      focus += (Number(active >= 0) - focus) * k;
      dirty = true;
    }
    last = now;
    lights();
    if (!dirty) {
      transit();
      return;
    }
    dirty = false;
    for (let i = 0; i < 2; i++) {
      angle[i] += (aim[i] - angle[i]) * 0.12;
      if (Math.abs(aim[i] - angle[i]) > 0.003) dirty = true;
    }
    render();
    transit();
  }
  function play(value) {
    cancelAnimationFrame(frame);
    stopped = !value;
    pause.querySelector("span").textContent = stopped ? "Play motion" : "Pause motion";
    pause.classList.toggle("off", stopped);
    if (stopped) {
      approach = 1;
      active = -1;
      focus = turn = pitchBias = 0;
      render();
      trail.clearRect(0, 0, w, h);
    }
    if (!stopped) frame = requestAnimationFrame(loop);
  }
  markers.forEach((pin, i) => {
    function track() {
      if (!stopped && active !== i) {
        active = i;
        streak = 0;
        dirty = true;
      }
    }
    function release() {
      if (active === i) {
        active = -1;
        dirty = true;
      }
    }
    pin.onpointerenter = pin.onfocus = track;
    pin.onpointerleave = pin.onblur = release;
    pin.addEventListener("click", () => {
      if (!stopped) {
        const r = pin.querySelector(".beacon").getBoundingClientRect();
        document.documentElement.style.setProperty("--target", r.left + "px " + r.top + "px");
      }
    });
  });
  document.fonts.ready.then(resize);
  window.addEventListener("pointermove", (e) => {
    if (stopped || mobile || e.pointerType !== "mouse") return;
    aim = [e.clientX / w - 0.5, e.clientY / h - 0.5];
    dirty = true;
  });
  new ResizeObserver(resize).observe(scene);
  document.addEventListener("visibilitychange", () => play(!stopped));
  prefers.addEventListener("change", () => play(!prefers.matches));
  pause.hidden = false;
  pause.onclick = () => play(stopped);
  resize();
  play(!stopped);
  const info = document.querySelector("dialog");
  document.querySelector("#credits").onclick = () => info.showModal();
  info.onclick = (e) => {
    if (e.target === info || e.target.closest(".close")) info.close();
  };
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });
  function update() {
    document.querySelector("#clock").textContent = time.format(new Date());
  }
  update();
  setInterval(update, 15000);
})();
