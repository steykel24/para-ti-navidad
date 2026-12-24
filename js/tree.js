/**
 * Stage 1: Cinematic WebGL Three.js Intro
 * Phase 1 (0.0s - 4.0s): 3D Particle Christmas Tree builds & sparkles on starry night sky.
 * Phase 2 (4.0s - 7.0s): Morphs seamlessly into a lush, dense Pine Christmas Tree
 *                        (16,000 layered pine-needle particles + deep evergreen bough core +
 *                        glossy baubles, warm fairy lights, golden star) inside a moody,
 *                        warm-lit wooden cabin (dark cedar planks, rafters, snowy window,
 *                        crimson rug & wrapped gifts).
 * Phase 3 (7.0s - 10.8s): Smooth 3D camera orbit inside the cabin around the lit tree.
 * Phase 4 (10.8s - 12.8s): Camera swoops & zooms straight into the Hero Green Gift Box -> Stage 2!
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
  function makePixelTexture(drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext("2d");
    drawFn(ctx);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    if (repeatX > 1 || repeatY > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    return tex;
  }

  function createCabinWoodTexture(baseHex, darkHex, hiHex, rx = 1, ry = 1) {
    return makePixelTexture((ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 32, 32);
      // Horizontal timber plank grooves
      ctx.fillStyle = darkHex;
      for (let y = 0; y < 32; y += 8) {
        ctx.fillRect(0, y, 32, 1);
      }
      // Vertical joint seams
      ctx.fillRect(14, 1, 1, 7);
      ctx.fillRect(26, 9, 1, 7);
      ctx.fillRect(8, 17, 1, 7);
      ctx.fillRect(21, 25, 1, 7);
      // Soft wood grain streaks
      ctx.fillStyle = hiHex;
      ctx.fillRect(3, 3, 7, 1);
      ctx.fillRect(18, 5, 8, 1);
      ctx.fillRect(5, 12, 9, 1);
      ctx.fillRect(13, 20, 10, 1);
      ctx.fillRect(2, 28, 8, 1);
    }, rx, ry);
  }

  function createCarpetTexture() {
    return makePixelTexture((ctx) => {
      const reds = ["#7f1d1d", "#8c1d1d", "#6e1616", "#991b1b"];
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          ctx.fillStyle = reds[(x * 3 + y * 5) % reds.length];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Subtle muted gold trim
      ctx.fillStyle = "#b45309";
      ctx.fillRect(0, 0, 32, 1);
      ctx.fillRect(0, 31, 32, 1);
      ctx.fillRect(0, 0, 1, 32);
      ctx.fillRect(31, 0, 1, 32);
    });
  }

  function createGiftTexture(bodyHex, darkHex, ribbonHex, hiRibbonHex) {
    return makePixelTexture((ctx) => {
      ctx.fillStyle = bodyHex;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = darkHex;
      ctx.fillRect(0, 0, 32, 2);
      ctx.fillRect(0, 30, 32, 2);
      ctx.fillRect(0, 0, 2, 32);
      ctx.fillRect(30, 0, 2, 32);
      // Ribbon cross
      ctx.fillStyle = ribbonHex;
      ctx.fillRect(13, 0, 6, 32);
      ctx.fillRect(0, 13, 32, 6);
      ctx.fillStyle = hiRibbonHex;
      ctx.fillRect(15, 0, 2, 32);
      ctx.fillRect(0, 15, 32, 2);
    });
  }

  function createGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.24, "rgba(255,244,205,0.86)");
    g.addColorStop(0.55, "rgba(255,205,110,0.28)");
    g.addColorStop(1, "rgba(255,190,80,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  /* -----------------------------------------
     Build Scene (Particles + Cozy Cabin + Lush Pine Tree)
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
    renderer.toneMappingExposure = 1.05;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x110905, 0.032);

    camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 3.05, 9.2);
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
      pAppear[idx] = (r / 2.9) * 0.6;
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
      pAppear[idx] = 0.4 + hFrac * 1.4;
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
      pAppear[idx] = 1.4 + Math.random() * 0.5;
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
      pAppear[idx] = 1.8 + t * 1.1;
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

    /* ---- 3. PHASE 2+: MOODY WARM WOODEN CABIN ---- */
    const cabinGroup = new THREE.Group();
    cabinGroup.visible = false;
    scene.add(cabinGroup);

    // Cozy warm evening cabin lights (low ambient + warm tree/hearth glow!)
    const ambientLight = new THREE.AmbientLight(0xffd7a8, 0.0);
    scene.add(ambientLight);

    const warmCenterLight = new THREE.PointLight(0xffaa55, 0.0, 20, 1.5);
    warmCenterLight.position.set(1.2, 3.2, 2.5);
    scene.add(warmCenterLight);

    const warmBackLight = new THREE.PointLight(0xff9944, 0.0, 16, 1.6);
    warmBackLight.position.set(-1.5, 2.8, -2.5);
    scene.add(warmBackLight);

    const treeTopLight = new THREE.PointLight(0xfde047, 0.0, 12, 1.5);
    treeTopLight.position.set(0, 6.0, 0);
    scene.add(treeTopLight);

    const windowLight = new THREE.PointLight(0xdbeafe, 0.0, 16, 1.5);
    windowLight.position.set(0, 4.2, -6.2);
    scene.add(windowLight);

    const fadeMaterials = [];
    function regMat(mat, targetOpacity = 1) {
      mat.transparent = true;
      mat.opacity = 0;
      mat.userData.targetOpacity = targetOpacity;
      fadeMaterials.push(mat);
      return mat;
    }

    // Rich dark timber planks (warm evening wood, NOT bright flat beige)
    const floorMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createCabinWoodTexture("#5c3618", "#321a09", "#6e421e", 10, 10),
        roughness: 0.92
      })
    );
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    cabinGroup.add(floorMesh);

    const carpetMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createCarpetTexture(),
        roughness: 0.95
      })
    );
    const carpetMesh = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 6.8), carpetMat);
    carpetMesh.position.set(0, 0.03, 0);
    cabinGroup.add(carpetMesh);

    const wallMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createCabinWoodTexture("#633a1b", "#381d0a", "#754622", 6, 4),
        roughness: 0.9
      })
    );
    [
      { pos: [0, 4.5, -8.5], rot: [0, 0, 0] },
      { pos: [0, 4.5, 8.5], rot: [0, Math.PI, 0] },
      { pos: [-8.5, 4.5, 0], rot: [0, Math.PI / 2, 0] },
      { pos: [8.5, 4.5, 0], rot: [0, -Math.PI / 2, 0] }
    ].forEach((ws) => {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 9.2), wallMat);
      w.position.set(...ws.pos);
      w.rotation.set(...ws.rot);
      cabinGroup.add(w);
    });

    const beamMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createCabinWoodTexture("#381e0c", "#1f1005", "#4a2810", 1, 4),
        roughness: 0.94
      })
    );
    [[-8.2, -8.2], [8.2, -8.2], [-8.2, 8.2], [8.2, 8.2]].forEach(([bx, bz]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 9.2, 0.7), beamMat);
      pillar.position.set(bx, 4.6, bz);
      cabinGroup.add(pillar);
    });

    const roofMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createCabinWoodTexture("#3e220e", "#221106", "#502c13", 6, 4),
        roughness: 0.94,
        side: THREE.DoubleSide
      })
    );
    const roofLeft = new THREE.Mesh(new THREE.PlaneGeometry(13, 18), roofMat);
    roofLeft.position.set(-4.3, 10.6, 0);
    roofLeft.rotation.set(Math.PI / 2, -0.58, 0);
    cabinGroup.add(roofLeft);

    const roofRight = new THREE.Mesh(new THREE.PlaneGeometry(13, 18), roofMat);
    roofRight.position.set(4.3, 10.6, 0);
    roofRight.rotation.set(Math.PI / 2, 0.58, 0);
    cabinGroup.add(roofRight);

    for (let rz = -6; rz <= 6; rz += 4) {
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(17, 0.36, 0.36), beamMat);
      crossBeam.position.set(0, 8.4, rz);
      cabinGroup.add(crossBeam);
    }

    // Snowy Multi-Pane Cabin Window
    const windowGlowMat = regMat(new THREE.MeshBasicMaterial({ color: 0xeaf6ff }), 0.95);
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 5.4), windowGlowMat);
    winPane.position.set(0, 4.2, -8.42);
    cabinGroup.add(winPane);

    const winFrameMat = regMat(new THREE.MeshStandardMaterial({ color: 0x221208, roughness: 0.92 }));
    [
      { s: [4.5, 0.24, 0.22], p: [0, 6.9, -8.35] },
      { s: [4.5, 0.24, 0.22], p: [0, 1.5, -8.35] },
      { s: [0.24, 5.6, 0.22], p: [-2.15, 4.2, -8.35] },
      { s: [0.24, 5.6, 0.22], p: [2.15, 4.2, -8.35] },
      { s: [0.14, 5.4, 0.16], p: [-0.7, 4.2, -8.35] },
      { s: [0.14, 5.4, 0.16], p: [0.7, 4.2, -8.35] },
      { s: [4.2, 0.14, 0.16], p: [0, 5.5, -8.35] },
      { s: [4.2, 0.14, 0.16], p: [0, 4.2, -8.35] },
      { s: [4.2, 0.14, 0.16], p: [0, 2.9, -8.35] }
    ].forEach((m) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(...m.s), winFrameMat);
      bar.position.set(...m.p);
      cabinGroup.add(bar);
    });

    // Warm String Fairy Lights along walls & rafters
    for (let i = -3; i <= 3; i++) {
      [-8.25, 8.25].forEach((wz) => {
        const spMat = regMat(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xffd078,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          }),
          0.78
        );
        const sp = new THREE.Sprite(spMat);
        sp.position.set(i * 2.1, 7.6 - Math.abs(i % 2) * 0.35, wz);
        sp.scale.set(0.65, 0.65, 1);
        cabinGroup.add(sp);
      });
    }

    /* ---- 4. LUSH, DENSE FEATHERY PINE TREE (NO CHUNKY CUBES!) ---- */
    const mcTreeGroup = new THREE.Group();
    cabinGroup.add(mcTreeGroup);

    // Trunk
    const trunkMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createCabinWoodTexture("#4a2810", "#291406", "#5e3416"),
        roughness: 0.94
      })
    );
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.3, 10), trunkMat);
    trunk.position.set(0, 0.65, 0);
    mcTreeGroup.add(trunk);

    // Deep Evergreen Layered Bough Core (keeps silhouette rich & opaque)
    const pineCoreColors = [0x092915, 0x0c341a, 0x0e3d1f, 0x114925, 0x14532d];
    const boughCount = 9;
    for (let b = 0; b < boughCount; b++) {
      const f = b / (boughCount - 1);
      const rad = (1 - f * 0.84) * 2.28;
      const height = 1.45 - f * 0.45;
      const yPos = 1.25 + f * 3.85;
      const coneMat = regMat(
        new THREE.MeshStandardMaterial({
          color: pineCoreColors[b % pineCoreColors.length],
          roughness: 0.96,
          metalness: 0.02
        })
      );
      const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, height, 24), coneMat);
      cone.position.set(0, yPos, 0);
      mcTreeGroup.add(cone);
    }

    // 18,000 Fine Feathery Pine-Needle Particles on Layered Branches
    const needleCount = 18000;
    const nPos = new Float32Array(needleCount * 3);
    const nCol = new Float32Array(needleCount * 3);
    const needlePalette = [
      new THREE.Color("#0b3018"),
      new THREE.Color("#114222"),
      new THREE.Color("#15542b"),
      new THREE.Color("#1a6835"),
      new THREE.Color("#227a40"),
      new THREE.Color("#2d9450")
    ];

    for (let i = 0; i < needleCount; i++) {
      const hFrac = Math.pow(Math.random(), 0.86); // denser at bottom
      const yBase = 0.56 + hFrac * 4.82;
      // Wavy pine branch tier flare
      const tierWave = Math.sin(hFrac * Math.PI * 16);
      const th = Math.random() * Math.PI * 2;
      const branchSprays = 1 + 0.12 * Math.sin(th * 9 + hFrac * 18);
      const maxR = Math.pow(1 - hFrac, 0.9) * 2.38 * (1 + 0.1 * tierWave) * branchSprays;
      const shell = 0.62 + 0.38 * Math.pow(Math.random(), 0.55);
      const r = maxR * shell;
      // Slight downward droop on outer branch tips
      const droop = (shell - 0.62) * 0.28;

      nPos[i * 3] = Math.cos(th) * r;
      nPos[i * 3 + 1] = yBase - droop + (Math.random() - 0.5) * 0.1;
      nPos[i * 3 + 2] = Math.sin(th) * r;

      let col = needlePalette[Math.floor(Math.random() * needlePalette.length)];
      if (shell > 0.92 && Math.random() > 0.84) {
        col = new THREE.Color("#86efac"); // tiny soft frosted pine tip
      }
      nCol[i * 3] = col.r;
      nCol[i * 3 + 1] = col.g;
      nCol[i * 3 + 2] = col.b;
    }

    const needleGeo = new THREE.BufferGeometry();
    needleGeo.setAttribute("position", new THREE.BufferAttribute(nPos, 3));
    needleGeo.setAttribute("color", new THREE.BufferAttribute(nCol, 3));
    const needleMat = regMat(
      new THREE.PointsMaterial({
        size: 0.068,
        vertexColors: true,
        depthWrite: true
      })
    );
    mcTreeGroup.add(new THREE.Points(needleGeo, needleMat));

    // Glowing Golden Star on Top (smooth glowing star topper!)
    const starMat = regMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    const starShape = new THREE.Shape();
    for (let s = 0; s < 10; s++) {
      const ang = (s * Math.PI) / 5 - Math.PI / 2;
      const r = s % 2 === 0 ? 0.42 : 0.18;
      const sx = Math.cos(ang) * r;
      const sy = -Math.sin(ang) * r;
      if (s === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    starGeo.center();
    const starMesh = new THREE.Mesh(starGeo, starMat);
    starMesh.position.set(0, 5.68, 0);
    mcTreeGroup.add(starMesh);

    const starGlowMat = regMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfde047,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }),
      0.95
    );
    const starGlow = new THREE.Sprite(starGlowMat);
    starGlow.position.set(0, 5.68, 0);
    starGlow.scale.set(2.5, 2.5, 1);
    mcTreeGroup.add(starGlow);

    // Glossy Spherical Ornaments (like the video's big shiny baubles!)
    const baubleColors = [0xdc2626, 0xfacc15, 0xfef3c7, 0xfb923c, 0x38bdf8];
    const baubleGeo = new THREE.SphereGeometry(0.135, 16, 16);
    for (let i = 0; i < 36; i++) {
      const t = (i + 0.5) / 36;
      const y = 0.78 + t * 4.25;
      const r = Math.pow(1 - t, 0.9) * 2.34 + 0.08;
      const th = i * 2.39996 + 0.2;
      const col = baubleColors[i % baubleColors.length];
      const bMat = regMat(
        new THREE.MeshStandardMaterial({
          color: col,
          roughness: 0.2,
          metalness: 0.65,
          emissive: col,
          emissiveIntensity: 0.18
        })
      );
      const b = new THREE.Mesh(baubleGeo, bMat);
      b.position.set(Math.cos(th) * r, y, Math.sin(th) * r);
      mcTreeGroup.add(b);
    }

    // 72 Warm Fairy Light LEDs Twinkling Across the Pine Branches
    const ornSprites = [];
    const ledGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const ledColors = [0xfef08a, 0xffd27d, 0xffffff, 0xfb7185, 0x7dd3fc];
    for (let i = 0; i < 72; i++) {
      const t = (i + 0.3) / 72;
      const y = 0.72 + t * 4.45;
      const r = Math.pow(1 - t, 0.9) * 2.36 + 0.06;
      const th = i * 2.39996 + 1.15;
      const ox = Math.cos(th) * r;
      const oz = Math.sin(th) * r;
      const col = ledColors[i % ledColors.length];

      const bulbMat = regMat(new THREE.MeshBasicMaterial({ color: col }));
      const bulb = new THREE.Mesh(ledGeo, bulbMat);
      bulb.position.set(ox, y, oz);
      mcTreeGroup.add(bulb);

      const spMat = regMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: col,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }),
        0.78
      );
      const sp = new THREE.Sprite(spMat);
      sp.position.set(ox, y, oz);
      sp.scale.set(0.55, 0.55, 1);
      mcTreeGroup.add(sp);
      ornSprites.push({ sp, phase: i * 0.65 });
    }

    // Gifts Piled Around the Crimson Rug (including Hero Emerald Green & Red Gift Box!)
    const HERO_POS = new THREE.Vector3(1.55, 0.42, 2.35);
    function addGiftBox(x, z, size, bodyHex, darkHex, ribbonHex, hiRibbonHex) {
      const gMat = regMat(
        new THREE.MeshStandardMaterial({
          map: createGiftTexture(bodyHex, darkHex, ribbonHex, hiRibbonHex),
          roughness: 0.68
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

    addGiftBox(-2.1, 1.4, 0.78, "#b91c1c", "#7f1d1d", "#facc15", "#fef08a");
    addGiftBox(-1.1, 2.3, 0.82, "#1d4ed8", "#1e3a8a", "#ffffff", "#e0f2fe");
    addGiftBox(0.2, 2.55, 0.72, "#b45309", "#78350f", "#ef4444", "#fca5a5");
    addGiftBox(-2.4, -0.9, 0.76, "#15803d", "#052e16", "#facc15", "#fef08a");
    addGiftBox(2.45, 0.3, 0.76, "#b91c1c", "#7f1d1d", "#22c55e", "#bbf7d0");
    addGiftBox(1.8, -1.9, 0.74, "#0369a1", "#0c4a6e", "#fde047", "#ffffff");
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

    /* ---- Render Loop (12.8s Timeline) ---- */
    const MORPH_START = 4000;
    const MORPH_END = 7000;
    const ORBIT_START = 7000;
    const ORBIT_END = 10800;
    const ZOOM_END = 12800;

    const bgDark = new THREE.Color(0x000000);
    const bgCabin = new THREE.Color(0x110905);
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

      // Phase 2+: Fade in Moody Wooden Cabin + Lush Pine Tree
      if (morphT > 0) {
        cabinGroup.visible = true;
        const mEase = easeInOutCubic(morphT);
        for (let i = 0; i < fadeMaterials.length; i++) {
          const m = fadeMaterials[i];
          m.opacity = mEase * m.userData.targetOpacity;
        }
        ambientLight.intensity = 0.24 * mEase;
        warmCenterLight.intensity = 1.85 * mEase;
        warmBackLight.intensity = 1.25 * mEase;
        treeTopLight.intensity = 1.3 * mEase;
        windowLight.intensity = 1.05 * mEase;

        tmpColor.copy(bgDark).lerp(bgCabin, mEase);
        scene.background = tmpColor;
        snowMat.opacity = 0.78 * (1 - mEase * 0.78);
      }

      // Gentle star spin + ornament twinkle
      starMesh.rotation.y = elapsedSec * 0.65;
      for (let i = 0; i < ornSprites.length; i++) {
        const o = ornSprites[i];
        const s = 0.48 + 0.16 * Math.sin(now * 0.005 + o.phase);
        o.sp.scale.set(s, s, 1);
      }
      const sg = 2.3 + 0.3 * Math.sin(now * 0.004);
      starGlow.scale.set(sg, sg, 1);

      // Camera Choreography
      let camAngle = elapsedSec * 0.35;
      let camRadius = 9.2;
      let camY = 3.05;
      let lookX = 0;
      let lookY = 2.55;
      let lookZ = 0;

      if (orbitT > 0) {
        const oEase = easeInOutCubic(orbitT);
        const startAngle = (ORBIT_START / 1000) * 0.35;
        const endAngle = Math.PI * 2 + HERO_ANGLE;
        camAngle = startAngle + (endAngle - startAngle) * oEase;
        camRadius = 9.2 - oEase * 3.0;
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
