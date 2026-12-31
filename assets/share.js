// "Copy the link": shown only where the browser can copy; the other ways to share are plain links.
"use strict";
for (const button of document.querySelectorAll("button[data-copy]")) {
  if (!navigator.clipboard) continue;
  button.hidden = false;
  button.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(button.dataset.copy); button.textContent = button.dataset.done; } catch (error) { /* the address stays on the page to copy by hand */ }
  });
}
