// =====================================================================
// main.js — game flow, screens and input (p5.js).
// Flow: TITLE -> INTRO1 -> ROUND1 -> INTRO2 -> ROUND2 -> INTRO3 -> ROUND3 -> RESULT
// Everything is drawn in a 1280x720 space and scaled to fit the window.
// =====================================================================

const W = 1280, H = 720;
let view = { s: 1, ox: 0, oy: 0 };
let state = "TITLE";
let nickname = "";
let spawns;
let er1, er2, er3 = [];
let results = {};
let buttons = [];
let lastTap = null;
let press = null;            // the current pointer press: { er, patient, x, y, dragging, tried }
let stepChart = null;

const ROUND_INFO = {
  INTRO1: {
    title: "Round 1 — Normal Queue",
    lines: ["Patients line up in the order they arrive.",
            "When the doctor is FREE, double-click the first patient.",
            "No cutting in line! Red patients can't wait long. Watch what happens..."],
  },
  INTRO2: {
    title: "Round 2 — You Are the Priority Queue",
    lines: ["Same patients. Now you may change the order:",
            "DRAG patients to sort the line — most urgent at the front.",
            "Then double-click the first patient, just like before."],
  },
  INTRO3: {
    title: "Round 3 — Four Computers",
    lines: ["Sorting by hand is hard work! Computers do it for us — in different ways.",
            "Just watch: who saves the red patients? \"Steps\" counts how much work each one does.",
            "This round plays at 2x speed."],
  },
};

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
  document.getElementById("startBtn").addEventListener("click", startGame);
  document.getElementById("nickname").addEventListener("keydown", e => { if (e.key === "Enter") startGame(); });
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); computeView(); }

function computeView() {
  const s = Math.min(width / W, height / H);
  view = { s, ox: (width - W * s) / 2, oy: (height - H * s) / 2 };
}

function toRoom(px, py) { return { x: (px - view.ox) / view.s, y: (py - view.oy) / view.s }; }

function startGame() {
  const input = document.getElementById("nickname");
  nickname = input.value.trim().slice(0, 20) || "anonymous";
  const picked = document.querySelector('input[name="mode"]:checked');
  MODE = picked && picked.value === "hard" ? "hard" : "normal";
  spawns = makeSpawns(CONFIG.SEED);
  document.getElementById("title").style.display = "none";
  state = "INTRO1";
}

function draw() {
  background("#1F2A36");
  if (state === "TITLE") return;              // the HTML title screen is on top
  const dt = Math.min(deltaTime / 1000, 0.05);
  buttons = [];

  push();
  translate(view.ox, view.oy);
  scale(view.s);
  drawingContext.save();
  drawingContext.beginPath(); drawingContext.rect(0, 0, W, H); drawingContext.clip();

  if (state === "ROUND1" || state === "ROUND2") {
    const er = state === "ROUND1" ? er1 : er2;
    er.update(dt);
    er.draw({ hint: true });
    drawHUD(er, (state === "ROUND1" ? "Round 1 — Normal Queue" : "Round 2 — You Sort") + (MODE === "hard" ? " · HARD" : ""),
      state === "ROUND1" ? "First come, first served" : "Drag to reorder · most urgent first");
    if (er.clock >= CONFIG.ROUND_SEC) finishRound();
  } else if (state === "ROUND3") {
    for (let k = 0; k < CONFIG.ROUND3_SPEED; k++) for (const e of er3) if (e.clock < CONFIG.ROUND_SEC) e.update(dt);
    drawRound3();
    if (er3.every(e => e.clock >= CONFIG.ROUND_SEC)) finishRound();
  } else if (state.startsWith("INTRO")) {
    drawIntro();
  } else if (state === "RESULT") {
    drawResult();
  }

  drawingContext.restore();
  pop();
}

// ---------------------------------------------------------------- flow
function beginRound(name) {
  if (name === "ROUND1") er1 = new ER("Lazy", spawns, false);
  if (name === "ROUND2") er2 = new ER("Hand", spawns, false);
  if (name === "ROUND3") {
    er3 = ["Lazy", "Tidy", "Picky", "Smart"].map(q => new ER(q, spawns, true));
    er3[3].pyramid = true;
  }
  state = name;
  press = null; lastTap = null;
}

function finishRound() {
  if (state === "ROUND1") { results.r1 = er1.summary(); state = "INTRO2"; }
  else if (state === "ROUND2") { results.r2 = er2.summary(); state = "INTRO3"; }
  else if (state === "ROUND3") {
    results.r3 = er3.map(e => Object.assign({ name: e.queue.name, label: e.queue.label }, e.summary()));
    stepChart = [10, 100, 1000].map(n => ({ n, tidy: stepsForN("Tidy", n, 7), picky: stepsForN("Picky", n, 7), smart: stepsForN("Smart", n, 7) }));
    state = "RESULT";
    Recorder.save(buildRecord());
  }
}

function buildRecord() {
  const r1 = results.r1, r2 = results.r2, r3 = results.r3;
  const by = name => r3.find(x => x.name === name);
  return {
    nickname,
    mode: MODE,
    r1_score: r1.score, r2_score: r2.score,
    r1_saved: r1.saved, r1_lost: r1.lost, r1_left: r1.left, r1_wait: r1.wait, r1_idle: r1.idle,
    r2_saved: r2.saved, r2_lost: r2.lost, r2_left: r2.left, r2_wait: r2.wait, r2_idle: r2.idle, r2_moves: r2.steps,
    r3_steps_tidy: by("Tidy").steps, r3_steps_picky: by("Picky").steps, r3_steps_smart: by("Smart").steps,
    seed: CONFIG.SEED,
    time: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------- input
// Double-click (or double-tap) a patient = send to the doctor.
// Press and move = drag (Round 2 only; Round 1 says "No cutting in line!").
function eventToRoom(ev) {
  const rect = ev.target.getBoundingClientRect();
  return toRoom(ev.clientX - rect.left, ev.clientY - rect.top);
}

function currentER() { return state === "ROUND1" ? er1 : (state === "ROUND2" ? er2 : null); }

function onPointerDown(ev) {
  ev.preventDefault();
  const p = eventToRoom(ev);

  for (const b of buttons) {
    if (p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h) { b.action(); return; }
  }

  const er = currentER();
  if (!er) return;
  const hit = er.patientAt(p.x, p.y);
  const now = performance.now();
  if (hit && lastTap && lastTap.patient === hit && now - lastTap.t < 450) {
    er.trySend(hit);             // double-click / double-tap
    lastTap = null; press = null;
    return;
  }
  lastTap = hit ? { patient: hit, t: now } : null;
  press = hit ? { er, patient: hit, x: p.x, y: p.y, dragging: false, tried: false } : null;
  if (hit) { try { ev.target.setPointerCapture(ev.pointerId); } catch (e) {} }
}

function onPointerMove(ev) {
  if (!press) return;
  ev.preventDefault();
  const p = eventToRoom(ev);
  if (!press.dragging && !press.tried && Math.hypot(p.x - press.x, p.y - press.y) > 14) {
    press.tried = true;
    lastTap = null;              // a drag is not half of a double-click
    press.dragging = press.er.startDrag(press.patient, press.x, press.y);
  }
  if (press.dragging) press.er.dragTo(p.x, p.y);
}

function onPointerUp() {
  if (press && press.dragging) press.er.endDrag();
  press = null;
}

// ---------------------------------------------------------------- drawing helpers
function button(label, x, y, w, h, action, primary = true) {
  const r = toRoom(mouseX, mouseY);
  const hover = r.x > x && r.x < x + w && r.y > y && r.y < y + h;
  noStroke();
  fill(primary ? (hover ? "#2E8B57" : "#3CA36A") : (hover ? "#5B6B7B" : "#6F8091"));
  rect(x, y, w, h, 12);
  fill(255); textAlign(CENTER, CENTER); textSize(24); textStyle(BOLD);
  text(label, x + w / 2, y + h / 2); textStyle(NORMAL);
  buttons.push({ x, y, w, h, action });
}

function drawHUD(er, title, rule) {
  noStroke();
  fill("#24323F"); rect(0, 0, W, 64);
  fill(255); textAlign(LEFT, CENTER); textSize(24); textStyle(BOLD);
  text(title, 24, 32); textStyle(NORMAL);
  fill("#B9C7D4"); textSize(18); text(rule, 24 + textWidth(title) * 1.35 + 30, 33);
  const left = Math.max(0, Math.ceil(CONFIG.ROUND_SEC - er.clock));
  textAlign(RIGHT, CENTER); textSize(20);
  fill("#FFD666"); textStyle(BOLD); text("Score " + er.score(), 760, 32); textStyle(NORMAL);
  fill("#7FE0A0"); text("Saved " + er.stats.saved, 860, 32);
  fill("#FF8A8A"); text("Lost " + er.stats.lost, 980, 32);
  fill("#C9D2DA"); text("Left " + er.stats.left, 1090, 32);
  fill(255); textSize(24); textStyle(BOLD); text(left + "s", 1256, 32); textStyle(NORMAL);
}

function drawIntro() {
  noStroke(); fill("#EEF3F7"); rect(0, 0, W, H);
  const info = ROUND_INFO[state];

  // previous round's numbers
  let y0 = 120;
  if (state === "INTRO2" && results.r1) { drawRoundSummary("Round 1 — Normal Queue", results.r1, 140); y0 = 330; }
  if (state === "INTRO3" && results.r2) {
    drawCompareTable(140);
    y0 = 360;
  }

  fill("#24323F"); textAlign(CENTER, CENTER); textSize(40); textStyle(BOLD);
  text(info.title, W / 2, y0); textStyle(NORMAL);
  fill("#41505E"); textSize(22);
  info.lines.forEach((l, i) => text(l, W / 2, y0 + 60 + i * 36));
  if (MODE === "hard" && state !== "INTRO3") {
    fill("#C0392B"); textSize(20); textStyle(BOLD);
    text("HARD MODE: faster patients, and yellow patients turn red after " + CONFIG.HARD.WORSEN_AFTER + " s!", W / 2, y0 + 172);
    textStyle(NORMAL);
  }
  if (state === "INTRO1") { drawLegend(W / 2, y0 + 220); drawScoreRules(W / 2, y0 + 262); }
  const next = { INTRO1: "ROUND1", INTRO2: "ROUND2", INTRO3: "ROUND3" }[state];
  button("Start " + next.replace("ROUND", "Round "), W / 2 - 130, 610, 260, 64, () => beginRound(next));
}

function drawScoreRules(cx, y) {
  const S = CONFIG.SCORE;
  fill("#6F8091"); textAlign(CENTER, CENTER); textSize(17);
  text("Score:  red +" + S.save[3] + " · yellow +" + S.save[2] + " · green +" + S.save[1] +
       "   |   red lost " + S.lostRed + " · someone leaves " + S.left + " · idle doctor " + S.idlePerSec + "/s", cx, y);
}

function drawLegend(cx, y) {
  const P = CONFIG.PATIENCE;
  const items = [[3, "Critical — waits " + P[3] + " s"],
                 [2, MODE === "hard" ? "Serious — red after " + CONFIG.HARD.WORSEN_AFTER + " s" : "Serious — waits " + P[2] + " s"],
                 [1, "Minor — waits " + P[1] + " s"]];
  items.forEach(([sev, label], i) => {
    const x = cx - 420 + i * 290;
    fill(SEV_COLOR[sev]); rect(x, y - 16, 40, 32, 6);
    fill("#41505E"); textAlign(LEFT, CENTER); textSize(18); text(label, x + 52, y);
  });
}

function drawRoundSummary(title, r, y) {
  fill("#FFFFFF"); stroke("#CBD6E0"); strokeWeight(2); rect(290, y - 50, 700, 140, 16); noStroke();
  fill("#24323F"); textAlign(CENTER, CENTER); textSize(22); textStyle(BOLD); text(title, W / 2, y - 22); textStyle(NORMAL);
  const cells = [["Score", r.score, "#B7791F"], ["Saved", r.saved, "#2E8B57"], ["Lost (red)", r.lost, "#DC3232"], ["Left", r.left, "#6F8091"], ["Red waited", r.wait + "s", "#24323F"]];
  cells.forEach(([k, v, c], i) => {
    const x = 360 + i * 140;
    fill(c); textSize(34); textStyle(BOLD); text(v, x, y + 30); textStyle(NORMAL);
    fill("#6F8091"); textSize(16); text(k, x, y + 62);
  });
}

function drawCompareTable(y) {
  const r1 = results.r1, r2 = results.r2;
  fill("#FFFFFF"); stroke("#CBD6E0"); strokeWeight(2); rect(170, y - 60, 940, 190, 16); noStroke();
  const cols = [["Score", "score"], ["Saved", "saved"], ["Lost (red)", "lost"], ["Left", "left"], ["Red waited", "wait"]];
  textAlign(CENTER, CENTER);
  cols.forEach(([h], i) => { fill("#6F8091"); textSize(16); text(h, 450 + i * 140, y - 30); });
  [["Normal Queue", r1], ["You sorted", r2]].forEach(([name, r], j) => {
    const yy = y + 20 + j * 56;
    fill("#24323F"); textSize(20); textStyle(BOLD); text(name, 290, yy - (j ? 9 : 0)); textStyle(NORMAL);
    if (j) { fill("#6F8091"); textSize(14); text(r.steps + " drags", 290, yy + 15); }
    cols.forEach(([, key], i) => {
      const v = key === "wait" ? r[key] + "s" : r[key];
      let c = "#24323F";
      if (key === "lost" && r[key] > 0) c = "#DC3232";
      if (key === "score") c = j ? "#2E8B57" : "#24323F";
      fill(c); textSize(26); textStyle(key === "score" ? BOLD : NORMAL); text(v, 450 + i * 140, yy); textStyle(NORMAL);
    });
  });
}

function drawRound3() {
  noStroke(); fill("#1F2A36"); rect(0, 0, W, H);
  const pw = 640, ph = 328, s = Math.min(pw / 1280, (ph - 40) / 720);
  er3.forEach((e, i) => {
    const px = (i % 2) * pw, py = 64 + Math.floor(i / 2) * ph;
    push();
    translate(px + (pw - 1280 * s) / 2, py + 38);
    scale(s);
    e.draw({ compact: true });
    if (e.stepFlash > 0) { noFill(); stroke(255, 210, 70, 30 * e.stepFlash); strokeWeight(16); rect(0, 0, 1280, 720); }
    pop();
    // label + numbers
    noStroke(); fill("#2C3B4A"); rect(px, py, pw, 38);
    fill(255); textAlign(LEFT, CENTER); textSize(18); textStyle(BOLD);
    text(e.queue.name + " — " + e.queue.label, px + 12, py + 19); textStyle(NORMAL);
    textAlign(RIGHT, CENTER); textSize(17);
    fill("#7FE0A0"); text("Saved " + e.stats.saved, px + pw - 250, py + 19);
    fill("#FF8A8A"); text("Lost " + e.stats.lost, px + pw - 160, py + 19);
    fill("#FFD666"); text("Steps " + e.queue.steps, px + pw - 12, py + 19);
  });
  // HUD
  fill("#24323F"); rect(0, 0, W, 64);
  fill(255); textAlign(LEFT, CENTER); textSize(24); textStyle(BOLD); text("Round 3 — Four Computers (2x speed)", 24, 32); textStyle(NORMAL);
  const left = Math.max(0, Math.ceil(CONFIG.ROUND_SEC - er3[0].clock));
  textAlign(RIGHT, CENTER); textSize(24); textStyle(BOLD); text(left + "s", 1256, 32); textStyle(NORMAL);
}

function drawResult() {
  noStroke(); fill("#EEF3F7"); rect(0, 0, W, H);
  fill("#24323F"); textAlign(CENTER, CENTER); textSize(34); textStyle(BOLD);
  text("Not first come, first served — most urgent, first served.", W / 2, 44); textStyle(NORMAL);
  const smart = results.r3.find(r => r.name === "Smart");
  fill("#41505E"); textSize(18);
  text((MODE === "hard" ? "HARD MODE · " : "") + "You dragged " + results.r2.steps + " times. On the same patients, the computer's heap (Smart) did " +
       smart.steps + " steps — and never got tired.", W / 2, 84);

  drawCompareTable(170);

  // Round 3 numbers
  const r3 = results.r3;
  fill("#FFFFFF"); stroke("#CBD6E0"); strokeWeight(2); rect(40, 330, 560, 270, 16); noStroke();
  fill("#24323F"); textSize(20); textStyle(BOLD); text("Round 3 — the computers", 320, 360); textStyle(NORMAL);
  ["Method", "Saved", "Lost", "Steps"].forEach((h, i) => { fill("#6F8091"); textSize(16); text(h, 130 + i * 130, 390); });
  r3.forEach((r, j) => {
    const y = 420 + j * 34;
    fill("#24323F"); textSize(18); text(r.name, 130, y);
    text(r.saved, 260, y);
    fill(r.lost > 0 ? "#DC3232" : "#24323F"); text(r.lost, 390, y);
    const best = r.lost === 0 && r.steps === Math.min(...r3.filter(q => q.lost === 0).map(q => q.steps));
    fill(best ? "#2E8B57" : "#24323F"); textStyle(best ? BOLD : NORMAL); text(r.steps, 520, y); textStyle(NORMAL);
  });
  fill("#6F8091"); textSize(14);
  text("With only a few patients, the correct methods are close.", 320, 562);
  text("With many patients, Smart needs far fewer steps  \u2192", 320, 582);

  drawStepChart(640, 330, 600, 260);

  fill("#41505E"); textSize(18); text(Recorder.status, W / 2, 620);
  button("Play again", W / 2 - 110, 645, 220, 56, () => { results = {}; Recorder.status = ""; state = "INTRO1"; }, false);
}

// Steps needed for 10 / 100 / 1,000 patients. Each group is scaled to its own tallest bar,
// and the label under Smart says how many times fewer steps it needs than the best other method.
function drawStepChart(x, y, w, h) {
  fill("#FFFFFF"); stroke("#CBD6E0"); strokeWeight(2); rect(x, y, w, h, 16); noStroke();
  fill("#24323F"); textAlign(CENTER, CENTER); textSize(20); textStyle(BOLD);
  text("More patients = more work", x + w / 2, y + 30); textStyle(NORMAL);
  const series = [["tidy", "Tidy", "#8FA3B5"], ["picky", "Picky", "#C9A66B"], ["smart", "Smart", "#3CA36A"]];
  const baseY = y + h - 58, chartH = h - 162, groupW = (w - 60) / 3;
  stepChart.forEach((row, g) => {
    const gx = x + 30 + g * groupW;
    const top = Math.max(row.tidy, row.picky, row.smart);
    series.forEach(([key, , col], k) => {
      const v = row[key];
      const bh = Math.max(3, chartH * v / top);
      const bx = gx + 20 + k * 52;
      fill(col); rect(bx, baseY - bh, 44, bh, 4);
      fill("#24323F"); textSize(13); text(shortNum(v), bx + 22, baseY - bh - 10);
    });
    fill("#41505E"); textSize(15); text(row.n.toLocaleString("en-US") + " patients", gx + 98, baseY + 16);
    const ratio = Math.min(row.tidy, row.picky) / row.smart;
    if (ratio >= 1.5) { fill("#2E8B57"); textSize(14); textStyle(BOLD); text("Smart: " + Math.round(ratio) + "x fewer", gx + 98, baseY + 38); textStyle(NORMAL); }
  });
  series.forEach(([, name, col], k) => {
    fill(col); rect(x + 24 + k * 75, y + 52, 14, 14, 3);
    fill("#41505E"); textAlign(LEFT, CENTER); textSize(14); text(name, x + 42 + k * 75, y + 59);
  });
  textAlign(CENTER, CENTER);
}

function shortNum(v) {
  if (v >= 1e6) return (v / 1e6).toFixed(1) + "M";
  if (v >= 1e4) return Math.round(v / 1e3) + "k";
  if (v >= 1e3) return (v / 1e3).toFixed(1) + "k";
  return String(v);
}
