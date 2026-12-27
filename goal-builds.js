/* ============================================================================
   THE RIDDLE REALM QUEST 3D — REALM GOAL BUILDS
   File: goal-builds.js
   Builds the detailed version of each thing to fix (footbridge, windmill...).
   The stories and part names are in realm-goals.js. The builds here must have
   the same "thing" name and the same three parts in the same order.
   Each build can have:
     base    pieces that are there from the start
     parts   three functions, one for each part a child finds
     done    extras that show only when all three parts are found
   Building pieces such as plank and pole come from landmarks.js.
   ============================================================================ */
(function () {
    "use strict";
    const kit = window.NatureKit;
    if (!kit || !kit.tools) return;
    const T = kit.tools, V = T.V, TAU = T.TAU, put = T.put, plank = T.plank, pole = T.pole, rope = T.rope, wood = T.wood, bark = T.bark, rock = T.rock, plain = T.plain, between = T.between, boulder = T.boulder, merge = T.merge;
    const PALE = 0xcfa777, MID = 0xa87b4e, DARK = 0x8a6242, RED = 0xb23a2c;
    const iron = function () { return plain(0x33383d, 0.5, { metalness: 0.55 }); };
    const brass = function () { return plain(0xc79a45, 0.3, { metalness: 0.75 }); };
    const glass = function () { return plain(0xbfe6f2, 0.06, { transparent: true, opacity: 0.45 }); };

    function lathe(g, points, m, x, y, z, turns) {
        return put(g, new THREE.LatheGeometry(points.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), turns || 32), m, x, y, z);
    }
    function band(g, r, thick, m, x, y, z, rx, ry) { return put(g, new THREE.TorusGeometry(r, thick, 8, 36), m, x, y, z, rx === undefined ? Math.PI / 2 : rx, ry || 0); }
    function flat(g, points, depth, m, x, y, z, rx, ry, rz) {
        const sh = new THREE.Shape(points.map(function (q) { return new THREE.Vector2(q[0], q[1]); }));
        return put(g, new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), m, x, y, z, rx, ry, rz);
    }
    // Something that turns once the goal is finished. axis is "x", "y" or "z".
    function turning(g, x, y, z, axis, speed, fill) {
        const w = new THREE.Group();
        fill(w);
        merge(w);
        w.position.set(x, y, z);
        w.userData.live = true;
        g.add(w);
        let last = 0;
        kit.movers.push(function (now) {
            if (kit.goalDone) w.rotation[axis] += Math.min(0.1, now - last) * speed;
            last = now;
        });
        return w;
    }
    function creek(g) {
        T.pool(g, 1.5, 0.75, 0x2c8aa6, 0, 0.03, 0);
        for (let k = 0; k < 14; k++) {
            const a = k / 14 * TAU;
            boulder(g, k, between(0.2, 0.42), Math.cos(a) * 1.62, -0.08, Math.sin(a) * 0.86, k);
        }
    }
    const four = function (x, z) { return [[-x, -z], [x, -z], [-x, z], [x, z]]; };

    const builds = {
        "footbridge": {
            base: creek,
            parts: [
                function (g) {
                    four(1.3, 0.68).forEach(function (c) {
                        pole(g, V(c[0], -0.15, c[1]), V(c[0] * 1.02, 1.62, c[1] * 1.04), 0.115, bark(), 0.095);
                        put(g, new THREE.CylinderGeometry(0.09, 0.098, 0.035, 14), wood(PALE), c[0] * 1.02, 1.625, c[1] * 1.04);
                        boulder(g, 1, 0.3, c[0] * 1.08, -0.06, c[1] * 1.12, c[0] + c[1]);
                    });
                    [-1.3, 1.3].forEach(function (x) { pole(g, V(x, 0.47, -0.84), V(x, 0.47, 0.84), 0.07, bark()); });
                },
                function (g) {
                    const rise = function (x) { return 0.6 + 0.13 * (1 - (x / 1.4) * (x / 1.4)); };
                    [-0.45, 0.45].forEach(function (z) {
                        for (let k = 0; k < 6; k++) { const a = -1.38 + k * 0.46; pole(g, V(a, rise(a) - 0.08, z), V(a + 0.46, rise(a + 0.46) - 0.08, z), 0.065, bark()); }
                    });
                    for (let k = 0; k < 13; k++) {
                        const x = -1.26 + k * 0.21;
                        plank(g, 0.19, 0.055, 1.28 + between(-0.05, 0.05), x, rise(x) + 0.01, between(-0.02, 0.02), 0, between(-0.025, 0.025), -x * 0.13, k % 3 ? PALE : 0xbd9362);
                        [-0.45, 0.45].forEach(function (z) { put(g, new THREE.SphereGeometry(0.013, 8, 6), iron(), x, rise(x) + 0.042, z); });
                    }
                },
                function (g) {
                    const line = plain(0xc9ab74, 1), at = function (y, sag, z) { const p = []; for (let k = 0; k <= 8; k++) { const x = -1.32 + k * 0.33; p.push(V(x, y - sag * (1 - (x / 1.32) * (x / 1.32)), z)); } return p; };
                    [-0.7, 0.7].forEach(function (z) {
                        const top = at(1.5, 0.2, z), low = at(1.08, 0.14, z);
                        rope(g, top, 0.032, line); rope(g, low, 0.026, line);
                        for (let k = 1; k < 8; k++) pole(g, V(low[k].x, 0.68, z * 0.9), top[k], 0.014, line);
                        [-1.32, 1.32].forEach(function (x) { [1.46, 1.5, 1.54, 1.06, 1.1].forEach(function (y) { band(g, 0.108, 0.02, line, x, y, z * 1.01); }); });
                    });
                }
            ]
        },
        "hikers' shelter": {
            parts: [
                function (g) {
                    four(1.12, 0.78).forEach(function (c) {
                        boulder(g, 0, 0.4, c[0], -0.12, c[1], c[0] * 3 + c[1]);
                        pole(g, V(c[0], 0, c[1]), V(c[0], 2, c[1]), 0.095, bark(), 0.08);
                        pole(g, V(c[0], 1.5, c[1]), V(c[0] * 0.62, 1.95, c[1]), 0.045, bark());
                    });
                    [-0.78, 0.78].forEach(function (z) { pole(g, V(-1.38, 2, z), V(1.38, 2, z), 0.08, bark()); });
                    [-1.12, 1.12].forEach(function (x) { pole(g, V(x, 2.08, -0.98), V(x, 2.08, 0.98), 0.065, bark()); });
                },
                function (g) {
                    T.gable(g, 2.36, 1.75, 0.78, 0, 2.1, 0, 0xa65a3c, 0.2);
                    [-0.9, 0, 0.9].forEach(function (z) {
                        [-1, 1].forEach(function (s) { pole(g, V(s * 1.32, 2.02, z), V(0, 2.8, z), 0.04, bark()); });
                        pole(g, V(-0.62, 2.42, z), V(0.62, 2.42, z), 0.03, bark());
                    });
                },
                function (g) {
                    for (let k = 0; k < 4; k++) plank(g, 1.65, 0.055, 0.115, 0, 0.55, -0.17 + k * 0.13, 0, 0, 0, PALE);
                    for (let k = 0; k < 3; k++) plank(g, 1.65, 0.12, 0.045, 0, 0.74 + k * 0.15, -0.29 - k * 0.035, -0.22, 0, 0, PALE);
                    [-0.66, 0.66].forEach(function (x) {
                        pole(g, V(x, 0, 0.18), V(x, 0.77, 0.18), 0.045, bark()); pole(g, V(x, 0, -0.2), V(x, 1.14, -0.41), 0.045, bark());
                        pole(g, V(x, 0.49, -0.26), V(x, 0.49, 0.24), 0.04, bark()); plank(g, 0.1, 0.045, 0.58, x, 0.79, -0.04, 0, 0, 0, MID);
                    });
                    lathe(g, [[0.001, 0], [0.055, 0], [0.058, 0.17], [0.03, 0.215], [0.03, 0.25], [0.001, 0.25]], plain(0x2f7f86, 0.35), 0.4, 0.58, 0.05, 18);
                }
            ]
        },
        "harbour light": {
            parts: [
                function (g) {
                    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; boulder(g, k, between(0.35, 0.5), Math.cos(a) * 0.82, -0.1, Math.sin(a) * 0.82, k); }
                    const c = document.createElement("canvas"); c.width = 128; c.height = 256; const x = c.getContext("2d");
                    [["#f1ece1", 0, 90], ["#b83a2e", 90, 78], ["#f1ece1", 168, 88]].forEach(function (b) { x.fillStyle = b[0]; x.fillRect(0, b[1], 128, b[2]); });
                    for (let k = 0; k < 900; k++) { x.fillStyle = "rgba(70,55,40," + T.rnd() * 0.08 + ")"; x.fillRect(T.rnd() * 128, T.rnd() * 256, 1 + T.rnd() * 2, 3 + T.rnd() * 16); }
                    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
                    lathe(g, [[0.74, 0], [0.73, 0.08], [0.64, 0.5], [0.56, 1.0], [0.49, 1.55], [0.47, 1.75], [0.5, 1.84], [0.58, 1.9]], new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, envMapIntensity: 0.6 }), 0, 0, 0, 48);
                    plank(g, 0.34, 0.62, 0.06, 0, 0.36, 0.69, -0.17, 0, 0, 0x6d4a30);
                    [-0.19, 0.19].forEach(function (d) { plank(g, 0.06, 0.68, 0.08, d, 0.37, 0.69, -0.17, 0, 0, PALE); });
                    plank(g, 0.46, 0.07, 0.1, 0, 0.72, 0.64, -0.17, 0, 0, PALE);
                    put(g, new THREE.SphereGeometry(0.024, 10, 8), brass(), 0.1, 0.36, 0.73);
                    put(g, kit.softBox(0.6, 0.09, 0.32), rock(0xb0aca2), 0, 0.03, 0.88);
                    plank(g, 0.2, 0.25, 0.05, 0, 1.36, 0.51, -0.13, 0, 0, PALE); put(g, new THREE.PlaneGeometry(0.13, 0.18), plain(0x27343d, 0.1), 0, 1.36, 0.54, -0.13);
                },
                function (g) {
                    put(g, new THREE.CylinderGeometry(0.66, 0.62, 0.07, 40), iron(), 0, 1.94, 0);
                    for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; pole(g, V(Math.cos(a) * 0.63, 1.96, Math.sin(a) * 0.63), V(Math.cos(a) * 0.63, 2.2, Math.sin(a) * 0.63), 0.011, iron()); }
                    band(g, 0.63, 0.016, iron(), 0, 2.2, 0); band(g, 0.63, 0.01, iron(), 0, 2.08, 0);
                    const lens = []; for (let k = 0; k <= 16; k++) lens.push([0.12 + 0.1 * Math.sin(k / 16 * Math.PI) + (k % 2 ? 0.018 : 0), k * 0.029]);
                    lathe(g, lens, plain(0xffe9a8, 0.08, { emissive: 0xffd257, emissiveIntensity: 0.75 }), 0, 2.03, 0);
                    put(g, new THREE.CylinderGeometry(0.17, 0.2, 0.07, 24), brass(), 0, 2.01, 0);
                },
                function (g) {
                    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; pole(g, V(Math.cos(a) * 0.37, 1.97, Math.sin(a) * 0.37), V(Math.cos(a) * 0.37, 2.58, Math.sin(a) * 0.37), 0.015, iron()); }
                    put(g, new THREE.CylinderGeometry(0.36, 0.36, 0.58, 8, 1, true), glass(), 0, 2.28, 0).castShadow = false;
                    lathe(g, [[0.001, 0], [0.47, 0], [0.48, 0.045], [0.42, 0.1], [0.34, 0.2], [0.22, 0.31], [0.1, 0.38], [0.055, 0.42], [0.06, 0.48], [0.001, 0.5]], plain(RED, 0.42), 0, 2.57, 0, 40);
                    put(g, new THREE.SphereGeometry(0.06, 16, 12), brass(), 0, 3.1, 0); pole(g, V(0, 3.12, 0), V(0, 3.36, 0), 0.012, iron());
                }
            ],
            done: function (g) {
                turning(g, 0, 2.28, 0, "y", 0.7, function (w) {
                    [0, Math.PI].forEach(function (a) {
                        const geo = new THREE.CylinderGeometry(0.12, 0.75, 3.4, 24, 6, true), n = geo.attributes.position, col = [];
                        for (let i = 0; i < n.count; i++) { const f = Math.pow(n.getY(i) / 3.4 + 0.5, 1.6); col.push(f, f * 0.86, f * 0.5); }
                        geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
                        geo.translate(0, -1.75, 0); geo.rotateZ(Math.PI / 2); geo.rotateY(a + 0.5);
                        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
                        m.raycast = function () {}; w.add(m);
                    });
                });
            }
        },
        "well": {
            parts: [
                function (g) {
                    for (let row = 0; row < 4; row++) for (let k = 0; k < 14; k++) {
                        const a = (k + (row % 2) / 2) / 14 * TAU, r = 0.82 - row * 0.012;
                        put(g, kit.softBox(0.355 + between(-0.02, 0.012), 0.215 + between(-0.015, 0.01), 0.27 + between(-0.03, 0.03)), rock([0xb7b0a4, 0xa39c90, 0xc6bba8][(k * 5 + row * 3) % 3]), Math.cos(a) * r, 0.1 + row * 0.21, Math.sin(a) * r, 0, -a + Math.PI / 2 + between(-0.05, 0.05), between(-0.03, 0.03));
                    }
                    for (let k = 0; k < 11; k++) { const a = k / 11 * TAU; put(g, kit.softBox(0.45, 0.08, 0.38), rock(0xcfc6b4), Math.cos(a) * 0.8, 0.89, Math.sin(a) * 0.8, 0, -a + Math.PI / 2, between(-0.015, 0.015)); }
                    put(g, new THREE.CylinderGeometry(0.7, 0.7, 0.05, 32), plain(0x1c2a30, 1), 0, 0.5, 0);
                    put(g, new THREE.CircleGeometry(0.69, 32), T.water(0x2f7f98), 0, 0.6, 0, -Math.PI / 2).castShadow = false;
                },
                function (g) {
                    [-0.95, 0.95].forEach(function (x) { pole(g, V(x, 0, 0), V(x, 2.12, 0), 0.085, bark(), 0.075); [-1, 1].forEach(function (s) { pole(g, V(x, 1.7, 0), V(x, 2.14, s * 0.42), 0.035, bark()); }); pole(g, V(x, 2.14, -0.6), V(x, 2.14, 0.6), 0.05, bark()); });
                    // The ridge runs along the well, over both posts
                    const r = new THREE.Group(); T.gable(r, 1.3, 2.3, 0.52, 0, 2.16, 0, 0xa65a3c, 0.12); r.rotation.y = Math.PI / 2; g.add(r);
                },
                function (g) {
                    pole(g, V(-1.08, 1.6, 0), V(1.08, 1.6, 0), 0.075, wood(MID), 0.075);
                    for (let k = 0; k < 9; k++) band(g, 0.088, 0.017, plain(0xc9ab74, 1), -0.14 + k * 0.034, 1.6, 0, 0, Math.PI / 2);
                    pole(g, V(1.08, 1.6, 0), V(1.18, 1.6, 0), 0.02, iron()); pole(g, V(1.18, 1.6, 0), V(1.18, 1.32, 0.12), 0.02, iron()); pole(g, V(1.18, 1.32, 0.12), V(1.38, 1.32, 0.12), 0.028, wood(PALE));
                    pole(g, V(0.1, 1.55, 0.07), V(0.1, 1.42, 0.07), 0.016, plain(0xc9ab74, 1));
                    bucket(g, 0.1, 0.98, 0.07, 1);
                }
            ]
        },
        "treehouse": {
            base: function (g) {
                const t = T.grow(g, "leaf", 0.85, 0, -0.55, 0, 1); t.scale.set(0.85, 1.25, 0.85);
                pole(g, V(0, -0.1, -0.45), V(0, 1.75, -0.5), 0.34, bark(), 0.24);
                for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; pole(g, V(Math.cos(a) * 0.62, -0.08, -0.45 + Math.sin(a) * 0.62), V(Math.cos(a) * 0.14, 0.42, -0.45 + Math.sin(a) * 0.14), 0.085, bark(), 0.15); }
            },
            parts: [
                function (g) {
                    [-0.6, 0.6].forEach(function (z) { pole(g, V(-1.15, 1.2, z), V(1.15, 1.2, z), 0.06, bark()); });
                    for (let k = 0; k < 11; k++) plank(g, 0.195, 0.055, 1.62 + between(-0.04, 0.04), -1.02 + k * 0.204, 1.29, 0, 0, between(-0.012, 0.012), 0, k % 3 ? PALE : 0xbd9362);
                    [-1, 1].forEach(function (s) { pole(g, V(s * 0.12, 0.55, -0.3), V(s * 0.98, 1.18, 0.55), 0.05, bark()); pole(g, V(s * 0.12, 0.6, -0.5), V(s * 0.98, 1.18, -0.55), 0.05, bark()); });
                    T.ladder(g, V(-0.72, 0, 1.12), V(-0.72, 1.42, 0.8), 0.34);
                    const rail = function (a, b) { pole(g, V(a[0], 1.68, a[1]), V(b[0], 1.68, b[1]), 0.026, bark()); pole(g, V(a[0], 1.5, a[1]), V(b[0], 1.5, b[1]), 0.016, bark()); [a, b].forEach(function (p) { pole(g, V(p[0], 1.3, p[1]), V(p[0], 1.71, p[1]), 0.032, bark()); }); };
                    rail([-0.48, 0.76], [1.05, 0.76]); rail([1.05, 0.76], [1.05, -0.72]); rail([-1.05, 0.76], [-1.05, -0.72]);
                },
                function (g) { T.cabin(g, 1.5, 0.92, 1.0, 0, 1.31, -0.12, 0.52, 0xbd8f60, null, true); },
                function (g) { T.gable(g, 1.5, 1.0, 0.52, 0, 2.24, -0.12, 0x5f7f45, 0.17); }
            ]
        },
        "canoe": {
            base: function (g) {
                [-0.85, 0.85].forEach(function (x) {
                    [-1, 1].forEach(function (s) { pole(g, V(x - s * 0.2, 0, -0.52), V(x + s * 0.24, 0.72, -0.52), 0.045, bark()); pole(g, V(x - s * 0.2, 0, 0.52), V(x + s * 0.24, 0.72, 0.52), 0.045, bark()); });
                    pole(g, V(x, 0.36, -0.62), V(x, 0.36, 0.62), 0.05, bark());
                });
            },
            parts: [
                function (g) {
                    const L = 1.72, wide = function (t) { return 0.47 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.3)), 0.8); }, top = function (t) { return 0.93 + 0.27 * Math.pow(Math.abs(t), 3.2); }, low = function (t) { return 0.41 + 0.2 * Math.pow(Math.abs(t), 7); };
                    const skin = function (inset, m) {
                        const n = 48, c = 18, P = [], I = [], U = [];
                        for (let i = 0; i <= n; i++) for (let j = 0; j <= c; j++) {
                            const t = (i / n * 2 - 1) * (1 - inset * 0.3), u = j / c * 2 - 1, a = Math.abs(u);
                            P.push(t * L, low(t) + inset + (top(t) - low(t) - inset) * Math.pow(a, 2.6), Math.sign(u) * Math.pow(a, 0.75) * Math.max(0.004, wide(t) - inset));
                            U.push(j / c * 1.4, i / n * 2);
                        }
                        for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) { const a = i * (c + 1) + j, b = a + c + 1; if (inset) I.push(a, b, a + 1, b, b + 1, a + 1); else I.push(a, a + 1, b, b, a + 1, b + 1); }
                        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
                        return put(g, geo, m);
                    };
                    skin(0, plain(0xa93226, 0.32, { side: THREE.DoubleSide })); skin(0.025, wood(PALE));
                    [-1, 1].forEach(function (s) { const p = []; for (let k = 0; k <= 26; k++) { const t = k / 13 - 1; p.push(V(t * L, top(t) + 0.005, s * wide(t))); } put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 60, 0.027, 8), wood(MID)); });
                    for (let k = -6; k <= 6; k++) { const t = k / 8, p = []; for (let j = 0; j <= 14; j++) { const u = j / 7 - 1, a = Math.abs(u); p.push(V(t * L, low(t) + 0.035 + (top(t) - low(t) - 0.04) * Math.pow(a, 2.6), Math.sign(u) * Math.pow(a, 0.75) * (wide(t) - 0.03))); } put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 18, 0.014, 5), wood(MID)); }
                    [-1, 1].forEach(function (s) { flat(g, [[0, 0.02], [s * 0.02, 0.05], [-s * 0.3, -0.04], [-s * 0.3, -0.07]], 0.05, wood(DARK), s * L * 0.995, 1.2, -0.025); });
                },
                function (g) {
                    [-0.78, 0.78].forEach(function (x) {
                        [-0.13, 0.13].forEach(function (d) { plank(g, 0.045, 0.045, 0.82, x + d, 0.89, 0, 0, 0, 0, MID); });
                        [-0.2, 0.2].forEach(function (z) { plank(g, 0.26, 0.04, 0.045, x, 0.89, z, 0, 0, 0, MID); });
                        for (let k = 0; k < 7; k++) { plank(g, 0.24, 0.012, 0.03, x, 0.915, -0.165 + k * 0.055, 0, 0, 0, 0xe6cf9c); if (k < 5) plank(g, 0.03, 0.012, 0.4, x - 0.1 + k * 0.05, 0.92, 0, 0, 0, 0, 0xd8bd86); }
                    });
                    plank(g, 0.08, 0.04, 0.9, 0, 0.93, 0, 0, 0, 0, MID);
                },
                function (g) {
                    [[0.35, 0.12, 0xd9a441], [-0.35, -0.2, 0xd9a441]].forEach(function (q) {
                        const o = new THREE.Group();
                        pole(o, V(0, 0, 0), V(0, 1.15, 0), 0.022, wood(PALE), 0.022); pole(o, V(-0.07, 0, 0), V(0.07, 0, 0), 0.025, wood(PALE), 0.025);
                        const b = []; for (let k = 0; k <= 24; k++) { const a = k / 24 * TAU; b.push([Math.sin(a) * 0.115 * (1 - 0.18 * Math.cos(a)), 1.38 - Math.cos(a) * 0.3]); }
                        flat(o, b, 0.012, wood(q[2]), 0, 0, -0.006); plank(o, 0.03, 0.5, 0.034, 0, 1.33, 0, 0, 0, 0, PALE);
                        o.position.set(q[0], 0.03, 0.98); o.rotation.set(-0.42, 0, q[1]); g.add(o);
                    });
                }
            ]
        },
        "windmill": {
            parts: [
                function (g) {
                    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; put(g, kit.softBox(0.36, 0.26, 0.2), rock(k % 2 ? 0xb7b0a4 : 0xa39c90), Math.cos(a) * 0.84, 0.1, Math.sin(a) * 0.84, 0, -a + Math.PI / 2); }
                    lathe(g, [[0.84, 0.1], [0.78, 0.4], [0.68, 0.95], [0.58, 1.5], [0.52, 1.95], [0.56, 2.02]], plain(0xeee6d6, 0.95), 0, 0, 0, 44);
                    [0.75, 1.5].forEach(function (y, i) { band(g, i ? 0.585 : 0.72, 0.022, wood(DARK), 0, y, 0); });
                    plank(g, 0.38, 0.66, 0.06, 0, 0.4, 0.79, -0.17, 0, 0, 0x6d4a30); [-0.21, 0.21].forEach(function (x) { plank(g, 0.06, 0.74, 0.09, x, 0.42, 0.785, -0.17, 0, 0, PALE); }); plank(g, 0.52, 0.07, 0.11, 0, 0.8, 0.73, -0.17, 0, 0, PALE);
                    put(g, new THREE.SphereGeometry(0.024, 10, 8), brass(), 0.12, 0.4, 0.83); put(g, kit.softBox(0.6, 0.1, 0.3), rock(0xcfc6b4), 0, 0.02, 1.0);
                    [-1, 1].forEach(function (s) { const w = new THREE.Group(); plank(w, 0.24, 0.3, 0.05, 0, 0, 0, 0, 0, 0, PALE); put(w, new THREE.PlaneGeometry(0.17, 0.22), plain(0x3a4a52, 0.1), 0, 0, 0.032); plank(w, 0.018, 0.22, 0.03, 0, 0, 0.03, 0, 0, 0, PALE); plank(w, 0.17, 0.018, 0.03, 0, 0, 0.03, 0, 0, 0, PALE); w.position.set(s * 0.45, 1.15, 0.47); w.rotation.set(-0.12, s * 0.76, 0); g.add(w); });
                    const cap = kit.goalPiece(["cone", [0.66, 0.6], RED]); cap.position.y = 2.3; g.add(cap);
                    put(g, new THREE.SphereGeometry(0.05, 14, 10), brass(), 0, 2.64, 0);
                },
                function (g) {
                    pole(g, V(0, 1.86, 0.35), V(0, 1.86, 0.84), 0.075, wood(DARK), 0.075);
                    turning(g, 0, 1.86, 0.74, "z", -0.8, function (w) {
                        put(w, new THREE.CylinderGeometry(0.2, 0.2, 0.06, 28), wood(MID), 0, 0, 0, Math.PI / 2);
                        band(w, 0.2, 0.025, iron(), 0, 0, 0, 0);
                        for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; put(w, kit.softBox(0.05, 0.09, 0.06), wood(PALE), Math.sin(a) * 0.245, Math.cos(a) * 0.245, 0, 0, 0, -a); }
                        put(w, new THREE.CylinderGeometry(0.07, 0.09, 0.16, 18), iron(), 0, 0, 0.11, Math.PI / 2);
                    });
                },
                function (g) {
                    turning(g, 0, 1.86, 0.87, "z", -0.8, function (w) {
                        const cloth = plain(0xf3ead6, 0.95, { side: THREE.DoubleSide });
                        for (let k = 0; k < 4; k++) {
                            const s = new THREE.Group();
                            pole(s, V(0, 0, 0), V(0, 1.32, 0), 0.034, wood(DARK), 0.022);
                            for (let j = 0; j < 9; j++) plank(s, 0.32, 0.02, 0.022, 0.13, 0.32 + j * 0.118, 0.005, 0, 0, 0, MID);
                            [0.145, 0.285].forEach(function (x) { plank(s, 0.02, 0.98, 0.022, x, 0.79, 0.005, 0, 0, 0, MID); });
                            const geo = new THREE.PlaneGeometry(0.27, 0.95, 6, 10), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.cos(p.getX(i) / 0.27 * Math.PI)); geo.computeVertexNormals();
                            put(s, geo, cloth, 0.15, 0.79, 0.018); s.rotation.z = k * Math.PI / 2 + 0.35; w.add(s);
                        }
                        put(w, new THREE.SphereGeometry(0.075, 16, 12), iron(), 0, 0, 0.03);
                    });
                }
            ]
        },
        "water wheel": {
            base: creek,
            parts: [
                function (g) {
                    [-0.42, 0.74].forEach(function (z) {
                        [-1, 1].forEach(function (s) { pole(g, V(s * 0.72, -0.1, z), V(s * 0.05, 1.5, z), 0.075, bark(), 0.06); boulder(g, 2, 0.3, s * 0.76, -0.08, z, s); });
                        pole(g, V(-0.46, 0.55, z), V(0.46, 0.55, z), 0.045, bark());
                        plank(g, 0.3, 0.16, 0.14, 0, 1.42, z, 0, 0, 0, DARK);
                    });
                    pole(g, V(0, 1.42, -0.6), V(0, 1.42, 0.92), 0.05, iron(), 0.05);
                },
                function (g) {
                    turning(g, 0, 1.42, 0.16, "z", -0.55, function (w) {
                        [-0.24, 0.24].forEach(function (z) {
                            for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; plank(w, 0.43, 0.14, 0.05, Math.sin(a) * 1.02, Math.cos(a) * 1.02, z, 0, 0, -a, k % 2 ? MID : 0x9a6f45); }
                            for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; plank(w, 0.075, 0.95, 0.045, Math.sin(a) * 0.5, Math.cos(a) * 0.5, z, 0, 0, -a, PALE); }
                            band(w, 0.17, 0.03, iron(), 0, 0, z, 0);
                        });
                        put(w, new THREE.CylinderGeometry(0.16, 0.16, 0.6, 20), wood(DARK), 0, 0, 0, Math.PI / 2);
                    });
                },
                function (g) {
                    turning(g, 0, 1.42, 0.16, "z", -0.55, function (w) {
                        for (let k = 0; k < 12; k++) {
                            const s = new THREE.Group();
                            plank(s, 0.035, 0.3, 0.44, 0, 1.1, 0, 0, 0, -0.35, 0xc08b52); plank(s, 0.24, 0.035, 0.44, 0.1, 0.98, 0, 0, 0, 0.12, 0xc08b52);
                            [-0.21, 0.21].forEach(function (z) { flat(s, [[-0.05, 1.24], [0.21, 0.98], [-0.02, 0.95]], 0.012, wood(0xc08b52), 0, 0, z - 0.006); });
                            s.rotation.z = -k / 12 * TAU; w.add(s);
                        }
                    });
                }
            ],
            done: function (g) { T.mist(g, 0, 0.12, 0.3, 6, 0.26, 0.4); }
        },
        "weather station": {
            base: function (g) {
                const s = kit.stone(0xb9b4aa, 1.05, 2); s.position.y = -0.12; s.scale.y = 0.6; g.add(s);
                T.grow(g, "grass", 0.5, -1.35, 0.3); T.grow(g, "grass", 0.45, 1.25, -0.3);
            },
            parts: [
                function (g) {
                    const white = plain(0xf2f0ea, 0.6), slat = function (w, x, y, z, ry, lean) { const o = put(g, kit.softBox(w, 0.075, 0.02), white, x, y, z); o.rotation.order = "YXZ"; o.rotation.set(lean, ry, 0); };
                    four(0.34, 0.25).forEach(function (c) { pole(g, V(c[0], 0, c[1]), V(c[0], 1.78, c[1]), 0.034, white, 0.034); });
                    [-1, 1].forEach(function (s) { pole(g, V(s * 0.34, 0.3, -0.25), V(s * 0.34, 0.95, 0.25), 0.02, white); });
                    for (let k = 0; k < 11; k++) { const y = 1.08 + k * 0.063; slat(0.66, 0, y, -0.25, Math.PI, 0.6); slat(0.48, 0.34, y, 0, Math.PI / 2, 0.6); slat(0.48, -0.34, y, 0, -Math.PI / 2, 0.6); }
                    put(g, kit.softBox(0.76, 0.04, 0.58), white, 0, 1.02, 0); put(g, kit.softBox(0.88, 0.05, 0.7), white, 0, 1.83, 0, 0.06); put(g, kit.softBox(0.74, 0.04, 0.56), white, 0, 1.77, 0);
                    // Both doors stand open, so the thermometer can be seen
                    [-1, 1].forEach(function (s) { for (let k = 0; k < 10; k++) slat(0.3, s * 0.45, 1.11 + k * 0.063, 0.36, s * 0.9, 0.6); });
                    plank(g, 0.24, 0.62, 0.03, 0, 1.39, -0.14, 0, 0, 0, 0xe2c79a); put(g, kit.softBox(0.14, 0.56, 0.02), white, 0, 1.39, -0.115);
                    const red = plain(0xc62a20, 0.25, { emissive: 0x7a1208, emissiveIntensity: 0.4 });
                    put(g, new THREE.CylinderGeometry(0.014, 0.014, 0.3, 10), red, 0, 1.33, -0.095); put(g, new THREE.SphereGeometry(0.036, 16, 12), red, 0, 1.175, -0.09);
                    put(g, new THREE.CylinderGeometry(0.02, 0.02, 0.44, 12), glass(), 0, 1.41, -0.09).castShadow = false;
                    for (let k = 0; k < 9; k++) put(g, kit.softBox(k % 2 ? 0.025 : 0.04, 0.006, 0.006), plain(0x222222, 0.8), 0.045, 1.24 + k * 0.045, -0.1);
                },
                function (g) {
                    pole(g, V(0, 1.85, 0), V(0, 2.72, 0), 0.026, plain(0x9aa3aa, 0.35, { metalness: 0.7 }), 0.02);
                    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { pole(g, V(0, 2.36, 0), V(d[0] * 0.2, 2.36, d[1] * 0.2), 0.011, iron()); put(g, new THREE.SphereGeometry(0.024, 10, 8), brass(), d[0] * 0.21, 2.36, d[1] * 0.21); });
                    const v = new THREE.Group(), gold = plain(0xd99a2b, 0.35, { metalness: 0.45 });
                    pole(v, V(-0.5, 0, 0), V(0.42, 0, 0), 0.017, gold, 0.017); flat(v, [[0.62, 0], [0.36, 0.12], [0.41, 0], [0.36, -0.12]], 0.012, gold, 0, 0, -0.006); flat(v, [[-0.3, 0], [-0.44, 0.17], [-0.68, 0.17], [-0.56, 0], [-0.68, -0.17], [-0.44, -0.17]], 0.012, gold, 0, 0, -0.006); put(v, new THREE.SphereGeometry(0.045, 16, 12), gold, 0, 0.02, 0);
                    merge(v); v.position.set(0, 2.74, 0); v.userData.live = true; g.add(v);
                    kit.movers.push(function (now) { if (kit.goalDone) v.rotation.y = Math.sin(now * 0.7) * 0.6 + Math.sin(now * 1.7) * 0.2; });
                    turning(g, 0, 2.17, 0, "y", 4, function (w) { for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, x = Math.cos(a) * 0.23, z = Math.sin(a) * 0.23; pole(w, V(0, 0, 0), V(x, 0, z), 0.009, iron()); put(w, new THREE.SphereGeometry(0.062, 16, 8, 0, TAU, 0, Math.PI / 2), plain(0xc62a20, 0.4, { side: THREE.DoubleSide }), x, 0, z, Math.PI / 2, 0, a); } });
                },
                function (g) {
                    plank(g, 0.12, 1.25, 0.12, 0.95, 0.56, 0.25, 0, 0, 0, MID); plank(g, 0.16, 0.05, 0.16, 0.95, 1.2, 0.25, 0, 0, 0, DARK);
                    [0.88, 1.1].forEach(function (y) { band(g, 0.115, 0.014, iron(), 0.95, y, 0.42); });
                    put(g, new THREE.CylinderGeometry(0.1, 0.1, 0.62, 24), glass(), 0.95, 1.06, 0.42).castShadow = false;
                    put(g, new THREE.CylinderGeometry(0.084, 0.084, 0.27, 24), plain(0x2f8fd0, 0.1), 0.95, 0.9, 0.42); put(g, new THREE.CylinderGeometry(0.115, 0.115, 0.04, 24), iron(), 0.95, 0.75, 0.42);
                    lathe(g, [[0.03, 0], [0.105, 0.03], [0.165, 0.15], [0.175, 0.15], [0.115, 0.02]], brass(), 0.95, 1.35, 0.42, 28);
                    for (let k = 0; k < 9; k++) put(g, kit.softBox(k % 2 ? 0.03 : 0.055, 0.008, 0.006), plain(0xffffff, 0.8), 0.95, 0.82 + k * 0.055, 0.523);
                }
            ]
        },
        "butterfly garden": {
            parts: [
                function (g) {
                    for (let k = 0; k < 3; k++) {
                        [-0.6, 0.6].forEach(function (z) { plank(g, 2.4, 0.155, 0.06, 0, 0.08 + k * 0.162, z, 0, 0, between(-0.004, 0.004), k % 2 ? MID : 0xb98a59); });
                        [-1.2, 1.2].forEach(function (x) { plank(g, 1.24, 0.155, 0.06, x, 0.08 + k * 0.162, 0, 0, Math.PI / 2, 0, k % 2 ? 0xb98a59 : MID); });
                    }
                    four(1.17, 0.57).forEach(function (c) { plank(g, 0.11, 0.62, 0.11, c[0], 0.28, c[1], 0, 0, 0, DARK); });
                    const geo = new THREE.PlaneGeometry(2.34, 1.16, 46, 24), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, between(0, 0.045) + 0.05 * Math.cos(p.getX(i) * 1.2) * Math.cos(p.getY(i) * 2)); geo.computeVertexNormals();
                    put(g, geo, plain(0x3b2819, 1), 0, 0.42, 0, -Math.PI / 2);
                    const leaf = plain(0x4c8a38, 0.7);
                    for (let k = 0; k < 9; k++) sprig(g, -1 + k * 0.25, 0.44, (k % 2 ? 0.42 : 0.3) + between(-0.05, 0.05), 0.09, leaf);
                },
                function (g) {
                    const kinds = [["daisy", 0xf0609a], ["tulip", 0xf2b722], ["daisy", 0x9a5fd0], ["tulip", 0xe8622f], ["daisy", 0xfaf6ec], ["tulip", 0xd8375c]];
                    for (let k = 0; k < 15; k++) { const q = kinds[k % 6]; flower(g, -1.02 + k * 0.146, 0.44, (k % 3 - 1) * 0.3 + between(-0.06, 0.06), between(0.42, 0.78) + (k % 3 === 0 ? 0.12 : 0), q[0], q[1]); }
                },
                function (g) {
                    plank(g, 0.09, 1.75, 0.09, 0, 1.05, -0.42, 0, 0, 0, MID);
                    plank(g, 0.5, 0.8, 0.32, 0, 2.2, -0.42, 0, 0, 0, 0x6fa7b8);
                    [-0.13, 0, 0.13].forEach(function (x) { put(g, kit.softBox(0.045, 0.42, 0.02), plain(0x1d1712, 1), x, 2.24, -0.257); });
                    plank(g, 0.6, 0.05, 0.46, 0, 1.79, -0.38, 0, 0, 0, PALE);
                    flat(g, [[-0.25, 0], [0.25, 0], [0, 0.24]], 0.3, wood(0x6fa7b8), 0, 2.59, -0.57);
                    T.gable(g, 0.5, 0.34, 0.24, 0, 2.6, -0.42, 0xa65a3c, 0.09);
                }
            ],
            done: function (g) {
                const sh = new THREE.Shape(); sh.moveTo(0, 0.02); sh.bezierCurveTo(0.03, 0.14, 0.17, 0.17, 0.16, 0.07); sh.bezierCurveTo(0.16, 0.02, 0.08, 0.01, 0.06, 0); sh.bezierCurveTo(0.14, -0.02, 0.11, -0.13, 0.05, -0.1); sh.bezierCurveTo(0.02, -0.08, 0, -0.04, 0, 0.02);
                const wing = new THREE.ShapeGeometry(sh, 8);
                [0xf08a24, 0x4d8fe0, 0xf2cf3a, 0xd765a8, 0xf08a24].forEach(function (hex, i) {
                    const b = new THREE.Group(), m = plain(hex, 0.7, { side: THREE.DoubleSide }), L = put(b, wing, m), R = put(b, wing, m);
                    put(b, new THREE.SphereGeometry(0.012, 8, 8), plain(0x1d1712, 0.9)).scale.set(1, 6, 1);
                    b.userData.live = true; b.rotation.x = -0.9; g.add(b);
                    kit.movers.push(function (now) {
                        const t = now * 0.5 + i * 2.1, f = 0.25 + Math.abs(Math.sin(now * 9 + i)) * 1.0;
                        L.rotation.y = -f; R.rotation.y = Math.PI + f;
                        b.position.set(Math.sin(t) * 1.1, 1.65 + Math.sin(t * 1.7 + i) * 0.35 + i * 0.09, 0.35 + Math.cos(t * 1.3) * 0.45);
                        b.rotation.z = Math.cos(t) * 0.7;
                    });
                });
            }
        },
        "telescope": {
            parts: [
                function (g) {
                    const top = V(0, 1.42, 0), feet = [V(-0.72, 0, 0.42), V(0.72, 0, 0.42), V(0, 0, -0.78)], mid = feet.map(function (f) { return f.clone().lerp(top, 0.42); });
                    feet.forEach(function (f, i) {
                        const m = f.clone().lerp(top, 0.5), side = V(-f.z, 0, f.x).normalize().multiplyScalar(0.045);
                        pole(g, m.clone().add(side), top.clone().add(side), 0.028, wood(MID), 0.028); pole(g, m.clone().sub(side), top.clone().sub(side), 0.028, wood(MID), 0.028);
                        pole(g, f, f.clone().lerp(top, 0.66), 0.034, wood(DARK), 0.034); pole(g, f.clone().setY(-0.04), f.clone().lerp(top, 0.06), 0.02, brass(), 0.042);
                        put(g, new THREE.SphereGeometry(0.058, 14, 10), brass(), m.x, m.y, m.z);
                        pole(g, mid[i], V(0, mid[i].y, 0), 0.014, brass(), 0.014);
                    });
                    put(g, new THREE.CylinderGeometry(0.17, 0.17, 0.02, 28), wood(PALE), 0, mid[0].y + 0.02, 0);
                    lathe(g, [[0.001, 0], [0.15, 0], [0.16, 0.05], [0.08, 0.1], [0.06, 0.26], [0.001, 0.26]], brass(), 0, 1.38, 0, 28);
                },
                function (g) {
                    aimed(g, function (o) {
                        const navy = plain(0x24407a, 0.28);
                        lathe(o, [[0.001, -0.82], [0.13, -0.82], [0.14, -0.78], [0.14, -0.35], [0.2, -0.22], [0.22, 0.7], [0.2, 0.7]], navy, 0, 0, 0, 40);
                        [[-0.78, 0.146], [-0.36, 0.15], [-0.2, 0.213], [0.66, 0.227]].forEach(function (b) { put(o, new THREE.CylinderGeometry(b[1], b[1], 0.05, 40), brass(), 0, b[0], 0); });
                        put(o, new THREE.CylinderGeometry(0.232, 0.232, 0.15, 40), iron(), 0, 0, 0);
                        [-1, 1].forEach(function (s) { put(o, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 18), brass(), 0, 0, s * 0.245, Math.PI / 2); });
                    });
                    [-1, 1].forEach(function (s) { pole(g, V(0, 1.6, 0), V(0, 1.86, s * 0.26), 0.032, brass(), 0.03); });
                },
                function (g) {
                    aimed(g, function (o) {
                        put(o, new THREE.CylinderGeometry(0.265, 0.25, 0.3, 40, 1, true), plain(0x24407a, 0.28, { side: THREE.DoubleSide }), 0, 0.84, 0);
                        band(o, 0.265, 0.02, brass(), 0, 0.99, 0); band(o, 0.252, 0.016, brass(), 0, 0.7, 0);
                        put(o, new THREE.SphereGeometry(0.42, 32, 10, 0, TAU, 0, 0.62), plain(0x7fc4e4, 0.03, { emissive: 0x1c5a80, emissiveIntensity: 0.35 }), 0, 0.5, 0);
                        put(o, new THREE.CylinderGeometry(0.07, 0.07, 0.24, 22), brass(), 0, -0.92, 0); put(o, new THREE.CylinderGeometry(0.095, 0.06, 0.1, 22), plain(0x15181c, 0.5), 0, -1.06, 0);
                        // The small finder scope on top
                        put(o, new THREE.CylinderGeometry(0.045, 0.036, 0.52, 18), iron(), -0.29, -0.02, 0); [-0.14, 0.12].forEach(function (y) { pole(o, V(-0.16, y, 0), V(-0.29, y, 0), 0.014, brass()); }); put(o, new THREE.CylinderGeometry(0.052, 0.052, 0.05, 18), brass(), -0.29, 0.25, 0);
                        put(o, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 16), brass(), 0, -0.6, 0.16, Math.PI / 2);
                    });
                }
            ],
            done: function (g) {
                const s = new THREE.SpriteMaterial({ map: kit.sparkle(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
                const list = []; for (let i = 0; i < 6; i++) { const o = new THREE.Sprite(s.clone()); o.raycast = function () {}; o.position.set(1.0 + Math.sin(i * 2.3) * 0.5, 2.6 + (i % 3) * 0.28, Math.cos(i * 1.9) * 0.4); g.add(o); list.push(o); }
                kit.movers.push(function (now) { list.forEach(function (o, i) { const f = 0.5 + 0.5 * Math.sin(now * 1.8 + i * 1.7); o.scale.setScalar(0.1 + f * 0.16); o.material.opacity = 0.35 + f * 0.65; }); });
            }
        }
    };

    // The tube points up at the sky from the top of the tripod
    function aimed(g, fill) { const o = new THREE.Group(); fill(o); o.position.set(0, 1.86, 0); o.rotation.z = -0.95; g.add(o); }
    function bucket(g, x, y, z, s) {
        const n = 16;
        for (let k = 0; k < n; k++) { const a = k / n * TAU, o = put(g, kit.softBox(0.086 * s, 0.36 * s, 0.026 * s), wood(k % 2 ? PALE : 0xb98a59), x + Math.cos(a) * 0.195 * s, y + 0.18 * s, z + Math.sin(a) * 0.195 * s); o.rotation.order = "YXZ"; o.rotation.set(0.1, -a + Math.PI / 2, 0); }
        [[0.07, 0.197], [0.28, 0.217]].forEach(function (b) { band(g, b[1] * s, 0.012 * s, iron(), x, y + b[0] * s, z); });
        put(g, new THREE.CylinderGeometry(0.19 * s, 0.17 * s, 0.03, 20), T.water(0x2f7f98), x, y + 0.27 * s, z);
        put(g, new THREE.TorusGeometry(0.205 * s, 0.011 * s, 8, 26, Math.PI), iron(), x, y + 0.34 * s, z).scale.y = 0.62;
    }
    function sprig(g, x, y, z, s, m) { for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + x * 5, o = put(g, new THREE.SphereGeometry(s, 10, 6), m, x + Math.cos(a) * s * 0.7, y + s * 0.5, z + Math.sin(a) * s * 0.7); o.rotation.order = "YXZ"; o.rotation.set(0, -a, 0.6); o.scale.set(1, 0.12, 0.42); } }
    function flower(g, x, y, z, h, kind, hex) {
        const green = plain(0x4c8a38, 0.7), lean = between(-0.07, 0.07), top = V(x + lean, y + h, z + 0.05);
        put(g, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(x, y, z), V(x, y + h * 0.6, z), top), 8, 0.014, 6), green);
        [0.25, 0.45].forEach(function (f, k) { const a = x * 9 + k * 2.6, o = put(g, new THREE.SphereGeometry(0.13, 10, 6), green, x + Math.cos(a) * 0.09, y + h * f, z + Math.sin(a) * 0.09); o.rotation.order = "YXZ"; o.rotation.set(0, -a, 0.75); o.scale.set(1, 0.08, 0.32); });
        const head = new THREE.Group(), petal = plain(hex, 0.65);
        if (kind === "tulip") {
            for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, r = k % 2 ? 0.042 : 0.055, o = put(head, new THREE.SphereGeometry(0.1, 10, 7), petal, Math.cos(a) * r, 0.085, Math.sin(a) * r); o.rotation.order = "YXZ"; o.rotation.set(0, -a, -0.12); o.scale.set(0.42, 1.05, 0.72); }
        } else {
            for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 12; k++) { const a = (k + ring / 2) / 12 * TAU, r = 0.105 - ring * 0.02, o = put(head, new THREE.SphereGeometry(0.072 - ring * 0.01, 8, 4), petal, Math.cos(a) * r, ring * 0.014, Math.sin(a) * r); o.rotation.order = "YXZ"; o.rotation.set(0, -a, 0.12 + ring * 0.15); o.scale.set(1, 0.16, 0.36); }
            put(head, new THREE.SphereGeometry(0.055, 16, 10), plain(0xe8a820, 0.9), 0, 0.02, 0).scale.y = 0.6;
        }
        head.position.copy(top); head.rotation.set(kind === "tulip" ? 0.08 : 0.75, 0, -lean * 2); g.add(head);
    }

    let sparkleMap = null;
    kit.sparkle = function () {
        if (sparkleMap) return sparkleMap;
        const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
        const r = x.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, "rgba(255,250,225,1)"); r.addColorStop(0.18, "rgba(255,235,170,0.65)"); r.addColorStop(1, "rgba(255,220,120,0)");
        x.fillStyle = r; x.fillRect(0, 0, 64, 64); x.fillStyle = "rgba(255,250,225,0.9)"; x.beginPath(); x.moveTo(32, 2); x.lineTo(35, 32); x.lineTo(32, 62); x.lineTo(29, 32); x.fill(); x.beginPath(); x.moveTo(2, 32); x.lineTo(32, 29); x.lineTo(62, 32); x.lineTo(32, 35); x.fill();
        return (sparkleMap = kit.keep(new THREE.CanvasTexture(c)));
    };

    // A see-through blue copy that shows where a part will go
    function outlineOf(real) {
        const g = real.clone(true), solid = new THREE.MeshBasicMaterial({ colorWrite: false }), blue = new THREE.MeshLambertMaterial({ color: 0x2f6fe0, emissive: 0x1747b0, emissiveIntensity: 0.7, transparent: true, opacity: 0.52, depthWrite: false });
        const list = [];
        g.traverse(function (o) { if (o.isMesh) list.push(o); });
        list.forEach(function (o) {
            // The first copy only blocks what is behind it, so the blue stays even
            const back = o.clone(false);
            back.material = solid; back.renderOrder = 1; back.castShadow = back.receiveShadow = false;
            o.material = blue; o.renderOrder = 2; o.castShadow = o.receiveShadow = false;
            o.parent.add(back);
        });
        return g;
    }

    // Returns nothing when there is no detailed build, so the simple shapes are used
    kit.goalBuild = function (goal) {
        const b = builds[goal.thing];
        if (!b || b.parts.length !== goal.parts.length) return null;
        const make = function (fill) { const g = new THREE.Group(); if (fill) fill(g); merge(g); return g; };
        T.reseed(goal.thing.length * 31 + 7);
        return {
            base: make(b.base),
            parts: b.parts.map(function (fill) { const real = make(fill); return { real: real, outline: outlineOf(real) }; }),
            done: make(b.done)
        };
    };
})();
