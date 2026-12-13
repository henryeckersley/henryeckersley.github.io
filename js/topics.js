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
