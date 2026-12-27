/* Makes one page that shows every written question, so a person can check them.
   Run from the main folder:  node tools/make-review-page.js review.html
   Notes typed on the page stay in that browser until they are copied out. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const page = { localStorage: { getItem: function () { return null; }, setItem: function () {} } };
page.window = page;
vm.createContext(page);
["curriculum-bank.js", "curriculum-bank-4-7.js", "curriculum-bank-3-5-6-8.js", "curriculum-bank-1-2.js", "curriculum-bank-9-12.js", "math-templates.js", "curriculum-generators.js"].forEach(function (f) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), page);
});
const names = { lang: "Language", math: "Math", sci: "Science", ss: "Social Studies", hist: "History", geo: "Geography", re: "Religious Education", fle: "Family Life", civ: "Civics" };
const extras = { riddle: "Riddles", scramble: "Word Scrambles", weather: "Nature", history: "Maps and Canada" };
const pack = function (q, grade, subject) {
    return [q.id, grade, subject, q.curriculum || "", q.passage || "", q.q, q.answer, q.options.filter(function (o) { return o !== q.answer; }), q.clue || "", q.fact || "", /^x/.test(q.id) ? 1 : 0];
};
const all = page.ALL_CURRICULUM.map(function (q) { return pack(q, q.grade, names[q.subject] || q.subject); })
    .concat(page.getOtherWrittenQuestions().map(function (q) { return pack(q, 0, extras[q.kind]); }));
const html = fs.readFileSync(path.join(__dirname, "review-page-template.html"), "utf8")
    .replace("/*QUESTIONS*/[]", function () { return JSON.stringify(all).replace(/</g, "\\u003c"); });
const out = process.argv[2] || "review.html";
fs.writeFileSync(out, html);
console.log(all.length + " questions written to " + out);
