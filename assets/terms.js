"use strict";
(() => {
  const { open, terms } = JSON.parse(document.getElementById("terms-data").textContent);
  const card = document.createElement("div");
  card.className = "term-card";
  card.id = "term-card";
  card.setAttribute("role", "tooltip");
  card.hidden = true;
  document.body.append(card);
  let shown = null, later, touched = false;
  const put = (tag, text, lang) => {
    const part = document.createElement(tag), said = document.createElement("bdi");    // each name in its own direction
    said.textContent = text;
    said.lang = lang;
    part.append(said);
    return part;
  };
  const hide = () => {
    clearTimeout(later);
    if (shown) shown.removeAttribute("aria-describedby");
    shown = null;
    card.hidden = true;
  };
  const show = (link) => {
    clearTimeout(later);
    if (shown === link) return;
    hide();
    const [ps, en, meaning] = terms[link.pathname.split("/").filter(Boolean).pop()], go = put("a", open, "ps");
    go.href = link.href;
    go.tabIndex = -1;
    card.replaceChildren(put("b", ps, "ps"), put("i", en, "en"), put("p", meaning, "ps"), go);
    card.hidden = false;
    const at = link.getClientRects()[0], wide = document.documentElement.clientWidth, own = card.getBoundingClientRect();
    const x = Math.max(8, Math.min(at.left + at.width / 2 - own.width / 2, wide - own.width - 8));
    const below = at.bottom + own.height + 12 < innerHeight;
    card.style.left = `${x + scrollX}px`;
    card.style.top = `${(below ? at.bottom + 6 : at.top - own.height - 6) + scrollY}px`;
    link.setAttribute("aria-describedby", card.id);
    shown = link;
  };
  const soon = (what, wait) => { clearTimeout(later); later = setTimeout(what, wait); };
  for (const link of document.querySelectorAll("a.term")) {
    link.addEventListener("pointerdown", (event) => { touched = event.pointerType !== "mouse"; });
    link.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") soon(() => show(link), 200); });
    link.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse") soon(hide, 250); });
    link.addEventListener("focus", () => { if (!touched) show(link); });
    link.addEventListener("blur", () => { if (!touched) soon(hide, 150); });
    link.addEventListener("click", (event) => {          // the first press of a finger shows, the second goes
      if (touched && shown !== link) { event.preventDefault(); show(link); }
    });
  }
  card.addEventListener("pointerenter", () => clearTimeout(later));
  card.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse") soon(hide, 250); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") hide(); });
  document.addEventListener("pointerdown", (event) => { if (!event.target.closest(".term, .term-card")) hide(); });
})();
