// ============================================================
// TEMPLATE FOR A NEW CLASS
//  1. Copy this file and rename it, e.g. classes/cmsc420.js
//  2. Change the id and name below.
//       id   : short, unique, no spaces (e.g. "cmsc420"). Saved progress is
//              stored under this id, so don't change it once you start studying.
//       name : what you see in the class menu and title (e.g. "CMSC420").
//  3. In index.html, add a line next to the other class files:
//       <script src="classes/cmsc420.js"></script>
//  4. Replace the sample questions with your own.
//
// Question fields (same as in cmsc416.js):
//   topic   : group name (new names automatically get a filter chip)
//   q       : the question text
//   code    : (optional) code shown in a box under the question
//   options : the answer choices, in order (they become A, B, C, ...)
//   answer  : letters of the correct option(s), e.g. "B" or "ACD"
//   multi   : (optional) true forces "select all that apply"
//   why     : explanation shown after you check your answer
// Fill in the blank: add  type: "blank",  put ___ in q, and give answer as
//   a string, or a list of accepted spellings: ["heap", "a heap"]
// Use `backticks` in text for inline code. Mind the commas.
// ============================================================

addClass("newclass", "New Class", [

  {
    topic: "Week 1",
    q: "Sample multiple choice question?",
    options: [
      "Right answer",
      "Wrong answer",
      "Another wrong answer",
    ],
    answer: "A",
    why: "Explain why the answer is right.",
  },
  {
    topic: "Week 1",
    type: "blank",
    q: "Sample fill in the ___ question.",
    answer: ["blank"],
    why: "Explain the answer.",
  },

]);
