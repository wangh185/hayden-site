(() => {
    const html = document.documentElement;
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;

    /* ================= PACE =================
       One number for the whole swarm. 1 = current speed, 2 = twice as slow, .5 = twice as fast. */
    const SLOW = 1;

    /* ================= short films: play only while they are on screen ================= */
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const eye = 'IntersectionObserver' in window && new IntersectionObserver(list => list.forEach(({ target: v, isIntersecting }) => {
        if (isIntersecting && !v._held) v.play().catch(() => { }); else v.pause();
    }), { threshold: .35 });
    $$('video').forEach(v => {
        const b = v.parentElement.querySelector('.pause');
        v._held = still;
        const label = () => { b.textContent = v._held ? 'Play' : 'Pause'; };
        label();
        b.addEventListener('click', () => { v._held = !v._held; label(); if (v._held) v.pause(); else v.play().catch(() => { }); });
        if (eye) eye.observe(v);
    });

    /* ================= process boards, opened in full ================= */
    const shots = $$('a.zoom');
    if (shots.length && window.HTMLDialogElement) {
        const v = document.createElement('dialog');
        v.className = 'view';
        v.innerHTML = '<header><h2></h2><p></p><nav><button type="button" data-go="-1">Previous</button><button type="button" data-go="1">Next</button><button type="button" data-shut>Close</button></nav></header><div class="stage"><img alt=""></div>';
        document.body.append(v);
        const img = $('img', v), stage = $('.stage', v);
        let at = 0;
        const show = i => {
            at = (i + shots.length) % shots.length;
            const s = shots[at];
            v.classList.remove('big');
            $('h2', v).textContent = s.dataset.t;
            $('p', v).textContent = s.dataset.x;
            img.src = s.getAttribute('href');
            img.alt = $('img', s).alt;
            v.setAttribute('aria-label', s.dataset.t);
            stage.scrollTo(0, 0);
        };
        shots.forEach((s, i) => s.addEventListener('click', e => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault(); show(i); html.style.overflow = 'hidden'; v.showModal();
        }));
        v.addEventListener('close', () => { html.style.overflow = ''; shots[at].focus({ preventScroll: true }); shots[at].blur(); });
        v.addEventListener('click', e => {
            const b = e.target.closest('button');
            if (b) { if (b.dataset.go) show(at + Number(b.dataset.go)); else v.close(); return; }
            if (e.target === img) {
                const r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
                if (v.classList.toggle('big')) stage.scrollTo(img.offsetWidth * x - stage.clientWidth / 2, img.offsetHeight * y - stage.clientHeight / 2);
            } else if (e.target === stage) v.close();
        });
        v.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
    }

    /* ================= the program's name: a soft light inside the letters =================
       it is always there, drifting from one end of the words to the other and back; near the pointer it follows and opens up */
    if (!still && 'IntersectionObserver' in window) $$('.mde, .mdq').forEach(mde => {
        const zone = mde.closest('li, .intro'), T = 9000;
        let raf = 0, near = false, x = null, y = 0, r = 1.45, px = 0, py = 0, amp = 1;
        mde.classList.add('lit');
        const tick = now => {
            const R = mde.getBoundingClientRect(), k = now / T * Math.PI * 2;
            const wx = R.width * (.5 - .46 * Math.cos(k)), wy = R.height * (.5 + .28 * Math.sin(k * 2));
            if (x === null) { x = wx; y = wy; }
            amp += ((near ? 0 : 1) - amp) * .05; // hands over smoothly between the pointer and its own path
            const tx = lerp(clamp(px - R.left, 0, R.width), wx, amp), ty = lerp(clamp(py - R.top, 0, R.height), wy, amp);
            x += (tx - x) * .12; y += (ty - y) * .12;
            r += ((mde.matches(':hover, :focus-visible') ? 2.5 : 1.45) - r) * .08;
            mde.style.setProperty('--x', x.toFixed(1) + 'px'); mde.style.setProperty('--y', y.toFixed(1) + 'px'); mde.style.setProperty('--r', r.toFixed(3));
            raf = requestAnimationFrame(tick);
        };
        zone.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { near = true; px = e.clientX; py = e.clientY; } }, { passive: true });
        zone.addEventListener('pointerleave', () => { near = false; });
        new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(tick); }).observe(mde);
    });

    /* ================= fallback: no motion, everything visible ================= */
    if (!window.gsap || !window.ScrollTrigger || !window.GLYPHS || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        html.classList.remove('js', 'locked');
        if ($('#loader')) $('#loader').remove();
        return;
    }
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    // the long opening belongs to a first visit; project pages, links to a section and the back button skip it
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    const goal = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    let from = '';
    try { from = sessionStorage.getItem('hw-from') || ''; sessionStorage.removeItem('hw-from'); } catch (e) { /* private window */ }
    if (!$('#heroName')) $$('a[href^="index.html"]').forEach(l => l.addEventListener('click', () => { try { sessionStorage.setItem('hw-from', 'project'); } catch (e) { /* private window */ } }));
    const quick = !$('#heroName') || (goal && goal.id !== 'home') || (nav && nav.type === 'back_forward') || from === 'project' || /\/(attune|skiboundless|drift|derbydash|lumolink|pitch-room|zyyo|soybean|dance-of-equilibrium|dlz|rewind|wio)(\.html)?$/.test(document.referrer.split(/[?#]/)[0]);
    if (!quick) {
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        scrollTo(0, 0);
    }

    /* ================= the swarm =================
       name, what it likes to draw, colour, label colour. Phones get the first three. */
    const CREW = [
        ['Design', ['rule', 'paint'], '#ff5e00', '#111'],
        ['Strategy', ['trace', 'write'], '#111111', '#fff'],
        ['Engineering', ['paint'], '#75726c', '#fff'],
        ['Research', ['write'], '#aaa496', '#111'],
        ['Prototyping', ['paint', 'write'], '#ffb48a', '#111']
    ].slice(0, innerWidth < 700 ? 3 : 5);
    const layer = $('#agents');
    const mk = (cls, inner = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = inner; layer.append(d); return d; };
    const AG = CREW.map(([name, likes, color, ink], i) => {
        const a = { name, likes, color, q: [], busy: false, el: null, job: null, k: 1 };
        a.bx = mk('bx', '<i></i><i></i><i></i><i></i>'); a.sides = $$('i', a.bx);
        a.cur = mk('cur', `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 2l7.6 19.2 2.7-8 7.9-2.8z" fill="${color}" stroke="${ink === '#111' && color !== '#ff5e00' ? '#111' : '#fff'}" stroke-width="1" stroke-linejoin="round"/></svg><span>${name}</span>`);
        [a.bx, a.cur].forEach(e => { e.style.setProperty('--c', color); e.style.setProperty('--ink', ink); });
        a.x = innerWidth / 2 + (i - (CREW.length - 1) / 2) * Math.min(150, innerWidth * .27) - 40; a.y = innerHeight / 2 - 20;
        gsap.set(a.cur, { x: a.x, y: a.y, scale: 0, opacity: 0 });
        return a;
    });
    // same drawing, no cursor and quicker: used when everyone is busy
    const ghost = el => ({ ghost: true, x: 0, y: 0, k: .55, el });

    const box = el => el.getBoundingClientRect();
    const off = el => { const R = box(el); return R.bottom < 60 || R.top > innerHeight - 6 || !R.width; };
    const place = (a, x, y) => {
        if (a.ghost) return;
        a.x = clamp(x, -10, innerWidth - 122); a.y = clamp(y, -30, innerHeight + 10);
        gsap.set(a.cur, { x: a.x, y: a.y });
    };
    // one movement; ends at once when the visitor has scrolled the target away
    const drive = (a, dur, ease, tick) => new Promise(res => {
        if (a.el && off(a.el)) { res(); return; }
        const o = { p: 0 };
        const tw = gsap.to(o, {
            p: 1, duration: dur * SLOW * a.k, ease, onComplete: res,
            onUpdate: () => { tick(o.p); if (o.p < 1 && a.el && off(a.el)) { tw.kill(); res(); } }
        });
    });
    const travel = (a, target) => {
        if (a.ghost) return Promise.resolve();
        const sx = a.x, sy = a.y, t0 = target(), far = Math.hypot(t0.x - sx, t0.y - sy);
        if (far < 6) return Promise.resolve();
        // slow start, quick middle, soft landing
        return drive(a, clamp(far / 1400, .28, .65), 'power3.inOut', p => {
            const t = target(), arc = Math.sin(p * Math.PI) * Math.min(70, far * .14), d = Math.hypot(t.x - sx, t.y - sy) || 1;
            place(a, lerp(sx, t.x, p) + (t.y - sy) / d * arc, lerp(sy, t.y, p) - (t.x - sx) / d * arc);
        });
    };

    /* ================= letters ================= */
    const splitLetters = root => {
        const out = [];
        const walk = node => [...node.childNodes].forEach(n => {
            if (n.nodeType === 3) {
                const frag = document.createDocumentFragment();
                n.textContent.split(/(\s+)/).forEach(w => {
                    if (!w) return;
                    if (/^\s+$/.test(w)) { frag.append(' '); return; }
                    const ws = document.createElement('span'); ws.className = 'w';
                    [...w].forEach(ch => { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; ws.append(c); out.push(c); });
                    frag.append(ws);
                });
                n.replaceWith(frag);
            } else if (n.nodeType === 1) walk(n);
        });
        walk(root);
        return out;
    };
    const NS = 'http://www.w3.org/2000/svg', soft = gsap.parseEase('sine.inOut'), land = gsap.parseEase('power2.out');
    // puts the outline of a letter exactly on top of that letter: a hairline first, then the ink
    const glyph = (c, a, ink) => {
        const st = getComputedStyle(c), big = st.fontFamily.includes('Antonio'), F = window.GLYPHS[big ? 'antonio' : 'i' + st.fontWeight];
        const g = F && F.g[big ? c.textContent.toUpperCase() : c.textContent];
        if (!g) return null;
        const fs = parseFloat(st.fontSize), s = fs / F.upm, h = (F.asc + F.desc) * s;
        const mkSvg = fill => {
            const v = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
            v.setAttribute('class', 'g'); v.setAttribute('viewBox', `0 ${-F.asc} ${g[0]} ${F.asc + F.desc}`); v.setAttribute('aria-hidden', 'true');
            v.style.cssText = `width:${g[0] * s}px;height:${h}px;top:${(c.offsetHeight - h) / 2}px`;
            p.setAttribute('d', g[1]);
            if (fill) { p.setAttribute('fill', ink); v.style.clipPath = 'inset(0 100% 0 0)'; }
            else { p.setAttribute('fill', 'none'); p.setAttribute('stroke', ink === 'rgb(255, 255, 255)' && a.color === '#111111' ? ink : a.color || ink); p.setAttribute('stroke-width', clamp(fs / 90, .7, 1.4) / s); p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('pathLength', 1); p.setAttribute('stroke-dasharray', '1 1'); p.setAttribute('stroke-dashoffset', 1); }
            v.append(p); c.append(v);
            return { v, p };
        };
        const ln = mkSvg(false), fl = mkSvg(true), len = ln.p.getTotalLength();
        return {
            set(t) {
                const k = land(clamp((t - .48) / .52));
                ln.p.setAttribute('stroke-dashoffset', 1 - soft(clamp(t / .7)));
                fl.v.style.clipPath = big ? `inset(${(1 - k) * 80}% -5% -5% -5%)` : `inset(-5% ${(1 - k) * 110 - 5}% -5% -5%)`;
                if (t >= 1) { c.classList.add('on'); ln.v.remove(); fl.v.remove(); }
            },
            pen(t) { const q = ln.p.getPointAtLength(len * soft(clamp(t / .7))), R = box(c); return { x: R.left + q.x * s, y: R.top + (c.offsetHeight - h) / 2 + (q.y + F.asc) * s }; }
        };
    };
    // one cursor draws a run of letters; the next one starts while the last is still filling
    const drawLetters = async (a, chars, each, overlap, inkOf) => {
        const first = chars[0];
        await travel(a, () => ({ x: box(first).left, y: box(first).top + box(first).height * .5 }));
        const n = chars.length, span = each * overlap, total = (n - 1) * each + span, G = [];
        await drive(a, total, 'sine.inOut', p => {
            const t = p * total;
            for (let i = 0; i < n; i++) {
                const q = clamp((t - i * each) / span);
                if (!q || G[i] === 'done') continue;
                if (!G[i]) G[i] = glyph(chars[i], a, inkOf(chars[i])) || 'none';
                if (G[i] === 'none') { chars[i].classList.add('on'); G[i] = 'done'; continue; }
                G[i].set(q);
                if (q >= 1) G[i] = 'done';
            }
            if (a.ghost) return;
            const i = Math.min(n - 1, Math.floor(t / each));
            if (G[i] && G[i].pen) { const P = G[i].pen(clamp((t - i * each) / span)); place(a, lerp(a.x, P.x, .36), lerp(a.y, P.y, .36)); }
        });
    };

    /* ================= four ways to draw ================= */
    // follows an element with four real lines, one after the other
    const follow = (a, el) => { const R = box(el); gsap.set(a.bx, { x: R.left, y: R.top, width: R.width, height: R.height }); return R; };
    const outline = async (a, el) => {
        if (a.ghost) return;
        await travel(a, () => ({ x: box(el).left, y: box(el).top }));
        if (off(el) || parseFloat(getComputedStyle(el).borderTopLeftRadius) > 8) return; // round tags are only filled in
        const R0 = follow(a, el), per = (R0.width + R0.height) * 2, part = [R0.width, R0.height, R0.width, R0.height].map(v => v / per);
        gsap.killTweensOf([a.bx, a.fade]);
        a.sides.forEach(s => { s.style.transform = 'scale(0)'; });
        gsap.set(a.bx, { opacity: 1 });
        await drive(a, clamp(per / 4600, .3, .52), 'sine.inOut', p => {
            const R = follow(a, el); let left = p, x = R.left, y = R.top;
            part.forEach((len, i) => {
                const f = soft(clamp(left / len)); left -= len;
                a.sides[i].style.transform = i % 2 ? `scale(1,${f})` : `scale(${f},1)`;
                if (f > 0) [x, y] = [[R.left + R.width * f, R.top], [R.right, R.top + R.height * f], [R.right - R.width * f, R.bottom], [R.left, R.bottom - R.height * f]][i];
            });
            place(a, x, y);
        });
    };
    // brush: wide strokes with a rounded head; it slows down at every turn
    const strokes = (W, H, n) => {
        const S = 12, head = Math.min(38, W * .1, H / n * .5), ph = Math.random() * 6;
        const edge = Array.from({ length: n + 1 }, (_, k) => Array.from({ length: S + 1 }, (_, i) => {
            if (!k) return -30; if (k === n) return H + 30;
            return k * H / n + (k % 2 ? 1 : -1) * (i / S - .5) * H / n * .4 + Math.sin(i / S * 5 + k * 2 + ph) * Math.min(4, H / n * .06);
        }));
        const at = (e, x) => { const t = clamp(x / W) * S, i = Math.min(S - 1, Math.floor(t)); return lerp(e[i], e[i + 1], t - i); };
        const xs = Array.from({ length: S + 1 }, (_, i) => W * i / S);
        return p => {
            const t = Math.min(p * n, n - 1e-4), k = Math.floor(t), f = lerp(t - k, soft(t - k), .75), right = k % 2 === 0;
            const lead = f * (W + head + 20) - head, x = right ? lead : W - lead, up = edge[k], lo = edge[k + 1], pts = [[-30, -30], [W + 30, -30]], tip = [];
            for (let j = 0; j <= 14; j++) { const v = j / 7 - 1; tip.push([x + (right ? 1 : -1) * head * Math.sqrt(1 - v * v), lerp(at(up, x), at(lo, x), j / 14)]); }
            if (right) {
                pts.push([W + 30, at(up, W)]);
                xs.filter(v => v > x).reverse().forEach(v => pts.push([v, at(up, v)]));
                pts.push(...tip);
                xs.filter(v => v < x).reverse().forEach(v => pts.push([v, at(lo, v)]));
                pts.push([-30, at(lo, 0)]);
            } else {
                pts.push([W + 30, at(lo, W)]);
                xs.filter(v => v > x).reverse().forEach(v => pts.push([v, at(lo, v)]));
                pts.push(...tip.reverse());
                xs.filter(v => v < x).reverse().forEach(v => pts.push([v, at(up, v)]));
                pts.push([-30, at(up, 0)]);
            }
            return { css: `polygon(${pts.map(q => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`).join(',')})`, x: clamp(x + (right ? head : -head), 0, W), y: (at(up, x) + at(lo, x)) / 2 };
        };
    };
    // the lines of text as they are laid out on screen
    const linesOf = el => {
        const R = box(el), range = document.createRange(), rows = [], rects = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) { range.selectNodeContents(walk.currentNode); rects.push(...range.getClientRects()); }
        rects.filter(q => q.width > 1 && q.height > 4).sort((p, q) => p.top - q.top || p.left - q.left).forEach(q => {
            const last = rows[rows.length - 1], mid = (q.top + q.bottom) / 2 - R.top;
            if (last && mid < last.b - 3) { last.l = Math.min(last.l, q.left - R.left); last.r = Math.max(last.r, q.right - R.left); last.b = Math.max(last.b, q.bottom - R.top); }
            else rows.push({ t: q.top - R.top, b: q.bottom - R.top, l: q.left - R.left, r: q.right - R.left });
        });
        return rows;
    };

    const DRAW = {
        async rule(a, el) {
            await travel(a, () => ({ x: box(el).left, y: box(el).top }));
            const W = el.offsetWidth, H = el.offsetHeight, up = el.classList.contains('v'), rise = up && el.parentElement.classList.contains('u');
            el.classList.add('live');
            // leader lines on a product are short, page rules are long
            await drive(a, up || W < 200 ? .4 : clamp(W / 1500, .5, 1.1), up || W < 200 ? 'power2.inOut' : 'expo.inOut', p => {
                el.style.transform = up ? `scaleY(${p})` : `scaleX(${p})`;
                const R = box(el);
                place(a, up ? R.left : R.left + W * p, up ? (rise ? R.bottom - H * p : R.top + H * p) : R.top);
            });
        },
        async trace(a, el) {
            const fs = parseFloat(getComputedStyle(el).fontSize);
            el.classList.add('live');
            const ink = getComputedStyle(el).color, slash = getComputedStyle(html).getPropertyValue('--acc').trim();
            const n = el._chars.length, inkOf = c => (c.closest('.sl') ? slash : ink);
            // many letters are in the air at once, so a title flows in as one movement
            const each = Math.min(fs > 40 ? .06 : .034, .95 / n);
            await drawLetters(a, el._chars, each, (fs > 40 ? .8 : .6) / each, inkOf);
        },
        async write(a, el) {
            const W = el.offsetWidth, H = el.offsetHeight;
            if (el.classList.contains('hero-side')) { // upright text, written along its own direction
                const up = el.classList.contains('l');
                await travel(a, () => ({ x: box(el).right, y: up ? box(el).bottom : box(el).top }));
                el.classList.add('live');
                await drive(a, 1.1, 'power2.inOut', p => { el.style.clipPath = up ? `inset(${(1 - p) * 100}% 0 0 0)` : `inset(0 0 ${(1 - p) * 100}% 0)`; const R = box(el); place(a, R.right + Math.sin(p * 60) * 3, up ? lerp(R.bottom, R.top, p) : lerp(R.top, R.bottom, p)); });
                if (up) await travel(a, () => ({ x: box(el).right, y: box(el).top - 44 }));
                return;
            }
            const rows = linesOf(el);
            if (!rows.length) return;
            const total = rows.reduce((n, q) => n + q.r - q.l, 0);
            await travel(a, () => ({ x: box(el).left + rows[0].l, y: box(el).top + lerp(rows[0].t, rows[0].b, .7) }));
            el.classList.add('live');
            await drive(a, clamp(total / 1500, .35, 1.9), 'sine.inOut', p => {
                let left = p * total, i = 0;
                while (i < rows.length - 1 && left > rows[i].r - rows[i].l) { left -= rows[i].r - rows[i].l; i++; }
                const q = rows[i], w = q.r - q.l, x = q.l + w * lerp(left / w, soft(clamp(left / w)), .6), top = i ? rows[i - 1].b : -20, bot = i === rows.length - 1 ? H + 20 : q.b;
                el.style.clipPath = `polygon(-20px -20px,${W + 20}px -20px,${W + 20}px ${top}px,${x}px ${top}px,${x}px ${bot}px,-20px ${bot}px)`;
                const R = box(el); place(a, lerp(a.x, R.left + x, .7), lerp(a.y, R.top + lerp(q.t, q.b, .68) + Math.sin(x / 9) * 2.5, .5));
            });
        },
        async 'write-svg'(a, el) {
            await travel(a, () => ({ x: box(el).left, y: box(el).top + box(el).height * .5 }));
            el.classList.add('live');
            await drive(a, .8, 'sine.inOut', p => { el.style.clipPath = `inset(-4px ${(1 - p) * 100}% -4px -4px)`; const R = box(el); place(a, R.left + R.width * p, R.top + R.height * .56); });
        },
        // a logo: every letter is outlined first, then one slanted edge of ink runs through all of them
        async logo(a, el) {
            const v = $('svg', el), g = $('g', v), P = $$('path', g), vb = v.viewBox.baseVal, n = P.length, s = box(v).width / vb.width;
            const make = (t, at) => { const e = document.createElementNS(NS, t); Object.entries(at).forEach(([k, x]) => e.setAttribute(k, x)); return e; };
            const id = 'ink' + Math.random().toString(36).slice(2, 8), cp = make('clipPath', { id }), edge = make('polygon', { points: '0,0 0,0 0,0' });
            cp.append(edge); v.prepend(cp); g.setAttribute('clip-path', `url(#${id})`);
            const L = P.map(p => { const q = make('path', { class: 'ln', d: p.getAttribute('d'), pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, 'stroke-width': 1.1 / s }); q.style.stroke = a.color || 'var(--ink)'; v.append(q); return { q, len: q.getTotalLength() }; });
            el._tidy = () => { g.removeAttribute('clip-path'); cp.remove(); L.forEach(l => l.q.remove()); };
            await travel(a, () => ({ x: box(el).left, y: box(el).top + box(el).height * .5 }));
            el.classList.add('live');
            const span = .34, lag = (.66 - span) / Math.max(1, n - 1), lean = vb.height * .45;
            await drive(a, 1.35, 'sine.inOut', p => {
                L.forEach((l, i) => l.q.setAttribute('stroke-dashoffset', 1 - soft(clamp((p - i * lag) / span))));
                const x = lerp(-lean, vb.width + lean, soft(clamp((p - .3) / .7)));
                edge.setAttribute('points', `-20,-20 ${x + lean},-20 ${x - lean},${vb.height + 20} -20,${vb.height + 20}`);
                if (a.ghost) return;
                const i = Math.min(n - 1, Math.floor(p / (lag + 1e-4) * .8)), R = box(v);
                const q = p < .7 ? L[i].q.getPointAtLength(L[i].len * soft(clamp((p - i * lag) / span))) : { x: clamp(x, 0, vb.width), y: vb.height * .5 };
                place(a, lerp(a.x, R.left + q.x * s, .3), lerp(a.y, R.top + q.y * s, .3));
            });
        },
        async paint(a, el) {
            const W = el.offsetWidth, H = el.offsetHeight, n = clamp(Math.round(H / 84), 2, 7), brush = strokes(W, H, n);
            await outline(a, el);
            el.classList.add('live');
            el.style.clipPath = brush(0).css;
            // the picture starts a touch large and eases down into its frame while it is painted
            const img = $('img', el), dur = clamp(n * W / 2400, .55, 1.8);
            if (img) gsap.fromTo(img, { scale: 1.08 }, { scale: 1, duration: dur + 1, ease: 'expo.out', clearProps: 'transform' });
            await drive(a, dur, 'sine.inOut', p => {
                const s = brush(p); el.style.clipPath = s.css;
                if (a.ghost) return;
                const R = follow(a, el); place(a, R.left + s.x, R.top + clamp(s.y, 0, H));
            });
            if (!a.ghost) { const o = a.fade = { p: 0 }; gsap.to(o, { p: 1, duration: .6, ease: 'power2.out', onUpdate: () => { follow(a, el); a.bx.style.opacity = 1 - o.p; } }); }
        }
    };

    /* ================= targets ================= */
    const partsOf = el => (el.hasAttribute('data-d') ? [el] : $$('[data-d]', el));
    $$('[data-d="trace"]').forEach(el => { el.setAttribute('aria-label', el.textContent.replace(/\s*\/\s*$/, '').trim()); el._chars = splitLetters(el); });
    const settle = p => {
        if (p.classList.contains('done')) return;
        p.classList.add('done'); p.classList.remove('live');
        p.style.clipPath = ''; p.style.transform = '';
        if (p._tidy) p._tidy();
        if (p._chars) { p._chars.forEach(c => { c.classList.add('on'); c.style.cssText = ''; }); $$('.g', p).forEach(g => g.remove()); }
    };
    const finish = (el, a) => {
        if (el._done) return;
        el._done = true;
        partsOf(el).forEach(settle);
        if (el._then) el._then(a);
    };
    const picture = el => $('img', el);
    const ready = img => !img || (img.complete && img.naturalWidth) || Promise.race([img.decode().catch(() => { }), new Promise(r => setTimeout(r, 900))]);
    const solo = async el => {
        if (el._done || el._solo) return;
        el._solo = true;
        await ready(picture(el));
        await Promise.all(partsOf(el).filter(p => p.getClientRects().length).map(p => DRAW[p.dataset.d](ghost(p), p).then(() => settle(p))));
        finish(el);
    };
    const pump = async a => {
        if (a.busy) return;
        a.busy = true;
        a.cur.classList.remove('idle');
        while (a.q.length) {
            const el = a.q.shift();
            if (el._done || el._solo) continue;
            if (off(el)) { finish(el); continue; }
            a.job = el;
            await ready(picture(el));
            for (const p of partsOf(el)) {
                if (off(p) || !p.getClientRects().length) { settle(p); continue; }
                // the line above a row draws itself while the cursor already writes the words
                if (p.dataset.d === 'rule' && p.offsetWidth > 260) { DRAW.rule(ghost(p), p).then(() => settle(p)); continue; }
                a.el = p;
                await DRAW[p.dataset.d](a, p);
                a.el = null;
                settle(p);
            }
            if (a.bx.style.opacity === '1') a.bx.style.opacity = 0;
            a.job = null;
            finish(el, a);
        }
        a.busy = false;
        a.cur.classList.add('idle');
    };
    const load = a => a.q.length + (a.busy ? 1 : 0);
    const dispatch = (el, force) => {
        if (el._done || el._sent) return;
        el._sent = true;
        if (off(el)) { finish(el); return; }
        const kind = partsOf(el)[0].dataset.d, fans = AG.filter(x => x.likes.includes(kind)).sort((x, y) => x.likes.indexOf(kind) - y.likes.indexOf(kind));
        if (el.dataset.d === 'rule') { solo(el); return; }
        // someone who likes this work and is free, then anyone free, then the shortest queue
        const a = fans.find(x => !load(x)) || AG.find(x => !load(x)) || AG.reduce((m, x) => (load(x) < load(m) ? x : m));
        if (!force && load(a) > 1) { solo(el); return; }
        a.q.push(el);
        pump(a);
        // nobody got to it in time: it draws itself, so the page never waits
        if (!force) gsap.delayedCall(.65, () => { if (a.job !== el) solo(el); });
    };

    /* ================= opening ================= */
    const photo = $('#heroPhoto'), name = $('#heroName');
    const nameChars = !name ? [] : $$('.ln', name).flatMap(ln => { const t = ln.textContent; ln.textContent = ''; return [...t].map(ch => { const s = document.createElement('span'); s.className = 'c'; s.textContent = ch; ln.append(s); return s; }); });
    // the picture sits on whole screen pixels, so no line shows where the letters cross its edge
    const snap = () => {
        const over = $('#heroNameOver'); if (!photo || !over) return;
        photo.removeAttribute('style'); over.removeAttribute('style');
        const O = photo.offsetParent.getBoundingClientRect(), p = photo.getBoundingClientRect(), n = name.getBoundingClientRect(), D = devicePixelRatio || 1, q = v => Math.round(v * D) / D;
        const L = q(p.left), T = q(p.top), put = (e, o) => Object.entries(o).forEach(([k, v]) => e.style.setProperty(k, typeof v === 'number' ? v + 'px' : v, 'important'));
        put(photo, { left: L - O.left, top: T - O.top, width: q(p.right) - L, height: q(p.bottom) - T, transform: 'none', 'aspect-ratio': 'auto' });
        put(over, { left: n.left - L, top: n.top - T, width: n.width, margin: '0', transform: 'none' });
    };
    if (photo) { snap(); if (document.fonts) document.fonts.ready.then(snap); addEventListener('resize', snap); }
    const opening = async () => {
        // everyone draws a few letters of the name
        const per = nameChars.length / AG.length;
        await Promise.all(AG.map(async (a, i) => {
            const mine = nameChars.slice(Math.round(i * per), Math.round((i + 1) * per));
            a.busy = true; a.el = name; a.cur.classList.remove('idle');
            await drawLetters(a, mine, .52, 1.7, () => '#111');
            mine.forEach(c => { c.classList.add('on'); $$('.g', c).forEach(g => g.remove()); });
            a.el = null; a.busy = false;
        }));
        name.classList.add('done');
        if (!photo) dispatch($('.role'), true);
        else photo._then = a => {
            dispatch($('.hero-tag'), true);
            if (a && !off(photo) && !a.q.length) travel(a, () => ({ x: box(photo).right + 12, y: box(photo).bottom - 88 }));
        };
        // the cursor that wrote the first paragraph rests below the text, not on top of the second one
        $('.hero-bottom .desc')._then = a => { if (a && innerWidth > 1000 && !a.q.length) travel(a, () => ({ x: box($('.intro')).left + 4, y: box($('.intro')).bottom + 16 })); };
        $('.role')._then = a => { if (a && innerWidth > 1000 && !a.q.length) travel(a, () => ({ x: box($('.role')).right + 14, y: box($('.role')).top + 4 })); };
        // the one that wrote the second paragraph rests in the open space under the name
        const second = $$('.hero-bottom .desc')[1];
        if (second && !photo) second._then = a => { if (a && innerWidth > 1000 && !a.q.length) travel(a, () => ({ x: box($('.intro')).left + 128, y: box($('.intro')).bottom + 16 })); };
        [...(photo ? [photo] : []), ...$$('.hero-bottom .desc'), $('.ctas a'), ...$$('.hero-side'), ...$$('.ctas a').slice(1)].forEach(e => dispatch(e, true));
    };

    /* ================= scroll ================= */
    const scenes = () => {
        $$('[data-b]:not([data-manual])').forEach(el => ScrollTrigger.create({
            trigger: el, once: true, onEnter: () => dispatch(el), start: partsOf(el)[0].dataset.d === 'paint' && el.offsetHeight > 120 ? '25% bottom' : 'top 94%'
        }));
        gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
        // resting cursors leave as soon as the visitor scrolls
        addEventListener('scroll', () => { if (scrollY > 30) html.classList.add('moved'); }, { passive: true });
        $$('a[href^="#"]').forEach(link => link.addEventListener('click', ev => {
            const target = $(link.getAttribute('href'));
            if (!target) return;
            ev.preventDefault();
            target.scrollIntoView();
        }));
    };

    /* ================= loader ================= */
    const fonts = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 2500))]);
    if (quick) {
        html.classList.remove('locked');
        if ($('#loader')) $('#loader').remove();
        AG.forEach(a => gsap.set(a.cur, { scale: 1, opacity: 1, clearProps: 'opacity' }));
        fonts.then(() => {
            if (goal) goal.scrollIntoView();
            requestAnimationFrame(() => {
                scenes();
                ScrollTrigger.refresh();
                if (name) {
                    nameChars.forEach(c => c.classList.add('on')); name.classList.add('done');
                    $$('[data-manual]').forEach(el => finish(el));
                }
                // coming back to a page that was already read: everything is simply there
                if (nav && nav.type === 'back_forward') $$('[data-b]').forEach(el => finish(el));
                AG.forEach(a => { if (!a.busy) a.cur.classList.add('idle'); });
                $$('img').forEach(img => { img.loading = 'eager'; });
            });
        });
        return;
    }
    html.classList.add('loading');
    const spawn = gsap.timeline();
    AG.forEach((a, i) => spawn.to(a.cur, { scale: 1, opacity: 1, duration: .8, ease: 'expo.out', clearProps: 'opacity' }, .1 + i * .56 / (CREW.length - 1)));
    const hero = !photo ? null : Promise.race([$('img', photo).decode().catch(() => { }), new Promise(r => setTimeout(r, 4000))]);
    Promise.all([fonts, hero, spawn.then()]).then(() => {
        scenes();
        ScrollTrigger.refresh();
        gsap.timeline()
            .to('#loader .l', { xPercent: -101, duration: .9, ease: 'expo.inOut', force3D: true }, .35)
            .to('#loader .r', { xPercent: 101, duration: .9, ease: 'expo.inOut', force3D: true }, '<')
            .call(() => html.classList.remove('loading'), null, '-=.3')
            .call(() => {
                $('#loader').remove();
                html.classList.remove('locked');
                const deep = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
                if (deep) deep.scrollIntoView();
            })
            .call(opening, null, .85)
            // fetch the rest in the background, so a picture is ready before a cursor reaches it
            .call(() => $$('img').forEach(img => { img.loading = 'eager'; }), null, 1.6);
    });
})();

/* v7.6: one argument, turn by turn (Wio page) */
(() => {
    const box = document.querySelector('.argue'); if (!box) return;
    const btn = [...box.querySelectorAll('.plate button')], dots = [...box.querySelectorAll('u')], plate = box.querySelector('.plate');
    const no = box.querySelector('.tn strong'), a = box.querySelector('.arg-say .a q'), b = box.querySelector('.arg-say .b q'), play = box.querySelector('.play');
    let at = 15, timer = 0, asked = false;
    const show = n => {
        at = n; const t = btn[n - 1]; no.textContent = 'Turn ' + n; a.textContent = t.dataset.a; b.textContent = t.dataset.bb;
        plate.style.setProperty('--x', (4 + (n - 1) / 19 * 92) + '%'); dots.forEach(d => d.classList.toggle('on', +d.dataset.n === n));
    };
    const stop = () => { clearTimeout(timer); timer = 0; play.textContent = at === 20 ? 'Play again' : 'Play'; play.setAttribute('aria-pressed', 'false'); };
    const next = () => { if (at >= 20) return stop(); show(at + 1); timer = setTimeout(next, 900 + (a.textContent.length + b.textContent.length) * 21); };
    const start = () => { if (at >= 20 || !asked) show(1); asked = true; play.textContent = 'Pause'; play.setAttribute('aria-pressed', 'true'); timer = setTimeout(next, 2800); };
    btn.forEach((t, i) => { const go = () => { if (timer) stop(); asked = true; show(i + 1); }; t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') go(); }); t.addEventListener('click', go); t.addEventListener('focus', () => t.matches(':focus-visible') && go()); });
    play.addEventListener('click', () => (timer ? stop() : start()));
    new IntersectionObserver(e => { if (!e[0].isIntersecting && timer) stop(); }).observe(box);
    show(15);
})();

/* v7.7: small machines that run only while they are on screen */
(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const run = (el, draw) => { // draw(seconds) while visible; one still frame when motion is reduced
        let raf = 0, t = 0, last = 0; const step = now => { t += Math.min(.05, (now - last) / 1000); last = now; draw(t); raf = requestAnimationFrame(step); };
        new IntersectionObserver(e => { cancelAnimationFrame(raf); if (e[0].isIntersecting && !calm) { last = performance.now(); raf = requestAnimationFrame(step); } }, { rootMargin: '80px' }).observe(el);
        draw(calm ? 2.2 : 0);
    };
    const wall = document.querySelector('.wall');
    if (wall) {
        const cv = wall.querySelector('canvas'), g = cv.getContext('2d'), N = cv.width, img = g.createImageData(N, N), R = Math.round(N * .2), S = 2 * R + 1;
        const base = new Float32Array(N * N), sum = new Float32Array(N * N), K = new Float32Array(S * S), at = i => .25 + i * .125;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N; base[y * N + x] = .905 - .12 * v + .1 * Math.exp(-((u - .62) ** 2 / .12 + v * v / .1)) + (Math.sin(x * 2.1) + Math.sin(y * 2.3)) * .0035 + (Math.random() - .5) * .009; }
        const h = r => .5 * Math.exp(-r / .017) + .5 * Math.exp(-r / .062);
        for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { // light from above: the upper slope catches it, the lower slope loses it, a soft shadow falls
            const u = x / N, v = y / N, e = .004, q = (a, b) => h(Math.sqrt(a * a + b * b + .00006)), dy = (q(u, v + e) - q(u, v - e)) / (2 * e), edge = Math.max(0, 1 - Math.hypot(x, y) / R);
            K[(y + R) * S + x + R] = (dy * .034 - .2 * Math.exp(-(u * u / .00022 + (v - .034) ** 2 / .0011)) + .1 * Math.exp(-(u * u + (v + .004) ** 2) / .00008)) * Math.min(1, edge * 2.4);
        }
        const ring = [[2, 0], [3, 1], [4, 2], [3, 3], [2, 4], [1, 3], [0, 2], [1, 1]], amp = new Float32Array(25), dent = new Float32Array(25), waves = [];
        const near = (a, b, n) => { let d = Math.abs(a - b) % n; return Math.min(d, n - d); };
        const P = {
            login: (c, r, t) => .5 + .38 * Math.sin(t * 2.2 - (c + r) * .75), lonely: (c, r, t) => (c === 2 && r === 2 ? .18 + .9 * Math.pow(.5 + .5 * Math.sin(t * 1.35), 1.6) : 0),
            stuck: (c, r, t) => { const s = (t / 1.5) % 1; return c === 2 || r === 2 ? .3 + .55 * Math.exp(-s * 6) * Math.cos(s * 34) + .1 : 0; },
            inspired: (c, r, t) => { const path = [[2, 2], [2, 1], [3, 1], [3, 0], [4, 0]], s = (t / 2.6 % 1) * 7, i = path.findIndex(q => q[0] === c && q[1] === r); return i < 0 ? 0 : 1.15 * Math.exp(-((s - i) ** 2) / (s > i ? 2.6 : .35)); },
            thinking: (c, r, t) => { const i = ring.findIndex(q => q[0] === c && q[1] === r); if (i < 0) return 0; let d = (t * 3.4 - i) % 8; if (d < 0) d += 8; return Math.exp(-d / 1.7) + .5 * Math.exp(-(8 - d) * 2.4); },
            disconnected: (c, r, t) => { const i = ring.findIndex(q => q[0] === c && q[1] === r); if (i < 0) return c === 1 && r === 2 ? .3 : 0; return c < 2 ? .5 + .4 * Math.sin(t * 2 - r) : .34 * Math.max(0, Math.sin(t * 2 - r - 2.4)) * (Math.sin(t * .9) > -.2 ? 1 : 0); }
        };
        const btn = [...wall.querySelectorAll('.pt button')], said = wall.querySelector('.said'), words = said.dataset.w.split(','); let cur = 'login', since = 0, own = false, clock = 0;
        const pick = k => { cur = k; since = clock; btn.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === k))); }; pick('login');
        btn.forEach(b => b.addEventListener('click', () => { own = true; pick(b.dataset.p); }));
        const press = e => { const b = cv.getBoundingClientRect(), c = Math.round(((e.clientX - b.left) / b.width - .25) / .125), r = Math.round(((e.clientY - b.top) / b.height - .25) / .125); if (c < 0 || c > 4 || r < 0 || r > 4) return; dent[r * 5 + c] = 1.05; waves.push([c, r, clock]); if (waves.length > 5) waves.shift(); said.textContent = words[r * 5 + c]; };
        cv.addEventListener('pointerdown', press);
        const draw = t => {
            clock = t; if (!own && t - since > 6.5) { const k = btn.map(b => b.dataset.p); pick(k[(k.indexOf(cur) + 1) % k.length]); }
            sum.set(base);
            for (let i = 0; i < 25; i++) {
                const c = i % 5, r = i / 5 | 0; amp[i] += (P[cur](c, r, t - since + 1) - amp[i]) * .16; dent[i] *= .965; let a = amp[i] - dent[i] * 1.1;
                for (const w of waves) { const age = t - w[2]; if (age < 2.4) { const d = Math.hypot(c - w[0], r - w[1]); if (d > .1) a += .52 * Math.exp(-((age * 3.2 - d) ** 2) / .5) * Math.exp(-age * 1.1); } }
                if (Math.abs(a) < .012) continue;
                const X = Math.round(at(c) * N), Y = Math.round(at(r) * N);
                for (let y = -R; y <= R; y++) { let o = (Y + y) * N + X - R, k = (y + R) * S; for (let x = 0; x < S; x++) sum[o + x] += K[k + x] * a; }
            }
            const d = img.data; for (let i = 0, j = 0; i < sum.length; i++, j += 4) { const v = sum[i]; d[j] = v * 245; d[j + 1] = v * 242; d[j + 2] = v * 235; d[j + 3] = 255; }
            g.putImageData(img, 0, 0);
        };
        run(wall, draw);
    }
    const turn = document.querySelector('.turn');
    if (turn) {
        const path = turn.querySelector('.gone'), L = path.getTotalLength(), me = turn.querySelector('.me'), hl = turn.querySelector('.hl'), strip = turn.querySelector('.strip'), pods = [turn.querySelector('.pod.l'), turn.querySelector('.pod.r')];
        const sig = [...turn.querySelectorAll('.rw')].map(r => [...r.querySelectorAll('i')].map(i => [i, parseFloat(i.style.left) / 100, parseFloat(i.style.width) / 100])); path.style.strokeDasharray = L;
        run(turn, t => { const f = calm ? .4 : Math.min(1, (t % 11.5) / 10.5), q = path.getPointAtLength(L * f); path.style.strokeDashoffset = L * (1 - f); [me, hl].forEach(c => { c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); }); strip.style.setProperty('--t', f);
            sig.forEach((row, k) => { let on = false; row.forEach(([i, a, w]) => { const hit = f >= a && f <= a + w; i.classList.toggle('on', f >= a); on = on || hit; }); pods[k].classList.toggle('buzz', on); }); });
    }
    const fall = document.querySelector('.fall');
    if (fall) {
        const dial = fall.querySelector('.dial'), pg = fall.querySelector('.pg'), no = fall.querySelector('strong'), sm = fall.querySelector('small'), say = sm.innerHTML, li = [...fall.querySelectorAll('li')]; if (!calm) fall.classList.add('run');
        run(fall, t => { const s = calm ? 6 : t % 13.5, k = s < 1.4 ? 0 : s < 3.2 ? 1 : s < 10.6 ? 2 : 3, left = k < 2 ? 30 : k === 2 ? Math.max(0, 30 - (s - 3.2) / 7.4 * 30) : 0;
            no.textContent = Math.ceil(left); pg.style.strokeDashoffset = 100 - left / 30 * 100; li.forEach((l, i) => l.classList.toggle('on', i === k)); dial.classList.toggle('sh', k === 1); dial.classList.toggle('act', k === 3); const m = k === 3 ? 'Help is being called.' : say; if (sm.innerHTML !== m) sm.innerHTML = m; });
    }
})();
