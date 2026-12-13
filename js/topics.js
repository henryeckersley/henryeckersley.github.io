const topics = document.querySelector(".topics");
const options = [...topics.querySelectorAll("button")];
const list = document.querySelectorAll("#papers li");
function filter() {
  const active = options.find((button) => button.dataset.topic === location.hash.slice(1)) || options[0];
  options.forEach((button) => button.setAttribute("aria-pressed", button === active));
  let count = 0;
  list.forEach((row) => {
    row.hidden = active !== options[0] && !row.dataset.topic.split(" ").includes(active.dataset.topic);
    if (!row.hidden) count++;
  });
  document.querySelector("#total").textContent = count + (count === 1 ? " result" : " results");
}
options.forEach((button) =>
  button.addEventListener("click", () => {
    const fragment = button === options[0] ? "" : "#" + button.dataset.topic;
    if (fragment !== location.hash)
      history.pushState(null, "", location.pathname + location.search + fragment);
    filter();
  }),
);
topics.hidden = false;
filter();
window.addEventListener("hashchange", filter);
window.addEventListener("popstate", filter);

// L(x) = x^a. The horizontal midpoint is the lower half of earners.
const range = document.querySelector("#model");
const curve = document.querySelector(".focusCurve"),
  point = document.querySelector(".datum");
function graph(a) {
  const amount = 100 * Math.pow(0.5, a);
  const percent = Number(amount.toFixed(2)) + "%";
  curve.setAttribute(
    "d",
    Array.from(
      { length: 101 },
      (_, i) => (i ? "L" : "M") + i * 10 + " " + (360 * (1 - Math.pow(i / 100, a))).toFixed(2),
    ).join(" "),
  );
  point.style.height = amount + "%";
  point.firstElementChild.textContent = percent;
  document.querySelector("#outcome b").textContent = percent;
  const gini = ((a - 1) / (a + 1)).toFixed(3);
  document.querySelector(".experiment output").value = gini;
  range.setAttribute("aria-valuetext", gini + ", bottom half earns " + percent);
}
document.querySelector(".labControl").hidden = false;
range.oninput = () => graph(range.valueAsNumber);
const link = document.querySelector(".figureName a");
function carry() {
  link.href = "/policy/gini/?a=" + range.valueAsNumber;
}
range.addEventListener("input", carry);
window.addEventListener("pageshow", () => {
  graph(range.valueAsNumber);
  carry();
});
// Direct manipulation of the same point that the range control moves.
const traces = document.querySelector(".traces");
let held = null;
point.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  const rect = traces.getBoundingClientRect();
  held = { height: rect.height, y: e.clientY, share: Math.pow(0.5, range.valueAsNumber) };
  point.setPointerCapture(e.pointerId);
};
point.onpointermove = (e) => {
  if (!held || !e.isPrimary) return;
  const f = Math.min(0.5, Math.max(1 / 32, held.share + (held.y - e.clientY) / held.height));
  range.value = Math.log(f) / Math.log(0.5);
  range.dispatchEvent(new Event("input"));
};
point.onlostpointercapture = () => (held = null);
