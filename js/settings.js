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
      if (o.cls && o.cls !== CLASS.id) {
        const other = (CLASSES.find(c => c.id === o.cls) || { name: o.cls }).name;
        if (!confirm(`This backup is for ${other}, but you have ${CLASS.name} open. Import it into ${CLASS.name} anyway?`)) return;
      }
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
      show();
    } catch (err) {
      alert("That file does not look like a progress export.");
    }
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
