const get = (s) => document.querySelector(s);
const clock = get("time");
const formatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  minute: "2-digit",
});
function time() {
  clock.textContent = formatter.format(new Date());
}
time();
setInterval(time, 15000);

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const shots = [...document.querySelectorAll(".shot")],
  links = [...document.querySelectorAll(".places a")],
  entries = [...document.querySelectorAll("article")];
let current = 0,
  paused = reduced.matches || !!navigator.connection?.saveData;
const body = document.body;
function sync() {
  body.classList.toggle("paused", paused);
  get("#motion").setAttribute("aria-label", paused ? "Play motion" : "Pause motion");
  get("#motion").title = get("#motion").getAttribute("aria-label");
  shots.forEach((shot, i) => {
    const v = shot.querySelector("video");
    if (!v) return;
    if (i !== current || paused || document.hidden) {
      v.pause();
      return;
    }
    if (!v.src) {
      const small = matchMedia("(max-width:760px)").matches && v.dataset.film === "dawn";
      v.src = "/media/" + v.dataset.film + (small ? "-small" : "") + ".mp4";
      v.muted = true;
      v.onplaying = () => v.classList.add("ready");
    }
    v.play().catch((e) => {
      if (e.name === "AbortError" || document.hidden || current !== i) return;
      paused = true;
      sync();
    });
  });
}
get(".settings").hidden = false;
get("#motion").onclick = () => {
  paused = !paused;
  sync();
};
document.addEventListener("visibilitychange", sync);
window.addEventListener("pageshow", sync);
reduced.onchange = () => {
  paused = reduced.matches;
  sync();
};
sync();
const start = get("#start"),
  viewer = get("#selection"),
  next = get("#next");
start.hidden = false;
function display(which) {
  const prev = current;
  current = which;
  const open = current > 0;
  body.classList.toggle("showing", open);
  get("#home").hidden = open;
  viewer.hidden = !open;
  if (open) get("#position").textContent = "0" + current + " / 04";
  entries.forEach((entry, i) => {
    entry.hidden = i + 1 !== current;
    links[i].classList.toggle("selected", !entry.hidden);
  });
  shots.forEach((shot, i) => shot.classList.toggle("active", i === current));
  if (!prev && open) next.focus({ preventScroll: true });
  if (prev && !open) start.focus({ preventScroll: true });
  sync();
}
function step(delta) {
  const retain = document.activeElement.closest("article");
  display(((current - 1 + delta + entries.length) % entries.length) + 1);
  if (retain) entries[current - 1].querySelector("a").focus({ preventScroll: true });
}
start.onclick = () => display(1);
get("#close").onclick = () => display(0);
get("#back").onclick = () => step(-1);
next.onclick = () => step(1);
document.addEventListener("keydown", (e) => {
  if (!current || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === "Escape") display(0);
  else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    step(e.key === "ArrowRight" ? 1 : -1);
  }
});
let down;
get("main").addEventListener(
  "touchstart",
  (e) => {
    down = e.touches.length === 1 ? e.touches[0] : null;
  },
  { passive: true },
);
get("main").addEventListener(
  "touchend",
  (e) => {
    if (!current || !down || e.touches.length || window.visualViewport?.scale > 1) return;
    const t = e.changedTouches[0],
      dx = t.clientX - down.clientX,
      dy = t.clientY - down.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) step(-Math.sign(dx));
    down = null;
  },
  { passive: true },
);
