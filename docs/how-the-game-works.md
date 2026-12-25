# How the game works

There is no server and nothing to install. The browser loads `index.html`, and that page loads the files below in order.

## The files
| File | Its job |
|---|---|
| `index.html` | The page: every screen, button and most of the styling |
| `audio.js` | Music and sound effects |
| `curriculum-bank.js` | The original 518 questions |
| `curriculum-bank-4-7.js` | 197 extra questions for Grades 4 and 7 |
| `math-templates.js` | Math questions that invent new numbers |
| `curriculum-generators.js` | Chooses the next question and avoids repeats |
| `gemrun.js` | Gem Run and Trail Dash |
| `world3d.js` | The 3D world |
| `quests.js` | Trail Quests and the Trail Journal |
| `game.js` | The main rules: turns, gems, saving, menus and two-device play |
| `tools/check-questions.js` | Checks the questions for mistakes. The game does not load it |

**Not used by the game:** `cozy_acoustic_audio_engine.js`, `gem_run_side_game_engine.js`, `ontario_curriculum_router_generators.js`, `ontario_grades_1_12_curriculum_bank.js`, `organic_3d_wilderness_engine.js` and `riddle_realm_quest_3d_engine.js` are old copies of the files above. `the_riddle_realm_quest_3d.html` is an older page. They can be removed once the owner agrees.

## One turn
1. The player rolls and lands on a tile.
2. A question opens. It cannot be skipped, and Continue appears only after an answer.
3. A correct answer earns gems. A wrong answer shows the right one and explains it.
4. Next comes one of these: a Gem Run ticket (every 3rd correct answer), a Trail Quest (every 4th question), or a Trail Dash (other correct answers).
5. The next turn begins. A summit needs at least 3 correct answers.

If a Gem Run ticket and a Trail Quest fall on the same question, the quest waits for the next question.

## Trail Quests
- Every quest earns 15 gems. Quests do **not** count toward the 3 correct answers for a summit, because the game cannot mark open answers.
- Written and spoken answers use a checklist and an example, so children check their own work.
- The game suggests typing when it finds a mouse or trackpad, and speaking otherwise or for Grades 1–2. The player can always switch, and the game remembers their choice.

## Design rules
- Nothing evil or magical. No hearts, no lost streak penalties, no ads and no sign-in.
- Reading comes first, and questions cannot be skipped.
- A wrong answer teaches; it never ends the game.
- Everything must work on a phone 360 pixels wide.

## Changing the game safely
1. Work on a branch (a separate copy), not on `main`.
2. Run the question checker. It needs Node.js:
   ```bash
   node tools/check-questions.js
   ```
3. Play the game on a phone and on a computer.
4. Update `CHANGELOG.md` and any page here that is no longer true.
5. Merge into `main`. The live site is set up to publish from there.
