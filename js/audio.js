/**
 * Lightweight Audio Player:
 * - Plays custom MP3 files if `track.src` is set in config.js.
 * - Otherwise synthesizes warm cozy Christmas music-box melodies via Web Audio API.
 */
window.GiftAudio = (function () {
  let audioCtx = null;
  let htmlAudio = null;
  let loadedSrc = "";
  let isPlaying = false;
  let autoplayBlocked = false;
  let currentTrackIndex = 0;
  let volume = 0.75;
  let rampFactor = 1.0;
  let rampTimer = null;
  let stepTimer = null;
  let progressTimer = null;
  let stepIndex = 0;
  let trackStartTime = 0;
  let onUpdateCb = null;

  // Cozy festive melodies (MIDI note numbers, 0 = rest)
  const MELODIES = {
    snowman: {
      tempoMs: 420,
      notes: [
        67, 67, 69, 67, 64, 0,
        67, 67, 69, 67, 62, 0,
        65, 65, 67, 65, 64, 60,
        62, 64, 65, 64, 62, 0
      ]
    },
    wonderful: {
      tempoMs: 390,
      notes: [
        67, 69, 71, 72, 74, 71, 67, 0,
        64, 66, 67, 69, 71, 67, 64, 0,
        69, 71, 72, 74, 76, 74, 72, 71
      ]
    },
    fairytale: {
      tempoMs: 430,
      notes: [
        60, 64, 67, 69, 67, 64, 62, 0,
        62, 65, 69, 71, 69, 65, 64, 0,
        60, 64, 67, 72, 71, 69, 67, 0
      ]
    }
  };

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playChimeNote(freq) {
    if (!audioCtx || audioCtx.state !== "running") return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const sub = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    sub.type = "triangle";
    sub.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    const peakGain = Math.max(0.0002, 0.07 * volume * rampFactor);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    const subGain = audioCtx.createGain();
    subGain.gain.value = 0.2;

    osc.connect(gain);
    sub.connect(subGain);
    subGain.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.75);
    sub.stop(now + 0.75);
  }

  function getTracks() {
    return (window.GIFT_CONFIG && window.GIFT_CONFIG.tracks) || [];
  }

  function applyEffectiveVolume() {
    const eff = Math.max(0, Math.min(1, volume * rampFactor));
    if (htmlAudio) {
      htmlAudio.volume = eff;
    }
  }

  function clearRamp() {
    if (rampTimer) {
      clearInterval(rampTimer);
      rampTimer = null;
    }
  }

  function setRampFactor(val) {
    clearRamp();
    rampFactor = Math.max(0, Math.min(1, Number(val) || 0));
    applyEffectiveVolume();
  }

  function rampTo(targetFactor, durationMs) {
    clearRamp();
    const target = Math.max(0, Math.min(1, targetFactor));
    const startVal = rampFactor;
    const startTs = Date.now();
    const dur = Math.max(100, durationMs || 1200);
    rampTimer = setInterval(() => {
      const p = Math.min(1, (Date.now() - startTs) / dur);
      rampFactor = startVal + (target - startVal) * p;
      applyEffectiveVolume();
      if (p >= 1) clearRamp();
    }, 50);
  }

  function notify() {
    if (typeof onUpdateCb === "function") {
      onUpdateCb({
        isPlaying,
        autoplayBlocked,
        currentTrackIndex,
        progressPct: getProgressPct(),
        volume,
        effectiveVolume: Math.max(0, Math.min(1, volume * rampFactor))
      });
    }
  }

  function getProgressPct() {
    if (htmlAudio && htmlAudio.duration) {
      return Math.min(100, (htmlAudio.currentTime / htmlAudio.duration) * 100);
    }
    if (!isPlaying) return 0;
    const elapsed = (Date.now() - trackStartTime) % 30000;
    return (elapsed / 30000) * 100;
  }

  function stopInternal() {
    if (stepTimer) {
      clearInterval(stepTimer);
      stepTimer = null;
    }
    if (progressTimer) {
      clearInterval(progressTimer);
      progressTimer = null;
    }
    if (htmlAudio) {
      htmlAudio.pause();
    }
  }

  function play(index) {
    const tracks = getTracks();
    if (!tracks.length) return Promise.resolve(false);
    if (typeof index === "number") {
      currentTrackIndex = (index + tracks.length) % tracks.length;
    }

    stopInternal();
    const track = tracks[currentTrackIndex];
    isPlaying = true;
    autoplayBlocked = false;
    trackStartTime = Date.now();

    if (track.src) {
      if (!htmlAudio) {
        htmlAudio = new Audio();
        htmlAudio.addEventListener("ended", () => {
          if (!isPlaying) return;
          const all = getTracks();
          if (all.length > 1) {
            play(currentTrackIndex + 1);
          } else {
            htmlAudio.currentTime = 0;
            htmlAudio.play().catch(() => {});
          }
        });
      }
      applyEffectiveVolume();
      if (loadedSrc !== track.src) {
        loadedSrc = track.src;
        htmlAudio.src = track.src;
      } else if (htmlAudio.ended) {
        htmlAudio.currentTime = 0;
      }

      progressTimer = setInterval(notify, 300);
      notify();

      return htmlAudio
        .play()
        .then(() => {
          autoplayBlocked = false;
          notify();
          return true;
        })
        .catch(() => {
          isPlaying = false;
          autoplayBlocked = true;
          stopInternal();
          notify();
          return false;
        });
    }

    ensureAudioCtx();
    const mel = MELODIES[track.melodyId] || MELODIES.snowman;
    stepIndex = 0;

    const tick = () => {
      if (!isPlaying) return;
      const note = mel.notes[stepIndex % mel.notes.length];
      if (note > 0) playChimeNote(midiToFreq(note));
      stepIndex++;
    };

    tick();
    stepTimer = setInterval(tick, mel.tempoMs);
    progressTimer = setInterval(notify, 300);
    notify();
    return Promise.resolve(true);
  }

  function pause() {
    isPlaying = false;
    stopInternal();
    notify();
  }

  function toggle() {
    if (isPlaying) {
      pause();
    } else {
      play(currentTrackIndex);
    }
  }

  function next() {
    play(currentTrackIndex + 1);
  }

  function prev() {
    play(currentTrackIndex - 1);
  }

  function setVolume(val) {
    const num = Number(val);
    if (Number.isNaN(num)) return;
    clearRamp();
    rampFactor = 1.0;
    volume = Math.max(0, Math.min(1, num));
    applyEffectiveVolume();
    notify();
  }

  function getVolume() {
    return volume;
  }

  function onUpdate(cb) {
    onUpdateCb = cb;
  }

  function getState() {
    return {
      isPlaying,
      autoplayBlocked,
      currentTrackIndex,
      volume,
      rampFactor,
      effectiveVolume: Math.max(0, Math.min(1, volume * rampFactor))
    };
  }

  return {
    play,
    pause,
    toggle,
    next,
    prev,
    setVolume,
    getVolume,
    setRampFactor,
    rampTo,
    onUpdate,
    getState
  };
})();
