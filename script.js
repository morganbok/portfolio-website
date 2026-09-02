const heroMedia = document.querySelector(".hero-media");
const heroFrame = heroMedia?.querySelector("iframe");

document.querySelectorAll(".capability-video img").forEach((image) => {
  image.loading = "eager";
});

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
