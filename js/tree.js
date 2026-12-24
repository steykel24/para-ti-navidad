/**
 * Stage 1: Cinematic WebGL Three.js Intro
 * Phase 1 (0.0s - 3.8s): 3D Particle Christmas Tree builds & sparkles on starry night sky.
 * Phase 2 (3.8s - 6.8s): Morphs into a rich, sculpted evergreen Pine Christmas Tree
 *                        (layered dark-pine bough clusters, golden light garland, shiny metallic
 *                        baubles, glowing golden star) inside a moody, dimly lit cozy timber cabin
 *                        (dark walnut logs, warm rafters with fairy lights, crackling fireplace,
 *                        snowy window, deep burgundy rug & wrapped gifts).
 * Phase 3 (6.8s - 10.6s): Smooth 3D camera orbit inside the moody cabin.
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

  function createDarkTimberTexture(rx = 1, ry = 1) {
    return makeCanvasTexture(64, (ctx, s) => {
      ctx.fillStyle = "#2b1609";
      ctx.fillRect(0, 0, s, s);
      // Horizontal dark log planks with subtle vertical shading
      for (let y = 0; y < s; y += 16) {
        const g = ctx.createLinearGradient(0, y, 0, y + 16);
        g.addColorStop(0, "#1a0c04");
        g.addColorStop(0.25, "#3d210f");
        g.addColorStop(0.75, "#2f180a");
        g.addColorStop(1, "#140903");
        ctx.fillStyle = g;
        ctx.fillRect(0, y, s, 16);
      }
      // Subtle grain streaks
      ctx.fillStyle = "rgba(95, 55, 25, 0.25)";
      for (let i = 0; i < 24; i++) {
        const gx = (i * 19) % s;
        const gy = ((i * 11) % 4) * 16 + 4 + (i % 7);
        ctx.fillRect(gx, gy, 10 + (i % 8), 1.5);
      }
    }, rx, ry);
  }

  function createFloorPlankTexture(rx = 8, ry = 8) {
    return makeCanvasTexture(64, (ctx, s) => {
      ctx.fillStyle = "#2a160a";
      ctx.fillRect(0, 0, s, s);
      const shades = ["#2d180b", "#361d0e", "#241207", "#311a0c"];
      for (let row = 0; row < 4; row++) {
        const y = row * 16;
        ctx.fillStyle = shades[row];
        ctx.fillRect(0, y, s, 15);
        ctx.fillStyle = "#160a03";
        ctx.fillRect(0, y + 15, s, 1);
        const seam = ((row * 23 + 17) % 48) + 8;
        ctx.fillRect(seam, y, 1, 15);
      }
    }, rx, ry);
  }

  function createVelvetRugTexture() {
    return makeCanvasTexture(64, (ctx, s) => {
      ctx.fillStyle = "#4c0d14";
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(120, 20, 32, 0.28)" : "rgba(40, 5, 10, 0.28)";
        ctx.fillRect((i * 17) % s, (i * 29) % s, 2, 2);
      }
      // Subtle muted antique gold inner frame
      ctx.strokeStyle = "#854d0e";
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
    g.addColorStop(0.22, "rgba(255,238,185,0.88)");
    g.addColorStop(0.55, "rgba(255,190,95,0.26)");
    g.addColorStop(1, "rgba(255,170,60,0)");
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
    renderer.toneMappingExposure = 1.02;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x070403, 0.055);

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

    /* ---- 3. PHASE 2+: MOODY DARK TIMBER CABIN ---- */
    const cabinGroup = new THREE.Group();
    cabinGroup.visible = false;
    scene.add(cabinGroup);

    // Low moody ambient so corners & deep branches hold rich dark shadows!
    const ambientLight = new THREE.AmbientLight(0xffe0bd, 0.0);
    scene.add(ambientLight);

    // Warm intimate tree glow illuminating nearby rug, gifts & lower pine
    const warmTreeGlow = new THREE.PointLight(0xffa447, 0.0, 15, 1.7);
    warmTreeGlow.position.set(0.6, 2.8, 2.6);
    scene.add(warmTreeGlow);

    const treeTopLight = new THREE.PointLight(0xfde047, 0.0, 10, 1.7);
    treeTopLight.position.set(0, 5.9, 0.6);
    scene.add(treeTopLight);

    // Warm crackling hearth light from left fireplace
    const hearthLight = new THREE.PointLight(0xff6b2b, 0.0, 13, 1.8);
    hearthLight.position.set(-6.2, 1.3, -1.8);
    scene.add(hearthLight);

    // Cool moonlight tint coming from back snowy window
    const windowLight = new THREE.PointLight(0x93c5fd, 0.0, 11, 1.7);
    windowLight.position.set(0, 4.2, -6.8);
    scene.add(windowLight);

    const fadeMaterials = [];
    function regMat(mat, targetOpacity = 1) {
      mat.transparent = true;
      mat.opacity = 0;
      mat.userData.targetOpacity = targetOpacity;
      fadeMaterials.push(mat);
      return mat;
    }

    // Dark Polished Cabin Floor
    const floorMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createFloorPlankTexture(8, 8),
        roughness: 0.85,
        metalness: 0.05
      })
    );
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    cabinGroup.add(floorMesh);

    // Deep Crimson Velvet Rug
    const carpetMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createVelvetRugTexture(),
        roughness: 0.96
      })
    );
    const carpetMesh = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.05, 6.6), carpetMat);
    carpetMesh.position.set(0, 0.025, 0);
    cabinGroup.add(carpetMesh);

    // Dark Walnut Log Walls
    const wallMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createDarkTimberTexture(5, 3),
        roughness: 0.92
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

    // Closed A-Frame Timber Ceiling & Rafters (no missing black triangle!)
    const beamMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a0c05,
        roughness: 0.94
      })
    );
    [[-8.2, -8.2], [8.2, -8.2], [-8.2, 8.2], [8.2, 8.2]].forEach(([bx, bz]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 10.2, 0.65), beamMat);
      pillar.position.set(bx, 5.1, bz);
      cabinGroup.add(pillar);
    });

    const roofMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createDarkTimberTexture(5, 3),
        roughness: 0.95,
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

    // Snowy Multi-Pane Cabin Window (back wall)
    const windowGlowMat = regMat(new THREE.MeshBasicMaterial({ color: 0xcbe6ff }), 0.88);
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 5.2), windowGlowMat);
    winPane.position.set(0, 4.2, -8.42);
    cabinGroup.add(winPane);

    const winFrameMat = regMat(new THREE.MeshStandardMaterial({ color: 0x160b05, roughness: 0.94 }));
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

    // Cozy Stone Fireplace on Left Wall (-8.1, 0, -1.8)
    const stoneMat = regMat(new THREE.MeshStandardMaterial({ color: 0x2c2826, roughness: 0.95 }));
    const fpBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 3.2), stoneMat);
    fpBase.position.set(-7.95, 1.4, -1.8);
    cabinGroup.add(fpBase);

    const fpChimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 7.6, 1.8), stoneMat);
    fpChimney.position.set(-8.05, 6.4, -1.8);
    cabinGroup.add(fpChimney);

    const fpFireMat = regMat(new THREE.MeshBasicMaterial({ color: 0xff7b29 }), 0.95);
    const fpFire = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 1.5), fpFireMat);
    fpFire.position.set(-7.35, 0.65, -1.8);
    cabinGroup.add(fpFire);

    const fpGlow = new THREE.Sprite(
      regMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xff7722,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }),
        0.75
      )
    );
    fpGlow.position.set(-7.1, 0.95, -1.8);
    fpGlow.scale.set(3.2, 2.4, 1);
    cabinGroup.add(fpGlow);

    // Warm Fairy Light Strands along Rafters & Walls
    for (let i = -3; i <= 3; i++) {
      [-8.2, 8.2].forEach((wz) => {
        const spMat = regMat(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xffca6b,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          }),
          0.78
        );
        const sp = new THREE.Sprite(spMat);
        sp.position.set(i * 2.1, 7.7 - Math.abs(i % 2) * 0.35, wz);
        sp.scale.set(0.75, 0.75, 1);
        cabinGroup.add(sp);
      });
    }

    /* ---- 4. SCULPTED ORGANIC PINE TREE (DEEP SHADOWS + GOLDEN GARLAND) ---- */
    const mcTreeGroup = new THREE.Group();
    cabinGroup.add(mcTreeGroup);

    // Trunk
    const trunkMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0x3b1e0a, roughness: 0.95 })
    );
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.35, 10), trunkMat);
    trunk.position.set(0, 0.68, 0);
    mcTreeGroup.add(trunk);

    // Dark Evergreen Core Cone (blocks see-through holes & anchors dark interior shadows)
    const innerCoreMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0x051b0d, roughness: 0.98 })
    );
    const innerCore = new THREE.Mesh(new THREE.ConeGeometry(2.05, 4.95, 20), innerCoreMat);
    innerCore.position.set(0, 2.95, 0);
    mcTreeGroup.add(innerCore);

    // ~310 Sculpted Pine Bough Clusters (InstancedMesh of organic flattened low-poly foliage)
    // Rich dark forest greens with deep shaded under-boughs & soft emerald outer tips
    const boughGeo = new THREE.IcosahedronGeometry(0.36, 1);
    const boughTransforms = [];
    const boughColors = [];
    const boughGreens = [
      new THREE.Color("#072412"),
      new THREE.Color("#0a3219"),
      new THREE.Color("#0e4021"),
      new THREE.Color("#134f2a"),
      new THREE.Color("#175e33")
    ];

    const tierCount = 15;
    for (let t = 0; t < tierCount; t++) {
      const f = t / (tierCount - 1); // 0 = bottom, 1 = top
      const y = 0.72 + f * 4.55;
      const tierRadius = Math.pow(1 - f, 0.88) * 2.24 + 0.14;
      const branchesInTier = Math.max(5, Math.round(6 + (1 - f) * 18));

      for (let b = 0; b < branchesInTier; b++) {
        const th = (b / branchesInTier) * Math.PI * 2 + t * 0.43;
        const radial = tierRadius * (0.76 + ((b * 7 + t * 3) % 5) * 0.06);
        const bx = Math.cos(th) * radial;
        const bz = Math.sin(th) * radial;
        const by = y + (((b + t) % 3) - 1) * 0.06;

        const scaleXZ = 1.15 - f * 0.55;
        const scaleY = 0.62 - f * 0.2;
        boughTransforms.push({ x: bx, y: by, z: bz, sx: scaleXZ, sy: scaleY, sz: scaleXZ, ry: -th, tilt: 0.28 });

        // Lower & inner boughs darker; outer tips slightly richer green
        const cIdx = Math.min(boughGreens.length - 1, Math.floor((f * 0.45 + ((b * 3 + t) % 4) * 0.18) * boughGreens.length));
        boughColors.push(boughGreens[cIdx]);
      }
    }

    const boughMat = regMat(
      new THREE.MeshStandardMaterial({
        roughness: 0.9,
        metalness: 0.02,
        flatShading: true
      })
    );
    const boughInst = new THREE.InstancedMesh(boughGeo, boughMat, boughTransforms.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < boughTransforms.length; i++) {
      const bt = boughTransforms[i];
      dummy.position.set(bt.x, bt.y, bt.z);
      dummy.rotation.set(0, bt.ry, 0);
      dummy.rotateX(bt.tilt);
      dummy.scale.set(bt.sx, bt.sy, bt.sz);
      dummy.updateMatrix();
      boughInst.setMatrixAt(i, dummy.matrix);
      boughInst.setColorAt(i, boughColors[i]);
    }
    boughInst.instanceMatrix.needsUpdate = true;
    if (boughInst.instanceColor) boughInst.instanceColor.needsUpdate = true;
    mcTreeGroup.add(boughInst);

    // Sweeping Golden Light Garland Spiraling Around the Tree
    const garlandPts = [];
    const garlandTurns = 4.6;
    for (let i = 0; i <= 140; i++) {
      const t = i / 140;
      const y = 0.78 + t * 4.45;
      const r = Math.pow(1 - t, 0.88) * 2.28 + 0.22;
      const th = t * Math.PI * 2 * garlandTurns;
      garlandPts.push(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r));
    }
    const garlandCurve = new THREE.CatmullRomCurve3(garlandPts);
    const garlandGeo = new THREE.TubeGeometry(garlandCurve, 140, 0.024, 6, false);
    const garlandMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: 0xb45309,
        emissiveIntensity: 0.45,
        roughness: 0.4,
        metalness: 0.7
      })
    );
    mcTreeGroup.add(new THREE.Mesh(garlandGeo, garlandMat));

    // Glowing Golden Star Topper
    const starMat = regMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 0.85,
        roughness: 0.25,
        metalness: 0.6
      })
    );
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
    const starMesh = new THREE.Mesh(starGeo, starMat);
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
    starGlow.scale.set(2.6, 2.6, 1);
    mcTreeGroup.add(starGlow);

    // Shiny Metallic Ornaments
    const baubleColors = [0xdc2626, 0xfacc15, 0xfef3c7, 0xe11d48, 0x38bdf8];
    const baubleGeo = new THREE.SphereGeometry(0.13, 16, 16);
    for (let i = 0; i < 38; i++) {
      const t = (i + 0.4) / 38;
      const y = 0.8 + t * 4.25;
      const r = Math.pow(1 - t, 0.88) * 2.26 + 0.14;
      const th = i * 2.39996 + 0.25;
      const col = baubleColors[i % baubleColors.length];
      const bMat = regMat(
        new THREE.MeshStandardMaterial({
          color: col,
          roughness: 0.18,
          metalness: 0.72,
          emissive: col,
          emissiveIntensity: 0.15
        })
      );
      const b = new THREE.Mesh(baubleGeo, bMat);
      b.position.set(Math.cos(th) * r, y, Math.sin(th) * r);
      mcTreeGroup.add(b);
    }

    // 80 Warm Twinkling Fairy Light Bulbs Along the Garland & Boughs
    const ornSprites = [];
    const ledGeo = new THREE.SphereGeometry(0.04, 8, 8);
    const ledColors = [0xffe49c, 0xffc864, 0xfff7ed, 0xfb7185, 0x93c5fd];
    for (let i = 0; i < 80; i++) {
      const pt = garlandCurve.getPoint(i / 80);
      const col = ledColors[i % ledColors.length];
      const bulbMat = regMat(new THREE.MeshBasicMaterial({ color: col }));
      const bulb = new THREE.Mesh(ledGeo, bulbMat);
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
          0.74
        )
      );
      sp.position.copy(pt);
      sp.scale.set(0.46, 0.46, 1);
      mcTreeGroup.add(sp);
      ornSprites.push({ sp, phase: i * 0.65 });
    }

    // Gifts Piled Around the Dark Crimson Rug (including Hero Emerald Green & Red Gift Box!)
    const HERO_POS = new THREE.Vector3(1.55, 0.42, 2.35);
    function addGiftBox(x, z, size, bodyHex, darkHex, ribbonHex, hiRibbonHex) {
      const gMat = regMat(
        new THREE.MeshStandardMaterial({
          map: createGiftTexture(bodyHex, darkHex, ribbonHex, hiRibbonHex),
          roughness: 0.72
        })
      );
      const box = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.86, size), gMat);
      box.position.set(x, (size * 0.86) / 2 + 0.05, z);
      box.rotation.y = Math.atan2(x, z) * 0.2;
      mcTreeGroup.add(box);

      const bowMat = regMat(new THREE.MeshStandardMaterial({ color: ribbonHex, roughness: 0.5 }));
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

    addGiftBox(-2.1, 1.4, 0.78, "#991b1b", "#5c0d0d", "#eab308", "#fef08a");
    addGiftBox(-1.1, 2.3, 0.82, "#1e3a8a", "#0f172a", "#e2e8f0", "#ffffff");
    addGiftBox(0.2, 2.55, 0.72, "#92400e", "#451a03", "#dc2626", "#fca5a5");
    addGiftBox(-2.4, -0.9, 0.76, "#14532d", "#052e16", "#eab308", "#fef08a");
    addGiftBox(2.45, 0.3, 0.76, "#991b1b", "#5c0d0d", "#16a34a", "#86efac");
    addGiftBox(1.8, -1.9, 0.74, "#0c4a6e", "#082f49", "#facc15", "#ffffff");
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
    const bgCabin = new THREE.Color(0x080403);
    const tmpColor = new THREE.Color();

    function render(now) {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const elapsedSec = elapsed / 1000;

      const morphT = Math.min(1, Math.max(0, (elapsed - MORPH_START) / (MORPH_END - MORPH_START)));
      const orbitT = Math.min(1, Math.max(0, (elapsed - ORBIT_START) / (ORBIT_END - ORBIT_START)));
      const zoomT = Math.min(1, Math.max(0, (elapsed - ORBIT_END) / (ZOOM_END - ORBIT_END)));

      // Snowfall
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3 + 1] -= 0.018;
        if (sArr[i * 3 + 1] < 0) sArr[i * 3 + 1] = 10;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Phase 1 particle assembly & fade out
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

      // Phase 2+: Fade in Moody Cabin + Sculpted Pine Tree
      if (morphT > 0) {
        cabinGroup.visible = true;
        const mEase = easeInOutCubic(morphT);
        for (let i = 0; i < fadeMaterials.length; i++) {
          const m = fadeMaterials[i];
          m.opacity = mEase * m.userData.targetOpacity;
        }
        // Subtle flickering hearth fire
        const flicker = 0.88 + 0.12 * Math.sin(now * 0.011) + 0.06 * Math.sin(now * 0.023);
        ambientLight.intensity = 0.11 * mEase;
        warmTreeGlow.intensity = 1.65 * mEase;
        treeTopLight.intensity = 1.15 * mEase;
        hearthLight.intensity = 2.0 * mEase * flicker;
        windowLight.intensity = 0.75 * mEase;

        tmpColor.copy(bgDark).lerp(bgCabin, mEase);
        scene.background = tmpColor;
        snowMat.opacity = 0.78 * (1 - mEase * 0.84);
      }

      // Gentle star spin + ornament twinkle
      starMesh.rotation.y = elapsedSec * 0.65;
      for (let i = 0; i < ornSprites.length; i++) {
        const o = ornSprites[i];
        const s = 0.4 + 0.15 * Math.sin(now * 0.005 + o.phase);
        o.sp.scale.set(s, s, 1);
      }
      const sg = 2.4 + 0.3 * Math.sin(now * 0.004);
      starGlow.scale.set(sg, sg, 1);

      // Camera Choreography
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
