/* ============================================================================
   THE RIDDLE REALM QUEST 3D — TRAIL LANDMARKS
   File: landmarks.js
   Builds the 20 special places beside the trail (waterfall, rope bridge, mill
   and so on) and the summit tower, out of planks, logs, rocks, water and plants
   from nature-kit.js. world3d.js decides where each one stands.
   ============================================================================ */
(function () {
    "use strict";
    const kit = window.NatureKit;
    if (!kit) return;

    const V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
    const TAU = Math.PI * 2;
    let mats = {};
    let seed = 5;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function between(a, b) { return a + (b - a) * rnd(); }

    /* ---------- materials ---------- */
    function mat(key, make) { return mats[key] || (mats[key] = make()); }
    function wood(tone) {
        return mat("wood" + (tone || 0xb08a62), function () { return new THREE.MeshStandardMaterial({ map: kit.tex.wood, color: tone || 0xb08a62, roughness: 0.92, envMapIntensity: 0.5 }); });
    }
    function bark() { return mat("bark", function () { return new THREE.MeshStandardMaterial({ map: kit.tex.bark, normalMap: kit.tex.barkNormal, roughness: 0.95, envMapIntensity: 0.5 }); }); }
    function rock(tone) { return mat("rock" + tone, function () { return new THREE.MeshStandardMaterial({ map: kit.tex.rock, normalMap: kit.tex.rockNormal, color: tone, roughness: 0.95, envMapIntensity: 0.5 }); }); }
    function plain(hex, rough, extra) { return mat("p" + hex + (rough || "") + (extra ? JSON.stringify(extra) : ""), function () { return new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: rough || 0.8, envMapIntensity: 0.6 }, extra || {})); }); }
    function water(hex) {
        return mat("w" + hex, function () {
            const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.1, normalMap: kit.tex.water, envMapIntensity: 0.55, transparent: true, opacity: 0.92 });
            m.color.multiplyScalar(0.62);
            m.normalScale.set(0.4, 0.4);
            return m;
        });
    }

    /* ---------- building pieces ---------- */
    function put(g, geo, m, x, y, z, rx, ry, rz) {
        const o = new THREE.Mesh(geo, m);
        o.position.set(x || 0, y || 0, z || 0);
        o.rotation.set(rx || 0, ry || 0, rz || 0);
        o.castShadow = o.receiveShadow = true;
        g.add(o);
        return o;
    }
    const plank = function (g, w, h, d, x, y, z, rx, ry, rz, tone) { return put(g, kit.softBox(w, h, d), wood(tone), x, y, z, rx, ry, rz); };
    // A round pole between two points
    function pole(g, a, b, r, m, r2) {
        const d = b.clone().sub(a), geo = new THREE.CylinderGeometry(r2 || r * 0.88, r, d.length(), 9), uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, uv.getY(i) * d.length() * 0.7);
        const o = put(g, geo, m || bark(), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
        return o;
    }
    function rope(g, pts, r, m) { return put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, r || 0.018, 6), m || plain(0xc9ab74, 1)); }
    // A puddle with a natural outline
    function pool(g, rx, rz, hex, x, y, z) {
        const sh = new THREE.Shape(), a = rnd() * 6, n = 40;
        for (let i = 0; i <= n; i++) {
            const t = (i % n) / n * TAU, r = 1 + 0.08 * Math.sin(2 * t + a) + 0.06 * Math.sin(3 * t + a * 2) + 0.03 * Math.sin(5 * t);
            if (i) sh.lineTo(Math.cos(t) * rx * r, Math.sin(t) * rz * r); else sh.moveTo(rx * r, 0);
        }
        const geo = new THREE.ShapeGeometry(sh);
        const mud = put(g, geo, plain(0x5b4a34, 1), x, (y || 0.05) - 0.018, z, -Math.PI / 2);
        mud.scale.setScalar(1.1); mud.castShadow = false;
        const o = put(g, geo, water(hex || 0x2f7f98), x, y || 0.05, z, -Math.PI / 2);
        o.castShadow = false;
        return o;
    }
    function boulder(g, i, size, x, y, z, ry, tone, sy) {
        const o = kit.rockMesh(i, size, tone);
        o.position.set(x, y, z); o.rotation.y = ry || 0; if (sy) o.scale.y *= sy;
        g.add(o);
        return o;
    }
    function grow(g, kind, size, x, z, y, turn) {
        const o = kit.plant(kind, turn === undefined ? Math.floor(rnd() * 3) : 0);
        o.position.set(x, y || 0, z); o.scale.setScalar(size); o.rotation.y = turn === undefined ? rnd() * 6 : turn;
        g.add(o);
        return o;
    }
    // Two sloping sides of overlapping shingles
    function gable(g, w, d, h, x, y, z, tone, over) {
        const o = over || 0.14, run = w / 2 + o, len = Math.hypot(run, h * (run / (w / 2))), ang = Math.atan2(h, w / 2), rows = Math.max(4, Math.round(len / 0.16));
        [-1, 1].forEach(function (s) {
            for (let i = 0; i < rows; i++) {
                const t = (i + 0.5) / rows * len;
                plank(g, len / rows * 1.45, 0.035, d + o * 2, x + s * Math.cos(ang) * t, y + h - Math.sin(ang) * t + 0.02, z, 0, 0, -s * (ang - 0.1), tone);
            }
        });
        plank(g, 0.09, 0.07, d + o * 2.1, x, y + h + 0.05, z, 0, 0, 0, tone);
    }
    // A plank-walled cabin with a door or window, corner posts and end walls up to the roof
    function cabin(g, w, h, d, x, y, z, roofH, tone, roofTone, door) {
        put(g, kit.softBox(w, h, d), wood(tone), x, y + h / 2, z);
        const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, roofH); sh.lineTo(-w / 2, 0);
        const end = new THREE.ExtrudeGeometry(sh, { depth: d * 0.96, bevelEnabled: false });
        put(g, end, wood(tone), x, y + h - 0.01, z - d * 0.48);
        [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (c) { plank(g, 0.07, h, 0.07, x + c[0] * w / 2, y + h / 2, z + c[1] * d / 2, 0, 0, 0, 0x8a6844); });
        const glass = plain(0xffd98a, 0.3, { emissive: 0xffb84d, emissiveIntensity: 0.45 }), f = z + d / 2;
        const win = function (wx, wy, s) {
            put(g, new THREE.PlaneGeometry(s, s), glass, wx, wy, f + 0.012).castShadow = false;
            [[0, s / 2, s + 0.06, 0.04], [0, -s / 2, s + 0.1, 0.05], [0, 0, s, 0.02]].forEach(function (b) { plank(g, b[2], b[3], 0.05, wx + b[0], wy + b[1], f + 0.02, 0, 0, 0, 0xe0cda8); });
            [-s / 2, 0, s / 2].forEach(function (b) { plank(g, b ? 0.04 : 0.02, s, 0.05, wx + b, wy, f + 0.02, 0, 0, 0, 0xe0cda8); });
        };
        if (door) {
            plank(g, w * 0.26, h * 0.68, 0.05, x - w * 0.22, y + h * 0.34, f + 0.015, 0, 0, 0, 0x7a4a2a);
            put(g, new THREE.SphereGeometry(0.02, 8, 8), plain(0xd6a83c, 0.3, { metalness: 0.7 }), x - w * 0.14, y + h * 0.33, f + 0.055);
            win(x + w * 0.22, y + h * 0.56, w * 0.24);
        } else win(x, y + h * 0.52, Math.min(w, h) * 0.42);
        if (roofTone) gable(g, w, d, roofH, x, y + h, z, roofTone);
    }
    function ladder(g, a, b, wide) {
        [-1, 1].forEach(function (s) { pole(g, a.clone().add(V(s * wide / 2, 0, 0)), b.clone().add(V(s * wide / 2, 0, 0)), 0.024, wood()); });
        const n = Math.round(a.distanceTo(b) / 0.17);
        for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); pole(g, p.clone().add(V(-wide / 2, 0, 0)), p.clone().add(V(wide / 2, 0, 0)), 0.017, wood()); }
    }
    function sticks(g, n, place, r) { for (let i = 0; i < n; i++) { const p = place(i); pole(g, p[0], p[1], between(0.7, 1.2) * (r || 0.03), bark()); } }
    function crate(g, x, y, z, s, turn, fruit) {
        const c = new THREE.Group();
        for (let k = 0; k < 3; k++) [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]].forEach(function (e) { plank(c, s, s * 0.17, 0.025, e[0] * s / 2, s * (0.1 + k * 0.2), e[1] * s / 2, 0, e[2] * Math.PI / 2, 0, 0xc9a274); });
        const m = plain(fruit, 0.35);
        for (let k = 0; k < 9; k++) put(c, new THREE.SphereGeometry(s * 0.17, 12, 10), m, ((k % 3) - 1) * s * 0.29 + between(-0.01, 0.01), s * 0.55 + between(0, 0.03), (Math.floor(k / 3) - 1) * s * 0.29);
        c.position.set(x, y, z); c.rotation.y = turn; g.add(c);
    }

    /* A tall wooden lookout. Also used, larger, for the tower at the summit. */
    function tower(g, h, w) {
        const top = w * 0.42, foot = w * 0.62, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        const at = function (c, t) { const r = foot + (top - foot) * t; return V(c[0] * r, h * t, c[1] * r); };
        C.forEach(function (c, i) {
            pole(g, at(c, -0.05), at(c, 1), 0.045 * w + 0.015, bark());
            const n = C[(i + 1) % 4];
            [[0.08, 0.5], [0.5, 0.95]].forEach(function (b) { pole(g, at(c, b[0]), at(n, b[1]), 0.022 * w + 0.008, wood(0x9a7650)); pole(g, at(n, b[0]), at(c, b[1]), 0.022 * w + 0.008, wood(0x9a7650)); });
            pole(g, at(c, 0.5), at(n, 0.5), 0.022 * w + 0.008, wood(0x9a7650));
        });
        for (let k = 0; k < 7; k++) plank(g, w * 1.3 / 7 - 0.01, 0.06, w * 1.3, (k - 3) * w * 1.3 / 7, h + 0.03, 0);
        const e = w * 0.62, rail = h + 0.32 * w + 0.06;
        C.forEach(function (c, i) {
            const n = C[(i + 1) % 4], a = V(c[0] * e, h, c[1] * e), b = V(n[0] * e, h, n[1] * e);
            pole(g, a, a.clone().setY(rail), 0.03, wood(0x9a7650));
            pole(g, a.clone().setY(rail), b.clone().setY(rail), 0.022, wood(0x9a7650));
            pole(g, a.clone().setY((rail + h) / 2), b.clone().setY((rail + h) / 2), 0.014, wood(0x9a7650));
        });
        cabin(g, w * 0.78, w * 0.62, w * 0.72, 0, h + 0.06, -w * 0.08, w * 0.36, 0xc7a67c, 0xa8493a, false);
        ladder(g, V(0, 0, foot + 0.16), V(0, h + 0.05, e + 0.02), 0.24 * w + 0.04);
    }

    /* ---------- the 20 places ---------- */
    const places = {
        waterfall: function (g) {
            [[1, 1.25, -0.42, 0, -0.5, 0.4, 1.35], [2, 1.15, 0.5, 0, -0.45, 2, 1.3], [0, 0.95, -0.02, 0.62, -0.62, 1, 1.1], [1, 0.75, 0.48, 0.72, -0.55, 4, 1], [2, 0.7, -0.55, 0.78, -0.5, 3, 1], [0, 0.45, -0.72, 0, 0.18, 2, 1], [1, 0.4, 0.78, 0, 0.12, 1, 1], [0, 0.34, 0.55, 0, 0.62, 5, 1]]
                .forEach(function (r) { boulder(g, r[0], r[1], r[2], r[3], r[4], r[5], 0x9a9f9c, r[6]); });
            pool(g, 0.78, 0.55, 0x2c8aa6, 0, 0.09, 0.42);
            // The falling sheet of water bends over the lip and drops into the pool
            const pts = [];
            for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([1.32 - 1.24 * Math.pow(t, 1.7), -0.36 + 0.5 * Math.sin(Math.min(1, t * 1.7) * Math.PI / 2) + t * 0.06, 0.2 + t * 0.09]); }
            const geo = new THREE.PlaneGeometry(1, 1, 8, 14), p = geo.attributes.position;
            for (let j = 0; j <= 14; j++) for (let i = 0; i <= 8; i++) { const u = i / 8 * 2 - 1, q = pts[j]; p.setXYZ(j * 9 + i, u * q[2], q[0], q[1] - u * u * 0.05); }
            geo.computeVertexNormals();
            const c = document.createElement("canvas"); c.width = 128; c.height = 256; const x = c.getContext("2d");
            x.fillStyle = "rgba(150,205,225,0.62)"; x.fillRect(0, 0, 128, 256);
            for (let i = 0; i < 260; i++) { x.fillStyle = "rgba(255,255,255," + between(0.08, 0.55) + ")"; const xx = rnd() * 128, yy = rnd() * 256, l = between(30, 130); x.fillRect(xx, yy, between(0.8, 3), l); x.fillRect(xx, yy - 256, between(0.8, 3), l); }
            const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping;
            const fall = put(g, geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, roughness: 0.25, emissive: 0x6fb6cc, emissiveIntensity: 0.18, depthWrite: false }));
            fall.castShadow = false; fall.userData.live = true;
            kit.movers.push(function (now) { t.offset.y = now * 0.9; });
            mist(g, 0, 0.16, 0.2, 5, 0.2, 0.35);
            [[-0.75, 0.5], [0.85, 0.42], [-0.9, -0.1]].forEach(function (f) { grow(g, "fern", 0.42, f[0], f[1]); });
            for (let k = 0; k < 6; k++) plank(g, 0.17, 0.045, 0.34, -0.48 + k * 0.19, 0.2, 0.86, 0, between(-0.04, 0.04), 0);
            [0.72, 1.0].forEach(function (z) { pole(g, V(-0.66, 0.15, z), V(0.66, 0.15, z), 0.035, bark()); });
        },
        rope_bridge: function (g) {
            pool(g, 0.62, 0.8, 0x2f8198, 0, 0.05, 0);
            [[-0.72, -0.62, 0.45, 0], [0.75, 0.55, 0.42, 1], [0.7, -0.6, 0.36, 2], [-0.74, 0.62, 0.34, 0]].forEach(function (r) { boulder(g, r[3], r[2], r[0], 0, r[1], r[0] * 5); });
            const sag = function (x, y, d) { return y - d * (1 - (x / 0.95) * (x / 0.95)); };
            [[-0.95, -0.3], [-0.95, 0.3], [0.95, -0.3], [0.95, 0.3]].forEach(function (c) { pole(g, V(c[0], -0.05, c[1]), V(c[0] * 1.02, 1.08, c[1] * 1.05), 0.065, bark()); });
            for (let k = 0; k < 12; k++) { const x = -0.88 + k * 0.16; plank(g, 0.13, 0.035, 0.6, x, sag(x, 0.46, 0.17), 0, between(-0.05, 0.05), between(-0.05, 0.05), (x / 0.95) * 0.34); }
            [-0.31, 0.31].forEach(function (z) {
                const top = [], low = [];
                for (let k = 0; k <= 8; k++) { const x = -0.95 + k * 0.2375; top.push(V(x, sag(x, 1.0, 0.24), z)); low.push(V(x, sag(x, 0.44, 0.17), z)); }
                rope(g, top, 0.022); rope(g, low, 0.02);
                for (let k = 1; k < 8; k++) pole(g, low[k], top[k], 0.009, plain(0xc9ab74, 1));
            });
            grow(g, "grass", 0.5, -0.95, 0.75); grow(g, "fern", 0.38, 0.95, -0.85);
        },
        lookout_tower: function (g) { tower(g, 1.45, 0.95); grow(g, "grass", 0.5, 0.75, 0.55); grow(g, "grass", 0.45, -0.75, 0.5); },
        animal_tracks: function (g) {
            const mud = pool(g, 0.95, 0.72, 0x4a3524, 0, 0.05, 0.1);
            mud.material = plain(0x5a4028, 0.55);
            const print = plain(0x2a1b10, 0.7), geo = new THREE.SphereGeometry(0.05, 12, 8);
            for (let k = 0; k < 7; k++) {
                const a = V(-0.7 + k * 0.23, 0.055, 0.32 - k * 0.09 + (k % 2 ? 0.1 : -0.06));
                [-1, 1].forEach(function (s) { const o = put(g, geo, print, a.x, a.y, a.z + s * 0.035, 0, 0.35 - s * 0.16, 0); o.scale.set(1.5, 0.12, 0.62); o.castShadow = false; });
            }
            pole(g, V(-0.68, -0.05, -0.5), V(-0.66, 0.86, -0.5), 0.045, bark());
            plank(g, 0.62, 0.34, 0.05, -0.66, 0.78, -0.44, 0, 0, 0.03, 0xd2b184);
            const paw = plain(0x3b2412, 0.9);
            [[0, -0.03, 0.055], [-0.07, 0.045, 0.026], [-0.025, 0.075, 0.026], [0.025, 0.075, 0.026], [0.07, 0.045, 0.026]].forEach(function (q) { put(g, new THREE.CircleGeometry(q[2], 16), paw, -0.66 + q[0], 0.77 + q[1], -0.408); });
            boulder(g, 0, 0.36, 0.78, 0, -0.42, 1); grow(g, "grass", 0.55, 0.6, -0.62); grow(g, "grass", 0.5, -0.95, -0.2); grow(g, "fern", 0.4, 0.95, 0.3);
        },
        berry_patch: function (g) {
            const berry = plain(0x2c3a94, 0.32);
            [[-0.5, 0.05, 0.85], [0.46, -0.12, 0.95], [0.02, -0.55, 1.05]].forEach(function (b, n) {
                grow(g, "bush", b[2], b[0], b[1]);
                for (let k = 0; k < 13; k++) {
                    const a = k * 2.4 + n, y = between(0.25, 0.92), r = Math.sqrt(1 - y * y * 0.85) * b[2] * 0.93;
                    const cx = b[0] + Math.cos(a) * r, cy = 0.16 + y * b[2] * 0.7, cz = b[1] + Math.sin(a) * r;
                    for (let q = 0; q < 3; q++) put(g, new THREE.SphereGeometry(0.042, 10, 8), berry, cx + between(-0.045, 0.045), cy + between(-0.05, 0.03), cz + between(-0.045, 0.045));
                }
            });
            crate(g, 0.55, 0, 0.66, 0.3, 0.4, 0x2c3a94);
        },
        stream_stones: function (g) {
            const sh = new THREE.Shape(), L = [], R = [];
            for (let i = 0; i <= 24; i++) { const t = i / 24, x = (t - 0.5) * 2.5, m = Math.sin(t * 6) * 0.16, w = 0.36 + 0.06 * Math.sin(t * 11); L.push([x, m + w]); R.push([x, m - w]); }
            L.concat(R.reverse()).forEach(function (q, i) { if (i) sh.lineTo(q[0], q[1]); else sh.moveTo(q[0], q[1]); });
            const geo = new THREE.ShapeGeometry(sh), bed = put(g, geo, plain(0x6b573c, 1), 0, 0.045, 0, -Math.PI / 2);
            bed.scale.set(1.02, 1.22, 1); bed.castShadow = false;
            put(g, geo, water(0x3a93a8), 0, 0.075, 0, -Math.PI / 2).castShadow = false;
            [[-0.1, -0.5], [0.12, -0.17], [-0.08, 0.17], [0.1, 0.52]].forEach(function (c, k) { const s = kit.stone(0xc9c4b8, 0.2, k); s.position.set(c[0], 0.0, c[1]); s.scale.y = 0.62; g.add(s); });
            for (let k = 0; k < 11; k++) boulder(g, k, between(0.13, 0.27), -1.15 + k * 0.23, 0.01, (k % 2 ? 1 : -1) * between(0.42, 0.6) + Math.sin((k / 10) * 6) * -0.16, k);
            grow(g, "grass", 0.5, -0.8, 0.75); grow(g, "grass", 0.5, 0.85, -0.72); grow(g, "fern", 0.38, 0.95, 0.72);
        },
        crystal_cave: function (g) {
            [[1, 0.95, -0.72, -0.15, 0.5, 1.35], [0, 0.9, 0.74, -0.2, 2, 1.45], [2, 1.0, 0, -0.62, 4, 1.4]].forEach(function (r) { boulder(g, r[0], r[1], r[2], 0, r[3], r[4], 0x9a96a0, r[5]); });
            const roof = boulder(g, 1, 1.75, 0, 0.72, -0.25, 1.2, 0x9a96a0, 0.75); roof.rotation.z = 0.08;
            put(g, new THREE.CircleGeometry(0.42, 24), plain(0x241c2c, 1), 0, 0.3, -0.26).castShadow = false;
            const gem = function (hex) { return plain(hex, 0.08, { emissive: hex, emissiveIntensity: 0.28, transparent: true, opacity: 0.9, metalness: 0.1, flatShading: true }); };
            const cols = [0x57b8dc, 0xb279d8, 0x7fe0d8, 0xd98bc0];
            for (let k = 0; k < 13; k++) {
                const h = between(0.2, 0.58) * (k > 8 ? 0.6 : 1), r = h * 0.16, x = between(-0.44, 0.44), z = between(-0.12, 0.32) + (k > 8 ? 0.16 : 0), c = new THREE.Group();
                put(c, new THREE.CylinderGeometry(r, r * 0.85, h, 6), gem(cols[k % 4]), 0, h / 2, 0); put(c, new THREE.ConeGeometry(r, r * 1.9, 6), gem(cols[k % 4]), 0, h + r * 0.95, 0);
                c.position.set(x, 0, z); c.rotation.set(between(-0.1, 0.35), rnd() * 3, -x * 0.9); g.add(c);
            }
            grow(g, "fern", 0.36, 0.95, 0.45); grow(g, "grass", 0.45, -0.95, 0.42);
        },
        wildflower_meadow: function (g) {
            for (let k = 0; k < 34; k++) { const a = k * 2.4, r = Math.sqrt(k / 34) * 1.12; grow(g, k % 4 === 3 ? "grass" : "flower" + (k % 3), between(0.55, 0.85), Math.cos(a) * r, Math.sin(a) * r); }
            boulder(g, 1, 0.42, 0.3, 0, -0.5, 1);
        },
        marsh_boardwalk: function (g) {
            pool(g, 1.05, 0.85, 0x4b7a62, 0, 0.05, 0);
            for (let k = 0; k < 11; k++) plank(g, 0.17, 0.04, 0.58, -0.98 + k * 0.196, 0.27, 0, 0, between(-0.05, 0.05), between(-0.02, 0.02), 0xa79274);
            [-0.26, 0.26].forEach(function (z) { pole(g, V(-1.06, 0.225, z), V(1.06, 0.225, z), 0.035, bark()); [-0.95, 0, 0.95].forEach(function (x) { pole(g, V(x, -0.05, z * 1.12), V(x, 0.42, z * 1.12), 0.04, bark()); }); });
            const stem = plain(0x5c7a34), head = plain(0x5a3a20, 1);
            for (let k = 0; k < 9; k++) { const s = k % 2 ? 1 : -1, x = between(-0.9, 0.9), z = s * between(0.48, 0.72), h = between(0.6, 0.95), tip = V(x + 0.05, h, z); pole(g, V(x, 0, z), tip, 0.011, stem); put(g, new THREE.SphereGeometry(0.036, 10, 8), head, x + 0.042, h - 0.12, z).scale.y = 3; if (k % 2) grow(g, "grass", 0.62, x, z); }
            const pad = plain(0x4f8a3c, 0.6), sh = new THREE.CircleGeometry(0.1, 20, 0.3, TAU - 0.6);
            [[-0.5, 0.6], [-0.3, 0.72], [0.55, 0.5], [0.4, -0.6], [-0.65, -0.5]].forEach(function (q, k) { put(g, sh, pad, q[0], 0.066, q[1], -Math.PI / 2, 0, k); });
            put(g, new THREE.SphereGeometry(0.035, 10, 8), plain(0xf3d6e4), -0.5, 0.09, 0.6);
        },
        beaver_dam: function (g) {
            pool(g, 1.05, 0.75, 0x35708a, 0, 0.06, -0.22);
            sticks(g, 34, function (i) { const x = -1.0 + (i / 33) * 2.0, y = between(0.03, 0.26) * (1 - Math.abs(x) * 0.35), z = 0.45 + Math.sin(i / 33 * 3.1) * 0.12 + between(-0.08, 0.08), a = between(-0.7, 0.7), l = between(0.2, 0.42); return [V(x - Math.cos(a) * l, y - 0.03, z - Math.sin(a) * l * 0.5), V(x + Math.cos(a) * l, y + between(0, 0.12), z + Math.sin(a) * l * 0.5)]; }, 0.032);
            put(g, new THREE.SphereGeometry(0.44, 16, 10, 0, TAU, 0, Math.PI / 2), plain(0x4a3624, 1), -0.28, 0.03, -0.35).scale.y = 0.95;
            sticks(g, 34, function (i) { const a = i * 2.4, r0 = 0.6, t = between(0.4, 1); return [V(-0.28 + Math.cos(a) * r0, 0.05, -0.35 + Math.sin(a) * r0), V(-0.28 + Math.cos(a + 0.5) * r0 * (1 - t) * 0.6, 0.1 + 0.46 * t, -0.35 + Math.sin(a + 0.5) * r0 * (1 - t) * 0.6)]; }, 0.027);
            grow(g, "grass", 0.55, 0.85, 0.1); grow(g, "grass", 0.5, 0.7, -0.75); boulder(g, 0, 0.3, 1.0, 0, 0.55, 2);
        },
        eagle_nest: function (g) {
            pole(g, V(0, -0.1, 0), V(0.04, 1.0, 0), 0.17, bark(), 0.12); pole(g, V(0.04, 0.98, 0), V(0, 1.62, 0), 0.12, bark(), 0.09);
            [[0.6, 1.05, 0.7, 0.15], [-0.55, 0.85, 1.1, -0.1], [-0.3, 1.25, 1.55, 0.25], [0.35, 1.3, 1.52, -0.2]].forEach(function (b) { pole(g, V(0.02, b[1], 0), V(b[0], b[2] < b[1] ? b[1] + 0.35 : b[2], b[3]), 0.045, bark(), 0.015); });
            put(g, new THREE.CylinderGeometry(0.4, 0.22, 0.16, 18), plain(0x5a4530, 1), 0, 1.62, 0);
            sticks(g, 46, function (i) { const a = i * 0.77, r = between(0.32, 0.45), y = 1.54 + (i % 5) * 0.048, b = a + between(0.8, 1.2); return [V(Math.cos(a) * r, y, Math.sin(a) * r), V(Math.cos(b) * r, y + between(-0.03, 0.05), Math.sin(b) * r)]; }, 0.019);
            const brown = plain(0x3f2a1c, 0.9), white = plain(0xf4f1ea, 0.85), gold = plain(0xe5a52c, 0.5), E = new THREE.Group();
            const prof = [[0.001, 0], [0.07, 0.02], [0.125, 0.12], [0.135, 0.22], [0.1, 0.34], [0.065, 0.41]].map(function (q) { return new THREE.Vector2(q[0], q[1]); });
            put(E, new THREE.LatheGeometry(prof, 20), brown, 0, 0, 0, -0.18);
            [-1, 1].forEach(function (s) { put(E, new THREE.SphereGeometry(0.1, 16, 12), brown, s * 0.105, 0.19, -0.03, -0.25, 0, s * 0.1).scale.set(0.5, 1.9, 1.1); put(E, new THREE.SphereGeometry(0.013, 8, 8), plain(0x120c08, 0.2), s * 0.052, 0.475, 0.0); });
            put(E, new THREE.SphereGeometry(0.078, 18, 14), white, 0, 0.45, -0.05).scale.set(0.95, 1.05, 1.1);
            put(E, new THREE.ConeGeometry(0.03, 0.095, 10), gold, 0, 0.435, 0.065, 1.95); put(E, kit.softBox(0.13, 0.02, 0.2), white, 0, 0.02, -0.17, 0.5);
            E.position.set(0.02, 1.68, 0.05); E.rotation.y = -0.45; E.scale.setScalar(1.15); E.userData.live = true; g.add(E);
            kit.movers.push(function (now) { E.rotation.y = -0.45 + Math.sin(now * 0.6) * 0.5; });
            boulder(g, 2, 0.5, 0.42, 0, 0.3, 1); grow(g, "fern", 0.42, -0.5, 0.35); grow(g, "grass", 0.5, 0.2, 0.62);
        },
        fossil_bed: function (g) {
            const bed = kit.stone(0xd8c49c, 0.95, 1); bed.position.y = -0.02; bed.scale.y = 0.9; g.add(bed);
            const spiral = function (x, z, s, turn) {
                const pts = [], n = 110, tone = plain(0x8a6f4c, 0.8);
                for (let i = 0; i <= n; i++) { const t = i / n, a = t * TAU * 2.6, r = 0.02 + 0.23 * Math.pow(t, 1.35); pts.push([Math.cos(a) * r, Math.sin(a) * r, 0.012 + 0.05 * Math.pow(t, 1.2) * (1 + 0.16 * Math.sin(i * 1.45))]); }
                const c = new THREE.Group(); pts.forEach(function (q) { put(c, new THREE.SphereGeometry(q[2], 10, 8), tone, q[0], 0, q[1]).scale.y = 0.7; });
                c.scale.setScalar(s); c.position.set(x, 0.18, z); c.rotation.y = turn; g.add(c);
            };
            spiral(-0.32, 0.06, 1.15, 0); spiral(0.38, 0.34, 0.62, 2); spiral(0.35, -0.38, 0.5, 4);
            pole(g, V(0.12, 0.21, 0.52), V(-0.2, 0.22, 0.62), 0.018, wood(0xc99e66)); put(g, kit.softBox(0.09, 0.035, 0.07), plain(0xe8dcc0, 1), -0.24, 0.215, 0.63, 0, 0.3);
            boulder(g, 1, 0.4, -0.95, 0, -0.5, 1, 0xd8c49c); boulder(g, 0, 0.3, 0.98, 0, 0.45, 2, 0xd8c49c); grow(g, "grass", 0.45, 0.95, -0.5);
        },
        old_mill: function (g) {
            put(g, kit.softBox(1.12, 0.32, 0.92), rock(0xb0aca2), -0.18, 0.14, -0.1);
            cabin(g, 1.0, 0.82, 0.8, -0.18, 0.28, -0.1, 0.46, 0xb89468, 0x6e6458, true);
            const w = new THREE.Group(), R = 0.5, tone = wood(0x8a6a48);
            [-0.1, 0.1].forEach(function (x) { put(w, new THREE.TorusGeometry(R, 0.028, 8, 32), tone, x, 0, 0, 0, Math.PI / 2); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; pole(w, V(x, Math.cos(a) * R, Math.sin(a) * R), V(x, -Math.cos(a) * R, -Math.sin(a) * R), 0.02, tone); } });
            for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; plank(w, 0.24, 0.03, 0.15, 0, Math.cos(a) * R, Math.sin(a) * R, -a + Math.PI / 2, 0, 0, 0x8a6a48); }
            pole(w, V(-0.25, 0, 0), V(0.18, 0, 0), 0.04, tone);
            merge(w); w.position.set(0.58, 0.54, 0); w.userData.live = true; g.add(w);
            kit.movers.push(function (now) { w.rotation.x = now * 0.55; });
            pool(g, 0.38, 0.85, 0x2f8198, 0.62, 0.05, 0.1);
            boulder(g, 0, 0.28, 0.95, 0, 0.6, 1); grow(g, "grass", 0.5, -0.8, 0.5); grow(g, "flower1", 0.6, -0.4, 0.62);
        },
        lighthouse_point: function (g) {
            [[0, 1.15, 0, 0.0, 0], [1, 0.7, -0.6, 0.3, 2], [2, 0.6, 0.62, 0.25, 1], [1, 0.5, 0.1, 0.68, 4]].forEach(function (r) { boulder(g, r[0], r[1], r[2], -0.05, r[3], r[4], 0xb4b0a8, 0.7); });
            const c = document.createElement("canvas"); c.width = 64; c.height = 256; const x = c.getContext("2d");
            for (let k = 0; k < 5; k++) { x.fillStyle = k % 2 ? "#c23b30" : "#f3efe6"; x.fillRect(0, k * 51.2, 64, 52); }
            for (let k = 0; k < 500; k++) { x.fillStyle = "rgba(80,60,40," + rnd() * 0.07 + ")"; x.fillRect(rnd() * 64, rnd() * 256, 1 + rnd() * 2, 3 + rnd() * 14); }
            const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
            const prof = [[0.34, 0], [0.33, 0.06], [0.28, 0.45], [0.235, 0.95], [0.21, 1.4], [0.235, 1.5], [0.29, 1.55]].map(function (q) { return new THREE.Vector2(q[0], q[1]); });
            put(g, new THREE.LatheGeometry(prof, 36), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, envMapIntensity: 0.6 }), 0, 0.22, 0);
            const iron = plain(0x2f3338, 0.5, { metalness: 0.5 });
            put(g, new THREE.CylinderGeometry(0.31, 0.31, 0.035, 32), iron, 0, 1.79, 0);
            for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; pole(g, V(Math.cos(a) * 0.295, 1.8, Math.sin(a) * 0.295), V(Math.cos(a) * 0.295, 1.94, Math.sin(a) * 0.295), 0.008, iron); }
            put(g, new THREE.TorusGeometry(0.295, 0.01, 6, 32), iron, 0, 1.94, 0, Math.PI / 2);
            put(g, new THREE.CylinderGeometry(0.15, 0.15, 0.24, 24), plain(0xffe9a8, 0.1, { emissive: 0xffd257, emissiveIntensity: 0.9 }), 0, 1.92, 0);
            for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; pole(g, V(Math.cos(a) * 0.155, 1.8, Math.sin(a) * 0.155), V(Math.cos(a) * 0.155, 2.05, Math.sin(a) * 0.155), 0.008, iron); }
            put(g, new THREE.SphereGeometry(0.19, 24, 12, 0, TAU, 0, Math.PI / 2), plain(0xb8372d, 0.45), 0, 2.04, 0).scale.y = 0.85; put(g, new THREE.SphereGeometry(0.03, 10, 8), iron, 0, 2.22, 0);
            plank(g, 0.18, 0.32, 0.05, 0, 0.42, 0.315, -0.1, 0, 0, 0x6d4a30);
            grow(g, "grass", 0.45, 0.9, 0.55); grow(g, "grass", 0.45, -0.95, -0.1);
        },
        glacier_tongue: function (g) {
            const ice = plain(0xbfe4f4, 0.12, { emissive: 0x4fa6cc, emissiveIntensity: 0.14, transparent: true, opacity: 0.93 }), snow = plain(0xf6fafe, 0.95);
            [[1, 1.5, 0, -0.45, 0, 1.25], [0, 1.0, -0.6, -0.12, 2, 1.3], [2, 1.0, 0.6, -0.15, 4, 1.2], [1, 0.6, 0.05, 0.22, 1, 1.2]].forEach(function (r) { const o = boulder(g, r[0], r[1], r[2], 0, r[3], r[4], 0, r[5]); o.material = ice; });
            [[1, 1.42, 0, 0.2, -0.5, 0, 1.05], [0, 0.9, -0.62, 0.15, -0.2, 2, 1.1], [2, 0.92, 0.62, 0.13, -0.22, 4, 1.05]].forEach(function (r) { const o = boulder(g, r[0], r[1], r[2], r[3], r[4], r[5], 0, r[6]); o.material = snow; });
            pool(g, 0.75, 0.42, 0x4fb3cc, 0.05, 0.06, 0.62);
            [[-0.8, 0.6, 0.25], [0.88, 0.55, 0.3], [0.5, 0.95, 0.18]].forEach(function (r, i) { boulder(g, i, r[2], r[0], 0, r[1], i); });
        },
        hot_spring: function (g) {
            pool(g, 0.72, 0.62, 0x38b5ae, 0, 0.12, 0);
            for (let k = 0; k < 13; k++) { const a = k / 13 * TAU; boulder(g, k, between(0.3, 0.46), Math.cos(a) * 0.9, -0.02, Math.sin(a) * 0.78, k * 2, 0xbab2a4); }
            mist(g, 0, 0.25, 0, 7, 0.34, 1.1);
            grow(g, "fern", 0.42, -1.0, 0.6); grow(g, "grass", 0.45, 1.05, 0.5);
        },
        orchard_rows: function (g) {
            const red = plain(0xc22f26, 0.35);
            [[-0.62, -0.42, 0.34], [0.6, -0.5, 0.37], [-0.05, 0.12, 0.33]].forEach(function (t, n) {
                grow(g, "leaf", t[2], t[0], t[1], 0, n * 2);
                for (let k = 0; k < 15; k++) { const a = k * 2.4 + n, y = between(-0.55, 0.6), r = Math.sqrt(1 - y * y) * 2.05 * t[2]; put(g, new THREE.SphereGeometry(0.052, 12, 10), red, t[0] + Math.cos(a) * r, t[2] * (3.6 + y * 1.5), t[1] + Math.sin(a) * r); }
            });
            crate(g, 0.72, 0, 0.5, 0.34, 0.35, 0xc22f26); crate(g, -0.75, 0, 0.55, 0.3, -0.3, 0xd9b23a);
            put(g, new THREE.SphereGeometry(0.05, 12, 10), red, 0.35, 0.05, 0.62); put(g, new THREE.SphereGeometry(0.05, 12, 10), red, 0.2, 0.05, 0.75);
        },
        star_clearing: function (g) {
            for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; boulder(g, k, between(0.2, 0.3), Math.cos(a) * 1.0, 0, Math.sin(a) * 0.95, k); }
            const rug = put(g, new THREE.PlaneGeometry(1.0, 0.72, 12, 8), plain(0x2f3f7a, 1, { side: THREE.DoubleSide }), 0.12, 0.05, 0.28, -Math.PI / 2, 0, 0.18), p = rug.geometry.attributes.position;
            for (let i = 0; i < p.count; i++) p.setZ(i, 0.012 * Math.sin(p.getX(i) * 9) * Math.cos(p.getY(i) * 7)); rug.geometry.computeVertexNormals();
            const T = V(-0.35, 0.82, -0.25); [[-0.72, 0.0], [-0.1, 0.05], [-0.38, -0.68]].forEach(function (f) { pole(g, V(f[0], 0, f[1]), T, 0.022, wood(0x9a6f44)); });
            const d = V(0.62, 0.62, -0.22).normalize(), brass = plain(0xc79a45, 0.3, { metalness: 0.75 }), navy = plain(0x24304f, 0.4);
            pole(g, T.clone().addScaledVector(d, -0.32), T.clone().addScaledVector(d, 0.42), 0.055, navy, 0.075); pole(g, T.clone().addScaledVector(d, 0.4), T.clone().addScaledVector(d, 0.48), 0.088, brass, 0.088); pole(g, T.clone().addScaledVector(d, -0.44), T.clone().addScaledVector(d, -0.3), 0.032, brass, 0.034);
            const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.045 : 0.1, a = i / 10 * TAU + Math.PI / 2; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
            const star = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 2 }), glow = plain(0xffd75e, 0.35, { emissive: 0xffc02e, emissiveIntensity: 0.7 }), S = new THREE.Group();
            [[-0.3, 1.45, 0.1], [0.3, 1.25, 0.25], [0.42, 1.65, -0.2], [0, 1.75, 0.2], [-0.45, 1.8, -0.2]].forEach(function (q, k) { const o = put(S, star, glow, q[0], q[1], q[2], 0, k, 0); o.castShadow = false; });
            S.userData.live = true; g.add(S); kit.movers.push(function (now) { S.rotation.y = now * 0.4; S.position.y = Math.sin(now * 1.6) * 0.06; });
        },
        treehouse_library: function (g) {
            const t = grow(g, "leaf", 0.62, 0, -0.35, 0, 1); t.scale.y = 0.7;
            for (let k = 0; k < 7; k++) plank(g, 0.17, 0.045, 1.05, -0.51 + k * 0.17, 1.02, 0);
            [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.45], [0.5, -0.45]].forEach(function (c) { pole(g, V(c[0], -0.05, c[1]), V(c[0], 1.0, c[1]), 0.04, bark()); });
            cabin(g, 0.82, 0.6, 0.66, 0, 1.04, -0.12, 0.36, 0xc09a6a, 0x5f7a44, true);
            [[-0.57, -0.5], [0.12, 0.57]].forEach(function (r) { pole(g, V(r[0], 1.26, 0.5), V(r[1], 1.26, 0.5), 0.018, wood()); [r[0], (r[0] + r[1]) / 2, r[1]].forEach(function (x) { pole(g, V(x, 1.04, 0.5), V(x, 1.27, 0.5), 0.016, wood()); }); });
            ladder(g, V(-0.18, 0, 0.92), V(-0.18, 1.12, 0.54), 0.22);
            [[0x2f5d8c, 0], [0xa63d2f, 1], [0x3f7a4a, 2], [0xc79a35, 3]].forEach(function (b) { const y = 0.03 + b[1] * 0.055; put(g, kit.softBox(0.26 - b[1] * 0.015, 0.05, 0.19), plain(b[0], 0.7), 0.62, y, 0.72, 0, b[1] * 0.35); });
            grow(g, "fern", 0.36, -0.75, 0.55);
        },
        market_camp: function (g) {
            const P = [[-0.72, 0.42, 1.12], [0.72, 0.42, 1.12], [-0.72, -0.42, 1.42], [0.72, -0.42, 1.42]];
            P.forEach(function (c) { pole(g, V(c[0], -0.05, c[1]), V(c[0], c[2], c[1]), 0.035, wood(0x9a7650)); });
            const c = document.createElement("canvas"); c.width = 256; c.height = 32; const x = c.getContext("2d");
            for (let k = 0; k < 10; k++) { x.fillStyle = k % 2 ? "#f5ecd8" : "#c9572c"; x.fillRect(k * 25.6, 0, 26, 32); }
            const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const cloth = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.95, envMapIntensity: 0.6 });
            const geo = new THREE.PlaneGeometry(1.7, 1, 60, 10), p = geo.attributes.position;
            for (let i = 0; i < p.count; i++) {
                const u = p.getX(i), v = 0.5 - p.getY(i), scallop = Math.abs(Math.sin((u / 1.7 + 0.5) * 10 * Math.PI)), sag = 0.05 * Math.sin((u / 1.7 + 0.5) * Math.PI);
                if (v <= 0.801) p.setXYZ(i, u, 1.46 - v * 0.42 - sag * Math.sin(v / 0.8 * Math.PI), -0.5 + v * 1.3); else p.setXYZ(i, u, 1.124 - (v - 0.8) / 0.2 * (0.08 + 0.07 * scallop), 0.545);
            }
            geo.computeVertexNormals(); put(g, geo, cloth);
            for (let k = 0; k < 7; k++) plank(g, 0.19, 0.5, 0.035, -0.6 + k * 0.2, 0.26, 0.42);
            for (let k = 0; k < 3; k++) plank(g, 1.5, 0.04, 0.17, 0, 0.53, 0.42 - k * 0.175);
            [[-0.46, 0xc22f26], [0, 0xe08a2a], [0.46, 0x6f9c3a]].forEach(function (f) { crate(g, f[0], 0.55, 0.24, 0.3, 0, f[1]); });
            const prof = [[0.001, 0], [0.13, 0], [0.165, 0.12], [0.175, 0.22], [0.165, 0.32], [0.13, 0.44], [0.001, 0.44]].map(function (q) { return new THREE.Vector2(q[0], q[1]); });
            put(g, new THREE.LatheGeometry(prof, 22), wood(0xa87c50), 0.98, 0, 0.5); [0.09, 0.35].forEach(function (y) { put(g, new THREE.TorusGeometry(0.162, 0.013, 6, 26), plain(0x3a3d42, 0.5, { metalness: 0.6 }), 0.98, y, 0.5, Math.PI / 2); });
            crate(g, -1.0, 0, 0.45, 0.34, 0.4, 0xd9b23a);
        }
    };

    // Soft drifting puffs for spray and steam
    function mist(g, x, y, z, n, size, rise) {
        const m0 = mat("mist", function () {
            const c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d"), r = q.createRadialGradient(32, 32, 0, 32, 32, 32);
            r.addColorStop(0, "rgba(255,255,255,0.8)"); r.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = r; q.fillRect(0, 0, 64, 64);
            return { map: new THREE.CanvasTexture(c) };
        });
        const list = [];
        for (let i = 0; i < n; i++) {
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m0.map, transparent: true, depthWrite: false, opacity: 0.3 }));
            s.raycast = function () {}; s.userData.live = true; g.add(s); list.push(s);
        }
        kit.movers.push(function (now) {
            list.forEach(function (s, i) {
                const t = (now * 0.22 + i / n) % 1;
                s.position.set(x + Math.sin(i * 2.1 + now * 0.5) * size * 1.1, y + t * rise, z + Math.cos(i * 3.3) * size * 0.7);
                s.scale.setScalar(size * (1 + t * 1.6)); s.material.opacity = Math.sin(t * Math.PI) * 0.34;
            });
        });
    }

    /* Joins all still pieces that share a surface into one, so a place made of
       a hundred sticks costs the phone no more than a handful of shapes */
    function merge(root) {
        root.updateMatrixWorld(true);
        const inv = root.matrixWorld.clone().invert(), groups = {}, gone = [];
        (function walk(o) {
            if (o !== root && o.userData.live) return;
            if (o.isMesh && !o.isSkinnedMesh && o.material.isMeshStandardMaterial) {
                const k = o.material.uuid + (o.castShadow ? "s" : "");
                (groups[k] = groups[k] || { m: o.material, cast: o.castShadow, list: [] }).list.push(o); gone.push(o);
            }
            o.children.forEach(walk);
        })(root);
        Object.keys(groups).forEach(function (k) {
            const G = groups[k]; if (G.list.length < 2) return;
            const P = [], N = [], U = [], C = [], v = V(0, 0, 0), nm = new THREE.Matrix3(), wantC = G.m.vertexColors;
            G.list.forEach(function (o) {
                const M = inv.clone().multiply(o.matrixWorld), a = o.geometry.attributes, ix = o.geometry.index, n = ix ? ix.count : a.position.count;
                nm.getNormalMatrix(M);
                for (let i = 0; i < n; i++) {
                    const j = ix ? ix.getX(i) : i;
                    v.fromBufferAttribute(a.position, j).applyMatrix4(M); P.push(v.x, v.y, v.z);
                    v.fromBufferAttribute(a.normal, j).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
                    U.push(a.uv ? a.uv.getX(j) : 0, a.uv ? a.uv.getY(j) : 0);
                    if (wantC) C.push(a.color ? a.color.getX(j) : 1, a.color ? a.color.getY(j) : 1, a.color ? a.color.getZ(j) : 1);
                }
                o.parent.remove(o);
            });
            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
            if (wantC) geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
            const m = new THREE.Mesh(geo, G.m); m.castShadow = G.cast; m.receiveShadow = true; root.add(m);
        });
    }

    kit.landmark = function (type) {
        const g = new THREE.Group();
        seed = 11 + type.length * 97 + type.charCodeAt(0);
        (places[type] || places.berry_patch)(g);
        merge(g);
        return g;
    };
    kit.summitTower = function (flagOut) {
        const g = new THREE.Group(), t = new THREE.Group();
        tower(t, 2.9, 2.0); t.position.set(0, 0, -3.6); g.add(t);
        // A log gateway over the last stone, with a carved board
        [-1, 1].forEach(function (s) { pole(g, V(s * 1.85, -0.2, 0), V(s * 1.75, 2.75, 0), 0.13, bark(), 0.1); pole(g, V(s * 1.78, 2.1, 0), V(s * 1.15, 2.62, 0), 0.06, bark()); });
        pole(g, V(-2.2, 2.7, 0), V(2.2, 2.7, 0), 0.11, bark(), 0.1); pole(g, V(-1.95, 2.35, 0), V(1.95, 2.35, 0), 0.07, bark());
        const c = document.createElement("canvas"); c.width = 512; c.height = 128; const x = c.getContext("2d");
        x.clearRect(0, 0, 512, 128); x.fillStyle = "#3b2412"; x.font = "bold 84px Fredoka, Nunito, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("SUMMIT", 256, 68);
        const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
        plank(g, 1.7, 0.44, 0.08, 0, 2.55, 0.12, 0, 0, 0, 0xe0bf8e);
        const words = put(g, new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: tx, transparent: true }), 0, 2.55, 0.17); words.castShadow = false;
        pole(g, V(1.15, 3.0, -2.6), V(1.15, 5.7, -2.6), 0.035, wood(0xd8c8a8));
        merge(g);
        const geo = new THREE.PlaneGeometry(1.15, 0.62, 14, 6); geo.translate(0.58, 0, 0);
        const flag = put(g, geo, plain(0xe9a92c, 0.9, { side: THREE.DoubleSide }), 1.17, 5.35, -2.6), rest = geo.attributes.position.array.slice();
        kit.movers.push(function (now) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(rest[i * 3] * 5 - now * 5) * 0.09 * rest[i * 3]); p.needsUpdate = true; geo.computeVertexNormals(); });
        flagOut(flag);
        return g;
    };
    // The hidden find: an old wooden chest with metal bands
    kit.chest = function () {
        const g = new THREE.Group(), iron = plain(0xc79a45, 0.35, { metalness: 0.75 });
        for (let k = 0; k < 3; k++) [1, -1].forEach(function (s) { plank(g, 0.8, 0.12, 0.04, 0, 0.07 + k * 0.125, s * 0.25, 0, 0, 0, 0xa8743f); plank(g, 0.5, 0.12, 0.04, s * 0.39, 0.07 + k * 0.125, 0, 0, Math.PI / 2, 0, 0xa8743f); });
        for (let k = 0; k < 7; k++) { const a = (k + 0.5) / 7 * Math.PI; plank(g, 0.82, 0.04, 0.13, 0, 0.4 + Math.sin(a) * 0.2, -Math.cos(a) * 0.25, a - Math.PI / 2, 0, 0, 0xa8743f); }
        const end = new THREE.CircleGeometry(0.24, 16, 0, Math.PI);
        [1, -1].forEach(function (s) { put(g, end, wood(0x8a5c30), s * 0.4, 0.4, 0, 0, s * Math.PI / 2).scale.y = 0.85; });
        [-0.27, 0.27].forEach(function (x) { put(g, kit.softBox(0.06, 0.4, 0.56), iron, x, 0.2, 0); const b = put(g, new THREE.TorusGeometry(0.275, 0.022, 6, 20, Math.PI), iron, x, 0.4, 0, 0, Math.PI / 2); b.scale.set(1, 0.84, 1.6); });
        put(g, kit.softBox(0.12, 0.15, 0.04), iron, 0, 0.36, 0.29);
        merge(g);
        return g;
    };
    // A shingled cone roof. Other shapes have no better version (returns nothing).
    kit.goalPiece = function (s) {
        const g = new THREE.Group(), size = s[1];
        if (s[0] === "cone" && size[0] >= 0.5) {
            // Square roofs are turned to line up with a building; round ones cap a tower
            const sides = s[4] ? 4 : 24, rows = Math.max(5, Math.round(size[0] * 5)), step = size[1] / rows;
            for (let k = 0; k < rows; k++) {
                const low = size[0] * (1 - k / rows) + 0.03, geo = new THREE.CylinderGeometry(Math.max(0.01, low - size[0] / rows - 0.02), low, step * 1.05, sides);
                const uv = geo.attributes.uv;
                for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 0.2 + k * 0.37, uv.getX(i) * low * 6);
                put(g, geo, wood(s[2]), 0, -size[1] / 2 + step * (k + 0.5), 0);
            }
        } else return null;
        merge(g);
        return g;
    };
    // The same building pieces, for goal-builds.js
    kit.tools = {
        V: V, TAU: TAU, put: put, plank: plank, pole: pole, rope: rope, pool: pool, boulder: boulder, grow: grow, gable: gable, cabin: cabin, ladder: ladder, mist: mist, merge: merge,
        wood: wood, bark: bark, rock: rock, plain: plain, water: water, between: between, rnd: rnd, reseed: function (n) { seed = n; }
    };
    kit.clearLandmarkSurfaces = function () { mats = {}; };
})();
