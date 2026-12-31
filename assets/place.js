"use strict";
const PLACE = { NAME: "scienceinpashto" };

PLACE.read = function (store) {
  try {
    const kept = JSON.parse(store.getItem(PLACE.NAME)) || {};
    return { opened: { ...kept.opened }, done: { ...kept.done } };
  } catch (error) { return { opened: {}, done: {} }; }
};
PLACE.write = function (store, kept) {
  try { store.setItem(PLACE.NAME, JSON.stringify(kept)); return true; } catch (error) { return false; }
};

PLACE.next = function (kept, lessons) {
  const known = lessons.map((one) => one[0]);
  const last = known.filter((id) => kept.opened[id] || kept.done[id])
    .sort((a, b) => Math.max(kept.opened[b] || 0, kept.done[b] || 0) - Math.max(kept.opened[a] || 0, kept.done[a] || 0))[0];
  if (!last) return null;
  const course = last.split("/")[0];
  return lessons.slice(known.indexOf(last)).find((one) => one[0].split("/")[0] === course && !kept.done[one[0]]) || null;
};

if (typeof document !== "undefined") (() => {
  let store;
  try {
    store = window.localStorage;
    store.setItem(`${PLACE.NAME}-try`, "1");
    store.removeItem(`${PLACE.NAME}-try`);
  } catch (error) { return; }
  const kept = PLACE.read(store), now = () => Math.floor(Date.now() / 1000);

  const cards = () => {                                             // the card of a part, once all of it is finished
    for (const one of document.querySelectorAll("[data-earned]")) {
      one.hidden = !one.dataset.earned.split(" ").every((id) => kept.done[id]);
      if (one.hidden || one.querySelector("img")) continue;
      const picture = document.createElement("img");
      Object.assign(picture, { src: one.dataset.card, alt: "", width: 1200, height: 630 });
      one.append(picture);
    }
  };
  cards();

  const finish = document.querySelector("[data-finish]");           // a lesson's page
  if (finish) {
    const id = finish.dataset.finish, button = finish.querySelector("button"), said = finish.querySelector("span");
    const show = () => {
      const done = Boolean(kept.done[id]);
      button.setAttribute("aria-pressed", String(done));
      button.textContent = done ? button.dataset.done : button.dataset.todo;
      said.hidden = !done;
    };
    kept.opened[id] = now();
    if (PLACE.write(store, kept)) { finish.hidden = false; show(); }
    button.addEventListener("click", () => {
      if (kept.done[id]) delete kept.done[id]; else kept.done[id] = now();
      PLACE.write(store, kept);
      show();
      cards();
    });
  }

  for (const go of document.querySelectorAll("a[data-continue]")) {  // the first button of the home page and of a course
    const lessons = JSON.parse(document.getElementById("lessons-data").textContent), next = PLACE.next(kept, lessons);
    if (!next) continue;
    go.href = go.dataset.root + next[0] + "/";
    go.textContent = go.dataset.continue.replace("{n}", next[1]).replace("{title}", next[2]);
  }

  let any = false;
  for (const stop of document.querySelectorAll(".stop[data-lesson]")) {      // the line of a course
    if (!kept.done[stop.dataset.lesson]) continue;
    any = true;
    stop.classList.add("done");
    const told = `${stop.title}, ${stop.closest("[data-done]").dataset.done}`;
    stop.title = told;
    stop.setAttribute("aria-label", told);
  }
  const key = document.querySelector(".k.done");
  if (key) key.hidden = !any;

  const forget = document.querySelector("[data-forget]");            // the privacy page
  if (forget) {
    const button = forget.querySelector("button"), said = forget.querySelector("span");
    const count = () => new Set([...Object.keys(kept.opened), ...Object.keys(kept.done)]).size;
    const show = () => { said.textContent = (count() ? forget.dataset.some : forget.dataset.none).replace("{n}", count()); button.disabled = !count(); };
    forget.hidden = false;
    show();
    button.addEventListener("click", () => {
      kept.opened = {}; kept.done = {};
      try { store.removeItem(PLACE.NAME); } catch (error) { /* it was never there */ }
      show();
    });
  }
})();
if (typeof module !== "undefined") module.exports = PLACE;
