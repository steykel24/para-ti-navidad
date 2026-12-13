/**
 * Stage 4A: Animated Snow Globe Canvas
 * Renders cozy winter cottages, pine trees, two cute snowmen, and swirling snow inside the glass sphere.
 */
window.SnowGlobeScene = (function () {
  let canvas, ctx;
  let animId = null;
  let shakeIntensity = 0;
  const flakes = [];

  function initFlakes() {
    flakes.length = 0;
    for (let i = 0; i < 95; i++) {
      flakes.push({
        x: Math.random() * 320,
        y: Math.random() * 320,
        r: 1.2 + Math.random() * 2.5,
        vy: 0.4 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.5,
        alpha: 0.55 + Math.random() * 0.45
      });
    }
  }

  function drawPine(x, y, scale, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(-18, -16);
    ctx.lineTo(18, -16);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-22, 0);
    ctx.lineTo(22, 0);
    ctx.closePath();
    ctx.fill();

    // Snow caps
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(-8, -33);
    ctx.lineTo(8, -33);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCottage(x, y, w, h, wallColor, roofColor) {
    ctx.save();
    ctx.translate(x, y);
    // Wall
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, w, h);

    // Roof
    ctx.fillStyle = roofColor;
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.lineTo(w / 2, -h * 0.65);
    ctx.lineTo(w + 6, 2);
    ctx.closePath();
    ctx.fill();

    // Snow on roof
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5, 1);
    ctx.lineTo(w / 2, -h * 0.65);
    ctx.lineTo(w + 5, 1);
    ctx.stroke();

    // Warm lit windows
    ctx.fillStyle = "#fde047";
    ctx.fillRect(w * 0.16, h * 0.3, w * 0.22, h * 0.26);
    ctx.fillRect(w * 0.62, h * 0.3, w * 0.22, h * 0.26);

    // Door
    ctx.fillStyle = "#78350f";
    ctx.fillRect(w * 0.41, h * 0.55, w * 0.18, h * 0.45);
    ctx.restore();
  }

  function drawSnowman(x, y, scale, scarfColor, hatColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Base + Body + Head
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -24, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Scarf
    ctx.fillStyle = scarfColor;
    ctx.fillRect(-11, -14, 22, 5);
    ctx.fillRect(4, -12, 5, 12);

    // Hat
    ctx.fillStyle = hatColor;
    ctx.fillRect(-13, -36, 26, 4);
    ctx.fillRect(-9, -48, 18, 12);

    // Eyes & Carrot Nose
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(-4.5, -27, 1.8, 0, Math.PI * 2);
    ctx.arc(4.5, -27, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(8, -22);
    ctx.lineTo(0, -20);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function render(now) {
    if (!ctx) return;
    const w = 320;
    const h = 320;
    ctx.clearRect(0, 0, w, h);

    // Sky inside globe
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#1e3a5f");
    sky.addColorStop(0.55, "#38bdf8");
    sky.addColorStop(1, "#bae6fd");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars in upper dome
    const stars = [
      [85, 65], [125, 42], [195, 52], [235, 82], [155, 76], [105, 105]
    ];
    stars.forEach(([sx, sy], i) => {
      const alpha = 0.45 + 0.5 * Math.sin(now * 0.004 + i);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.7, 0, Math.PI * 2);
      ctx.fill();
    });

    // Background pine trees
    drawPine(72, 222, 0.9, "#15803d");
    drawPine(252, 218, 0.95, "#166534");
    drawPine(165, 206, 0.72, "#14532d");

    // Cozy cottages
    drawCottage(86, 174, 58, 46, "#fef3c7", "#991b1b");
    drawCottage(188, 182, 46, 38, "#fed7aa", "#7c2d12");

    // Snowy ground hill
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(0, 222);
    ctx.quadraticCurveTo(160, 198, 320, 224);
    ctx.lineTo(320, 320);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();

    // Two cute snowmen standing together
    drawSnowman(138, 228, 0.95, "#ef4444", "#1e293b");
    drawSnowman(180, 232, 0.86, "#0284c7", "#b91c1c");

    // Swirling snow inside globe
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
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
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
