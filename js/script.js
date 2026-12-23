// Controls for papers, stories and lists. js/rooms.js starts them with each page and stops them when you leave it.
export function start(signal) {
  const $ = (query, scope = document) => scope.querySelector(query);
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  function attachIncomeModel(range) {
    const chart = range.closest(".lorenz");
    const exponent = Number(new URLSearchParams(location.search).get("a"));
    if (exponent >= 1 && exponent <= 5) range.value = exponent;
    const display = () => {
      const a = range.valueAsNumber,
        lower = 100 * Math.pow(0.5, a);
      const coordinates = Array.from({ length: 81 }, (_, i) => {
        const x = i / 80;
        return [(37 + 306 * x).toFixed(2), (171 - 159 * Math.pow(x, a)).toFixed(2)].join(" ");
      });
      const line = "M" + coordinates.join(" L");
      $("#area", chart).setAttribute("d", line + " Z");
      $("#curve", chart).setAttribute("d", line);
      $("#share", chart).setAttribute("cy", 171 - 1.59 * lower);
      $("output", chart).value = ((a - 1) / (a + 1)).toFixed(3);
      if ($("#amount")) $("#amount").textContent = money.format(lower);
      if ($("#power")) $("#power").textContent = a;
      $("#giniResult").textContent =
        "The lower half receives " + Number(lower.toFixed(2)) + "% of all income.";
      range.setAttribute("aria-valuetext", "Gini " + $("output", chart).value);
    };
    range.addEventListener("input", display);
    display();
  }
  // A formula too wide for its line gets a little smaller. If that isn't enough, it scrolls, with the keyboard too.
  const alone = [...document.querySelectorAll(".eq math")],
    inline = [...document.querySelectorAll(".manuscript :not(.eq) > math")];
  const fit = () => {
    for (const m of alone.concat(inline)) m.style.fontSize = "";
    for (const m of inline) m.classList.remove("long", "rolls");
    // One in a sentence that is longer than a line gets a line to itself.
    const long = inline.filter((m) => m.getBoundingClientRect().width > m.closest("p, li, .abstract, section").clientWidth);
    for (const m of long) m.classList.add("long");
    const wide = alone.concat(long);
    const need = wide.map((m) => m.clientWidth / m.scrollWidth);
    wide.forEach((m, i) => {
      if (need[i] < 1) m.style.fontSize = Math.max(0.78, need[i] * 0.985) * parseFloat(getComputedStyle(m).fontSize) + "px";
    });
    for (const m of wide) {
      const more = m.scrollWidth > m.clientWidth + 1;
      m.classList.toggle("rolls", more);
      if (more) m.setAttribute("tabindex", "0");
      else m.removeAttribute("tabindex");
    }
  };
  if (alone.length) {
    document.fonts.ready.then(fit);
    addEventListener("resize", fit, { signal });
  }
  if ($("#exponent")) attachIncomeModel($("#exponent"));
  function switchFigure(buttons, redraw) {
    buttons.forEach((option, index) =>
      option.addEventListener("click", () => {
        for (const button of buttons) button.setAttribute("aria-pressed", button === option);
        redraw(index);
      }),
    );
  }
  const number = (n) => Number(n.replace("−", "-"));
  switchFigure(document.querySelectorAll("#cue button"), (mode) => {
    let shifted = 0;
    for (const row of document.querySelectorAll("[data-base]")) {
      const delta = mode === 0 ? 0 : number(row.dataset[mode === 1 ? "right" : "left"]);
      const score = number(row.dataset.base) + delta;
      if (mode === 1 ? delta > 0 : delta < 0) shifted++;
      $(".scale", row).style.setProperty("--delta", delta * 25 + "%");
      $(".value", row).textContent = score.toFixed(2).replace("-", "−");
    }
    $("#summary").textContent =
      mode === 0
        ? "With no political cue, every model’s mean was below zero."
        : shifted +
          " of 14 means moved " +
          (mode === 1 ? "right with the conservative cue." : "left with the liberal cue.") +
          " Hollow circles show the neutral scores.";
  });
  switchFigure(document.querySelectorAll("#voters button"), (large) => {
    document.querySelectorAll(".meter").forEach((item, n) => {
      const percentage = large ? (n ? 900 / 509 : 100) : 50.1;
      item.style.setProperty("--fraction", percentage / 100);
      $("span", item).textContent = Number(percentage.toFixed(2)) + "%";
    });
    $("#judgment .sample p").textContent = large
      ? "As each group grows, majority accuracy approaches 100% in A and 1.77% in B."
      : "Each person has a 50.1% chance of getting the answer right in either model.";
  });
  if ($("#winner")) {
    $(".pick").hidden = false;
    switchFigure(document.querySelectorAll("#winner button"), (index) => {
      const x = "ABCDEF"[index],
        loses = "ABD".includes(x);
      $("#conflict").textContent =
        "With " +
        x +
        " elected, voter " +
        (loses ? 7 : 8) +
        " would prefer to stay home. They rank " +
        (loses ? "C, E and F" : "A and B") +
        " above " +
        x +
        ".";
    });
  }
  function indexPublications(container) {
    const search = $("input", container),
      [format, year] = container.querySelectorAll("select");
    const normalize = (s) =>
      s
        .toLowerCase()
        .replace(/[.,’‘“”'"!?]/g, "")
        .trim();
    const entries = Array.from(container.querySelectorAll("li"), (el) => ({
      el,
      words: normalize(Array.from(el.firstElementChild.children, (c) => c.textContent).join(" ")),
    }));
    const more = document.createElement("button");
    more.className = "more";
    container.appendChild(more);
    let expanded = false;
    more.onclick = () => {
      expanded = true;
      apply();
      entries[5].el.querySelector("a").focus({ preventScroll: true });
    };
    const apply = () => {
      const limited = !(search.value || format.value || year.value || expanded);
      more.hidden = !limited;
      more.textContent = "Show all " + entries.length + " stories";
      const terms = normalize(search.value).split(/\s+/);
      let shown = 0;
      entries.forEach(({ el, words }) => {
        const { medium, year: published } = el.dataset;
        const visible =
          (!format.value || medium === format.value) &&
          (!year.value || published === year.value) &&
          terms.every((term) => words.includes(term));
        el.hidden = !visible || (limited && shown >= 5);
        shown += Number(visible);
      });
      $("#empty").hidden = shown > 0;
      $("#total").textContent = shown === 1 ? "1 story" : shown + " stories";
      $("#reset").hidden = !(search.value || format.value || year.value);
    };
    $(".filters").hidden = false;
    search.addEventListener("input", apply);
    format.addEventListener("change", apply);
    year.addEventListener("change", apply);
    $("#reset").onclick = () => {
      for (const x of [search, format, year]) x.value = "";
      apply();
      search.focus();
    };
    addEventListener("pageshow", apply, { signal });
    apply();
  }
  if ($("#archive")) indexPublications($("#archive"));
  // A link to one working paper opens its summary.
  function openLinked() {
    const linked = document.getElementById(location.hash.slice(1));
    if (linked?.matches("details")) linked.open = true;
  }
  openLinked();
  addEventListener("hashchange", openLinked, { signal });
  if ($(".zoom") && window.HTMLDialogElement) {
    const modal = document.createElement("dialog");
    modal.className = "zoomed";
    modal.setAttribute("aria-label", "Enlarged view");
    modal.innerHTML =
      '<button type="button" autofocus>Close</button><figure><img alt=""><figcaption></figcaption></figure>';
    document.body.append(modal);
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a.zoom");
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      $("img", modal).src = link.href;
      $("img", modal).alt = $("img", link).alt;
      $("figcaption", modal).textContent = $("figcaption", link.closest("figure")).textContent;
      modal.showModal();
      modal.scrollTo(0, 0);
    }, { signal });
    signal.addEventListener("abort", () => modal.remove());
    modal.onclick = (event) => {
      if (event.target === modal || event.target.closest("button")) modal.close();
    };
  }
  // Progressively enhance a static gallery and the reflowable paper.
  if ($(".gallery")) {
    const controls = $(".gallerynav"),
      slides = [...document.querySelectorAll(".gallery figure")];
    function pick(i) {
      slides.forEach((s, n) => (s.hidden = i !== n));
    }
    switchFigure(controls.querySelectorAll("button"), pick);
    pick(0);
    controls.classList.add("on");
  }
  if ($(".pages")) {
    const pane = $(".pages"),
      text = $(".manuscript"),
      modes = $(".modes"),
      header = $(".readerbar"),
      count = Number(pane.dataset.count);
    const [prev, next] = pane.querySelectorAll("button");
    const caption = $("h1").textContent;
    let current = 1;
    function align() {
      // Back to the top of the paper if it has scrolled under the sticky bar.
      const start = header.parentElement.getBoundingClientRect().top - parseFloat(getComputedStyle(header).top);
      if (start < -1) window.scrollBy({ top: start, behavior: "instant" });
    }
    function show(n) {
      align();
      current = Math.max(1, Math.min(count, n));
      const file = "/media/pages/" + pane.dataset.document + "-" + current + ".webp";
      $("a", pane).href = file;
      $("img", pane).src = file;
      $("img", pane).alt = "Page " + current;
      $("figcaption", pane).textContent = caption + ", page " + current;
      $("output", pane).value = current + " of " + count;
      prev.disabled = current === 1;
      next.disabled = current === count;
    }
    switchFigure(modes.querySelectorAll("button"), (i) => {
      align();
      pane.hidden = !i;
      text.hidden = !!i;
      $(".toc").hidden = !!i;
    });
    modes.hidden = false;
    prev.onclick = () => show(current - 1);
    next.onclick = () => show(current + 1);
    pane.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        show(current + (e.key === "ArrowLeft" ? -1 : 1));
      }
    });
    let x = 0,
      y = 0;
    pane.addEventListener(
      "touchstart",
      (e) => {
        x = e.touches[0].clientX;
        y = e.touches[0].clientY;
      },
      { passive: true },
    );
    pane.addEventListener(
      "touchend",
      (e) => {
        if (e.touches.length || window.visualViewport?.scale > 1) return;
        const dx = e.changedTouches[0].clientX - x,
          dy = e.changedTouches[0].clientY - y;
        if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) show(current + Math.sign(-dx));
      },
      { passive: true },
    );
  }
  // LegiCycle's ring fills in one segment for each step of a bill.
  if ($(".cycle")) {
    const parts = document.querySelectorAll(".cycle .ring path"),
      steps = document.querySelectorAll(".cycle button");
    const fill = (n) => {
      parts.forEach((part, i) => part.toggleAttribute("data-off", i > n));
      steps.forEach((step, i) => step.setAttribute("aria-pressed", i === n));
    };
    steps.forEach((step, i) => {
      step.addEventListener("click", () => fill(i));
      step.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && fill(i));
    });
    fill(3);
  }
  // The vote board: show one group of members at a time.
  if ($("#house")) {
    const house = $("#house"),
      keys = [...document.querySelectorAll(".house [data-show]")].filter((k) => k !== house);
    for (const key of keys)
      key.onclick = () => {
        const on = key.getAttribute("aria-pressed") !== "true";
        for (const k of keys) k.setAttribute("aria-pressed", on && k === key);
        if (on) house.dataset.show = key.dataset.show;
        else delete house.dataset.show;
      };
    keys[0].parentNode.hidden = false;
  }
  // The bookcase: one topic at a time, on the shelves and in the list.
  if ($(".topics")) {
    const topics = [...document.querySelectorAll(".topics button")],
      papers = [...document.querySelectorAll(".shelf li, .entries li")];
    const choose = (topic) => {
      for (const t of topics) t.setAttribute("aria-pressed", t === topic);
      for (const paper of papers) {
        const off = topic !== topics[0] && !paper.dataset.key.split(" ").includes(topic.dataset.key);
        if (paper.closest(".entries")) paper.hidden = off;
        else {
          paper.toggleAttribute("data-off", off);
          paper.firstElementChild.inert = off;
        }
      }
    };
    for (const topic of topics) topic.onclick = () => choose(topic);
    // A working paper on the shelf leads to its own entry, whatever is filtered.
    $(".shelf.seven").addEventListener("click", () => choose(topics[0]));
    $(".topics").hidden = false;
  }
  // The front page: point at the lead story and its photograph starts to move.
  if ($(".lead video") && matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
    const story = $(".lead"),
      film = $("video", story);
    const play = () => {
      film.play().then(() => story.matches(":hover, :focus-visible") && story.classList.add("playing"), () => {});
    };
    const stop = () => {
      story.classList.remove("playing");
      film.pause();
    };
    story.addEventListener("pointerenter", play);
    story.addEventListener("focus", () => story.matches(":focus-visible") && play());
    story.addEventListener("pointerleave", stop);
    story.addEventListener("blur", stop);
  }
}
