// Drawing the current card (multiple choice or fill in the blank).

function show() {
  const now = Date.now();
  rollover(now);
  renderFlagged();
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

const FLAG_BTN = `<button type="button" id="flagBtn" title="Flag this question for deletion (X)"
  style="padding:2px 9px;font-size:.78rem">⚑ Flag for deletion</button>`;

function renderCard(q, c, kind) {
  const label = kind === "new" ? "New"
    : kind === "learn" ? (c.t === "relearn" ? "Relearning" : "Learning")
    : "Review · interval " + fmtDays(c.ivl);

  if (isBlank(q)) return renderBlankCard(q, label);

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
      ${FLAG_BTN}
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
  card.querySelector("#flagBtn").addEventListener("click", flagCurrent);

  const stage = $("stage");
  stage.innerHTML = "";
  stage.appendChild(card);
}

function renderBlankCard(q, label) {
  const width = list => Math.min(30, Math.max(8, ...list.map(s => String(s).length + 2)));
  let k = 0;
  const input = () => {
    const i = k++;
    return `<input type="text" class="blank" data-b="${i}" autocomplete="off" autocapitalize="off"
      spellcheck="false" aria-label="Blank ${i + 1}" style="width:${width(q.blanks[i] || ["x"])}ch">`;
  };
  let text = inlineCode(q.q);
  const hasBlank = BLANK_RE.test(q.q);
  BLANK_RE.lastIndex = 0;
  text = hasBlank ? text.replace(BLANK_RE, input) : text;

  const card = document.createElement("section");
  card.className = "q";
  card.id = "card";
  card.innerHTML = `
    <div class="meta">
      <span class="tag">${esc(q.topic)}</span>
      <span class="status">${esc(label)}</span>
      <span class="mode">Fill in the blank</span>
      ${FLAG_BTN}
    </div>
    <p class="qt">${text}</p>
    ${q.code ? `<pre class="code">${esc(q.code)}</pre>` : ""}
    ${hasBlank ? "" : `<div class="blankrow">${input()}</div>`}
    <div class="act" id="act">
      <button class="primary" type="button" id="showBtn">Check</button>
      <span class="hint">Type your answer. Enter = check.</span>
    </div>`;
  card.querySelector("#showBtn").addEventListener("click", reveal);
  card.querySelector("#flagBtn").addEventListener("click", flagCurrent);

  const stage = $("stage");
  stage.innerHTML = "";
  stage.appendChild(card);
  // focus after the current key event finishes, so the rating key doesn't land in the box
  if (matchMedia("(pointer: fine)").matches)
    setTimeout(() => { const i = card.querySelector("input.blank"); if (i && !i.disabled) i.focus({ preventScroll: true }); }, 0);
}