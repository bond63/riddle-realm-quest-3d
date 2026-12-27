/* ============================================================================
   THE RIDDLE REALM QUEST 3D — GRADES 1–12 CURRICULUM ROUTER & GENERATORS
   File: curriculum-generators.js (Flat Modular Build · Fix 6 Batch 1 + Clean Padding)
   Combines:
   - All 518 verified Grades 1–12 Ontario Public & Catholic questions from
     curriculum-bank.js (window.ALL_CURRICULUM)
   - Expanded unique Wilderness Riddles (16), Ontario Ecology (14), Canadian
     Atlas (14), and Trail Scramble Words (36) — tracked in persistent shuffle-bags
   - Parametric Grades 1–12 Ontario Math Generators tracked by number signature
   - Clean numeric/word distractor generation (zero "(1)" / "(2)" answer padding)
   - Honest unique-content count reporting via window.getUniqueQuestionCounts()
   ============================================================================ */

(function initCurriculumEngine() {
    "use strict";

    const PROCEDURAL_POOLS = {};
    const TOTAL_LEVELS = 32;
    const QUESTION_HISTORY_STORAGE_KEY = "riddle_realm_question_history_v1";
    const MAX_PERSISTED_HISTORY = 2400;

    const persistentSeenKeys = new Set();
    const shuffleBags = {};
    let SCRAMBLE_CATALOG = [];
    const SCRAMBLE_GRADES = [[1, 2], [3, 4], [4, 8], [5, 12], [6, 12]];
    let RIDDLE_CATALOG = [];
    let ECO_CATALOG = [];
    let ATLAS_CATALOG = [];
    let catalogsBuilt = false;
    let sessionSeed = ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    let sessionPrng = null;

    /* ------------------------------------------------------------------------
       1. FISHER-YATES UNBIASED SHUFFLE & DETERMINISTIC PRNG
       ------------------------------------------------------------------------ */
    function fisherYatesShuffle(arr, rng) {
        const rand = rng || Math.random;
        const copy = Array.isArray(arr) ? arr.slice() : [];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    function stringHash(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function makeSeededRng(seedNum) {
        let s = (seedNum >>> 0) || 123456789;
        return function () {
            s = (Math.imul(1664525, s) + 1013904223) >>> 0;
            return s / 4294967296;
        };
    }

    function reseedSessionShuffle() {
        sessionSeed = ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff) ^ Math.imul(sessionSeed || 7, 1664525)) >>> 0;
        sessionPrng = makeSeededRng(sessionSeed || 987654321);
    }

    function sessionRandom() {
        if (!sessionPrng) reseedSessionShuffle();
        return (sessionPrng() + Math.random()) % 1;
    }

    /* ------------------------------------------------------------------------
       1B. DEVICE-PERSISTENT QUESTION HISTORY (SURVIVES RESTARTS & NEW GAMES)
       ------------------------------------------------------------------------ */
    function loadPersistentQuestionHistory() {
        try {
            const raw = localStorage.getItem(QUESTION_HISTORY_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    parsed.forEach(function (k) {
                        if (typeof k === "string" && k.length > 0) persistentSeenKeys.add(k);
                    });
                }
            }
        } catch (e) {}
        return persistentSeenKeys;
    }

    function savePersistentQuestionHistory() {
        try {
            let list = Array.from(persistentSeenKeys);
            if (list.length > MAX_PERSISTED_HISTORY) {
                list = list.slice(list.length - MAX_PERSISTED_HISTORY);
            }
            localStorage.setItem(QUESTION_HISTORY_STORAGE_KEY, JSON.stringify(list));
        } catch (e) {}
    }

    function syncSeenQuestionsWithHistory(targetSet) {
        loadPersistentQuestionHistory();
        const gs = window.gameState;
        const activeSet = (targetSet && typeof targetSet.add === "function")
            ? targetSet
            : ((gs && gs.seenQuestionKeys && typeof gs.seenQuestionKeys.add === "function") ? gs.seenQuestionKeys : new Set());

        activeSet.forEach(function (k) {
            if (typeof k === "string" && k.length > 0) persistentSeenKeys.add(k);
        });
        persistentSeenKeys.forEach(function (k) {
            activeSet.add(k);
        });
        savePersistentQuestionHistory();
        return activeSet;
    }

    function hasSeenQuestionKey(key) {
        if (!key) return false;
        if (persistentSeenKeys.has(key)) return true;
        const gs = window.gameState;
        if (gs && gs.seenQuestionKeys && typeof gs.seenQuestionKeys.has === "function" && gs.seenQuestionKeys.has(key)) {
            persistentSeenKeys.add(key);
            return true;
        }
        return false;
    }

    function recordSeenQuestionKey(key) {
        if (!key) return;
        persistentSeenKeys.add(key);
        const gs = window.gameState;
        if (gs) {
            if (!gs.seenQuestionKeys || typeof gs.seenQuestionKeys.add !== "function") {
                gs.seenQuestionKeys = new Set();
            }
            gs.seenQuestionKeys.add(key);
        }
        savePersistentQuestionHistory();
    }

    function clearSpecificHistoryKeys(keysArray) {
        const gs = window.gameState;
        keysArray.forEach(function (k) {
            persistentSeenKeys.delete(k);
            if (gs && gs.seenQuestionKeys && typeof gs.seenQuestionKeys.delete === "function") {
                gs.seenQuestionKeys.delete(k);
            }
        });
        savePersistentQuestionHistory();
    }

    // When a pool runs dry, free only the half seen longest ago. The newest half stays
    // blocked, so a question can never come straight back after a restart.
    function releaseOldestSeen(keys) {
        const wanted = new Set(keys);
        const oldestFirst = Array.from(persistentSeenKeys).filter(function (k) { return wanted.has(k); });
        clearSpecificHistoryKeys(oldestFirst.slice(0, Math.max(1, Math.ceil(oldestFirst.length / 2))));
    }

    function resetPersistentQuestionHistory() {
        persistentSeenKeys.clear();
        Object.keys(shuffleBags).forEach(function (k) { delete shuffleBags[k]; });
        const gs = window.gameState;
        if (gs && gs.seenQuestionKeys && typeof gs.seenQuestionKeys.clear === "function") {
            gs.seenQuestionKeys.clear();
        }
        reseedSessionShuffle();
        try { localStorage.removeItem(QUESTION_HISTORY_STORAGE_KEY); } catch (e) {}
    }

    function getSeenQuestionHistoryCount() {
        loadPersistentQuestionHistory();
        return persistentSeenKeys.size;
    }

    loadPersistentQuestionHistory();
    reseedSessionShuffle();

    const FALLBACK_WORD_DISTRACTORS = [
        "WATERSHED", "TRAILHEAD", "LIMESTONE", "TRIBUTARY",
        "PENINSULA", "EVERGREEN", "TOPOGRAPHY", "BIODIVERSITY"
    ];

    function uniqueOptions(correct, candidates) {
        const corr = String(correct);
        const set = new Set([corr]);
        const out = [corr];
        for (let i = 0; i < candidates.length && out.length < 4; i++) {
            const c = String(candidates[i]);
            if (c && !set.has(c)) {
                set.add(c);
                out.push(c);
            }
        }
        // Clean numeric padding (preserves units like " m", " m²", "°C", " hours" and never adds "(1)")
        const numMatch = corr.match(/^(\$?)(-?\d+(?:\.\d+)?)(.*)$/);
        if (numMatch) {
            const prefix = numMatch[1];
            const baseNum = parseFloat(numMatch[2]);
            const suffix = numMatch[3];
            const decimals = (numMatch[2].split(".")[1] || "").length;
            const allowNegative = baseNum < 0 || suffix.indexOf("°C") !== -1;
            const offsets = [1, -1, 2, -2, 3, -3, 4, 5, 6, 8, 10, 12];
            for (let k = 0; k < offsets.length && out.length < 4; k++) {
                const val = baseNum + offsets[k];
                if (!allowNegative && val < 0) continue;
                const formatted = prefix + (decimals > 0 ? val.toFixed(decimals) : String(Math.round(val))) + suffix;
                if (!set.has(formatted)) {
                    set.add(formatted);
                    out.push(formatted);
                }
            }
        }
        // Clean word fallback if still under 4 choices
        for (let w = 0; w < FALLBACK_WORD_DISTRACTORS.length && out.length < 4; w++) {
            const fw = FALLBACK_WORD_DISTRACTORS[w];
            if (!set.has(fw)) {
                set.add(fw);
                out.push(fw);
            }
        }
        return out;
    }

    /* ------------------------------------------------------------------------
       2. GRADE 1–12 & PARENT TOPIC LOCK HELPERS
       ------------------------------------------------------------------------ */
    function gradeForBand(band) {
        return band === "6-8" ? 2 : (band === "12+" ? 7 : 4);
    }

    function bandForGrade(g) {
        return g <= 3 ? "6-8" : (g <= 6 ? "9-11" : "12+");
    }

    function getPlayerGrade(p) {
        const gs = window.gameState || { ageBand: "9-11" };
        if (!p) return 4;
        if (!Number.isInteger(p.grade)) p.grade = gradeForBand(gs.ageBand);
        return p.grade;
    }

    function getEffectiveGrade(p) {
        return Math.max(1, Math.min(12, getPlayerGrade(p) + (p && p.challenge ? p.challenge : 0)));
    }

    function getPlayerBand(p) {
        return bandForGrade(getEffectiveGrade(p));
    }

    function isTopicLocked(p) {
        return Boolean(p && p.topicLock && Array.isArray(p.lockedTopics) && p.lockedTopics.length > 0);
    }

    function curriculumTopicKey(q) {
        return (q.subject || "general") + "|" + (q.topic || "");
    }

    function curriculumTopicLabel(key) {
        const parts = String(key || "").split("|");
        const s = parts[0];
        const t = parts[1] || "";
        const map = window.SUBJECT_INFO || {};
        const info = map[s] || map.general || { label: "Trail Puzzles", icon: "🧩" };
        return t ? (info.label + " · " + t) : (info.icon + " " + info.label);
    }

    function isTrackAllowed(q) {
        const gs = window.gameState || { curriculumTrack: "all" };
        if (gs.curriculumTrack === "catholic") return q.track === "catholic";
        if (gs.curriculumTrack === "public") {
            return q.track !== "catholic" && q.subject !== "re" && q.subject !== "fle" && q.kind !== "faith";
        }
        return true;
    }

    function getLockableTopics(p) {
        const g = getEffectiveGrade(p);
        const bank = window.ALL_CURRICULUM || [];
        const keys = new Map();
        bank.filter(function (q) {
            return Math.abs(q.grade - g) <= 1 && isTrackAllowed(q);
        }).forEach(function (q) {
            const k = curriculumTopicKey(q);
            keys.set(k, (keys.get(k) || 0) + 1);
        });
        return Array.from(keys.entries()).sort(function (a, b) {
            return a[0].localeCompare(b[0]);
        });
    }

    function getCurriculumBank(player) {
        const gs = window.gameState || { players: [], currentTurnIndex: 0 };
        const p = player || gs.players[gs.currentTurnIndex];
        const bank = window.ALL_CURRICULUM || [];
        if (!p) return [];
        const g = getEffectiveGrade(p);
        if (isTopicLocked(p)) {
            return bank.filter(function (q) {
                return Math.abs(q.grade - g) <= 1 && isTrackAllowed(q) && p.lockedTopics.indexOf(curriculumTopicKey(q)) !== -1;
            });
        }
        return bank.filter(function (q) {
            return q.grade === g && isTrackAllowed(q);
        });
    }

    function isPilotEligible(player) {
        const g = getEffectiveGrade(player);
        const bank = window.ALL_CURRICULUM || [];
        return bank.some(function (q) {
            return Math.abs(q.grade - g) <= 1 && isTrackAllowed(q);
        });
    }

    /* ------------------------------------------------------------------------
       3. UNIQUE WRITTEN CATALOGS (Riddles, Scrambles, Ontario Ecology, Atlas)
       ------------------------------------------------------------------------ */
    function makeHardScrambleWord(word) {
        const letters = word.split("");
        let shuffled = letters.slice();
        for (let attempt = 0; attempt < 20; attempt++) {
            shuffled = fisherYatesShuffle(letters, sessionRandom);
            if (shuffled.join("") !== word && shuffled[0] !== word[0]) break;
        }
        return shuffled.join(" · ");
    }

    function buildNearMissScrambleDistractors(targetWord) {
        const picks = new Set();
        const letters = targetWord.split("");
        const positions = [];
        for (let i = 2; i < letters.length - 3; i++) {
            if (letters[i] !== letters[i + 1]) positions.push(i);
        }
        for (let tries = 0; picks.size < 3 && tries < 40 && positions.length > 0; tries++) {
            const idx = positions[Math.floor(sessionRandom() * positions.length)];
            const copy = letters.slice();
            const tmp = copy[idx];
            copy[idx] = copy[idx + 1];
            copy[idx + 1] = tmp;
            const variant = copy.join("");
            if (variant !== targetWord) picks.add(variant);
        }
        return Array.from(picks);
    }

    function buildExpandedLevelPools() {
        if (catalogsBuilt) return;
        catalogsBuilt = true;

        // Word sets from easiest to hardest. SCRAMBLE_GRADES gives each set's first and last grade.
        const SCRAMBLE_TIERS = [
            [
                { word: "FROG", clue: "A green animal that hops and says ribbit.", fact: "Frogs start life as tadpoles." },
                { word: "TREE", clue: "It is tall and has a trunk and leaves.", fact: "Trees give many animals a home." },
                { word: "DUCK", clue: "A bird that swims and says quack.", fact: "Ducks have webbed feet that help them paddle." },
                { word: "PLANT", clue: "It grows in soil and needs sun and water.", fact: "Plants make their own food." },
                { word: "RIVER", clue: "A long path of moving water.", fact: "Rivers flow to lakes, seas or other rivers." },
                { word: "FISH", clue: "An animal with fins that lives in water.", fact: "Most fish breathe with gills." },
                { word: "CAMP", clue: "A place to sleep outside in tents.", fact: "Families camp in parks all over Ontario." },
                { word: "HILL", clue: "High ground that is smaller than a mountain.", fact: "It is fun to slide down a hill in winter." },
                { word: "POND", clue: "A small, still body of water.", fact: "Frogs, ducks and turtles live in ponds." },
                { word: "WIND", clue: "Moving air that can fly a kite.", fact: "Wind can turn big blades to make power." },
                { word: "GRASS", clue: "Green blades that cover a lawn.", fact: "Rabbits and deer eat grass." },
                { word: "TENT", clue: "A cloth shelter for camping.", fact: "Pegs hold a tent to the ground." }
            ],
            [
                { word: "BEAVER", clue: "An animal with a flat tail that builds dams.", fact: "The beaver is a national symbol of Canada." },
                { word: "ISLAND", clue: "Land with water all around it.", fact: "Manitoulin Island is the largest island in a freshwater lake." },
                { word: "COMPASS", clue: "A tool with a needle that points north.", fact: "A compass needle is a small magnet." },
                { word: "RACCOON", clue: "A night animal with a black mask and a ringed tail.", fact: "Raccoons have very sensitive front paws." },
                { word: "THUNDER", clue: "The loud sound that follows lightning.", fact: "We see lightning first because light travels faster than sound." },
                { word: "BRIDGE", clue: "It lets you cross over a river or road.", fact: "Triangles help make many bridges strong." },
                { word: "RAINBOW", clue: "Bands of colour in the sky after rain.", fact: "Raindrops bend sunlight and split it into colours." },
                { word: "FEATHER", clue: "It covers a bird and helps it fly.", fact: "Feathers also keep birds warm and dry." },
                { word: "BLANKET", clue: "A warm cover for a bed.", fact: "A blanket keeps you warm by trapping your body heat." },
                { word: "SQUIRREL", clue: "A bushy-tailed animal that hides nuts.", fact: "Squirrels help forests when buried nuts grow into trees." },
                { word: "MOUNTAIN", clue: "Very high land with a peak.", fact: "Mount Logan in Yukon is Canada's highest mountain." },
                { word: "LANTERN", clue: "A light you can carry while camping.", fact: "Long ago, many lanterns burned oil or candles." }
            ],
            [
                { word: "COMPANION", clue: "A trusted fellow traveler who shares your journey and helps along the trail.", fact: "Derived from Latin words meaning 'with bread'—someone you share a meal with on an expedition." },
                { word: "EXPEDITION", clue: "An organized journey undertaken by a group of explorers with a specific scientific or geographic goal.", fact: "Famous expeditions mapped the poles, ocean trenches, and the world's highest mountain ranges." },
                { word: "PENINSULA", clue: "A piece of land almost completely surrounded by water while still connected to the mainland.", fact: "Florida, Italy, and Ontario's Bruce Peninsula are famous peninsulas." },
                { word: "RESERVOIR", clue: "A large natural or artificial lake used as a water supply for communities and wildlife.", fact: "Reservoirs store rainwater and snowmelt to ensure steady fresh water through dry seasons." },
                { word: "WILDERNESS", clue: "An uncultivated, uninhabited natural region where native plants and animals thrive undisturbed.", fact: "Protected wilderness areas preserve vital habitats and clean watersheds." },
                { word: "COMPASSION", clue: "Deep awareness and concern for someone facing hardship, paired with a desire to help.", fact: "Practicing compassion strengthens communities and builds lasting friendships." },
                { word: "WATERSHED", clue: "An area of land where all rain and melting snow drain into the same river or lake.", fact: "Ontario's rivers drain into either the Great Lakes–St. Lawrence watershed or the Hudson Bay watershed." },
                { word: "TRAILHEAD", clue: "The marked starting point where a hiking footpath begins, often with a map sign.", fact: "Checking the trailhead map and weather sign helps hikers prepare safely before setting out." },
                { word: "EVERGREEN", clue: "A pine, spruce, or cedar tree that keeps green needles through all four seasons.", fact: "Waxy coatings on evergreen needles prevent moisture loss during freezing Ontario winters." }
            ],
            [
                { word: "ARCHIPELAGO", clue: "A sea or stretch of water containing a clustered chain or group of many islands.", fact: "Georgian Bay's Thirty Thousand Islands form the world's largest freshwater archipelago!" },
                { word: "BAROMETER", clue: "A scientific weather instrument that measures atmospheric air pressure to forecast storms.", fact: "A sudden drop in barometric pressure usually signals approaching wind and rain." },
                { word: "TOPOGRAPHY", clue: "The detailed mapping of the natural physical features, elevations, and contours of a land surface.", fact: "Topographic maps use contour lines to show steep cliffs, valleys, and mountain peaks." },
                { word: "HEMISPHERE", clue: "Exact half of the Earth, divided either by the Equator or by the Prime Meridian.", fact: "When it is summer in the Northern Hemisphere, it is winter in the Southern Hemisphere." },
                { word: "HIBERNATION", clue: "A deep winter state in which an animal slows its heart rate and breathing to conserve energy.", fact: "Groundhogs and some bats enter true hibernation during freezing Ontario winters." },
                { word: "PERSEVERANCE", clue: "Continued, steady effort to achieve a worthy goal despite obstacles, delays, or difficulty.", fact: "Scientific breakthroughs and long expeditions succeed through patient perseverance." },
                { word: "TRIBUTARY", clue: "A smaller creek or stream that flows into a larger river or lake.", fact: "Dozens of cool shaded tributaries feed fresh water into the Ottawa and St. Lawrence Rivers." },
                { word: "CONIFEROUS", clue: "Describing cone-bearing trees like white pine, balsam fir, and black spruce.", fact: "Canada's northern boreal forest is one of the largest coniferous forests on Earth." },
                { word: "LIMESTONE", clue: "A pale sedimentary rock formed from ancient marine shells that builds Ontario's Niagara Escarpment.", fact: "Moving water slowly carves limestone bedrock into gorges, waterfalls, and caves." }
            ],
            [
                { word: "CONSTELLATION", clue: "A recognized group of stars forming an imaginary pattern in the night sky used by navigators.", fact: "Explorers across centuries used Ursa Major to locate Polaris, the North Star." },
                { word: "METAMORPHOSIS", clue: "A dramatic biological transformation from an immature form into an adult stage, such as caterpillar to butterfly.", fact: "Amphibians like frogs also undergo metamorphosis from aquatic tadpoles to land-dwelling adults." },
                { word: "SUBTERRANEAN", clue: "Existing, occurring, or built entirely beneath the surface of the Earth.", fact: "Subterranean limestone caves often contain underground rivers and mineral formations." },
                { word: "PRECIPITATION", clue: "Any form of water—such as rain, snow, sleet, or hail—that falls from clouds to the ground.", fact: "Precipitation is the key stage of the water cycle that replenishes rivers and aquifers." },
                { word: "EQUILIBRIUM", clue: "A state of physical or ecological balance in which opposing forces or influences are equal.", fact: "Healthy ecosystems maintain natural equilibrium between predators, prey, and plant life." },
                { word: "OBSERVATORY", clue: "A domed scientific building equipped with powerful telescopes for studying planets, stars, and galaxies.", fact: "Many observatories are built on high mountaintops above thick clouds and city lights." },
                { word: "CONSERVATION", clue: "Careful protection and wise stewardship of wildlife habitats, forests, and fresh water.", fact: "Ontario's conservation areas protect wetlands and floodplains while giving families trails to explore." },
                { word: "TRANSPIRATION", clue: "The process by which plant leaves release invisible water vapour back into the air.", fact: "A single large oak or maple tree can release hundreds of litres of water vapour on a warm summer day." },
                { word: "SEDIMENTARY", clue: "Rock formed when layers of sand, mud, or shells are pressed and cemented together over millions of years.", fact: "Sandstone, shale, and fossil-rich limestone are classic sedimentary rocks." }
            ],
            [
                { word: "PHOTOSYNTHESIS", clue: "The process by which green plants use sunlight, water, and carbon dioxide to create food and oxygen.", fact: "Nearly all the oxygen in Earth's atmosphere is produced through photosynthesis." },
                { word: "BIODIVERSITY", clue: "The rich variety of different plant, animal, and microorganism species living within an ecosystem.", fact: "Wetlands and old-growth forests hold rich biodiversity that keeps ecosystems resilient." },
                { word: "CIRCUMFERENCE", clue: "The complete outer boundary distance all the way around a circle or spherical planet.", fact: "Earth's circumference around the Equator is roughly 40,075 kilometres." },
                { word: "STRATOSPHERE", clue: "The second major layer of Earth's atmosphere above the troposphere, home to the protective ozone layer.", fact: "Commercial jets often fly near the lower stratosphere to avoid turbulent weather clouds." },
                { word: "CARTOGRAPHY", clue: "The science and craft of designing, measuring, and drawing accurate geographic maps.", fact: "Modern cartography combines satellite laser scanning with field surveys." },
                { word: "MAGNETOSPHERE", clue: "The invisible protective magnetic field surrounding Earth that shields us from solar wind particles.", fact: "Interactions in the magnetosphere create the Northern Lights (Aurora Borealis)." },
                { word: "DECOMPOSERS", clue: "Organisms like fungi, bacteria, and earthworms that break down fallen leaves into rich topsoil.", fact: "Without decomposers recycling nutrients, forest floors would stay buried in dead wood and leaves." },
                { word: "THERMOCLINE", clue: "The distinct layer in a deep summer lake where warm surface water meets cold deep water below.", fact: "Lake trout swim below the summer thermocline where cold water holds plenty of dissolved oxygen." },
                { word: "GLACIATION", clue: "The shaping of land by slow-moving sheets of ice that carved Canada's Great Lakes.", fact: "Retreating Ice Age glaciers left behind polished granite, drumlin hills, and thousands of Ontario lakes." }
            ]
        ];

        const riddleTemplates = [
            { q: "A wildlife biologist watches a polar bear walk across snowy sea ice near Hudson Bay. What colour does its fur appear to be?", options: ["White", "Brown", "Black", "Cinnamon"], answer: "White", clue: "Polar bears live in the Arctic and blend into the snow.", cardTitle: "Arctic Polar Bear", cardIcon: "🐻‍❄️", fact: "Polar bear fur appears white to camouflage in snow, but each hair is really hollow and see-through!" },
            { q: "I have cities with no houses, mountains with no trees, and water with no fish. What am I?", options: ["A Map", "A Desert Mirage", "A Cloud", "A Painting"], answer: "A Map", clue: "Explorers fold me into their backpacks to navigate across the world.", cardTitle: "Hiker's Stone Cairn", cardIcon: "🗺️", fact: "The oldest known world maps were carved onto clay tablets over 2,500 years ago." },
            { q: "The more soil and rock you take away from me, the larger I become. What am I?", options: ["A Hole", "A Shadow", "A Mountain", "A River"], answer: "A Hole", clue: "Digging out more earth only expands my empty space.", cardTitle: "Limestone Gorge Cliffs", cardIcon: "⛏️", fact: "Sinkholes and canyons form naturally when water slowly dissolves or carries away rock." },
            { q: "I speak without a mouth and hear without ears. I have no body, yet I come alive when wind or voices sweep through a canyon. What am I?", options: ["An Echo", "A Waterfall", "A Pine Tree", "A Compass"], answer: "An Echo", clue: "Shout across a rocky canyon and I will repeat your words back to you.", cardTitle: "Limestone Gorge Cliffs", cardIcon: "🗣️", fact: "Sound waves travel at about 343 metres per second in warm air and bounce off hard canyon cliffs." },
            { q: "I fall from dark clouds without getting hurt, fill mountain streams, and help cedar seeds sprout. What am I?", options: ["Rain", "A Pebble", "Fog", "Shadow"], answer: "Rain", clue: "I am liquid precipitation in Earth's water cycle.", cardTitle: "Maritime Heat Capacity", cardIcon: "🌧️", fact: "Every drop of rain condenses around a microscopic speck of dust or pollen high in the clouds." },
            { q: "I follow you all day on sunny hikes, stretch long at sunset, and vanish under thick forest shade. What am I?", options: ["Your Shadow", "A Robin", "A Trail Marker", "A Stream"], answer: "Your Shadow", clue: "Your body blocks sunlight from reaching the trail behind you.", cardTitle: "Axial Tilt & Seasons", cardIcon: "🌤️", fact: "Ancient sundials used the changing angle of shadows to tell the time of day." },
            { q: "I wear wooden scales instead of feathers, close up tight in the rain, and open in dry breezes to let winged tree seeds fly. What am I?", options: ["A Pine Cone", "A Turtle Shell", "A Bird Nest", "A Quartz Rock"], answer: "A Pine Cone", clue: "Evergreen conifers grow me on their branches to protect their seeds.", cardTitle: "Old-Growth Douglas Fir", cardIcon: "🌲", fact: "Pine cone scales flex closed in damp weather and open wide on dry, breezy days so seeds travel farther." },
            { q: "I never speak a word, yet I always point hikers toward magnetic north, even in thick forest fog. What am I?", options: ["A Compass Needle", "A Pine Branch", "A Flashlight", "A Whistle"], answer: "A Compass Needle", clue: "Earth's magnetic field gently pulls my painted tip.", cardTitle: "Barometric Air Pressure", cardIcon: "🧭", fact: "A magnetized compass needle aligns itself with Earth's natural magnetic field lines." },
            { q: "I am built without nails or cement—only chewed branches, stones, and river mud—yet I hold back a whole wetland pond. What am I?", options: ["A Beaver Dam", "A Rope Bridge", "A Stone Cairn", "A Tent"], answer: "A Beaver Dam", clue: "Canada's largest rodent engineers me across forest streams.", cardTitle: "North American Beaver", cardIcon: "🦫", fact: "The largest beaver dam ever photographed in northern Alberta is over 800 metres long!" },
            { q: "I sparkle like tiny diamonds on spiderwebs and grass blades at sunrise, even when not a single raindrop fell all night. What am I?", options: ["Morning Dew", "Hailstones", "Quartz Sand", "Tree Sap"], answer: "Morning Dew", clue: "Cool night grass causes water vapour in the air to condense into droplets.", cardTitle: "Barometric Air Pressure", cardIcon: "💧", fact: "Dew forms by condensation when evening air cools down to its dew-point temperature on grass and leaves." },
            { q: "I add one new circle every year without ever taking a step, recording wet springs and dry summers inside a tree trunk. What am I?", options: ["Growth Rings", "Pine Needles", "Acorns", "Moss"], answer: "Growth Rings", clue: "Foresters count me on a stump to tell how old a tree grew.", cardTitle: "Old-Growth Douglas Fir", cardIcon: "🌲", fact: "Wide tree rings usually record warm, rainy growing seasons, while narrow rings record dry or cold years." },
            { q: "I roar day and night without lungs, tumble down a rocky cliff without bruising, and wrap rainbows in my mist. What am I?", options: ["A Waterfall", "A Canyon Wind", "A Glacier", "A Campfire"], answer: "A Waterfall", clue: "Rivers make me when they plunge over an escarpment ledge.", cardTitle: "Maritime Heat Capacity", cardIcon: "🌊", fact: "Niagara Falls and Kakabeka Falls plunge over hard caprock ledges carved since the last Ice Age." },
            { q: "We are wavy brown loops drawn on a trail map; where we crowd close together a cliff rises steep, and where we spread wide a meadow lies flat. What are we?", options: ["Contour Lines", "Latitude Lines", "Time Zones", "Animal Tracks"], answer: "Contour Lines", clue: "Every point along one of my loops shares the exact same elevation above sea level.", cardTitle: "Hiker's Stone Cairn", cardIcon: "🗿", fact: "Topographic contour lines let hikers read 3D hills, valleys, and steep ridges on a flat sheet of paper." },
            { q: "I look like crusty paint or leafy ruffles growing right on bare granite boulders, yet I am actually two partners—a fungus and an alga—sharing one home. What am I?", options: ["Lichen", "Sword Fern", "Tree Bark", "Topsoil"], answer: "Lichen", clue: "The alga makes food from sunlight while the fungus holds moisture on bare rock.", cardTitle: "Mycorrhizal Forest Network", cardIcon: "🍄", fact: "Lichens slowly weather bare Canadian Shield rock and help create the very first grains of new soil." },
            { q: "Every one of my crystals grows six branches high in winter clouds, and millions of us blanket the forest in quiet white insulation. What am I?", options: ["A Snowflake", "A Quartz Pebble", "A Dandelion Seed", "A Hailstone"], answer: "A Snowflake", clue: "Water molecules lock together at 60-degree angles when freezing from vapour.", cardTitle: "Arctic Polar Bear", cardIcon: "🐻‍❄️", fact: "Deep winter snowpacks trap pockets of air that insulate mice, frogs, and plant roots from bitter winds above." },
            { q: "We appear silently in creek mud and fresh snow after an animal passes, telling observant trackers who walked the trail before dawn. What are we?", options: ["Animal Tracks", "Stepping Stones", "Tree Shadows", "Contour Lines"], answer: "Animal Tracks", clue: "Deer leave heart-shaped hoof prints while foxes leave neat oval paw prints.", cardTitle: "White-Tailed Deer", cardIcon: "🦌", fact: "Trackers examine print shape, stride length, and toe pads to identify wildlife without disturbing them." }
        ];

        const ecoTemplates = [
            { q: "Why do coastal and Great Lakes regions generally experience milder summers and winters than inland areas at the same latitude?", options: ["Large bodies of water absorb and release heat much more slowly than land", "Mountains block all sunlight", "Coastal air has no water vapour", "Wind never blows near lakes"], answer: "Large bodies of water absorb and release heat much more slowly than land", clue: "Water has a high heat capacity, acting like a giant thermal stabilizer.", cardTitle: "Maritime Heat Capacity", cardIcon: "🌊", fact: "Large bodies of water warm and cool slowly, moderating temperatures along nearby shores." },
            { q: "Which layer of soil contains the richest dark organic matter (humus) essential for forest roots?", options: ["Topsoil (A Horizon)", "Bedrock (R Horizon)", "Subsoil Clay", "Deep Gravel"], answer: "Topsoil (A Horizon)", clue: "It sits right beneath the fallen leaves at the surface of the forest floor.", cardTitle: "Forest Humus Topsoil", cardIcon: "🌱", fact: "It can take over 500 years for nature to build just 2.5 centimetres of fertile topsoil." },
            { q: "What causes the different seasons (Spring, Summer, Autumn, Winter) on Earth?", options: ["Earth's tilted axis as it orbits the Sun", "Earth moving closer and farther from the Sun", "The Moon blocking sunlight", "Ocean tides"], answer: "Earth's tilted axis as it orbits the Sun", clue: "Our planet leans at a 23.5-degree angle throughout its yearly trip around the Sun.", cardTitle: "Axial Tilt & Seasons", cardIcon: "🌍", fact: "Because of Earth's 23.5° tilt, the North and South Hemispheres experience opposite seasons." },
            { q: "How do trees in a forest communicate and share nutrients with neighbouring saplings?", options: ["Through underground fungal networks connected to their roots", "By rustling their leaves in Morse code", "Through raindrops", "They cannot share nutrients"], answer: "Through underground fungal networks connected to their roots", clue: "Scientists nickname this underground network the 'Wood Wide Web'.", cardTitle: "Mycorrhizal Forest Network", cardIcon: "🍄", fact: "Beneficial mycorrhizal fungi trade water and minerals with tree roots in exchange for sugars." },
            { q: "Unlike pines and spruces that stay green all winter, what makes Ontario's tamarack (eastern larch) unusual among cone-bearing trees?", options: ["Its soft needles turn bright gold every autumn and drop off before winter", "It grows cones underground on its roots", "It blooms with large pink flowers in January", "It only grows in salty ocean water"], answer: "Its soft needles turn bright gold every autumn and drop off before winter", clue: "It is a deciduous conifer found in northern bogs and wet woods.", cardTitle: "Golden Larch Needles", cardIcon: "🍂", fact: "Tamarack larches are deciduous conifers—shedding their golden needles helps them survive icy bog winters." },
            { q: "Which two adaptations help an Ontario snowshoe hare survive snowy northern winters?", options: ["Fur that turns white for camouflage and wide furry hind feet that act like snowshoes", "Thick scales and webbed wings for gliding", "Storing acorns inside hollow oak trunks", "Migrating south across Lake Erie every November"], answer: "Fur that turns white for camouflage and wide furry hind feet that act like snowshoes", clue: "Its name gives a big hint about how it stays on top of deep drifts!", cardTitle: "Arctic Polar Bear", cardIcon: "🐻‍❄️", fact: "Shorter autumn daylight triggers the snowshoe hare's brown summer coat to moult into snow-white winter fur." },
            { q: "Why do towns just east of Lake Huron and Georgian Bay often get heavy 'lake-effect' snowfalls in early winter?", options: ["Cold Arctic wind picks up moisture and warmth crossing unfrozen lake water, then drops snow on land", "Waves splash frozen ice cubes directly onto highways", "Mountains east of Lake Huron are taller than the Rockies", "Lake Huron boils during December storms"], answer: "Cold Arctic wind picks up moisture and warmth crossing unfrozen lake water, then drops snow on land", clue: "Notice what happens when freezing air blows across relatively warmer open water.", cardTitle: "Maritime Heat Capacity", cardIcon: "🌊", fact: "Once a Great Lake freezes over completely in mid-winter, lake-effect snow squalls drop off sharply." },
            { q: "Why do ecologists call the North American beaver a 'keystone species' in Ontario forests?", options: ["Beaver dams create wetland ponds that provide essential habitat for fish, frogs, turtles, and birds", "Beavers eat every invasive insect in the forest", "Beavers carve stone arches across canyons", "Beavers plant pine cones in straight rows"], answer: "Beaver dams create wetland ponds that provide essential habitat for fish, frogs, turtles, and birds", clue: "Like the keystone in an arch, dozens of other wetland species depend on the beaver's pond.", cardTitle: "North American Beaver", cardIcon: "🦫", fact: "Beaver wetlands also filter stream water, recharge groundwater, and slow down wildfire spread." },
            { q: "How does the smooth, waxy coating on eastern white pine needles help the tree survive an Ontario winter?", options: ["It seals moisture inside the needles when frozen soil makes it hard for roots to drink water", "It reflects moonlight to attract owls", "It melts all snow within ten metres of the trunk", "It turns wind directly into sugar"], answer: "It seals moisture inside the needles when frozen soil makes it hard for roots to drink water", clue: "When ground water is frozen solid, trees must avoid drying out in winter winds.", cardTitle: "Old-Growth Douglas Fir", cardIcon: "🌲", fact: "Eastern white pine is Ontario's official provincial tree and can live for more than 400 years." },
            { q: "Why are native milkweed plants along Ontario meadows and the Lake Erie coast vital to monarch butterflies?", options: ["Milkweed is the only host plant monarch caterpillars can eat as they grow", "Monarchs build winter cocoons out of pine bark", "Milkweed traps mosquitoes to feed adult butterflies", "Monarch wings are made from milkweed fluff"], answer: "Milkweed is the only host plant monarch caterpillars can eat as they grow", clue: "Adult monarchs drink nectar from many flowers, but their caterpillars eat just one kind of leaf.", cardTitle: "Woodland Sword Fern", cardIcon: "🌿", fact: "Each autumn, Ontario monarchs migrate up to 4,000 km south to mountain oyamel fir forests in Mexico." },
            { q: "How does a painted turtle survive for months beneath a frozen Ontario pond without coming up for air?", options: ["It rests quietly on the muddy bottom, slowing its metabolism to use almost no energy or oxygen", "It digs an air tunnel up through a metre of solid ice", "It grows warm winter fur around its shell", "It walks south to Florida every October"], answer: "It rests quietly on the muddy bottom, slowing its metabolism to use almost no energy or oxygen", clue: "Cold water holds dissolved oxygen, and a resting cold-blooded reptile needs very little energy.", cardTitle: "North American Beaver", cardIcon: "🦫", fact: "Painted turtles enter winter brumation—their heart rate can slow to just one beat every several minutes!" },
            { q: "Why do park naturalists leave fallen tree trunks ('nurse logs') on the forest floor instead of clearing them all away?", options: ["Decaying logs hold moisture, shelter salamanders, and provide rich beds for new seedlings to sprout", "Fallen logs stop rain from ever hitting the ground", "Deer stack the logs into winter cabins", "Logs turn directly into quartz crystals"], answer: "Decaying logs hold moisture, shelter salamanders, and provide rich beds for new seedlings to sprout", clue: "Look closely at an old mossy log in the woods and you'll often spot tiny trees growing right on top!", cardTitle: "Forest Humus Topsoil", cardIcon: "🌱", fact: "A fallen old-growth tree can support more living organisms as a mossy nurse log than it did while standing." },
            { q: "Most flying birds have hollow, lightweight bones, but Ontario's common loon has solid, heavier bones. How does that help the loon?", options: ["Heavier bones reduce buoyancy so the loon can dive deep underwater to catch fish", "Solid bones help loons fly higher than eagles", "Heavy bones let loons walk across tree branches", "Solid bones keep loons warm in dry deserts"], answer: "Heavier bones reduce buoyancy so the loon can dive deep underwater to catch fish", clue: "Imagine trying to dive underwater while holding an air-filled balloon!", cardTitle: "Red-Tailed Valley Hawk", cardIcon: "🦅", fact: "Common loons are expert underwater swimmers that can dive more than 60 metres deep in clear northern lakes." },
            { q: "Temporary 'vernal pools' form from melted snow in Ontario woods each spring and dry up by late summer. Why are they safest for spotted salamander eggs?", options: ["Because they dry up in summer, predatory fish cannot live in them to eat the eggs", "Vernal pools stay warm as hot tubs in April", "Fish guard the salamander eggs all spring", "Salamanders only lay eggs on dry sand"], answer: "Because they dry up in summer, predatory fish cannot live in them to eat the eggs", clue: "Think about what hungry underwater predators need year-round water to survive.", cardTitle: "Woodland Sword Fern", cardIcon: "🌿", fact: "Wood frogs and spotted salamanders race to woodland vernal pools on the very first rainy nights of spring." }
        ];

        const atlasTemplates = [
            { q: "How do deep limestone gorges and river canyons form over thousands of years?", options: ["Moving river water slowly erodes and carves rock layers", "Trees push the cliffs apart overnight", "Ocean waves freeze into cliffs", "Wind blows boulders uphill"], answer: "Moving river water slowly erodes and carves rock layers", clue: "Rushing water carries sand and pebbles that wear down stone bit by bit.", cardTitle: "Limestone Gorge Cliffs", cardIcon: "🪨", fact: "Limestone forms from ancient seabed shells and is slowly carved into dramatic gorges by rushing rivers." },
            { q: "Which feature on a topographic trail map shows steep cliffs versus gentle meadow slopes?", options: ["Closely spaced contour lines show steep cliffs", "Blue dots show steep cliffs", "Dashed lines show ocean waves", "Green squares show snow"], answer: "Closely spaced contour lines show steep cliffs", clue: "When elevation lines sit tightly packed together, the ground rises rapidly.", cardTitle: "Hiker's Stone Cairn", cardIcon: "🗺️", fact: "Hikers read contour lines before climbing so they know where steep ridges and safe passes lie." },
            { q: "Where does a mountain river typically begin its journey toward a lake or sea?", options: ["High watersheds fed by snowmelt and rainfall", "At the bottom of an ocean trench", "Inside a dry desert dune", "In a coastal salt marsh"], answer: "High watersheds fed by snowmelt and rainfall", clue: "Gravity pulls water downhill from high mountain ridges into streams and rivers.", cardTitle: "Maritime Heat Capacity", cardIcon: "🏞️", fact: "A watershed is an area of land where all rainfall and snowmelt drain into the same river system." },
            { q: "Why do hikers stack small stones into a cairn along rocky mountain trails?", options: ["To mark the safe trail route above the treeline", "To trap mountain rain", "To block wildlife paths", "To measure wind speed"], answer: "To mark the safe trail route above the treeline", clue: "Where there are no trees to paint trail blazes on, stone stacks point the way.", cardTitle: "Hiker's Stone Cairn", cardIcon: "🗿", fact: "Stacked stone cairns have guided mountain travelers across foggy ridges for thousands of years." },
            { q: "Which 725-kilometre Ontario landform stretches from Niagara Falls to the tip of the Bruce Peninsula and carries Canada's oldest marked footpath?", options: ["The Niagara Escarpment", "The Rocky Mountains", "The Fraser Canyon", "The Arctic Tundra"], answer: "The Niagara Escarpment", clue: "The famous Bruce Trail follows its limestone cliff edge all the way to Tobermory.", cardTitle: "Limestone Gorge Cliffs", cardIcon: "🪨", fact: "The Niagara Escarpment is a UNESCO World Biosphere Reserve home to ancient white cedars over 1,000 years old." },
            { q: "Between New Brunswick and Nova Scotia lies a bay famous for having the highest ocean tides on Earth (up to 16 metres). What is it called?", options: ["The Bay of Fundy", "Georgian Bay", "Hudson Bay", "Thunder Bay"], answer: "The Bay of Fundy", clue: "Its funnel shape sloshes over 100 billion tonnes of Atlantic seawater in and out twice a day!", cardTitle: "Maritime Heat Capacity", cardIcon: "🌊", fact: "At low tide on the Bay of Fundy, hikers can walk on the ocean floor around towering 'flowerpot' sea stacks." },
            { q: "Fresh water in Lake Superior flows through the Great Lakes and finally reaches the Atlantic Ocean down which major Canadian river?", options: ["The St. Lawrence River", "The Mackenzie River", "The Fraser River", "The Yukon River"], answer: "The St. Lawrence River", clue: "It flows northeast past Kingston, Montreal and Quebec City.", cardTitle: "Maritime Heat Capacity", cardIcon: "🌊", fact: "On average, a drop of water stays in Lake Superior for nearly two centuries!" },
            { q: "On a trail map's compass rose, if you are hiking halfway between South and West, which intercardinal direction are you heading?", options: ["Southwest (SW)", "Northwest (NW)", "Southeast (SE)", "Northeast (NE)"], answer: "Southwest (SW)", clue: "Intercardinal directions combine North or South first with East or West second.", cardTitle: "Barometric Air Pressure", cardIcon: "🧭", fact: "Compass roses display four cardinal points (N, E, S, W) and four intercardinal points (NE, SE, SW, NW)." },
            { q: "A trail map legend shows a scale bar where 1 centimetre equals 2 kilometres. If Base Camp and Eagle Lookout are 3.5 cm apart on the map, how far is the hike?", options: ["7 kilometres", "5.5 kilometres", "3.5 kilometres", "14 kilometres"], answer: "7 kilometres", clue: "Multiply each centimetre on the map by 2 kilometres in real life (3.5 × 2).", cardTitle: "Hiker's Stone Cairn", cardIcon: "🗿", fact: "Map scales let explorers estimate real walking distance and pack enough water before starting out." },
            { q: "As climbers hike high up a mountain peak, tall forests eventually give way to low alpine shrubs, mosses, and bare rock. What is that boundary called?", options: ["The treeline (timberline)", "The equator", "The continental shelf", "The water table"], answer: "The treeline (timberline)", clue: "Above this elevation, cold temperatures, snow, and fierce winds stop full-sized trees from growing.", cardTitle: "Old-Growth Douglas Fir", cardIcon: "🌲", fact: "Above the alpine treeline, trail crews mark footpaths with stone cairns instead of painted tree blazes." },
            { q: "Which major river forms much of the provincial border between Ontario and Quebec and flows past Parliament Hill before joining the St. Lawrence?", options: ["The Ottawa River", "The Niagara River", "The Red River", "The Bow River"], answer: "The Ottawa River", clue: "Canada's national capital shares its name—derived from the Algonquin word 'adawe' (to trade).", cardTitle: "North American Beaver", cardIcon: "🦫", fact: "For thousands of years, the Ottawa River (Kichi Sibi) has served as a vital canoe highway across eastern Canada." },
            { q: "Hikers in Ontario sometimes spot a house-sized granite boulder resting alone in a limestone field hundreds of kilometres from any granite cliff. How did this 'glacial erratic' get there?", options: ["An Ice Age glacier carried it frozen inside the ice and dropped it when the glacier melted", "A river flood floated the boulder uphill last spring", "Pioneers rolled it south by hand", "Lightning fused field mud into granite"], answer: "An Ice Age glacier carried it frozen inside the ice and dropped it when the glacier melted", clue: "Only moving ice kilometres thick is strong enough to carry a house-sized boulder across provinces.", cardTitle: "Crystalline Quartz Vein", cardIcon: "💎", fact: "Glacial erratics and teardrop-shaped drumlin hills across southern Ontario show the exact direction Ice Age glaciers flowed." },
            { q: "On Canadian canoe maps, what does a 'portage' symbol between two lakes or around a waterfall tell paddlers to do?", options: ["Land at the shore and carry their canoe and gear along a footpath to the next calm water", "Paddle straight over the waterfall", "Anchor the canoe and wait for high tide", "Dig a canal between the lakes"], answer: "Land at the shore and carry their canoe and gear along a footpath to the next calm water", clue: "The word comes from French 'porter', meaning 'to carry'.", cardTitle: "Explorer's Footing", cardIcon: "🥾", fact: "Many portage trails in Algonquin and Quetico Parks follow ancient Indigenous travel routes used for millennia." },
            { q: "Why does the Canadian Shield contain hundreds of thousands of clear freshwater lakes across northern Ontario?", options: ["Glaciers scraped basins into hard, ancient granite bedrock that holds rainwater and snowmelt", "Ocean tides refill northern lakes every afternoon", "Beavers dug every large lake by hand", "Sandy desert dunes trapped underground lava"], answer: "Glaciers scraped basins into hard, ancient granite bedrock that holds rainwater and snowmelt", clue: "Hard igneous and metamorphic Shield rock does not let water drain straight down like loose sand.", cardTitle: "Crystalline Quartz Vein", cardIcon: "💎", fact: "Ontario alone has more than 250,000 lakes—holding roughly one-fifth of the world's fresh surface water!" }
        ];

        SCRAMBLE_CATALOG = [];
        SCRAMBLE_TIERS.forEach(function (tierArr, tIdx) {
            tierArr.forEach(function (entry) {
                SCRAMBLE_CATALOG.push(Object.assign({ tier: Math.max(1, tIdx - 1), grades: SCRAMBLE_GRADES[Math.min(tIdx, SCRAMBLE_GRADES.length - 1)] }, entry));
            });
        });
        RIDDLE_CATALOG = riddleTemplates.map(function (rt, idx) {
            return Object.assign({ id: "riddle-" + idx, kind: "riddle", subject: "general", tier: 1 + (idx % 3) }, rt);
        });
        ECO_CATALOG = ecoTemplates.map(function (et, idx) {
            return Object.assign({ id: "eco-" + idx, kind: "weather", subject: "sci", tier: 1 + (idx % 3) }, et);
        });
        ATLAS_CATALOG = atlasTemplates.map(function (at, idx) {
            return Object.assign({ id: "atlas-" + idx, kind: "history", subject: "geo", tier: 1 + (idx % 3) }, at);
        });
    }

    /* ------------------------------------------------------------------------
       4. PARAMETRIC GRADES 1–12 ONTARIO MATH GENERATOR (TRACKED BY NUMBERS)
       ------------------------------------------------------------------------ */
    function generateParametricGradeMath(grade, seedNum) {
        const rng = makeSeededRng(seedNum);
        const randInt = function (min, max) { return min + Math.floor(rng() * (max - min + 1)); };

        if (grade <= 2) {
            const variant = randInt(0, 2);
            if (variant === 2 && grade === 2) {
                const groups = randInt(2, 5);
                const each = [2, 5, 10][randInt(0, 2)];
                const ans = groups * each;
                return {
                    id: "pm-g2-grp-" + groups + "x" + each,
                    sigKey: "math:g2:grp:" + groups + "x" + each,
                    kind: "math", subject: "math", grade: grade, tier: 1,
                    curriculum: "Mathematics 2020 · Grade 2 · B2.5",
                    passage: "There are " + groups + " mossy logs by the pond, with " + each + " painted turtles resting on each log.",
                    q: "How many turtles are there altogether?",
                    options: uniqueOptions(ans, [ans + each, Math.max(1, ans - each), groups + each]),
                    answer: String(ans),
                    clue: "Skip-count by " + each + "s " + groups + " times.",
                    fact: groups + " groups of " + each + " = " + ans + "."
                };
            }
            const a = randInt(4, grade === 1 ? 12 : 32);
            const b = randInt(2, grade === 1 ? 9 : 21);
            const add = variant === 0;
            const big = Math.max(a, b);
            const small = Math.min(a, b);
            const ans = add ? (a + b) : (big - small);
            const sig = add ? ("math:g" + grade + ":add:" + small + "+" + big) : ("math:g" + grade + ":sub:" + big + "-" + small);
            return {
                id: "pm-" + sig,
                sigKey: sig,
                kind: "math", subject: "math", grade: grade, tier: 1,
                curriculum: "Mathematics 2020 · Grade " + grade + " · B2.2",
                passage: add
                    ? "Maya spotted " + a + " pinecones on the trail, and Jonah found " + b + " more."
                    : "There were " + big + " ducks resting on the pond. Then " + small + " flew away.",
                q: add ? "How many pinecones did they find altogether?" : "How many ducks are still on the pond?",
                options: uniqueOptions(ans, [ans + 1, ans + 2, Math.max(0, ans - 2)]),
                answer: String(ans),
                clue: add ? ("Add " + a + " + " + b + ".") : ("Start at " + big + " and count back " + small + "."),
                fact: add ? (a + " + " + b + " = " + ans + ".") : (big + " − " + small + " = " + ans + ".")
            };
        }
        if (grade <= 4) {
            const variant = randInt(0, 2);
            if (variant === 1) {
                const len = randInt(5, 14);
                const wid = randInt(3, 9);
                const perim = 2 * (len + wid);
                return {
                    id: "pm-g" + grade + "-perim-" + len + "x" + wid,
                    sigKey: "math:g" + grade + ":perim:" + Math.min(len, wid) + "x" + Math.max(len, wid),
                    kind: "math", subject: "math", grade: grade, tier: 2,
                    curriculum: "Mathematics 2020 · Grade " + grade + " · E2.1",
                    passage: "A rectangular camp garden bed is " + len + " m long and " + wid + " m wide.",
                    q: "What is the perimeter all the way around the garden bed?",
                    options: uniqueOptions(perim + " m", [(len * wid) + " m", (len + wid) + " m", (perim + 4) + " m"]),
                    answer: perim + " m",
                    clue: "Add all four sides: " + len + " + " + wid + " + " + len + " + " + wid + ".",
                    fact: "Perimeter = 2 × (" + len + " + " + wid + ") = " + perim + " m."
                };
            }
            if (variant === 2) {
                const a = randInt(140, 680);
                const b = randInt(125, 540);
                const ans = a + b;
                return {
                    id: "pm-g" + grade + "-add-" + a + "+" + b,
                    sigKey: "math:g" + grade + ":add:" + Math.min(a, b) + "+" + Math.max(a, b),
                    kind: "math", subject: "math", grade: grade, tier: 2,
                    curriculum: "Mathematics 2020 · Grade " + grade + " · B2.4",
                    passage: "The conservation team counted " + a + " hikers on Saturday and " + b + " hikers on Sunday.",
                    q: "How many hikers walked the trail altogether that weekend?",
                    options: uniqueOptions(ans, [ans + 10, ans - 10, ans + 100]),
                    answer: String(ans),
                    clue: "Add hundreds, tens, and ones: " + a + " + " + b + ".",
                    fact: a + " + " + b + " = " + ans + "."
                };
            }
            const rows = randInt(3, 9);
            const perRow = grade === 3 ? randInt(4, 9) : randInt(11, 25);
            const ans = rows * perRow;
            return {
                id: "pm-g" + grade + "-mul-" + rows + "x" + perRow,
                sigKey: "math:g" + grade + ":mul:" + Math.min(rows, perRow) + "x" + Math.max(rows, perRow),
                kind: "math", subject: "math", grade: grade, tier: 2,
                curriculum: "Mathematics 2020 · Grade " + grade + " · B2.5",
                passage: "The trail-keepers planted " + rows + " equal rows of cedar seedlings, with " + perRow + " seedlings in each row.",
                q: "How many seedlings did they plant in total?",
                options: uniqueOptions(ans, [ans + rows, Math.max(1, ans - perRow), rows + perRow]),
                answer: String(ans),
                clue: "Multiply " + rows + " × " + perRow + " (break " + perRow + " into tens and ones if helpful).",
                fact: rows + " × " + perRow + " = " + ans + " seedlings."
            };
        }
        if (grade <= 6) {
            const variant = randInt(0, 1);
            if (variant === 1) {
                const base = randInt(6, 18);
                const height = randInt(4, 12);
                const evenBase = base % 2 === 0 ? base : base + 1;
                const area = (evenBase * height) / 2;
                return {
                    id: "pm-g" + grade + "-tri-" + evenBase + "x" + height,
                    sigKey: "math:g" + grade + ":tri:" + evenBase + "x" + height,
                    kind: "math", subject: "math", grade: grade, tier: 2,
                    curriculum: "Mathematics 2020 · Grade " + grade + " · E2.5",
                    passage: "A triangular wildflower meadow plot has a base of " + evenBase + " m and a height of " + height + " m.",
                    q: "What is the area of the triangular plot?",
                    options: uniqueOptions(area + " m²", [(evenBase * height) + " m²", (evenBase + height) + " m²", (area + evenBase) + " m²"]),
                    answer: area + " m²",
                    clue: "Area of a triangle = (base × height) ÷ 2.",
                    fact: "(" + evenBase + " × " + height + ") ÷ 2 = " + area + " m²."
                };
            }
            const pct = [10, 15, 20, 25, 40, 50, 75][randInt(0, 6)];
            const total = [40, 60, 80, 120, 160, 200, 240][randInt(0, 6)];
            const ans = (total * pct) / 100;
            return {
                id: "pm-g" + grade + "-pct-" + pct + "of" + total,
                sigKey: "math:g" + grade + ":pct:" + pct + "of" + total,
                kind: "math", subject: "math", grade: grade, tier: 2,
                curriculum: "Mathematics 2020 · Grade " + grade + " · B2.3",
                passage: "Out of " + total + " wooden trail signs in the valley, " + pct + "% need fresh reflective paint before winter.",
                q: "How many trail signs need repainting?",
                options: uniqueOptions(ans, [ans + 6, Math.max(1, ans - 4), total - ans]),
                answer: String(ans),
                clue: "Find 10% of " + total + " first (" + (total / 10) + "), or use benchmark fractions.",
                fact: pct + "% of " + total + " = " + ans + "."
            };
        }
        if (grade <= 9) {
            const variant = randInt(0, 1);
            if (variant === 1) {
                const startT = -randInt(4, 16);
                const rise = randInt(7, 23);
                const ans = startT + rise;
                return {
                    id: "pm-g" + grade + "-int-" + startT + "+" + rise,
                    sigKey: "math:g" + grade + ":int:" + startT + "+" + rise,
                    kind: "math", subject: "math", grade: grade, tier: 2,
                    curriculum: "Mathematics 2020 · Grade " + Math.min(8, grade) + " · B2.4",
                    passage: "At sunrise, the summit thermometer read " + startT + "°C. By mid-afternoon, the temperature rose by " + rise + "°C.",
                    q: "What was the mid-afternoon temperature?",
                    options: uniqueOptions(ans + "°C", [(startT - rise) + "°C", (-ans) + "°C", (ans + 3) + "°C"]),
                    answer: ans + "°C",
                    clue: "Start at " + startT + " on a number line and move " + rise + " units right.",
                    fact: startT + " + " + rise + " = " + ans + "°C."
                };
            }
            const a = randInt(3, 11);
            const x = randInt(3, 15);
            const b = randInt(5, 28);
            const c = a * x + b;
            return {
                id: "pm-g" + grade + "-lin-" + a + "x" + x + "+" + b,
                sigKey: "math:g" + grade + ":lin:" + a + "h+" + b + "=" + c,
                kind: "math", subject: "math", grade: grade, tier: 2,
                curriculum: grade === 9 ? "Mathematics Grade 9 (MTH1W) 2021 · Grade 9 · C1.5" : ("Mathematics 2020 · Grade " + grade + " · C2.3"),
                passage: "Renting a canoe costs a $" + b + " safety kit fee plus $" + a + " per hour. The expedition paid $" + c + " in total (" + a + "h + " + b + " = " + c + ").",
                q: "For how many hours (h) did they rent the canoe?",
                options: uniqueOptions(x + " hours", [(x + 2) + " hours", Math.max(1, x - 1) + " hours", (x + 3) + " hours"]),
                answer: x + " hours",
                clue: "Subtract " + b + " from " + c + " first, then divide by " + a + ".",
                fact: a + "h + " + b + " = " + c + " → " + a + "h = " + (c - b) + " → h = " + x + " hours."
            };
        }
        const h = randInt(1, 8);
        const k = randInt(2, 14);
        const aCoef = -randInt(2, 5);
        const xVal = h + randInt(1, 4);
        const fx = aCoef * (xVal - h) * (xVal - h) + k;
        const sig = "math:g" + grade + ":quad:" + aCoef + "(x-" + h + ")^2+" + k + "@" + xVal;
        return {
            id: "pm-" + sig,
            sigKey: sig,
            kind: "math", subject: "math", grade: grade, tier: 3,
            curriculum: grade === 10 ? "Mathematics 9–10 (2005) · MPM2D · Quadratic Relations" : "Mathematics 11–12 (2007) · MCR3U · A1.2",
            passage: "A flare arch above the alpine station follows f(x) = " + aCoef + "(x − " + h + ")² + " + k + ".",
            q: "What is the value of f(" + xVal + ")?",
            options: uniqueOptions(fx, [fx + 4, fx - 3, k]),
            answer: String(fx),
            clue: "Evaluate (" + xVal + " − " + h + ")² first, multiply by " + aCoef + ", then add " + k + ".",
            fact: "f(" + xVal + ") = " + aCoef + "(" + (xVal - h) + ")² + " + k + " = " + fx + "."
        };
    }

    const recentTemplates = [];

    // Pick a fresh-number template for this grade, avoiding the last few used
    function generateTemplateMath(grade) {
        const all = (window.MATH_TEMPLATES || []).filter(function (t) { return t.grades.indexOf(grade) !== -1; });
        if (!all.length) return null;
        const fresh = all.filter(function (t) { return recentTemplates.indexOf(t.id) === -1; });
        const pool = fresh.length ? fresh : all;
        const t = pool[Math.floor(sessionRandom() * pool.length)];
        const made = t.make(function (min, max) { return min + Math.floor(sessionRandom() * (max - min + 1)); });
        const sig = "math:t:" + t.id + ":" + stringHash(made[0] + made[1]);
        return {
            id: "pm-" + sig, sigKey: sig, templateId: t.id,
            kind: "math", subject: "math", grade: grade, tier: 2,
            curriculum: "Math practice · Grade " + grade,
            passage: made[0], q: made[1],
            options: uniqueOptions(made[2], made[3]), answer: String(made[2]),
            clue: made[4], fact: made[5]
        };
    }

    function dealUniqueParametricMath(targetGrade) {
        let candidate = null;
        for (let attempt = 0; attempt < 48; attempt++) {
            const seed = ((Date.now() & 0xffffffff) + Math.floor(sessionRandom() * 1000000) + attempt * 7919) >>> 0;
            const q = (sessionRandom() < 0.7 && generateTemplateMath(targetGrade)) || generateParametricGradeMath(targetGrade, seed);
            if (!hasSeenQuestionKey(q.sigKey)) {
                candidate = q;
                break;
            }
            candidate = q;
        }
        recordSeenQuestionKey(candidate.sigKey);
        if (candidate.templateId) {
            recentTemplates.push(candidate.templateId);
            if (recentTemplates.length > 3) recentTemplates.shift();
        }
        const mathCards = [
            { title: "Old-Growth Douglas Fir", icon: "🌲", alt: "Hiker's Stone Cairn" },
            { title: "Hiker's Stone Cairn", icon: "🗿", alt: "Crystalline Quartz Vein" },
            { title: "Crystalline Quartz Vein", icon: "💎", alt: "Golden Larch Needles" },
            { title: "North American Beaver", icon: "🦫", alt: "Forest Humus Topsoil" },
            { title: "Barometric Air Pressure", icon: "🧭", alt: "Axial Tilt & Seasons" }
        ];
        const pickCard = mathCards[stringHash(candidate.sigKey || candidate.id) % mathCards.length];
        return Object.assign({}, candidate, {
            isPilot: true,
            cardTitle: candidate.cardTitle || pickCard.title,
            cardIcon: candidate.cardIcon || pickCard.icon,
            cardAltTitle: candidate.cardAltTitle || pickCard.alt,
            options: fisherYatesShuffle(candidate.options, sessionRandom)
        });
    }

    /* ------------------------------------------------------------------------
       5. SHUFFLE-BAG DEALER (GRADE ± 1 WEIGHTED + THIN-POOL KIND ROTATION)
       ------------------------------------------------------------------------ */
    function interleaveWeightedByExactGrade(items, targetGrade) {
        const exact = fisherYatesShuffle(items.filter(function (q) { return q.grade === targetGrade; }), sessionRandom);
        const adjacent = fisherYatesShuffle(items.filter(function (q) { return q.grade !== targetGrade; }), sessionRandom);
        const combined = [];
        let ei = 0, ai = 0;
        while (ei < exact.length || ai < adjacent.length) {
            if (ei < exact.length) combined.push(exact[ei++]);
            if (ei < exact.length) combined.push(exact[ei++]);
            if (ai < adjacent.length) combined.push(adjacent[ai++]);
        }
        return combined;
    }

    function getAllowedCurriculumKinds() {
        const gs = window.gameState || { curriculumTrack: "all" };
        if (gs.curriculumTrack === "catholic") return ["faith"];
        return gs.curriculumTrack === "public"
            ? ["story", "math", "weather", "history"]
            : ["story", "math", "weather", "history", "faith"];
    }

    function getReadyCurriculumBag(targetGrade, kind) {
        const gs = window.gameState || { curriculumTrack: "all" };
        const track = gs.curriculumTrack || "all";
        const bagKey = "curr:" + track + ":g" + targetGrade + ":" + kind;
        const bank = window.ALL_CURRICULUM || [];

        if (!Array.isArray(shuffleBags[bagKey])) {
            const unseenPool = bank.filter(function (q) {
                return Math.abs(q.grade - targetGrade) <= 1 &&
                    q.kind === kind &&
                    isTrackAllowed(q) &&
                    !hasSeenQuestionKey("pilot:" + q.id);
            });
            shuffleBags[bagKey] = interleaveWeightedByExactGrade(unseenPool, targetGrade);
        } else {
            shuffleBags[bagKey] = shuffleBags[bagKey].filter(function (q) {
                return isTrackAllowed(q) && !hasSeenQuestionKey("pilot:" + q.id);
            });
        }
        return shuffleBags[bagKey];
    }

    function dealFromTopicLockedBag(player, targetGrade) {
        const gs = window.gameState || { curriculumTrack: "all" };
        const track = gs.curriculumTrack || "all";
        const lockSig = (player.lockedTopics || []).slice().sort().join(",");
        const bagKey = "lock:" + track + ":g" + targetGrade + ":" + lockSig;
        const fullLockedPool = getCurriculumBank(player);
        if (!fullLockedPool.length) return null;

        if (!Array.isArray(shuffleBags[bagKey])) {
            const unseen = fullLockedPool.filter(function (q) { return !hasSeenQuestionKey("pilot:" + q.id); });
            shuffleBags[bagKey] = interleaveWeightedByExactGrade(unseen, targetGrade);
        } else {
            shuffleBags[bagKey] = shuffleBags[bagKey].filter(function (q) { return !hasSeenQuestionKey("pilot:" + q.id); });
        }

        if (shuffleBags[bagKey].length === 0) {
            releaseOldestSeen(fullLockedPool.map(function (q) { return "pilot:" + q.id; }));
            reseedSessionShuffle();
            shuffleBags[bagKey] = interleaveWeightedByExactGrade(fullLockedPool.filter(function (q) {
                return !hasSeenQuestionKey("pilot:" + q.id);
            }), targetGrade);
        }

        const pick = shuffleBags[bagKey].shift();
        if (!pick) return null;
        recordSeenQuestionKey("pilot:" + pick.id);
        return Object.assign({}, pick, {
            isPilot: true,
            options: fisherYatesShuffle(pick.options, sessionRandom)
        });
    }

    function dealFromCurriculumShuffleBags(targetGrade, requestedKind) {
        const allowedKinds = getAllowedCurriculumKinds();
        const bank = window.ALL_CURRICULUM || [];
        if (!bank.length) return null;

        const bagByKind = {};
        let richestKind = null;
        let maxUnseen = 0;
        const abundantKinds = [];

        allowedKinds.forEach(function (k) {
            const b = getReadyCurriculumBag(targetGrade, k);
            bagByKind[k] = b;
            if (b.length >= 12) abundantKinds.push(k);
            if (b.length > maxUnseen) {
                maxUnseen = b.length;
                richestKind = k;
            }
        });

        if (maxUnseen === 0) {
            const bandKeys = bank.filter(function (q) {
                return Math.abs(q.grade - targetGrade) <= 1 && isTrackAllowed(q);
            }).map(function (q) {
                return "pilot:" + q.id;
            });
            if (!bandKeys.length) return null;
            releaseOldestSeen(bandKeys);
            reseedSessionShuffle();
            allowedKinds.forEach(function (k) {
                const gs = window.gameState || { curriculumTrack: "all" };
                delete shuffleBags["curr:" + (gs.curriculumTrack || "all") + ":g" + targetGrade + ":" + k];
                bagByKind[k] = getReadyCurriculumBag(targetGrade, k);
                if (bagByKind[k].length >= 12) abundantKinds.push(k);
                if (bagByKind[k].length > maxUnseen) {
                    maxUnseen = bagByKind[k].length;
                    richestKind = k;
                }
            });
        }

        let chosenKind = (requestedKind && allowedKinds.indexOf(requestedKind) !== -1) ? requestedKind : null;

        if (!chosenKind) {
            const poolKinds = abundantKinds.length ? abundantKinds : allowedKinds.filter(function (k) { return bagByKind[k].length > 0; });
            chosenKind = poolKinds[Math.floor(sessionRandom() * poolKinds.length)] || richestKind;
        } else {
            const curLen = bagByKind[chosenKind] ? bagByKind[chosenKind].length : 0;
            if (curLen === 0) {
                if (chosenKind === "math" && sessionRandom() < 0.55) {
                    return dealUniqueParametricMath(targetGrade);
                }
                const altAbundant = abundantKinds.filter(function (k) { return k !== chosenKind; });
                const altNonEmpty = allowedKinds.filter(function (k) { return k !== chosenKind && bagByKind[k].length > 0; });
                const rotChoices = altAbundant.length ? altAbundant : altNonEmpty;
                chosenKind = rotChoices.length ? rotChoices[Math.floor(sessionRandom() * rotChoices.length)] : richestKind;
            } else if (curLen < 12 && abundantKinds.length > 0) {
                const altAbundant = abundantKinds.filter(function (k) { return k !== chosenKind; });
                if (altAbundant.length > 0 && sessionRandom() < 0.65) {
                    chosenKind = altAbundant[Math.floor(sessionRandom() * altAbundant.length)];
                }
            }
        }

        const activeBag = bagByKind[chosenKind];
        if (!activeBag || activeBag.length === 0) return null;

        const pick = activeBag.shift();
        recordSeenQuestionKey("pilot:" + pick.id);
        return Object.assign({}, pick, {
            isPilot: true,
            options: fisherYatesShuffle(pick.options, sessionRandom)
        });
    }

    function dealUnseenScrambleOrRotate(targetGrade) {
        buildExpandedLevelPools();
        const words = SCRAMBLE_CATALOG.filter(function (e) { return targetGrade >= e.grades[0] && targetGrade <= e.grades[1]; });
        const bagKey = "scramble:g" + targetGrade;
        const unseen = function (e) { return !hasSeenQuestionKey("scramble:" + e.word); };
        shuffleBags[bagKey] = Array.isArray(shuffleBags[bagKey])
            ? shuffleBags[bagKey].filter(unseen)
            : fisherYatesShuffle(words.filter(unseen), sessionRandom);

        if (shuffleBags[bagKey].length === 0) {
            const rotated = dealFromCurriculumShuffleBags(targetGrade, "story");
            if (rotated) return rotated;
            clearSpecificHistoryKeys(words.map(function (e) { return "scramble:" + e.word; }));
            shuffleBags[bagKey] = fisherYatesShuffle(words, sessionRandom);
        }

        const entry = shuffleBags[bagKey].shift();
        if (!entry) return null;
        recordSeenQuestionKey("scramble:" + entry.word);
        const scrambledDisplay = makeHardScrambleWord(entry.word);
        // Short words get other real words as choices; long words get close misspellings.
        const isShort = entry.grades[1] <= 4;
        const distractors = isShort
            ? fisherYatesShuffle(words.filter(function (e) { return e.grades[1] === entry.grades[1] && e.word !== entry.word; }), sessionRandom).slice(0, 3).map(function (e) { return e.word; })
            : buildNearMissScrambleDistractors(entry.word);
        const opts = uniqueOptions(entry.word, distractors);
        const scrCards = ["Old-Growth Douglas Fir", "Woodland Sword Fern", "Golden Larch Needles", "Hiker's Stone Cairn", "Barometric Air Pressure", "Explorer's Footing"];
        const cardPick = scrCards[stringHash(entry.word) % scrCards.length];
        return {
            id: "scr-" + entry.word,
            kind: "scramble",
            subject: "lang",
            grade: targetGrade,
            tier: entry.tier || 1,
            q: isShort ? "Unscramble [ " + scrambledDisplay + " ]. Clue: " + entry.clue : "Decoded Field Journal (" + entry.word.length + " letters): Unscramble [ " + scrambledDisplay + " ] — Clue: " + entry.clue,
            options: fisherYatesShuffle(opts, sessionRandom),
            answer: entry.word,
            clue: isShort ? "It starts with " + entry.word[0] + " and has " + entry.word.length + " letters." : "Starts with \"" + entry.word.slice(0, 2) + "...\" and ends with \"..." + entry.word.slice(-2) + "\" (" + entry.word.length + " letters total).",
            cardTitle: cardPick,
            cardIcon: "🔤",
            fact: entry.fact
        };
    }

    function dealUnseenRiddleOrRotate(targetGrade) {
        // The riddles are written for about Grade 3 and up
        if (targetGrade < 3) return dealFromCurriculumShuffleBags(targetGrade, null);
        buildExpandedLevelPools();
        if (!Array.isArray(shuffleBags.riddle)) {
            const unseen = RIDDLE_CATALOG.filter(function (rt) {
                return !hasSeenQuestionKey("riddle:" + rt.id);
            });
            shuffleBags.riddle = fisherYatesShuffle(unseen, sessionRandom);
        } else {
            shuffleBags.riddle = shuffleBags.riddle.filter(function (rt) {
                return !hasSeenQuestionKey("riddle:" + rt.id);
            });
        }

        if (shuffleBags.riddle.length === 0 || sessionRandom() < 0.45) {
            const rotated = dealFromCurriculumShuffleBags(targetGrade, null);
            if (rotated) return rotated;
        }

        if (shuffleBags.riddle.length > 0) {
            const pick = shuffleBags.riddle.shift();
            recordSeenQuestionKey("riddle:" + pick.id);
            return Object.assign({}, pick, {
                grade: targetGrade,
                options: fisherYatesShuffle(pick.options, sessionRandom)
            });
        }
        return null;
    }

    function dealUnseenTemplateFromCatalog(bagName, prefix, catalog, targetGrade) {
        buildExpandedLevelPools();
        if (!Array.isArray(shuffleBags[bagName])) {
            const unseen = catalog.filter(function (item) {
                return !hasSeenQuestionKey(prefix + ":" + item.id);
            });
            shuffleBags[bagName] = fisherYatesShuffle(unseen, sessionRandom);
        } else {
            shuffleBags[bagName] = shuffleBags[bagName].filter(function (item) {
                return !hasSeenQuestionKey(prefix + ":" + item.id);
            });
        }
        if (shuffleBags[bagName].length === 0) return null;
        const pick = shuffleBags[bagName].shift();
        recordSeenQuestionKey(prefix + ":" + pick.id);
        return Object.assign({}, pick, {
            grade: targetGrade,
            options: fisherYatesShuffle(pick.options, sessionRandom)
        });
    }

    function getUniqueQuestionCounts() {
        buildExpandedLevelPools();
        const bank = window.ALL_CURRICULUM || [];
        const bankByKind = {};
        let grade4Story = 0;
        bank.forEach(function (q) {
            bankByKind[q.kind] = (bankByKind[q.kind] || 0) + 1;
            if (q.grade === 4 && q.kind === "story") grade4Story++;
        });
        const totalWritten = bank.length + RIDDLE_CATALOG.length + ECO_CATALOG.length + ATLAS_CATALOG.length + SCRAMBLE_CATALOG.length;
        return {
            bankTotal: bank.length,
            bankByKind: bankByKind,
            grade4Story: grade4Story,
            riddles: RIDDLE_CATALOG.length,
            ecologyTemplates: ECO_CATALOG.length,
            atlasTemplates: ATLAS_CATALOG.length,
            scrambles: SCRAMBLE_CATALOG.length,
            totalUniqueWritten: totalWritten
        };
    }

    function getBalancedQuestionForPlayer(player, preferredKind, opts) {
        buildExpandedLevelPools();
        const optionsCfg = opts || {};
        const gs = window.gameState || { level: 1, seenQuestionKeys: new Set(), ageBand: "9-11", curriculumTrack: "all" };
        syncSeenQuestionsWithHistory(gs.seenQuestionKeys);

        const tierBoost = optionsCfg.tierBoost ? 1 : 0;
        let kindReq = preferredKind || null;
        if (gs.curriculumTrack === "public" && kindReq === "faith") {
            kindReq = null;
        }
        // "Faith & Family Life only": every stone asks a faith question
        if (gs.curriculumTrack === "catholic") kindReq = "faith";

        // Adaptive difficulty: shift the grade by how this child is doing in this subject
        const learning = window.RiddleLearning;
        const adaptiveShift = learning ? learning.shiftFor(player, kindReq) : 0;
        const targetGrade = Math.max(1, Math.min(12, getEffectiveGrade(player) + adaptiveShift + tierBoost));

        // 1. Parent Topic Lock always takes strict priority across restarts
        if (isTopicLocked(player)) {
            const lockedDeal = dealFromTopicLockedBag(player, targetGrade);
            if (lockedDeal) return lockedDeal;
        }

        // 1b. A missed question that is due for its second chance
        const due = learning && ["scramble", "riddle"].indexOf(kindReq) === -1
            ? learning.takeDueQuestion(player, kindReq, isTrackAllowed) : null;
        if (due) {
            recordSeenQuestionKey("pilot:" + due.id);
            return Object.assign({}, due, {
                isPilot: true,
                isReview: true,
                options: fisherYatesShuffle(due.options, sessionRandom)
            });
        }

        // 2. Scramble & Riddle stones use tracked unseen bags and rotate into 518-bank when seen
        if (kindReq === "scramble") {
            const scr = dealUnseenScrambleOrRotate(targetGrade);
            if (scr) return scr;
        }
        if (kindReq === "riddle") {
            const rid = dealUnseenRiddleOrRotate(targetGrade);
            if (rid) return rid;
        }

        // 2b. Blend unseen Ontario Ecology & Canadian Atlas templates (~30% when unseen) with zero repeats
        if (kindReq === "weather" && targetGrade >= 4 && targetGrade <= 8 && sessionRandom() < 0.30) {
            const ecoPick = dealUnseenTemplateFromCatalog("eco", "eco", ECO_CATALOG, targetGrade);
            if (ecoPick) return ecoPick;
        }
        if (kindReq === "history" && targetGrade >= 4 && targetGrade <= 8 && sessionRandom() < 0.30) {
            const atlasPick = dealUnseenTemplateFromCatalog("atlas", "atlas", ATLAS_CATALOG, targetGrade);
            if (atlasPick) return atlasPick;
        }

        // 2c. Half of math stones use fresh numbers, which also makes the written bank last longer
        if (kindReq === "math" && sessionRandom() < 0.5) return dealUniqueParametricMath(targetGrade);

        // 3. Primary 518-question Grade ± 1 Shuffle-Bag Dealer (+ Thin-Kind Rotation)
        if (isPilotEligible(player)) {
            const dealt = dealFromCurriculumShuffleBags(targetGrade, kindReq);
            if (dealt) return dealt;
        }

        // 4. Final safety net: tracked parametric Ontario Math
        return dealUniqueParametricMath(targetGrade);
    }

    /* ------------------------------------------------------------------------
       6. GRADE-SCALED CLUE LOCK & DETERMINISTIC DAILY RIDDLE
       ------------------------------------------------------------------------ */
    function generateAgeScaledClueLock(playerOrBand) {
        let g = 4;
        if (typeof playerOrBand === "string") {
            g = gradeForBand(playerOrBand);
        } else if (playerOrBand && typeof playerOrBand === "object") {
            g = getEffectiveGrade(playerOrBand);
        }

        if (g <= 3) {
            const a = 3 + Math.floor(Math.random() * 7);
            const b = 2 + Math.floor(Math.random() * 8);
            const ans = a + b;
            return {
                text: "Warm-up Lock: What is " + a + " + " + b + "?",
                ans: ans,
                options: fisherYatesShuffle(uniqueOptions(ans, [ans + 2, Math.max(1, ans - 2), ans + 4]).map(Number))
            };
        }
        if (g <= 6) {
            const a = 3 + Math.floor(Math.random() * 7);
            const b = 2 + Math.floor(Math.random() * 5);
            const c = 1 + Math.floor(Math.random() * 6);
            const ans = a * b - c;
            return {
                text: "Warm-up Lock: What is (" + a + " × " + b + ") − " + c + "?",
                ans: ans,
                options: fisherYatesShuffle(uniqueOptions(ans, [ans + 3, ans - 2, ans + 5]).map(Number))
            };
        }
        const a = 6 + Math.floor(Math.random() * 6);
        const b = 4 + Math.floor(Math.random() * 5);
        const c = 3 + Math.floor(Math.random() * 6);
        const ans = a * b - c;
        return {
            text: "Warm-up Lock: What is (" + a + " × " + b + ") − " + c + "?",
            ans: ans,
            options: fisherYatesShuffle(uniqueOptions(ans, [ans + 3, ans - 2, ans + 6]).map(Number))
        };
    }

    function getDailyRiddleForDate(dateStr, playerOrGrade, curriculumTrack) {
        const bank = window.ALL_CURRICULUM || [];
        let g = 4;
        if (typeof playerOrGrade === "number") g = playerOrGrade;
        else if (typeof playerOrGrade === "string") g = gradeForBand(playerOrGrade);
        else if (playerOrGrade && typeof playerOrGrade === "object") g = getEffectiveGrade(playerOrGrade);

        const track = curriculumTrack || ((window.gameState && window.gameState.curriculumTrack) || "all");
        let pool = bank.filter(function (q) {
            const trackOk = track === "catholic" ? q.track === "catholic" : track === "all" || (q.track !== "catholic" && q.subject !== "re" && q.subject !== "fle");
            return q.grade === g && trackOk;
        });
        if (!pool.length) {
            pool = bank.filter(function (q) {
                return Math.abs(q.grade - g) <= 1 && (track === "catholic" ? q.track === "catholic" : track === "all" || q.track !== "catholic");
            });
        }
        if (!pool.length) pool = bank;

        const seed = stringHash("riddle-realm-daily-" + dateStr + "-g" + g + "-" + track);
        const chosen = pool[seed % pool.length];
        const rng = makeSeededRng(seed + 101);
        return Object.assign({}, chosen, {
            options: fisherYatesShuffle(chosen.options, rng)
        });
    }

    // Riddles, word scrambles, nature and map questions, for the review page
    function getOtherWrittenQuestions() {
        buildExpandedLevelPools();
        return RIDDLE_CATALOG.concat(ECO_CATALOG, ATLAS_CATALOG).concat(SCRAMBLE_CATALOG.map(function (e) {
            return { id: "scramble-" + e.word, kind: "scramble", q: "Unscramble the word", answer: e.word, options: [e.word], fact: e.fact, clue: "Shown with the letters: " + e.clue + " (Grades " + e.grades.join(" to ") + ")" };
        }));
    }

    // Export everything globally for game.js
    window.getOtherWrittenQuestions = getOtherWrittenQuestions;
    window.PROCEDURAL_POOLS = PROCEDURAL_POOLS;
    window.buildExpandedLevelPools = buildExpandedLevelPools;
    window.fisherYatesShuffle = fisherYatesShuffle;
    window.gradeForBand = gradeForBand;
    window.bandForGrade = bandForGrade;
    window.getPlayerGrade = getPlayerGrade;
    window.getEffectiveGrade = getEffectiveGrade;
    window.getPlayerBand = getPlayerBand;
    window.isTopicLocked = isTopicLocked;
    window.curriculumTopicKey = curriculumTopicKey;
    window.curriculumTopicLabel = curriculumTopicLabel;
    window.getLockableTopics = getLockableTopics;
    window.getCurriculumBank = getCurriculumBank;
    window.isPilotEligible = isPilotEligible;
    window.getBalancedQuestionForPlayer = getBalancedQuestionForPlayer;
    window.generateAgeScaledClueLock = generateAgeScaledClueLock;
    window.getDailyRiddleForDate = getDailyRiddleForDate;
    window.loadPersistentQuestionHistory = loadPersistentQuestionHistory;
    window.syncSeenQuestionsWithHistory = syncSeenQuestionsWithHistory;
    window.recordSeenQuestionKey = recordSeenQuestionKey;
    window.resetPersistentQuestionHistory = resetPersistentQuestionHistory;
    window.getSeenQuestionHistoryCount = getSeenQuestionHistoryCount;
    window.getUniqueQuestionCounts = getUniqueQuestionCounts;
})();