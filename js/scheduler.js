// Spaced-repetition scheduler (Anki-style): decides when a card comes back.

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
