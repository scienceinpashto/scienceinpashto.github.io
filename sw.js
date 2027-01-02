// Pages a visitor has opened open again without a network (programme 10, S9; the owner's plan of 30 December 2026).
// What is kept: the pages opened, the files they are made of, and a PDF only when "keep this lesson" was pressed. It
// stays in this browser; the button on the privacy page removes it. The build writes the words and the version in.
"use strict";
const SITE = {"version": "94016fcb8e885fda", "words": {"ps": {"offline": "انټرنټ نشته", "offline_text": "دا پاڼه مو مخکې نه وه پرانیستې، نو په دې وسیله کې نشته. کله چې انټرنټ بېرته راشي، بیا هڅه وکړئ.", "offline_here": "دا پاڼې همدا اوس لوستلی شئ"}, "en": {"offline": "No network", "offline_text": "You have not opened this page before, so it is not on this device. Try again when the network is back.", "offline_here": "These pages can be read now"}}}, KEPT = "scienceinpashto", PATIENCE = 4000;      // ms to wait for a slow network where a copy is kept

const plain = (url) => { const at = new URL(url); return at.origin + at.pathname; };            // never what was searched for
const whole = (answer) => answer && answer.status === 200 && answer.type === "basic";

async function keep(cache, url, answer) {
  if (whole(answer)) await cache.put(plain(url), answer);
}

// The network first, so that what is shown is what is published; the kept copy when there is no network or it is slow.
async function fresh(request, event) {
  const cache = await caches.open(KEPT), kept = await cache.match(plain(request.url));
  const pdf = new URL(request.url).pathname.startsWith("/pdf/");
  let keeping;
  const asked = fetch(request).then((answer) => {
    if (!pdf || kept) keeping = keep(cache, request.url, answer.clone());
    return answer;
  });
  event.waitUntil(asked.then(() => keeping).catch(() => {}));
  if (!kept) return asked.catch((error) => { if (request.mode === "navigate") return absent(request, cache); throw error; });
  return Promise.race([asked.catch(() => kept), new Promise((done) => setTimeout(done, PATIENCE, kept))]);
}

// Letters and pictures: the kept copy at once. A new version of the site brings them up to date (below).
async function steady(request, event) {
  const cache = await caches.open(KEPT), kept = await cache.match(plain(request.url));
  if (kept) return kept;
  const answer = await fetch(request);
  event.waitUntil(keep(cache, request.url, answer.clone()));
  return answer;
}

// No network, and a page that was never opened: say so, and name the pages that are here.
async function absent(request, cache) {
  const lang = new URL(request.url).pathname.startsWith("/en/") ? "en" : "ps", words = SITE.words[lang], items = [];
  for (const one of await cache.keys()) {
    const answer = await cache.match(one);
    if (!(answer.headers.get("Content-Type") || "").includes("text/html")) continue;
    const title = /<title>(.*?)<\/title>/.exec(await answer.text());
    if (title) items.push(`<li><a href="${new URL(one.url).pathname}"><bdi>${title[1]}</bdi></a></li>`);
  }
  const body = `<!doctype html><html lang="${lang}" dir="${lang === "ps" ? "rtl" : "ltr"}"><head><meta charset="utf-8">`
    + `<meta name="viewport" content="width=device-width, initial-scale=1"><title>${words.offline}</title>`
    + `<link rel="stylesheet" href="/assets/style.css"></head><body><main><div class="wrap read"><h1>${words.offline}</h1>`
    + `<p>${words.offline_text}</p>${items.length ? `<h2>${words.offline_here}</h2><ul>${items.join("")}</ul>` : ""}</div></main></body></html>`;
  return new Response(body, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

self.addEventListener("fetch", (event) => {
  const { request } = event, at = new URL(request.url);
  if (request.method !== "GET" || at.origin !== location.origin || request.headers.has("range")) return;
  event.respondWith(/^\/(assets\/.*\.(woff2|png|jpg|webp)|cards\/)/.test(at.pathname) ? steady(request, event) : fresh(request, event));
});

// A new version: everything kept here is asked for again (what has not changed costs a few bytes), what is gone is
// dropped, and an open page that has changed is told.
async function renew() {
  if (!await caches.has(KEPT)) return;
  const cache = await caches.open(KEPT);
  for (const one of await cache.keys()) {
    try {
      const answer = await fetch(one.url, { cache: "no-cache" });
      if (answer.status === 404) await cache.delete(one);
      else await keep(cache, one.url, answer);
    } catch (error) { /* no network now: the old copy stays */ }
  }
  for (const page of await self.clients.matchAll()) {
    const kept = await cache.match(plain(page.url)), mark = kept && /<meta name="version" content="(\w+)">/.exec(await kept.text());
    if (mark) page.postMessage({ now: mark[1] });
  }
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim().then(renew)));
