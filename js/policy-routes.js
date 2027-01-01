function followSection() {
  if (location.hash === "#legicycle") location.replace("#outreach");
  else if (location.hash === "#papers") location.replace("/research/");
  else if (location.hash === "#local") location.replace("#midtown");
}
followSection();
addEventListener("hashchange", followSection);
