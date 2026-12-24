/**
 * Stage 1: Cinematic WebGL Three.js Intro
 * Phase 1 (0.0s - 3.4s): 3D Particle Christmas Tree on starry night sky & icy base.
 * Phase 2 (3.4s - 7.4s): Morphs seamlessly into the exact 3D Pine Tree from TikVid reference:
 *                        5,500 3D evergreen needle sprigs sweeping upward in a spiral,
 *                        6.5 turns of glowing golden fairy-light garland, glossy red/gold/white
 *                        baubles, 5-pointed golden star, and glowing snow floor under a deep
 *                        midnight-teal starry sky.
 * Phase 3 (7.4s - 11.0s): Smooth 3D camera orbit around the sparkling tree.
 * Phase 4 (11.0s - 12.8s): Swoops down & zooms into the Hero Green & Red Gift Box -> Stage 2!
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

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  /* -----------------------------------------
     Procedural Textures
     ----------------------------------------- */
  function createGlowTexture(inner = "rgba(255,255,255,1)", mid = "rgba(255,230,150,0.7)", outer = "rgba(255,200,90,0)") {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 0.5, 32, 32, 32);
    g.addColorStop(0, inner);
    g.addColorStop(0.28, mid);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function createSnowFloorTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
    g.addColorStop(0, "rgba(235, 248, 255, 0.98)");
    g.addColorStop(0.36, "rgba(215, 240, 252, 0.92)");
    g.addColorStop(0.66, "rgba(150, 205, 230, 0.45)");
    g.addColorStop(0.88, "rgba(20, 70, 92, 0.12)");
    g.addColorStop(1, "rgba(4, 24, 34, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  function createGiftTexture(bodyHex, darkHex, ribbonHex, hiRibbonHex) {
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext("2d");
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
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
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
    renderer.toneMappingExposure = 1.1;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x031720, 0.028);

    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 1.35, 9.8);
    camera.lookAt(0, 0.15, 0);

    if (!fadeOverlayEl) {
      fadeOverlayEl = document.createElement("div");
      fadeOverlayEl.style.cssText =
        "position:fixed;inset:0;background:#157340;opacity:0;pointer-events:none;z-index:3;";
      canvasEl.parentElement.appendChild(fadeOverlayEl);
    }
    fadeOverlayEl.style.opacity = "0";

    const glowTex = createGlowTexture();

    /* ---- 1. AMBIENT STARRY SKY & SNOW ---- */
    const snowCount = 340;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 20;
      snowPos[i * 3 + 1] = -3.0 + Math.random() * 11;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xe6f7ff,
      size: 0.075,
      transparent: true,
      opacity: 0.78
    });
    scene.add(new THREE.Points(snowGeo, snowMat));

    /* ---- 2. GLOWING SNOW GROUND DISC (present across whole intro!) ---- */
    const snowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshBasicMaterial({
        map: createSnowFloorTexture(),
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      })
    );
    snowFloor.rotation.x = -Math.PI / 2;
    snowFloor.position.set(0, -2.92, 0);
    scene.add(snowFloor);

    /* ---- 3. PHASE 1: 3D PARTICLE CHRISTMAS TREE ---- */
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

    // Tree profile matching reference video: y from -2.75 to +3.10
    function radiusAt(p) {
      return Math.pow(1 - p, 0.9) * 2.25 + 0.04;
    }

    let idx = 0;
    // Icy ring base (1500)
    for (let i = 0; i < 1500; i++, idx++) {
      const rNorm = Math.random() < 0.65 ? Math.floor(Math.random() * 14) / 14 : Math.sqrt(Math.random());
      const r = Math.max(0.08, rNorm) * 2.85;
      const th = Math.random() * Math.PI * 2;
      pPositions[idx * 3] = Math.cos(th) * r;
      pPositions[idx * 3 + 1] = -2.86 + (Math.random() - 0.5) * 0.06;
      pPositions[idx * 3 + 2] = Math.sin(th) * r;
      const col = Math.random() > 0.5 ? cCyan1 : cCyan2;
      pColors[idx * 3] = col.r;
      pColors[idx * 3 + 1] = col.g;
      pColors[idx * 3 + 2] = col.b;
      pAppear[idx] = (r / 2.85) * 0.5;
    }
    // Pine body particles (4500)
    for (let i = 0; i < 4500; i++, idx++) {
      const p = Math.pow(Math.random(), 0.85);
      const y = -2.72 + p * 5.75;
      const maxR = radiusAt(p) * (1 + 0.08 * Math.sin(p * Math.PI * 13));
      const th = Math.random() * Math.PI * 2;
      const r = maxR * (0.55 + 0.45 * Math.random());
      pPositions[idx * 3] = Math.cos(th) * r;
      pPositions[idx * 3 + 1] = y;
      pPositions[idx * 3 + 2] = Math.sin(th) * r;
      const col = cGreens[Math.floor(Math.random() * cGreens.length)];
      pColors[idx * 3] = col.r;
      pColors[idx * 3 + 1] = col.g;
      pColors[idx * 3 + 2] = col.b;
      pAppear[idx] = 0.35 + p * 1.25;
    }
    // Star particles (350)
    for (let i = 0; i < 350; i++, idx++) {
      const seg = Math.floor(Math.random() * 10);
      const a1 = (seg * Math.PI) / 5 - Math.PI / 2;
      const a2 = ((seg + 1) * Math.PI) / 5 - Math.PI / 2;
      const r1 = seg % 2 === 0 ? 0.46 : 0.19;
      const r2 = (seg + 1) % 2 === 0 ? 0.46 : 0.19;
      const t = Math.random();
      const f = Math.sqrt(Math.random());
      pPositions[idx * 3] = (Math.cos(a1) * r1 * (1 - t) + Math.cos(a2) * r2 * t) * f;
      pPositions[idx * 3 + 1] = 3.4 + (Math.sin(a1) * r1 * (1 - t) + Math.sin(a2) * r2 * t) * f;
      pPositions[idx * 3 + 2] = (Math.random() - 0.5) * 0.12;
      pColors[idx * 3] = cGold.r;
      pColors[idx * 3 + 1] = cGold.g;
      pColors[idx * 3 + 2] = cGold.b;
      pAppear[idx] = 1.25 + Math.random() * 0.45;
    }
    // Red garland + lights (850)
    for (let i = 0; i < 850; i++, idx++) {
      const p = i / 850;
      const y = -2.65 + p * 5.65;
      const r = radiusAt(p) + 0.08;
      const th = p * Math.PI * 2 * 5.2;
      const isLight = i % 11 === 0;
      pPositions[idx * 3] = Math.cos(th) * r + (Math.random() - 0.5) * 0.06;
      pPositions[idx * 3 + 1] = y + (Math.random() - 0.5) * 0.06;
      pPositions[idx * 3 + 2] = Math.sin(th) * r + (Math.random() - 0.5) * 0.06;
      const col = isLight ? cLightCols[(i / 11) % cLightCols.length] : cRed;
      pColors[idx * 3] = col.r;
      pColors[idx * 3 + 1] = col.g;
      pColors[idx * 3 + 2] = col.b;
      pAppear[idx] = 1.6 + p * 0.95;
    }

    const particleGeo = new THREE.BufferGeometry();
    const activePos = new Float32Array(pCount * 3);
    particleGeo.setAttribute("position", new THREE.BufferAttribute(activePos, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 0.078,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    particleGroup.add(new THREE.Points(particleGeo, particleMat));

    /* ---- 4. PHASE 2+: EXACT 3D PINE-NEEDLE TREE FROM REFERENCE VIDEO ---- */
    const treeGroup = new THREE.Group();
    treeGroup.visible = false;
    scene.add(treeGroup);

    // Lighting matching the reference video (cool moonlight fill + warm golden tree glow)
    const ambientLight = new THREE.AmbientLight(0xbce3f7, 0.0);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 0.0);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x67e8f9, 0.0);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    const underSnowBounce = new THREE.PointLight(0xdbeafe, 0.0, 10, 1.5);
    underSnowBounce.position.set(0, -2.1, 2.2);
    scene.add(underSnowBounce);

    // Wooden Trunk Base
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.75, 10), trunkMat);
    trunk.position.set(0, -2.58, 0);
    treeGroup.add(trunk);

    // Slender inner pine stem
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.14, 5.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x0b3019, roughness: 0.95 })
    );
    stem.position.set(0, 0.1, 0);
    treeGroup.add(stem);

    // ~5,600 Individual 3D Evergreen Pine Needles (slender 4-sided spikes fanning radially!)
    const NEEDLE_COUNT = 5600;
    const needleGeo = new THREE.ConeGeometry(0.025, 0.56, 4);
    // Shift cone so pivot is at the inner base and points outward along +Y
    needleGeo.translate(0, 0.28, 0);
    const needleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.08
    });
    const needleInst = new THREE.InstancedMesh(needleGeo, needleMat, NEEDLE_COUNT);

    const needlePalette = [
      new THREE.Color("#0d4421"),
      new THREE.Color("#13582c"),
      new THREE.Color("#186b36"),
      new THREE.Color("#1e7d41"),
      new THREE.Color("#258f4b"),
      new THREE.Color("#0a351a")
    ];

    const needleData = new Array(NEEDLE_COUNT);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < NEEDLE_COUNT; i++) {
      // Spiral + organic jitter from bottom (p=0) to top (p=1)
      const p = Math.pow(i / NEEDLE_COUNT, 0.88);
      const y = -2.75 + p * 5.85 + (Math.random() - 0.5) * 0.12;
      const maxR = radiusAt(p);
      const th = i * 2.399963 + (Math.random() - 0.5) * 0.35; // Golden angle distribution
      const baseR = maxR * (0.18 + 0.52 * Math.random());

      const bx = Math.cos(th) * baseR;
      const bz = Math.sin(th) * baseR;

      // Length proportional to remaining tree radius at height p so lower needles are fuller
      const lenScale = (0.72 + (1 - p) * 0.85) * (0.75 + Math.random() * 0.55);
      // Outward splay angle + natural upward/drooping needle variation
      const outwardTilt = 0.88 + Math.random() * 0.55;

      needleData[i] = {
        p,
        x: bx,
        y,
        z: bz,
        ry: -th + Math.PI / 2,
        tilt: outwardTilt,
        roll: (Math.random() - 0.5) * 0.35,
        s: lenScale
      };

      // Initialize scaled to 0 for spiral growth
      dummy.position.set(bx, y, bz);
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      needleInst.setMatrixAt(i, dummy.matrix);
      needleInst.setColorAt(i, needlePalette[i % needlePalette.length]);
    }
    needleInst.instanceMatrix.needsUpdate = true;
    if (needleInst.instanceColor) needleInst.instanceColor.needsUpdate = true;
    treeGroup.add(needleInst);

    // Exact 6.5-turn Garland Curve from the Video Snippet!
    const turns = 6.5;
    function garlandPoint(p) {
      const r = radiusAt(p) + 0.13;
      const a = 2 * Math.PI * turns * p;
      return new THREE.Vector3(r * Math.sin(a), -2.75 + 5.85 * p, r * Math.cos(a));
    }

    // Glowing Golden Garland Tube + Twinkling Fairy Lights along garlandPoint(p)
    const garlandPts = [];
    for (let i = 0; i <= 220; i++) {
      garlandPts.push(garlandPoint(i / 220));
    }
    const garlandCurve = new THREE.CatmullRomCurve3(garlandPts);
    const garlandGeo = new THREE.TubeGeometry(garlandCurve, 220, 0.018, 5, false);
    const garlandMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.3
    });
    const garlandMesh = new THREE.Mesh(garlandGeo, garlandMat);
    treeGroup.add(garlandMesh);

    const garlandLights = [];
    const ledGeo = new THREE.SphereGeometry(0.036, 8, 8);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
    for (let i = 0; i < 96; i++) {
      const p = (i + 0.5) / 96;
      const pt = garlandPoint(p);
      const bulb = new THREE.Mesh(ledGeo, ledMat);
      bulb.position.copy(pt);
      bulb.scale.setScalar(0);
      treeGroup.add(bulb);

      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffd56b,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity: 0
        })
      );
      sp.position.copy(pt);
      sp.scale.set(0.46, 0.46, 1);
      treeGroup.add(sp);

      garlandLights.push({ p, bulb, sp, phase: i * 0.7 });
    }

    // Glossy Red, Gold, and White Ornaments (exact color trio from video!)
    const baubleColors = [0xdc2626, 0xfacc15, 0xf8fafc];
    const baubleGeo = new THREE.SphereGeometry(0.115, 18, 18);
    const baubles = [];
    for (let i = 0; i < 58; i++) {
      const p = 0.02 + (i / 58) * 0.9;
      const r = radiusAt(p) + 0.09;
      const th = i * 2.399963 + 0.5;
      const col = baubleColors[i % baubleColors.length];
      const bMat = new THREE.MeshStandardMaterial({
        color: col,
        roughness: 0.16,
        metalness: 0.52,
        emissive: col,
        emissiveIntensity: col === 0xf8fafc ? 0.15 : 0.18
      });
      const b = new THREE.Mesh(baubleGeo, bMat);
      b.position.set(Math.cos(th) * r, -2.72 + p * 5.8, Math.sin(th) * r);
      b.scale.setScalar(0);
      treeGroup.add(b);
      baubles.push({ p, mesh: b, size: 0.85 + (1 - p) * 0.4 });
    }

    // Crisp 5-Pointed Golden Star Topper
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
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2
    });
    starGeo.center();
    const starMesh = new THREE.Mesh(
      starGeo,
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 0.95,
        roughness: 0.25,
        metalness: 0.55
      })
    );
    starMesh.position.set(0, 3.35, 0);
    starMesh.scale.setScalar(0);
    treeGroup.add(starMesh);

    const starGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfde047,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0
      })
    );
    starGlow.position.set(0, 3.35, 0);
    starGlow.scale.set(2.3, 2.3, 1);
    treeGroup.add(starGlow);

    // Gift Boxes Placed Cleanly on the Snowy Base (including Hero Emerald Green & Red Gift Box!)
    const HERO_POS = new THREE.Vector3(1.55, -2.5, 2.28);
    const gifts = [];
    function addGiftBox(x, z, size, bodyHex, darkHex, ribbonHex, hiRibbonHex) {
      const group = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(size, size * 0.86, size),
        new THREE.MeshStandardMaterial({
          map: createGiftTexture(bodyHex, darkHex, ribbonHex, hiRibbonHex),
          roughness: 0.6
        })
      );
      box.position.set(0, (size * 0.86) / 2, 0);
      group.add(box);

      const bowMat = new THREE.MeshStandardMaterial({ color: ribbonHex, roughness: 0.4 });
      const bowL = new THREE.Mesh(new THREE.BoxGeometry(size * 0.34, size * 0.18, size * 0.22), bowMat);
      bowL.position.set(-size * 0.16, size * 0.86 + 0.04, 0);
      bowL.rotation.z = 0.25;
      group.add(bowL);

      const bowR = new THREE.Mesh(new THREE.BoxGeometry(size * 0.34, size * 0.18, size * 0.22), bowMat);
      bowR.position.set(size * 0.16, size * 0.86 + 0.04, 0);
      bowR.rotation.z = -0.25;
      group.add(bowR);

      group.position.set(x, -2.9, z);
      group.rotation.y = Math.atan2(x, z) * 0.2;
      group.scale.setScalar(0);
      treeGroup.add(group);
      gifts.push(group);
      return group;
    }

    addGiftBox(-2.05, 1.45, 0.72, "#dc2626", "#991b1b", "#facc15", "#fef08a");
    addGiftBox(-1.05, 2.32, 0.76, "#2563eb", "#1e3a8a", "#ffffff", "#e0f2fe");
    addGiftBox(0.22, 2.55, 0.68, "#d97706", "#92400e", "#ef4444", "#fca5a5");
    addGiftBox(-2.35, -0.9, 0.7, "#16a34a", "#14532d", "#facc15", "#fef08a");
    addGiftBox(2.4, 0.3, 0.72, "#dc2626", "#991b1b", "#22c55e", "#bbf7d0");
    // HERO EMERALD GREEN & RED GIFT BOX
    addGiftBox(HERO_POS.x, HERO_POS.z, 0.92, "#15803d", "#052e16", "#dc2626", "#f87171");

    const HERO_ANGLE = Math.atan2(HERO_POS.x, HERO_POS.z);

    /* ---- Resize Handler ---- */
    let portraitPullback = 1;
    function updateCameraAspect() {
      if (!renderer || !camera) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      portraitPullback = camera.aspect < 0.85 ? Math.min(1.85, 0.94 / Math.max(0.42, camera.aspect)) : 1;
    }
    updateCameraAspect();
    window.addEventListener("resize", updateCameraAspect);

    /* ---- Render Loop (12.8s Timeline) ---- */
    const MORPH_START = 3400;
    const BUILD_END = 7400;
    const ORBIT_END = 11000;
    const ZOOM_END = 12800;

    const bgBlack = new THREE.Color(0x000000);
    const bgTeal = new THREE.Color(0x041922);
    const tmpColor = new THREE.Color();

    function render(now) {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const elapsedSec = elapsed / 1000;

      const morphT = Math.min(1, Math.max(0, (elapsed - MORPH_START) / (BUILD_END - MORPH_START)));
      const orbitT = Math.min(1, Math.max(0, (elapsed - BUILD_END) / (ORBIT_END - BUILD_END)));
      const zoomT = Math.min(1, Math.max(0, (elapsed - ORBIT_END) / (ZOOM_END - ORBIT_END)));

      // Snowfall
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3 + 1] -= 0.018;
        if (sArr[i * 3 + 1] < -3.0) sArr[i * 3 + 1] = 8.0;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Phase 1 particle tree fades smoothly as Phase 2 sweeps upward
      const pFadeOut = morphT > 0 ? Math.max(0, 1 - easeInOutCubic(Math.min(1, morphT * 1.45))) : 1;
      particleGroup.visible = pFadeOut > 0.01;
      if (particleGroup.visible) {
        const posArr = particleGeo.attributes.position.array;
        for (let i = 0; i < pCount; i++) {
          const appear = Math.min(1, Math.max(0, (elapsedSec - pAppear[i]) / 0.4));
          const k = easeOutCubic(appear);
          posArr[i * 3] = pPositions[i * 3] * k;
          posArr[i * 3 + 1] = pPositions[i * 3 + 1] * k;
          posArr[i * 3 + 2] = pPositions[i * 3 + 2] * k;
        }
        particleGeo.attributes.position.needsUpdate = true;
        particleMat.opacity = pFadeOut;
        particleGroup.rotation.y = elapsedSec * 0.45;
      }

      // Phase 2+: Sweep 5,600 3D pine needles, garland, baubles, and star upward from p=0 -> p=1!
      if (morphT > 0) {
        treeGroup.visible = true;
        const buildProgress = easeInOutCubic(morphT);

        // Background & glowing snow floor reveal
        const bgBlend = easeOutCubic(Math.min(1, morphT * 1.6));
        tmpColor.copy(bgBlack).lerp(bgTeal, bgBlend);
        scene.background = tmpColor;
        snowFloor.material.opacity = 0.95 * bgBlend;
        ambientLight.intensity = 0.65 * bgBlend;
        keyLight.intensity = 1.25 * bgBlend;
        rimLight.intensity = 0.75 * bgBlend;
        underSnowBounce.intensity = 1.1 * bgBlend;

        // Grow 3D pine needles smoothly as spiral reaches height p
        for (let i = 0; i < NEEDLE_COUNT; i++) {
          const nd = needleData[i];
          const local = Math.min(1, Math.max(0, (buildProgress * 1.12 - nd.p) / 0.14));
          const sc = easeOutCubic(local) * nd.s;
          dummy.position.set(nd.x, nd.y, nd.z);
          dummy.rotation.set(0, nd.ry, 0);
          dummy.rotateX(nd.tilt);
          dummy.rotateZ(nd.roll);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          needleInst.setMatrixAt(i, dummy.matrix);
        }
        needleInst.instanceMatrix.needsUpdate = true;

        // Reveal golden garland tube progressively
        garlandGeo.setDrawRange(0, Math.floor(220 * 5 * 6 * buildProgress));

        // Reveal & twinkle garland lights
        for (let i = 0; i < garlandLights.length; i++) {
          const gl = garlandLights[i];
          const vis = buildProgress >= gl.p ? 1 : 0;
          const tw = 0.72 + 0.28 * Math.sin(now * 0.006 + gl.phase);
          gl.bulb.scale.setScalar(vis);
          gl.sp.material.opacity = vis * 0.85 * tw;
          const gs = 0.44 + 0.12 * tw;
          gl.sp.scale.set(gs, gs, 1);
        }

        // Pop in shiny red/gold/white baubles
        for (let i = 0; i < baubles.length; i++) {
          const b = baubles[i];
          const local = Math.min(1, Math.max(0, (buildProgress * 1.08 - b.p) / 0.12));
          b.mesh.scale.setScalar((local > 0 ? easeOutBack(local) : 0) * b.size);
        }

        // Pop in gifts on snow floor near end of build
        const giftT = Math.min(1, Math.max(0, (morphT - 0.55) / 0.35));
        const gScale = giftT > 0 ? easeOutBack(giftT) : 0;
        for (let i = 0; i < gifts.length; i++) {
          gifts[i].scale.setScalar(gScale);
        }

        // Pop in golden star right as build reaches top (morphT > 0.86)
        const starT = Math.min(1, Math.max(0, (morphT - 0.84) / 0.16));
        starMesh.scale.setScalar(starT > 0 ? easeOutBack(starT) : 0);
        starGlow.material.opacity = starT * 0.92;
        const sg = 2.2 + 0.28 * Math.sin(now * 0.004);
        starGlow.scale.set(sg, sg, 1);
      }

      starMesh.rotation.y = elapsedSec * 0.65;

      // Camera Choreography
      let camAngle = elapsedSec * 0.32;
      let camRadius = 9.8 * portraitPullback;
      let camY = 1.35;
      let lookX = 0;
      let lookY = 0.15;
      let lookZ = 0;

      if (orbitT > 0) {
        const oEase = easeInOutCubic(orbitT);
        const startAngle = (BUILD_END / 1000) * 0.32;
        const endAngle = Math.PI * 2 + HERO_ANGLE;
        camAngle = startAngle + (endAngle - startAngle) * oEase;
        const startR = 9.8 * portraitPullback;
        const midR = 6.4 * (1 + (portraitPullback - 1) * 0.45);
        camRadius = startR + (midR - startR) * oEase;
        camY = 1.35 - oEase * 2.25;
        lookX = HERO_POS.x * oEase * 0.48;
        lookY = 0.15 - oEase * 2.1;
        lookZ = HERO_POS.z * oEase * 0.48;
      }

      if (zoomT > 0) {
        const zEase = easeInOutCubic(zoomT);
        camAngle = Math.PI * 2 + HERO_ANGLE + zEase * 0.04;
        const midR = 6.4 * (1 + (portraitPullback - 1) * 0.45);
        camRadius = midR - zEase * (midR - 1.15);
        camY = -0.9 - zEase * 1.1;
        lookX = HERO_POS.x * (0.48 + 0.52 * zEase);
        lookY = -1.95 - zEase * 0.48;
        lookZ = HERO_POS.z * (0.48 + 0.52 * zEase);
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
