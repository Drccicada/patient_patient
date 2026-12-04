// Info bar, ER background, doctor, rule title, result / compare / ending screens.

class Button {
  String label;
  float x, y, w, h;
  color c;
  Button(String label, float x, float y, float w, float h, color c) {
    this.label = label; this.x = x; this.y = y; this.w = w; this.h = h; this.c = c;
  }
  void draw(boolean selected) {
    noStroke();
    fill(hit() || selected ? lerpColor(c, #FFFFFF, 0.2) : c);
    rect(x, y, w, h, 12);
    if (selected) {
      noFill(); stroke(255); strokeWeight(3);
      rect(x + 3, y + 3, w - 6, h - 6, 10);
    }
    noStroke();
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(24);
    text(label, x + w / 2, y + h / 2 - 2);
  }
  void draw() { draw(false); }
  boolean hit() { return mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h; }
}

Button easyBtn, hardBtn, computerBtn, slowBtn, x1Btn, x5Btn, nextBtn, againBtn;

void makeButtons() {
  easyBtn     = new Button("Easy", 430, 430, 190, 70, #46B45A);
  hardBtn     = new Button("Hard", 660, 430, 190, 70, #DC3232);
  computerBtn = new Button("Let the computer do it", 470, 540, 340, 64, #2878DC);
  slowBtn     = new Button("Slow", 1004, 660, 82, 46, #455A64);
  x1Btn       = new Button("x1", 1094, 660, 82, 46, #455A64);
  x5Btn       = new Button("x5", 1184, 660, 82, 46, #455A64);
  nextBtn     = new Button("Next", 560, 525, 160, 56, #2878DC);
  againBtn    = new Button("Play again", 540, 600, 200, 60, #46B45A);
}

// ---------------- Title ----------------
void drawTitle() {
  background(#F4F1EA);
  textAlign(CENTER, CENTER);
  fill(#263238);
  textSize(84);
  text("Patient Patient", width / 2, 190);
  textSize(26);
  fill(#455A64);
  text("You are the triage nurse. Drag each patient into the right place in line.", width / 2, 285);
  fill(#DC3232);
  text("Not first come, first served - most urgent, first served.", width / 2, 330);
  fill(#2878DC);
  textSize(19);
  text("Tip: point at a gap in the line and press 1-6 to place that entrance patient.", width / 2, 375);

  easyBtn.draw();
  hardBtn.draw();
  textSize(15);
  fill(#607D8B);
  text("Severity never changes", easyBtn.x + easyBtn.w / 2, 525);
  text("Faster, busier, and waiting raises priority", hardBtn.x + hardBtn.w / 2, 525);

  // legend
  textSize(18);
  float lx = 470;
  for (int s = 3; s >= 1; s--) {
    noStroke();
    fill(sevColor(s));
    rect(lx, 600, 26, 26, 5);
    fill(#37474F);
    textAlign(LEFT, CENTER);
    text(s == 3 ? "Critical" : (s == 2 ? "Serious" : "Minor"), lx + 34, 612);
    lx += 130;
  }
}

// ---------------- Emergency room ----------------
void drawHospital(Hospital h) {
  background(#EAF0F2);
  noStroke();

  // doctor area (left)
  fill(#D6E6F5);
  rect(0, 64, 200, height - 64);
  // entrance area (right) + door on the right wall
  fill(#F2E6D8);
  rect(ENTRANCE_X, 64, width - ENTRANCE_X, height - 64);
  fill(#B89E7E);
  rect(width - 12, 150, 12, 500);

  fill(#37474F);
  textAlign(CENTER, CENTER);
  textSize(22);
  text("Doctor", DOCTOR_X, 105);
  text("Entrance", (ENTRANCE_X + width) / 2, 100);
  textSize(14);
  fill(#78909C);
  text("max " + DOOR_CAP + " waiting", (ENTRANCE_X + width) / 2, 122);

  // entrance spots
  noFill();
  stroke(0, 30);
  strokeWeight(1.5);
  for (int s = 0; s < DOOR_CAP; s++) rect(doorX(s) - 46, doorY(s) - 72, 92, 140, 10);
  // hotkey badges 1-6
  noStroke();
  for (int s = 0; s < DOOR_CAP; s++) {
    boolean has = h.spots[s] != null && !h.auto;
    fill(has ? #263238 : #C9B9A6);
    ellipse(doorX(s) - 36, doorY(s) - 62, 26, 26);
    fill(255);
    textSize(16);
    text(str(s + 1), doorX(s) - 36, doorY(s) - 63);
  }

  // the rule, always visible
  float mid = LINE_X + MAX_SLOTS * SLOT_W / 2;
  noStroke();
  fill(#263238);
  textSize(28);
  text("Priority Queue - most urgent first", mid, LINE_Y - 190);
  fill(#607D8B);
  textSize(16);
  text(h.auto ? "<-  the doctor always serves the FRONT"
              : "<-  the doctor serves the FRONT   ·   point at a gap and press 1-6, or drag", mid, LINE_Y - 158);

  // seats (front = leftmost, next to the doctor)
  for (int i = 0; i < MAX_SLOTS; i++) {
    stroke(0, 25);
    strokeWeight(1);
    fill(i == 0 ? #FFF3C4 : #FFFFFF);
    rect(LINE_X + i * SLOT_W + 4, LINE_Y - 100, SLOT_W - 8, 175, 10);
    noStroke();
    fill(i == 0 ? #C77700 : #9E9E9E);
    textSize(13);
    text(i == 0 ? "FRONT" : str(i + 1), slotX(i), LINE_Y + 92);
  }

  drawDoctor(h);

  // patients
  for (int s = 0; s < DOOR_CAP; s++) {
    Patient p = h.spots[s];
    if (p != null && p != h.dragged) p.draw();
  }
  for (Patient p : h.line) p.draw();
  for (Patient p : h.leaving) p.draw();

  boolean aiming = !h.auto && state == PLAY && overLine(mouseX, mouseY) && h.line.size() < MAX_SLOTS;
  if (h.dragged != null) h.dragged.draw();
  if (aiming) {
    {
      float mx = LINE_X + insertSlot(mouseX, h.line.size()) * SLOT_W;
      boolean holding = h.dragged != null;
      stroke(holding ? #2878DC : #90CAF9);
      strokeWeight(5);
      line(mx, LINE_Y - 105, mx, LINE_Y + 80);
      noStroke();
      fill(holding ? #2878DC : #64B5F6);
      triangle(mx - 10, LINE_Y - 118, mx + 10, LINE_Y - 118, mx, LINE_Y - 104);
      textSize(14);
      text(holding ? "insert here" : "press 1-6", mx, LINE_Y - 130);
    }
  }

  for (Popup q : h.popups) q.draw();
}

void drawDoctor(Hospital h) {
  pushMatrix();
  pushStyle();
  translate(DOCTOR_X, LINE_Y);

  // countdown ring to the next call
  noFill();
  strokeWeight(6);
  stroke(0, 25);
  ellipse(0, -10, 150, 150);
  stroke(#2878DC);
  float k = constrain(1 - h.serveTimer / h.serveLen, 0, 1);
  if (k > 0.001) arc(0, -10, 150, 150, -HALF_PI, -HALF_PI + TWO_PI * k);

  // waving arm when calling
  if (h.speech > 0) {
    stroke(#FFFFFF);
    strokeWeight(10);
    line(20, -12, 40, -42 + sin(frameCount * 0.5) * 6);
  }

  // coat, head, hair, stethoscope, red cross
  noStroke();
  fill(#FFFFFF);
  rect(-26, -22, 52, 62, 12);
  fill(#F1C9A5);
  ellipse(0, -44, 38, 38);
  fill(#3A2A20);
  arc(0, -50, 40, 28, PI, TWO_PI);
  fill(40);
  ellipse(-7, -45, 4, 4);
  ellipse(7, -45, 4, 4);
  noFill();
  stroke(40);
  strokeWeight(2);
  arc(0, -40, 14, 10, 0.3, PI - 0.3);
  stroke(#546E7A);
  arc(0, -16, 24, 28, 0, PI);
  noStroke();
  fill(#DC3232);
  rect(8, 0, 12, 4);
  rect(12, -4, 4, 12);

  popStyle();
  popMatrix();

  textAlign(CENTER, CENTER);
  fill(#78909C);
  textSize(14);
  text("next call", DOCTOR_X, LINE_Y + 82);

  // speech bubble (above the doctor, inside the left area)
  if (h.speech > 0) {
    noStroke();
    fill(#FFFFFF);
    rect(12, LINE_Y - 160, 176, 56, 12);
    triangle(90, LINE_Y - 104, 110, LINE_Y - 104, 100, LINE_Y - 90);
    fill(#2878DC);
    textSize(17);
    text("Serve highest\npriority!", 100, LINE_Y - 133);
  }
}

// ---------------- Info bar ----------------
void drawHUD(Hospital h, String who) {
  noStroke();
  fill(#263238);
  rect(0, 0, width, 64);
  textSize(22);
  fill(255);
  textAlign(LEFT, CENTER);
  text(who + "  ·  " + (hardMode ? "HARD" : "EASY"), 20, 32);
  textAlign(CENTER, CENTER);
  text("Time  " + ceil(max(0, GAME_SEC - h.clock)), 450, 32);
  text("Score  " + h.score, 640, 32);
  fill(#8EE59B);
  text("Saved  " + h.saved, 820, 32);
  fill(#FF8A80);
  text("Lost  " + h.lost, 980, 32);
  fill(#FFD54F);
  text("Wrong order  " + h.wrong, 1150, 32);
}

// ---------------- Result ----------------
void drawPanel(float w, float hgt) {
  noStroke();
  fill(0, 150);
  rect(0, 0, width, height);
  fill(#FAFAFA);
  rect(width / 2 - w / 2, height / 2 - hgt / 2, w, hgt, 20);
}

void drawResult() {
  drawPanel(620, 520);
  textAlign(CENTER, CENTER);
  fill(#263238);
  textSize(44);
  text("Time's up!", width / 2, 150);

  String[] names = {"Score", "Saved", "Lost", "Wrong order", "Turned away at entrance", "Doctor waited (empty line)"};
  int[] vals = {player.score, player.saved, player.lost, player.wrong, player.turnedAway, player.idle};
  textSize(22);
  for (int i = 0; i < names.length; i++) {
    float y = 212 + i * 40;
    textAlign(LEFT, CENTER);
    fill(#455A64);
    text(names[i], 400, y);
    textAlign(RIGHT, CENTER);
    fill(#263238);
    text(vals[i], 880, y);
  }
  textAlign(CENTER, CENTER);
  fill(#DC3232);
  textSize(24);
  text("Doing a priority queue by hand is hard!", width / 2, 480);
  computerBtn.draw();
}

// ---------------- Computer mode: pseudocode panel ----------------
String[] CODE = {
  "p = most urgent patient at the entrance",
  "i = 0",
  "while i < line.size and line[i].severity >= p.severity:",
  "    i = i + 1",
  "line.insert(i, p)",
  "every few seconds:  doctor serves line[0]"
};

String sevName(int s) { return s == 3 ? "Critical" : (s == 2 ? "Serious" : "Minor"); }

void drawPseudocode(Hospital h) {
  float px = 210, py = 545, pw = 770, ph = 168;

  // pointer "i" above the seat being compared, and the patient p being placed
  if (h.cpuP != null) {
    int i = constrain(h.cpuI, 0, MAX_SLOTS - 1);
    float sx = slotX(i);
    noFill();
    strokeWeight(4);
    stroke(h.cpuCode == CODE_WHILE ? #F57C00 : #FFB300);
    rect(LINE_X + i * SLOT_W + 2, LINE_Y - 102, SLOT_W - 4, 179, 12);
    noStroke();
    fill(sevColor(h.cpuP.severity));
    rect(sx - 30, 286, 60, 24, 6);
    fill(h.cpuP.severity == 3 ? 255 : 30);
    textFont(mono);
    textSize(15);
    textAlign(CENTER, CENTER);
    text("p", sx, 297);
    fill(#263238);
    triangle(sx - 8, 313, sx + 8, 313, sx, 326);
    textAlign(RIGHT, CENTER);
    text("i=" + h.cpuI, sx - 34, 297);
    textFont(font);
    // ring around p at the entrance
    if (h.cpuP.doorSpot >= 0) {
      noFill();
      stroke(#FFB300);
      strokeWeight(4);
      rect(doorX(h.cpuP.doorSpot) - 48, doorY(h.cpuP.doorSpot) - 74, 96, 144, 12);
    }
  }

  // panel
  noStroke();
  fill(#1E272C, 235);
  rect(px, py, pw, ph, 14);
  fill(#B0BEC5);
  textFont(font);
  textSize(15);
  textAlign(LEFT, CENTER);
  text("Computer nurse - the insertion loop (one step at a time)", px + 16, py + 16);

  // which lines are lit
  textFont(mono);
  textSize(15);
  for (int k = 0; k < CODE.length; k++) {
    float y = py + 40 + k * 21;
    color lit = 0;
    boolean on = false;
    if ((k == 0 || k == 1) && h.cpuCode == CODE_INIT) { on = true; lit = #FFB300; }
    if (k == 2 && (h.cpuCode == CODE_INC || h.cpuCode == CODE_WHILE)) { on = true; lit = h.cpuCode == CODE_WHILE ? #F57C00 : #FFB300; }
    if (k == 3 && h.cpuCode == CODE_INC) { on = true; lit = #66BB6A; }
    if (k == 4 && h.cpuCode == CODE_INSERT) { on = true; lit = #42A5F5; }
    if (k == 5 && h.serveFlash > 0) { on = true; lit = #42A5F5; }
    if (on) {
      fill(lit, 70);
      rect(px + 8, y - 10, 530, 20, 4);
      fill(lit);
      text(">", px + 12, y);
    }
    fill(on ? #FFFFFF : #90A4AE);
    text(CODE[k], px + 28, y);
  }

  // variables
  float vx = px + 552;
  fill(#B0BEC5);
  textSize(14);
  text("variables", vx, py + 40);
  fill(#FFFFFF);
  textSize(15);
  if (h.cpuP != null) {
    fill(sevColor(h.cpuP.severity));
    rect(vx, py + 55, 12, 12, 3);
    fill(#FFFFFF);
    text("p = " + h.cpuP.severity + " " + sevName(h.cpuP.severity), vx + 18, py + 61);
    text("i = " + h.cpuI, vx, py + 84);
    String cmp = "";
    if (h.cpuCmp == -1) cmp = "i == line.size -> stop";
    else if (h.cpuCmp >= 0) cmp = h.cpuCmp + " >= " + h.cpuP.severity + " ? " + (h.cpuCond ? "YES, i+1" : "NO, stop");
    fill(h.cpuCond ? #A5D6A7 : #FFCC80);
    text(cmp, vx, py + 107);
  } else {
    fill(#78909C);
    text(h.line.size() >= MAX_SLOTS ? "line is full, waiting" : "waiting for patients", vx, py + 61);
  }
  textFont(font);

  // speed
  fill(#455A64);
  textAlign(CENTER, CENTER);
  textSize(14);
  text("speed", 1135, 642);
  slowBtn.draw(compSpeed < 1);
  x1Btn.draw(compSpeed == 1);
  x5Btn.draw(compSpeed == 5);
}

void drawCompare() {
  drawPanel(640, 520);
  textAlign(CENTER, CENTER);
  fill(#263238);
  textSize(40);
  text("You vs Computer", width / 2, 150);

  textSize(26);
  fill(#2E9E48);
  text("You", 720, 210);
  fill(#2878DC);
  text("Computer", 860, 210);

  String[] names = {"Score", "Saved", "Lost", "Wrong order", "Turned away", "Doctor waited"};
  int[] you = {player.score, player.saved, player.lost, player.wrong, player.turnedAway, player.idle};
  int[] cpu = {computer.score, computer.saved, computer.lost, computer.wrong, computer.turnedAway, computer.idle};
  textSize(22);
  for (int i = 0; i < names.length; i++) {
    float y = 255 + i * 42;
    textAlign(LEFT, CENTER);
    fill(#455A64);
    text(names[i], 380, y);
    textAlign(CENTER, CENTER);
    fill(#263238);
    text(you[i], 720, y);
    text(cpu[i], 860, y);
  }
  nextBtn.draw();
}

// ---------------- Ending ----------------
void drawEnd() {
  background(#F4F1EA);
  textAlign(CENTER, CENTER);
  fill(#263238);
  textSize(54);
  text("Priority queues are everywhere", width / 2, 170);
  textSize(26);
  fill(#455A64);
  String[] ex = {"hospital triage", "airport boarding", "phone notifications",
                 "your computer deciding which task runs first"};
  for (int i = 0; i < ex.length; i++) text(ex[i], width / 2, 260 + i * 44);
  fill(#DC3232);
  textSize(24);
  text("A person gets flustered sorting 10 patients.\nA computer sorts thousands of tasks in an instant.",
       140, 450, 1000, 80);
  againBtn.draw();
}
