// The home page's opening picture: a ray of light sent past the black hole where the visitor points.
// For light in the Schwarzschild spacetime the path, in the coordinates the picture uses and in units of M,
// obeys  r'' = -3 h^2 r / |r|^5  with h = |r x v| (the orbit equation u'' + u = 3u^2). The site's build draws
// the standing rays with the project's own solver; a test holds this file to the same closed forms.
"use strict";
const AIM = { FROM: 60, CAPTURE: 3 * Math.sqrt(3) };
AIM.ray = function (b) {
  let x = AIM.FROM, y = b, vx = -1, vy = 0, swept = 0, before = Math.atan2(y, x);
  const h2 = b * b, dl = 0.02, points = [[x, y]], start = Math.hypot(x, y);
  const pull = (px, py) => { const r = Math.hypot(px, py), k = -3 * h2 / r ** 5; return [k * px, k * py]; };
  let [ax, ay] = pull(x, y), caught = false;
  for (let i = 0; i < 40000; i++) {
    vx += 0.5 * dl * ax; vy += 0.5 * dl * ay; x += dl * vx; y += dl * vy;
    [ax, ay] = pull(x, y); vx += 0.5 * dl * ax; vy += 0.5 * dl * ay;
    const r = Math.hypot(x, y), now = Math.atan2(y, x);
    let step = now - before;                       // the angle swept round the hole, added up turn after turn
    if (step > Math.PI) step -= 2 * Math.PI;
    if (step < -Math.PI) step += 2 * Math.PI;
    swept += step; before = now;
    if (r < 2.02) { caught = true; break; }
    if (i % 10 === 0) points.push([x, y]);
    if (r > start) break;                          // as far away again as it began
  }
  points.push([x, y]);
  // how far the light has turned from the straight line it would have followed between the same two distances
  const far = Math.hypot(x, y), size = Math.abs(b);
  const straight = Math.PI - Math.asin(Math.min(1, size / start)) - Math.asin(Math.min(1, size / far));
  return { points, caught, bent: Math.abs(swept) - straight };
};
if (typeof document !== "undefined") {
  const aim = document.getElementById("aim"), say = document.getElementById("try"), hero = document.getElementById("hero");
  const group = aim.parentNode, scale = Number(say.dataset.scale);
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  const fire = (event) => {
    if (event.target.closest("a")) return;
    const m = group.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse());
    let b = Math.max(-22, Math.min(22, -p.y / scale));
    if (Math.abs(b) < 0.3) b = 0.3;
    const got = AIM.ray(b);
    aim.setAttribute("d", "M" + got.points.map((q) => (q[0] * scale).toFixed(1) + "," + (-q[1] * scale).toFixed(1)).join("L"));
    aim.setAttribute("class", got.caught ? "aim caught" : "aim");
    const values = { b: Math.abs(b).toFixed(1), limit: say.dataset.limit, deg: (got.bent * 180 / Math.PI).toFixed(1) };
    const lead = document.createElement("b"), rest = document.createElement("span");
    lead.textContent = fill(got.caught ? say.dataset.caught : say.dataset.bent, values);
    rest.textContent = " " + fill(got.caught ? say.dataset.caughtText : say.dataset.bentText, values);
    say.replaceChildren(lead, rest);
  };
  hero.addEventListener("pointerdown", fire);
  hero.addEventListener("pointermove", (event) => { if (event.pointerType === "mouse") fire(event); });
}
if (typeof module !== "undefined") module.exports = AIM;
