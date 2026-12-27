/* ============================================================================
   THE RIDDLE REALM QUEST 3D — COMPLETE ORGANIC 3D WILDERNESS ENGINE
   File: world3d.js
   Decides where everything stands and moves. The detailed look comes from
   nature-kit.js and landmarks.js; the simple shapes here are the fallback.
   Includes:
   - Rising mountain terrain with cached procedural grass, stone & water maps
   - Connected dirt/sandstone curbstone pathway linking Tiles 1 -> 28
   - Fix 2: Zero floating numbers on plain stones, low compact icon-only badges
     for special/landmark stones, Solo nameplate hidden, tight hop arc (0.52),
     stone-top landing puff & pulsing active-stone ring
   - Fix 4: setWorld3DPaused() hook for smooth 60 FPS Gem Run side-game
   - Fix 5b: Off-trail Hidden Ranger Field Cache (1/realm), Trail Keeper golden
     trail sparkles, and full 3D Wardrobe (all hats, scarves, packs, goggles, gloves)
   - Fix 7: All 20 procedural 3D Trail Landmarks + 2–3 stone 3D Side-Trail loops
   - Phase 3: Sandy Coast biome with Coastal Palms, Base Camp tent & campfire
     smoke, Summit Lookout Tower, soaring hawks, beaver, deer, butterflies & leaves
   ============================================================================ */

(function initWilderness3DEngine() {
    "use strict";

    let scene = null;
    let camera = null;
    let renderer = null;
    let worldClock = null;
    let animFrameId = null;
    let worldPaused = false;
    let resizeBound = false;
    let dicePopupHideTimer = null;

    let sunLight = null;
    let hemiLight = null;
    let raycaster = null;
    let pointerVec = null;

    let tileMeshes = [];
    let specialTileSprites = [];
    let pawnMeshes = {};
    let interactiveWorldProps = [];
    let animatedWildlife = [];
    let driftingClouds = [];
    let worldParticles = [];
    let spinningDecor = [];
    let sideTrailMeshes = {};
    let sideTrailWorldPos = {};
    let phase3SmokePuffs = [];
    let phase3Butterflies = [];
    let phase3FallingLeaves = [];

    let waterMesh = null;
    let worldWaterCfg = null;
    let campfireFlame = null;
    let campfireWorldPos = null;
    let summitFlagMesh = null;
    let activeStoneRing = null;
    let hiddenRelicGroup = null;
    let stepMarkers = [];
    let goalSite = null;

    const SURFACE_CACHE = {};

    // The photo-textured scenery in nature-kit.js. Until it has loaded, the simple shapes below are used.
    const kit = window.NatureKit || null;
    let kitAsked = false;
    let lastMarkers = [];
    function rich() { return Boolean(kit && kit.ready); }

    const cameraOrbit = {
        yaw: 0,
        pitch: 0.42,
        zoom: 1.0,
        isDragging: false,
        dragMoved: false,
        lastX: 0,
        lastY: 0,
        lastPinchDist: 0,
        shakeTimer: 0
    };

    /* ------------------------------------------------------------------------
       1. CACHED PROCEDURAL TEXTURES & MATERIAL HELPERS
       ------------------------------------------------------------------------ */
    function getSurfaceTextures() {
        if (SURFACE_CACHE.ready) return SURFACE_CACHE;

        const makeBump = function (kind) {
            const c = document.createElement("canvas");
            c.width = 256;
            c.height = 256;
            const ctx = c.getContext("2d");
            ctx.fillStyle = kind === "stone" ? "#888888" : "#707070";
            ctx.fillRect(0, 0, 256, 256);
            for (let i = 0; i < 1500; i++) {
                const v = kind === "stone"
                    ? (90 + Math.floor(Math.random() * 110))
                    : (75 + Math.floor(Math.random() * 90));
                ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
                ctx.fillRect(Math.random() * 256, Math.random() * 256, kind === "stone" ? 3 : 2, kind === "stone" ? 3 : 5);
            }
            const tex = new THREE.CanvasTexture(c);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            return tex;
        };

        const makeWaterTex = function () {
            const c = document.createElement("canvas");
            c.width = 256;
            c.height = 256;
            const ctx = c.getContext("2d");
            ctx.fillStyle = "#0ea5e9";
            ctx.fillRect(0, 0, 256, 256);
            ctx.strokeStyle = "rgba(240, 249, 255, 0.36)";
            ctx.lineWidth = 2.5;
            for (let w = 0; w < 14; w++) {
                ctx.beginPath();
                for (let x = 0; x <= 256; x += 24) {
                    const wy = w * 18 + Math.sin(x * 0.05 + w) * 4;
                    if (x === 0) ctx.moveTo(x, wy);
                    else ctx.lineTo(x, wy);
                }
                ctx.stroke();
            }
            const tex = new THREE.CanvasTexture(c);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            return tex;
        };

        SURFACE_CACHE.grassBump = makeBump("grass");
        SURFACE_CACHE.grassBump.repeat.set(22, 22);
        SURFACE_CACHE.stoneBump = makeBump("stone");
        SURFACE_CACHE.stoneBump.repeat.set(4, 4);
        SURFACE_CACHE.waterMap = makeWaterTex();
        SURFACE_CACHE.waterMap.repeat.set(3, 18);
        SURFACE_CACHE.ready = true;
        return SURFACE_CACHE;
    }

    function stdMat(colorHex, opts) {
        const m = plainMat(colorHex, opts);
        return rich() ? kit.dress(m, colorHex) : m;
    }
    // The same without a wood or stone surface, for clothes and fur
    function plainMat(colorHex, opts) {
        return new THREE.MeshStandardMaterial(Object.assign({ color: colorHex, roughness: 0.82, metalness: 0.04, envMapIntensity: rich() ? 0.6 : 0.2 }, opts || {}));
    }

    function sculptOrganicSphere(radius, widthSegs, heightSegs, jitterAmt, squashY) {
        const geo = new THREE.SphereGeometry(radius, widthSegs || 14, heightSegs || 10);
        const pos = geo.attributes.position;
        const amt = jitterAmt || 0.08;
        const sy = squashY || 1.0;
        for (let i = 0; i < pos.count; i++) {
            const vx = pos.getX(i);
            const vy = pos.getY(i);
            const vz = pos.getZ(i);
            const h = Math.sin(vx * 12.9898 + vy * 78.233 + vz * 37.719) * 43758.5453;
            const n = (h - Math.floor(h) - 0.5) * 2 * amt;
            pos.setXYZ(i, vx * (1 + n), vy * sy * (1 + n * 0.6), vz * (1 + n));
        }
        geo.computeVertexNormals();
        return geo;
    }

    function labelTexture(canvas) {
        const t = new THREE.CanvasTexture(canvas);
        t.encoding = THREE.sRGBEncoding;
        return t;
    }

    function createContactShadow(radius) {
        if (rich()) return kit.softShadow(radius || 0.9);
        const mesh = new THREE.Mesh(
            new THREE.CircleGeometry(radius || 0.9, 18),
            new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.24, depthWrite: false })
        );
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y = 0.03;
        return mesh;
    }

    function createSkyTexture(theme) {
        const c = document.createElement("canvas");
        c.width = 512;
        c.height = 256;
        const ctx = c.getContext("2d");
        const grad = ctx.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0.0, (theme && theme.skyTop) || "#38bdf8");
        grad.addColorStop(0.48, (theme && theme.skyHorizon) || "#bae6fd");
        grad.addColorStop(0.54, "#fef9c3");
        grad.addColorStop(1.0, (theme && theme.biome === "gorge") ? "#7c2d12" : "#1e3a2f");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 256);
        const tex = new THREE.CanvasTexture(c);
        tex.mapping = THREE.EquirectangularReflectionMapping;
        return tex;
    }

    function disposeSceneResources() {
        if (!scene) return;
        const cached = new Set([SURFACE_CACHE.grassBump, SURFACE_CACHE.stoneBump, SURFACE_CACHE.waterMap]);
        scene.traverse(function (obj) {
            if (obj.geometry && typeof obj.geometry.dispose === "function") obj.geometry.dispose();
            if (obj.material) {
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                mats.forEach(function (m) {
                    if (m.map && !cached.has(m.map) && !(kit && kit.isShared(m.map)) && typeof m.map.dispose === "function") m.map.dispose();
                    if (typeof m.dispose === "function") m.dispose();
                });
            }
        });
        if (scene.background && scene.background.isTexture && !cached.has(scene.background)) {
            scene.background.dispose();
        }
        while (scene.children.length > 0) scene.remove(scene.children[0]);
    }

    /* ------------------------------------------------------------------------
       2. RISING MOUNTAIN TERRAIN & TRAIL COORDINATE MATH
       ------------------------------------------------------------------------ */
    function trailCenterX(z) {
        const idxApprox = (24 - z) / 2.35;
        return Math.sin(idxApprox * 0.5) * 7.2 + Math.cos(idxApprox * 0.22) * 2.1;
    }

    function terrainHeight(x, z) {
        const total = window.BOARD_TILES || 28;
        const minZ = 24 - (total - 1) * 2.35;
        const t = Math.max(0, Math.min(1, (24 - z) / (24 - minZ)));
        const baseSlope = t * 7.5;
        const fromTrail = x - trailCenterX(z);
        const distFromTrail = Math.abs(fromTrail);
        const corridorFlat = Math.max(0, distFromTrail - 4.2);
        let sideHills = Math.sin(x * 0.11) * Math.cos(z * 0.08) * Math.min(6.5, corridorFlat * 0.24) +
            Math.max(0, corridorFlat - 3) * 0.16;
        if (kit) {
            // Natural lumps and hollows, growing away from the trail
            sideHills += (kit.noise(x * 0.055 + 5, z * 0.055, 4) - 0.42) * Math.min(13, Math.max(0, corridorFlat - 2) * 0.75) +
                (kit.noise(x * 0.4, z * 0.4, 2) - 0.37) * Math.min(0.5, corridorFlat * 0.12);
        }
        if (worldWaterCfg) {
            const edge = Math.abs(x - worldWaterCfg.cx(z)) - worldWaterCfg.half;
            if (worldWaterCfg.sea) {
                // The land falls away to the beach on the left
                const from = Math.min(-15.5, trailCenterX(z) - 5.2);
                const k = Math.max(0, Math.min(1, (trailCenterX(z) - 4.2 - x) / (trailCenterX(z) - 4.2 - from)));
                const drop = k * k * (3 - 2 * k);
                return (baseSlope + sideHills * (1 - drop)) * (1 - drop) +
                    drop * (worldWaterCfg.level(z) + 0.25 - Math.max(0, from - x) * 0.13);
            }
            if (edge < 4) {
                const k = Math.max(0, Math.min(1, 1 - edge / 4));
                const dip = k * k * (3 - 2 * k);
                return baseSlope + sideHills * (1 - dip) - dip * 1.9;
            }
        }
        return baseSlope + sideHills;
    }

    function slopeAt(z) {
        const total = window.BOARD_TILES || 28;
        return Math.max(0, Math.min(1, (24 - z) / ((total - 1) * 2.35))) * 7.5;
    }

    // Where the stones of a side trail go: an arc from the fork back to the main trail
    function sideTrailPoints(st) {
        const a = getTileWorldPosition(st.forkIndex), b = getTileWorldPosition(st.rejoinIndex), pts = [a];
        for (let s = 0; s < st.tiles.length; s++) {
            const frac = (s + 1) / (st.tiles.length + 1);
            const x = a.x + (b.x - a.x) * frac + Math.sin(frac * Math.PI) * 5.2 * (st.side || 1);
            const z = a.z + (b.z - a.z) * frac;
            pts.push(new THREE.Vector3(x, terrainHeight(x, z), z));
        }
        pts.push(b);
        return pts;
    }

    function getTileWorldPosition(index) {
        const z = 24 - index * 2.35;
        const x = trailCenterX(z);
        const y = terrainHeight(x, z);
        return new THREE.Vector3(x, y, z);
    }

    function getPlayerTargetWorldPos(player, idx, totalPlayers) {
        if (player && player.sideTrail && player.sideTrail.id) {
            const key = player.sideTrail.id + ":" + (player.sideTrail.step || 0);
            if (sideTrailWorldPos[key]) {
                return sideTrailWorldPos[key].clone();
            }
        }
        const pos = getTileWorldPosition((player && player.position) || 0);
        if (totalPlayers > 1) {
            const ang = idx * 1.45;
            pos.x += Math.cos(ang) * 0.44;
            pos.z += Math.sin(ang) * 0.44;
        }
        return pos;
    }

    /* ------------------------------------------------------------------------
       3. FIX 2 COMPACT SPRITES, FLOATING TEXT & PARTICLE BURSTS
       ------------------------------------------------------------------------ */
    function createCompactLandmarkSprite(iconText, borderHex) {
        const canvas = document.createElement("canvas");
        canvas.width = 128;
        canvas.height = 88;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(18, 12, 92, 64, 22);
        else ctx.rect(18, 12, 92, 64);
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = borderHex || "#fde047";
        ctx.stroke();
        ctx.font = '38px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(iconText || "🧭", 64, 46);

        const tex = labelTexture(canvas);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ toneMapped: false, map: tex, transparent: true, depthTest: true }));
        sp.scale.set(0.92, 0.63, 1);
        return sp;
    }

    function createNameTagSprite(text, bgHex) {
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 72;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = bgHex || "#0f172a";
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(10, 10, 236, 52, 18);
        else ctx.rect(10, 10, 236, 52);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#fde047";
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 26px Fredoka, Nunito, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, 128, 37);

        const tex = labelTexture(canvas);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ toneMapped: false, map: tex, transparent: true }));
        sp.scale.set(1.5, 0.42, 1);
        return sp;
    }

    function spawnBurst(worldPos, opts) {
        if (!scene || !worldPos) return;
        const cfg = Object.assign({ count: 14, colors: [0xfbbf24, 0xfef08a, 0x34d399], speed: 2.8, life: 0.85, shape: "oct" }, opts || {});
        for (let i = 0; i < cfg.count; i++) {
            const col = cfg.colors[i % cfg.colors.length];
            const geo = cfg.shape === "sphere" ? new THREE.SphereGeometry(0.11, 8, 6) : new THREE.OctahedronGeometry(0.13, 0);
            const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col }));
            m.position.copy(worldPos).add(new THREE.Vector3(0, 0.5, 0));
            const a = Math.random() * Math.PI * 2;
            const sp = (0.35 + Math.random() * 0.8) * cfg.speed;
            m.userData = { vx: Math.cos(a) * sp, vy: 1.6 + Math.random() * 2.4, vz: Math.sin(a) * sp, life: cfg.life, maxLife: cfg.life };
            scene.add(m);
            worldParticles.push(m);
        }
    }

    function floatTextAtWorld(labelText, worldPos, cssClass) {
        if (!camera || !renderer || !worldPos) return;
        const proj = worldPos.clone().project(camera);
        if (proj.z > 1) return;
        const rect = renderer.domElement.getBoundingClientRect();
        const sx = rect.left + (proj.x * 0.5 + 0.5) * rect.width;
        const sy = rect.top + (-proj.y * 0.5 + 0.5) * rect.height;

        const el = document.createElement("div");
        el.textContent = labelText;
        el.style.position = "fixed";
        el.style.left = sx + "px";
        el.style.top = sy + "px";
        el.style.transform = "translate(-50%, -50%)";
        el.style.zIndex = "35";
        el.style.pointerEvents = "none";
        el.style.fontFamily = "Fredoka, Nunito, sans-serif";
        el.style.fontWeight = "800";
        el.style.fontSize = "15px";
        el.style.padding = "4px 10px";
        el.style.borderRadius = "999px";
        el.style.background = cssClass === "float-blue" ? "rgba(14,165,233,0.92)" : "rgba(251,191,36,0.94)";
        el.style.color = cssClass === "float-blue" ? "#ffffff" : "#0f172a";
        el.style.boxShadow = "0 6px 16px rgba(0,0,0,0.35)";
        el.style.transition = "transform 1.1s ease-out, opacity 1.1s ease-out";
        document.body.appendChild(el);
        requestAnimationFrame(function () {
            el.style.transform = "translate(-50%, -170%) scale(1.06)";
            el.style.opacity = "0";
        });
        setTimeout(function () {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, 1150);
    }

    function celebrateAtPlayer(player, labelText, isBig) {
        if (!player) return;
        const pawn = pawnMeshes[player.id];
        if (!pawn) return;
        pawn.userData.jumpTimer = isBig ? 1.4 : 0.9;
        spawnBurst(pawn.position, {
            count: isBig ? 32 : 16,
            colors: [0xfde047, 0x34d399, 0x38bdf8, 0xfb7185],
            speed: isBig ? 4.2 : 2.6,
            life: isBig ? 1.25 : 0.9
        });
        if (labelText) floatTextAtWorld(labelText, pawn.position.clone().add(new THREE.Vector3(0, 2.1, 0)));
    }

    function triggerCelebrationJump(playerId) {
        const pawn = pawnMeshes[playerId];
        if (!pawn) return;
        pawn.userData.jumpTimer = 0.95;
        spawnBurst(pawn.position, { count: 18, colors: [0xfbbf24, 0xfef08a, 0x34d399] });
    }

    function triggerHazardDustPuff(tileIndex) {
        const pos = getTileWorldPosition(tileIndex || 0);
        spawnBurst(pos, { count: 14, colors: [0xd6d3d1, 0x94a3b8], speed: 2.2, shape: "sphere" });
        cameraOrbit.shakeTimer = 0.32;
    }

    /* ------------------------------------------------------------------------
       4. SCENERY, WILDLIFE, HIDDEN CACHE & ALL 20 TRAIL LANDMARKS
       ------------------------------------------------------------------------ */
    const TREE_INFO = {
        fir: { title: "Old-Growth Douglas Fir", fact: "Evergreen conifers keep wax-coated needles year-round, sheltering birds and capturing mountain mist!" },
        palm: { title: "Coastal Shore Palm", fact: "Flexible coastal palms bend safely in strong ocean breezes and shade sandy shorelines!" },
        leaf: { title: "Broadleaf Shade Tree", fact: "Broad, flat leaves catch lots of sunlight, which the tree uses to make its own food." }
    };

    // One real-looking tree beside the trail, far enough back to leave the view open
    function addTrailTree(i, pos) {
        const amount = kit.look.treeAmount || 1;
        if (i < 2 || i % (amount < 0.5 ? 4 : 2) !== 0) return;
        const side = i % 4 === 0 ? -1 : 1;
        const x = pos.x + side * (6.9 + (i % 3) * 1.5), z = pos.z + (i % 5) * 0.3;
        const y = terrainHeight(x, z);
        if (worldWaterCfg && y < worldWaterCfg.level(z) + 0.4 && x < worldWaterCfg.shoreX) return;
        const kind = kit.treeKindFor(i);
        const tree = kit.tree(kind, (0.82 + (i % 3) * 0.13) * Math.min(1.25, kit.look.treeScale || 1), i);
        tree.position.set(x, y - 0.05, z);
        tree.userData.interactInfo = TREE_INFO[kind];
        scene.add(tree);
        interactiveWorldProps.push(tree);
    }

    // Sky, ground, water, mountains, grass, rocks and woods, all from nature-kit.js
    function buildRichWorld(theme, gs) {
        const total = window.BOARD_TILES || 28;
        const stones = [], keepClear = [];
        for (let i = 0; i < total; i++) {
            const p = getTileWorldPosition(i);
            stones.push(p);
            const tile = gs.boardTiles[i];
            if (tile && tile.type === "landmark") keepClear.push([p.x + (i % 2 === 0 ? 2.45 : -2.45), p.z, 1.4]);
            if (i % 2 === 0) keepClear.push([p.x + (i % 4 === 0 ? -1 : 1) * (6.9 + (i % 3) * 1.5), p.z, 1.2]);
        }
        const sides = (gs.sideTrails || []).map(sideTrailPoints);
        (gs.sideTrails || []).forEach(function (st, k) {
            sides[k].slice(1, -1).forEach(function (p) { stones.push(p); keepClear.push([p.x + (st.side || 1) * 1.1, p.z, 2.6]); });
        });
        const start = stones[0], site = stones[total - 2], top = stones[total - 1];
        keepClear.push([start.x - 2.2, start.z + 1.6, 3], [site.x + 3.1, site.z, 2.4], [top.x, top.z - 3.6, 2.6],
            [stones[18].x - 4.2, stones[18].z, 1], [stones[6].x - 5.2, stones[6].z, 1], [stones[14].x + 5.2, stones[14].z, 1.4],
            [stones[10].x + 5.4, stones[10].z, 1.2], [stones[22].x - 5.6, stones[22].z, 1.4]);
        const cameraSpots = stones.map(function (p, i) {
            const ahead = stones[Math.min(total - 1, i + 3)], yaw = Math.atan2(p.x - ahead.x, p.z - ahead.z || 1) * 0.85;
            return [p.x + Math.sin(yaw) * 11.5, p.z + Math.cos(yaw) * 11.5];
        });
        const built = kit.build({
            cameraSpots: cameraSpots,
            scene: scene, renderer: renderer, theme: theme, level: gs.level || 1, total: total,
            trailX: trailCenterX, heightAt: terrainHeight, water: worldWaterCfg, sideTrails: sides, stones: stones, keepClear: keepClear,
            clearings: [[start.x - 1.6, start.z + 1.8, 3.4], [site.x + 3.1, site.z, 2.9], [top.x, top.z - 2, 3.6]]
        });
        waterMesh = built.water;
        kit.keepPace(renderer, sunLight);
    }

    function createPineTree(x, y, z, scale) {
        const s = scale || 1;
        const g = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.28 * s, 1.8 * s, 10), stdMat(0x6b3a19, { roughness: 0.92 }));
        trunk.position.y = 0.9 * s;
        trunk.castShadow = true;
        g.add(trunk);
        [0x14532d, 0x166534, 0x15803d, 0x228b44].forEach(function (col, idx) {
            const cone = new THREE.Mesh(new THREE.ConeGeometry((1.55 - idx * 0.28) * s, (1.85 - idx * 0.2) * s, 12), stdMat(col, { roughness: 0.85 }));
            cone.position.y = (1.85 + idx * 0.85) * s;
            cone.castShadow = true;
            g.add(cone);
        });
        g.add(createContactShadow(1.1 * s));
        g.position.set(x, y, z);
        g.userData.interactInfo = {
            title: "Old-Growth Douglas Fir",
            fact: "Evergreen conifers keep wax-coated needles year-round, sheltering birds and capturing mountain mist!"
        };
        return g;
    }

    function createCoastalPalmTree(x, y, z, scale) {
        const s = scale || 1;
        const group = new THREE.Group();
        const trunkMat = stdMat(0xa16207, { roughness: 0.9 });
        const frondMat = stdMat(0x22c55e, { roughness: 0.72 });
        const cocoMat = stdMat(0x78350f, { roughness: 0.85 });

        let curX = 0, curY = 0;
        for (let seg = 0; seg < 5; seg++) {
            const lean = seg * 0.08;
            const cyl = new THREE.Mesh(
                new THREE.CylinderGeometry((0.15 - seg * 0.015) * s, (0.18 - seg * 0.015) * s, 0.72 * s, 10),
                trunkMat
            );
            curX += Math.sin(lean) * 0.34 * s;
            curY += 0.62 * s;
            cyl.position.set(curX, curY - 0.31 * s, 0);
            cyl.rotation.z = -lean;
            cyl.castShadow = true;
            group.add(cyl);
        }
        const crownY = curY;
        for (let f = 0; f < 6; f++) {
            const ang = (f / 6) * Math.PI * 2;
            const frondGroup = new THREE.Group();
            const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.45 * s, 10, 6), frondMat);
            leaf.scale.set(2.4, 0.12, 0.65);
            leaf.position.set(0.88 * s, -0.08 * s, 0);
            leaf.rotation.z = -0.32;
            leaf.castShadow = true;
            frondGroup.add(leaf);
            frondGroup.position.set(curX, crownY, 0);
            frondGroup.rotation.y = ang;
            group.add(frondGroup);
        }
        [[-0.14, 0.1], [0.14, -0.1], [0, 0.14]].forEach(function (co) {
            const nut = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 8, 8), cocoMat);
            nut.position.set(curX + co[0] * s, crownY - 0.18 * s, co[1] * s);
            group.add(nut);
        });
        group.add(createContactShadow(0.95 * s));
        group.position.set(x, y, z);
        group.rotation.y = (x + z) * 0.7;
        group.userData.interactInfo = {
            title: "Coastal Shore Palm",
            fact: "Flexible coastal palms bend safely in strong ocean breezes and shade sandy shorelines!"
        };
        return group;
    }

    function createBaseCamp(pos) {
        const g = new THREE.Group();
        let tent;
        if (rich()) {
            tent = kit.tent();
            tent.position.set(-3.5, 0, 0.6);
            tent.rotation.y = 0.75;
        } else {
            tent = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.0, 4), stdMat(0xf59e0b, { roughness: 0.78 }));
            tent.position.set(-3.1, 1.0, 1.1);
            tent.rotation.y = Math.PI / 4 + 0.35;
            tent.castShadow = true;
        }
        g.add(tent);

        const rockMat = stdMat(0x64748b, { roughness: 0.9 });
        for (let r = 0; r < 7; r++) {
            const a = (r / 7) * Math.PI * 2;
            const st = rich() ? kit.rockMesh(r, 0.46) : new THREE.Mesh(sculptOrganicSphere(0.20, 8, 6, 0.12, 0.7), rockMat);
            st.rotation.y = r * 2;
            st.position.set(-1.35 + Math.cos(a) * 0.6, rich() ? 0 : 0.12, 2.35 + Math.sin(a) * 0.6);
            g.add(st);
        }
        for (let k = 0; k < 3; k++) {
            const log = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.85, 8), stdMat(0x451a03));
            log.position.set(-1.35, 0.14, 2.35);
            log.rotation.set(Math.PI / 2 - 0.22, 0, k * 1.05);
            g.add(log);
        }
        campfireFlame = rich() ? kit.flame() : new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
        campfireFlame.position.set(-1.35, 0.42, 2.35);
        g.add(campfireFlame);
        campfireWorldPos = pos.clone().add(new THREE.Vector3(-1.35, 0.9, 2.35));

        const light = new THREE.PointLight(0xfb923c, 1.2, 9);
        light.position.set(-1.35, 1.0, 2.35);
        g.add(light);

        g.position.copy(pos);
        g.userData.interactInfo = {
            title: "Explorer's Footing",
            fact: "Base Camp is where every great wilderness expedition starts—pack water, map, and curiosity!"
        };
        return g;
    }

    function createSummitTower(pos) {
        if (rich()) {
            const tower = kit.summitTower(function (flag) { summitFlagMesh = flag; });
            tower.position.copy(pos);
            return tower;
        }
        const g = new THREE.Group();
        const woodMat = stdMat(0x78350f, { roughness: 0.86 });
        const roofMat = stdMat(0xb91c1c, { roughness: 0.72 });
        [[-1.0, -1.0], [1.0, -1.0], [-1.0, 1.0], [1.0, 1.0]].forEach(function (st) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8), woodMat);
            leg.position.set(st[0], 1.6, st[1] - 3.6);
            leg.castShadow = true;
            g.add(leg);
        });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 2.8), woodMat);
        deck.position.set(0, 3.2, -3.6);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 1.9), stdMat(0xfef3c7, { roughness: 0.78 }));
        cab.position.set(0, 4.05, -3.6);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.05, 1.2, 4), roofMat);
        roof.position.set(0, 5.4, -3.6);
        roof.rotation.y = Math.PI / 4;

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), stdMat(0xe2e8f0, { metalness: 0.4 }));
        pole.position.set(1.3, 4.3, -2.5);
        summitFlagMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.52, 0.05), stdMat(0xfbbf24, { roughness: 0.5 }));
        summitFlagMesh.position.set(1.85, 5.05, -2.5);

        const arch = new THREE.Mesh(
            new THREE.TorusGeometry(2.05, 0.18, 12, 28, Math.PI),
            stdMat(0xf59e0b, { metalness: 0.55, roughness: 0.25 })
        );
        arch.position.set(0, 0.35, 0);
        g.add(deck, cab, roof, pole, summitFlagMesh, arch);
        g.position.copy(pos);
        return g;
    }

    /* The thing to fix in this realm (realm-goals.js) stands beside the last stone before the summit.
       Parts not found yet show as faint blue shapes. */
    function buildGoalSite() {
        const goal = (typeof window.getCurrentRealmGoal === "function") ? window.getCurrentRealmGoal() : null;
        if (!goal) return;
        const makers = {
            box: function (s) { return new THREE.BoxGeometry(s[0], s[1], s[2]); },
            cyl: function (s) { return new THREE.CylinderGeometry(s[0], s[1], s[2], 18); },
            ball: function (s) { return new THREE.SphereGeometry(s[0], 18, 14); },
            cone: function (s) { return new THREE.ConeGeometry(s[0], s[1], 4); },
            ring: function (s) { return new THREE.TorusGeometry(s[0], s[1], 10, 28); },
            bowl: function (s) { return new THREE.SphereGeometry(s[0], 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); }
        };
        function pieces(shapes, outline) {
            const g = new THREE.Group();
            (shapes || []).forEach(function (s) {
                const mat = outline
                    ? new THREE.MeshBasicMaterial({ color: 0x1e40af, transparent: true, opacity: 0.26, depthWrite: false })
                    : stdMat(s[2], { side: s[0] === "bowl" ? THREE.DoubleSide : THREE.FrontSide });
                const m = new THREE.Mesh(makers[s[0]](s[1]), mat);
                m.position.set(s[3][0], s[3][1], s[3][2]);
                if (s[4]) m.rotation.set(s[4][0], s[4][1], s[4][2]);
                if (s[5]) m.scale.set(s[5][0], s[5][1], s[5][2]);
                m.castShadow = !outline;
                g.add(m);
            });
            return g;
        }
        const at = getTileWorldPosition((window.BOARD_TILES || 28) - 2);
        const x = at.x + 3.1;
        const site = new THREE.Group();
        site.position.set(x, terrainHeight(x, at.z) + 0.05, at.z);
        site.rotation.y = -0.3;
        // The detailed build when it is ready, otherwise the simple shapes
        const build = (rich() && kit.goalBuild && kit.goalBuild(goal)) || {
            base: pieces(goal.base, false),
            parts: goal.parts.map(function (p) { return { real: pieces(p.shapes, false), outline: pieces(p.shapes, true) }; })
        };
        site.add(build.base);
        if (build.done) site.add(build.done);
        build.parts.forEach(function (p) { site.add(p.real, p.outline); });
        site.userData.interactInfo = { isTile: true, title: goal.title, fact: goal.story };
        scene.add(site);
        interactiveWorldProps.push(site);
        goalSite = { parts: build.parts, done: build.done };
        setGoalParts((typeof window.getGoalPartsFound === "function") ? window.getGoalPartsFound() : 0);
        // Put everything that moves in its place before the first picture is drawn
        if (rich()) kit.movers.forEach(function (move) { move(performance.now() * 0.001); });
    }

    function setGoalParts(found) {
        if (!goalSite) return;
        goalSite.parts.forEach(function (p, i) {
            p.real.visible = i < found;
            p.outline.visible = i >= found;
        });
        const finished = found >= goalSite.parts.length;
        if (kit) kit.goalDone = finished;
        if (goalSite.done) goalSite.done.visible = finished;
    }

    // A curved wing with separate feather tips
    function createHawkWing(side, mat) {
        const sh = new THREE.Shape();
        sh.moveTo(0, 0.16);
        sh.quadraticCurveTo(0.45, 0.32, 0.8, 0.2);
        [[1.18, 0.12], [0.98, 0.06], [1.2, -0.02], [0.96, -0.05], [1.12, -0.16], [0.84, -0.14]].forEach(function (p) { sh.lineTo(p[0], p[1]); });
        sh.quadraticCurveTo(0.4, -0.3, 0, -0.2);
        const geo = new THREE.ShapeGeometry(sh, 8);
        geo.rotateX(Math.PI / 2);
        geo.scale(side, 1, 1);
        geo.computeVertexNormals();
        return new THREE.Mesh(geo, mat);
    }

    function createCairn(x, y, z) {
        const g = new THREE.Group();
        const tex = getSurfaceTextures();
        const mat = stdMat(0x94a3b8, { roughness: 0.88, bumpMap: tex.stoneBump, bumpScale: 0.04 });
        [[0.46, 0.18], [0.34, 0.46], [0.24, 0.68], [0.15, 0.85]].forEach(function (st) {
            const s = new THREE.Mesh(sculptOrganicSphere(st[0], 12, 8, 0.1, 0.56), mat);
            s.position.y = st[1];
            s.castShadow = true;
            g.add(s);
        });
        g.add(createContactShadow(0.55));
        g.position.set(x, y, z);
        g.userData.interactInfo = {
            title: "Hiker's Stone Cairn",
            fact: "Stacked stone cairns guide mountain travelers safely across exposed rocky ridges above the treeline."
        };
        return g;
    }

    function createHiddenRealmRelic(x, y, z, realmLevel) {
        const group = new THREE.Group();
        if (rich()) {
            // An old chest half hidden among rocks and ferns, with a slow glint to draw the eye
            const chest = kit.chest();
            chest.rotation.set(0.06, -0.4, 0.08);
            const rocks = [kit.rockMesh(1, 0.7), kit.rockMesh(0, 0.5)], fern = kit.plant("fern", 0);
            rocks[0].position.set(-0.75, 0, -0.35);
            rocks[1].position.set(0.72, 0, -0.3);
            fern.position.set(0.1, 0, -0.62);
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.02, 8, 40), stdMat(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 1.2 }));
            ring.rotation.x = Math.PI / 2;
            ring.position.y = 0.95;
            const lift = new THREE.Group();
            lift.add(ring);
            group.add(chest, rocks[0], rocks[1], fern, lift, createContactShadow(0.7));
            spinningDecor.push({ mesh: lift, speed: 0, bob: true, baseY: 0 });
        } else {
        const ped = new THREE.Mesh(sculptOrganicSphere(0.58, 14, 10, 0.1, 0.48), stdMat(0x64748b, { roughness: 0.85 }));
        ped.position.y = 0.22;
        group.add(ped);

        const floatSpinner = new THREE.Group();
        const chest = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.42, 0),
            stdMat(0xfbbf24, { roughness: 0.22, metalness: 0.6, emissive: 0xf59e0b, emissiveIntensity: 0.45 })
        );
        chest.position.y = 1.02;
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.58, 0.045, 8, 22),
            stdMat(0xfef08a, { roughness: 0.2, emissive: 0xfacc15, emissiveIntensity: 0.6 })
        );
        ring.position.y = 1.02;
        ring.rotation.x = Math.PI / 3;
        floatSpinner.add(chest, ring);
        group.add(floatSpinner, createContactShadow(0.68));
        spinningDecor.push({ mesh: floatSpinner, speed: 1.35, bob: true, baseY: 0 });
        }
        group.position.set(x, y, z);
        group.userData.interactInfo = {
            isHiddenRealmItem: true,
            realmLevel: realmLevel || 1,
            title: "Hidden Ranger Field Cache",
            fact: "Explorers who scan off-trail hillsides discover hidden naturalist caches left by earlier trail keepers!"
        };
        return group;
    }

    function createRiverbankBeaver(x, y, z) {
        const g = new THREE.Group();
        if (rich()) {
            g.add(kit.beaver());
            // Turned toward the trail, so children see its face
            g.rotation.y = 0.75;
        } else {
            const fur = plainMat(0x5c3317, { roughness: 0.88 });
            const dark = plainMat(0x1c1410, { roughness: 0.4 });
            const part = function (r, sx, sy, sz, x, y, z, mat) {
                const m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), mat || fur);
                m.scale.set(sx, sy, sz);
                m.position.set(x, y, z);
                m.castShadow = true;
                g.add(m);
                return m;
            };
            const body = part(0.4, 0.92, 0.85, 1.35, 0, 0.36, -0.05);
            body.rotation.x = -0.2;
            const head = part(0.24, 0.95, 0.9, 1.1, 0, 0.62, 0.5);
            const pale = plainMat(0x8a5a34, { roughness: 0.9 });
            part(0.13, 1.1, 0.8, 1, 0, 0.55, 0.7, pale);
            part(0.04, 1.3, 0.8, 0.8, 0, 0.61, 0.83, dark);
            part(0.05, 0.7, 1, 0.3, 0, 0.47, 0.8, plainMat(0xe8c98a));
            [-1, 1].forEach(function (k) {
                part(0.028, 1, 1, 1, k * 0.13, 0.7, 0.68, dark);
                part(0.06, 1, 1, 0.5, k * 0.17, 0.82, 0.42, pale);
                part(0.09, 0.8, 0.55, 1.5, k * 0.2, 0.06, 0.32, dark);
                part(0.12, 0.8, 0.5, 1.5, k * 0.3, 0.07, -0.25, dark);
            });
            const tail = part(0.3, 0.75, 0.13, 1.5, 0, 0.1, -0.88, plainMat(0x2b211c, { roughness: 0.95 }));
            g.add(body, head, tail);
        }
        g.add(createContactShadow(0.7));
        g.position.set(x, y, z);
        g.userData = {
            animType: rich() ? "" : "beaver",
            phase: Math.random() * 6,
            interactInfo: {
                title: "North American Beaver",
                fact: "Beavers engineer lodges and dams that create rich wetland ponds supporting frogs, turtles, and trout!"
            }
        };
        return g;
    }

    // Fully modelled animals that breathe, look around and graze
    function createLivingAnimal(name, scale, x, z, turn, info) {
        const g = kit.animal(name, scale);
        g.position.set(x, terrainHeight(x, z), z);
        g.rotation.y = turn;
        g.userData.interactInfo = info;
        scene.add(g);
        interactiveWorldProps.push(g);
    }

    const DEER_INFO = {
        title: "White-Tailed Deer",
        fact: "White-tailed deer flash the bright white underside of their tails to warn herd mates when danger is nearby!"
    };

    function createWoodlandDeer(x, y, z) {
        const g = new THREE.Group();
        const coat = stdMat(0xb45309, { roughness: 0.84 });
        [[-0.2, -0.32], [0.2, -0.32], [-0.2, 0.32], [0.2, 0.32]].forEach(function (pt) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.82, 8), coat);
            leg.position.set(pt[0], 0.41, pt[1]);
            g.add(leg);
        });
        const torso = new THREE.Mesh(sculptOrganicSphere(0.45, 14, 10, 0.05, 0.78), coat);
        torso.scale.z = 1.45;
        torso.position.y = 0.92;
        torso.castShadow = true;
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.52, 8), coat);
        neck.position.set(0, 1.28, 0.42);
        neck.rotation.x = 0.25;
        const head = new THREE.Mesh(sculptOrganicSphere(0.22, 12, 8, 0.04, 0.85), coat);
        head.scale.z = 1.3;
        head.position.set(0, 1.52, 0.58);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 6), stdMat(0xf8fafc));
        tail.position.set(0, 1.05, -0.58);
        tail.rotation.x = -0.6;
        g.add(torso, neck, head, tail, createContactShadow(0.75));
        g.position.set(x, y, z);
        g.rotation.y = -0.55;
        g.userData = {
            animType: "deer",
            baseY: y,
            phase: Math.random() * 6,
            interactInfo: {
                title: "White-Tailed Deer",
                fact: "White-tailed deer flash the bright white underside of their tails to warn herd mates when danger is nearby!"
            }
        };
        return g;
    }

    function createTrailLandmarkProp(landmark, x, y, z) {
        const type = (landmark && landmark.propType) || "waterfall";
        const group = rich() ? kit.landmark(type) : new THREE.Group();
        const tex = getSurfaceTextures();

        if (rich()) {
            // Already built by landmarks.js
        } else if (type === "waterfall") {
            const rockMat = stdMat(0x64748b, { roughness: 0.86, bumpMap: tex.stoneBump, bumpScale: 0.04 });
            [[0, 0.42, 0, 0.62], [-0.42, 0.78, -0.12, 0.46], [0.38, 0.72, -0.1, 0.44], [0, 1.12, -0.18, 0.42]].forEach(function (r) {
                const b = new THREE.Mesh(sculptOrganicSphere(r[3], 14, 10, 0.12, 0.78), rockMat);
                b.position.set(r[0], r[1], r[2]);
                b.castShadow = true;
                group.add(b);
            });
            const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.18, 12), stdMat(0x38bdf8, { roughness: 0.16, emissive: 0x0284c7, emissiveIntensity: 0.28 }));
            chute.position.set(0, 0.64, 0.16);
            chute.rotation.x = 0.24;
            const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.08, 18), stdMat(0x0ea5e9, { roughness: 0.14, emissive: 0x0369a1, emissiveIntensity: 0.2 }));
            pool.position.set(0, 0.05, 0.32);
            const plank = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.32), stdMat(0x92400e, { roughness: 0.82 }));
            plank.position.set(0, 0.16, 0.56);
            group.add(chute, pool, plank);
        } else if (type === "rope_bridge") {
            const postMat = stdMat(0x78350f, { roughness: 0.85 });
            const plankMat = stdMat(0xb45309, { roughness: 0.8 });
            const ropeMat = stdMat(0xfde68a, { roughness: 0.7 });
            [[-0.68, -0.26], [-0.68, 0.26], [0.68, -0.26], [0.68, 0.26]].forEach(function (pt) {
                const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.92, 8), postMat);
                post.position.set(pt[0], 0.46, pt[1]);
                post.castShadow = true;
                group.add(post);
            });
            for (let p = -2; p <= 2; p++) {
                const sag = (4 - p * p) * 0.03;
                const pl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.54), plankMat);
                pl.position.set(p * 0.27, 0.34 - sag, 0);
                group.add(pl);
            }
            [-0.25, 0.25].forEach(function (rz) {
                const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.38, 8), ropeMat);
                rail.rotation.z = Math.PI / 2;
                rail.position.set(0, 0.78, rz);
                group.add(rail);
            });
        } else if (type === "lookout_tower") {
            const woodMat = stdMat(0x78350f, { roughness: 0.85 });
            [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]].forEach(function (st) {
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.25, 8), woodMat);
                leg.position.set(st[0], 0.62, st[1]);
                group.add(leg);
            });
            const deck = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.1, 1.04), woodMat);
            deck.position.y = 1.25;
            const cab = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, 0.72), stdMat(0xfef3c7));
            cab.position.y = 1.58;
            const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.48, 4), stdMat(0xb91c1c));
            roof.position.y = 2.08;
            roof.rotation.y = Math.PI / 4;
            group.add(deck, cab, roof);
        } else if (type === "animal_tracks") {
            const mudPatch = new THREE.Mesh(sculptOrganicSphere(0.74, 16, 10, 0.08, 0.16), stdMat(0x78350f, { roughness: 0.94 }));
            mudPatch.position.y = 0.06;
            group.add(mudPatch);
            const printMat = stdMat(0x3b1d0a, { roughness: 0.95 });
            [[-0.28, -0.18], [-0.04, 0.12], [0.22, -0.08], [0.38, 0.2]].forEach(function (tr) {
                const lobeL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.05, 8), printMat);
                const lobeR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.05, 8), printMat);
                lobeL.position.set(tr[0] - 0.035, 0.11, tr[1]);
                lobeR.position.set(tr[0] + 0.035, 0.11, tr[1]);
                group.add(lobeL, lobeR);
            });
            const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.72, 8), stdMat(0xb45309));
            stake.position.set(-0.48, 0.36, -0.32);
            const sign = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.05), stdMat(0xfbbf24));
            sign.position.set(-0.48, 0.64, -0.32);
            group.add(stake, sign);
        } else if (type === "stream_stones") {
            const brook = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.72), stdMat(0x38bdf8, { roughness: 0.14, emissive: 0x0284c7, emissiveIntensity: 0.22 }));
            brook.position.y = 0.04;
            group.add(brook);
            const stepMat = stdMat(0x94a3b8, { roughness: 0.82, bumpMap: tex.stoneBump, bumpScale: 0.04 });
            [[-0.52, -0.1], [-0.18, 0.12], [0.18, -0.08], [0.52, 0.1]].forEach(function (pt) {
                const st = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.14, 14), stepMat);
                st.position.set(pt[0], 0.11, pt[1]);
                group.add(st);
            });
        } else if (type === "crystal_cave") {
            const arch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.24, 10, 18, Math.PI), stdMat(0x64748b, { roughness: 0.86 }));
            arch.position.set(0, 0.14, -0.1);
            group.add(arch);
            const cols = [0x38bdf8, 0xe879f9, 0x67e8f9];
            [[-0.26, 0.26, 0.06, 0.34, 0.22], [0.02, 0.32, -0.06, 0.44, -0.08], [0.28, 0.24, 0.08, 0.32, -0.26]].forEach(function (cr, idx) {
                const prism = new THREE.Mesh(new THREE.ConeGeometry(0.11, cr[3], 6), stdMat(cols[idx], { roughness: 0.18, emissive: cols[idx], emissiveIntensity: 0.38 }));
                prism.position.set(cr[0], cr[1], cr[2]);
                prism.rotation.z = cr[4];
                group.add(prism);
            });
        } else if (type === "wildflower_meadow") {
            const mound = new THREE.Mesh(sculptOrganicSphere(0.76, 16, 10, 0.08, 0.22), stdMat(0x4d9c3f, { roughness: 0.9 }));
            mound.position.y = 0.08;
            group.add(mound);
            const petalCols = [0xfef08a, 0xf472b6, 0x38bdf8, 0xfb923c, 0xc084fc];
            [[-0.36, 0.16], [-0.12, -0.24], [0.16, 0.26], [0.34, -0.10], [0, 0.02]].forEach(function (fl, idx) {
                const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.36, 6), stdMat(0x15803d));
                stem.position.set(fl[0], 0.26, fl[1]);
                const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.10, 0), stdMat(petalCols[idx]));
                bloom.position.set(fl[0], 0.45, fl[1]);
                group.add(stem, bloom);
            });
        } else if (type === "marsh_boardwalk") {
            const marsh = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.06, 18), stdMat(0x0d9488, { roughness: 0.22 }));
            marsh.position.y = 0.04;
            group.add(marsh);
            for (let b = -2; b <= 2; b++) {
                const plank = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.62), stdMat(0xb45309));
                plank.position.set(b * 0.26, 0.22, 0);
                group.add(plank);
            }
            [[-0.48, -0.42], [0.46, 0.44], [0.54, -0.36]].forEach(function (rd) {
                const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.76, 6), stdMat(0x166534));
                stalk.position.set(rd[0], 0.38, rd[1]);
                const cattail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8), stdMat(0x78350f));
                cattail.position.set(rd[0], 0.68, rd[1]);
                group.add(stalk, cattail);
            });
        } else if (type === "beaver_dam") {
            const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.76, 0.06, 18), stdMat(0x0284c7, { roughness: 0.18 }));
            pond.position.set(0, 0.04, -0.14);
            group.add(pond);
            for (let l = 0; l < 5; l++) {
                const log = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.15, 8), stdMat(0x78350f));
                log.rotation.z = Math.PI / 2;
                log.rotation.y = (l - 2) * 0.16;
                log.position.set(0, 0.12 + (l % 2) * 0.11, 0.26 + (l % 3) * 0.06);
                group.add(log);
            }
            const lodge = new THREE.Mesh(sculptOrganicSphere(0.42, 12, 8, 0.14, 0.72), stdMat(0x92400e));
            lodge.position.set(-0.24, 0.26, -0.26);
            group.add(lodge);
        } else if (type === "eagle_nest") {
            const snag = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 1.48, 10), stdMat(0x78350f));
            snag.position.y = 0.74;
            const nest = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.26, 0.24, 14), stdMat(0x92400e));
            nest.position.y = 1.48;
            const eBody = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), stdMat(0x451a03));
            eBody.position.set(0.06, 1.72, 0.04);
            const eHead = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), stdMat(0xf8fafc));
            eHead.position.set(0.08, 1.92, 0.06);
            group.add(snag, nest, eBody, eHead);
        } else if (type === "fossil_bed") {
            const sandBed = new THREE.Mesh(sculptOrganicSphere(0.76, 14, 10, 0.08, 0.20), stdMat(0xd6c08a));
            sandBed.position.y = 0.08;
            const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.14, 16), stdMat(0xa8a29e));
            slab.position.set(0, 0.16, 0.04);
            const ammonite = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 8, 18), stdMat(0xfef3c7));
            ammonite.rotation.x = Math.PI / 2;
            ammonite.position.set(-0.04, 0.24, 0.04);
            group.add(sandBed, slab, ammonite);
        } else if (type === "old_mill") {
            const house = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.72), stdMat(0x92400e));
            house.position.set(-0.12, 0.40, 0);
            const roof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.46, 4), stdMat(0x475569));
            roof.position.set(-0.12, 1.02, 0);
            roof.rotation.y = Math.PI / 4;
            const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 16), stdMat(0x78350f));
            wheel.position.set(0.38, 0.42, 0);
            wheel.rotation.y = Math.PI / 2;
            group.add(house, roof, wheel);
        } else if (type === "lighthouse_point") {
            const whiteMat = stdMat(0xf8fafc, { roughness: 0.65 });
            const redMat = stdMat(0xdc2626, { roughness: 0.65 });
            [[0.30, 0.34, 0.44, whiteMat, 0.34], [0.26, 0.30, 0.38, redMat, 0.74], [0.22, 0.26, 0.38, whiteMat, 1.12], [0.19, 0.22, 0.32, redMat, 1.46]].forEach(function (seg) {
                const cyl = new THREE.Mesh(new THREE.CylinderGeometry(seg[0], seg[1], seg[2], 14), seg[3]);
                cyl.position.y = seg[4];
                group.add(cyl);
            });
            const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.24, 14), stdMat(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.85 }));
            beacon.position.y = 1.74;
            const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.24, 14), redMat);
            cap.position.y = 1.98;
            group.add(beacon, cap);
        } else if (type === "glacier_tongue") {
            const iceMain = new THREE.Mesh(sculptOrganicSphere(0.68, 14, 10, 0.14, 0.62), stdMat(0xe0f2fe, { roughness: 0.22, emissive: 0x38bdf8, emissiveIntensity: 0.16 }));
            iceMain.position.set(0, 0.34, -0.14);
            const meltPool = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.06, 18), stdMat(0x38bdf8, { roughness: 0.14 }));
            meltPool.position.set(0.12, 0.04, 0.42);
            group.add(iceMain, meltPool);
        } else if (type === "hot_spring") {
            const rockMat = stdMat(0x64748b);
            for (let r = 0; r < 8; r++) {
                const ang = (r / 8) * Math.PI * 2;
                const stone = new THREE.Mesh(sculptOrganicSphere(0.18, 8, 6, 0.1, 0.65), rockMat);
                stone.position.set(Math.cos(ang) * 0.54, 0.12, Math.sin(ang) * 0.54);
                group.add(stone);
            }
            const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.52, 0.08, 18), stdMat(0x22d3ee, { roughness: 0.12, emissive: 0x0891b2, emissiveIntensity: 0.34 }));
            pool.position.y = 0.06;
            group.add(pool);
        } else if (type === "orchard_rows") {
            [[-0.36, -0.32], [0.36, -0.32], [-0.36, 0.32], [0.36, 0.32]].forEach(function (pt) {
                const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.46, 8), stdMat(0x78350f));
                tr.position.set(pt[0], 0.23, pt[1]);
                const cr = new THREE.Mesh(sculptOrganicSphere(0.28, 10, 8, 0.08, 0.9), stdMat(0x16a34a));
                cr.position.set(pt[0], 0.56, pt[1]);
                const ap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), stdMat(0xdc2626));
                ap.position.set(pt[0] + 0.18, 0.54, pt[1] + 0.12);
                group.add(tr, cr, ap);
            });
        } else if (type === "star_clearing") {
            const ringBase = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.70, 0.10, 20), stdMat(0x312e81));
            ringBase.position.y = 0.06;
            const starGroup = new THREE.Group();
            const starMat = stdMat(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.75 });
            [[-0.26, 0.74, -0.14], [0.02, 0.96, 0.04], [0.28, 0.78, 0.16]].forEach(function (st) {
                const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
                star.position.set(st[0], st[1], st[2]);
                starGroup.add(star);
            });
            group.add(ringBase, starGroup);
            spinningDecor.push({ mesh: starGroup, speed: 0.9, bob: true, baseY: 0 });
        } else if (type === "treehouse_library") {
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 1.05, 10), stdMat(0x78350f));
            trunk.position.y = 0.52;
            const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.70), stdMat(0xb45309));
            cabin.position.y = 1.24;
            const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.44, 4), stdMat(0x15803d));
            roof.position.y = 1.72;
            roof.rotation.y = Math.PI / 4;
            group.add(trunk, cabin, roof);
        } else if (type === "market_camp") {
            [[-0.50, -0.34], [0.50, -0.34], [-0.50, 0.34], [0.50, 0.34]].forEach(function (pt) {
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.05, 8), stdMat(0x78350f));
                pole.position.set(pt[0], 0.52, pt[1]);
                group.add(pole);
            });
            [0xea580c, 0xfef3c7, 0xea580c, 0xfef3c7].forEach(function (sc, idx) {
                const strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.86), stdMat(sc));
                strip.position.set(-0.42 + idx * 0.28, 1.04, 0);
                strip.rotation.x = 0.14;
                group.add(strip);
            });
            const counter = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.38, 0.42), stdMat(0x92400e));
            counter.position.set(0, 0.19, 0.10);
            group.add(counter);
        } else {
            const leafMat = stdMat(0x15803d, { roughness: 0.82 });
            const bMat = stdMat(0x312e81, { roughness: 0.35 });
            [[-0.36, 0.32, 0.08, 0.42], [0.32, 0.30, -0.06, 0.38], [0, 0.38, -0.24, 0.46]].forEach(function (b, bIdx) {
                const bush = new THREE.Mesh(sculptOrganicSphere(b[3], 12, 8, 0.10, 0.82), leafMat);
                bush.position.set(b[0], b[1], b[2]);
                group.add(bush);
                for (let k = 0; k < 4; k++) {
                    const ang = (k / 4) * Math.PI * 2 + bIdx;
                    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), bMat);
                    berry.position.set(b[0] + Math.cos(ang) * b[3] * 0.8, b[1] + 0.1, b[2] + Math.sin(ang) * b[3] * 0.8);
                    group.add(berry);
                }
            });
        }

        group.add(createContactShadow(0.82));
        group.position.set(x, y, z);
        group.userData.interactInfo = {
            isTile: true,
            title: landmark ? (landmark.icon + " " + landmark.name) : "Trail Landmark",
            fact: (landmark && landmark.inspectDesc) ? landmark.inspectDesc : "Solve a trail challenge when you land here!"
        };
        return group;
    }

    /* ------------------------------------------------------------------------
       5. ARTICULATED 3D EXPLORER (FULL WARDROBE + SET REWARDS)
       ------------------------------------------------------------------------ */
    // Every hat is made to fit a head 0.54 wide, centred at height 1.6
    function createHat(hatItem) {
        const hat = new THREE.Group();
        const hStyle = hatItem.style || "ranger";
        const hCol = hatItem.color || 0xa16207;
        if (hStyle === "beanie") {
            const dome = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), plainMat(hCol));
            dome.position.y = 1.66;
            const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), plainMat(0xf8fafc));
            pom.position.y = 1.98;
            hat.add(dome, pom);
        } else if (hStyle === "cap") {
            const dome = new THREE.Mesh(new THREE.SphereGeometry(0.305, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), plainMat(hCol));
            dome.position.y = 1.66;
            const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.25, 0.022, 28, 1, false, -Math.PI / 2, Math.PI), plainMat(hCol, { side: THREE.DoubleSide }));
            visor.scale.z = 1.25;
            visor.position.set(0, 1.71, 0.17);
            visor.rotation.x = 0.16;
            hat.add(dome, visor);
        } else if (hStyle === "crown") {
            const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 8, 18), plainMat(0x4d7c0f));
            wreath.rotation.x = Math.PI / 2;
            wreath.position.y = 1.78;
            hat.add(wreath);
            [0xfef08a, 0xf472b6, 0x38bdf8, 0xfb923c].forEach(function (fc, idx) {
                const a = (idx / 4) * Math.PI * 2;
                const fl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), plainMat(fc));
                fl.position.set(Math.cos(a) * 0.27, 1.81, Math.sin(a) * 0.27);
                hat.add(fl);
            });
        } else if (hStyle === "goggles") {
            const strap = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.04, 8, 18), plainMat(0x1e293b));
            strap.rotation.x = Math.PI / 2;
            strap.position.y = 1.74;
            const lensMat = plainMat(0xfbbf24, { metalness: 0.65, roughness: 0.2, emissive: 0xf59e0b, emissiveIntensity: 0.35 });
            [-0.10, 0.10].forEach(function (gx) {
                const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 12), lensMat);
                lens.rotation.x = Math.PI / 2;
                lens.position.set(gx, 1.75, 0.25);
                hat.add(lens);
            });
            hat.add(strap);
        } else {
            // Turned like a real hat: a pinched crown and a gently curling brim
            const curve = [[0.001, 0.29], [0.1, 0.3], [0.19, 0.275], [0.235, 0.2], [0.262, 0.06], [0.275, 0.02], [0.36, 0], [0.46, 0.015], [0.52, 0.06], [0.515, 0.075], [0.44, 0.035], [0.3, 0.03]];
            const felt = new THREE.Mesh(new THREE.LatheGeometry(curve.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 36), plainMat(hCol, { side: THREE.DoubleSide, roughness: 0.9 }));
            felt.scale.set(1, 1, 1.1);
            felt.position.y = 1.72;
            const band = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.022, 8, 30), plainMat(0x3b2412));
            band.rotation.x = Math.PI / 2;
            band.scale.set(1, 1.1, 1.6);
            band.position.y = 1.775;
            hat.add(felt, band);
        }
        hat.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
        return hat;
    }

    // The modelled explorer: real walk, run and wave movements, wearing the child's own outfit
    function createModelledExplorer(colorObj, hatItem, scarfItem, packItem) {
        return kit.explorer({
            shirt: colorObj.num,
            pack: packItem.color || 0x8b5a2b,
            hat: function (size, mid, box) {
                const fit = new THREE.Group(), hat = createHat(hatItem), k = size.x / 0.5;
                hat.position.y = -1.6;
                fit.add(hat);
                fit.scale.set(k, k, k * 1.12);
                fit.position.set(mid.x, box.max.y - 0.27 * k, mid.z);
                return fit;
            },
            scarf: function (box, mid) {
                const fit = new THREE.Group(), mat = plainMat(scarfItem.color || 0xfbbf24, { roughness: 0.95 });
                const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.045, 10, 24), mat);
                wrap.rotation.x = Math.PI / 2 - 0.15;
                wrap.scale.set(1, 1.05, 1.25);
                const tail = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), mat);
                tail.scale.set(0.7, 1.9, 0.42);
                tail.position.set(0.05, -0.085, 0.148);
                tail.rotation.set(-0.2, 0, 0.2);
                const knot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), mat);
                knot.position.set(0.035, -0.025, 0.155);
                fit.add(wrap, tail, knot);
                fit.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
                fit.position.set(mid.x, box.min.y + 0.02, mid.z - 0.01);
                return fit;
            }
        });
    }

    function createExplorerMesh(player, isSoloMode) {
        const group = new THREE.Group();
        const colors = window.PAWN_COLORS || [{ id: "emerald", hex: "#10b981", num: 0x10b981 }];
        const avatars = window.AVATARS || [{ id: "owl", icon: "🦉" }];
        const colorObj = colors.find(function (c) { return c.id === player.color; }) || colors[0];
        const avatarObj = avatars.find(function (a) { return a.id === player.avatar; }) || avatars[0];

        const hatItem = (typeof window.getEquippedItem === "function") ? window.getEquippedItem(player, "hat") : { id: "ranger", style: "ranger", color: 0xa16207 };
        const scarfItem = (typeof window.getEquippedItem === "function") ? window.getEquippedItem(player, "scarf") : { id: "gold", color: 0xfbbf24 };
        const packItem = (typeof window.getEquippedItem === "function") ? window.getEquippedItem(player, "pack") : { id: "brown", color: 0x8b5a2b };

        if (rich()) {
            const pawn = createModelledExplorer(colorObj, hatItem, scarfItem, packItem);
            if (!isSoloMode) {
                const tag = createNameTagSprite(avatarObj.icon + " " + player.name, colorObj.hex);
                tag.position.y = 2.55;
                pawn.add(tag);
            }
            pawn.add(createContactShadow(0.5));
            pawn.children[0].scale.multiplyScalar(1.12);
            Object.assign(pawn.userData, { jumpTimer: 0, hopProgress: 1, hopFrom: new THREE.Vector3(), hopTo: new THREE.Vector3(), lastKey: "", squash: 0 });
            return pawn;
        }

        const bootMat = stdMat(0x451a03, { roughness: 0.72 });
        const pantsMat = stdMat(0x334155, { roughness: 0.82 });
        const tunicMat = stdMat(colorObj.num, { roughness: 0.58 });
        const skinMat = stdMat(0xfde68a, { roughness: 0.55 });
        const scarfMat = stdMat(scarfItem.color || 0xfbbf24, { roughness: 0.7 });
        const packMat = stdMat(packItem.color || 0x8b5a2b, { roughness: 0.75 });
        const hasGloves = packItem.id === "climbing_pack";
        const handMat = hasGloves ? stdMat(0xd97706, { roughness: 0.7 }) : skinMat;

        const leftLeg = new THREE.Group();
        const lThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.54, 10), pantsMat);
        lThigh.position.y = -0.27;
        const lBoot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bootMat);
        lBoot.scale.set(0.95, 0.65, 1.35);
        lBoot.position.set(0, -0.54, 0.05);
        leftLeg.add(lThigh, lBoot);
        leftLeg.position.set(-0.17, 0.62, 0);

        const rightLeg = new THREE.Group();
        const rThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.54, 10), pantsMat);
        rThigh.position.y = -0.27;
        const rBoot = lBoot.clone();
        rightLeg.add(rThigh, rBoot);
        rightLeg.position.set(0.17, 0.62, 0);
        group.add(leftLeg, rightLeg);

        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.70, 14), tunicMat);
        torso.position.y = 0.98;
        torso.castShadow = true;
        group.add(torso);

        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 8, 16), scarfMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 1.32;
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.06), scarfMat);
        tail.position.set(0.14, 1.15, -0.22);
        tail.rotation.z = -0.22;
        group.add(collar, tail);

        const backpack = new THREE.Mesh(sculptOrganicSphere(0.28, 12, 10, 0.04, 1.2), packMat);
        backpack.scale.set(0.95, 1.0, 0.65);
        backpack.position.set(0, 1.00, -0.28);
        backpack.castShadow = true;
        group.add(backpack);
        if (hasGloves) {
            const rope = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 16), stdMat(0xfef3c7));
            rope.position.set(0, 1.34, -0.28);
            group.add(rope);
        }

        const leftArm = new THREE.Group();
        const lArmM = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.50, 10), tunicMat);
        lArmM.position.y = -0.22;
        const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), handMat);
        lHand.position.y = -0.49;
        leftArm.add(lArmM, lHand);
        leftArm.position.set(-0.34, 1.28, 0);

        const rightArm = new THREE.Group();
        const rArmM = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.50, 10), tunicMat);
        rArmM.position.y = -0.22;
        const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), handMat);
        rHand.position.y = -0.49;
        rightArm.add(rArmM, rHand);
        rightArm.position.set(0.34, 1.28, 0);
        group.add(leftArm, rightArm);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), skinMat);
        head.position.y = 1.60;
        head.castShadow = true;
        group.add(head);

        const eyeMat = stdMat(0x0f172a, { roughness: 0.2 });
        const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
        lEye.position.set(-0.09, 1.62, 0.24);
        const rEye = lEye.clone();
        rEye.position.x = 0.09;
        group.add(lEye, rEye);

        group.add(createHat(hatItem));

        if (!isSoloMode) {
            const tag = createNameTagSprite(avatarObj.icon + " " + player.name, colorObj.hex);
            tag.position.y = 2.24;
            group.add(tag);
        }

        group.add(createContactShadow(0.45));
        group.userData.limbs = { leftLeg: leftLeg, rightLeg: rightLeg, leftArm: leftArm, rightArm: rightArm };
        group.userData.jumpTimer = 0;
        group.userData.hopProgress = 1;
        group.userData.hopFrom = new THREE.Vector3();
        group.userData.hopTo = new THREE.Vector3();
        group.userData.lastKey = "";
        group.userData.squash = 0;
        return group;
    }

    /* ------------------------------------------------------------------------
       6. WORLD BUILDER, SCENE INIT & POINTER CONTROLS
       ------------------------------------------------------------------------ */
    function buildConnectedPathway(theme) {
        const total = window.BOARD_TILES || 28;
        const pathColor = theme.biome === "coast" ? 0xf5deb3 : (theme.biome === "gorge" ? 0xc27834 : 0xa17c4e);
        const curbColor = theme.biome === "coast" ? 0xe7d3b0 : 0x94a3b8;
        const pathMat = stdMat(pathColor, { roughness: 0.94 });
        const curbMat = stdMat(curbColor, { roughness: 0.88 });

        for (let i = 0; i < total - 1; i++) {
            const p1 = getTileWorldPosition(i);
            const p2 = getTileWorldPosition(i + 1);
            const dir = p2.clone().sub(p1);
            const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

            for (let s = 1; s <= 3; s++) {
                const t = s / 4;
                const px = p1.x + dir.x * t;
                const pz = p1.z + dir.z * t;
                const py = terrainHeight(px, pz);
                const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.08, 12), pathMat);
                pad.position.set(px, py + 0.04, pz);
                pad.receiveShadow = true;
                scene.add(pad);

                if (s === 2) {
                    const edgeSide = (i % 2 === 0) ? 1 : -1;
                    const cx = px + side.x * edgeSide * 1.15;
                    const cz = pz + side.z * edgeSide * 1.15;
                    const curb = new THREE.Mesh(sculptOrganicSphere(0.18, 8, 6, 0.14, 0.58), curbMat);
                    curb.position.set(cx, terrainHeight(cx, cz) + 0.08, cz);
                    scene.add(curb);
                }
            }
        }
    }

    function createButterflyWing(side, mat) {
        const sh = new THREE.Shape();
        sh.moveTo(0, 0.02);
        sh.bezierCurveTo(0.06, 0.16, 0.2, 0.17, 0.19, 0.07);
        sh.bezierCurveTo(0.18, 0.01, 0.1, 0, 0.06, 0);
        sh.bezierCurveTo(0.16, -0.02, 0.15, -0.13, 0.08, -0.12);
        sh.bezierCurveTo(0.03, -0.11, 0.01, -0.05, 0, -0.02);
        const geo = new THREE.ShapeGeometry(sh, 5);
        geo.scale(side, 1, 1);
        return new THREE.Mesh(geo, mat);
    }

    // A pointed oval, like a real leaf
    function fallingLeafShape() {
        const sh = new THREE.Shape();
        sh.moveTo(-0.1, 0);
        sh.quadraticCurveTo(0, 0.07, 0.1, 0);
        sh.quadraticCurveTo(0, -0.07, -0.1, 0);
        return new THREE.ShapeGeometry(sh, 5);
    }

    function buildLivingAtmosphere(theme) {
        phase3SmokePuffs = [];
        phase3Butterflies = [];
        phase3FallingLeaves = [];

        if (campfireWorldPos) {
            for (let s = 0; s < 5; s++) {
                const puff = rich() ? kit.smokePuff() : new THREE.Mesh(
                    new THREE.SphereGeometry(0.18, 8, 6),
                    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.35, depthWrite: false })
                );
                puff.position.copy(campfireWorldPos);
                puff.userData = { phase: s / 5 };
                scene.add(puff);
                phase3SmokePuffs.push(puff);
            }
        }

        const bfCols = [0xfef08a, 0x38bdf8, 0xf472b6, 0xfb923c];
        for (let b = 0; b < 5; b++) {
            const bf = rich() ? kit.butterfly([0xf59a1f, 0x3f86d8, 0xe8c832, 0xd86a2a][b % 4]) : new THREE.Group();
            let wL = bf.userData.left, wR = bf.userData.right;
            if (!rich()) {
                const mat = new THREE.MeshBasicMaterial({ color: bfCols[b % bfCols.length], side: THREE.DoubleSide });
                wL = createButterflyWing(-1, mat);
                wR = createButterflyWing(1, mat);
                const bodyMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
                const bug = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), bodyMat);
                bug.scale.y = 5;
                bf.add(bug);
                bf.add(wL, wR);
            }
            const anchor = getTileWorldPosition(3 + b * 4);
            bf.position.set(anchor.x + (b % 2 === 0 ? 2.4 : -2.4), anchor.y + 1.5, anchor.z);
            bf.userData = { anchor: anchor, wL: wL, wR: wR, phase: b * 1.3 };
            scene.add(bf);
            phase3Butterflies.push(bf);
        }

        const leafCol = theme.biome === "gorge" ? 0xf59e0b : (theme.biome === "coast" ? 0xfef3c7 : 0x86efac);
        const leafMat = new THREE.MeshBasicMaterial({ color: leafCol, side: THREE.DoubleSide });
        for (let l = 0; l < 18; l++) {
            const leaf = new THREE.Mesh(fallingLeafShape(), leafMat);
            const baseZ = 22 - (l / 18) * 62;
            const baseX = trailCenterX(baseZ) + (Math.random() - 0.5) * 14;
            const minY = terrainHeight(baseX, baseZ) + 0.4;
            leaf.position.set(baseX, minY + 2 + Math.random() * 6, baseZ);
            leaf.userData = { baseX: baseX, minY: minY, speed: 0.45 + Math.random() * 0.45, phase: Math.random() * 6 };
            scene.add(leaf);
            phase3FallingLeaves.push(leaf);
        }
    }

    function initThreeScene() {
        const container = document.getElementById("three-container");
        if (!container || typeof THREE === "undefined") return;
        if (animFrameId) cancelAnimationFrame(animFrameId);
        if (!scene) scene = new THREE.Scene();
        if (!worldClock) worldClock = new THREE.Clock();

        const w = container.clientWidth || window.innerWidth || 800;
        const h = container.clientHeight || window.innerHeight || 600;
        if (!camera) {
            camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 280);
            camera.position.set(0, 12, 18);
        } else {
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        }

        if (!renderer) {
            renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, kit && kit.lite ? 1.5 : 2));
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 0.92;
            renderer.outputEncoding = THREE.sRGBEncoding;
            container.innerHTML = "";
            container.appendChild(renderer.domElement);
            setupCameraPointerControls(renderer.domElement);
        }
        renderer.setSize(w, h);
        if (!raycaster) raycaster = new THREE.Raycaster();
        if (!pointerVec) pointerVec = new THREE.Vector2();
        if (!resizeBound) {
            window.addEventListener("resize", onThreeResize);
            resizeBound = true;
        }

        if (kit && !kitAsked) {
            kitAsked = true;
            kit.load().then(redrawWorld).catch(function (e) { console.warn("Scenery files did not load, using simple shapes.", e); });
        }
        rebuildWildernessWorld();
        animateThree();
    }

    function redrawWorld() {
        const markers = lastMarkers;
        rebuildWildernessWorld();
        setStepMarkers(markers);
    }

    // The picture-detail choice from the pause menu: auto, high, balanced or light
    function setWorldQuality(choice) {
        if (!kit) return;
        kit.setChoice(choice);
        redrawWorld();
    }

    function rebuildWildernessWorld() {
        if (!scene) return;
        disposeSceneResources();

        tileMeshes = [];
        stepMarkers = [];
        goalSite = null;
        specialTileSprites = [];
        pawnMeshes = {};
        interactiveWorldProps = [];
        animatedWildlife = [];
        driftingClouds = [];
        worldParticles = [];
        spinningDecor = [];
        sideTrailMeshes = {};
        sideTrailWorldPos = {};
        waterMesh = null;
        campfireFlame = null;
        campfireWorldPos = null;
        summitFlagMesh = null;
        activeStoneRing = null;
        hiddenRelicGroup = null;

        const gs = window.gameState || { level: 1, boardTiles: [], sideTrails: [], players: [], solvedTiles: [], solvedSideStones: [], hiddenItemsFound: [] };
        const theme = (typeof window.getCurrentRealmTheme === "function")
            ? window.getCurrentRealmTheme()
            : { name: "Whispering Cedar Valley", biome: "valley", skyTop: "#38bdf8", skyHorizon: "#bae6fd", fog: 0xbae6fd, ground: 0x3b7a42, mountain: 0x475569, water: 0x0284c7, stoneTint: 0xd6d3d1 };

        if (typeof window.setAudioBiome === "function") window.setAudioBiome(theme.biome);

        worldWaterCfg = theme.biome === "gorge" ? null : (theme.biome === "coast"
            ? { sea: true, cx: function () { return -57; }, half: 42, level: function () { return -1.1; }, levelCode: "-1.1", shoreX: -8 }
            : { cx: function (z) { return -21 + Math.sin(z * 0.05) * 2.5; }, half: 5, level: function (z) { return slopeAt(z) - 0.75; },
                levelCode: "clamp((24.0 - vW.z) / " + (((window.BOARD_TILES || 28) - 1) * 2.35).toFixed(2) + ", 0.0, 1.0) * 7.5 - 0.75", shoreX: -9 });
        if (kit) { kit.reset(); kit.setLook(theme); }

        if (!rich()) {
            const envTex = createSkyTexture(theme);
            envTex.encoding = THREE.sRGBEncoding;
            scene.background = envTex;
            scene.environment = envTex;
            scene.fog = new THREE.FogExp2(theme.fog || 0xbae6fd, 0.0076);
        }

        hemiLight = new THREE.HemisphereLight(0xdcecff, rich() ? 0x8a8a5c : (theme.ground || 0x3b7a42), rich() ? 0.42 : 0.6);
        scene.add(hemiLight);

        sunLight = new THREE.DirectionalLight(0xfff1d6, rich() ? 2.15 : 1.6);
        sunLight.position.set(28, 46, 24);
        sunLight.castShadow = true;
        // Shadows follow the explorer, so all the sharpness is spent where the child is looking
        const shadowSize = kit && !kit.lite ? 2048 : 1024;
        sunLight.shadow.mapSize.set(shadowSize, shadowSize);
        const reach = kit && !kit.lite ? 22 : 15;
        const sc = sunLight.shadow.camera;
        sc.left = sc.bottom = -reach; sc.right = sc.top = reach; sc.near = 5; sc.far = 110;
        sunLight.shadow.bias = -0.0006;
        sunLight.shadow.normalBias = 0.05;
        scene.add(sunLight, sunLight.target);

        const rimLight = new THREE.DirectionalLight(0xbae6fd, rich() ? 0.18 : 0.32);
        rimLight.position.set(-24, 18, -32);
        scene.add(rimLight);
        if (rich()) buildRichWorld(theme, gs);

        const tex = getSurfaceTextures();

        if (!rich()) {
        // Rising Organic Terrain
        const groundGeo = new THREE.PlaneGeometry(180, 175, 48, 48);
        groundGeo.rotateX(-Math.PI / 2);
        const gPos = groundGeo.attributes.position;
        for (let i = 0; i < gPos.count; i++) {
            const gx = gPos.getX(i);
            const gz = gPos.getZ(i) - 10;
            gPos.setZ(i, gz);
            gPos.setY(i, terrainHeight(gx, gz));
        }
        groundGeo.computeVertexNormals();
        const ground = new THREE.Mesh(
            groundGeo,
            stdMat(theme.ground || 0x3b7a42, {
                bumpMap: theme.biome === "gorge" ? tex.stoneBump : tex.grassBump,
                bumpScale: 0.08,
                roughness: 0.94
            })
        );
        ground.receiveShadow = true;
        scene.add(ground);

        // Water Surface for Valley & Coast
        if (worldWaterCfg) {
            const wWidth = theme.biome === "coast" ? 42 : 16;
            const wX = theme.biome === "coast" ? -28 : -18;
            waterMesh = new THREE.Mesh(
                new THREE.PlaneGeometry(wWidth, 165),
                new THREE.MeshPhysicalMaterial({
                    color: theme.water || 0x0284c7,
                    map: tex.waterMap,
                    roughness: 0.14,
                    clearcoat: 0.85
                })
            );
            const tilt = theme.biome === "coast" ? 0 : Math.atan(7.5 / 63.45);
            waterMesh.rotation.x = -Math.PI / 2 + tilt;
            waterMesh.position.set(wX - 3, theme.biome === "coast" ? -1.1 : 3.3, -10);
            scene.add(waterMesh);
        }

        // Distant Alpine Peaks
        const peakMat = stdMat(theme.mountain || 0x475569, { roughness: 0.88 });
        const snowMat = stdMat(theme.biome === "gorge" ? 0xfde68a : 0xf8fafc, { roughness: 0.6 });
        for (let m = -5; m <= 5; m++) {
            const h = 20 + (Math.abs(m) % 3) * 5.5;
            const cone = new THREE.Mesh(new THREE.ConeGeometry(13.5, h, 10), peakMat);
            cone.position.set(m * 16, h / 2 + 2, -62 - (Math.abs(m) % 2) * 6);
            const cap = new THREE.Mesh(new THREE.ConeGeometry(4.6, h * 0.34, 10), snowMat);
            cap.position.set(m * 16, h * 0.83 + 2, -62 - (Math.abs(m) % 2) * 6);
            scene.add(cone, cap);
        }

        // Connected Dirt & Curbstone Pathway
        buildConnectedPathway(theme);
        }

        // Base Camp & Summit Tower
        const baseCamp = createBaseCamp(getTileWorldPosition(0));
        scene.add(baseCamp);
        interactiveWorldProps.push(baseCamp);
        scene.add(createSummitTower(getTileWorldPosition((window.BOARD_TILES || 28) - 1)));
        buildGoalSite();

        // Active Stone Highlight Ring
        activeStoneRing = new THREE.Mesh(
            new THREE.RingGeometry(1.48, 1.74, 32),
            new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
        );
        activeStoneRing.rotation.x = -Math.PI / 2;
        scene.add(activeStoneRing);

        // 28 Stepping Stones (Fix 2: ZERO plain number sprites; icon-only low markers on special tiles!)
        const stoneTints = {
            start: 0x34d399,
            summit: 0xfbbf24,
            fork: 0x2dd4bf,
            hazard: 0xf87171,
            gem: 0x7dd3fc,
            challenge: theme.stoneTint || 0xd6d3d1
        };
        const solvedSet = new Set(gs.solvedTiles || []);

        for (let i = 0; i < gs.boardTiles.length; i++) {
            const tile = gs.boardTiles[i];
            const pos = getTileWorldPosition(i);
            const isSolved = solvedSet.has(i);
            const lm = (tile.type === "landmark" && typeof window.getTrailLandmarkById === "function")
                ? window.getTrailLandmarkById(tile.landmarkId)
                : null;
            const baseHex = isSolved ? 0x86efac : ((lm && lm.stoneTint) ? lm.stoneTint : (stoneTints[tile.type] || 0xd6d3d1));

            const slab = rich() ? kit.stone(baseHex, 1.42, i) : new THREE.Mesh(
                new THREE.CylinderGeometry(1.36, 1.58, 0.42, 28),
                stdMat(baseHex, { bumpMap: tex.stoneBump, bumpScale: 0.04, roughness: 0.84 })
            );
            slab.position.set(pos.x, pos.y + 0.16, pos.z);
            slab.receiveShadow = true;
            slab.userData.interactInfo = {
                isTile: true,
                title: "Tile " + (i + 1) + " · " + tile.label,
                fact: (lm && lm.inspectDesc) ? lm.inspectDesc :
                    (tile.type === "gem" ? "Quartz Vein: Solve a question to mine +8 Gems (+14 for Prospectors)!" :
                    tile.type === "hazard" ? "Loose Gravel: Slides back 2 tiles once unless protected by a Safety Helmet." :
                    tile.type === "fork" ? "Trail Fork: Choose High Ridge Shortcut, Valley Path, or Scenic Side Trail!" :
                    tile.type === "summit" ? "Summit Peak: Find all 3 parts for this realm's goal to open it!" :
                    "Trail Stone: Solve an Ontario curriculum puzzle when you land here.")
            };
            scene.add(slab);
            tileMeshes.push(slab);
            interactiveWorldProps.push(slab);

            if (tile.type !== "challenge") {
                const spIcon = tile.type === "start" ? "⛺" :
                    tile.type === "summit" ? "🏔️" :
                    tile.type === "gem" ? "💎" :
                    tile.type === "hazard" ? "⚠️" :
                    tile.type === "fork" ? "🔀" :
                    (lm ? lm.icon : "🌿");
                const sp = createCompactLandmarkSprite(spIcon, (lm && lm.mapHex) ? lm.mapHex : "#fde047");
                sp.position.set(pos.x, pos.y + 1.68, pos.z);
                sp.userData = { tileIndex: i, baseY: pos.y + 1.68 };
                scene.add(sp);
                specialTileSprites.push(sp);
            }

            if (lm) {
                const side = i % 2 === 0 ? 1 : -1;
                const px = pos.x + side * 2.45;
                const pz = pos.z;
                const prop = createTrailLandmarkProp(lm, px, terrainHeight(px, pz), pz);
                scene.add(prop);
                interactiveWorldProps.push(prop);
            }

            if (rich()) {
                addTrailTree(i, pos);
            } else if (i % 2 === 0 && theme.biome !== "gorge") {
                const side = i % 4 === 0 ? -1 : 1;
                const tx = pos.x + side * (6.8 + (i % 3) * 1.4);
                const tz = pos.z;
                const tree = theme.biome === "coast"
                    ? createCoastalPalmTree(tx, terrainHeight(tx, tz), tz, 0.95 + (i % 2) * 0.2)
                    : createPineTree(tx, terrainHeight(tx, tz), tz, 0.95 + (i % 2) * 0.22);
                scene.add(tree);
                interactiveWorldProps.push(tree);
            }
        }

        // Fix 7b: 2–3 Stone Scenic Side-Trail Loops off Trail Forks
        const solvedSideSet = new Set(gs.solvedSideStones || []);
        (gs.sideTrails || []).forEach(function (st) {
            const count = st.tiles.length;
            const sideDir = st.side || 1;
            const waypoints = sideTrailPoints(st);

            for (let s = 0; s < count; s++) {
                const sPos = waypoints[s + 1];
                const sx = sPos.x, sy = sPos.y, sz = sPos.z;

                const sKey = st.id + ":" + s;
                sideTrailWorldPos[sKey] = sPos;
                const sTile = st.tiles[s];
                const lm = (sTile.type === "landmark" && typeof window.getTrailLandmarkById === "function")
                    ? window.getTrailLandmarkById(sTile.landmarkId)
                    : null;
                const colHex = solvedSideSet.has(sKey) ? 0x86efac : ((lm && lm.stoneTint) ? lm.stoneTint : 0xd8b4fe);

                const slab = rich() ? kit.stone(colHex, 1.27, s + 2) : new THREE.Mesh(
                    new THREE.CylinderGeometry(1.22, 1.42, 0.38, 24),
                    stdMat(colHex, { bumpMap: tex.stoneBump, bumpScale: 0.04, roughness: 0.84 })
                );
                slab.position.set(sx, sy + 0.14, sz);
                slab.receiveShadow = true;
                slab.userData.interactInfo = {
                    isTile: true,
                    title: "🌿 Side Trail · " + sTile.label,
                    fact: (lm && lm.inspectDesc) ? lm.inspectDesc : "Optional scenic side-trail stone!"
                };
                scene.add(slab);
                sideTrailMeshes[sKey] = slab;
                interactiveWorldProps.push(slab);

                const sp = createCompactLandmarkSprite(sTile.icon || "🌿", (lm && lm.mapHex) ? lm.mapHex : "#c084fc");
                sp.position.set(sx, sy + 1.62, sz);
                sp.userData = { sideKey: sKey, baseY: sy + 1.62 };
                scene.add(sp);
                specialTileSprites.push(sp);

                if (lm) {
                    const px = sx + sideDir * 2.15;
                    const prop = createTrailLandmarkProp(lm, px, terrainHeight(px, sz), sz);
                    scene.add(prop);
                    interactiveWorldProps.push(prop);
                }
            }
            if (rich()) return;

            const pathMat = stdMat(0xc4b5fd, { roughness: 0.9 });
            for (let w = 0; w < waypoints.length - 1; w++) {
                const a = waypoints[w], b = waypoints[w + 1];
                for (let k = 1; k <= 2; k++) {
                    const f = k / 3;
                    const px = a.x + (b.x - a.x) * f;
                    const pz = a.z + (b.z - a.z) * f;
                    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.07, 10), pathMat);
                    dot.position.set(px, terrainHeight(px, pz) + 0.04, pz);
                    scene.add(dot);
                }
            }
        });

        // Fix 5b: Off-Trail Hidden Ranger Field Cache (1 per realm if not yet collected)
        const curLvl = gs.level || 1;
        const alreadyFoundRelic = Array.isArray(gs.hiddenItemsFound) && gs.hiddenItemsFound.indexOf(curLvl) !== -1;
        if (!alreadyFoundRelic) {
            const anchorTile = getTileWorldPosition(7 + ((curLvl * 5) % 14));
            const rSide = (curLvl % 2 === 0) ? -1 : 1;
            const rx = anchorTile.x + rSide * 6.4;
            const rz = anchorTile.z;
            hiddenRelicGroup = createHiddenRealmRelic(rx, terrainHeight(rx, rz), rz, curLvl);
            scene.add(hiddenRelicGroup);
            interactiveWorldProps.push(hiddenRelicGroup);
        }

        // Cairn + Wildlife (Hawks, Beaver, Deer)
        const cairnTile = getTileWorldPosition(18);
        const cairnX = cairnTile.x - 4.2;
        const cairn = createCairn(cairnX, terrainHeight(cairnX, cairnTile.z), cairnTile.z);
        scene.add(cairn);
        interactiveWorldProps.push(cairn);

        const beaverTile = getTileWorldPosition(6);
        const bx = beaverTile.x - 5.2;
        const beaver = createRiverbankBeaver(bx, terrainHeight(bx, beaverTile.z), beaverTile.z);
        scene.add(beaver);
        animatedWildlife.push(beaver);
        interactiveWorldProps.push(beaver);

        if (rich()) {
            const d = getTileWorldPosition(14), st = getTileWorldPosition(22), fx = getTileWorldPosition(10);
            createLivingAnimal("deer", 0.36, d.x + 5.2, d.z, -1.1, DEER_INFO);
            createLivingAnimal("stag", 0.38, st.x - 5.6, st.z, 1.2, DEER_INFO);
            createLivingAnimal("fox", 0.22, fx.x + 5.4, fx.z, -0.9, {
                isTile: true,
                title: "Red Fox",
                fact: "Red foxes use their keen hearing to find small animals moving under grass or snow."
            });
        } else {
        const deerTile = getTileWorldPosition(14);
        const dx = deerTile.x + 5.2;
        const deer = createWoodlandDeer(dx, terrainHeight(dx, deerTile.z), deerTile.z);
        scene.add(deer);
        animatedWildlife.push(deer);
        interactiveWorldProps.push(deer);
        }

        for (let hIdx = 0; hIdx < 3; hIdx++) {
            const hawk = rich() ? kit.hawk() : new THREE.Group();
            let lW = null, rW = null;
            if (!rich()) {
                const wMat = plainMat(0x6b4423, { roughness: 0.8, side: THREE.DoubleSide });
                const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), wMat);
                body.scale.set(0.8, 0.75, 2.5);
                lW = createHawkWing(-1, wMat);
                rW = createHawkWing(1, wMat);
                const tail = new THREE.Mesh(new THREE.CircleGeometry(0.34, 8, Math.PI * 1.32, Math.PI * 0.36), wMat);
                tail.rotation.x = Math.PI / 2;
                tail.position.z = -0.25;
                tail.rotation.z = Math.PI;
                hawk.add(tail);
                hawk.add(body, lW, rW);
            }
            hawk.position.set(0, 10 + hIdx * 1.8, 12 - hIdx * 18);
            hawk.userData = {
                animType: "hawk",
                baseZ: 12 - hIdx * 18,
                baseY: 10 + hIdx * 1.8,
                phase: hIdx * 2.1,
                leftWing: lW,
                rightWing: rW,
                wings: hawk.userData.wings,
                interactInfo: {
                    title: "Red-Tailed Valley Hawk",
                    fact: "Hawks ride rising warm air currents called thermals so they can soar for hours without flapping!"
                }
            };
            scene.add(hawk);
            animatedWildlife.push(hawk);
            interactiveWorldProps.push(hawk);
        }

        // Drifting Clouds & Living Atmosphere
        const cloudMat = stdMat(0xffffff, { roughness: 0.95 });
        for (let c = 0; c < (rich() ? 0 : 7); c++) {
            const cl = new THREE.Group();
            for (let p = 0; p < 3; p++) {
                const puff = new THREE.Mesh(sculptOrganicSphere(2.1 - p * 0.2, 10, 8, 0.08, 0.58), cloudMat);
                puff.position.set((p - 1) * 1.8, (p % 2) * 0.35, 0);
                cl.add(puff);
            }
            cl.position.set(-42 + c * 14, 24 + (c % 3) * 3, 14 - c * 11);
            cl.userData.speed = 0.3 + (c % 3) * 0.14;
            scene.add(cl);
            driftingClouds.push(cl);
        }

        buildLivingAtmosphere(theme);
        if (rich()) kit.soften(scene);
        rebuildExplorerPawns();
    }

    /* Numbers floating above the two stones a child can choose between */
    function setStepMarkers(list) {
        stepMarkers.forEach(function (sp) {
            if (scene) scene.remove(sp);
            sp.material.map.dispose();
            sp.material.dispose();
        });
        stepMarkers = [];
        lastMarkers = list;
        if (!scene) return;
        list.forEach(function (item, i) {
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 128;
            const ctx = canvas.getContext("2d");
            ctx.beginPath();
            ctx.arc(64, 64, 54, 0, Math.PI * 2);
            ctx.fillStyle = i === 0 ? "#fbbf24" : "#38bdf8";
            ctx.fill();
            ctx.lineWidth = 9;
            ctx.strokeStyle = "#ffffff";
            ctx.stroke();
            ctx.fillStyle = "#0f172a";
            ctx.font = "bold 68px Fredoka, Nunito, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(item.text, 64, 69);
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(canvas), transparent: true, depthTest: false, toneMapped: false, fog: false }));
            const pos = getPlayerTargetWorldPos(item.spot, 0, 1);
            sp.scale.set(1.5, 1.5, 1);
            sp.renderOrder = 10;
            sp.position.set(pos.x, pos.y + 1.5, pos.z);
            sp.userData = { baseY: pos.y + 1.5 };
            scene.add(sp);
            stepMarkers.push(sp);
        });
    }

    /* Takes one picture of the explorer at a stone and copies it onto the question card.
       Everything it moves is put back at once, so the main view never changes. */
    function drawExplorerScene(target, player, spot, cheering, noOwl) {
        if (!renderer || !scene || !player || !spot) return false;
        const box = target.getBoundingClientRect();
        if (!box.width || !box.height) return false;
        const pawn = pawnMeshes[player.id];
        const at = getPlayerTargetWorldPos(spot, 0, 1);
        // Landmarks stand beside the stone, so aim between the two
        const side = spot.sideTrail ? 1 : ((spot.position || 0) % 2 === 0 ? 1 : -1);
        const shot = new THREE.PerspectiveCamera(34, box.width / box.height, 0.1, 280);
        // The owl sits on the empty side, so the explorer and landmark stay clear of it.
        // With no owl, center the picture between the explorer and the building site.
        const aim = noOwl ? 1.8 : -1.3;
        shot.position.set(at.x + side * aim, at.y + 2.5, at.z + 7.3);
        shot.lookAt(at.x + side * aim, at.y + (noOwl ? 1.6 : 1.75), at.z);

        const hidden = specialTileSprites.concat(stepMarkers, activeStoneRing ? [activeStoneRing] : [],
            Object.keys(pawnMeshes).filter(function (id) { return id !== player.id; }).map(function (id) { return pawnMeshes[id]; }));
        // Leave out anything tall standing between the camera and the explorer
        interactiveWorldProps.forEach(function (o) {
            const info = o.userData.interactInfo;
            const ahead = o.position.z - at.z;
            if (!(info && info.isTile) && ahead > 0.8 && ahead < 8 && Math.abs(o.position.x - at.x) < 4.5) hidden.push(o);
        });
        const wasVisible = hidden.map(function (o) { return o.visible; });
        hidden.forEach(function (o) { o.visible = false; });
        const size = renderer.getSize(new THREE.Vector2());
        const width = Math.min(size.x, Math.ceil(box.width));
        const height = Math.min(size.y, Math.round(width * box.height / box.width));
        const limbs = pawn && pawn.userData.limbs;
        const saved = pawn && { pos: pawn.position.clone(), rot: pawn.rotation.y,
            left: limbs ? limbs.leftArm.rotation.x : 0, right: limbs ? limbs.rightArm.rotation.x : 0 };
        try {
            if (pawn) {
                pawn.position.set(at.x, at.y + 0.36 + (cheering ? 0.3 : 0), at.z);
                pawn.rotation.y = side * 0.25;
                if (pawn.userData.actor) kit.pose(pawn.userData.actor, cheering ? "wave" : "idle", cheering ? 0.7 : 0.2);
                if (limbs && cheering) limbs.leftArm.rotation.x = limbs.rightArm.rotation.x = -2.6;
            }
            renderer.setViewport(0, 0, width, height);
            renderer.setScissor(0, 0, width, height);
            renderer.setScissorTest(true);
            renderer.render(scene, shot);
            const src = renderer.domElement;
            const ratio = renderer.getPixelRatio();
            target.width = Math.floor(width * ratio);
            target.height = Math.floor(height * ratio);
            target.getContext("2d").drawImage(src, 0, src.height - target.height, target.width, target.height, 0, 0, target.width, target.height);
        } finally {
            renderer.setScissorTest(false);
            renderer.setViewport(0, 0, size.x, size.y);
            hidden.forEach(function (o, i) { o.visible = wasVisible[i]; });
            if (pawn) {
                pawn.position.copy(saved.pos);
                pawn.rotation.y = saved.rot;
                if (pawn.userData.actor) kit.pose(pawn.userData.actor, "idle", 0);
                if (limbs) { limbs.leftArm.rotation.x = saved.left; limbs.rightArm.rotation.x = saved.right; }
            }
            if (camera) renderer.render(scene, camera);
        }
        return true;
    }

    function rebuildExplorerPawns() {
        if (!scene) return;
        Object.values(pawnMeshes).forEach(function (mesh) {
            scene.remove(mesh);
            if (mesh.userData.actor) kit.dropActor(mesh.userData.actor);
        });
        pawnMeshes = {};

        const players = (window.gameState && window.gameState.players) ? window.gameState.players : [];
        const isSolo = players.length <= 1;
        players.forEach(function (p, idx) {
            const mesh = createExplorerMesh(p, isSolo);
            const targetPos = getPlayerTargetWorldPos(p, idx, players.length);
            mesh.position.set(targetPos.x, targetPos.y + 0.36, targetPos.z);
            mesh.rotation.y = Math.PI;
            mesh.userData.lastKey = (p.sideTrail && p.sideTrail.id) ? (p.sideTrail.id + ":" + p.sideTrail.step) : ("m:" + (p.position || 0));
            scene.add(mesh);
            pawnMeshes[p.id] = mesh;
        });
    }

    function markTileConquered(tileIndex) {
        const slab = tileMeshes[tileIndex];
        if (!slab || !slab.material) return;
        if (rich()) kit.stoneColour(slab.material.color, 0x86efac);
        else slab.material.color.setHex(0x86efac);
    }

    function markSideTrailConquered(sideKey) {
        const slab = sideTrailMeshes[sideKey];
        if (!slab || !slab.material) return;
        if (rich()) kit.stoneColour(slab.material.color, 0x86efac);
        else slab.material.color.setHex(0x86efac);
    }

    function hideCurrentRealmRelic() {
        if (hiddenRelicGroup) {
            hiddenRelicGroup.visible = false;
        }
    }

    /* ------------------------------------------------------------------------
       7. ANIMATION LOOP (GROUNDED STONE-TO-STONE HOP, LIVING WORLD & PAUSE)
       ------------------------------------------------------------------------ */
    function animateThree() {
        animFrameId = requestAnimationFrame(animateThree);
        if (worldPaused || !renderer || !scene || !camera) return;

        const realDt = worldClock ? worldClock.getDelta() : 0.016;
        const dt = Math.min(0.05, realDt);
        const nowSec = performance.now() * 0.001;

        if (waterMesh && !rich() && waterMesh.material.map) waterMesh.material.map.offset.y -= 0.003;
        if (campfireFlame) {
            campfireFlame.scale.y = 0.85 + Math.sin(nowSec * 14) * 0.18;
            if (!rich()) campfireFlame.rotation.y = nowSec * 3;
        }
        if (summitFlagMesh) summitFlagMesh.rotation.y = Math.sin(nowSec * 5) * 0.25;

        driftingClouds.forEach(function (c) {
            c.position.x += c.userData.speed * dt * 2.4;
            if (c.position.x > 65) c.position.x = -65;
        });

        stepMarkers.forEach(function (sp, i) {
            sp.position.y = sp.userData.baseY + Math.abs(Math.sin(nowSec * 3 + i)) * 0.3;
        });

        spinningDecor.forEach(function (sd) {
            if (!sd.mesh) return;
            sd.mesh.rotation.y += sd.speed * dt;
            if (sd.bob) sd.mesh.position.y = sd.baseY + Math.sin(nowSec * 2.5) * 0.12;
        });

        phase3SmokePuffs.forEach(function (puff) {
            puff.userData.phase = (puff.userData.phase + dt * 0.26) % 1;
            const p = puff.userData.phase;
            if (campfireWorldPos) {
                puff.position.set(
                    campfireWorldPos.x + Math.sin(nowSec * 1.4 + p * 6) * 0.28,
                    campfireWorldPos.y + p * 2.8,
                    campfireWorldPos.z + Math.cos(nowSec * 1.1 + p * 5) * 0.22
                );
            }
            puff.scale.setScalar(0.7 + p * 1.6);
            if (puff.material) puff.material.opacity = Math.sin(p * Math.PI) * 0.34;
        });

        phase3Butterflies.forEach(function (bf) {
            const u = bf.userData;
            const t = nowSec * 1.4 + u.phase;
            bf.position.set(
                u.anchor.x + Math.cos(t) * 2.3,
                u.anchor.y + 1.3 + Math.sin(t * 2.2) * 0.45,
                u.anchor.z + Math.sin(t) * 2.1
            );
            bf.rotation.y = -t;
            const flap = Math.sin(nowSec * 18 + u.phase) * 0.75;
            u.wL.rotation.y = flap;
            u.wR.rotation.y = -flap;
        });

        phase3FallingLeaves.forEach(function (leaf) {
            const u = leaf.userData;
            leaf.position.y -= u.speed * dt;
            leaf.position.x = u.baseX + Math.sin(nowSec * 1.5 + u.phase) * 0.9;
            leaf.rotation.z = Math.sin(nowSec * 2 + u.phase) * 0.7;
            if (leaf.position.y < u.minY) leaf.position.y = u.minY + 6.5;
        });

        for (let i = worldParticles.length - 1; i >= 0; i--) {
            const pt = worldParticles[i];
            pt.userData.life -= dt;
            if (pt.userData.life <= 0) {
                scene.remove(pt);
                if (pt.geometry) pt.geometry.dispose();
                if (pt.material) pt.material.dispose();
                worldParticles.splice(i, 1);
            } else {
                pt.position.x += pt.userData.vx * dt;
                pt.position.y += pt.userData.vy * dt;
                pt.position.z += pt.userData.vz * dt;
                pt.userData.vy -= 5.2 * dt;
                pt.scale.setScalar(Math.max(0.05, pt.userData.life / pt.userData.maxLife));
            }
        }

        animatedWildlife.forEach(function (w) {
            if (w.userData.wings) {
                kit.flyHawk(w, nowSec);
            } else if (w.userData.animType === "hawk") {
                const t = nowSec * 0.7 + w.userData.phase;
                w.position.x = Math.cos(t) * 9.5;
                w.position.z = w.userData.baseZ + Math.sin(t) * 6.5;
                w.position.y = w.userData.baseY + Math.sin(t * 2) * 0.4;
                w.rotation.y = -t;
                const fl = Math.sin(nowSec * 6 + w.userData.phase) * 0.22;
                w.userData.leftWing.rotation.z = fl;
                w.userData.rightWing.rotation.z = -fl;
            } else if (w.userData.animType === "beaver") {
                w.rotation.y = Math.sin(nowSec * 1.3 + w.userData.phase) * 0.25;
            } else if (w.userData.animType === "deer") {
                w.position.y = w.userData.baseY + Math.abs(Math.sin(nowSec * 1.8 + w.userData.phase)) * 0.05;
            }
        });

        const gs = window.gameState;
        const players = (gs && gs.players) ? gs.players : [];
        const activePlayer = players[gs ? gs.currentTurnIndex : 0] || players[0];

        if (activePlayer) {
            const totalTiles = (window.BOARD_TILES || 28) - 1;
            const progress = Math.min(1, (activePlayer.position || 0) / totalTiles);

            if (sunLight) {
                const sunAng = 0.35 + progress * 1.05;
                const spot = getPlayerTargetWorldPos(activePlayer, 0, 1);
                // Move in small steps so shadow edges do not shimmer
                const sx = Math.round(spot.x), sz = Math.round(spot.z) - 5;
                sunLight.target.position.set(sx, spot.y, sz);
                sunLight.position.set(sx + Math.cos(sunAng) * 34, spot.y + 42 - progress * 15, sz + 22 - progress * 14);
                sunLight.color.setRGB(1.0, 0.92 - progress * 0.14, 0.78 - progress * 0.26);
            }

            const activePos = getPlayerTargetWorldPos(activePlayer, gs.currentTurnIndex || 0, 1);
            if (activeStoneRing) {
                activeStoneRing.position.set(activePos.x, activePos.y + 0.39, activePos.z);
                const pulse = 1 + Math.sin(nowSec * 4) * 0.06;
                activeStoneRing.scale.set(pulse, pulse, 1);
            }

            // Gently lift/fade special icon when explorer stands on that stone
            const activeSideKey = (activePlayer.sideTrail && activePlayer.sideTrail.id)
                ? (activePlayer.sideTrail.id + ":" + (activePlayer.sideTrail.step || 0))
                : "";
            specialTileSprites.forEach(function (sp) {
                const occupied = (sp.userData.sideKey && sp.userData.sideKey === activeSideKey) ||
                    (!activeSideKey && sp.userData.tileIndex === (activePlayer.position || 0));
                sp.position.y = sp.userData.baseY + (occupied ? 0.85 : 0) + Math.sin(nowSec * 2.2) * 0.05;
                if (sp.material) sp.material.opacity = occupied ? 0.32 : 0.94;
                sp.visible = !(occupied && gs.wardrobeView);
            });

            // Grounded stone-to-stone hop (arc height 0.52) + landing puff + Trail Keeper sparkles
            const isKeeper = (typeof window.isTrailKeeperUnlocked === "function") && window.isTrailKeeperUnlocked();
            players.forEach(function (p, idx) {
                const pawn = pawnMeshes[p.id];
                if (!pawn) return;
                const key = (p.sideTrail && p.sideTrail.id) ? (p.sideTrail.id + ":" + (p.sideTrail.step || 0)) : ("m:" + (p.position || 0));
                const target = getPlayerTargetWorldPos(p, idx, players.length);
                target.y += 0.36;

                if (pawn.userData.lastKey !== key) {
                    pawn.userData.lastKey = key;
                    pawn.userData.hopFrom.copy(pawn.position);
                    pawn.userData.hopTo.copy(target);
                    pawn.userData.hopProgress = 0;
                }

                let hopY = 0;
                if (pawn.userData.hopProgress < 1) {
                    pawn.userData.hopProgress = Math.min(1, pawn.userData.hopProgress + dt * 4.4);
                    const t = pawn.userData.hopProgress;
                    pawn.position.lerpVectors(pawn.userData.hopFrom, pawn.userData.hopTo, t);
                    hopY = Math.sin(t * Math.PI) * 0.52;
                    pawn.position.y += hopY;
                    const dx = pawn.userData.hopTo.x - pawn.userData.hopFrom.x;
                    const dz = pawn.userData.hopTo.z - pawn.userData.hopFrom.z;
                    if (Math.hypot(dx, dz) > 0.05) pawn.rotation.y = Math.atan2(dx, dz);

                    if (t >= 1) {
                        pawn.userData.squash = 0.22;
                        spawnBurst(pawn.position, {
                            count: isKeeper ? 9 : 5,
                            colors: isKeeper ? [0xfde047, 0xfbbf24, 0xffffff] : [0xe7e5e4, 0xd6d3d1],
                            speed: 1.5,
                            life: 0.45,
                            shape: "sphere"
                        });
                    }
                } else {
                    pawn.position.lerp(target, 0.2);
                }

                if (pawn.userData.jumpTimer > 0) {
                    pawn.userData.jumpTimer = Math.max(0, pawn.userData.jumpTimer - dt * 1.4);
                    pawn.position.y += Math.sin(pawn.userData.jumpTimer * Math.PI) * 1.1;
                }

                pawn.userData.squash += (0 - pawn.userData.squash) * Math.min(1, dt * 10);
                const sq = pawn.userData.squash;
                pawn.scale.set(1 + sq * 0.45, 1 - sq, 1 + sq * 0.45);

                const actor = pawn.userData.actor;
                if (actor) actor.play(pawn.userData.jumpTimer > 0 ? "wave" : (pawn.userData.hopProgress < 1 ? "run" : "idle"), pawn.userData.jumpTimer > 0 ? 1.6 : 1);
                const limbs = pawn.userData.limbs;
                if (limbs) {
                    if (pawn.userData.jumpTimer > 0) {
                        limbs.leftArm.rotation.x = -2.3;
                        limbs.rightArm.rotation.x = -2.3;
                    } else if (pawn.userData.hopProgress < 1) {
                        const stride = Math.sin(pawn.userData.hopProgress * Math.PI * 2) * 0.65;
                        limbs.leftLeg.rotation.x = stride;
                        limbs.rightLeg.rotation.x = -stride;
                        limbs.leftArm.rotation.x = -stride * 0.65;
                        limbs.rightArm.rotation.x = stride * 0.65;
                    } else {
                        limbs.leftLeg.rotation.x *= 0.82;
                        limbs.rightLeg.rotation.x *= 0.82;
                        limbs.leftArm.rotation.x *= 0.82;
                        limbs.rightArm.rotation.x *= 0.82;
                    }
                }
            });

            // Camera Follow / Wardrobe Close-Up / Micro-Shake
            let shakeX = 0, shakeY = 0;
            if (cameraOrbit.shakeTimer > 0) {
                cameraOrbit.shakeTimer = Math.max(0, cameraOrbit.shakeTimer - dt);
                shakeX = (Math.random() - 0.5) * 0.4 * cameraOrbit.shakeTimer;
                shakeY = (Math.random() - 0.5) * 0.3 * cameraOrbit.shakeTimer;
            }

            if (gs.wardrobeView && pawnMeshes[activePlayer.id]) {
                const pPos = pawnMeshes[activePlayer.id].position;
                camera.position.lerp(new THREE.Vector3(pPos.x, pPos.y + 1.5, pPos.z + 3.6), 0.14);
                camera.lookAt(pPos.x, pPos.y + 1.15, pPos.z);
            } else {
                // Chase camera: sit behind the explorer and look down the trail, so
                // the stones ahead stay in view (tall phone screens pull back further).
                const portrait = camera.aspect < 0.85;
                const aheadPos = getTileWorldPosition(Math.min(totalTiles, (activePlayer.position || 0) + 3));
                let headX = aheadPos.x - activePos.x, headZ = aheadPos.z - activePos.z;
                if (Math.hypot(headX, headZ) < 0.5) { headX = 0; headZ = -1; }
                const wantYaw = Math.atan2(-headX, -headZ) * 0.85;
                cameraOrbit.trailYaw = (cameraOrbit.trailYaw || 0) + (wantYaw - (cameraOrbit.trailYaw || 0)) * Math.min(1, dt * 2.5);
                const viewYaw = cameraOrbit.yaw + cameraOrbit.trailYaw;
                const dist = (portrait ? 14.5 : 11.6) * cameraOrbit.zoom;
                const lookAhead = portrait ? 3.4 : 2.6;
                const horiz = Math.cos(cameraOrbit.pitch) * dist;
                const camX = activePos.x + Math.sin(viewYaw) * horiz + shakeX;
                const camY = activePos.y + 1.85 + Math.sin(cameraOrbit.pitch) * dist + shakeY;
                const camZ = activePos.z + Math.cos(viewYaw) * horiz;
                camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.12);
                camera.lookAt(
                    activePos.x - Math.sin(viewYaw) * lookAhead,
                    activePos.y + 1.25,
                    activePos.z - Math.cos(viewYaw) * lookAhead
                );
            }
        }

        if (rich()) {
            // Keep the camera above the hills
            const ground = terrainHeight(camera.position.x, camera.position.z) + 1.3;
            if (camera.position.y < ground) camera.position.y = ground;
            if (activePlayer) kit.tick(dt, nowSec, camera, getPlayerTargetWorldPos(activePlayer, 0, 1));
            // The blurred pause menu is slow to draw, so it must not count against the device
            const menu = document.getElementById("pause-modal");
            const menuOpen = Boolean(menu && !menu.classList.contains("hidden"));
            if (!menuOpen && kit.watchSpeed(realDt, renderer, sunLight)) { redrawWorld(); return; }
        }
        renderer.render(scene, camera);
    }

    /* ------------------------------------------------------------------------
       8. POINTER ORBIT, TAP-TO-SPOT, 2D TRAIL MAP & CORNER DICE POPUP
       ------------------------------------------------------------------------ */
    function setupCameraPointerControls(canvasEl) {
        canvasEl.addEventListener("pointerdown", function (e) {
            cameraOrbit.isDragging = true;
            cameraOrbit.dragMoved = false;
            cameraOrbit.lastX = e.clientX;
            cameraOrbit.lastY = e.clientY;
        });

        window.addEventListener("pointermove", function (e) {
            if (!cameraOrbit.isDragging) return;
            const dx = e.clientX - cameraOrbit.lastX;
            const dy = e.clientY - cameraOrbit.lastY;
            if (Math.hypot(dx, dy) > 4) cameraOrbit.dragMoved = true;
            cameraOrbit.yaw -= dx * 0.0075;
            cameraOrbit.pitch = Math.max(0.16, Math.min(1.12, cameraOrbit.pitch + dy * 0.0065));
            cameraOrbit.lastX = e.clientX;
            cameraOrbit.lastY = e.clientY;
        });

        window.addEventListener("pointerup", function (e) {
            if (cameraOrbit.isDragging && !cameraOrbit.dragMoved) handleWorldTap(e);
            cameraOrbit.isDragging = false;
        });

        canvasEl.addEventListener("wheel", function (e) {
            e.preventDefault();
            cameraOrbit.zoom = Math.max(0.55, Math.min(1.85, cameraOrbit.zoom + e.deltaY * 0.001));
        }, { passive: false });

        canvasEl.addEventListener("touchmove", function (e) {
            if (e.touches && e.touches.length === 2) {
                const dist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                if (cameraOrbit.lastPinchDist > 0) {
                    cameraOrbit.zoom = Math.max(0.55, Math.min(1.85, cameraOrbit.zoom + (cameraOrbit.lastPinchDist - dist) * 0.004));
                }
                cameraOrbit.lastPinchDist = dist;
            }
        }, { passive: true });

        canvasEl.addEventListener("touchend", function () { cameraOrbit.lastPinchDist = 0; });
    }

    function handleWorldTap(event) {
        if (!renderer || !camera || !raycaster || interactiveWorldProps.length === 0) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointerVec.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointerVec.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerVec, camera);
        const hits = raycaster.intersectObjects(interactiveWorldProps, true);
        if (!hits.length) return;
        let obj = hits[0].object;
        while (obj && !obj.userData.interactInfo) obj = obj.parent;
        if (obj && obj.userData.interactInfo && typeof window.onWorldPropTapped === "function") {
            window.onWorldPropTapped(obj.userData.interactInfo, hits[0].point);
        }
    }

    function onThreeResize() {
        const container = document.getElementById("three-container");
        if (!container || !renderer || !camera) return;
        const w = container.clientWidth || window.innerWidth || 800;
        const h = container.clientHeight || window.innerHeight || 600;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    }

    function resetCameraOrbit() {
        cameraOrbit.yaw = 0;
        cameraOrbit.pitch = 0.42;
        cameraOrbit.zoom = 1.0;
        if (typeof window.showToast === "function") window.showToast("Camera angle centered behind your explorer.");
    }

    function triggerCornerDicePopup(rolls) {
        const popup = document.getElementById("corner-dice-popup");
        const label = document.getElementById("popup-dice-label");
        const holder = document.getElementById("popup-dice-holder");
        if (!popup || !holder) return;
        // The page holds one die; copy it the first time to make the pair
        if (holder.children.length === 1) holder.appendChild(holder.children[0].cloneNode(true));

        if (dicePopupHideTimer) clearTimeout(dicePopupHideTimer);
        popup.classList.remove("hidden");
        if (label) label.textContent = "Rolling...";

        const faceTransforms = {
            1: "rotateX(720deg) rotateY(720deg)",
            6: "rotateX(720deg) rotateY(900deg)",
            2: "rotateX(720deg) rotateY(630deg)",
            5: "rotateX(720deg) rotateY(810deg)",
            3: "rotateX(630deg) rotateY(720deg)",
            4: "rotateX(810deg) rotateY(720deg)"
        };

        Array.from(holder.children).forEach(function (die, i) {
            die.classList.toggle("hidden", i >= rolls.length);
            const cube = die.querySelector(".dice-popup-cube");
            cube.style.transition = "none";
            cube.style.transform = "rotateX(0deg) rotateY(0deg)";
            void cube.offsetWidth;
            cube.style.transition = "transform 0.8s cubic-bezier(0.22, 1, 0.36, 1)";
            cube.style.transform = faceTransforms[rolls[i]] || faceTransforms[1];
        });

        setTimeout(function () {
            if (label) label.textContent = rolls.length > 1 ? "Pick one!" : "Rolled " + rolls[0] + "!";
        }, 760);
        dicePopupHideTimer = setTimeout(function () { popup.classList.add("hidden"); }, 2600);
    }

    function toggleCameraMode() {
        const gs = window.gameState;
        if (!gs) return;
        gs.cameraMode = gs.cameraMode === "trail" ? "overview" : "trail";
        const isOverview = gs.cameraMode === "overview";
        const lbl = document.getElementById("camera-mode-label");
        if (lbl) lbl.textContent = isOverview ? "3D Trail" : "Trail Map";
        const overlay = document.getElementById("valley-map-overlay");
        if (overlay) {
            overlay.classList.toggle("hidden", !isOverview);
            if (isOverview) renderValleyMapOverlay();
        }
    }

    function renderValleyMapOverlay() {
        const grid = document.getElementById("valley-map-grid");
        const gs = window.gameState;
        if (!grid || !gs) return;
        const theme = (typeof window.getCurrentRealmTheme === "function") ? window.getCurrentRealmTheme() : { name: "Whispering Cedar Valley" };
        const titleEl = document.getElementById("map-realm-title");
        const remEl = document.getElementById("map-remaining-label");
        if (titleEl) titleEl.textContent = theme.name;
        const active = gs.players[gs.currentTurnIndex];
        const pos = active ? (active.position || 0) : 0;
        if (remEl) remEl.textContent = Math.max(0, (window.BOARD_TILES || 28) - 1 - pos) + " tiles left to Summit";

        const colorMap = {
            start: "bg-emerald-600 border-emerald-300 text-white",
            summit: "bg-amber-500 border-amber-200 text-slate-950",
            fork: "bg-teal-600 border-teal-300 text-white",
            hazard: "bg-rose-600 border-rose-300 text-white",
            gem: "bg-sky-600 border-sky-300 text-white",
            landmark: "bg-purple-700 border-purple-300 text-white",
            challenge: "bg-slate-800 border-slate-600 text-slate-100"
        };

        grid.innerHTML = gs.boardTiles.map(function (tile, idx) {
            const isHere = gs.players.some(function (p) { return !p.sideTrail && (p.position || 0) === idx; });
            const icon = tile.icon || (tile.type === "challenge" ? "•" : "🧭");
            return '<button type="button" onclick="inspectMapStone(' + idx + ')" class="relative p-1.5 sm:p-2 rounded-xl border-2 ' +
                (colorMap[tile.type] || colorMap.challenge) + (isHere ? " ring-4 ring-amber-300 scale-105 z-10" : "") +
                ' flex flex-col items-center justify-center text-center transition cursor-pointer">' +
                '<span class="font-display font-extrabold text-xs leading-none">#' + (idx + 1) + '</span>' +
                '<span class="text-sm leading-tight mt-0.5">' + (isHere ? "📍" : icon) + '</span>' +
            '</button>';
        }).join("");
    }

    function inspectMapStone(idx) {
        const gs = window.gameState;
        const tile = gs && gs.boardTiles ? gs.boardTiles[idx] : null;
        const el = document.getElementById("map-stone-inspector");
        if (!tile || !el) return;
        const lm = (tile.type === "landmark" && typeof window.getTrailLandmarkById === "function")
            ? window.getTrailLandmarkById(tile.landmarkId)
            : null;
        el.textContent = "Tile #" + (idx + 1) + " · " + tile.label + ": " +
            ((lm && lm.inspectDesc) ? lm.inspectDesc :
            (tile.type === "gem" ? "Quartz Vein (+8 Gems)" :
            tile.type === "fork" ? "Trail Fork (Shortcut, Valley, or Scenic Side Trail)" :
            tile.type === "hazard" ? "Loose Gravel (-2 tiles once unless Safety Helmet)" :
            tile.type === "summit" ? "Summit Peak (find all 3 parts first)" :
            "Ontario Curriculum & Nature Challenge"));
    }

    function setWorld3DPaused(paused) {
        worldPaused = Boolean(paused);
        if (!worldPaused && worldClock) worldClock.getDelta();
    }

    function updateVisibleTileLabels() {}

    // Export all required globals for index.html, game.js, and gemrun.js
    window.initThreeScene = initThreeScene;
    window.rebuildWildernessWorld = rebuildWildernessWorld;
    window.rebuildExplorerPawns = rebuildExplorerPawns;
    window.setStepMarkers = setStepMarkers;
    window.setGoalParts = setGoalParts;
    window.setWorldQuality = setWorldQuality;
    window.drawExplorerScene = drawExplorerScene;
    window.celebrateAtPlayer = celebrateAtPlayer;
    window.spawnBurst = spawnBurst;
    window.floatTextAtWorld = floatTextAtWorld;
    window.markTileConquered = markTileConquered;
    window.markSideTrailConquered = markSideTrailConquered;
    window.hideCurrentRealmRelic = hideCurrentRealmRelic;
    window.triggerCelebrationJump = triggerCelebrationJump;
    window.triggerHazardDustPuff = triggerHazardDustPuff;
    window.resetCameraOrbit = resetCameraOrbit;
    window.triggerCornerDicePopup = triggerCornerDicePopup;
    window.toggleCameraMode = toggleCameraMode;
    window.renderValleyMapOverlay = renderValleyMapOverlay;
    window.inspectMapStone = inspectMapStone;
    window.setWorld3DPaused = setWorld3DPaused;
    window.updateVisibleTileLabels = updateVisibleTileLabels;
})();