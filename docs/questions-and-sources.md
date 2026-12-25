# Questions and sources

## How many
The question files hold 715 written questions. Run `node tools/check-questions.js` for the current count by grade and subject. The game also has riddles, word scrambles, nature and map questions, and math that makes new numbers each time.

## Where they come from
The questions are original. Each has a code for the learning goal it practises.

| Subject | Source |
|---|---|
| Language, math, science, social studies, history, geography | [Ontario Curriculum and Resources](https://www.dcp.edu.gov.on.ca/en/curriculum) |
| Religious Education, Grades 1–8 | [Institute for Catholic Education, 2012](https://iceont.ca/wp-content/uploads/2015/08/Elementary-Religious-Ed-2012.pdf) |

## What has been checked
**Grades 4 and 7, December 2026:** the codes were compared with the official lists. 268 of 522 learning goals have at least one question. Family Life was not included. Some goals ask children to speak, write, build or investigate, so multiple choice cannot cover everything. Trail Quests give practice in those skills, but they are not matched to codes and are not in this count.

**Not checked yet**
- The codes for all other grades, and for Family Life.
- Grade 8 History, which Ontario [revised in February 2026](https://www.dcp.edu.gov.on.ca/en/curriculum/elementary-sshg/revision-history).
- **No teacher has reviewed the 197 added Grade 4 and 7 questions.** AI wrote them, and they were checked by computer for structure. Many of the math answers were also recalculated.

## Adding a question
Add a row to the `G4` or `G7` list in `curriculum-bank-4-7.js`:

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
