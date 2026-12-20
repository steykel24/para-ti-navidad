/**
 * Stage 4A: Animated Snow Globe Canvas (Cozy Snowy Minecraft Biome)
 * Renders stepped voxel spruce pines, an oak winter cabin with glowing windows,
 * two cute Snow Golems, a tiny festive bee, and square pixel snowflakes.
 */
window.SnowGlobeScene = (function () {
  let canvas, ctx;
  let animId = null;
  let shakeIntensity = 0;
  const flakes = [];

  function initFlakes() {
    flakes.length = 0;
    for (let i = 0; i < 90; i++) {
      flakes.push({
        x: Math.random() * 320,
        y: Math.random() * 320,
        size: 2.2 + Math.random() * 3.2,
        vy: 0.4 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.45,
        alpha: 0.6 + Math.random() * 0.4
      });
    }
  }

  function drawVoxelPine(x, y, scale, leafColor, darkLeaf) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Spruce trunk
    ctx.fillStyle = "#5c3a21";
    ctx.fillRect(-5, -12, 10, 14);

    // Stepped voxel foliage tiers
    const tiers = [
      { w: 40, h: 12, y: -22 },
      { w: 30, h: 12, y: -34 },
      { w: 20, h: 11, y: -45 },
      { w: 10, h: 9, y: -54 }
    ];
    tiers.forEach((t) => {
      ctx.fillStyle = leafColor;
      ctx.fillRect(-t.w / 2, t.y, t.w, t.h);
      ctx.fillStyle = darkLeaf;
      ctx.fillRect(-t.w / 2, t.y + t.h - 3, t.w, 3);
      // Snow cap pixels on top of each step
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-t.w / 2, t.y, t.w, 3);
    });
    ctx.restore();
  }

  function drawMinecraftCabin(x, y) {
    ctx.save();
    ctx.translate(x, y);

    // Chimney + pixel smoke
    ctx.fillStyle = "#64748b";
    ctx.fillRect(42, -32, 10, 22);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(41, -34, 12, 3);

    // Oak plank walls
    ctx.fillStyle = "#b45309";
    ctx.fillRect(0, 0, 62, 42);
    // Log corner pillars
    ctx.fillStyle = "#78350f";
    ctx.fillRect(0, 0, 7, 42);
    ctx.fillRect(55, 0, 7, 42);
    // Plank stripes
    ctx.fillStyle = "#92400e";
    ctx.fillRect(7, 14, 48, 2);
    ctx.fillRect(7, 28, 48, 2);

    // Stepped voxel pitched roof with snow
    const roofSteps = [
      { x: -6, y: -6, w: 74, h: 7 },
      { x: 2, y: -13, w: 58, h: 7 },
      { x: 10, y: -20, w: 42, h: 7 },
      { x: 18, y: -26, w: 26, h: 6 }
    ];
    roofSteps.forEach((s) => {
      ctx.fillStyle = "#7f1d1d";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(s.x, s.y, s.w, 3);
    });

    // Warm glowing glass panes
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(11, 10, 12, 12);
    ctx.fillRect(39, 10, 12, 12);
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(11, 10, 12, 12);
    ctx.strokeRect(39, 10, 12, 12);

    // Oak door
    ctx.fillStyle = "#5c2b0c";
    ctx.fillRect(25, 19, 12, 23);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(33, 30, 2, 2);

    // Hanging lantern next to door
    ctx.fillStyle = "#334155";
    ctx.fillRect(19, 4, 4, 2);
    ctx.fillStyle = "#fb923c";
    ctx.fillRect(19, 6, 4, 5);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(20, 7, 2, 3);

    ctx.restore();
  }

  function drawSnowGolem(x, y, scale, scarfColor, hatColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Stick arms
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-20, -19, 9, 3);
    ctx.fillRect(11, -19, 9, 3);

    // Bottom snow block
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-13, -12, 26, 22);
    ctx.strokeRect(-13, -12, 26, 22);

    // Middle snow block
    ctx.fillRect(-11, -28, 22, 17);
    ctx.strokeRect(-11, -28, 22, 17);

    // Coal buttons
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-2, -23, 3, 3);
    ctx.fillRect(-2, -17, 3, 3);

    // Festive Scarf
    ctx.fillStyle = scarfColor;
    ctx.fillRect(-12, -31, 24, 5);
    ctx.fillRect(5, -27, 5, 9);

    // Square Snow Golem Head
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-11, -48, 22, 18);
    ctx.strokeRect(-11, -48, 22, 18);

    // Pixel coal eyes & cheerful smile
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-7, -42, 3, 3);
    ctx.fillRect(4, -42, 3, 3);
    // Cute pixel smile
    ctx.fillRect(-5, -35, 2, 2);
    ctx.fillRect(-3, -34, 6, 2);
    ctx.fillRect(3, -35, 2, 2);

    // Carrot pixel nose
    ctx.fillStyle = "#f97316";
    ctx.fillRect(-1, -39, 5, 3);

    // Santa / Winter Hat (blocky)
    ctx.fillStyle = hatColor;
    ctx.fillRect(-12, -53, 24, 5);
    ctx.fillRect(-8, -60, 16, 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-12, -51, 24, 3);
    ctx.fillRect(5, -63, 5, 5);

    ctx.restore();
  }

  function drawCuteBee(x, y, now) {
    const bob = Math.sin(now * 0.006) * 3.5;
    ctx.save();
    ctx.translate(x, y + bob);

    // Wings
    const wingLift = Math.sin(now * 0.025) * 1.5;
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.fillRect(-4, -9 + wingLift, 6, 5);
    ctx.fillRect(2, -9 - wingLift, 6, 5);

    // Yellow & dark brown body
    ctx.fillStyle = "#facc15";
    ctx.fillRect(-7, -4, 14, 9);
    ctx.fillStyle = "#451a03";
    ctx.fillRect(-2, -4, 3, 9);
    ctx.fillRect(3, -4, 3, 9);
    // Cute blue/cyan bee eyes
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-7, -1, 2, 2);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-5, -1, 2, 2);

    // Mini Santa hat on bee
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(-5, -8, 8, 4);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-6, -5, 10, 2);
    ctx.fillRect(1, -10, 3, 3);

    ctx.restore();
  }

  function render(now) {
    if (!ctx) return;
    const w = 320;
    const h = 320;
    ctx.clearRect(0, 0, w, h);

    // Night sky inside globe
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#172554");
    sky.addColorStop(0.55, "#0284c7");
    sky.addColorStop(1, "#bae6fd");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Square pixel stars + pixel moon
    ctx.fillStyle = "#fef9c3";
    ctx.fillRect(216, 46, 16, 16);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(220, 50, 8, 8);

    const stars = [
      [82, 68], [122, 44], [178, 56], [248, 88], [148, 78], [102, 104]
    ];
    stars.forEach(([sx, sy], i) => {
      const alpha = 0.45 + 0.5 * Math.sin(now * 0.004 + i);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fillRect(sx, sy, 3, 3);
    });

    // Chimney square smoke puffs
    for (let s = 0; s < 3; s++) {
      const t = ((now * 0.001 + s * 0.33) % 1);
      const smX = 148 + Math.sin(t * 5) * 4;
      const smY = 142 - t * 28;
      ctx.fillStyle = `rgba(255,255,255,${(1 - t) * 0.55})`;
      ctx.fillRect(smX, smY, 5, 5);
    }

    // Voxel Snowy Taiga Pines
    drawVoxelPine(68, 220, 0.95, "#15803d", "#14532d");
    drawVoxelPine(250, 218, 1.0, "#166534", "#052e16");
    drawVoxelPine(196, 206, 0.72, "#16a34a", "#15803d");

    // Cozy Minecraft Oak Cabin
    drawMinecraftCabin(102, 178);

    // Stepped Snowy Terrain Blocks
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 218, 320, 102);
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(0, 214, 96, 8);
    ctx.fillRect(210, 212, 110, 10);
    ctx.fillStyle = "#bae6fd";
    ctx.fillRect(10, 232, 300, 3);

    // Two Cute Snow Golems standing together
    drawSnowGolem(138, 226, 0.92, "#ef4444", "#dc2626");
    drawSnowGolem(182, 230, 0.84, "#0284c7", "#0369a1");

    // Tiny Festive Bee flying near pine
    drawCuteBee(228, 142, now);

    // Swirling square pixel snowflakes
    if (shakeIntensity > 0.05) {
      shakeIntensity *= 0.975;
    } else {
      shakeIntensity = 0;
    }

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const boost = 1 + shakeIntensity * 3.8;
      f.y += f.vy * boost;
      f.x += (f.vx + Math.sin(now * 0.002 + i) * 0.35) * boost;

      if (f.y > 265) {
        f.y = 12;
        f.x = 30 + Math.random() * 260;
      }
      if (f.x < 10) f.x = 310;
      if (f.x > 310) f.x = 10;

      ctx.fillStyle = `rgba(255,255,255,${f.alpha})`;
      ctx.fillRect(f.x, f.y, f.size, f.size);
    }

    animId = requestAnimationFrame(render);
  }

  function shake() {
    shakeIntensity = 1.6;
  }

  function start(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    if (flakes.length === 0) initFlakes();
    if (animId) cancelAnimationFrame(animId);
    animId = requestAnimationFrame(render);
  }

  function stop() {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
  }

  return { start, stop, shake };
})();
