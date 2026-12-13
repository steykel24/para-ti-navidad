/**
 * Main controller for all stages, illustrations, snow backdrop, and interactions.
 */
(function () {
  const cfg = window.GIFT_CONFIG;

  const stageTree = document.getElementById("stage-tree");
  const stageUnwrap = document.getElementById("stage-unwrap");
  const stageWinter = document.getElementById("stage-winter");
  const audioToggle = document.getElementById("audioToggle");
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
  let currentStage = "tree";

  /* -----------------------------------------
     1. SVG Factories (Gift Boxes, Pines, Sample Memories)
     ----------------------------------------- */
  function createStripedGiftSVG() {
    const uid = "g" + Math.random().toString(36).slice(2, 7);
    return `
      <svg viewBox="0 0 180 175" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="stripes-${uid}" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <rect width="11" height="22" fill="#dc2626"/>
            <rect x="11" width="11" height="22" fill="#ffffff"/>
          </pattern>
        </defs>
        <!-- Box Body -->
        <rect x="24" y="64" width="132" height="96" rx="8" fill="url(#stripes-${uid})" stroke="#b91c1c" stroke-width="2.5"/>
        <!-- Center Green Vertical Ribbon -->
        <rect x="78" y="64" width="24" height="96" fill="#15803d"/>
        <rect x="82" y="64" width="6" height="96" fill="#22c55e" opacity="0.45"/>
        <!-- Box Lid -->
        <rect x="16" y="42" width="148" height="28" rx="6" fill="url(#stripes-${uid})" stroke="#b91c1c" stroke-width="2.5"/>
        <rect x="16" y="62" width="148" height="7" fill="#000" opacity="0.1"/>
        <!-- Green Ribbon on Lid -->
        <rect x="78" y="42" width="24" height="28" fill="#16a34a"/>
        <!-- Green Satin Bow -->
        <path d="M90 42 C66 8, 28 14, 34 38 C38 52, 68 48, 90 44 Z" fill="#16a34a" stroke="#14532d" stroke-width="2"/>
        <path d="M90 42 C114 8, 152 14, 146 38 C142 52, 112 48, 90 44 Z" fill="#16a34a" stroke="#14532d" stroke-width="2"/>
        <path d="M84 44 L66 70 L78 66 L88 46 Z" fill="#15803d"/>
        <path d="M96 44 L114 70 L102 66 L92 46 Z" fill="#15803d"/>
        <rect x="81" y="32" width="18" height="16" rx="6" fill="#22c55e" stroke="#14532d" stroke-width="2"/>
      </svg>
    `;
  }

  function createPineSVG(shade) {
    return `
      <svg viewBox="0 0 60 72" class="pine-tree-unit" xmlns="http://www.w3.org/2000/svg">
        <polygon points="30,4 12,30 48,30" fill="${shade}" />
        <polygon points="30,18 8,48 52,48" fill="${shade}" />
        <polygon points="30,34 4,66 56,66" fill="${shade}" />
        <rect x="26" y="64" width="8" height="8" fill="#78350f" />
      </svg>
    `;
  }

  /* -----------------------------------------
     2. Populate Configurable Content
     ----------------------------------------- */
  function hydrateContent() {
    document.getElementById("unwrapPromptText").textContent = cfg.unwrapPrompt;
    document.getElementById("pickGiftText").textContent = cfg.pickGiftTitle;
    document.getElementById("globePlaque").textContent = cfg.snowGlobePlaque;
    document.getElementById("playlistTitle").textContent = cfg.playlistTitle;
    document.getElementById("wishJarTitle").textContent = cfg.wishJarTitle;
    document.getElementById("wishJarSubtitle").textContent = cfg.wishJarSubtitle;
    const jarTag = document.getElementById("jarTagText");
    if (jarTag) jarTag.textContent = cfg.wishJarTag || "Para ti ♡";

    // Pine tree header row
    const pineRow = document.getElementById("pineRow");
    const shades = ["#166534", "#15803d", "#14532d", "#15803d"];
    let pinesHtml = "";
    for (let i = 0; i < 16; i++) {
      pinesHtml += createPineSVG(shades[i % shades.length]);
    }
    pineRow.innerHTML = pinesHtml;

    // 3 Gift Boxes
    document.querySelectorAll(".gift-svg-holder").forEach((holder) => {
      holder.innerHTML = createStripedGiftSVG();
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

    // Letter Lines
    const letterContainer = document.getElementById("letterContent");
    letterContainer.innerHTML = cfg.letterLines
      .map((line) => `<p class="letter-line">${line}</p>`)
      .join("");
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
      window.ParticleTreeScene.start(document.getElementById("treeCanvas"));
      stopWinterSnow();
      audioToggle.classList.add("hidden");
    } else {
      window.ParticleTreeScene.stop();
      audioToggle.classList.remove("hidden");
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
    window.GiftAudio.play(0);
    advanceFromTree();
  });

  skipTreeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    window.GiftAudio.play(0);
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
      window.GiftAudio.play(0);
    }
    stageUnwrap.classList.add("unwrapped");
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
    bowContainer.style.transform = `translate(calc(-50% + ${dx * 0.35}px), calc(-44% + ${dy * 0.35}px)) scale(1.06)`;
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
    btn.addEventListener("click", () => {
      const target = btn.dataset.gift;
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
  globeWrapper.addEventListener("click", () => {
    globeWrapper.classList.remove("shaking");
    void globeWrapper.offsetWidth; // Reflow to restart animation
    globeWrapper.classList.add("shaking");
    window.SnowGlobeScene.shake();
  });

  // Music Player Controls
  const playPauseBtn = document.getElementById("playPauseBtn");
  const prevTrackBtn = document.getElementById("prevTrackBtn");
  const nextTrackBtn = document.getElementById("nextTrackBtn");
  const progressBarFill = document.getElementById("progressBarFill");

  playPauseBtn.addEventListener("click", () => window.GiftAudio.toggle());
  prevTrackBtn.addEventListener("click", () => window.GiftAudio.prev());
  nextTrackBtn.addEventListener("click", () => window.GiftAudio.next());

  audioToggle.addEventListener("click", () => window.GiftAudio.toggle());

  document.getElementById("trackList").addEventListener("click", (e) => {
    const row = e.target.closest(".track-row");
    if (!row) return;
    const idx = Number(row.dataset.trackIdx);
    window.GiftAudio.play(idx);
  });

  window.GiftAudio.onUpdate(({ isPlaying, currentTrackIndex, progressPct }) => {
    playPauseBtn.textContent = isPlaying ? "⏸" : "▶";
    audioToggle.classList.toggle("muted", !isPlaying);
    audioToggle.querySelector(".audio-label").textContent = isPlaying ? "Sonando" : "Pausado";
    progressBarFill.style.width = `${progressPct.toFixed(1)}%`;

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

  wishJarBtn.addEventListener("click", () => {
    renderWishMessage(wishIndex + 1, true);
  });

  nextWishBtn.addEventListener("click", () => {
    renderWishMessage(wishIndex + 1, true);
  });

  /* -----------------------------------------
     8. Letter Line-by-Line Reveal
     ----------------------------------------- */
  function animateLetter() {
    const lines = document.querySelectorAll("#letterContent .letter-line");
    lines.forEach((line) => line.classList.remove("visible"));
    lines.forEach((line, idx) => {
      setTimeout(() => {
        line.classList.add("visible");
      }, 160 + idx * 170);
    });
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

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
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

  /* -----------------------------------------
     10. Boot
     ----------------------------------------- */
  hydrateContent();
  setStage("tree");
  treeAutoTimer = setTimeout(advanceFromTree, cfg.treeAutoAdvanceMs || 9000);
})();
