// Every URL is a real page. The controls below enhance its static figures and index.
const $ = (query, scope = document) => scope.querySelector(query);
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
function attachIncomeModel(range) {
  const chart = range.closest(".lorenz");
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
switchFigure(document.querySelectorAll("#example button"), (loop) => {
  $("#syntax .sample p").textContent = loop
    ? "“For each i in range ten print i”"
    : "“Def square x, return x times x”";
  $("#syntax code").textContent = loop
    ? "for i in range(10):\n    print(i)"
    : "def square(x):\n    return x * x";
});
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
  const apply = () => {
    const terms = normalize(search.value).split(/\s+/);
    let shown = 0;
    entries.forEach(({ el, words }) => {
      const { medium, year: published } = el.dataset;
      const visible =
        (!format.value || medium === format.value) &&
        (!year.value || published === year.value) &&
        terms.every((term) => words.includes(term));
      el.hidden = !visible;
      shown += Number(visible);
    });
    $("#empty").hidden = shown > 0;
    $("#total").textContent = shown === 1 ? "1 entry" : shown + " entries";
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
  window.addEventListener("pageshow", apply);
  apply();
}
if ($("#archive")) indexPublications($("#archive"));
if ($(".zoom") && window.HTMLDialogElement) {
  const modal = document.createElement("dialog");
  modal.className = "zoomed";
  modal.setAttribute("aria-label", "Enlarged photograph");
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
  });
  modal.onclick = (event) => {
    if (event.target === modal || event.target.closest("button")) modal.close();
  };
}
