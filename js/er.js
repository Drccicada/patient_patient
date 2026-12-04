// =====================================================================
// er.js — one emergency room: entrance, waiting room, doctor, numbers.
// Drawn in a 1280x720 "room space"; Round 3 draws four of them at half size.
// Layout (left -> right): Doctor | waiting room (FRONT is next to the doctor) | entrance
// =====================================================================

const DOCTOR_X = 150;
const LINE_X0 = 330;          // first seat (the front)
const LINE_X1 = 1150;         // last seat
const LINE_Y = 440;

class ER {
  // queueName: Lazy | Tidy | Picky | Smart ; auto: the computer presses "send"
  constructor(queueName, spawns, auto) {
    this.queue = makeQueue(queueName);
    this.spawns = spawns;
    this.auto = auto;
    this.clock = 0;
    this.nextSpawn = 0;
    this.visible = [];         // patients drawn on screen (waiting, leaving, treated)
    this.current = null;       // patient with the doctor
    this.doctorLeft = 0;       // seconds of treatment left
    this.react = 0;            // auto: delay before sending the next patient
    this.toasts = [];
    this.stepFlash = 0;
    this.lastSteps = 0;
    this.stats = { saved: 0, lost: 0, left: 0, redWaits: [], idle: 0 };
  }

  doctorFree() { return this.current === null; }
  front() { return this.queue.peek(); }

  update(dt) {
    this.clock += dt;

    // arrivals
    while (this.nextSpawn < this.spawns.length && this.spawns[this.nextSpawn].t <= this.clock) {
      const p = new Patient(this.spawns[this.nextSpawn], this.nextSpawn);
      this.nextSpawn++;
      this.queue.insert(p);
      this.visible.push(p);
    }

    // patience runs out
    for (const p of this.queue.displayOrder()) {
      p.patience -= dt;
      if (p.patience <= 0) {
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

    // the doctor
    if (this.current) {
      this.doctorLeft -= dt;
      if (this.doctorLeft <= 0) {
        this.current.mode = "done";
        this.current = null;
        this.react = CONFIG.COMPUTER_REACT;
      }
    } else if (this.queue.size() > 0) {
      if (this.auto) {
        this.react -= dt;
        if (this.react <= 0) this.sendFront();
      } else {
        this.stats.idle += dt;                 // doctor waiting for the player
      }
    }

    if (this.queue.steps !== this.lastSteps) { this.stepFlash = 8; this.lastSteps = this.queue.steps; }
    if (this.stepFlash > 0) this.stepFlash--;

    this.layout();
    for (const p of this.visible) p.update();
    this.visible = this.visible.filter(p => !p.gone() && !(p.mode === "out" && p.x > 1380));
    for (const t of this.toasts) { t.y -= 0.8; t.life--; }
    this.toasts = this.toasts.filter(t => t.life > 0);
  }

  // The player double-clicked patient p.
  trySend(p) {
    if (p.mode !== "wait") return;
    if (!this.doctorFree()) { this.toast("Doctor is busy", p.x, p.y - 110, "#555555"); return; }
    if (p !== this.front()) {
      p.shake = 24;
      this.toast("Only the first patient!", p.x, p.y - 110, "#555555");
      return;
    }
    this.sendFront();
  }

  sendFront() {
    const p = this.queue.extractMax();
    if (!p) return;
    p.mode = "doctor";
    this.current = p;
    this.doctorLeft = CONFIG.DOCTOR_SEC;
    this.stats.saved++;
    if (p.severity === 3) this.stats.redWaits.push(this.clock - p.arrive);
  }

  toast(msg, x, y, col) { this.toasts.push({ msg, x, y, col, life: 70 }); }

  // Where everyone should walk to.
  layout() {
    if (this.current) { this.current.tx = DOCTOR_X + 40; this.current.ty = LINE_Y - 10; }
    const order = this.queue.name === "Smart" && this.pyramid ? this.queue.heap : this.queue.displayOrder();
    const n = order.length;
    if (this.queue.name === "Smart" && this.pyramid) {
      // Round 3: heap shown as a pyramid, top = most urgent
      for (let i = 0; i < n; i++) {
        const lv = Math.floor(Math.log2(i + 1));
        const k = i - (Math.pow(2, lv) - 1);
        const slots = Math.pow(2, lv);
        order[i].tx = LINE_X0 + (k + 0.5) * (LINE_X1 - LINE_X0 + 60) / slots;
        order[i].ty = 200 + lv * 125;
      }
      return;
    }
    const gap = Math.min(118, (LINE_X1 - LINE_X0) / Math.max(1, n - 1));
    for (let i = 0; i < n; i++) { order[i].tx = LINE_X0 + i * gap; order[i].ty = LINE_Y; }
  }

  // Patient under the pointer (room coordinates), front-most drawn last wins.
  patientAt(mx, my) {
    const order = this.queue.displayOrder();
    for (let i = 0; i < order.length; i++) if (order[i].hit(mx, my)) return order[i];
    return null;
  }

  draw(opts) {
    const o = Object.assign({ hint: false, compact: false }, opts || {});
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
    const blink = free && this.queue.size() > 0 && !this.auto && Math.floor(frameCount / 15) % 2 === 0;
    fill(free ? (blink ? "#9BE7B0" : "#3CC46A") : "#E25050");
    ellipse(145, 215, 26, 26);
    fill(60); textAlign(CENTER, CENTER); textSize(16);
    text(free ? "FREE" : "BUSY", 145, 245);
    this.drawDoctor(95, 470);
    if (this.current) {
      // treatment progress
      const r = 1 - this.doctorLeft / CONFIG.DOCTOR_SEC;
      fill(0, 0, 0, 40); rect(60, 520, 170, 12, 6);
      fill("#3C8DE0"); rect(60, 520, 170 * r, 12, 6);
    }

    // entrance
    fill("#F7E9D7"); rect(1200, 330, 80, 230);
    fill(120); textSize(16); text("ENTRANCE", 1240, 310);

    // FRONT marker
    if (!(this.queue.name === "Smart" && this.pyramid)) {
      fill(90); textSize(18); text("FRONT", LINE_X0, 300);
      stroke(150); strokeWeight(2); line(LINE_X0 - 34, 314, LINE_X0 + 34, 314); noStroke();
    } else {
      this.drawPyramidLines();
    }

    // patients
    const f = this.front();
    for (const p of this.visible) {
      if (p === this.current) continue;
      p.draw(o.hint && p === f && free && p.mode === "wait");
    }
    if (this.current) this.current.draw(false);

    // "Double-click me!" above the front patient
    if (o.hint && f && free && f.mode === "wait") {
      fill("#1E7A44"); textSize(20); textStyle(BOLD);
      text("Double-click me!", f.x, f.y - 138 + Math.sin(frameCount * 0.12) * 4);
      textStyle(NORMAL);
    }

    // floating messages
    for (const t of this.toasts) {
      const c = color(t.col); c.setAlpha(Math.min(255, t.life * 6));
      fill(c); textSize(o.compact ? 30 : 20); textStyle(BOLD);
      text(t.msg, t.x, t.y); textStyle(NORMAL);
    }
    pop();
  }

  drawPyramidLines() {
    const h = this.queue.heap;
    stroke(190); strokeWeight(3);
    for (let i = 1; i < h.length; i++) {
      const p = h[i], q = h[(i - 1) >> 1];
      line(p.x, p.y - 30, q.x, q.y + 30);
    }
    noStroke();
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

  summary() {
    const w = this.stats.redWaits;
    return {
      saved: this.stats.saved,
      lost: this.stats.lost,
      left: this.stats.left,
      wait: w.length ? +(w.reduce((a, b) => a + b, 0) / w.length).toFixed(1) : 0,
      idle: +this.stats.idle.toFixed(1),
      steps: this.queue.steps,
    };
  }
}
