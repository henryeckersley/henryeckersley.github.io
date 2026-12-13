const one = (s, el = document) => el.querySelector(s);
const all = (s, el = document) => Array.from(el.querySelectorAll(s));
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  minute: "2-digit",
});
function tick() {
  one("#clock").textContent = clock.format(new Date());
}
tick();
setInterval(tick, 15000);

const panels = all(".panel"),
  picks = all(".pick"),
  stage = one(".stage"),
  controls = all(".controls button");
let current = 0;
function selectPanel(index) {
  current = (index + panels.length) % panels.length;
  panels.forEach((item, i) => {
    const on = current === i;
    item.classList.toggle("active", on);
    item.inert = !on;
    picks[i].classList.toggle("active", on);
  });
  const active = panels[current];
  one(".count").textContent = String(current + 1).padStart(2, "0") + " / 06";
  one(".count").setAttribute(
    "aria-label",
    one("strong", active).textContent + ", " + (current + 1) + " of 6",
  );
  one(".active-name").textContent = one("span", active).textContent;
}
selectPanel(0);
controls.forEach((button, i) => (button.onclick = () => selectPanel(current + (i ? 1 : -1))));
picks.forEach((p, i) => {
  p.onfocus = () => selectPanel(i);
  p.onpointerenter = (e) => {
    if (e.pointerType === "mouse") selectPanel(i);
  };
});
one(".showcase").addEventListener("keydown", (e) => {
  if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
  e.preventDefault();
  selectPanel(current + (e.key === "ArrowRight" ? 1 : -1));
  if (stage.contains(e.target)) panels[current].focus({ preventScroll: true });
  if (e.target.closest(".pick")) picks[current].focus({ preventScroll: true });
});
let start = null,
  dragged = false;
stage.addEventListener(
  "touchstart",
  (e) => {
    dragged = false;
    start = e.touches.length === 1 ? e.touches[0] : null;
  },
  { passive: true },
);
stage.addEventListener(
  "touchend",
  (e) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    if (Math.abs(dx) > 38 && Math.abs(dx) > 1.4 * Math.abs(e.changedTouches[0].clientY - start.clientY)) {
      selectPanel(current + (dx < 0 ? 1 : -1));
      dragged = true;
    }
    start = null;
  },
  { passive: true },
);
stage.addEventListener("click", (e) => {
  if (dragged && e.detail) e.preventDefault();
  dragged = false;
});
const more = one(".all");
let expanded = false;
const search = one("input"),
  [format, year] = all("select"),
  items = all("#archive li");
const clean = (s) =>
  s
    .toLowerCase()
    .replace(/[’‘'“”".,:?!]/g, "")
    .trim();
function filter() {
  const words = clean(search.value).split(/\s+/);
  let count = 0;
  const filtered = !!(search.value.trim() || format.value || year.value);
  more.hidden = filtered;
  more.firstChild.textContent = expanded ? "Show fewer " : "Show all " + items.length + " ";
  more.setAttribute("aria-expanded", String(expanded));
  for (const row of items) {
    const date = one("time", row),
      text = clean([...one("a", row).children].map((x) => x.textContent).join(" "));
    row.hidden =
      !date.dateTime.startsWith(year.value) ||
      (format.value && row.dataset.type !== format.value) ||
      !words.every((w) => text.includes(w));
    if (!row.hidden) {
      count++;
      if (!filtered && !expanded && count > 6) row.hidden = true;
    }
  }
  one("#total").textContent = count + (count === 1 ? " entry" : " entries");
  one("#reset").hidden = !(search.value || format.value || year.value);
  one("#empty").hidden = !!count;
}
more.onclick = () => {
  expanded = !expanded;
  filter();
  if (!expanded) {
    one("#archive").scrollIntoView();
    one("#archive").focus({ preventScroll: true });
  } else one("a", items[6]).focus({ preventScroll: true });
};
search.oninput = format.onchange = year.onchange = filter;
one("#reset").onclick = () => {
  search.value = format.value = year.value = "";
  filter();
  search.focus();
};
filter();

const toggle = all(".switch button");
toggle.forEach(
  (button, n) =>
    (button.onclick = () => {
      toggle.forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
      const values = all("tbody tr").map((row, i) => {
        const cells = all("td", row).map((c) => Number(c.textContent.replace("−", "-")));
        const v = cells[0] + (n ? cells[n === 1 ? 1 : 3] : 0),
          mark = all(".datum:not(.labels)")[i];
        const rail = one(".axis", mark);
        rail.style.setProperty("--shift", (v - cells[0]) * 25 + "%");
        one(".value", mark).textContent = v.toFixed(2).replace("-", "−");
        return v - cells[0];
      });
      one("#summary").textContent =
        n === 0
          ? "All 14 means fell below zero with a neutral prompt."
          : (n === 1
              ? values.filter((v) => v > 0).length + " means shifted right with a conservative cue."
              : values.filter((v) => v < 0).length + " means shifted left with a liberal cue.") +
            " Hollow dots mark the neutral means.";
    }),
);

const exponent = one("#exponent");
function drawLorenz() {
  const v = Number(exponent.value),
    share = 100 * Math.pow(0.5, v);
  const path = Array.from(
    { length: 101 },
    (_, i) =>
      (i === 0 ? "M" : "L") +
      (35 + 2.95 * i).toFixed(2) +
      " " +
      (166 - 156 * Math.pow(i / 100, v)).toFixed(2),
  ).join(" ");
  one("#area").setAttribute("d", path + " Z");
  one("#curve").setAttribute("d", path);
  one("#share").setAttribute("cy", 166 - (156 * share) / 100);
  one("#power").textContent = v;
  one(".gini-label output").textContent = ((v - 1) / (v + 1)).toFixed(3);
  one("#giniResult").textContent = "The bottom half earns " + Number(share.toFixed(1)) + "% of income.";
}
exponent.oninput = drawLorenz;
drawLorenz();
one(".jump select").onchange = (e) => {
  const id = e.currentTarget.value;
  if (id) {
    e.currentTarget.selectedIndex = 0;
    location.hash = id;
  }
};
const bar = one("header");
function updateHeader() {
  bar.classList.toggle("pinned", scrollY > 24);
  if (detail) return;
  const section = all("#overview > section")
    .filter((el) => el.getBoundingClientRect().top < bar.offsetHeight + 100)
    .pop();
  if (section)
    all("nav a").forEach((a) => {
      if (a.hash === "#" + section.id) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
}
addEventListener("scroll", updateHeader, { passive: true });
const modal = one("dialog");
if (modal.showModal) {
  all("a.zoom").forEach((a) =>
    a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const photo = one("img", modal);
      photo.src = a.href;
      photo.alt = one("img", a).alt;
      one("figcaption", modal).textContent = one("figcaption", a.parentElement).textContent;
      modal.showModal();
    }),
  );
  modal.onclick = (e) => {
    if (e.target === modal || e.target.closest("button")) modal.close();
  };
}
const aliases = {
  index: "archive",
  projects: "work",
  resume: "about",
  experience: "about",
  education: "about",
  top: "home",
  "entry-research": "research",
  "entry-legicycle": "legicycle",
  "entry-film": "film",
  "entry-civic": "civic",
  "entry-journalism": "writing",
  "entry-journalism/flock": "flock",
  "entry-journalism/bender": "writing",
  entrance: "home",
};
let detail = false,
  keyboard = false;
addEventListener(
  "keydown",
  () => {
    keyboard = true;
    document.body.classList.add("keys");
  },
  true,
);
addEventListener(
  "pointerdown",
  () => {
    keyboard = false;
    document.body.classList.remove("keys");
  },
  true,
);
function show(hash, smooth = false, focus = true) {
  const slug = hash.slice(1),
    name = Object.hasOwn(aliases, slug) ? aliases[slug] : slug;
  const target = document.getElementById(name);
  const page = target?.closest("article, #overview > section") || one("#home");
  const destination = target && page.contains(target) ? target : page;

  if (modal.open) modal.close();
  const wasDetail = detail;
  detail = page.matches("article");
  all("video").forEach((v) => v.pause());
  document.body.classList.toggle("detail", detail);
  one("#overview").hidden = detail;
  one("#stories").hidden = !detail;
  all("article").forEach((a) => (a.hidden = a !== page));
  all("nav a").forEach((a) => {
    if (a.hash === (detail ? (page.id === "research" ? "#research" : "#work") : "#" + page.id))
      a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
  if (detail) selectPanel(panels.findIndex((p) => p.hash === "#" + page.id));
  document.title = detail
    ? one("h1", page).textContent + " | Henry Eckersley"
    : "Henry Eckersley | Atlanta, Georgia";
  if (focus) {
    destination.tabIndex = -1;
    destination.focus({ preventScroll: true });
  }
  const top =
    detail && destination === page
      ? 0
      : destination.getBoundingClientRect().top + scrollY - bar.offsetHeight;
  if (detail && destination === page && motion.matches && focus && !keyboard)
    page.animate(
      [
        { opacity: 0.3, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 220, easing: "cubic-bezier(.21,.78,.25,1)" },
    );
  scrollTo({
    top,
    behavior: smooth && !keyboard && !wasDetail && !detail && motion.matches ? "smooth" : "instant",
  });
}
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (a.hash !== location.hash) history.pushState(null, "", a.hash);
  show(a.hash, true);
});
document.addEventListener("keydown", (e) => {
  if (modal.open) return;
  if (e.key === "Escape" && detail) one(".story:not([hidden]) .storytop a").click();
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    one('nav a[href="#archive"]').click();
    search.focus({ preventScroll: true });
  }
});
history.scrollRestoration = "manual";
window.addEventListener("hashchange", () => show(location.hash));
window.addEventListener(
  "load",
  () => {
    if (location.hash) show(location.hash, false, false);
  },
  { once: true },
);
show(location.hash, false, false);
