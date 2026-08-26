const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelector("[data-year]").textContent = new Date().getFullYear();

const revealItems = document.querySelectorAll(".reveal");

if (reduceMotion || !("IntersectionObserver" in window)) {
  revealItems.forEach((item) => item.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10%", threshold: 0.08 },
  );

  revealItems.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index % 3, 2) * 70}ms`;
    revealObserver.observe(item);
  });
}

const header = document.querySelector("[data-header]");
let lastScrollY = window.scrollY;

window.addEventListener(
  "scroll",
  () => {
    const currentScrollY = window.scrollY;
    const scrollingDown = currentScrollY > lastScrollY;
    header.classList.toggle("is-hidden", scrollingDown && currentScrollY > 180);
    lastScrollY = currentScrollY;
  },
  { passive: true },
);

const posterStyles = ["poster-puppet", "poster-awakening", "poster-lotus", "poster-value"];

document.querySelectorAll(".motion-card .video-wrap iframe").forEach((iframe, index) => {
  const videoId = iframe.src.match(/video\/(\d+)/)?.[1];
  if (!videoId) return;

  const title = iframe.title;
  const heading = iframe.closest(".motion-card").querySelector(".motion-copy h3")?.textContent || "Film";
  const words = heading.split(" ");
  const firstLine = words.shift();
  const secondLine = words.join(" ");
  const poster = document.createElement("button");

  poster.type = "button";
  poster.className = `video-poster ${posterStyles[index] || posterStyles[0]}`;
  poster.setAttribute("aria-label", `Play ${heading}`);
  poster.innerHTML = `
    <span class="poster-number">FILM ${String(index + 1).padStart(2, "0")}</span>
    <span class="poster-title">${firstLine}${secondLine ? `<br><em>${secondLine}</em>` : ""}</span>
    <span class="poster-play" aria-hidden="true">▶</span>
  `;

  poster.addEventListener("click", () => {
    const player = document.createElement("iframe");
    player.src = `https://player.vimeo.com/video/${videoId}?autoplay=1&muted=0&autopause=0`;
    player.title = title;
    player.allow = "autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share";
    player.allowFullscreen = true;
    poster.replaceWith(player);
  });

  iframe.replaceWith(poster);
});
