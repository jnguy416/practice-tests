// Saved progress in this browser's localStorage.

const KEY = "cmsc416-srs-v1";
const blank = () => ({
  cards: {},
  daily: { day: 0, new: 0, rev: 0, reps: 0, again: 0, extra: 0 },
  settings: { newPerDay: 50, randomNew: false, blanks: true },
  flagged: {},          // id -> { topic, q }  questions flagged for deletion
});
let store = blank();
let persistOK = true;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    const o = JSON.parse(raw);
    store = {
      cards: o.cards || {},
      daily: { ...store.daily, ...(o.daily || {}) },
      settings: { ...store.settings, ...(o.settings || {}) },
      flagged: o.flagged || {},
    };
  } catch (e) { persistOK = false; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); }
  catch (e) { persistOK = false; $("warn").hidden = false; }
}
