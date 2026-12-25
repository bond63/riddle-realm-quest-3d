/* ============================================================================
   THE RIDDLE REALM QUEST 3D — TRAIL QUESTS (hands-on activities)
   After every 4th question the player picks one of two quests:
     Hands-on:   Bridge Builder (build)  or  Mystery Bag (investigate)
     Own words:  a prompt to type, say aloud, or do on paper
   Nothing leaves the device. Voice recordings are never saved: they are deleted
   when the quest ends. Typed answers go in a journal in this browser only.
   ============================================================================ */
(function () {
    "use strict";
    const JOURNAL_KEY = "riddle_realm_trail_journal_v1";
    const MODE_KEY = "riddle_realm_answer_mode_v1";
    const USED_KEY = "riddle_realm_quest_prompts_used_v1";
    const REWARD = 15;
    const MAX_RECORD_SECONDS = 60;

    /* Prompts: [id, lowest grade, highest grade, icon, title, task, [checklist], one possible answer] */
    const PROMPTS = [
        ["tracks", 1, 3, "🐾", "Mystery Tracks", "You find big footprints beside the river. Who made them, and where are they going?", ["I said who made the tracks", "I gave one detail about them", "I said what happens next"], "A moose made them. They are deep because a moose is heavy. It is going to the river for a drink."],
        ["snack", 1, 3, "🥪", "Invent a Trail Snack", "Invent a new snack for hikers. What is in it, and why is it good for a long walk?", ["I gave my snack a name", "I said what is in it", "I said why it helps hikers"], "My snack is Owl Crunch. It has oats, seeds and berries. It gives you energy and does not melt."],
        ["listen", 1, 3, "👂", "Sound Hunt", "Sit very still and listen while you count to 30. What did you hear?", ["I named three sounds", "I said which was loudest", "I said what made one of them"], "I heard a fan, a car and a bird. The car was loudest. The bird was outside my window."],
        ["shapes", 1, 3, "🔵", "Shape Spotter", "Look around the room. Find things shaped like a circle, a rectangle and one more shape.", ["I found a circle", "I found a rectangle", "I found one more shape"], "The clock is a circle. The door is a rectangle. A slice of toast is almost a square."],
        ["cub", 1, 3, "🐻", "Teach a Bear Cub", "A bear cub has never brushed its teeth. Explain how, step by step.", ["I said what to do first", "I put the steps in order", "I said how to finish"], "First, put toothpaste on the brush. Next, brush all your teeth. Last, spit and rinse."],
        ["tower", 1, 3, "🧱", "Tallest Tower", "Build the tallest tower you can from 6 safe things, like blocks or plastic cups. Then tell what you learned.", ["I built a tower", "I tried more than one way", "I said what made it stand up"], "My first tower fell. When I put the biggest things on the bottom, it stayed up."],
        ["postcard", 4, 6, "✉️", "Postcard from the Trail", "Describe a place on the trail WITHOUT naming it, so a friend can guess where you are.", ["I used at least two senses", "I used one comparison (like or as)", "I did not name the place"], "Cold drops tickle my face, and the roar is as loud as a train. A rainbow hangs in the mist. (A waterfall!)"],
        ["pond", 4, 6, "🐸", "Save the Pond", "The town wants to turn a pond into a parking lot. Convince the mayor to choose another plan.", ["I said what I want clearly", "I gave two reasons", "I suggested another idea"], "Please keep the pond. Frogs and ducks need it, and it soaks up rain so streets do not flood. The empty lot on Main Street would be a better place to park."],
        ["paperbridge", 4, 6, "🌉", "Paper Bridge Test", "Lay one sheet of paper across two books. See how many coins it holds. Then fold the paper and test again.", ["I tested flat paper", "I tested folded paper", "I explained the difference"], "Flat paper held 3 coins. Folded like a fan, it held 25. The folds made it stiffer."],
        ["fractions", 4, 6, "🍕", "Teach a Fraction", "A younger child thinks 1/8 is bigger than 1/4, because 8 is bigger than 4. How would you help?", ["I used a picture or an example", "I explained what the bottom number means", "I was kind"], "Imagine a pizza. Cut into 4, the slices are big. Cut into 8, they are smaller. More pieces means smaller pieces."],
        ["levers", 4, 6, "⚙️", "Machine Hunt", "Find three simple machines around you, such as a ramp, a wheel or a lever. What job does each one do?", ["I found three machines", "I said what each one does", "I said which I use most"], "A door handle is a lever that pulls in the latch. A jar lid is a screw that holds tight. My scooter has wheels that make it easy to push."],
        ["nopower", 4, 6, "🕯️", "A Day Without Power", "Imagine the power is out for a whole day. What would change, and what would you do?", ["I named two things that would change", "I solved one problem", "I said how I would feel"], "The fridge would stop and there would be no lights. We would keep the fridge shut and play cards by the window. I would feel bored at first, then cozy."],
        ["dam", 7, 12, "🌊", "Two Sides of a Dam", "A new dam would bring clean power, but it would flood a valley. Give both sides, then your decision.", ["I explained one benefit", "I explained one cost", "I gave my decision with a reason"], "The dam would replace coal power for thousands of homes. However, families and wildlife would lose the valley. I would look for a smaller site first, because losing homes cannot be undone."],
        ["headline", 7, 12, "📰", "Fair or Biased?", "Something ordinary happened: a school changed its lunch menu. Create one fair headline and one biased headline.", ["My fair headline only states facts", "My biased headline pushes an opinion", "I pointed to the words that create bias"], "Fair: School adds three new lunch choices. Biased: Students finally rescued from awful lunches. The words \"finally\", \"rescued\" and \"awful\" push an opinion."],
        ["insulate", 7, 12, "🧊", "Ice Cube Rescue", "Wrap one ice cube in cloth or paper, and leave another bare, each on its own plate. Predict which melts first, then check after 10 minutes. You can keep planning your answer while you wait.", ["I made a prediction first", "I kept the test fair", "I explained the result using heat"], "I predicted the bare one would melt first, and it did. Both cubes were the same size and in the same room. The cloth slowed the heat moving from the air to the ice."],
        ["strongpaper", 7, 12, "🏗️", "Engineer a Paper Beam", "Using one sheet of paper, design a bridge between two books. Test two designs with coins and compare them.", ["I tested two designs", "I changed only one thing", "I explained why one was stronger"], "A folded fan held 40 coins and a rolled edge held 22. Both used the same paper and gap. The folds spread the load over many edges."],
        ["tension", 7, 12, "🌫️", "Build the Tension", "Someone is alone on the trail and hears a twig snap. Create the next moment. Make it tense!", ["I used a short sentence for effect", "I used a sound or a feeling", "I ended on a question or surprise"], "Snap. She froze. Her own breathing sounded far too loud. Then, slowly, two small ears rose above the ferns."],
        ["budget", 7, 12, "💰", "Trip Planner", "You have $100 to plan a day trip for 4 people. Decide what to spend it on, and explain your choices.", ["My total is $100 or less", "I included at least three costs", "I explained one trade-off"], "Bus: 4 × $6 = $24. Park entry: 4 × $8 = $32. Picnic: $30. Total: $86. We pack a picnic instead of buying lunch, so there is $14 left for emergencies."],
        ["thanks", 1, 12, "🙏", "A Prayer of Thanks", "Create your own short prayer of thanks for today.", ["I thanked God for something real", "I thought of another person", "I used my own words"], "Dear God, thank you for my sister and for the sunshine today. Please help my friend who is sick. Amen.", "faith"],
        ["samaritan", 1, 12, "🤝", "Today's Good Samaritan", "In Luke 10:25-37, a stranger stops to help a hurt man when others walk by. Tell a story like it that could happen at your school.", ["Someone needed help", "Someone unexpected helped", "I said what we can learn"], "Leo dropped his lunch and people laughed. Mia, who barely knew him, shared hers. We can be kind to anyone, not only our friends.", "faith"],
        ["steward", 1, 12, "🌍", "Caring for Creation", "Choose one thing your family could do this week to care for God's creation. Make a plan.", ["I chose one clear action", "I said who will do what", "I said why it matters"], "We will walk to church on Sunday. I will remind everyone after breakfast. Using the car less keeps the air cleaner.", "faith"],
        ["saint", 1, 12, "😇", "A Saint to Follow", "Choose a saint or a holy person you admire. What did they do, and how could you be like them?", ["I named the person", "I said something they did", "I said how I could be like them"], "Saint Teresa of Calcutta cared for people who were poor and sick. I could visit my neighbour who lives alone.", "faith"]
    ];

    const CSS = `
    #trail-quest-modal{position:fixed;inset:0;z-index:55;background:rgba(2,6,23,.9);display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow-y:auto}
    #trail-quest-modal.hidden{display:none}
    .tq-card{width:100%;max-width:560px;margin:auto;padding:18px;color:#f8fafc}
    .tq-card>*+*{margin-top:12px}
    .tq-title{font-family:'Fredoka',sans-serif;font-weight:700;font-size:22px;line-height:1.2;color:#fcd34d}
    .tq-text{font-size:16px;line-height:1.5;font-weight:600}
    .tq-small{font-size:13px;line-height:1.45;color:#cbd5e1;font-weight:600}
    .tq-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .tq-pick{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:14px;min-height:76px}
    .tq-pick b{display:block;font-family:'Fredoka',sans-serif;font-size:17px;color:#fff}
    .tq-pick i{font-style:normal;font-size:34px;line-height:1}
    .tq-card .gchip,.tq-card .gbtn{min-height:44px}
    .tq-gap{position:relative;height:58px;border:2px dashed rgba(253,230,138,.75);border-radius:8px;background:linear-gradient(#0c4a6e,#075985);display:flex;overflow:hidden}
    .tq-plank{height:100%;flex:none;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;color:#1c1008;border-right:2px solid #3b2410;overflow:hidden;white-space:nowrap}
    .tq-banks{display:flex;align-items:flex-end;gap:6px}
    .tq-banks>span{font-size:28px;line-height:1.1;width:34px;text-align:center;flex:none}
    .tq-banks>div{flex:1;min-width:0}
    .tq-walker{position:relative;height:34px}
    .tq-walker span{position:absolute;left:0;font-size:28px;transition:left 1.4s ease-in-out}
    .tq-tray{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:8px}
    .tq-tray button{border:0;border-radius:10px;min-height:52px;font-weight:800;font-size:17px;color:#1c1008;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.4)}
    .tq-tray button:disabled{opacity:.4}
    .tq-marbles{display:flex;flex-wrap:wrap;gap:5px;min-height:26px}
    .tq-m{width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:800}
    .tq-m.r{background:#f87171;color:#450a0a}.tq-m.b{background:#60a5fa;color:#082f49}
    .tq-bags{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
    .tq-bags button{padding:10px 6px;text-align:center;font-weight:800;font-size:13px}
    .tq-bags .tq-marbles{justify-content:center;gap:3px;margin-top:6px}
    .tq-bags .tq-m{width:16px;height:16px;font-size:9px}
    .tq-area{width:100%;min-height:130px;font-size:17px;line-height:1.5;resize:vertical}
    .tq-check{display:flex;gap:10px;align-items:center;min-height:44px;font-size:15px;font-weight:700;cursor:pointer}
    .tq-check input{width:22px;height:22px;flex:none;accent-color:#10b981}
    .tq-good{background:rgba(16,185,129,.18);border:1px solid rgba(52,211,153,.6);border-radius:14px;padding:12px;font-weight:700;line-height:1.5}
    .tq-entry{white-space:pre-wrap;overflow-wrap:anywhere}
    @media (prefers-reduced-motion:reduce){.tq-walker span{transition:none}}`;

    let session = null;

    function el(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        if (tag === "button") n.type = "button";
        return n;
    }
    function rand(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
    function pick(list) { return list[rand(0, list.length - 1)]; }
    function read(key, fallback) {
        try { const v = JSON.parse(localStorage.getItem(key)); return v === null ? fallback : v; } catch (e) { return fallback; }
    }
    function write(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
    }
    function sfx(name) { if (session && session.sfx) session.sfx(name); }

    function getModal() {
        let m = document.getElementById("trail-quest-modal");
        if (m) return m;
        const style = el("style");
        style.textContent = CSS;
        document.head.appendChild(style);
        m = el("div", "hidden");
        m.id = "trail-quest-modal";
        m.setAttribute("role", "dialog");
        m.setAttribute("aria-modal", "true");
        m.setAttribute("aria-label", "Trail Quest");
        document.body.appendChild(m);
        return m;
    }

    function newCard(title) {
        const m = getModal();
        m.innerHTML = "";
        m.classList.remove("hidden");
        const card = el("div", "gp-modal tq-card");
        const h = el("h2", "tq-title", title);
        h.tabIndex = -1;
        h.style.outline = "none";
        card.appendChild(h);
        m.appendChild(card);
        m.scrollTop = 0;
        h.focus({ preventScroll: true });
        return card;
    }

    function readAloudButton(text) {
        const b = el("button", "gchip", "🔊 Read to me");
        if (!("speechSynthesis" in window)) b.style.display = "none";
        b.onclick = function () {
            try {
                window.speechSynthesis.cancel();
                const u = new SpeechSynthesisUtterance(text);
                u.rate = 0.92;
                window.speechSynthesis.speak(u);
            } catch (e) {}
        };
        return b;
    }
    function quiet() { try { window.speechSynthesis.cancel(); } catch (e) {} }

    function finish() {
        const s = session;
        if (!s) return;
        session = null;
        quiet();
        stopRecording(true);
        getModal().classList.add("hidden");
        getModal().innerHTML = "";
        s.onDone(REWARD);
    }

    function addFinish(card) {
        sfx("correct");
        const b = el("button", "gbtn gbtn-green", "Collect +" + REWARD + " 💎 and continue →");
        b.id = "tq-finish";
        b.style.width = "100%";
        b.onclick = finish;
        card.appendChild(b);
        b.scrollIntoView({ block: "nearest" });
    }

    /* ---------------- 1. Choose a quest ---------------- */
    function openTrailQuest(player, options, onDone) {
        const grade = Math.max(1, Math.min(12, Number(options.grade) || 4));
        session = { player: player, grade: grade, source: options.source || "all", sfx: options.sfx, onDone: onDone };
        const count = read(USED_KEY, {}).n || 0;
        const buildNext = count % 2 === 0;
        const card = newCard("🎒 Trail Quest!");
        card.appendChild(el("p", "tq-text", "Time for something different. Pick one:"));
        const prompt = nextPrompt();
        [[buildNext ? "🌉" : "🔴", buildNext ? "Bridge Builder" : "Mystery Bag",
            buildNext ? "Choose planks that fit the gap exactly." : "Run an experiment and use the evidence.",
            function () { markUsed(null); (buildNext ? bridge : mysteryBag)(); }, "tq-hands"],
         [prompt[3], prompt[4], "Write it, say it, or do it on paper.", function () { markUsed(prompt[0]); words(prompt); }, "tq-words"]
        ].forEach(function (o) {
            const b = el("button", "gchoice tq-pick");
            b.id = o[4];
            b.appendChild(el("i", "", o[0]));
            const t = el("span", "tq-small");
            t.appendChild(el("b", "", o[1]));
            t.appendChild(document.createTextNode(o[2]));
            b.appendChild(t);
            b.onclick = o[3];
            card.appendChild(b);
        });
        card.appendChild(el("p", "tq-small", "There is no losing here. Finishing either one earns " + REWARD + " 💎."));
    }

    function nextPrompt() {
        const fits = PROMPTS.filter(function (p) {
            const faith = p[8] === "faith";
            if (session.source === "catholic") return faith;
            if (session.source === "public" && faith) return false;
            return session.grade >= p[1] && session.grade <= p[2];
        });
        const used = read(USED_KEY, {}).ids || [];
        const fresh = fits.filter(function (p) { return used.indexOf(p[0]) === -1; });
        if (fresh.length) return pick(fresh);
        // All used: take from the half used longest ago
        fits.sort(function (a, b) { return used.indexOf(a[0]) - used.indexOf(b[0]); });
        return pick(fits.slice(0, Math.ceil(fits.length / 2)));
    }
    function markUsed(id) {
        const u = read(USED_KEY, {});
        const ids = (u.ids || []).filter(function (x) { return x !== id; });
        if (id) ids.push(id);
        write(USED_KEY, { n: (u.n || 0) + 1, ids: ids });
    }

    /* ---------------- 2. Bridge Builder ---------------- */
    function gcd(a, b) { return b ? gcd(b, a % b) : a; }
    function fraction(n, d) {
        const g = gcd(n, d);
        return d / g === 1 ? String(n / g) : (n / g) + "/" + (d / g);
    }
    function makeBridge(grade) {
        // Sizes are whole numbers of equal small units, so the maths is always exact
        const f = function (d) { return function (n) { return fraction(n, d); }; };
        const set = grade <= 2 ? { whole: 1, sizes: [1, 2, 3, 4, 5], label: String, max: 10, unit: " steps" }
            : grade <= 4 ? { whole: 8, sizes: [1, 2, 4], label: f(8), max: 8, unit: " m" }
            : grade <= 6 ? { whole: 12, sizes: [1, 2, 3, 4, 6], label: f(12), max: 12, unit: " m" }
            : { whole: 20, sizes: [1, 2, 4, 5, 10], max: 20, unit: " m", label: function (n) {
                return { 1: "0.05", 2: "10%", 4: "1/5", 5: "25%", 10: "0.5" }[n] || String(n / 20);
            } };
        let plan, total;
        do {
            plan = Array.from({ length: grade <= 2 ? rand(2, 3) : rand(3, 4) }, function () { return pick(set.sizes); });
            total = plan.reduce(function (a, b) { return a + b; }, 0);
        } while (total > set.max || total < set.max / 2 || new Set(plan).size < 2 || set.sizes.indexOf(total) !== -1);
        return { set: set, plan: plan, total: total, limit: plan.length + 1,
            gapLabel: (grade >= 7 ? String(total / 20) : set.label(total)) + set.unit };
    }

    function bridge() {
        const g = makeBridge(session.grade);
        const colours = { 0: "#fbbf24", 1: "#fb923c", 2: "#a3e635", 3: "#5eead4", 4: "#f0abfc" };
        const laid = [];
        const task = "The gap is " + g.gapLabel + " wide. Fill it exactly, using at least 2 different sizes and no more than " + g.limit + " planks.";
        const card = newCard("🌉 Bridge Builder");
        card.appendChild(el("p", "tq-text", task));
        if (session.grade >= 7) card.appendChild(el("p", "tq-small", "Percents are parts of 1 metre, so 10% is 0.1 m."));
        const walker = el("div", "tq-walker");
        const owl = el("span", "", "🦉");
        walker.appendChild(owl);
        card.appendChild(walker);
        const banks = el("div", "tq-banks"), mid = el("div"), gap = el("div", "tq-gap");
        gap.id = "tq-gap";
        banks.appendChild(el("span", "", "🌲"));
        mid.appendChild(gap);
        banks.appendChild(mid);
        banks.appendChild(el("span", "", "🏕️"));
        card.appendChild(banks);
        const msg = el("p", "tq-small", "Tap a plank to lay it down.");
        msg.setAttribute("aria-live", "polite");
        card.appendChild(msg);
        const tray = el("div", "tq-tray");
        g.set.sizes.forEach(function (n, i) {
            const b = el("button", "", g.set.label(n));
            b.style.background = colours[i];
            b.dataset.size = n;
            b.setAttribute("aria-label", "Lay a plank of " + g.set.label(n));
            b.onclick = function () { lay(n); };
            tray.appendChild(b);
        });
        card.appendChild(tray);
        const tools = el("div", "tq-row");
        const undo = el("button", "gchip", "↩️ Take one back");
        undo.id = "tq-undo";
        undo.onclick = function () { laid.pop(); draw(); msg.textContent = "Try another plank."; };
        const clear = el("button", "gchip", "🧹 Start over");
        clear.onclick = function () { laid.length = 0; draw(); msg.textContent = "All clear. Try a new plan."; };
        tools.appendChild(undo);
        tools.appendChild(clear);
        tools.appendChild(readAloudButton(task));
        card.appendChild(tools);

        function sum() { return laid.reduce(function (a, b) { return a + b; }, 0); }
        function draw() {
            gap.innerHTML = "";
            laid.forEach(function (n) {
                const p = el("div", "tq-plank", g.set.label(n));
                p.style.width = (n / g.total * 100) + "%";
                p.style.background = colours[g.set.sizes.indexOf(n)];
                gap.appendChild(p);
            });
        }
        function lay(n) {
            if (laid.length >= g.limit) { msg.textContent = "You have used all " + g.limit + " planks. Take one back and try a bigger one."; return; }
            if (sum() + n > g.total) { msg.textContent = "That plank is too long for the space left."; sfx("wrong"); return; }
            laid.push(n);
            sfx("step");
            draw();
            if (sum() < g.total) { msg.textContent = laid.length + " of " + g.limit + " planks used. Keep going!"; return; }
            if (new Set(laid).size < 2) { msg.textContent = "It fits! But you need at least 2 different sizes. Swap some planks."; return; }
            tray.remove();
            tools.remove();
            owl.style.left = "calc(100% - 34px)";
            msg.remove();
            const good = el("div", "tq-good", "🎉 The owl can cross! " + laid.map(g.set.label).join(" + ") + " = " + g.gapLabel.trim());
            card.appendChild(good);
            addFinish(card);
        }
    }

    /* ---------------- 3. Mystery Bag ---------------- */
    function marbles(red, blue) {
        const w = el("div", "tq-marbles");
        for (let i = 0; i < red + blue; i++) w.appendChild(el("span", "tq-m " + (i < red ? "r" : "b"), i < red ? "R" : "B"));
        return w;
    }
    function mysteryBag() {
        const reds = session.grade <= 2 ? [1, 5, 9] : session.grade <= 6 ? [2, 5, 8] : [3, 5, 7];
        const secret = pick(reds);
        const need = 10, most = 60;
        let red = 0, total = 0;
        const task = "One of these three bags is hidden. Pull out a marble, look, and put it back. Use your results to work out which bag it is.";
        const card = newCard("🔴 Mystery Bag");
        card.appendChild(el("p", "tq-text", task));
        const results = el("div", "gp-section");
        const tally = el("p", "tq-text", "No marbles pulled yet.");
        tally.id = "tq-tally";
        tally.setAttribute("aria-live", "polite");
        const strip = el("div", "tq-marbles");
        results.appendChild(tally);
        results.appendChild(strip);
        card.appendChild(results);
        const tools = el("div", "tq-row");
        const one = el("button", "gbtn gbtn-blue", "Pull 1");
        const ten = el("button", "gbtn gbtn-blue", "Pull 10");
        one.id = "tq-pull1"; ten.id = "tq-pull10";
        one.onclick = function () { pull(1); };
        ten.onclick = function () { pull(10); };
        tools.appendChild(one);
        tools.appendChild(ten);
        tools.appendChild(readAloudButton(task));
        card.appendChild(tools);
        const ask = el("p", "tq-small", "Pull at least " + need + " marbles before you decide. More marbles means better evidence.");
        card.appendChild(ask);
        const bags = el("div", "tq-bags");
        reds.forEach(function (r) {
            const b = el("button", "gchoice", r + " red, " + (10 - r) + " blue");
            b.appendChild(marbles(r, 10 - r));
            b.disabled = true;
            b.style.opacity = ".55";
            b.dataset.red = r;
            b.onclick = function () { decide(r); };
            bags.appendChild(b);
        });
        card.appendChild(bags);

        function pull(n) {
            for (let i = 0; i < n && total < most; i++) {
                const isRed = Math.random() * 10 < secret;
                total++;
                if (isRed) red++;
                strip.appendChild(el("span", "tq-m " + (isRed ? "r" : "b"), isRed ? "R" : "B"));
                if (strip.children.length > 20) strip.firstChild.remove();
            }
            sfx("step");
            tally.textContent = "Red: " + red + "   Blue: " + (total - red) + "   Total: " + total;
            if (total >= need) {
                ask.textContent = total < 20 ? "You can choose now, or pull more to be surer." : "Which bag matches your results best?";
                Array.from(bags.children).forEach(function (b) { b.disabled = false; b.style.opacity = "1"; });
            }
            if (total >= most) one.disabled = ten.disabled = true;
        }
        function decide(guess) {
            // The best-supported bag is the one closest to the share of red marbles pulled
            const share = red / total * 10;
            const near = function (r) { return Math.abs(r - share); };
            const best = Math.min.apply(null, reds.map(near));
            const supported = near(guess) - best < 1e-9;
            tools.remove();
            ask.remove();
            bags.remove();
            const found = "You pulled " + red + " red out of " + total + ". ";
            const truth = "The bag has " + secret + " red and " + (10 - secret) + " blue.";
            let text;
            if (guess === secret) text = "🎉 " + found + truth + (supported ? " Your evidence led you to it!" : " You got it, though your results pointed to a different bag. That was a lucky guess!");
            else if (supported) text = "🔎 " + found + truth + " Your thinking was good! Your choice matched your results. Small samples can fool us, so scientists test many times.";
            else text = "🔎 " + found + truth + " Next time, compare your share of red with each bag. In 10 pulls, a bag with " + secret + " red gives about " + secret + " red.";
            card.appendChild(el("div", "tq-good", text));
            addFinish(card);
        }
    }

    /* ---------------- 4. Own words: type, say, or paper ---------------- */
    // A first suggestion only. The child can always switch, and their last choice wins.
    function suggestMode() {
        const saved = read(MODE_KEY, null);
        if (saved === "type" || saved === "say" || saved === "paper") return saved;
        if (session.grade <= 2) return "say";
        const hasMouse = window.matchMedia && window.matchMedia("(any-pointer: fine)").matches;
        return hasMouse ? "type" : "say";
    }

    function words(p) {
        const card = newCard(p[3] + " " + p[4]);
        card.appendChild(el("p", "tq-text", p[5]));
        const modes = el("div", "tq-row");
        const area = el("div");
        const holder = {};
        [["type", "⌨️ Type"], ["say", "🎙️ Say it"], ["paper", "✏️ Paper"]].forEach(function (m) {
            const b = el("button", "gchip", m[1]);
            b.id = "tq-mode-" + m[0];
            b.onclick = function () { setMode(m[0], true); };
            holder[m[0]] = b;
            modes.appendChild(b);
        });
        modes.appendChild(readAloudButton(p[5] + " Remember: " + p[6].join(". ")));
        card.appendChild(modes);
        card.appendChild(area);

        const box = el("textarea", "ginput tq-area");
        box.id = "tq-text";
        box.maxLength = 3000;
        box.setAttribute("aria-label", "Your answer");
        box.placeholder = "Start here. Spelling does not have to be perfect.";
        const listTitle = el("p", "tq-small", "When you finish, tick what you did:");
        card.appendChild(listTitle);
        const list = el("div");
        const boxes = p[6].map(function (t) {
            const l = el("label", "tq-check");
            const c = el("input");
            c.type = "checkbox";
            c.onchange = update;
            l.appendChild(c);
            l.appendChild(el("span", "", t));
            list.appendChild(l);
            return c;
        });
        card.appendChild(list);
        const done = el("button", "gbtn gbtn-gold", "I'm done!");
        done.id = "tq-done";
        done.style.width = "100%";
        card.appendChild(done);
        const why = el("p", "tq-small", "");
        why.id = "tq-why";
        why.setAttribute("aria-live", "polite");
        card.appendChild(why);
        const minWords = session.grade <= 3 ? 5 : session.grade <= 6 ? 12 : 20;
        let mode = "type";

        function wordCount() { return (box.value.trim().match(/\S+/g) || []).length; }
        function update() {
            const ticks = boxes.filter(function (c) { return c.checked; }).length;
            const short = mode === "type" ? minWords - wordCount() : 0;
            done.disabled = ticks < boxes.length || short > 0;
            why.textContent = short > 0 ? (short === 1 ? "1 more word to go." : short + " more words to go.")
                : ticks < boxes.length ? "Missing something on the list? Add it, then tick it." : "";
        }
        function setMode(next, remember) {
            stopRecording(true);
            mode = next;
            if (remember) write(MODE_KEY, next);
            Object.keys(holder).forEach(function (k) {
                holder[k].classList.toggle("is-selected", k === next);
                holder[k].setAttribute("aria-pressed", String(k === next));
            });
            area.innerHTML = "";
            if (next === "type") area.appendChild(box);
            else if (next === "say") sayPanel(area);
            else area.appendChild(el("p", "tq-text gp-section", "Grab paper and a pencil. Write, draw or build your answer, then come back and check the list."));
            update();
        }
        box.oninput = update;
        done.onclick = function () {
            stopRecording(true);
            quiet();
            let saved = false;
            if (mode === "type") {
                const j = read(JOURNAL_KEY, []);
                j.push({ d: new Date().toISOString().slice(0, 10), n: (session.player && session.player.name) || "Explorer", t: p[4], x: box.value.trim() });
                saved = write(JOURNAL_KEY, j.slice(-60));
            }
            [modes, area, listTitle, list, done, why].forEach(function (n) { n.remove(); });
            if (mode === "type") card.appendChild(el("p", "tq-text gp-section tq-entry", box.value.trim()));
            card.appendChild(el("div", "tq-good", "🌟 Nice work! Here is one way someone could answer. Yours can be different: \"" + p[7] + "\""));
            card.appendChild(el("p", "tq-small", "Think about it: what is one thing you like about your answer?" + (saved ? " It is saved in your Trail Journal on this device." : "")));
            addFinish(card);
        };
        setMode(suggestMode(), false);
    }

    /* Voice: recorded in memory only, never uploaded or saved */
    let rec = null;
    function stopRecording(discard) {
        if (!rec) return;
        const r = rec;
        clearInterval(r.timer);
        if (discard) {
            rec = null;
            r.cancelled = true;
            if (r.url) URL.revokeObjectURL(r.url);
        }
        if (r.recorder && r.recorder.state !== "inactive") { try { r.recorder.stop(); } catch (e) {} }
        if (r.stream) r.stream.getTracks().forEach(function (t) { t.stop(); });
    }
    function sayPanel(area) {
        const wrap = el("div", "gp-section");
        wrap.appendChild(el("p", "tq-text", "Say your answer out loud to someone near you, or record it and listen back."));
        const canRecord = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
        const row = el("div", "tq-row");
        row.style.marginTop = "10px";
        const b = el("button", "gbtn gbtn-blue", "🔴 Record");
        b.id = "tq-record";
        const note = el("p", "tq-small", canRecord ? "Your recording is never sent or saved. It is deleted when you finish." : "Recording does not work in this browser, so say it to someone instead.");
        note.style.marginTop = "8px";
        const player = el("audio");
        player.controls = true;
        player.id = "tq-audio";
        player.style.cssText = "display:none;width:100%;margin-top:10px";
        if (canRecord) row.appendChild(b);
        wrap.appendChild(row);
        wrap.appendChild(player);
        wrap.appendChild(note);
        area.appendChild(wrap);
        b.onclick = function () {
            if (rec && rec.recorder && rec.recorder.state === "recording") { stopRecording(false); return; }
            stopRecording(true);
            quiet();
            player.pause();
            player.style.display = "none";
            const mine = rec = { chunks: [] };
            b.disabled = true;
            navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
                b.disabled = false;
                if (mine.cancelled) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
                mine.stream = stream;
                mine.recorder = new MediaRecorder(stream);
                mine.recorder.ondataavailable = function (e) { if (e.data && e.data.size) mine.chunks.push(e.data); };
                mine.recorder.onstop = function () {
                    if (mine.cancelled) return;
                    mine.url = URL.createObjectURL(new Blob(mine.chunks, { type: mine.recorder.mimeType }));
                    player.src = mine.url;
                    player.style.display = "block";
                    b.textContent = "🔴 Record again";
                };
                mine.recorder.start();
                let left = MAX_RECORD_SECONDS;
                b.textContent = "⏹️ Stop (" + left + ")";
                mine.timer = setInterval(function () {
                    left--;
                    if (left <= 0) stopRecording(false);
                    else b.textContent = "⏹️ Stop (" + left + ")";
                }, 1000);
            }).catch(function () {
                if (rec === mine) stopRecording(true);
                b.disabled = false;
                b.style.display = "none";
                note.textContent = "The microphone is not available, and that is fine. Say your answer to someone near you instead.";
            });
        };
    }

    /* ---------------- 5. Trail Journal (typed answers, this browser only) ---------------- */
    function openTrailJournal() {
        if (session) return;
        const list = read(JOURNAL_KEY, []);
        const card = newCard("📓 Trail Journal");
        card.appendChild(el("p", "tq-small", "Typed quest answers, newest first. They are kept only in this browser."));
        if (!list.length) card.appendChild(el("p", "tq-text", "Nothing here yet. Typed answers from Trail Quests will appear here."));
        list.slice().reverse().forEach(function (e) {
            const s = el("div", "gp-section");
            s.appendChild(el("p", "tq-small", e.d + " · " + e.n + " · " + e.t));
            s.appendChild(el("p", "tq-text tq-entry", e.x));
            card.appendChild(s);
        });
        const row = el("div", "tq-row");
        const close = el("button", "gbtn gbtn-green", "Close");
        close.id = "tq-journal-close";
        close.onclick = function () { getModal().classList.add("hidden"); };
        row.appendChild(close);
        if (list.length) {
            const wipe = el("button", "gchip", "Delete all entries");
            wipe.onclick = function () {
                if (wipe.dataset.sure) { write(JOURNAL_KEY, []); openTrailJournal(); return; }
                wipe.dataset.sure = "1";
                wipe.textContent = "Tap again to delete them all";
            };
            row.appendChild(wipe);
        }
        card.appendChild(row);
    }

    window.openTrailQuest = openTrailQuest;
    window.openTrailJournal = openTrailJournal;
    window._trailQuestTest = { makeBridge: makeBridge, prompts: PROMPTS };
})();
