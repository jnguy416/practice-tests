// Checking an answer, rating it (Again/Hard/Good/Easy) and undo.

function gradeBlanks(card, q) {
  const inputs = [...card.querySelectorAll("input.blank")];
  let picked = false, ok = true;
  if (card.contains(document.activeElement)) document.activeElement.blur();
  inputs.forEach((inp, i) => {
    const typed = inp.value.trim(), accepted = q.blanks[i] || [];
    if (typed) picked = true;
    const m = matchBlank(typed, accepted);
    if (!m) ok = false;
    inp.disabled = true;
    inp.classList.add(m ? "right" : "wrong");
    if (m !== "exact") {
      const note = document.createElement("span");
      note.className = "accepted " + (m ? "close" : "");
      note.textContent = m ? `(spelled: ${accepted[0]})` : (typed ? "→ " : "") + accepted[0];
      inp.after(note);
    }
  });
  return { picked, ok };
}

function reveal() {
  const cur = ui.cur;
  if (!cur || cur.revealed) return;
  cur.revealed = true;

  const q = cur.q, right = new Set(q.correct), sel = cur.sel;
  const card = $("card");
  let picked, ok;
  if (isBlank(q)) ({ picked, ok } = gradeBlanks(card, q));
  else {
    picked = sel.size > 0;
    ok = picked && sel.size === right.size && [...sel].every(x => right.has(x));
  }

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

  const okMsg = isBlank(q) ? "Correct" : "You picked the right answer";
  $("act").innerHTML = picked
    ? `<span class="verdict ${ok ? "ok" : "no"}">${ok ? okMsg : "Not quite"}</span>`
    : `<span class="hint">Did you remember it? Rate yourself honestly.</span>`;

  const exp = document.createElement("div");
  exp.className = "exp";
  exp.textContent = isBlank(q) && q.blanks.some(b => b.length > 1)
    ? q.why + "\n\nAccepted: " + q.blanks.map(b => b.join(" / ")).join(";  ")
    : q.why;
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
  if (u.flag) {                       // undo a "flag for deletion"
    delete store.flagged[u.flag.id];
    ui.pending = u.flag;
    ui.undo = null;
    save();
    show();
    return;
  }
  if (u.prev) store.cards[u.q.id] = u.prev; else delete store.cards[u.q.id];
  store.daily = u.daily;
  ui.pending = u.q;
  ui.undo = null;
  save();
  show();
}
