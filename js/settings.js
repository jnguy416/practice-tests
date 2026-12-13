// Options panel (cards per day, backup, reset) and color themes.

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

  // button next to "Show/Hide Topics": turn fill-in-the-blank cards on or off
  const bBtn = document.createElement("button");
  bBtn.type = "button";
  bBtn.id = "blankToggle";
  bBtn.className = $("toggleChips").className;
  const paintBlank = () => {
    const on = store.settings.blanks !== false;
    bBtn.textContent = on ? "Fill-in-the-blank: On" : "Fill-in-the-blank: Off";
    bBtn.setAttribute("aria-pressed", String(on));
    bBtn.title = on ? "Click to hide fill-in-the-blank cards" : "Click to show fill-in-the-blank cards";
  };
  bBtn.addEventListener("click", () => {
    store.settings.blanks = store.settings.blanks === false;   // flip
    ui.pending = null;
    paintBlank(); save(); show();
  });
  $("toggleChips").insertAdjacentElement("afterend", bBtn);
  paintBlank();

  $("exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ ...store, cls: CLASS.id })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = CLASS.id + "-progress.json";
    a.style.display = "none";
    document.body.appendChild(a);          // some browsers ignore click() on a detached link
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(a.href); }, 4000);
  });

  $("importBtn").addEventListener("click", () => $("importFile").click());
  $("importFile").removeAttribute("accept");   // on some phones, accept= greys out .json files
  $("importFile").addEventListener("change", async e => {
    const input = e.target;
    const f = input.files[0];
    if (!f) return;

    // Read the file BEFORE clearing the input (clearing first can break the read on some browsers).
    let text;
    try { text = await f.text(); }
    catch (err) { input.value = ""; return alert("Could not read that file. Export again and choose the new file."); }
    input.value = "";                      // lets you pick the same file twice in a row

    let o;
    try { o = JSON.parse(text); }
    catch (err) { return alert("That file is not valid JSON, so it can't be a progress export."); }
    if (!o || typeof o !== "object" || !o.cards || typeof o.cards !== "object" || Array.isArray(o.cards))
      return alert("That file does not look like a progress export (no saved cards found).");

    if (o.cls && o.cls !== CLASS.id) {
      const other = (CLASSES.find(c => c.id === o.cls) || { name: o.cls }).name;
      if (!confirm(`This backup is for ${other}, but you have ${CLASS.name} open. Import it into ${CLASS.name} anyway?`)) return;
    }

    // Cards are matched by question text. Tell the user how many actually match.
    const ids = new Set(Q.map(q => q.id));
    const total = Object.keys(o.cards).length;
    const matched = Object.keys(o.cards).filter(id => ids.has(id)).length;
    if (total && !matched)
      return alert(`None of the ${total} cards in this file match the questions in ${CLASS.name}. ` +
        `It is probably from a different class, or the question text changed since the export. Nothing was imported.`);

    const have = Object.keys(store.cards).length;
    if (have && !confirm(`Replace your current progress (${have} cards) with this backup (${total} cards)? ` +
        `Importing replaces what you have now; it does not merge.`)) return;

    store = {
      cards: o.cards,
      daily: { ...blank().daily, ...(o.daily || {}) },
      settings: { ...blank().settings, ...(o.settings || {}) },
      flagged: o.flagged || {},
    };
    save();
    nInput.value = store.settings.newPerDay;
    rInput.checked = store.settings.randomNew;
    ui.undo = null; ui.pending = null;
    try { show(); } catch (err) { console.error(err); }

    const stale = total - matched;
    alert(
      (persistOK ? `Imported ${matched} cards.` : `Imported ${matched} cards, but this browser is blocking storage, so they will be lost when you close the page.`) +
      (stale ? ` (${stale} in the file no longer match any question.)` : ""));
  });
  $("resetBtn").addEventListener("click", () => {
    if (!confirm(`Erase all saved progress for every ${CLASS.name} card? Other classes are not affected. This cannot be undone.`)) return;
    const keep = store.settings, keepFlags = store.flagged;   // reset progress, not settings or flags
    store = blank();
    store.settings = keep;
    store.flagged = keepFlags;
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