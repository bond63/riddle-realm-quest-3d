/* Checks every written question for mistakes and shows how many there are.
   Run from the main folder:  node tools/check-questions.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const page = {};
page.window = page;
vm.createContext(page);
["curriculum-bank.js", "curriculum-bank-4-7.js", "curriculum-bank-3-5-6-8.js", "curriculum-bank-1-2.js", "curriculum-bank-9-12.js"].forEach(function (f) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), page);
});
const bank = page.ALL_CURRICULUM, problems = [], ids = new Set(), text = new Set(), count = {};
bank.forEach(function (q) {
    const bad = function (why) { problems.push(q.id + ": " + why); };
    const key = q.passage + "|" + q.q;
    if (ids.has(q.id)) bad("this id is used twice");
    if (text.has(key)) bad("same passage and question as another");
    if (q.options.length !== 4) bad("does not have 4 answers");
    if (new Set(q.options).size !== q.options.length) bad("two answers are the same");
    if (!q.q || !q.clue || !q.fact) bad("missing its question, clue or explanation");
    if (!q.curriculum || q.curriculum[0] === "@") bad("curriculum code not recognized");
    if (!(q.grade >= 1 && q.grade <= 12)) bad("grade is not 1 to 12");
    ids.add(q.id);
    text.add(key);
    const row = count["Grade " + q.grade] = count["Grade " + q.grade] || { total: 0 };
    row.total++;
    row[q.subject] = (row[q.subject] || 0) + 1;
});
console.table(count);
console.log(bank.length + " questions, " + problems.length + " problems");
problems.forEach(function (p) { console.log("  " + p); });
process.exit(problems.length ? 1 : 0);
