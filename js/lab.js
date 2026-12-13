// These modules share the source projects’ formatter, evidence checks and pilot labels.
import { natural as format } from "./natural.js";
import { analyzeText } from "./optics.js";
import { validate, LABELS } from "./vote.js";
const find = (selector) => document.querySelector(selector);
const transcript = find("#spoken");
function convert() {
  const { text, warnings } = format(transcript.value);
  find("#relay code").textContent = text;
  find("#relay small").textContent = warnings.join(" ") || "Formatted locally. Code is never executed.";
}
for (const sample of document.querySelectorAll("#phrases button")) {
  sample.onclick = () => {
    transcript.value = sample.dataset.example;
    convert();
    transcript.focus({ preventScroll: true });
  };
}
transcript.oninput = convert;
convert();
find("#relay").hidden = false;
const words = find("#words");
function inspect() {
  const output = find("#analyze output");
  try {
    const { metrics: m } = analyzeText(words.value);
    output.textContent = [
      m.wordCount + " words",
      m.averageSentence + " words per sentence",
      m.jargonSignals + " jargon matches",
      m.actionWords + " action words",
    ].join("\n");
  } catch {
    output.textContent = "Enter at least ten words.";
  }
}
words.oninput = inspect;
inspect();
find("#analyze").hidden = false;
fetch("/media/counties.json")
  .then((r) => r.json())
  .then(validate)
  .then((data) => {
    const task = find("#task"),
      panel = find("#findings");
    for (const [i, t] of data.tasks.entries()) task.add(new Option(t.label, i));
    function draw() {
      panel.replaceChildren();
      for (const county of data.counties) {
        const row = document.createElement("div"),
          item = county.items[Number(task.value)];
        for (const [tag, value] of [
          ["strong", county.name],
          ["span", LABELS[item.status]],
          ["small", item.label],
        ]) {
          const el = document.createElement(tag);
          el.textContent = value;
          row.appendChild(el);
        }
        panel.appendChild(row);
      }
    }
    task.value = "1";
    task.onchange = draw;
    draw();
    find("#votes").hidden = false;
  })
  .catch(() => {
    find("#votes").hidden = true;
  });
