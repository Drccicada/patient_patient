// Entrance, waiting line, doctor calls, right/wrong check, scoring, computer nurse.
//
// Mirrored layout: doctor on the LEFT, entrance on the RIGHT.
// line.get(0) is the FRONT of the line = the seat right next to the doctor (leftmost).
//
// Player and computer play by exactly the same rules: patients wait at the entrance
// until someone puts them in the line. The computer is just faster and never wrong.

final float DOCTOR_X = 110;
final float LINE_X = 230;       // left edge of seat 0 (the front)
final float SLOT_W = 74;
final int MAX_SLOTS = 10;
final float LINE_Y = 430;
final float ENTRANCE_X = 990;   // entrance area: from here to the right edge
final int DOOR_CAP = 6;         // entrance full -> new patients turn around and leave

float doorX(int s) { return s % 2 == 0 ? 1075 : 1195; }
float doorY(int s) { return 230 + (s / 2) * 170; }
float slotX(int i) { return LINE_X + i * SLOT_W + SLOT_W / 2; }

// Which gap between seats the mouse is nearest to (0 = in front of everyone)
int insertSlot(float mx, int lineSize) {
  return constrain(round((mx - LINE_X) / SLOT_W), 0, lineSize);
}

boolean overLine(float mx, float my) {
  return mx > LINE_X - 40 && mx < LINE_X + MAX_SLOTS * SLOT_W + 20
      && my > LINE_Y - 120 && my < LINE_Y + 100;
}

class Popup {
  String text;
  float x, y, life = 1.2;
  color c;
  Popup(String text, float x, float y, color c) { this.text = text; this.x = x; this.y = y; this.c = c; }
  void update(float dt) { y -= 30 * dt; life -= dt; }
  void draw() {
    float a = constrain(life / 0.4, 0, 1) * 255;
    textAlign(CENTER, CENTER);
    textSize(22);
    fill(255, a * 0.8);
    text(text, x + 1, y + 1);
    fill(c, a);
    text(text, x, y);
  }
}

// Pseudocode lines of the computer nurse (index = line highlighted in the panel)
final int CODE_PICK = 0, CODE_INIT = 1, CODE_WHILE = 2, CODE_INC = 3, CODE_INSERT = 4, CODE_SERVE = 5;

class Hospital {
  boolean auto;    // true = computer nurse

  Patient[] spots = new Patient[DOOR_CAP];                // entrance
  ArrayList<Patient> line = new ArrayList<Patient>();     // the priority queue
  ArrayList<Patient> leaving = new ArrayList<Patient>();  // exit animations only
  ArrayList<Popup> popups = new ArrayList<Popup>();

  Patient dragged = null;
  boolean dragFromLine = false;
  boolean heldByKey = false;   // picked with a number key: follows the mouse, click to drop
  int dragLineIndex = 0;

  float clock = 0;
  int nextSpawn = 0;
  float serveTimer;
  float serveLen;
  float speech = 0;   // "Serve highest priority" bubble

  int score = 0, saved = 0, lost = 0, wrong = 0, turnedAway = 0, wentElsewhere = 0, idle = 0;

  // ---- computer nurse state (one pseudocode step every STEP_SEC) ----
  Patient cpuP = null;   // patient being inserted
  int cpuI = 0;          // loop variable i
  int cpuCode = -1;      // highlighted pseudocode line
  boolean cpuCond = false;
  int cpuCmp = -1;       // severity of line[i] in the last comparison (-1 = i reached the end)
  float cpuStep = 0;
  float serveFlash = 0;

  Hospital(boolean auto) {
    this.auto = auto;
    serveLen = serveInterval(0);
    serveTimer = serveLen;
  }

  void update(float dt) {
    clock += dt;

    while (nextSpawn < spawns.size() && spawns.get(nextSpawn).t <= clock) {
      arrive(spawns.get(nextSpawn), nextSpawn);
      nextSpawn++;
    }

    for (Patient p : spots) if (p != null) p.doorTime += dt;
    tickPatience(dt);
    if (hardMode) updateAging(dt);
    if (auto) cpuTick(dt);

    serveTimer -= dt;
    if (serveTimer <= 0) {
      serveLen = serveInterval(clock);
      serveTimer += serveLen;
      serve();
    }
    if (speech > 0) speech -= dt;
    if (serveFlash > 0) serveFlash -= dt;

    layout();
    for (Patient p : allActive()) p.update();
    for (int i = leaving.size() - 1; i >= 0; i--) {
      Patient p = leaving.get(i);
      p.update();
      if (p.gone()) leaving.remove(i);
    }
    for (int i = popups.size() - 1; i >= 0; i--) {
      Popup q = popups.get(i);
      q.update(dt);
      if (q.life <= 0) popups.remove(i);
    }
  }

  // ---- arrivals (from the right edge into the entrance) ----
  void arrive(Spawn s, int id) {
    Patient p = new Patient(s.severity, s.symptom, s.look);
    p.id = id;
    p.x = width + 60;
    int spot = freeSpot();
    if (spot < 0) {
      p.x = width - 30;
      p.y = doorY(1);
      turnAway(p);
      return;
    }
    spots[spot] = p;
    p.doorSpot = spot;
    p.y = doorY(spot);
  }

  int freeSpot() {
    for (int s = 0; s < DOOR_CAP; s++) if (spots[s] == null) return s;
    return -1;
  }

  void turnAway(Patient p) {
    score -= 5;
    turnedAway++;
    p.leave();
    leaving.add(p);
    addPopup("Entrance full!  -5", (ENTRANCE_X + width) / 2, height - 45, #DC3232);
  }

  // ---- computer nurse: the insertion loop, one step at a time ----
  //   p = most urgent patient waiting at the entrance
  //   i = 0
  //   while i < line.size and line[i].severity >= p.severity:
  //       i = i + 1
  //   line.insert(i, p)
  void cpuTick(float dt) {
    cpuStep -= dt;
    if (cpuStep > 0) return;
    cpuStep += stepSec();

    if (cpuP == null) {
      if (line.size() >= MAX_SLOTS) { cpuCode = -1; return; }   // line full, wait
      Patient best = null;
      for (Patient p : spots) {
        if (p == null || p.doorTime < 0.4) continue;   // still walking in
        if (best == null || p.severity > best.severity || (p.severity == best.severity && p.id < best.id)) best = p;
      }
      if (best == null) { cpuCode = -1; return; }
      cpuP = best;
      cpuI = 0;
      cpuCmp = -2;
      cpuCode = CODE_INIT;          // "pick p" + "i = 0" in one step
      return;
    }

    if (cpuCode == CODE_INIT || cpuCode == CODE_INC) {
      // evaluate the while condition
      cpuI = constrain(cpuI, 0, line.size());
      cpuCmp = cpuI < line.size() ? line.get(cpuI).severity : -1;
      cpuCond = cpuCmp >= 0 && cpuCmp >= cpuP.severity;
      if (cpuCond) {
        cpuI++;
        cpuCode = CODE_INC;
      } else {
        cpuCode = CODE_WHILE;       // condition false -> leave the loop
      }
      return;
    }

    if (cpuCode == CODE_WHILE) {
      if (line.size() >= MAX_SLOTS) return;    // line filled up meanwhile: wait
      Patient p = cpuP;
      if (p.doorSpot >= 0 && spots[p.doorSpot] == p) spots[p.doorSpot] = null;
      p.doorSpot = -1;
      int i = constrain(cpuI, 0, line.size());
      line.add(i, p);                          // (the pseudocode panel shows "insert", no popup needed)
      cpuP = null;
      cpuCode = CODE_INSERT;
      return;
    }

    cpuCode = -1;                   // after insert: one quiet step, then pick the next
  }

  // ---- patience ----
  void tickPatience(float dt) {
    for (Patient p : allActive()) {
      if (hardMode && p.severity < SEV_CRITICAL) continue;  // Hard: yellow/green never leave, they age instead
      p.patience -= dt;
      if (p.patience <= 0) timeout(p);
    }
  }

  void timeout(Patient p) {
    removeActive(p);
    if (p.severity == SEV_CRITICAL) {
      score -= 20;
      lost++;
      p.fall();
      addPopup("Lost  -20", p.x, p.y - 110, #DC3232);
    } else {
      wentElsewhere++;
      p.leave();
      addPopup("Went to another clinic", p.x - 60, p.y - 110, #607D8B);
    }
    leaving.add(p);
  }

  // ---- Hard mode: aging (anyone still waiting, at the entrance or in line) ----
  void updateAging(float dt) {
    ArrayList<Patient> upgraded = new ArrayList<Patient>();
    for (Patient q : allActive()) {
      q.waited += dt;
      if (q.severity < SEV_CRITICAL && q.waited >= AGING_SEC) {
        q.severity++;            // green -> yellow, yellow -> red
        q.waited = 0;
        q.flash = 40;
        if (q.severity == SEV_CRITICAL) {
          q.maxPatience = patienceFor(SEV_CRITICAL);
          q.patience = q.maxPatience;
        }
        upgraded.add(q);
        addPopup("Priority up!", q.x, q.y - 115, #F57C00);
      }
    }
    // Computer: take the upgraded patient out and insert again, then restart its scan
    if (auto && upgraded.size() > 0) {
      for (Patient q : upgraded) {
        if (!line.remove(q)) continue;   // still at the entrance: nothing to re-sort
        int i = 0;
        while (i < line.size() && line.get(i).severity >= q.severity) i++;
        line.add(i, q);
      }
      if (cpuP != null) { cpuI = 0; cpuCode = CODE_INIT; }
    }
  }

  // ---- doctor: check right/wrong, then remove the front ----
  // Wrong order = someone more urgent is in the line, OR has been left at the
  // entrance for GRACE_SEC or more.
  void serve() {
    if (line.size() == 0) {
      idle++;
      addPopup("Nobody in line...", DOCTOR_X + 60, LINE_Y - 205, #90A4AE);
      return;
    }
    Patient next = line.get(0);
    Patient worse = null;
    for (Patient q : line) {
      if (q.severity > next.severity && (worse == null || q.severity > worse.severity)) worse = q;
    }
    for (Patient q : spots) {
      if (q != null && q.doorTime >= GRACE_SEC && q.severity > next.severity
          && (worse == null || q.severity > worse.severity)) worse = q;
    }
    line.remove(0);
    if (cpuP != null && cpuI > 0) cpuI--;   // everyone moved forward by one
    saved++;
    speech = 1.0;
    serveFlash = 0.5;
    if (worse == null) {
      score += 10;
      addPopup("Correct!  +10", DOCTOR_X + 70, LINE_Y - 205, #2E9E48);
    } else {
      score -= 5;
      wrong++;
      worse.alert = 70;
      addPopup("Wrong order  -5", DOCTOR_X + 80, LINE_Y - 205, #DC3232);
    }
    next.toDoctor();
    leaving.add(next);
  }

  // Every time the line changes, recompute each seat; lerp() makes people slide.
  void layout() {
    for (int i = 0; i < line.size(); i++) {
      Patient p = line.get(i);
      p.tx = slotX(i);
      p.ty = LINE_Y;
    }
    for (int s = 0; s < DOOR_CAP; s++) {
      Patient p = spots[s];
      if (p != null && p != dragged) {
        p.tx = doorX(s);
        p.ty = doorY(s);
      }
    }
  }

  // ---- dragging (player mode) ----
  void pickUp(float mx, float my) {
    for (int s = 0; s < DOOR_CAP; s++) {
      Patient p = spots[s];
      if (p != null && p.hit(mx, my)) {
        dragged = p;           // stays reserved in its entrance spot until dropped in the line
        dragFromLine = false;
        return;
      }
    }
    if (hardMode) {            // Hard: patients already in line can be moved again
      for (int i = line.size() - 1; i >= 0; i--) {
        Patient p = line.get(i);
        if (p.hit(mx, my)) {
          dragged = p;
          dragFromLine = true;
          dragLineIndex = i;
          line.remove(i);
          return;
        }
      }
    }
  }

  void drop(float mx, float my) {
    if (dragged == null) return;
    Patient p = dragged;
    dragged = null;
    heldByKey = false;

    if (overLine(mx, my) && line.size() < MAX_SLOTS) {
      int slot = insertSlot(mx, line.size());
      if (!dragFromLine && p.doorSpot >= 0) {
        spots[p.doorSpot] = null;
        p.doorSpot = -1;
      }
      line.add(slot, p);
      addPopup("Insert!", slotX(slot), LINE_Y - 125, #2878DC);
    } else {
      if (overLine(mx, my)) addPopup("Line is full!", mx, my - 90, #DC3232);
      if (dragFromLine) line.add(constrain(dragLineIndex, 0, line.size()), p);
      // from the entrance: it is still in its spot, layout() slides it back
    }
  }

  void cancelDrag() { drop(-9999, -9999); }

  // Number keys 1-6 = entrance spots.
  // Mouse over the line -> insert right there at once; otherwise pick up (click to drop).
  void hotkey(int s, float mx, float my) {
    if (s < 0 || s >= DOOR_CAP) return;
    Patient p = spots[s];
    if (p == null) return;
    if (dragged != null) cancelDrag();
    dragged = p;
    dragFromLine = false;
    if (overLine(mx, my)) {
      heldByKey = false;
      drop(mx, my);
    } else {
      heldByKey = true;
    }
  }

  // ---- helpers ----
  ArrayList<Patient> allActive() {
    ArrayList<Patient> a = new ArrayList<Patient>();
    for (Patient p : spots) if (p != null) a.add(p);
    a.addAll(line);
    if (dragged != null && dragFromLine) a.add(dragged);
    return a;
  }

  void removeActive(Patient p) {
    if (p.doorSpot >= 0 && spots[p.doorSpot] == p) spots[p.doorSpot] = null;
    p.doorSpot = -1;
    int idx = line.indexOf(p);
    if (idx >= 0) {
      line.remove(idx);
      if (cpuP != null && idx < cpuI) cpuI--;
    }
    if (dragged == p) dragged = null;
    if (cpuP == p) { cpuP = null; cpuCode = -1; }
  }

  void addPopup(String t, float x, float y, color c) {
    popups.add(new Popup(t, x, y, c));
  }
}
