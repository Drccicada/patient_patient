// =====================================================================
// Level 1 — Queue: first in, first out.
// The player presses enqueue / dequeue and watches the line and the pseudocode.
// =====================================================================
(function () {
  const LINE_X = 300, LINE_Y = 250, GAP = 96, MAX = 9;
  const CODE = [
    { t: "enqueue(patient):", head: true },
    { t: "add patient at the BACK of the line", in: 1 },
    { t: "" },
    { t: "dequeue():", head: true },
    { t: "take the patient at the FRONT of the line", in: 1 },
    { t: "everyone else moves one step forward", in: 1 },
  ];
  let line, next, served, withDoctor, active, msg;

  function enqueue() {
    if (line.length >= MAX) { msg = "The waiting room is full — call a patient first."; active = -1; return; }
    const t = new Tok("#" + next, next, 1320, LINE_Y);
    next++;
    line.push(t);
    active = 1;
    msg = "Patient " + t.label + " arrives and stands at the BACK of the line.";
  }

  function dequeue() {
    if (line.length === 0) { msg = "The line is empty — nobody to call."; active = -1; return; }
    const t = line.shift();
    if (withDoctor) withDoctor.fading = true;
    withDoctor = t;
    served.push(t.label);
    if (served.length > 12) served.shift();
    active = 4;
    msg = "Patient " + t.label + " was first in, so " + t.label + " is first out. FIFO = First In, First Out.";
  }

  LEVELS.push({
    title: "1 · Queue",
    concept: "First come, first served (FIFO)",
    enter() {
      line = []; next = 1; served = []; withDoctor = null; active = -1;
      for (let i = 0; i < 4; i++) { const t = new Tok("#" + next, next, LINE_X + i * GAP, LINE_Y); next++; line.push(t); }
      msg = "A queue is a waiting line. Press the buttons and watch who leaves first.";
    },
    update() {
      line.forEach((t, i) => { t.tx = LINE_X + i * GAP; t.ty = LINE_Y; t.update(); });
      if (withDoctor) { withDoctor.tx = 135; withDoctor.ty = LINE_Y + 10; withDoctor.update(); }
    },
    draw() {
      background(COL.bg);
      // doctor + line
      drawDoctorBox(40, 150, 190, 200, "DOCTOR");
      fill(COL.muted); textAlign(CENTER, CENTER); textSize(18); textStyle(BOLD);
      text("FRONT", LINE_X, LINE_Y - 70);
      if (line.length > 1) text("BACK", LINE_X + (line.length - 1) * GAP, LINE_Y - 70);
      textStyle(NORMAL);
      stroke(COL.line); strokeWeight(3); line_(LINE_X - 50, LINE_Y + 52, LINE_X + (MAX - 1) * GAP + 50, LINE_Y + 52); noStroke();
      fill(COL.muted); textSize(16); text("← patients walk this way", LINE_X + 4 * GAP, LINE_Y + 76);
      if (withDoctor) withDoctor.draw({ col: COL.blue, r: 34 });
      for (const t of line) t.draw({ col: "#5A82C8", r: 34 });

      // who has been seen
      fill(COL.ink); textAlign(LEFT, CENTER); textSize(20);
      text("Seen by the doctor (in order):  " + (served.length ? served.join("  ") : "—"), 40, 392);

      // code + message + buttons
      drawCode(40, 430, 620, "PSEUDOCODE — QUEUE", CODE, active);
      msgBox(690, 430, 550, 110, msg);
      btn("enqueue  (a patient arrives)", 690, 560, 550, 62, enqueue, { color: COL.blue });
      btn("dequeue  (the doctor calls the next one)", 690, 636, 550, 62, dequeue);
    },
    onDown(p) {
      const i = line.findIndex(t => t.hit(p.x, p.y, 34));
      if (i < 0) return;
      if (i === 0) { dequeue(); return; }
      line[i].shake = 24;
      active = 4;
      msg = "No cutting in line! In a queue, only the FRONT patient can leave.";
    },
  });

  // p5's line() is hidden by the local variable "line" above, so keep a handle to it.
  function line_(a, b, c, d) { window.line(a, b, c, d); }
})();
