/**
 * Gentle Interactive Liquid Dot Grid Background
 * Zero-allocation batched Canvas 2D rendering with a lightweight shallow-water
 * wave solver so it flows smoothly without impacting page responsiveness.
 */
(() => {
  const canvas = document.getElementById("liquid-dot-grid");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = reducedMotionQuery.matches;

  // Precomputed color buckets to batch all dots into just 4 draw calls per frame
  const BUCKET_COLORS = [
    "rgba(11, 74, 43, 0.13)",
    "rgba(12, 92, 54, 0.19)",
    "rgba(14, 118, 70, 0.26)",
    "rgba(16, 146, 88, 0.34)",
  ];
  const BUCKET_RADII = [0.95, 1.12, 1.32, 1.58];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let spacing = 32;
  let cols = 0;
  let rows = 0;
  let offsetX = 0;
  let offsetY = 0;

  let prev = new Float32Array(0);
  let curr = new Float32Array(0);
  let next = new Float32Array(0);

  // Pre-allocated bucket coordinate buffers (grow only on resize)
  let bucketX = [new Float32Array(0), new Float32Array(0), new Float32Array(0), new Float32Array(0)];
  let bucketY = [new Float32Array(0), new Float32Array(0), new Float32Array(0), new Float32Array(0)];
  const bucketCount = [0, 0, 0, 0];

  let pointerX = -9999;
  let pointerY = -9999;
  let prevPointerX = -9999;
  let prevPointerY = -9999;
  let pointerActive = false;

  let rafId = 0;
  let lastTime = 0;
  let stepAccumulator = 0;
  let lastAmbientDrop = 0;
  let resizeTimer = 0;
  const FRAME_INTERVAL = 1000 / 36; // Smooth, gentle water motion with minimal CPU/GPU usage
  const STEP_MS = 1000 / 45;
  const DAMPING = 0.955;

  function resize() {
    width = window.innerWidth || document.documentElement.clientWidth || 1280;
    height = window.innerHeight || document.documentElement.clientHeight || 720;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    spacing = width < 768 ? 22 : 18;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cols = Math.ceil(width / spacing) + 3;
    rows = Math.ceil(height / spacing) + 3;
    offsetX = (width - (cols - 1) * spacing) * 0.5;
    offsetY = (height - (rows - 1) * spacing) * 0.5;

    const total = cols * rows;
    prev = new Float32Array(total);
    curr = new Float32Array(total);
    next = new Float32Array(total);

    for (let b = 0; b < 4; b += 1) {
      bucketX[b] = new Float32Array(total);
      bucketY[b] = new Float32Array(total);
    }

    if (reducedMotion) {
      renderStatic();
    }
  }

  function injectRipple(clientX, clientY, radiusCells, strength) {
    if (reducedMotion || !cols || !rows) return;
    const gx = (clientX - offsetX) / spacing;
    const gy = (clientY - offsetY) / spacing;
    const r = Math.ceil(radiusCells);
    const minC = Math.max(1, Math.floor(gx - r));
    const maxC = Math.min(cols - 2, Math.ceil(gx + r));
    const minR = Math.max(1, Math.floor(gy - r));
    const maxR = Math.min(rows - 2, Math.ceil(gy + r));
    const rSq = radiusCells * radiusCells;

    for (let row = minR; row <= maxR; row += 1) {
      const dy = row - gy;
      const rowOffset = row * cols;
      for (let col = minC; col <= maxC; col += 1) {
        const dx = col - gx;
        const distSq = dx * dx + dy * dy;
        if (distSq < rSq) {
          const falloff = 1 - Math.sqrt(distSq) / radiusCells;
          const idx = rowOffset + col;
          const val = curr[idx] + strength * falloff * falloff;
          curr[idx] = val > 6 ? 6 : val < -6 ? -6 : val;
        }
      }
    }
  }

  function stepWave() {
    for (let row = 1; row < rows - 1; row += 1) {
      const rowOffset = row * cols;
      for (let col = 1; col < cols - 1; col += 1) {
        const idx = rowOffset + col;
        let val = ((curr[idx - 1] + curr[idx + 1] + curr[idx - cols] + curr[idx + cols]) * 0.5 - prev[idx]) * DAMPING;
        if (val > 6) val = 6;
        else if (val < -6) val = -6;
        next[idx] = val;
      }
    }
    const tmp = prev;
    prev = curr;
    curr = next;
    next = tmp;
  }

  function renderStatic() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = BUCKET_COLORS[0];
    ctx.beginPath();
    const r = BUCKET_RADII[0];
    const tau = Math.PI * 2;
    for (let row = 0; row < rows; row += 1) {
      const y = offsetY + row * spacing;
      if (y < -4 || y > height + 4) continue;
      for (let col = 0; col < cols; col += 1) {
        const x = offsetX + col * spacing;
        if (x < -4 || x > width + 4) continue;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, tau);
      }
    }
    ctx.fill();
  }

  function renderFrame(timeMs) {
    const t = timeMs * 0.00075;
    ctx.clearRect(0, 0, width, height);

    if (!lastAmbientDrop || timeMs - lastAmbientDrop > 3800) {
      lastAmbientDrop = timeMs;
      const rx = width * (0.25 + ((Math.sin(t * 0.9) + 1) * 0.25));
      const ry = height * (0.25 + ((Math.cos(t * 0.7) + 1) * 0.25));
      injectRipple(rx, ry, 4.0, 1.35);
    }

    bucketCount[0] = 0;
    bucketCount[1] = 0;
    bucketCount[2] = 0;
    bucketCount[3] = 0;

    const maxCursorDistSq = 14400; // 120px gentle influence radius

    for (let row = 1; row < rows - 1; row += 1) {
      const baseY = offsetY + row * spacing;
      if (baseY < -spacing || baseY > height + spacing) continue;
      const rowOffset = row * cols;

      for (let col = 1; col < cols - 1; col += 1) {
        const idx = rowOffset + col;
        const baseX = offsetX + col * spacing;
        if (baseX < -spacing || baseX > width + spacing) continue;

        const p1 = baseX * 0.0075 + baseY * 0.0055 - t;
        const p2 = baseX * 0.005 - baseY * 0.008 + t * 0.75;
        const ambientWave = Math.sin(p1) * 0.55 + Math.cos(p2) * 0.45;

        const wave = curr[idx];
        const gradX = (curr[idx - 1] - curr[idx + 1]) * 0.5;
        const gradY = (curr[idx - cols] - curr[idx + cols]) * 0.5;

        const dx = Math.cos(p1) * 2.0 + Math.sin(p2) * 1.1 + gradX * 4.4;
        const dy = Math.sin(p2) * 2.0 + Math.cos(p1) * 1.1 + gradY * 4.4;

        let cursorBoost = 0;
        if (pointerActive) {
          const cdx = baseX - pointerX;
          const cdy = baseY - pointerY;
          const distSq = cdx * cdx + cdy * cdy;
          if (distSq < maxCursorDistSq) {
            cursorBoost = 1 - distSq / maxCursorDistSq;
          }
        }

        const energy = ambientWave * 0.35 + Math.abs(wave) * 0.45 + cursorBoost * 0.85;
        const b = energy > 1.05 ? 3 : energy > 0.55 ? 2 : energy > 0.15 ? 1 : 0;
        const count = bucketCount[b];
        bucketX[b][count] = baseX + dx;
        bucketY[b][count] = baseY + dy;
        bucketCount[b] = count + 1;
      }
    }

    const tau = Math.PI * 2;
    for (let b = 0; b < 4; b += 1) {
      const count = bucketCount[b];
      if (!count) continue;
      const r = BUCKET_RADII[b];
      const xs = bucketX[b];
      const ys = bucketY[b];
      ctx.fillStyle = BUCKET_COLORS[b];
      ctx.beginPath();
      for (let i = 0; i < count; i += 1) {
        const x = xs[i];
        const y = ys[i];
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, tau);
      }
      ctx.fill();
    }
  }

  function tick(now) {
    if (reducedMotion || document.hidden) {
      rafId = 0;
      return;
    }
    rafId = window.requestAnimationFrame(tick);

    if (!lastTime) {
      lastTime = now;
      renderFrame(now);
      return;
    }

    const elapsed = now - lastTime;
    if (elapsed < FRAME_INTERVAL) return;
    lastTime = now - (elapsed % FRAME_INTERVAL);

    stepAccumulator += Math.min(48, elapsed);
    let steps = 0;
    while (stepAccumulator >= STEP_MS && steps < 2) {
      stepWave();
      stepAccumulator -= STEP_MS;
      steps += 1;
    }

    renderFrame(now);
  }

  function start() {
    if (reducedMotion || rafId) return;
    lastTime = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function stop() {
    if (!rafId) return;
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }

  window.addEventListener("pointermove", event => {
    const nx = event.clientX;
    const ny = event.clientY;
    if (!pointerActive) {
      prevPointerX = nx;
      prevPointerY = ny;
      pointerActive = true;
    }
    const moveDist = Math.hypot(nx - prevPointerX, ny - prevPointerY);
    if (moveDist > 6) {
      const strength = Math.min(1.6, 0.35 + moveDist * 0.02);
      injectRipple(nx, ny, 3.2, strength);
      prevPointerX = nx;
      prevPointerY = ny;
    }
    pointerX = nx;
    pointerY = ny;
  }, { passive: true });

  window.addEventListener("pointerdown", event => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    pointerActive = true;
    injectRipple(event.clientX, event.clientY, 4.6, 2.4);
  }, { passive: true });

  window.addEventListener("pointerleave", () => {
    pointerActive = false;
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 120);
  }, { passive: true });

  reducedMotionQuery.addEventListener("change", event => {
    reducedMotion = event.matches;
    if (reducedMotion) {
      stop();
      renderStatic();
    } else {
      start();
    }
  });

  resize();
  if (!reducedMotion) start();
})();
