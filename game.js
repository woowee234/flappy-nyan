(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const overlay = document.getElementById("overlay");
  const titleEl = document.getElementById("title");
  const subtitleEl = document.getElementById("subtitle");
  const startBtn = document.getElementById("start-btn");
  const sfxBtn = document.getElementById("sfx-btn");
  const musicBtn = document.getElementById("music-btn");

  const W = canvas.width;
  const H = canvas.height;
  const GROUND_H = 60;
  const GROUND_Y = H - GROUND_H;

  const RAINBOW = ["#ff0000", "#ff9900", "#ffee00", "#33dd44", "#2299ff", "#9955ff"];
  const THEMES = [
    { sky: "#0f275c", ground: "#1b3a78", trim: "#ff6ea8", label: "MIDNIGHT" },
    { sky: "#27144d", ground: "#3d1f73", trim: "#ff9de2", label: "TWILIGHT" },
    { sky: "#4a1936", ground: "#6e244d", trim: "#ffd166", label: "SUNSET" }
  ];
  const BEST_KEY = "flappy_nyan_best_v3";

  let best = Number(localStorage.getItem(BEST_KEY) || 0);
  bestEl.textContent = `BEST ${best}`;

  let audioCtx = null;
  let sfxOn = true;
  let musicOn = false;
  let bgmTimer = null;
  let bgmStep = 0;

  // Soft music-box / kalimba-like pattern
  const BGM_NOTES = [523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 880];

  function unlockAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  }

  function playSfx(kind) {
    if (!sfxOn || !audioCtx) return;
    const now = audioCtx.currentTime;

    if (kind === "flap") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.085);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === "score") {
      [880, 1174.66].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        const t = now + idx * 0.05;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.07, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    } else if (kind === "snack") {
      [1046.5, 1318.5, 1567.98].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        const t = now + idx * 0.045;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    } else if (kind === "speed") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    } else if (kind === "hit") {
      const len = Math.floor(audioCtx.sampleRate * 0.12);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audioCtx.createBufferSource();
      const gain = audioCtx.createGain();
      src.buffer = buf;
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(gain).connect(audioCtx.destination);
      src.start(now);
    } else if (kind === "die") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.34);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.37);
    }
  }

  function startBgm() {
    stopBgm();
    if (!musicOn) return;
    bgmTimer = setInterval(() => {
      if (!musicOn || !audioCtx || mode !== "playing") return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(BGM_NOTES[bgmStep % BGM_NOTES.length], now);
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(0.025, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.24);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
      bgmStep++;
    }, 240);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  musicBtn.textContent = "BGM: OFF";
  sfxBtn.textContent = "SFX: ON";

  sfxBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    unlockAudio();
    sfxOn = !sfxOn;
    sfxBtn.textContent = `SFX: ${sfxOn ? "ON" : "OFF"}`;
  });

  musicBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    unlockAudio();
    musicOn = !musicOn;
    musicBtn.textContent = `BGM: ${musicOn ? "ON" : "OFF"}`;
    if (musicOn && mode === "playing") startBgm();
    else stopBgm();
  });

  const stars = Array.from({ length: 52 }, () => ({
    x: Math.random() * W,
    y: Math.random() * (GROUND_Y - 12),
    r: Math.random() < 0.3 ? 3 : 1.8,
    spd: 22 + Math.random() * 62
  }));

  let mode = "menu"; // "menu" | "playing" | "paused" | "dead"
  let score = 0;
  let elapsed = 0;
  let shake = 0;
  let deadAt = 0;
  let speedBanner = 0;
  let lastTier = 0;

  const cat = {
    x: 132,
    y: GROUND_Y * 0.48,
    vy: 0,
    radius: 16,
    gravity: 1180,
    flapVel: -395,
    trail: []
  };

  const pipes = [];
  const snacks = [];
  const sparkles = [];
  const popups = [];

  const PIPE_W = 64;
  const BASE_GAP = 168;
  const BASE_SPEED = 176;
  let spawnCd = 0;

  function currentSpeed() {
    const tier = Math.floor(score / 5);
    return Math.min(295, BASE_SPEED + tier * 14);
  }

  function currentGap() {
    const tier = Math.floor(score / 10);
    return Math.max(134, BASE_GAP - tier * 8);
  }

  function setOverlay(open) {
    overlay.classList.toggle("is-open", open);
  }

  function spawnSparkles(x, y, count = 8, spread = 120) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * spread;
      sparkles.push({
        x,
        y,
        vx: Math.cos(a) * spd - 40,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        size: Math.random() < 0.5 ? 4 : 6,
        color: RAINBOW[Math.floor(Math.random() * RAINBOW.length)]
      });
    }
  }

  function resetWorld() {
    cat.y = GROUND_Y * 0.48;
    cat.vy = -210;
    cat.trail = [];
    pipes.length = 0;
    snacks.length = 0;
    sparkles.length = 0;
    popups.length = 0;
    spawnCd = 1.0;
    score = 0;
    shake = 0;
    speedBanner = 0;
    lastTier = 0;
    scoreEl.textContent = "0";
  }

  function startRun() {
    unlockAudio();
    resetWorld();
    mode = "playing";
    setOverlay(false);
    playSfx("flap");
    spawnSparkles(cat.x - 16, cat.y, 12, 130);
    startBgm();
    lastTime = performance.now();
  }

  function togglePause() {
    if (mode === "playing") {
      mode = "paused";
      stopBgm();
      titleEl.textContent = "PAUSED";
      subtitleEl.textContent = "Press P or click RESUME.";
      startBtn.textContent = "RESUME";
      setOverlay(true);
    } else if (mode === "paused") {
      mode = "playing";
      setOverlay(false);
      startBgm();
      lastTime = performance.now();
    }
  }

  function flap() {
    if (mode === "menu") {
      startRun();
      return;
    }
    if (mode === "paused") {
      togglePause();
      return;
    }
    if (mode === "dead") {
      if (performance.now() - deadAt > 380) startRun();
      return;
    }
    unlockAudio();
    cat.vy = cat.flapVel;
    playSfx("flap");
    spawnSparkles(cat.x - 18, cat.y + 4, 6, 95);
  }

  function addScore(pts, x, y, label) {
    score += pts;
    scoreEl.textContent = String(score);
    popups.push({ x, y, text: label || `+${pts}`, life: 0.75 });

    const tier = Math.floor(score / 5);
    if (tier > lastTier) {
      lastTier = tier;
      speedBanner = 1.35;
      playSfx("speed");
    }
  }

  function die() {
    if (mode === "dead") return;
    mode = "dead";
    deadAt = performance.now();
    shake = 11;
    stopBgm();
    spawnSparkles(cat.x, cat.y, 20, 190);
    playSfx("hit");
    setTimeout(() => playSfx("die"), 90);

    if (score > best) {
      best = score;
      localStorage.setItem(BEST_KEY, String(best));
      bestEl.textContent = `BEST ${best}`;
    }
    titleEl.textContent = "GAME OVER";
    subtitleEl.textContent = `Score: ${score}  •  Best: ${best}`;
    startBtn.textContent = "PLAY AGAIN";
    setOverlay(true);
  }

  startBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (mode === "paused") togglePause();
    else startRun();
  });

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    flap();
  });

  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyP") {
      e.preventDefault();
      togglePause();
      return;
    }
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      flap();
    } else if (e.code === "Enter" && mode === "dead" && performance.now() - deadAt > 380) {
      e.preventDefault();
      startRun();
    }
  });

  function spawnPipe() {
    const gap = currentGap();
    const pad = 74;
    const maxTop = Math.max(pad + 20, GROUND_Y - gap - pad);
    const topH = pad + Math.random() * (maxTop - pad);
    pipes.push({ x: W + 18, topH, gap, scored: false });

    if (Math.random() < 0.55) {
      snacks.push({
        x: W + 18 + PIPE_W + 46,
        y: topH + gap * 0.5 + (Math.random() - 0.5) * 32,
        r: 11,
        phase: Math.random() * Math.PI * 2,
        taken: false
      });
    }
  }

  function hitCircleRect(cx, cy, r, rx, ry, rw, rh) {
    const nx = Math.max(rx, Math.min(cx, rx + rw));
    const ny = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - nx;
    const dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  }

  function update(dt) {
    elapsed += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 36);
    if (speedBanner > 0) speedBanner = Math.max(0, speedBanner - dt);

    const spd = currentSpeed();
    const starFactor = mode === "playing" ? spd / BASE_SPEED : 0.25;
    for (const s of stars) {
      s.x -= s.spd * starFactor * dt;
      if (s.x < -6) {
        s.x = W + 6;
        s.y = Math.random() * (GROUND_Y - 12);
      }
    }

    for (let i = sparkles.length - 1; i >= 0; i--) {
      const sp = sparkles[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) sparkles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 42 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    if (mode === "menu") {
      cat.y = GROUND_Y * 0.48 + Math.sin(elapsed * 4.5) * 12;
      return;
    }

    if (mode !== "playing") return;

    cat.vy += cat.gravity * dt;
    cat.y += cat.vy * dt;

    cat.trail.unshift({ x: cat.x - 16, y: cat.y });
    for (const p of cat.trail) p.x -= spd * dt;
    if (cat.trail.length > 30) cat.trail.pop();

    if (Math.random() < 0.35) {
      spawnSparkles(cat.x - 24, cat.y + (Math.random() - 0.5) * 18, 1, 35);
    }

    if (cat.y - cat.radius < 0) {
      cat.y = cat.radius;
      cat.vy = 0;
    }
    if (cat.y + cat.radius >= GROUND_Y) {
      cat.y = GROUND_Y - cat.radius;
      die();
      return;
    }

    spawnCd -= dt;
    if (spawnCd <= 0) {
      spawnPipe();
      spawnCd = Math.max(1.05, 1.46 * (BASE_SPEED / spd));
    }

    for (let i = snacks.length - 1; i >= 0; i--) {
      const sn = snacks[i];
      sn.x -= spd * dt;
      sn.phase += dt * 6;
      const sy = sn.y + Math.sin(sn.phase) * 6;

      if (!sn.taken) {
        const dx = cat.x - sn.x;
        const dy = cat.y - sy;
        if (dx * dx + dy * dy < (cat.radius + sn.r) ** 2) {
          sn.taken = true;
          playSfx("snack");
          spawnSparkles(sn.x, sy, 10, 110);
          addScore(2, sn.x, sy - 8, "+2 ★");
        }
      }
      if (sn.taken || sn.x < -30) snacks.splice(i, 1);
    }

    for (let i = pipes.length - 1; i >= 0; i--) {
      const p = pipes[i];
      p.x -= spd * dt;

      if (!p.scored && p.x + PIPE_W < cat.x) {
        p.scored = true;
        playSfx("score");
        addScore(1, cat.x + 12, cat.y - 24, "+1");
      }

      const botY = p.topH + p.gap;
      if (
        hitCircleRect(cat.x, cat.y, cat.radius * 0.78, p.x, 0, PIPE_W, p.topH) ||
        hitCircleRect(cat.x, cat.y, cat.radius * 0.78, p.x, botY, PIPE_W, GROUND_Y - botY)
      ) {
        die();
        return;
      }

      if (p.x + PIPE_W < -30) pipes.splice(i, 1);
    }
  }

  function drawStarSnack(x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = "#ffe66d";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    const theme = THEMES[Math.floor(score / 10) % THEMES.length];

    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    ctx.fillStyle = theme.sky;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#ffffff";
    for (const s of stars) {
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.r, s.r);
    }

    // Rainbow trail
    if (cat.trail.length > 1) {
      const stripeH = 5;
      const totalH = stripeH * RAINBOW.length;
      for (let i = 0; i < cat.trail.length - 1; i++) {
        const a = cat.trail[i];
        const b = cat.trail[i + 1];
        const wave = Math.sin(elapsed * 18 - i * 0.65) * 4;
        for (let r = 0; r < RAINBOW.length; r++) {
          ctx.fillStyle = RAINBOW[r];
          ctx.fillRect(
            Math.round(b.x),
            Math.round(a.y - totalH / 2 + r * stripeH + wave),
            Math.max(4, Math.round(a.x - b.x + 6)),
            stripeH
          );
        }
      }
    }

    // Sparkles
    for (const sp of sparkles) {
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
    }
    ctx.globalAlpha = 1;

    // Snacks
    for (const sn of snacks) {
      const sy = sn.y + Math.sin(sn.phase) * 6;
      drawStarSnack(sn.x, sy, sn.r, sn.phase * 0.4);
    }

    // Pipes
    for (const p of pipes) {
      ctx.fillStyle = "#2ecc71";
      ctx.fillRect(p.x, 0, PIPE_W, p.topH);
      ctx.fillStyle = "#1d9a52";
      ctx.fillRect(p.x + PIPE_W - 12, 0, 12, p.topH);
      ctx.fillStyle = "#62f09d";
      ctx.fillRect(p.x - 3, Math.max(0, p.topH - 22), PIPE_W + 6, Math.min(22, p.topH));

      const botY = p.topH + p.gap;
      const botH = GROUND_Y - botY;
      ctx.fillStyle = "#2ecc71";
      ctx.fillRect(p.x, botY, PIPE_W, botH);
      ctx.fillStyle = "#1d9a52";
      ctx.fillRect(p.x + PIPE_W - 12, botY, 12, botH);
      ctx.fillStyle = "#62f09d";
      ctx.fillRect(p.x - 3, botY, PIPE_W + 6, Math.min(22, botH));
    }

    // Ground
    ctx.fillStyle = theme.ground;
    ctx.fillRect(0, GROUND_Y, W, GROUND_H);
    ctx.fillStyle = theme.trim;
    ctx.fillRect(0, GROUND_Y, W, 6);

    // Nyan Cat with wagging tail & animated paws
    const wag = Math.sin(elapsed * 20) * 4;
    const pawBob = Math.sin(elapsed * 16) * 2.5;

    ctx.save();
    ctx.translate(cat.x, cat.y);
    ctx.rotate(Math.max(-0.45, Math.min(0.65, cat.vy * 0.0011)));

    // Tail
    ctx.strokeStyle = "#9ca3af";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-19, 0);
    ctx.quadraticCurveTo(-29, -8 + wag, -34, 2 + wag);
    ctx.stroke();

    // Paws
    ctx.fillStyle = "#9ca3af";
    ctx.fillRect(-14, 11 + pawBob, 7, 5);
    ctx.fillRect(10, 11 - pawBob, 7, 5);
    ctx.fillRect(21, 10 + pawBob, 6, 5);

    // Pop-Tart body
    ctx.fillStyle = "#f4b97c";
    ctx.fillRect(-19, -13, 35, 26);
    ctx.fillStyle = "#ff85c0";
    ctx.fillRect(-15, -9, 27, 18);

    // Sprinkles
    ctx.fillStyle = "#ff2e63";
    ctx.fillRect(-10, -5, 3, 3);
    ctx.fillRect(4, 3, 3, 3);
    ctx.fillStyle = "#fff";
    ctx.fillRect(-2, -2, 3, 3);
    ctx.fillRect(-11, 4, 3, 3);

    // Ears & head
    ctx.fillStyle = "#9ca3af";
    ctx.beginPath();
    ctx.moveTo(4, -11); ctx.lineTo(10, -22); ctx.lineTo(16, -11); ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, -11); ctx.lineTo(24, -22); ctx.lineTo(30, -11); ctx.closePath();
    ctx.fill();
    ctx.fillRect(4, -11, 26, 23);

    // Cheeks, eyes, nose
    ctx.fillStyle = "#ff6ea8";
    ctx.fillRect(6, 3, 5, 4);
    ctx.fillRect(24, 3, 5, 4);
    ctx.fillStyle = "#111827";
    ctx.fillRect(10, -4, 4, 5);
    ctx.fillRect(22, -4, 4, 5);
    ctx.fillRect(16, 1, 4, 3);

    ctx.restore();

    // Floating score popups
    ctx.font = "900 16px ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    for (const pop of popups) {
      ctx.globalAlpha = Math.max(0, pop.life / 0.75);
      ctx.fillStyle = "#ffe66d";
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    // Speed-up banner
    if (speedBanner > 0) {
      ctx.globalAlpha = Math.min(1, speedBanner);
      ctx.fillStyle = "#ff9de2";
      ctx.font = "900 18px ui-monospace, Menlo, monospace";
      ctx.fillText("SPEED UP!", W / 2, 92);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();