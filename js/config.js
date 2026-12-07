// =====================================================================
// config.js — every number you may want to tune lives here.
// =====================================================================

const CONFIG = {
  // ---- Level 3: the sorting game ----
  GAME_SEC: 180,          // one game lasts 3 minutes
  DOCTOR_SEC: 4,          // how long the doctor takes for one patient
  // patience in seconds; when it runs out: red = Lost, yellow/green = Left
  PATIENCE: { 3: 15, 2: 30, 1: 45 },
  ARRIVE_EARLY: 4.6,      // seconds between patients for the first EARLY_UNTIL seconds
  ARRIVE_LATE: 4.0,       // seconds between patients afterwards
  EARLY_UNTIL: 20,
  RED_RATE: 0.28,         // share of red (critical) patients
  YELLOW_RATE: 0.35,      // share of yellow (serious) patients; the rest are green
  MAX_REDS_IN_A_ROW: 2,
  SEED: 2026,             // same patient list every game

  // Ambulance: a group of patients arrives together, again and again
  AMBULANCE: { first: 35, every: 45, count: 4, reds: 2, within: 2.5 },

  // Hard mode (button on the game's start screen)
  HARD: {
    ARRIVE_EARLY: 3.8,    // patients come faster
    ARRIVE_LATE: 3.4,
    DOCTOR_SEC: 3.5,      // the doctor is a bit faster too
    WORSEN_AFTER: 18,     // a yellow patient who waits this long turns red
  },

  // ---- Step-by-step levels ----
  AUTO_STEP_SEC: 1.0,     // "Auto" plays one step every this many seconds
  MAX_NODES: 15,          // biggest tree shown (4 levels)
};

const SYMPTOMS = {
  1: ["Runny nose", "Small cut", "Sore throat", "Itchy rash"],          // green  — Minor
  2: ["Broken arm", "High fever", "Deep burn", "Bad asthma"],           // yellow — Serious
  3: ["Heart attack", "Severe bleeding", "Can't breathe", "Stroke"],    // red    — Critical
};
const SEV_NAME = { 1: "Minor", 2: "Serious", 3: "Critical" };

// The numbers for the game's current mode ("normal" or "hard").
let MODE = "normal";
function modeRules() {
  const hard = MODE === "hard";
  return {
    arriveEarly: hard ? CONFIG.HARD.ARRIVE_EARLY : CONFIG.ARRIVE_EARLY,
    arriveLate: hard ? CONFIG.HARD.ARRIVE_LATE : CONFIG.ARRIVE_LATE,
    doctorSec: hard ? CONFIG.HARD.DOCTOR_SEC : CONFIG.DOCTOR_SEC,
    worsenAfter: hard ? CONFIG.HARD.WORSEN_AFTER : null,   // normal mode: nobody gets worse
  };
}
