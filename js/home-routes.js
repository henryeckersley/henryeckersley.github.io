const routes = {
  work: "/policy/",
  projects: "/policy/",
  index: "/journalism/#archive",
  archive: "/journalism/#archive",
  writing: "/journalism/",
  film: "/journalism/film/",
  flock: "/journalism/flock/",
  "entry-journalism/bender": "/journalism/",
  "entry-journalism/flock": "/journalism/flock/",
  "entry-journalism": "/journalism/",
  "entry-research": "/policy/research/",
  "entry-legicycle": "/policy/#outreach",
  "entry-civic": "/policy/#midtown",
  "entry-film": "/journalism/film/",
  resume: "/about/",
  education: "/about/",
  experience: "/about/",
  contact: "/about/#contact",
  past: "/policy/past/",
  gini: "/policy/gini/",
  fentanyl: "/policy/fentanyl/",
  judgment: "/policy/judgment/",
  "no-show": "/policy/no-show/",
  legicycle: "/policy/#outreach",
  civic: "/policy/#midtown",
  syntax: "/technology/#syntax",
  firstvote: "/technology/#firstvote",
  optics: "/technology/#optics",
};
const follow = () => {
  const k = location.hash.slice(1);
  if (Object.hasOwn(routes, k)) location.replace(routes[k]);
};
follow();
addEventListener("hashchange", follow);
