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

  // ---- Saving results ----
  // Fill in GOOGLE_FORM to save to a Google Form (works for everyone, no sign-in).
  // Leave url empty to try the artifact's built-in database instead (team testing only).
  GOOGLE_FORM: {
    url: "https://docs.google.com/forms/d/1yqWxM0Z-2nK5EWDkxcUUCrxCWaqdUf28hxJwrPcOg-A",              // e.g. "https://docs.google.com/forms/d/e/XXXX/formResponse"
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

const SEV_NAME = { 1: "Minor", 2: "Serious", 3: "Critical" };
