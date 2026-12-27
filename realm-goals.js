/* ============================================================================
   REALM GOALS: something to fix in every realm.
   Each right answer finds one part. Three parts finish the job and open the summit.
   There is one goal for each realm in REALM_THEMES (game.js), in the same order.

   story, ending  short sentences a young child can follow
   parts          three things to find; "shapes" are the simple 3D pieces each one adds
                  (used only when the detailed builds in goal-builds.js cannot be)
   base           pieces that are there from the start (optional)

   A shape is [kind, size, colour, position, rotation (optional), stretch (optional)]
     box  [width, height, depth]     cyl  [top radius, bottom radius, height]
     ball [radius]                   cone [radius, height]
     ring [radius, thickness]        bowl [radius]
   ============================================================================ */
(function () {
    "use strict";
    const WOOD = 0x92400e, PALE = 0xd6a56a, STONE = 0x94a3b8, RED = 0xdc2626, ROPE = 0xfde68a, STEEL = 0xcbd5e1, WHITE = 0xf8fafc;
    const Q = Math.PI / 2;

    // Repeats one shape in several places
    function many(shape, places) {
        return places.map(function (p) { return [shape[0], shape[1], shape[2], p, shape[4], shape[5]]; });
    }
    const corners = function (x, y, z) { return [[-x, y, -z], [x, y, -z], [-x, y, z], [x, y, z]]; };
    // Three blades or spokes around a centre
    function spin(kind, size, color, center, reach, count) {
        const out = [];
        for (let i = 0; i < count; i++) {
            const a = i * 2 * Math.PI / count;
            out.push([kind, size, color, [center[0] + Math.sin(a) * reach, center[1] + Math.cos(a) * reach, center[2]], [0, 0, -a]]);
        }
        return out;
    }

    window.REALM_GOALS = [
        {
            icon: "🌉", thing: "footbridge", title: "Fix the Footbridge",
            story: "A big rain broke the footbridge. The deer cannot cross the creek!",
            ending: "The footbridge is strong again. The deer walked right across!",
            base: [["box", [3, 0.08, 1.5], 0x38bdf8, [0, 0.06, 0]]],
            parts: [
                { icon: "🪵", name: "posts", shapes: many(["cyl", [0.11, 0.13, 1.7], WOOD], corners(1.3, 0.85, 0.7)) },
                { icon: "🪚", name: "planks", shapes: many(["box", [0.36, 0.12, 1.5], PALE], [-1.05, -0.63, -0.21, 0.21, 0.63, 1.05].map(function (x) { return [x, 0.62, 0]; })) },
                { icon: "🪢", name: "rope", shapes: many(["cyl", [0.06, 0.06, 2.7], ROPE, 0, [0, 0, Q]], [[0, 1.5, -0.7], [0, 1.5, 0.7], [0, 1.1, -0.7], [0, 1.1, 0.7]]) }
            ]
        },
        {
            icon: "🛖", thing: "hikers' shelter", title: "Build the Hikers' Shelter",
            story: "Hikers have no place to rest in the hot gorge. Let's build them some shade.",
            ending: "The shelter is done. Tired hikers can sit in the cool shade!",
            parts: [
                { icon: "🪵", name: "posts", shapes: many(["cyl", [0.1, 0.12, 2], WOOD], corners(1.1, 1, 0.8)) },
                { icon: "🛠️", name: "roof", shapes: [["cone", [2, 0.9], RED, [0, 2.4, 0], [0, Math.PI / 4, 0], [1, 1, 0.8]]] },
                { icon: "🪑", name: "bench", shapes: [["box", [1.6, 0.12, 0.5], PALE, [0, 0.6, 0]], ["box", [0.14, 0.55, 0.45], WOOD, [-0.6, 0.28, 0]], ["box", [0.14, 0.55, 0.45], WOOD, [0.6, 0.28, 0]], ["box", [1.6, 0.4, 0.1], PALE, [0, 0.95, -0.25]]] }
            ]
        },
        {
            icon: "🗼", thing: "harbour light", title: "Light the Harbour",
            story: "The harbour light is broken. Boats need it to find their way home.",
            ending: "The harbour light shines again. Every boat got home safely!",
            parts: [
                { icon: "🧱", name: "tower", shapes: [["cyl", [0.62, 0.72, 0.7], WHITE, [0, 0.35, 0]], ["cyl", [0.54, 0.62, 0.6], RED, [0, 1, 0]], ["cyl", [0.46, 0.54, 0.6], WHITE, [0, 1.6, 0]]] },
                { icon: "💡", name: "lamp", shapes: [["cyl", [0.62, 0.62, 0.1], 0x334155, [0, 1.95, 0]], ["ball", [0.32], 0xfde047, [0, 2.25, 0]]] },
                { icon: "🔴", name: "red roof", shapes: many(["cyl", [0.04, 0.04, 0.7], 0x334155], corners(0.32, 2.3, 0.32)).concat([["cone", [0.66, 0.5], RED, [0, 2.85, 0]]]) }
            ]
        },
        {
            icon: "🪣", thing: "well", title: "Repair the Well",
            story: "The canyon well is broken. The travellers are thirsty!",
            ending: "Cool, clean water! Now everyone in the canyon can fill a bottle.",
            parts: [
                { icon: "🪨", name: "stones", shapes: [["ring", [0.85, 0.2], STONE, [0, 0.2, 0], [Q, 0, 0]], ["ring", [0.85, 0.2], 0xa8a29e, [0, 0.52, 0], [Q, 0, 0]], ["ring", [0.85, 0.2], STONE, [0, 0.84, 0], [Q, 0, 0]], ["cyl", [0.7, 0.7, 0.1], 0x38bdf8, [0, 0.55, 0]]] },
                { icon: "🛠️", name: "roof", shapes: [["cyl", [0.08, 0.08, 2.1], WOOD, [-0.95, 1.05, 0]], ["cyl", [0.08, 0.08, 2.1], WOOD, [0.95, 1.05, 0]], ["cone", [1.6, 0.7], RED, [0, 2.4, 0], [0, Math.PI / 4, 0], [1, 1, 0.75]]] },
                { icon: "🪣", name: "bucket", shapes: [["cyl", [0.09, 0.09, 1.9], PALE, [0, 1.85, 0], [0, 0, Q]], ["cyl", [0.03, 0.03, 0.5], ROPE, [0, 1.6, 0]], ["cyl", [0.27, 0.2, 0.42], 0x0ea5e9, [0, 1.2, 0]]] }
            ]
        },
        {
            icon: "🏡", thing: "treehouse", title: "Finish the Treehouse",
            story: "The bird watchers started a treehouse in the redwoods. Help them finish it!",
            ending: "The treehouse is finished. You can see every nest from up there!",
            base: [["cyl", [0.32, 0.45, 1.3], 0x7c2d12, [0, 0.65, 0]]],
            parts: [
                { icon: "🪚", name: "floor", shapes: [["box", [2.2, 0.16, 1.6], PALE, [0, 1.3, 0]], ["box", [0.08, 1.3, 0.08], WOOD, [-0.95, 0.65, 0.95]], ["box", [0.08, 1.3, 0.08], WOOD, [-0.55, 0.65, 0.95]]].concat(many(["box", [0.4, 0.07, 0.08], PALE], [[-0.75, 0.3, 0.95], [-0.75, 0.65, 0.95], [-0.75, 1, 0.95]])) },
                { icon: "🪟", name: "walls", shapes: [["box", [1.6, 1, 1.2], 0xb45309, [0, 1.88, -0.1]], ["box", [0.4, 0.4, 0.06], 0xbae6fd, [0.4, 1.95, 0.52]], ["box", [0.4, 0.7, 0.06], 0x451a03, [-0.35, 1.75, 0.52]]] },
                { icon: "🍃", name: "roof", shapes: [["cone", [1.55, 0.8], 0x15803d, [0, 2.75, -0.1], [0, Math.PI / 4, 0], [1, 1, 0.85]]] }
            ]
        },
        {
            icon: "🛶", thing: "canoe", title: "Rebuild the Canoe",
            story: "The rangers need a canoe to cross the icy water. Help them put one together.",
            ending: "The canoe floats! The rangers paddled across the bright blue water.",
            base: [["cyl", [0.1, 0.1, 1.2], WOOD, [-0.8, 0.2, 0], [Q, 0, 0]], ["cyl", [0.1, 0.1, 1.2], WOOD, [0.8, 0.2, 0], [Q, 0, 0]]],
            parts: [
                { icon: "🛶", name: "hull", shapes: [["bowl", [1], RED, [0, 1.05, 0], [0, 0, 0], [1.7, 0.75, 0.55]]] },
                { icon: "🪑", name: "seats", shapes: many(["box", [0.3, 0.08, 1], PALE], [[-0.7, 1.05, 0], [0.7, 1.05, 0]]) },
                { icon: "🏏", name: "paddles", shapes: [["cyl", [0.05, 0.05, 1.7], PALE, [0.05, 1.5, 0.1], [0, 0, -0.6]], ["box", [0.3, 0.6, 0.06], 0xfbbf24, [0.65, 2.35, 0.1], [0, 0, -0.6]], ["cyl", [0.05, 0.05, 1.7], PALE, [-0.05, 1.5, -0.1], [0, 0, 0.6]], ["box", [0.3, 0.6, 0.06], 0xfbbf24, [-0.65, 2.35, -0.1], [0, 0, 0.6]]] }
            ]
        },
        {
            icon: "🌾", thing: "windmill", title: "Mend the Windmill",
            story: "The prairie windmill has stopped. It pumps water for the farm.",
            ending: "Round and round it goes! The farm has water again.",
            parts: [
                { icon: "🧱", name: "tower", shapes: [["cyl", [0.42, 0.85, 1.9], WHITE, [0, 0.95, 0]], ["box", [0.4, 0.7, 0.1], WOOD, [0, 0.35, 0.8]], ["cone", [0.55, 0.5], RED, [0, 2.12, 0]]] },
                { icon: "⚙️", name: "gear", shapes: [["cyl", [0.26, 0.26, 0.4], 0x475569, [0, 1.75, 0.55], [Q, 0, 0]], ["ring", [0.27, 0.07], 0xfbbf24, [0, 1.75, 0.76]]] },
                { icon: "🌬️", name: "blades", shapes: spin("box", [0.28, 1, 0.06], PALE, [0, 1.75, 0.82], 0.72, 4) }
            ]
        },
        {
            icon: "🎡", thing: "water wheel", title: "Turn the Water Wheel",
            story: "The old water wheel fell apart. It makes power for the ranger cabin.",
            ending: "Splash! The wheel is turning and the cabin lights are on.",
            base: [["box", [3, 0.08, 1.5], 0x38bdf8, [0, 0.06, 0]]],
            parts: [
                { icon: "🪵", name: "frame", shapes: [["box", [0.16, 1.7, 0.16], WOOD, [-0.35, 0.8, -0.5], [0, 0, -0.35]], ["box", [0.16, 1.7, 0.16], WOOD, [0.35, 0.8, -0.5], [0, 0, 0.35]], ["cyl", [0.1, 0.1, 1.2], 0x475569, [0, 1.4, 0], [Q, 0, 0]]] },
                { icon: "⭕", name: "wheel", shapes: [["ring", [1.05, 0.1], WOOD, [0, 1.4, 0.2]]].concat(spin("box", [0.1, 1, 0.1], PALE, [0, 1.4, 0.2], 0.5, 8)) },
                { icon: "🪣", name: "buckets", shapes: spin("box", [0.42, 0.26, 0.5], 0x0ea5e9, [0, 1.4, 0.2], 1.18, 8) }
            ]
        },
        {
            icon: "🌡️", thing: "weather station", title: "Set Up the Weather Station",
            story: "The scientists cannot tell if a storm is coming. Help them set up their tools.",
            ending: "The weather station works! The scientists say sunny days are ahead.",
            base: [["cyl", [0.9, 1, 0.14], STONE, [0, 0.07, 0]]],
            parts: [
                { icon: "🌡️", name: "thermometer", shapes: [["cyl", [0.07, 0.07, 1.1], STEEL, [0, 0.6, 0]], ["box", [0.75, 0.7, 0.55], WHITE, [0, 1.4, 0]], ["cyl", [0.05, 0.05, 0.4], RED, [0, 1.42, 0.3]], ["ball", [0.09], RED, [0, 1.2, 0.3]]] },
                { icon: "🌬️", name: "wind vane", shapes: [["cyl", [0.04, 0.04, 0.9], STEEL, [0, 2.15, 0]], ["box", [1.1, 0.07, 0.07], 0xf59e0b, [0, 2.6, 0]], ["cone", [0.17, 0.35], 0xf59e0b, [0.65, 2.6, 0], [0, 0, -Q]], ["box", [0.3, 0.36, 0.05], 0xf59e0b, [-0.55, 2.6, 0]]] },
                { icon: "🌧️", name: "rain gauge", shapes: [["box", [0.14, 0.9, 0.14], WOOD, [0.95, 0.5, 0.3]], ["cyl", [0.2, 0.16, 0.7], 0x7dd3fc, [0.95, 1.2, 0.3]]] }
            ]
        },
        {
            icon: "🦋", thing: "butterfly garden", title: "Plant the Butterfly Garden",
            story: "The butterflies need flowers to feed on. Let's plant them a garden.",
            ending: "The garden is in bloom, and butterflies are everywhere!",
            parts: [
                { icon: "🪴", name: "garden bed", shapes: [["box", [2.4, 0.5, 1.2], WOOD, [0, 0.25, 0]], ["box", [2.2, 0.1, 1], 0x3f2a14, [0, 0.5, 0]]] },
                { icon: "🌷", name: "flowers", shapes: many(["cyl", [0.04, 0.04, 0.8], 0x16a34a], [[-0.85, 0.9, 0.1], [-0.3, 0.9, -0.2], [0.3, 0.9, 0.2], [0.85, 0.9, -0.1]]).concat([["ball", [0.23], 0xec4899, [-0.85, 1.35, 0.1]], ["ball", [0.23], 0xfacc15, [-0.3, 1.35, -0.2]], ["ball", [0.23], 0xa855f7, [0.3, 1.35, 0.2]], ["ball", [0.23], 0xfb923c, [0.85, 1.35, -0.1]]]) },
                { icon: "🦋", name: "butterfly house", shapes: [["cyl", [0.06, 0.06, 1.5], WOOD, [0, 1.25, -0.4]], ["box", [0.6, 0.8, 0.4], 0x38bdf8, [0, 2.2, -0.4]], ["cone", [0.58, 0.4], RED, [0, 2.8, -0.4], [0, Math.PI / 4, 0]], ["box", [0.07, 0.45, 0.05], 0x0f172a, [-0.13, 2.2, -0.18]], ["box", [0.07, 0.45, 0.05], 0x0f172a, [0.13, 2.2, -0.18]]] }
            ]
        },
        {
            icon: "🔭", thing: "telescope", title: "Build the Telescope",
            story: "The sky is very clear on the glacier. Build a telescope to see the stars!",
            ending: "The telescope is ready. You can see the rings of Saturn!",
            parts: [
                { icon: "📐", name: "stand", shapes: [["cyl", [0.06, 0.08, 1.6], WOOD, [-0.4, 0.75, 0.25], [-0.2, 0, -0.5]], ["cyl", [0.06, 0.08, 1.6], WOOD, [0.4, 0.75, 0.25], [-0.2, 0, 0.5]], ["cyl", [0.06, 0.08, 1.6], WOOD, [0, 0.75, -0.35], [0.45, 0, 0]], ["ball", [0.18], 0x475569, [0, 1.5, 0]]] },
                { icon: "🔭", name: "tube", shapes: [["cyl", [0.3, 0.22, 1.9], 0x4f46e5, [0.1, 1.9, 0], [0, 0, -0.95]], ["cyl", [0.32, 0.32, 0.14], 0xfbbf24, [0.42, 2.13, 0], [0, 0, -0.95]]] },
                { icon: "🔍", name: "lens", shapes: [["cyl", [0.36, 0.36, 0.18], 0x7dd3fc, [0.9, 2.47, 0], [0, 0, -0.95]], ["cyl", [0.12, 0.15, 0.35], 0x0f172a, [-0.75, 1.3, 0], [0, 0, -0.95]]] }
            ]
        }
    ];
})();
