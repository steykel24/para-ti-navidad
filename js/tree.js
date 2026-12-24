/**
 * Stage 1: Cinematic 3D Particle Tree -> Minecraft Voxel Tree -> Camera Orbit -> Zoom into Gift
 * Phase 1 (0.0s - 4.2s): High-detail 3D particle Christmas tree assembles & sparkles.
 * Phase 2 (4.2s - 7.4s): Particles morph smoothly into a detailed Minecraft voxel Christmas tree
 *                        with snowy pine blocks, glowing lanterns, golden voxel star, and gift boxes.
 * Phase 3 (7.4s - 10.6s): Cinematic camera orbit around the Minecraft tree, swooping toward the hero gift.
 * Phase 4 (10.6s - 12.1s): Smooth zoom straight into the hero gift box -> transitions to Stage 2 unwrap!
 */
window.ParticleTreeScene = (function () {
  let canvas, ctx;
  let width = 0;
  let height = 0;
  let animId = null;
  let startTime = 0;
  let onCompleteCb = null;
  let completed = false;

  const particles = [];
  const baubles = [];
  const voxels = [];
  const bgSnow = [];
  const glowCache = {};

  // Hero gift position cleanly outside the lowest spruce boughs
  const HERO_GIFT = { cx: 92, cz: 104, w: 48, h: 44, d: 48 };
  const HERO_ANGLE = Math.PI * 3 + Math.atan2(HERO_GIFT.cx, HERO_GIFT.cz); // ~10.15 rad facing hero gift head-on

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function shadeColor(hex, factor) {
    const [r, g, b] = hexToRgb(hex);
    const rr = Math.min(255, Math.max(0, Math.round(r * factor)));
    const gg = Math.min(255, Math.max(0, Math.round(g * factor)));
    const bb = Math.min(255, Math.max(0, Math.round(b * factor)));
    return `rgb(${rr},${gg},${bb})`;
  }

  function getGlowSprite(color) {
    if (glowCache[color]) return glowCache[color];
    const size = 96;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const octx = off.getContext("2d");
    const half = size / 2;
    const [r, g, b] = hexToRgb(color);

    const grad = octx.createRadialGradient(half, half, 2, half, half, half);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.24, color);
    grad.addColorStop(0.56, `rgba(${r},${g},${b},0.36)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);

    octx.fillStyle = grad;
    octx.fillRect(0, 0, size, size);
    glowCache[color] = off;
    return off;
  }

  function addBoxParticles(spec, appearBase) {
    const { cx, cz, w, h, d, boxColors, ribbonColor, count } = spec;
    const baseY = 148;
    for (let i = 0; i < count; i++) {
      const face = Math.random();
      let lx = 0, ly = 0, lz = 0;
      let shade = 1;

      if (face < 0.24) {
        lx = (Math.random() - 0.5) * w;
        lz = (Math.random() - 0.5) * d;
        ly = h;
      } else if (face < 0.43) {
        lx = (Math.random() - 0.5) * w;
        ly = Math.random() * h;
        lz = d / 2;
      } else if (face < 0.62) {
        lx = (Math.random() - 0.5) * w;
        ly = Math.random() * h;
        lz = -d / 2;
        shade = 0.78;
      } else if (face < 0.81) {
        lx = w / 2;
        ly = Math.random() * h;
        lz = (Math.random() - 0.5) * d;
        shade = 0.88;
      } else {
        lx = -w / 2;
        ly = Math.random() * h;
        lz = (Math.random() - 0.5) * d;
        shade = 0.82;
      }

      const isRibbon =
        Math.abs(lx) < w * 0.14 ||
        Math.abs(lz) < d * 0.14 ||
        ly > h - 2.2;

      const c = isRibbon
        ? ribbonColor
        : boxColors[Math.floor(Math.random() * boxColors.length)];

      particles.push({
        x: cx + lx,
        y: baseY - ly,
        z: cz + lz,
        size: 1.1 + Math.random() * 0.55,
        color: c,
        alphaMul: shade,
        appearAt: appearBase + Math.random() * 350,
        kind: "gift"
      });
    }
  }

  function initParticles() {
    particles.length = 0;
    baubles.length = 0;

    // 1. Icy Blue Ring Base
    const baseRadius = 182;
    for (let i = 0; i < 2200; i++) {
      const ringSnap = Math.random() < 0.65;
      const rNorm = ringSnap
        ? Math.floor(Math.random() * 16) / 16 + (Math.random() - 0.5) * 0.025
        : Math.sqrt(Math.random());
      const r = Math.min(1, Math.max(0.03, rNorm)) * baseRadius;
      const theta = Math.random() * Math.PI * 2;
      const pick = Math.random();
      const color = pick > 0.7 ? "#e0f2fe" : pick > 0.35 ? "#7dd3fc" : "#38bdf8";

      particles.push({
        x: Math.cos(theta) * r,
        y: 150 + (Math.random() - 0.5) * 3,
        z: Math.sin(theta) * r,
        size: 0.95 + Math.random() * 0.7,
        color,
        alphaMul: 0.85,
        appearAt: (r / baseRadius) * 650,
        kind: "base"
      });
    }

    // 2. Green Pine Cone
    const treeHeight = 296;
    const maxRadius = 138;
    const greenPalette = ["#064e3b", "#14532d", "#15803d", "#16a34a", "#22c55e", "#4ade80"];
    for (let i = 0; i < 6800; i++) {
      const hFrac = Math.pow(Math.random(), 0.85);
      const y = 144 - hFrac * treeHeight;
      const tierFlare = 1 + 0.12 * Math.sin(hFrac * Math.PI * 14);
      const theta = Math.random() * Math.PI * 2;
      const branchLobe = 1 + 0.08 * Math.sin(theta * 7 + hFrac * 10);
      const maxRAtH = Math.pow(1 - hFrac, 0.92) * maxRadius * tierFlare * branchLobe;
      const shellBias = Math.random() < 0.75 ? 0.58 + 0.42 * Math.random() : Math.sqrt(Math.random()) * 0.65;
      const r = maxRAtH * shellBias;

      const color =
        shellBias > 0.93 && Math.random() > 0.78
          ? "#bbf7d0"
          : greenPalette[1 + Math.floor(Math.random() * 5)];

      particles.push({
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        size: 0.95 + Math.random() * 0.75,
        color,
        alphaMul: 0.8 + 0.2 * shellBias,
        appearAt: 450 + hFrac * 1350,
        kind: "tree"
      });
    }

    // 3. Golden 5-Pointed Star
    const starY = -170;
    for (let i = 0; i < 420; i++) {
      const seg = Math.floor(Math.random() * 10);
      const a1 = (seg * Math.PI) / 5 - Math.PI / 2;
      const a2 = ((seg + 1) * Math.PI) / 5 - Math.PI / 2;
      const r1 = seg % 2 === 0 ? 26 : 11;
      const r2 = (seg + 1) % 2 === 0 ? 26 : 11;
      const t = Math.random();
      const fill = Math.sqrt(Math.random());
      particles.push({
        x: (Math.cos(a1) * r1 * (1 - t) + Math.cos(a2) * r2 * t) * fill,
        y: starY + (Math.sin(a1) * r1 * (1 - t) + Math.sin(a2) * r2 * t) * fill,
        z: (1 - fill) * (Math.random() > 0.5 ? 5 : -5),
        size: 1.1 + Math.random() * 0.55,
        color: fill > 0.8 ? "#fef08a" : "#facc15",
        alphaMul: 1,
        appearAt: 1350 + Math.random() * 550,
        twinkleOffset: Math.random() * Math.PI * 2,
        kind: "star"
      });
    }

    // 4. Red Spiral Ribbon
    for (let i = 0; i < 820; i++) {
      const t = i / 820;
      const yBase = -134 + t * 268;
      const rBase = Math.pow(t, 0.92) * maxRadius * 1.03 + 3;
      const theta = t * Math.PI * 2 * 5.0;
      particles.push({
        x: Math.cos(theta) * rBase,
        y: yBase + (Math.random() - 0.5) * 7,
        z: Math.sin(theta) * rBase,
        size: 1.2 + Math.random() * 0.6,
        color: Math.random() > 0.4 ? "#ef4444" : "#dc2626",
        alphaMul: 0.95,
        appearAt: 1700 + t * 900,
        kind: "garland"
      });
    }

    // 5. Particle Gift Boxes at Base (clearly outside pine skirt)
    const giftSpecs = [
      { cx: -120, cz: 44, w: 34, h: 36, d: 32, boxColors: ["#dc2626", "#b91c1c"], ribbonColor: "#fde047", count: 360 },
      { cx: -58, cz: 112, w: 36, h: 38, d: 34, boxColors: ["#2563eb", "#1d4ed8"], ribbonColor: "#facc15", count: 380 },
      { cx: 18, cz: 126, w: 38, h: 34, d: 34, boxColors: ["#16a34a", "#15803d"], ribbonColor: "#ef4444", count: 380 },
      { cx: HERO_GIFT.cx, cz: HERO_GIFT.cz, w: HERO_GIFT.w, h: HERO_GIFT.h, d: HERO_GIFT.d, boxColors: ["#16a34a", "#15803d"], ribbonColor: "#ef4444", count: 440 },
      { cx: 124, cz: -28, w: 34, h: 32, d: 32, boxColors: ["#d97706", "#ea580c"], ribbonColor: "#fef08a", count: 340 }
    ];
    giftSpecs.forEach((spec, idx) => addBoxParticles(spec, 2400 + idx * 140));

    // 6. Glowing Ornament Spheres
    const ornamentPalette = ["#ffffff", "#38bdf8", "#34d399", "#fde047", "#fb7185", "#fb923c"];
    for (let i = 0; i < 30; i++) {
      const hFrac = 0.09 + (i / 30) * 0.82;
      const y = 142 - hFrac * treeHeight;
      const r = Math.pow(1 - hFrac, 0.92) * maxRadius * 1.04 + 5;
      const theta = i * 2.39996 + 0.4;
      const cx = Math.cos(theta) * r;
      const cz = Math.sin(theta) * r;
      const color = ornamentPalette[i % ornamentPalette.length];
      const appearAt = 2900 + (i / 30) * 1050;
      const sphereR = 8 + (1 - hFrac) * 4;

      baubles.push({ x: cx, y, z: cz, radius: sphereR, color, appearAt, twinkleOffset: Math.random() * Math.PI * 2 });
    }
  }

  function addVoxel(x, y, z, w, h, d, color, opts = {}) {
    voxels.push({
      x,
      y,
      z,
      w,
      h,
      d,
      color,
      appearAt: opts.appearAt || 4200,
      glow: opts.glow || false,
      glowColor: opts.glowColor || color,
      glowSize: opts.glowSize || 28,
      twinkleOffset: opts.twinkleOffset || Math.random() * Math.PI * 2,
      isHero: !!opts.isHero
    });
  }

  function addVoxelGiftBox(cx, cz, w, h, d, bodyColor, ribbonColor, appearAt, isHero = false) {
    const baseY = 146;
    // Main chest/box body
    addVoxel(cx, baseY - h / 2, cz, w, h, d, bodyColor, { appearAt, isHero });
    // Lid slightly wider
    const lidH = Math.round(h * 0.28);
    addVoxel(cx, baseY - h + lidH / 2 - 1, cz, w + 3, lidH, d + 3, bodyColor, { appearAt: appearAt + 80, isHero });
    // Crossed ribbons
    addVoxel(cx, baseY - h / 2, cz, 8, h + 1, d + 4.5, ribbonColor, { appearAt: appearAt + 140, isHero });
    addVoxel(cx, baseY - h / 2, cz, w + 4.5, h + 1, 8, ribbonColor, { appearAt: appearAt + 140, isHero });
    // Blocky ribbon bow on top
    addVoxel(cx - 7, baseY - h - 4, cz, 10, 6, 8, ribbonColor, { appearAt: appearAt + 200, isHero });
    addVoxel(cx + 7, baseY - h - 4, cz, 10, 6, 8, ribbonColor, { appearAt: appearAt + 200, isHero });
    addVoxel(cx, baseY - h - 4, cz, 7, 7, 9, "#fde047", { appearAt: appearAt + 220, glow: isHero, glowColor: "#facc15", glowSize: 22, isHero });
    // Golden chest latch on front face (+Z)
    addVoxel(cx, baseY - h + lidH, cz + d / 2 + 2.2, 7, 8, 3, "#fde047", { appearAt: appearAt + 240, isHero });
  }

  function initVoxels() {
    voxels.length = 0;

    // 1. Cozy Cabin Wooden Plank & Snowy Border Base Platform (voxel tiles)
    const tileStep = 26;
    for (let gx = -7; gx <= 7; gx++) {
      for (let gz = -7; gz <= 7; gz++) {
        const dist = Math.hypot(gx, gz);
        if (dist > 6.8) continue;
        const x = gx * tileStep;
        const z = gz * tileStep;
        const isEdge = dist > 5.6;
        const isChecker = (gx + gz) % 2 === 0;
        const color = isEdge
          ? "#e0f2fe"
          : dist < 2.1
          ? "#78350f"
          : isChecker
          ? "#92400e"
          : "#7c2d12";
        addVoxel(x, 152, z, tileStep - 1, 10, tileStep - 1, color, {
          appearAt: 4100 + dist * 130
        });
      }
    }

    // 2. Oak Wood Trunk
    for (let ty = 132; ty >= 40; ty -= 20) {
      addVoxel(0, ty, 0, 26, 20, 26, "#5c2b0c", { appearAt: 4400 });
    }

    // 3. Stepped Minecraft Voxel Spruce Foliage Layers (bottom to top)
    // Each layer is a rounded-square voxel disc built from 22px spruce blocks
    const foliageLayers = [
      { y: 108, rad: 122, block: 24, appear: 4450 },
      { y: 84, rad: 108, block: 24, appear: 4650 },
      { y: 60, rad: 96, block: 22, appear: 4850 },
      { y: 36, rad: 84, block: 22, appear: 5050 },
      { y: 12, rad: 72, block: 22, appear: 5250 },
      { y: -12, rad: 60, block: 20, appear: 5450 },
      { y: -34, rad: 48, block: 20, appear: 5620 },
      { y: -56, rad: 38, block: 18, appear: 5780 },
      { y: -76, rad: 28, block: 18, appear: 5920 },
      { y: -96, rad: 18, block: 16, appear: 6050 },
      { y: -114, rad: 10, block: 14, appear: 6160 }
    ];

    const leafColors = ["#14532d", "#15803d", "#166534", "#16a34a"];
    foliageLayers.forEach((layer, lIdx) => {
      const step = layer.block;
      const steps = Math.ceil(layer.rad / step);
      for (let ix = -steps; ix <= steps; ix++) {
        for (let iz = -steps; iz <= steps; iz++) {
          const x = ix * step;
          const z = iz * step;
          const d = Math.hypot(x, z);
          if (d > layer.rad) continue;
          // Skip interior blocks on lower wide tiers for fast rendering
          if (lIdx < 7 && d < layer.rad - step * 1.65) continue;

          const isOuter = d > layer.rad - step * 0.9;
          const isFrosted = isOuter && ((ix + iz + lIdx) % 3 === 0);
          const color = isFrosted
            ? "#dcfce7"
            : leafColors[Math.abs(ix * 3 + iz * 5 + lIdx) % leafColors.length];

          addVoxel(x, layer.y, z, step - 0.8, step * 0.92, step - 0.8, color, {
            appearAt: layer.appear + (d / Math.max(1, layer.rad)) * 220
          });

          // Tiny snow cap block on select frosted tips
          if (isFrosted && (ix + iz) % 2 === 0) {
            addVoxel(x, layer.y - step * 0.5, z, step - 2, 4, step - 2, "#ffffff", {
              appearAt: layer.appear + 240
            });
          }
        }
      }
    });

    // 4. Stepped Voxel Golden Star on Top
    const starBaseY = -148;
    const starBlocks = [
      [0, 0, 0, 14, 14, 14, "#fef08a"],
      [0, -14, 0, 10, 14, 10, "#facc15"],
      [0, 14, 0, 10, 12, 10, "#eab308"],
      [-14, 0, 0, 14, 10, 10, "#facc15"],
      [14, 0, 0, 14, 10, 10, "#facc15"],
      [-10, -10, 0, 8, 8, 8, "#fde047"],
      [10, -10, 0, 8, 8, 8, "#fde047"],
      [-10, 10, 0, 8, 8, 8, "#eab308"],
      [10, 10, 0, 8, 8, 8, "#eab308"]
    ];
    starBlocks.forEach(([bx, by, bz, bw, bh, bd, bc], idx) => {
      addVoxel(bx, starBaseY + by, bz, bw, bh, bd, bc, {
        appearAt: 6150 + idx * 45,
        glow: idx === 0,
        glowColor: "#facc15",
        glowSize: 64
      });
    });

    // 5. Red Voxel Garland & Glowing Ornament Cubes around the tree
    const ornamentColors = ["#ef4444", "#fde047", "#38bdf8", "#fb923c", "#f43f5e", "#ffffff"];
    for (let i = 0; i < 28; i++) {
      const t = i / 28;
      const y = -102 + t * 212;
      const r = 18 + t * 108;
      const theta = i * 2.39996;
      const ox = Math.cos(theta) * r;
      const oz = Math.sin(theta) * r;
      const c = ornamentColors[i % ornamentColors.length];
      addVoxel(ox, y, oz, 10, 10, 10, c, {
        appearAt: 5800 + t * 1100,
        glow: true,
        glowColor: c,
        glowSize: 34,
        twinkleOffset: i * 0.7
      });
    }

    // Red voxel ribbon spiral blocks
    for (let i = 0; i < 36; i++) {
      const t = i / 36;
      const y = -106 + t * 216;
      const r = 16 + t * 112;
      const theta = t * Math.PI * 2 * 4.5;
      addVoxel(Math.cos(theta) * r, y, Math.sin(theta) * r, 8, 8, 8, "#dc2626", {
        appearAt: 5600 + t * 1100
      });
    }

    // 6. Minecraft Gift Boxes Piled Clearly Around the Outer Base Skirt
    addVoxelGiftBox(-122, 46, 36, 34, 34, "#dc2626", "#facc15", 6250, false);
    addVoxelGiftBox(-56, 114, 36, 38, 34, "#2563eb", "#ffffff", 6400, false);
    addVoxelGiftBox(16, 128, 34, 30, 34, "#d97706", "#ef4444", 6520, false);
    addVoxelGiftBox(-106, -66, 34, 32, 34, "#16a34a", "#facc15", 6600, false);
    addVoxelGiftBox(122, -36, 34, 34, 34, "#0284c7", "#fde047", 6680, false);
    // HERO GIFT BOX (Emerald Green with Red Satin Ribbon — unobstructed in front!)
    addVoxelGiftBox(HERO_GIFT.cx, HERO_GIFT.cz, HERO_GIFT.w, HERO_GIFT.h, HERO_GIFT.d, "#15803d", "#dc2626", 6350, true);
  }

  function initBgSnow() {
    bgSnow.length = 0;
    for (let i = 0; i < 140; i++) {
      bgSnow.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.7 + Math.random() * 1.6,
        vy: 0.35 + Math.random() * 0.75,
        vx: (Math.random() - 0.5) * 0.28,
        alpha: 0.35 + Math.random() * 0.6
      });
    }
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (bgSnow.length === 0) initBgSnow();
  }

  function transformPoint(wx, wy, wz, targetX, targetY, targetZ, cosA, sinA, cosP, sinP) {
    const tx = wx - targetX;
    const ty = wy - targetY;
    const tz = wz - targetZ;
    const rx = tx * cosA - tz * sinA;
    const rz0 = tx * sinA + tz * cosA;
    const ry = ty * cosP - rz0 * sinP;
    const rz = ty * sinP + rz0 * cosP;
    return { rx, ry, rz };
  }

  function projectRaw(rx, ry, rz, fov, scale, cx, cy) {
    const depth = fov + rz;
    if (depth <= 25) return null;
    const persp = (fov / depth) * scale;
    return {
      sx: cx + rx * persp,
      sy: cy + ry * persp,
      rz,
      persp
    };
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  // Cube face definitions (vertex indices + directional light factor)
  const CUBE_FACES = [
    { idx: [0, 1, 2, 3], shade: 0.88 }, // Front (-Z)
    { idx: [5, 4, 7, 6], shade: 0.82 }, // Back (+Z)
    { idx: [4, 0, 3, 7], shade: 0.74 }, // Left (-X)
    { idx: [1, 5, 6, 2], shade: 0.94 }, // Right (+X)
    { idx: [3, 2, 6, 7], shade: 0.62 }, // Bottom (+Y)
    { idx: [4, 5, 1, 0], shade: 1.08 }  // Top (-Y)
  ];

  function render(now) {
    if (!startTime) startTime = now;
    const elapsed = now - startTime;

    // Timeline parameters (12.1s total)
    const MORPH_START = 4200;
    const MORPH_END = 7200;
    const ORBIT_START = 7200;
    const ORBIT_END = 10400;
    const ZOOM_END = 12100;

    const morphT = Math.min(1, Math.max(0, (elapsed - MORPH_START) / (MORPH_END - MORPH_START)));
    const orbitT = Math.min(1, Math.max(0, (elapsed - ORBIT_START) / (ORBIT_END - ORBIT_START)));
    const zoomT = Math.min(1, Math.max(0, (elapsed - ORBIT_END) / (ZOOM_END - ORBIT_END)));

    // Particle opacity fades smoothly out as voxels solidify
    const particleGlobalAlpha = elapsed < MORPH_START
      ? 1
      : Math.max(0, 1 - easeInOutCubic(Math.min(1, (elapsed - (MORPH_START + 600)) / 2200)));
    const voxelGlobalAlpha = easeInOutCubic(morphT);

    // Camera yaw, pitch, target, and zoom
    let camAngle = elapsed * 0.00058;
    let camPitch = 0.21;
    let targetX = 0;
    let targetY = 0;
    let targetZ = 0;
    let zoomBoost = 1.0;

    if (orbitT > 0) {
      const oEase = easeInOutCubic(orbitT);
      const orbitStartAngle = ORBIT_START * 0.00058;
      const targetAngle = HERO_ANGLE;
      // Smoothly orbit around the tree to land dead-on facing the unobstructed Hero Gift Box
      camAngle = orbitStartAngle + (targetAngle - orbitStartAngle) * oEase;
      camPitch = 0.21 + Math.sin(oEase * Math.PI) * 0.14 + oEase * 0.08;
      zoomBoost = 1.0 + oEase * 0.52;
      targetX = HERO_GIFT.cx * oEase * 0.65;
      targetY = 122 * oEase * 0.62;
      targetZ = HERO_GIFT.cz * oEase * 0.65;
    }

    if (zoomT > 0) {
      const zEase = easeInOutCubic(zoomT);
      camAngle = HERO_ANGLE + zEase * 0.08;
      camPitch = 0.29 + zEase * 0.16;
      targetX = HERO_GIFT.cx * (0.65 + 0.35 * zEase);
      targetY = 122 * (0.62 + 0.38 * zEase);
      targetZ = HERO_GIFT.cz * (0.65 + 0.35 * zEase);
      zoomBoost = 1.52 + Math.pow(zEase, 1.5) * 5.6;
    }

    // 1. Background: transitions from pure black to warm cozy cabin hearth glow behind the Minecraft tree
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    if (morphT > 0) {
      const bgAlpha = easeOutCubic(morphT) * (1 - zoomT * 0.35);
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.56,
        10,
        width * 0.5,
        height * 0.54,
        Math.max(width, height) * 0.62
      );
      bgGrad.addColorStop(0, `rgba(146, 64, 14, ${0.42 * bgAlpha})`);
      bgGrad.addColorStop(0.42, `rgba(69, 26, 3, ${0.32 * bgAlpha})`);
      bgGrad.addColorStop(1, `rgba(10, 15, 28, ${0.85 * bgAlpha})`);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Ambient falling snow (round in Phase 1 -> gently square pixel flakes in Phase 2+)
    for (let i = 0; i < bgSnow.length; i++) {
      const s = bgSnow[i];
      s.y += s.vy;
      s.x += s.vx;
      if (s.y > height) {
        s.y = -4;
        s.x = Math.random() * width;
      }
      if (s.x < 0) s.x = width;
      if (s.x > width) s.x = 0;

      ctx.fillStyle = `rgba(255,255,255,${s.alpha})`;
      if (morphT > 0.4) {
        const sz = s.r * 1.9;
        ctx.fillRect(s.x - sz / 2, s.y - sz / 2, sz, sz);
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const baseScale = Math.min(width / 460, height / 470, 1.38) * zoomBoost;
    const centerX = width / 2;
    const centerY = height * 0.5;
    const fov = 620;
    const cosA = Math.cos(camAngle);
    const sinA = Math.sin(camAngle);
    const cosP = Math.cos(camPitch);
    const sinP = Math.sin(camPitch);

    const drawList = [];

    // 3. Collect particle tree dots & halos (visible in Phase 1 & early Phase 2)
    if (particleGlobalAlpha > 0.01) {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (elapsed < p.appearAt) continue;
        const fade = Math.min(1, (elapsed - p.appearAt) / 340) * particleGlobalAlpha;
        const tp = transformPoint(p.x, p.y, p.z, targetX, targetY, targetZ, cosA, sinA, cosP, sinP);
        const proj = projectRaw(tp.rx, tp.ry, tp.rz, fov, baseScale, centerX, centerY);
        if (!proj) continue;

        let alpha = fade * p.alphaMul;
        if (p.kind === "star") {
          alpha *= 0.72 + 0.28 * Math.sin(now * 0.005 + (p.twinkleOffset || 0));
        }

        drawList.push({
          type: "dot",
          sx: proj.sx,
          sy: proj.sy,
          z: proj.rz,
          r: Math.max(0.75, p.size * proj.persp),
          color: p.color,
          alpha
        });
      }

      for (let i = 0; i < baubles.length; i++) {
        const b = baubles[i];
        if (elapsed < b.appearAt) continue;
        const fade = Math.min(1, (elapsed - b.appearAt) / 400) * particleGlobalAlpha;
        const tp = transformPoint(b.x, b.y, b.z, targetX, targetY, targetZ, cosA, sinA, cosP, sinP);
        const proj = projectRaw(tp.rx, tp.ry, tp.rz, fov, baseScale, centerX, centerY);
        if (!proj) continue;

        const twinkle = 0.78 + 0.22 * Math.sin(now * 0.0045 + b.twinkleOffset);
        drawList.push({
          type: "glow",
          sx: proj.sx,
          sy: proj.sy,
          z: proj.rz - 1,
          glowSize: b.radius * 3.8 * proj.persp,
          color: b.color,
          alpha: fade * twinkle * 0.88
        });
      }
    }

    // 4. Collect Minecraft Voxel Cube Faces & Glowing Lantern Blooms (Phase 2 - 4)
    if (voxelGlobalAlpha > 0.01) {
      for (let i = 0; i < voxels.length; i++) {
        const v = voxels[i];
        if (elapsed < v.appearAt) continue;
        const localFade = Math.min(1, (elapsed - v.appearAt) / 520);
        const popScale = 0.45 + 0.55 * easeOutCubic(localFade);

        const hw = (v.w * popScale) / 2;
        const hh = (v.h * popScale) / 2;
        const hd = (v.d * popScale) / 2;

        // 8 corners of the voxel box
        const corners = [
          [v.x - hw, v.y - hh, v.z - hd],
          [v.x + hw, v.y - hh, v.z - hd],
          [v.x + hw, v.y + hh, v.z - hd],
          [v.x - hw, v.y + hh, v.z - hd],
          [v.x - hw, v.y - hh, v.z + hd],
          [v.x + hw, v.y - hh, v.z + hd],
          [v.x + hw, v.y + hh, v.z + hd],
          [v.x - hw, v.y + hh, v.z + hd]
        ];

        const projVerts = new Array(8);
        let culled = false;
        for (let k = 0; k < 8; k++) {
          const tp = transformPoint(corners[k][0], corners[k][1], corners[k][2], targetX, targetY, targetZ, cosA, sinA, cosP, sinP);
          const pr = projectRaw(tp.rx, tp.ry, tp.rz, fov, baseScale, centerX, centerY);
          if (!pr) {
            culled = true;
            break;
          }
          projVerts[k] = pr;
        }
        if (culled) continue;

        for (let f = 0; f < CUBE_FACES.length; f++) {
          const face = CUBE_FACES[f];
          const p0 = projVerts[face.idx[0]];
          const p1 = projVerts[face.idx[1]];
          const p2 = projVerts[face.idx[2]];
          const p3 = projVerts[face.idx[3]];

          // 2D backface culling (clock-wise winding faces camera)
          const cross = (p1.sx - p0.sx) * (p2.sy - p1.sy) - (p1.sy - p0.sy) * (p2.sx - p1.sx);
          if (cross >= 0) continue;

          const avgZ = (p0.rz + p1.rz + p2.rz + p3.rz) * 0.25;
          drawList.push({
            type: "face",
            pts: [p0, p1, p2, p3],
            z: avgZ,
            color: shadeColor(v.color, face.shade),
            alpha: localFade * voxelGlobalAlpha
          });
        }

        if (v.glow) {
          const tp = transformPoint(v.x, v.y, v.z, targetX, targetY, targetZ, cosA, sinA, cosP, sinP);
          const pr = projectRaw(tp.rx, tp.ry, tp.rz, fov, baseScale, centerX, centerY);
          if (pr) {
            const twinkle = 0.78 + 0.22 * Math.sin(now * 0.005 + v.twinkleOffset);
            drawList.push({
              type: "glow",
              sx: pr.sx,
              sy: pr.sy,
              z: pr.rz - 2,
              glowSize: v.glowSize * pr.persp,
              color: v.glowColor,
              alpha: localFade * voxelGlobalAlpha * twinkle * 0.92
            });
          }
        }
      }
    }

    // Back-to-front painter's sort
    drawList.sort((a, b) => b.z - a.z);

    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      if (item.type === "dot") {
        ctx.globalAlpha = item.alpha;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, item.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.type === "face") {
        ctx.globalAlpha = item.alpha;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.moveTo(item.pts[0].sx, item.pts[0].sy);
        ctx.lineTo(item.pts[1].sx, item.pts[1].sy);
        ctx.lineTo(item.pts[2].sx, item.pts[2].sy);
        ctx.lineTo(item.pts[3].sx, item.pts[3].sy);
        ctx.closePath();
        ctx.fill();
      } else if (item.type === "glow") {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = item.alpha;
        const sprite = getGlowSprite(item.color);
        const half = item.glowSize / 2;
        ctx.drawImage(sprite, item.sx - half, item.sy - half, item.glowSize, item.glowSize);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;

    // 5. Final emerald/gold crossfade veil right as camera dives into the Hero Gift Box
    if (zoomT > 0.62) {
      const veilT = (zoomT - 0.62) / 0.38;
      ctx.fillStyle = `rgba(21, 115, 64, ${easeInOutCubic(veilT)})`;
      ctx.fillRect(0, 0, width, height);
    }

    if (elapsed >= ZOOM_END && !completed) {
      completed = true;
      if (typeof onCompleteCb === "function") {
        onCompleteCb();
        return;
      }
    }

    animId = requestAnimationFrame(render);
  }

  function start(canvasEl, onComplete) {
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    onCompleteCb = onComplete || null;
    completed = false;
    initParticles();
    initVoxels();
    resize();
    window.addEventListener("resize", resize);
    startTime = 0;
    if (animId) cancelAnimationFrame(animId);
    animId = requestAnimationFrame(render);
  }

  function stop() {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
    window.removeEventListener("resize", resize);
  }

  return { start, stop };
})();
