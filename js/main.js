// Startup. Loaded last, after every other file.

bindClassPicker();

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
