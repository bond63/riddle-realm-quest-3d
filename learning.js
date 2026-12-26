/* ============================================================================
   THE RIDDLE REALM QUEST 3D — LEARNING HELPER
   1. Adaptive difficulty: each child has a level for each subject. A right
      answer scores +1 and a wrong one scores -3. At +5 the level goes up one
      grade, and at -5 it goes down one. This settles near 3 right out of 4.
   2. Second chances: a missed question comes back after 1 day, then 3, then 7.
      Three right answers in a row and it is finished.
   Everything stays in this browser. Nothing is sent anywhere.
   ============================================================================ */
(function () {
    "use strict";
    const STORE_KEY = "riddle_realm_learning_v1";
    const DAY = 24 * 60 * 60 * 1000;
    const WAIT_DAYS = [1, 3, 7];
    const MAX_SHIFT = 2, RIGHT = 1, WRONG = -3, MOVE_AT = 5, MAX_MISSED = 60;
    const KINDS = { story: "Reading", math: "Math", weather: "Science", history: "Social Studies", faith: "Faith" };
    let store = null;
    let sinceReview = 2;

    function load() {
        if (store) return store;
        try { store = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) {}
        if (!store || typeof store !== "object" || !store.kids) store = { kids: {} };
        return store;
    }

    function save() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
    }

    function baseGrade(player) {
        return window.getEffectiveGrade ? window.getEffectiveGrade(player) : (player.grade || 4);
    }

    // Children are matched by name, so progress carries over to the next expedition.
    function record(player) {
        const kids = load().kids;
        const name = "n:" + String((player && player.name) || "").trim().toLowerCase();
        const grade = baseGrade(player || {});
        const kid = kids[name] = kids[name] || { grade: grade, levels: {}, missed: {} };
        if (kid.grade !== grade) {
            kid.grade = grade;
            kid.levels = {};
        }
        return kid;
    }

    function shiftFor(player, kind) {
        if (!player || player.adaptiveOff || !KINDS[kind]) return 0;
        const level = record(player).levels[kind];
        return level ? level.shift : 0;
    }

    // Call once for every answered question. Returns "up" when the child has moved up.
    function noteAnswer(player, q, isCorrect, usedHint) {
        if (!player || !q || !KINDS[q.kind]) return null;
        const kid = record(player);
        let moved = null;

        if (!player.adaptiveOff && !q.isReview) {
            const level = kid.levels[q.kind] = kid.levels[q.kind] || { shift: 0, score: 0 };
            // A right answer with the Spyglass is good, but does not prove it was easy.
            if (!isCorrect) level.score += WRONG;
            else if (!usedHint) level.score += RIGHT;
            if (level.score >= MOVE_AT) {
                level.score = 0;
                if (level.shift < MAX_SHIFT && kid.grade + level.shift < 12) { level.shift++; moved = "up"; }
            } else if (level.score <= -MOVE_AT) {
                level.score = 0;
                if (level.shift > -MAX_SHIFT && kid.grade + level.shift > 1) level.shift--;
            }
        }

        if (q.isPilot && q.id) {
            const old = kid.missed[q.id];
            if (!isCorrect) {
                kid.missed[q.id] = { step: 0, due: Date.now() + WAIT_DAYS[0] * DAY };
                const ids = Object.keys(kid.missed);
                if (ids.length > MAX_MISSED) delete kid.missed[ids[0]];
            } else if (old && Date.now() >= old.due) {
                old.step++;
                if (old.step >= WAIT_DAYS.length) delete kid.missed[q.id];
                else old.due = Date.now() + WAIT_DAYS[old.step] * DAY;
            }
        }
        save();
        return moved;
    }

    // At most one question in three is a second chance, so new ones still lead.
    function takeDueQuestion(player, kind, isAllowed) {
        sinceReview++;
        if (!player || sinceReview < 3) return null;
        const missed = record(player).missed, now = Date.now();
        const q = (window.ALL_CURRICULUM || []).find(function (item) {
            return missed[item.id] && missed[item.id].due <= now && (!kind || item.kind === kind) && isAllowed(item);
        });
        if (!q) return null;
        sinceReview = 0;
        return q;
    }

    function summary(player) {
        const kid = record(player);
        return {
            levels: Object.keys(KINDS).filter(function (k) { return kid.levels[k]; }).map(function (k) {
                return { name: KINDS[k], grade: Math.max(1, Math.min(12, kid.grade + kid.levels[k].shift)), shift: kid.levels[k].shift };
            }),
            waiting: Object.keys(kid.missed).length
        };
    }

    function clearAll() {
        store = { kids: {} };
        try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    }

    window.RiddleLearning = {
        shiftFor: shiftFor, noteAnswer: noteAnswer, takeDueQuestion: takeDueQuestion, summary: summary, clearAll: clearAll
    };
})();
