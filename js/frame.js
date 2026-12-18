(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const album = document.querySelector(".album");
  if (album) {
    const business = !!document.querySelector(".workview");
    const gallery = business
      ? Array.from(document.querySelectorAll(".gallery figure img"))
      : [album.querySelector("img"), ...document.querySelectorAll(".photos .storypic img")];
    const captions = business
      ? ["Bill history", "Recorded votes", "Research brief"]
      : ["Model United Nations", "Georgia Boys State", "West Point"];
    const entries = gallery.map((img, i) => ({ src: img.src, alt: img.alt, name: captions[i] }));
    const photo = album.querySelector("img"),
      caption = album.querySelector("figcaption");
    let cur = 0;
    function step(by) {
      cur = (cur + by + entries.length) % entries.length;
      photo.src = entries[cur].src;
      photo.alt = entries[cur].alt;
      caption.textContent = "0" + (cur + 1) + " / 0" + entries.length + "   " + entries[cur].name;
      if (!reduced.matches && by)
        photo.animate(
          [
            { transform: "translateX(" + by * 10 + "%) rotate(" + by * 4 + "deg)", opacity: 0.52 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 400, easing: "cubic-bezier(.2,.75,.22,1)" },
        );
    }
    for (const i of [-1, 1]) {
      const button = document.createElement("button");
      button.type = "button";
      button.ariaLabel = (i < 0 ? "Previous " : "Next ") + (business ? "product view" : "photograph");
      button.textContent = i < 0 ? "←" : "→";
      button.onclick = () => step(i);
      album.append(button);
    }
    album.hidden = false;
    step(0);
    photo.onclick = () => step(1);
    album.onpointermove = (e) => {
      if (reduced.matches || e.pointerType !== "mouse") return;
      const b = album.getBoundingClientRect();
      album.style.setProperty("--tx", (e.clientX - b.left - b.width * 0.5) * 0.022 + "deg");
      album.style.setProperty("--ty", (b.top + b.height * 0.5 - e.clientY) * 0.022 + "deg");
    };
    album.onpointerleave = () => {
      album.style.removeProperty("--tx");
      album.style.removeProperty("--ty");
    };
  }
  const hub = document.querySelector(".places");
  if (hub) {
    const images = ["hero-sunrise.jpg", "social/research.jpg", "camera.webp", "pixel.png"];
    Array.from(hub.children).forEach((a, i) => {
      const preview = new Image();
      preview.src = "/media/" + images[i];
      preview.alt = "";
      preview.className = "lift";
      a.append(preview);
      a.onpointermove = (e) => {
        const bounds = a.getBoundingClientRect();
        a.style.setProperty(
          "--offset",
          Math.min(bounds.width * 0.7, Math.max(bounds.width * 0.25, e.clientX - bounds.x)) + "px",
        );
      };
    });
  }
})();
