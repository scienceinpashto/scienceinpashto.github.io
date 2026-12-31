// The question and the term of the day: the same for every visitor on the same day (the day counted in UTC).
// Without this script the page shows the newest video and the first term.
"use strict";
(() => {
  const holder = document.getElementById("today-data");
  if (!holder) return;
  const data = JSON.parse(holder.textContent), day = Math.floor(Date.now() / 86400000);
  const set = (id, text) => { document.getElementById(id).textContent = text; };
  const q = data.questions[day % data.questions.length], t = data.terms[day % data.terms.length];
  set("q-title", q[0]); set("q-fac", q[1]); document.getElementById("q-go").href = q[2];
  set("t-ps", t[0]); set("t-en", t[1]); set("t-def", t[2]); document.getElementById("t-go").href = t[3];
})();
