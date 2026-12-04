// =====================================================================
// config.js — every number you may want to tune lives here.
// =====================================================================

const CONFIG = {
  // ---- Timing (seconds) ----
  ROUND_SEC: 50,          // Round 1 and Round 2 length
  DOCTOR_SEC: 6,          // how long the doctor takes for one patient
  ROUND3_SPEED: 2,        // Round 3 (computer comparison) plays at 2x speed
  COMPUTER_REACT: 0.3,    // Round 3: computers wait this long before calling the next patient

  // ---- Patients ----
  // patience in seconds; when it runs out: red = Lost, yellow/green = Left
  PATIENCE: { 3: 15, 2: 30, 1: 45 },
  ARRIVE_EARLY: 3.0,      // seconds between patients for the first EARLY_UNTIL seconds
  ARRIVE_LATE: 2.2,       // seconds between patients afterwards
  EARLY_UNTIL: 20,
  RED_RATE: 0.25,         // share of red (critical) patients
  YELLOW_RATE: 0.35,      // share of yellow (serious) patients; the rest are green
  MAX_REDS_IN_A_ROW: 2,
  SEED: 2026,             // same patient list for everyone, every round

  // ---- Ambulance wave: a group arrives near the end of every round ----
  AMBULANCE: { at: 35, count: 5, reds: 2, within: 2.5 },   // at 35 s, 5 patients (2 red) within 2.5 s

  // ---- Score (Round 1 and 2) ----
  SCORE: {
    save: { 3: 30, 2: 20, 1: 10 },   // sent to the doctor: red / yellow / green
    lostRed: -80,                    // a red patient collapses (the worst thing that can happen)
    left: -10,                       // a yellow or green patient walks out
    idlePerSec: -2,                  // the doctor is FREE but nobody was sent
  },

  // ---- Hard mode (chosen on the title screen) ----
  HARD: {
    ARRIVE_EARLY: 2.5,    // patients come faster
    ARRIVE_LATE: 1.9,
    DOCTOR_SEC: 5,        // the doctor is a bit faster too
    WORSEN_AFTER: 13,     // a yellow patient who waits this long turns red
  },

  // ---- Saving results ----
  // Fill in GOOGLE_FORM to save to a Google Form (works for everyone, no sign-in).
  // Leave url empty to try the artifact's built-in database instead (team testing only).
  GOOGLE_FORM: {
    url: "https://docs.google.com/forms/d/1yqWxM0Z-2nK5EWDkxcUUCrxCWaqdUf28hxJwrPcOg-A/formResponse",   // e.g. "https://docs.google.com/forms/d/e/XXXX/formResponse"
    entry: "entry.800895178",            // e.g. "entry.123456789" (one long-answer question that receives JSON)
  },
  // For stats.html: the Google Sheet that collects the form's responses
  GOOGLE_SHEET: {
    id: "14Ptl7AsharSVUPedD8xR1RsCb8JsWzEzzUpjOyjS3u4",               // the part between /d/ and /edit in the sheet URL
    gid: "984589868",
  },
};

const SYMPTOMS = {
  1: ["Runny nose", "Small cut", "Sore throat", "Itchy rash"],          // green  — Minor
  2: ["Broken arm", "High fever", "Deep burn", "Bad asthma"],           // yellow — Serious
  3: ["Heart attack", "Severe bleeding", "Can't breathe", "Stroke"],    // red    — Critical
};

// The numbers for the current mode ("normal" or "hard").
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

const SEV_NAME = { 1: "Minor", 2: "Serious", 3: "Critical" };
