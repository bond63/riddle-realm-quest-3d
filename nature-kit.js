/* ============================================================================
   THE RIDDLE REALM QUEST 3D — NATURE KIT
   File: nature-kit.js
   Loads the photo textures and 3D models in assets/ and builds the scenery:
   sky, ground, water, mountains, trees, grass, rocks, the explorer and animals.
   world3d.js decides where things go; this file decides how they look.
   If the files cannot load, world3d.js keeps using its simple built-in shapes.
   Where every picture and model came from: docs/art-credits.md
   ============================================================================ */
(function () {
    "use strict";
    if (typeof THREE === "undefined") return;

    /* The world is lit the way a camera sees light, so plain "web" colours are
       converted once, here, whenever a colour is made from a code like 0x3b7a42. */
    const setHexPlain = THREE.Color.prototype.setHex;
    const setStylePlain = THREE.Color.prototype.setStyle;
    THREE.Color.prototype.setHex = function (hex) { return setHexPlain.call(this, hex).convertSRGBToLinear(); };
    THREE.Color.prototype.setStyle = function (style) {
        setStylePlain.call(this, style);
        return style && style[0] === "#" ? this.convertSRGBToLinear() : this;
    };
    // Fog is added after that conversion, so it needs the plain colour
    function plainColour(hex) { return setHexPlain.call(new THREE.Color(), hex); }

    const touch = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
    const CHOICE_KEY = "riddle_realm_quality", HIGH_KEY = "riddle_realm_runs_high";
    function stored(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
    // Where Auto begins. A touch screen says nothing about speed, and iPads do not report
    // their memory, so unknown devices start at Balanced and the speed readings decide.
    function firstLevel() {
        const memory = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0;
        if ((memory && memory <= 4) || (cores && cores <= 2)) return 1;
        const ranHigh = stored(HIGH_KEY);      // "1" it managed High last time, "0" it did not
        if (ranHigh) return ranHigh === "1" ? 0 : 1;
        if (memory >= 8) return 0;
        return touch ? 1 : 0;
    }
    const savedChoice = { high: 0, balanced: 1, light: 4 }[stored(CHOICE_KEY)];
    let level = savedChoice === undefined ? firstLevel() : savedChoice, loaded = false;
    let lite = level > 0;              // true: build the realm with fewer plants

    const TEXTURES = {
        grassGround: "ground-grass.webp", redGround: "ground-red.webp", sandGround: "ground-sand.webp", snowGround: "ground-snow.webp",
        groundNormal: "ground-grass-normal.webp", path: "path.webp", pathNormal: "path-normal.webp",
        rock: "rock.webp", rockNormal: "rock-normal.webp", cliff: "cliff.webp", cliffNormal: "cliff-normal.webp",
        bark: "bark.webp", barkNormal: "bark-normal.webp", palmBark: "palm-bark.webp", wood: "wood.webp",
        fir: "fir-bough.webp", leaf: "leaf-cluster.webp", fern: "fern-frond.webp", grass: "grass-tuft.webp", flowers: "flowers.webp",
        water: "water-normal.webp", skyClouds: "sky-clouds.jpg", skyClear: "sky-clear.jpg"
    };
    const MODELS = ["explorer", "deer", "stag", "fox", "rock-a", "rock-b", "rocks-moss", "stump", "log"];

    /* How each realm is dressed. tint: ground colour. grass: [amount, colour].
       trees: how many of each kind. snow: height where mountain snow begins. */
    const LOOKS = {
        "Whispering Cedar Valley": { ground: "grassGround", tint: 0xffffff, grass: [1, 0xffffff], trees: { fir: 5, leaf: 3 }, flowers: 1, ferns: 0.6, rock: 0xffffff, snow: 17 },
        "Limestone Gorge": { ground: "redGround", tint: 0xfff0dc, grass: [0.35, 0xe8c56a], trees: { leaf: 2, fir: 1 }, leafTint: 0xc9d08a, treeAmount: 0.35, rocks: 2, rock: 0xffe9cc, mesa: true, sky: "skyClear", skyTint: 0xffe6c8 },
        "Emerald Kelp Coast": { ground: "sandGround", tint: 0xffffff, grass: [0.4, 0xc9dc8a], trees: { palm: 5, leaf: 2 }, ferns: 0.3, rock: 0xf4ead8, green: true },
        "Sunstone Canyon": { ground: "redGround", tint: 0xffb488, grass: [0.22, 0xe0b45a], trees: { leaf: 1 }, leafTint: 0xb8b06a, treeAmount: 0.2, rocks: 2.4, rock: 0xff9d6c, mesa: true, sky: "skyClear", skyTint: 0xffdcc0 },
        "Redwood Canopy": { ground: "grassGround", tint: 0xc2c49a, grass: [0.7, 0xc4d8a0], trees: { fir: 7, leaf: 1 }, treeScale: 1.5, treeAmount: 1.3, flowers: 0.3, ferns: 1.6, rock: 0xe6e2d6, snow: 99, green: true },
        "Glacier Meltwater Pass": { ground: "snowGround", tint: 0xffffff, grass: [0.12, 0xd8d2a8], trees: { fir: 1 }, treeAmount: 0.8, frost: 0.55, rock: 0xe8eef6, snow: 4 },
        "Amber Prairie": { ground: "grassGround", tint: 0xffd07a, grass: [1.5, 0xf2c45c], trees: { leaf: 1 }, leafTint: 0xf0b45a, gain: [2.3, 1.25, 0.6], treeAmount: 0.4, flowers: 0.9, rock: 0xffe8c4, hills: true, skyTint: 0xfff2dc },
        "Basalt Waterfall Ridge": { ground: "sandGround", tint: 0x9a9284, grass: [0.8, 0xb4d488], trees: { fir: 3, leaf: 2 }, ferns: 0.9, rocks: 1.8, rock: 0x7c8088, green: true },
        "Alpine Research Station": { ground: "path", tint: 0xe6e8ea, grass: [0.5, 0xd2d49a], trees: { fir: 1 }, treeAmount: 0.6, frost: 0.15, flowers: 0.6, rocks: 2, rock: 0xf0f2f6, snow: 9 },
        "Rainforest Canopy Expedition": { ground: "grassGround", tint: 0xb4d49a, grass: [0.8, 0xb8e89a], trees: { leaf: 5, palm: 3 }, treeScale: 1.25, treeAmount: 1.4, flowers: 0.5, ferns: 2, rock: 0xd8e4d0, green: true },
        "Glacier Summit Expedition": { ground: "snowGround", tint: 0xffffff, grass: [0, 0xffffff], trees: { fir: 1 }, treeAmount: 0.45, frost: 0.75, rocks: 1.4, rock: 0xe6eefa, snow: 1, sky: "skyClear" }
    };

    const kit = { ready: false, lite: lite, choice: savedChoice === undefined ? "auto" : stored(CHOICE_KEY), tex: {}, models: {}, looks: LOOKS, movers: [] };
    const shared = new Set();          // textures kept in memory between realms
    const time = { value: 0 };         // drives the wind
    let geoCache = {}, matCache = {}, envCache = {};
    let actors = [], seeThrough = [], followers = [], thinning = [], smallPlants = [];

    /* ---------- loading ---------- */
    // A test copy of the game can carry the files inside the page in NATURE_KIT_FILES
    function fileUrl(path) { return (window.NATURE_KIT_FILES && window.NATURE_KIT_FILES[path]) || "assets/" + path; }

    kit.load = function () {
        const texLoader = new THREE.TextureLoader();
        const jobs = Object.keys(TEXTURES).map(function (key) {
            return new Promise(function (ok, fail) {
                texLoader.load(fileUrl("textures/" + TEXTURES[key]), function (t) {
                    t.wrapS = t.wrapT = /fir|leaf|fern|grass$|flowers|sky/.test(key) ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
                    if (!/ormal|water/.test(key)) t.encoding = THREE.sRGBEncoding;
                    t.anisotropy = lite ? 2 : 8;
                    kit.tex[key] = t;
                    shared.add(t);
                    ok();
                }, undefined, fail);
            });
        });
        const loader = new THREE.GLTFLoader();
        loader.setMeshoptDecoder(window.MeshoptDecoder);
        MODELS.forEach(function (name) {
            jobs.push(fetch(fileUrl("models/" + name + ".glb")).then(function (r) {
                if (!r.ok && r.status) throw new Error(name + " " + r.status);
                return r.arrayBuffer();
            }).then(function (buf) {
                return new Promise(function (ok, fail) { loader.parse(buf, "", function (g) { kit.models[name] = g; keepTextures(g.scene); ok(); }, fail); });
            }));
        });
        return Promise.all(jobs).then(function () { loaded = kit.ready = true; });
    };
    function keepTextures(root) {
        root.traverse(function (o) {
            if (o.material) [o.material.map, o.material.normalMap].forEach(function (t) { if (t) { shared.add(t); t.anisotropy = 4; } });
        });
    }
    kit.isShared = function (t) { return shared.has(t); };

    /* ---------- small helpers ---------- */
    let seed = 1;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function between(a, b) { return a + (b - a) * rnd(); }
    function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
    function noise(x, z) {
        const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
        const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
        return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v;
    }
    function fbm(x, z, n) { let a = 0.5, s = 0; for (let i = 0; i < (n || 4); i++) { s += a * noise(x, z); x = x * 2.03 + 17.1; z = z * 2.03 + 9.2; a *= 0.5; } return s; }
    kit.noise = fbm;
    function cached(key, make) { return geoCache[key] || (geoCache[key] = make()); }

    // Collects points and triangles, then turns them into one shape
    function builder() {
        const p = [], n = [], u = [], c = [], idx = [];
        return {
            vert: function (pos, nor, uv, shade) { p.push(pos.x, pos.y, pos.z); n.push(nor.x, nor.y, nor.z); u.push(uv[0], uv[1]); const s = shade === undefined ? 1 : shade; c.push(s, s, s); return p.length / 3 - 1; },
            tri: function (a, b, d) { idx.push(a, b, d); },
            done: function () {
                const g = new THREE.BufferGeometry();
                g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
                g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
                g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2));
                g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
                g.setIndex(idx);
                return g;
            }
        };
    }
    const V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
    const UP = V(0, 1, 0);

    /* ---------- leaf and grass material: see-through edges, sways in the wind ---------- */
    function leafMaterial(tex, opts) {
        const o = opts || {};
        const m = new THREE.MeshLambertMaterial({ map: tex, color: o.color === undefined ? 0xffffff : o.color, side: THREE.DoubleSide, vertexColors: true, alphaTest: 0.4 });
        m.onBeforeCompile = function (s) {
            s.uniforms.uTime = time;
            s.vertexShader = "uniform float uTime;\n" + s.vertexShader.replace("#include <begin_vertex>", [
                "vec3 transformed = position;",
                "#ifdef USE_INSTANCING", "vec2 at = instanceMatrix[3].xz;", "#else", "vec2 at = modelMatrix[3].xz;", "#endif",
                "float sway = " + (o.grass ? "position.y * position.y * 0.16" : "min(0.09, dot(position.xz, position.xz) * 0.012 + position.y * 0.004)") + ";",
                "float gust = sin(uTime * 1.6 + at.x * 0.35 + at.y * 0.28 + position.x * 0.8) + 0.5 * sin(uTime * 3.7 + at.x + position.y);",
                "transformed.x += gust * sway; transformed.z += gust * sway * 0.6;"
            ].join("\n"));
            s.fragmentShader = s.fragmentShader.replace(/gl_FrontFacing/g, "true").replace("#include <alphatest_fragment>", [
                // Leaves would thin out in the distance; this keeps far trees full
                "#if __VERSION__ >= 300",
                "vec2 px = vUv * " + (o.size || 512).toFixed(1) + "; vec2 dx = dFdx(px), dy = dFdy(px);",
                "diffuseColor.a *= 1.0 + 0.32 * max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));",
                "#endif",
                "if (diffuseColor.a < 0.4) discard;",
                "diffuseColor.a = 1.0;",
                o.frost ? "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 1.0), " + o.frost.toFixed(2) + " * smoothstep(0.02, 0.3, vUv.y) * smoothstep(0.03, 0.16, diffuseColor.g));" : ""
            ].join("\n"));
        };
        m.customProgramCacheKey = function () { return "leaf" + (o.grass ? "g" : "t") + (o.size || 512) + (o.frost || 0); };
        return m;
    }

    /* ---------- trees ---------- */
    function tube(b, path, radii, segs, vScale) {
        let prev = null, len = 0;
        path.forEach(function (pt, i) {
            const dir = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
            const side = V(1, 0, 0).sub(dir.clone().multiplyScalar(dir.x)).normalize();
            const other = dir.clone().cross(side);
            if (i) len += pt.distanceTo(path[i - 1]);
            const ring = [];
            for (let k = 0; k <= segs; k++) {
                const a = (k / segs) * Math.PI * 2;
                const nor = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
                const bump = 1 + 0.12 * Math.sin(a * 3 + i);
                ring.push(b.vert(pt.clone().addScaledVector(nor, radii[i] * bump), nor, [k / segs * 2, len * (vScale || 0.4)], i ? 1 : 0.7));
            }
            if (prev) for (let k = 0; k < segs; k++) { b.tri(prev[k], ring[k], ring[k + 1]); b.tri(prev[k], ring[k + 1], prev[k + 1]); }
            prev = ring;
        });
    }
    // A leafy strip that starts at a point, heads outward and droops
    function frond(b, base, yaw, rise, length, width, droop, steps, shadeIn, shadeOut, roll) {
        const out = V(Math.cos(yaw), 0, Math.sin(yaw)), across = V(-Math.sin(yaw), 0, Math.cos(yaw));
        across.applyAxisAngle(out, roll || 0);
        let last = null;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const mid = base.clone().addScaledVector(out, length * t * Math.cos(rise)).add(V(0, length * (Math.sin(rise) * t - droop * t * t), 0));
            const nor = V(0, 1, 0).addScaledVector(out, 0.55 + t * 0.4).normalize();
            const sh = shadeIn + (shadeOut - shadeIn) * t;
            const l = b.vert(mid.clone().addScaledVector(across, -width / 2), nor, [0, t], sh);
            const r = b.vert(mid.clone().addScaledVector(across, width / 2), nor, [1, t], sh);
            if (last) { b.tri(last[0], last[1], r); b.tri(last[0], r, l); }
            last = [l, r];
        }
    }
    const treeMakers = {
        fir: function () {
            const wood = builder(), leaves = builder(), H = between(6.2, 7.4);
            tube(wood, [V(0, -0.3, 0), V(0, 0.4, 0), V(0.03, H * 0.5, 0.02), V(0, H, 0)], [0.27, 0.19, 0.11, 0.015], 8);
            const rows = 15;
            for (let r = 0; r < rows; r++) {
                const t = r / (rows - 1), y = 0.75 + (H - 1.15) * Math.pow(t, 0.92);
                const len = (2.15 * Math.pow(1 - t, 0.85) + 0.34) * between(0.9, 1.1);
                const count = t > 0.8 ? 5 : 7, spin = rnd() * 6;
                for (let k = 0; k < count; k++) {
                    frond(leaves, V(0, y + between(-0.12, 0.12), 0), spin + (k / count) * 6.283 + between(-0.2, 0.2), -0.12 + t * 0.75, len * between(0.85, 1.12), len * 0.8, 0.2 * (1 - t), 2, 0.38, 1.05, between(-0.5, 0.5));
                }
            }
            for (let k = 0; k < 3; k++) frond(leaves, V(0, H - 0.75, 0), k * 2.09, 1.35, 0.95, 0.6, 0, 1, 0.9, 1.05, 0);
            return [wood.done(), leaves.done()];
        },
        leaf: function () {
            const wood = builder(), leaves = builder(), H = between(4.4, 5.2), lean = between(-0.35, 0.35);
            const fork = V(lean * 0.5, H * 0.42, lean * 0.2);
            tube(wood, [V(0, -0.3, 0), V(0.02, 0.35, 0), fork, V(lean, H * 0.8, 0)], [0.34, 0.22, 0.15, 0.05], 8);
            const blobs = [V(lean, H * 0.86, 0)];
            for (let k = 0; k < 5; k++) {
                const a = k * 1.257 + rnd(), e = V(Math.cos(a) * between(1.0, 1.5), H * between(0.6, 0.8), Math.sin(a) * between(1.0, 1.5));
                tube(wood, [fork, fork.clone().lerp(e, 0.5).add(V(0, 0.18, 0)), e], [0.1, 0.06, 0.02], 5);
                blobs.push(e);
            }
            const mid = V(lean * 0.6, H * 0.72, 0);
            blobs.forEach(function (c, bi) {
                const R = bi ? between(0.85, 1.1) : 1.25;
                for (let k = 0; k < (bi ? 15 : 22); k++) {
                    const y = 1 - ((k + 0.5) / (bi ? 15 : 22)) * 1.75, a = k * 2.4 + bi, rr = Math.sqrt(Math.max(0, 1 - y * y));
                    const d = V(Math.cos(a) * rr, y * 0.8, Math.sin(a) * rr);
                    const at = c.clone().addScaledVector(d, R * between(0.72, 0.95));
                    const nor = at.clone().sub(mid).normalize().add(V(0, 0.35, 0)).normalize();
                    const face = d.clone().add(V(between(-0.7, 0.7), between(-0.3, 0.7), between(-0.7, 0.7))).normalize();
                    const s = V(0, 1, 0).cross(face).normalize(), t = face.clone().cross(s), z = between(0.62, 0.85), spin = rnd() * 6.283;
                    const sh = 0.5 + 0.55 * Math.max(0, Math.min(1, (at.y - H * 0.45) / (H * 0.55)));
                    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (w) {
                        const x1 = w[0] * Math.cos(spin) - w[1] * Math.sin(spin), y1 = w[0] * Math.sin(spin) + w[1] * Math.cos(spin);
                        return leaves.vert(at.clone().addScaledVector(s, x1 * z).addScaledVector(t, y1 * z), nor, [w[0] / 2 + 0.5, w[1] / 2 + 0.5], sh);
                    });
                    leaves.tri(q[0], q[1], q[2]); leaves.tri(q[0], q[2], q[3]);
                }
            });
            return [wood.done(), leaves.done()];
        },
        palm: function () {
            const wood = builder(), leaves = builder(), H = between(4.4, 5.6), lean = between(0.7, 1.5), pts = [], rad = [];
            for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(V(lean * t * t, H * t - 0.3 * (1 - t), 0)); rad.push(0.24 - 0.12 * Math.pow(t, 0.6)); }
            tube(wood, pts, rad, 8, 0.8);
            const top = pts[8].clone().add(V(0, 0.05, 0));
            for (let k = 0; k < 17; k++) {
                const inner = k > 10;
                frond(leaves, top, k * 2.4, inner ? 0.95 : 0.35, between(2.1, 2.7) * (inner ? 0.8 : 1), 0.95, inner ? 0.55 : 0.75, 6, 0.55, 1.1, between(-0.25, 0.25));
            }
            return [wood.done(), leaves.done()];
        },
        fern: function () {
            const leaves = builder();
            for (let k = 0; k < 11; k++) frond(leaves, V(0, 0, 0), k * 2.4, k > 6 ? 1.15 : 0.75, between(0.75, 1.05), 0.27, 0.62, 5, 0.45, 1.1, 0);
            return [null, leaves.done()];
        },
        bush: function () {
            const leaves = builder();
            for (let k = 0; k < 20; k++) {
                const y = 1 - ((k + 0.5) / 20) * 1.05, a = k * 2.4, rr = Math.sqrt(1 - y * y), d = V(Math.cos(a) * rr, y, Math.sin(a) * rr);
                const at = V(d.x * 0.62, 0.18 + d.y * 0.5, d.z * 0.62), face = d.clone().add(V(between(-0.6, 0.6), 0.2, between(-0.6, 0.6))).normalize();
                const s = V(0, 1, 0).cross(face).normalize(), t = face.clone().cross(s);
                const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (w) { return leaves.vert(at.clone().addScaledVector(s, w[0] * 0.46).addScaledVector(t, w[1] * 0.46), d, [w[0] / 2 + 0.5, w[1] / 2 + 0.5], 0.5 + 0.55 * Math.max(0, d.y)); });
                leaves.tri(q[0], q[1], q[2]); leaves.tri(q[0], q[2], q[3]);
            }
            return [null, leaves.done()];
        },
        grass: function () {
            const leaves = builder();
            for (let k = 0; k < 3; k++) {
                const a = k * 1.047, dx = Math.cos(a) * 0.5, dz = Math.sin(a) * 0.5;
                const q = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(function (w) { return leaves.vert(V(dx * w[0], w[1] * 0.8, dz * w[0]), UP, [w[0] / 2 + 0.5, w[1]], w[1] ? 1.1 : 0.55); });
                leaves.tri(q[0], q[1], q[2]); leaves.tri(q[0], q[2], q[3]);
            }
            return [null, leaves.done()];
        }
    };
    function treeParts(kind, variant) {
        return cached(kind + variant, function () {
            const keep = seed; seed = 97 + variant * 131 + kind.length * 7;
            const parts = treeMakers[kind](); seed = keep; return parts;
        });
    }
    function plantMaterials(kind, look) {
        const key = kind + "|" + (look ? look.ground + look.tint + (look.leafTint || "") + (look.frost || "") + look.grass[1] : "");
        if (matCache[key]) return matCache[key];
        const T = kit.tex, l = look || {}, frost = l.frost || 0;
        const wood = kind === "palm" ? new THREE.MeshStandardMaterial({ map: T.palmBark, roughness: 0.95, vertexColors: true, envMapIntensity: 0.4 })
            : new THREE.MeshStandardMaterial({ map: T.bark, normalMap: T.barkNormal, roughness: 0.95, vertexColors: true, envMapIntensity: 0.4 });
        const leaf = kind === "fir" ? leafMaterial(T.fir, { color: 0xf0f6ea, frost: frost })
            : kind === "palm" || kind === "fern" ? leafMaterial(T.fern, { color: 0xe6f2d8, size: 700 })
            : kind === "grass" ? leafMaterial(T.grass, { color: l.grass ? l.grass[1] : 0xffffff, grass: true, size: 256 })
            : leafMaterial(T.leaf, { color: l.leafTint || 0xf2f6ea });
        // Turns green photos golden for the prairie
        if (l.gain && kind !== "fern") { leaf.color.r *= l.gain[0]; leaf.color.g *= l.gain[1]; leaf.color.b *= l.gain[2]; }
        return (matCache[key] = [wood, leaf]);
    }
    let look = LOOKS["Whispering Cedar Valley"];

    // One tree near the trail. It turns invisible while it would block the view of the explorer.
    kit.tree = function (kind, scale, variant) {
        const parts = treeParts(kind, variant % 3), mats = plantMaterials(kind, look), g = new THREE.Group();
        parts.forEach(function (geo, i) {
            if (!geo) return;
            const m = new THREE.Mesh(geo, mats[i]);
            m.castShadow = true;
            m.receiveShadow = i === 0;
            if (i === 1) m.customDepthMaterial = leafShadow(mats[1].map);
            g.add(m);
        });
        g.scale.setScalar(scale);
        g.rotation.y = variant * 1.9;
        seeThrough.push(g);
        return g;
    };
    // The same plants at any size, for use inside a landmark
    kit.plant = function (kind, variant) {
        const g = new THREE.Group();
        if (/^flower/.test(kind)) {
            const f = new THREE.Mesh(bloomShape(Number(kind[6])), bloomMaterial());
            g.add(f);
            return g;
        }
        const mats = plantMaterials(kind, look);
        treeParts(kind, kind === "leaf" || kind === "fir" ? variant : 0).forEach(function (geo, i) {
            if (!geo) return;
            const m = new THREE.Mesh(geo, mats[i]);
            if (kind !== "grass") { m.castShadow = true; if (i === 1) m.customDepthMaterial = leafShadow(mats[1].map); }
            g.add(m);
        });
        return g;
    };
    function bloomShape(k) {
        return cached("bloom" + k, function () {
            const g = treeParts("grass", 0)[1].clone(), uv = g.attributes.uv;
            for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + k) / 3);
            return g;
        });
    }
    function bloomMaterial() { return matCache.flowers || (matCache.flowers = leafMaterial(kit.tex.flowers, { grass: true, size: 256 })); }
    function leafShadow(map) {
        const key = "shadow" + map.uuid;
        return matCache[key] || (matCache[key] = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: map, alphaTest: 0.4, side: THREE.DoubleSide }));
    }
    kit.treeKindFor = function (i) {
        const bag = [];
        Object.keys(look.trees).forEach(function (k) { for (let n = 0; n < look.trees[k]; n++) bag.push(k); });
        return bag[(i * 5 + 3) % bag.length];
    };

    // Many copies of one plant or rock, drawn together so it stays fast
    function scatter(scene, geo, mat, spots, opts) {
        if (!geo || !spots.length) return null;
        const o = opts || {};
        const g = geo.clone();
        const mesh = new THREE.InstancedMesh(g, mat, spots.length);
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), box = new THREE.Box3();
        spots.forEach(function (s, i) {
            e.set(s.tx || 0, s.r, s.tz || 0);
            m.compose(V(s.x, s.y, s.z), q.setFromEuler(e), V(s.s, s.s * (s.h || 1), s.s));
            mesh.setMatrixAt(i, m);
            c.setRGB(s.c ? s.c[0] : 1, s.c ? s.c[1] : 1, s.c ? s.c[2] : 1);
            mesh.setColorAt(i, c);
            box.expandByPoint(V(s.x, s.y, s.z));
        });
        g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
        g.boundingSphere.radius += o.reach || 2;
        mesh.receiveShadow = o.receive !== false;
        mesh.castShadow = Boolean(o.cast);
        scene.add(mesh);
        return mesh;
    }

    /* ---------- sky ---------- */
    function buildSky(scene, theme) {
        const tex = kit.tex[look.sky || "skyClouds"];
        const tint = plainColour(look.skyTint || 0xffffff);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), new THREE.ShaderMaterial({
            uniforms: { map: { value: tex }, haze: { value: plainColour(theme.fog) }, tint: { value: tint } },
            side: THREE.BackSide, depthWrite: false, fog: false,
            vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
            fragmentShader: [
                "uniform sampler2D map; uniform vec3 haze; uniform vec3 tint; varying vec3 d;",
                "void main(){ vec3 n = normalize(d); vec2 uv = vec2(atan(n.z, n.x) * 0.15915494 + 0.5, asin(clamp(n.y, -1.0, 1.0)) * 0.31830989 + 0.5);",
                "vec3 c = texture2D(map, uv).rgb; c = mix(c, vec3(1.0), 0.1) * tint;",
                "gl_FragColor = vec4(mix(haze, c, smoothstep(-0.01, 0.2, n.y)), 1.0); }"
            ].join("\n")
        }));
        dome.position.set(0, 0, -10);
        dome.rotation.y = 2.2;
        dome.renderOrder = -10;
        dome.frustumCulled = false;
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        scene.add(dome);
    }
    function skyLight(renderer, name) {
        if (envCache[name]) return envCache[name];
        const pm = new THREE.PMREMGenerator(renderer);
        const t = kit.tex[name];
        const map = t.mapping;
        t.mapping = THREE.EquirectangularReflectionMapping;
        envCache[name] = pm.fromEquirectangular(t).texture;
        t.mapping = map;
        pm.dispose();
        return envCache[name];
    }

    /* ---------- ground ---------- */
    const GX = 180, GZ = 175, GCX = 0, GCZ = -10;
    // A small painted map of where the bare trail is. Red: trail. Green: soft patches.
    function paintTrail(env) {
        const W = 1024, c = document.createElement("canvas");
        c.width = c.height = W;
        const ctx = c.getContext("2d");
        const X = function (x) { return (x - GCX + GX / 2) / GX * W; }, Z = function (z) { return (z - GCZ + GZ / 2) / GZ * W; };
        const u = W / GX;
        ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, W);
        ctx.lineCap = ctx.lineJoin = "round";
        const line = function (pts, wide) {
            [[1.9, 0.25], [1.45, 0.4], [1, 0.75], [0.6, 1]].forEach(function (s) {
                ctx.strokeStyle = "rgba(255,0,0," + s[1] + ")"; ctx.lineWidth = wide * s[0] * u; ctx.beginPath();
                pts.forEach(function (p, i) { if (i) ctx.lineTo(X(p[0]), Z(p[1])); else ctx.moveTo(X(p[0]), Z(p[1])); });
                ctx.stroke();
            });
        };
        const main = [];
        for (let i = 0; i <= (env.total - 1) * 6; i++) { const z = 24 - i / 6 * 2.35; main.push([env.trailX(z), z]); }
        env.sideTrails.forEach(function (pts) {
            const curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return V(p.x, 0, p.z); }));
            line(curve.getPoints(40).map(function (p) { return [p.x, p.z]; }), 1.5);
        });
        line(main, 2.1);
        const dot = function (x, z, r) { const g = ctx.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * u); g.addColorStop(0, "rgba(255,0,0,0.95)"); g.addColorStop(0.55, "rgba(255,0,0,0.7)"); g.addColorStop(1, "rgba(255,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W); };
        env.clearings.forEach(function (k) { dot(k[0], k[1], k[2]); });
        const data = ctx.getImageData(0, 0, W, W);
        const tex = new THREE.CanvasTexture(c);
        tex.flipY = false;
        return { tex: tex, at: function (x, z) { const i = Math.max(0, Math.min(W - 1, X(x) | 0)), j = Math.max(0, Math.min(W - 1, Z(z) | 0)); return data.data[(j * W + i) * 4] / 255; } };
    }
    function buildGround(scene, env, trail) {
        const n = lite ? 110 : 160;
        const geo = new THREE.PlaneGeometry(GX, GZ, n, n);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i) + GCX, z = pos.getZ(i) + GCZ;
            pos.setXYZ(i, x, env.heightAt(x, z), z);
            geo.attributes.uv.setXY(i, x * 0.17, z * 0.17);
        }
        geo.computeVertexNormals();
        const T = kit.tex, rough = look.ground === "path";
        const mat = new THREE.MeshStandardMaterial({ map: T[look.ground], normalMap: rough ? T.pathNormal : T.groundNormal, color: look.tint, roughness: 1, envMapIntensity: 0.3 });
        mat.normalScale.set(0.9, 0.9);
        const water = env.water;
        mat.onBeforeCompile = function (s) {
            s.uniforms.trailMap = { value: trail.tex };
            s.uniforms.pathMap = { value: T.path };
            s.uniforms.rockMap = { value: T.cliff };
            s.uniforms.rockTint = { value: new THREE.Color(look.rock) };
            s.uniforms.pathTint = { value: new THREE.Color(look.ground === "snowGround" ? 0xc8ccd4 : look.ground === "redGround" ? 0xffc89a : look.ground === "sandGround" ? 0xffe6bc : 0xffe2bc) };
            s.vertexShader = "varying vec3 vW; varying vec3 vN;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position; vN = normal;");
            s.fragmentShader = "varying vec3 vW; varying vec3 vN; uniform sampler2D trailMap; uniform sampler2D pathMap; uniform sampler2D rockMap; uniform vec3 rockTint; uniform vec3 pathTint;\nvec3 lin(vec3 c){ return pow(c, vec3(2.2)); }\n" +
                s.fragmentShader.replace("#include <map_fragment>", [
                    "vec2 g = vW.xz;",
                    "vec3 near = lin(texture2D(map, g * 0.17).rgb), far = lin(texture2D(map, g.yx * 0.043 + 0.3).rgb);",
                    "vec3 base = mix(near, far, 0.42);",
                    "float broad = texture2D(pathMap, g * 0.011).g;",
                    "base *= 0.42 + broad * 0.62;",
                    "vec3 pathC = lin(texture2D(pathMap, g * 0.23).rgb);",
                    "float grain = dot(pathC, vec3(0.6));",
                    "vec2 tuv = (g - vec2(" + (GCX - GX / 2).toFixed(1) + "," + (GCZ - GZ / 2).toFixed(1) + ")) / vec2(" + GX.toFixed(1) + "," + GZ.toFixed(1) + ");",
                    "float worn = smoothstep(0.34, 0.66, texture2D(trailMap, tuv).r + (grain - 0.16) * 1.3 + (broad - 0.4) * 0.35);",
                    "vec3 an = abs(normalize(vN));",
                    "vec3 rockC = lin(texture2D(rockMap, an.x > an.z ? vW.zy * 0.11 : vW.xy * 0.11).rgb) * rockTint;",
                    "float steep = smoothstep(0.80, 0.66, an.y + (grain - 0.16) * 0.35);",
                    "vec3 c = mix(base, rockC / max(diffuse, vec3(0.05)) * 1.1, steep);",
                    "c = mix(c, pathC * pathTint * 0.95 / max(diffuse, vec3(0.05)), worn * (1.0 - steep));",
                    water ? "float wet = smoothstep(0.45, 0.0, vW.y - (" + water.levelCode + ")) * step(vW.x, " + water.shoreX.toFixed(1) + "); c = mix(c, pathC * vec3(0.62, 0.58, 0.5) / max(diffuse, vec3(0.05)), wet * 0.85);" : "",
                    "diffuseColor.rgb *= c;"
                ].join("\n"));
        };
        mat.customProgramCacheKey = function () { return "ground" + look.ground + (water ? water.levelCode + water.shoreX : "dry"); };
        const mesh = new THREE.Mesh(geo, mat);
        mesh.receiveShadow = true;
        scene.add(mesh);
    }

    /* ---------- water: clear at the edges, deeper blue in the middle, reflects the sky ---------- */
    function buildWater(scene, env, theme) {
        const w = env.water; if (!w) return null;
        const nx = 26, nz = 110, z0 = 77, z1 = -97, b = builder();
        const cols = [], deep = new THREE.Color(theme.water).lerp(new THREE.Color(0x2a6a78), 0.6).multiplyScalar(0.36), shallow = new THREE.Color(theme.water).lerp(new THREE.Color(0xbfe8dc), 0.4);
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const z = z0 + (z1 - z0) * j / nz, x = w.cx(z) + (i / nx * 2 - 1) * (w.half + 3), y = w.level(z);
            b.vert(V(x, y, z), UP, [x * 0.09, z * 0.06]);
            const depth = Math.max(0, y - env.heightAt(x, z)), d = Math.min(1, depth / 1.1);
            const c = shallow.clone().lerp(deep, d);
            cols.push(c.r, c.g, c.b, Math.min(0.93, 0.1 + depth * 1.5) * (depth > 0 ? 1 : 0));
        }
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, d = a + nx + 1; b.tri(a, a + 1, d + 1); b.tri(a, d + 1, d); }
        const geo = b.done();
        geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 4));
        const nm = kit.tex.water;
        const mat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.16, metalness: 0.02, normalMap: nm, envMapIntensity: 0.8, depthWrite: false });
        mat.normalScale.set(0.16, 0.16);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.receiveShadow = true;
        scene.add(mesh);
        return mesh;
    }

    /* ---------- mountains ---------- */
    function buildMountains(scene, theme) {
        const nx = lite ? 130 : 200, nz = lite ? 34 : 50, geo = new THREE.PlaneGeometry(330, 84, nx, nz);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position, cols = [];
        const rockC = new THREE.Color(theme.mountain).lerp(new THREE.Color(0xffffff), 0.62), snowC = new THREE.Color(0xffffff).multiplyScalar(2.6);
        const greenC = look.ground === "grassGround" || look.green ? new THREE.Color(0x4f7a3a).multiply(new THREE.Color(look.ground === "grassGround" ? look.tint : 0xffffff)).multiplyScalar(1.7) : new THREE.Color(look.tint).multiply(rockC);
        const h = [];
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), z = pos.getZ(i), back = (42 - z) / 84;                       // 0 at the front, 1 at the back
            const ridge = 1 - Math.abs(fbm(x * 0.028 + 3.7, z * 0.034, 5) * 2 - 0.95);
            let y;
            if (look.mesa) {
                const m = fbm(x * 0.03 + 8, z * 0.04, 4), step = Math.max(0, Math.min(1, (m - 0.36) * 9)), step2 = Math.max(0, Math.min(1, (m - 0.5) * 11));
                y = step * 13 + step2 * 11 + fbm(x * 0.2, z * 0.2, 3) * 3;
            } else y = Math.pow(Math.max(0, ridge), 2.1) * (look.hills ? 15 : 40) + fbm(x * 0.16, z * 0.16, 3) * 3.2;
            const lift = Math.min(1, back * 2.4) * (1 - Math.max(0, back - 0.8) * 1.5);
            h.push(y * lift);
            pos.setXYZ(i, x, y * lift + 3.5 + back * 6, z - 98);
        }
        geo.computeVertexNormals();
        const nor = geo.attributes.normal;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), slope = nor.getY(i);
            geo.attributes.uv.setXY(i, x * 0.06 + z * 0.035, y * 0.075 + z * 0.02);
            const c = rockC.clone(), wob = (fbm(x * 0.12, z * 0.12, 3) - 0.45) * 12;
            if (!look.mesa) c.lerp(greenC, Math.max(0, Math.min(1, (15 - y + wob) / 6)) * Math.min(1, slope * 1.5));
            if (look.snow !== undefined) c.lerp(snowC, Math.max(0, Math.min(1, (y - look.snow - 6 + wob * 0.6) / 4)) * Math.max(0, Math.min(1, (slope - 0.32) * 4)));
            cols.push(c.r, c.g, c.b);
        }
        geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
        const mat = new THREE.MeshStandardMaterial({ map: look.mesa ? kit.tex.cliff : kit.tex.rock, normalMap: look.mesa ? kit.tex.cliffNormal : kit.tex.rockNormal, vertexColors: true, color: look.mesa ? look.rock : 0xffffff, roughness: 1, envMapIntensity: 0.5 });
        mat.normalScale.set(1.4, 1.4);
        scene.add(new THREE.Mesh(geo, mat));
    }

    /* ---------- everything growing or lying around ---------- */
    function rockGeos() {
        return cached("rocks", function () {
            const out = [];
            ["rock-a", "rock-b", "rocks-moss"].forEach(function (name) {
                kit.models[name].scene.updateMatrixWorld(true);
                kit.models[name].scene.traverse(function (o) {
                    if (!o.isMesh) return;
                    const g = o.geometry.clone();
                    const loose = o.geometry.attributes.position;
                    // Unpack to plain numbers, centre it, sit it on the ground and make it 1 unit wide
                    const p = new Float32Array(loose.count * 3), v = V(0, 0, 0);
                    for (let i = 0; i < loose.count; i++) { v.fromBufferAttribute(loose, i); v.applyMatrix4(o.matrixWorld); v.toArray(p, i * 3); }
                    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
                    g.computeBoundingBox();
                    const bb = g.boundingBox, s = bb.getSize(V(0, 0, 0)), c = bb.getCenter(V(0, 0, 0)), k = 1 / Math.max(s.x, s.z);
                    g.translate(-c.x, -bb.min.y - s.y * 0.14, -c.z);
                    g.scale(k, k, k);
                    g.computeVertexNormals();
                    out.push({ name: name, geo: g, map: o.material.map, normalMap: o.material.normalMap });
                });
            });
            return out;
        });
    }
    // The boulder photos are dark, so they are lifted to sit well in sunshine
    const LIFT = { "rock-a": 2.4, "rock-b": 1.9, "rocks-moss": 2.1 };
    function rockSurface(r, tone) {
        return new THREE.MeshStandardMaterial({ map: r.map, normalMap: r.normalMap, color: new THREE.Color(tone || look.rock).multiplyScalar(LIFT[r.name]), roughness: 0.95, envMapIntensity: 0.5 });
    }
    kit.rockMesh = function (i, size, tone) {
        const all = rockGeos(), r = all[i % all.length];
        const m = new THREE.Mesh(r.geo, rockSurface(r, tone));
        m.scale.setScalar(size); m.castShadow = m.receiveShadow = true;
        return m;
    };
    function solid(name) {
        return cached("solid-" + name, function () {
            let found = null;
            kit.models[name].scene.updateMatrixWorld(true);
            kit.models[name].scene.traverse(function (o) { if (o.isMesh && !found) found = o; });
            return found;
        });
    }
    kit.prop = function (name, size) {
        const src = solid(name), m = src.clone();
        m.material = src.material.clone();
        m.material.color.set(look.rock);
        const g = new THREE.Group(), box = new THREE.Box3().setFromObject(src), s = box.getSize(V(0, 0, 0)), c = box.getCenter(V(0, 0, 0));
        m.position.sub(V(c.x, box.min.y + s.y * 0.05, c.z));
        m.castShadow = m.receiveShadow = true;
        g.add(m); g.scale.setScalar(size / Math.max(s.x, s.z, s.y));
        const wrap = new THREE.Group(); wrap.add(g);
        return wrap;
    };

    function plantEverything(scene, env, trail) {
        const small = function (m) { if (m) smallPlants.push(m); };
        const amount = lite ? 0.42 : 1, len = (env.total - 1) * 2.35;
        const free = function (x, z, gap) {
            // Keep big plants away from the places the camera follows from
            if (gap > 4 && env.cameraSpots.some(function (c) { return Math.hypot(c[0] - x, c[1] - z) < (gap > 10 ? 5.5 : 3); })) return false;
            if (Math.abs(x - env.trailX(z)) < gap) return false;
            return !env.keepClear.some(function (k) { return Math.hypot(k[0] - x, k[1] - z) < k[2] + gap * 0.25; });
        };
        const dry = function (x, z, y) { return !env.water || y > env.water.level(z) + 0.25 || Math.abs(x - env.water.cx(z)) > env.water.half + 3; };
        // Grass and flowers, in strips along the trail so only what is in view gets drawn
        const strips = 9;
        for (let s = 0; s < strips; s++) {
            const zA = 32 - (len + 16) * s / strips, zB = 32 - (len + 16) * (s + 1) / strips;
            const tufts = [], blooms = [[], [], []], ferns = [];
            const want = Math.round(1500 * amount * look.grass[0]);
            for (let i = 0; i < want; i++) {
                const z = between(zB, zA), side = rnd() < 0.5 ? -1 : 1, off = 0.7 + Math.pow(rnd(), 1.5) * 17, x = env.trailX(z) + side * off, y = env.heightAt(x, z);
                const patch = fbm(x * 0.22, z * 0.22, 3);
                if (trail.at(x, z) > 0.3 || !dry(x, z, y) || patch < 0.26 || env.keepClear.some(function (q) { return q[2] === 1.4 && Math.hypot(q[0] - x, q[1] - z) < 1.3; }) || env.stones.some(function (p) { return Math.hypot(p.x - x, p.z - z) < 1.75; })) continue;
                const v = 0.72 + patch * 0.5;
                tufts.push({ x: x, y: y - 0.09, z: z, r: rnd() * 6.28, s: between(0.42, 0.8) * (0.7 + patch * 0.6), h: between(0.7, 1.15), c: [v * between(0.92, 1.1), v, v * between(0.8, 1)] });
            }
            for (let i = 0; i < 26 * (look.flowers || 0) * (lite ? 0.6 : 1); i++) {
                const cz = between(zB, zA), cx = env.trailX(cz) + (rnd() < 0.5 ? -1 : 1) * between(2.4, 11), kind = Math.floor(rnd() * 3);
                for (let k = 0; k < 4; k++) {
                    const x = cx + between(-1, 1), z = cz + between(-1, 1), y = env.heightAt(x, z);
                    if (trail.at(x, z) > 0.2 || !dry(x, z, y)) continue;
                    blooms[kind].push({ x: x, y: y - 0.03, z: z, r: rnd() * 6.28, s: between(0.6, 0.95) });
                }
            }
            for (let i = 0; i < 16 * (look.ferns || 0) * (lite ? 0.6 : 1); i++) {
                const z = between(zB, zA), x = env.trailX(z) + (rnd() < 0.5 ? -1 : 1) * between(3.4, 14), y = env.heightAt(x, z);
                if (dry(x, z, y) && free(x, z, 3)) ferns.push({ x: x, y: y, z: z, r: rnd() * 6.28, s: between(0.8, 1.5) });
            }
            const gm = scatter(scene, treeParts("grass", 0)[1], plantMaterials("grass", look)[1], tufts, { receive: !lite });
            if (gm) { thinning.push(gm); small(gm); }
            blooms.forEach(function (list, k) {
                small(scatter(scene, bloomShape(k), bloomMaterial(), list, { receive: false }));
            });
            small(scatter(scene, treeParts("fern", 0)[1], plantMaterials("fern", look)[1], ferns, { receive: false }));
        }
        // Rocks big and small
        const rocks = rockGeos().map(function () { return []; });
        const addRock = function (x, z, size) { const y = env.heightAt(x, z); rocks[Math.floor(rnd() * rocks.length)].push({ x: x, y: y - size * 0.06, z: z, r: rnd() * 6.28, tx: between(-0.12, 0.12), tz: between(-0.12, 0.12), s: size }); };
        for (let i = 0; i < 150 * (look.rocks || 1) * (lite ? 0.6 : 1); i++) {
            const z = between(-58, 32), x = env.trailX(z) + (rnd() < 0.5 ? -1 : 1) * (1.5 + Math.pow(rnd(), 1.4) * 14);
            if (free(x, z, 1.7)) addRock(x, z, between(0.14, 0.5));
        }
        for (let i = 0; i < 30 * (look.rocks || 1); i++) {
            const z = between(-66, 34), x = env.trailX(z) + (rnd() < 0.5 ? -1 : 1) * between(9, 34);
            if (free(x, z, 8.5) && !env.cameraSpots.some(function (c) { return Math.hypot(c[0] - x, c[1] - z) < 6; })) addRock(x, z, between(1.3, 3.6));
        }
        rockGeos().forEach(function (r, i) {
            scatter(scene, r.geo, rockSurface(r), rocks[i], { cast: !lite, reach: 4 });
        });
        // The forest behind the trail
        const woods = {};
        for (let i = 0; i < 210 * (look.treeAmount || 1) * (lite ? 0.55 : 1); i++) {
            const z = between(-92, 40), x = env.trailX(z) + (rnd() < 0.5 ? -1 : 1) * (11.5 + Math.pow(rnd(), 1.3) * 58), y = env.heightAt(x, z);
            if (Math.abs(x) > 86 || !dry(x, z, y) || !free(x, z, 11)) continue;
            const kind = kit.treeKindFor(i), v = i % 3, key = kind + v, g = between(0.8, 1.08);
            (woods[key] = woods[key] || { kind: kind, v: v, list: [] }).list.push({ x: x, y: y - 0.1, z: z, r: rnd() * 6.28, s: between(0.85, 1.6) * (look.treeScale || 1), c: [g, g * between(0.95, 1.05), g] });
        }
        Object.keys(woods).forEach(function (k) {
            const w = woods[k], parts = treeParts(w.kind, w.v), mats = plantMaterials(w.kind, look);
            parts.forEach(function (geo, i) { scatter(scene, geo, mats[i], w.list, { receive: false, reach: 12 }); });
        });
        if (look.trees.leaf || look.green || look.ferns) {
            const bushes = [];
            for (let i = 0; i < 46 * (lite ? 0.6 : 1); i++) {
                const z = between(-56, 32), x = env.trailX(z) + (rnd() < 0.5 ? -1 : 1) * between(6, 20), y = env.heightAt(x, z);
                if (dry(x, z, y) && free(x, z, 5.5)) bushes.push({ x: x, y: y - 0.05, z: z, r: rnd() * 6.28, s: between(0.8, 1.7) });
            }
            small(scatter(scene, treeParts("bush", 0)[1], plantMaterials("bush", look)[1], bushes, { receive: false }));
        }
        // Fallen logs and stumps
        if (look.trees.fir || look.trees.leaf) for (let i = 0; i < 7; i++) {
            const z = 18 - i * 11 + between(-2, 2), x = env.trailX(z) + (i % 2 ? 1 : -1) * between(5, 7.5), y = env.heightAt(x, z);
            if (!dry(x, z, y) || !free(x, z, 4)) continue;
            const p = kit.prop(i % 3 === 1 ? "log" : "stump", i % 3 === 1 ? 3 : 1.25);
            p.position.set(x, y, z); p.rotation.y = rnd() * 6;
            scene.add(p);
        }
    }

    /* ---------- putting a realm together ---------- */
    kit.setLook = function (theme) { look = LOOKS[theme.name] || LOOKS["Whispering Cedar Valley"]; kit.look = look; };
    kit.reset = function () { actors = []; seeThrough = []; kit.movers = []; if (kit.clearLandmarkSurfaces) kit.clearLandmarkSurfaces(); followers = []; thinning = []; smallPlants = []; lite = kit.lite = level > 0; };
    kit.build = function (env) {
        seed = 1000 + (env.level || 1) * 77;
        env.scene.background = plainColour(env.theme.fog);
        env.scene.environment = skyLight(env.renderer, look.sky || "skyClouds");
        env.scene.fog = new THREE.FogExp2(env.theme.fog, 0.0054);
        env.scene.fog.color.copy(plainColour(env.theme.fog));
        buildSky(env.scene, env.theme);
        const trail = paintTrail(env);
        buildGround(env.scene, env, trail);
        const water = buildWater(env.scene, env, env.theme);
        buildMountains(env.scene, env.theme);
        plantEverything(env.scene, env, trail);
        return { water: water };
    };

    /* ---------- stepping stones ---------- */
    kit.stoneColour = function (color, hex) { return color.set(hex).lerp(new THREE.Color(0xffffff), 0.3).multiplyScalar(1.25); };
    kit.stone = function (hex, radius, number) {
        const v = number % 5;
        const geo = cached("stone" + radius + v, function () {
            const b = builder(), segs = 44, a1 = v * 1.7, a2 = v * 2.9 + 1, a3 = v * 0.8 + 2;
            const rings = [[0, 0.2], [0.35, 0.21], [0.7, 0.205], [0.86, 0.19], [0.94, 0.15], [0.99, 0.06], [1.03, -0.12], [1.08, -0.6]];
            let prev = null;
            rings.forEach(function (r) {
                const ring = [];
                for (let k = 0; k <= segs; k++) {
                    const a = (k % segs) / segs * Math.PI * 2;
                    const wob = 1 + 0.06 * Math.sin(2 * a + a1) + 0.045 * Math.sin(3 * a + a2) + 0.03 * Math.sin(5 * a + a3) + 0.012 * Math.sin(11 * a + a2);
                    const x = Math.cos(a) * radius * r[0] * wob, z = Math.sin(a) * radius * r[0] * wob;
                    const y = r[1] + (r[0] < 0.9 ? (noise(x * 2.2 + v * 9, z * 2.2) - 0.5) * 0.035 : (noise(a * 5 + v, r[1] * 9) - 0.5) * 0.05);
                    ring.push(b.vert(V(x, y, z), UP, [x * 0.34 + y * 0.3 + v * 0.21, z * 0.34 + y * 0.45], r[1] < 0 ? 0.6 : 1));
                }
                if (prev) for (let k = 0; k < segs; k++) { b.tri(prev[k], ring[k + 1], ring[k]); b.tri(prev[k], prev[k + 1], ring[k + 1]); }
                prev = ring;
            });
            const g = b.done(); g.computeVertexNormals(); return g;
        });
        const mat = new THREE.MeshStandardMaterial({ map: kit.tex.rock, normalMap: kit.tex.rockNormal, vertexColors: true, roughness: 0.92, envMapIntensity: 0.5 });
        kit.stoneColour(mat.color, hex);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.y = number * 2.1;
        mesh.castShadow = mesh.receiveShadow = true;
        return mesh;
    };

    /* ---------- wood and stone surfaces for the built things (bridges, towers, huts) ---------- */
    const WOOD = [0x78350f, 0x92400e, 0xb45309, 0x6b3a19, 0x451a03, 0xa16207, 0x854d0e, 0x713f12, 0x7c2d12];
    const STONE = [0x64748b, 0x94a3b8, 0x475569, 0x78716c, 0xa8a29e, 0x57534e, 0xd6d3d1, 0xcbd5e1, 0x6b7280, 0x9ca3af];
    const WATER = [0x38bdf8, 0x0ea5e9, 0x0284c7, 0x7dd3fc];
    kit.dress = function (mat, hex) {
        if (mat.map || mat.transparent || mat.emissiveIntensity > 1) return mat;
        if (WOOD.indexOf(hex) !== -1) { mat.map = kit.tex.wood; mat.color.multiplyScalar(1.7).lerp(new THREE.Color(0xb98f64), 0.72); mat.roughness = 0.9; } else if (STONE.indexOf(hex) !== -1) { mat.map = kit.tex.rock; mat.normalMap = kit.tex.rockNormal; mat.color.multiplyScalar(2.1); mat.roughness = 0.95; }
        else if (WATER.indexOf(hex) !== -1) { mat.normalMap = kit.tex.water; mat.normalScale.set(0.2, 0.2); mat.color.lerp(new THREE.Color(0x2a7a8c), 0.6).multiplyScalar(0.7); mat.roughness = 0.1; mat.envMapIntensity = 1; }
        return mat;
    };
    // Rounds the hard edges of every box so nothing looks like a cardboard carton
    function softBox(w, h, d) {
        const r = Math.min(w, h, d) * 0.16, g = new THREE.BoxGeometry(w, h, d, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
        const half = [w / 2, h / 2, d / 2], v = V(0, 0, 0), inner = V(0, 0, 0), o = V(0, 0, 0);
        const snap = function (x, H) { const s = Math.round((x / (2 * H) + 0.5) * 5), at = [-H, -H + r * 0.35, -H + r, H - r, H - r * 0.35, H]; return at[Math.max(0, Math.min(5, s))]; };
        for (let i = 0; i < p.count; i++) {
            v.set(snap(p.getX(i), half[0]), snap(p.getY(i), half[1]), snap(p.getZ(i), half[2]));
            inner.set(Math.max(-half[0] + r, Math.min(half[0] - r, v.x)), Math.max(-half[1] + r, Math.min(half[1] - r, v.y)), Math.max(-half[2] + r, Math.min(half[2] - r, v.z)));
            o.copy(v).sub(inner);
            const ax = Math.abs(n.getX(i)) > 0.5 ? 0 : Math.abs(n.getY(i)) > 0.5 ? 1 : 2;
            if (o.lengthSq() < 1e-10) o.set(n.getX(i), n.getY(i), n.getZ(i));
            o.normalize();
            p.setXYZ(i, inner.x + o.x * r, inner.y + o.y * r, inner.z + o.z * r);
            n.setXYZ(i, o.x, o.y, o.z);
            // Lay the wood grain along the longest side
            const c = [v.x, v.y, v.z].filter(function (_, k) { return k !== ax; }), dims = [w, h, d].filter(function (_, k) { return k !== ax; });
            if (dims[0] >= dims[1]) uv.setXY(i, c[0] * 0.6, c[1] * 0.6); else uv.setXY(i, c[1] * 0.6, c[0] * 0.6);
        }
        return g;
    }
    kit.softBox = softBox;
    // Marks a picture as shared, so it is not thrown away with a realm
    kit.keep = function (tex) { shared.add(tex); return tex; };
    kit.soften = function (root) {
        root.traverse(function (o) {
            if (!o.isMesh || !o.geometry) return;
            if (o.geometry.type === "CylinderGeometry" && o.material.map === kit.tex.wood) {
                // Posts: turn the grain so it runs up the post
                const c = o.geometry.parameters, w = o.geometry.attributes.uv;
                if (c.height > c.radiusBottom * 2) for (let i = 0; i < w.count; i++) w.setXY(i, w.getY(i) * c.height * 0.6, w.getX(i) * 0.4);
            }
            if (o.geometry.type !== "BoxGeometry") return;
            const q = o.geometry.parameters;
            o.geometry.dispose();
            o.geometry = softBox(q.width, q.height, q.depth);
        });
    };

    /* ---------- camp: a cloth tent and a real-looking fire ---------- */
    kit.tent = function () {
        const g = new THREE.Group(), L = 1.5, W = 1.25, H = 1.65, b = builder();
        [-1, 1].forEach(function (side) {
            let prev = null;
            for (let i = 0; i <= 12; i++) {
                const u = i / 12, row = [];
                for (let j = 0; j <= 8; j++) {
                    const v = j / 8, sag = Math.sin(v * Math.PI) * 0.1 + Math.sin(u * Math.PI) * 0.09 * (1 - v);
                    row.push(b.vert(V(side * (W * v - sag * 0.55), H * (1 - v) - sag * 0.8, (u * 2 - 1) * L * (1 + v * 0.06)), UP, [u * 2, v * 2], 1));
                }
                if (prev) for (let j = 0; j < 8; j++) { b.tri(prev[j], row[j], row[j + 1]); b.tri(prev[j], row[j + 1], prev[j + 1]); }
                prev = row;
            }
        });
        const back = [V(-W, 0, -L), V(W, 0, -L), V(0, H, -L)].map(function (p) { return b.vert(p, UP, [0, 0], 0.8); });
        b.tri(back[0], back[2], back[1]);
        [-1, 1].forEach(function (s) { const f = [V(0, H, L), V(s * W, 0, L), V(s * W * 0.5, 0.02, L + 0.32), V(s * 0.1, H * 0.86, L + 0.03)].map(function (p) { return b.vert(p, UP, [0, 0], 0.92); }); b.tri(f[0], f[1], f[2]); b.tri(f[0], f[2], f[3]); });
        const geo = b.done(); geo.computeVertexNormals();
        const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe8963a, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true, envMapIntensity: 0.6 }));
        cloth.castShadow = cloth.receiveShadow = true;
        g.add(cloth);
        const mat = new THREE.MeshStandardMaterial({ color: 0x3f2d20, roughness: 1 });
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, L * 2), mat); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; g.add(floor);
        const poleMat = kit.dress(new THREE.MeshStandardMaterial({ color: 0x92400e }), 0x92400e);
        [-1, 1].forEach(function (s) {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, H + 0.2, 8), poleMat); pole.position.set(0, H / 2 + 0.06, s * L); g.add(pole);
            const a = V(0, H, s * L), e = V(0, 0, s * (L + 1.05)), rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, a.distanceTo(e), 5), new THREE.MeshStandardMaterial({ color: 0xe7dcc0 }));
            rope.position.copy(a).add(e).multiplyScalar(0.5); rope.quaternion.setFromUnitVectors(UP, e.sub(a).normalize()); g.add(rope);
        });
        return g;
    };
    kit.flame = function () {
        const c = document.createElement("canvas"); c.width = 64; c.height = 128; const x = c.getContext("2d");
        [["rgba(255,80,10,0.85)", 1], ["rgba(255,150,20,0.9)", 0.74], ["rgba(255,225,110,0.95)", 0.45]].forEach(function (s) {
            const w = 28 * s[1], h = 118 * s[1]; x.filter = "blur(4px)"; x.fillStyle = s[0]; x.beginPath(); x.moveTo(32, 124 - h);
            x.bezierCurveTo(32 + w * 0.3, 124 - h * 0.55, 32 + w, 124 - h * 0.4, 32 + w * 0.62, 120); x.quadraticCurveTo(32, 128, 32 - w * 0.62, 120); x.bezierCurveTo(32 - w, 124 - h * 0.4, 32 - w * 0.3, 124 - h * 0.6, 32, 124 - h); x.fill();
        });
        const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
        const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }), g = new THREE.Group();
        for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.15), m); p.position.y = 0.32; p.rotation.y = k * 1.05; g.add(p); }
        return g;
    };
    kit.smokePuff = function () {
        if (!kit.tex.puff) {
            const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
            r.addColorStop(0, "rgba(235,235,232,0.75)"); r.addColorStop(0.5, "rgba(228,228,226,0.35)"); r.addColorStop(1, "rgba(225,225,225,0)"); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
            kit.tex.puff = new THREE.CanvasTexture(c); shared.add(kit.tex.puff);
        }
        const g = new THREE.Group(), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: kit.tex.puff, transparent: true, depthWrite: false }));
        sp.scale.setScalar(0.62); g.add(sp); g.material = sp.material;
        return g;
    };
    kit.softShadow = function (radius) {
        if (!kit.tex.blob) {
            const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
            g.addColorStop(0, "rgba(10,14,8,0.55)"); g.addColorStop(0.5, "rgba(10,14,8,0.3)"); g.addColorStop(1, "rgba(10,14,8,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
            kit.tex.blob = new THREE.CanvasTexture(c); shared.add(kit.tex.blob);
        }
        const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.5, radius * 2.5), new THREE.MeshBasicMaterial({ map: kit.tex.blob, transparent: true, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.y = 0.04;
        return m;
    };

    /* ---------- living things ---------- */
    function makeActor(name) {
        const src = kit.models[name], body = THREE.SkeletonUtils.clone(src.scene), mixer = new THREE.AnimationMixer(body), clips = {};
        body.traverse(function (o) { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.material = o.material.clone(); o.material.roughness = 0.85; o.material.metalness = 0; o.material.envMapIntensity = 0.6; } });
        src.animations.forEach(function (c) { clips[c.name] = mixer.clipAction(c); });
        const a = { body: body, mixer: mixer, clips: clips, now: null };
        a.play = function (clip, speed) {
            const next = clips[clip]; if (!next) return;
            next.timeScale = speed || 1;
            if (a.now === clip) return;
            next.reset().play();
            if (a.now) { clips[a.now].crossFadeTo(next, 0.15, false); }
            a.now = clip;
        };
        a.play("idle");
        mixer.update(0);
        return a;
    }
    kit.animal = function (name, scale) {
        const a = makeActor(name), g = new THREE.Group();
        a.body.scale.setScalar(scale);
        g.add(a.body, kit.softShadow(scale * 1.9));
        a.mixer.update(Math.random() * 3);
        a.hold = 4 + Math.random() * 6;
        a.think = function (dt) { a.hold -= dt; if (a.hold < 0) { a.hold = 5 + Math.random() * 7; a.play(a.now === "idle" ? "eat" : "idle"); } };
        actors.push(a);
        return g;
    };

    // Works out where the head is once, so hats sit properly
    let headSize = null;
    function measureHead(a) {
        if (headSize) return headSize;
        const box = new THREE.Box3(), v = V(0, 0, 0);
        a.body.updateMatrixWorld(true);
        a.body.traverse(function (o) {
            if (!o.isSkinnedMesh || !/Head/.test(o.name + (o.parent ? o.parent.name : ""))) return;
            o.skeleton.update();
            const p = o.geometry.attributes.position;
            for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.boneTransform(i, v); box.expandByPoint(v.applyMatrix4(o.matrixWorld)); }
        });
        const bone = a.body.getObjectByName("Head"), at = bone.getWorldPosition(V(0, 0, 0));
        return (headSize = { box: box, bone: at });
    }
    // Swaps the model's tiny dots for bright eyes with a highlight, and adds a smile
    let eyeSpots = null;
    function addFace(a, head, skin) {
        if (!eyeSpots) {
            eyeSpots = [new THREE.Box3(), new THREE.Box3()];
            const v = V(0, 0, 0);
            a.body.traverse(function (o) {
                if (!o.isSkinnedMesh || o.material.name !== "Eye") return;
                o.skeleton.update();
                const p = o.geometry.attributes.position;
                for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); eyeSpots[v.x < 0 ? 0 : 1].expandByPoint(v); }
            });
        }
        a.body.traverse(function (o) { if (o.isMesh && /^Eye/.test(o.material.name)) o.visible = false; });
        const face = new THREE.Group(), std = function (hex, r) { return new THREE.MeshStandardMaterial({ color: hex, roughness: r, envMapIntensity: 0.7 }); };
        const white = std(0xfbfaf5, 0.25), iris = std(0x4a7a3a, 0.2), dark = std(0x0d0907, 0.1), shine = new THREE.MeshBasicMaterial({ color: 0xffffff }), ball = new THREE.SphereGeometry(1, 20, 16);
        const dab = function (m, x, y, z, sx, sy, sz) { const o = new THREE.Mesh(ball, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); face.add(o); return o; };
        let front = 0, cx = 0, cy = 0;
        eyeSpots.forEach(function (b) {
            const c = b.getCenter(V(0, 0, 0)), z = b.max.z;
            front = Math.max(front, z); cx += c.x / 2; cy += c.y / 2;
            const y = c.y - 0.002, zz = z - 0.008;
            dab(white, c.x, y, zz, 0.0185, 0.0165, 0.012);
            dab(iris, c.x, y, zz + 0.0075, 0.0105, 0.0115, 0.0062);
            dab(dark, c.x, y, zz + 0.0105, 0.0062, 0.0072, 0.0045);
            // Eyelid and a gently raised brow
            const side = c.x < 0 ? -1 : 1, lid = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.36), std(0, 0.6));
            lid.material.color.copy(skin).multiplyScalar(0.92); lid.scale.set(0.0197, 0.0178, 0.0135); lid.position.set(c.x, y, zz); lid.rotation.x = 0.25; face.add(lid);
            const brow = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0036, 8, 14, Math.PI * 0.46), std(0x3d2413, 0.9));
            brow.rotation.z = Math.PI * 0.27 - side * 0.12; brow.scale.set(1, 0.62, 1.3); brow.position.set(c.x + side * 0.002, y + 0.0145, zz + 0.008); face.add(brow);
            dab(shine, c.x + 0.004, y + 0.0045, zz + 0.0145, 0.0024, 0.0026, 0.001);
        });
        const smile = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0042, 8, 20, Math.PI * 0.72), std(0x8a3f30, 0.6));
        smile.rotation.z = Math.PI + Math.PI * 0.14;
        smile.position.set(cx, cy - 0.066, front - 0.002);
        face.add(smile);
        a.body.add(face); face.updateMatrixWorld(true); head.attach(face);
    }
    const HEAD = 1.24;   // a slightly bigger head reads as younger and friendlier
    kit.explorer = function (c) {
        const a = makeActor("explorer"), g = new THREE.Group();
        const shirt = new THREE.Color(c.shirt), skin = new THREE.Color(0xd99a6c), pack = new THREE.Color(c.pack);
        a.body.traverse(function (o) {
            if (!o.isMesh) return;
            const part = o.name + (o.parent ? o.parent.name : ""), n = o.material.name, m = o.material.color;
            if (/Backpack/.test(part)) { if (n === "Gold") m.set(0xd6a83c); else m.copy(pack).multiplyScalar(n === "Brown" ? 0.5 : n === "Green" ? 0.75 : 1); }
            else if (n === "Skin") { m.copy(skin); o.material.roughness = 0.6; }
            else if (n === "Green") m.copy(shirt);
            else if (n === "LightGreen") m.copy(shirt).lerp(new THREE.Color(0xffffff), 0.28);
            else if (n === "Brown") m.set(/Legs/.test(part) ? 0x6b5a42 : 0x6b3f22);
            else if (n === "Brown2") m.set(0x4a3524);
            else if (n === "Hair") m.set(0x5a3418);
            else if (n === "Grey") m.set(0x7a4a28);
            else if (n === "Black") m.set(0x2b211a);
            else if (n === "Eye") { m.set(0x140c08); o.material.roughness = 0.15; }
        });
        const h = measureHead(a), head = a.body.getObjectByName("Head"), neck = a.body.getObjectByName("Neck");
        const size = h.box.getSize(V(0, 0, 0)), mid = h.box.getCenter(V(0, 0, 0));
        a.body.updateMatrixWorld(true);
        const hat = c.hat(size, mid, h.box);
        a.body.add(hat); hat.updateMatrixWorld(true); head.attach(hat);
        addFace(a, head, skin);
        const scarf = c.scarf(h.box, mid); a.body.add(scarf); scarf.updateMatrixWorld(true); neck.attach(scarf);
        a.after = function () { head.scale.setScalar(HEAD); };
        a.after();
        g.add(a.body);
        actors.push(a);
        g.userData.actor = a;
        return g;
    };
    // Freezes the explorer in a pose for the picture on the question card
    kit.pose = function (a, clip, at) {
        Object.keys(a.clips).forEach(function (k) { a.clips[k].stop(); });
        a.clips[clip].reset().play(); a.clips[clip].setEffectiveWeight(1); a.clips[clip].time = at; a.now = clip; a.mixer.update(0); a.after();
    };
    kit.dropActor = function (a) { actors = actors.filter(function (x) { return x !== a; }); };

    /* ---------- every frame ---------- */
    const toCam = new THREE.Vector2(), rel = new THREE.Vector2();
    kit.tick = function (dt, now, camera, focus) {
        time.value = now;
        actors.forEach(function (a) {
            if (a.think) { if (a.body.parent && a.body.parent.position.distanceToSquared(focus) > 1600) return; a.think(dt); }
            a.mixer.update(dt);
            if (a.after) a.after();
        });
        kit.movers.forEach(function (move) { move(now); });
        if (kit.tex.water) kit.tex.water.offset.set(now * 0.012, now * 0.045);
        // Hide a tree while it stands between the camera and the explorer
        toCam.set(camera.position.x - focus.x, camera.position.z - focus.z);
        const len2 = toCam.lengthSq() || 1;
        seeThrough.forEach(function (t) {
            rel.set(t.position.x - focus.x, t.position.z - focus.z);
            const k = Math.max(0, Math.min(1.25, rel.dot(toCam) / len2));
            t.visible = Math.hypot(rel.x - toCam.x * k, rel.y - toCam.y * k) > (k > 0.04 ? 2.9 : 1.2) && Math.hypot(rel.x - toCam.x, rel.y - toCam.y) > 5.5;
        });
    };

    /* ---------- detail levels ----------
       0 High, 1 Balanced, 2 Medium, 3 Low, 4 Light (no shadows),
       5 Very light (real ground, no small plants), 6 Simple shapes.
       On Auto, the game measures its speed and moves one level at a time, down or up.
       sharp: picture sharpness. grass: share of the full amount of grass. */
    const LEVELS = [
        { name: "High", sharp: 2, grass: 1 },
        { name: "Balanced", sharp: 1.5, grass: 0.42 },
        { name: "Medium", sharp: 1.25, grass: 0.3 },
        { name: "Low", sharp: 1, grass: 0.16 },
        { name: "Light", sharp: 1, grass: 0.1, noShadow: true },
        { name: "Very light", sharp: 0.8, grass: 0, noShadow: true, bare: true },
        { name: "Simple shapes", sharp: 1, grass: 0, noShadow: true }
    ];
    const SIMPLE = 6, LIGHT = 4;
    const CHOICES = { high: 0, balanced: 1, light: LIGHT };
    const WINDOW = 2.5;                // seconds in one speed reading
    // Three slow readings, because one short hiccup can spoil two in a row
    const SLOW = 22, VERY_SLOW = 12, CANNOT_RUN = 8, FAST = 40;   // pictures a second
    const SLOW_READINGS = 3, LONG_READINGS = 6, FAST_READINGS = 4;
    let frames = 0, spent = 0, gaps = 0, settling = 4, slowRun = 0, fastRun = 0;
    let lastFps = 0, climbWait = FAST_READINGS, sinceClimb = Infinity;

    function applyLevel(renderer, sun) {
        const L = LEVELS[level], built = lite ? LEVELS[1].grass : 1;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, L.sharp));
        thinning.forEach(function (m) {
            if (m.userData.fullCount === undefined) m.userData.fullCount = m.count;
            m.count = Math.floor(m.userData.fullCount * Math.min(1, L.grass / built));
        });
        smallPlants.forEach(function (m) { m.visible = !L.bare; });
        if (sun) sun.castShadow = !L.noShadow;
    }
    function startReading(wait) { frames = spent = slowRun = fastRun = 0; settling = wait; }
    function moveTo(next, renderer, sun) {
        level = next;
        // Remember whether this device manages High, so its next visit starts in the right place
        try { localStorage.setItem(HIGH_KEY, level === 0 ? "1" : "0"); } catch (e) {}
        applyLevel(renderer, sun);
        startReading(1);
    }

    // Called after each realm is built. Building is slow, so those first seconds do not count
    kit.keepPace = function (renderer, sun) { applyLevel(renderer, sun); startReading(4); };

    // Returns true when even Very light cannot run, so the game should use its simple shapes
    kit.watchSpeed = function (dt, renderer, sun) {
        if (!kit.ready || dt <= 0) return false;
        if (document.hidden) { startReading(2); return false; }
        // One long gap is a pause or another app. Several in a row are a very slow device
        if (dt > 1.5) { gaps++; if (gaps < 4) { startReading(1); return false; } } else gaps = 0;
        if (settling > 0 && gaps < 4) { settling -= dt; return false; }
        frames++; spent += dt;
        if (spent < WINDOW) return false;
        const fps = lastFps = frames / spent;
        sinceClimb += spent;
        frames = spent = 0;
        if (kit.choice !== "auto") return false;

        const limit = level < LIGHT ? SLOW : level === LIGHT ? VERY_SLOW : CANNOT_RUN;
        slowRun = fps < limit ? slowRun + 1 : 0;
        fastRun = fps > FAST ? fastRun + 1 : 0;
        if (slowRun >= (level < LIGHT ? SLOW_READINGS : LONG_READINGS)) {
            // Slow again soon after moving up: wait longer before the next try
            if (sinceClimb < 30) climbWait = Math.min(64, climbWait * 2);
            if (level + 1 === SIMPLE) { level = SIMPLE; kit.ready = false; renderer.setPixelRatio(1); return true; }
            moveTo(level + 1, renderer, sun);
        } else if (fastRun >= climbWait && level > 0) {
            sinceClimb = 0;
            moveTo(level - 1, renderer, sun);
        }
        return false;
    };

    // The choice in the pause menu. The world has to be drawn again after this
    kit.setChoice = function (choice) {
        kit.choice = choice in CHOICES ? choice : "auto";
        try { localStorage.setItem(CHOICE_KEY, kit.choice); } catch (e) {}
        level = kit.choice === "auto" ? firstLevel() : CHOICES[kit.choice];
        climbWait = FAST_READINGS; sinceClimb = Infinity; lastFps = 0;
        kit.ready = loaded;
    };
    kit.status = function () {
        return { choice: kit.choice, level: kit.ready ? level : SIMPLE, name: LEVELS[kit.ready ? level : SIMPLE].name, fps: Math.round(lastFps), loaded: loaded };
    };
    window.NatureKit = kit;
})();
