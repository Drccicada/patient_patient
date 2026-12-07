// =====================================================================
// ui.js — small drawing helpers shared by every level:
// buttons, panels, the pseudocode box, round "patient tokens", tree layout.
// =====================================================================

const COL = {
  ink: "#24323F", muted: "#6F8091", bg: "#EEF3F7", panel: "#FFFFFF", line: "#CBD6E0",
  green: "#3CA36A", blue: "#3C8DE0", red: "#DC3232", yellow: "#F5C328", orange: "#F59A23", dark: "#1F2A36",
};

// A canvas button. Draws it and registers it for this frame.
// opts: { color, disabled, size, pulse }
function btn(label, x, y, w, h, action, opts) {
  const o = opts || {};
  push();
  noStroke();
  let c = color(o.disabled ? "#B8C6D3" : (o.color || COL.green));
  if (o.pulse && !o.disabled) c = lerpColor(c, color(255), 0.12 + 0.12 * Math.sin(frameCount * 0.15));
  fill(c); rect(x, y, w, h, 12);
  fill(o.textColor || 255); textAlign(CENTER, CENTER); textStyle(BOLD); textSize(o.size || 22);
  text(label, x + w / 2, y + h / 2 + 1);
  pop();
  if (!o.disabled) buttons.push({ x, y, w, h, action });
}

function panel(x, y, w, h, fillCol) {
  push(); fill(fillCol || COL.panel); stroke(COL.line); strokeWeight(2); rect(x, y, w, h, 14); pop();
}

// Pseudocode box. lines: [{ t: "text", in: indentLevel, head: true }] ; active: index of the highlighted line (or -1)
function drawCode(x, y, w, title, lines, active, size) {
  const lh = 34, h = 54 + lines.length * lh + 12;
  push();
  fill("#1F2A36"); noStroke(); rect(x, y, w, h, 14);
  fill("#9FB3C6"); textAlign(LEFT, CENTER); textSize(16); textStyle(BOLD);
  text(title, x + 18, y + 26);
  textFont("monospace"); textSize(size || 18);
  lines.forEach((ln, i) => {
    const ly = y + 54 + i * lh;
    if (i === active) { fill("#F5C328"); rect(x + 8, ly, w - 16, lh - 2, 6); }
    fill(i === active ? "#1F2A36" : (ln.head ? "#7FD6FF" : "#E8EEF3"));
    textStyle(ln.head || i === active ? BOLD : NORMAL);
    text(ln.t, x + 20 + (ln.in || 0) * 26, ly + lh / 2);
  });
  pop();
  return h;
}

// One line of explanation in a rounded box.
function msgBox(x, y, w, h, msg, col) {
  push();
  fill("#FFF8DC"); stroke("#E6D48A"); strokeWeight(2); rect(x, y, w, h, 12);
  noStroke(); fill(col || COL.ink); textAlign(CENTER, CENTER); textSize(21);
  text(msg, x + 12, y, w - 24, h);
  pop();
}

// Urgency 1-9 -> colour band (7-9 red, 4-6 yellow, 1-3 green)
function urgencyColor(v) { return v >= 7 ? COL.red : (v >= 4 ? COL.yellow : COL.green); }
function sevColor(sev) { return sev === 3 ? COL.red : (sev === 2 ? COL.yellow : COL.green); }

// A round token that glides to its target. Used for patients in the step-by-step levels.
class Tok {
  constructor(label, val, x, y) {
    this.label = label; this.val = val;
    this.x = x; this.y = y; this.tx = x; this.ty = y;
    this.shake = 0; this.alpha = 255; this.fading = false;
  }
  update() {
    this.x += (this.tx - this.x) * 0.18;
    this.y += (this.ty - this.y) * 0.18;
    if (this.shake > 0) this.shake--;
    if (this.fading) this.alpha -= 6;
  }
  hit(mx, my, r) { return dist(mx, my, this.x, this.y) < (r || 30) + 10; }
  // o: { r, col, ring (colour or null), textCol, size }
  draw(o) {
    const r = o.r || 30;
    push();
    const sx = this.shake > 0 ? Math.sin(this.shake * 1.3) * 6 : 0;
    translate(this.x + sx, this.y);
    const c = color(o.col); c.setAlpha(Math.max(0, this.alpha));
    if (o.ring) { stroke(o.ring); strokeWeight(7); } else { stroke(0, 50); strokeWeight(2); }
    fill(c); ellipse(0, 0, r * 2, r * 2);
    noStroke(); fill(o.textCol || 255, Math.max(0, this.alpha));
    textAlign(CENTER, CENTER); textStyle(BOLD); textSize(o.size || 24);
    text(this.label, 0, 1);
    pop();
  }
}
function tokTextCol(col) { return col === COL.yellow ? 30 : 255; }

// Position of node i (0 = top) in a complete binary tree drawn inside area {x, y, w, dy}.
function treePos(i, a) {
  const lv = Math.floor(Math.log2(i + 1));
  const k = i - (Math.pow(2, lv) - 1);
  return { x: a.x + (k + 0.5) * a.w / Math.pow(2, lv), y: a.y + lv * a.dy };
}

// Lines between each node and its parent. colFn(i) -> colour of the line from node i up to its parent.
function drawTreeEdges(n, a, colFn) {
  push();
  for (let i = 1; i < n; i++) {
    const p = treePos(i, a), q = treePos((i - 1) >> 1, a);
    const c = colFn ? colFn(i) : null;
    stroke(c || "#B8C6D3"); strokeWeight(c ? 6 : 3);
    line(p.x, p.y, q.x, q.y);
  }
  pop();
}

// The tree stored as a list: boxes with their position number underneath.
// labels: array of strings; hi: { index: colour }
function drawArray(x, y, cell, total, labels, hi, colFn) {
  push();
  textAlign(CENTER, CENTER);
  for (let i = 0; i < total; i++) {
    const cx = x + i * cell;
    const has = i < labels.length;
    stroke(hi && hi[i] ? hi[i] : COL.line); strokeWeight(hi && hi[i] ? 5 : 2);
    fill(has ? (colFn ? colFn(i) : "#FFFFFF") : "#F4F7FA");
    rect(cx, y, cell - 6, cell - 6, 8);
    noStroke();
    if (has) {
      fill(colFn ? tokTextCol(colFn(i)) : COL.ink); textStyle(BOLD); textSize(22);
      text(labels[i], cx + (cell - 6) / 2, y + (cell - 6) / 2 + 1);
    }
    fill(COL.muted); textStyle(NORMAL); textSize(14);
    text(i, cx + (cell - 6) / 2, y + cell + 8);
  }
  pop();
}

// A small "doctor's room" box for the step-by-step levels.
function drawDoctorBox(x, y, w, h, label) {
  push();
  fill("#FFFFFF"); stroke("#B8C6D3"); strokeWeight(3); rect(x, y, w, h, 14);
  noStroke(); fill(COL.muted); textAlign(CENTER, CENTER); textSize(16); textStyle(BOLD);
  text(label || "DOCTOR", x + w / 2, y + 20);
  pop();
}
