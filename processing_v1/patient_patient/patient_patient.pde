// Patient Patient
// A tiny game about priority queues: you are the ER triage nurse.
//
// Screen layout (left -> right):  Doctor | Waiting Line (FRONT is on the left) | Entrance
// Patients walk in from the right. The doctor on the left always serves the front of the line.

import java.util.Random;

// ---- Game states ----
final int TITLE    = 0;  // choose Easy / Hard
final int PLAY     = 1;  // player is the priority queue
final int RESULT   = 2;  // player's result
final int COMPUTER = 3;  // same ER, computer does the sorting (with pseudocode)
final int COMPARE  = 4;  // You vs Computer
final int END      = 5;  // closing screen
int state = TITLE;

// ---- Timing ----
final float DT = 1.0 / 60;    // fixed time step, so every run is identical
final float GAME_SEC = 60;    // one round
final float AGING_SEC = 8;    // Hard mode: waiting this long (entrance or line) raises priority
final float GRACE_SEC = 2.5;  // a more urgent patient left at the entrance this long also counts as "skipped"
final int SEED = 2026;        // same patient list for every demo and both modes

// Difficulty curves: the doctor speeds up, but patients arrive even faster.
// Each array = {0-15 s (learn), 15-35 s (busy), 35-60 s (chaos)}, in seconds.
float[] SERVE_EASY  = {1.6, 1.0, 0.7};
float[] ARRIVE_EASY = {1.6, 0.9, 0.55};
float[] SERVE_HARD  = {1.0, 0.65, 0.45};
float[] ARRIVE_HARD = {0.95, 0.55, 0.42};
float STEP_EASY = 0.08;    // computer: one pseudocode step
float STEP_HARD = 0.04;   // Hard: the computer must keep up with ~100 patients

float phaseValue(float[] v, float t) { return t < 15 ? v[0] : (t < 35 ? v[1] : v[2]); }
float serveInterval(float t) { return phaseValue(hardMode ? SERVE_HARD : SERVE_EASY, t); }
float arrivalGap(float t)    { return phaseValue(hardMode ? ARRIVE_HARD : ARRIVE_EASY, t); }
float stepSec()              { return hardMode ? STEP_HARD : STEP_EASY; }

boolean hardMode = false;
float compSpeed = 1;          // computer replay speed: 0.25 (step by step), 1, 5

ArrayList<Spawn> spawns;
Hospital player, computer;
PFont font, mono;

void setup() {
  size(1280, 720);
  frameRate(60);
  surface.setTitle("Patient Patient");
  font = createFont("SansSerif", 32, true);
  mono = createFont("Monospaced", 16, true);
  textFont(font);
  spawns = makeSpawns(SEED);
  makeButtons();
}

float compAcc = 0;   // fractional steps for slow speed

void draw() {
  if (state == TITLE) {
    drawTitle();
  } else if (state == PLAY) {
    if (player.dragged != null) {          // held patient sticks to the mouse (no lag)
      player.dragged.x = player.dragged.tx = mouseX;
      player.dragged.y = player.dragged.ty = mouseY + 10;
    }
    player.update(DT);
    drawHospital(player);
    drawHUD(player, "YOU");
    if (player.clock >= GAME_SEC) {
      player.cancelDrag();
      state = RESULT;
    }
  } else if (state == RESULT) {
    drawHospital(player);
    drawHUD(player, "YOU");
    drawResult();
  } else if (state == COMPUTER) {
    compAcc += compSpeed;
    while (compAcc >= 1 && computer.clock < GAME_SEC) {
      computer.update(DT);
      compAcc -= 1;
    }
    drawHospital(computer);
    drawHUD(computer, "COMPUTER");
    drawPseudocode(computer);
    if (computer.clock >= GAME_SEC) state = COMPARE;
  } else if (state == COMPARE) {
    drawHospital(computer);
    drawHUD(computer, "COMPUTER");
    drawCompare();
  } else if (state == END) {
    drawEnd();
  }
}

void startGame(boolean hard) {
  hardMode = hard;
  spawns = makeSpawns(SEED);   // Easy and Hard have different arrival curves
  player = new Hospital(false);
  state = PLAY;
}

void startComputer() {
  computer = new Hospital(true);
  compSpeed = 1;
  compAcc = 0;
  state = COMPUTER;
}

// ---------------------------------------------------------------
// Patient list: fixed random seed, so the arrival order is the same every demo.
// About 20% red / 35% yellow / 45% green; reds at least 6 s apart,
// so the chaos comes from MORE patients, not only more reds.
// ---------------------------------------------------------------
class Spawn {
  float t;
  int severity;
  String symptom;
  int look;
  Spawn(float t, int severity, String symptom, int look) {
    this.t = t;
    this.severity = severity;
    this.symptom = symptom;
    this.look = look;
  }
}

String[][] SYMPTOMS = {
  {},
  {"Runny nose", "Small cut", "Sore throat", "Itchy rash"},          // 1 Minor
  {"Broken arm", "High fever", "Deep burn", "Bad asthma"},           // 2 Serious
  {"Heart attack", "Severe bleeding", "Can't breathe", "Stroke"}     // 3 Critical
};

ArrayList<Spawn> makeSpawns(int seed) {
  Random rng = new Random(seed);
  ArrayList<Spawn> list = new ArrayList<Spawn>();
  float t = 1.0;
  float lastRed = -100;
  while (t < GAME_SEC - 1) {
    float r = rng.nextFloat();
    int sev = r < 0.20 ? 3 : (r < 0.55 ? 2 : 1);
    if (sev == 3 && t - lastRed < 6) sev = rng.nextFloat() < 0.44 ? 2 : 1;
    if (sev == 3) lastRed = t;
    String[] pool = SYMPTOMS[sev];
    list.add(new Spawn(t, sev, pool[rng.nextInt(pool.length)], rng.nextInt(4)));
    t += arrivalGap(t) * (0.8 + 0.4 * rng.nextFloat());
  }
  return list;
}
