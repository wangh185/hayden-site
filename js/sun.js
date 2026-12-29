/* The sunrise behind the name: a sun made only of level lines, with its reflection under the letters and a faint wash of
   colour around it. It comes up once, when the name has been drawn; after that the lines drift very slowly.
   The bottom of the letters is the horizon. */
(() => {
    const home = document.getElementById('home'), name = document.getElementById('heroName'), cv = document.getElementById('sun'); if (!home || !name || !cv) return;
    const pen = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, SQUASH = .66;
    let D = 1, W = 0, H = 0, cx = 0, cy = 0, r = 0, low = 0, step = 0, deep = 0, up = 0, clock = 0, last = 0, seen = true, lit = false;
    const size = () => {
        const o = home.getBoundingClientRect(), n = name.getBoundingClientRect(), f = parseFloat(getComputedStyle(name).fontSize), ln = name.querySelectorAll('.ln'), end = ln[ln.length - 1], wide = innerWidth > 1000;
        const p = document.createElement('i'); p.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; end.append(p); low = p.getBoundingClientRect().bottom - o.top; p.remove();
        const head = low - (end.getBoundingClientRect().top - n.top) - f * .86, bar = innerWidth < 641 ? 84 : 104; // top of the letters, bottom of the menu
        cx = (n.left + n.right) / 2 - o.left;
        if (innerWidth < 641) { r = W ? Math.min(innerWidth * .37, (low - bar) * .62) : innerWidth * .37; cy = Math.max(bar + r, head + r * .62); }
        else { r = Math.min(f, (low - bar) / 1.24); cy = low - r * .24; }
        // the reflection may use the open middle on a wide screen, and only the gap above the text on a narrow one
        const full = (low - cy + r) * SQUASH, text = home.querySelector('.hero-bottom').getBoundingClientRect().top - o.top;
        deep = Math.max(0, Math.min(full, wide ? o.height - low - 30 : text - low - 10));
        D = Math.min(devicePixelRatio || 1, 2); W = home.clientWidth; H = Math.ceil(o.height); cv.width = Math.round(W * D); cv.height = Math.round(H * D); cv.style.width = W + 'px'; cv.style.height = H + 'px';
        step = Math.max(6, Math.min(11, r / 30));
    };
    const tone = k => `255,${Math.round(150 - 56 * Math.min(1, k * 1.3))},${Math.round(74 - 74 * Math.min(1, k * 1.3))}`;
    const draw = () => {
        const e = Math.pow(up, 1.35) * (1 + 1.35 * (1 - up)), y0 = cy + (1 - e) * (low - cy + r + 4);
        pen.setTransform(D, 0, 0, D, 0, 0); pen.clearRect(0, 0, W, H);
        // the wash of colour: strongest inside the sun, gone long before the edges of the page
        const R = r * 1.95, w = pen.createRadialGradient(cx, y0, 0, cx, y0, R); [[0, .20], [.3, .165], [.5, .10], [.68, .045], [.85, .012], [1, 0]].forEach(([s, a]) => w.addColorStop(s, `rgba(255,122,40,${a * e})`));
        pen.fillStyle = w; pen.fillRect(cx - R, Math.max(0, y0 - R), R * 2, R * 2);
        // the sun
        pen.save(); pen.beginPath(); pen.rect(0, 0, W, low); pen.clip(); pen.beginPath(); pen.arc(cx, y0, r, 0, 7); pen.clip();
        for (let y = low - step * .5 + ((-clock * step / 6) % step); y > y0 - r - step; y -= step) {
            if (y - y0 >= r) continue;
            const k = Math.min(1, Math.max(0, (y - (cy - r)) / (low - (cy - r)))), t = step * (.13 + .40 * k);
            pen.fillStyle = `rgb(${tone(k)})`; pen.fillRect(cx - r, y - t / 2, r * 2, t);
        }
        pen.restore();
        // its reflection: the same sun upside down, flattened, wavering, thinner and paler with every line
        for (let i = 0, d = step * .9; d < deep; i++, d += step * (1 + .035 * i)) {
            const h = low - d / SQUASH - y0; if (Math.abs(h) >= r) continue;
            const q = d / deep, wave = Math.sin(i * 1.9 + clock * .55) * .5 + Math.sin(i * .83 - clock * .37) * .5, half = Math.sqrt(r * r - h * h) * (1 - .10 * q + .13 * wave * (.35 + q)), x = cx + Math.sin(i * 1.27 + clock * .42) * r * .05 * (.2 + q), a = .74 * Math.pow(1 - q, 1.35) * e, t = step * (.46 - .28 * q);
            const g = pen.createLinearGradient(x - half, 0, x + half, 0), c = tone(1 - q * .9); [[0, 0], [.08, .16], [.2, .62], [.34, .92], [.5, 1], [.66, .92], [.8, .62], [.92, .16], [1, 0]].forEach(([p, m]) => g.addColorStop(p, `rgba(${c},${a * m})`));
            pen.fillStyle = g; pen.fillRect(x - half, low + d - t / 2, half * 2, t);
        }
    };
    const loop = now => { if (!seen || document.hidden) { last = 0; return; } const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt; if (lit) up = Math.min(1, up + dt / 3.4); draw(); requestAnimationFrame(loop); };
    const begin = quick => { if (lit) return; size(); lit = true; if (quick) up = 1; if (calm) { up = 1; draw(); return; } requestAnimationFrame(loop); };
    const refit = () => requestAnimationFrame(() => { size(); if (lit) draw(); }); // a new size empties the canvas, so draw at once
    addEventListener('resize', refit); if (document.fonts) document.fonts.ready.then(refit);
    if (!calm) {
        const again = () => { if (lit && seen && !document.hidden) requestAnimationFrame(loop); };
        new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v !== seen) { seen = v; again(); } }).observe(home); document.addEventListener('visibilitychange', again);
    }
    if (calm || !document.documentElement.classList.contains('js')) { document.fonts.ready.then(() => begin(true)); return; }
    const wait = new MutationObserver(() => { if (name.classList.contains('done')) { wait.disconnect(); begin(false); } }); wait.observe(name, { attributes: true, attributeFilter: ['class'] });
    if (name.classList.contains('done')) { wait.disconnect(); begin(true); }
})();
