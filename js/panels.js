// The 'done for now' screen, topic chips and the Stats panel.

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
    const list = Q.filter(q => live(q) && (t === "All" || q.topic === t));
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

// ---------- flagged for deletion ----------
function flagCurrent() {
  const cur = ui.cur;
  if (!cur) return;
  const q = cur.q;
  store.flagged[q.id] = { topic: q.topic, q: q.q };
  ui.undo = { flag: q };
  save();
  show();
}

function unflag(id) {
  delete store.flagged[id];
  save();
  show();
}

function flaggedText() {
  return Object.values(store.flagged).map(f => `[${f.topic}] ${f.q}`).join("\n");
}

function ensureFlagPanel() {
  let p = $("flagPanel");
  if (p) return p;
  p = document.createElement("details");
  p.className = "panel";
  p.id = "flagPanel";
  p.innerHTML = `
    <summary>Flagged for deletion <span id="flagCount"></span></summary>
    <p class="hint">These cards are hidden from studying. To delete them for good, remove them from ${esc(CLASS.file || "the class file")} (search for the text below).</p>
    <div id="flagList"></div>
    <div class="row">
      <button type="button" id="flagCopy">Copy list</button>
      <button type="button" id="flagRestoreAll">Restore all</button>
    </div>`;
  const anchor = $("stats").closest("details");
  if (anchor) anchor.insertAdjacentElement("beforebegin", p);
  else $("stage").insertAdjacentElement("afterend", p);

  $("flagCopy").addEventListener("click", async () => {
    const text = flaggedText();
    try { await navigator.clipboard.writeText(text); $("flagCopy").textContent = "Copied"; }
    catch (e) {   // clipboard blocked: download a text file instead
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
      a.download = CLASS.id + "-flagged-questions.txt";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    setTimeout(() => { $("flagCopy").textContent = "Copy list"; }, 1500);
  });
  $("flagRestoreAll").addEventListener("click", () => { store.flagged = {}; save(); show(); });
  return p;
}

function renderFlagged() {
  pruneFlagged();   // only keep flags for questions that still exist
  const p = ensureFlagPanel();
  const items = Object.entries(store.flagged);
  p.hidden = items.length === 0;
  $("flagCount").textContent = items.length ? `(${items.length})` : "";
  const list = $("flagList");
  list.innerHTML = "";
  for (const [id, f] of items) {
    const row = document.createElement("div");
    row.className = "row";
    row.style.justifyContent = "space-between";
    row.style.flexWrap = "nowrap";
    const text = document.createElement("span");
    text.style.minWidth = "0";
    text.style.overflowWrap = "anywhere";
    text.innerHTML = `<span class="tag">${esc(f.topic)}</span> ${inlineCode(f.q)}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Restore";
    btn.addEventListener("click", () => unflag(id));
    row.append(text, btn);
    list.appendChild(row);
  }
}
