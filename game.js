// The Riddle Realm Quest 3D — game.js
/* ============================================================================
   THE RIDDLE REALM QUEST 3D — CORE GAME ENGINE (Fix 7a + 7b + Batch 1 Landmarks)
   File: game.js
   Clean, self-contained game engine with safe fallbacks for optional modules,
   data-driven TRAIL_LANDMARK_TYPES registry, optional 2–3 stone side-trail
   detour loops, turn state management, challenge modals, and local persistence.
   ============================================================================ */

(function initRiddleRealmGame() {
    "use strict";

    /* ------------------------------------------------------------------------
       1. CONSTANTS & STORAGE KEYS
       ------------------------------------------------------------------------ */
    const BOARD_TILES = 28;
    const TOTAL_LEVELS = 32;
    const SAVE_STORAGE_KEY = "riddle_realm_quest_save_v2";
    const BASE_CAMP_STORAGE_KEY = "riddle_realm_base_camp_v1";
    const PASS_STORAGE_KEY = "riddle_realm_explorer_pass_v1";
    const PARENT_PIN_KEY = "riddle_realm_parent_pin";
    const QUICK_GRADE_KEY = "riddle_realm_quick_grade_v1";
    const QUESTIONS_PER_QUEST = 4;
    const QUESTION_SOURCE_KEY = "riddle_realm_question_source_v1";
    const DEVICE_LINK_PREF_KEY = "riddle_realm_last_device_link_v1";
    const COLLECTION_STORAGE_KEY = "riddle_realm_collection_v1";

    let COMMERCIAL_GATE_ENABLED = false;
    window.BOARD_TILES = BOARD_TILES;
    window.TOTAL_LEVELS = TOTAL_LEVELS;

    /* ------------------------------------------------------------------------
       2. CATALOGS & REALM DEFINITIONS
       ------------------------------------------------------------------------ */
    const FIELD_GUIDE_CATALOG = [
        { set: "Woodland Animals", icon: "🦌", title: "White-Tailed Deer", fact: "Deer leave two-toed heart-shaped tracks in soft forest mud and flash their white tails to alert the herd." },
        { set: "Woodland Animals", icon: "🦅", title: "Red-Tailed Valley Hawk", fact: "Hawks ride rising warm air currents called thermals so they can soar for hours without flapping." },
        { set: "Woodland Animals", icon: "🐻‍❄️", title: "Arctic Polar Bear", fact: "Polar bear fur looks snow-white around Hudson Bay, though each hollow hair shaft is transparent." },
        { set: "Woodland Animals", icon: "🦫", title: "North American Beaver", fact: "Beavers build dams of branches and mud that create rich wetland ponds supporting frogs, turtles, and fish." },
        { set: "Trees & Plants", icon: "🌲", title: "Old-Growth Douglas Fir", fact: "Evergreen conifers keep wax-coated needles year-round, sheltering wildlife and capturing mountain mist." },
        { set: "Trees & Plants", icon: "🌿", title: "Woodland Sword Fern", fact: "Ferns reproduce using tiny spores under their fronds instead of seeds and stabilize shaded stream banks." },
        { set: "Trees & Plants", icon: "🍄", title: "Mycorrhizal Forest Network", fact: "Underground fungal threads connect tree roots, helping older trees trade nutrients and water with saplings." },
        { set: "Trees & Plants", icon: "🍂", title: "Golden Larch Needles", fact: "Tamarack larches turn brilliant gold every autumn and shed their needles before freezing Ontario winters." },
        { set: "Rocks & Landforms", icon: "🪨", title: "Limestone Gorge Cliffs", fact: "Sedimentary limestone formed from ancient seabed shells and is slowly carved into dramatic gorges by rivers." },
        { set: "Rocks & Landforms", icon: "🗿", title: "Hiker's Stone Cairn", fact: "Stacked stone cairns guide mountain travelers safely across exposed rocky ridges above the treeline." },
        { set: "Rocks & Landforms", icon: "🌱", title: "Forest Humus Topsoil", fact: "Decomposers turn fallen leaves into rich dark topsoil—taking centuries to build a single inch." },
        { set: "Rocks & Landforms", icon: "💎", title: "Crystalline Quartz Vein", fact: "Hard quartz crystals (Mohs hardness 7) form inside cooling rock cracks of the ancient Canadian Shield." },
        { set: "Weather & Sky", icon: "🌍", title: "Axial Tilt & Seasons", fact: "Earth's 23.5-degree tilt as it orbits the Sun gives Canada warm summers and snowy winters." },
        { set: "Weather & Sky", icon: "🌊", title: "Maritime Heat Capacity", fact: "Oceans and Great Lakes warm and cool much slower than land, moderating nearby coastal temperatures." },
        { set: "Weather & Sky", icon: "🧭", title: "Barometric Air Pressure", fact: "A falling barometer reading shows dropping air pressure and warns that clouds or rain are approaching." },
        { set: "Weather & Sky", icon: "🥾", title: "Explorer's Footing", fact: "Careful observation, honest effort, and stewardship turn every wilderness hike into lasting wisdom." }
    ];

    const PAWN_COLORS = [
        { id: "emerald", name: "Emerald", hex: "#10b981", num: 0x10b981 },
        { id: "crimson", name: "Crimson", hex: "#ef4444", num: 0xef4444 },
        { id: "sapphire", name: "Sapphire", hex: "#3b82f6", num: 0x3b82f6 },
        { id: "amber", name: "Amber", hex: "#f59e0b", num: 0xf59e0b },
        { id: "violet", name: "Violet", hex: "#8b5cf6", num: 0x8b5cf6 },
        { id: "coral", name: "Coral", hex: "#f97316", num: 0xf97316 },
        { id: "teal", name: "Teal", hex: "#14b8a6", num: 0x14b8a6 },
        { id: "gold", name: "Gold", hex: "#eab308", num: 0xeab308 }
    ];
    window.PAWN_COLORS = PAWN_COLORS;

    const AVATARS = [
        { id: "owl", icon: "🦉", name: "Barn Owl" },
        { id: "fox", icon: "🦊", name: "Red Fox" },
        { id: "turtle", icon: "🐢", name: "Painted Turtle" },
        { id: "hawk", icon: "🦅", name: "Valley Hawk" },
        { id: "bear", icon: "🐻", name: "Black Bear" },
        { id: "deer", icon: "🦌", name: "Whitetail Deer" },
        { id: "wolf", icon: "🐺", name: "Timber Wolf" },
        { id: "dolphin", icon: "🐬", name: "River Dolphin" }
    ];
    window.AVATARS = AVATARS;

    const SPECIALTIES = [
        { id: "scholar", icon: "📚", name: "Nature Scholar", desc: "Starts with 10 gems · +5 bonus gems on every solved puzzle." },
        { id: "prospector", icon: "⛏️", name: "Gem Prospector", desc: "Starts with 25 gems · +20 gems (instead of 12) on Quartz Veins." },
        { id: "climber", icon: "🧗", name: "Trail Climber", desc: "Starts with 10 gems, 1 free Safety Helmet & 1 free Spyglass." },
        { id: "navigator", icon: "🔭", name: "Starlight Navigator", desc: "Starts with 10 gems & 2 free 50/50 Spyglasses." },
        { id: "tinkerer", icon: "⚙️", name: "Field Engineer", desc: "Starts with 10 gems · +1 bonus step added to every dice roll." },
        { id: "naturalist", icon: "🐾", name: "Wildlife Tracker", desc: "Starts with 10 gems · +2 bonus steps on Quartz Vein milestones." },
        { id: "guardian", icon: "🛡️", name: "Trail Guardian", desc: "Starts with 10 gems & 2 free Safety Helmets." }
    ];

    const COOP_ROLES = [
        { id: "reader", icon: "📖", name: "Reader", desc: "Unlocks the trail hint automatically for the team!" },
        { id: "navigator", icon: "🧭", name: "Navigator", desc: "Grants +1 bonus step on dice rolls and Trail Fork shortcuts!" },
        { id: "quartermaster", icon: "🎒", name: "Quartermaster", desc: "Discounts Outfitter supplies by 5 💎 & adds +3 team gems on solves!" },
        { id: "spotter", icon: "🦅", name: "Wildlife Spotter", desc: "Doubles 3D Wildlife & Plant spotting rewards to +6 💎!" }
    ];

    const REALM_THEMES = [
        { name: "Whispering Cedar Valley", biome: "valley", skyTop: "#38bdf8", skyHorizon: "#bae6fd", fog: 0xbae6fd, ground: 0x3b7a42, mountain: 0x475569, water: 0x0284c7, stoneTint: 0xd6d3d1 },
        { name: "Limestone Gorge", biome: "gorge", skyTop: "#d97706", skyHorizon: "#fde68a", fog: 0xfde68a, ground: 0xb45309, mountain: 0x7c2d12, water: 0x0369a1, stoneTint: 0xfef3c7 },
        { name: "Emerald Kelp Coast", biome: "coast", skyTop: "#0284c7", skyHorizon: "#bae6fd", fog: 0xbae6fd, ground: 0xe2c792, mountain: 0x64748b, water: 0x06b6d4, stoneTint: 0xf5e6c8 },
        { name: "Sunstone Canyon", biome: "gorge", skyTop: "#ea580c", skyHorizon: "#fed7aa", fog: 0xfed7aa, ground: 0x9a3412, mountain: 0x451a03, water: 0x0ea5e9, stoneTint: 0xffedd5 },
        { name: "Redwood Canopy", biome: "valley", skyTop: "#059669", skyHorizon: "#a7f3d0", fog: 0xa7f3d0, ground: 0x365314, mountain: 0x451a03, water: 0x1d4ed8, stoneTint: 0xd6d3d1 },
        { name: "Glacier Meltwater Pass", biome: "coast", skyTop: "#60a5fa", skyHorizon: "#e0f2fe", fog: 0xe0f2fe, ground: 0xcbd5e1, mountain: 0x94a3b8, water: 0x38bdf8, stoneTint: 0xf1f5f9 },
        { name: "Amber Prairie", biome: "gorge", skyTop: "#d97706", skyHorizon: "#fef08a", fog: 0xfef08a, ground: 0x854d0e, mountain: 0x713f12, water: 0x0284c7, stoneTint: 0xfef9c3 },
        { name: "Basalt Waterfall Ridge", biome: "coast", skyTop: "#1e40af", skyHorizon: "#bae6fd", fog: 0xbae6fd, ground: 0xd6c08a, mountain: 0x334155, water: 0x0891b2, stoneTint: 0xe2e8f0 },
        { name: "Alpine Research Station", biome: "gorge", skyTop: "#2563eb", skyHorizon: "#e0f2fe", fog: 0xe0f2fe, ground: 0x64748b, mountain: 0x475569, water: 0x0ea5e9, stoneTint: 0xe2e8f0 },
        { name: "Rainforest Canopy Expedition", biome: "valley", skyTop: "#047857", skyHorizon: "#a7f3d0", fog: 0xa7f3d0, ground: 0x166534, mountain: 0x14532d, water: 0x0d9488, stoneTint: 0xd1fae5 },
        { name: "Glacier Summit Expedition", biome: "coast", skyTop: "#1d4ed8", skyHorizon: "#f0f9ff", fog: 0xf0f9ff, ground: 0xdbeafe, mountain: 0x64748b, water: 0x38bdf8, stoneTint: 0xf8fafc }
    ];
    window.REALM_THEMES = REALM_THEMES;

    const LIFE_LESSONS = [
        { title: "Curiosity & Listening", ocsge: "OCSGE: An Effective Communicator — Listens actively and critically to understand and learn.", quote: "The loudest wind misses the quietest clue; true wisdom begins when we pause and listen.", story: "You noticed details others would rush past and solved every riddle with patience." },
        { title: "Honesty & Integrity", ocsge: "OCSGE: A Discerning Believer — Integrates faith, truth, and moral integrity into daily choices.", quote: "Like clear mountain spring water, telling the truth keeps every path trustworthy.", story: "Your steady, honest effort carried you safely across the gorge." },
        { title: "Perseverance", ocsge: "OCSGE: A Self-Directed, Responsible, Lifelong Learner — Demonstrates flexibility and perseverance.", quote: "A canyon is never crossed in a single leap—small, faithful steps conquer the widest divide.", story: "Even when the trail grew steep, you kept moving forward one milestone at a time." },
        { title: "Kindness & Teamwork", ocsge: "OCSGE: A Collaborative Contributor — Finds meaning and dignity in working together.", quote: "Every tree in the forest shares roots beneath the soil; helping others strengthens everyone.", story: "Your generosity and care brightened the entire expedition." },
        { title: "Gratitude", ocsge: "OCSGE: A Caring Family Member — Brings gratitude, respect, and compassion to family and community.", quote: "Even the smallest wildflower thrives when it appreciates the morning rain.", story: "Celebrating small discoveries turned a long hike into a joyful adventure." },
        { title: "Courage to Try Again", ocsge: "OCSGE: A Reflective, Creative and Holistic Thinker — Learns thoughtfully from every step.", quote: "Stumbling on loose gravel doesn't end the climb—standing back up is what makes an explorer.", story: "Every setback became a stepping stone toward mastering tougher challenges." },
        { title: "Stewardship of Nature", ocsge: "OCSGE: A Responsible Citizen — Respects the environment and uses resources wisely.", quote: "We do not inherit the wilderness from our ancestors; we care for it for those who follow.", story: "By studying ecology and wildlife, you learned how every living thing connects." }
    ];

    const WARDROBE = {
        hat: [
            { id: "ranger", name: "Ranger Hat", icon: "🤠", cost: 0, style: "ranger", color: 0xa16207 },
            { id: "cap", name: "Trail Cap", icon: "🧢", cost: 30, style: "cap", color: 0x2563eb },
            { id: "forestcap", name: "Forest Cap", icon: "🌲", cost: 35, style: "cap", color: 0x15803d },
            { id: "beanie", name: "Wool Beanie", icon: "🧶", cost: 40, style: "beanie", color: 0xdc2626 },
            { id: "flowers", name: "Wildflower Crown", icon: "🌼", cost: 50, style: "crown", color: 0x4d7c0f },
            { id: "pith", name: "Desert Explorer Helmet", icon: "🏜️", cost: 60, style: "pith", color: 0xd6c08a },
            { id: "rainhat", name: "Coastal Rain Hat", icon: "🌧️", cost: 0, style: "rainhat", color: 0xeab308, collectionSet: "Trees & Plants" },
            { id: "goggles", name: "Golden Summit Goggles", icon: "🥽", cost: 0, style: "goggles", color: 0xf59e0b, collectionSet: "Weather & Sky" }
        ],
        scarf: [
            { id: "gold", name: "Gold", cost: 0, color: 0xfbbf24 },
            { id: "red", name: "Cardinal Red", cost: 20, color: 0xdc2626 },
            { id: "blue", name: "Lake Blue", cost: 20, color: 0x2563eb },
            { id: "green", name: "Moss Green", cost: 20, color: 0x16a34a },
            { id: "purple", name: "Lupine Purple", cost: 25, color: 0x7c3aed },
            { id: "white", name: "Snowy White", cost: 25, color: 0xf8fafc },
            { id: "valley_scarf", name: "Explorer Scarf", icon: "🧣", cost: 0, color: 0x10b981, collectionSet: "Woodland Animals" }
        ],
        pack: [
            { id: "brown", name: "Leather Brown", cost: 0, color: 0x8b5a2b },
            { id: "forest", name: "Forest Green", cost: 25, color: 0x166534 },
            { id: "sky", name: "Sky Blue", cost: 25, color: 0x0284c7 },
            { id: "sunset", name: "Sunset Orange", cost: 30, color: 0xea580c },
            { id: "berry", name: "Berry Pink", cost: 30, color: 0xbe185d },
            { id: "climbing_pack", name: "Climbing Gloves & Pack", icon: "🧤", cost: 0, color: 0xb45309, collectionSet: "Rocks & Landforms" }
        ]
    };

    const COLLECTION_SET_REWARDS = [
        { set: "Woodland Animals", shortPlural: "valley animals", realmTag: "Cedar Valley Set", slot: "scarf", id: "valley_scarf", icon: "🧣", name: "Explorer Scarf" },
        { set: "Trees & Plants", shortPlural: "coastal & forest plants", realmTag: "Coast & Canopy Set", slot: "hat", id: "rainhat", icon: "🌧️", name: "Coastal Rain Hat" },
        { set: "Rocks & Landforms", shortPlural: "gorge rocks & landforms", realmTag: "Limestone Gorge Set", slot: "pack", id: "climbing_pack", icon: "🧤", name: "Climbing Gloves & Pack" },
        { set: "Weather & Sky", shortPlural: "summit sky entries", realmTag: "Summit Sky Set", slot: "hat", id: "goggles", icon: "🥽", name: "Golden Summit Goggles" }
    ];

    /* ------------------------------------------------------------------------
       2B. SINGLE DATA-DRIVEN TRAIL LANDMARK REGISTRY (Fix 7a + Batch 1: #1–#5)
       Adding new batches only adds rows here + prop mesh cases in world3d.js!
       ------------------------------------------------------------------------ */
    const TRAIL_LANDMARK_TYPES = [
        {
            id: "waterfall_crossing",
            num: 1,
            name: "Waterfall Crossing",
            icon: "🌊",
            stoneTint: 0x67e8f9,
            mapHex: "#38bdf8",
            biomes: ["valley", "coast", "gorge"],
            kind: "story",
            rewardType: "gems",
            bonusGems: 16,
            propType: "waterfall",
            inspectDesc: "Read the falls sign & solve a Trail Story to cross the misty bridge (+16 Gems)"
        },
        {
            id: "rope_bridge",
            num: 2,
            name: "Rope Bridge",
            icon: "🌉",
            stoneTint: 0xfcd34d,
            mapHex: "#f59e0b",
            biomes: ["gorge", "valley", "coast"],
            kind: "math",
            rewardType: "shortcut_choice",
            bonusGems: 14,
            propType: "rope_bridge",
            inspectDesc: "Solve a Math plank check to choose +2 bonus stones across the bridge or +8 extra Gems!"
        },
        {
            id: "lookout_tower",
            num: 3,
            name: "Lookout Tower",
            icon: "🗼",
            stoneTint: 0xfda4af,
            mapHex: "#fb7185",
            biomes: ["valley", "gorge", "coast"],
            kind: "history",
            rewardType: "peek_tiles",
            bonusGems: 14,
            propType: "lookout_tower",
            inspectDesc: "Climb & read the landscape (Atlas) to peek at upcoming stones + earn a free Spyglass!"
        },
        {
            id: "animal_tracks",
            num: 4,
            name: "Animal Tracks",
            icon: "🐾",
            stoneTint: 0x86efac,
            mapHex: "#34d399",
            biomes: ["valley", "coast", "gorge"],
            kind: "weather",
            rewardType: "card_chance",
            bonusGems: 14,
            propType: "animal_tracks",
            inspectDesc: "Identify wildlife clues (Ecology) for +14 Gems & a guaranteed Field Guide sticker!"
        },
        {
            id: "berry_patch",
            num: 5,
            name: "Berry Patch",
            icon: "🫐",
            stoneTint: 0xc4b5fd,
            mapHex: "#a78bfa",
            biomes: ["valley", "coast"],
            kind: "scramble",
            rewardType: "gems",
            bonusGems: 16,
            propType: "berry_patch",
            inspectDesc: "Unscramble nature vocabulary at the berry bushes to gather +16 Gems!"
        },
        {
            id: "stream_stones",
            num: 6,
            name: "Stream Stepping Stones",
            icon: "🪨",
            stoneTint: 0x93c5fd,
            mapHex: "#60a5fa",
            biomes: ["valley", "coast", "gorge"],
            kind: "math",
            rewardType: "gems",
            bonusGems: 16,
            propType: "stream_stones",
            inspectDesc: "Hop the number pattern across the creek (Math sequence) for +16 Gems!"
        },
        {
            id: "crystal_cave",
            num: 7,
            name: "Crystal Cave",
            icon: "💎",
            stoneTint: 0xe879f9,
            mapHex: "#d946ef",
            biomes: ["gorge", "valley"],
            kind: "weather",
            rewardType: "gem_bonus",
            bonusGems: 20,
            propType: "crystal_cave",
            inspectDesc: "Explore bright sunlit mineral crystals (Science) for a +20 Gem bonus!"
        },
        {
            id: "wildflower_meadow",
            num: 8,
            name: "Wildflower Meadow",
            icon: "🌼",
            stoneTint: 0xfef08a,
            mapHex: "#facc15",
            biomes: ["valley", "coast"],
            kind: "weather",
            rewardType: "spotting_bonus",
            bonusGems: 14,
            propType: "wildflower_meadow",
            inspectDesc: "Watch pollinators at work (Ecology) for +14 Gems & a +6 💎 spotting bonus!"
        },
        {
            id: "marsh_boardwalk",
            num: 9,
            name: "Marsh Boardwalk",
            icon: "🦆",
            stoneTint: 0x5eead4,
            mapHex: "#14b8a6",
            biomes: ["valley", "coast"],
            kind: "story",
            rewardType: "gems",
            bonusGems: 16,
            propType: "marsh_boardwalk",
            inspectDesc: "Read wetland tales along the cedar boardwalk (Trail Story) for +16 Gems!"
        },
        {
            id: "beaver_dam",
            num: 10,
            name: "Beaver Dam",
            icon: "🦫",
            stoneTint: 0xfdba74,
            mapHex: "#fb923c",
            biomes: ["valley", "coast"],
            kind: "math",
            rewardType: "card_chance",
            bonusGems: 16,
            propType: "beaver_dam",
            inspectDesc: "Count logs & branches with nature's engineers (Eco + Math) for +16 Gems & a Field Guide sticker!"
        },
        {
            id: "eagle_nest",
            num: 11,
            name: "Eagle Nest Lookout",
            icon: "🦅",
            stoneTint: 0xfde68a,
            mapHex: "#eab308",
            biomes: ["valley", "gorge", "coast"],
            kind: "weather",
            rewardType: "spotting_bonus",
            bonusGems: 14,
            propType: "eagle_nest",
            inspectDesc: "Spot and identify soaring valley birds (Ecology) for +14 Gems & a +6 💎 bird-spotting bonus!"
        },
        {
            id: "fossil_bed",
            num: 12,
            name: "Fossil Bed",
            icon: "🐚",
            stoneTint: 0xd6d3d1,
            mapHex: "#a8a29e",
            biomes: ["gorge", "coast"],
            kind: "history",
            rewardType: "card_chance",
            bonusGems: 16,
            propType: "fossil_bed",
            inspectDesc: "Brush away ancient sand to identify stone fossils (Science & History) for +16 Gems & a Field Guide sticker!"
        },
        {
            id: "old_mill",
            num: 13,
            name: "Old Mill",
            icon: "⚙️",
            stoneTint: 0xfed7aa,
            mapHex: "#d97706",
            biomes: ["valley", "coast"],
            kind: "math",
            rewardType: "gems",
            bonusGems: 16,
            propType: "old_mill",
            inspectDesc: "Calculate grain sacks and waterwheel gears (Math + History) for +16 Gems!"
        },
        {
            id: "lighthouse_point",
            num: 14,
            name: "Lighthouse Point",
            icon: "🚨",
            stoneTint: 0xfca5a5,
            mapHex: "#ef4444",
            biomes: ["coast"],
            kind: "history",
            rewardType: "peek_tiles",
            bonusGems: 16,
            propType: "lighthouse_point",
            inspectDesc: "Read coastal navigation signals (Atlas) to peek at upcoming stones + earn a free Spyglass!"
        },
        {
            id: "glacier_tongue",
            num: 15,
            name: "Glacier Tongue",
            icon: "🧊",
            stoneTint: 0xbae6fd,
            mapHex: "#38bdf8",
            biomes: ["coast", "gorge"],
            kind: "weather",
            rewardType: "gems",
            bonusGems: 18,
            propType: "glacier_tongue",
            inspectDesc: "Study glacial ice, meltwater, and states of water (Science) for +18 Gems!"
        },
        {
            id: "hot_spring",
            num: 16,
            name: "Hot Spring",
            icon: "♨️",
            stoneTint: 0x67e8f9,
            mapHex: "#06b6d4",
            biomes: ["gorge", "valley", "coast"],
            kind: "weather",
            rewardType: "card_chance",
            bonusGems: 14,
            propType: "hot_spring",
            inspectDesc: "Rest by geothermal waters (Science) for +14 Gems & a Field Guide fact card!"
        },
        {
            id: "orchard_rows",
            num: 17,
            name: "Orchard Rows",
            icon: "🍎",
            stoneTint: 0xfca5a5,
            mapHex: "#f87171",
            biomes: ["valley", "coast"],
            kind: "math",
            rewardType: "gems",
            bonusGems: 16,
            propType: "orchard_rows",
            inspectDesc: "Count rows × trees apple arrays (Math) for +16 Gems!"
        },
        {
            id: "star_clearing",
            num: 18,
            name: "Star Clearing",
            icon: "✨",
            stoneTint: 0x818cf8,
            mapHex: "#6366f1",
            biomes: ["gorge", "valley", "coast"],
            kind: "scramble",
            rewardType: "gems",
            bonusGems: 16,
            propType: "star_clearing",
            inspectDesc: "Unscramble constellation & night-sky terms (Science · Scramble) for +16 Gems!"
        },
        {
            id: "treehouse_library",
            num: 19,
            name: "Treehouse Library",
            icon: "📚",
            stoneTint: 0xfde047,
            mapHex: "#eab308",
            biomes: ["valley", "coast", "gorge"],
            kind: "story",
            rewardType: "gems",
            bonusGems: 18,
            propType: "treehouse_library",
            inspectDesc: "Guaranteed Trail Story reading nook in the treetops for +18 Gems!"
        },
        {
            id: "market_camp",
            num: 20,
            name: "Market Camp",
            icon: "🏕️",
            stoneTint: 0xfdba74,
            mapHex: "#f97316",
            biomes: ["valley", "gorge", "coast"],
            kind: "math",
            rewardType: "gear_discount",
            bonusGems: 14,
            propType: "market_camp",
            inspectDesc: "Calculate coins, change & fair trades (Math) for +14 Gems & 5 💎 off Outfitter gear!"
        }
    ];

    function getTrailLandmarkById(id) {
        return TRAIL_LANDMARK_TYPES.find(function (t) { return t.id === id; }) || null;
    }
    window.TRAIL_LANDMARK_TYPES = TRAIL_LANDMARK_TYPES;
    window.getTrailLandmarkById = getTrailLandmarkById;

    const WARDROBE_TABS = [
        { slot: "hat", label: "🎩 Hats" },
        { slot: "scarf", label: "🧣 Scarves" },
        { slot: "pack", label: "🎒 Packs" }
    ];
    let wardrobeTab = "hat";

    /* ------------------------------------------------------------------------
       3. SAFE FALLBACKS FOR OPTIONAL MODULES (AUDIO & CURRICULUM)
       ------------------------------------------------------------------------ */
    function safeCallSfx(name) {
        try {
            if (typeof window.playSfx === "function") window.playSfx(name);
        } catch (e) {}
    }

    function safeEnsureAudio() {
        try {
            if (typeof window.ensureAudioContext === "function") window.ensureAudioContext();
        } catch (e) {}
    }

    function safeDuckMusic(duck) {
        try {
            if (typeof window.duckMusicForReading === "function") window.duckMusicForReading(duck);
        } catch (e) {}
    }

    function fallbackQuestion(player, preferredKind) {
        const grade = (player && Number.isInteger(player.grade)) ? player.grade : 4;
        const a = 6 + ((player && player.position) || 1);
        const b = 4;
        const sum = a + b;
        const kind = preferredKind || "math";
        return {
            id: "fallback-" + kind + "-" + a + "-" + b,
            kind: kind,
            grade: grade,
            tier: 1,
            curriculum: "Ontario Curriculum · Grade " + grade,
            passage: "On the trail between Base Camp and the ridge, explorers count landmarks to stay oriented.",
            q: "Trail Check: What is " + a + " + " + b + "?",
            options: [String(sum), String(sum + 2), String(sum - 1), String(sum + 4)],
            answer: String(sum),
            clue: "Add " + a + " and " + b + " together.",
            fact: a + " + " + b + " = " + sum + "."
        };
    }

    function pickQuestionSafe(player, preferredKind, opts) {
        try {
            if (typeof window.getBalancedQuestionForPlayer === "function") {
                const q = window.getBalancedQuestionForPlayer(player, preferredKind, opts || {});
                if (q && q.q && Array.isArray(q.options) && q.options.length > 0) return q;
            }
        } catch (e) {}
        return fallbackQuestion(player, preferredKind);
    }

    /* ------------------------------------------------------------------------
       4. STATE & PERSISTENCE
       ------------------------------------------------------------------------ */
    function loadSavedDeviceLinkPref() {
        try {
            const v = localStorage.getItem(DEVICE_LINK_PREF_KEY);
            return (v === "cross" || v === "same") ? v : "same";
        } catch (e) { return "same"; }
    }

    function saveDeviceLinkPref(val) {
        try { localStorage.setItem(DEVICE_LINK_PREF_KEY, val); } catch (e) {}
    }

    const setupConfig = {
        ageBand: "9-11",
        curriculumTrack: "all",
        mode: "solo",
        deviceLink: loadSavedDeviceLinkPref(),
        localCount: 2,
        multiStyle: "race",
        onlineRole: "host",
        roomCode: "",
        draftExplorers: []
    };

    const gameState = {
        started: false,
        ageBand: "9-11",
        curriculumTrack: "all",
        mode: "solo",
        baseMode: "solo",
        multiStyle: "race",
        onlineRole: "host",
        roomCode: "",
        currentTurnIndex: 0,
        turnCounter: 0,
        level: 1,
        themeIndex: 0,
        realmHistory: [0],
        players: [],
        boardTiles: [],
        sideTrails: [],
        solvedTiles: [],
        solvedSideStones: [],
        triggeredHazards: [],
        seenQuestionKeys: new Set(),
        discoveryCards: [],
        spotted: [],
        hiddenItemsFound: [],
        unlockedSetRewards: [],
        trailKeeperUnlocked: false,
        trailKeeperDate: "",
        activeChallenge: null,
        activeClueLock: null,
        isRolling: false,
        cameraMode: "trail",
        wardrobeView: false,
        sprint: null,
        pendingRouteChoice: "gorge"
    };
    window.gameState = gameState;

    function sanitizeName(raw, fallback) {
        const clean = String(raw || "").replace(/[<>&"'`]/g, "").trim().slice(0, 16);
        return clean || (fallback || "Explorer");
    }

    function normalizeRoomCode(raw) {
        return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 16);
    }

    function getCurrentRealmTheme() {
        const idx = Number.isInteger(gameState.themeIndex) ? gameState.themeIndex : (gameState.level - 1);
        return REALM_THEMES[((idx % REALM_THEMES.length) + REALM_THEMES.length) % REALM_THEMES.length];
    }
    window.getCurrentRealmTheme = getCurrentRealmTheme;

    /* ---- Realm goals: each right answer finds a part, and three parts open the summit.
       Progress is simply the right answers in this realm, so nothing new has to be saved. ---- */
    const GOAL_BONUS_GEMS = 15;

    function getCurrentRealmGoal() {
        const goals = window.REALM_GOALS;
        const at = REALM_THEMES.indexOf(getCurrentRealmTheme());
        return (goals && goals[at]) || null;
    }

    function partsFound(player) {
        const p = player || gameState.players[gameState.currentTurnIndex];
        return Math.min(3, (p && p.realmCorrectCount) || 0);
    }
    window.getCurrentRealmGoal = getCurrentRealmGoal;
    window.getGoalPartsFound = function () { return partsFound(); };

    // A picture of the building site, with the explorer standing beside it
    function drawGoalPicture(canvasId, player, cheering) {
        const pic = document.getElementById(canvasId);
        if (!pic || !player || typeof window.drawExplorerScene !== "function") return;
        let ok = false;
        try { ok = window.drawExplorerScene(pic, player, { position: BOARD_TILES - 2, sideTrail: null }, cheering, true); } catch (e) {}
        pic.classList.toggle("hidden", !ok);
    }

    function openRealmGoal() {
        const goal = getCurrentRealmGoal();
        const modal = document.getElementById("goal-modal");
        const player = gameState.players[gameState.currentTurnIndex];
        if (!goal || !modal || !player) return;
        const found = partsFound(player);
        document.getElementById("goal-realm").textContent = "Realm " + gameState.level + " · " + getCurrentRealmTheme().name;
        document.getElementById("goal-title").textContent = goal.icon + " " + goal.title;
        document.getElementById("goal-story").textContent = found >= 3 ? goal.ending : goal.story;
        document.getElementById("goal-parts").innerHTML = goal.parts.map(function (p, i) {
            return '<div class="goal-part ' + (i < found ? "is-found" : "") + '"><span class="goal-part-icon">' + p.icon + '</span><span>' + p.name + '</span>' +
                '<span class="goal-part-state">' + (i < found ? "✅ Found" : "To find") + '</span></div>';
        }).join("");
        document.getElementById("goal-how").textContent = found >= 3
            ? "The summit is open. Keep hiking!"
            : "Each right answer finds one part. Find all 3 to open the summit.";
        document.getElementById("goal-go-btn").textContent = found ? "Keep hiking →" : "Let's go! →";
        modal.classList.remove("hidden");
        const pic = document.getElementById("goal-canvas");
        if (pic) pic.classList.remove("hidden");
        if (typeof window.setGoalParts === "function") window.setGoalParts(found);
        drawGoalPicture("goal-canvas", player, found >= 3);
    }

    function readGoalAloud() {
        const story = document.getElementById("goal-story");
        const how = document.getElementById("goal-how");
        if (!("speechSynthesis" in window)) return;
        stopReadAloud();
        try { window.speechSynthesis.speak(new SpeechSynthesisUtterance(story.textContent + " " + how.textContent)); } catch (e) {}
    }

    function closeRealmGoal() {
        stopReadAloud();
        closeModal("goal-modal");
    }

    function pickNextThemeIndex(routeChoice) {
        const current = Number.isInteger(gameState.themeIndex) ? gameState.themeIndex : (gameState.level - 1);
        const wantBiomes = routeChoice === "coast" ? ["coast", "valley"] : ["gorge"];
        if (!Array.isArray(gameState.realmHistory)) gameState.realmHistory = [current];
        const lastSeen = function (idx) { return gameState.realmHistory.lastIndexOf(idx); };
        const candidates = REALM_THEMES.map(function (t, idx) { return { t: t, idx: idx }; })
            .filter(function (c) { return c.idx !== current && wantBiomes.indexOf(c.t.biome) !== -1; });
        if (candidates.length) {
            candidates.sort(function (a, b) {
                return lastSeen(a.idx) - lastSeen(b.idx) ||
                    ((a.idx - current + REALM_THEMES.length) % REALM_THEMES.length) - ((b.idx - current + REALM_THEMES.length) % REALM_THEMES.length);
            });
            const pick = candidates[0].idx;
            gameState.realmHistory.push(pick);
            if (gameState.realmHistory.length > 30) gameState.realmHistory.shift();
            return pick;
        }
        return (current + 1) % REALM_THEMES.length;
    }

    function saveExpeditionToLocal() {
        try {
            const payload = {
                ageBand: gameState.ageBand,
                curriculumTrack: gameState.curriculumTrack,
                commercialGateEnabled: COMMERCIAL_GATE_ENABLED,
                mode: gameState.mode,
                baseMode: gameState.baseMode || gameState.mode,
                multiStyle: gameState.multiStyle,
                onlineRole: gameState.onlineRole || "host",
                roomCode: gameState.roomCode,
                currentTurnIndex: gameState.currentTurnIndex,
                turnCounter: gameState.turnCounter,
                level: gameState.level,
                themeIndex: gameState.themeIndex,
                realmHistory: gameState.realmHistory || [],
                players: gameState.players,
                boardTiles: gameState.boardTiles,
                sideTrails: gameState.sideTrails || [],
                solvedTiles: gameState.solvedTiles || [],
                solvedSideStones: gameState.solvedSideStones || [],
                triggeredHazards: gameState.triggeredHazards,
                seenQuestionKeys: Array.from(gameState.seenQuestionKeys || []),
                discoveryCards: gameState.discoveryCards,
                spotted: gameState.spotted || [],
                hiddenItemsFound: gameState.hiddenItemsFound || [],
                unlockedSetRewards: gameState.unlockedSetRewards || [],
                trailKeeperUnlocked: Boolean(gameState.trailKeeperUnlocked),
                trailKeeperDate: gameState.trailKeeperDate || ""
            };
            localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
            savePersistentCollection();
        } catch (e) {}
    }
    window.saveExpeditionToLocal = saveExpeditionToLocal;

    function loadPersistentCollection() {
        try {
            const raw = localStorage.getItem(COLLECTION_STORAGE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    }

    function savePersistentCollection() {
        try {
            const payload = {
                discoveryCards: gameState.discoveryCards || [],
                hiddenItemsFound: gameState.hiddenItemsFound || [],
                unlockedSetRewards: gameState.unlockedSetRewards || [],
                trailKeeperUnlocked: Boolean(gameState.trailKeeperUnlocked),
                trailKeeperDate: gameState.trailKeeperDate || ""
            };
            localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(payload));
        } catch (e) {}
    }

    function mergePersistentCollectionIntoGame() {
        const savedCol = loadPersistentCollection();
        if (!Array.isArray(gameState.discoveryCards)) gameState.discoveryCards = [];
        if (!Array.isArray(gameState.hiddenItemsFound)) gameState.hiddenItemsFound = [];
        if (!Array.isArray(gameState.unlockedSetRewards)) gameState.unlockedSetRewards = [];

        // Always include starter Explorer's Footing entry
        const starter = FIELD_GUIDE_CATALOG[FIELD_GUIDE_CATALOG.length - 1];
        if (starter && !gameState.discoveryCards.some(function (c) { return c.title === starter.title; })) {
            gameState.discoveryCards.push(Object.assign({}, starter));
        }

        if (savedCol) {
            if (Array.isArray(savedCol.discoveryCards)) {
                savedCol.discoveryCards.forEach(function (card) {
                    if (card && card.title && !gameState.discoveryCards.some(function (c) { return c.title === card.title; })) {
                        gameState.discoveryCards.push(card);
                    }
                });
            }
            if (Array.isArray(savedCol.hiddenItemsFound)) {
                savedCol.hiddenItemsFound.forEach(function (lvl) {
                    if (Number.isInteger(lvl) && gameState.hiddenItemsFound.indexOf(lvl) === -1) {
                        gameState.hiddenItemsFound.push(lvl);
                    }
                });
            }
            if (Array.isArray(savedCol.unlockedSetRewards)) {
                savedCol.unlockedSetRewards.forEach(function (key) {
                    if (typeof key === "string" && gameState.unlockedSetRewards.indexOf(key) === -1) {
                        gameState.unlockedSetRewards.push(key);
                    }
                });
            }
            if (savedCol.trailKeeperUnlocked) gameState.trailKeeperUnlocked = true;
            if (savedCol.trailKeeperDate && !gameState.trailKeeperDate) gameState.trailKeeperDate = savedCol.trailKeeperDate;
        }
        checkAndSyncCollectionRewards(null, { silent: true });
    }

    function isTrailKeeperUnlocked() {
        const discovered = new Set((gameState.discoveryCards || []).map(function (c) { return c.title; }));
        const allFound = FIELD_GUIDE_CATALOG.every(function (item) { return discovered.has(item.title); });
        return Boolean(gameState.trailKeeperUnlocked || allFound);
    }
    window.isTrailKeeperUnlocked = isTrailKeeperUnlocked;

    function loadSavedExpeditionData() {
        try {
            const raw = localStorage.getItem(SAVE_STORAGE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    }

    function getPlayerGradeSafe(player) {
        if (typeof window.getPlayerGrade === "function") return window.getPlayerGrade(player);
        return (player && Number.isInteger(player.grade)) ? player.grade : 4;
    }

    function getEffectiveGradeSafe(player) {
        if (typeof window.getEffectiveGrade === "function") return window.getEffectiveGrade(player);
        return Math.max(1, Math.min(12, getPlayerGradeSafe(player) + ((player && player.challenge) || 0)));
    }

    function isTopicLockedSafe(player) {
        if (typeof window.isTopicLocked === "function") return window.isTopicLocked(player);
        return Boolean(player && player.topicLock && Array.isArray(player.lockedTopics) && player.lockedTopics.length > 0);
    }

    function showToast(htmlMsg) {
        const el = document.getElementById("world-event-toast");
        if (el) el.innerHTML = htmlMsg;
    }
    window.showToast = showToast;

    let turnBannerTimer = null;
    function showTurnBannerText(text) {
        const wrap = document.getElementById("turn-banner");
        const inner = document.getElementById("turn-banner-inner");
        if (!wrap || !inner) return;
        clearTimeout(turnBannerTimer);
        inner.textContent = text;
        wrap.classList.remove("hidden");
        turnBannerTimer = setTimeout(function () { wrap.classList.add("hidden"); }, 1750);
    }

    function showTurnBanner(player) {
        if (!player) return;
        const av = AVATARS.find(function (a) { return a.id === player.avatar; }) || AVATARS[0];
        showTurnBannerText(av.icon + " " + player.name + "'s Turn!");
    }

    function setGuideExpression(mood) {
        const box = document.getElementById("guide-portrait-box");
        if (!box) return;
        box.classList.remove("mood-happy", "mood-encourage", "mood-roll");
        void box.offsetWidth;
        if (mood === "happy") box.classList.add("mood-happy");
        else if (mood === "encourage") box.classList.add("mood-encourage");
        else if (mood === "roll") box.classList.add("mood-roll");
    }

    function isTeamCoopMode() {
        return gameState.multiStyle === "coop" || gameState.mode === "team" || gameState.baseMode === "team";
    }

    function getActiveCoopRole() {
        if (!isTeamCoopMode()) return null;
        return COOP_ROLES[(gameState.turnCounter || 0) % COOP_ROLES.length];
    }

    function addGemsToActivePool(player, amount) {
        if (!player || amount === 0) return;
        if (isTeamCoopMode()) {
            const nextTotal = Math.max(0, (player.gems || 0) + amount);
            gameState.players.forEach(function (p) { p.gems = nextTotal; });
        } else {
            player.gems = Math.max(0, (player.gems || 0) + amount);
        }
    }

    function awardFieldGuideCardForQuestion(qObj) {
        if (!qObj) return null;
        if (!Array.isArray(gameState.discoveryCards)) gameState.discoveryCards = [];
        const discovered = new Set(gameState.discoveryCards.map(function (c) { return c.title; }));
        const candidates = [];
        if (qObj.cardTitle) candidates.push(qObj.cardTitle);
        if (qObj.cardAltTitle && candidates.indexOf(qObj.cardAltTitle) === -1) {
            candidates.push(qObj.cardAltTitle);
        }
        for (let i = 0; i < candidates.length; i++) {
            const title = candidates[i];
            if (!discovered.has(title)) {
                const catalogMatch = FIELD_GUIDE_CATALOG.find(function (item) { return item.title === title; });
                if (catalogMatch) {
                    const entry = Object.assign({}, catalogMatch);
                    gameState.discoveryCards.push(entry);
                    checkAndSyncCollectionRewards(gameState.players[gameState.currentTurnIndex], { deferCertificate: true });
                    return entry;
                }
            }
        }
        return null;
    }

    function grantUnlockedRewardToPlayers(slot, id, autoEquipPlayer) {
        const key = slot + ":" + id;
        let equippedNow = false;
        (gameState.players || []).forEach(function (p) {
            const look = getPlayerCosmetics(p);
            if (look.owned.indexOf(key) === -1) look.owned.push(key);
            if (autoEquipPlayer && p.id === autoEquipPlayer.id) {
                look[slot] = id;
                equippedNow = true;
            }
        });
        if (equippedNow && typeof window.rebuildExplorerPawns === "function") {
            window.rebuildExplorerPawns();
        }
    }

    function checkAndSyncCollectionRewards(activePlayer, opts) {
        const cfg = opts || {};
        const silent = Boolean(cfg.silent);
        if (!Array.isArray(gameState.unlockedSetRewards)) gameState.unlockedSetRewards = [];
        const discovered = new Set((gameState.discoveryCards || []).map(function (c) { return c.title; }));
        const newlyUnlockedSets = [];

        COLLECTION_SET_REWARDS.forEach(function (rew) {
            const setCards = FIELD_GUIDE_CATALOG.filter(function (c) { return c.set === rew.set; });
            const complete = setCards.length > 0 && setCards.every(function (c) { return discovered.has(c.title); });
            const rewKey = rew.slot + ":" + rew.id;
            if (complete) {
                const isFirstTime = gameState.unlockedSetRewards.indexOf(rewKey) === -1;
                if (isFirstTime) {
                    gameState.unlockedSetRewards.push(rewKey);
                    newlyUnlockedSets.push(rew);
                }
                grantUnlockedRewardToPlayers(rew.slot, rew.id, (!silent && isFirstTime) ? activePlayer : null);
            }
        });

        const totalFound = FIELD_GUIDE_CATALOG.filter(function (c) { return discovered.has(c.title); }).length;
        let newlyTrailKeeper = false;
        if (totalFound >= FIELD_GUIDE_CATALOG.length && !gameState.trailKeeperUnlocked) {
            gameState.trailKeeperUnlocked = true;
            if (!gameState.trailKeeperDate) {
                gameState.trailKeeperDate = new Date().toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
            }
            newlyTrailKeeper = true;
        }

        savePersistentCollection();

        if (!silent) {
            if (newlyUnlockedSets.length > 0) {
                const first = newlyUnlockedSets[0];
                safeCallSfx("summit");
                showTurnBannerText("🎁 Set Complete! Unlocked " + first.icon + " " + first.name + "!");
                showToast("🎁 <strong>" + first.set + " Complete!</strong> Unlocked & equipped <strong>" + first.icon + " " + first.name + "</strong>!");
            }
            if (newlyTrailKeeper) {
                safeCallSfx("summit");
                showTurnBannerText("🏅 TRAIL KEEPER UNLOCKED!");
                if (cfg.deferCertificate) {
                    gameState._pendingCertificatePopup = true;
                } else {
                    setTimeout(function () { openTrailKeeperCertificate(); }, 650);
                }
            }
        }
        return { newlyUnlockedSets: newlyUnlockedSets, newlyTrailKeeper: newlyTrailKeeper };
    }

    function equipCollectionReward(slot, id) {
        const player = gameState.players[gameState.currentTurnIndex] || gameState.players[0];
        if (!player || !WARDROBE[slot]) return;
        const rewKey = slot + ":" + id;
        if ((gameState.unlockedSetRewards || []).indexOf(rewKey) === -1) return;
        const look = getPlayerCosmetics(player);
        if (look.owned.indexOf(rewKey) === -1) look.owned.push(rewKey);
        look[slot] = id;
        safeCallSfx("correct");
        if (typeof window.rebuildExplorerPawns === "function") window.rebuildExplorerPawns();
        updateAllHUD();
        saveExpeditionToLocal();
        const guideModal = document.getElementById("guide-modal");
        if (guideModal && !guideModal.classList.contains("hidden")) {
            openFieldGuide();
        }
        const item = WARDROBE[slot].find(function (i) { return i.id === id; });
        if (item) showToast("👕 " + player.name + " equipped <strong>" + (item.icon || "✨") + " " + item.name + "</strong>!");
    }

    function openTrailKeeperCertificate() {
        if (!isTrailKeeperUnlocked()) return;
        const player = gameState.players[gameState.currentTurnIndex] || gameState.players[0];
        const av = player ? (AVATARS.find(function (a) { return a.id === player.avatar; }) || AVATARS[0]) : AVATARS[0];
        const nameEl = document.getElementById("cert-explorer-name");
        const gradeEl = document.getElementById("cert-grade-label");
        const dateEl = document.getElementById("cert-date-label");
        if (nameEl) nameEl.textContent = av.icon + " " + (player ? player.name : "Explorer");
        if (gradeEl) gradeEl.textContent = "🏅 Trail Keeper · Grade " + (player ? getEffectiveGradeSafe(player) : 4);
        if (dateEl) {
            if (!gameState.trailKeeperDate) {
                gameState.trailKeeperDate = new Date().toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
                savePersistentCollection();
            }
            dateEl.textContent = gameState.trailKeeperDate;
        }
        const certModal = document.getElementById("certificate-modal");
        if (certModal) certModal.classList.remove("hidden");
    }

    /* ------------------------------------------------------------------------
       6. WARDROBE & WORLD TAP DISCOVERY
       ------------------------------------------------------------------------ */
    function getPlayerCosmetics(player) {
        if (!player.cosmetics || typeof player.cosmetics !== "object") {
            player.cosmetics = { owned: ["hat:ranger", "scarf:gold", "pack:brown"], hat: "ranger", scarf: "gold", pack: "brown" };
        }
        if (!Array.isArray(player.cosmetics.owned)) player.cosmetics.owned = ["hat:ranger", "scarf:gold", "pack:brown"];
        return player.cosmetics;
    }

    function getEquippedItem(player, slot) {
        const look = getPlayerCosmetics(player);
        return WARDROBE[slot].find(function (i) { return i.id === look[slot]; }) || WARDROBE[slot][0];
    }
    window.getEquippedItem = getEquippedItem;

    function openWardrobe() {
        const player = gameState.players[gameState.currentTurnIndex];
        if (!player) return;
        gameState.wardrobeView = true;
        renderWardrobe();
        const modal = document.getElementById("wardrobe-modal");
        if (modal) modal.classList.remove("hidden");
    }

    function closeWardrobe() {
        gameState.wardrobeView = false;
        const modal = document.getElementById("wardrobe-modal");
        if (modal) modal.classList.add("hidden");
    }

    function setWardrobeTab(slot) {
        wardrobeTab = slot;
        renderWardrobe();
    }

    function renderWardrobe() {
        const player = gameState.players[gameState.currentTurnIndex];
        if (!player) return;
        const look = getPlayerCosmetics(player);
        const ownerEl = document.getElementById("wardrobe-owner");
        const balEl = document.getElementById("wardrobe-gem-balance");
        const tabsEl = document.getElementById("wardrobe-tabs");
        const listEl = document.getElementById("wardrobe-list");
        if (ownerEl) ownerEl.textContent = player.name + "'s look";
        if (balEl) balEl.textContent = player.gems;
        if (tabsEl) {
            tabsEl.innerHTML = WARDROBE_TABS.map(function (t) {
                return '<button type="button" onclick="setWardrobeTab(\'' + t.slot + '\')" class="gchip ' + (wardrobeTab === t.slot ? "is-selected" : "") + '">' + t.label + '</button>';
            }).join("");
        }
        if (listEl) {
            listEl.innerHTML = WARDROBE[wardrobeTab].map(function (item) {
                const key = wardrobeTab + ":" + item.id;
                const owned = look.owned.indexOf(key) !== -1 || (gameState.unlockedSetRewards || []).indexOf(key) !== -1;
                const equipped = look[wardrobeTab] === item.id;
                const hex = "#" + item.color.toString(16).padStart(6, "0");
                const preview = (wardrobeTab === "hat" || item.icon)
                    ? '<div class="ward-preview">' + (item.icon || "✨") + '</div>'
                    : '<div class="ward-preview"><span class="swatch !w-9 !h-9" style="background:' + hex + '"></span></div>';
                const action = equipped
                    ? '<span class="own-pill !bg-emerald-500/25 !text-emerald-200">✅ Wearing</span>'
                    : owned
                        ? '<button type="button" onclick="wardrobeAction(\'' + wardrobeTab + '\', \'' + item.id + '\')" class="gbtn gbtn-green !py-1.5 !px-3 text-sm">Wear</button>'
                        : item.collectionSet
                            ? '<button type="button" onclick="closeWardrobe(); openFieldGuide();" class="own-pill !bg-amber-400/20 !text-amber-200 hover:!bg-amber-400/30 cursor-pointer" title="Complete the ' + item.collectionSet + ' set in your Field Guide">🎒 ' + item.collectionSet + ' Set</button>'
                            : '<button type="button" onclick="wardrobeAction(\'' + wardrobeTab + '\', \'' + item.id + '\')" class="gbtn gbtn-gold !py-1.5 !px-3 text-sm" ' + (player.gems < item.cost ? "disabled" : "") + '>' + item.cost + ' 💎</button>';
                return '<div class="ward-item ' + (equipped ? "is-equipped" : "") + '">' + preview + '<div class="font-display font-bold text-white text-sm text-center leading-tight">' + item.name + '</div>' + action + '</div>';
            }).join("");
        }
    }

    function wardrobeAction(slot, id) {
        const player = gameState.players[gameState.currentTurnIndex];
        if (!player) return;
        const item = WARDROBE[slot].find(function (i) { return i.id === id; });
        if (!item) return;
        const look = getPlayerCosmetics(player);
        const key = slot + ":" + id;
        const unlockedViaSet = (gameState.unlockedSetRewards || []).indexOf(key) !== -1;
        if (unlockedViaSet && look.owned.indexOf(key) === -1) look.owned.push(key);
        if (look.owned.indexOf(key) === -1) {
            if (item.collectionSet) {
                showToast("🎒 Complete the <strong>" + item.collectionSet + "</strong> set in your Field Guide to unlock " + item.name + "!");
                return;
            }
            if (player.gems < item.cost) {
                safeCallSfx("wrong");
                showToast("You need " + item.cost + " 💎 for the " + item.name + ". Solve more trail puzzles!");
                return;
            }
            addGemsToActivePool(player, -item.cost);
            look.owned.push(key);
            safeCallSfx("correct");
            showToast("👕 " + player.name + " bought the " + item.name + "!");
        } else {
            safeCallSfx("step");
        }
        look[slot] = id;
        if (typeof window.rebuildExplorerPawns === "function") window.rebuildExplorerPawns();
        setTimeout(function () {
            if (typeof window.celebrateAtPlayer === "function") window.celebrateAtPlayer(player, slot === "hat" ? item.icon : "✨");
        }, 60);
        updateAllHUD();
        saveExpeditionToLocal();
        renderWardrobe();
    }

    window.onWorldPropTapped = function (info, hitPoint) {
        if (!info) return;
        const activePlayer = gameState.players[gameState.currentTurnIndex];
        safeCallSfx("step");

        if (info.isTile || !activePlayer || !gameState.started) {
            showToast("🔍 <strong>" + info.title + ":</strong> " + info.fact);
            return;
        }

        // Fix 5b: Off-Trail Hidden Ranger Field Cache (1 per realm, feeds Field Guide collection!)
        if (info.isHiddenRealmItem) {
            const lvl = info.realmLevel || gameState.level || 1;
            if (!Array.isArray(gameState.hiddenItemsFound)) gameState.hiddenItemsFound = [];
            if (gameState.hiddenItemsFound.indexOf(lvl) === -1) {
                gameState.hiddenItemsFound.push(lvl);
                if (typeof window.hideCurrentRealmRelic === "function") window.hideCurrentRealmRelic();
                safeCallSfx("correct");
                addGemsToActivePool(activePlayer, 12);

                const discovered = new Set((gameState.discoveryCards || []).map(function (c) { return c.title; }));
                const missingCards = FIELD_GUIDE_CATALOG.filter(function (c) { return !discovered.has(c.title); });
                let stickerNote = "";
                if (missingCards.length > 0) {
                    const pick = missingCards[Math.floor(Math.random() * missingCards.length)];
                    gameState.discoveryCards.push(Object.assign({}, pick));
                    stickerNote = " + 🎒 <strong>" + pick.icon + " " + pick.title + "</strong> sticker!";
                    if (hitPoint && typeof window.floatTextAtWorld === "function") {
                        window.floatTextAtWorld("🔎 " + pick.icon + " Hidden Sticker!", hitPoint, "float-blue");
                    }
                    checkAndSyncCollectionRewards(activePlayer, { deferCertificate: false });
                } else {
                    addGemsToActivePool(activePlayer, 8);
                    stickerNote = " + 8 Bonus 💎!";
                    if (hitPoint && typeof window.floatTextAtWorld === "function") {
                        window.floatTextAtWorld("🔎 +20 💎 Cache!", hitPoint);
                    }
                }
                showToast("🔎 <strong>Off-Trail Hidden Cache Found!</strong> +12 💎" + stickerNote);
                updateAllHUD();
                saveExpeditionToLocal();
            }
            return;
        }

        if (!Array.isArray(gameState.spotted)) gameState.spotted = [];
        const spotKey = gameState.level + ":" + info.title;
        const firstThisRealm = gameState.spotted.indexOf(spotKey) === -1;
        let guideMsg = "";
        const catalogMatch = FIELD_GUIDE_CATALOG.find(function (item) { return item.title === info.title; });
        if (catalogMatch && !gameState.discoveryCards.some(function (c) { return c.title === catalogMatch.title; })) {
            gameState.discoveryCards.push(Object.assign({}, catalogMatch));
            guideMsg = ' <span class="text-sky-300 font-extrabold">📖 New Field Guide entry!</span>';
            if (hitPoint && typeof window.floatTextAtWorld === "function") window.floatTextAtWorld("📖 New entry!", hitPoint, "float-blue");
            checkAndSyncCollectionRewards(activePlayer, { deferCertificate: false });
        }
        if (hitPoint && typeof window.spawnBurst === "function") {
            window.spawnBurst(hitPoint, { count: 14, colors: [0xfde68a, 0xffffff, 0x7dd3fc], speed: 3, life: 0.9, shape: "oct" });
        }
        const role = getActiveCoopRole();
        const spotGems = (role && role.id === "spotter") ? 6 : 3;

        if (firstThisRealm) {
            gameState.spotted.push(spotKey);
            addGemsToActivePool(activePlayer, spotGems);
            if (hitPoint && typeof window.floatTextAtWorld === "function") {
                window.floatTextAtWorld("+" + spotGems + " 💎", hitPoint.clone().add(new THREE.Vector3(0, 0.8, 0)));
            }
            showToast("🔍 <strong>Spotted: " + info.title + "!</strong> " + info.fact + ' <span class="text-amber-300 font-extrabold">(+' + spotGems + ' 💎)</span>' + guideMsg);
        } else {
            showToast("🔍 <strong>" + info.title + ":</strong> " + info.fact + guideMsg);
        }
        updateAllHUD();
        saveExpeditionToLocal();
    };

    /* ------------------------------------------------------------------------
       7. SETUP WIZARD, MODE SELECTION & EXPEDITION LAUNCH
       ------------------------------------------------------------------------ */
    let isJoiningLock = false;

    function getOrCreateDevicePlayerId() {
        if (!window._devicePlayerId) {
            window._devicePlayerId = "exp-" + Math.random().toString(36).substring(2, 9);
        }
        return window._devicePlayerId;
    }

    function randomizeRoomCode() {
        const first = ["MAPLE", "CEDAR", "PINE", "BIRCH", "RIVER", "CREEK", "SNOW", "SUN", "LAKE", "MIST"];
        const second = ["WOLF", "HAWK", "BEAR", "DEER", "FOX", "OWL", "PEAK", "TRAIL", "LOON", "LYNX"];
        const code = first[Math.floor(Math.random() * first.length)] + "-" + second[Math.floor(Math.random() * second.length)] + "-" + (10 + Math.floor(Math.random() * 90));
        const el = document.getElementById("room-code-input");
        if (el) el.value = code;
        setupConfig.roomCode = code;
    }

    function showSetupStep(stepNum) {
        ["setup-step-1", "setup-step-2", "setup-step-3"].forEach(function (id, idx) {
            const el = document.getElementById(id);
            if (el) el.classList.toggle("hidden", idx + 1 !== stepNum);
        });
    }

    function toggleHowToPlay() {
        const panel = document.getElementById("howto-panel");
        const chev = document.getElementById("howto-chevron");
        if (!panel || !chev) return;
        const isHidden = panel.classList.contains("hidden");
        panel.classList.toggle("hidden", !isHidden);
        chev.textContent = isHidden ? "▴" : "▾";
    }

    function selectAgeBand(band) {
        setupConfig.ageBand = band;
        ["6-8", "9-11", "12+"].forEach(function (b) {
            const btn = document.getElementById("age-btn-" + b);
            if (btn) btn.classList.toggle("is-selected", b === band);
        });
    }

    function setCurriculumTrack(track) {
        applyQuestionSource(track);
        try { localStorage.setItem(QUESTION_SOURCE_KEY, track); } catch (e) {}
        if (gameState.started) saveExpeditionToLocal();
    }

    // Question source: "all" (public + Catholic), "public", or "catholic" (Faith & Family Life only)
    function loadQuestionSource() {
        try {
            const t = localStorage.getItem(QUESTION_SOURCE_KEY);
            if (t === "all" || t === "public" || t === "catholic") return t;
        } catch (e) {}
        return null;
    }

    function applyQuestionSource(track) {
        setupConfig.curriculumTrack = track;
        gameState.curriculumTrack = track;
        ["all", "public", "catholic"].forEach(function (t) {
            ["setup-track-", "parent-track-"].forEach(function (prefix) {
                const el = document.getElementById(prefix + t);
                if (el) el.classList.toggle("is-selected", t === track);
            });
        });
        const sel = document.getElementById("quick-source-select");
        if (sel) sel.value = track;
    }

    function selectGameMode(mode) {
        setupConfig.mode = mode;
        setupConfig.multiStyle = mode === "team" ? "coop" : "race";
        ["solo", "vs", "race", "class", "team"].forEach(function (m) {
            const btn = document.getElementById("mode-btn-" + m);
            if (btn) btn.classList.toggle("is-selected", m === mode);
        });
        const nextBtn = document.getElementById("step-1-next-btn");
        if (nextBtn) {
            nextBtn.textContent = mode === "solo" ? "Next: Choose Explorer →" : "Next: One Device or Two? →";
        }
    }

    function setDeviceLink(linkType) {
        setupConfig.deviceLink = linkType === "cross" ? "cross" : "same";
        saveDeviceLinkPref(setupConfig.deviceLink);
        const sameBtn = document.getElementById("link-same");
        const crossBtn = document.getElementById("link-cross");
        if (sameBtn) sameBtn.classList.toggle("is-selected", setupConfig.deviceLink === "same");
        if (crossBtn) crossBtn.classList.toggle("is-selected", setupConfig.deviceLink === "cross");
        const sameBox = document.getElementById("same-device-box");
        const crossBox = document.getElementById("cross-device-box");
        if (sameBox) sameBox.classList.toggle("hidden", setupConfig.deviceLink !== "same");
        if (crossBox) crossBox.classList.toggle("hidden", setupConfig.deviceLink !== "cross");
        if (setupConfig.deviceLink === "cross" && setupConfig.onlineRole === "host") {
            const inp = document.getElementById("room-code-input");
            if (inp && !inp.value.trim()) randomizeRoomCode();
        }
    }

    function setLocalCount(n) {
        setupConfig.localCount = n;
        [2, 3, 4].forEach(function (c) {
            const btn = document.getElementById("cnt-" + c);
            if (btn) btn.classList.toggle("is-selected", c === n);
        });
    }

    function setOnlineRole(role) {
        setupConfig.onlineRole = role === "join" ? "join" : "host";
        const hostBtn = document.getElementById("online-role-host");
        const joinBtn = document.getElementById("online-role-join");
        if (hostBtn) hostBtn.classList.toggle("is-selected", setupConfig.onlineRole === "host");
        if (joinBtn) joinBtn.classList.toggle("is-selected", setupConfig.onlineRole === "join");
        const randBtn = document.getElementById("random-code-btn");
        if (randBtn) randBtn.classList.toggle("hidden", setupConfig.onlineRole !== "host");
        const inp = document.getElementById("room-code-input");
        if (inp && setupConfig.onlineRole === "host" && !inp.value.trim()) randomizeRoomCode();
    }

    function openSetupModalSafe(isRestartConfirm) {
        showSetupStep(1);
        setDeviceLink(loadSavedDeviceLinkPref());
        const home = document.getElementById("home-overlay");
        const modal = document.getElementById("setup-modal");
        if (home) home.classList.add("hidden");
        if (modal) modal.classList.remove("hidden");
        if (isRestartConfirm) showToast("Choose your settings for a fresh expedition.");
    }

    function openQuickJoinRoom() {
        selectGameMode("vs");
        setDeviceLink("cross");
        setOnlineRole("join");
        const home = document.getElementById("home-overlay");
        const modal = document.getElementById("setup-modal");
        if (home) home.classList.add("hidden");
        if (modal) modal.classList.remove("hidden");
        showSetupStep(2);
    }

    function closeSetupModalSafely() {
        const modal = document.getElementById("setup-modal");
        if (modal) modal.classList.add("hidden");
        if (!gameState.started) {
            const home = document.getElementById("home-overlay");
            if (home) home.classList.remove("hidden");
        }
    }

    function goFromModeStep() {
        if (setupConfig.mode === "solo") {
            goToExplorerCustomization();
        } else {
            setDeviceLink(setupConfig.deviceLink || loadSavedDeviceLinkPref());
            setOnlineRole(setupConfig.onlineRole || "host");
            showSetupStep(2);
        }
    }

    function backToStep1() { showSetupStep(1); }

    function backFromExplorersStep() {
        if (setupConfig.mode === "solo") showSetupStep(1);
        else showSetupStep(2);
    }

    function goToExplorerCustomization() {
        const isOnlineCross = setupConfig.mode !== "solo" && setupConfig.deviceLink === "cross";
        if (isOnlineCross) {
            const inp = document.getElementById("room-code-input");
            const cleanCode = normalizeRoomCode(inp ? inp.value : "");
            if (cleanCode.length < 3) {
                showToast("Please enter a Room Code with at least 3 letters or numbers.");
                return;
            }
            setupConfig.roomCode = cleanCode;
        }

        const count = setupConfig.mode === "solo" ? 1 : (isOnlineCross ? 1 : setupConfig.localCount);
        setupConfig.draftExplorers = [];
        const prefix = setupConfig.mode === "class" ? "Team" : "Explorer";
        const defaultGrade = (typeof window.gradeForBand === "function")
            ? window.gradeForBand(setupConfig.ageBand)
            : (setupConfig.ageBand === "6-8" ? 2 : (setupConfig.ageBand === "12+" ? 7 : 4));

        for (let i = 0; i < count; i++) {
            setupConfig.draftExplorers.push({
                name: count === 1 ? "Explorer" : (prefix + " " + (i + 1)),
                avatar: AVATARS[i % AVATARS.length].id,
                color: PAWN_COLORS[i % PAWN_COLORS.length].id,
                specialty: SPECIALTIES[i % SPECIALTIES.length].id,
                grade: defaultGrade,
                challenge: 0,
                sprint: false
            });
        }
        renderExplorerEditors();
        const roleLabel = setupConfig.onlineRole === "join" ? "Joining Room" : "You are the Host";
        const sumEl = document.getElementById("setup-summary-line");
        if (sumEl) {
            sumEl.textContent = setupConfig.mode === "solo"
                ? "🧭 Solo Adventure · 1 explorer on this device"
                : isOnlineCross
                    ? ("📡 " + setupConfig.mode.toUpperCase() + " · Two devices · Room " + setupConfig.roomCode + " · " + roleLabel)
                    : ("📱 " + setupConfig.mode.toUpperCase() + " · One device · " + count + " explorers passing the screen");
        }
        showSetupStep(3);
    }

    function renderExplorerEditors() {
        const container = document.getElementById("explorer-editors-container");
        if (!container) return;
        container.innerHTML = setupConfig.draftExplorers.map(function (exp, idx) {
            const col = PAWN_COLORS.find(function (c) { return c.id === exp.color; }) || PAWN_COLORS[0];
            const av = AVATARS.find(function (a) { return a.id === exp.avatar; }) || AVATARS[0];
            const effG = Math.min(12, (exp.grade || 4) + (exp.challenge || 0));
            return '<div class="gp-section space-y-3">' +
                '<div class="flex items-center gap-3">' +
                    '<div class="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl border-2 border-white/60 shrink-0" style="background:' + col.hex + '">' + av.icon + '</div>' +
                    '<div class="flex-1 min-w-0">' +
                        '<div class="gp-label mb-1">Explorer ' + (idx + 1) + ' name</div>' +
                        '<input type="text" maxlength="16" value="' + sanitizeName(exp.name) + '" onchange="setDraftField(' + idx + ', \'name\', this.value)" class="ginput w-full font-display font-bold text-base">' +
                    '</div>' +
                '</div>' +
                '<div class="text-xs text-slate-300">Plays Grade ' + effG + ' challenges with ' + av.name + ' (' + col.name + ').</div>' +
                '<div class="grid grid-cols-8 gap-1">' +
                    AVATARS.map(function (a) {
                        return '<button type="button" title="' + a.name + '" onclick="setDraftField(' + idx + ', \'avatar\', \'' + a.id + '\')" class="gchoice !p-1 text-xl ' + (exp.avatar === a.id ? "is-selected" : "") + '">' + a.icon + '</button>';
                    }).join("") +
                '</div>' +
                '<div class="flex flex-wrap gap-2">' +
                    PAWN_COLORS.map(function (c) {
                        return '<button type="button" title="' + c.name + '" onclick="setDraftField(' + idx + ', \'color\', \'' + c.id + '\')" class="swatch ' + (exp.color === c.id ? "is-selected" : "") + '" style="background:' + c.hex + '"></button>';
                    }).join("") +
                '</div>' +
            '</div>';
        }).join("");
    }

    function setDraftField(idx, field, val) {
        if (!setupConfig.draftExplorers[idx]) return;
        setupConfig.draftExplorers[idx][field] = field === "name" ? sanitizeName(val, "Explorer " + (idx + 1)) : val;
        renderExplorerEditors();
    }

    function createPlayerFromDraft(draft, idOverride) {
        const startGems = draft.specialty === "prospector" ? 25 : 10;
        const startHelmets = draft.specialty === "guardian" ? 2 : (draft.specialty === "climber" ? 1 : 0);
        const startSpyglasses = draft.specialty === "navigator" ? 2 : (draft.specialty === "climber" ? 1 : 0);
        const draftGrade = Number.isInteger(draft.grade) ? draft.grade : (setupConfig.ageBand === "6-8" ? 2 : (setupConfig.ageBand === "12+" ? 7 : 4));

        return {
            id: idOverride || getOrCreateDevicePlayerId(),
            name: sanitizeName(draft.name),
            avatar: draft.avatar || "owl",
            color: draft.color || "emerald",
            specialty: draft.specialty || "scholar",
            ready: true,
            position: 0,
            sideTrail: null,
            level: 1,
            gems: startGems,
            helmets: startHelmets,
            spyglasses: startSpyglasses,
            strideBoosts: 0,
            runTickets: 0,
            runCorrectProgress: 0,
            upgrades: { spyglassTier: 1, bootsTier: 1, compassTier: 1 },
            cosmetics: { owned: ["hat:ranger", "scarf:gold", "pack:brown"], hat: "ranger", scarf: "gold", pack: "brown" },
            streak: 0,
            consecutiveCorrect: 0,
            realmCorrectCount: 0,
            challengeTier: 1,
            summitWins: 0,
            grade: draftGrade,
            challenge: draft.challenge || 0,
            sprint: Boolean(draft.sprint),
            topicLock: false,
            lockedTopics: [],
            stats: {},
            badges: [],
            bestStreak: 0,
            summitsReached: 0,
            sprintWins: 0
        };
    }

    function generateLevelBoardTiles() {
        const baseKinds = ["story", "math", "scramble", "weather", "history", "faith", "riddle"];
        const shuffleFn = (typeof window.fisherYatesShuffle === "function")
            ? window.fisherYatesShuffle
            : function (a) { return a.slice(); };
        const kinds = shuffleFn(baseKinds);
        const theme = getCurrentRealmTheme();
        const activeBiome = (theme && theme.biome) || "valley";

        // Filter landmarks eligible for this biome; enforce <= 2 occurrences of ANY landmark type in the realm!
        const eligibleLandmarks = TRAIL_LANDMARK_TYPES.filter(function (lm) {
            return Array.isArray(lm.biomes) && lm.biomes.indexOf(activeBiome) !== -1;
        });
        const landmarkUsage = {};
        eligibleLandmarks.forEach(function (lm) { landmarkUsage[lm.id] = 0; });

        function dealBiomeLandmark(preferDistinctSet) {
            const unused = shuffleFn(eligibleLandmarks.filter(function (lm) {
                return landmarkUsage[lm.id] === 0 && (!preferDistinctSet || !preferDistinctSet.has(lm.id));
            }));
            if (unused.length > 0) {
                landmarkUsage[unused[0].id]++;
                return unused[0];
            }
            const underCap = shuffleFn(eligibleLandmarks.filter(function (lm) {
                return landmarkUsage[lm.id] < 2 && (!preferDistinctSet || !preferDistinctSet.has(lm.id));
            }));
            if (underCap.length > 0) {
                landmarkUsage[underCap[0].id]++;
                return underCap[0];
            }
            const anyUnderCap = shuffleFn(eligibleLandmarks.filter(function (lm) {
                return landmarkUsage[lm.id] < 2;
            }));
            if (anyUnderCap.length > 0) {
                landmarkUsage[anyUnderCap[0].id]++;
                return anyUnderCap[0];
            }
            return null;
        }

        // Main-trail landmark slots (4 slots when 4 biome types exist; 5 slots when >= 5 exist)
        const mainLandmarkSlots = eligibleLandmarks.length >= 5 ? [4, 8, 14, 17, 22] : [4, 8, 14, 17];
        const mainLandmarkMap = {};
        const mainChosenSet = new Set();
        mainLandmarkSlots.forEach(function (slotIdx) {
            const lm = dealBiomeLandmark(mainChosenSet);
            if (lm) {
                mainLandmarkMap[slotIdx] = lm;
                mainChosenSet.add(lm.id);
            }
        });

        const tiles = [];
        for (let i = 0; i < BOARD_TILES; i++) {
            if (i === 0) tiles.push({ index: 0, type: "start", label: "Base Camp", icon: "⛺" });
            else if (i === BOARD_TILES - 1) tiles.push({ index: i, type: "summit", label: "Summit Peak", icon: "🏔️" });
            else if (i === 10 || i === 20) tiles.push({ index: i, type: "fork", label: "Trail Fork", icon: "🔀" });
            else if (i % 6 === 0) tiles.push({ index: i, type: "hazard", label: "Loose Gravel", icon: "⚠️" });
            else if (i % 5 === 0) tiles.push({ index: i, type: "gem", label: "Quartz Vein", icon: "💎" });
            else if (mainLandmarkMap[i]) {
                const lm = mainLandmarkMap[i];
                tiles.push({
                    index: i,
                    type: "landmark",
                    landmarkId: lm.id,
                    kind: lm.kind,
                    label: lm.name,
                    icon: lm.icon
                });
            } else {
                const kind = kinds[(i + gameState.level) % kinds.length];
                tiles.push({ index: i, type: "challenge", kind: kind, label: "Tile " + (i + 1), icon: "🧭" });
            }
        }
        gameState.boardTiles = tiles;

        // Build 2 Optional Scenic Side Trails branching from Fork 10 (-> Rejoin 13) & Fork 20 (-> Rejoin 23)
        // Side Trail A has 2 detour stones; Side Trail B has 3 detour stones (or 2 when biome pool is 4 types so total <= 8 = 4x2!)
        const detourCountA = 2;
        const detourCountB = eligibleLandmarks.length >= 5 ? 3 : 2;

        function buildSideTrailLoop(id, forkIndex, rejoinIndex, count, preferredSide) {
            const detourTiles = [];
            const localSet = new Set();
            for (let s = 0; s < count; s++) {
                const lm = dealBiomeLandmark(localSet);
                if (lm) {
                    localSet.add(lm.id);
                    detourTiles.push({
                        step: s,
                        type: "landmark",
                        landmarkId: lm.id,
                        kind: lm.kind,
                        label: lm.name,
                        icon: lm.icon
                    });
                } else {
                    const fallbackKind = kinds[(forkIndex + s) % kinds.length];
                    detourTiles.push({
                        step: s,
                        type: "challenge",
                        kind: fallbackKind,
                        label: "Scenic Overlook " + (s + 1),
                        icon: "🌿"
                    });
                }
            }
            return {
                id: id,
                forkIndex: forkIndex,
                rejoinIndex: rejoinIndex,
                side: preferredSide,
                tiles: detourTiles
            };
        }

        gameState.sideTrails = [
            buildSideTrailLoop("sideA", 10, 13, detourCountA, 1),
            buildSideTrailLoop("sideB", 20, 23, detourCountB, 1)
        ];
    }

    function getActiveSideTrailForPlayer(player) {
        if (!player || !player.sideTrail || !player.sideTrail.id) return null;
        return (gameState.sideTrails || []).find(function (st) { return st.id === player.sideTrail.id; }) || null;
    }

    // Remember the grade picked on the home screen, so "Start Exploring!" suits this child
    function loadQuickGrade() {
        try {
            const g = Number(localStorage.getItem(QUICK_GRADE_KEY));
            if (Number.isInteger(g) && g >= 1 && g <= 12) return g;
        } catch (e) {}
        return 4;
    }

    function setupQuickGradeSelect() {
        const sel = document.getElementById("quick-grade-select");
        if (!sel) return;
        const current = loadQuickGrade();
        sel.innerHTML = "";
        for (let g = 1; g <= 12; g++) sel.add(new Option("Grade " + g, String(g), false, g === current));
        sel.addEventListener("change", function () {
            try { localStorage.setItem(QUICK_GRADE_KEY, sel.value); } catch (e) {}
        });
    }

    function quickStartPlayFirst() {
        const gradeSel = document.getElementById("quick-grade-select");
        const quickGrade = Number(gradeSel && gradeSel.value) || loadQuickGrade();
        safeEnsureAudio();
        safeCallSfx("step");
        setupConfig.ageBand = (typeof window.bandForGrade === "function") ? window.bandForGrade(quickGrade) : "9-11";
        setupConfig.mode = "solo";
        setupConfig.deviceLink = "same";
        setupConfig.draftExplorers = [{
            name: "Explorer",
            avatar: "owl",
            color: "emerald",
            specialty: "scholar",
            grade: quickGrade,
            challenge: 0,
            sprint: false
        }];
        const home = document.getElementById("home-overlay");
        if (home) home.classList.add("hidden");
        startExpedition();
    }

    function startExpedition() {
        if (isJoiningLock) return;
        isJoiningLock = true;
        safeEnsureAudio();
        safeCallSfx("step");

        gameState.started = true;
        gameState.ageBand = setupConfig.ageBand || "9-11";
        gameState.curriculumTrack = setupConfig.curriculumTrack || "all";
        gameState.baseMode = setupConfig.mode || "solo";
        gameState.mode = setupConfig.mode || "solo";
        gameState.multiStyle = setupConfig.mode === "team" ? "coop" : "race";
        gameState.roomCode = "";
        gameState.level = 1;
        gameState.themeIndex = 0;
        gameState.realmHistory = [0];
        gameState.currentTurnIndex = 0;
        gameState.turnCounter = 0;
        gameState.solvedTiles = [];
        gameState.solvedSideStones = [];
        gameState.triggeredHazards = [];
        gameState.spotted = [];
        gameState.isRolling = false;
        if (typeof window.syncSeenQuestionsWithHistory === "function") {
            gameState.seenQuestionKeys = window.syncSeenQuestionsWithHistory(gameState.seenQuestionKeys);
        }
        gameState.discoveryCards = [Object.assign({}, FIELD_GUIDE_CATALOG[FIELD_GUIDE_CATALOG.length - 1])];
        mergePersistentCollectionIntoGame();

        const drafts = (Array.isArray(setupConfig.draftExplorers) && setupConfig.draftExplorers.length > 0)
            ? setupConfig.draftExplorers
            : [{ name: "Explorer", avatar: "owl", color: "emerald", specialty: "scholar" }];

        const isCrossDevice = setupConfig.mode !== "solo" && setupConfig.deviceLink === "cross";
        gameState.onlineRole = setupConfig.onlineRole || "host";

        const badge = document.getElementById("dice-result-badge");
        if (badge) badge.textContent = "-";
        const setupModal = document.getElementById("setup-modal");
        const homeOverlay = document.getElementById("home-overlay");
        const roomBanner = document.getElementById("room-status-banner");
        if (setupModal) setupModal.classList.add("hidden");
        if (homeOverlay) homeOverlay.classList.add("hidden");

        if (isCrossDevice) {
            gameState.mode = "online";
            gameState.roomCode = setupConfig.roomCode || "PINE-HAWK-42";
            const localP = createPlayerFromDraft(drafts[0], getOrCreateDevicePlayerId());
            gameState.players = [localP];
            openCrossDeviceLobby(localP);
            setTimeout(function () { isJoiningLock = false; }, 350);
            return;
        }

        if (roomBanner) roomBanner.classList.add("hidden");
        gameState.players = drafts.map(function (d, idx) {
            return createPlayerFromDraft(d, "local-p-" + idx);
        });
        checkAndSyncCollectionRewards(null, { silent: true });

        generateLevelBoardTiles();
        if (typeof window.initThreeScene === "function") {
            try { window.initThreeScene(); } catch (e) {}
        }
        updateAllHUD();
        saveExpeditionToLocal();
        showToast("Tap Roll Trail Dice to move, or tap any animal, tree, or stone in the 3D valley!");
        openRealmGoal();

        setTimeout(function () { isJoiningLock = false; }, 350);
    }

    function resumeSavedExpedition() {
        const saved = loadSavedExpeditionData();
        if (!saved || !Array.isArray(saved.players) || saved.players.length === 0) {
            quickStartPlayFirst();
            return;
        }
        safeEnsureAudio();
        gameState.started = true;
        gameState.ageBand = saved.ageBand || "9-11";
        applyQuestionSource(loadQuestionSource() || saved.curriculumTrack || "all");
        gameState.mode = saved.mode || "solo";
        gameState.baseMode = saved.baseMode || gameState.mode;
        gameState.multiStyle = saved.multiStyle || "race";
        gameState.currentTurnIndex = saved.currentTurnIndex || 0;
        gameState.turnCounter = saved.turnCounter || 0;
        gameState.level = saved.level || 1;
        gameState.themeIndex = Number.isInteger(saved.themeIndex) ? saved.themeIndex : (gameState.level - 1);
        gameState.realmHistory = Array.isArray(saved.realmHistory) ? saved.realmHistory : [gameState.themeIndex];
        gameState.players = saved.players;
        gameState.boardTiles = (Array.isArray(saved.boardTiles) && saved.boardTiles.length === BOARD_TILES) ? saved.boardTiles : [];
        gameState.sideTrails = Array.isArray(saved.sideTrails) ? saved.sideTrails : [];
        gameState.solvedTiles = saved.solvedTiles || [];
        gameState.solvedSideStones = Array.isArray(saved.solvedSideStones) ? saved.solvedSideStones : [];
        gameState.triggeredHazards = saved.triggeredHazards || [];
        gameState.seenQuestionKeys = new Set(saved.seenQuestionKeys || []);
        if (typeof window.syncSeenQuestionsWithHistory === "function") {
            gameState.seenQuestionKeys = window.syncSeenQuestionsWithHistory(gameState.seenQuestionKeys);
        }
        gameState.discoveryCards = saved.discoveryCards || [];
        gameState.spotted = saved.spotted || [];
        gameState.hiddenItemsFound = Array.isArray(saved.hiddenItemsFound) ? saved.hiddenItemsFound : [];
        gameState.unlockedSetRewards = Array.isArray(saved.unlockedSetRewards) ? saved.unlockedSetRewards : [];
        gameState.trailKeeperUnlocked = Boolean(saved.trailKeeperUnlocked);
        gameState.trailKeeperDate = saved.trailKeeperDate || "";
        mergePersistentCollectionIntoGame();
        gameState.isRolling = false;
        if (gameState.boardTiles.length === 0 || gameState.sideTrails.length === 0) generateLevelBoardTiles();

        const homeOverlay = document.getElementById("home-overlay");
        if (homeOverlay) homeOverlay.classList.add("hidden");
        if (typeof window.initThreeScene === "function") {
            try { window.initThreeScene(); } catch (e) {}
        }
        updateAllHUD();
        showToast("Welcome back! Resumed at Tile " + (((gameState.players[gameState.currentTurnIndex] && gameState.players[gameState.currentTurnIndex].position) || 0) + 1) + ".");
    }

    /* ------------------------------------------------------------------------
       8. TURN ROLLING, TILE EVENTS & CHALLENGE MODAL
       ------------------------------------------------------------------------ */
    function isMyTurn() {
        if (gameState.mode !== "online") return true;
        const activePlayer = gameState.players[gameState.currentTurnIndex];
        return Boolean(activePlayer && activePlayer.id === getOrCreateDevicePlayerId());
    }

    function handleRollDice() {
        if (gameState.isRolling || !isMyTurn()) return;
        if (typeof window.isGemRunActive === "function" && window.isGemRunActive()) return;
        const player = gameState.players[gameState.currentTurnIndex];
        if (!player) return;

        safeEnsureAudio();
        gameState.isRolling = true;
        const rollBtn = document.getElementById("roll-dice-btn");
        const diceBadge = document.getElementById("dice-result-badge");
        if (rollBtn) rollBtn.disabled = true;
        if (diceBadge) diceBadge.textContent = "...";

        // Work out any extra steps before the choice, so the child sees the real landing spot
        const role = getActiveCoopRole();
        const bonus = ((player.upgrades && player.upgrades.bootsTier >= 2) ? 1 : 0) +
            (player.specialty === "tinkerer" ? 1 : 0) +
            ((role && role.id === "navigator") ? 1 : 0) +
            ((player.streak >= 3) ? 1 : 0) +
            ((player.strideBoosts || 0) > 0 ? 2 : 0);
        const choices = rollTwoChoices(player, bonus);
        const ticket = ++rollTicket;

        safeCallSfx("dice");
        setGuideExpression("roll");
        if (typeof window.triggerCornerDicePopup === "function") {
            try { window.triggerCornerDicePopup(choices.map(function (c) { return c.die; })); } catch (e) {}
        }

        setTimeout(function () {
            // A restart or a resumed game during the roll cancels it
            if (ticket !== rollTicket || !gameState.isRolling) return;
            pendingRoll = { playerId: player.id, choices: choices };
            if (choices.length === 1) {
                chooseRoll(0);
                return;
            }
            showToast("🎲 Two dice! Which way will you go?");
            renderRollChoice();
        }, 820);
    }

    /* Choose your roll: two dice, the child picks one. Both always lead to different places. */
    let pendingRoll = null;
    let rollTicket = 0;

    function rollTwoChoices(player, bonus) {
        const dice = [1, 2, 3, 4, 5, 6];
        for (let i = dice.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = dice[i]; dice[i] = dice[j]; dice[j] = t;
        }
        const list = dice.map(function (die) {
            return { die: die, steps: die + bonus, bonus: bonus, spot: spotAfterSteps(player, die + bonus) };
        });
        const spotKey = function (c) { return c.spot.sideTrail ? (c.spot.sideTrail.id + c.spot.sideTrail.step) : c.spot.position; };
        const second = list.find(function (c) { return spotKey(c) !== spotKey(list[0]); });
        // Beside the summit every number can lead to the same stone, so there is nothing to choose
        return second ? [list[0], second].sort(function (x, y) { return x.die - y.die; }) : [list[0]];
    }

    // One step along the trail. The preview and the real walk both use this, so they always agree.
    function nextSpot(spot) {
        const side = getActiveSideTrailForPlayer(spot);
        if (side) {
            const step = (spot.sideTrail.step || 0) + 1;
            return step < side.tiles.length
                ? { position: spot.position, sideTrail: { id: side.id, step: step } }
                : { position: Math.min(BOARD_TILES - 1, side.rejoinIndex), sideTrail: null, rejoined: true };
        }
        return { position: Math.min(BOARD_TILES - 1, (spot.position || 0) + 1), sideTrail: null };
    }

    function spotAfterSteps(player, steps) {
        let spot = { position: player.position || 0, sideTrail: player.sideTrail || null };
        for (let i = 0; i < steps; i++) spot = nextSpot(spot);
        return spot;
    }

    function describeSpot(player, spot) {
        const side = getActiveSideTrailForPlayer(spot);
        const tile = side ? side.tiles[spot.sideTrail.step] : gameState.boardTiles[spot.position];
        if (!tile) return { icon: "🧭", name: "Trail stone", note: "" };
        const lm = tile.type === "landmark" ? getTrailLandmarkById(tile.landmarkId) : null;
        if (lm) return { icon: lm.icon, name: lm.name, note: "+" + lm.bonusGems + " 💎" };
        if (tile.type === "summit") {
            const need = 3 - (player.realmCorrectCount || 0);
            return { icon: "🏔️", name: "Summit", note: need > 0 ? "🔒 " + need + (need === 1 ? " part to find" : " parts to find") : "Open!" };
        }
        if (tile.type === "gem") return { icon: "💎", name: "Quartz Vein", note: "+" + (player.specialty === "prospector" ? 20 : 12) + " 💎" };
        if (tile.type === "fork") return { icon: "🔀", name: "Trail Fork", note: "Pick a path" };
        if (tile.type === "hazard") {
            const cleared = gameState.triggeredHazards.indexOf(gameState.level + ":" + spot.position) !== -1;
            return { icon: "⚠️", name: "Loose Gravel", note: cleared ? "Safe now" : (player.helmets > 0 ? "⛑️ Protected" : "Slide back 2") };
        }
        return { icon: "🧭", name: "Mystery Puzzle", note: "Tile " + (spot.position + 1) };
    }

    function renderRollChoice() {
        const box = document.getElementById("roll-choice");
        const row = document.getElementById("roll-row");
        const player = pendingRoll && gameState.players.find(function (p) { return p.id === pendingRoll.playerId; });
        const open = Boolean(player && gameState.isRolling && pendingRoll.choices.length > 1);
        if (!open) pendingRoll = null;
        if (row) row.classList.toggle("hidden", open);
        if (box) {
            box.classList.toggle("hidden", !open);
            box.innerHTML = open ? pendingRoll.choices.map(function (c, i) {
                const d = describeSpot(player, c.spot);
                const steps = c.steps + (c.steps === 1 ? " step" : " steps");
                return '<button type="button" onclick="chooseRoll(' + i + ')" class="roll-pick roll-pick-' + i + '" aria-label="' + steps + " to " + d.name + '">' +
                    '<span class="roll-num">' + c.steps + '</span>' +
                    '<span class="roll-info"><span class="roll-steps">' + steps + (c.bonus ? " (🎲 " + c.die + " + " + c.bonus + ")" : "") + '</span>' +
                    '<span class="roll-place">' + d.icon + " " + d.name + '</span>' +
                    '<span class="roll-note">' + d.note + '</span></span></button>';
            }).join("") : "";
        }
        if (typeof window.setStepMarkers === "function") {
            try {
                window.setStepMarkers(open ? pendingRoll.choices.map(function (c) { return { spot: c.spot, text: String(c.steps) }; }) : []);
            } catch (e) {}
        }
    }

    function chooseRoll(i) {
        if (!pendingRoll || !gameState.isRolling || !isMyTurn()) return;
        const choice = pendingRoll.choices[i];
        const player = gameState.players.find(function (p) { return p.id === pendingRoll.playerId; });
        if (!choice || !player) return;
        pendingRoll = null;
        renderRollChoice();
        if ((player.strideBoosts || 0) > 0) player.strideBoosts--;
        const diceBadge = document.getElementById("dice-result-badge");
        if (diceBadge) diceBadge.textContent = String(choice.steps);
        const place = describeSpot(player, choice.spot);
        showToast("🥾 " + choice.steps + (choice.steps === 1 ? " step" : " steps") + " to " + place.icon + " <strong>" + place.name + "</strong>!");
        animatePlayerMovement(player, choice.steps);
    }

    function animatePlayerMovement(player, stepsRemaining) {
        if (stepsRemaining <= 0 || (!player.sideTrail && player.position >= BOARD_TILES - 1)) {
            gameState.isRolling = false;
            updateAllHUD();
            saveExpeditionToLocal();
            broadcastRoomSync();
            handleTileLanding(player);
            return;
        }
        const next = nextSpot(player);
        player.position = next.position;
        player.sideTrail = next.sideTrail;
        if (next.rejoined) showToast("🌿 Rejoined the main trail at <strong>Tile " + (player.position + 1) + "</strong>!");
        safeCallSfx("step");
        updateAllHUD();
        setTimeout(function () { animatePlayerMovement(player, stepsRemaining - 1); }, 260);
    }

    function openForkModalWithSideTrail(player) {
        const forkModal = document.getElementById("fork-modal");
        if (!forkModal) return;
        const sideTrail = (gameState.sideTrails || []).find(function (st) { return st.forkIndex === player.position; });
        const sideBtn = document.getElementById("fork-sidetrail-btn");
        const iconsEl = document.getElementById("fork-sidetrail-icons");
        const tagEl = document.getElementById("fork-sidetrail-tag");
        const descEl = document.getElementById("fork-sidetrail-desc");

        if (sideTrail && sideBtn) {
            sideBtn.classList.remove("hidden");
            const icons = sideTrail.tiles.map(function (t) { return t.icon; }).join("");
            const names = sideTrail.tiles.map(function (t) { return t.label; }).join(" → ");
            if (iconsEl) iconsEl.textContent = icons || "🌿";
            if (tagEl) tagEl.textContent = "🌿 " + sideTrail.tiles.length + "-Stone Detour";
            if (descEl) descEl.textContent = names + " → rejoins at Tile " + (sideTrail.rejoinIndex + 1) + "!";
        } else if (sideBtn) {
            sideBtn.classList.add("hidden");
        }
        forkModal.classList.remove("hidden");
    }

    function buildUpcomingTilesPeekText(player, count) {
        const items = [];
        const activeSide = getActiveSideTrailForPlayer(player);
        let startMainIdx = player.position + 1;
        if (activeSide) {
            for (let s = (player.sideTrail.step || 0) + 1; s < activeSide.tiles.length && items.length < count; s++) {
                const stTile = activeSide.tiles[s];
                items.push("Side " + (s + 1) + ": " + stTile.icon + " " + stTile.label);
            }
            startMainIdx = activeSide.rejoinIndex;
        }
        for (let idx = startMainIdx; idx < BOARD_TILES && items.length < count; idx++) {
            const t = gameState.boardTiles[idx];
            if (!t) continue;
            items.push("Tile " + (idx + 1) + ": " + (t.icon || "🧭") + " " + t.label);
        }
        return items.join(" · ");
    }

    function handleTileLanding(player) {
        // 1. Check if the explorer landed on a 2–3 stone Scenic Side-Trail stone!
        const activeSide = getActiveSideTrailForPlayer(player);
        if (activeSide) {
            const sIdx = player.sideTrail.step || 0;
            const sTile = activeSide.tiles[sIdx];
            if (!sTile) {
                player.sideTrail = null;
                player.position = Math.min(BOARD_TILES - 1, activeSide.rejoinIndex);
                updateAllHUD();
            } else if (sTile.type === "landmark") {
                const lm = getTrailLandmarkById(sTile.landmarkId);
                if (lm) {
                    openChallengeModal(player, lm.kind, {
                        rewardType: "landmark",
                        landmarkId: lm.id,
                        landmarkReward: lm.rewardType,
                        bonusGems: lm.bonusGems,
                        onSideTrail: true,
                        sideKey: activeSide.id + ":" + sIdx,
                        badgeOverride: "🌿 Side Trail · " + lm.icon + " " + lm.name
                    });
                    return;
                }
            } else {
                openChallengeModal(player, sTile.kind || null, {
                    onSideTrail: true,
                    sideKey: activeSide.id + ":" + sIdx,
                    badgeOverride: "🌿 Scenic Side Trail · " + sTile.label
                });
                return;
            }
        }

        const tile = gameState.boardTiles[player.position];
        if (!tile) {
            advanceTurn();
            return;
        }

        if (tile.type === "summit" || player.position >= BOARD_TILES - 1) {
            const solved = player.realmCorrectCount || 0;
            if (solved < 3) {
                const needed = 3 - solved;
                safeCallSfx("wrong");
                setGuideExpression("encourage");
                player.position = Math.max(0, player.position - 4);
                showToast("🏔️ <strong>The summit is not open yet.</strong> Find <strong>" + needed + " more</strong> " + (needed === 1 ? "part" : "parts") + " first. Back 4 tiles to keep looking!");
                updateAllHUD();
                advanceTurn();
                return;
            }
            safeCallSfx("summit");
            openSummitVictoryModal(player);
            return;
        }

        if (gameState.level === 1 && player.position <= 2 && tile.type === "challenge" && !isTopicLockedSafe(player)) {
            addGemsToActivePool(player, 5);
            safeCallSfx("correct");
            setTimeout(function () {
                if (typeof window.celebrateAtPlayer === "function") window.celebrateAtPlayer(player, "+5 💎");
            }, 120);
            showToast("🌿 Trail Warm-Up on Tile " + (player.position + 1) + ": Spotted fresh deer tracks! (+5 💎)");
            updateAllHUD();
            advanceTurn();
            return;
        }

        if (tile.type === "landmark") {
            const lm = getTrailLandmarkById(tile.landmarkId);
            if (lm) {
                openChallengeModal(player, lm.kind, {
                    rewardType: "landmark",
                    landmarkId: lm.id,
                    landmarkReward: lm.rewardType,
                    bonusGems: lm.bonusGems,
                    badgeOverride: lm.icon + " " + lm.name
                });
                return;
            }
        }

        if (tile.type === "gem") {
            const bonusGems = player.specialty === "prospector" ? 20 : 12;
            openChallengeModal(player, "history", {
                rewardType: "quartz",
                quartzGems: bonusGems,
                badgeOverride: "💎 Quartz Vein"
            });
            return;
        }

        if (tile.type === "hazard") {
            const hazardKey = gameState.level + ":" + player.position;
            if (gameState.triggeredHazards.indexOf(hazardKey) !== -1) {
                showToast("⚠️ Loose Gravel already cleared here—steady footing!");
                advanceTurn();
                return;
            }
            gameState.triggeredHazards.push(hazardKey);
            if (player.helmets > 0) {
                player.helmets--;
                safeCallSfx("step");
                showToast("⛑️ Safety Helmet protected " + player.name + " on Loose Gravel!");
            } else {
                safeCallSfx("wrong");
                player.position = Math.max(0, player.position - 2);
                showToast("⚠️ Loose Gravel! " + player.name + " slid back 2 tiles.");
            }
            updateAllHUD();
            advanceTurn();
            return;
        }

        if (tile.type === "fork") {
            openForkModalWithSideTrail(player);
            return;
        }

        if (tile.type === "start") {
            if ((player.runTickets || 0) > 0 && isMyTurn() && typeof window.openGemRunOfferModal === "function") {
                window.openGemRunOfferModal(player, function () { advanceTurn(); }, { justEarned: false });
                return;
            }
            advanceTurn();
            return;
        }

        openChallengeModal(player, tile.kind);
    }

    function openHudGemRunOffer() {
        if (gameState.isRolling || !isMyTurn()) return;
        if (typeof window.isGemRunActive === "function" && window.isGemRunActive()) return;
        const player = gameState.players[gameState.currentTurnIndex];
        if (!player || (player.runTickets || 0) <= 0) return;
        if (typeof window.openGemRunOfferModal === "function") {
            window.openGemRunOfferModal(player, function () {
                updateAllHUD();
                saveExpeditionToLocal();
                broadcastRoomSync();
            }, { justEarned: false });
        }
    }

    function applyGemRunRewards(player, gemsCollected, starsCollected, opts) {
        const p = player || gameState.players[gameState.currentTurnIndex];
        if (!p) return null;
        const gemsToAdd = Math.max(0, Number(gemsCollected) || 0);
        if (gemsToAdd > 0) addGemsToActivePool(p, gemsToAdd);

        let prize = null;
        const stars = Math.max(0, Number(starsCollected) || 0);
        if (opts && opts.dash) {
            // Trail Dash star: one bonus stone, always short of the Summit so its gate still counts
            if (stars > 0 && p.position < BOARD_TILES - 2) {
                advancePlayerBonusSteps(p, 1);
                prize = { type: "steps", amount: 1 };
            }
        } else if (stars > 0) {
            const winChance = stars >= 3 ? 1.0 : (stars === 2 ? 0.85 : 0.55);
            if (Math.random() <= winChance) {
                const discovered = new Set((gameState.discoveryCards || []).map(function (c) { return c.title; }));
                const missingCards = FIELD_GUIDE_CATALOG.filter(function (c) { return !discovered.has(c.title); });

                const look = getPlayerCosmetics(p);
                const missingWardrobe = [];
                Object.keys(WARDROBE).forEach(function (slot) {
                    WARDROBE[slot].forEach(function (item) {
                        if (item.cost > 0 && look.owned.indexOf(slot + ":" + item.id) === -1) {
                            missingWardrobe.push({ slot: slot, item: item });
                        }
                    });
                });

                const preferWardrobe = missingWardrobe.length > 0 && (missingCards.length === 0 || Math.random() < 0.45);
                if (preferWardrobe) {
                    const pickW = missingWardrobe[Math.floor(Math.random() * missingWardrobe.length)];
                    look.owned.push(pickW.slot + ":" + pickW.item.id);
                    prize = {
                        type: "wardrobe",
                        slot: pickW.slot,
                        id: pickW.item.id,
                        icon: pickW.item.icon || (pickW.slot === "scarf" ? "🧣" : "🎒"),
                        title: pickW.item.name
                    };
                } else if (missingCards.length > 0) {
                    const pickC = missingCards[Math.floor(Math.random() * missingCards.length)];
                    gameState.discoveryCards.push(Object.assign({}, pickC));
                    checkAndSyncCollectionRewards(p, { deferCertificate: true });
                    prize = {
                        type: "sticker",
                        icon: pickC.icon,
                        title: pickC.title,
                        set: pickC.set
                    };
                } else {
                    addGemsToActivePool(p, 10);
                    prize = { type: "bonus_gems", amount: 10 };
                }
            }
        }

        updateAllHUD();
        saveExpeditionToLocal();
        broadcastRoomSync();
        return prize;
    }

    function equipGemRunWardrobePrize(slot, id) {
        const player = gameState.players[gameState.currentTurnIndex];
        if (!player || !WARDROBE[slot]) return;
        const look = getPlayerCosmetics(player);
        if (look.owned.indexOf(slot + ":" + id) === -1) look.owned.push(slot + ":" + id);
        look[slot] = id;
        if (typeof window.rebuildExplorerPawns === "function") window.rebuildExplorerPawns();
        updateAllHUD();
        saveExpeditionToLocal();
    }

    function openChallengeModal(player, preferredKind, specialContext) {
        const cardEl = document.getElementById("challenge-card");
        if (cardEl) cardEl.classList.remove("is-answered");
        const fb = document.getElementById("challenge-feedback");
        if (fb) { fb.classList.add("hidden"); fb.innerHTML = ""; }
        const contBtn = document.getElementById("challenge-continue-btn");
        if (contBtn) {
            contBtn.classList.add("hidden");
            contBtn.textContent = "Continue Trail →";
        }
        const altRewBtn = document.getElementById("challenge-alt-reward-btn");
        if (altRewBtn) altRewBtn.classList.add("hidden");
        const dashSkipBtn = document.getElementById("challenge-skip-dash-btn");
        if (dashSkipBtn) dashSkipBtn.classList.add("hidden");
        const cluePanel = document.getElementById("clue-panel");
        if (cluePanel) cluePanel.classList.add("hidden");

        const isDouble = Boolean(specialContext && specialContext.doubleStakes);
        const qObj = pickQuestionSafe(player, preferredKind, { tierBoost: isDouble });
        let baseGems = 12 + (qObj.tier || 1);
        let specBonus = player.specialty === "scholar" ? 5 : 0;
        const role = getActiveCoopRole();
        const qmBonus = (role && role.id === "quartermaster") ? 3 : 0;
        if (specialContext && specialContext.rewardType === "quartz") {
            baseGems = specialContext.quartzGems || 12;
            specBonus = 0;
        } else if (specialContext && specialContext.rewardType === "landmark") {
            baseGems = specialContext.bonusGems || 15;
        } else if (specialContext && specialContext.rewardType === "fork_shortcut") {
            baseGems = 10;
        } else if (specialContext && specialContext.rewardType === "fork_valley") {
            baseGems = 15;
        }
        let totalGems = baseGems + specBonus + qmBonus;
        if (isDouble) totalGems *= 2;

        gameState.activeChallenge = {
            player: player,
            preferredKind: preferredKind,
            qObj: qObj,
            solved: false,
            doubleStakes: isDouble,
            // Remember where the question opened: the answer can move the explorer
            spot: { position: player.position, sideTrail: player.sideTrail || null },
            specialContext: specialContext || null,
            rewardInfo: { base: baseGems, bonus: specBonus + qmBonus, total: totalGems }
        };

        safeDuckMusic(true);
        stopReadAloud();

        const badgeEl = document.getElementById("challenge-badge");
        const catIconEl = document.getElementById("challenge-cat-icon");
        const dsBtn = document.getElementById("double-stakes-btn");
        const rewEl = document.getElementById("challenge-reward-badge");
        const qTextEl = document.getElementById("challenge-question-text");
        const pWrap = document.getElementById("challenge-passage-wrap");
        const pText = document.getElementById("challenge-passage-text");
        const currEl = document.getElementById("challenge-curriculum");
        const clueEl = document.getElementById("challenge-clue-text");
        const spyCntEl = document.getElementById("spyglass-count");
        const spyBtn = document.getElementById("use-spyglass-btn");
        const grid = document.getElementById("challenge-options-grid");

        const kindIcons = { story: "📖", math: "⚙️", scramble: "🔤", weather: "🌿", history: "🗺️", faith: "✝️", riddle: "🧩" };
        if (catIconEl) catIconEl.textContent = kindIcons[qObj.kind] || "🧭";
        if (dsBtn) dsBtn.classList.toggle("hidden", Boolean(specialContext));

        // Never show a child that a question comes from a lower grade
        const isEasier = Boolean(qObj.grade && qObj.grade < getPlayerGradeSafe(player));
        if (badgeEl) {
            badgeEl.textContent = (specialContext && specialContext.badgeOverride)
                ? specialContext.badgeOverride
                : ((qObj.isReview ? "🔁 Second Chance · " : "") + (qObj.topic || qObj.kind || "Trail Puzzle") + (isEasier ? "" : " · Grade " + (qObj.grade || getEffectiveGradeSafe(player))));
        }
        // Most titles already start with their own picture
        if (catIconEl) catIconEl.classList.toggle("hidden", Boolean(badgeEl && /^\p{Extended_Pictographic}/u.test(badgeEl.textContent)));
        if (rewEl) rewEl.textContent = isDouble ? ("🔥 +" + totalGems + " Gems") : ("💎 +" + totalGems + " Gems");
        if (pWrap && pText) {
            pWrap.classList.toggle("hidden", !qObj.passage);
            pText.textContent = qObj.passage || "";
        }
        if (qTextEl) qTextEl.textContent = qObj.q;
        if (currEl) currEl.textContent = qObj.curriculum ? ("📘 " + (isEasier ? qObj.curriculum.replace(/ · Grade \d+/g, "") : qObj.curriculum)) : "";
        const compassTip = (player.upgrades && player.upgrades.compassTier >= 2) ? " 🧭 Compass II: Match key words in the question to the choices." : "";
        if (clueEl) clueEl.textContent = (qObj.clue || "Read the question carefully and check every choice.") + compassTip;
        if (spyCntEl) spyCntEl.textContent = String(player.spyglasses || 0);
        if (spyBtn) {
            spyBtn.disabled = (player.spyglasses || 0) <= 0;
            spyBtn.classList.toggle("hidden", spyBtn.disabled);
        }

        const isReader = Boolean(role && role.id === "reader");
        const readerPrompt = document.getElementById("reader-role-prompt");
        if (readerPrompt) readerPrompt.classList.toggle("hidden", !isReader);

        const lockedView = document.getElementById("clue-locked-view");
        const miniView = document.getElementById("clue-mini-puzzle");
        const unlockedView = document.getElementById("clue-unlocked-view");
        if (miniView) miniView.classList.add("hidden");
        if (isReader) {
            if (lockedView) lockedView.classList.add("hidden");
            if (unlockedView) unlockedView.classList.remove("hidden");
            if (cluePanel) cluePanel.classList.remove("hidden");
        } else {
            if (lockedView) lockedView.classList.remove("hidden");
            if (unlockedView) unlockedView.classList.add("hidden");
        }

        if (grid) {
            grid.innerHTML = qObj.options.map(function (opt, idx) {
                return '<button type="button" data-idx="' + idx + '" onclick="submitChallengeAnswer(' + idx + ')" class="challenge-opt-btn q-opt q-opt-' + idx + '">' +
                    '<span class="q-letter">' + "ABCD"[idx] + '</span><span class="min-w-0">' + opt + '</span></button>';
            }).join("");
        }

        const modal = document.getElementById("challenge-modal");
        if (modal) modal.classList.remove("hidden");
        if (cardEl) cardEl.scrollTop = 0;
        setChallengeScene("think", qObj.isReview ? "We have seen this one. You can do it!" : (qObj.passage ? "Read the story first." : "Take your time."));
    }

    /* The picture at the top of a question: the real 3D spot, with the owl reacting to answers */
    const OWL_CHEERS = ["You got it!", "Great thinking!", "Super work!", "Yes! Well done!"];

    function setChallengeScene(mood, line) {
        const wrap = document.getElementById("challenge-scene");
        const ch = gameState.activeChallenge;
        if (!wrap || !ch) return;
        wrap.classList.remove("is-think", "is-happy", "is-try");
        void wrap.offsetWidth;
        wrap.classList.add("is-" + mood);
        const say = document.getElementById("challenge-owl-line");
        if (say) say.textContent = line;
        const theme = getCurrentRealmTheme();
        wrap.style.background = "linear-gradient(" + theme.skyTop + "," + theme.skyHorizon + ")";
        const pic = document.getElementById("challenge-scene-canvas");
        if (!pic || typeof window.drawExplorerScene !== "function") return;
        let ok = false;
        try { ok = window.drawExplorerScene(pic, ch.player, ch.spot, mood === "happy"); } catch (e) {}
        pic.classList.toggle("hidden", !ok);
        wrap.classList.toggle("owl-right", !ch.spot.sideTrail && ch.spot.position % 2 === 1);
    }

    function openClueLock() {
        const lock = (typeof window.generateAgeScaledClueLock === "function")
            ? window.generateAgeScaledClueLock(gameState.activeChallenge ? gameState.activeChallenge.player : gameState.players[gameState.currentTurnIndex])
            : { text: "Warm-up Lock: What is 5 + 6?", ans: 11, options: [11, 10, 12, 14] };
        gameState.activeClueLock = { ans: lock.ans };
        const lockedView = document.getElementById("clue-locked-view");
        const miniView = document.getElementById("clue-mini-puzzle");
        const qEl = document.getElementById("clue-lock-question");
        const optsEl = document.getElementById("clue-lock-options");
        const cluePanel = document.getElementById("clue-panel");
        if (cluePanel) cluePanel.classList.remove("hidden");
        if (lockedView) lockedView.classList.add("hidden");
        if (miniView) miniView.classList.remove("hidden");
        if (qEl) qEl.textContent = lock.text;
        if (optsEl) {
            optsEl.innerHTML = lock.options.map(function (val) {
                return '<button type="button" onclick="submitClueLockAnswer(' + val + ', this)" class="clue-opt">' + val + '</button>';
            }).join("");
        }
    }

    function submitClueLockAnswer(val, btnEl) {
        if (!gameState.activeClueLock) return;
        if (val === gameState.activeClueLock.ans) {
            safeCallSfx("correct");
            const miniView = document.getElementById("clue-mini-puzzle");
            const unlockedView = document.getElementById("clue-unlocked-view");
            if (miniView) miniView.classList.add("hidden");
            if (unlockedView) unlockedView.classList.remove("hidden");
        } else {
            safeCallSfx("wrong");
            if (btnEl) {
                btnEl.classList.add("is-wrong");
                btnEl.disabled = true;
            }
        }
    }

    function useSpyglass() {
        if (!gameState.activeChallenge || gameState.activeChallenge.solved) return;
        const player = gameState.activeChallenge.player;
        const qObj = gameState.activeChallenge.qObj;
        if ((player.spyglasses || 0) <= 0) return;
        player.spyglasses--;
        gameState.activeChallenge.usedSpyglass = true;
        const cntEl = document.getElementById("spyglass-count");
        const spyBtn = document.getElementById("use-spyglass-btn");
        if (cntEl) cntEl.textContent = String(player.spyglasses);
        if (spyBtn) spyBtn.disabled = true;

        const buttons = Array.from(document.querySelectorAll(".challenge-opt-btn"));
        let removed = 0;
        buttons.forEach(function (btn) {
            if (removed < 2 && qObj.options[Number(btn.dataset.idx)] !== qObj.answer) {
                btn.disabled = true;
                btn.classList.add("is-eliminated");
                removed++;
            }
        });
        updateAllHUD();
    }

    function submitChallengeAnswer(optIdx) {
        if (!gameState.activeChallenge || gameState.activeChallenge.solved) return;
        const ch = gameState.activeChallenge;
        const player = ch.player;
        const qObj = ch.qObj;
        ch.solved = true;

        const chosenText = qObj.options[optIdx];
        const isCorrect = chosenText === qObj.answer;
        const buttons = document.querySelectorAll(".challenge-opt-btn");
        buttons.forEach(function (btn, idx) {
            btn.disabled = true;
            if (qObj.options[idx] === qObj.answer) btn.classList.add("is-correct");
            else if (idx === optIdx && !isCorrect) btn.classList.add("is-wrong");
            else btn.classList.add("is-dim");
        });

        const fb = document.getElementById("challenge-feedback");
        if (fb) fb.classList.remove("hidden");
        const cardEl = document.getElementById("challenge-card");
        if (cardEl) cardEl.classList.add("is-answered");
        stopReadAloud();
        ch.wasCorrect = isCorrect;
        recordAnswerStats(player, qObj, isCorrect);
        const levelMove = window.RiddleLearning
            ? window.RiddleLearning.noteAnswer(player, qObj, isCorrect, Boolean(ch.usedSpyglass)) : null;

        if (isCorrect) {
            safeCallSfx("correct");
            setGuideExpression("happy");
            player.streak = (player.streak || 0) + 1;
            player.bestStreak = Math.max(player.bestStreak || 0, player.streak);
            player.consecutiveCorrect = (player.consecutiveCorrect || 0) + 1;
            player.realmCorrectCount = (player.realmCorrectCount || 0) + 1;

            // The first three right answers in a realm each find a part for its goal
            const goal = getCurrentRealmGoal();
            const partNo = player.realmCorrectCount;
            const part = goal && partNo <= 3 ? goal.parts[partNo - 1] : null;
            const goalDone = Boolean(part && partNo === 3);
            let goalLine = "";
            if (part) {
                if (goalDone) addGemsToActivePool(player, GOAL_BONUS_GEMS);
                goalLine = '<div class="goal-line">' + part.icon + " You found the " + part.name + "! " +
                    (goalDone ? "The " + goal.thing + " is finished! +" + GOAL_BONUS_GEMS + " 💎 The summit is open."
                        : partNo + " of 3 parts.") + '</div>';
                ch.spot = { position: BOARD_TILES - 2, sideTrail: null };
                if (typeof window.setGoalParts === "function") window.setGoalParts(partNo);
            }
            setChallengeScene("happy", goalDone ? "You did it! It's finished!"
                : (part ? "Look what you found!" : OWL_CHEERS[Math.floor(Math.random() * OWL_CHEERS.length)]));

            const sc = ch.specialContext;
            if (sc && sc.onSideTrail && sc.sideKey) {
                if (!Array.isArray(gameState.solvedSideStones)) gameState.solvedSideStones = [];
                if (gameState.solvedSideStones.indexOf(sc.sideKey) === -1) {
                    gameState.solvedSideStones.push(sc.sideKey);
                }
                if (typeof window.markSideTrailConquered === "function") {
                    window.markSideTrailConquered(sc.sideKey);
                }
            } else if (gameState.solvedTiles.indexOf(player.position) === -1) {
                gameState.solvedTiles.push(player.position);
                if (typeof window.markTileConquered === "function") window.markTileConquered(player.position);
            }

            const earned = ch.rewardInfo.total;
            addGemsToActivePool(player, earned);
            ch.earned = earned;

            let specialNote = "";
            if (ch.doubleStakes && !(sc && sc.onSideTrail)) {
                player.position = Math.min(BOARD_TILES - 2, player.position + 1);
                specialNote += " 🔥 2× Stakes Bonus: +1 Trail Step!";
            }
            if (sc && sc.rewardType === "quartz") {
                if (player.specialty === "naturalist") {
                    player.position = Math.min(BOARD_TILES - 1, player.position + 2);
                    specialNote = " 💎 Quartz mined & Wildlife Tracker +2 tiles!";
                } else {
                    specialNote = " 💎 Quartz Vein mined!";
                }
            } else if (sc && sc.rewardType === "fork_shortcut") {
                const role = getActiveCoopRole();
                const jumpSteps = (role && role.id === "navigator") ? 5 : 4;
                player.position = Math.min(BOARD_TILES - 1, player.position + jumpSteps);
                specialNote = " ⚡ High Ridge Shortcut unlocked (+" + jumpSteps + " tiles)!";
            } else if (sc && sc.rewardType === "landmark") {
                const lm = getTrailLandmarkById(sc.landmarkId);
                if (sc.landmarkReward === "shortcut_choice") {
                    ch.offerRopeBridgeChoice = true;
                    specialNote = " 🌉 Rope Bridge Plank Check passed! Choose +2 bonus stones across the bridge OR +8 extra Gems below!";
                } else if (sc.landmarkReward === "peek_tiles") {
                    player.spyglasses = (player.spyglasses || 0) + 1;
                    const peekStr = buildUpcomingTilesPeekText(player, 4);
                    const peekPrefix = (sc.landmarkId === "lighthouse_point")
                        ? " 🚨 Lighthouse Beacon (+1 🔭 Spyglass!): Ahead → "
                        : " 🗼 Lookout View (+1 🔭 Spyglass!): Ahead → ";
                    specialNote = peekPrefix + (peekStr || "Summit Peak!");
                } else if (sc.landmarkReward === "card_chance") {
                    const discoveredSet = new Set((gameState.discoveryCards || []).map(function (c) { return c.title; }));
                    const preferredSet = (sc.landmarkId === "fossil_bed")
                        ? "Rocks & Landforms"
                        : ((sc.landmarkId === "hot_spring") ? "Weather & Sky" : "Woodland Animals");
                    const setMissing = FIELD_GUIDE_CATALOG.filter(function (c) { return c.set === preferredSet && !discoveredSet.has(c.title); });
                    const anyMissing = FIELD_GUIDE_CATALOG.filter(function (c) { return !discoveredSet.has(c.title); });
                    const pool = setMissing.length > 0 ? setMissing : anyMissing;
                    if (pool.length > 0) {
                        const trackCard = Object.assign({}, pool[Math.floor(Math.random() * pool.length)]);
                        gameState.discoveryCards.push(trackCard);
                        ch.guaranteedLandmarkCard = trackCard;
                        checkAndSyncCollectionRewards(player, { deferCertificate: true });
                    } else {
                        addGemsToActivePool(player, 8);
                        specialNote = (sc.landmarkId === "fossil_bed")
                            ? " 🐚 Master Paleontologist Bonus: +8 Extra Gems!"
                            : ((sc.landmarkId === "hot_spring")
                                ? " ♨️ Geothermal Rest Bonus: +8 Extra Gems!"
                                : " 🐾 Master Tracker Bonus: +8 Extra Gems!");
                    }
                } else if (sc.landmarkReward === "gear_discount") {
                    player.marketDiscount = true;
                    specialNote = " 🏕️ Market Camp Coupon earned: 5 💎 off your next Outfitter purchase!";
                } else if (sc.landmarkReward === "spotting_bonus") {
                    addGemsToActivePool(player, 6);
                    ch.earned = (ch.earned || 0) + 6;
                    specialNote = (sc.landmarkId === "eagle_nest")
                        ? " 🦅 Bird-Spotting Bonus: +6 Extra Gems!"
                        : " 🌼 Pollinator Spotting Bonus: +6 Extra Gems!";
                } else if (sc.landmarkReward === "gem_bonus") {
                    specialNote = " 💎 Bright Crystal Cave Sparkle Bonus (+20 💎)!";
                } else if (sc.landmarkId === "treehouse_library") {
                    specialNote = " 📚 Treehouse Library Trail Story complete (+18 💎)!";
                } else if (lm) {
                    specialNote = " " + lm.icon + " " + lm.name + " explored!";
                }
            }

            const unlockedCard = ch.guaranteedLandmarkCard || awardFieldGuideCardForQuestion(qObj);
            ch.unlockedCard = unlockedCard;
            const stickerLine = unlockedCard
                ? ('<div class="text-xs sm:text-sm mt-1.5 font-extrabold text-amber-200 bg-amber-400/15 border border-amber-300/40 rounded-xl px-2.5 py-1">🎒 New Field Guide Sticker: ' + unlockedCard.icon + " " + unlockedCard.title + " (" + unlockedCard.set + ")!</div>")
                : "";

            player.runCorrectProgress = (player.runCorrectProgress || 0) + 1;
            let ticketLine = "";
            if (player.runCorrectProgress >= 3) {
                player.runCorrectProgress = 0;
                player.runTickets = (player.runTickets || 0) + 1;
                ch.earnedRunTicket = true;
                ticketLine = '<div class="text-xs sm:text-sm mt-1.5 font-extrabold text-emerald-100 bg-emerald-400/20 border border-emerald-300/50 rounded-xl px-2.5 py-1">🎟️ Trail Run Ticket Earned! Play Gem Run next or save it for later!</div>';
            } else {
                ticketLine = '<div class="text-xs mt-1 font-bold text-emerald-200/90">🎟️ Gem Run Ticket: ' + player.runCorrectProgress + ' / 3 correct</div>';
            }

            if (fb) {
                fb.className = "q-feedback is-correct";
                fb.innerHTML = '<div class="font-display text-xl">🎉 Correct! +' + earned + ' 💎</div>' +
                    goalLine +
                    (specialNote ? ('<div class="text-sm">' + specialNote + '</div>') : "") +
                    (levelMove === "up" ? '<div class="text-sm font-extrabold text-amber-200">🌟 Great work! You are ready for trickier questions.</div>' : "") +
                    (qObj.isReview ? '<div class="text-sm font-extrabold text-amber-200">🔁 You got it this time!</div>' : "") +
                    stickerLine +
                    ticketLine +
                    (qObj.fact ? ('<div class="text-sm mt-1.5 font-semibold text-emerald-50/90">🔎 ' + qObj.fact + '</div>') : "");
            }
        } else {
            safeCallSfx("wrong");
            setGuideExpression("encourage");
            setChallengeScene("try", "Good try! Let's see why.");
            player.streak = 0;
            player.consecutiveCorrect = 0;
            player.challengeTier = Math.max(1, (player.challengeTier || 1) - 1);

            let penaltyMsg = "0 gems earned.";
            const sc = ch.specialContext;
            if (sc && sc.onSideTrail) {
                penaltyMsg += " 🌿 Steady footing on the Scenic Side Trail—no slide-back!";
            } else if (sc && sc.rewardType === "fork_shortcut") {
                penaltyMsg += " 🌲 Taking the Main Valley Path instead!";
            } else if (sc && sc.rewardType === "quartz") {
                penaltyMsg += " 💎 Quartz Vein stays sealed.";
            } else if (player.helmets > 0) {
                player.helmets--;
                penaltyMsg += " ⛑️ Safety Helmet blocked the slide-back!";
            } else {
                player.position = Math.max(0, player.position - 2);
                penaltyMsg += " ⚠️ Slid back 2 trail tiles!";
            }

            if (fb) {
                fb.className = "q-feedback is-wrong";
                fb.innerHTML = '<div class="font-display text-xl">💡 Good try! Answer: <span class="text-amber-200">' + qObj.answer + '</span></div>' +
                    '<div class="text-sm mt-0.5">' + penaltyMsg + '</div>' +
                    (qObj.fact ? ('<div class="text-sm mt-1.5 font-semibold text-rose-50/90">🔎 ' + qObj.fact + '</div>') : "");
            }
        }

        const contBtn = document.getElementById("challenge-continue-btn");
        const altRewBtn = document.getElementById("challenge-alt-reward-btn");
        if (contBtn) {
            contBtn.classList.remove("hidden");
            contBtn.textContent = ch.offerRopeBridgeChoice ? "💎 Safe Bank (+8 Extra Gems)"
                : (canOfferTrailDash(ch) ? "🏃 Trail Dash!" : "Continue Trail →");
        }
        const dashSkipBtn = document.getElementById("challenge-skip-dash-btn");
        if (dashSkipBtn) dashSkipBtn.classList.toggle("hidden", !canOfferTrailDash(ch) || Boolean(ch.offerRopeBridgeChoice));
        if (contBtn && contBtn.scrollIntoView) contBtn.scrollIntoView({ block: "nearest" });
        if (altRewBtn) {
            altRewBtn.classList.toggle("hidden", !ch.offerRopeBridgeChoice);
        }
        updateAllHUD();
        saveExpeditionToLocal();
    }

    function advancePlayerBonusSteps(player, steps) {
        for (let i = 0; i < steps; i++) {
            const activeSide = getActiveSideTrailForPlayer(player);
            if (activeSide) {
                const nextStep = (player.sideTrail.step || 0) + 1;
                if (nextStep < activeSide.tiles.length) {
                    player.sideTrail = { id: activeSide.id, step: nextStep };
                } else {
                    player.sideTrail = null;
                    player.position = Math.min(BOARD_TILES - 2, activeSide.rejoinIndex);
                }
            } else {
                player.position = Math.min(BOARD_TILES - 2, player.position + 1);
            }
        }
    }

    function claimRopeBridgeShortcut() {
        const ch = gameState.activeChallenge;
        if (!ch || !ch.offerRopeBridgeChoice || !ch.player) {
            closeChallengeAndContinue();
            return;
        }
        ch.offerRopeBridgeChoice = false;
        ch.claimedBridgeHop = true;
        advancePlayerBonusSteps(ch.player, 2);
        safeCallSfx("step");
        showToast("🌉 <strong>" + ch.player.name + "</strong> crossed the Rope Bridge (+2 bonus stones ahead)!");
        updateAllHUD();
        saveExpeditionToLocal();
        closeChallengeAndContinue();
    }

    // A correct answer opens a Trail Dash, unless it already earned a full Gem Run Ticket
    function canOfferTrailDash(ch) {
        return Boolean(ch && ch.wasCorrect && !ch.earnedRunTicket && isMyTurn() &&
            typeof window.startTrailDash === "function");
    }

    function closeChallengeAndContinue(skipDash) {
        const dashSkipBtn = document.getElementById("challenge-skip-dash-btn");
        if (dashSkipBtn) dashSkipBtn.classList.add("hidden");
        const altRewBtn = document.getElementById("challenge-alt-reward-btn");
        if (altRewBtn) altRewBtn.classList.add("hidden");
        const chRef = gameState.activeChallenge;
        if (chRef && chRef.offerRopeBridgeChoice && !chRef.claimedBridgeHop && chRef.player) {
            chRef.offerRopeBridgeChoice = false;
            addGemsToActivePool(chRef.player, 8);
            chRef.earned = (chRef.earned || 0) + 8;
            showToast("💎 Banked +8 extra Rope Bridge Gems!");
            updateAllHUD();
            saveExpeditionToLocal();
        }
        const modal = document.getElementById("challenge-modal");
        if (modal) modal.classList.add("hidden");
        safeDuckMusic(false);
        if (gameState._pendingCertificatePopup) {
            gameState._pendingCertificatePopup = false;
            openTrailKeeperCertificate();
        }
        const ch = gameState.activeChallenge;
        if (ch && ch.player) {
            ch.player.questProgress = (ch.player.questProgress || 0) + 1;
            if (ch.wasCorrect) {
                const floatLabel = ch.unlockedCard
                    ? ("+" + (ch.earned || 0) + " 💎 · " + ch.unlockedCard.icon + " Sticker!")
                    : ("+" + (ch.earned || 0) + " 💎");
                setTimeout(function () {
                    if (typeof window.celebrateAtPlayer === "function") window.celebrateAtPlayer(ch.player, floatLabel);
                }, 120);
            }
            const sc = ch.specialContext;
            if (ch.wasCorrect && sc && sc.rewardType === "fork_shortcut" && ch.player.position >= BOARD_TILES - 1) {
                gameState.activeChallenge = null;
                setTimeout(function () { handleTileLanding(ch.player); }, 600);
                return;
            }
            const isOfferTile = Boolean(sc && (sc.rewardType === "quartz" || sc.rewardType === "fork_shortcut" || sc.rewardType === "fork_valley"));
            const shouldOfferRun = Boolean(
                isMyTurn() &&
                typeof window.openGemRunOfferModal === "function" &&
                (ch.earnedRunTicket || (isOfferTile && (ch.player.runTickets || 0) > 0))
            );
            if (shouldOfferRun) {
                const runPlayer = ch.player;
                const justEarned = Boolean(ch.earnedRunTicket);
                gameState.activeChallenge = null;
                window.openGemRunOfferModal(runPlayer, function () { advanceTurn(); }, { justEarned: justEarned });
                return;
            }
            // Every 4th question brings a hands-on Trail Quest, right or wrong answer alike
            if (ch.player.questProgress >= QUESTIONS_PER_QUEST && isMyTurn() && typeof window.openTrailQuest === "function") {
                const questPlayer = ch.player;
                questPlayer.questProgress = 0;
                gameState.activeChallenge = null;
                window.openTrailQuest(questPlayer, {
                    grade: getEffectiveGradeSafe(questPlayer),
                    source: gameState.curriculumTrack,
                    sfx: safeCallSfx
                }, function (gems) {
                    addGemsToActivePool(questPlayer, gems);
                    showToast("🎒 Trail Quest complete! +" + gems + " 💎");
                    advanceTurn();
                });
                return;
            }
            if (canOfferTrailDash(ch) && skipDash !== true) {
                gameState.activeChallenge = null;
                window.startTrailDash(ch.player, function () { advanceTurn(); });
                return;
            }
        }
        advanceTurn();
    }

    function chooseTrailFork(choice) {
        const forkModal = document.getElementById("fork-modal");
        if (forkModal) forkModal.classList.add("hidden");
        const player = gameState.players[gameState.currentTurnIndex];
        if (!player) return;

        if (choice === "sidetrail") {
            const sideTrail = (gameState.sideTrails || []).find(function (st) { return st.forkIndex === player.position; });
            if (sideTrail && sideTrail.tiles.length > 0) {
                player.sideTrail = { id: sideTrail.id, step: 0 };
                safeCallSfx("step");
                updateAllHUD();
                saveExpeditionToLocal();
                broadcastRoomSync();
                showToast("🌿 Branched onto the <strong>" + sideTrail.tiles.length + "-Stone Scenic Side Trail</strong>!");
                setTimeout(function () { handleTileLanding(player); }, 320);
                return;
            }
        }

        if (choice === "shortcut") {
            openChallengeModal(player, null, { rewardType: "fork_shortcut", badgeOverride: "⚡ High Ridge Shortcut (+4 Tiles)" });
        } else {
            openChallengeModal(player, "weather", { rewardType: "fork_valley", badgeOverride: "🌲 Main Valley Path (+15 Gems)" });
        }
    }

    function openSummitVictoryModal(player) {
        const lesson = LIFE_LESSONS[(gameState.level - 1) % LIFE_LESSONS.length];
        const vTitle = document.getElementById("victory-title");
        const vSub = document.getElementById("victory-subtitle");
        const lTitle = document.getElementById("lesson-title");
        const lQuote = document.getElementById("lesson-quote");
        const lStory = document.getElementById("lesson-story");
        const lOcsge = document.getElementById("lesson-ocsge");
        const vModal = document.getElementById("victory-modal");
        const goal = getCurrentRealmGoal();
        player.summitsReached = (player.summitsReached || 0) + 1;
        if (vTitle) vTitle.textContent = "Realm " + gameState.level + " Summit Reached!";
        if (vSub) vSub.textContent = goal ? goal.icon + " " + goal.ending : (player.name + " explored " + getCurrentRealmTheme().name + "!");
        if (lTitle) lTitle.textContent = lesson.title;
        if (lQuote) lQuote.textContent = "\"" + lesson.quote + "\"";
        if (lStory) lStory.textContent = lesson.story;
        if (lOcsge) lOcsge.textContent = gameState.curriculumTrack !== "public" ? (lesson.ocsge || "") : "";
        gameState.isRolling = true;
        updateAllHUD();
        if (typeof window.celebrateAtPlayer === "function") window.celebrateAtPlayer(player, "🏔️ SUMMIT!", true);
        saveExpeditionToLocal();
        setTimeout(function () {
            if (vModal) vModal.classList.remove("hidden");
            const pic = document.getElementById("victory-canvas");
            if (pic) pic.classList.remove("hidden");
            drawGoalPicture("victory-canvas", player, true);
        }, 700);
    }

    function isExplorerPassUnlocked() {
        try { return localStorage.getItem(PASS_STORAGE_KEY) === "unlocked_v1"; } catch (e) { return false; }
    }

    function advanceToNextRealm(routeChoice, fromRemote) {
        const vModal = document.getElementById("victory-modal");
        if (vModal) vModal.classList.add("hidden");
        gameState.pendingRouteChoice = routeChoice || "gorge";

        if (!fromRemote && COMMERCIAL_GATE_ENABLED && gameState.level === 1 && !isExplorerPassUnlocked()) {
            const pModal = document.getElementById("explorer-pass-modal");
            const pInp = document.getElementById("explorer-pass-input");
            const pFb = document.getElementById("explorer-pass-feedback");
            if (pInp) pInp.value = "";
            if (pFb) pFb.classList.add("hidden");
            if (pModal) pModal.classList.remove("hidden");
            return;
        }

        gameState.themeIndex = pickNextThemeIndex(routeChoice || "gorge");
        gameState.level = Math.min(TOTAL_LEVELS, gameState.level + 1);
        gameState.isRolling = false;
        gameState.solvedTiles = [];
        gameState.solvedSideStones = [];
        gameState.triggeredHazards = [];
        gameState.spotted = [];
        const activePlayer = gameState.players[gameState.currentTurnIndex];
        if (activePlayer) {
            if (routeChoice === "coast") activePlayer.spyglasses = (activePlayer.spyglasses || 0) + 1;
            else addGemsToActivePool(activePlayer, 10);
        }
        gameState.players.forEach(function (p) {
            p.position = 0;
            p.sideTrail = null;
            p.level = gameState.level;
            p.realmCorrectCount = 0;
            p.challengeTier = Math.max(1, (p.challengeTier || 1) - 1);
        });
        if (gameState.players.length > 1) {
            gameState.currentTurnIndex = (gameState.currentTurnIndex + 1) % gameState.players.length;
        }
        generateLevelBoardTiles();
        if (typeof window.rebuildWildernessWorld === "function") {
            try { window.rebuildWildernessWorld(); } catch (e) {}
        }
        updateAllHUD();
        saveExpeditionToLocal();
        if (!fromRemote && gameState.mode === "online") {
            broadcastPacket({
                type: "advance_realm",
                routeChoice: routeChoice || "gorge",
                level: gameState.level,
                themeIndex: gameState.themeIndex,
                boardTiles: gameState.boardTiles,
                sideTrails: gameState.sideTrails,
                players: gameState.players,
                currentTurnIndex: gameState.currentTurnIndex
            });
        }
        showToast("Welcome to Realm " + gameState.level + ": " + getCurrentRealmTheme().name + "!");
        if (!fromRemote) openRealmGoal();
    }

    function advanceTurn() {
        gameState.turnCounter = (gameState.turnCounter || 0) + 1;
        if (gameState.players.length > 1) {
            gameState.currentTurnIndex = (gameState.currentTurnIndex + 1) % gameState.players.length;
            const nextP = gameState.players[gameState.currentTurnIndex];
            if (nextP) {
                showToast("🔄 Pass to <strong>" + nextP.name + "</strong> on Tile " + ((nextP.position || 0) + 1) + ".");
                showTurnBanner(nextP);
            }
        }
        updateAllHUD();
        saveExpeditionToLocal();
        broadcastRoomSync();
    }

    /* ------------------------------------------------------------------------
       9. TWO-DEVICE LOBBY, CHEER POPOVER, READ-ALOUD & DOUBLE STAKES
       ------------------------------------------------------------------------ */
    let peerInstance = null;
    let roomConnections = [];
    let roomBroadcastChannel = null;
    let lobbyActive = false;

    function broadcastPacket(payload) {
        roomConnections.forEach(function (conn) {
            if (conn && conn.open) {
                try { conn.send(payload); } catch (e) {}
            }
        });
        if (roomBroadcastChannel) {
            try { roomBroadcastChannel.postMessage(payload); } catch (e) {}
        }
    }

    function broadcastRoomSync() {
        if (gameState.mode !== "online") return;
        broadcastPacket({
            type: "sync_state",
            players: gameState.players,
            currentTurnIndex: gameState.currentTurnIndex,
            turnCounter: gameState.turnCounter,
            discoveryCards: gameState.discoveryCards
        });
    }

    function renderLobbyModal() {
        const codeEl = document.getElementById("lobby-room-code");
        const listEl = document.getElementById("lobby-players-list");
        const startBtn = document.getElementById("lobby-host-start-btn");
        const waitNote = document.getElementById("lobby-joiner-wait-note");
        if (codeEl) codeEl.textContent = gameState.roomCode || "----";
        const myId = getOrCreateDevicePlayerId();
        const isHost = gameState.onlineRole !== "join";

        if (listEl) {
            listEl.innerHTML = gameState.players.map(function (p) {
                const av = AVATARS.find(function (a) { return a.id === p.avatar; }) || AVATARS[0];
                const col = PAWN_COLORS.find(function (c) { return c.id === p.color; }) || PAWN_COLORS[0];
                return '<div class="gp-section flex items-center justify-between gap-2">' +
                    '<div class="flex items-center gap-2.5 min-w-0">' +
                        '<div class="w-9 h-9 rounded-xl flex items-center justify-center text-lg border border-white/70 shrink-0" style="background:' + col.hex + '">' + av.icon + '</div>' +
                        '<span class="font-display font-bold text-white text-sm truncate">' + sanitizeName(p.name) + (p.id === myId ? " (You)" : "") + '</span>' +
                    '</div>' +
                    '<span class="own-pill !bg-emerald-500/25 !text-emerald-200">✅ Joined</span>' +
                '</div>';
            }).join("");
        }

        if (startBtn) {
            startBtn.classList.toggle("hidden", !isHost);
            const hasPartner = gameState.players.length >= 2;
            startBtn.disabled = !hasPartner;
            startBtn.textContent = hasPartner
                ? ("🚀 Start Expedition (" + gameState.players.length + " Explorers)")
                : "⏳ Waiting for your partner to join…";
        }
        if (waitNote) waitNote.classList.toggle("hidden", isHost);
    }

    function openCrossDeviceLobby(localPlayer) {
        lobbyActive = true;
        const modal = document.getElementById("multiplayer-lobby-modal");
        const errBox = document.getElementById("lobby-error-box");
        const statusEl = document.getElementById("lobby-status-line");
        const banner = document.getElementById("room-status-banner");
        const codeDisp = document.getElementById("active-room-code-display");
        const discLbl = document.getElementById("disconnect-room-label");
        if (errBox) errBox.classList.add("hidden");
        if (modal) modal.classList.remove("hidden");
        if (banner) banner.classList.remove("hidden");
        if (codeDisp) codeDisp.textContent = gameState.roomCode;
        if (discLbl) discLbl.textContent = gameState.roomCode;
        renderLobbyModal();

        if (peerInstance) {
            try { peerInstance.destroy(); } catch (e) {}
            peerInstance = null;
        }
        roomConnections = [];

        try {
            if (roomBroadcastChannel) roomBroadcastChannel.close();
            if (typeof BroadcastChannel !== "undefined") {
                roomBroadcastChannel = new BroadcastChannel("riddle-realm-room-" + gameState.roomCode);
                roomBroadcastChannel.onmessage = function (ev) { handleIncomingRoomPacket(ev.data); };
                if (gameState.onlineRole === "join") {
                    roomBroadcastChannel.postMessage({ type: "join_player", player: localPlayer });
                }
            }
        } catch (e) {}

        const isRestricted = (window.location.protocol === "about:" || window.location.protocol === "blob:" || window.origin === "null");
        if (typeof Peer === "undefined" || isRestricted) {
            if (statusEl) statusEl.textContent = "Local Tab Sync Active — open another tab with the same code to test!";
            return;
        }

        const hostPeerId = "riddle-realm-v4-" + gameState.roomCode;
        const isHost = gameState.onlineRole !== "join";
        try {
            if (isHost) {
                if (statusEl) statusEl.textContent = "Share Room Code " + gameState.roomCode + " with the other device…";
                peerInstance = new Peer(hostPeerId);
                peerInstance.on("open", function () {
                    const dot = document.getElementById("room-connection-dot");
                    const txt = document.getElementById("room-connection-text");
                    if (dot) dot.className = "inline-block w-2.5 h-2.5 rounded-full bg-emerald-400";
                    if (txt) txt.textContent = "Room Open";
                });
                peerInstance.on("connection", function (conn) {
                    roomConnections.push(conn);
                    conn.on("open", function () {
                        conn.send({ type: "lobby_roster", players: gameState.players });
                    });
                    conn.on("data", function (d) { handleIncomingRoomPacket(d); });
                    conn.on("close", function () {
                        if (!lobbyActive && gameState.mode === "online") {
                            const dm = document.getElementById("disconnect-recovery-modal");
                            if (dm) dm.classList.remove("hidden");
                        }
                    });
                });
                peerInstance.on("error", function () {
                    if (errBox) errBox.classList.remove("hidden");
                });
            } else {
                if (statusEl) statusEl.textContent = "Connecting to Room " + gameState.roomCode + "…";
                peerInstance = new Peer();
                peerInstance.on("open", function () {
                    const conn = peerInstance.connect(hostPeerId);
                    roomConnections.push(conn);
                    conn.on("open", function () {
                        if (statusEl) statusEl.textContent = "✅ Connected! Waiting for Host to start…";
                        conn.send({ type: "join_player", player: localPlayer });
                    });
                    conn.on("data", function (d) { handleIncomingRoomPacket(d); });
                    conn.on("error", function () { if (errBox) errBox.classList.remove("hidden"); });
                });
                peerInstance.on("error", function () {
                    if (errBox) errBox.classList.remove("hidden");
                });
            }
        } catch (e) {
            if (errBox) errBox.classList.remove("hidden");
        }
    }

    function handleIncomingRoomPacket(data) {
        if (!data || typeof data !== "object" || !data.type) return;
        if (data.type === "join_player" && data.player && data.player.id) {
            const cleanP = Object.assign({}, data.player, {
                name: sanitizeName(data.player.name),
                position: Math.max(0, Math.min(BOARD_TILES - 1, Number(data.player.position) || 0)),
                gems: Math.max(0, Math.min(9999, Number(data.player.gems) || 10))
            });
            const idx = gameState.players.findIndex(function (p) { return p.id === cleanP.id; });
            if (idx >= 0) gameState.players[idx] = cleanP;
            else gameState.players.push(cleanP);
            if (gameState.onlineRole !== "join") {
                broadcastPacket({ type: "lobby_roster", players: gameState.players });
            }
            renderLobbyModal();
            updateAllHUD();
        } else if (data.type === "lobby_roster" && Array.isArray(data.players)) {
            gameState.players = data.players;
            renderLobbyModal();
        } else if (data.type === "start_expedition") {
            if (Array.isArray(data.players)) gameState.players = data.players;
            if (Array.isArray(data.boardTiles)) gameState.boardTiles = data.boardTiles;
            if (Array.isArray(data.sideTrails)) gameState.sideTrails = data.sideTrails;
            lobbyActive = false;
            closeModal("multiplayer-lobby-modal");
            if (typeof window.initThreeScene === "function") window.initThreeScene();
            updateAllHUD();
            saveExpeditionToLocal();
            showToast("🚀 Connected! Expedition started in Room " + gameState.roomCode + "!");
            openRealmGoal();
        } else if (data.type === "sync_state" && Array.isArray(data.players)) {
            gameState.players = data.players;
            if (typeof data.currentTurnIndex === "number") gameState.currentTurnIndex = data.currentTurnIndex;
            if (typeof data.turnCounter === "number") gameState.turnCounter = data.turnCounter;
            if (Array.isArray(data.discoveryCards) && isTeamCoopMode()) {
                data.discoveryCards.forEach(function (card) {
                    if (card && card.title && !gameState.discoveryCards.some(function (c) { return c.title === card.title; })) {
                        gameState.discoveryCards.push(card);
                    }
                });
            }
            closeModal("disconnect-recovery-modal");
            if (typeof window.rebuildExplorerPawns === "function") window.rebuildExplorerPawns();
            updateAllHUD();
        } else if (data.type === "advance_realm") {
            advanceToNextRealm(data.routeChoice || "gorge", true);
            // Use the sender's realm exactly, so both devices show the same trail and goal
            if (Array.isArray(data.players)) gameState.players = data.players;
            if (Array.isArray(data.boardTiles)) gameState.boardTiles = data.boardTiles;
            if (Array.isArray(data.sideTrails)) gameState.sideTrails = data.sideTrails;
            if (Number.isInteger(data.level)) gameState.level = data.level;
            if (Number.isInteger(data.themeIndex)) gameState.themeIndex = data.themeIndex;
            if (Number.isInteger(data.currentTurnIndex)) gameState.currentTurnIndex = data.currentTurnIndex;
            if (typeof window.rebuildWildernessWorld === "function") {
                try { window.rebuildWildernessWorld(); } catch (e) {}
            }
            updateAllHUD();
            saveExpeditionToLocal();
            openRealmGoal();
        } else if (data.type === "reaction" && data.message) {
            safeCallSfx("cheer");
            showFloatingReaction(sanitizeName(data.senderName, "Teammate"), String(data.message).slice(0, 40));
        }
    }

    function hostLaunchCrossDeviceExpedition() {
        generateLevelBoardTiles();
        broadcastPacket({
            type: "start_expedition",
            players: gameState.players,
            boardTiles: gameState.boardTiles,
            sideTrails: gameState.sideTrails
        });
        lobbyActive = false;
        closeModal("multiplayer-lobby-modal");
        if (typeof window.initThreeScene === "function") window.initThreeScene();
        updateAllHUD();
        saveExpeditionToLocal();
        showToast("🚀 Expedition started in Room " + gameState.roomCode + "!");
        openRealmGoal();
    }

    function cancelLobbyToSetup() {
        lobbyActive = false;
        closeModal("multiplayer-lobby-modal");
        openSetupModalSafe(false);
    }

    function retryLobbyConnection() {
        const me = gameState.players[0];
        if (me) openCrossDeviceLobby(me);
    }

    function continueOnOneDeviceFromLobby() {
        lobbyActive = false;
        closeModal("multiplayer-lobby-modal");
        setupConfig.deviceLink = "same";
        gameState.mode = setupConfig.mode || "vs";
        const banner = document.getElementById("room-status-banner");
        if (banner) banner.classList.add("hidden");
        if (gameState.players.length < 2) {
            gameState.players.push(createPlayerFromDraft({ name: "Explorer 2", avatar: "fox", color: "amber", specialty: "navigator" }, "local-p-1"));
        }
        generateLevelBoardTiles();
        if (typeof window.initThreeScene === "function") window.initThreeScene();
        updateAllHUD();
        saveExpeditionToLocal();
    }

    function retryCrossDeviceConnection() {
        closeModal("disconnect-recovery-modal");
        const myId = getOrCreateDevicePlayerId();
        const me = gameState.players.find(function (p) { return p.id === myId; }) || gameState.players[0];
        if (me) openCrossDeviceLobby(me);
    }

    function fallbackToPassAndPlay() {
        gameState.mode = isTeamCoopMode() ? "team" : "vs";
        closeModal("disconnect-recovery-modal");
        const banner = document.getElementById("room-status-banner");
        if (banner) banner.classList.add("hidden");
        updateAllHUD();
        saveExpeditionToLocal();
        showToast("📱 Switched to One-Device Pass & Play! Zero progress lost.");
    }

    function rejoinSavedOnlineExpedition() {
        resumeSavedExpedition();
        if (gameState.roomCode) {
            gameState.mode = "online";
            const myId = getOrCreateDevicePlayerId();
            const me = gameState.players.find(function (p) { return p.id === myId; }) || gameState.players[0];
            if (me) openCrossDeviceLobby(me);
        }
    }

    function copyRoomCode() {
        const code = gameState.roomCode || setupConfig.roomCode || "";
        if (!code) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).catch(function () {});
        }
        const badge = document.getElementById("room-copied-badge");
        if (badge) {
            badge.classList.remove("hidden");
            setTimeout(function () { badge.classList.add("hidden"); }, 2200);
        }
        showToast("📋 Room Code \"" + code + "\" copied!");
    }

    function toggleCheerPopover() {
        const pop = document.getElementById("cheer-popover");
        if (pop) pop.classList.toggle("hidden");
    }

    function showFloatingReaction(senderName, message) {
        const toast = document.getElementById("reaction-float-toast");
        if (!toast) return;
        toast.textContent = senderName + ": " + message;
        toast.classList.remove("hidden", "reaction-banner-anim");
        void toast.offsetWidth;
        toast.classList.add("reaction-banner-anim");
        setTimeout(function () { toast.classList.add("hidden"); }, 3200);
    }

    function sendPresetReaction(message) {
        const pop = document.getElementById("cheer-popover");
        if (pop) pop.classList.add("hidden");
        const active = gameState.players[gameState.currentTurnIndex];
        const sender = active ? active.name : "Explorer";
        safeCallSfx("cheer");
        showFloatingReaction(sender, message);
        if (gameState.mode === "online") {
            broadcastPacket({ type: "reaction", senderName: sender, message: message });
        }
    }

    function activateDoubleStakesChallenge() {
        if (!gameState.activeChallenge || gameState.activeChallenge.solved || gameState.activeChallenge.doubleStakes) return;
        safeCallSfx("sparkle");
        openChallengeModal(gameState.activeChallenge.player, gameState.activeChallenge.preferredKind, { doubleStakes: true });
    }

    function stopReadAloud() {
        try {
            if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        } catch (e) {}
    }

    function readQuestionAloud() {
        if (!gameState.activeChallenge || !("speechSynthesis" in window)) {
            showToast("Read-aloud voice is not supported in this browser.");
            return;
        }
        try {
            window.speechSynthesis.cancel();
            const qObj = gameState.activeChallenge.qObj;
            const fullText = (qObj.passage ? (qObj.passage + ". ") : "") + qObj.q;
            const u = new SpeechSynthesisUtterance(fullText);
            u.rate = getEffectiveGradeSafe(gameState.activeChallenge.player) <= 2 ? 0.85 : 0.95;
            window.speechSynthesis.speak(u);
        } catch (e) {}
    }

    /* ------------------------------------------------------------------------
       10. BASE CAMP, PROGRESS/BADGES, PARENT PIN, WORKSHOP & PASS MODALS
       ------------------------------------------------------------------------ */
    let baseCampState = { solvedDailyDates: [], gardenPlots: [], realWorldSpotted: [] };
    let activeCampTab = "daily";

    const GARDEN_SEEDS = [
        { id: "white_pine", icon: "🌲", name: "Eastern White Pine", cost: 15, fact: "Ontario's provincial tree—tall, graceful, and home to nesting eagles." },
        { id: "wild_strawberry", icon: "🍓", name: "Wild Strawberry", cost: 15, fact: "Sweet native berries that feed chipmunks, robins, and painted turtles." },
        { id: "sunburst_lichen", icon: "🟡", name: "Sunburst Lichen", cost: 20, fact: "A hardy partnership of algae and fungus thriving on sunny boulders." },
        { id: "white_trillium", icon: "🌸", name: "Ontario White Trillium", cost: 25, fact: "Ontario's provincial flower with three white petals blooming in spring." }
    ];

    const REAL_WORLD_SPOTTINGS = [
        { id: "rw_bird", icon: "🐦", title: "Spotted a Wild Bird", desc: "Observed a robin, chickadee, jay, goose, or hawk outdoors." },
        { id: "rw_tracks", icon: "🐾", title: "Found Animal Tracks", desc: "Noticed paw, hoof, or bird prints in mud, sand, or snow." },
        { id: "rw_leaf", icon: "🍁", title: "Identified a Native Leaf", desc: "Found a maple, oak, birch, pine, or cedar leaf on a walk." },
        { id: "rw_rock", icon: "🪨", title: "Examined a Cool Rock", desc: "Studied layers, quartz crystals, or smooth river pebbles outside." },
        { id: "rw_water", icon: "💧", title: "Visited a Creek or Lake", desc: "Observed flowing water, ripples, or shoreline plants." },
        { id: "rw_steward", icon: "♻️", title: "Trail Stewardship", desc: "Picked up litter safely with a parent or watered a plant at home." }
    ];

    function getTodayDateKey() {
        const d = new Date();
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }

    function loadBaseCampState() {
        try {
            const raw = localStorage.getItem(BASE_CAMP_STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                baseCampState.solvedDailyDates = Array.isArray(p.solvedDailyDates) ? p.solvedDailyDates : [];
                baseCampState.gardenPlots = Array.isArray(p.gardenPlots) ? p.gardenPlots : [];
                baseCampState.realWorldSpotted = Array.isArray(p.realWorldSpotted) ? p.realWorldSpotted : [];
            }
        } catch (e) {}
    }

    function saveBaseCampState() {
        try { localStorage.setItem(BASE_CAMP_STORAGE_KEY, JSON.stringify(baseCampState)); } catch (e) {}
    }

    function openBaseCampModal(tab) {
        loadBaseCampState();
        switchBaseCampTab(tab || "daily");
        const m = document.getElementById("base-camp-modal");
        if (m) m.classList.remove("hidden");
    }

    function switchBaseCampTab(tab) {
        activeCampTab = tab || "daily";
        ["daily", "garden", "spotting"].forEach(function (t) {
            const btn = document.getElementById("camp-tab-" + t);
            if (btn) btn.classList.toggle("is-selected", t === activeCampTab);
        });
        renderBaseCampContent();
    }

    function renderBaseCampContent() {
        const box = document.getElementById("base-camp-content");
        if (!box) return;
        const today = getTodayDateKey();
        const player = gameState.players[gameState.currentTurnIndex] || gameState.players[0];

        if (activeCampTab === "daily") {
            const solved = baseCampState.solvedDailyDates.indexOf(today) !== -1;
            const dailyQ = (typeof window.getDailyRiddleForDate === "function")
                ? window.getDailyRiddleForDate(today, player || gameState.ageBand, gameState.curriculumTrack)
                : fallbackQuestion(player, "riddle");
            window._activeDailyQ = dailyQ;
            box.innerHTML = '<div class="gp-section space-y-3">' +
                '<div class="flex items-center justify-between"><span class="gp-label">📅 Riddle of the Day · ' + today + '</span><span class="gem-wallet">+15 💎</span></div>' +
                (dailyQ.passage ? '<p class="text-sm text-amber-100 bg-white/5 p-3 rounded-xl">' + dailyQ.passage + '</p>' : "") +
                '<p class="font-display font-bold text-white text-base">' + dailyQ.q + '</p>' +
                (solved
                    ? '<div class="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-100 text-xs font-bold">✅ Completed today! (+15 💎). Come back any day—zero streak penalties!</div>'
                    : '<div class="grid grid-cols-1 gap-2">' + dailyQ.options.map(function (opt, idx) {
                        return '<button type="button" onclick="answerDailyRiddle(' + idx + ')" class="daily-opt-btn gchoice !text-left !px-3.5 font-bold text-sm">' + opt + '</button>';
                    }).join("") + '</div><div id="daily-riddle-feedback" class="hidden text-xs font-bold p-2.5 rounded-xl"></div>') +
            '</div>';
        } else if (activeCampTab === "garden") {
            const stages = ["🌰 Seed", "🌱 Sprout", "🌿 Sapling", "🌺 Full Bloom"];
            const plotsHtml = baseCampState.gardenPlots.length === 0
                ? '<p class="text-xs text-slate-300 gp-section">No native seeds planted yet! Pick an Ontario seed packet below.</p>'
                : '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' + baseCampState.gardenPlots.map(function (plot, idx) {
                    const seed = GARDEN_SEEDS.find(function (s) { return s.id === plot.seedId; }) || GARDEN_SEEDS[0];
                    const watered = plot.lastWateredDate === today;
                    const maxed = plot.stage >= 3;
                    return '<div class="gp-section space-y-2">' +
                        '<div class="flex items-center justify-between"><span class="font-display font-bold text-white text-sm">' + seed.icon + ' ' + seed.name + '</span><span class="own-pill">' + stages[plot.stage] + '</span></div>' +
                        '<p class="text-[11px] text-slate-300">' + seed.fact + '</p>' +
                        (maxed
                            ? '<div class="text-xs font-extrabold text-amber-300">✨ Thriving in Full Bloom!</div>'
                            : '<button type="button" onclick="waterGardenPlot(' + idx + ')" ' + (watered ? "disabled" : "") + ' class="gbtn gbtn-blue w-full !py-1.5 text-xs">' + (watered ? "💧 Watered Today" : "💧 Water Plant (+1 Stage)") + '</button>') +
                    '</div>';
                }).join("") + '</div>';
            box.innerHTML = '<div class="space-y-3">' +
                '<div class="flex items-center justify-between text-xs font-bold text-amber-200"><span>Native Ontario Camp Garden</span><span>Wallet: ' + (player ? player.gems : 0) + ' 💎</span></div>' +
                plotsHtml +
                '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">' + GARDEN_SEEDS.map(function (s) {
                    return '<button type="button" onclick="plantGardenSeed(\'' + s.id + '\', ' + s.cost + ')" class="shop-row text-left hover:bg-white/10"><div class="shop-icon">' + s.icon + '</div><div class="flex-1 min-w-0"><div class="font-display font-bold text-white text-sm">' + s.name + '</div><div class="text-[11px] text-amber-300 font-extrabold">' + s.cost + ' 💎</div></div></button>';
                }).join("") + '</div>' +
            '</div>';
        } else {
            box.innerHTML = '<div class="space-y-2.5">' +
                '<p class="text-xs text-slate-300 gp-section">When you spot one of these outdoors in real life, confirm together to earn <strong>+10 💎</strong>!</p>' +
                '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' + REAL_WORLD_SPOTTINGS.map(function (item) {
                    const done = baseCampState.realWorldSpotted.indexOf(item.id) !== -1;
                    return '<div class="gp-section flex items-center justify-between gap-2">' +
                        '<div class="min-w-0"><div class="font-display font-bold text-white text-xs">' + item.icon + ' ' + item.title + '</div><div class="text-[11px] text-slate-300">' + item.desc + '</div></div>' +
                        (done
                            ? '<span class="own-pill !bg-emerald-500/25 !text-emerald-200 shrink-0">✅ Logged</span>'
                            : '<button type="button" onclick="confirmRealWorldSpotting(\'' + item.id + '\')" class="gbtn gbtn-gold !py-1.5 !px-2.5 text-xs shrink-0">+10 💎</button>') +
                    '</div>';
                }).join("") + '</div>' +
            '</div>';
        }
    }

    function answerDailyRiddle(optIdx) {
        const q = window._activeDailyQ;
        if (!q) return;
        const isCorrect = q.options[optIdx] === q.answer;
        const fb = document.getElementById("daily-riddle-feedback");
        if (isCorrect) {
            const today = getTodayDateKey();
            if (baseCampState.solvedDailyDates.indexOf(today) === -1) {
                baseCampState.solvedDailyDates.push(today);
                saveBaseCampState();
            }
            if (q.id && typeof window.recordSeenQuestionKey === "function") {
                window.recordSeenQuestionKey("pilot:" + q.id);
            }
            const player = gameState.players[gameState.currentTurnIndex] || gameState.players[0];
            if (player) {
                addGemsToActivePool(player, 15);
                player.runCorrectProgress = (player.runCorrectProgress || 0) + 1;
                if (player.runCorrectProgress >= 3) {
                    player.runCorrectProgress = 0;
                    player.runTickets = (player.runTickets || 0) + 1;
                }
            }
            const dailyCard = awardFieldGuideCardForQuestion(q);
            safeCallSfx("correct");
            updateAllHUD();
            saveExpeditionToLocal();
            renderBaseCampContent();
            if (dailyCard) {
                showToast("🎒 Daily Riddle unlocked a Field Guide Sticker: <strong>" + dailyCard.icon + " " + dailyCard.title + "</strong>!");
            }
        } else {
            safeCallSfx("wrong");
            if (fb) {
                fb.classList.remove("hidden");
                fb.className = "text-xs font-bold p-2.5 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-100";
                fb.textContent = "💡 Try again! Hint: " + (q.clue || "Check each option carefully.");
            }
        }
    }

    function plantGardenSeed(seedId, cost) {
        const player = gameState.players[gameState.currentTurnIndex] || gameState.players[0];
        if (!player || (player.gems || 0) < cost) {
            safeCallSfx("wrong");
            showToast("Need " + cost + " 💎 to plant this seed!");
            return;
        }
        addGemsToActivePool(player, -cost);
        baseCampState.gardenPlots.push({ seedId: seedId, stage: 0, lastWateredDate: "" });
        saveBaseCampState();
        safeCallSfx("sparkle");
        updateAllHUD();
        saveExpeditionToLocal();
        renderBaseCampContent();
    }

    function waterGardenPlot(idx) {
        const plot = baseCampState.gardenPlots[idx];
        const today = getTodayDateKey();
        if (!plot || plot.stage >= 3 || plot.lastWateredDate === today) return;
        plot.stage = Math.min(3, plot.stage + 1);
        plot.lastWateredDate = today;
        saveBaseCampState();
        safeCallSfx("water");
        renderBaseCampContent();
    }

    function confirmRealWorldSpotting(id) {
        if (baseCampState.realWorldSpotted.indexOf(id) !== -1) return;
        baseCampState.realWorldSpotted.push(id);
        saveBaseCampState();
        const player = gameState.players[gameState.currentTurnIndex] || gameState.players[0];
        if (player) addGemsToActivePool(player, 10);
        safeCallSfx("correct");
        updateAllHUD();
        saveExpeditionToLocal();
        renderBaseCampContent();
    }

    function recordAnswerStats(player, qObj, isCorrect) {
        if (!player) return;
        if (!player.stats || typeof player.stats !== "object") player.stats = {};
        const subj = (qObj && qObj.subject) || "general";
        if (!player.stats[subj]) player.stats[subj] = { right: 0, total: 0 };
        player.stats[subj].total++;
        if (isCorrect) player.stats[subj].right++;
    }

    function totalRightAnswers(p) {
        return Object.values((p && p.stats) || {}).reduce(function (sum, s) { return sum + (s.right || 0); }, 0);
    }

    const BADGES = [
        { id: "first", icon: "🌱", name: "First Steps", test: function (p) { return totalRightAnswers(p) >= 1; } },
        { id: "star10", icon: "⭐", name: "Trail Star", test: function (p) { return totalRightAnswers(p) >= 10; } },
        { id: "streak3", icon: "🔥", name: "On a Roll", test: function (p) { return (p.bestStreak || 0) >= 3; } },
        { id: "summit1", icon: "🏔️", name: "Summit Climber", test: function (p) { return (p.summitsReached || 0) >= 1; } },
        { id: "guide4", icon: "🦉", name: "Naturalist", test: function () { return (gameState.discoveryCards || []).length >= 4; } },
        { id: "style", icon: "👕", name: "Trail Style", test: function (p) { return Boolean(p.cosmetics && p.cosmetics.owned && p.cosmetics.owned.length > 3); } }
    ];

    function openProgressModal() {
        const boardEl = document.getElementById("progress-board");
        const listEl = document.getElementById("progress-players");
        const modal = document.getElementById("progress-modal");
        if (!listEl || !modal) return;

        if (boardEl) {
            boardEl.innerHTML = gameState.players.length > 1
                ? '<div class="gp-section mb-2"><div class="gp-label mb-1">👨‍👩‍👧 Family Expedition Board</div>' +
                  gameState.players.map(function (p) {
                      const av = AVATARS.find(function (a) { return a.id === p.avatar; }) || AVATARS[0];
                      return '<div class="flex items-center justify-between text-xs py-1"><span>' + av.icon + ' <strong>' + p.name + '</strong> (G' + getEffectiveGradeSafe(p) + ')</span><span>⭐ ' + totalRightAnswers(p) + ' solved · 🏔️ ' + (p.summitsReached || 0) + '</span></div>';
                  }).join("") + '</div>'
                : "";
        }

        listEl.innerHTML = gameState.players.map(function (p) {
            const av = AVATARS.find(function (a) { return a.id === p.avatar; }) || AVATARS[0];
            return '<div class="gp-section space-y-2">' +
                '<div class="flex flex-wrap items-center gap-2"><span class="font-display font-bold text-white text-base">' + av.icon + ' ' + p.name + '</span>' +
                '<span class="own-pill">Grade ' + getEffectiveGradeSafe(p) + '</span>' +
                '<span class="own-pill">⭐ ' + totalRightAnswers(p) + ' correct</span>' +
                '<span class="own-pill">🔥 Best Streak ' + (p.bestStreak || 0) + '</span></div>' +
                '<div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5">' +
                BADGES.map(function (b) {
                    const earned = b.test(p);
                    return '<div class="badge-tile ' + (earned ? "is-earned" : "") + '"><span class="text-xl">' + (earned ? b.icon : "🔒") + '</span><span class="text-[10px] font-bold">' + b.name + '</span></div>';
                }).join("") + '</div>' +
            '</div>';
        }).join("");

        modal.classList.remove("hidden");
    }

    function openParentSettings() {
        let savedPin = "";
        try { savedPin = localStorage.getItem(PARENT_PIN_KEY) || ""; } catch (e) {}
        const hasPin = Boolean(savedPin);
        const gate = document.getElementById("parent-gate");
        const panel = document.getElementById("parent-panel");
        const title = document.getElementById("parent-gate-title");
        const confirmInp = document.getElementById("parent-pin-confirm");
        const pinInp = document.getElementById("parent-pin");
        const msg = document.getElementById("parent-gate-msg");
        if (gate) gate.classList.remove("hidden");
        if (panel) panel.classList.add("hidden");
        if (title) title.textContent = hasPin ? "Grown-ups: enter your 4-digit parent PIN" : "Grown-ups: create a 4-digit parent PIN";
        if (confirmInp) { confirmInp.classList.toggle("hidden", hasPin); confirmInp.value = ""; }
        if (pinInp) pinInp.value = "";
        if (msg) msg.textContent = hasPin ? "" : "Choose any 4 digits to protect Parent Settings on this device.";
        const modal = document.getElementById("parent-modal");
        if (modal) modal.classList.remove("hidden");
    }

    function submitParentPin() {
        const pinInp = document.getElementById("parent-pin");
        const confirmInp = document.getElementById("parent-pin-confirm");
        const msg = document.getElementById("parent-gate-msg");
        const pin = (pinInp ? pinInp.value : "").trim();
        if (!/^\d{4}$/.test(pin)) {
            if (msg) msg.textContent = "Please enter 4 digits (0–9).";
            return;
        }
        let saved = "";
        try { saved = localStorage.getItem(PARENT_PIN_KEY) || ""; } catch (e) {}
        if (!saved) {
            const conf = (confirmInp ? confirmInp.value : "").trim();
            if (pin !== conf) {
                if (msg) msg.textContent = "PINs did not match—try again.";
                return;
            }
            try { localStorage.setItem(PARENT_PIN_KEY, pin); } catch (e) {}
        } else if (pin !== saved) {
            safeCallSfx("wrong");
            if (msg) msg.textContent = "Incorrect PIN.";
            return;
        }
        const gate = document.getElementById("parent-gate");
        const panel = document.getElementById("parent-panel");
        if (gate) gate.classList.add("hidden");
        if (panel) panel.classList.remove("hidden");
        renderParentPanel();
    }

    function forgetParentPin() {
        try { localStorage.removeItem(PARENT_PIN_KEY); } catch (e) {}
        closeModal("parent-modal");
        showToast("Parent PIN reset.");
    }

    function learningPanelHtml(p, idx) {
        if (!window.RiddleLearning) return "";
        const info = window.RiddleLearning.summary(p);
        const levels = info.levels.map(function (l) {
            return l.name + ": Grade " + l.grade + (l.shift > 0 ? " ⬆️" : (l.shift < 0 ? " ⬇️" : ""));
        }).join(" · ");
        return '<label class="flex items-center gap-2 text-xs font-bold text-amber-200"><input type="checkbox" ' + (p.adaptiveOff ? "" : "checked") +
                ' onchange="setParentField(' + idx + ', \'adaptiveOff\', !this.checked)"> 🌱 Match questions to how they are doing</label>' +
            '<div class="text-xs text-slate-300">' + (p.adaptiveOff ? "Off: questions stay near the grade above." : (levels || "Levels appear after a few answers.")) +
                (info.waiting ? '<br>🔁 ' + info.waiting + ' missed question' + (info.waiting === 1 ? "" : "s") + ' coming back later' : "") + '</div>';
    }

    function renderParentPanel() {
        const cgBtn = document.getElementById("commercial-gate-toggle-btn");
        if (cgBtn) {
            cgBtn.textContent = COMMERCIAL_GATE_ENABLED ? "ON (Realm 1 Free)" : "OFF (Unlocked)";
            cgBtn.classList.toggle("is-selected", COMMERCIAL_GATE_ENABLED);
        }
        const qHistLbl = document.getElementById("question-history-count-lbl");
        const qResetBtn = document.getElementById("reset-q-history-btn");
        if (qHistLbl) {
            const seenCnt = (typeof window.getSeenQuestionHistoryCount === "function")
                ? window.getSeenQuestionHistoryCount()
                : (gameState.seenQuestionKeys ? gameState.seenQuestionKeys.size : 0);
            const counts = (typeof window.getUniqueQuestionCounts === "function") ? window.getUniqueQuestionCounts() : null;
            const poolNote = counts ? (" · Honest Pool: " + counts.totalUniqueWritten + " unique written + math") : "";
            qHistLbl.textContent = seenCnt + " unique question" + (seenCnt === 1 ? "" : "s") + " remembered across sessions" + poolNote;
        }
        if (qResetBtn && !qResetBtn.dataset.confirming) {
            qResetBtn.textContent = "🔄 Reset History";
        }
        const list = document.getElementById("parent-player-list");
        if (!list) return;
        list.innerHTML = gameState.players.map(function (p, idx) {
            const av = AVATARS.find(function (a) { return a.id === p.avatar; }) || AVATARS[0];
            const curG = getPlayerGradeSafe(p);
            const topics = (typeof window.getLockableTopics === "function") ? window.getLockableTopics(p) : [];
            const lockedSet = new Set(p.lockedTopics || []);
            return '<div class="gp-section space-y-2">' +
                '<div class="font-display font-bold text-white text-base">' + av.icon + ' ' + p.name + '</div>' +
                '<div class="grid grid-cols-2 gap-2">' +
                    '<label class="text-xs font-bold text-slate-300">Grade' +
                        '<select onchange="setParentField(' + idx + ', \'grade\', Number(this.value))" class="ginput w-full mt-1 font-bold">' +
                        Array.from({ length: 12 }, function (_, i) { return i + 1; }).map(function (g) {
                            return '<option value="' + g + '" ' + (curG === g ? "selected" : "") + '>Grade ' + g + '</option>';
                        }).join("") + '</select>' +
                    '</label>' +
                    '<label class="text-xs font-bold text-slate-300">Challenge Boost' +
                        '<select onchange="setParentField(' + idx + ', \'challenge\', Number(this.value))" class="ginput w-full mt-1 font-bold">' +
                        [0, 1, 2].map(function (c) {
                            return '<option value="' + c + '" ' + ((p.challenge || 0) === c ? "selected" : "") + '>' + (c === 0 ? "Exact Grade" : ("+" + c + " Grade")) + '</option>';
                        }).join("") + '</select>' +
                    '</label>' +
                '</div>' +
                learningPanelHtml(p, idx) +
                (topics.length > 0
                    ? '<label class="flex items-center gap-2 text-xs font-bold text-amber-200 pt-1"><input type="checkbox" ' + (p.topicLock ? "checked" : "") + ' onchange="setParentField(' + idx + ', \'topicLock\', this.checked)"> 🔒 Lock to selected term topics</label>' +
                      (p.topicLock
                          ? '<div class="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">' + topics.map(function (pair) {
                                const key = pair[0], cnt = pair[1];
                                const lbl = (typeof window.curriculumTopicLabel === "function") ? window.curriculumTopicLabel(key) : key;
                                return '<label class="flex items-center gap-2 text-xs bg-white/5 rounded-lg px-2 py-1"><input type="checkbox" ' + (lockedSet.has(key) ? "checked" : "") + ' onchange="toggleLockedTopic(' + idx + ', \'' + key.replace(/'/g, "\\'") + '\', this.checked)"><span class="flex-1 truncate">' + lbl + '</span><span class="text-slate-400">' + cnt + '</span></label>';
                            }).join("") + '</div>'
                          : "")
                    : "") +
            '</div>';
        }).join("");
    }

    function setParentField(idx, field, val) {
        const p = gameState.players[idx];
        if (!p) return;
        p[field] = val;
        renderParentPanel();
        updateAllHUD();
        saveExpeditionToLocal();
    }

    function toggleLockedTopic(idx, key, on) {
        const p = gameState.players[idx];
        if (!p) return;
        const set = new Set(p.lockedTopics || []);
        if (on) set.add(key); else set.delete(key);
        p.lockedTopics = Array.from(set);
        renderParentPanel();
        updateAllHUD();
        saveExpeditionToLocal();
    }

    function toggleCommercialGateSetting() {
        COMMERCIAL_GATE_ENABLED = !COMMERCIAL_GATE_ENABLED;
        renderParentPanel();
        saveExpeditionToLocal();
    }

    let resetHistoryConfirmTimer = null;
    function resetQuestionHistoryFromParent() {
        const btn = document.getElementById("reset-q-history-btn");
        if (btn && btn.dataset.confirming !== "1") {
            btn.dataset.confirming = "1";
            btn.textContent = "⚠️ Tap again to clear";
            clearTimeout(resetHistoryConfirmTimer);
            resetHistoryConfirmTimer = setTimeout(function () {
                if (btn) {
                    delete btn.dataset.confirming;
                    btn.textContent = "🔄 Reset History";
                }
            }, 4000);
            return;
        }
        clearTimeout(resetHistoryConfirmTimer);
        if (btn) {
            delete btn.dataset.confirming;
            btn.textContent = "✅ Cleared!";
        }
        if (typeof window.resetPersistentQuestionHistory === "function") {
            window.resetPersistentQuestionHistory();
            if (window.RiddleLearning) window.RiddleLearning.clearAll();
        } else if (gameState.seenQuestionKeys) {
            gameState.seenQuestionKeys.clear();
        }
        safeCallSfx("correct");
        saveExpeditionToLocal();
        renderParentPanel();
        showToast("🔄 Question memory cleared! All shuffle bags re-seeded in a brand-new order.");
    }

    function submitExplorerPassCode() {
        const inp = document.getElementById("explorer-pass-input");
        const fb = document.getElementById("explorer-pass-feedback");
        const clean = String(inp ? inp.value : "").trim().toUpperCase();
        if (clean === "REALM2026" || clean === "EXPLORER32") {
            try { localStorage.setItem(PASS_STORAGE_KEY, "unlocked_v1"); } catch (e) {}
            safeCallSfx("summit");
            closeModal("explorer-pass-modal");
            advanceToNextRealm(gameState.pendingRouteChoice || "gorge");
        } else {
            safeCallSfx("wrong");
            if (fb) {
                fb.classList.remove("hidden");
                fb.className = "text-xs font-extrabold text-center text-amber-300";
                fb.textContent = "Code not recognized—check with a parent or teacher.";
            }
        }
    }

    function replayRealmOneFree() {
        closeModal("explorer-pass-modal");
        gameState.level = 1;
        gameState.isRolling = false;
        gameState.players.forEach(function (p) { p.position = 0; p.realmCorrectCount = 0; });
        generateLevelBoardTiles();
        if (typeof window.rebuildWildernessWorld === "function") window.rebuildWildernessWorld();
        updateAllHUD();
        saveExpeditionToLocal();
    }

    function openGemUpgradesModal() {
        const player = gameState.players[gameState.currentTurnIndex];
        const list = document.getElementById("gem-upgrades-list");
        const bal = document.getElementById("upgrades-gem-balance");
        const modal = document.getElementById("gem-upgrades-modal");
        if (!player || !list || !modal) return;
        if (!player.upgrades) player.upgrades = { spyglassTier: 1, bootsTier: 1, compassTier: 1 };
        if (bal) bal.textContent = String(player.gems || 0);
        const items = [
            { key: "spyglassTier", icon: "🔭", name: "Spyglass II", cost: 25, desc: "Using a Spyglass also unlocks the hint for free." },
            { key: "bootsTier", icon: "🥾", name: "Trail Boots II", cost: 30, desc: "+1 permanent bonus step on every dice roll." },
            { key: "compassTier", icon: "🧭", name: "Field Compass II", cost: 25, desc: "Adds a reading strategy tip to every hint." }
        ];
        list.innerHTML = items.map(function (u) {
            const owned = (player.upgrades[u.key] || 1) >= 2;
            return '<div class="shop-row">' +
                '<div class="shop-icon">' + u.icon + '</div>' +
                '<div class="flex-1 min-w-0"><div class="font-display font-bold text-white">' + u.name + '</div><div class="text-xs text-slate-300">' + u.desc + '</div></div>' +
                (owned
                    ? '<span class="own-pill !bg-emerald-500/25 !text-emerald-200">✅ Owned</span>'
                    : '<button type="button" onclick="purchaseGemUpgrade(\'' + u.key + '\', ' + u.cost + ')" class="gbtn gbtn-gold !py-2 !px-3 text-sm shrink-0" ' + ((player.gems || 0) < u.cost ? "disabled" : "") + '>' + u.cost + ' 💎</button>') +
            '</div>';
        }).join("");
        modal.classList.remove("hidden");
    }

    function purchaseGemUpgrade(key, cost) {
        const player = gameState.players[gameState.currentTurnIndex];
        if (!player || (player.gems || 0) < cost) {
            safeCallSfx("wrong");
            showToast("Need " + cost + " 💎 for this upgrade!");
            return;
        }
        if (!player.upgrades) player.upgrades = { spyglassTier: 1, bootsTier: 1, compassTier: 1 };
        addGemsToActivePool(player, -cost);
        player.upgrades[key] = 2;
        safeCallSfx("correct");
        updateAllHUD();
        saveExpeditionToLocal();
        openGemUpgradesModal();
    }

    function showRestartConfirmBox() {
        const btn = document.getElementById("restart-prompt-btn");
        const box = document.getElementById("restart-confirm-box");
        if (btn) btn.classList.add("hidden");
        if (box) box.classList.remove("hidden");
    }

    function hideRestartConfirmBox() {
        const btn = document.getElementById("restart-prompt-btn");
        const box = document.getElementById("restart-confirm-box");
        if (box) box.classList.add("hidden");
        if (btn) btn.classList.remove("hidden");
    }

    function confirmRestartFromPause() {
        hideRestartConfirmBox();
        closeModal("pause-modal");
        openSetupModalSafe(true);
    }

    /* ------------------------------------------------------------------------
       11. HUD, MODALS & INITIALIZATION
       ------------------------------------------------------------------------ */
    function updateAllHUD() {
        const theme = getCurrentRealmTheme();
        const subEl = document.getElementById("realm-subtitle");
        if (subEl) subEl.textContent = "Realm " + gameState.level + " · " + theme.name;

        const discoveredTitles = new Set(gameState.discoveryCards.map(function (c) { return c.title; }));
        const guideCount = FIELD_GUIDE_CATALOG.filter(function (item) { return discoveredTitles.has(item.title); }).length;
        const badgeEl = document.getElementById("guide-count-badge");
        if (badgeEl) badgeEl.textContent = String(guideCount);

        const activePlayer = gameState.players[gameState.currentTurnIndex];
        if (activePlayer) {
            const av = AVATARS.find(function (a) { return a.id === activePlayer.avatar; }) || AVATARS[0];
            const tierBadge = document.getElementById("adaptive-tier-badge");
            const milePill = document.getElementById("milestone-progress-pill");
            const solvesPill = document.getElementById("realm-solves-pill");
            const turnText = document.getElementById("turn-indicator-text");
            const rollBtn = document.getElementById("roll-dice-btn");
            const promptTitle = document.getElementById("action-prompt-title");
            const guideAv = document.getElementById("guide-avatar");

            const canRoll = isMyTurn() && !gameState.isRolling;
            if (tierBadge) tierBadge.textContent = "🎯 Grade " + getEffectiveGradeSafe(activePlayer);
            const activeSide = getActiveSideTrailForPlayer(activePlayer);
            if (milePill) {
                milePill.textContent = activeSide
                    ? ("🌿 Side " + ((activePlayer.sideTrail.step || 0) + 1) + "/" + activeSide.tiles.length)
                    : ("Tile " + ((activePlayer.position || 0) + 1) + " / " + BOARD_TILES);
            }
            if (solvesPill) {
                const goal = getCurrentRealmGoal();
                const found = partsFound(activePlayer);
                solvesPill.textContent = (goal ? goal.icon : "🔒") + (found >= 3 ? " Done! Summit open" : " " + found + " / 3 parts");
                if (typeof window.setGoalParts === "function") window.setGoalParts(found);
            }
            if (turnText) turnText.textContent = av.icon + " " + activePlayer.name + "'s Turn";
            if (rollBtn) rollBtn.disabled = !canRoll;
            if (promptTitle) promptTitle.textContent = canRoll ? (activePlayer.name + "'s Turn on the Trail") : ("Waiting for " + activePlayer.name + "…");
            if (guideAv && guideAv.textContent !== av.icon) guideAv.textContent = av.icon;

            const role = getActiveCoopRole();
            const roleEl = document.getElementById("coop-role-badge");
            if (roleEl) {
                roleEl.classList.toggle("hidden", !role);
                if (role) roleEl.textContent = role.icon + " " + role.name;
            }
            const momEl = document.getElementById("momentum-badge");
            if (momEl) momEl.classList.toggle("hidden", (activePlayer.streak || 0) < 3);
            const cheerBtn = document.getElementById("cheer-btn");
            if (cheerBtn) cheerBtn.classList.toggle("hidden", gameState.players.length < 2);
            if (pendingRoll) renderRollChoice();

            const discount = ((role && role.id === "quartermaster") ? 5 : 0) + (activePlayer.marketDiscount ? 5 : 0);
            const helEl = document.getElementById("owned-helmet-cnt");
            const spyEl = document.getElementById("owned-spyglass-cnt");
            const strEl = document.getElementById("owned-stride-cnt");
            if (helEl) helEl.textContent = String(activePlayer.helmets || 0);
            if (spyEl) spyEl.textContent = String(activePlayer.spyglasses || 0);
            if (strEl) strEl.textContent = String(activePlayer.strideBoosts || 0);
            const cH = document.getElementById("cost-helmet-lbl");
            const cS = document.getElementById("cost-spyglass-lbl");
            const cT = document.getElementById("cost-stride-lbl");
            if (cH) cH.textContent = String(Math.max(5, 15 - discount));
            if (cS) cS.textContent = String(Math.max(5, 10 - discount));
            if (cT) cT.textContent = String(Math.max(5, 15 - discount));
            const discNote = document.getElementById("outfitter-discount-note");
            if (discNote) {
                discNote.textContent = activePlayer.marketDiscount
                    ? "🏕️ Market Camp Coupon active: 5 💎 off your next trail supply!"
                    : ((role && role.id === "quartermaster")
                        ? "🎒 Quartermaster Role active: 5 💎 off all trail supplies!"
                        : "Single-use trail supplies, paid with gems you earned.");
            }
        }

        const hudBar = document.getElementById("players-hud-bar");
        if (hudBar) {
            const isKeeper = isTrailKeeperUnlocked();
            hudBar.innerHTML = gameState.players.map(function (p, idx) {
                const av = AVATARS.find(function (a) { return a.id === p.avatar; }) || AVATARS[0];
                const col = PAWN_COLORS.find(function (c) { return c.id === p.color; }) || PAWN_COLORS[0];
                const isCurrent = idx === gameState.currentTurnIndex;
                return '<div class="player-card ' + (isCurrent ? "is-active active-turn-ring" : "") + ' flex items-center gap-2">' +
                    '<div style="background-color:' + col.hex + ';" class="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 border border-white/70">' + av.icon + '</div>' +
                    '<div class="min-w-0 flex-1">' +
                        '<div class="font-display font-bold text-white text-xs sm:text-sm truncate">' + p.name + ' <span class="text-[10px] text-sky-200">G' + getEffectiveGradeSafe(p) + '</span>' +
                            (isKeeper ? ' <button type="button" onclick="openTrailKeeperCertificate()" class="text-[10px] bg-amber-400/25 border border-amber-300/60 text-amber-200 px-1.5 rounded-full" title="View Trail Keeper Certificate">🏅 Keeper</button>' : '') +
                        '</div>' +
                        '<div class="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-amber-200">' +
                            '<button type="button" onclick="openGemUpgradesModal()" class="px-1.5 rounded bg-amber-400/20 border border-amber-300/40 hover:bg-amber-400/30">💎 ' + (p.gems || 0) + '</button>' +
                            ((p.runTickets || 0) > 0
                                ? (isCurrent && isMyTurn()
                                    ? '<button type="button" onclick="openHudGemRunOffer()" class="px-1.5 rounded bg-emerald-400/25 border border-emerald-300/60 text-emerald-100 hover:bg-emerald-400/40" title="Tap to play Gem Run!">🎟️ ' + p.runTickets + ' Run</button>'
                                    : '<span class="px-1.5 rounded bg-emerald-400/15 border border-emerald-300/30 text-emerald-200">🎟️' + p.runTickets + '</span>')
                                : "") +
                            (p.helmets > 0 ? '<span class="text-sky-200">⛑️' + p.helmets + '</span>' : "") +
                            (p.spyglasses > 0 ? '<span class="text-sky-200">🔭' + p.spyglasses + '</span>' : "") +
                            (p.strideBoosts > 0 ? '<span class="text-emerald-200">🥾' + p.strideBoosts + '</span>' : "") +
                        '</div>' +
                    '</div>' +
                '</div>';
            }).join("");
        }

        const progEl = document.getElementById("trail-progress");
        if (progEl && gameState.boardTiles.length) {
            const segColors = { start: "#34d399", summit: "#fbbf24", fork: "#2dd4bf", hazard: "#f87171", gem: "#7dd3fc", landmark: "#c084fc", challenge: "#cbd5e1" };
            const activePos = activePlayer ? (activePlayer.position || 0) : 0;
            const segs = gameState.boardTiles.map(function (t, i) {
                const lm = (t.type === "landmark") ? getTrailLandmarkById(t.landmarkId) : null;
                const bg = (lm && lm.mapHex) ? lm.mapHex : (segColors[t.type] || "#cbd5e1");
                return '<div class="trail-seg ' + (i < activePos ? "passed" : "") + '" style="background:' + bg + '" title="' + (t.label || ("Tile " + (i + 1))) + '"></div>';
            }).join("");
            const markers = gameState.players.map(function (p, idx) {
                const av = AVATARS.find(function (a) { return a.id === p.avatar; }) || AVATARS[0];
                const st = getActiveSideTrailForPlayer(p);
                let virtualIdx = p.position || 0;
                if (st) {
                    const frac = ((p.sideTrail.step || 0) + 1) / (st.tiles.length + 1);
                    virtualIdx = st.forkIndex + (st.rejoinIndex - st.forkIndex) * frac;
                }
                const left = ((virtualIdx + 0.5) / BOARD_TILES) * 100;
                const topStyle = st ? "top:-7px;" : "";
                return '<span class="trail-marker" style="left:' + left + '%;' + topStyle + 'z-index:' + (idx === gameState.currentTurnIndex ? 3 : 2) + ';">' + av.icon + '</span>';
            }).join("");
            progEl.innerHTML = segs + markers;
        }
    }

    // Phones: the buttons that do not fit along the top live in one menu
    function openTrailMenu() {
        const m = document.getElementById("menu-modal");
        if (m) m.classList.remove("hidden");
    }

    function openPauseModal() {
        const list = document.getElementById("pause-grade-list");
        if (list) {
            list.innerHTML = gameState.players.map(function (p) {
                const av = AVATARS.find(function (a) { return a.id === p.avatar; }) || AVATARS[0];
                return '<div class="flex items-center justify-between bg-white/5 rounded-xl px-2.5 py-1.5">' +
                    '<span class="font-display font-bold text-white">' + av.icon + ' ' + p.name + '</span>' +
                    '<span class="own-pill">Grade ' + getEffectiveGradeSafe(p) + '</span></div>';
            }).join("");
        }
        hideRestartConfirmBox();
        if (typeof window.updateAudioButtons === "function") {
            try { window.updateAudioButtons(); } catch (e) {}
        }
        const m = document.getElementById("pause-modal");
        if (m) m.classList.remove("hidden");
    }

    function openFieldGuide() {
        const grid = document.getElementById("field-guide-grid");
        const prog = document.getElementById("guide-total-progress");
        const m = document.getElementById("guide-modal");
        if (!grid || !m) return;
        checkAndSyncCollectionRewards(null, { silent: true });

        const activePlayer = gameState.players[gameState.currentTurnIndex] || gameState.players[0];
        const look = activePlayer ? getPlayerCosmetics(activePlayer) : { hat: "ranger", scarf: "gold", pack: "brown" };
        const discovered = new Set((gameState.discoveryCards || []).map(function (c) { return c.title; }));
        const totalFound = FIELD_GUIDE_CATALOG.filter(function (i) { return discovered.has(i.title); }).length;
        const totalCards = FIELD_GUIDE_CATALOG.length;

        // Compute closest incomplete set for the Next Reward callout
        const setStats = COLLECTION_SET_REWARDS.map(function (rew) {
            const cards = FIELD_GUIDE_CATALOG.filter(function (c) { return c.set === rew.set; });
            const foundCnt = cards.filter(function (c) { return discovered.has(c.title); }).length;
            return { rew: rew, cards: cards, foundCnt: foundCnt, remaining: cards.length - foundCnt };
        });
        const incompleteSets = setStats.filter(function (s) { return s.remaining > 0; })
            .sort(function (a, b) { return a.remaining - b.remaining; });

        if (prog) {
            if (incompleteSets.length > 0) {
                const nextS = incompleteSets[0];
                const noun = nextS.remaining === 1 ? "entry" : "entries";
                prog.innerHTML = "🎯 Next Reward: <span class=\"text-amber-300\">" + nextS.remaining + " more " + nextS.rew.set + " " + noun + " → unlocks " + nextS.rew.icon + " " + nextS.rew.name + "</span> (" + totalFound + "/" + totalCards + " total)";
            } else {
                prog.innerHTML = "🏅 <span class=\"text-amber-300\">All 16/16 Discovered — Trail Keeper &amp; Golden Trail Unlocked!</span>";
            }
        }

        const curLvl = gameState.level || 1;
        const realmRelicFound = Array.isArray(gameState.hiddenItemsFound) && gameState.hiddenItemsFound.indexOf(curLvl) !== -1;
        const totalRelics = Array.isArray(gameState.hiddenItemsFound) ? gameState.hiddenItemsFound.length : 0;
        const keeperUnlocked = isTrailKeeperUnlocked();

        const ladderHeaderHtml = '<div class="gp-section !border-amber-400/50 space-y-2">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">' +
                '<span class="text-emerald-200">' +
                    (realmRelicFound
                        ? ("✅ Realm " + curLvl + " Off-Trail Hidden Cache Found! (" + totalRelics + " total caches)")
                        : ("🔎 Realm " + curLvl + " Hidden Cache: Orbit &amp; tap the off-trail golden cache for a free sticker!")) +
                '</span>' +
                (keeperUnlocked
                    ? '<button type="button" onclick="openTrailKeeperCertificate()" class="gbtn gbtn-gold !py-1.5 !px-3 text-xs">📜 Trail Keeper Certificate</button>'
                    : '<span class="own-pill !bg-amber-400/20 !text-amber-200">🏅 ' + (totalCards - totalFound) + ' left → Trail Keeper &amp; Golden Trail</span>') +
            '</div>' +
            '<div class="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">' +
                '<div class="h-full bg-gradient-to-r from-emerald-400 to-amber-300 rounded-full transition-all" style="width:' + ((totalFound / totalCards) * 100).toFixed(1) + '%"></div>' +
            '</div>' +
        '</div>';

        const setsHtml = setStats.map(function (st) {
            const rew = st.rew;
            const complete = st.remaining === 0;
            const equipped = look[rew.slot] === rew.id;
            const rewardBadge = complete
                ? (equipped
                    ? '<span class="own-pill !bg-emerald-500/30 !text-emerald-200">✅ Wearing ' + rew.icon + ' ' + rew.name + '</span>'
                    : '<button type="button" onclick="equipCollectionReward(\'' + rew.slot + '\', \'' + rew.id + '\')" class="gbtn gbtn-green !py-1 !px-3 text-xs">👕 Wear ' + rew.icon + ' ' + rew.name + '</button>')
                : '<span class="own-pill !bg-white/10 !text-amber-200">' + st.remaining + ' more → ' + rew.icon + ' ' + rew.name + '</span>';

            return '<div class="gp-section space-y-2.5">' +
                '<div class="flex flex-wrap items-center justify-between gap-2">' +
                    '<div>' +
                        '<div class="font-display font-bold text-white text-sm sm:text-base">' + rew.set + ' <span class="text-xs text-emerald-300">(' + st.foundCnt + ' / ' + st.cards.length + ')</span></div>' +
                        '<div class="text-[11px] text-slate-300">' + rew.realmTag + ' · Set Reward: <strong>' + rew.icon + ' ' + rew.name + '</strong></div>' +
                    '</div>' +
                    rewardBadge +
                '</div>' +
                '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' +
                    st.cards.map(function (item) {
                        return discovered.has(item.title)
                            ? '<div class="sticker is-found"><div class="sticker-icon">' + item.icon + '</div><div class="font-display font-bold text-slate-900 text-xs sm:text-sm leading-tight">' + item.title + '</div><p class="text-[11px] text-slate-700 leading-snug">' + item.fact + '</p></div>'
                            : '<div class="sticker"><div class="sticker-icon opacity-40">❓</div><div class="text-xs font-bold text-slate-400">Undiscovered</div><div class="text-[10px] text-slate-500">Solve, spot, or Gem Run ⭐</div></div>';
                    }).join("") +
                '</div>' +
            '</div>';
        }).join("");

        grid.innerHTML = ladderHeaderHtml + setsHtml;
        m.classList.remove("hidden");
    }

    function openOutfitterModal() {
        updateAllHUD();
        const m = document.getElementById("outfitter-modal");
        if (m) m.classList.remove("hidden");
    }

    function buyGear(item, baseCost) {
        const player = gameState.players[gameState.currentTurnIndex];
        if (!player) return;
        const role = getActiveCoopRole();
        const discount = ((role && role.id === "quartermaster") ? 5 : 0) + (player.marketDiscount ? 5 : 0);
        const cost = Math.max(5, baseCost - discount);
        if ((player.gems || 0) < cost) {
            safeCallSfx("wrong");
            showToast("Need " + cost + " 💎 for this supply.");
            return;
        }
        addGemsToActivePool(player, -cost);
        if (player.marketDiscount) player.marketDiscount = false;
        if (item === "helmet") player.helmets = (player.helmets || 0) + 1;
        if (item === "spyglass") player.spyglasses = (player.spyglasses || 0) + 1;
        if (item === "stride") player.strideBoosts = (player.strideBoosts || 0) + 1;
        safeCallSfx("correct");
        updateAllHUD();
        saveExpeditionToLocal();
        showToast("⛺ Added " + (item === "stride" ? "Trail Stride Boost (+2 steps next roll)" : item) + " to your pack!");
    }

    function closeModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.add("hidden");
    }

    function bootEngineSafely() {
        loadBaseCampState();
        setupQuickGradeSelect();
        applyQuestionSource(loadQuestionSource() || "all");
        if (typeof window.syncSeenQuestionsWithHistory === "function") {
            gameState.seenQuestionKeys = window.syncSeenQuestionsWithHistory(gameState.seenQuestionKeys);
        }
        try {
            if (typeof window.buildExpandedLevelPools === "function") window.buildExpandedLevelPools();
        } catch (e) {}
        selectAgeBand("9-11");
        selectGameMode("solo");
        setLocalCount(2);
        setDeviceLink(loadSavedDeviceLinkPref());
        setOnlineRole("host");
        if (typeof window.updateAudioButtons === "function") {
            try { window.updateAudioButtons(); } catch (e) {}
        }

        gameState.players = [createPlayerFromDraft({
            name: "Explorer",
            avatar: "owl",
            color: "emerald",
            specialty: "scholar"
        }, "preview-p")];
        mergePersistentCollectionIntoGame();
        generateLevelBoardTiles();
        if (typeof window.initThreeScene === "function") {
            try { window.initThreeScene(); } catch (e) {}
        }
        updateAllHUD();

        const saved = loadSavedExpeditionData();
        if (saved && Array.isArray(saved.players) && saved.players.length > 0) {
            if (typeof saved.commercialGateEnabled === "boolean") COMMERCIAL_GATE_ENABLED = saved.commercialGateEnabled;
            const contBtn = document.getElementById("continue-saved-btn");
            const lbl = document.getElementById("saved-summary-label");
            const rejoinBtn = document.getElementById("rejoin-saved-btn");
            const rejoinCode = document.getElementById("saved-room-code-label");
            const activeSaved = saved.players[saved.currentTurnIndex || 0] || saved.players[0];
            if (saved.mode === "online" && saved.roomCode && rejoinBtn && rejoinCode) {
                rejoinCode.textContent = saved.roomCode;
                rejoinBtn.classList.remove("hidden");
            }
            if (contBtn && lbl && activeSaved) {
                lbl.textContent = "Realm " + (saved.level || 1) + " · Tile " + ((activeSaved.position || 0) + 1) + " · " + (activeSaved.gems || 0) + " 💎";
                contBtn.classList.remove("hidden");
            }
        }
    }

    /* Expose all required globals for inline HTML handlers */
    window.toggleHowToPlay = toggleHowToPlay;
    window.selectAgeBand = selectAgeBand;
    window.setCurriculumTrack = setCurriculumTrack;
    window.selectGameMode = selectGameMode;
    window.setDeviceLink = setDeviceLink;
    window.setLocalCount = setLocalCount;
    window.setOnlineRole = setOnlineRole;
    window.randomizeRoomCode = randomizeRoomCode;
    window.openSetupModalSafe = openSetupModalSafe;
    window.openQuickJoinRoom = openQuickJoinRoom;
    window.closeSetupModalSafely = closeSetupModalSafely;
    window.goFromModeStep = goFromModeStep;
    window.backToStep1 = backToStep1;
    window.backFromExplorersStep = backFromExplorersStep;
    window.goToExplorerCustomization = goToExplorerCustomization;
    window.setDraftField = setDraftField;
    window.quickStartPlayFirst = quickStartPlayFirst;
    window.startExpedition = startExpedition;
    window.resumeSavedExpedition = resumeSavedExpedition;
    window.rejoinSavedOnlineExpedition = rejoinSavedOnlineExpedition;
    window.hostLaunchCrossDeviceExpedition = hostLaunchCrossDeviceExpedition;
    window.cancelLobbyToSetup = cancelLobbyToSetup;
    window.retryLobbyConnection = retryLobbyConnection;
    window.continueOnOneDeviceFromLobby = continueOnOneDeviceFromLobby;
    window.retryCrossDeviceConnection = retryCrossDeviceConnection;
    window.fallbackToPassAndPlay = fallbackToPassAndPlay;
    window.copyRoomCode = copyRoomCode;
    window.toggleCheerPopover = toggleCheerPopover;
    window.sendPresetReaction = sendPresetReaction;
    window.handleRollDice = handleRollDice;
    window.activateDoubleStakesChallenge = activateDoubleStakesChallenge;
    window.readQuestionAloud = readQuestionAloud;
    window.openClueLock = openClueLock;
    window.submitClueLockAnswer = submitClueLockAnswer;
    window.useSpyglass = useSpyglass;
    window.submitChallengeAnswer = submitChallengeAnswer;
    window.closeChallengeAndContinue = closeChallengeAndContinue;
    window.chooseTrailFork = chooseTrailFork;
    window.advanceToNextRealm = advanceToNextRealm;
    window.submitExplorerPassCode = submitExplorerPassCode;
    window.replayRealmOneFree = replayRealmOneFree;
    window.openBaseCampModal = openBaseCampModal;
    window.switchBaseCampTab = switchBaseCampTab;
    window.answerDailyRiddle = answerDailyRiddle;
    window.plantGardenSeed = plantGardenSeed;
    window.waterGardenPlot = waterGardenPlot;
    window.confirmRealWorldSpotting = confirmRealWorldSpotting;
    window.openProgressModal = openProgressModal;
    window.openParentSettings = openParentSettings;
    window.submitParentPin = submitParentPin;
    window.forgetParentPin = forgetParentPin;
    window.setParentField = setParentField;
    window.toggleLockedTopic = toggleLockedTopic;
    window.toggleCommercialGateSetting = toggleCommercialGateSetting;
    window.resetQuestionHistoryFromParent = resetQuestionHistoryFromParent;
    window.openGemUpgradesModal = openGemUpgradesModal;
    window.purchaseGemUpgrade = purchaseGemUpgrade;
    window.showRestartConfirmBox = showRestartConfirmBox;
    window.hideRestartConfirmBox = hideRestartConfirmBox;
    window.confirmRestartFromPause = confirmRestartFromPause;
    window.openPauseModal = openPauseModal;
    window.openTrailMenu = openTrailMenu;
    window.chooseRoll = chooseRoll;
    window.openRealmGoal = openRealmGoal;
    window.closeRealmGoal = closeRealmGoal;
    window.readGoalAloud = readGoalAloud;
    window.openFieldGuide = openFieldGuide;
    window.openOutfitterModal = openOutfitterModal;
    window.buyGear = buyGear;
    window.closeModal = closeModal;
    window.openWardrobe = openWardrobe;
    window.closeWardrobe = closeWardrobe;
    window.setWardrobeTab = setWardrobeTab;
    window.wardrobeAction = wardrobeAction;
    window.openHudGemRunOffer = openHudGemRunOffer;
    window.applyGemRunRewards = applyGemRunRewards;
    window.equipCollectionReward = equipCollectionReward;
    window.openTrailKeeperCertificate = openTrailKeeperCertificate;
    window.equipGemRunWardrobePrize = equipGemRunWardrobePrize;
    window.claimRopeBridgeShortcut = claimRopeBridgeShortcut;
    window.updateAllHUD = updateAllHUD;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bootEngineSafely);
    } else {
        bootEngineSafely();
    }
})();
// End of game.js