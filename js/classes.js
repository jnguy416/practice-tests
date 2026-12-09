// Classes. Each file in classes/ calls addClass(id, name, questions).
// This file must load BEFORE the class files; pick-class.js loads AFTER them.

const CLASSES = [];

function addClass(id, name, questions) {
  if (CLASSES.some(c => c.id === id)) {
    console.error(`Two classes use the id "${id}". Give each class its own id.`);
    return;
  }
  const s = document.currentScript;
  CLASSES.push({ id, name, questions, file: s ? s.getAttribute("src") : "" });
}
