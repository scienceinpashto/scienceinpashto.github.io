"use strict";

const SAME = {
  "\u064a": "\u06cc", "\u0649": "\u06cc", "\u06d0": "\u06cc", "\u06cd": "\u06cc", "\u0626": "\u06cc", "\u06d2": "\u06cc",
  "\u0643": "\u06a9", "\u06af": "\u06ab", "\u0629": "\u0647", "\u06c0": "\u0647", "\u06c1": "\u0647",
  "\u0623": "\u0627", "\u0625": "\u0627", "\u0622": "\u0627", "\u0624": "\u0648",
  "\u067c": "\u062a", "\u0679": "\u062a", "\u0689": "\u062f", "\u0688": "\u062f", "\u0693": "\u0631", "\u0691": "\u0631",
  "\u06bc": "\u0646", "\u069a": "\u0634", "\u0696": "\u0698", "\u0681": "\u062c", "\u0685": "\u0686",
};

function fold(text) {
  return text.toLowerCase().normalize("NFC")
    .replace(/[\u064b-\u065f\u0670\u0640\u200b-\u200f]/g, "")
    .replace(/[\u0600-\u06ff]/g, (c) => SAME[c] || c)
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function find(rows, typed, most = 40) {
  const words = fold(typed).split(" ").filter(Boolean);
  if (!words.length) return [];
  const found = [];
  rows.forEach((row, place) => {
    row.folded = row.folded || ` ${fold(`${row.ps} ${row.en}`)} `;
    let score = 0;
    for (const word of words) {
      if (row.folded.includes(` ${word} `)) score += 3;
      else if (row.folded.includes(` ${word}`)) score += 2;
      else if (row.folded.includes(word)) score += 1;
      else return;
    }
    found.push([score * 10 + { course: 5, lesson: 4, term: 3, video: 2, heading: 1 }[row.kind], place, row]);
  });
  return found.sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, most).map((one) => one[2]);
}

const PAGE = typeof document === "undefined" ? null : document;
const WHAT = PAGE?.querySelector(".find"), ENGLISH = PAGE?.documentElement.lang === "en";

let index;
const read = (root) => index = index || fetch(`${root}search/index.json`).then((answer) => answer.json());

const is = (kind) => WHAT.getAttribute(`data-is-${kind}`);

function answer(row, courses) {
  const link = document.createElement("a"), name = document.createElement("span"), small = document.createElement("small");
  link.href = WHAT.dataset.root + (ENGLISH && row.en_url || row.url);
  const [first, second] = ENGLISH && row.en ? [row.en, row.ps] : [row.ps, row.en];
  name.textContent = first;
  name.lang = first === row.ps ? "ps" : "en";
  name.dir = first === row.ps ? "rtl" : "ltr";
  const course = courses.length > 1 && row.of !== undefined && courses[row.of][ENGLISH ? "en" : "ps"];
  const parts = [row.kind !== "lesson" && is(row.kind), course, row.n && `${is("lesson")} ${row.n}`, second].filter(Boolean);
  small.append(...parts.flatMap((part, k) => {      // each piece keeps its own direction
    const piece = document.createElement("bdi");
    piece.textContent = part;
    if (/[\u0600-\u06ff]/.test(part)) piece.lang = "ps";
    return k ? [" · ", piece] : [piece];
  }));
  link.append(name, small);
  return link;
}

const counted = (typed, found) => !typed ? "" : found.length ? WHAT.dataset.found.replace("{n}", found.length) : WHAT.dataset.none;

function searchPage(box) {
  const input = box.querySelector("input"), list = document.getElementById("results"), said = document.getElementById("said");
  let data = { rows: [], courses: [] };
  const show = () => {
    const typed = input.value.trim(), found = find(data.rows, typed);
    list.replaceChildren(...found.map((row) => {
      const item = document.createElement("li");
      item.append(answer(row, data.courses));
      return item;
    }));
    said.textContent = counted(typed, found);
  };
  input.value = new URLSearchParams(location.search).get("q") || "";
  input.addEventListener("input", show);
  box.addEventListener("submit", (event) => { event.preventDefault(); show(); });
  read(WHAT.dataset.root).then((got) => { data = got; show(); }).catch(() => { said.textContent = WHAT.dataset.failed; });
  return () => input.focus();
}

function searchPanel() {
  const panel = document.createElement("dialog"), put = (tag, into, set) => into.appendChild(Object.assign(document.createElement(tag), set));
  panel.className = "panel";
  panel.setAttribute("aria-label", WHAT.title);
  const bar = put("p", panel, { className: "bar" });
  const input = put("input", bar, { type: "search", autocomplete: "off", placeholder: WHAT.title });
  const close = put("button", bar, { type: "button", textContent: "\u2715", title: WHAT.dataset.close });
  close.setAttribute("aria-label", WHAT.dataset.close);
  const said = put("p", panel, { className: "said", textContent: WHAT.dataset.keys }), list = put("div", panel, { id: "found", className: "found" });
  said.setAttribute("role", "status");
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", WHAT.title);
  for (const [name, value] of [["role", "combobox"], ["aria-label", WHAT.dataset.label], ["aria-controls", "found"], ["aria-expanded", "false"], ["aria-autocomplete", "list"]])
    input.setAttribute(name, value);
  document.body.append(panel);

  let data = { rows: [], courses: [] }, at = 0;
  const choose = (next) => {
    const all = [...list.children];
    at = all.length ? (next + all.length) % all.length : 0;
    all.forEach((one, k) => one.setAttribute("aria-selected", String(k === at)));
    if (all.length) {
      input.setAttribute("aria-activedescendant", all[at].id);
      all[at].scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  };
  const show = () => {
    const typed = input.value.trim(), found = find(data.rows, typed, 20);
    list.replaceChildren(...found.map((row, k) => {
      const link = answer(row, data.courses);
      link.id = `found-${k}`;
      link.tabIndex = -1;
      link.setAttribute("role", "option");
      return link;
    }));
    input.setAttribute("aria-expanded", String(found.length > 0));
    said.textContent = counted(typed, found) || WHAT.dataset.keys;
    choose(0);
  };
  input.addEventListener("input", show);
  input.addEventListener("keydown", (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) { event.preventDefault(); choose(at + step); }
    else if (event.key === "Enter" && list.children.length) { event.preventDefault(); list.children[at].click(); }
  });
  close.addEventListener("click", () => panel.close());
  panel.addEventListener("click", (event) => { if (event.target === panel || event.target.closest("a")) panel.close(); });
  return () => {
    if (!panel.open) panel.showModal();
    input.select();
    read(WHAT.dataset.root).then((got) => { data = got; if (input.value) show(); })
      .catch(() => { index = undefined; said.textContent = WHAT.dataset.failed; });
  };
}

function glossaryFilter(line) {
  const input = line.querySelector("input"), rows = [...document.querySelectorAll(".glossary tbody tr")];
  const texts = rows.map((row) => fold(row.textContent));
  input.addEventListener("input", () => {
    const words = fold(input.value).split(" ").filter(Boolean);
    rows.forEach((row, i) => { row.hidden = !words.every((word) => texts[i].includes(word)); });
  });
  line.hidden = false;      // without this script there is no filter, and the whole glossary is on the page
}

if (typeof module !== "undefined") module.exports = { fold, find };
else {
  const box = document.querySelector("form[data-search]"), line = document.querySelector(".filter");
  const search = box ? searchPage(box) : searchPanel();
  if (line) glossaryFilter(line);
  WHAT.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;        // asked for in a new tab
    event.preventDefault();
    search();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" && (event.code !== "Slash" || event.shiftKey)) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    search();
  });
}
