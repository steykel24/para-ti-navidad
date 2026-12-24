/**
 * Main controller for all stages, illustrations, snow backdrop, and interactions.
 */
(function () {
  const cfg = window.GIFT_CONFIG;

  const stageTree = document.getElementById("stage-tree");
  const stageUnwrap = document.getElementById("stage-unwrap");
  const stageWinter = document.getElementById("stage-winter");
  const audioControl = document.getElementById("audioControl");
  const audioToggle = document.getElementById("audioToggle");
  const volumeSlider = document.getElementById("volumeSlider");
  const volumeIcon = document.getElementById("volumeIcon");
  const skipTreeBtn = document.getElementById("skipTreeBtn");
  const bowContainer = document.getElementById("bowContainer");

  const winterViews = {
    pick: document.getElementById("view-pick"),
    snowglobe: document.getElementById("view-snowglobe"),
    wishjar: document.getElementById("view-wishjar"),
    letter: document.getElementById("view-letter")
  };

  let treeAutoTimer = null;
  let winterSnowAnim = null;
  let unwrapSparkleAnim = null;
  let currentStage = "tree";

  /* -----------------------------------------
     1. SVG Factories (Gift Boxes, Pines, Sample Memories)
     ----------------------------------------- */
  function createChristmasChestSVG(variant) {
    const isGreen = variant === "green";
    const bodyMain = isGreen ? "#15803d" : "#dc2626";
    const bodyDark = isGreen ? "#14532d" : "#b91c1c";
    const lidMain = isGreen ? "#16a34a" : "#ef4444";
    const ribbonMain = isGreen ? "#dc2626" : "#16a34a";
    const ribbonHi = isGreen ? "#f87171" : "#22c55e";
    const border = isGreen ? "#052e16" : "#7f1d1d";

    return `
      <svg viewBox="0 0 180 175" xmlns="http://www.w3.org/2000/svg">
        <!-- Minecraft Christmas Chest Base -->
        <rect x="24" y="70" width="132" height="90" rx="6" fill="${bodyMain}" stroke="${border}" stroke-width="3"/>
        <!-- Subtle wooden pixel shading at bottom -->
        <rect x="26" y="146" width="128" height="12" rx="3" fill="${bodyDark}" opacity="0.55"/>
        <!-- Horizontal Ribbon Band -->
        <rect x="25" y="106" width="130" height="18" fill="${ribbonMain}"/>
        <!-- Vertical Ribbon Band -->
        <rect x="78" y="70" width="24" height="90" fill="${ribbonMain}"/>
        <rect x="82" y="70" width="6" height="90" fill="${ribbonHi}" opacity="0.45"/>

        <!-- Minecraft Chest Lid -->
        <rect x="20" y="42" width="140" height="34" rx="5" fill="${lidMain}" stroke="${border}" stroke-width="3"/>
        <rect x="20" y="71" width="140" height="6" fill="#000000" opacity="0.16"/>
        <!-- Ribbon on Lid -->
        <rect x="78" y="42" width="24" height="34" fill="${ribbonMain}"/>
        <rect x="82" y="42" width="6" height="34" fill="${ribbonHi}" opacity="0.45"/>

        <!-- Pixel Festive Bow on Top -->
        <rect x="52" y="28" width="28" height="14" rx="3" fill="${ribbonMain}" stroke="${border}" stroke-width="2.5"/>
        <rect x="100" y="28" width="28" height="14" rx="3" fill="${ribbonMain}" stroke="${border}" stroke-width="2.5"/>
        <rect x="79" y="26" width="22" height="18" rx="3" fill="${ribbonHi}" stroke="${border}" stroke-width="2.5"/>

        <!-- Classic Golden Chest Latch -->
        <rect x="80" y="64" width="20" height="22" rx="3" fill="#fde047" stroke="#854d0e" stroke-width="2.5"/>
        <rect x="86" y="71" width="8" height="8" fill="#ca8a04"/>
      </svg>
    `;
  }

  function createPineSVG(shade) {
    return `
      <svg viewBox="0 0 60 72" class="pine-tree-unit" xmlns="http://www.w3.org/2000/svg">
        <!-- Voxel Snowy Taiga Pine -->
        <rect x="22" y="6" width="16" height="12" fill="${shade}" />
        <rect x="22" y="6" width="16" height="4" fill="#ffffff" />
        <rect x="14" y="18" width="32" height="14" fill="${shade}" />
        <rect x="14" y="18" width="32" height="4" fill="#ffffff" />
        <rect x="8" y="32" width="44" height="16" fill="${shade}" />
        <rect x="8" y="32" width="44" height="4" fill="#ffffff" />
        <rect x="4" y="48" width="52" height="16" fill="${shade}" />
        <rect x="4" y="48" width="52" height="4" fill="#ffffff" />
        <rect x="24" y="64" width="12" height="8" fill="#78350f" />
      </svg>
    `;
  }

  /* -----------------------------------------
     2. Populate Configurable Content
     ----------------------------------------- */
  function hydrateContent() {
    const unwrapTagEl = document.getElementById("unwrapTagText");
    if (unwrapTagEl && cfg.unwrapTag) unwrapTagEl.textContent = cfg.unwrapTag;
    document.getElementById("unwrapPromptText").textContent = cfg.unwrapPrompt;
    document.getElementById("pickGiftText").textContent = cfg.pickGiftTitle;
    document.getElementById("globePlaque").textContent = cfg.snowGlobePlaque;
    document.getElementById("playlistTitle").textContent = cfg.playlistTitle;
    document.getElementById("wishJarTitle").textContent = cfg.wishJarTitle;
    document.getElementById("wishJarSubtitle").textContent = cfg.wishJarSubtitle;
    const jarTag = document.getElementById("jarTagText");
    if (jarTag) jarTag.textContent = cfg.wishJarTag || "Para ti ♡";

    if (cfg.giftLabels) {
      document.querySelectorAll("[data-gift-label]").forEach((el) => {
        const key = el.dataset.giftLabel;
        if (cfg.giftLabels[key]) el.textContent = cfg.giftLabels[key];
      });
    }

    // Pine tree header row
    const pineRow = document.getElementById("pineRow");
    const shades = ["#166534", "#15803d", "#14532d", "#15803d"];
    let pinesHtml = "";
    for (let i = 0; i < 16; i++) {
      pinesHtml += createPineSVG(shades[i % shades.length]);
    }
    pineRow.innerHTML = pinesHtml;

    // 3 Minecraft Christmas Chests (Red, Green, Red)
    const variants = ["red", "green", "red"];
    document.querySelectorAll(".gift-svg-holder").forEach((holder, idx) => {
      holder.innerHTML = createChristmasChestSVG(variants[idx % variants.length]);
    });

    // Snow Globe Bubbles
    cfg.snowGlobeBubbles.forEach((b) => {
      const el = document.getElementById(`bubble-${b.position}`);
      if (el) el.textContent = b.text;
    });

    // Track List
    const trackList = document.getElementById("trackList");
    trackList.innerHTML = cfg.tracks
      .map(
        (t, idx) => `
      <div class="track-row" data-track-idx="${idx}">
        <div class="track-main">
          <span class="track-num">${idx + 1}</span>
          <span class="track-text">${t.title} <span class="track-artist">· ${t.artist}</span></span>
        </div>
        <span class="track-dur">${t.duration}</span>
      </div>
    `
      )
      .join("");

    // Initialize first Wish Jar message
    renderWishMessage(0, false);

    // Letter Lines & Signature
    const letterContainer = document.getElementById("letterContent");
    letterContainer.innerHTML = cfg.letterLines
      .map((line) => `<p class="letter-line">${line}</p>`)
      .join("");
    const sigEl = document.getElementById("letterSignature");
    if (sigEl) sigEl.textContent = cfg.letterSignature || "";
  }

  /* -----------------------------------------
     Sparkle & Pixel Heart Burst Effect
     ----------------------------------------- */
  const sparkleLayer = document.getElementById("sparkleLayer");
  function spawnSparkleBurst(cx, cy, count = 12) {
    if (!sparkleLayer) return;
    const symbols = ["✦", "♡", "★", "❄", "✧"];
    const colors = ["#e11d48", "#facc15", "#38bdf8", "#4ade80", "#fb7185"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "sparkle-particle";
      el.textContent = symbols[i % symbols.length];
      el.style.color = colors[i % colors.length];
      el.style.left = `${cx}px`;
      el.style.top = `${cy}px`;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 36 + Math.random() * 58;
      el.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
      el.style.setProperty("--ty", `${Math.sin(angle) * dist - 14}px`);
      sparkleLayer.appendChild(el);
      setTimeout(() => el.remove(), 880);
    }
  }

  /* -----------------------------------------
     3. Stage & View Navigation
     ----------------------------------------- */
  function setStage(name) {
    currentStage = name;
    stageTree.classList.toggle("active", name === "tree");
    stageUnwrap.classList.toggle("active", name === "unwrap");
    stageWinter.classList.toggle("active", name === "winter");

    if (name === "tree") {
      window.ParticleTreeScene.start(document.getElementById("treeCanvas"), advanceFromTree);
      stopWinterSnow();
      audioControl.classList.remove("hidden");
      audioControl.classList.add("on-dark-stage");
    } else {
      window.ParticleTreeScene.stop();
      audioControl.classList.remove("hidden");
      audioControl.classList.remove("on-dark-stage");
    }

    if (name === "unwrap") {
      startUnwrapSparkles();
      const st = window.GiftAudio.getState();
      if (st.isPlaying) {
        window.GiftAudio.rampTo(0.75, 1200);
      }
    } else {
      stopUnwrapSparkles();
    }

    if (name === "winter") {
      startWinterSnow();
    } else {
      stopWinterSnow();
    }
  }

  function setWinterView(viewName) {
    Object.keys(winterViews).forEach((key) => {
      winterViews[key].classList.toggle("active", key === viewName);
    });

    if (viewName === "snowglobe") {
      window.SnowGlobeScene.start(document.getElementById("globeCanvas"));
    } else {
      window.SnowGlobeScene.stop();
    }

    if (viewName === "wishjar") {
      animateWishJarIntro();
    }

    if (viewName === "letter") {
      animateLetter();
    }
  }

  /* -----------------------------------------
     4. Stage 1 -> Stage 2 Transition
     ----------------------------------------- */
  function advanceFromTree() {
    if (currentStage !== "tree") return;
    clearTimeout(treeAutoTimer);
    setStage("unwrap");
  }

  stageTree.addEventListener("click", () => {
    const st = window.GiftAudio.getState();
    if (!st.isPlaying) {
      window.GiftAudio.setRampFactor(0.35);
      window.GiftAudio.play(0).then((ok) => {
        if (ok) window.GiftAudio.rampTo(0.75, 1200);
      });
    } else {
      window.GiftAudio.rampTo(0.75, 1000);
    }
    advanceFromTree();
  });

  skipTreeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const st = window.GiftAudio.getState();
    if (!st.isPlaying) {
      window.GiftAudio.setRampFactor(0.35);
      window.GiftAudio.play(0).then((ok) => {
        if (ok) window.GiftAudio.rampTo(0.75, 1200);
      });
    } else {
      window.GiftAudio.rampTo(0.75, 1000);
    }
    advanceFromTree();
  });

  /* -----------------------------------------
     5. Stage 2: Pull / Click Ribbon to Unwrap
     ----------------------------------------- */
  let isUnwrapping = false;
  let dragStart = null;

  function triggerUnwrap() {
    if (isUnwrapping || currentStage !== "unwrap") return;
    isUnwrapping = true;
    const state = window.GiftAudio.getState();
    if (!state.isPlaying) {
      window.GiftAudio.setRampFactor(0.35);
      window.GiftAudio.play(0).then((ok) => {
        if (ok) window.GiftAudio.rampTo(1.0, 1600);
      });
    } else {
      window.GiftAudio.rampTo(1.0, 1400);
    }
    stageUnwrap.classList.add("unwrapped");
    spawnSparkleBurst(window.innerWidth / 2, window.innerHeight / 2, 16);
    setTimeout(() => {
      setStage("winter");
      setWinterView("pick");
    }, 680);
  }

  bowContainer.addEventListener("pointerdown", (e) => {
    dragStart = { x: e.clientX, y: e.clientY };
    bowContainer.setPointerCapture(e.pointerId);
  });

  bowContainer.addEventListener("pointermove", (e) => {
    if (!dragStart || isUnwrapping) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    const dist = Math.hypot(dx, dy);
    bowContainer.style.transform = `translate(calc(-50% + ${dx * 0.35}px), calc(-35% + ${dy * 0.35}px)) scale(1.06)`;
    if (dist > 38) {
      dragStart = null;
      bowContainer.style.transform = "";
      triggerUnwrap();
    }
  });

  bowContainer.addEventListener("pointerup", () => {
    if (!dragStart) return;
    dragStart = null;
    bowContainer.style.transform = "";
    triggerUnwrap();
  });

  bowContainer.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerUnwrap();
    }
  });

  /* -----------------------------------------
     6. Stage 3 & 4 Interactions
     ----------------------------------------- */
  document.querySelectorAll(".gift-box-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const target = btn.dataset.gift;
      btn.classList.add("opened");
      const rect = btn.getBoundingClientRect();
      spawnSparkleBurst(
        e.clientX || rect.left + rect.width / 2,
        e.clientY || rect.top + rect.height / 2,
        10
      );
      setWinterView(target);
    });
  });

  document.querySelectorAll(".back-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      setWinterView(btn.dataset.back || "pick");
    });
  });

  // Interactive Snow Globe Shake
  const globeWrapper = document.getElementById("globeWrapper");
  globeWrapper.addEventListener("click", (e) => {
    globeWrapper.classList.remove("shaking");
    void globeWrapper.offsetWidth; // Reflow to restart animation
    globeWrapper.classList.add("shaking");
    window.SnowGlobeScene.shake();
    const rect = globeWrapper.getBoundingClientRect();
    spawnSparkleBurst(
      e.clientX || rect.left + rect.width / 2,
      e.clientY || rect.top + rect.height * 0.35,
      10
    );
  });

  // Music Player Controls
  const playPauseBtn = document.getElementById("playPauseBtn");
  const prevTrackBtn = document.getElementById("prevTrackBtn");
  const nextTrackBtn = document.getElementById("nextTrackBtn");
  const progressBarFill = document.getElementById("progressBarFill");

  playPauseBtn.addEventListener("click", () => window.GiftAudio.toggle());
  prevTrackBtn.addEventListener("click", () => window.GiftAudio.prev());
  nextTrackBtn.addEventListener("click", () => window.GiftAudio.next());

  audioToggle.addEventListener("click", () => {
    const st = window.GiftAudio.getState();
    if (!st.isPlaying && currentStage === "tree") {
      window.GiftAudio.setRampFactor(0.15);
      window.GiftAudio.play(st.currentTrackIndex).then((ok) => {
        if (ok) window.GiftAudio.rampTo(0.65, 8500);
      });
    } else {
      window.GiftAudio.toggle();
    }
  });

  if (volumeSlider) {
    const paintVolumeTrack = (val) => {
      const pct = Math.round(val * 100);
      volumeSlider.style.background = `linear-gradient(90deg, #be185d ${pct}%, #e2e8f0 ${pct}%)`;
      if (volumeIcon) {
        volumeIcon.textContent = val <= 0.01 ? "🔇" : val < 0.45 ? "🔉" : "🔊";
      }
    };
    paintVolumeTrack(Number(volumeSlider.value));
    volumeSlider.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      window.GiftAudio.setVolume(val);
      paintVolumeTrack(val);
    });
  }

  document.getElementById("trackList").addEventListener("click", (e) => {
    const row = e.target.closest(".track-row");
    if (!row) return;
    const idx = Number(row.dataset.trackIdx);
    window.GiftAudio.play(idx);
  });

  const musicCard = document.querySelector(".music-card");
  window.GiftAudio.onUpdate(({ isPlaying, autoplayBlocked, currentTrackIndex, progressPct }) => {
    playPauseBtn.textContent = isPlaying ? "⏸" : "▶";
    audioToggle.classList.toggle("muted", !isPlaying);
    audioToggle.classList.toggle("needs-tap", !isPlaying && !!autoplayBlocked);
    audioToggle.querySelector(".audio-label").textContent = isPlaying
      ? "Sonando"
      : autoplayBlocked
      ? "Activar música"
      : "Pausado";
    progressBarFill.style.width = `${progressPct.toFixed(1)}%`;
    if (musicCard) musicCard.classList.toggle("playing", isPlaying);

    document.querySelectorAll(".track-row").forEach((row, idx) => {
      row.classList.toggle("active", idx === currentTrackIndex);
    });
  });

  /* -----------------------------------------
     7. Wish Jar Interactive Draw
     ----------------------------------------- */
  let wishIndex = 0;
  const wishJarBtn = document.getElementById("wishJarBtn");
  const nextWishBtn = document.getElementById("nextWishBtn");
  const wishNoteCard = document.getElementById("wishNoteCard");
  const wishNoteText = document.getElementById("wishNoteText");
  const wishCounter = document.getElementById("wishCounter");
  const floatingPaper = document.getElementById("floatingPaper");

  function renderWishMessage(idx, animate) {
    const messages = cfg.wishMessages || [];
    if (!messages.length) return;
    wishIndex = (idx + messages.length) % messages.length;

    const updateDOM = () => {
      wishCounter.textContent = `Mensaje ${wishIndex + 1} de ${messages.length}`;
      wishNoteText.textContent = messages[wishIndex];
      wishNoteCard.classList.remove("swap");
    };

    if (!animate) {
      updateDOM();
      return;
    }

    // Shake jar & pop paper out
    wishJarBtn.classList.remove("shaking");
    floatingPaper.classList.remove("pop");
    void wishJarBtn.offsetWidth;
    wishJarBtn.classList.add("shaking");
    floatingPaper.classList.add("pop");

    wishNoteCard.classList.add("swap");
    setTimeout(updateDOM, 220);
  }

  function animateWishJarIntro() {
    renderWishMessage(wishIndex, false);
  }

  wishJarBtn.addEventListener("click", (e) => {
    const rect = wishJarBtn.getBoundingClientRect();
    spawnSparkleBurst(rect.left + rect.width / 2, rect.top + 48, 12);
    renderWishMessage(wishIndex + 1, true);
  });

  nextWishBtn.addEventListener("click", (e) => {
    const rect = wishJarBtn.getBoundingClientRect();
    spawnSparkleBurst(rect.left + rect.width / 2, rect.top + 48, 10);
    renderWishMessage(wishIndex + 1, true);
  });

  /* -----------------------------------------
     8. Letter Line-by-Line Reveal
     ----------------------------------------- */
  function animateLetter() {
    const lines = document.querySelectorAll("#letterContent .letter-line");
    const sigEl = document.getElementById("letterSignature");
    lines.forEach((line) => line.classList.remove("visible"));
    if (sigEl) sigEl.classList.remove("visible");

    lines.forEach((line, idx) => {
      setTimeout(() => {
        line.classList.add("visible");
      }, 160 + idx * 170);
    });

    if (sigEl) {
      setTimeout(() => {
        sigEl.classList.add("visible");
      }, 220 + lines.length * 170);
    }
  }

  /* -----------------------------------------
     9. Winter Ambient Snow Canvas
     ----------------------------------------- */
  function startWinterSnow() {
    const canvas = document.getElementById("winterSnowCanvas");
    const ctx = canvas.getContext("2d");
    const flakes = [];

    function resizeSnow() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resizeSnow();
    window.addEventListener("resize", resizeSnow);

    for (let i = 0; i < 65; i++) {
      flakes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 1.5 + Math.random() * 3,
        vy: 0.45 + Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 0.45
      });
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy;
        f.x += f.vx;
        if (f.y > canvas.height) {
          f.y = -6;
          f.x = Math.random() * canvas.width;
        }
        if (f.x < 0) f.x = canvas.width;
        if (f.x > canvas.width) f.x = 0;

        const sz = f.r * 1.9;
        ctx.fillRect(f.x - sz / 2, f.y - sz / 2, sz, sz);
      }
      winterSnowAnim = requestAnimationFrame(draw);
    }

    if (winterSnowAnim) cancelAnimationFrame(winterSnowAnim);
    winterSnowAnim = requestAnimationFrame(draw);
  }

  function stopWinterSnow() {
    if (winterSnowAnim) {
      cancelAnimationFrame(winterSnowAnim);
      winterSnowAnim = null;
    }
  }

  function startUnwrapSparkles() {
    const canvas = document.getElementById("unwrapCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const glints = [];

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();

    for (let i = 0; i < 42; i++) {
      glints.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: 2 + Math.random() * 2.5,
        vy: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        gold: i % 3 === 0
      });
    }

    function draw(now) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < glints.length; i++) {
        const g = glints[i];
        g.y += g.vy;
        if (g.y > canvas.height + 6) {
          g.y = -6;
          g.x = Math.random() * canvas.width;
        }
        const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(now * 0.004 + g.phase));
        ctx.fillStyle = g.gold
          ? `rgba(253, 224, 71, ${alpha})`
          : `rgba(255, 255, 255, ${alpha * 0.8})`;
        ctx.fillRect(g.x, g.y, g.size, g.size);
      }
      unwrapSparkleAnim = requestAnimationFrame(draw);
    }

    if (unwrapSparkleAnim) cancelAnimationFrame(unwrapSparkleAnim);
    unwrapSparkleAnim = requestAnimationFrame(draw);
  }

  function stopUnwrapSparkles() {
    if (unwrapSparkleAnim) {
      cancelAnimationFrame(unwrapSparkleAnim);
      unwrapSparkleAnim = null;
    }
  }

  /* -----------------------------------------
     10. Boot (Start low-volume intro music fade-in)
     ----------------------------------------- */
  hydrateContent();
  setStage("tree");

  // Start softly (12% of normal volume) and ramp smoothly up during tree intro;
  // reaches full normal volume (100% of target) when the ribbon is pulled!
  window.GiftAudio.setRampFactor(0.12);
  window.GiftAudio.play(0).then((ok) => {
    if (ok) {
      window.GiftAudio.rampTo(0.55, 11500);
    }
  });
})();
