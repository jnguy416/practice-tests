// Fill-in-the-blank: reading accepted answers and checking what was typed.

const BLANK_RE = /_{3,}/g;
const isBlank = q => q.type === "blank";

// answer: "x" | ["x","y"] (one blank) | [["x","y"],["z"]] (several blanks)
function blankAnswers(q) {
  const n = Math.max(1, (q.q.match(BLANK_RE) || []).length);
  const a = q.answer;
  if (n === 1) return [Array.isArray(a) ? a.flat() : [a]];
  return a.map(x => Array.isArray(x) ? x : [x]);
}

const norm = s => String(s).toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/^\s*(a|an|the)\s+/, "")
  .replace(/[^a-z0-9]+/g, "");

function editDist(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? d[i - 2][j - 2] + 1 : Infinity);
  return d[a.length][b.length];
}

// "exact", "close" (small typo) or false
function matchBlank(typed, accepted) {
  const t = norm(typed);
  if (!t) return false;
  let close = false;
  for (const acc of accepted) {
    const a = norm(acc);
    if (t === a) return "exact";
    if (/\d/.test(a)) continue;               // numbers must match exactly
    const tol = a.length >= 10 ? 2 : a.length >= 5 ? 1 : 0;
    if (tol && editDist(t, a) <= tol) close = true;
  }
  return close ? "close" : false;
}
