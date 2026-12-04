// A patient: severity, symptom card, patience, current & target position, drawing.

final int SEV_MINOR = 1;     // green
final int SEV_SERIOUS = 2;   // yellow
final int SEV_CRITICAL = 3;  // red

color[] SHIRTS = { #5A82C8, #9C6BC0, #4FA3A0, #D07A4A };
color[] SKINS  = { #F1C9A5, #D9A47E, #A8714F, #F6D8BE };

color sevColor(int sev) {
  if (sev == SEV_CRITICAL) return #DC3232;
  if (sev == SEV_SERIOUS) return #F5C328;
  return #46B45A;
}

float patienceFor(int sev) {
  if (sev == SEV_CRITICAL) return 6;    // shortest: reaching 0 = Lost
  if (sev == SEV_SERIOUS) return 15;
  return 24;                            // longest: reaching 0 = leaves annoyed (Easy)
}

class Patient {
  int severity;        // 3 = Critical, 2 = Serious, 1 = Minor
  String symptom;
  int look;
  float patience, maxPatience;
  float waited = 0;    // Hard mode: seconds waited in line since last upgrade
  float doorTime = 0;  // seconds spent waiting at the entrance
  int id;              // arrival order
  float x, y, tx, ty;  // current position, target position
  int doorSpot = -1;   // which entrance spot (-1 = not at the entrance)
  int flash = 0;       // "Priority up!" blink
  int alert = 0;       // "!" when someone less urgent was served first
  int exitMode = 0;    // 0 = in the ER, 1 = walking out, 2 = going to the doctor, 3 = collapsed
  float alpha = 255;
  float tilt = 0;

  Patient(int severity, String symptom, int look) {
    this.severity = severity;
    this.symptom = symptom;
    this.look = look;
    maxPatience = patienceFor(severity);
    patience = maxPatience;
  }

  void update() {
    float k = exitMode == 1 ? 0.06 : (exitMode == 2 ? 0.25 : 0.15);
    x = lerp(x, tx, k);
    y = lerp(y, ty, k);
    if (flash > 0) flash--;
    if (alert > 0) alert--;
    if (exitMode == 2) alpha -= 10;
    if (exitMode == 3) {
      tilt = lerp(tilt, -HALF_PI, 0.12);
      alpha -= 4;
    }
  }

  // Walk out to the right (the entrance side)
  void leave() { exitMode = 1; tx = width + 120; ty = y; }
  // Walk left to the doctor and fade
  void toDoctor() { exitMode = 2; tx = DOCTOR_X + 30; ty = LINE_Y; }
  void fall() { exitMode = 3; tx = x; ty = y + 20; }

  boolean gone() { return alpha <= 0 || (exitMode == 1 && x > width + 70); }
  boolean hit(float mx, float my) { return abs(mx - x) < 40 && my > y - 62 && my < y + 64; }
  float ratio() { return constrain(patience / maxPatience, 0, 1); }

  void draw() {
    pushMatrix();
    pushStyle();
    translate(x, y);
    rotate(tilt);
    float a = constrain(alpha, 0, 255);
    boolean showBar = exitMode == 0 && !(hardMode && severity < SEV_CRITICAL);

    // patience bar
    noStroke();
    if (showBar) {
      fill(0, 50 * a / 255);
      rect(-28, -84, 56, 7, 3);
      float r = ratio();
      fill(r > 0.5 ? #46B45A : (r > 0.25 ? #F59A23 : #DC3232), a);
      rect(-28, -84, 56 * r, 7, 3);
    }

    // body + head
    fill(SHIRTS[look], a);
    rect(-21, -22, 42, 44, 10);
    fill(SKINS[look], a);
    ellipse(0, -44, 36, 36);

    // face
    stroke(40, a);
    strokeWeight(2);
    if (exitMode == 3) {
      line(-10, -50, -4, -44); line(-4, -50, -10, -44);
      line(4, -50, 10, -44);   line(10, -50, 4, -44);
    } else {
      fill(40, a);
      noStroke();
      ellipse(-7, -47, 4, 4);
      ellipse(7, -47, 4, 4);
      stroke(40, a);
    }
    noFill();
    if (exitMode == 3 || (showBar && ratio() < 0.5)) {
      arc(0, -33, 14, 9, PI + 0.3, TWO_PI - 0.3);   // annoyed
    } else {
      arc(0, -41, 14, 10, 0.3, PI - 0.3);           // fine
    }

    // symptom card (color = severity)
    color c = sevColor(severity);
    if (flash > 0 && (flash / 5) % 2 == 0) c = #FFFFFF;
    stroke(0, 40 * a / 255);
    strokeWeight(1);
    fill(c, a);
    rect(-38, 22, 76, 40, 6);
    noStroke();
    fill(severity == SEV_CRITICAL ? 255 : 30, a);
    textAlign(CENTER, CENTER);
    textSize(12);
    text(symptom, -36, 22, 72, 40);

    // "!" over a more urgent patient who was skipped
    if (alert > 0) {
      fill(230, 30, 30, a);
      textSize(46);
      text("!", 0, -112 + sin(alert * 0.4) * 5);
    }

    popStyle();
    popMatrix();
  }
}
