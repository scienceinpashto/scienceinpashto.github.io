// The search box and the glossary's filter. The index is a file of this site (search/index.json), read
// here in the browser: what is typed is sent nowhere and kept nowhere.
"use strict";

// Letters written in more than one way, or missing from many keyboards, count as one.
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

// Rows of the index that hold every word typed; whole words before beginnings before middles, then lessons
// before terms before headings.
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
    found.push([score * 10 + { lesson: 3, term: 2, heading: 1 }[row.kind], place, row]);
  });
  return found.sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, most).map((one) => one[2]);
}

function searchPage(box) {
  const input = box.querySelector("input"), list = document.getElementById("results"), said = document.getElementById("said");
  const root = box.dataset.root, english = document.documentElement.lang === "en";
  let rows = [];
  const show = () => {
    const typed = input.value.trim(), found = find(rows, typed);
    list.replaceChildren(...found.map((row) => {
      const item = document.createElement("li"), link = document.createElement("a"), small = document.createElement("small");
      link.href = root + (english && row.en_url || row.url);
      const [first, second] = english && row.en ? [row.en, row.ps] : [row.ps, row.en];
      link.textContent = first;
      link.lang = first === row.ps ? "ps" : "en";
      link.dir = first === row.ps ? "rtl" : "ltr";
      small.textContent = [box.dataset[row.kind], row.where, second].filter(Boolean).join(" · ");
      item.append(link, small);
      return item;
    }));
    said.textContent = !typed ? "" : found.length ? box.dataset.found.replace("{n}", found.length) : box.dataset.none;
  };
  input.value = new URLSearchParams(location.search).get("q") || "";
  input.addEventListener("input", show);
  box.addEventListener("submit", (event) => { event.preventDefault(); show(); });
  fetch(`${root}search/index.json`).then((answer) => answer.json()).then((data) => {
    rows = data.rows;
    show();
  }).catch(() => { said.textContent = box.dataset.failed; });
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
  if (box) searchPage(box);
  if (line) glossaryFilter(line);
}
