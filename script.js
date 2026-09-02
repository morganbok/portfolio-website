const heroMedia = document.querySelector(".hero-media");
const heroFrame = heroMedia?.querySelector("iframe");

document.querySelectorAll(".capability-video img").forEach((image) => {
  image.loading = "eager";
});

const inlinePlayerStyle = document.createElement("style");
inlinePlayerStyle.textContent = `
  .capability-inline-player {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 9;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 1.1rem;
    background: #000;
  }
`;
document.head.append(inlinePlayerStyle);

/* Match the Motion section: replace each scene poster in place after a click. */
document.addEventListener(
  "click",
  (event) => {
    const button = event.target.closest(".capability-video");
    if (!button) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const videoId = button.dataset.videoId;
    if (!videoId) return;

    const player = document.createElement("iframe");
    player.className = "capability-inline-player";
    player.src = `https://player.vimeo.com/video/${videoId}?autoplay=1&muted=0&autopause=0&dnt=1`;
    player.title = button.getAttribute("aria-label") || `${button.closest(".capability-card")?.querySelector("h3")?.textContent || "AI scene"} video`;
    player.allow = "autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share";
    player.allowFullscreen = true;
    button.replaceWith(player);
  },
  true,
);

if (heroFrame) {
  const subscribeToPlayback = () => {
    heroFrame.contentWindow?.postMessage({ method: "addEventListener", value: "play" }, "*");
  };

  window.addEventListener("message", (event) => {
    if (!event.origin.endsWith("vimeo.com")) return;
    let payload = event.data;
    if (typeof payload === "string") {
      try { payload = JSON.parse(payload); } catch (_error) { return; }
    }
    if (payload?.event === "ready") subscribeToPlayback();
    if (payload?.event === "play") heroMedia.classList.add("is-playing");
  });

  heroFrame.addEventListener("load", subscribeToPlayback);
  subscribeToPlayback();
}

const portfolioScript = document.createElement("script");
portfolioScript.src = "script-main.js";
document.body.append(portfolioScript);
