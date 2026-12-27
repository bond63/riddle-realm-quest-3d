# How the game works

There is no server and nothing to install. The browser loads `index.html`, and that page loads the files below in order.

## The files
| File | Its job |
|---|---|
| `index.html` | The page: every screen, button and most of the styling |
| `audio.js` | Music and sound effects |
| `curriculum-bank.js` | The original 518 questions |
| `curriculum-bank-4-7.js` | 197 extra questions for Grades 4 and 7 |
| `curriculum-bank-3-5-6-8.js` | 259 extra questions for Grades 3, 5, 6 and 8 |
| `curriculum-bank-1-2.js` | 193 extra questions for Grades 1 and 2 |
| `curriculum-bank-9-12.js` | 359 extra questions for Grades 9 to 12 |
| `learning.js` | Adjusts difficulty for each child and brings back missed questions |
| `math-templates.js` | Math questions that invent new numbers |
| `curriculum-generators.js` | Chooses the next question and avoids repeats |
| `gemrun.js` | Gem Run and Trail Dash |
| `realm-goals.js` | The story, part names and simple shapes for each realm goal |
| `nature-kit.js` | Loads the pictures and 3D models, and makes the plants, ground, water, explorer and animals |
| `landmarks.js` | Builds the 20 trail landmarks and the summit tower |
| `goal-builds.js` | Builds the detailed 3D version of each realm goal and makes finished ones move |
| `wildlife.js` | Builds and moves the hawks, the eagle, the beaver and the butterflies |
| `world3d.js` | The 3D world: decides where everything goes and moves it |
| `assets/` | The photo textures and 3D models. Sources are in [art-credits.md](art-credits.md) |
| `vendor/` | Three small helper programs made by others, which open the 3D models |
| `quests.js` | Trail Quests and the Trail Journal |
| `game.js` | The main rules: turns, gems, saving, menus and two-device play |
| `teachers.html` | The review page for teachers. It is separate from the game, which does not link to it |
| `tools/check-questions.js` | Checks the questions for mistakes. The game does not load it |
| `tools/make-review-page.js` | Makes a page for reading and marking every question. Uses `review-page-template.html` |

**Not used by the game:** `cozy_acoustic_audio_engine.js`, `gem_run_side_game_engine.js`, `ontario_curriculum_router_generators.js`, `ontario_grades_1_12_curriculum_bank.js`, `organic_3d_wilderness_engine.js` and `riddle_realm_quest_3d_engine.js` are old copies of the files above. `the_riddle_realm_quest_3d.html` is an older page. They can be removed once the owner agrees.

## One turn
1. The player rolls two dice, sees where each one leads, and picks one. When every number leads to the same place, such as beside the summit, the explorer simply walks.
2. A question opens. It cannot be skipped, and Continue appears only after an answer.
3. A correct answer earns gems. The first wrong answer opens the clue and gives one more try for half the gems. A second wrong answer shows the right one and explains it. Wrong answers never move the explorer back.
4. Next comes one of these: a Gem Run ticket (every 3rd correct answer), a Trail Quest (every 4th question), or a Trail Dash (other correct answers).
5. The next turn begins. The summit opens once all 3 parts of the realm goal are found.

If a Gem Run ticket and a Trail Quest fall on the same question, the quest waits for the next question.

## Choosing a roll
- Both choices always lead to different places, and any extra steps are already counted.
- Plain stones say "Mystery Puzzle" instead of the subject, so children cannot avoid math or reading.
- In a computer simulation, always picking the higher number gave about 5 questions per realm, random picks about 7, and always the lower about 10.

## Realm goals
- Each realm has one thing to fix. Right answers find its 3 parts. The first can be found anywhere, the second from tile 9 and the third from tile 17 (`PART_FROM` in `game.js`). A wrong answer never takes a part away.
- The build stands beside the last stone before the summit. Parts not found yet show as faint blue shapes.
- Games saved before parts were spread out keep the parts they had.
- In a game with several players, each player finds their own parts. The 3D build shows the parts of the player whose turn it is.
- There are 11 goals for 11 kinds of realm. After that, realms and goals repeat.
- To change a story, edit `realm-goals.js`. Keep the goals in the same order as the realms in `game.js`.
- To change how a goal looks, edit `goal-builds.js`. Its `thing` name and three parts must match `realm-goals.js`. If they do not match, the simple shapes appear.

## How the world is drawn
- The game starts with simple shapes, then swaps in the detailed world once its files arrive. If they never arrive, the simple shapes stay.
- There are 7 levels of detail: High, Balanced, Medium, Low, Light, Very light and Simple shapes. They are in the `LEVELS` table in `nature-kit.js`.
- **Auto** measures the speed every 2.5 seconds and moves one level at a time. The first seconds after a realm is built do not count, and neither does time in the pause menu.
  - Down: three readings in a row under 22 pictures a second. Light becomes Very light only after about 15 seconds under 12.
  - Up: about 10 seconds above 40. If that turns out too fast for the device, the next try waits longer.
  - Simple shapes appear only after about 15 more seconds under 8 at Very light.
- Computers start at High. Phones, tablets and devices with little memory start at Balanced. Touch devices that report 8 GB of memory start at High. After the first visit, Auto remembers whether the device managed High and starts at High or Balanced to match.
- When a realm was built at Balanced, moving up to High adds the extra plants from the next realm on.
- The pause menu shows the level and speed. It can also hold the game at High, Balanced or Light. Auto then stays off until it is chosen again.
- Each realm's ground, trees and colours are in the `LOOKS` table in `nature-kit.js`.
- The detailed world needs a web address. Opening `index.html` straight from a folder shows the simple shapes.

## Trail Quests
- Every quest earns 10 gems. Quests do **not** find parts for the summit, because the game cannot mark open answers.
- Written and spoken answers use a checklist and an example, so children check their own work.
- The game suggests typing when it finds a mouse or trackpad, and speaking otherwise or for Grades 1–2. The player can always switch, and the game remembers their choice.

## Adaptive difficulty
- Each child has a level for each subject. A right answer adds 1 point and a wrong one takes away 3. At +5 the questions move up a grade, and at -5 they move down.
- The most it can move is two grades either way. A right answer that used the Spyglass does not add points. Only the first try counts.
- In a computer simulation, an average child stayed near 75% correct. This has not been measured with real children.
- The game never tells a child that a question comes from a lower grade.
- There is no parent lock. A lock kept in the browser is easy for children to get around. The grade and question source are chosen before a trip and stay fixed until a new one starts.

## Stickers
- A question earns a Field Guide sticker only when its own words match the sticker (`STICKER_WORDS` in `game.js`). Math questions never match.
- Few questions match, so every 4th right answer without a sticker finds one "beside the trail". Some landmarks, runs and hidden caches also give stickers.

## Game modes
- **VS Friends** and **Class** follow the same rules. The first player at the summit takes everyone to the next realm.
- **Team Co-op** shares gems and gives each player a helper job.
- Children are matched by name in the same browser. Changing the grade resets the levels.

## Second chances
A missed written question returns after 1 day, then 3, then 7. Another miss starts it over. At most one question in three is a second chance.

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
