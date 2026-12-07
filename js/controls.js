// Keyboard shortcuts and the Show/Hide Topics button.

document.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t.matches && t.matches("input[type=number], input[type=file], select, textarea")) return;
  const k = e.key;
  if (t.matches && t.matches("input[type=text]")) {      // typing in a blank
    if (k === "Enter") { e.preventDefault(); reveal(); }
    return;
  }
  if (k === "z" || k === "Z") { undo(); return; }
  const cur = ui.cur;
  if (!cur) return;
  if (k === "x" || k === "X") { flagCurrent(); return; }   // flag for deletion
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
    e.preventDefault(); rate(+k);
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
