// =====================================================================
// er.js — the emergency room used by the sorting game (level 3):
// entrance, waiting line, doctor, numbers.
// Layout (left -> right): Doctor | waiting line (FRONT is next to the doctor) | entrance
// =====================================================================

// The waiting line. The PLAYER is the priority queue: newcomers sit at the back,
// the player drags people into order, the doctor always takes whoever is first.
class HandQueue {
  constructor() { this.items = []; this.moves = 0; }
  insert(p) { this.items.push(p); }
  takeFirst() { return this.items.shift(); }
  remove(p) { const i = this.items.indexOf(p); if (i >= 0) this.items.splice(i, 1); }
  move(p, to) {                                   // returns true if the order changed
    const from = this.items.indexOf(p);
    if (from < 0) return false;
    this.items.splice(from, 1);
    to = Math.max(0, Math.min(to, this.items.length));
    this.items.splice(to, 0, p);
    if (to === from) return false;
    this.moves += 1;
    return true;
  }
  peek() { return this.items[0]; }
  size() { return this.items.length; }
  order() { return this.items.slice(); }
}

const DOCTOR_X = 150;
const LINE_X0 = 330;          // first seat (the front)
const LINE_X1 = 1150;         // last seat
const LINE_Y = 440;
class ER {
  constructor(spawns) {
    this.queue = new HandQueue();
    this.spawns = spawns;
    this.clock = 0;
    this.nextSpawn = 0;
    this.visible = [];         // patients drawn on screen (waiting, leaving, treated)
    this.current = null;       // patient with the doctor
    this.doctorLeft = 0;       // seconds of treatment left
    this.toasts = [];
    this.stats = { saved: 0, lost: 0, left: 0 };
    this.rules = modeRules();
    this.waveFlash = 0;        // frames left for the "AMBULANCE!" banner
    this.lastWave = null;
    this.drag = null;          // { p, x, y, index } while the player drags someone
    this.movedOnce = false;    // hides the "Drag me" hint after the first move
  }
  doctorFree() { return this.current === null; }
  front() { return this.queue.peek(); }
  update(dt) {
    this.clock += dt;
    // arrivals
    while (this.nextSpawn < this.spawns.length && this.spawns[this.nextSpawn].t <= this.clock) {
      const sp = this.spawns[this.nextSpawn];
      const p = new Patient(sp, this.nextSpawn);
      if (sp.wave && sp.wave !== this.lastWave) { this.waveFlash = 150; this.lastWave = sp.wave; }
      this.nextSpawn++;
      this.queue.insert(p);
      this.visible.push(p);
    }
    // patience runs out
    for (const p of this.queue.order()) {
      p.patience -= dt;
      p.waited += dt;
      if (this.rules.worsenAfter && p.severity === 2 && p.waited >= this.rules.worsenAfter) {
        p.worsen();
        this.toast("Worse!", p.x, p.y - 110, "#DC3232");
      }
      if (p.patience <= 0) {
        if (this.drag && this.drag.p === p) this.drag = null;
        this.queue.remove(p);
        if (p.severity === 3) {
          this.stats.lost++;
          p.mode = "fall";
          this.toast("Lost!", p.x, p.y - 100, "#DC3232");
        } else {
          this.stats.left++;
          p.mode = "out";
          p.tx = 1450;
          this.toast("Left", p.x, p.y - 100, "#888888");
        }
      }
    }

    // the doctor takes the first patient as soon as he is free
    if (this.current) {
      this.doctorLeft -= dt;
      if (this.doctorLeft <= 0) { this.current.mode = "done"; this.current = null; }
    } else if (this.queue.size() > 0) {
      this.sendFront();
    }
    if (this.waveFlash > 0) this.waveFlash--;
    this.layout();
    for (const p of this.visible) p.update();
    if (this.drag) { this.drag.p.x = this.drag.x; this.drag.p.y = this.drag.y; }
    this.visible = this.visible.filter(p => !p.gone() && !(p.mode === "out" && p.x > 1380));
    for (const t of this.toasts) { t.y -= 0.8; t.life--; }
    this.toasts = this.toasts.filter(t => t.life > 0);
  }
  // ---- dragging ----
  startDrag(p, x, y) {
    if (!p || p.mode !== "wait") return false;
    // keep the grab point under the finger; lift the patient a little
    this.drag = { p, dx: p.x - x, dy: p.y - y - 20, x: p.x, y: p.y - 20, index: this.queue.order().indexOf(p) };
    return true;
  }
  dragTo(x, y) {
    if (!this.drag) return;
    this.drag.x = x + this.drag.dx; this.drag.y = y + this.drag.dy;
    x = this.drag.x;
    const n = this.queue.size() - 1;              // everyone except the dragged one
    const gap = this.lineGap(n + 1);
    this.drag.index = Math.max(0, Math.min(n, Math.round((x - LINE_X0) / gap)));
  }
  endDrag() {
    if (!this.drag) return;
    const { p, index } = this.drag;
    this.drag = null;
    if (p.mode !== "wait") return;
    if (this.queue.move(p, index)) {
      this.movedOnce = true;
      if (index === 0 && p.severity === 3) this.toast("To the front!", p.x, p.y - 110, "#1E7A44");
    }
  }
  lineGap(n) { return Math.min(118, (LINE_X1 - LINE_X0) / Math.max(1, n - 1)); }
  sendFront() {
    const p = this.queue.takeFirst();
    if (!p) return;
    if (this.drag && this.drag.p === p) this.drag = null;
    p.mode = "doctor";
    this.current = p;
    this.doctorLeft = this.rules.doctorSec;
    this.stats.saved++;
  }
  toast(msg, x, y, col) { this.toasts.push({ msg, x, y, col, life: 70 }); }
  // Where everyone should walk to.
  layout() {
    if (this.current) { this.current.tx = DOCTOR_X + 40; this.current.ty = LINE_Y - 10; }
    const order = this.queue.order();
    const n = order.length;
    const gap = this.lineGap(n);
    if (this.drag) {
      // leave an empty seat where the dragged patient would land
      const others = order.filter(p => p !== this.drag.p);
      others.forEach((p, i) => {
        p.tx = LINE_X0 + (i < this.drag.index ? i : i + 1) * gap;
        p.ty = LINE_Y;
      });
      return;
    }
    for (let i = 0; i < n; i++) { order[i].tx = LINE_X0 + i * gap; order[i].ty = LINE_Y; }
  }
  // Patient under the pointer (room coordinates), front-most drawn last wins.
  patientAt(mx, my) {
    const order = this.queue.order();
    for (let i = 0; i < order.length; i++) if (order[i].hit(mx, my)) return order[i];
    return null;
  }
  draw() {
    push();
    // floor and walls
    noStroke();
    fill("#EEF3F7"); rect(0, 0, 1280, 720);
    fill("#DDE6EE"); rect(0, 560, 1280, 160);
    fill("#C9D6E2"); rect(0, 556, 1280, 6);
    // doctor room
    fill("#FFFFFF"); stroke("#B8C6D3"); strokeWeight(3);
    rect(30, 190, 230, 360, 14);
    noStroke();
    const free = this.doctorFree();
    fill(free ? "#3CC46A" : "#E25050");
    ellipse(145, 215, 26, 26);
    fill(60); textAlign(CENTER, CENTER); textSize(16);
    text(free ? "FREE" : "BUSY", 145, 245);
    this.drawDoctor(95, 470);
    if (this.current) {
      // treatment progress
      const r = 1 - this.doctorLeft / this.rules.doctorSec;
      fill(0, 0, 0, 40); rect(60, 520, 170, 12, 6);
      fill("#3C8DE0"); rect(60, 520, 170 * r, 12, 6);
    }
    // entrance
    fill("#F7E9D7"); rect(1200, 330, 80, 230);
    fill(120); textSize(16); text("ENTRANCE", 1240, 310);
    // FRONT marker
    fill(90); textSize(18); text("FRONT", LINE_X0, 300);
    stroke(150); strokeWeight(2); line(LINE_X0 - 34, 314, LINE_X0 + 34, 314); noStroke();
    // where the dragged patient will land
    if (this.drag) {
      const gx = LINE_X0 + this.drag.index * this.lineGap(this.queue.size());
      noFill(); stroke("#3C8DE0"); strokeWeight(4);
      drawingContext.setLineDash([10, 8]);
      rect(gx - 52, LINE_Y - 110, 104, 200, 14);
      drawingContext.setLineDash([]);
      noStroke();
    }
    // patients
    const dragging = this.drag ? this.drag.p : null;
    for (const p of this.visible) {
      if (p === this.current || p === dragging) continue;
      p.draw(false);
    }
    if (this.current) this.current.draw(false);
    if (dragging) dragging.draw(false);

    // Hint until the player's first move: point at a red patient who is not first.
    if (!this.movedOnce && !dragging) {
      const red = this.queue.order().find((p, i) => i > 0 && p.severity === 3 && p.mode === "wait");
      if (red) {
        fill("#C0392B"); textStyle(BOLD); textSize(20);
        text("Drag me to the front!", red.x, red.y - 172 + Math.sin(frameCount * 0.12) * 4);
        textStyle(NORMAL);
      }
    }

    // ambulance banner
    if (this.waveFlash > 0) {
      const a = Math.min(255, this.waveFlash * 6);
      const on = Math.floor(frameCount / 10) % 2 === 0;
      fill(on ? color(220, 50, 50, a) : color(255, 255, 255, a));
      stroke(220, 50, 50, a); strokeWeight(3);
      rect(440, 104, 400, 56, 12); noStroke();
      fill(on ? color(255, 255, 255, a) : color(220, 50, 50, a));
      textSize(28); textStyle(BOLD);
      text("AMBULANCE ARRIVING!", 640, 133); textStyle(NORMAL);
    }
    // floating messages
    for (const t of this.toasts) {
      const c = color(t.col); c.setAlpha(Math.min(255, t.life * 6));
      fill(c); textSize(20); textStyle(BOLD);
      text(t.msg, t.x, t.y); textStyle(NORMAL);
    }
    pop();
  }
  drawDoctor(x, y) {
    push();
    translate(x, y);
    noStroke();
    fill("#FFFFFF"); stroke("#9AAAB8"); strokeWeight(2);
    rect(-26, -30, 52, 62, 10);                       // white coat
    noStroke();
    fill("#F1C9A5"); ellipse(0, -54, 38, 38);         // head
    fill("#3B3B3B"); arc(0, -60, 40, 30, PI, TWO_PI); // hair
    fill(40); ellipse(-7, -52, 4, 4); ellipse(7, -52, 4, 4);
    stroke("#3C8DE0"); strokeWeight(3); noFill();
    arc(0, -18, 26, 26, 0, PI);                       // stethoscope
    pop();
  }
}
