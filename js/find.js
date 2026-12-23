// Filters every entry as you type, marks the matches and keeps the search in the address.
export function start(signal) {
  const bar = document.getElementById("search"),
    query = document.getElementById("query"),
    count = document.getElementById("count"),
    none = document.getElementById("none"),
    bands = [...document.querySelectorAll(".band")],
    plain = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-–—]/g, " ").replace(/[’‘]/g, "'"),
    items = [...document.querySelectorAll(".band li")].map((el) => ({
      el,
      link: el.firstElementChild,
      words: plain([...el.querySelectorAll("strong, small, .kind, time")].map((x) => x.textContent).join(" ") + " " + el.closest(".band").querySelector("h2").textContent),
    })),
    paint = window.Highlight && CSS.highlights;
  let shown = items;
  function filter() {
    const terms = plain(query.value).split(/\s+/).filter(Boolean);
    shown = [];
    for (const item of items) {
      const hit = terms.every((t) => item.words.includes(t));
      item.el.hidden = !hit;
      if (hit) shown.push(item);
    }
    for (const band of bands) band.hidden = !band.querySelector("li:not([hidden])");
    none.hidden = shown.length > 0;
    count.textContent = terms.length ? `${shown.length} of ${items.length}` : `${items.length} entries`;
    if (!paint) return;
    const ranges = [];
    if (terms.length)
      for (const { el } of shown) {
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
          const node = walk.currentNode, text = plain(node.data);
          if (text.length !== node.data.length) continue;
          for (const t of terms)
            for (let at = text.indexOf(t); at >= 0; at = text.indexOf(t, at + t.length))
              ranges.push(new StaticRange({ startContainer: node, startOffset: at, endContainer: node, endOffset: at + t.length }));
        }
      }
    CSS.highlights.set("found", new Highlight(...ranges));
  }
  query.addEventListener("input", () => {
    const url = new URL(location.href);
    if (query.value.trim()) url.searchParams.set("q", query.value.trim());
    else url.searchParams.delete("q");
    history.replaceState(null, "", url);
    filter();
    if (bar.getBoundingClientRect().top <= 0) {
      const top = bands.find((b) => !b.hidden) || none;
      scrollTo({ top: top.getBoundingClientRect().top + scrollY - bar.offsetHeight, behavior: "instant" });
    }
  });
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = document.activeElement === query, at = shown.findIndex((i) => i.link === document.activeElement);
    if (e.key === "/" && !typing) {
      e.preventDefault();
      query.focus();
    } else if (e.key === "Escape" && typing && query.value) {
      query.value = "";
      query.dispatchEvent(new Event("input"));
    } else if (e.key === "Enter" && typing && !e.isComposing) {
      shown[0]?.link.focus();
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && (typing || at >= 0)) {
      e.preventDefault();
      const to = typing ? (e.key === "ArrowDown" ? 0 : -1) : at + (e.key === "ArrowDown" ? 1 : -1);
      (shown[to]?.link || query).focus();
    }
  }, { signal });
  bar.hidden = false;
  const recall = () => {
    query.value ||= new URLSearchParams(location.search).get("q") || "";
    filter();
  };
  addEventListener("pageshow", recall, { signal });
  recall();
}
