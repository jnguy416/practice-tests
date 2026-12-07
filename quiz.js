// Spaced-repetition study logic. To add questions, edit questions.js only.
// Progress is saved in this browser's localStorage, keyed by question text,
// so adding, reordering or editing other questions never wipes your history.

const LETTERS = "ABCDEFGH";

// shuffle the answers in the array
function shuffle(array) {
  const a = [...array];

  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }

  return a;
}


const $ = id => document.getElementById(id);
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inlineCode = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

// ---------- card ids ----------
function hash(s) {   // small string hash (cyrb53) -> base36
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

const seen = {};
const Q = QUESTIONS.map(q => {
  // Original correct answer indexes (A=0, B=1, etc.)
  const correctIndexes = [...q.answer].map(c => LETTERS.indexOf(c));

  // Pair every answer with its original index
  const options = q.options.map((text, index) => ({
    text,
    originalIndex: index
  }));

  // Shuffle answers
  const shuffled = shuffle(options);

  // Find the new positions of the correct answers
  const correct = shuffled
    .map((option, index) =>
      correctIndexes.includes(option.originalIndex) ? index : -1
    )
    .filter(index => index !== -1);

  let id = hash(q.topic + "|" + q.q + "|" + (q.code || ""));
  while (seen[id]) id += "x";
  seen[id] = true;

  return {
    ...q,
    options: shuffled.map(option => option.text),
    id,
    correct,
    multi: !!q.multi || correct.length > 1,
    rnd: Math.random()
  };
});

// ---- scheduler ----
const MIN = 60e3;
const CFG = {
  learnSteps: [1, 10],      // minutes, for new cards
  relearnSteps: [10],       // minutes, after pressing Again on a review card
  graduateDays: 1,          // first review interval after learning (Good)
  easyDays: 4,              // first review interval after learning (Easy)
  startEase: 2.5,
  minEase: 1.3,
  hardFactor: 1.2,
  easyBonus: 1.3,
  learnAheadMin: 20,        // show learning cards this many minutes early if nothing else is due
  maxReviewsPerDay: 200,
};

// "Day" rolls over at 4 am local time, like Anki.
function dayNum(t) {
  const d = new Date(t - 4 * 3600e3);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400e3);
}
function dayStart(n) {
  const d = new Date(n * 86400e3);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 4).getTime();
}

function graduate(n, today, ivl) {
  n.t = "review";
  n.ivl = Math.max(1, ivl);
  n.due = today + n.ivl;
  n.s = 0;
}

// card: null (never seen) or {t, s, due, ivl, ease, reps, lapses}
//   t = "learn" | "relearn" | "review";  due = ms (learn/relearn) or day number (review)
// r: 1 Again, 2 Hard, 3 Good, 4 Easy.   Returns a NEW card object.
function schedule(card, r, now) {
  const n = card ? { ...card }
    : { t: "new", s: 0, due: 0, ivl: 0, ease: CFG.startEase, reps: 0, lapses: 0 };
  const today = dayNum(now);
  n.reps++;

  if (n.t !== "review") {
    const relearn = n.t === "relearn";
    const steps = relearn ? CFG.relearnSteps : CFG.learnSteps;
    if (n.t === "new") { n.t = "learn"; n.s = 0; }
    if (r === 1) {
      n.s = 0; n.due = now + steps[0] * MIN;
    } else if (r === 2) {
      const d = (n.s === 0 && steps.length > 1) ? (steps[0] + steps[1]) / 2 : steps[n.s];
      n.due = now + d * MIN;
    } else if (r === 3) {
      if (n.s + 1 < steps.length) { n.s++; n.due = now + steps[n.s] * MIN; }
      else graduate(n, today, relearn ? n.ivl : CFG.graduateDays);
    } else {
      graduate(n, today, relearn ? n.ivl + 1 : CFG.easyDays);
    }
    return n;
  }

  const ivl = n.ivl;
  if (r === 1) {
    n.lapses++;
    n.ease = Math.max(CFG.minEase, n.ease - 0.2);
    n.t = "relearn"; n.s = 0; n.ivl = 1;
    n.due = now + CFG.relearnSteps[0] * MIN;
    return n;
  }
  const hard = Math.max(ivl + 1, Math.round(ivl * CFG.hardFactor));
  const good = Math.max(hard + 1, Math.round(ivl * n.ease));
  const easy = Math.max(good + 1, Math.round(ivl * n.ease * CFG.easyBonus));
  if (r === 2)      { n.ivl = hard; n.ease = Math.max(CFG.minEase, n.ease - 0.15); }
  else if (r === 3) { n.ivl = good; }
  else              { n.ivl = easy; n.ease += 0.15; }
  n.due = today + n.ivl;
  return n;
}

function fmtMin(m) {
  if (m < 1) return "<1m";
  if (m < 60) return Math.round(m) + "m";
  return (m / 60).toFixed(1).replace(/\.0$/, "") + "h";
}
function fmtDays(d) {
  if (d < 30) return d + "d";
  if (d < 365) return (d / 30).toFixed(1).replace(/\.0$/, "") + "mo";
  return (d / 365).toFixed(1).replace(/\.0$/, "") + "y";
}
function fmtInterval(c, now) {
  return c.t === "review" ? fmtDays(c.ivl) : fmtMin((c.due - now) / MIN);
}
// ---- end scheduler ----

// ---------- saved progress ----------
const KEY = "cmsc416-srs-v1";
const blank = () => ({
  cards: {},
  daily: { day: 0, new: 0, rev: 0, reps: 0, again: 0, extra: 0 },
  settings: { newPerDay: 50, randomNew: false },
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
    };
  } catch (e) { persistOK = false; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); }
  catch (e) { persistOK = false; $("warn").hidden = false; }
}

// ---------- queue ----------
const ui = { topic: "All", cur: null, pending: null, undo: null, ahead: 0 };

const pool = () => Q.filter(q => ui.topic === "All" || q.topic === ui.topic);

function rollover(now) {
  const d = dayNum(now);
  if (store.daily.day !== d) store.daily = { day: d, new: 0, rev: 0, reps: 0, again: 0, extra: 0 };
}
const newLeft = () => Math.max(0, store.settings.newPerDay + store.daily.extra - store.daily.new);
const revLeft = () => Math.max(0, CFG.maxReviewsPerDay - store.daily.rev);

function buckets(list, now) {
  const today = dayNum(now), out = { new: [], learn: [], review: [] };
  for (const q of list) {
    const c = store.cards[q.id];
    if (!c) out.new.push(q);
    else if (c.t === "review") { if (c.due <= today + ui.ahead) out.review.push(q); }
    else if (c.due <= now + CFG.learnAheadMin * MIN) out.learn.push(q);
  }
  return out;
}

function pickNext(now) {
  if (ui.pending) { const q = ui.pending; ui.pending = null; return q; }
  const b = buckets(pool(), now);
  const due = q => store.cards[q.id].due;
  const byDue = (a, c) => due(a) - due(c) || a.rnd - c.rnd;

  const learnNow = b.learn.filter(q => due(q) <= now).sort(byDue);
  if (learnNow.length) return learnNow[0];
  if (revLeft() > 0 && b.review.length) return [...b.review].sort(byDue)[0];
  if (newLeft() > 0 && b.new.length) {
    if (ui.topic === "All" || store.settings.randomNew) {
      return [...b.new].sort((a, b) => a.rnd - b.rnd)[0];
    }
    return b.new[0];
  }
  if (b.learn.length) return [...b.learn].sort(byDue)[0];   // learn ahead
  return null;
}

const kindOf = c => !c ? "new" : c.t === "review" ? "review" : "learn";

// ---------- rendering ----------
function show() {
  const now = Date.now();
  rollover(now);
  const b = buckets(pool(), now);
  $("cNew").textContent = Math.min(b.new.length, newLeft());
  $("cLearn").textContent = b.learn.length;
  $("cRev").textContent = Math.min(b.review.length, revLeft());
  $("undoBtn").disabled = !ui.undo;
  buildChips(now);

  ui.cur = null;
  const q = pickNext(now);
  ["New", "Learn", "Rev"].forEach(k => $("c" + k + "Wrap").classList.remove("on"));
  if (!q) { renderDone(now); renderStats(); return; }

  ui.cur = { q, sel: new Set(), revealed: false };
  const c = store.cards[q.id];
  const kind = kindOf(c);
  $({ new: "cNewWrap", learn: "cLearnWrap", review: "cRevWrap" }[kind]).classList.add("on");
  renderCard(q, c, kind);
  renderStats();
}

function renderCard(q, c, kind) {
  const label = kind === "new" ? "New"
    : kind === "learn" ? (c.t === "relearn" ? "Relearning" : "Learning")
    : "Review · interval " + fmtDays(c.ivl);

  const options = q.options.map((text, j) => `
    <label class="opt" data-j="${j}">
      <input type="${q.multi ? "checkbox" : "radio"}" name="opt" value="${j}">
      <span><b class="letter">${LETTERS[j]}.</b>${inlineCode(text)}</span>
      <span class="mark"></span>
    </label>`).join("");

  const card = document.createElement("section");
  card.className = "q";
  card.id = "card";
  card.innerHTML = `
    <div class="meta">
      <span class="tag">${esc(q.topic)}</span>
      <span class="status">${esc(label)}</span>
      <span class="mode">${q.multi ? "Select all that apply" : "Select one"}</span>
    </div>
    <p class="qt">${inlineCode(q.q)}</p>
    ${q.code ? `<pre class="code">${esc(q.code)}</pre>` : ""}
    <div class="opts">${options}</div>
    <div class="act" id="act">
      <button class="primary" type="button" id="showBtn">Show answer</button>
      <span class="hint">Optional: pick your answer first. Space = show answer, A–H = toggle choice.</span>
    </div>`;

  card.querySelectorAll("input").forEach(input => {
    input.addEventListener("change", () => {
      const s = ui.cur.sel, j = +input.value;
      if (q.multi) input.checked ? s.add(j) : s.delete(j);
      else ui.cur.sel = new Set([j]);
      card.querySelectorAll("label.opt").forEach(l =>
        l.classList.toggle("sel", ui.cur.sel.has(+l.dataset.j)));
    });
  });
  card.querySelector("#showBtn").addEventListener("click", reveal);

  const stage = $("stage");
  stage.innerHTML = "";
  stage.appendChild(card);
}

function reveal() {
  const cur = ui.cur;
  if (!cur || cur.revealed) return;
  cur.revealed = true;

  const q = cur.q, right = new Set(q.correct), sel = cur.sel;
  const picked = sel.size > 0;
  const ok = picked && sel.size === right.size && [...sel].every(x => right.has(x));

  const card = $("card");
  card.classList.add("done");
  card.querySelectorAll("input").forEach(x => x.disabled = true);
  card.querySelectorAll("label.opt").forEach(l => {
    const j = +l.dataset.j, mark = l.querySelector(".mark");
    l.classList.remove("sel");
    if (right.has(j) && sel.has(j))  { l.classList.add("right");  mark.textContent = "Correct"; }
    else if (sel.has(j))             { l.classList.add("wrong");  mark.textContent = "Wrong"; }
    else if (right.has(j))           { l.classList.add("missed"); mark.textContent = "Answer"; }
  });

  const now = Date.now(), prev = store.cards[q.id];
  const suggest = !picked ? 0 : ok ? 3 : 1;
  const names = ["", "Again", "Hard", "Good", "Easy"];
  const rates = [1, 2, 3, 4].map(r => `
    <button type="button" class="rate r${r}${suggest === r ? " suggest" : ""}" data-r="${r}">
      <span class="iv">${fmtInterval(schedule(prev || null, r, now), now)}</span>
      <span class="rl">${names[r]}</span>
      <kbd>${r}</kbd>
    </button>`).join("");

  $("act").innerHTML = picked
    ? `<span class="verdict ${ok ? "ok" : "no"}">${ok ? "You picked the right answer" : "Not quite"}</span>`
    : `<span class="hint">Did you remember it? Rate yourself honestly.</span>`;

  const exp = document.createElement("div");
  exp.className = "exp";
  exp.textContent = q.why;
  const rateRow = document.createElement("div");
  rateRow.className = "rates";
  rateRow.innerHTML = rates;
  rateRow.querySelectorAll("button").forEach(b => b.addEventListener("click", () => rate(+b.dataset.r)));
  card.append(exp, rateRow);
}

function rate(r) {
  const cur = ui.cur;
  if (!cur || !cur.revealed) return;
  const now = Date.now(), q = cur.q, prev = store.cards[q.id];

  ui.undo = { q, prev: prev ? { ...prev } : undefined, daily: { ...store.daily } };
  store.cards[q.id] = schedule(prev || null, r, now);
  if (!prev) store.daily.new++;
  else if (prev.t === "review") store.daily.rev++;
  store.daily.reps++;
  if (r === 1) store.daily.again++;
  save();
  show();
}

function undo() {
  const u = ui.undo;
  if (!u) return;
  if (u.prev) store.cards[u.q.id] = u.prev; else delete store.cards[u.q.id];
  store.daily = u.daily;
  ui.pending = u.q;
  ui.undo = null;
  save();
  show();
}

function renderDone(now) {
  const list = pool(), today = dayNum(now);
  let nextMs = Infinity, nextDay = Infinity, aheadCount = 0;
  for (const q of list) {
    const c = store.cards[q.id];
    if (!c) continue;
    if (c.t === "review") {
      nextDay = Math.min(nextDay, c.due);
      if (c.due > today + ui.ahead && c.due <= today + ui.ahead + 3) aheadCount++;
    } else nextMs = Math.min(nextMs, c.due);
  }
  const next = Math.min(nextMs, nextDay === Infinity ? Infinity : dayStart(nextDay));
  let nextText = "Nothing is scheduled yet.";
  if (next !== Infinity) {
    const diffMin = (next - now) / MIN;
    if (diffMin < 90) nextText = "Next card is due in " + Math.max(1, Math.round(diffMin)) + " min.";
    else if (nextDay === today + 1 && next === dayStart(nextDay)) nextText = "Next cards are due tomorrow.";
    else nextText = "Next card is due " + new Date(next).toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" }) + ".";
  }

  const b = buckets(list, now);
  const moreNew = b.new.length > 0 && newLeft() === 0;
  $("stage").innerHTML = `
    <div class="final">
      <h2>Congratulations! You are done for now.</h2>
      <p>${esc(nextText)}</p>
      <div class="row center">
        ${moreNew ? `<button type="button" id="moreNew">Study 10 more new cards</button>` : ""}
        ${aheadCount ? `<button type="button" id="aheadBtn">Review ahead (${aheadCount} due in the next 3 days)</button>` : ""}
      </div>
    </div>`;
  const mn = $("moreNew"), ab = $("aheadBtn");
  if (mn) mn.addEventListener("click", () => { store.daily.extra += 10; save(); show(); });
  if (ab) ab.addEventListener("click", () => { ui.ahead += 3; show(); });
}

function buildChips(now) {
  const topics = ["All", ...new Set(Q.map(q => q.topic))];
  const box = $("chips");
  box.innerHTML = "";
  const nl = newLeft(), nlTotal = { v: nl };
  topics.forEach(t => {
    const list = Q.filter(q => t === "All" || q.topic === t);
    const b = buckets(list, now);
    const n = Math.min(b.new.length, nlTotal.v) + b.learn.length + Math.min(b.review.length, revLeft());
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.setAttribute("aria-pressed", t === ui.topic);
    btn.innerHTML = esc(t) + (n ? ` <span class="badge">${n}</span>` : "");
    btn.addEventListener("click", () => { ui.topic = t; ui.ahead = 0; ui.pending = null; show(); });
    box.appendChild(btn);
  });
}

function renderStats() {
  const list = pool(), today = dayNum(Date.now());
  let nw = 0, learn = 0, young = 0, mature = 0, tomorrow = 0;
  for (const q of list) {
    const c = store.cards[q.id];
    if (!c) nw++;
    else if (c.t !== "review") learn++;
    else { if (c.ivl < 21) young++; else mature++; if (c.due === today + 1) tomorrow++; }
  }
  const total = list.length || 1, pct = v => (100 * v / total).toFixed(1) + "%";
  const d = store.daily;
  const acc = d.reps ? Math.round(100 * (d.reps - d.again) / d.reps) + "%" : "–";
  $("stats").innerHTML = `
    <div class="stackbar" role="img" aria-label="Card maturity breakdown">
      <i style="width:${pct(mature)};background:var(--good)"></i>
      <i style="width:${pct(young)};background:var(--accent)"></i>
      <i style="width:${pct(learn)};background:var(--bad)"></i>
    </div>
    <div class="statgrid">
      <div class="stat"><b>${nw}</b>New</div>
      <div class="stat"><b>${learn}</b>Learning</div>
      <div class="stat"><b>${young}</b>Young (&lt; 21 d)</div>
      <div class="stat"><b>${mature}</b>Mature (≥ 21 d)</div>
      <div class="stat"><b>${tomorrow}</b>Due tomorrow</div>
      <div class="stat"><b>${d.reps}</b>Answered today</div>
      <div class="stat"><b>${acc}</b>Not "Again" today</div>
    </div>`;
}

// ---------- options, backup ----------
function bindOptions() {
  const nInput = $("newPerDay"), rInput = $("randomNew");
  nInput.value = store.settings.newPerDay;
  rInput.checked = store.settings.randomNew;
  nInput.addEventListener("change", () => {
    store.settings.newPerDay = Math.max(0, parseInt(nInput.value, 10) || 0);
    nInput.value = store.settings.newPerDay;
    save(); show();
  });
  rInput.addEventListener("change", () => { store.settings.randomNew = rInput.checked; save(); show(); });

  $("exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(store)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cmsc416-progress.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("importBtn").addEventListener("click", () => $("importFile").click());
  $("importFile").addEventListener("change", async e => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const o = JSON.parse(await f.text());
      if (!o || typeof o.cards !== "object") throw new Error("bad file");
      store = {
        cards: o.cards,
        daily: { ...blank().daily, ...(o.daily || {}) },
        settings: { ...blank().settings, ...(o.settings || {}) },
      };
      save();
      nInput.value = store.settings.newPerDay;
      rInput.checked = store.settings.randomNew;
      ui.undo = null; ui.pending = null;
      show();
    } catch (err) {
      alert("That file does not look like a progress export.");
    }
  });
  $("resetBtn").addEventListener("click", () => {
    if (!confirm("Erase all saved progress for every card? This cannot be undone.")) return;
    const keep = store.settings;
    store = blank();
    store.settings = keep;
    ui.undo = null; ui.pending = null; ui.ahead = 0;
    save(); show();
  });
}

// ---------- themes ----------
function bindThemes() {
  const select = $("themeSelect");
  const saved = localStorage.getItem("cmsc416-theme") || "light";

  document.documentElement.dataset.theme = saved;
  select.value = saved;

  select.addEventListener("change", () => {
    const theme = select.value;

    document.documentElement.dataset.theme = theme;
    localStorage.setItem("cmsc416-theme", theme);
  });
}

// ---------- keyboard ----------
document.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t.matches && t.matches("input[type=number], input[type=file], select, textarea")) return;
  const k = e.key;
  if (k === "z" || k === "Z") { undo(); return; }
  const cur = ui.cur;
  if (!cur) return;
  if (!cur.revealed) {
    if (k === " " || k === "Enter") {
      if (t.tagName === "BUTTON") return;
      e.preventDefault(); reveal(); return;
    }
    const j = k.length === 1 ? LETTERS.indexOf(k.toUpperCase()) : -1;
    if (j >= 0 && j < cur.q.options.length) {
      const input = document.querySelector(`#card input[value="${j}"]`);
      if (input) input.click();
    }
  } else if (k.length === 1 && "1234".includes(k)) {
    rate(+k);
  } else if (k === " " || k === "Enter") {
    if (t.tagName === "BUTTON") return;
    e.preventDefault(); rate(3);
  }
});

// drop down for the topic tags
$("toggleChips").addEventListener("click", () => {
  const box = $("chips");
  const btn = $("toggleChips");

  box.hidden = !box.hidden;

  btn.textContent = box.hidden
    ? "Show Topics ▼"
    : "Hide Topics ▲";

  btn.setAttribute("aria-expanded", String(!box.hidden));
});


// ---------- start ----------
$("intro").textContent =
  `Cards you struggle with return sooner. ` +
  `${Q.length} cards in total. Progress is saved in this browser.`;
$("undoBtn").addEventListener("click", undo);
load();
$("warn").hidden = persistOK;
bindOptions();
bindThemes();
show();
setInterval(() => { if (!ui.cur) show(); }, 15000);   // re-check while waiting on a learning card
