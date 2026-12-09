// Chooses which class to study. Order of preference:
//   1. ?class=<id> in the page address (handy for bookmarks)
//   2. the class you had open last time
//   3. the first class listed in index.html
// Switching classes reloads the page, so every other file only ever sees one class.

const CLASS_KEY = "flashcards-current-class";

function readLastClass() {
  try { return localStorage.getItem(CLASS_KEY); } catch (e) { return null; }
}

const CLASS = (() => {
  if (!CLASSES.length) {
    document.body.innerHTML = '<p style="padding:16px">No classes loaded. Check the class script tags in index.html.</p>';
    throw new Error("No classes loaded");
  }
  const fromUrl = new URLSearchParams(location.search).get("class");
  const want = fromUrl || readLastClass();
  return CLASSES.find(c => c.id === want) || CLASSES[0];
})();

try { localStorage.setItem(CLASS_KEY, CLASS.id); } catch (e) {}

// The rest of the app reads QUESTIONS, exactly as before.
const QUESTIONS = CLASS.questions;

function switchClass(id) {
  try { localStorage.setItem(CLASS_KEY, id); } catch (e) {}
  const url = new URL(location.href);
  url.searchParams.set("class", id);
  location.href = url.toString();
}

function bindClassPicker() {
  document.title = CLASS.name + " Flashcards";
  $("title").textContent = CLASS.name + " Flashcards";

  const sel = $("classSelect");
  sel.innerHTML = "";
  CLASSES.forEach(c => {
    const o = document.createElement("option");
    o.value = c.id;
    o.textContent = c.name;
    sel.appendChild(o);
  });
  sel.value = CLASS.id;
  $("classRow").hidden = CLASSES.length < 2;   // no picker when there is only one class
  sel.addEventListener("change", () => switchClass(sel.value));
}
