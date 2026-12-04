// =====================================================================
// recorder.js — send one player's result.
//   1. CONFIG.GOOGLE_FORM filled in -> Google Form (anyone, no sign-in; use this on experiment day)
//   2. otherwise, running as a Claude artifact -> its built-in database (team testing)
//   3. otherwise -> not saved (the game still works)
// =====================================================================

const Recorder = {
  status: "",        // shown on the result screen

  async save(record) {
    this.status = "Saving your result...";
    try {
      if (CONFIG.GOOGLE_FORM.url && CONFIG.GOOGLE_FORM.entry) {
        await this.saveToGoogleForm(record);
        this.status = "Result saved. Thank you!";
        return;
      }
      const db = await this.artifactDb();
      if (db) {
        await withTimeout(db.collection("results").add(record), 10000);
        this.status = "Result saved. Thank you!";
        return;
      }
      this.status = "Result not saved (no storage set up).";
    } catch (e) {
      console.warn("save failed", e);
      this.status = "Could not save the result.";
    }
  },

  // One long-answer question receives the whole record as JSON text.
  async saveToGoogleForm(record) {
    const body = new FormData();
    body.append(CONFIG.GOOGLE_FORM.entry, JSON.stringify(record));
    // Google Forms does not allow reading the reply from another site; "no-cors" still delivers it.
    await withTimeout(fetch(CONFIG.GOOGLE_FORM.url, { method: "POST", mode: "no-cors", body }), 10000);
  },

  async artifactDb() {
    if (!window.claude || typeof window.claude.use !== "function") return null;
    try { return await window.claude.use("db"); } catch (e) { return null; }
  },
};

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}
