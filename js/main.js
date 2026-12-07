// =====================================================================
// main.js — level manager (p5.js): menu, header bar, pause, input.
// Every level lives in js/levels/ and adds itself to LEVELS.
// Everything is drawn in a 1280x720 space and scaled to fit the window.
//
// A level is an object:
//   { title, concept, timed, enter(), update(dt), draw(),
//     drawHeader() (optional), onDown(p) / onMove(p) / onUp() (optional) }
// =====================================================================

const W = 1280, H = 720, HEADER_H = 64;
const LEVELS = [];
let view = { s: 1, ox: 0, oy: 0 };
let level = null;            // the level being played, or null while the menu is open
let paused = false;
let buttons = [];            // canvas buttons registered during this frame

function setup() {
  const c = createCanvas(windowWidth, windowHeight);
  c.parent("game");
  pixelDensity(Math.min(2, displayDensity()));
  textFont("sans-serif");
  computeView();
  c.elt.addEventListener("pointerdown", onPointerDown);
  c.elt.addEventListener("pointermove", onPointerMove);
  c.elt.addEventListener("pointerup", onPointerUp);
  c.elt.addEventListener("pointercancel", onPointerUp);
  c.elt.addEventListener("contextmenu", e => e.preventDefault());
  buildMenu();
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); computeView(); }

function computeView() {
  const s = Math.min(width / W, height / H);
  view = { s, ox: (width - W * s) / 2, oy: (height - H * s) / 2 };
}

function toRoom(px, py) { return { x: (px - view.ox) / view.s, y: (py - view.oy) / view.s }; }

// ---------------------------------------------------------------- menu (HTML)
function buildMenu() {
  const list = document.getElementById("levels");
  LEVELS.forEach((lv, i) => {
    const b = document.createElement("button");
    b.className = "level";
    const num = document.createElement("span"); num.className = "num"; num.textContent = i + 1;
    const body = document.createElement("span"); body.className = "body";
    const t = document.createElement("b"); t.textContent = lv.title.replace(/^\d+ · /, "");
    const c = document.createElement("small"); c.textContent = lv.concept;
    body.appendChild(t); body.appendChild(c);
    b.appendChild(num); b.appendChild(body);
    b.addEventListener("click", () => openLevel(i));
    list.appendChild(b);
  });
}

function openLevel(i) {
  level = LEVELS[i];
  paused = false;
  level.enter();
  document.getElementById("menu").style.display = "none";
}

function toMenu() {
  level = null;
  paused = false;
  document.getElementById("menu").style.display = "";
}

function restartLevel() { paused = false; level.enter(); }

// ---------------------------------------------------------------- frame
function draw() {
  background(COL.dark);
  if (!level) return;                         // the HTML menu is on top
  const dt = Math.min(deltaTime / 1000, 0.05);
  buttons = [];

  push();
  translate(view.ox, view.oy);
  scale(view.s);
  drawingContext.save();
  drawingContext.beginPath(); drawingContext.rect(0, 0, W, H); drawingContext.clip();

  if (!paused) level.update(dt);
  level.draw();
  if (paused) buttons = [];                   // nothing underneath can be pressed while paused
  drawHeader();
  if (paused) drawPause();

  drawingContext.restore();
  pop();
}

function drawHeader() {
  noStroke(); fill("#24323F"); rect(0, 0, W, HEADER_H);
  btn("‹ Menu", 14, 10, 120, 44, toMenu, { color: "#41505E", size: 19 });
  fill(255); textAlign(LEFT, CENTER); textStyle(BOLD); textSize(24);
  text(level.title, 152, 33); textStyle(NORMAL);
  if (level.drawHeader) level.drawHeader();
  if (level.timed) btn(paused ? "▶ Resume" : "❚❚ Pause", 1126, 10, 140, 44, () => { paused = !paused; }, { color: "#41505E", size: 19 });
  else btn("↺ Reset", 1146, 10, 120, 44, restartLevel, { color: "#41505E", size: 19 });
}

function drawPause() {
  fill(20, 30, 40, 190); noStroke(); rect(0, HEADER_H, W, H - HEADER_H);
  fill(255); textAlign(CENTER, CENTER); textStyle(BOLD); textSize(56);
  text("Paused", W / 2, 250); textStyle(NORMAL);
  btn("▶ Resume", W / 2 - 150, 320, 300, 66, () => { paused = false; });
  btn("↺ Restart", W / 2 - 150, 404, 300, 66, restartLevel, { color: "#6F8091" });
  btn("‹ Back to menu", W / 2 - 150, 488, 300, 66, toMenu, { color: "#6F8091" });
}

// ---------------------------------------------------------------- input
function eventToRoom(ev) {
  const rect = ev.target.getBoundingClientRect();
  return toRoom(ev.clientX - rect.left, ev.clientY - rect.top);
}

function onPointerDown(ev) {
  ev.preventDefault();
  if (!level) return;
  const p = eventToRoom(ev);
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h) { b.action(); return; }
  }
  if (paused || !level.onDown) return;
  try { ev.target.setPointerCapture(ev.pointerId); } catch (e) {}
  level.onDown(p);
}

function onPointerMove(ev) {
  if (!level || paused || !level.onMove) return;
  ev.preventDefault();
  level.onMove(eventToRoom(ev));
}

function onPointerUp() {
  if (level && level.onUp) level.onUp();
}

// Keyboard: Esc = menu, P = pause (timed levels), Space / Right arrow = next step
function keyPressed() {
  if (!level) return;
  if (keyCode === ESCAPE) { toMenu(); return false; }
  if ((key === "p" || key === "P") && level.timed) { paused = !paused; return false; }
  if ((key === " " || keyCode === RIGHT_ARROW) && level.onNext && !paused) { level.onNext(); return false; }
}
