/* ============================================================================
   THE RIDDLE REALM QUEST 3D — BIRDS, BEAVER AND BUTTERFLIES
   File: wildlife.js
   Builds the soaring hawks, the eagle on its nest, the beaver and the
   butterflies. The deer, stag and fox are ready-made models (nature-kit.js).
   A bird is a smooth body with rows of separate feathers laid over it, the way
   roof shingles overlap. The beaver is made the same way with tufts of fur.
   world3d.js and landmarks.js decide where they go.
   ============================================================================ */
(function () {
    "use strict";
    const kit = window.NatureKit;
    if (!kit) return;
    const V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
    const col = function (hex) { return new THREE.Color(hex); };
    const TAU = Math.PI * 2;
    let seed = 9;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function mix(a, b, t) { return a.clone().lerp(b, Math.max(0, Math.min(1, t))); }

    /* ---------- surfaces, made once and shared ---------- */
    let feathered = null;
    function featherSurface() {
        if (feathered) return feathered;
        // Fine slanted lines either side of a pale centre line, like a real feather
        const c = document.createElement("canvas"); c.width = 64; c.height = 128;
        const x = c.getContext("2d");
        x.fillStyle = "#e9e9e9"; x.fillRect(0, 0, 64, 128);
        for (let i = -40; i < 130; i += 3) [-1, 1].forEach(function (s) {
            x.strokeStyle = i % 2 ? "rgba(70,70,70,0.2)" : "rgba(255,255,255,0.45)"; x.lineWidth = 1.2;
            x.beginPath(); x.moveTo(32, i + 34); x.lineTo(32 + s * 32, i); x.stroke();
        });
        x.fillStyle = "rgba(255,255,255,0.75)"; x.fillRect(31, 0, 2, 128);
        const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
        feathered = kit.keep(new THREE.MeshStandardMaterial({ map: kit.keep(t), vertexColors: true, side: THREE.DoubleSide, roughness: 0.82, envMapIntensity: 0.5 }));
        return feathered;
    }
    let smoothMat = null;
    function smooth() { return smoothMat || (smoothMat = kit.keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.6 }))); }

    /* ---------- gathers many small pieces into one shape ---------- */
    function Pieces() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
    Pieces.prototype.point = function (p, n, u, v, c) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c.r, c.g, c.b); return this.p.length / 3 - 1; };
    Pieces.prototype.shape = function () {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
        return kit.keep(g);
    };
    /* One feather. dir is where its tip points, up is the side that shows.
       paint(t) gives the colour from root (0) to tip (1). under is for feathers
   on the lower side of a wing, so their edges do not poke through the top. */
    Pieces.prototype.feather = function (root, dir, up, len, wide, paint, bend, under) {
        dir = dir.clone().normalize();
        const side = dir.clone().cross(up).normalize(), top = side.clone().cross(dir).normalize(), rows = len > 0.16 ? 6 : 3;
        for (let r = 0; r <= rows; r++) {
            const t = 1 - Math.pow(1 - r / rows, 1.45), w = wide / 2 * (t < 0.7 ? 0.55 + 0.45 * Math.min(1, t * 2.2) : Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.7) / 0.335, 2)))) + 0.0004;
            const mid = root.clone().addScaledVector(dir, len * t).addScaledVector(top, -(bend || 0) * len * t * t), c = paint(t);
            [-1, 0, 1].forEach(function (s) {
                this.point(mid.clone().addScaledVector(side, s * w).addScaledVector(top, s ? (under ? w * 0.22 : -w * 0.22) : 0), top.clone().addScaledVector(side, s * 0.35).normalize(), (s + 1) / 2, t, c);
            }, this);
            if (r) { const a = this.p.length / 3 - 6; [0, 1].forEach(function (k) { this.i.push(a + k, a + k + 1, a + k + 3, a + k + 1, a + k + 4, a + k + 3); }, this); }
        }
    };
    /* A rounded body along a line of stations [x, y, z, half width, half height].
       paint(t, a): t runs from first to last station; a = 1 on the back, -1 on the belly. */
    Pieces.prototype.body = function (stations, paint, acrossDir, turns) {
        const across = acrossDir || V(1, 0, 0), curve = new THREE.CatmullRomCurve3(stations.map(function (s) { return V(s[0], s[1], s[2]); })), last = stations.length - 1, sides = turns || 18, rows = last * 4, self = this;
        const size = function (t, k) { const f = Math.min(last - 0.0001, t * last), i = Math.floor(f), q = f - i, at = function (n) { return stations[Math.max(0, Math.min(last, n))][k]; }, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); return Math.max(0.001, 0.5 * (2 * b + (c - a) * q + (2 * a - 5 * b + 4 * c - d) * q * q + (3 * b - a - 3 * c + d) * q * q * q)); };
        const frame = function (t) { const T = curve.getTangent(t), X = across.clone().addScaledVector(T, -across.dot(T)).normalize(); return { o: curve.getPoint(t), T: T, X: X, U: T.clone().cross(X), rx: size(t, 3), ry: size(t, 4) }; };
        const spot = function (t, ang) { const f = frame(t), c = Math.cos(ang), s = Math.sin(ang); return { p: f.o.clone().addScaledVector(f.X, c * f.rx).addScaledVector(f.U, s * f.ry), n: f.X.clone().multiplyScalar(c / f.rx).addScaledVector(f.U, s / f.ry).normalize(), T: f.T }; };
        const first = this.p.length / 3;
        for (let r = 0; r <= rows; r++) for (let k = 0; k <= sides; k++) { const a = k / sides * TAU, q = spot(r / rows, a); self.point(q.p, q.n, k / sides * 4, r / rows * 3, paint(r / rows, Math.sin(a), Math.cos(a))); }
        for (let r = 0; r < rows; r++) for (let k = 0; k < sides; k++) { const a = first + r * (sides + 1) + k, b = a + sides + 1; self.i.push(a, a + 1, b, a + 1, b + 1, b); }
        return spot;
    };
    // Covers part of a body with overlapping feathers that point back to its first station
    Pieces.prototype.cover = function (spot, from, to, rows, each, len, wide, paint, arc) {
        const a0 = arc ? arc[0] : 0, a1 = arc ? arc[1] : TAU;
        for (let r = 0; r < rows; r++) for (let k = 0; k < each; k++) {
            const t = from + (to - from) * r / Math.max(1, rows - 1), a = a0 + (a1 - a0) * (k + (r % 2) / 2 + rnd() * 0.16) / each, q = spot(t, a), size = typeof len === "function" ? len(t) : len, tone = 0.86 + rnd() * 0.28;
            // Follow the curve of the body, so feathers lie on it and never sink in
            const next = spot(Math.max(0, t - 0.09), a).p.sub(q.p).normalize();
            this.feather(q.p.clone().addScaledVector(q.n, -0.002), next.addScaledVector(q.n, 0.11), q.n, size, typeof wide === "function" ? wide(t) : wide, function (f) { return paint(t, Math.sin(a), f).multiplyScalar(tone); }, 0.05);
        }
    };
    function mesh(pieces, mat) { return { shape: pieces.shape(), mat: mat }; }
    function show(parent, part, shadow) { const m = new THREE.Mesh(part.shape, part.mat); m.castShadow = Boolean(shadow); m.receiveShadow = Boolean(shadow); parent.add(m); return m; }
    function ball(p, at, r, hex) { const c = col(hex), g = new THREE.SphereGeometry(r, 14, 10), a = g.attributes, first = p.p.length / 3; for (let i = 0; i < a.position.count; i++) p.point(V(a.position.getX(i) + at.x, a.position.getY(i) + at.y, a.position.getZ(i) + at.z), V(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)), 0, 0, c); for (let i = 0; i < g.index.count; i++) p.i.push(first + g.index.getX(i)); }

    /* ---------- the red-tailed hawk ---------- */
    let hawk = null;
    function hawkParts() {
        if (hawk) return hawk;
        seed = 21;
        const brown = col(0x5b3d25), dark = col(0x2f2016), light = col(0x8d6a48), cream = col(0xefe2ca), rust = col(0xb4562b), pale = col(0xe6d6bb), belt = col(0x6b4527);
        const B = new Pieces(), back = function (t, up) { const under = mix(cream, belt, t > 0.3 && t < 0.52 ? 0.55 * rnd() : 0); return mix(under, t > 0.72 ? mix(brown, light, 0.25) : brown, (up + 0.25) * 2.2); };
        const spot = B.body([[0, 0, -0.4, 0.02, 0.016], [0, 0, -0.27, 0.07, 0.05], [0, -0.012, -0.08, 0.115, 0.098], [0, -0.005, 0.1, 0.12, 0.105], [0, 0.018, 0.25, 0.082, 0.076], [0, 0.036, 0.35, 0.07, 0.066], [0, 0.034, 0.42, 0.045, 0.045], [0, 0.028, 0.45, 0.016, 0.018]], back);
        B.cover(spot, 0.84, 0.1, 13, 15, function (t) { return t > 0.7 ? 0.055 : 0.095; }, function (t) { return t > 0.7 ? 0.03 : 0.052; }, function (t, up, f) { return mix(back(t, up), up > 0.1 ? light : cream, f > 0.8 ? 0.45 : 0); });
        // Tail: brick red above with one dark band, pale below
        for (let k = 0; k < 12; k++) {
            const a = (k - 5.5) / 5.5 * 0.5, dir = V(Math.sin(a), -0.02, -Math.cos(a)), lift = -Math.abs(k - 5.5) * 0.0016;
            B.feather(V(Math.sin(a) * 0.03, 0.004 + lift, -0.3), dir, V(0, 1, 0), 0.36, 0.075, function (t) { return t > 0.94 ? pale.clone() : t > 0.82 ? dark.clone() : mix(rust, col(0xc9703c), t * 0.5); });
            B.feather(V(Math.sin(a) * 0.03, -0.004 + lift, -0.3), dir, V(0, -1, 0), 0.355, 0.075, function (t) { return t > 0.84 && t < 0.93 ? col(0x9a7350) : mix(pale, col(0xe3b894), t); }, 0, true);
        }
        const H = new Pieces();
        beak(H, V(0, 0.03, 0.435), 0.024, 0.075, 0x39414a, 0xe2b53a);
        [-1, 1].forEach(function (s) { ball(H, V(s * 0.052, 0.052, 0.392), 0.0125, 0xd9972c); ball(H, V(s * 0.0588, 0.0535, 0.3965), 0.0082, 0x0c0806); H.body([[s * 0.04, 0.067, 0.355, 0.006, 0.004], [s * 0.057, 0.068, 0.39, 0.011, 0.005], [s * 0.044, 0.06, 0.422, 0.004, 0.003]], function () { return dark.clone(); }, null, 8);
            H.body([[s * 0.045, -0.07, -0.12, 0.018, 0.016], [s * 0.045, -0.075, -0.24, 0.016, 0.014], [s * 0.045, -0.06, -0.3, 0.006, 0.006]], function (t) { return t > 0.7 ? dark.clone() : col(0xe2b53a); }, null, 8); });

        const wing = function (s) {
            const inner = new Pieces(), hand = new Pieces(), up = V(0, 1, 0), down = V(0, -1, 0);
            const flight = function (t) { const bar = Math.sin(t * 34) > 0.55 ? 0.35 : 0; return mix(mix(brown, dark, bar), dark, (t - 0.78) * 5); };
            const under = function (t) { const bar = Math.sin(t * 34) > 0.6 ? 0.22 : 0; return mix(mix(pale, belt, bar), dark, (t - 0.86) * 8); };
            const covert = function (tone) { return function (t) { return mix(mix(brown, light, tone), light, t > 0.8 ? 0.55 : 0); }; }, lining = function (t) { return mix(cream, belt, rnd() * 0.3 + (t > 0.8 ? 0.12 : 0)); };
            const arm = function (P, a, b, r0, r1) { P.body([[a.x, a.y, a.z, r0, r0 * 0.75], [(a.x + b.x) / 2, (a.y + b.y) / 2 + 0.006, (a.z + b.z) / 2 + 0.008, (r0 + r1) / 2, (r0 + r1) * 0.38], [b.x, b.y, b.z, r1, r1 * 0.75]], function (t, u) { return mix(mix(cream, dark, 0.5), brown, (-s * u + 0.3) * 2); }, V(0, 0, 1), 10); };
            // Inner wing: the arm and its shorter feathers
            const lean = function (f) { return V(s * (0.02 + f * 0.16), 0, -1); };
            arm(inner, V(-s * 0.05, 0, 0), V(s * 0.52, 0.012, 0.1), 0.036, 0.026);
            for (let k = 0; k < 11; k++) { const f = k / 10, at = V(s * (0.0 + f * 0.5), 0, -0.01 + f * 0.09), len = 0.34 - 0.03 * Math.cos(f * 6);
                inner.feather(at.clone().add(V(0, 0.002 - f * 0.002, 0)), lean(f), up, len, 0.085, flight, 0.05); inner.feather(at.clone().add(V(0, -0.006, 0)), lean(f), down, len - 0.004, 0.085, under, -0.05, true); }
            [[0.2, 0.062, 0.012, 11, 0.1], [0.14, 0.055, 0.021, 12, 0.3], [0.085, 0.046, 0.03, 13, 0.5]].forEach(function (r) { for (let k = 0; k < r[3]; k++) { const f = k / (r[3] - 1), at = V(s * (0.0 + f * 0.51), r[2], 0.008 + f * 0.09); inner.feather(at, lean(f), up, r[0], r[1], covert(r[4] * (0.6 + rnd() * 0.6)), 0.12); inner.feather(at.clone().setY(-r[2]), lean(f), down, r[0] * 0.92, r[1], lining, -0.12, true); } });
            // Outer wing: ten long feathers that spread like fingers
            const fan = function (f) { const a = 0.2 + Math.pow(f, 0.85) * 1.28; return V(s * Math.sin(a), 0.05 * f, -Math.cos(a)); }, root = function (f) { return V(s * f * 0.23, 0, f * 0.035); };
            arm(hand, V(-s * 0.01, 0, 0), V(s * 0.25, 0.004, 0.03), 0.026, 0.012);
            for (let k = 0; k < 10; k++) { const f = k / 9, len = 0.37 + 0.24 * Math.sin(Math.min(1, f * 1.18) * Math.PI * 0.62) - (k === 9 ? 0.09 : 0);
                hand.feather(root(f).add(V(0, 0.002 + k * 0.0006, 0)), fan(f), up, len, 0.066, flight, -0.09 * f); hand.feather(root(f).add(V(0, -0.005 + k * 0.0006, 0)), fan(f), down, len - 0.004, 0.066, under, 0.09 * f, true); }
            [[0.22, 0.05, 0.01, 9, 0.1], [0.14, 0.042, 0.017, 9, 0.3], [0.08, 0.036, 0.024, 9, 0.5]].forEach(function (r) { for (let k = 0; k < r[3]; k++) { const f = k / (r[3] - 1), at = root(f); hand.feather(at.clone().setY(r[2]), fan(f), up, r[0], r[1], covert(r[4] * (0.6 + rnd() * 0.6)), 0.1); hand.feather(at.clone().setY(-r[2]), fan(f), down, r[0] * 0.9, r[1], function (t) { return mix(lining(t), dark, r[0] > 0.2 ? 0.45 : 0); }, -0.1, true); } });
            return { inner: mesh(inner, featherSurface()), hand: mesh(hand, featherSurface()) };
        };
        return (hawk = { body: mesh(B, featherSurface()), hard: mesh(H, smooth()), right: wing(1), left: wing(-1) });
    }
    // A hooked beak: pale at the root, dark or yellow at the tip
    function beak(P, at, thick, len, tip, root) {
        P.body([[0, at.y, at.z - len * 0.2, thick, thick * 0.95], [0, at.y - 0.001, at.z + len * 0.2, thick * 0.82, thick * 0.92], [0, at.y - thick * 0.25, at.z + len * 0.62, thick * 0.5, thick * 0.66], [0, at.y - thick * 0.95, at.z + len * 0.9, thick * 0.26, thick * 0.32], [0, at.y - thick * 1.85, at.z + len * 0.92, thick * 0.05, thick * 0.05]], function (t) { return mix(col(root), col(tip), (t - 0.18) * 5); }, null, 14);
        P.body([[0, at.y - thick * 0.62, at.z - len * 0.1, thick * 0.6, thick * 0.3], [0, at.y - thick * 0.78, at.z + len * 0.35, thick * 0.42, thick * 0.24], [0, at.y - thick * 0.85, at.z + len * 0.6, thick * 0.08, thick * 0.06]], function (t) { return mix(col(root), col(tip), t * 1.6); }, null, 10);
    }
    kit.hawk = function () {
        const parts = hawkParts(), g = new THREE.Group(), wings = [];
        show(g, parts.body); show(g, parts.hard);
        [["left", -1], ["right", 1]].forEach(function (w) {
            const shoulder = new THREE.Group(), wrist = new THREE.Group();
            show(shoulder, parts[w[0]].inner); show(wrist, parts[w[0]].hand);
            shoulder.position.set(w[1] * 0.085, 0.045, 0.1); wrist.position.set(w[1] * 0.52, 0.012, 0.1);
            shoulder.add(wrist); g.add(shoulder); wings.push({ side: w[1], shoulder: shoulder, wrist: wrist });
        });
        g.userData.wings = wings;
        return g;
    };
    /* Long glides on raised wings with a few beats now and then, leaning into the turn */
    kit.flyHawk = function (g, now) {
        const u = g.userData, t = now * 0.36 + u.phase, cycle = (now * 0.11 + u.phase) % 1, beats = cycle > 0.8 ? Math.sin((cycle - 0.8) / 0.2 * Math.PI) : 0, beat = Math.sin(now * 8.5) * beats, late = Math.sin(now * 8.5 - 0.9) * beats, sway = Math.sin(now * 0.9 + u.phase * 3) * 0.03;
        g.position.set(Math.cos(t) * 9.5, u.baseY + Math.sin(t * 2) * 0.5 + beat * 0.03, u.baseZ + Math.sin(t) * 6.5);
        g.rotation.order = "YXZ";
        g.rotation.set(Math.cos(t * 2) * -0.06, Math.atan2(-9.5 * Math.sin(t), 6.5 * Math.cos(t)), 0.34 + sway);
        u.wings.forEach(function (w) { w.shoulder.rotation.z = w.side * (0.17 + beat * 0.5 + sway); w.wrist.rotation.z = w.side * (-0.07 + late * 0.42); w.wrist.rotation.y = w.side * Math.max(0, late) * 0.25; });
    };

    /* ---------- the bald eagle ---------- */
    let eagle = null;
    function eagleParts() {
        if (eagle) return eagle;
        seed = 33;
        const brown = col(0x3d291b), edge = col(0x7a5a3c), dark = col(0x22170f), white = col(0xf6f3ec), shade = col(0xd6d0c4), gold = col(0xe8ab26);
        const B = new Pieces(), H = new Pieces(), F = new Pieces(), K = new Pieces();
        const coat = function (t, up, f) { return t > 0.8 ? mix(white, shade, f > 0.75 ? 0.4 : 0) : mix(brown, edge, f > 0.78 ? 0.75 : rnd() * 0.12); };
        const spot = B.body([[0, 0.09, -0.17, 0.03, 0.03], [0, 0.14, -0.105, 0.085, 0.07], [0, 0.215, -0.05, 0.12, 0.108], [0, 0.305, -0.005, 0.127, 0.118], [0, 0.39, 0.012, 0.102, 0.098], [0, 0.455, 0.015, 0.07, 0.072], [0, 0.5, 0.018, 0.05, 0.055]], function (t) { return t > 0.76 ? shade.clone() : brown.clone(); });
        B.cover(spot, 0.95, 0.12, 15, 17, function (t) { return t > 0.8 ? 0.075 : 0.092; }, function (t) { return t > 0.8 ? 0.034 : 0.052; }, coat);
        [-1, 1].forEach(function (s) {
            // Folded wing: short feathers at the shoulder, long ones crossing over the tail
            const w = B.body([[s * 0.06, 0.075, -0.245, 0.01, 0.018], [s * 0.095, 0.16, -0.17, 0.02, 0.05], [s * 0.125, 0.27, -0.075, 0.03, 0.085], [s * 0.122, 0.365, -0.012, 0.03, 0.075], [s * 0.095, 0.42, 0.02, 0.014, 0.03]], function () { return dark.clone(); }, V(s, 0, 0.15), 14);
            const out = s > 0 ? [-1.35, 1.35] : [-1.35, 1.35];
            B.cover(w, 0.9, 0.62, 5, 7, 0.085, 0.05, coat0, out); B.cover(w, 0.58, 0.36, 4, 7, 0.16, 0.055, coat0, out); B.cover(w, 0.34, 0.2, 3, 6, 0.24, 0.055, function (t, up, f) { return mix(dark, edge, f > 0.93 ? 0.4 : 0); }, out);
            // Feathered legs, yellow feet, black claws
            const leg = B.body([[s * 0.056, 0.05, 0.035, 0.024, 0.024], [s * 0.058, 0.1, 0.025, 0.04, 0.042], [s * 0.058, 0.19, 0.0, 0.05, 0.055]], function () { return brown.clone(); }, null, 12);
            B.cover(leg, 0.9, 0.1, 5, 9, 0.06, 0.034, coat0);
            F.body([[s * 0.056, 0.012, 0.045, 0.016, 0.016], [s * 0.056, 0.07, 0.032, 0.015, 0.015]], function () { return gold.clone(); }, null, 10);
            [-0.5, 0, 0.5, Math.PI].forEach(function (a) {
                const d = V(Math.sin(a), 0, Math.cos(a)), o = V(s * 0.056, 0.012, 0.045), q = function (r, y) { return [o.x + d.x * r, y, o.z + d.z * r]; }, n = a > 1 ? 0.7 : 1, across = V(d.z, 0, -d.x);
                F.body([q(0, 0.014).concat([0.012, 0.011]), q(0.035 * n, 0.017).concat([0.011, 0.01]), q(0.07 * n, 0.01).concat([0.009, 0.008])], function () { return gold.clone(); }, across, 9);
                F.body([q(0.066 * n, 0.012).concat([0.007, 0.007]), q(0.09 * n, 0.014).concat([0.005, 0.005]), q(0.104 * n, -0.006).concat([0.0008, 0.0008])], function () { return dark.clone(); }, across, 8);
            });
        });
        function coat0(t, up, f) { return mix(brown, edge, f > 0.8 ? 0.8 : rnd() * 0.12); }
        for (let k = 0; k < 9; k++) { const a = (k - 4) / 4 * 0.34; B.feather(V(Math.sin(a) * 0.05, 0.115 - Math.abs(k - 4) * 0.002, -0.14), V(Math.sin(a), -0.42, -Math.cos(a) * 0.9), V(0, 0.9, -0.42), 0.27, 0.062, function (t) { return mix(white, shade, t > 0.8 ? 0.5 : 0); }, 0.04); }
        // Head, around a neck joint at (0, 0.47, 0.02) so it can turn
        const head = H.body([[0, 0.0, -0.045, 0.03, 0.03], [0, 0.03, -0.04, 0.054, 0.05], [0, 0.052, 0.0, 0.06, 0.057], [0, 0.052, 0.042, 0.052, 0.049], [0, 0.043, 0.075, 0.032, 0.033], [0, 0.038, 0.09, 0.014, 0.016]], function () { return white.clone(); });
        H.cover(head, 0.86, 0.05, 9, 15, function (t) { return 0.075 - t * 0.04; }, function (t) { return 0.036 - t * 0.015; }, function (t, up, f) { return mix(white, shade, f > 0.75 ? 0.35 : 0); });
        beak(K, V(0, 0.041, 0.084), 0.0265, 0.085, 0xeba724, 0xf0b93c);
        [-1, 1].forEach(function (s) {
            ball(K, V(s * 0.041, 0.061, 0.055), 0.0125, 0xf0d264); ball(K, V(s * 0.0478, 0.0618, 0.0595), 0.0078, 0x0b0705);
            // The bony brow that makes an eagle look stern
            K.body([[s * 0.036, 0.082, 0.025, 0.007, 0.005], [s * 0.052, 0.079, 0.052, 0.012, 0.006], [s * 0.035, 0.066, 0.083, 0.005, 0.004]], function () { return shade.clone(); }, null, 8);
        });
        return (eagle = { body: mesh(B, featherSurface()), feet: mesh(F, smooth()), head: mesh(H, featherSurface()), face: mesh(K, smooth()) });
    }
    kit.eagle = function () {
        const parts = eagleParts(), g = new THREE.Group(), neck = new THREE.Group();
        show(g, parts.body, true); show(g, parts.feet, true); show(neck, parts.head, true); show(neck, parts.face, true);
        neck.position.set(0, 0.47, 0.02); g.add(neck);
        g.userData.live = true;
        // Birds hold still, then turn the head quickly to look somewhere new
        kit.movers.push(function (now) {
            const beat = now * 0.45, i = Math.floor(beat), look = function (n) { return Math.sin(n * 12.9898) * 0.95; }, k = Math.min(1, (beat - i) * 7), e = k * k * (3 - 2 * k);
            neck.rotation.y = look(i) + (look(i + 1) - look(i)) * e;
            neck.rotation.z = Math.sin(i * 7.7) * 0.12;
            g.scale.y = g.scale.x * (1 + Math.sin(now * 1.7) * 0.006);
        });
        return g;
    };

    /* ---------- the beaver ---------- */
    let beaver = null;
    function furSurface() {
        // Separate hairs of different lengths, see-through between the tips
        const c = document.createElement("canvas"); c.width = 128; c.height = 128;
        const x = c.getContext("2d");
        for (let i = 0; i < 230; i++) {
            const at = rnd() * 128, tall = 60 + rnd() * 66, lean = (rnd() - 0.5) * 16, w = 2.2 + rnd() * 2.6, g = Math.round(165 + rnd() * 90);
            x.fillStyle = "rgb(" + g + "," + g + "," + g + ")";
            x.beginPath(); x.moveTo(at - w, 128); x.quadraticCurveTo(at - w * 0.6 + lean * 0.3, 128 - tall * 0.6, at + lean, 128 - tall); x.quadraticCurveTo(at + w * 0.6 + lean * 0.3, 128 - tall * 0.6, at + w, 128); x.fill();
        }
        const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
        return kit.keep(new THREE.MeshStandardMaterial({ map: kit.keep(t), vertexColors: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.78, envMapIntensity: 0.45 }));
    }
    function scaleSurface() {
        const c = document.createElement("canvas"); c.width = c.height = 128;
        const x = c.getContext("2d"); x.fillStyle = "#8d8d8d"; x.fillRect(0, 0, 128, 128);
        for (let r = 0; r < 9; r++) for (let k = -1; k < 9; k++) { const px = k * 16 + (r % 2) * 8 + 8, py = r * 16; x.fillStyle = "#dcdcdc"; x.beginPath(); x.ellipse(px, py, 7, 9, 0, 0, TAU); x.fill(); x.strokeStyle = "#4c4c4c"; x.lineWidth = 1.6; x.stroke(); }
        const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 2);
        return kit.keep(new THREE.MeshStandardMaterial({ map: kit.keep(t), vertexColors: true, roughness: 0.55, envMapIntensity: 0.6 }));
    }
    function beaverParts() {
        if (beaver) return beaver;
        seed = 47;
        const brown = col(0x6b4326), dark = col(0x3a2415), warm = col(0x9a6a3e), pale = col(0xb98d5f), skin = col(0x231a16), bark = col(0x6d543c), fresh = col(0xe3c48d);
        const coat = function (t, up, f) { return mix(mix(mix(warm, brown, (up + 0.9) * 0.9), dark, up > 0.6 ? 0.25 : 0), up > 0.2 ? warm : pale, f > 0.7 ? 0.4 : 0); };
        const under = function (t, up) { return mix(coat(t, up, 0), dark, 0.25); };
        const B = new Pieces(), F = new Pieces(), H = new Pieces(), HF = new Pieces(), S = new Pieces(), T = new Pieces(), K = new Pieces();
        const trunk = B.body([[0, 0.17, -0.44, 0.1, 0.09], [0, 0.27, -0.31, 0.29, 0.24], [0, 0.35, -0.08, 0.36, 0.33], [0, 0.5, 0.09, 0.31, 0.29], [0, 0.66, 0.17, 0.225, 0.22], [0, 0.78, 0.2, 0.17, 0.17]], under, null, 24);
        F.cover(trunk, 0.98, 0.05, 24, 25, 0.15, 0.12, coat);
        [-1, 1].forEach(function (s) {
            const thigh = B.body([[s * 0.3, 0.08, -0.26, 0.07, 0.06], [s * 0.31, 0.19, -0.12, 0.14, 0.15], [s * 0.3, 0.19, 0.06, 0.13, 0.13], [s * 0.27, 0.09, 0.17, 0.07, 0.06]], under, null, 16);
            F.cover(thigh, 0.95, 0.1, 9, 13, 0.12, 0.1, coat);
            const arm = B.body([[s * 0.21, 0.57, 0.2, 0.09, 0.1], [s * 0.27, 0.45, 0.31, 0.075, 0.08], [s * 0.2, 0.5, 0.45, 0.05, 0.05], [s * 0.135, 0.585, 0.505, 0.034, 0.034]], under, null, 12);
            F.cover(arm, 0.85, 0.08, 9, 10, 0.075, 0.065, coat);
            // Dark front paws curled round the stick
            for (let k = 0; k < 4; k++) { const px = s * (0.085 + k * 0.026); S.body([[px, 0.585, 0.5, 0.013, 0.013], [px, 0.58, 0.555, 0.012, 0.012], [px, 0.615, 0.592, 0.011, 0.011], [px, 0.648, 0.578, 0.006, 0.006]], function () { return skin.clone(); }, null, 7); }
            S.body([[s * 0.16, 0.565, 0.485, 0.03, 0.025], [s * 0.125, 0.585, 0.515, 0.045, 0.026], [s * 0.1, 0.59, 0.53, 0.02, 0.018]], function () { return skin.clone(); }, null, 9);
            // Big webbed back feet
            S.body([[s * 0.27, 0.045, 0.02, 0.05, 0.035], [s * 0.28, 0.04, 0.2, 0.075, 0.03], [s * 0.3, 0.022, 0.36, 0.105, 0.012], [s * 0.305, 0.016, 0.4, 0.1, 0.005]], function () { return skin.clone(); }, null, 12);
            for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.17 + s * 0.08, x0 = s * 0.28 + (k - 2) * 0.026; S.body([[x0, 0.045, 0.2, 0.016, 0.014], [x0 + Math.sin(a) * 0.12, 0.034, 0.32, 0.015, 0.013], [x0 + Math.sin(a) * 0.21, 0.022, 0.41, 0.011, 0.01], [x0 + Math.sin(a) * 0.25, 0.008, 0.45, 0.002, 0.002]], function (t) { return mix(skin, col(0x6a5a4c), (t - 0.7) * 3); }, null, 7); }
        });
        // Flat, scaly paddle of a tail
        T.body([[0, 0.022, -1.13, 0.03, 0.008], [0, 0.026, -1.08, 0.12, 0.016], [0, 0.032, -0.92, 0.175, 0.022], [0, 0.04, -0.72, 0.16, 0.028], [0, 0.07, -0.54, 0.105, 0.045], [0, 0.13, -0.4, 0.085, 0.07]], function () { return col(0x4a3b33); }, null, 20);
        // The stick, chewed to pale wood at both ends
        K.body([[-0.37, 0.612, 0.548, 0.008, 0.008], [-0.33, 0.613, 0.548, 0.021, 0.021], [-0.26, 0.612, 0.55, 0.03, 0.03], [0, 0.62, 0.55, 0.03, 0.031], [0.26, 0.612, 0.552, 0.028, 0.028], [0.33, 0.617, 0.552, 0.02, 0.02], [0.37, 0.614, 0.55, 0.008, 0.008]], function (t) { return t < 0.17 || t > 0.83 || Math.abs(t - 0.5) < 0.055 ? fresh.clone() : mix(bark, dark, rnd() * 0.4); }, V(0, 0, 1), 10);
        // Head, around a neck joint at (0, 0.78, 0.21)
        const skull = H.body([[0, 0.02, -0.13, 0.09, 0.09], [0, 0.08, -0.03, 0.17, 0.155], [0, 0.09, 0.09, 0.168, 0.15], [0, 0.062, 0.2, 0.13, 0.112], [0, 0.045, 0.275, 0.098, 0.082], [0, 0.042, 0.315, 0.05, 0.048]], under, null, 20);
        HF.cover(skull, 0.93, 0.05, 15, 17, function (t) { return 0.12 - t * 0.07; }, function (t) { return 0.1 - t * 0.05; }, function (t, up, f) { return mix(coat(t, up, f), pale, t > 0.6 && up < 0.35 ? 0.55 : 0); });
        const face = new Pieces();
        face.body([[0, 0.07, 0.27, 0.03, 0.02], [0, 0.077, 0.315, 0.05, 0.034], [0, 0.066, 0.343, 0.036, 0.026], [0, 0.058, 0.35, 0.008, 0.008]], function () { return col(0x17110f); }, null, 14);
        [-1, 1].forEach(function (s) {
            ball(face, V(s * 0.123, 0.128, 0.165), 0.024, 0x0d0907); ball(face, V(s * 0.137, 0.139, 0.182), 0.0055, 0xffffff);
            face.body([[s * 0.13, 0.17, 0.0, 0.03, 0.01], [s * 0.152, 0.215, 0.005, 0.042, 0.016], [s * 0.16, 0.25, 0.005, 0.026, 0.01], [s * 0.162, 0.262, 0.005, 0.006, 0.004]], function () { return dark.clone(); }, null, 12);
            // Orange front teeth: the iron in them makes them hard
            face.body([[s * 0.0165, 0.02, 0.305, 0.015, 0.008], [s * 0.0165, -0.02, 0.318, 0.015, 0.008], [s * 0.0165, -0.044, 0.317, 0.0145, 0.004]], function () { return col(0xe0902f); }, null, 10);
            for (let k = 0; k < 4; k++) face.body([[s * 0.06, 0.045 - k * 0.012, 0.3, 0.0016, 0.0016], [s * (0.14 + k * 0.006), 0.05 - k * 0.022, 0.32, 0.0013, 0.0013], [s * (0.21 + k * 0.004), 0.035 - k * 0.032, 0.295, 0.0006, 0.0006]], function () { return col(0xcdbfa9); }, null, 4);
        });
        const fur = furSurface(), base = kit.keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.4 }));
        return (beaver = { trunk: mesh(B, base), fur: mesh(F, fur), skin: mesh(S, smooth()), tail: mesh(T, scaleSurface()), stick: mesh(K, base), skull: mesh(H, base), headFur: mesh(HF, fur), face: mesh(face, smooth()) });
    }
    kit.beaver = function () {
        const P = beaverParts(), g = new THREE.Group(), neck = new THREE.Group(), tail = new THREE.Group();
        ["trunk", "fur", "skin", "stick"].forEach(function (k) { show(g, P[k], true); });
        show(tail, P.tail, true); g.add(tail);
        ["skull", "headFur", "face"].forEach(function (k) { show(neck, P[k], true); });
        neck.position.set(0, 0.78, 0.21); g.add(neck);
        // Gnaws for a while, then stops to listen
        kit.movers.push(function (now) {
            const cycle = (now * 0.14) % 1, busy = Math.min(1, Math.max(0, Math.sin(cycle * TAU) * 4 + 1.4)), look = (1 - busy) * Math.sin(Math.floor(now * 0.14) * 9.3);
            neck.rotation.x = 0.16 * busy - 0.12 * (1 - busy) + Math.sin(now * 15) * 0.022 * busy;
            neck.rotation.y = look * 0.7;
            tail.rotation.x = Math.max(0, Math.sin(now * 0.9)) * 0.03;
        });
        return g;
    };

    /* ---------- butterflies ---------- */
    let wingShapes = null; const wingMats = {};
    kit.butterfly = function (hex) {
        if (!wingShapes) wingShapes = [-1, 1].map(function (s) {
            const sh = new THREE.Shape(); sh.moveTo(0, 0.02); sh.bezierCurveTo(0.05, 0.15, 0.2, 0.2, 0.21, 0.1); sh.bezierCurveTo(0.2, 0.03, 0.13, 0.01, 0.08, 0.0); sh.bezierCurveTo(0.17, -0.02, 0.16, -0.13, 0.09, -0.13); sh.bezierCurveTo(0.04, -0.12, 0.01, -0.06, 0, -0.02);
            const g = new THREE.ShapeGeometry(sh, 10), p = g.attributes.position, uv = g.attributes.uv;
            for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.22, (p.getY(i) + 0.14) / 0.32);
            if (s < 0) { for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i)); }
            return kit.keep(g);
        });
        if (!wingMats[hex]) {
            const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), px = function (a) { return a / 0.22 * 128; }, py = function (b) { return 128 - (b + 0.14) / 0.32 * 128; }, css = "#" + ("000000" + hex.toString(16)).slice(-6);
            const outline = function () { x.beginPath(); x.moveTo(px(0), py(0.02)); x.bezierCurveTo(px(0.05), py(0.15), px(0.2), py(0.2), px(0.21), py(0.1)); x.bezierCurveTo(px(0.2), py(0.03), px(0.13), py(0.01), px(0.08), py(0)); x.bezierCurveTo(px(0.17), py(-0.02), px(0.16), py(-0.13), px(0.09), py(-0.13)); x.bezierCurveTo(px(0.04), py(-0.12), px(0.01), py(-0.06), px(0), py(-0.02)); };
            x.fillStyle = css; x.fillRect(0, 0, 128, 128);
            const glow = x.createRadialGradient(0, 74, 4, 0, 74, 110); glow.addColorStop(0, "rgba(255,255,255,0.4)"); glow.addColorStop(0.6, "rgba(255,255,255,0)"); glow.addColorStop(1, "rgba(60,20,0,0.35)"); x.fillStyle = glow; x.fillRect(0, 0, 128, 128);
            x.strokeStyle = "rgba(28,18,12,0.9)"; x.lineWidth = 1.8;
            [[0.1, 0.17], [0.16, 0.165], [0.2, 0.12], [0.19, 0.06], [0.13, 0.015], [0.14, -0.05], [0.12, -0.1], [0.07, -0.12]].forEach(function (v) { x.beginPath(); x.moveTo(px(0), py(0)); x.quadraticCurveTo(px(v[0] * 0.5), py(v[1] * 0.62), px(v[0]), py(v[1])); x.stroke(); });
            x.lineWidth = 13; outline(); x.stroke();
            x.fillStyle = "#fdf8ec"; [[0.115, 0.158], [0.15, 0.16], [0.178, 0.147], [0.193, 0.12], [0.194, 0.09], [0.175, 0.055], [0.137, -0.035], [0.138, -0.07], [0.125, -0.102], [0.098, -0.12], [0.07, -0.113]].forEach(function (d) { x.beginPath(); x.arc(px(d[0]), py(d[1]), 2.3, 0, TAU); x.fill(); });
            const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
            wingMats[hex] = kit.keep(new THREE.MeshStandardMaterial({ map: kit.keep(t), side: THREE.DoubleSide, roughness: 0.75, envMapIntensity: 0.7 }));
        }
        const g = new THREE.Group(), P = kit.butterflyBody || (kit.butterflyBody = (function () {
            const q = new Pieces(), black = col(0x1d1510);
            q.body([[0, -0.085, 0, 0.004, 0.004], [0, -0.04, 0, 0.009, 0.009], [0, 0.0, 0, 0.009, 0.009], [0, 0.03, 0, 0.012, 0.012], [0, 0.055, 0, 0.006, 0.006], [0, 0.068, 0, 0.009, 0.009], [0, 0.08, 0, 0.002, 0.002]], function () { return black.clone(); }, null, 8);
            [-1, 1].forEach(function (s) { q.body([[s * 0.004, 0.074, 0, 0.0015, 0.0015], [s * 0.022, 0.115, 0.012, 0.0015, 0.0015], [s * 0.038, 0.14, 0.012, 0.004, 0.004]], function () { return black.clone(); }, V(0, 0, 1), 5); });
            return mesh(q, smooth());
        })());
        show(g, P);
        g.userData.live = true;
        g.userData.left = show(g, { shape: wingShapes[0], mat: wingMats[hex] });
        g.userData.right = show(g, { shape: wingShapes[1], mat: wingMats[hex] });
        return g;
    };
})();
