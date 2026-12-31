"use strict";
(() => {
  if (!("serviceWorker" in navigator) || !window.caches) return;
  const KEPT = "scienceinpashto", WORK = navigator.serviceWorker, WHAT = document.querySelector(".find").dataset;
  const here = (url) => { const at = new URL(url, location.href); return at.origin + at.pathname; };

  WORK.register(`${WHAT.root}sw.js`, { updateViaCache: "none" }).then(async (work) => {
    if (!WORK.controller) {                        // the first page: it was here before the keeping began
      const used = performance.getEntriesByType("resource").map((one) => one.name)
        .filter((url) => new URL(url).origin === location.origin && !new URL(url).pathname.startsWith("/pdf/"));
      await (await caches.open(KEPT)).addAll([...new Set([location.href, ...used].map(here))]);
    }
    const look = () => { if (!document.hidden) work.update().catch(() => {}); };
    document.addEventListener("visibilitychange", look);
    addEventListener("online", look);
    offer();
    count();
  }).catch(() => {});                              // refused, or no network: the page is as it was

  WORK.addEventListener("message", (event) => {    // the page as it is published now
    if (!event.data.now || event.data.now === document.querySelector('meta[name="version"]')?.content || document.querySelector(".newer")) return;
    const line = document.createElement("p"), button = document.createElement("button");
    line.className = "newer";
    line.setAttribute("role", "status");
    line.textContent = `${WHAT.newer} `;
    button.type = "button";
    button.textContent = WHAT.renew;
    button.addEventListener("click", () => location.reload());
    line.append(button);
    document.body.append(line);
  });

  function offer() {                               // "keep this lesson"
    const box = document.querySelector("[data-keep]");
    if (!box) return;
    const button = box.querySelector("button"), said = box.querySelector("span"), file = here(box.dataset.keep);
    const show = async () => {
      const kept = Boolean(await caches.match(file));
      button.textContent = kept ? button.dataset.done : button.dataset.todo;
      button.setAttribute("aria-pressed", String(kept));
      said.textContent = kept ? box.dataset.kept : box.dataset.note;
      box.hidden = false;
    };
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        const cache = await caches.open(KEPT);
        if (!await cache.delete(file)) await cache.addAll([here(location.href), file]);
        await show();
      } catch (error) { said.textContent = box.dataset.failed; }
      button.disabled = false;
    });
    show();
  }

  async function count() {                         // the privacy page
    const box = document.querySelector("[data-forget]"), line = document.querySelector("[data-pages]");
    if (!box) return;
    const button = box.querySelector("button");
    const show = async () => {
      const kept = await caches.has(KEPT) ? (await (await caches.open(KEPT)).keys()).length : 0;
      line.textContent = (kept ? line.dataset.pages : line.dataset.none).replace("{n}", kept);
      box.hidden = line.hidden = false;
      if (kept) button.disabled = false;
    };
    button.addEventListener("click", async () => {
      await caches.delete(KEPT);
      const work = await WORK.getRegistration();
      if (work) await work.unregister();
      show();
    });
    show();
  }
})();
