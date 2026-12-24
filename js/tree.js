/**
 * Stage 1: Cinematic WebGL Three.js Intro
 * Phase 1 (0.0s - 4.0s): 3D Particle Christmas Tree builds & sparkles on starry night sky.
 * Phase 2 (4.0s - 7.0s): Morphs seamlessly into a detailed Minecraft Voxel Christmas Tree
 *                        inside a warm wooden cabin (textured planks, rafters, snowy window,
 *                        red wool carpet, fairy lights, glowing ornaments & gifts).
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
     Procedural 16x16 Minecraft Pixel Textures
     ----------------------------------------- */
  function makePixelTexture(drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext("2d");
    drawFn(ctx);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    if (repeatX > 1 || repeatY > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    return tex;
  }

  function createSpruceLeafTexture() {
    const palette = ["#0f3c1e", "#134e28", "#165e32", "#1a6d3a", "#1e7c44", "#0c3118"];
    return makePixelTexture((ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const idx = (x * 7 + y * 13 + (x ^ y) * 3) % palette.length;
          ctx.fillStyle = palette[idx];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Very subtle tiny pine highlights (no giant white blocks!)
      ctx.fillStyle = "#2b8a4e";
      [[2, 3], [9, 5], [5, 11], [13, 12], [7, 2], [11, 9]].forEach(([px, py]) => {
        ctx.fillRect(px, py, 1, 1);
      });
    });
  }

  function createWoodPlankTexture(baseHex, darkHex, hiHex, rx = 1, ry = 1) {
    return makePixelTexture((ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 16, 16);
      // Plank seams every 4px
      ctx.fillStyle = darkHex;
      for (let y = 0; y < 16; y += 4) {
        ctx.fillRect(0, y, 16, 1);
      }
      // Vertical joint offsets
      ctx.fillRect(7, 1, 1, 3);
      ctx.fillRect(14, 5, 1, 3);
      ctx.fillRect(4, 9, 1, 3);
      ctx.fillRect(11, 13, 1, 3);
      // Subtle wood grain highlights
      ctx.fillStyle = hiHex;
      ctx.fillRect(2, 2, 3, 1);
      ctx.fillRect(9, 6, 4, 1);
      ctx.fillRect(6, 10, 5, 1);
      ctx.fillRect(1, 14, 4, 1);
    }, rx, ry);
  }

  function createCarpetTexture() {
    return makePixelTexture((ctx) => {
      const reds = ["#991b1b", "#b91c1c", "#a31d1d", "#7f1d1d"];
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = reds[(x * 3 + y * 5) % reds.length];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Gold trim border
      ctx.fillStyle = "#eab308";
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
    });
  }

  function createGiftTexture(bodyHex, darkHex, ribbonHex, hiRibbonHex) {
    return makePixelTexture((ctx) => {
      ctx.fillStyle = bodyHex;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = darkHex;
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      // Ribbon cross
      ctx.fillStyle = ribbonHex;
      ctx.fillRect(6, 0, 4, 16);
      ctx.fillRect(0, 6, 16, 4);
      ctx.fillStyle = hiRibbonHex;
      ctx.fillRect(7, 0, 1, 16);
      ctx.fillRect(0, 7, 16, 1);
    });
  }

  function createGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,245,210,0.85)");
    g.addColorStop(0.55, "rgba(255,210,120,0.28)");
    g.addColorStop(1, "rgba(255,200,100,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  /* -----------------------------------------
     Build Scene (Particles + Cabin + Minecraft Tree)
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
    renderer.toneMappingExposure = 1.12;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x0c0705, 0.025);

    camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 3.1, 9.4);
    camera.lookAt(0, 2.5, 0);

    // Subtle overlay for final zoom crossfade into Stage 2
    if (!fadeOverlayEl) {
      fadeOverlayEl = document.createElement("div");
      fadeOverlayEl.style.cssText =
        "position:fixed;inset:0;background:#157340;opacity:0;pointer-events:none;z-index:3;";
      canvasEl.parentElement.appendChild(fadeOverlayEl);
    }
    fadeOverlayEl.style.opacity = "0";

    const glowTex = createGlowTexture();

    /* ---- 1. AMBIENT STARRY SNOW PARTICLES ---- */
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
      size: 0.09,
      transparent: true,
      opacity: 0.75
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    scene.add(snowPoints);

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
    // Base ring (1500)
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
    // Pine body (4500)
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
    // Star (350)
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
    // Red garland + lights (850)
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
    // Start collapsed slightly so points pop in smoothly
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
    const particleMesh = new THREE.Points(particleGeo, particleMat);
    particleGroup.add(particleMesh);

    /* ---- 3. PHASE 2+: WARM WOODEN MINECRAFT CABIN + DETAILED TREE ---- */
    const cabinGroup = new THREE.Group();
    cabinGroup.visible = false;
    scene.add(cabinGroup);

    // Cabin Lighting
    const ambientLight = new THREE.AmbientLight(0xffe4b5, 0.0);
    scene.add(ambientLight);

    const warmHearthLight = new THREE.PointLight(0xffad5c, 0.0, 26, 1.4);
    warmHearthLight.position.set(1.5, 3.6, 2.2);
    scene.add(warmHearthLight);

    const treeTopLight = new THREE.PointLight(0xfde047, 0.0, 14, 1.5);
    treeTopLight.position.set(0, 6.2, 0);
    scene.add(treeTopLight);

    const windowLight = new THREE.PointLight(0xbae6fd, 0.0, 18, 1.4);
    windowLight.position.set(0, 4.0, -6.5);
    scene.add(windowLight);

    // Materials (all keep track for smooth fade-in!)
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
        map: createWoodPlankTexture("#8f5a2b", "#5c3616", "#a86e39", 10, 10),
        roughness: 0.88
      })
    );
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    cabinGroup.add(floorMesh);

    // Red Carpet under tree
    const carpetMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createCarpetTexture(),
        roughness: 0.92
      })
    );
    const carpetMesh = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 6.8), carpetMat);
    carpetMesh.position.set(0, 0.03, 0);
    cabinGroup.add(carpetMesh);

    // Cabin Walls (warm wooden logs/planks)
    const wallMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createWoodPlankTexture("#9c6332", "#693e1a", "#b57740", 6, 4),
        roughness: 0.86
      })
    );
    const wallSpecs = [
      { pos: [0, 4.5, -8.5], rot: [0, 0, 0] },
      { pos: [0, 4.5, 8.5], rot: [0, Math.PI, 0] },
      { pos: [-8.5, 4.5, 0], rot: [0, Math.PI / 2, 0] },
      { pos: [8.5, 4.5, 0], rot: [0, -Math.PI / 2, 0] }
    ];
    wallSpecs.forEach((ws) => {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 9.2), wallMat);
      w.position.set(...ws.pos);
      w.rotation.set(...ws.rot);
      cabinGroup.add(w);
    });

    // Dark Spruce Corner Pillars & A-Frame Roof Rafters
    const beamMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createWoodPlankTexture("#4e2c14", "#2d180a", "#63381a", 1, 4),
        roughness: 0.9
      })
    );
    [[-8.2, -8.2], [8.2, -8.2], [-8.2, 8.2], [8.2, 8.2]].forEach(([bx, bz]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 9.2, 0.7), beamMat);
      pillar.position.set(bx, 4.6, bz);
      cabinGroup.add(pillar);
    });
    // Sloped pitched roof & beams overhead
    const roofMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createWoodPlankTexture("#5e3618", "#3b200c", "#734420", 6, 4),
        roughness: 0.92,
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

    // Tall Gridded Snowy Cabin Window (matches video 00:00 & 00:06!)
    const windowGlowMat = regMat(new THREE.MeshBasicMaterial({ color: 0xe6f6ff }), 0.95);
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 5.4), windowGlowMat);
    winPane.position.set(0, 4.2, -8.42);
    cabinGroup.add(winPane);

    const winFrameMat = regMat(new THREE.MeshStandardMaterial({ color: 0x2a180d, roughness: 0.9 }));
    // Window frame & grid mullions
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

    // Wall Fairy Lights (warm amber points along walls)
    const wallLightSprites = [];
    for (let i = -3; i <= 3; i++) {
      [-8.3, 8.3].forEach((wz) => {
        const spMat = regMat(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xffd27d,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          }),
          0.72
        );
        const sp = new THREE.Sprite(spMat);
        sp.position.set(i * 2.1, 7.6 - Math.abs(i % 2) * 0.35, wz);
        sp.scale.set(0.55, 0.55, 1);
        cabinGroup.add(sp);
        wallLightSprites.push(sp);
      });
    }

    /* ---- 4. DETAILED MINECRAFT VOXEL CHRISTMAS TREE ---- */
    const mcTreeGroup = new THREE.Group();
    cabinGroup.add(mcTreeGroup);

    // Oak Trunk
    const trunkMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createWoodPlankTexture("#5c3618", "#3d220d", "#734620"),
        roughness: 0.92
      })
    );
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.35, 0.68), trunkMat);
    trunk.position.set(0, 0.68, 0);
    mcTreeGroup.add(trunk);

    // Instanced 16x16-textured Minecraft Spruce Leaf Blocks (~620 dense small cubes!)
    const leafPositions = [];
    const leafTint = [];
    const voxelSize = 0.44;
    const tiers = 21;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1); // 0 bottom -> 1 top
      const y = 0.72 + frac * 4.55;
      const tierBounce = 1 + 0.08 * Math.sin(frac * Math.PI * 10);
      const maxR = Math.pow(1 - frac, 0.88) * 2.28 * tierBounce + 0.14;
      const steps = Math.ceil(maxR / (voxelSize * 0.88));

      for (let ix = -steps; ix <= steps; ix++) {
        for (let iz = -steps; iz <= steps; iz++) {
          const px = ix * voxelSize * 0.88;
          const pz = iz * voxelSize * 0.88;
          const d = Math.hypot(px, pz);
          // Subtle bough scalloping around circumference
          const ang = Math.atan2(pz, px);
          const lobe = 1 + 0.09 * Math.sin(ang * 6 + t * 0.7);
          if (d > maxR * lobe) continue;
          // Skip hidden deep core cubes on wide lower layers
          if (frac < 0.72 && d < maxR * 0.45) continue;

          leafPositions.push([px, y, pz]);
          // Subtle natural spruce shading (no jarring white blocks)
          const shade = 0.78 + ((Math.abs(ix * 5 + iz * 7 + t * 3) % 5) / 5) * 0.36;
          leafTint.push(new THREE.Color(shade, shade * 1.04, shade * 0.96));
        }
      }
    }

    const leafMat = regMat(
      new THREE.MeshStandardMaterial({
        map: createSpruceLeafTexture(),
        roughness: 0.86
      })
    );
    const leafGeo = new THREE.BoxGeometry(voxelSize, voxelSize, voxelSize);
    const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafPositions.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < leafPositions.length; i++) {
      dummy.position.set(leafPositions[i][0], leafPositions[i][1], leafPositions[i][2]);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);
      leafInst.setColorAt(i, leafTint[i]);
    }
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    mcTreeGroup.add(leafInst);

    // Golden 3D Voxel Star + Warm Bloom Halo at Top
    const starMat = regMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    const starCenter = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.24), starMat);
    starCenter.position.set(0, 5.68, 0);
    mcTreeGroup.add(starCenter);

    const starV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.76, 0.18), starMat);
    starV.position.set(0, 5.68, 0);
    mcTreeGroup.add(starV);

    const starH = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.18), starMat);
    starH.position.set(0, 5.68, 0);
    mcTreeGroup.add(starH);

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
    starGlow.scale.set(2.3, 2.3, 1);
    mcTreeGroup.add(starGlow);

    // 48 Glowing Ornaments & Fairy Lights Nestled on the Pine Tree
    const ornColors = [0xfef08a, 0xef4444, 0xfff7ed, 0xfb923c, 0x38bdf8];
    const ornSprites = [];
    const ornGeo = new THREE.SphereGeometry(0.11, 10, 10);
    for (let i = 0; i < 48; i++) {
      const t = (i + 0.5) / 48;
      const y = 0.85 + t * 4.25;
      const r = Math.pow(1 - t, 0.88) * 2.28 + 0.16;
      const th = i * 2.39996;
      const ox = Math.cos(th) * r;
      const oz = Math.sin(th) * r;
      const col = ornColors[i % ornColors.length];

      const bulbMat = regMat(new THREE.MeshBasicMaterial({ color: col }));
      const bulb = new THREE.Mesh(ornGeo, bulbMat);
      bulb.position.set(ox, y, oz);
      mcTreeGroup.add(bulb);

      const spMat = regMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: col,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }),
        0.82
      );
      const sp = new THREE.Sprite(spMat);
      sp.position.set(ox, y, oz);
      sp.scale.set(0.68, 0.68, 1);
      mcTreeGroup.add(sp);
      ornSprites.push({ sp, phase: i * 0.7 });
    }

    // Gifts Arranged Neatly Around the Red Carpet (including Hero Green Gift Box!)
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

      // Cute Ribbon Bow on top
      const bowMat = regMat(new THREE.MeshStandardMaterial({ color: ribbonHex, roughness: 0.55 }));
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
    // HERO EMERALD GREEN & RED GIFT BOX (matches Stage 2!)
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
    const bgCabin = new THREE.Color(0x140b06);
    const tmpColor = new THREE.Color();

    function render(now) {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const elapsedSec = elapsed / 1000;

      const morphT = Math.min(1, Math.max(0, (elapsed - MORPH_START) / (MORPH_END - MORPH_START)));
      const orbitT = Math.min(1, Math.max(0, (elapsed - ORBIT_START) / (ORBIT_END - ORBIT_START)));
      const zoomT = Math.min(1, Math.max(0, (elapsed - ORBIT_END) / (ZOOM_END - ORBIT_END)));

      // Update snowfall
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        sArr[i * 3 + 1] -= 0.018;
        if (sArr[i * 3 + 1] < 0) sArr[i * 3 + 1] = 10;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Update Phase 1 particle assembly & fade out during Phase 2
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

      // Phase 2+: Fade in Warm Minecraft Cabin + Tree + Lights
      if (morphT > 0) {
        cabinGroup.visible = true;
        const mEase = easeInOutCubic(morphT);
        for (let i = 0; i < fadeMaterials.length; i++) {
          const m = fadeMaterials[i];
          m.opacity = mEase * m.userData.targetOpacity;
        }
        ambientLight.intensity = 0.58 * mEase;
        warmHearthLight.intensity = 2.2 * mEase;
        treeTopLight.intensity = 1.4 * mEase;
        windowLight.intensity = 1.1 * mEase;

        tmpColor.copy(bgDark).lerp(bgCabin, mEase);
        scene.background = tmpColor;
        snowMat.opacity = 0.75 * (1 - mEase * 0.72);
      }

      // Twinkle tree ornaments & star glow
      for (let i = 0; i < ornSprites.length; i++) {
        const o = ornSprites[i];
        const s = 0.58 + 0.18 * Math.sin(now * 0.005 + o.phase);
        o.sp.scale.set(s, s, 1);
      }
      const sg = 2.1 + 0.3 * Math.sin(now * 0.004);
      starGlow.scale.set(sg, sg, 1);

      // Camera Choreography:
      // Phase 1 & 2: Gentle front/slow rotate -> Phase 3: 3D Cabin Orbit -> Phase 4: Zoom into Hero Gift!
      let camAngle = elapsedSec * 0.35;
      let camRadius = 9.4;
      let camY = 3.1;
      let lookX = 0;
      let lookY = 2.55;
      let lookZ = 0;

      if (orbitT > 0) {
        const oEase = easeInOutCubic(orbitT);
        const startAngle = (ORBIT_START / 1000) * 0.35;
        const endAngle = Math.PI * 2 + HERO_ANGLE; // Complete scenic cabin sweep & align onto Hero Gift!
        camAngle = startAngle + (endAngle - startAngle) * oEase;
        camRadius = 9.4 - oEase * 3.1;
        camY = 3.1 - oEase * 1.25;
        lookX = HERO_POS.x * oEase * 0.45;
        lookY = 2.55 - oEase * 1.55;
        lookZ = HERO_POS.z * oEase * 0.45;
      }

      if (zoomT > 0) {
        const zEase = easeInOutCubic(zoomT);
        camAngle = Math.PI * 2 + HERO_ANGLE + zEase * 0.05;
        const targetDist = 6.3 - zEase * 5.25;
        camRadius = targetDist;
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

      // Final emerald veil right as camera reaches Hero Gift Box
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
