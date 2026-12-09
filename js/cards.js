// Turns QUESTIONS (the current class's file in classes/) into study cards: shuffles choices and gives
// each card a stable id from its text, so saved progress survives edits elsewhere.

const seen = {};
const Q = QUESTIONS.map(q => {
  if (isBlank(q)) {
    let id = hash(q.topic + "|" + q.q + "|" + (q.code || ""));
    while (seen[id]) id += "x";
    seen[id] = true;
    return { ...q, id, blanks: blankAnswers(q), options: [], correct: [], multi: false, rnd: Math.random() };
  }

  // Original correct answer indexes (A=0, B=1, etc.)
  const correctIndexes = [...q.answer].map(c => LETTERS.indexOf(c));

  // Pair every answer with its original index
  const options = q.options.map((text, index) => ({
    text,
    originalIndex: index
  }));

  // Shuffle answers, except True/False questions, which keep their written order
  const isTF = q.options.length === 2 &&
    q.options.map(o => String(o).trim().toLowerCase()).sort().join("|") === "false|true";
  const shuffled = isTF ? options : shuffle(options);

  // Find the new positions of the correct answers
  const correct = shuffled
    .map((option, index) =>
      correctIndexes.includes(option.originalIndex) ? index : -1
    )
    .filter(index => index !== -1);

  let id = hash(q.topic + "|" + q.q + "|" + (q.code || ""));
  while (seen[id]) id += "x";
  seen[id] = true;

  return {
    ...q,
    options: shuffled.map(option => option.text),
    id,
    correct,
    multi: !!q.multi || correct.length > 1,
    rnd: Math.random()
  };
});
