// =====================================================================
// queues.js — four ways to keep the waiting room.
// Every strategy offers the same operations:
//   insert(p)      a patient arrives
//   extractMax()   the doctor takes the most urgent patient
//   remove(p)      a patient gives up and leaves
//   update(p)      hard mode: p just became more urgent
// and counts `steps` (compare + move), so Round 3 can show how much work each one does.
// =====================================================================

// a goes before b?  More urgent first; same urgency -> whoever arrived first.
function higher(a, b) {
  if (a.severity !== b.severity) return a.severity > b.severity;
  return a.id < b.id;
}

// Normal queue: first come, first served. Not a priority queue.
class LazyQueue {
  constructor() { this.items = []; this.steps = 0; this.name = "Lazy"; this.label = "Normal queue"; }
  insert(p) { this.items.push(p); this.steps += 1; }
  extractMax() { this.steps += 1; return this.items.shift(); }   // just the first one
  update() {}                                                     // a normal queue doesn't care
  remove(p) { const i = this.items.indexOf(p); if (i >= 0) this.items.splice(i, 1); }
  peek() { return this.items[0]; }
  size() { return this.items.length; }
  displayOrder() { return this.items.slice(); }
}

// Round 2: the PLAYER is the priority queue. Newcomers sit at the back;
// the player drags people into order. `steps` counts the player's moves.
class HandQueue {
  constructor() { this.items = []; this.steps = 0; this.name = "Hand"; this.label = "You sort"; }
  insert(p) { this.items.push(p); }
  extractMax() { return this.items.shift(); }               // whoever the player put first
  update() {}                                                // the player has to re-sort
  remove(p) { const i = this.items.indexOf(p); if (i >= 0) this.items.splice(i, 1); }
  move(p, to) {                                              // returns true if the order changed
    const from = this.items.indexOf(p);
    if (from < 0) return false;
    this.items.splice(from, 1);
    to = Math.max(0, Math.min(to, this.items.length));
    this.items.splice(to, 0, p);
    if (to === from) return false;
    this.steps += 1;
    return true;
  }
  peek() { return this.items[0]; }
  size() { return this.items.length; }
  displayOrder() { return this.items.slice(); }
}

// Sorted line: every arrival walks in from the back until it finds its place.
class TidyQueue {
  constructor() { this.items = []; this.steps = 0; this.name = "Tidy"; this.label = "Sorted line"; }
  insert(p) {
    let i = this.items.length;
    while (i > 0) {
      this.steps += 1;                         // compare with the one in front
      if (!higher(p, this.items[i - 1])) break;
      this.steps += 1;                         // that one shifts back a seat
      i--;
    }
    this.items.splice(i, 0, p);
    this.steps += 1;                           // sit down
  }
  extractMax() { this.steps += 1; return this.items.shift(); }
  remove(p) { const i = this.items.indexOf(p); if (i >= 0) this.items.splice(i, 1); }
  update(p) {                                  // walk forward from where p sits now
    let i = this.items.indexOf(p);
    if (i < 0) return;
    this.items.splice(i, 1);
    while (i > 0) {
      this.steps += 1;
      if (!higher(p, this.items[i - 1])) break;
      this.steps += 1;
      i--;
    }
    this.items.splice(i, 0, p);
  }
  peek() { return this.items[0]; }
  size() { return this.items.length; }
  displayOrder() { return this.items.slice(); }
}

// Unsorted room: sit anywhere, then look at everyone when the doctor calls.
class PickyQueue {
  constructor() { this.items = []; this.steps = 0; this.name = "Picky"; this.label = "Search when called"; }
  insert(p) { this.items.push(p); this.steps += 1; }
  extractMax() {
    if (this.items.length === 0) return undefined;
    let best = 0;
    for (let i = 1; i < this.items.length; i++) {
      this.steps += 1;                         // compare with the best so far
      if (higher(this.items[i], this.items[best])) best = i;
    }
    this.steps += 1;
    return this.items.splice(best, 1)[0];
  }
  remove(p) { const i = this.items.indexOf(p); if (i >= 0) this.items.splice(i, 1); }
  update() {}                                  // it searches at call time anyway
  peek() {
    let best = this.items[0];
    for (const p of this.items) if (higher(p, best)) best = p;
    return best;
  }
  size() { return this.items.length; }
  displayOrder() { return this.items.slice(); }
}

// Binary heap ("pyramid"): the most urgent is always on top;
// a newcomer only compares with the one above it, all the way up.
class SmartQueue {
  constructor() { this.heap = []; this.steps = 0; this.name = "Smart"; this.label = "Heap (pyramid)"; }
  swap(i, j) { const t = this.heap[i]; this.heap[i] = this.heap[j]; this.heap[j] = t; }
  siftUp(i, count = true) {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (count) this.steps += 1;
      if (!higher(this.heap[i], this.heap[parent])) break;
      this.swap(i, parent);
      if (count) this.steps += 1;
      i = parent;
    }
  }
  siftDown(i, count = true) {
    const n = this.heap.length;
    while (true) {
      const l = 2 * i + 1, r = l + 1;
      let top = i;
      if (l < n) { if (count) this.steps += 1; if (higher(this.heap[l], this.heap[top])) top = l; }
      if (r < n) { if (count) this.steps += 1; if (higher(this.heap[r], this.heap[top])) top = r; }
      if (top === i) break;
      this.swap(i, top);
      if (count) this.steps += 1;
      i = top;
    }
  }
  insert(p) { this.heap.push(p); this.steps += 1; this.siftUp(this.heap.length - 1); }
  extractMax() {
    if (this.heap.length === 0) return undefined;
    const top = this.heap[0];
    const last = this.heap.pop();
    this.steps += 1;
    if (this.heap.length > 0) { this.heap[0] = last; this.siftDown(0); }
    return top;
  }
  update(p) { const i = this.heap.indexOf(p); if (i >= 0) this.siftUp(i); }   // climb the pyramid
  remove(p) {                                   // someone leaves: not counted as work
    const i = this.heap.indexOf(p);
    if (i < 0) return;
    const last = this.heap.pop();
    if (i < this.heap.length) {
      this.heap[i] = last;
      this.siftUp(i, false);
      this.siftDown(this.heap.indexOf(last), false);
    }
  }
  peek() { return this.heap[0]; }
  size() { return this.heap.length; }
  // what the player sees in Round 2: everyone in serving order
  displayOrder() { return this.heap.slice().sort((a, b) => (higher(a, b) ? -1 : 1)); }
}

function makeQueue(name) {
  if (name === "Tidy") return new TidyQueue();
  if (name === "Picky") return new PickyQueue();
  if (name === "Smart") return new SmartQueue();
  if (name === "Hand") return new HandQueue();
  return new LazyQueue();
}

// Result screen: how many steps each method needs for n patients
// (all arrive, then all are served). Uses the same classes as the game.
function stepsForN(name, n, seed) {
  const rng = mulberry32(seed);
  const q = makeQueue(name);
  for (let i = 0; i < n; i++) {
    const r = rng();
    q.insert({ id: i, severity: r < 0.25 ? 3 : (r < 0.6 ? 2 : 1) });
  }
  while (q.size() > 0) q.extractMax();
  return q.steps;
}
