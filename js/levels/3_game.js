// =====================================================================
// Level 3 — Be the Priority Queue: the 3-minute sorting game.
// Patients arrive at the back; the player drags them into order.
// The doctor always takes whoever is FIRST in line. No score — just Saved / Lost / Left.
// =====================================================================
(function () {
  let phase, er, press;      // phase: "intro" | "play" | "end"

  function start(mode) {
    MODE = mode;
    er = new ER(makeSpawns(CONFIG.SEED));
    press = null;
    phase = "play";
  }

  function mmss(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); }

  function drawIntro() {
    background(COL.bg);
    fill(COL.ink); textAlign(CENTER, CENTER); textStyle(BOLD); textSize(44);
    text("You are the priority queue", W / 2, 150); textStyle(NORMAL);
    fill("#41505E"); textSize(23);
    ["New patients sit at the BACK of the line.",
     "The doctor always takes whoever is FIRST in line.",
     "DRAG patients to change the order — put the most urgent at the front.",
     "An ambulance brings a group of patients every " + CONFIG.AMBULANCE.every + " seconds."]
      .forEach((l, i) => text(l, W / 2, 215 + i * 38));
    const P = CONFIG.PATIENCE;
    [[3, "Critical — can wait " + P[3] + " s"], [2, "Serious — can wait " + P[2] + " s"], [1, "Minor — can wait " + P[1] + " s"]]
      .forEach(([sev, label], i) => {
        const x = 230 + i * 290;
        fill(SEV_COLOR[sev]); noStroke(); rect(x, 392, 40, 32, 6);
        fill("#41505E"); textAlign(LEFT, CENTER); textSize(19); text(label, x + 52, 408);
      });
    textAlign(CENTER, CENTER); fill(COL.muted); textSize(18);
    text("One game lasts " + Math.round(CONFIG.GAME_SEC / 60) + " minutes. You can pause or leave at any time.", W / 2, 470);
    btn("Start", W / 2 - 300, 520, 280, 72, () => start("normal"));
    btn("Start — Hard mode", W / 2 + 20, 520, 280, 72, () => start("hard"), { color: COL.red });
    fill(COL.muted); textSize(16);
    text("Hard mode: patients come faster, and Serious patients turn Critical after " + CONFIG.HARD.WORSEN_AFTER + " s.", W / 2, 620);
  }

  function drawEnd() {
    er.draw();
    fill(20, 30, 40, 170); noStroke(); rect(0, HEADER_H, W, H - HEADER_H);
    panel(290, 170, 700, 400);
    const s = er.stats;
    noStroke(); fill(COL.ink); textAlign(CENTER, CENTER); textStyle(BOLD); textSize(36);
    text("Time's up!", W / 2, 222); textStyle(NORMAL);
    [["Saved", s.saved, "#2E8B57"], ["Lost (critical)", s.lost, COL.red], ["Left", s.left, COL.muted]].forEach(([k, v, c], i) => {
      const x = 460 + i * 180;
      fill(c); textSize(54); textStyle(BOLD); text(v, x, 310); textStyle(NORMAL);
      fill(COL.muted); textSize(17); text(k, x, 356);
    });
    fill("#41505E"); textSize(19);
    text(s.lost === 0 ? "No critical patient was lost — you were a perfect priority queue!"
      : "A priority queue always keeps the most urgent patient at the front.", W / 2, 410);
    text("You moved patients " + er.queue.moves + " times. Levels 4 to 6 show how a computer does it.", W / 2, 440);
    btn("Play again", 380, 480, 250, 64, () => { phase = "intro"; });
    btn("‹ Back to menu", 650, 480, 250, 64, toMenu, { color: "#6F8091" });
  }

  LEVELS.push({
    title: "3 · Be the Priority Queue",
    concept: "A 3-minute game: sort the patients yourself",
    get timed() { return phase === "play"; },      // shows the Pause button while playing
    enter() { phase = "intro"; er = null; press = null; },
    update(dt) {
      if (phase !== "play") return;
      er.update(dt);
      if (er.clock >= CONFIG.GAME_SEC) { er.drag = null; press = null; phase = "end"; }
    },
    draw() {
      if (phase === "intro") drawIntro();
      else if (phase === "play") er.draw();
      else drawEnd();
    },
    drawHeader() {
      if (phase === "intro") return;
      textAlign(LEFT, CENTER); textSize(20); textStyle(BOLD);
      if (MODE === "hard") { fill("#FF8A80"); text("HARD", 500, 33); }
      fill("#7FE0A0"); text("Saved " + er.stats.saved, 590, 33);
      fill("#FF8A80"); text("Lost " + er.stats.lost, 720, 33);
      fill("#C9D3DC"); text("Left " + er.stats.left, 830, 33);
      fill(255); textAlign(RIGHT, CENTER); textSize(24);
      text(mmss(CONFIG.GAME_SEC - er.clock), 1104, 33); textStyle(NORMAL);
    },
    onDown(p) {
      if (phase !== "play") return;
      const hit = er.patientAt(p.x, p.y);
      press = hit ? { patient: hit, x: p.x, y: p.y, dragging: false } : null;
    },
    onMove(p) {
      if (phase !== "play" || !press) return;
      if (!press.dragging && Math.hypot(p.x - press.x, p.y - press.y) > 8) {
        press.dragging = er.startDrag(press.patient, press.x, press.y);
        if (!press.dragging) { press = null; return; }
      }
      if (press.dragging) er.dragTo(p.x, p.y);
    },
    onUp() {
      if (press && press.dragging && er) er.endDrag();
      press = null;
    },
  });
})();
