// Which card to show next: new / learning / review buckets and daily limits.

const ui = { topic: "All", cur: null, pending: null, undo: null, ahead: 0 };

// Flagged questions (and fill-in-the-blank ones, when switched off) are hidden from every queue, count and stat.
const live = q => !store.flagged[q.id] && (store.settings.blanks !== false || !isBlank(q));
const pool = () => Q.filter(q => live(q) && (ui.topic === "All" || q.topic === ui.topic));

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
  if (ui.pending) { const q = ui.pending; ui.pending = null; if (live(q)) return q; }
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
