"use strict";
(() => {
  const fold = document.querySelector(".rail details"), narrow = matchMedia("(max-width: 68rem)");
  const links = [...fold.querySelectorAll("a")];
  const heads = links.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  fold.open = !narrow.matches;
  narrow.addEventListener("change", () => { fold.open = !narrow.matches; });
  const mark = () => {
    let here = -1;      // the last heading near the top: high up, so that a short section is marked when it is chosen
    heads.forEach((head, i) => { if (head.getBoundingClientRect().top < innerHeight / 6) here = i; });
    links.forEach((link, i) => { if (i === here) link.setAttribute("aria-current", "true"); else link.removeAttribute("aria-current"); });
  };
  addEventListener("scroll", mark, { passive: true });      // a browser says so at most once a frame
  fold.addEventListener("click", (event) => { if (narrow.matches && event.target.closest("a")) fold.open = false; });
  mark();
})();
