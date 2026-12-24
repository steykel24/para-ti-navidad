/**
 * Stage 1: Cinematic WebGL Three.js Intro
 * Phase 1 (0.0s - 3.8s): 3D Particle Christmas Tree builds & sparkles on starry night sky.
 * Phase 2 (3.8s - 6.8s): Morphs into a rich, feathery Pine Christmas Tree built from
 *                        layered alpha-masked pine-needle branch sprays, warm glowing lights,
 *                        glossy ornaments, and golden star inside a warmly lit cozy cabin
 *                        (honey-cedar timber, brick fireplace with mantel & flames, snowy window,
 *                        crimson rug & wrapped gifts).
 * Phase 3 (6.8s - 10.6s): Smooth 3D camera orbit inside the cabin.
 * Phase 4 (10.6s - 12.6s): Camera swoops & zooms into the Hero Green & Red Gift Box -> Stage 2!
 */
window.ParticleTreeScene = (function () {
  let renderer, scene, camera;
  let animId = null;
  let startTime = 0;
  let onCompleteCb = null;
  let completed = false;
  let fadeOverlayEl = null;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  /* -----------------------------------------
     Procedural Textures
     ----------------------------------------- */
  function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1, crisp = false) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    if (crisp) {
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
    }
    if (repeatX > 1 || repeatY > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    return tex;
  }

  /**
   * Draws a high-detail feathery evergreen pine branch spray with alpha mask
   * (woody central stem + hundreds of radiating multi-tone pine needles).
   */
  function createPineBranchTexture() {
    return makeCanvasTexture(128, (ctx, s) => {
      ctx.clearRect(0, 0, s, s);

      // Central woody twig spine (bottom -> top)
      ctx.strokeStyle = "#4a2a12";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(s * 0.5, s * 0.96);
      ctx.lineTo(s * 0.5, s * 0.12);
      ctx.stroke();

      // Side branchlets + dense radiating pine needles
      const needleShades = ["#0c3b1d", "#124d27", "#186232", "#1f783e", "#28914d"];
      const pairs = 26;
      for (let i = 0; i < pairs; i++) {
        const frac = i / (pairs - 1); // 0 = base, 1 = tip
        const sy = s * (0.92 - frac * 0.78);
        const span = s * (0.44 * (1 - frac * 0.62) + 0.08);

        for (let side of [-1, 1]) {
          // 5 needles fanning at each node for lush fullness
          for (let k = 0; k < 5; k++) {
            const angSpread = (k - 2) * 0.14;
            const len = span * (0.72 + ((i * 7 + k * 3) % 5) * 0.07);
            const ex = s * 0.5 + side * len * Math.cos(0.25 + angSpread);
            const ey = sy - len * Math.sin(0.55 + angSpread);

            ctx.strokeStyle = needleShades[(i + k + (side > 0 ? 1 : 0)) % needleShades.length];
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(s * 0.5, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            // Subtle bright needle tip highlight
            if ((i + k) % 4 === 0) {
              ctx.strokeStyle = "#4ade80";
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(s * 0.5 + (ex - s * 0.5) * 0.75, sy + (ey - sy) * 0.75);
              ctx.lineTo(ex, ey);
              ctx.stroke();
            }
          }
        }
      }

      // Tip tuft
      for (let k = -2; k <= 2; k++) {
        ctx.strokeStyle = needleShades[(k + 4) % needleShades.length];
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(s * 0.5, s * 0.16);
        ctx.lineTo(s * 0.5 + k * 5, s * 0.03 + Math.abs(k) * 3);
        ctx.stroke();
      }
    });
  }

  function createWarmTimberTexture(rx = 1, ry = 1) {
    return makeCanvasTexture(64, (ctx, s) => {
      ctx.fillStyle = "#6e3f1d";
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) {
        const g = ctx.createLinearGradient(0, y, 0, y + 16);
        g.addColorStop(0, "#4a2710");
        g.addColorStop(0.25, "#875029");
        g.addColorStop(0.75, "#72411f");
        g.addColorStop(1, "#3b1e0b");
        ctx.fillStyle = g;
        ctx.fillRect(0, y, s, 16);
      }
      ctx.fillStyle = "rgba(170, 110, 60, 0.22)";
      for (let i = 0; i < 22; i++) {
        const gx = (i * 19) % s;
        const gy = ((i * 11) % 4) * 16 + 4 + (i % 7);
        ctx.fillRect(gx, gy, 10 + (i % 8), 1.5);
      }
    }, rx, ry);
  }

  function createFloorPlankTexture(rx = 8, ry = 8) {
    return makeCanvasTexture(64, (ctx, s) => {
      ctx.fillStyle = "#5c3317";
      ctx.fillRect(0, 0, s, s);
      const shades = ["#623719", "#70401e", "#522c12", "#683b1b"];
      for (let row = 0; row < 4; row++) {
        const y = row * 16;
        ctx.fillStyle = shades[row];
        ctx.fillRect(0, y, s, 15);
        ctx.fillStyle = "#361b09";
        ctx.fillRect(0, y + 15, s, 1);
        const seam = ((row * 23 + 17) % 48) + 8;
        ctx.fillRect(seam, y, 1, 15);
      }
    }, rx, ry);
  }

  function createBrickTexture(rx = 2, ry = 3) {
    return makeCanvasTexture(64, (ctx, s) => {
      ctx.fillStyle = "#4b4542";
      ctx.fillRect(0, 0, s, s);
      const bricks = ["#69493a", "#5c4034", "#755343", "#543b30"];
      for (let row = 0; row < 4; row++) {
        const y = row * 16;
        const offset = (row % 2) * 16;
        for (let col = -1; col < 3; col++) {
          ctx.fillStyle = bricks[(row + col + 4) % bricks.length];
          ctx.fillRect(col * 32 + offset + 1, y + 1, 30, 14);
        }
      }
    }, rx, ry);
  }

  function createVelvetRugTexture() {
    return makeCanvasTexture(64, (ctx, s) => {
      ctx.fillStyle = "#881322";
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(185, 28, 48, 0.3)" : "rgba(95, 12, 22, 0.3)";
        ctx.fillRect((i * 17) % s, (i * 29) % s, 2, 2);
      }
      ctx.strokeStyle = "#ca8a04";
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, s - 6, s - 6);
    });
  }

  function createGiftTexture(bodyHex, darkHex, ribbonHex, hiRibbonHex) {
    return makeCanvasTexture(32, (ctx) => {
      ctx.fillStyle = bodyHex;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = darkHex;
      ctx.fillRect(0, 0, 32, 2);
      ctx.fillRect(0, 30, 32, 2);
      ctx.fillRect(0, 0, 2, 32);
      ctx.fillRect(30, 0, 2, 32);
      ctx.fillStyle = ribbonHex;
      ctx.fillRect(13, 0, 6, 32);
      ctx.fillRect(0, 13, 32, 6);
      ctx.fillStyle = hiRibbonHex;
      ctx.fillRect(15, 0, 2, 32);
      ctx.fillRect(0, 15, 32, 2);
    }, 1, 1, true);
  }

  function createGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 0.5, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.24, "rgba(255,240,190,0.88)");
    g.addColorStop(0.55, "rgba(255,195,100,0.28)");
    g.addColorStop(1, "rgba(255,175,65,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  /* -----------------------------------------
     Build Scene
     ----------------------------------------- */
  function start(canvasEl, onComplete) {
    if (!window.THREE) {
      if (typeof onComplete === "function") onComplete();
      return;
    }

    onCompleteCb = onComplete || null;
    completed = false;
    startTime = 0;

    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x160c06, 0.022);

    camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 3.05, 9.1);
    camera.lookAt(0, 2.55, 0);

    if (!fadeOverlayEl) {
      fadeOverlayEl = document.createElement("div");
      fadeOverlayEl.style.cssText =
        "position:fixed;inset:0;background:#157340;opacity:0;pointer-events:none;z-index:3;";
      canvasEl.parentElement.appendChild(fadeOverlayEl);
    }
    fadeOverlayEl.style.opacity = "0";

    const glowTex = createGlowTexture();

    /* ---- 1. AMBIENT STARRY SNOW ---- */
    const snowCount = 260;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 18;
      snowPos[i * 3 + 1] = Math.random() * 10;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.085,
      transparent: true,
      opacity: 0.78
    });
    scene.add(new THREE.Points(snowGeo, snowMat));

    /* ---- 2. PHASE 1: 3D PARTICLE CHRISTMAS TREE ---- */
    const particleGroup = new THREE.Group();
    scene.add(particleGroup);

    const pCount = 7200;
    const pPositions = new Float32Array(pCount * 3);
    const pColors = new Float32Array(pCount * 3);
    const pAppear = new Float32Array(pCount);

    const cCyan1 = new THREE.Color("#e0f2fe");
    const cCyan2 = new THREE.Color("#38bdf8");
    const cGreens = [
      new THREE.Color("#14532d"),
      new THREE.Color("#15803d"),
      new THREE.Color("#16a34a"),
      new THREE.Color("#4ade80")
    ];
    const cGold = new THREE.Color("#facc15");
    const cRed = new THREE.Color("#ef4444");
    const cLightCols = [
      new THREE.Color("#ffffff"),
      new THREE.Color("#38bdf8"),
      new THREE.Color("#fde047"),
      new THREE.Color("#fb7185"),
      new THREE.Color("#4ade80")
    ];

    let idx = 0;
    for (let i = 0; i < 1500; i++, idx++) {
      const rNorm = Math.random() < 0.65 ? Math.floor(Math.random() * 14) / 14 : Math.sqrt(Math.random());
      const r = Math.max(0.08, rNorm) * 2.9;
      const th = Math.random() * Math.PI * 2;
      pPositions[idx * 3] = Math.cos(th) * r;
      pPositions[idx * 3 + 1] = 0.06 + (Math.random() - 0.5) * 0.06;
      pPositions[idx * 3 + 2] = Math.sin(th) * r;
      const col = Math.random() > 0.5 ? cCyan1 : cCyan2;
      pColors[idx * 3] = col.r;
      pColors[idx * 3 + 1] = col.g;
      pColors[idx * 3 + 2] = col.b;
      pAppear[idx] = (r / 2.9) * 0.55;
    }
    for (let i = 0; i < 4500; i++, idx++) {
      const hFrac = Math.pow(Math.random(), 0.85);
      const y = 0.4 + hFrac * 5.0;
      const maxR = Math.pow(1 - hFrac, 0.92) * 2.35 * (1 + 0.1 * Math.sin(hFrac * Math.PI * 13));
      const th = Math.random() * Math.PI * 2;
      const r = maxR * (0.55 + 0.45 * Math.random());
      pPositions[idx * 3] = Math.cos(th) * r;
      pPositions[idx * 3 + 1] = y;
      pPositions[idx * 3 + 2] = Math.sin(th) * r;
      const col = cGreens[Math.floor(Math.random() * cGreens.length)];
      pColors[idx * 3] = col.r;
      pColors[idx * 3 + 1] = col.g;
      pColors[idx * 3 + 2] = col.b;
      pAppear[idx] = 0.35 + hFrac * 1.3;
    }
    for (let i = 0; i < 350; i++, idx++) {
      const seg = Math.floor(Math.random() * 10);
      const a1 = (seg * Math.PI) / 5 - Math.PI / 2;
      const a2 = ((seg + 1) * Math.PI) / 5 - Math.PI / 2;
      const r1 = seg % 2 === 0 ? 0.48 : 0.2;
      const r2 = (seg + 1) % 2 === 0 ? 0.48 : 0.2;
      const t = Math.random();
      const f = Math.sqrt(Math.random());
      pPositions[idx * 3] = (Math.cos(a1) * r1 * (1 - t) + Math.cos(a2) * r2 * t) * f;
      pPositions[idx * 3 + 1] = 5.72 + (Math.sin(a1) * r1 * (1 - t) + Math.sin(a2) * r2 * t) * f;
      pPositions[idx * 3 + 2] = (Math.random() - 0.5) * 0.14;
      pColors[idx * 3] = cGold.r;
      pColors[idx * 3 + 1] = cGold.g;
      pColors[idx * 3 + 2] = cGold.b;
      pAppear[idx] = 1.3 + Math.random() * 0.5;
    }
    for (let i = 0; i < 850; i++, idx++) {
      const t = i / 850;
      const y = 0.5 + t * 4.75;
      const r = (1 - t) * 2.38 + 0.08;
      const th = t * Math.PI * 2 * 5.2;
      const isLight = i % 11 === 0;
      pPositions[idx * 3] = Math.cos(th) * r + (Math.random() - 0.5) * 0.06;
      pPositions[idx * 3 + 1] = y + (Math.random() - 0.5) * 0.06;
      pPositions[idx * 3 + 2] = Math.sin(th) * r + (Math.random() - 0.5) * 0.06;
      const col = isLight ? cLightCols[(i / 11) % cLightCols.length] : cRed;
      pColors[idx * 3] = col.r;
      pColors[idx * 3 + 1] = col.g;
      pColors[idx * 3 + 2] = col.b;
      pAppear[idx] = 1.7 + t * 1.0;
    }

    const particleGeo = new THREE.BufferGeometry();
    const activePos = new Float32Array(pCount * 3);
    particleGeo.setAttribute("position", new THREE.BufferAttribute(activePos, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 0.075,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    particleGroup.add(new THREE.Points(particleGeo, particleMat));

    /* ---- 3. PHASE 2+: WARM, COZY, BALANCED WOODEN CABIN ---- */
    const cabinGroup = new THREE.Group();
    cabinGroup.visible = false;
    scene.add(cabinGroup);

    // Balanced warm lighting — inviting & cozy without being pitch dark!
    const ambientLight = new THREE.AmbientLight(0xffe6c7, 0.0);
    scene.add(ambientLight);

    const warmFrontLight = new THREE.PointLight(0xffbe76, 0.0, 22, 1.35);
    warmFrontLight.position.set(2.8, 4.2, 4.2);
    scene.add(warmFrontLight);

    const warmLeftLight = new THREE.PointLight(0xffb15c, 0.0, 20, 1.4);
    warmLeftLight.position.set(-3.2, 3.6, 2.8);
    scene.add(warmLeftLight);

    const treeTopLight = new THREE.PointLight(0xfde047, 0.0, 14, 1.4);
    treeTopLight.position.set(0, 6.0, 0.6);
    scene.add(treeTopLight);

    const hearthLight = new THREE.PointLight(0xff793f, 0.0, 16, 1.5);
    hearthLight.position.set(-6.0, 1.5, -1.8);
    scene.add(hearthLight);

    const windowLight = new THREE.PointLight(0xbae6fd, 0.0, 16, 1.4);
    windowLight.position.set(0, 4.4, -6.5);
    scene.add(windowLight);

    const fadeMaterials = [];
    function regMat(mat, targetOpacity = 1) {
      mat.transparent = true;
      mat.opacity = 0;
      mat.userData.targetOpacity = targetOpacity;
      fadeMaterials.push(mat);
      return mat;
    }

    const floorMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createFloorPlankTexture(8, 8),
        roughness: 0.85,
        metalness: 0.04
      })
    );
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    cabinGroup.add(floorMesh);

    const carpetMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createVelvetRugTexture(),
        roughness: 0.94
      })
    );
    const carpetMesh = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.05, 6.6), carpetMat);
    carpetMesh.position.set(0, 0.025, 0);
    cabinGroup.add(carpetMesh);

    const wallMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createWarmTimberTexture(5, 3),
        roughness: 0.88
      })
    );
    [
      { pos: [0, 5.0, -8.5], rot: [0, 0, 0] },
      { pos: [0, 5.0, 8.5], rot: [0, Math.PI, 0] },
      { pos: [-8.5, 5.0, 0], rot: [0, Math.PI / 2, 0] },
      { pos: [8.5, 5.0, 0], rot: [0, -Math.PI / 2, 0] }
    ].forEach((ws) => {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 10.2), wallMat);
      w.position.set(...ws.pos);
      w.rotation.set(...ws.rot);
      cabinGroup.add(w);
    });

    const beamMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x3d200e,
        roughness: 0.92
      })
    );
    [[-8.2, -8.2], [8.2, -8.2], [-8.2, 8.2], [8.2, 8.2]].forEach(([bx, bz]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 10.2, 0.65), beamMat);
      pillar.position.set(bx, 5.1, bz);
      cabinGroup.add(pillar);
    });

    const roofMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createWarmTimberTexture(5, 3),
        roughness: 0.92,
        side: THREE.DoubleSide
      })
    );
    const roofLeft = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 18), roofMat);
    roofLeft.position.set(-4.3, 10.4, 0);
    roofLeft.rotation.set(Math.PI / 2, -0.52, 0);
    cabinGroup.add(roofLeft);

    const roofRight = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 18), roofMat);
    roofRight.position.set(4.3, 10.4, 0);
    roofRight.rotation.set(Math.PI / 2, 0.52, 0);
    cabinGroup.add(roofRight);

    const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 17.6), beamMat);
    ridgeBeam.position.set(0, 12.9, 0);
    cabinGroup.add(ridgeBeam);

    for (let rz = -6; rz <= 6; rz += 4) {
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(17, 0.34, 0.34), beamMat);
      crossBeam.position.set(0, 8.5, rz);
      cabinGroup.add(crossBeam);
    }

    // Snowy Multi-Pane Cabin Window
    const windowGlowMat = regMat(new THREE.MeshBasicMaterial({ color: 0xdcf0ff }), 0.92);
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 5.2), windowGlowMat);
    winPane.position.set(0, 4.2, -8.42);
    cabinGroup.add(winPane);

    const winFrameMat = regMat(new THREE.MeshStandardMaterial({ color: 0x2b160a, roughness: 0.9 }));
    [
      { s: [4.3, 0.24, 0.22], p: [0, 6.8, -8.35] },
      { s: [4.3, 0.24, 0.22], p: [0, 1.6, -8.35] },
      { s: [0.24, 5.4, 0.22], p: [-2.05, 4.2, -8.35] },
      { s: [0.24, 5.4, 0.22], p: [2.05, 4.2, -8.35] },
      { s: [0.14, 5.2, 0.16], p: [-0.68, 4.2, -8.35] },
      { s: [0.14, 5.2, 0.16], p: [0.68, 4.2, -8.35] },
      { s: [4.0, 0.14, 0.16], p: [0, 5.5, -8.35] },
      { s: [4.0, 0.14, 0.16], p: [0, 4.2, -8.35] },
      { s: [4.0, 0.14, 0.16], p: [0, 2.9, -8.35] }
    ].forEach((m) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(...m.s), winFrameMat);
      bar.position.set(...m.p);
      cabinGroup.add(bar);
    });

    // Brick Fireplace with Wooden Mantel & Firewood Flames
    const brickMat = regMat(new THREE.MeshStandardMaterial({ map: createBrickTexture(2, 3), roughness: 0.92 }));
    const fpBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.7, 3.2), brickMat);
    fpBase.position.set(-7.95, 1.35, -1.8);
    cabinGroup.add(fpBase);

    const fpMantel = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 3.55), beamMat);
    fpMantel.position.set(-7.88, 2.78, -1.8);
    cabinGroup.add(fpMantel);

    const fpChimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 7.4, 1.7), brickMat);
    fpChimney.position.set(-8.05, 6.4, -1.8);
    cabinGroup.add(fpChimney);

    const fpBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 1.3, 1.75),
      regMat(new THREE.MeshBasicMaterial({ color: 0x1c0a04 }))
    );
    fpBack.position.set(-7.42, 0.72, -1.8);
    cabinGroup.add(fpBack);

    const fpFire = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 0.95, 6),
      regMat(new THREE.MeshBasicMaterial({ color: 0xff7b29 }), 0.95)
    );
    fpFire.position.set(-7.28, 0.65, -1.8);
    cabinGroup.add(fpFire);

    const fpInnerFire = new THREE.Mesh(
      new THREE.ConeGeometry(0.25, 0.65, 6),
      regMat(new THREE.MeshBasicMaterial({ color: 0xfde047 }), 0.95)
    );
    fpInnerFire.position.set(-7.24, 0.55, -1.8);
    cabinGroup.add(fpInnerFire);

    const fpGlow = new THREE.Sprite(
      regMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xff8833,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }),
        0.78
      )
    );
    fpGlow.position.set(-7.05, 0.9, -1.8);
    fpGlow.scale.set(3.4, 2.6, 1);
    cabinGroup.add(fpGlow);

    // Warm String Fairy Lights along Walls
    for (let i = -3; i <= 3; i++) {
      [-8.2, 8.2].forEach((wz) => {
        const sp = new THREE.Sprite(
          regMat(
            new THREE.SpriteMaterial({
              map: glowTex,
              color: 0xffd27d,
              blending: THREE.AdditiveBlending,
              depthWrite: false
            }),
            0.82
          )
        );
        sp.position.set(i * 2.1, 7.6 - Math.abs(i % 2) * 0.35, wz);
        sp.scale.set(0.8, 0.8, 1);
        cabinGroup.add(sp);
      });
    }

    /* ---- 4. FEATHERY PINE-NEEDLE CHRISTMAS TREE ---- */
    const mcTreeGroup = new THREE.Group();
    cabinGroup.add(mcTreeGroup);

    // Trunk
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.36, 1.35, 10),
      regMat(new THREE.MeshStandardMaterial({ color: 0x4a2810, roughness: 0.94 }))
    );
    trunk.position.set(0, 0.68, 0);
    mcTreeGroup.add(trunk);

    // Subtle dark evergreen inner shadow cone (deep inside, hidden behind pine needles)
    const innerCore = new THREE.Mesh(
      new THREE.ConeGeometry(1.62, 4.65, 20),
      regMat(new THREE.MeshStandardMaterial({ color: 0x072613, roughness: 0.98 }))
    );
    innerCore.position.set(0, 2.88, 0);
    mcTreeGroup.add(innerCore);

    // ~520 Alpha-Masked Feathery Pine-Needle Branch Sprays (REAL pine needles, NO pebble blobs!)
    const branchTex = createPineBranchTexture();
    const branchMat = regMat(
      new THREE.MeshStandardMaterial({
        map: branchTex,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.85,
        metalness: 0.04
      })
    );
    const branchGeo = new THREE.PlaneGeometry(1.0, 1.15);
    branchGeo.translate(0, 0.45, 0); // Pivot at base of twig stem!

    const branchTransforms = [];
    const branchTints = [];
    const tierCount = 19;
    for (let t = 0; t < tierCount; t++) {
      const f = t / (tierCount - 1); // 0 bottom -> 1 top
      const y = 0.68 + f * 4.62;
      const tierRadius = Math.pow(1 - f, 0.88) * 1.48 + 0.08;
      const count = Math.max(6, Math.round(7 + (1 - f) * 28));

      for (let b = 0; b < count; b++) {
        const th = (b / count) * Math.PI * 2 + t * 0.52;
        const r = tierRadius * (0.68 + ((b * 5 + t * 3) % 4) * 0.1);
        const bx = Math.cos(th) * r;
        const bz = Math.sin(th) * r;
        const lenScale = (1.15 - f * 0.68) * (0.88 + ((b + t) % 3) * 0.12);

        // Two crossed planes per branch for 3D fullness from every camera angle!
        branchTransforms.push({ x: bx, y, z: bz, ry: -th + Math.PI / 2, tilt: 1.05 + (1 - f) * 0.16, roll: 0, s: lenScale });
        branchTransforms.push({ x: bx, y, z: bz, ry: -th + Math.PI / 2, tilt: 1.05 + (1 - f) * 0.16, roll: 0.72, s: lenScale });

        const bright = 0.82 + f * 0.28 + ((b % 3) * 0.08);
        const tint = new THREE.Color(bright, bright * 1.05, bright);
        branchTints.push(tint, tint);
      }
    }

    const branchInst = new THREE.InstancedMesh(branchGeo, branchMat, branchTransforms.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < branchTransforms.length; i++) {
      const bt = branchTransforms[i];
      dummy.position.set(bt.x, bt.y, bt.z);
      dummy.rotation.set(0, bt.ry, 0);
      dummy.rotateX(bt.tilt);
      if (bt.roll) dummy.rotateY(bt.roll);
      dummy.scale.set(bt.s, bt.s, bt.s);
      dummy.updateMatrix();
      branchInst.setMatrixAt(i, dummy.matrix);
      branchInst.setColorAt(i, branchTints[i]);
    }
    branchInst.instanceMatrix.needsUpdate = true;
    if (branchInst.instanceColor) branchInst.instanceColor.needsUpdate = true;
    mcTreeGroup.add(branchInst);

    // Delicate Golden Fairy-Light Garland Spiraling Around the Pine Tree
    const garlandPts = [];
    for (let i = 0; i <= 150; i++) {
      const t = i / 150;
      const y = 0.78 + t * 4.5;
      const r = Math.pow(1 - t, 0.88) * 2.18 + 0.18;
      const th = t * Math.PI * 2 * 4.8;
      garlandPts.push(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r));
    }
    const garlandCurve = new THREE.CatmullRomCurve3(garlandPts);
    const garlandMesh = new THREE.Mesh(
      new THREE.TubeGeometry(garlandCurve, 140, 0.02, 6, false),
      regMat(
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 0.5,
          roughness: 0.35,
          metalness: 0.75
        })
      )
    );
    mcTreeGroup.add(garlandMesh);

    // Glowing Golden Star Topper
    const starShape = new THREE.Shape();
    for (let s = 0; s < 10; s++) {
      const ang = (s * Math.PI) / 5 - Math.PI / 2;
      const r = s % 2 === 0 ? 0.42 : 0.17;
      const sx = Math.cos(ang) * r;
      const sy = -Math.sin(ang) * r;
      if (s === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2
    });
    starGeo.center();
    const starMesh = new THREE.Mesh(
      starGeo,
      regMat(
        new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: 0xfacc15,
          emissiveIntensity: 0.9,
          roughness: 0.25,
          metalness: 0.6
        })
      )
    );
    starMesh.position.set(0, 5.72, 0);
    mcTreeGroup.add(starMesh);

    const starGlow = new THREE.Sprite(
      regMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xfde047,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }),
        0.92
      )
    );
    starGlow.position.set(0, 5.72, 0);
    starGlow.scale.set(2.5, 2.5, 1);
    mcTreeGroup.add(starGlow);

    // Glossy Metallic Ornaments
    const baubleColors = [0xdc2626, 0xfacc15, 0xfef3c7, 0xe11d48, 0x38bdf8];
    const baubleGeo = new THREE.SphereGeometry(0.125, 16, 16);
    for (let i = 0; i < 40; i++) {
      const t = (i + 0.4) / 40;
      const y = 0.8 + t * 4.25;
      const r = Math.pow(1 - t, 0.88) * 2.16 + 0.14;
      const th = i * 2.39996 + 0.25;
      const col = baubleColors[i % baubleColors.length];
      const b = new THREE.Mesh(
        baubleGeo,
        regMat(
          new THREE.MeshStandardMaterial({
            color: col,
            roughness: 0.16,
            metalness: 0.72,
            emissive: col,
            emissiveIntensity: 0.2
          })
        )
      );
      b.position.set(Math.cos(th) * r, y, Math.sin(th) * r);
      mcTreeGroup.add(b);
    }

    // 84 Warm Twinkling Fairy Light Bulbs Along the Garland
    const ornSprites = [];
    const ledGeo = new THREE.SphereGeometry(0.038, 8, 8);
    const ledColors = [0xffe49c, 0xffc864, 0xfff7ed, 0xfb7185, 0x93c5fd];
    for (let i = 0; i < 84; i++) {
      const pt = garlandCurve.getPoint(i / 84);
      const col = ledColors[i % ledColors.length];
      const bulb = new THREE.Mesh(ledGeo, regMat(new THREE.MeshBasicMaterial({ color: col })));
      bulb.position.copy(pt);
      mcTreeGroup.add(bulb);

      const sp = new THREE.Sprite(
        regMat(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: col,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          }),
          0.78
        )
      );
      sp.position.copy(pt);
      sp.scale.set(0.48, 0.48, 1);
      mcTreeGroup.add(sp);
      ornSprites.push({ sp, phase: i * 0.65 });
    }

    // Gifts Piled Around the Crimson Rug (including Hero Emerald Green & Red Gift Box!)
    const HERO_POS = new THREE.Vector3(1.55, 0.42, 2.35);
    function addGiftBox(x, z, size, bodyHex, darkHex, ribbonHex, hiRibbonHex) {
      const gMat = regMat(
        new THREE.MeshStandardMaterial({
          map: createGiftTexture(bodyHex, darkHex, ribbonHex, hiRibbonHex),
          roughness: 0.65
        })
      );
      const box = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.86, size), gMat);
      box.position.set(x, (size * 0.86) / 2 + 0.05, z);
      box.rotation.y = Math.atan2(x, z) * 0.2;
      mcTreeGroup.add(box);

      const bowMat = regMat(new THREE.MeshStandardMaterial({ color: ribbonHex, roughness: 0.45 }));
      const bowL = new THREE.Mesh(new THREE.BoxGeometry(size * 0.34, size * 0.18, size * 0.22), bowMat);
      bowL.position.set(x - size * 0.16, size * 0.86 + 0.08, z);
      bowL.rotation.z = 0.25;
      bowL.rotation.y = box.rotation.y;
      mcTreeGroup.add(bowL);

      const bowR = new THREE.Mesh(new THREE.BoxGeometry(size * 0.34, size * 0.18, size * 0.22), bowMat);
      bowR.position.set(x + size * 0.16, size * 0.86 + 0.08, z);
      bowR.rotation.z = -0.25;
      bowR.rotation.y = box.rotation.y;
      mcTreeGroup.add(bowR);
      return box;
    }

    addGiftBox(-2.1, 1.4, 0.78, "#dc2626", "#991b1b", "#facc15", "#fef08a");
    addGiftBox(-1.1, 2.3, 0.82, "#2563eb", "#1e3a8a", "#ffffff", "#e0f2fe");
    addGiftBox(0.2, 2.55, 0.72, "#d97706", "#92400e", "#ef4444", "#fca5a5");
    addGiftBox(-2.4, -0.9, 0.76, "#16a34a", "#14532d", "#facc15", "#fef08a");
    addGiftBox(2.45, 0.3, 0.76, "#dc2626", "#991b1b", "#22c55e", "#bbf7d0");
    addGiftBox(1.8, -1.9, 0.74, "#0284c7", "#0c4a6e", "#fde047", "#ffffff");
    // HERO EMERALD GREEN & RED GIFT BOX
    addGiftBox(HERO_POS.x, HERO_POS.z, 0.96, "#15803d", "#052e16", "#dc2626", "#f87171");

    const HERO_ANGLE = Math.atan2(HERO_POS.x, HERO_POS.z);

    /* ---- Resize Handler ---- */
    function onResize() {
      if (!renderer || !camera) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    }
    window.addEventListener("resize", onResize);

    /* ---- Render Loop (12.6s Timeline) ---- */
    const MORPH_START = 3800;
    const MORPH_END = 6800;
    const ORBIT_START = 6800;
    const ORBIT_END = 10600;
    const ZOOM_END = 12600;

    const bgDark = new THREE.Color(0x000000);
    const bgCabin = new THREE.Color(0x1b0e07);
    const tmpColor = new THREE.Color();

    function render(now) {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const elapsedSec = elapsed / 1000;

      const morphT = Math.min(1, Math.max(0, (elapsed - MORPH_START) / (MORPH_END - MORPH_START)));
      const orbitT = Math.min(1, Math.max(0, (elapsed - ORBIT_START) / (ORBIT_END - ORBIT_START)));
      const zoomT = Math.min(1, Math.max(0, (elapsed - ORBIT_END) / (ZOOM_END - ORBIT_END)));

      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3 + 1] -= 0.018;
        if (sArr[i * 3 + 1] < 0) sArr[i * 3 + 1] = 10;
      }
      snowGeo.attributes.position.needsUpdate = true;

      const pFadeOut = morphT > 0 ? Math.max(0, 1 - easeInOutCubic(Math.min(1, morphT * 1.15))) : 1;
      particleGroup.visible = pFadeOut > 0.01;
      if (particleGroup.visible) {
        const posArr = particleGeo.attributes.position.array;
        for (let i = 0; i < pCount; i++) {
          const appear = Math.min(1, Math.max(0, (elapsedSec - pAppear[i]) / 0.45));
          const k = easeOutCubic(appear);
          posArr[i * 3] = pPositions[i * 3] * k;
          posArr[i * 3 + 1] = pPositions[i * 3 + 1] * k;
          posArr[i * 3 + 2] = pPositions[i * 3 + 2] * k;
        }
        particleGeo.attributes.position.needsUpdate = true;
        particleMat.opacity = pFadeOut;
        particleGroup.rotation.y = elapsedSec * 0.45;
      }

      if (morphT > 0) {
        cabinGroup.visible = true;
        const mEase = easeInOutCubic(morphT);
        for (let i = 0; i < fadeMaterials.length; i++) {
          const m = fadeMaterials[i];
          m.opacity = mEase * m.userData.targetOpacity;
        }
        const flicker = 0.88 + 0.12 * Math.sin(now * 0.011) + 0.06 * Math.sin(now * 0.023);
        ambientLight.intensity = 0.46 * mEase;
        warmFrontLight.intensity = 1.95 * mEase;
        warmLeftLight.intensity = 1.55 * mEase;
        treeTopLight.intensity = 1.25 * mEase;
        hearthLight.intensity = 2.1 * mEase * flicker;
        windowLight.intensity = 1.0 * mEase;

        tmpColor.copy(bgDark).lerp(bgCabin, mEase);
        scene.background = tmpColor;
        snowMat.opacity = 0.78 * (1 - mEase * 0.82);
      }

      starMesh.rotation.y = elapsedSec * 0.65;
      for (let i = 0; i < ornSprites.length; i++) {
        const o = ornSprites[i];
        const s = 0.42 + 0.14 * Math.sin(now * 0.005 + o.phase);
        o.sp.scale.set(s, s, 1);
      }
      const sg = 2.3 + 0.3 * Math.sin(now * 0.004);
      starGlow.scale.set(sg, sg, 1);

      let camAngle = elapsedSec * 0.35;
      let camRadius = 9.1;
      let camY = 3.05;
      let lookX = 0;
      let lookY = 2.55;
      let lookZ = 0;

      if (orbitT > 0) {
        const oEase = easeInOutCubic(orbitT);
        const startAngle = (ORBIT_START / 1000) * 0.35;
        const endAngle = Math.PI * 2 + HERO_ANGLE;
        camAngle = startAngle + (endAngle - startAngle) * oEase;
        camRadius = 9.1 - oEase * 2.9;
        camY = 3.05 - oEase * 1.2;
        lookX = HERO_POS.x * oEase * 0.45;
        lookY = 2.55 - oEase * 1.55;
        lookZ = HERO_POS.z * oEase * 0.45;
      }

      if (zoomT > 0) {
        const zEase = easeInOutCubic(zoomT);
        camAngle = Math.PI * 2 + HERO_ANGLE + zEase * 0.05;
        camRadius = 6.2 - zEase * 5.15;
        camY = 1.85 - zEase * 0.92;
        lookX = HERO_POS.x * (0.45 + 0.55 * zEase);
        lookY = 1.0 - zEase * 0.45;
        lookZ = HERO_POS.z * (0.45 + 0.55 * zEase);
      }

      camera.position.set(
        lookX + Math.sin(camAngle) * camRadius,
        camY,
        lookZ + Math.cos(camAngle) * camRadius
      );
      camera.lookAt(lookX, lookY, lookZ);

      if (zoomT > 0.68 && fadeOverlayEl) {
        const vT = (zoomT - 0.68) / 0.32;
        fadeOverlayEl.style.opacity = String(easeInOutCubic(vT));
      }

      renderer.render(scene, camera);

      if (elapsed >= ZOOM_END && !completed) {
        completed = true;
        if (typeof onCompleteCb === "function") {
          onCompleteCb();
          return;
        }
      }

      animId = requestAnimationFrame(render);
    }

    animId = requestAnimationFrame(render);
  }

  function stop() {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
    if (fadeOverlayEl) fadeOverlayEl.style.opacity = "0";
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
  }

  return { start, stop };
})();
