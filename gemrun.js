// The Riddle Realm Quest 3D — gemrun.js
/* ============================================================================
   THE RIDDLE REALM QUEST 3D — "GEM RUN" v1 SIDE-GAME ENGINE (Fix 4)
   File: gemrun.js
   - Earned reward side-game (1 bankable Trail Run ticket every 3 correct answers).
   - 35-second Valley Meadow 2D Canvas side-scroller that fits phone & desktop
     screens cleanly with zero scrolling.
   - Auto-run + Tap/Space to Jump + Hold in mid-air to Glide (Rayman-style scarf
     breeze), bouncy forest mushrooms, gentle slow-down mud puddles (zero damage,
     zero enemies, nothing evil), gems, 3 golden stars, and a Camp Finish Flag.
   - Pauses Three.js rendering during the run for smooth 60 FPS mobile play.
   ============================================================================ */

(function initGemRunEngine() {
    "use strict";

    const COURSE_DURATION_SEC = 35;
    const BASE_SPEED = 290;
    const DASH_DURATION_SEC = 11;       // Quick Trail Dash played after a correct answer
    const SPEED_RAMP = 0.22;            // Runs finish 22% faster than they start
    const COMBO_WINDOW_SEC = 1.7;       // Time allowed between gems to keep a chain alive
    const BEST_KEY = "riddle_realm_gemrun_best_v1";

    // One look per kind of realm, so runs match the 3D world the explorer is in
    const RUN_SKINS = {
        valley: { sky: ["#1d4ed8", "#38bdf8", "#fef3c7"], peak: "#475569", cap: "#f8fafc", hill: "#2d6a4f", tree: "#1b4332", turf: "#4d9c3f", path: "#c9a56b", deep: "#36782c", tuft: "#74c655" },
        gorge:  { sky: ["#b45309", "#fb923c", "#fef3c7"], peak: "#9a3412", cap: "#fdba74", hill: "#b4532a", tree: "#7c2d12", turf: "#d08a45", path: "#f0c98b", deep: "#a65a2a", tuft: "#a3a847" },
        coast:  { sky: ["#0369a1", "#22d3ee", "#ecfeff"], peak: "#64748b", cap: "#f1f5f9", hill: "#0e7490", tree: "#155e75", turf: "#e7cf98", path: "#f7e7c1", deep: "#d3b377", tuft: "#5bb98c" }
    };
    let skin = RUN_SKINS.valley;
    let isDash = false;

    const PAWN_HEX = {
        emerald: "#10b981",
        crimson: "#ef4444",
        sapphire: "#3b82f6",
        amber: "#f59e0b",
        violet: "#8b5cf6",
        coral: "#f97316",
        teal: "#14b8a6",
        gold: "#eab308"
    };

    const AVATAR_ICON = {
        owl: "🦉",
        fox: "🦊",
        turtle: "🐢",
        hawk: "🦅",
        bear: "🐻",
        deer: "🦌",
        wolf: "🐺",
        dolphin: "🐬"
    };

    let activePlayerRef = null;
    let onFinishCallback = null;
    let runActive = false;
    let rafId = null;
    let lastFrameTs = 0;

    let canvas = null;
    let ctx = null;
    let viewW = 800;
    let viewH = 500;
    let groundY = 380;

    let pointerHeld = false;
    let keyHeld = false;
    let listenersBound = false;

    const runState = {
        scrollX: 0,
        finishX: BASE_SPEED * COURSE_DURATION_SEC,
        gemsCollected: 0,
        starsCollected: 0,
        totalStars: 3,
        slowTimer: 0,
        finished: false,
        finishCelebrationT: 0,
        runner: {
            x: 120,
            y: 0,
            vy: 0,
            onGround: true,
            coyoteTimer: 0,
            jumpBuffer: 0,
            gliding: false,
            runCycle: 0,
            squash: 0
        },
        gems: [],
        stars: [],
        mushrooms: [],
        puddles: [],
        bridges: [],
        particles: [],
        popups: [],
        clouds: [],
        logs: [],
        combo: 0,
        comboTimer: 0,
        bestCombo: 0,
        score: 0
    };

    function comboMultiplier() {
        return runState.combo >= 12 ? 4 : (runState.combo >= 7 ? 3 : (runState.combo >= 3 ? 2 : 1));
    }

    function loadBestScore(key) {
        try { return Number((JSON.parse(localStorage.getItem(BEST_KEY)) || {})[key]) || 0; } catch (e) { return 0; }
    }

    function saveBestScore(key, score) {
        try {
            const all = JSON.parse(localStorage.getItem(BEST_KEY)) || {};
            all[key] = score;
            localStorage.setItem(BEST_KEY, JSON.stringify(all));
        } catch (e) {}
    }

    function shuffled(list) {
        const a = list.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function safeSfx(kind, step) {
        try {
            if (typeof window.playSfx === "function") window.playSfx(kind, step);
        } catch (e) {}
    }

    function set3DPaused(paused) {
        try {
            if (typeof window.setWorld3DPaused === "function") {
                window.setWorld3DPaused(paused);
            }
        } catch (e) {}
    }

    function isGemRunActive() {
        const runModal = document.getElementById("gem-run-modal");
        const offerModal = document.getElementById("gem-run-offer-modal");
        return Boolean(
            runActive ||
            (runModal && !runModal.classList.contains("hidden")) ||
            (offerModal && !offerModal.classList.contains("hidden"))
        );
    }

    /* ------------------------------------------------------------------------
       1. OPTIONAL OFFER PROMPT (BANKABLE TICKETS, ZERO EXPIRY)
       ------------------------------------------------------------------------ */
    function openGemRunOfferModal(player, onDone, opts) {
        const p = player || (window.gameState && window.gameState.players && window.gameState.players[window.gameState.currentTurnIndex]);
        if (!p || (p.runTickets || 0) <= 0) {
            if (typeof onDone === "function") onDone();
            return;
        }
        activePlayerRef = p;
        onFinishCallback = typeof onDone === "function" ? onDone : null;

        const modal = document.getElementById("gem-run-offer-modal");
        const countEl = document.getElementById("gem-run-ticket-count");
        const subEl = document.getElementById("gem-run-offer-sub");
        if (!modal) {
            if (onFinishCallback) onFinishCallback();
            return;
        }
        const av = AVATAR_ICON[p.avatar] || "🦉";
        if (countEl) countEl.textContent = String(p.runTickets || 1);
        if (subEl) {
            const justEarned = opts && opts.justEarned;
            subEl.textContent = justEarned
                ? (av + " " + p.name + " answered 3 questions right and earned a Trail Run Ticket!")
                : (av + " " + p.name + " has a banked Trail Run Ticket ready to use!");
        }
        safeSfx("sparkle");
        modal.classList.remove("hidden");
    }

    function declineGemRunOffer() {
        const modal = document.getElementById("gem-run-offer-modal");
        if (modal) modal.classList.add("hidden");
        safeSfx("click");
        if (typeof window.showToast === "function" && activePlayerRef) {
            window.showToast("🎟️ Saved " + activePlayerRef.name + "'s Gem Run Ticket for later! Tap the 🎟️ badge anytime on your turn.");
        }
        if (typeof window.updateAllHUD === "function") window.updateAllHUD();
        if (typeof window.saveExpeditionToLocal === "function") window.saveExpeditionToLocal();
        const cb = onFinishCallback;
        onFinishCallback = null;
        if (cb) cb();
    }

    function startGemRunFromOffer() {
        const offerModal = document.getElementById("gem-run-offer-modal");
        if (offerModal) offerModal.classList.add("hidden");
        if (!activePlayerRef || (activePlayerRef.runTickets || 0) <= 0) {
            const cb = onFinishCallback;
            onFinishCallback = null;
            if (cb) cb();
            return;
        }
        activePlayerRef.runTickets = Math.max(0, (activePlayerRef.runTickets || 1) - 1);
        if (typeof window.updateAllHUD === "function") window.updateAllHUD();
        if (typeof window.saveExpeditionToLocal === "function") window.saveExpeditionToLocal();
        isDash = false;
        launchGemRunSession(activePlayerRef);
    }

    // Short run played straight after a correct answer. Costs no ticket.
    function startTrailDash(player, onDone) {
        activePlayerRef = player;
        onFinishCallback = typeof onDone === "function" ? onDone : null;
        isDash = true;
        launchGemRunSession(player);
    }

    /* ------------------------------------------------------------------------
       2. COURSE GENERATOR (VALLEY MEADOW SKIN · 35 SECONDS · FAIR & VARIED)
       ------------------------------------------------------------------------ */
    function buildValleyCourse() {
        runState.scrollX = 0;
        runState.finishX = BASE_SPEED * (isDash ? DASH_DURATION_SEC : COURSE_DURATION_SEC);
        runState.gemsCollected = 0;
        runState.starsCollected = 0;
        runState.totalStars = isDash ? 1 : 3;
        runState.logs = [];
        runState.combo = 0;
        runState.comboTimer = 0;
        runState.bestCombo = 0;
        runState.score = 0;
        runState.slowTimer = 0;
        runState.finished = false;
        runState.finishCelebrationT = 0;
        runState.gems = [];
        runState.stars = [];
        runState.mushrooms = [];
        runState.puddles = [];
        runState.bridges = [];
        runState.particles = [];
        runState.popups = [];
        runState.clouds = [];

        for (let c = 0; c < 7; c++) {
            runState.clouds.push({
                x: c * 240 + Math.random() * 90,
                y: 44 + (c % 3) * 34,
                scale: 0.75 + (c % 3) * 0.25,
                speed: 14 + (c % 3) * 6
            });
        }

        // Place 3 guaranteed Golden Stars along exciting high arcs (early, mid, late)
        const starMilestones = isDash ? [0.42] : [0.24, 0.54, 0.82];
        let nextStarIdx = 0;

        let cursorX = 520;
        let bag = [];
        let lastPattern = -1;
        while (cursorX < runState.finishX - (isDash ? 560 : 650)) {
            const progress = cursorX / runState.finishX;
            const wantStarHere = nextStarIdx < starMilestones.length && progress >= starMilestones[nextStarIdx];

            if (wantStarHere) {
                // Bouncy Mushroom -> Sky Glide Ribbon + Golden Trail Star!
                runState.mushrooms.push({ x: cursorX, bounceAnim: 0 });
                for (let g = 0; g < 5; g++) {
                    const arcH = [150, 235, 258, 240, 212][g];
                    runState.gems.push({ x: cursorX + 75 + g * 58, h: arcH, collected: false, phase: g * 0.6 });
                }
                runState.stars.push({
                    // Past where a plain bounce lands: only a held glide (or a well-timed jump) gets here
                    x: cursorX + 378,
                    h: 176,
                    collected: false,
                    phase: nextStarIdx * 1.3
                });
                nextStarIdx++;
                cursorX += 560;
            } else {
                // Deal obstacles from a shuffled bag: every run is different, but still fair
                if (bag.length === 0) {
                    bag = shuffled([0, 1, 2, 3, 4, 5]);
                    if (bag[bag.length - 1] === lastPattern) bag.reverse();
                }
                const pattern = bag.pop();
                lastPattern = pattern;
                if (pattern === 0) {
                    // Gentle Meadow Jump Arc (4 gems)
                    for (let g = 0; g < 4; g++) {
                        const arcH = 34 + Math.sin((g / 3) * Math.PI) * 76;
                        runState.gems.push({ x: cursorX + g * 56, h: arcH, collected: false, phase: g * 0.5 });
                    }
                    cursorX += 460;
                } else if (pattern === 1) {
                    // Splashy Mud Puddle with safe gem hop overhead
                    runState.puddles.push({ x: cursorX + 70, w: 112, splashCooldown: 0 });
                    for (let g = 0; g < 3; g++) {
                        const arcH = 74 + Math.sin((g / 2) * Math.PI) * 54;
                        runState.gems.push({ x: cursorX + 18 + g * 54, h: arcH, collected: false, phase: g * 0.7 });
                    }
                    cursorX += 470;
                } else if (pattern === 2) {
                    // Mushroom Super-Bounce into High Breeze Glide
                    runState.mushrooms.push({ x: cursorX + 20, bounceAnim: 0 });
                    runState.puddles.push({ x: cursorX + 165, w: 120, splashCooldown: 0 });
                    for (let g = 0; g < 4; g++) {
                        runState.gems.push({ x: cursorX + 95 + g * 62, h: 175 - g * 18, collected: false, phase: g * 0.4 });
                    }
                    cursorX += 520;
                } else if (pattern === 4) {
                    // Fallen Log Hop: leap the log to scoop the gems arched above it
                    runState.logs.push({ x: cursorX + 100, hit: false });
                    for (let g = 0; g < 3; g++) {
                        runState.gems.push({ x: cursorX + 46 + g * 54, h: 92 + (g === 1 ? 44 : 0), collected: false, phase: g * 0.5 });
                    }
                    cursorX += 440;
                } else if (pattern === 5) {
                    // Double Log: two quick jumps in a row
                    runState.logs.push({ x: cursorX + 80, hit: false });
                    runState.logs.push({ x: cursorX + 390, hit: false });
                    for (let g = 0; g < 4; g++) {
                        runState.gems.push({ x: cursorX + 80 + g * 103, h: (g === 0 || g === 3) ? 128 : 40, collected: false, phase: g * 0.6 });
                    }
                    cursorX += 640;
                } else {
                    // Cedar Creek Footbridge Sprint
                    runState.bridges.push({ x: cursorX, w: 250 });
                    for (let g = 0; g < 4; g++) {
                        runState.gems.push({ x: cursorX + 35 + g * 58, h: 36 + (g % 2) * 28, collected: false, phase: g * 0.8 });
                    }
                    cursorX += 480;
                }
            }
        }

        // Final celebratory 3-gem welcome line right before the Camp Finish Flag
        for (let f = 0; f < 3; f++) {
            runState.gems.push({ x: runState.finishX - 300 + f * 65, h: 38, collected: false, phase: f });
        }
    }

    /* ------------------------------------------------------------------------
       3. SESSION LIFECYCLE, RESIZE & INPUT CONTROLS
       ------------------------------------------------------------------------ */
    function resizeGemRunCanvas() {
        if (!canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        viewW = Math.max(320, window.innerWidth || 800);
        viewH = Math.max(420, window.innerHeight || 600);
        canvas.width = Math.floor(viewW * dpr);
        canvas.height = Math.floor(viewH * dpr);
        ctx = canvas.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const wasOnGround = runState.runner.onGround;
        const offsetFromGround = groundY - runState.runner.y;
        groundY = Math.floor(viewH * 0.76);
        runState.runner.x = Math.round(Math.min(155, Math.max(78, viewW * 0.22)));
        runState.runner.y = wasOnGround ? groundY : (groundY - offsetFromGround);
    }

    function triggerJumpInput() {
        if (!runActive || runState.finished) return;
        runState.runner.jumpBuffer = 0.13;
    }

    function executeJump(power, isMushroom) {
        const r = runState.runner;
        r.vy = -power;
        r.onGround = false;
        r.coyoteTimer = 0;
        r.jumpBuffer = 0;
        r.squash = isMushroom ? -0.32 : -0.2;
        safeSfx(isMushroom ? "sparkle" : "step");

        const burstColor = isMushroom ? "#fca5a5" : "#fef08a";
        for (let i = 0; i < (isMushroom ? 12 : 6); i++) {
            runState.particles.push({
                x: r.x + (Math.random() - 0.5) * 24,
                y: r.y - 4,
                vx: (Math.random() - 0.5) * 140,
                vy: -30 - Math.random() * (isMushroom ? 150 : 70),
                size: 3 + Math.random() * 3.5,
                color: burstColor,
                life: 0.45,
                maxLife: 0.45
            });
        }
    }

    function bindInputListenersOnce() {
        if (listenersBound) return;
        listenersBound = true;

        window.addEventListener("resize", function () {
            if (runActive) resizeGemRunCanvas();
        });

        window.addEventListener("keydown", function (e) {
            if (!runActive) return;
            if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
                e.preventDefault();
                if (!keyHeld) triggerJumpInput();
                keyHeld = true;
            }
        });

        window.addEventListener("keyup", function (e) {
            if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
                keyHeld = false;
            }
        });
    }

    function bindCanvasPointerEvents(canvasEl) {
        if (!canvasEl || canvasEl.dataset.bound === "1") return;
        canvasEl.dataset.bound = "1";

        canvasEl.addEventListener("pointerdown", function (e) {
            if (!runActive || runState.finished) return;
            e.preventDefault();
            pointerHeld = true;
            triggerJumpInput();
        });
        window.addEventListener("pointerup", function () {
            pointerHeld = false;
        });
        window.addEventListener("pointercancel", function () {
            pointerHeld = false;
        });
    }

    function launchGemRunSession(player) {
        canvas = document.getElementById("gem-run-canvas");
        const modal = document.getElementById("gem-run-modal");
        const resultsBox = document.getElementById("gem-run-results");
        if (!canvas || !modal) {
            const cb = onFinishCallback;
            onFinishCallback = null;
            if (cb) cb();
            return;
        }

        bindInputListenersOnce();
        bindCanvasPointerEvents(canvas);

        if (resultsBox) resultsBox.classList.add("hidden");
        modal.classList.remove("hidden");
        set3DPaused(true);

        pointerHeld = false;
        keyHeld = false;
        groundY = Math.floor((window.innerHeight || 600) * 0.76);
        runState.runner.onGround = true;
        runState.runner.y = groundY;
        runState.runner.vy = 0;
        runState.runner.coyoteTimer = 0;
        runState.runner.jumpBuffer = 0;
        runState.runner.gliding = false;
        runState.runner.squash = 0;

        const theme = (typeof window.getCurrentRealmTheme === "function") ? window.getCurrentRealmTheme() : null;
        skin = RUN_SKINS[theme && theme.biome] || RUN_SKINS.valley;
        const titleEl = document.getElementById("gem-run-title");
        if (titleEl) titleEl.textContent = isDash ? "Trail Dash Complete!" : "Gem Run Complete!";

        buildValleyCourse();
        resizeGemRunCanvas();
        updateGemRunHudDom();

        const runnerLbl = document.getElementById("gem-run-player-pill");
        if (runnerLbl && player) {
            const av = AVATAR_ICON[player.avatar] || "🦉";
            runnerLbl.textContent = av + " " + player.name;
        }

        runActive = true;
        lastFrameTs = performance.now();
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(stepGemRunFrame);
    }

    function updateGemRunHudDom() {
        const gemEl = document.getElementById("gem-run-gems-lbl");
        const starEl = document.getElementById("gem-run-stars-lbl");
        const fillEl = document.getElementById("gem-run-progress-fill");
        if (gemEl) gemEl.textContent = String(runState.gemsCollected);
        if (starEl) starEl.textContent = runState.starsCollected + " / " + runState.totalStars;
        if (fillEl) {
            const pct = Math.max(0, Math.min(100, (runState.scrollX / runState.finishX) * 100));
            fillEl.style.width = pct.toFixed(1) + "%";
        }
    }

    /* ------------------------------------------------------------------------
       4. PHYSICS, COLLISIONS & RENDERING LOOP
       ------------------------------------------------------------------------ */
    function spawnCollectBurst(screenX, screenY, color, labelText) {
        for (let i = 0; i < 10; i++) {
            const ang = (i / 10) * Math.PI * 2;
            const sp = 60 + Math.random() * 95;
            runState.particles.push({
                x: screenX,
                y: screenY,
                vx: Math.cos(ang) * sp,
                vy: Math.sin(ang) * sp - 30,
                size: 3.5 + Math.random() * 3,
                color: color,
                life: 0.5,
                maxLife: 0.5
            });
        }
        if (labelText) {
            runState.popups.push({ x: screenX, y: screenY - 12, text: labelText, color: color, life: 0.85 });
        }
    }

    function completeGemRun() {
        if (runState.finished) return;
        runState.finished = true;
        pointerHeld = false;
        keyHeld = false;
        safeSfx("summit");
        const bestKey = isDash ? "dash" : "run";
        const prevBest = loadBestScore(bestKey);
        const isNewBest = runState.score > prevBest;
        if (isNewBest) saveBestScore(bestKey, runState.score);

        // Spawn celebratory confetti around the Camp Flag
        const confettiColors = ["#fde047", "#34d399", "#38bdf8", "#fb7185", "#c084fc"];
        for (let i = 0; i < 42; i++) {
            runState.particles.push({
                x: viewW * 0.5 + (Math.random() - 0.5) * 240,
                y: groundY - 80 - Math.random() * 120,
                vx: (Math.random() - 0.5) * 240,
                vy: -80 - Math.random() * 190,
                size: 5 + Math.random() * 4,
                color: confettiColors[i % confettiColors.length],
                life: 1.4,
                maxLife: 1.4
            });
        }

        let prizeSummary = null;
        if (typeof window.applyGemRunRewards === "function" && activePlayerRef) {
            prizeSummary = window.applyGemRunRewards(activePlayerRef, runState.gemsCollected, runState.starsCollected, { dash: isDash });
        }

        const resultsBox = document.getElementById("gem-run-results");
        const haulLine = document.getElementById("gem-run-haul-text");
        const prizeBox = document.getElementById("gem-run-star-prize");

        if (haulLine) {
            const gWord = runState.gemsCollected === 1 ? "gem" : "gems";
            const sWord = runState.starsCollected === 1 ? "star" : "stars";
            haulLine.textContent = "You collected " + runState.gemsCollected + " " + gWord + " and " + runState.starsCollected + " " + sWord + "!";
        }
        const scoreLine = document.getElementById("gem-run-score-text");
        if (scoreLine) {
            scoreLine.textContent = "Score " + runState.score + " · Longest chain " + runState.bestCombo + " · " +
                (isNewBest ? "🏅 New best!" : "Best to beat: " + prevBest);
        }

        if (prizeBox) {
            if (prizeSummary && prizeSummary.type === "sticker") {
                prizeBox.classList.remove("hidden");
                prizeBox.innerHTML = '<div class="font-display font-bold text-amber-200 text-base">⭐ Star Discovery!</div>' +
                    '<div class="text-sm text-emerald-100 mt-0.5">' + prizeSummary.icon + " <strong>" + prizeSummary.title + '</strong> sticker added to your Field Guide!</div>';
            } else if (prizeSummary && prizeSummary.type === "wardrobe") {
                prizeBox.classList.remove("hidden");
                prizeBox.innerHTML = '<div class="font-display font-bold text-amber-200 text-base">⭐ Star Wardrobe Unlock!</div>' +
                    '<div class="text-sm text-emerald-100 mt-0.5">' + prizeSummary.icon + " Unlocked <strong>" + prizeSummary.title + '</strong>!</div>' +
                    '<button type="button" id="gem-run-wear-btn" onclick="wearGemRunWardrobePrize(\'' + prizeSummary.slot + '\', \'' + prizeSummary.id + '\')" class="gbtn gbtn-gold !py-1.5 !px-4 text-xs mt-2">👕 Wear It Now!</button>';
            } else if (prizeSummary && prizeSummary.type === "bonus_gems") {
                prizeBox.classList.remove("hidden");
                prizeBox.innerHTML = '<div class="font-display font-bold text-amber-200 text-sm">⭐ Star Bonus: +' + prizeSummary.amount + ' Extra Gems!</div>';
            } else if (prizeSummary && prizeSummary.type === "steps") {
                prizeBox.classList.remove("hidden");
                prizeBox.innerHTML = '<div class="font-display font-bold text-amber-200 text-base">⭐ Star Boost: +1 trail stone!</div>';
            } else {
                prizeBox.classList.add("hidden");
                prizeBox.innerHTML = "";
            }
        }

        setTimeout(function () {
            if (resultsBox && runActive) resultsBox.classList.remove("hidden");
        }, 420);
    }

    function wearGemRunWardrobePrize(slot, id) {
        if (typeof window.equipGemRunWardrobePrize === "function") {
            window.equipGemRunWardrobePrize(slot, id);
        }
        const btn = document.getElementById("gem-run-wear-btn");
        if (btn) {
            btn.disabled = true;
            btn.textContent = "✅ Equipped!";
        }
    }

    function finishGemRunEarly() {
        if (!runActive) return;
        completeGemRun();
    }

    function closeGemRunResults() {
        runActive = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        const modal = document.getElementById("gem-run-modal");
        const resultsBox = document.getElementById("gem-run-results");
        if (resultsBox) resultsBox.classList.add("hidden");
        if (modal) modal.classList.add("hidden");
        set3DPaused(false);
        safeSfx("step");

        const cb = onFinishCallback;
        onFinishCallback = null;
        if (cb) cb();
    }

    function updatePhysics(dt) {
        const r = runState.runner;

        runState.clouds.forEach(function (c) {
            c.x -= c.speed * dt;
            if (c.x < -160) c.x = viewW + 140;
        });

        // Update particles & floating popups even after crossing the finish flag
        for (let i = runState.particles.length - 1; i >= 0; i--) {
            const pt = runState.particles[i];
            pt.life -= dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.vy += 320 * dt;
            if (pt.life <= 0) runState.particles.splice(i, 1);
        }
        for (let i = runState.popups.length - 1; i >= 0; i--) {
            const pop = runState.popups[i];
            pop.life -= dt;
            pop.y -= 36 * dt;
            if (pop.life <= 0) runState.popups.splice(i, 1);
        }

        if (runState.finished) {
            runState.finishCelebrationT += dt;
            r.y = groundY - Math.abs(Math.sin(runState.finishCelebrationT * 7)) * 18;
            return;
        }

        if (runState.slowTimer > 0) runState.slowTimer = Math.max(0, runState.slowTimer - dt);
        const speedMult = runState.slowTimer > 0 ? 0.58 : 1.0;
        const curSpeed = BASE_SPEED * speedMult * (1 + SPEED_RAMP * Math.min(1, runState.scrollX / runState.finishX));
        if (runState.comboTimer > 0) {
            runState.comboTimer = Math.max(0, runState.comboTimer - dt);
            if (runState.comboTimer === 0) runState.combo = 0;
        }
        runState.scrollX += curSpeed * dt;
        r.runCycle += dt * (r.onGround ? (11 * speedMult) : 4);

        if (r.onGround) {
            r.coyoteTimer = 0.12;
        } else {
            r.coyoteTimer = Math.max(0, r.coyoteTimer - dt);
        }

        if (r.jumpBuffer > 0) {
            r.jumpBuffer = Math.max(0, r.jumpBuffer - dt);
            if (r.onGround || r.coyoteTimer > 0) {
                executeJump(640, false);
            }
        }

        const holdingGlide = (pointerHeld || keyHeld) && !r.onGround && r.vy > 0;
        r.gliding = holdingGlide;
        const gravity = holdingGlide ? 430 : 1580;
        r.vy += gravity * dt;
        if (holdingGlide && r.vy > 135) r.vy = 135;

        r.y += r.vy * dt;
        if (r.y >= groundY) {
            if (!r.onGround && r.vy > 220) r.squash = 0.22;
            r.y = groundY;
            r.vy = 0;
            r.onGround = true;
            r.gliding = false;
        }
        r.squash += (0 - r.squash) * Math.min(1, dt * 12);

        const runnerWorldX = runState.scrollX + r.x;
        const runnerCenterY = r.y - 28;

        // 1. Bouncy Forest Mushrooms
        runState.mushrooms.forEach(function (m) {
            if (m.bounceAnim > 0) m.bounceAnim = Math.max(0, m.bounceAnim - dt * 3.5);
            const dx = Math.abs(runnerWorldX - m.x);
            const mushTopY = groundY - 30;
            if (dx < 34 && r.vy >= -40 && r.y >= mushTopY - 12 && r.y <= groundY + 8) {
                m.bounceAnim = 1;
                executeJump(860, true);
                runState.popups.push({ x: r.x, y: mushTopY - 18, text: "🍄 Boing!", color: "#fca5a5", life: 0.75 });
            }
        });

        // 2. Gentle Mud Puddles (slows briefly, never hurts!)
        runState.puddles.forEach(function (p) {
            if (p.splashCooldown > 0) p.splashCooldown = Math.max(0, p.splashCooldown - dt);
            // Make sure puddles never trigger while standing on a wooden bridge
            if (r.onGround && runnerWorldX >= p.x - p.w * 0.42 && runnerWorldX <= p.x + p.w * 0.42) {
                runState.slowTimer = 0.85;
                if (p.splashCooldown <= 0) {
                    p.splashCooldown = 0.65;
                    safeSfx("water");
                    spawnCollectBurst(r.x, groundY - 6, "#92400e", "💦 Muddy!");
                }
            }
        });

        // 2b. Fallen Logs: jump over them, or stumble (slows down and breaks the chain, never hurts)
        runState.logs.forEach(function (log) {
            if (log.hit) return;
            if (Math.abs(runnerWorldX - log.x) < 24 && r.y > groundY - 24) {
                log.hit = true;
                runState.slowTimer = 0.7;
                runState.combo = 0;
                runState.comboTimer = 0;
                r.squash = 0.3;
                safeSfx("gravel");
                spawnCollectBurst(r.x, groundY - 14, "#b45309", "Oops! Jump the logs");
            }
        });

        // 3. Collect Sparkling Trail Gems
        let hudDirty = false;
        runState.gems.forEach(function (g) {
            if (g.collected) return;
            const gx = g.x - runState.scrollX;
            const gy = groundY - g.h;
            if (Math.hypot(gx - r.x, gy - runnerCenterY) < 38) {
                g.collected = true;
                runState.gemsCollected++;
                hudDirty = true;
                const before = comboMultiplier();
                runState.combo++;
                runState.comboTimer = COMBO_WINDOW_SEC;
                runState.bestCombo = Math.max(runState.bestCombo, runState.combo);
                const mult = comboMultiplier();
                runState.score += 10 * mult;
                safeSfx("combo", runState.combo - 1);
                spawnCollectBurst(gx, gy, mult > 1 ? "#fbbf24" : "#38bdf8", mult > before ? ("Chain ×" + mult + "!") : "+1 💎");
            }
        });

        // 4. Collect Golden Trail Stars
        runState.stars.forEach(function (s) {
            if (s.collected) return;
            const sx = s.x - runState.scrollX;
            const sy = groundY - s.h;
            if (Math.hypot(sx - r.x, sy - runnerCenterY) < 44) {
                s.collected = true;
                runState.starsCollected++;
                runState.score += 100;
                if (runState.combo > 0) runState.comboTimer = COMBO_WINDOW_SEC;
                hudDirty = true;
                safeSfx("correct");
                spawnCollectBurst(sx, sy, "#fde047", "⭐ Star!");
            }
        });

        if (hudDirty || Math.random() < 0.25) updateGemRunHudDom();

        // 5. Finish Line Camp Flag!
        if (runnerWorldX >= runState.finishX) {
            updateGemRunHudDom();
            completeGemRun();
        }
    }

    /* ------------------------------------------------------------------------
       5. STYLIZED VALLEY MEADOW 2D RENDERER
       ------------------------------------------------------------------------ */
    function drawPineSilhouette(x, baseY, scale, color) {
        ctx.fillStyle = color;
        for (let t = 0; t < 3; t++) {
            const w = (34 - t * 7) * scale;
            const h = (32 - t * 4) * scale;
            const topY = baseY - (28 + t * 20) * scale - h;
            ctx.beginPath();
            ctx.moveTo(x, topY);
            ctx.lineTo(x - w, topY + h);
            ctx.lineTo(x + w, topY + h);
            ctx.closePath();
            ctx.fill();
        }
    }

    function drawStarPolygon(cx, cy, spikes, outerR, innerR, rot) {
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
            const r = i % 2 === 0 ? outerR : innerR;
            const a = rot + (i * Math.PI) / spikes;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
    }

    function renderGemRunScene(nowSec) {
        if (!ctx) return;

        // 1. Cedar Valley Sunlit Sky Gradient
        const sky = ctx.createLinearGradient(0, 0, 0, groundY);
        sky.addColorStop(0, skin.sky[0]);
        sky.addColorStop(0.52, skin.sky[1]);
        sky.addColorStop(1, skin.sky[2]);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, viewW, viewH);

        // Warm Sun & Halo
        const sunX = viewW * 0.82;
        const sunY = Math.max(76, viewH * 0.17);
        const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 85);
        halo.addColorStop(0, "rgba(254, 249, 195, 0.95)");
        halo.addColorStop(0.45, "rgba(253, 224, 71, 0.35)");
        halo.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 85, 0, Math.PI * 2);
        ctx.fill();

        // Fluffy Drifting Clouds
        ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
        runState.clouds.forEach(function (c) {
            const s = c.scale;
            ctx.beginPath();
            ctx.arc(c.x, c.y, 20 * s, 0, Math.PI * 2);
            ctx.arc(c.x + 18 * s, c.y - 7 * s, 24 * s, 0, Math.PI * 2);
            ctx.arc(c.x + 38 * s, c.y, 18 * s, 0, Math.PI * 2);
            ctx.fill();
        });

        // 2. Parallax Distant Alpine Peaks
        const mtnOffset = (runState.scrollX * 0.14) % 320;
        for (let m = -1; m < Math.ceil(viewW / 320) + 2; m++) {
            const mx = m * 320 - mtnOffset;
            ctx.fillStyle = skin.peak;
            ctx.beginPath();
            ctx.moveTo(mx - 170, groundY);
            ctx.lineTo(mx, groundY - 175);
            ctx.lineTo(mx + 170, groundY);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = skin.cap;
            ctx.beginPath();
            ctx.moveTo(mx - 44, groundY - 130);
            ctx.lineTo(mx, groundY - 175);
            ctx.lineTo(mx + 44, groundY - 130);
            ctx.lineTo(mx + 18, groundY - 122);
            ctx.lineTo(mx - 16, groundY - 124);
            ctx.closePath();
            ctx.fill();
        }

        // 3. Parallax Rolling Cedar Hills & Pines
        const treeOffset = (runState.scrollX * 0.38) % 150;
        ctx.fillStyle = skin.hill;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        for (let x = 0; x <= viewW + 40; x += 40) {
            const hillY = groundY - 36 - Math.sin((x + runState.scrollX * 0.25) * 0.012) * 18;
            ctx.lineTo(x, hillY);
        }
        ctx.lineTo(viewW, groundY);
        ctx.closePath();
        ctx.fill();

        for (let t = -1; t < Math.ceil(viewW / 150) + 2; t++) {
            const tx = t * 150 - treeOffset;
            drawPineSilhouette(tx, groundY - 12, 0.92 + ((t & 1) * 0.18), skin.tree);
        }

        // 4. Foreground Meadow Ground & Warm Dirt Footpath
        ctx.fillStyle = skin.turf;
        ctx.fillRect(0, groundY - 6, viewW, viewH - groundY + 6);
        ctx.fillStyle = skin.path;
        ctx.fillRect(0, groundY, viewW, 20);
        ctx.fillStyle = skin.deep;
        ctx.fillRect(0, groundY + 20, viewW, viewH - groundY - 20);

        // Scrolling grass tufts & wildflowers along path edge
        const tuftOffset = runState.scrollX % 90;
        for (let gx = -tuftOffset; gx < viewW + 90; gx += 90) {
            ctx.fillStyle = skin.tuft;
            ctx.beginPath();
            ctx.arc(gx + 16, groundY - 2, 7, Math.PI, 0);
            ctx.arc(gx + 26, groundY - 2, 5, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = "#fde047";
            ctx.beginPath();
            ctx.arc(gx + 54, groundY - 6, 3.2, 0, Math.PI * 2);
            ctx.fill();
        }

        // 5. Wooden Creek Bridges
        runState.bridges.forEach(function (b) {
            const sx = b.x - runState.scrollX;
            if (sx + b.w < -40 || sx > viewW + 40) return;
            ctx.fillStyle = "#0284c7";
            ctx.fillRect(sx, groundY + 2, b.w, 22);
            ctx.fillStyle = "#92400e";
            for (let px = 0; px < b.w; px += 22) {
                ctx.fillRect(sx + px, groundY - 5, 19, 9);
            }
            ctx.strokeStyle = "#78350f";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(sx + 4, groundY - 5);
            ctx.lineTo(sx + 4, groundY - 28);
            ctx.moveTo(sx + b.w - 4, groundY - 5);
            ctx.lineTo(sx + b.w - 4, groundY - 28);
            ctx.moveTo(sx + 4, groundY - 24);
            ctx.lineTo(sx + b.w - 4, groundY - 24);
            ctx.stroke();
        });

        // 6. Gentle Mud Puddles
        runState.puddles.forEach(function (p) {
            const sx = p.x - runState.scrollX;
            if (sx + p.w < -40 || sx - p.w > viewW + 40) return;
            ctx.fillStyle = "#6b4226";
            ctx.beginPath();
            ctx.ellipse(sx, groundY + 6, p.w * 0.5, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#8b5a2b";
            ctx.beginPath();
            ctx.ellipse(sx - 8, groundY + 4, p.w * 0.32, 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
        });

        // 6b. Fallen Logs
        runState.logs.forEach(function (log) {
            const sx = log.x - runState.scrollX;
            if (sx < -60 || sx > viewW + 60) return;
            ctx.fillStyle = "#6b3f1d";
            ctx.beginPath();
            ctx.rect(sx - 20, groundY - 30, 40, 30);
            ctx.fill();
            ctx.fillStyle = "#8a5528";
            ctx.fillRect(sx - 20, groundY - 30, 40, 8);
            ctx.fillStyle = "#e8c48f";
            ctx.beginPath();
            ctx.ellipse(sx - 20, groundY - 15, 7, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#a9713a";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(sx - 20, groundY - 15, 3.5, 8, 0, 0, Math.PI * 2);
            ctx.stroke();
        });

        // 7. Bouncy Spotted Forest Mushrooms
        runState.mushrooms.forEach(function (m) {
            const sx = m.x - runState.scrollX;
            if (sx < -60 || sx > viewW + 60) return;
            const boing = Math.sin(m.bounceAnim * Math.PI) * 7;
            // Stem
            ctx.fillStyle = "#fef3c7";
            ctx.fillRect(sx - 8, groundY - 18 + boing * 0.4, 16, 18 - boing * 0.4);
            // Red Cap
            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.ellipse(sx, groundY - 18 + boing * 0.5, 25 + boing * 0.5, 16 - boing * 0.3, 0, Math.PI, 0);
            ctx.fill();
            // White Spots
            ctx.fillStyle = "#ffffff";
            [[-11, -24], [0, -28], [11, -23]].forEach(function (pt) {
                ctx.beginPath();
                ctx.arc(sx + pt[0], groundY + pt[1] + boing * 0.5, 3.6, 0, Math.PI * 2);
                ctx.fill();
            });
        });

        // 8. Sparkling Trail Gems
        runState.gems.forEach(function (g) {
            if (g.collected) return;
            const sx = g.x - runState.scrollX;
            if (sx < -40 || sx > viewW + 40) return;
            const bob = Math.sin(nowSec * 4 + g.phase) * 4;
            const sy = groundY - g.h + bob;

            ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
            ctx.beginPath();
            ctx.arc(sx, sy, 17, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.moveTo(sx, sy - 13);
            ctx.lineTo(sx + 11, sy);
            ctx.lineTo(sx, sy + 13);
            ctx.lineTo(sx - 11, sy);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = "#e0f2fe";
            ctx.beginPath();
            ctx.moveTo(sx, sy - 9);
            ctx.lineTo(sx + 5, sy - 1);
            ctx.lineTo(sx, sy + 3);
            ctx.lineTo(sx - 5, sy - 1);
            ctx.closePath();
            ctx.fill();
        });

        // 9. Golden Trail Stars
        runState.stars.forEach(function (s) {
            if (s.collected) return;
            const sx = s.x - runState.scrollX;
            if (sx < -50 || sx > viewW + 50) return;
            const sy = groundY - s.h + Math.sin(nowSec * 3.5 + s.phase) * 5;

            ctx.fillStyle = "rgba(253, 224, 71, 0.32)";
            ctx.beginPath();
            ctx.arc(sx, sy, 25, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#facc15";
            drawStarPolygon(sx, sy, 5, 18, 8.5, -Math.PI / 2 + Math.sin(nowSec * 2 + s.phase) * 0.15);
            ctx.fillStyle = "#fef9c3";
            drawStarPolygon(sx, sy, 5, 9, 4.5, -Math.PI / 2);
        });

        // 10. Base Camp Finish Flag & Arch
        const flagX = runState.finishX - runState.scrollX;
        if (flagX < viewW + 120 && flagX > -120) {
            // Camp Tent beside finish line
            ctx.fillStyle = "#ea7a1e";
            ctx.beginPath();
            ctx.moveTo(flagX + 26, groundY);
            ctx.lineTo(flagX + 64, groundY - 54);
            ctx.lineTo(flagX + 102, groundY);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#451a03";
            ctx.beginPath();
            ctx.moveTo(flagX + 52, groundY);
            ctx.lineTo(flagX + 64, groundY - 26);
            ctx.lineTo(flagX + 76, groundY);
            ctx.closePath();
            ctx.fill();

            // Flagpole & Fluttering Golden Flag
            ctx.strokeStyle = "#f8fafc";
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(flagX, groundY);
            ctx.lineTo(flagX, groundY - 118);
            ctx.stroke();

            const wave = Math.sin(nowSec * 7) * 5;
            ctx.fillStyle = "#fbbf24";
            ctx.beginPath();
            ctx.moveTo(flagX, groundY - 116);
            ctx.quadraticCurveTo(flagX + 28, groundY - 122 + wave, flagX + 56, groundY - 104);
            ctx.quadraticCurveTo(flagX + 28, groundY - 88 + wave, flagX, groundY - 90);
            ctx.closePath();
            ctx.fill();
        }

        // 11. Explorer Runner (with Scarf Breeze Glide, Tunic Color & Companion)
        drawExplorerRunner(nowSec);

        // 12. Particles & Score Popups
        runState.particles.forEach(function (pt) {
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;

        ctx.font = "800 16px Fredoka, Nunito, sans-serif";
        ctx.textAlign = "center";
        runState.popups.forEach(function (pop) {
            ctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.4));
            ctx.fillStyle = "#0f172a";
            ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
            ctx.fillStyle = pop.color;
            ctx.fillText(pop.text, pop.x, pop.y);
        });
        ctx.globalAlpha = 1;

        // 13. Progress strip, chain meter, and a first-seconds reminder of the controls
        const barW = Math.min(420, viewW - 32);
        const barX = (viewW - barW) / 2;
        ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
        ctx.fillRect(barX, 66, barW, 7);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(barX, 66, barW * Math.min(1, runnerProgress()), 7);

        if (runState.combo >= 3 && !runState.finished) {
            ctx.font = "800 30px Fredoka, Nunito, sans-serif";
            ctx.fillStyle = "#0f172a";
            ctx.fillText("Chain ×" + comboMultiplier(), viewW / 2 + 2, 118);
            ctx.fillStyle = "#fde047";
            ctx.fillText("Chain ×" + comboMultiplier(), viewW / 2, 116);
            ctx.fillRect(viewW / 2 - 50, 128, 100 * (runState.comboTimer / COMBO_WINDOW_SEC), 5);
        }
        if (runState.scrollX < 480) {
            ctx.font = "800 20px Fredoka, Nunito, sans-serif";
            ctx.fillStyle = "#0f172a";
            ctx.fillText("Tap to jump · Hold to glide", viewW / 2 + 1.5, groundY + 71.5);
            ctx.fillStyle = "#ffffff";
            ctx.fillText("Tap to jump · Hold to glide", viewW / 2, groundY + 70);
        }
    }

    function runnerProgress() {
        return (runState.scrollX + runState.runner.x) / runState.finishX;
    }

    function drawExplorerRunner(nowSec) {
        const r = runState.runner;
        const p = activePlayerRef || { color: "emerald", avatar: "owl" };
        const tunicHex = PAWN_HEX[p.color] || "#10b981";
        const scarfItem = (typeof window.getEquippedItem === "function" && activePlayerRef)
            ? window.getEquippedItem(activePlayerRef, "scarf")
            : { color: 0xfbbf24 };
        const hatItem = (typeof window.getEquippedItem === "function" && activePlayerRef)
            ? window.getEquippedItem(activePlayerRef, "hat")
            : { color: 0xa16207 };
        const scarfHex = "#" + (scarfItem.color || 0xfbbf24).toString(16).padStart(6, "0");
        const hatHex = "#" + (hatItem.color || 0xa16207).toString(16).padStart(6, "0");

        ctx.save();
        // Ground contact shadow
        const heightAbove = Math.max(0, groundY - r.y);
        const shadowScale = Math.max(0.35, 1 - heightAbove / 260);
        ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
        ctx.beginPath();
        ctx.ellipse(r.x, groundY + 3, 20 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(r.x, r.y);
        const sx = 1 + r.squash * 0.55;
        const sy = 1 - r.squash;
        ctx.scale(sx, sy);

        // Glide wind lines & billowing scarf tail
        if (r.gliding) {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
            ctx.lineWidth = 2.5;
            for (let w = 0; w < 3; w++) {
                const wy = -46 + w * 14 + Math.sin(nowSec * 14 + w) * 3;
                ctx.beginPath();
                ctx.moveTo(-24 - w * 8, wy);
                ctx.lineTo(-56 - w * 12, wy + 4);
                ctx.stroke();
            }
        }

        const scarfLen = r.gliding ? 36 : 20;
        const scarfWave = Math.sin(nowSec * (r.gliding ? 20 : 12)) * (r.gliding ? 7 : 4);
        ctx.strokeStyle = scarfHex;
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-4, -34);
        ctx.quadraticCurveTo(-scarfLen * 0.5, -36 + scarfWave, -scarfLen, -31 - scarfWave * 0.6);
        ctx.stroke();

        // Backpack
        ctx.fillStyle = "#8b5a2b";
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-19, -36, 13, 20, 5) : ctx.rect(-19, -36, 13, 20);
        ctx.fill();

        // Animated Hiking Legs
        const swing = r.onGround ? Math.sin(r.runCycle) * 11 : (r.gliding ? 9 : 6);
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-3, -15);
        ctx.lineTo(-3 + swing, -2);
        ctx.moveTo(4, -15);
        ctx.lineTo(4 - swing, -2);
        ctx.stroke();

        // Tunic Torso
        ctx.fillStyle = tunicHex;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-10, -37, 21, 23, 8) : ctx.rect(-10, -37, 21, 23);
        ctx.fill();

        // Head
        ctx.fillStyle = "#f1c27d";
        ctx.beginPath();
        ctx.arc(1, -48, 13, 0, Math.PI * 2);
        ctx.fill();

        // Cheerful Eye
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(6, -49, 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Explorer Hat Brim & Crown
        ctx.fillStyle = hatHex;
        ctx.beginPath();
        ctx.ellipse(1, -57, 18, 4, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(1, -58, 10.5, Math.PI, 0);
        ctx.fill();

        // Floating Companion Guide cheering beside the explorer!
        const av = AVATAR_ICON[p.avatar] || "🦉";
        ctx.font = '22px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(av, -28, -52 + Math.sin(nowSec * 5) * 4);

        ctx.restore();
    }

    function stepGemRunFrame(nowTs) {
        if (!runActive) return;
        const dt = Math.min(0.04, Math.max(0.001, (nowTs - lastFrameTs) / 1000));
        lastFrameTs = nowTs;

        updatePhysics(dt);
        renderGemRunScene(nowTs * 0.001);

        rafId = requestAnimationFrame(stepGemRunFrame);
    }

    // Export globals for index.html and game.js
    window.openGemRunOfferModal = openGemRunOfferModal;
    window.startTrailDash = startTrailDash;
    window.startGemRunFromOffer = startGemRunFromOffer;
    window.declineGemRunOffer = declineGemRunOffer;
    window.finishGemRunEarly = finishGemRunEarly;
    window.closeGemRunResults = closeGemRunResults;
    window.wearGemRunWardrobePrize = wearGemRunWardrobePrize;
    window.isGemRunActive = isGemRunActive;
})();
// End of gemrun.js