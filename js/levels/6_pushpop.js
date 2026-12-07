// =====================================================================
// Level 6 — Push & Pop, step by step.
// The priority queue is a max heap. The player chooses push or pop, then presses
// "Next step" and follows the highlighted line of pseudocode.
// Each operation is a generator: every `yield` is one step shown to the player.
// =====================================================================
(function () {
  const AREA = { x: 150, y: 126, w: 640, dy: 90 };
  const ARR = { x: 46, y: 478, cell: 50 };
  const DOC = { x: 40, y: 84, w: 130, h: 120 };
  const CODE = [
    { t: "push(x):", head: true },                                     // 0
    { t: "put x in the next empty spot", in: 1 },                      // 1
    { t: "while x is more urgent than its parent:", in: 1 },           // 2
    { t: "swap x with its parent", in: 2 },                            // 3
    { t: "" },                                                         // 4
    { t: "pop():", head: true },                                       // 5
    { t: "send the top patient to the doctor", in: 1 },                // 6
    { t: "move the last patient to the top", in: 1 },                  // 7
    { t: "while a child is more urgent:", in: 1 },                     // 8
    { t: "swap with the more urgent child", in: 2 },                   // 9
  ];
  let heap, op, cur, pushVal, auto, autoT, leaving, seen;

  function swap(i, j) { [heap[i], heap[j]] = [heap[j], heap[i]]; }

  function* pushOp(v) {
    const t = new Tok(String(v), v, 720, 100);
    heap.push(t);
    let i = heap.length - 1;
    yield { line: 1, hi: [i], msg: v + " takes the next empty spot at the bottom." };
    while (true) {
      if (i === 0) { yield { line: 2, hi: [0], msg: v + " is at the top — there is no parent to compare with. Stop." }; break; }
      const par = (i - 1) >> 1, pv = heap[par].val;
      if (v > pv) {
        yield { line: 2, hi: [i, par], msg: "Is " + v + " more urgent than its parent " + pv + "?  Yes." };
        swap(i, par); i = par;
        yield { line: 3, hi: [i], msg: "Swap: " + v + " moves up, " + pv + " moves down." };
      } else {
        yield { line: 2, hi: [i, par], msg: "Is " + v + " more urgent than its parent " + pv + "?  No — stop." };
        break;
      }
    }
    return "push(" + v + ") is done. The most urgent patient (" + heap[0].val + ") is at the top.";
  }

  function* popOp() {
    const top = heap[0];
    leaving = top;
    seen.push(top.val);
    if (seen.length > 14) seen.shift();
    yield { line: 6, hi: [], msg: "The top patient (" + top.val + ") is the most urgent, so " + top.val + " goes to the doctor." };
    const last = heap.pop();
    if (heap.length === 0) return "pop() is done. The heap is empty now.";
    heap[0] = last;
    const v = last.val;
    let i = 0;
    yield { line: 7, hi: [0], msg: "The last patient (" + v + ") moves to the top, so the tree has no gap." };
    while (true) {
      const l = 2 * i + 1, r = 2 * i + 2, n = heap.length;
      if (l >= n) { yield { line: 8, hi: [i], msg: v + " has no children. Stop." }; break; }
      const c = (r < n && heap[r].val > heap[l].val) ? r : l, cv = heap[c].val;
      const kids = r < n ? [l, r] : [l];
      if (cv > v) {
        yield { line: 8, hi: [i].concat(kids), msg: "Is a child more urgent than " + v + "?  Yes: " + cv + "." };
        swap(i, c); i = c;
        yield { line: 9, hi: [i], msg: "Swap with the more urgent child: " + cv + " moves up, " + v + " moves down." };
      } else {
        yield { line: 8, hi: [i].concat(kids), msg: "Is a child more urgent than " + v + "?  No — stop." };
        break;
      }
    }
    return "pop() is done. The next most urgent patient (" + heap[0].val + ") is at the top.";
  }

  function step() {
    if (!op) return;
    const r = op.next();
    if (r.done) { cur = { line: -1, hi: [], msg: r.value }; op = null; auto = false; }
    else cur = r.value;
    autoT = 0;
  }

  function startPush() {
    if (op || heap.length >= CONFIG.MAX_NODES) return;
    op = pushOp(pushVal);
    pushVal = 1 + Math.floor(Math.random() * 9);
    step();
  }

  function startPop() {
    if (op || heap.length === 0) return;
    op = popOp();
    step();
  }

  LEVELS.push({
    title: "6 · Push & Pop",
    concept: "Follow the priority queue one step at a time",
    enter() {
      heap = []; op = null; auto = false; autoT = 0; leaving = null; seen = [];
      [9, 7, 8, 3, 5, 4].forEach((v, i) => { const p = treePos(i, AREA); heap.push(new Tok(String(v), v, p.x, p.y)); });
      pushVal = 6;
      cur = { line: -1, hi: [], msg: "This priority queue is a max heap. Choose push or pop, then press \"Next step\"." };
    },
    update(dt) {
      heap.forEach((t, i) => { if (t === leaving) return; const p = treePos(i, AREA); t.tx = p.x; t.ty = p.y; t.update(); });
      if (leaving) { leaving.tx = DOC.x + DOC.w / 2; leaving.ty = DOC.y + 72; leaving.update(); }
      if (auto && op) { autoT += dt; if (autoT >= CONFIG.AUTO_STEP_SEC) step(); }
    },
    draw() {
      background(COL.bg);
      const n = heap.length, hi = cur.hi || [];
      drawDoctorBox(DOC.x, DOC.y, DOC.w, DOC.h, "DOCTOR");
      drawTreeEdges(n, AREA, i => (hi.includes(i) && hi.includes((i - 1) >> 1)) ? COL.blue : null);
      heap.forEach((t, i) => {
        if (t === leaving) return;
        const c = urgencyColor(t.val);
        t.draw({ col: c, textCol: tokTextCol(c), ring: hi.includes(i) ? COL.blue : null, r: 30, size: 25 });
      });
      if (leaving) { const c = urgencyColor(leaving.val); leaving.draw({ col: c, textCol: tokTextCol(c), r: 30, size: 25 }); }

      // the heap as a list
      fill(COL.ink); textAlign(LEFT, CENTER); textSize(17); textStyle(BOLD);
      text("The heap as a list:", ARR.x, ARR.y - 20); textStyle(NORMAL);
      const hiMap = {}; hi.forEach(i => { hiMap[i] = COL.blue; });
      drawArray(ARR.x, ARR.y, ARR.cell, CONFIG.MAX_NODES, heap.map(t => t.label), hiMap, i => urgencyColor(heap[i].val));
      fill(COL.muted); textAlign(LEFT, CENTER); textSize(17);
      text("Seen by the doctor:  " + (seen.length ? seen.slice(-10).join("  ") : "—"), 826, 512);

      drawCode(812, 84, 440, "PSEUDOCODE — PRIORITY QUEUE", CODE, cur.line, 16);
      msgBox(40, 552, 1200, 64, cur.msg);

      // controls
      const busy = !!op, full = n >= CONFIG.MAX_NODES;
      const c = urgencyColor(pushVal);
      btn("−", 40, 634, 50, 66, () => { pushVal = pushVal > 1 ? pushVal - 1 : 9; }, { color: "#6F8091", disabled: busy });
      noStroke(); fill(c); ellipse(124, 667, 60, 60);
      fill(tokTextCol(c)); textAlign(CENTER, CENTER); textStyle(BOLD); textSize(26); text(pushVal, 124, 668); textStyle(NORMAL);
      btn("+", 158, 634, 50, 66, () => { pushVal = pushVal < 9 ? pushVal + 1 : 1; }, { color: "#6F8091", disabled: busy });
      btn("push(" + pushVal + ")", 224, 634, 190, 66, startPush, { color: COL.blue, disabled: busy || full });
      btn("pop()", 430, 634, 190, 66, startPop, { color: COL.red, disabled: busy || n === 0 });
      btn("Next step ▶", 720, 634, 260, 66, step, { disabled: !busy, pulse: busy && !auto });
      btn(auto ? "❚❚ Stop auto" : "Auto ▶▶", 1000, 634, 240, 66, () => { auto = !auto; autoT = 0; }, { color: "#6F8091", disabled: !busy });
    },
    onNext() { step(); },
  });
})();
