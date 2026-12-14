(() => {
  const shelf = document.getElementById("shelf"),
    modes = document.querySelector(".mode"),
    subjects = document.querySelector(".subjects");
  modes.hidden = subjects.hidden = false;
  window.addEventListener("hashchange", () => select());
  const keys = [...subjects.querySelectorAll("button")].map((b) => b.dataset.key);
  function select(update = false) {
    const params = new URLSearchParams(location.search);
    let key = params.get("subject") || location.hash.slice(1);
    const aliases = { economics: "econ", voting: "vote" };
    key = aliases[key] || key;
    if (!keys.includes(key)) key = "all";
    let list = params.get("view") === "list";
    shelf.hidden = list;
    for (const b of modes.children)
      b.setAttribute("aria-pressed", String((b.dataset.mode === "list") === list));
    for (const b of subjects.children) b.setAttribute("aria-pressed", String(b.dataset.key === key));
    for (const a of document.querySelectorAll("[data-group]"))
      a.hidden = key !== "all" && a.dataset.group !== key;
  }
  function change(param, val) {
    const u = new URL(location.href);
    if (param === "subject") u.hash = "";
    if (val === "all" || val === "shelf") u.searchParams.delete(param);
    else u.searchParams.set(param, val);
    history.replaceState(null, "", u);
    select();
  }
  for (const b of modes.children) b.onclick = () => change("view", b.dataset.mode);
  for (const b of subjects.children)
    b.onclick = () => {
      const top = b.getBoundingClientRect().top;
      change("subject", b.dataset.key);
      window.scrollBy({ top: b.getBoundingClientRect().top - top, behavior: "instant" });
    };
  Array.from(shelf.children).forEach((a, i) => {
    a.style.setProperty("--i", i);
    a.onpointermove = (e) => {
      if (e.pointerType === "touch") return;
      const r = a.getBoundingClientRect();
      a.style.setProperty("--ry", -20 + (18 * (e.clientX - r.left)) / r.width + "deg");
      a.style.setProperty("--rx", 6 - (10 * (e.clientY - r.top)) / r.height + "deg");
    };
  });
  select();
})();
