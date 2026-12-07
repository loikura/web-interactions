(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'yorunote-route';
  let veil;
  let clip;
  let cancelDraw;
  let animationFrame;
  let arrivalScrollLocked = false;
  let fallbackTimer;

  function useStillTransition() {
    try {
      const preference = localStorage.getItem('yorunote-motion-v3');
      if (preference === 'true') return true;
      if (preference === 'false') return false;
    } catch {
      // Respect the system setting when the browser cannot store site settings.
    }
    return reduced.matches;
  }

  function arriving() {
    try {
      const arrival = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if (arrival?.url === location.pathname + location.search && arrival.expires >= Date.now()) return arrival;
    } catch {
      return false;
    }
  }

  function setStage(stage) {
    const wasBusy = Boolean(root.dataset.routeCut);
    if (stage) root.dataset.routeCut = stage;
    else delete root.dataset.routeCut;
    if (wasBusy !== Boolean(stage)) document.dispatchEvent(new Event('yorunote:route'));
  }

  function clear() {
    cancelDraw?.();
    cancelAnimationFrame(animationFrame);
    veil?.remove();
    veil = null;
    clearTimeout(fallbackTimer);
    if (arrivalScrollLocked) root.style.removeProperty('scroll-behavior');
    arrivalScrollLocked = false;
    setStage();
  }

  const flashDuration = 360;
  const clamp = n => Math.max(0, Math.min(1, n));

  function drawClip() {
    if (!clip) {
      clip = document.createElement('video');
      clip.className = 'route-film';
      clip.src = '/media/section-draw.mp4?v=zenitsu-closeup-2160';
      clip.preload = 'auto';
      clip.defaultMuted = clip.muted = clip.playsInline = true;
      clip.setAttribute('aria-hidden', 'true');
    }
    return clip;
  }

  function playUnsheathe(done) {
    const video = drawClip();
    document.body.append(video);
    veil = video;
    video.currentTime = 0;
    let timer = setTimeout(finish, 500);

    function start() {
      video.classList.add('route-film-playing');
      clearTimeout(timer);
      timer = setTimeout(finish, (video.duration || 1) * 1000 + 240);
    }
    function stop() {
      clearTimeout(timer);
      video.removeEventListener('playing', start);
      video.removeEventListener('ended', finish);
      video.removeEventListener('error', finish);
      video.pause();
      video.classList.remove('route-film-playing');
      cancelDraw = null;
    }
    function finish() {
      if (cancelDraw !== stop) return;
      stop();
      const cover = document.createElement('div');
      cover.className = 'route-veil route-veil-cover';
      cover.setAttribute('aria-hidden', 'true');
      video.replaceWith(cover);
      veil = cover;
      done();
    }
    cancelDraw = stop;
    video.addEventListener('playing', start, { once: true });
    video.addEventListener('ended', finish, { once: true });
    video.addEventListener('error', finish, { once: true });
    video.play().catch(finish);
  }

  const cutLines = [
    { from: [-.10, .72], to: [1.11, .46], delay: 0, width: 2.3 },
    { from: [1.08, .35], to: [-.11, -.04], delay: 13, width: 3.4 },
    { from: [.30, 1.12], to: [.50, -.12], delay: 22, width: 9.6 },
    { from: [.14, -.11], to: [.27, 1.13], delay: 33, width: 2.4 },
    { from: [1.11, .02], to: [-.10, .88], delay: 39, width: 1.2 },
    { from: [.63, 1.13], to: [.92, -.12], delay: 50, width: 4.2 },
    { from: [-.08, .13], to: [.78, 1.13], delay: 58, width: 1.8 },
    { from: [1.10, .89], to: [-.08, .42], delay: 64, width: 2.8 },
    { from: [.58, -.09], to: [1.10, .58], delay: 75, width: 3.4 }
  ];

  function bisect(polygon, line) {
    const [ax, ay] = line.from;
    const [bx, by] = line.to;
    const distance = ([x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    const sides = [[], []];
    for (const [i, p] of polygon.entries()) {
      const q = polygon[(i + 1) % polygon.length];
      const dp = distance(p);
      const dq = distance(q);
      if (dp >= 0) sides[0].push(p);
      if (dp <= 0) sides[1].push(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        const t = dp / (dp - dq);
        const point = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        sides[0].push(point);
        sides[1].push(point);
      }
    }
    return sides.filter(side => side.length >= 3);
  }

  const shards = cutLines
    .reduce((pieces, line) => pieces.flatMap(piece => bisect(piece, line)), [[[0, 0], [1, 0], [1, 1], [0, 1]]])
    .map((points, i) => {
      const cx = points.reduce((total, p) => total + p[0], 0) / points.length;
      const cy = points.reduce((total, p) => total + p[1], 0) / points.length;
      const twist = Math.sin(i * 2.31);
      return { points, cx, cy, twist };
    });

  function drawFlash(ctx, width, height, elapsed) {
    const unit = Math.max(.65, Math.min(width, height) / 720);
    const opening = clamp((elapsed - 112) / (flashDuration - 112));
    const throwOut = 1 - (1 - opening) ** 2;
    ctx.clearRect(0, 0, width, height);
    if (opening === 0) {
      ctx.fillStyle = '#030407';
      ctx.fillRect(0, 0, width, height);
    } else {
      for (const { points, cx, cy, twist } of shards) {
        const dx = (cx - .5) * width * throwOut * .85;
        const dy = ((cy - .5) * .81 + twist * .11) * height * throwOut;
        const scale = 1 - .64 * throwOut;
        ctx.save();
        ctx.translate(cx * width + dx, cy * height + dy);
        ctx.rotate(twist * .25 * throwOut);
        ctx.scale(scale, scale);
        ctx.globalAlpha = 1 - opening ** 1.1;
        ctx.beginPath();
        ctx.moveTo((points[0][0] - cx) * width, (points[0][1] - cy) * height);
        for (const [x, y] of points.slice(1)) ctx.lineTo((x - cx) * width, (y - cy) * height);
        ctx.closePath();
        ctx.fillStyle = '#030407';
        ctx.fill();
        ctx.strokeStyle = '#8cacf263';
        ctx.lineWidth = Math.max(1, 1.2 * unit);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.save();
    ctx.lineCap = 'round';
    for (const [i, { from, to, delay, width: stroke }] of cutLines.entries()) {
      const age = elapsed - delay;
      if (age <= 0 || age >= 218) continue;
      const sweep = clamp(age / (i === 2 ? 54 : 68));
      const light = (1 - clamp((age - 66) / 152)) ** 1.8;
      const startX = from[0] * width;
      const startY = from[1] * height;
      const endX = startX + (to[0] * width - startX) * sweep;
      const endY = startY + (to[1] * height - startY) * sweep;
      const trail = ctx.createLinearGradient(startX, startY, endX, endY);
      trail.addColorStop(0, i % 2 ? '#776cfb62' : '#7f93ff77');
      trail.addColorStop(.55, '#9ec6ff');
      trail.addColorStop(1, '#edfaff');
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.strokeStyle = i % 2 ? '#7979ff' : '#76a5ff';
      ctx.globalAlpha = light * .14;
      ctx.lineWidth = (stroke * 5.5 + 3) * unit;
      ctx.stroke();
      ctx.globalAlpha = light * .38;
      ctx.lineWidth = (stroke * 2.4 + 1) * unit;
      ctx.stroke();
      ctx.globalAlpha = light * (stroke > 4 ? 1 : .84);
      ctx.strokeStyle = trail;
      ctx.lineWidth = Math.max(.65, stroke * unit);
      ctx.stroke();
    }
    if (elapsed > 76 && elapsed < 245) {
      const sparks = (1 - clamp((elapsed - 96) / 149)) ** 1.5;
      ctx.fillStyle = '#d8edff';
      for (let i = 0; i < 23; i++) {
        const f = (i * 41 % 97) / 97;
        const x = width * (.12 + .76 * f) + Math.sin(i * 6.4) * opening * 55;
        const y = height * (.74 - f * .53 + Math.sin(i * 13.4) * .19) + Math.cos(i * 5.8) * opening * 46;
        ctx.globalAlpha = sparks * (.21 + (i % 7) * .1);
        ctx.fillRect(x, y, Math.max(.8, unit), Math.max(.8, unit));
      }
    }
    ctx.restore();
  }

  function animateOverlay(className, duration, paintFrame, complete) {
    const layer = document.createElement('canvas');
    const ctx = layer.getContext('2d');
    if (!ctx) return false;
    layer.className = 'route-veil ' + className;
    layer.setAttribute('aria-hidden', 'true');
    if (veil) veil.replaceWith(layer);
    else document.body.append(layer);
    veil = layer;
    const start = performance.now();
    const paint = now => {
      const { clientWidth: width, clientHeight: height } = layer;
      const scale = Math.min(devicePixelRatio || 1, 1, 1280 / Math.max(1, width), 820 / Math.max(1, height));
      const pixelWidth = Math.round(width * scale);
      const pixelHeight = Math.round(height * scale);
      if (layer.width !== pixelWidth || layer.height !== pixelHeight) {
        layer.width = pixelWidth;
        layer.height = pixelHeight;
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const elapsed = Math.max(0, Math.min(duration, now - start));
      paintFrame(ctx, width, height, elapsed);
      if (elapsed === duration) complete();
      else animationFrame = requestAnimationFrame(paint);
    };
    paint(start);
    return true;
  }

  function reveal(slash) {
    setStage('revealing');
    if (slash && animateOverlay('route-veil-flash', flashDuration, drawFlash, clear)) return;
    const layer = document.createElement('div');
    layer.className = 'route-veil route-veil-still';
    layer.setAttribute('aria-hidden', 'true');
    if (veil) veil.replaceWith(layer);
    else document.body.append(layer);
    veil = layer;
    layer.addEventListener('animationend', clear, { once: true });
  }

  const arrival = arriving();
  if (arrival) {
    setStage('loading');
    arrivalScrollLocked = Boolean(location.hash);
    if (arrivalScrollLocked) root.style.scrollBehavior = 'auto';

    function openArrival() {
      const anchor = document.getElementById(location.hash.slice(1));
      anchor?.scrollIntoView({ behavior: 'instant' });
      reveal(arrival.slash && !useStillTransition());
    }
    document.addEventListener('DOMContentLoaded', openArrival, { once: true });
  }
  function preloadClip() {
    if (clip || root.dataset.routeCut || useStillTransition()) return;
    drawClip();
  }

  function schedulePreload() {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(preloadClip);
    else setTimeout(preloadClip, 0);
  }

  document.addEventListener('DOMContentLoaded', schedulePreload, { once: true });
  document.addEventListener('yorunote:route', schedulePreload);
  addEventListener('pageshow', event => {
    if (event.persisted) clear();
  });
  addEventListener('pagehide', () => {
    // Keep the rendered old view covered until the next document takes over.
    cancelDraw?.();
    cancelAnimationFrame(animationFrame);
    clearTimeout(fallbackTimer);
  });

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest('a[data-route]');
    if (!anchor || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
    const url = new URL(anchor.href);
    if (url.origin !== location.origin || url.href === location.href) return;
    const samePage = url.pathname === location.pathname && url.search === location.search;
    const target = samePage && url.hash && document.getElementById(url.hash.slice(1));
    if (samePage && !target) return;

    event.preventDefault();
    function navigate() {
      clear();
      const still = useStillTransition();
      function changePage() {
        setStage('loading');
        if (target) {
          history.pushState(null, '', url.href);
          target.scrollIntoView({ behavior: 'instant' });
          target.querySelector('[tabindex="-1"]')?.focus({ preventScroll: true });
          reveal(!still);
          return;
        }
        try {
          sessionStorage.setItem(key, JSON.stringify({ url: url.pathname + url.search, expires: Date.now() + 5000, slash: !still }));
        } catch {
          // Navigation still works when storage is unavailable.
        }
        location.assign(url.href);
        fallbackTimer = setTimeout(clear, 1500);
      }
      if (still) changePage();
      else {
        setStage('playing');
        playUnsheathe(changePage);
      }
    }
    const request = new CustomEvent('yorunote:before-route', { cancelable: true, detail: { navigate } });
    if (document.dispatchEvent(request)) navigate();
  });
})();
