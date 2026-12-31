"use strict";
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-video]");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  const player = document.createElement("iframe");
  player.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(link.dataset.video) + "?autoplay=1";
  player.title = document.querySelector("h1").textContent;
  player.allow = "autoplay; fullscreen; encrypted-media";
  player.allowFullscreen = true;
  player.referrerPolicy = "strict-origin-when-cross-origin";
  link.replaceWith(player);
});
