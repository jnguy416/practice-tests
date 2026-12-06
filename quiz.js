// Quiz logic. To add questions, edit questions.js only.

const LETTERS = "ABCDEFGH";
const $ = id => document.getElementById(id);
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inlineCode = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

// Normalize each question: answer letters -> indices, work out single vs multi.
const Q = QUESTIONS.map(q => {
  const correct = [...q.answer].map(c => LETTERS.indexOf(c));
  return { ...q, correct, multi: !!q.multi || correct.length > 1 };
});

let deck = [];      // the questions in the current quiz
let state = [];     // one entry per deck question
let topic = "All";  // topic that the deck is drawn from

// ---------- rendering ----------
function questionCard(q, i) {  // i = position in the current deck
  const card = document.createElement("section");
  card.className = "q";
  card.id = "q" + i;
  card.dataset.topic = q.topic;

  const options = q.options.map((text, j) => `
    <label class="opt" data-j="${j}">
      <input type="${q.multi ? "checkbox" : "radio"}" name="q${i}" value="${j}">
      <span><b class="letter">${LETTERS[j]}.</b>${inlineCode(text)}</span>
      <span class="mark"></span>
    </label>`).join("");

  card.innerHTML = `
    <div class="meta">
      <span class="num">Q${i + 1}</span>
      <span class="tag">${esc(q.topic)}</span>
      <span class="mode">${q.multi ? "Select all that apply" : "Select one"}</span>
    </div>
    <p class="qt">${inlineCode(q.q)}</p>
    ${q.code ? `<pre class="code">${esc(q.code)}</pre>` : ""}
    <div class="opts">${options}</div>
    <div class="act">
      <button class="primary" type="button" disabled>Check</button>
      <span class="verdict"></span>
    </div>
    <div class="exp" hidden></div>`;

  const btn = card.querySelector("button");
  card.querySelectorAll("input").forEach(input => {
    input.addEventListener("change", () => {
      const s = state[i];
      if (s.checked) return;
      const j = +input.value;
      if (q.multi) input.checked ? s.sel.add(j) : s.sel.delete(j);
      else s.sel = new Set([j]);
      card.querySelectorAll("label.opt").forEach(l =>
        l.classList.toggle("sel", s.sel.has(+l.dataset.j)));
      btn.disabled = s.sel.size === 0;
    });
  });
  btn.addEventListener("click", () => check(i));
  return card;
}

function build() {
  const list = $("list");
  list.innerHTML = "";
  deck.forEach((q, i) => list.appendChild(questionCard(q, i)));
}

// ---------- choosing which questions to ask ----------
const pool = () => Q.filter(q => topic === "All" || q.topic === topic);

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function newQuiz() {
  const p = pool();
  const n = Math.max(1, Math.min(p.length, parseInt($("count").value, 10) || p.length));
  $("count").value = n;
  deck = ($("shuffle").checked ? shuffled(p) : p).slice(0, n);
  state = deck.map(() => ({ sel: new Set(), checked: false, ok: false }));
  build(); update();
  window.scrollTo({ top: 0 });
}

function syncPool() {
  const size = pool().length;
  $("poolSize").textContent = size;
  $("count").max = size;
  if (+$("count").value > size) $("count").value = size;
}

function buildChips() {
  const topics = ["All", ...new Set(Q.map(q => q.topic))];
  $("chips").innerHTML = "";
  topics.forEach(t => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.dataset.f = t;
    b.textContent = t;
    b.addEventListener("click", () => {
      topic = t;
      syncPool();
      $("count").value = pool().length;   // default to the whole topic
      applyFilter();
      newQuiz();
    });
    $("chips").appendChild(b);
  });
}

function applyFilter() {   // highlights the selected topic chip
  document.querySelectorAll(".chip").forEach(c =>
    c.setAttribute("aria-pressed", c.dataset.f === topic));
}

// ---------- checking & scoring ----------
function check(i) {
  const q = deck[i], s = state[i];
  if (s.checked || s.sel.size === 0) return;
  s.checked = true;

  const right = new Set(q.correct);
  s.ok = s.sel.size === right.size && [...s.sel].every(x => right.has(x));

  const card = $("q" + i);
  card.classList.add("done");
  card.querySelectorAll("input").forEach(x => x.disabled = true);
  card.querySelectorAll("label.opt").forEach(l => {
    const j = +l.dataset.j, mark = l.querySelector(".mark");
    l.classList.remove("sel");
    if (right.has(j) && s.sel.has(j))       { l.classList.add("right");  mark.textContent = "Correct"; }
    else if (s.sel.has(j))                  { l.classList.add("wrong");  mark.textContent = "Wrong"; }
    else if (right.has(j))                  { l.classList.add("missed"); mark.textContent = "Answer"; }
  });

  const verdict = card.querySelector(".verdict");
  verdict.textContent = s.ok ? "Correct" : "Not quite";
  verdict.className = "verdict " + (s.ok ? "ok" : "no");
  card.querySelector("button").hidden = true;

  const exp = card.querySelector(".exp");
  exp.textContent = q.why;
  exp.hidden = false;
  update();
}

function update() {
  const total = deck.length;
  const answered = state.filter(s => s.checked).length;
  const correct = state.filter(s => s.ok).length;
  $("sTot").textContent = total;
  $("sAns").textContent = answered;
  $("sOk").textContent = correct;
  $("sPct").textContent = answered ? Math.round(100 * correct / answered) + "%" : "0%";
  $("progBar").style.width = (100 * answered / total) + "%";

  const final = $("final");
  final.hidden = answered !== total;
  if (answered !== total) return;

  $("finalTitle").textContent = `Finished: ${correct} of ${total} correct`;
  const missed = {};
  deck.forEach((q, i) => { if (!state[i].ok) missed[q.topic] = (missed[q.topic] || 0) + 1; });
  const topics = Object.keys(missed).sort((a, b) => missed[b] - missed[a]);
  $("finalText").textContent = topics.length
    ? "Topics to review: " + topics.map(t => `${t} (${missed[t]} missed)`).join(", ")
    : "No misses. Nice.";
}

function reset() {   // same settings, fresh draw
  newQuiz();
}

// ---------- start ----------
$("intro").textContent =
  `Pick how many questions you want (up to ${Q.length}, or fewer if you choose a topic), then click New quiz. ` +
  `Some have one answer and some are select-all. ` +
  `A select-all question is correct only when you pick exactly the right set. ` +
  `Click Check to see the answer and a short reason.`;
$("resetBtn").addEventListener("click", reset);
$("retryBtn").addEventListener("click", reset);
$("startBtn").addEventListener("click", newQuiz);
$("count").addEventListener("keydown", e => { if (e.key === "Enter") newQuiz(); });
$("count").value = Q.length;   // default: the full set
buildChips(); syncPool(); applyFilter(); newQuiz();
