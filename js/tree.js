/**
 * Stage 1: High-Detail 3D Particle Christmas Tree & Falling Snow
 * Matches the reference video: dense micro-particles, tilted icy ring base,
 * tiered pine branches, faceted golden star, multi-strand red spiral ribbon,
 * 3D particle gift boxes at the base, and glowing spherical ornament baubles.
 */
window.ParticleTreeScene = (function () {
  let canvas, ctx;
  let width = 0;
  let height = 0;
  let animId = null;
  let startTime = 0;
  let angle = 0;

  const particles = [];
  const baubles = [];
  const bgSnow = [];
  const glowCache = {};

  function getGlowSprite(color) {
    if (glowCache[color]) return glowCache[color];
    const size = 96;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const octx = off.getContext("2d");
    const half = size / 2;

    const grad = octx.createRadialGradient(half, half, 2, half, half, half);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.22, color);
    grad.addColorStop(0.55, hexToRgba(color, 0.38));
    grad.addColorStop(1, hexToRgba(color, 0));

    octx.fillStyle = grad;
    octx.fillRect(0, 0, size, size);
    glowCache[color] = off;
    return off;
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace("#", "");
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function addBoxParticles(spec, appearBase) {
    const { cx, cz, w, h, d, boxColors, ribbonColor, count } = spec;
    const baseY = 148;
    for (let i = 0; i < count; i++) {
      // Pick one of the 5 visible faces (top + 4 sides) for crisp 3D cube edges
      const face = Math.random();
      let lx = 0, ly = 0, lz = 0;
      let shade = 1;

      if (face < 0.24) {
        // Top face
        lx = (Math.random() - 0.5) * w;
        lz = (Math.random() - 0.5) * d;
        ly = h;
        shade = 1.0;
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
        appearAt: appearBase + Math.random() * 450,
        kind: "gift"
      });
    }

    // Little ribbon bow loops on top of each gift
    for (let i = 0; i < 45; i++) {
      const t = Math.random() * Math.PI * 2;
      const bowR = 4 + Math.random() * 6;
      particles.push({
        x: cx + Math.cos(t) * bowR,
        y: baseY - h - 2 - Math.abs(Math.sin(t * 2)) * 4,
        z: cz + Math.sin(t) * (bowR * 0.6),
        size: 1.15,
        color: ribbonColor,
        alphaMul: 1,
        appearAt: appearBase + 250 + Math.random() * 250,
        kind: "gift"
      });
    }
  }

  function initParticles() {
    particles.length = 0;
    baubles.length = 0;

    // 1. Shimmering Icy Blue Base Disk with concentric rings (~2,900 tiny particles)
    const baseRadius = 186;
    const baseCount = 2900;
    for (let i = 0; i < baseCount; i++) {
      const ringSnap = Math.random() < 0.65;
      const rNorm = ringSnap
        ? Math.floor(Math.random() * 18) / 18 + (Math.random() - 0.5) * 0.025
        : Math.sqrt(Math.random());
      const r = Math.min(1, Math.max(0.03, rNorm)) * baseRadius;
      const theta = Math.random() * Math.PI * 2;
      const yJitter = (Math.random() - 0.5) * 3.5;

      const edgeGlow = r > baseRadius * 0.9;
      const pick = Math.random();
      const color = edgeGlow
        ? pick > 0.4 ? "#e0f2fe" : "#7dd3fc"
        : pick > 0.72
        ? "#f0f9ff"
        : pick > 0.36
        ? "#7dd3fc"
        : "#38bdf8";

      particles.push({
        x: Math.cos(theta) * r,
        y: 150 + yJitter,
        z: Math.sin(theta) * r,
        size: 0.95 + Math.random() * 0.75,
        color,
        alphaMul: 0.8 + Math.random() * 0.2,
        appearAt: (r / baseRadius) * 850,
        kind: "base"
      });
    }

    // 2. Ultra-Dense Tiered Pine Cone (~8,800 tiny particles)
    const treeHeight = 300;
    const maxRadius = 142;
    const treeCount = 8800;
    const greenPalette = [
      "#064e3b",
      "#14532d",
      "#15803d",
      "#16a34a",
      "#22c55e",
      "#4ade80"
    ];

    for (let i = 0; i < treeCount; i++) {
      const hFrac = Math.pow(Math.random(), 0.85); // Slightly denser near lower wider tiers
      const y = 144 - hFrac * treeHeight;

      // Tiered pine skirts + branch lobe modulation for authentic pine silhouette
      const tierWave = Math.sin(hFrac * Math.PI * 15);
      const tierFlare = 1 + 0.13 * tierWave;
      const theta = Math.random() * Math.PI * 2;
      const branchLobe = 1 + 0.08 * Math.sin(theta * 7 + hFrac * 10);

      const maxRAtH = Math.pow(1 - hFrac, 0.92) * maxRadius * tierFlare * branchLobe;
      // Concentrate ~75% toward outer needle surface so silhouette & depth read crisply
      const shellBias = Math.random() < 0.75 ? 0.58 + 0.42 * Math.random() : Math.sqrt(Math.random()) * 0.65;
      const r = maxRAtH * shellBias;

      let color;
      if (shellBias > 0.93 && Math.random() > 0.78) {
        color = "#bbf7d0"; // Frosted needle tip glint
      } else if (shellBias < 0.45) {
        color = greenPalette[Math.floor(Math.random() * 2)];
      } else {
        color = greenPalette[1 + Math.floor(Math.random() * 5)];
      }

      particles.push({
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        size: 0.9 + Math.random() * 0.8,
        color,
        alphaMul: 0.78 + 0.22 * shellBias,
        appearAt: 550 + hFrac * 1850,
        kind: "tree"
      });
    }

    // Fine white/warm micro-sparkles nestled on tree branches
    for (let i = 0; i < 360; i++) {
      const hFrac = Math.random() * 0.94;
      const y = 144 - hFrac * treeHeight;
      const r = Math.pow(1 - hFrac, 0.92) * maxRadius * (0.85 + Math.random() * 0.2);
      const theta = Math.random() * Math.PI * 2;
      particles.push({
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        size: 1.0 + Math.random() * 0.7,
        color: Math.random() > 0.5 ? "#ffffff" : "#fef08a",
        alphaMul: 0.95,
        appearAt: 2200 + Math.random() * 1400,
        twinkleOffset: Math.random() * Math.PI * 2,
        kind: "sparkle"
      });
    }

    // 3. Faceted Golden 5-Pointed Star at Top (~550 tiny particles)
    const starY = -172;
    const starPoints = 5;
    const outerR = 26;
    const innerR = 11;
    for (let i = 0; i < 550; i++) {
      const seg = Math.floor(Math.random() * (starPoints * 2));
      const a1 = (seg * Math.PI) / starPoints - Math.PI / 2;
      const a2 = ((seg + 1) * Math.PI) / starPoints - Math.PI / 2;
      const r1 = seg % 2 === 0 ? outerR : innerR;
      const r2 = (seg + 1) % 2 === 0 ? outerR : innerR;
      const t = Math.random();
      const fill = Math.random() < 0.3 ? 0.92 + Math.random() * 0.08 : Math.sqrt(Math.random());
      const px = (Math.cos(a1) * r1 * (1 - t) + Math.cos(a2) * r2 * t) * fill;
      const py = (Math.sin(a1) * r1 * (1 - t) + Math.sin(a2) * r2 * t) * fill;
      const pz = (1 - fill) * (Math.random() > 0.5 ? 6 : -6);

      particles.push({
        x: px,
        y: starY + py,
        z: pz,
        size: 1.05 + Math.random() * 0.6,
        color: fill > 0.85 ? "#fef08a" : Math.random() > 0.45 ? "#facc15" : "#eab308",
        alphaMul: 1,
        appearAt: 1900 + Math.random() * 750,
        twinkleOffset: Math.random() * Math.PI * 2,
        kind: "star"
      });
    }

    // 4. Multi-Strand Red Spiral Ribbon (~1,050 tiny particles)
    const ribbonCount = 1050;
    const turns = 5.2;
    for (let i = 0; i < ribbonCount; i++) {
      const t = i / ribbonCount; // 0 = top, 1 = bottom
      const yBase = -136 + t * 270;
      const rBase = Math.pow(t, 0.92) * maxRadius * 1.03 + 3;
      const theta = t * Math.PI * 2 * turns;
      const bandOffset = (Math.random() - 0.5) * 7.5;
      const rJitter = (Math.random() - 0.5) * 3.5;

      particles.push({
        x: Math.cos(theta) * (rBase + rJitter),
        y: yBase + bandOffset,
        z: Math.sin(theta) * (rBase + rJitter),
        size: 1.15 + Math.random() * 0.65,
        color: Math.random() > 0.35 ? "#ef4444" : Math.random() > 0.5 ? "#dc2626" : "#f87171",
        alphaMul: 0.95,
        appearAt: 2500 + t * 1250,
        kind: "garland"
      });
    }

    // 5. 3D Particle Gift Boxes at Base (matching positions & colors in reference photo)
    const giftSpecs = [
      // Left-back red gift
      {
        cx: -112, cz: -18, w: 34, h: 36, d: 32,
        boxColors: ["#dc2626", "#b91c1c", "#ef4444"],
        ribbonColor: "#fde047",
        count: 460
      },
      // Left-front royal blue gift
      {
        cx: -78, cz: 58, w: 38, h: 42, d: 34,
        boxColors: ["#2563eb", "#1d4ed8", "#3b82f6"],
        ribbonColor: "#facc15",
        count: 540
      },
      // Behind blue gift: emerald green gift
      {
        cx: -92, cz: 16, w: 32, h: 34, d: 32,
        boxColors: ["#16a34a", "#15803d", "#22c55e"],
        ribbonColor: "#fde047",
        count: 420
      },
      // Center-front crimson gift
      {
        cx: -12, cz: 92, w: 46, h: 40, d: 38,
        boxColors: ["#dc2626", "#b91c1c", "#991b1b"],
        ribbonColor: "#facc15",
        count: 620
      },
      // Right-front warm amber/orange gift
      {
        cx: 74, cz: 78, w: 40, h: 36, d: 36,
        boxColors: ["#ea580c", "#d97706", "#f59e0b"],
        ribbonColor: "#fef08a",
        count: 520
      },
      // Right-back sky/teal gift
      {
        cx: 108, cz: -24, w: 34, h: 32, d: 32,
        boxColors: ["#0284c7", "#0369a1", "#0ea5e9"],
        ribbonColor: "#f8fafc",
        count: 420
      }
    ];

    giftSpecs.forEach((spec, idx) => {
      addBoxParticles(spec, 3600 + idx * 170);
    });

    // 6. Glowing Ornament Spheres ("esferas y luces") — particle spheres + soft radial bloom
    const ornamentPalette = [
      "#ffffff",
      "#38bdf8",
      "#34d399",
      "#fde047",
      "#fb7185",
      "#fb923c",
      "#e879f9"
    ];

    const ornamentCount = 34;
    for (let i = 0; i < ornamentCount; i++) {
      const hFrac = 0.09 + (i / ornamentCount) * 0.82;
      const y = 142 - hFrac * treeHeight;
      const r = Math.pow(1 - hFrac, 0.92) * maxRadius * 1.04 + 5;
      const theta = i * 2.39996 + 0.4; // Golden angle spread around entire 360° cone
      const cx = Math.cos(theta) * r;
      const cz = Math.sin(theta) * r;
      const color = ornamentPalette[i % ornamentPalette.length];
      const appearAt = 4600 + (i / ornamentCount) * 1650;
      const sphereR = 8.5 + (1 - hFrac) * 4.5;

      // Register bloom center
      baubles.push({
        x: cx,
        y,
        z: cz,
        radius: sphereR,
        color,
        appearAt,
        twinkleOffset: Math.random() * Math.PI * 2
      });

      // Populate sphere surface with crisp micro-dots so each ornament looks dotted & 3D
      for (let j = 0; j < 44; j++) {
        const u = Math.random();
        const v = Math.random();
        const phi = Math.acos(2 * u - 1);
        const lam = 2 * Math.PI * v;
        const sx = cx + sphereR * Math.sin(phi) * Math.cos(lam);
        const sy = y + sphereR * Math.cos(phi);
        const sz = cz + sphereR * Math.sin(phi) * Math.sin(lam);

        particles.push({
          x: sx,
          y: sy,
          z: sz,
          size: 1.05 + Math.random() * 0.45,
          color: j % 5 === 0 ? "#ffffff" : color,
          alphaMul: 0.95,
          appearAt,
          twinkleOffset: i * 0.7,
          kind: "bauble-dot"
        });
      }
    }
  }

  function initBgSnow() {
    bgSnow.length = 0;
    for (let i = 0; i < 145; i++) {
      bgSnow.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.65 + Math.random() * 1.65,
        vy: 0.3 + Math.random() * 0.75,
        vx: (Math.random() - 0.5) * 0.26,
        alpha: 0.3 + Math.random() * 0.65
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

  function projectPoint(x, y, z, cosA, sinA, cosP, sinP, fov, scale, cx, cy) {
    // Rotate around Y
    const rx = x * cosA - z * sinA;
    const rz0 = x * sinA + z * cosA;
    // Slight camera pitch (looking slightly downward onto the icy disc)
    const ry = y * cosP - rz0 * sinP;
    const rz = y * sinP + rz0 * cosP;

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

  function render(now) {
    if (!startTime) startTime = now;
    const elapsed = now - startTime;
    angle += 0.0068;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    // 1. Ambient snowfall on black background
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
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const scaleFactor = Math.min(width / 460, height / 470, 1.38);
    const centerX = width / 2;
    const centerY = height * 0.5;
    const fov = 620;
    const pitch = 0.21;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    // 2. Project all visible micro-particles
    const drawList = [];
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (elapsed < p.appearAt) continue;

      const fade = Math.min(1, (elapsed - p.appearAt) / 360);
      const proj = projectPoint(p.x, p.y, p.z, cosA, sinA, cosP, sinP, fov, scaleFactor, centerX, centerY);
      if (!proj) continue;

      let alpha = fade * p.alphaMul;
      if (p.kind === "sparkle" || p.kind === "star") {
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

    // 3. Project glowing ornament halos
    for (let i = 0; i < baubles.length; i++) {
      const b = baubles[i];
      if (elapsed < b.appearAt) continue;
      const fade = Math.min(1, (elapsed - b.appearAt) / 420);
      const proj = projectPoint(b.x, b.y, b.z, cosA, sinA, cosP, sinP, fov, scaleFactor, centerX, centerY);
      if (!proj) continue;

      const twinkle = 0.78 + 0.22 * Math.sin(now * 0.0045 + b.twinkleOffset);
      drawList.push({
        type: "glow",
        sx: proj.sx,
        sy: proj.sy,
        z: proj.rz - 1,
        glowSize: b.radius * 3.8 * proj.persp,
        color: b.color,
        alpha: fade * twinkle * 0.9
      });
    }

    // Depth-sort back to front
    drawList.sort((a, b) => b.z - a.z);

    // Draw crisp dots and additive glow blooms
    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      if (item.type === "dot") {
        ctx.globalAlpha = item.alpha;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, item.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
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

    // Soft golden aura on top of the star once built
    if (elapsed > 2200) {
      const starProj = projectPoint(0, -172, 0, cosA, sinA, cosP, sinP, fov, scaleFactor, centerX, centerY);
      if (starProj) {
        const starFade = Math.min(1, (elapsed - 2200) / 700);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.45 * starFade;
        const sprite = getGlowSprite("#facc15");
        const sz = 78 * starProj.persp;
        ctx.drawImage(sprite, starProj.sx - sz / 2, starProj.sy - sz / 2, sz, sz);
        ctx.restore();
      }
    }

    animId = requestAnimationFrame(render);
  }

  function start(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    initParticles();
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
