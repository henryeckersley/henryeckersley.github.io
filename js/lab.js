// Product engines from FirstVote 9f05b9a, Civic Optics d3764f7 and Relay 81d72c6.
import { validate, LABELS, score } from "./vote.js?v=12";
import { assess } from "./assess.js?v=12";
import { CRITERIA } from "./optics.js?v=12";
import { natural } from "./natural.js?v=12";
import { format } from "./formatter.js?v=12";
export function start() {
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
        const mark = document.createElement("span");
        mark.textContent = value == null ? "Needs review" : value + " out of 10";
        label.append(criterion.name, mark);
        field.append(label);
        for (const check of result.checks[criterion.id]) {
          const p = document.createElement("p");
          p.textContent = check.name + ": " + check.evidence;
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
      const county = el("county");
      let picked = 0;
      data.counties.forEach((c) => county.add(new Option(c.name, c.id)));
      function show() {
        const c = data.counties[county.selectedIndex],
          t = data.tasks[picked],
          item = c.items[picked];
        el("points").textContent = score(c);
        el("scores").replaceChildren(
          ...data.tasks.map((task, i) => {
            const button = document.createElement("button"),
              status = document.createElement("span");
            button.type = "button";
            button.className = c.items[i].status;
            button.setAttribute("aria-pressed", i === picked);
            status.textContent = LABELS[c.items[i].status];
            button.append(task.label, status);
            button.onclick = () => {
              picked = i;
              show();
              el("scores").children[i].focus({ preventScroll: true });
            };
            return button;
          }),
        );
        el("findings").textContent =
          t.label +
          ": " +
          {
            named: `${c.name} County’s site has a link that says so: “${item.label}.”`,
            general: `the closest route on ${c.name} County’s site is “${item.label}.”`,
            missing: `I couldn’t find a link for this on ${c.name} County’s site.`,
          }[item.status];
        el("handoff").href =
          "https://henryeckersley.github.io/civic-optics-protocol/#" +
          new URLSearchParams({ page: c.entry, task: t.label });
      }
      county.onchange = show;
      show();
      el("votes").hidden = false;
    })
    .catch(() => {
      el("votes").hidden = true;
    });
}
