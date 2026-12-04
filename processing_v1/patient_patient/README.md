# Patient Patient

A Processing game for the English-class popular-science talk: you are the ER triage nurse and *you* are the priority queue.

**Not first come, first served — most urgent, first served.**

## Run
Open `patient_patient.pde` in Processing 4 (Java mode) and press Run. The folder name and the main `.pde` must keep the same name (`patient_patient`).

## Screen layout (left → right)
| Doctor | Waiting Line | Entrance |
|---|---|---|
| Calls the **front** of the line every 3 s | Seat 1 (FRONT) is next to the doctor, on the left | Patients walk in from the right; max 6 waiting |

Drag a patient from the entrance and drop them between seats.

## Rules
- The doctor calls the front of the line on a timer that speeds up: every 1.8 s → 1.2 s → 0.8 s.
- Patients arrive even faster: about every 1.8 s → 1.0 s → 0.65 s (phases 0–15 s, 15–35 s, 35–60 s).
- **Wrong order (−5):** at call time, someone more urgent is in the line, *or* has been left at the entrance for 2.5 s or more.
- **Lost (−20):** a red patient runs out of patience (6 s). **Entrance full (−5):** a new patient turns away.
- **Doctor waited:** the line was empty at call time (no points). This is where a slow nurse loses most.
- Hard mode: anyone who has waited 8 s (at the entrance or in line) moves up one level. Patients already in line can be dragged to a new spot.

## Computer mode
The computer follows the same rules: it takes the most urgent patient from the entrance and runs the insertion loop one step at a time (0.1 s per step). The pseudocode panel highlights the current line, and the `i` pointer shows the seat being compared. Speed: Slow (x0.25) / x1 / x5.

## Simulation (40 patient lists, bot players)
| | Computer | First-timer bot | Skilled bot |
|---|---|---|---|
| Easy score | ~544 | ~307 | ~499 |
| Hard score | ~540 | ~235 | ~476 |

## Files
- `patient_patient.pde`: game states, timing, fixed-seed patient list
- `Patient.pde`: patient data and drawing
- `Hospital.pde`: entrance, line, doctor calls, right/wrong check, scoring, layout constants
- `Input.pde`: mouse and drag & drop
- `UI.pde`: info bar, ER background, doctor, result / compare / ending screens

Everything is drawn in code (no `data/` assets yet). Tuning values (patience, intervals, seed) are at the top of `patient_patient.pde` and in `patienceFor()` in `Patient.pde`.
