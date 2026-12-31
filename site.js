const select = (selector) => document.querySelector(selector);

// Keep native, private POST submission available if scripting is unavailable.
function setupWaitlist(form) {
  const email = form.querySelector("#signup-email");
  const fields = form.querySelector(".signup-fields");
  const button = form.querySelector("button");
  const status = form.querySelector(".signup-success");
  const error = form.querySelector("#signup-error");
  const note = form.querySelector("#signup-note span");

  for (const link of document.querySelectorAll('a[href="#waitlist"]')) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const target = fields.hidden ? status : email;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "center" });
    });
  }
  email.addEventListener("input", () => {
    email.removeAttribute("aria-invalid");
    error.textContent = "";
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled || fields.hidden) return;
    const data = new URLSearchParams(new FormData(form));
    email.readOnly = true;
    button.disabled = true;
    button.textContent = "Joining…";
    form.setAttribute("aria-busy", "true");
    error.textContent = "";
    const cancel = new AbortController();
    const timer = setTimeout(() => cancel.abort(), 12000);
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: data,
        credentials: "omit",
        redirect: "error",
        referrerPolicy: "strict-origin",
        signal: cancel.signal,
      });
      if (response.status === 400) {
        email.setAttribute("aria-invalid", "true");
        error.textContent = "Check your email address and try again.";
        email.focus();
      } else if (response.status === 429) {
        error.textContent = "Too many attempts. Try again in a minute.";
      } else if (response.ok && (await response.json()).ok === true) {
        form.reset();
        fields.hidden = true;
        status.textContent = "You’re on the waitlist.";
        note.textContent = "We’ll email you when we launch in the US.";
        status.focus({ preventScroll: true });
      } else {
        throw new Error("Signup unconfirmed");
      }
    } catch {
      error.textContent = "We couldn’t confirm your signup. Check your connection and try again.";
    } finally {
      clearTimeout(timer);
      form.removeAttribute("aria-busy");
      email.readOnly = false;
      button.disabled = false;
      button.textContent = "Join waitlist";
    }
  });
}
const signup = select(".signup");
if (signup && window.fetch && window.AbortController && window.URLSearchParams) setupWaitlist(signup);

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
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const next =
      options[
        (index + (["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 1) + options.length) % options.length
      ];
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
const seek = select("#demo input");
function bindPlayback(video, toggle) {
  video.addEventListener("click", toggle);
  video.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) toggle();
    }
  });
}
bindPlayback(film, () => {
  if (film.paused) film.play().catch(() => {});
  else film.pause();
});
film.addEventListener("loadedmetadata", () => {
  seek.max = film.duration;
});
film.addEventListener("timeupdate", () => {
  seek.value = film.currentTime;
});
seek.addEventListener("input", () => {
  film.currentTime = Number(seek.value);
});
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

// Respect manual stops across scrolling, switching tabs and watching the longer film.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function inlineFilm(video) {
  let wantsMotion = !reduced.matches;
  let inView = !("IntersectionObserver" in window);
  function sync() {
    if (wantsMotion && inView && !document.hidden && !demo.open) {
      video.muted = true;
      video.play().catch(() => {
        /* Browsers may keep the poster in low power mode. */
      });
    } else video.pause();
  }
  function toggle() {
    wantsMotion = video.paused;
    sync();
  }
  video.tabIndex = 0;
  video.setAttribute("aria-describedby", "motion-help");
  bindPlayback(video, toggle);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    }).observe(video);
  }
  reduced.addEventListener("change", () => {
    wantsMotion = !reduced.matches;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  select("#watch").addEventListener("click", sync);
  demo.addEventListener("close", sync);
  sync();
}
document.querySelectorAll(".loop").forEach(inlineFilm);

const duo = select("#duo");
const chapters = select(".chapters");
const cues = Array.from(chapters.querySelectorAll("button"));
const caption = chapters.querySelector("p");
function showCue(current) {
  if (current.hasAttribute("aria-current")) return;
  for (const cue of cues) cue.removeAttribute("aria-current");
  current.setAttribute("aria-current", "true");
  caption.textContent = current.getAttribute("aria-label");
}
for (const cue of cues) {
  cue.addEventListener("click", () => {
    duo.currentTime = Number(cue.dataset.time) + (duo.paused ? 0.84 : 0.05);
    showCue(cue);
  });
}
duo.addEventListener("timeupdate", () => {
  let current = cues[0];
  for (const cue of cues) if (Number(cue.dataset.time) <= duo.currentTime) current = cue;
  showCue(current);
});
chapters.hidden = false;
