// One made-up day of the outreach program, ten minutes at a time. Times are minutes after midnight, Eastern.
const OPEN = 9 * 60,
  SHUT = 16 * 60;
const DAY = [
  ["Chamber of commerce", "Follow-up due", [[580, "Follow-up sent", "sent", "The chamber hasn’t answered the first email, so a follow-up goes out."], [790, "Replied", "won", "The chamber replied. Its follow-ups stop, and a deal opens with a next step and a date."]]],
  ["Lobbying firm", "First email due", [[570, "First email sent", "sent", "Sending hours start. The firm gets the version that opens with a question."]]],
  ["County office", "First email due", [[590, "First email sent", "sent", "The county office gets the version that opens with an offer, so the two can be compared."], [600, "Address bounced", "off", "That address bounced. The program retires it and won’t use it again."]]],
  ["Law firm, Chicago", "Waiting for Chicago", [[630, "First email sent", "sent", "It’s 9:30 in Chicago now, so the law firm’s email can go."]]],
  ["Trade group", "Follow-up due", [[610, "Follow-up sent", "sent", "Five business days of quiet from the trade group, so it gets a follow-up."], [860, "Asked to stop", "off", "The trade group asked to stop. It will never be emailed again."]]],
  ["State office", "In a deal", [[700, "Left alone", "", "The state office is already in a deal. The program leaves it to a person."]]],
  ["Policy nonprofit", "", [[930, "New lead", "won", "A public lobbying filing names a nonprofit that works on the same bills. It joins the list for tomorrow."]]],
];
const clock = (t) => `${((Math.floor(t / 60) + 11) % 12) + 1}:${String(t % 60).padStart(2, "0")} ${t < 720 ? "a.m." : "p.m."}`;
const at = (t) => `${(((t - OPEN) / (SHUT - OPEN)) * 100).toFixed(2)}%`;

export function start(signal) {
  const box = document.getElementById("day");
  if (!box) return;
  const list = box.querySelector("ul"),
    slider = box.querySelector("input"),
    time = box.querySelector("output"),
    said = box.querySelector(".said"),
    button = box.querySelector("button"),
    still = matchMedia("(prefers-reduced-motion: reduce)");
  const make = (tag, text, name = "") => Object.assign(document.createElement(tag), { textContent: text, className: name });
  list.replaceChildren(
    ...DAY.map(([who, , events]) => {
      const row = make("li", ""),
        track = make("i", "", "track");
      track.append(
        ...events.map(([t, , kind]) => {
          const mark = make("b", "", kind);
          mark.style.left = at(t);
          return mark;
        }),
      );
      row.append(make("strong", who), track, make("span", ""));
      return row;
    }),
  );
  function show() {
    const now = +slider.value;
    let latest = [OPEN, "The program checks the inbox and works out who is due today."];
    DAY.forEach(([who, before, events], i) => {
      const past = events.filter(([t]) => t <= now),
        [t, state, kind, text] = past.at(-1) || [0, before, "", ""],
        row = list.children[i];
      row.className = kind;
      row.hidden = false;
      row.lastChild.textContent = state || "Not on the list yet";
      [...row.querySelectorAll("b")].forEach((mark, n) => mark.classList.toggle("done", n < past.length));
      if (t > latest[0]) latest = [t, text];
    });
    time.textContent = clock(now);
    slider.setAttribute("aria-valuetext", clock(now));
    box.style.setProperty("--now", at(now));
    said.textContent = now - latest[0] > 50 ? "The inbox is checked again. Nothing is due." : latest[1];
  }
  let timer,
    midway = false; // stopped partway through a run
  const stop = () => {
    midway = !!timer && +slider.value < SHUT;
    clearInterval(timer);
    timer = 0;
    button.textContent = midway ? "Continue" : "Run the day";
  };
  slider.oninput = () => {
    stop();
    show();
  };
  button.onclick = () => {
    if (timer) return stop();
    if (still.matches) {
      slider.value = SHUT;
      show();
      return stop();
    }
    if (!midway) slider.value = OPEN;
    show();
    button.textContent = "Pause";
    timer = setInterval(() => {
      slider.value = +slider.value + 10;
      show();
      if (+slider.value >= SHUT) stop();
    }, 420);
  };
  signal?.addEventListener("abort", stop);
  slider.value = 790;
  show();
  stop();
  box.hidden = false;
}
