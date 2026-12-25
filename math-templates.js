/* ============================================================================
   THE RIDDLE REALM QUEST 3D — FRESH-NUMBER MATH TEMPLATES
   File: math-templates.js
   Each template invents new numbers every time and works out its own answer,
   so math never runs out. "grades" lists the grades a template suits.
   make(r) receives r(min, max), a random whole-number picker, and returns
   [passage, question, answer, wrongAnswers, clue, fact].
   ============================================================================ */
(function initMathTemplates() {
    "use strict";

    function gcd(a, b) { return b ? gcd(b, a % b) : a; }
    function money(cents) { return "$" + (cents / 100).toFixed(2); }
    function clock(mins) {
        const h = Math.floor(mins / 60) % 12 || 12;
        return h + ":" + String(mins % 60).padStart(2, "0");
    }
    function frac(n, d) { const g = gcd(n, d); return (n / g) + "/" + (d / g); }

    window.MATH_TEMPLATES = [
        // ---- Grades 1–2 ----
        { id: "missing", grades: [1, 2], make: function (r) {
            const have = r(2, 9), need = have + r(2, 9);
            return ["Maya needs " + need + " sticks for the campfire. She has " + have + ".", "How many more sticks does she need?", need - have, [need + have, need - have + 1, need - have - 1], "Count up from " + have + " to " + need + ".", have + " + " + (need - have) + " = " + need + "."];
        } },
        { id: "pattern", grades: [1, 2], make: function (r) {
            const step = [1, 2, 5, 10][r(0, 3)], s = step * r(1, 4);
            return ["Trail signs show: " + [0, 1, 2, 3].map(function (i) { return s + i * step; }).join(", ") + ", …", "What number comes next?", s + 4 * step, [s + 4 * step + 1, s + 5 * step + 1, s + 3 * step], "How much bigger is each number than the one before?", "The pattern goes up by " + step + " each time."];
        } },
        { id: "tens", grades: [1, 2], make: function (r) {
            const t = r(2, 5), o = r(1, 9);
            return ["Acorns are packed in bags of ten. There are " + t + (t === 1 ? " bag" : " bags") + " and " + o + " extra.", "How many acorns are there?", t * 10 + o, [t + o, o * 10 + t, t * 10 + o + 10], "Count the bags by tens. Then add the extras.", t + (t === 1 ? " ten and " : " tens and ") + o + (o === 1 ? " one make " : " ones make ") + (t * 10 + o) + "."];
        } },
        { id: "three-add", grades: [1, 2], make: function (r) {
            const a = r(2, 6), b = r(2, 6), c = r(2, 6);
            return ["Jonah saw " + a + " frogs, " + b + " turtles, and " + c + " ducks.", "How many animals did he see?", a + b + c, [a + b, a + b + c + 1, a + b + c + 2], "Add the first two numbers. Then add the last one.", a + " + " + b + " + " + c + " = " + (a + b + c) + "."];
        } },
        // ---- Grades 3–4 ----
        { id: "share", grades: [3, 4], make: function (r) {
            const k = r(3, 9), e = r(3, 9);
            return [(k * e) + " blueberries are shared equally among " + k + " hikers.", "How many blueberries does each hiker get?", e, [e + 1, e - 1, k * e - k], "What number times " + k + " makes " + (k * e) + "?", (k * e) + " ÷ " + k + " = " + e + "."];
        } },
        { id: "elapsed", grades: [3, 4], make: function (r) {
            const start = r(7, 10) * 60 + 5 * r(0, 11), d = 5 * r(7, 21);
            return ["The hike starts at " + clock(start) + " and lasts " + d + " minutes.", "What time does the hike end?", clock(start + d), [clock(start + d + 10), clock(start + d - 5), clock(start + d + 60)], "There are 60 minutes in one hour. Jump to the next hour first.", d + " minutes after " + clock(start) + " is " + clock(start + d) + "."];
        } },
        { id: "change", grades: [3, 4], make: function (r) {
            const c = 5 * r(21, 180);
            return ["A trail map costs " + money(c) + ". Maya pays with a $10 bill.", "How much change should she get?", money(1000 - c), [money(1100 - c), money(1010 - c), money(c)], "Count up from " + money(c) + " to $10.00.", "$10.00 − " + money(c) + " = " + money(1000 - c) + "."];
        } },
        { id: "take-away", grades: [3, 4], make: function (r) {
            const a = r(420, 950), b = r(130, 390);
            return ["The trail is " + a + " m long. Jonah has walked " + b + " m.", "How many metres are left?", (a - b) + " m", [(a - b + 10) + " m", (a - b + 100) + " m", (a + b) + " m"], "Subtract the distance walked from the whole trail.", a + " − " + b + " = " + (a - b) + " m."];
        } },
        { id: "frac-set", grades: [4, 5], make: function (r) {
            const d = r(3, 8), n = r(2, d - 1), u = r(2, 9);
            return ["A guide has " + (d * u) + " granola bars. She gives out " + n + "/" + d + " of them.", "How many bars does she give out?", n * u, [u, d * u - n * u, n * u + 1, n * u + d], "Find 1/" + d + " of " + (d * u) + " first. Then multiply by " + n + ".", "1/" + d + " of " + (d * u) + " is " + u + ", so " + n + "/" + d + " is " + (n * u) + "."];
        } },
        // ---- Grades 5–6 ----
        { id: "dec-mul", grades: [5, 6], make: function (r) {
            const p = 25 * r(5, 25), q = r(3, 9);
            return ["Each bag of trail mix costs " + money(p) + ".", "What do " + q + " bags cost?", money(p * q), [money(p * q + 100), money(p * (q - 1)), money(p * q + 25)], "Multiply the dollars, then the cents, and add them.", q + " × " + money(p) + " = " + money(p * q) + "."];
        } },
        { id: "mean", grades: [5, 6, 7], make: function (r) {
            const m = r(8, 30), a = r(1, 5), b = r(1, 5);
            const v = [m - a, m + b, m + a - b, m];
            return ["Birds counted over four days: " + v.join(", ") + ".", "What is the mean (average) number of birds per day?", m, [m + 1, m * 4, m - 2], "Add all four numbers, then divide by 4.", "The total is " + (4 * m) + ", and " + (4 * m) + " ÷ 4 = " + m + "."];
        } },
        { id: "frac-add", grades: [5, 6], make: function (r) {
            const d = [3, 4, 5, 6][r(0, 3)], D = d * 2, n = 1, m = [1, 3][r(0, 1)];
            const num = 2 * n + m;
            return ["Jonah hiked " + n + "/" + d + " km before lunch and " + m + "/" + D + " km after lunch.", "How far did he hike in total, in kilometres?", frac(num, D), [frac(n + m, d + D), frac(num + 2, D), frac(num, D * 2)], "Change " + n + "/" + d + " into a fraction out of " + D + " first.", n + "/" + d + " = " + 2 * n + "/" + D + ", and " + 2 * n + "/" + D + " + " + m + "/" + D + " = " + num + "/" + D + "."];
        } },
        { id: "volume", grades: [5, 6, 7], make: function (r) {
            const l = r(3, 9), w = r(2, 6), h = r(2, 6);
            return ["A bear-proof food box is " + l + " dm long, " + w + " dm wide, and " + h + " dm high.", "What is its volume?", (l * w * h) + " dm³", [(l + w + h) + " dm³", (l * w) + " dm³", (l * w * h + l) + " dm³"], "Volume = length × width × height.", l + " × " + w + " × " + h + " = " + (l * w * h) + " dm³."];
        } },
        { id: "unit-rate", grades: [6, 7, 8], make: function (r) {
            const s = r(3, 6), t = r(2, 5), t2 = t + r(1, 4);
            return ["A hiker walks " + (s * t) + " km in " + t + " hours at a steady pace.", "How far will the hiker walk in " + t2 + " hours?", (s * t2) + " km", [(s * t + t2) + " km", (s * t2 + s) + " km", (s * t) + " km"], "Find how far the hiker walks in one hour.", "The pace is " + s + " km per hour, so " + t2 + " hours is " + (s * t2) + " km."];
        } },
        // ---- Grades 7–9 ----
        { id: "discount", grades: [7, 8], make: function (r) {
            const p = 20 * r(2, 9), d = [10, 15, 20, 25, 30][r(0, 4)], a = p * (100 - d) / 100;
            return ["Hiking boots cost $" + p + ". They are on sale for " + d + "% off.", "What is the sale price, before tax?", "$" + a, ["$" + (p * d / 100), "$" + (p - d), "$" + (a + 5)], "Find " + d + "% of $" + p + ", then take it off the price.", "$" + p + " − $" + (p * d / 100) + " = $" + a + "."];
        } },
        { id: "pythag", grades: [8, 9], make: function (r) {
            const t = [[3, 4, 5], [5, 12, 13], [8, 15, 17]][r(0, 2)], k = r(1, 4);
            const a = t[0] * k, b = t[1] * k, c = t[2] * k;
            return ["A hiker walks " + a + " km east, then " + b + " km north.", "What is the straight-line distance back to camp?", c + " km", [(a + b) + " km", (c + k) + " km", (b - a) + " km"], "The path makes a right triangle: a² + b² = c².", a + "² + " + b + "² = " + (c * c) + ", and √" + (c * c) + " = " + c + "."];
        } },
        { id: "prob", grades: [7, 8], make: function (r) {
            const a = r(2, 6), b = r(3, 8), t = a + b;
            return ["A bag holds " + a + " red stones and " + b + " grey stones. One is picked without looking.", "What is the probability of picking a red stone?", frac(a, t), [frac(b, t), "1/" + (t + 1), a + "/" + (t + 2), "1/" + a], "Favourable outcomes ÷ total number of stones.", a + " of the " + t + " stones are red, so the probability is " + frac(a, t) + "."];
        } },
        { id: "slope", grades: [9, 10], make: function (r) {
            const m = r(2, 6), x = r(0, 4), y = r(1, 9), dx = r(2, 5);
            return ["A trail profile passes through (" + x + ", " + y + ") and (" + (x + dx) + ", " + (y + m * dx) + ").", "What is the slope of the line?", m, [m * dx, m + 1, -m], "Slope = change in y ÷ change in x.", (m * dx) + " ÷ " + dx + " = " + m + "."];
        } },
        { id: "exponent", grades: [9, 10], make: function (r) {
            const a = r(3, 9), b = r(2, 6);
            return ["A biologist simplifies a growth calculation: x^" + a + " × x^" + b + ".", "Which expression is equal to it?", "x^" + (a + b), ["x^" + (a * b), "2x^" + (a + b), "x^" + (a + b + 1), "x^" + (a + b + 2)], "When you multiply powers with the same base, look at the exponents.", "Add the exponents: " + a + " + " + b + " = " + (a + b) + "."];
        } },
        // ---- Grades 10–12 ----
        { id: "factor", grades: [10, 11], make: function (r) {
            const p = r(1, 6), q = p + r(1, 5);
            return ["A lookout platform has an area of x² + " + (p + q) + "x + " + (p * q) + ".", "Which is the factored form?", "(x + " + p + ")(x + " + q + ")", ["(x − " + p + ")(x − " + q + ")", "(x + " + (p + 1) + ")(x + " + (q + 1) + ")", "(x + " + p + ")(x − " + q + ")"], "Find two numbers that multiply to " + (p * q) + " and add to " + (p + q) + ".", p + " × " + q + " = " + (p * q) + " and " + p + " + " + q + " = " + (p + q) + "."];
        } },
        { id: "arith-seq", grades: [11], make: function (r) {
            const a = r(2, 12), d = r(3, 9), n = r(10, 25);
            return ["Rows of seedlings follow an arithmetic sequence: " + [0, 1, 2].map(function (i) { return a + i * d; }).join(", ") + ", …", "How many seedlings are in row " + n + "?", a + (n - 1) * d, [a + n * d, n * d, a + (n - 2) * d], "Use t(n) = a + (n − 1)d.", a + " + " + (n - 1) + " × " + d + " = " + (a + (n - 1) * d) + "."];
        } },
        { id: "growth", grades: [11, 12], make: function (r) {
            const p = 50 * r(2, 9), n = r(2, 5), h = r(2, 6);
            return ["An algae sample of " + p + " cells doubles every " + h + " hours.", "How many cells are there after " + (n * h) + " hours?", p * Math.pow(2, n), [p * 2 * n, p * Math.pow(2, n + 1), p * Math.pow(2, n) + p], "How many times does the sample double in " + (n * h) + " hours?", p + " × 2^" + n + " = " + (p * Math.pow(2, n)) + "."];
        } },
        { id: "log", grades: [12], make: function (r) {
            const b = r(2, 5), e = r(2, 4);
            return ["A sound-level model uses the logarithm, base " + b + ", of " + Math.pow(b, e) + ".", "What is its value?", e, [Math.pow(b, e) / b === e ? e + 3 : Math.pow(b, e) / b, e + 1, e - 1, b * e], "Ask: " + b + " to what power gives " + Math.pow(b, e) + "?", b + "^" + e + " = " + Math.pow(b, e) + ", so the logarithm is " + e + "."];
        } },
        { id: "derivative", grades: [12], make: function (r) {
            const a = r(2, 6), b = r(1, 9), x = r(1, 5);
            return ["A drone's height is modelled by h(x) = " + a + "x² + " + b + "x.", "What is h′(" + x + "), its rate of change at x = " + x + "?", 2 * a * x + b, [a * x * x + b * x, 2 * a * x, a * x + b], "Differentiate each term, then substitute x = " + x + ".", "h′(x) = " + (2 * a) + "x + " + b + ", so h′(" + x + ") = " + (2 * a * x + b) + "."];
        } },
        { id: "vector", grades: [12], make: function (r) {
            const a = r(1, 6), b = r(1, 6), c = r(1, 6), d = r(1, 6);
            return ["Two river-current vectors are u = (" + a + ", " + b + ") and v = (" + c + ", " + d + ").", "What is the dot product u · v?", a * c + b * d, [a * d + b * c === a * c + b * d ? a * c + b * d + 2 : a * d + b * c, a + b + c + d === a * c + b * d ? a * c + b * d + 5 : a + b + c + d, a * c + b * d + 1], "Multiply matching parts, then add.", a + "×" + c + " + " + b + "×" + d + " = " + (a * c + b * d) + "."];
        } }
    ];
})();
