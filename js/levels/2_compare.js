// =====================================================================
// Level 2 — Queue vs Priority Queue.
// The same patients arrive in two lines. "Call next" shows who each line sends.
// =====================================================================
(function () {
  const X0 = 300, GAP = 92, MAX = 9, Y_Q = 185, Y_PQ = 415;
  const START = [1, 1, 2, 3, 1, 3];                 // green, green, yellow, red, green, red
  let q, pq, next, docQ, docPQ, seenQ, seenPQ, msg;

  // more urgent first; same urgency -> earlier ticket first
  function before(a, b) { return a.val.sev !== b.val.sev ? a.val.sev > b.val.sev : a.val.n < b.val.n; }

  function arrive(sev, quiet) {
    if (q.length >= MAX) { msg = "The waiting room is full — call a patient first."; return; }
    const n = next++;
    const a = new Tok("#" + n, { sev, n }, 1330, Y_Q);
    const b = new Tok("#" + n, { sev, n }, 1330, Y_PQ);
    q.push(a);
    let i = pq.length;
    while (i > 0 && before(b, pq[i - 1])) i--;
    pq.splice(i, 0, b);
    if (quiet) return;
    msg = "#" + n + " (" + SEV_NAME[sev] + ") arrives.  Queue: goes to the back.  " +
      "Priority queue: " + (i === pq.length - 1 ? "also at the back — nobody behind is less urgent." : "moves ahead of everyone less urgent.");
  }

  function callNext() {
    if (q.length === 0) { msg = "Both lines are empty. Add some patients."; return; }
    const a = q.shift(), b = pq.shift();
    if (docQ) docQ.fading = true;
    if (docPQ) docPQ.fading = true;
    docQ = a; docPQ = b;
    seenQ.push(a); seenPQ.push(b);
    if (seenQ.length > 10) { seenQ.shift(); seenPQ.shift(); }
    if (a.val.n === b.val.n) {
      msg = "Both lines send #" + a.val.n + ". Here the first to arrive is also the most urgent.";
    } else {
      msg = "Queue sends #" + a.val.n + " (" + SEV_NAME[a.val.sev] + ") — it came first.   " +
        "Priority queue sends #" + b.val.n + " (" + SEV_NAME[b.val.sev] + ") — it is the most urgent.";
    }
  }

  function redsWaiting(list) { return list.filter(t => t.val.sev === 3).length; }

  function drawLane(y, name, rule, list, doc, seen) {
    fill(COL.ink); textAlign(LEFT, CENTER); textStyle(BOLD); textSize(24);
    text(name, 40, y - 78); textStyle(NORMAL);
    fill(COL.muted); textSize(18); text(rule, 40 + textWidthOf(name, 24) + 18, y - 77);
    const reds = redsWaiting(list);
    fill(reds ? COL.red : COL.green); textAlign(RIGHT, CENTER); textStyle(BOLD); textSize(19);
    text("Critical patients still waiting: " + reds, 1240, y - 78); textStyle(NORMAL);

    drawDoctorBox(40, y - 52, 170, 104, "DOCTOR");
    stroke(COL.line); strokeWeight(3); line(X0 - 46, y + 46, X0 + (MAX - 1) * GAP + 46, y + 46); noStroke();
    fill(COL.muted); textAlign(CENTER, CENTER); textSize(14); text("FRONT", X0, y - 44);
    if (doc) doc.draw({ col: sevColor(doc.val.sev), textCol: tokTextCol(sevColor(doc.val.sev)), r: 30, size: 20 });
    for (const t of list) t.draw({ col: sevColor(t.val.sev), textCol: tokTextCol(sevColor(t.val.sev)), r: 30, size: 20 });

    // order seen so far
    fill(COL.muted); textAlign(LEFT, CENTER); textSize(16); text("Seen so far:", 40, y + 78);
    seen.forEach((t, i) => {
      const c = sevColor(t.val.sev);
      fill(c); noStroke(); ellipse(160 + i * 46, y + 78, 36, 36);
      fill(tokTextCol(c)); textAlign(CENTER, CENTER); textSize(13); textStyle(BOLD);
      text(t.label, 160 + i * 46, y + 79); textStyle(NORMAL);
    });
  }

  function textWidthOf(s, size) { push(); textSize(size); textStyle(BOLD); const w = textWidth(s); pop(); return w; }

  LEVELS.push({
    title: "2 · Queue vs Priority Queue",
    concept: "Who goes first: the earliest or the most urgent?",
    enter() {
      q = []; pq = []; next = 1; docQ = docPQ = null; seenQ = []; seenPQ = [];
      START.forEach(s => arrive(s, true));
      q.forEach((t, i) => { t.x = X0 + i * GAP; });
      pq.forEach((t, i) => { t.x = X0 + i * GAP; });
      msg = "The same six patients wait in both lines. Press \"Call next patient\" and compare.";
    },
    update() {
      q.forEach((t, i) => { t.tx = X0 + i * GAP; t.ty = Y_Q; t.update(); });
      pq.forEach((t, i) => { t.tx = X0 + i * GAP; t.ty = Y_PQ; t.update(); });
      if (docQ) { docQ.tx = 125; docQ.ty = Y_Q + 10; docQ.update(); }
      if (docPQ) { docPQ.tx = 125; docPQ.ty = Y_PQ + 10; docPQ.update(); }
    },
    draw() {
      background(COL.bg);
      drawLane(Y_Q, "Queue", "first come, first served", q, docQ, seenQ);
      stroke(COL.line); strokeWeight(2); line(40, 300, 1240, 300); noStroke();
      drawLane(Y_PQ, "Priority Queue", "most urgent, first served", pq, docPQ, seenPQ);

      msgBox(40, 530, 1200, 62, msg);
      const full = q.length >= MAX;
      fill(COL.muted); textAlign(LEFT, CENTER); textSize(17); text("A patient arrives:", 40, 648);
      btn("+ Minor", 200, 616, 170, 64, () => arrive(1), { color: COL.green, disabled: full });
      btn("+ Serious", 384, 616, 170, 64, () => arrive(2), { color: COL.yellow, textColor: 30, disabled: full });
      btn("+ Critical", 568, 616, 170, 64, () => arrive(3), { color: COL.red, disabled: full });
      btn("Call next patient ▶", 880, 616, 360, 64, callNext, { color: COL.blue, pulse: seenQ.length === 0 });
    },
  });
})();
