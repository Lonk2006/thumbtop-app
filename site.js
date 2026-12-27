const select = (selector) => document.querySelector(selector);
const menu = select(".mobile");
const nav = select("#nav");
menu.hidden = false;
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () => toggleMenu(!nav.classList.contains("open")));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});

const views = select(".views");
const options = Array.from(views.querySelectorAll("button"));
views.hidden = false;
function showScreen(img, file, description) {
  img.src = "assets/" + file + ".webp";
  img.alt = description;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && img.animate) {
    img.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 220 });
  }
}
options.forEach((button, index) => {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    options.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    showScreen(select("#desktop"), button.dataset.view, button.dataset.description);
    select("#status").textContent = button.dataset.description;
  });
  button.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const next = options[(index + (event.key === "ArrowLeft" ? -1 : 1) + options.length) % options.length];
    next.focus();
    next.click();
  });
});
for (const part of document.querySelectorAll(".choices details")) {
  part.addEventListener("toggle", () => {
    if (part.open) showScreen(select("#tool"), part.dataset.picture, part.dataset.description);
  });
}
const demo = select("#demo");
const film = select("#demo video");
select("#watch").addEventListener("click", (event) => {
  if (!demo.showModal) return;
  event.preventDefault();
  demo.showModal();
  film.play().catch(() => {});
});
select("#demo button").addEventListener("click", () => demo.close());
demo.addEventListener("click", (event) => {
  if (event.target === demo) demo.close();
});
demo.addEventListener("close", () => {
  film.pause();
  film.currentTime = 0;
});

// Keep the inline film quiet, pause outside the viewport, and honor a manual pause.
const duo = select("#duo");
const player = select("#playback");
let requested = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let visible = true;
function syncPlayback() {
  if (requested && visible && !document.hidden && !demo.open) {
    duo.muted = true;
    duo.play().catch(() => state(true));
  } else duo.pause();
}
function state(paused) {
  player.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
  player.querySelector("path").setAttribute("d", paused ? "M6 4v16l13-8z" : "M6 4h4v16H6zm8 0h4v16h-4z");
}
player.hidden = false;
duo.addEventListener("play", () => state(false));
duo.addEventListener("pause", () => state(true));
player.addEventListener("click", () => {
  requested = duo.paused;
  syncPlayback();
});
film.addEventListener("play", syncPlayback);
demo.addEventListener("close", syncPlayback);
document.addEventListener("visibilitychange", syncPlayback);
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(duo);
}
syncPlayback();
