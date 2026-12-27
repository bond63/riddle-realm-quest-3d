# Questions and sources

## How many
The question files hold 1,167 written questions. Run `node tools/check-questions.js` for the current count by grade and subject. The game also has riddles, word scrambles, nature and map questions, and math that makes new numbers each time.

## Where they come from
The questions are original. Each has a code for the learning goal it practises.

| Subject | Source |
|---|---|
| Language, math, science, social studies, history, geography | [Ontario Curriculum and Resources](https://www.dcp.edu.gov.on.ca/en/curriculum) |
| Religious Education, Grades 1–8 | [Institute for Catholic Education, 2012](https://iceont.ca/wp-content/uploads/2015/08/Elementary-Religious-Ed-2012.pdf) |

## What has been checked
**Grades 4 and 7, December 2026:** the codes were compared with the official lists. 268 of 522 learning goals have at least one question. Family Life was not included. Some goals ask children to speak, write, build or investigate, so multiple choice cannot cover everything. Trail Quests give practice in those skills, but they are not matched to codes and are not in this count.

**Grades 3, 5, 6 and 8, December 2026:** every code was compared with the official lists, including the current Grade 8 History. 360 of 758 learning goals have at least one question.

**Grades 1 and 2, December 2026:** every code was compared with the official lists, except Family Life. The questions touch 189 of the 334 goals.

**Not checked yet**
- The codes for Grades 9 to 12, and for Family Life.
- **No teacher has reviewed the 649 added questions for Grades 1 to 8.** AI wrote them, and they were checked by computer for structure. Many of the math answers were also recalculated.

## Which grades see the extras
Word scrambles are sorted by grade, from four-letter words in Grade 1 to long science words from Grade 6. Riddles start at Grade 3. Nature and map questions are for Grades 4 to 8.

## Teacher reviews
Teachers open `/teachers.html` on the live site, mark questions and press Send. No account is needed. To send a teacher straight to one grade, add it to the address, for example `/teachers.html#grade-4`.

- **Turn it on once:** in Netlify, open **Forms** and enable form detection, then publish the site again. Send a test review to check it.
- **Read the reviews:** in Netlify, open **Forms**, then **teacher-review**. Check the spam list too.
- The page reads the game's own question files, so it is always up to date. If a question changes, teachers see it as not checked.
- Anyone with the address can open the page and see the answers. The game does not link to it, and it asks search engines not to list it.

## Reviewing the questions offline
This makes one page with every written question, its answer, clue and explanation. Open it in a browser, mark each question OK or Problem, then copy the problem list:

```bash
node tools/make-review-page.js review.html
```

This does not include Trail Quests or the changing-number math questions.

## Adding a question
Add a row to the list for its grade in `curriculum-bank-1-2.js`, `curriculum-bank-4-7.js` or `curriculum-bank-3-5-6-8.js`:

```js
["math", "math", "M", "B1.8", "", "The story or facts.", "The question?",
 ["The correct answer", "Wrong", "Wrong", "Wrong"], "A clue.", "Why the answer is right."],
```

In order: type, subject, code letter, curriculum code, topic label, passage, question, answers, clue, explanation.

- **Put the correct answer first.** The game shuffles them.
- Add new rows at the **end** of a list. The game remembers questions by position, so inserting one in the middle mixes up which ones a child has seen.
- Keep passages to one or two sentences, and make wrong answers believable.
- Run the checker, then ask a person to read the question.

## Other languages
Planned for later, starting with French. Menus can be translated directly. Questions need a fluent reviewer, and language questions must be rewritten because grammar does not translate.
