// =====================================================================
// patient.js — patient list (fixed seed), one patient, and how to draw one.
// =====================================================================

// Small seeded random generator: same seed -> same patient list for everyone.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The arrival schedule: [{t, severity, symptom, look, wave}, ...]
// Same seed + same mode -> same patients every game. Ambulance groups are added on top.
function makeSpawns(seed) {
  const R = modeRules();
  const rng = mulberry32(seed);
  const list = [];
  const pick = sev => SYMPTOMS[sev][Math.floor(rng() * SYMPTOMS[sev].length)];
  let t = 1.0, redsInARow = 0;
  while (t < CONFIG.GAME_SEC - 8) {
    const r = rng();
    let sev = r < CONFIG.RED_RATE ? 3 : (r < CONFIG.RED_RATE + CONFIG.YELLOW_RATE ? 2 : 1);
    if (sev === 3 && redsInARow >= CONFIG.MAX_REDS_IN_A_ROW) sev = rng() < 0.45 ? 2 : 1;
    redsInARow = sev === 3 ? redsInARow + 1 : 0;
    list.push({ t, severity: sev, symptom: pick(sev), look: Math.floor(rng() * 4) });
    const gap = t < CONFIG.EARLY_UNTIL ? R.arriveEarly : R.arriveLate;
    t += gap * (0.8 + 0.4 * rng());
  }
  // ambulances: reds arrive in the middle and at the back of each group
  const A = CONFIG.AMBULANCE;
  for (let at = A.first; at < CONFIG.GAME_SEC - 15; at += A.every) {
    for (let i = 0; i < A.count; i++) {
      const red = i >= A.count - A.reds * 2 && (A.count - 1 - i) % 2 === 0;
      const sev = red ? 3 : (rng() < 0.5 ? 2 : 1);
      list.push({ t: at + i * A.within / A.count, severity: sev, symptom: pick(sev), look: Math.floor(rng() * 4), wave: at });
    }
  }
  list.sort((a, b) => a.t - b.t);
  return list;
}

const SHIRTS = ["#5A82C8", "#9C6BC0", "#4FA3A0", "#D07A4A"];
const SKINS = ["#F1C9A5", "#D9A47E", "#A8714F", "#F6D8BE"];
const SEV_COLOR = { 1: "#46B45A", 2: "#F5C328", 3: "#DC3232" };
const PATIENT_SCALE = 1.3;   // bigger patients are easier to tap on a phone

class Patient {
  constructor(spawn, id) {
    this.id = id;                 // arrival order (ties: earlier first)
    this.severity = spawn.severity;
    this.symptom = spawn.symptom;
    this.look = spawn.look;
    this.arrive = spawn.t;
    this.maxPatience = CONFIG.PATIENCE[this.severity];
    this.patience = this.maxPatience;
    this.x = 1400; this.y = 430;  // start outside, on the right
    this.tx = this.x; this.ty = this.y;
    this.waited = 0;              // seconds spent in the waiting room
    this.mode = "wait";           // wait | doctor | out | fall
    this.alpha = 255;
    this.tilt = 0;
    this.shake = 0;               // "no" head shake (frames)
  }

  // Hard mode: a yellow patient who waited too long becomes red, with a fresh red patience bar.
  worsen() {
    this.severity = 3;
    this.symptom = "Getting worse!";
    this.maxPatience = CONFIG.PATIENCE[3];
    this.patience = this.maxPatience;
    this.shake = 24;
  }

  ratio() { return Math.max(0, Math.min(1, this.patience / this.maxPatience)); }

  update() {
    const k = this.mode === "out" ? 0.05 : 0.14;
    this.x += (this.tx - this.x) * k;
    this.y += (this.ty - this.y) * k;
    if (this.shake > 0) this.shake--;
    if (this.mode === "doctor") this.alpha -= 0;          // stays while treated
    if (this.mode === "done") this.alpha -= 12;
    if (this.mode === "fall") { this.tilt += (-HALF_PI - this.tilt) * 0.12; this.alpha -= 3; }
    if (this.mode === "out") this.alpha -= 2;
  }

  gone() { return this.alpha <= 0; }

  hit(mx, my) {
    const s = PATIENT_SCALE;
    return Math.abs(mx - this.x) < 50 * s && my > this.y - 75 * s && my < this.y + 66 * s;
  }

  draw(highlight) {
    push();
    const sx = this.shake > 0 ? Math.sin(this.shake * 1.3) * 6 : 0;
    translate(this.x + sx, this.y);
    scale(PATIENT_SCALE);
    rotate(this.tilt);
    const a = Math.max(0, Math.min(255, this.alpha));

    // glow
    if (highlight) {
      noStroke();
      const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.15);
      fill(80, 200, 120, 60 + 60 * pulse);
      ellipse(0, -6, 110, 150);
    }

    // patience bar
    if (this.mode === "wait") {
      noStroke();
      fill(0, 0, 0, 50 * a / 255);
      rect(-28, -86, 56, 7, 3);
      const r = this.ratio();
      fill(r > 0.5 ? "#46B45A" : (r > 0.25 ? "#F59A23" : "#DC3232"));
      rect(-28, -86, 56 * r, 7, 3);
    }

    // body + head
    noStroke();
    const shirt = color(SHIRTS[this.look]); shirt.setAlpha(a);
    const skin = color(SKINS[this.look]); skin.setAlpha(a);
    fill(shirt); rect(-21, -22, 42, 44, 10);
    fill(skin); ellipse(0, -44, 36, 36);

    // face
    stroke(40, a); strokeWeight(2);
    if (this.mode === "fall") {
      line(-10, -50, -4, -44); line(-4, -50, -10, -44);
      line(4, -50, 10, -44); line(10, -50, 4, -44);
    } else {
      noStroke(); fill(40, a);
      ellipse(-7, -47, 4, 4); ellipse(7, -47, 4, 4);
      stroke(40, a);
    }
    noFill();
    if (this.mode === "fall" || (this.mode === "wait" && this.ratio() < 0.5)) arc(0, -33, 14, 9, PI + 0.3, TWO_PI - 0.3);
    else arc(0, -41, 14, 10, 0.3, PI - 0.3);

    // symptom card, colored by severity
    const c = color(SEV_COLOR[this.severity]); c.setAlpha(a);
    stroke(0, 40 * a / 255); strokeWeight(1);
    fill(c); rect(-40, 22, 80, 40, 6);
    noStroke();
    fill(this.severity === 3 ? 255 : 30, a);
    textAlign(CENTER, CENTER); textSize(12);
    text(this.symptom, -38, 22, 76, 40);
    pop();
  }
}
