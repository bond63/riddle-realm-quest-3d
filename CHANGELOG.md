# Changelog

Newest first. Put work that is not on the live site yet under a heading called "Unreleased".

## 2026-12-27 (fairer picture detail)

### Added
- **Picture Detail** in the pause menu: Auto, High, Balanced or Light. It shows the level and speed this device is getting.
- A "Very light" level that keeps the real ground and trees but drops the small plants and shadows.

### Changed
- On Auto, the detail moves one level at a time, only after several slow readings in a row, and climbs back when the device speeds up. One short hiccup changes nothing.
- The simple shapes appear only when a device cannot run even the Very light level.
- Fast tablets and phones can now reach full detail.

## 2026-12-27 (second tries and fairer rewards)

### Changed
- **A second try:** the first wrong answer opens the clue and gives one more try for half the gems. Wrong answers no longer move the explorer back.
- The three parts of a realm goal are spread along the trail (any tile, from tile 9, from tile 17) instead of coming from the first three right answers.
- The first two stones now ask questions. They only gave gems before.
- Rewards for questions, landmarks, quests, caches and the daily riddle are about a third smaller. Prices are unchanged.
- A question earns a sticker only when it is about the same thing. Otherwise, every 4th right answer finds one beside the trail.
- The grade and question source stay fixed during a trip.
- Each game mode has a short description.

### Added
- "Save and Exit to Title" in the pause menu.

### Removed
- **Parent Settings**, with its PIN, topic picker, challenge setting and history reset. Children could reset the PIN and use the topics to avoid questions. The Trail Journal moved to the pause menu.
- The Race mode button. Race played exactly like VS Friends.

### Fixed
- The Join Room box no longer starts with a room code in it.

## 2026-12-27 (birds and beaver)

### Changed
- The hawks and the eagle are rebuilt feather by feather (`wildlife.js`), with hooked beaks and talons. Hawks now glide with a few wing beats, and the eagle turns its head to look around.
- The beaver is rebuilt with fur, a scaly tail and orange teeth. It sits up and gnaws a stick.
- Butterflies have patterned wings.

## 2026-12-27 (detailed realm goals)

### Changed
- All 11 realm goal objects are rebuilt in detail (`goal-builds.js`), such as a plank footbridge with ropes and a windmill with cloth sails. Parts not found yet show as a blue copy of the real part.
- Pools of water beside the trail are deeper in colour.

### Added
- Finished goals come to life: the windmill and water wheel turn, the harbour light shines and butterflies visit the garden.

## 2026-12-27 (natural-looking world)

### Added
- **A more natural-looking world:** photo textures for ground, rock, bark, wood, sand and snow, real sky photos, leafy trees, grass, flowers and reflecting water in all 11 realms.
- A modelled explorer, deer, stag and fox that move, in place of ones built from simple shapes.
- All 20 trail landmarks and the summit tower are rebuilt (`landmarks.js`). Realm goals have new roofs and pools.
- `nature-kit.js` loads the new pictures and models from `assets/`. `docs/art-credits.md` says where each came from.

### Changed
- Slow devices ease off by themselves: a softer picture, then fewer plants, then no shadows. A device that still cannot keep up goes back to the simple look.
- The first visit downloads about 4 MB more. If those files do not arrive, the simple look stays.

## 2026-12-27 (realm goals)

### Added
- **Realm goals** (`realm-goals.js`): every realm now has something to fix, such as a footbridge or a windmill. Each right answer finds one part, and the 3D build grows. Three parts finish it, earn 15 gems and open the summit. There are 11 goals.
- A goal card at the start of each realm, which can be read aloud. The parts button at the top opens it again.
- The summit screen shows the finished build and how the story ended.

### Changed
- "Summit Solves" is now a parts counter. The summit still needs 3 right answers.

### Fixed
- In a two-device game, the second device built a different trail from realm 2 onward. Both now show the same one.

## 2026-12-27 (choose your roll)

### Added
- **Choose your roll:** each turn rolls two dice. The child sees where each one leads and picks one. Plain stones say "Mystery Puzzle", so a child cannot use the choice to avoid a subject.
- **New question screen:** a picture of the real 3D spot, an owl that reacts to answers, coloured answer letters and a lighter reading panel.
- **Trail Menu** on phones for Base Camp, Outfitter, Progress, Center view and settings.

### Changed
- Phones show four buttons along the top instead of eight or more, and the full realm name.
- Read aloud, clue, spyglass and 2x gems now sit in one row. The spyglass appears only when the child has one.
- The Cheer button appears only when there are two or more players.

## 2026-12-27 (fourth update)

### Added
- 359 new questions for Grades 9 to 12 (`curriculum-bank-9-12.js`). These grades now have about 130 questions each instead of about 40.

### Fixed
- Two Grade 10 Civics questions had the wrong curriculum code.
- Grade 10 History and Civics labels now name the current editions (2026 and 2022).

## 2026-12-27 (third update)

### Added
- 193 new questions for Grades 1 and 2 (`curriculum-bank-1-2.js`), so younger players see repeats much later.

### Changed
- The teacher page now says why a review could not be sent.

## 2026-12-27 (second update)

### Added
- **Teacher review page** (`teachers.html`). Teachers mark each question and send their notes, which are collected in Netlify. It includes Trail Quests and one example of each changing-number math question.

## 2026-12-27

### Added
- **Adaptive difficulty.** Questions get harder or easier in each subject, depending on how the child is doing. Parents can see the levels and turn it off.
- **Second chances.** Missed questions return after 1 day, then 3, then 7.
- 259 new questions for Grades 3, 5, 6 and 8.
- A review page for checking every written question (`tools/make-review-page.js`).

### Changed
- The "Tier" label is gone, because it did nothing. The badge now shows only the grade.
- "Reset History" also clears learning levels and missed questions.

### Fixed
- Word scrambles now match the grade. Younger children could get words such as SUBTERRANEAN. 24 short words were added for Grades 1 to 4.
- Riddles now start at Grade 3, and nature and map questions at Grade 4, because their wording was too hard for younger children.
- Corrected 25 questions after an outside review: unclear wording, wrong answers that could be right, and units.
- Replaced five questions that nearly repeated others.
- Nine older questions had the wrong curriculum code. Social studies, geography and history labels now name the current documents.

## 2026-12-26

### Added
- **Trail Quests** after every 4th question. The player chooses a hands-on quest (Bridge Builder or Mystery Bag) or a prompt to type, say or do on paper.
- **Trail Journal**, so parents can read typed quest answers. It is in the parent panel.
- 197 new questions for Grades 4 and 7.
- A choice of where questions come from, on the home screen and in setup.
- A grade picker on the home screen.
- 25 math question types that make new numbers each time.
- **Trail Dash**, a short run after a correct answer.
- Documentation and a question checker (`tools/check-questions.js`).

### Changed
- Wrong answers now show the explanation too.
- When questions run out, only the oldest half can return, so repeats are farther apart.
- Gem Run has varied obstacles, a chain score, a best score and a different look in each realm.
- The camera follows the trail, and the 3D colours are richer.

### Fixed
- "Start Exploring!" always used Grade 4 questions, whatever the player's grade.
