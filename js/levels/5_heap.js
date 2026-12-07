// =====================================================================
// Level 5 — Max Heap.
// Rule: every parent is at least as urgent as its children.
// Puzzle: tap a patient who is MORE urgent than their parent to swap them up,
// until the whole tree obeys the rule.
// =====================================================================
(function () {
  const AREA = { x: 40, y: 140, w: 780, dy: 100 };
  let toks, swaps, msg, hint;

  function shuffled(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function broken(i) { return i > 0 && toks[i].val > toks[(i - 1) >> 1].val; }
  function brokenList() { const r = []; for (let i = 1; i < toks.length; i++) if (broken(i)) r.push(i); return r; }

  function newPuzzle() {
    const n = 7 + Math.floor(Math.random() * 3);            // 7 to 9 patients, urgency 1-9, all different
    let vals;
    do { vals = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n); toks = vals.map((v, i) => { const p = treePos(i, AREA); return new Tok(String(v), v, p.x, p.y); }); }
    while (brokenList().length < 3);
    swaps = 0; hint = -1;
    msg = "Red lines break the rule: the child is MORE urgent than the parent. Tap that child to swap them.";
  }

  function tap(i) {
    hint = -1;
    if (i === 0) { msg = "The top has no parent. Look for a red line."; toks[i].shake = 20; return; }
    const par = (i - 1) >> 1;
    if (!broken(i)) {
      toks[i].shake = 20;
      msg = toks[i].val + " is fine: its parent " + toks[par].val + " is more urgent. Look for a red line.";
      return;
    }
    const a = toks[i].val, b = toks[par].val;
    [toks[i], toks[par]] = [toks[par], toks[i]];
    swaps++;
    const left = brokenList().length;
    msg = left === 0
      ? "✔ It is a max heap! Every parent is more urgent than its children, so the most urgent (" + toks[0].val + ") is at the top."
      : a + " moves up, " + b + " moves down.  " + left + " red line" + (left > 1 ? "s" : "") + " left.";
  }

  LEVELS.push({
    title: "5 · Max Heap",
    concept: "The parent is always more urgent than its children",
    enter() { newPuzzle(); },
    update() {
      toks.forEach((t, i) => { const p = treePos(i, AREA); t.tx = p.x; t.ty = p.y; t.update(); });
    },
    draw() {
      background(COL.bg);
      const bad = brokenList();
      const done = bad.length === 0;
      drawTreeEdges(toks.length, AREA, i => broken(i) ? COL.red : (done ? COL.green : null));
      toks.forEach((t, i) => {
        const c = urgencyColor(t.val);
        const ring = i === hint ? COL.blue : (done && i === 0 ? COL.green : null);
        t.draw({ col: c, textCol: tokTextCol(c), ring, r: 32, size: 26 });
      });
      if (done) {
        fill(COL.green); textAlign(CENTER, CENTER); textStyle(BOLD); textSize(18);
        text("most urgent", toks[0].x, toks[0].y - 50); textStyle(NORMAL);
      }

      panel(850, 84, 390, 330);
      noStroke(); fill(COL.ink); textAlign(LEFT, TOP); textStyle(BOLD); textSize(22);
      text("Max heap", 872, 102); textStyle(NORMAL);
      fill("#41505E"); textSize(18);
      text("A complete binary tree with\none rule:\n\n" +
           "Every parent is at least as\nurgent as its children.\n\n" +
           "So the most urgent patient is\nalways at the top.\n\n" +
           "The number is the urgency\n(9 = most urgent).", 872, 142);

      fill(COL.ink); textAlign(LEFT, CENTER); textSize(20);
      text("Swaps: " + swaps + "      Red lines left: " + bad.length, 850, 446);

      msgBox(40, 590, 780, 110, msg, done ? "#1E7A44" : COL.ink);
      btn("Hint", 850, 590, 185, 50, () => { if (bad.length) { hint = bad[0]; msg = "Try the patient with the blue ring."; } }, { color: "#6F8091", size: 20, disabled: done });
      btn("New puzzle", 1055, 590, 185, 50, newPuzzle, { color: COL.blue, size: 20, pulse: done });
      fill(COL.muted); textAlign(LEFT, TOP); textSize(15);
      text("Next: level 6 shows how a computer keeps\nthis rule when patients arrive and leave.", 850, 654);
    },
    onDown(p) {
      const i = toks.findIndex(t => t.hit(p.x, p.y, 32));
      if (i >= 0) tap(i);
    },
  });
})();
