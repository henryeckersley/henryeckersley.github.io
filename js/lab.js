// Product engines from FirstVote 9f05b9a, Civic Optics d3764f7 and Relay 81d72c6.
import { validate, LABELS, score } from "./vote.js?v=12";
import { assess } from "./assess.js?v=12";
import { CRITERIA } from "./optics.js?v=12";
import { natural } from "./natural.js?v=12";
import { format } from "./formatter.js?v=12";
const el = (id) => document.getElementById(id);
const spoken = el("spoken"),
  modes = [...document.querySelectorAll("#relay button")],
  samples = [
    spoken.value,
    "define function square open parenthesis x close parenthesis colon new line indent return x times x",
  ];
let mode = 0;
function convert() {
  samples[mode] = spoken.value;
  const r = mode ? format(spoken.value) : natural(spoken.value);
  el("relay").querySelector("code").textContent = r.text || "…";
  el("relay").querySelector("small").textContent =
    r.warnings?.join(" ") || "Formatted locally. Code is never executed.";
}
modes.forEach(
  (b, i) =>
    (b.onclick = () => {
      mode = i;
      spoken.value = samples[i];
      modes.forEach((m, n) => m.setAttribute("aria-pressed", n === i));
      convert();
    }),
);
spoken.oninput = convert;
convert();
el("relay").hidden = false;
const words = el("words");
function inspect() {
  const out = el("checks");
  out.replaceChildren();
  if (words.value.includes("<")) {
    out.textContent = "Use plain text for this example.";
    return;
  }
  try {
    const result = assess(words.value);
    for (const criterion of CRITERIA) {
      const field = document.createElement("details"),
        label = document.createElement("summary");
      const value = result.suggestions[criterion.id];
      label.textContent = criterion.name + " · " + (value == null ? "Needs review" : value + "/10");
      field.append(label);
      for (const check of result.checks[criterion.id]) {
        const p = document.createElement("p");
        p.textContent = check.name + " — " + check.evidence;
        field.append(p);
      }
      out.append(field);
    }
  } catch {
    out.textContent = "Enter at least ten words to run the checks.";
  }
}
words.oninput = inspect;
inspect();
el("analyze").hidden = false;
fetch("/media/counties.json?v=12")
  .then((r) => r.json())
  .then((data) => {
    validate(data);
    const county = el("county"),
      task = el("task");
    data.counties.forEach((c) => county.add(new Option(c.name, c.id)));
    data.tasks.forEach((t) => task.add(new Option(t.label, t.id)));
    function show() {
      const c = data.counties[county.selectedIndex],
        t = data.tasks[task.selectedIndex],
        item = c.items[task.selectedIndex];
      el("scores").replaceChildren(
        ...data.tasks.map((x, i) => {
          const button = document.createElement("button");
          button.title = x.label + " · " + LABELS[c.items[i].status];
          button.setAttribute("aria-label", button.title);
          button.setAttribute("aria-pressed", i === task.selectedIndex);
          button.className = c.items[i].status;
          button.textContent = String(i + 1).padStart(2, "0");
          button.onclick = () => {
            task.selectedIndex = i;
            show();
            el("scores").children[i].focus({ preventScroll: true });
          };
          return button;
        }),
      );
      el("findings").textContent =
        c.name +
        " County · " +
        score(c) +
        "/100 overall. " +
        t.label +
        " — " +
        LABELS[item.status] +
        (item.label ? " (“" + item.label + "”)." : ".");
      el("handoff").href =
        "https://henryeckersley.github.io/civic-optics-protocol/#" +
        new URLSearchParams({ page: c.entry, task: t.label });
    }
    county.onchange = task.onchange = show;
    show();
    el("votes").hidden = false;
  })
  .catch(() => {
    el("votes").hidden = true;
  });
