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
  p.onpointermove = (e) => {
    if (
      e.pointerType === "mouse" &&
      matchMedia("(hover: hover) and (pointer: fine)").matches &&
      i !== current
    )
      selectPanel(i);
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
all(".jump select").forEach(
  (select) =>
    (select.onchange = (e) => {
      const id = e.currentTarget.value;
      if (id) {
        e.currentTarget.selectedIndex = 0;
        location.hash = id;
      }
    }),
);
const bar = one("header");
function updateHeader() {
  bar.classList.toggle("pinned", scrollY > 24);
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
// The cover is a stack of prints. Only the top print is a link in the tab order.
const stack = one(".stack"),
  prints = all(".print"),
  turn = all(".turn button");
let sheet = 0,
  gesture,
  suppressClick = false;
function rotatePrint(step) {
  const old = prints[sheet],
    refocus = document.activeElement === old;
  sheet = (sheet + step + prints.length) % prints.length;
  const next = prints[sheet];
  prints.forEach((el, i) => {
    el.getAnimations().forEach((a) => a.cancel());
    el.style.transform = "";
    el.dataset.level = (i - sheet + prints.length) % prints.length;
    el.inert = el !== next;
  });
  const position = one(".turn span");
  position.textContent = String(sheet + 1).padStart(2, "0") + " / " + prints.length;
  position.setAttribute(
    "aria-label",
    one("span", next).textContent + ", " + (sheet + 1) + " of " + prints.length,
  );
  if (refocus) next.focus({ preventScroll: true });
  if (!motion.matches || !step) return;
  const fly = step > 0 ? old : next;
  const from = gesture?.dx || 0;
  const frames = [
    { transform: "translateX(" + from + "px) rotate(" + (3 + from / 18) + "deg)", opacity: 1, zIndex: 6 },
    { transform: "translateX(-72%) rotate(-14deg)", opacity: 0, zIndex: 6 },
  ];
  if (step < 0) frames.reverse();
  fly.animate(frames, { duration: 330, easing: "cubic-bezier(.22,.73,.22,1)" });
}
turn.forEach((button, i) => (button.onclick = () => rotatePrint(i ? 1 : -1)));
one(".deck").onkeydown = (e) => {
  if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
  e.preventDefault();
  rotatePrint(e.key === "ArrowRight" ? 1 : -1);
};
stack.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  suppressClick = false;
  gesture = { id: e.pointerId, x: e.clientX, dx: 0 };
  prints[sheet].setPointerCapture(e.pointerId);
};
stack.onpointermove = (e) => {
  if (gesture?.id !== e.pointerId) return;
  const dx = (gesture.dx = e.clientX - gesture.x);
  if (Math.abs(dx) > 7) {
    suppressClick = true;
    stack.classList.add("dragging");
  }
  if (suppressClick && motion.matches)
    prints[sheet].style.transform = "translateX(" + dx + "px) rotate(" + (3 + dx / 18) + "deg)";
};
stack.onpointerup = stack.onpointercancel = (e) => {
  if (gesture?.id !== e.pointerId) return;
  if (e.type === "pointerup" && Math.abs(gesture.dx) > 34) rotatePrint(gesture.dx < 0 ? 1 : -1);
  else prints[sheet].style.transform = "";
  stack.classList.remove("dragging");
  gesture = null;
};
stack.addEventListener(
  "click",
  (e) => {
    if (suppressClick && e.detail) e.preventDefault();
    suppressClick = false;
  },
  true,
);

function choose(selector, run) {
  const buttons = all(selector + " button");
  buttons.forEach(
    (button, i) =>
      (button.onclick = () => {
        buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
        run(i);
      }),
  );
}
choose("#looks", (i) => {
  const img = one(".portrait img"),
    format = ["ink", "pixel", "type"][i];
  img.src = one(".portrait .zoom").href = "media/" + format + ".svg";
  img.alt = [
    "Henry in a bow tie, in blue ink",
    "A green pixel portrait of Henry",
    "Henry drawn in type on a rust background",
  ][i];
  one(".portrait figcaption").textContent = ["Portrait in ink", "Portrait in pixels", "Portrait in type"][
    i
  ];
  if (motion.matches) img.animate([{ opacity: 0.5 }, { opacity: 1 }], { duration: 170 });
});
choose("#voters", (i) => {
  all(".meter").forEach((meter, j) => {
    const value = i ? (j ? 1.77 : 100) : 50.1;
    one("span", meter).textContent = value + "%";
    meter.style.setProperty("--fraction", value / 100);
  });
  one("#judgment .sample p").textContent = i
    ? "As the group grows, majority accuracy approaches 100% in A and 1.77% in B."
    : "In either model, one person has a 50.1% chance of being right.";
});
choose("#example", (i) => {
  one("#syntax .sample p").textContent = i
    ? "“For each i in range ten print i”"
    : "“Def square x, return x times x”";
  one("#syntax code").textContent = i
    ? "for i in range(10):\n    print(i)"
    : "def square(x):\n    return x * x";
});
function show(hash, animate = false, focus = true) {
  const slug = hash.slice(1);
  const name = Object.hasOwn(aliases, slug) ? aliases[slug] : slug;
  const target = document.getElementById(name);
  const page = target?.closest("article, #overview > section") || one("#home");
  const destination = target && page.contains(target) ? target : page;
  const home = page.id === "home";
  if (modal.open) modal.close();
  detail = page.matches("article");
  all("video").forEach((v) => v.pause());
  document.body.classList.toggle("detail", detail);
  document.body.classList.toggle("cover", home);
  document.body.dataset.page = page.id;
  one("#overview").hidden = detail;
  one("#stories").hidden = !detail;
  all("article, #overview > section").forEach((el) => (el.hidden = el !== page));
  const currentTab = detail ? (page.classList.contains("study") ? "research" : "work") : page.id;
  all("nav a").forEach((a) => {
    if (a.hash === "#" + currentTab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const panelIndex = panels.findIndex((p) => p.hash === "#" + page.id);
  if (detail && panelIndex !== -1) selectPanel(panelIndex);
  if (!home) {
    const index = prints.findIndex((p) => p.hash === "#" + page.id);
    if (index !== -1) {
      sheet = index;
      rotatePrint(0);
    }
  }
  document.title = home
    ? "Henry Eckersley | Atlanta, Georgia"
    : one("h1", page).textContent + " | Henry Eckersley";
  if (focus) {
    destination.tabIndex = -1;
    destination.focus({ preventScroll: true });
  }
  scrollTo({
    top: destination === page ? 0 : destination.getBoundingClientRect().top + scrollY - bar.offsetHeight,
    behavior: "instant",
  });
  updateHeader();
  if (animate && motion.matches && !keyboard && destination === page && !home) {
    page.animate(
      [
        { opacity: 0.4, transform: "translateY(9px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 285, easing: "cubic-bezier(.19,.77,.19,1)" },
    );
    const image = one(".exhibit, .stage, .portrait", page);
    if (image)
      image.animate([{ clipPath: "inset(0 0 12% 0)" }, { clipPath: "inset(0 0 0 0)" }], {
        duration: 435,
        easing: "cubic-bezier(.25,.8,.15,1)",
      });
  }
}
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (a.hash !== location.hash) history.pushState(null, "", a.hash);
  // Carry the print into the matching project when the browser supports it.
  const target = document.getElementById(a.hash.slice(1));
  const to = target?.querySelector(".byline img, .portrait img");
  if (
    document.startViewTransition &&
    motion.matches &&
    !keyboard &&
    a.matches(".print, .pick, .software a") &&
    to &&
    (a.hash !== "#about" || innerWidth > 740)
  ) {
    const from = one("img", a);
    from.style.viewTransitionName = "artwork";
    const transition = document.startViewTransition(() => {
      from.style.viewTransitionName = "";
      show(a.hash, false);
      to.style.viewTransitionName = "artwork";
    });
    transition.finished.finally(() => {
      to.style.viewTransitionName = "";
      from.style.viewTransitionName = "";
    });
  } else show(a.hash, true);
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
    if (location.hash === "#contact") show(location.hash, false, false);
  },
  { once: true },
);
show(location.hash, false, false);
