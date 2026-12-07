// =====================================================================
// Level 4 — Complete Binary Tree.
// Add / remove patients and see the tree fill level by level, left to right,
// and how the same tree is stored as a simple list.
// =====================================================================
(function () {
  const AREA = { x: 40, y: 130, w: 780, dy: 92 };
  const ARR = { x: 46, y: 520, cell: 52 };
  const NAMES = "ABCDEFGHIJKLMNO";
  let toks, sel, msg;

  function add() {
    if (toks.length >= CONFIG.MAX_NODES) { msg = "The tree is full (4 levels). Remove someone or press Reset."; return; }
    const i = toks.length;
    toks.push(new Tok(NAMES[i], i, 880, 110));
    sel = -1;
    const lv = Math.floor(Math.log2(i + 1));
    msg = NAMES[i] + " takes the next empty spot: level " + (lv + 1) + ", as far left as possible. Position " + i + " in the list.";
  }

  function removeLast() {
    if (toks.length === 0) { msg = "The tree is empty."; return; }
    const t = toks.pop();
    sel = -1;
    msg = "Only the LAST patient (" + t.label + ") can be removed without leaving a gap.";
  }

  function select(i) {
    sel = i;
    const n = toks.length, par = (i - 1) >> 1, l = 2 * i + 1, r = 2 * i + 2;
    let s = toks[i].label + " is at position " + i + ".  ";
    s += i === 0 ? "It is the top (no parent).  " : "Parent: (" + i + " − 1) ÷ 2 = position " + par + " → " + toks[par].label + ".  ";
    const kids = [l, r].filter(k => k < n);
    s += kids.length ? "Children: 2×" + i + "+1 and 2×" + i + "+2 → " + kids.map(k => toks[k].label).join(", ") + "." : "No children yet.";
    msg = s;
  }

  function ringOf(i) {
    if (sel < 0) return null;
    if (i === sel) return COL.ink;
    if (i === (sel - 1) >> 1 && sel > 0) return COL.blue;
    if (i === 2 * sel + 1 || i === 2 * sel + 2) return COL.orange;
    return null;
  }

  LEVELS.push({
    title: "4 · Complete Binary Tree",
    concept: "A tree with no gaps — it fits in a simple list",
    enter() {
      toks = []; sel = -1;
      for (let i = 0; i < 6; i++) { const p = treePos(i, AREA); toks.push(new Tok(NAMES[i], i, p.x, p.y)); }
      msg = "Add patients and watch where they go. Tap a patient to see its parent and children.";
    },
    update() {
      toks.forEach((t, i) => { const p = treePos(i, AREA); t.tx = p.x; t.ty = p.y; t.update(); });
    },
    draw() {
      background(COL.bg);
      const n = toks.length;
      // level guides
      fill(COL.muted); textAlign(LEFT, CENTER); textSize(14);
      for (let lv = 0; lv < 4; lv++) text("level " + (lv + 1), 44, AREA.y + lv * AREA.dy - 44);
      drawTreeEdges(n, AREA, i => (sel >= 0 && (i === sel || (i - 1) >> 1 === sel)) ? (i === sel ? COL.blue : COL.orange) : null);
      // next empty spot
      if (n < CONFIG.MAX_NODES) {
        const p = treePos(n, AREA);
        push(); noFill(); stroke(COL.muted); strokeWeight(3); drawingContext.setLineDash([7, 7]);
        ellipse(p.x, p.y, 60, 60); drawingContext.setLineDash([]);
        noStroke(); fill(COL.muted); textAlign(CENTER, CENTER); textSize(13); text("next", p.x, p.y); pop();
      }
      toks.forEach((t, i) => t.draw({ col: "#5A82C8", ring: ringOf(i), r: 30 }));

      // the same tree as a list
      fill(COL.ink); textAlign(LEFT, CENTER); textSize(18); textStyle(BOLD);
      text("The same tree stored as a list (read the tree row by row):", ARR.x, ARR.y - 22); textStyle(NORMAL);
      const hi = {};
      for (let i = 0; i < n; i++) { const r = ringOf(i); if (r) hi[i] = r; }
      drawArray(ARR.x, ARR.y, ARR.cell, CONFIG.MAX_NODES, toks.map(t => t.label), hi);

      // rules
      panel(850, 84, 390, 300);
      noStroke(); fill(COL.ink); textAlign(LEFT, TOP); textStyle(BOLD); textSize(22);
      text("Complete binary tree", 872, 102); textStyle(NORMAL);
      fill("#41505E"); textSize(18);
      text("• Every patient has at most 2\n   patients below (children).\n" +
           "• Fill it level by level,\n   from left to right.\n" +
           "• No gaps allowed.\n\n" +
           "Because there are no gaps, we\ndon't need arrows — a list is enough.", 872, 142);
      // legend for selection
      const lg = [[COL.ink, "selected"], [COL.blue, "parent"], [COL.orange, "children"]];
      lg.forEach(([c, t], i) => {
        noFill(); stroke(c); strokeWeight(5); ellipse(872 + i * 128, 412, 22, 22);
        noStroke(); fill(COL.muted); textAlign(LEFT, CENTER); textSize(15); text(t, 890 + i * 128, 412);
      });

      msgBox(40, 606, 760, 96, msg);
      btn("+ Add a patient", 830, 606, 410, 44, add, { color: COL.blue, size: 20, disabled: n >= CONFIG.MAX_NODES });
      btn("− Remove the last one", 830, 658, 410, 44, removeLast, { color: "#6F8091", size: 20, disabled: n === 0 });
    },
    onDown(p) {
      let i = toks.findIndex(t => t.hit(p.x, p.y, 30));
      if (i < 0 && p.y > ARR.y && p.y < ARR.y + ARR.cell) {
        const k = Math.floor((p.x - ARR.x) / ARR.cell);
        if (k >= 0 && k < toks.length) i = k;
      }
      if (i >= 0) select(i); else sel = -1;
    },
  });
})();
