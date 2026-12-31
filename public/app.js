const $ = (id) => document.getElementById(id);
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const get = (n) => fetch(`./data/${n}.json`).then((r) => r.json());
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const nm = (n) => (SPR.dims[n] ? n : n === "whale" ? "puffer" : "fish");
const sp = (n, k = 1, cls = "") => SPR.img(nm(n), k, cls);
let D = {};

// ===== sound (synthesized with WebAudio, no files) =====
let ac, soundOn = true;
try { soundOn = localStorage.getItem("snd") !== "off"; } catch {}
const audio = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
function tone(type, f0, f1, dur, vol = 0.12, delay = 0) {
    const a = audio(), t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, f0, f1, vol = 0.18) {
    const a = audio(), n = a.sampleRate * dur, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
    s.buffer = buf; fl.type = "bandpass"; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.value = vol; s.connect(fl).connect(g).connect(a.destination); s.start();
}
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
const snd = {
    pop: () => tone("square", rnd(260, 380), rnd(700, 950), 0.08, 0.05),
    grab: () => tone("sine", 380, 760, 0.1, 0.12),
    plip: () => tone("sine", rnd(500, 650), rnd(180, 240), 0.1, 0.12),
    splash: () => { noise(0.35, 1800, 400); tone("sine", 320, 140, 0.15, 0.08); },
    plop: () => { tone("sine", 420, 150, 0.14, 0.14); noise(0.12, 900, 300, 0.08); },
    gulp: () => tone("sine", 320, 140, 0.07, 0.1),
    close: () => tone("square", 700, 250, 0.14, 0.05),
    crab: () => { tone("square", 1500, 900, 0.03, 0.05); tone("square", 1500, 900, 0.03, 0.05, 0.07); },
    jelly: () => { tone("sine", 520, 380, 0.25, 0.1); tone("sine", 380, 620, 0.25, 0.08, 0.12); },
    star: () => { tone("triangle", 880, 880, 0.25, 0.1); tone("triangle", 1320, 1320, 0.3, 0.08, 0.08); },
    note: (i) => tone("triangle", SCALE[i % 7], SCALE[i % 7], 0.45, 0.11),
    tick: (i) => { tone("square", SCALE[i % 7] / 2, SCALE[i % 7] / 2, 0.16, 0.05); tone("triangle", SCALE[i % 7], SCALE[i % 7], 0.3, 0.07, 0.05); },
    chime: () => [660, 880, 1100, 1320].forEach((f, i) => tone("triangle", f, f, 0.4, 0.09, i * 0.09)),
};
const play = (n, ...a) => { if (!soundOn) return; try { audio().resume?.(); snd[n](...a); } catch {} };
document.addEventListener("pointerdown", (e) => {
    const s = e.target.closest?.("[data-snd]")?.dataset.snd;
    if (s === "none") return;
    play(snd[s] ? s : "pop");
}, true);
const syncSnd = () => { $("snd").textContent = "sound: " + (soundOn ? "on" : "off"); $("snd").setAttribute("aria-pressed", soundOn); };
$("snd").addEventListener("click", () => { soundOn = !soundOn; try { localStorage.setItem("snd", soundOn ? "on" : "off"); } catch {} syncSnd(); });
syncSnd();

// ===== wallpaper: pixel clouds + sparkles =====
(() => {
    const w = $("wall"), C = [[6, 12, 8], [58, 8, 6], [30, 34, 5], [80, 44, 9], [12, 62, 6], [66, 78, 7]];
    C.forEach(([x, y, k]) => { w.insertAdjacentHTML("beforeend", `<img class="spr" alt="" src="${SPR.uri("cloud")}" style="left:${x}%;top:${y}%;width:${k * 18}px;image-rendering:pixelated">`); });
    for (let i = 0; i < 14; i++) w.insertAdjacentHTML("beforeend", `<img class="spr tw" alt="" src="${SPR.uri("spark")}" style="left:${rnd(2, 96)}%;top:${rnd(4, 94)}%;width:${[14, 21, 28][i % 3]}px;animation-delay:${rnd(0, 3)}s;image-rendering:pixelated">`);
})();
SPR.fill();

// ===== droplets (fixed layer) =====
function drip(x, y, k = 1) {
    if (reduce) return;
    for (let i = 0; i < k; i++) {
        const d = document.createElement("i"); d.className = "drop";
        d.style.cssText = `left:${x + rnd(-14, 14)}px;top:${y + rnd(0, 10)}px;--dx:${rnd(-14, 14)}px`;
        $("drops").appendChild(d); setTimeout(() => d.remove(), 900);
    }
}

// ===== tank: pixel canvas bubbles + food, swimming fish =====
const tankEl = $("tank"), wrap = $("wrap"), cv = $("tankfx"), ctx = cv.getContext("2d");
let TW = 800, TH = 500, dpr = 1, PX = 5;
const bubs = [], food = [], ptr = { x: 0, y: 0, in: false };
const GH = 9; // gravel height in sprite pixels
const FISH = [
    { s: "fish", k: 1 }, { s: "tetra", k: 0.8 }, { s: "tetra", k: 0.7 }, { s: "puffer", k: 0.85 }, { s: "fish", k: 0.7 },
];
const layer = $("fishLayer");
FISH.forEach((f) => {
    f.el = document.createElement("div"); f.el.className = "fish"; f.el.innerHTML = sp(f.s, f.k); layer.appendChild(f.el);
    f.x = rnd(80, 600); f.y = rnd(80, 260); f.vx = rnd(-30, 30); f.vy = 0; f.tx = f.x; f.ty = f.y; f.wait = 0; f.dir = 1; f.sp = rnd(40, 80);
});
// gravel tile + weeds
(() => {
    const c = document.createElement("canvas"); c.width = 16; c.height = GH; const g = c.getContext("2d");
    g.fillStyle = "#E8C38A"; g.fillRect(0, 0, 16, GH);
    g.fillStyle = "#C99A5E"; g.fillRect(0, 0, 16, 1);
    g.fillStyle = "#241B4D"; g.fillRect(0, 0, 16, 1); g.globalAlpha = 0; g.globalAlpha = 1;
    [[2, 3, "#FFB3D9"], [7, 5, "#B9763F"], [11, 2, "#fff"], [4, 7, "#7B5CFF"], [13, 6, "#FFB3D9"], [9, 7, "#B9763F"], [0, 5, "#fff"], [14, 3, "#B9763F"]].forEach(([x, y, col]) => { g.fillStyle = col; g.fillRect(x, y, 2, 1); g.fillRect(x, y + 1, 1, 1); });
    $("gravel").style.backgroundImage = `url(${c.toDataURL()})`;
    [[.03, 1.4], [.19, 1], [.47, 1.2], [.7, 1.5], [.93, 1], [.58, .9]].forEach(([x, k], i) => $("weeds").insertAdjacentHTML("beforeend", `<span class="wd" style="left:${x * 100}%;animation-delay:${-i * 0.7}s">${sp("weed", k)}</span>`));
})();
const measure = () => {
    const r = tankEl.getBoundingClientRect(); TW = r.width; TH = r.height; dpr = Math.min(2, devicePixelRatio || 1);
    PX = clamp(Math.round(TW / 190), 3, 7); wrap.style.setProperty("--px", PX + "px");
    cv.width = TW * dpr; cv.height = TH * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    FISH.forEach((f) => { f.w = SPR.w(f.s) * PX * f.k; f.h = SPR.h(f.s) * PX * f.k; });
    if (window.T) rest();
};
new ResizeObserver(measure).observe(tankEl); measure();
const bub = (x, y, k = 1, burst = false) => { for (let i = 0; i < k; i++) bubs.push({ x: x + rnd(-6, 6), y: y + rnd(-6, 6), r: Math.round(rnd(2, burst ? 5 : 4)), vy: -rnd(0.5, burst ? 2.2 : 1.5), vx: burst ? rnd(-1.4, 1.4) : 0, ph: rnd(0, 6.28) }); };
tankEl.addEventListener("pointermove", (e) => { const r = tankEl.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.in = true; });
tankEl.addEventListener("pointerleave", () => (ptr.in = false));
tankEl.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".critter")) return;
    const r = tankEl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (let i = 0; i < 4; i++) food.push({ x: x + rnd(-10, 10), y: y + rnd(-6, 6), vy: rnd(18, 30), age: 0 });
    bub(x, y, 5, true);
});
document.querySelectorAll(".critter").forEach((c) => c.addEventListener("click", () => {
    c.classList.remove("pinch"); void c.offsetWidth; c.classList.add("pinch");
    const r = c.getBoundingClientRect(), t = tankEl.getBoundingClientRect(); bub(r.left - t.left + r.width / 2, r.top - t.top, 6, true);
}));
let last = performance.now(), airT = 0;
const q = (v) => Math.round(v / PX) * PX;
function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; airT += dt;
    ctx.clearRect(0, 0, TW, TH);
    const floor = TH - GH * PX;
    if (airT > 0.2) { airT = 0; bub(TW * 0.915, floor - 6, 1); }
    for (let i = food.length - 1; i >= 0; i--) {
        const p = food[i]; p.age += dt; if (p.y < floor - 10) p.y += p.vy * dt; p.x += Math.sin(p.age * 3 + i) * 0.2;
        if (p.age > 24) { food.splice(i, 1); continue; }
        ctx.fillStyle = "#241B4D"; ctx.fillRect(q(p.x) - 1, q(p.y) - 1, PX + 2, PX + 2); ctx.fillStyle = "#FFE14D"; ctx.fillRect(q(p.x), q(p.y), PX, PX);
    }
    for (const f of FISH) {
        let near = null, nd = 1e9;
        for (const p of food) { const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < nd) { nd = d; near = p; } }
        if (near) { f.tx = near.x; f.ty = near.y; f.wait = 0; }
        else if (f.wait <= 0 || Math.hypot(f.tx - f.x, f.ty - f.y) < 24) { f.tx = rnd(50, TW - 50); f.ty = rnd(PX * 6, floor - 80); f.wait = rnd(3, 7); }
        f.wait -= dt;
        const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy) || 1, s = f.sp * (near ? 2.4 : 1) * (PX / 5);
        let wx = (dx / d) * s, wy = (dy / d) * s * 0.6;
        if (ptr.in) { const px = f.x - ptr.x, py = f.y - ptr.y, pd = Math.hypot(px, py); if (pd < 110) { const k = 170 * (1 - pd / 110); wx += (px / pd) * k; wy += (py / pd) * k; } }
        f.vx += (wx - f.vx) * Math.min(1, dt * 2); f.vy += (wy - f.vy) * Math.min(1, dt * 2);
        f.x = clamp(f.x + f.vx * dt, f.w / 2, TW - f.w / 2); f.y = clamp(f.y + f.vy * dt, PX * 6 + f.h / 2, floor - f.h / 2);
        if (Math.abs(f.vx) > 8) f.dir = f.vx > 0 ? 1 : -1;
        f.el.style.transform = `translate(${q(f.x - f.w / 2)}px,${q(f.y - f.h / 2)}px) scaleX(${-f.dir})`;
        f.el.style.width = f.w + "px";
        if (near && nd < 16) { food.splice(food.indexOf(near), 1); play("gulp"); bub(f.x + f.dir * f.w * 0.4, f.y, 3); }
    }
    for (let i = bubs.length - 1; i >= 0; i--) {
        const b = bubs[i]; b.y += b.vy; b.x += b.vx + Math.sin((b.ph += 0.06)) * 0.35; b.vx *= 0.97;
        if (b.y < PX * 4) { bubs.splice(i, 1); continue; }
        const s = b.r * 2, x = q(b.x), y = q(b.y);
        ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(x, y, s, s);
        ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = Math.max(2, PX * 0.5); ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
        ctx.fillStyle = "#fff"; ctx.fillRect(x + 2, y + 2, 2, 2);
    }
    requestAnimationFrame(frame);
}
if (!reduce) requestAnimationFrame(frame);
else FISH.forEach((f, i) => (f.el.style.transform = `translate(${(i + 1) * TW / 6}px,${60 + (i % 3) * 70}px) scaleX(-1)`, f.el.style.width = f.w + "px"));

// ===== things in the tank (drag out of the water, or click) =====
const THINGS = [
    { id: "shell", x: 0.12, y: 0.82, heavy: true },
    { id: "clapper", x: 0.31, y: 0.83, heavy: true },
    { id: "chest", x: 0.52, y: 0.8, heavy: true },
    { id: "camera", x: 0.72, y: 0.84, heavy: true },
    { id: "book", x: 0.89, y: 0.82, heavy: true },
    { id: "receipt", x: 0.27, y: 0.4, float: true },
    { id: "bottle", x: 0.64, y: 0.22, float: true },
];
const T = (window.T = {}), M = {};
const inTank = (x, y) => { const r = wrap.getBoundingClientRect(); return x > r.left + 4 && x < r.right - 4 && y > r.top + 4 && y < r.bottom - 4; };
const setPos = (t) => { t.el.style.left = t.fx * 100 + "%"; t.el.style.top = t.fy * 100 + "%"; };
const restFy = (t) => (TH - (GH - 2) * PX - (SPR.h(t.id) * PX) / 2) / TH;
function rest() { Object.values(T).forEach((t) => { if (t.heavy && !t.el.classList.contains("drag") && !t.el.hidden) { t.rest = restFy(t); t.fy = t.rest; setPos(t); } else if (t.heavy) t.rest = restFy(t); }); }

function buildThings() {
    THINGS.forEach((d, i) => {
        const t = (T[d.id] = { ...d, fx: d.x, fy: d.y, rest: d.y }), m = M[d.id];
        const el = (t.el = document.createElement("button"));
        el.className = "thing" + (d.float ? " float" : ""); el.dataset.snd = "grab"; el.setAttribute("aria-label", `${m.label}: pull out of the tank`);
        el.style.setProperty("--d", -i * 0.7 + "s");
        el.innerHTML = `<span class="in">${sp(d.id, 1)}</span><small>${esc(m.label)}</small><span class="seen-b">${sp("check", 1)}</span>`;
        if (d.heavy) t.fy = t.rest = restFy(t);
        setPos(t); $("things").appendChild(el);

        let sx = 0, sy = 0, moved = false, down = false, lx = 0, ly = 0, out = false, loop = 0, dripT = 0;
        const place = (cx, cy) => {
            const r = wrap.getBoundingClientRect(); t.fx = (cx - r.left) / r.width; t.fy = (cy - r.top) / r.height; setPos(t);
            const o = !inTank(cx, cy);
            if (o !== out) { out = o; wrap.classList.toggle("hot", o); play(o ? "splash" : "plop"); drip(cx, cy, o ? 6 : 0); if (!o) bub(t.fx * TW, t.fy * TH, 6, true); }
            if (o && performance.now() - dripT > 90) { dripT = performance.now(); drip(cx, cy + 24, 1); }
        };
        const tick = () => {
            if (!down || !moved) return;
            if (ly > innerHeight - 100) scrollBy(0, 14); else if (ly < 120) scrollBy(0, -14);
            place(lx, ly); loop = requestAnimationFrame(tick);
        };
        el.addEventListener("pointerdown", (e) => {
            if (e.button > 0) return; down = true; moved = false; sx = lx = e.clientX; sy = ly = e.clientY; out = false;
            el.setPointerCapture(e.pointerId); el.style.transition = "none"; document.body.classList.add("grabbing");
        });
        el.addEventListener("pointermove", (e) => {
            if (!down) return; lx = e.clientX; ly = e.clientY;
            if (!moved && Math.hypot(lx - sx, ly - sy) > 6) { moved = true; el.classList.add("drag"); cancelAnimationFrame(loop); loop = requestAnimationFrame(tick); }
        });
        const up = (e) => {
            if (!down) return; down = false; cancelAnimationFrame(loop); document.body.classList.remove("grabbing"); wrap.classList.remove("hot");
            try { el.releasePointerCapture(e.pointerId); } catch {}
            el.classList.remove("drag");
            if (!moved) return pull(d.id, { x: e.clientX, y: e.clientY });
            if (!inTank(e.clientX, e.clientY)) return pull(d.id, { x: e.clientX, y: e.clientY });
            t.fx = clamp(t.fx, 0.07, 0.93);
            if (d.float) t.fy = clamp(t.fy, 0.14, 0.62);
            else { el.style.transition = "top 1.2s cubic-bezier(.5,0,.7,.9)"; t.fy = t.rest; el.classList.add("settle"); setTimeout(() => el.classList.remove("settle"), 1000); }
            setPos(t); bub(t.fx * TW, t.fy * TH * 0.8, 4); setTimeout(() => (el.style.transition = ""), 1300);
        };
        el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
        el.addEventListener("click", (e) => { if (e.detail === 0) pull(d.id); });
    });
}

// ===== pages (each pulled-out thing opens its own window-page) =====
const row = (l, r, b) => `<div class="row">${b ? `<b>${l}</b>` : `<span>${l}</span>`}<i class="dots2"></i><span>${r}</span></div>`;
const link = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
const chips = (a) => `<ul class="chips">${(a || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
const WIN = {
    shell: ["tb-aqua", "travel.txt"], clapper: ["tb-violet", "movies.txt"], chest: ["tb-sun", "projects.exe"], camera: ["tb-blue", "photos.jpg"],
    book: ["tb-violet", "reads.txt"], receipt: ["tb-orange", "experience.txt - The Reef Cafe"], bottle: ["tb-aqua", "bottle.msg"],
};
// ===== movies: a turning rack of DVD cases =====

const DVD = [
    ["--pink", "--violet"],
    ["--blue", "--aqua"],
    ["--orange", "--sun"],
    ["--lime", "--aqua"],
    ["--violet", "--pink"],
    ["--red", "--orange"]
];

const dvd = (x, i) => {
    const [c1, c2] = DVD[i % DVD.length];

    return `
    <button
      class="dvd"
      data-i="${i}"
      aria-label="${esc(x.title)}"
      style="--a:var(${c1});--b:var(${c2})"
    >
      <span class="disc" aria-hidden="true"></span>
      <span class="case">
        <span class="cover">
          ${
        x.poster
            ? `<img src="${esc(x.poster)}" alt="" loading="lazy">`
            : `
                <i class="dvdtop">DVD VIDEO</i>
                <strong>${esc(x.title)}</strong>
                <em>${esc(x.year)}</em>
              `
    }
        </span>
      </span>
    </button>
  `;
};

function initRack() {
    const rack = document.querySelector(".rack");
    const info = $("reelInfo");

    if (!rack) return;

    const items = [...rack.querySelectorAll(".dvd")];
    const n = items.length;

    if (!n) return;

    const step = (Math.PI * 2) / n;
    const TAU = Math.PI * 2;

    let rot = 0;
    let vel = 0;
    let snap = null;
    let drag = null;
    let front = -1;
    let running = false;
    let rx = 300;

    const frontIdx = () =>
        ((Math.round(-rot / step) % n) + n) % n;

    const layout = () => {
        rx = Math.max(120, rack.clientWidth * 0.34);

        items.forEach((el, i) => {
            const t = i * step + rot;
            const z = Math.cos(t);
            const d = (z + 1) / 2;

            el.style.transform = `
        translateX(-50%)
        translate(${Math.sin(t) * rx}px, ${-(1 - z) * 34}px)
        scale(${0.56 + 0.44 * d})
      `;

            el.style.zIndex = Math.round(d * 100);
            el.style.filter = `brightness(${0.6 + 0.4 * d})`;
        });

        const f = frontIdx();

        if (f !== front) {
            front = f;

            items.forEach((el, i) => {
                el.classList.toggle("on", i === f);
                el.setAttribute("aria-current", i === f);
            });

            const x = D.movies[f];

            info.innerHTML = `
        <b>${esc(x.title)}</b>
        <span class="meta">
          ${esc(x.year)} · ${"★".repeat(x.stars)}
        </span>
        <p>${esc(x.line)}</p>
      `;
        }
    };

    const loop = () => {
        if (!drag) {
            if (Math.abs(vel) > 0.0015) {
                rot += vel;
                vel *= 0.93;
                snap = null;
            } else {
                const to = snap ?? Math.round(rot / step) * step;

                rot += (to - rot) * 0.16;

                if (Math.abs(to - rot) < 0.0008) {
                    rot = to;
                    snap = null;
                    layout();
                    running = false;
                    return;
                }
            }
        }

        layout();
        requestAnimationFrame(loop);
    };

    const go = () => {
        if (!running) {
            running = true;
            requestAnimationFrame(loop);
        }
    };

    const toFront = (i) => {
        let d = (-i * step - rot) % TAU;

        if (d > Math.PI) d -= TAU;
        if (d < -Math.PI) d += TAU;

        snap = rot + d;
        vel = 0;
        go();
    };

    const nudge = (k) => {
        snap = (Math.round(rot / step) + k) * step;
        vel = 0;
        go();
    };

    rack.addEventListener("pointerdown", (e) => {
        if (e.button > 0) return;

        drag = {
            x: e.clientX,
            last: e.clientX,
            moved: false,
            item: e.target.closest(".dvd"),
            id: e.pointerId
        };

        vel = 0;
        snap = null;

        rack.setPointerCapture(e.pointerId);
    });

    rack.addEventListener("pointermove", (e) => {
        if (!drag) return;

        const dx = e.clientX - drag.last;
        drag.last = e.clientX;

        if (Math.abs(e.clientX - drag.x) > 5) {
            drag.moved = true;
        }

        if (drag.moved) {
            rot += dx / rx;
            vel = dx / rx;
            go();
        }
    });

    const up = () => {
        if (!drag) return;

        const d = drag;
        drag = null;

        if (!d.moved && d.item) {
            toFront(+d.item.dataset.i);
        } else {
            go();
        }
    };

    rack.addEventListener("pointerup", up);
    rack.addEventListener("pointercancel", up);

    rack.addEventListener("click", (e) => {
        const it = e.target.closest(".dvd");

        if (it && e.detail === 0) {
            toFront(+it.dataset.i);
        }
    });

    rack.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") {
            nudge(-1);
            e.preventDefault();
        }

        if (e.key === "ArrowLeft") {
            nudge(1);
            e.preventDefault();
        }
    });

    document.querySelector(".rack-prev")
        .addEventListener("click", () => nudge(1));

    document.querySelector(".rack-next")
        .addEventListener("click", () => nudge(-1));

    new ResizeObserver(layout).observe(rack);

    layout();
}
const VIEWS = {
    shell: () => `<div class="traits">${D.travel.traits.map((t) => `<div class="trait">${sp(t.icon, 1)}<h4>${esc(t.head)}</h4><p>${esc(t.text)}</p></div>`).join("")}</div>${chips(D.travel.places)}`,
    camera: () => { const R = ["4/5", "1/1", "3/4", "5/4", "4/3", "1/1"]; return `<div class="photos">${D.photos.map((f, i) => `<figure class="photo" style="--ph:${(i * 47 + 170) % 360};--r:${R[i % 6]}">${f.src ? `<img src="${esc(f.src)}" alt="${esc(f.caption)}" loading="lazy">` : ""}<figcaption>${esc(f.caption)} · ${esc(f.place)}</figcaption></figure>`).join("")}</div>`; },
    receipt: () => { const ex = D.experience; return `<div class="hang"><div class="cord"></div><div class="hk">${sp("hook", 1)}</div><div class="receipt"><div class="c"><div class="rico">${sp("fish", 1)}</div><h4>${esc(ex.cafe)}</h4><div>${esc(ex.subtitle)}</div><div class="sealine">~ ~ &gt;&lt;&gt; ~ ~ ~ &lt;&gt;&lt; ~ ~</div></div><hr>${row(esc(ex.table), new Date().toLocaleDateString("en-GB"))}${row("server", esc(ex.server))}<hr>${ex.items.map((i) => `<div class="item">${row(esc(i.role), esc(i.price), true)}<small>${esc(i.place)} · ${esc(i.dates)}<br>${esc(i.note)}</small></div>`).join("")}<hr><div class="total">${row("total experience","2 years", true)}</div>${row("tip", esc(ex.tip))}<hr><div class="c">thank you, come again!</div><div class="barcode"></div><div class="stamp">paid in curiosity</div></div></div>`; },
    chest: () => `<ul class="list">${D.projects.map((x) => `<li>${sp(x.icon || "fish", 1)}<div>${link(x.url, x.title)}<span class="meta">${esc(x.year)}</span><p>${esc(x.description)}</p></div></li>`).join("")}</ul>`,
    book: () => `<ul class="list">${D.articles.map((x) => `<li>${sp("jelly", 0.6)}<div>${link(x.url, x.title)}<span class="meta">${esc(x.source)}</span><p>${esc(x.why)}</p></div></li>`).join("")}</ul>`,
    clapper: () => `<div class="rack" tabindex="0" aria-label="Movies. Drag, or use the arrow keys, to spin the rack.">${D.movies.map(dvd).join("")}</div><div class="rack-ctl"><button class="btn rack-prev" aria-label="previous movie">&lt;</button><button class="btn rack-next" aria-label="next movie">&gt;</button></div><div class="reel-info" id="reelInfo" aria-live="polite"></div><p class="reel-hint">drag the rack to spin it</p>`,
    bottle: () => `<p class="pg-lede">the quickest way to reach me:</p><p class="btns">${D.profile.links.map((l) => link(l.url, l.label)).map((a) => a.replace("<a ", '<a class="btn" ')).join("")}</p><a class="btn def btnlink" href="#hi">write a message in a bottle</a>`,
};
const EXTRA = { receipt: () => (D.experience.blurb ? `<p class="pg-blurb">${esc(D.experience.blurb)}</p>${chips(D.experience.skills)}` : "") };
const ORDER = THINGS.map((t) => t.id), visited = new Set();
let current = null;
const hashId = () => { const m = location.hash.match(/^#\/(\w+)$/); return m && T[m[1]] ? m[1] : null; };
const segs = (el, n, on) => { if (el.children.length !== n) el.innerHTML = "<i></i>".repeat(n); [...el.children].forEach((c, i) => c.classList.toggle("on", i < on)); };
const setCount = () => { $("count").textContent = `opened ${visited.size} of ${THINGS.length}`; segs($("tsegs"), THINGS.length, visited.size); };

function returnThing(id, quiet) {
    const t = T[id]; if (!t) return;
    t.fx = rnd(0.15, 0.85); t.fy = 0.06; t.el.style.transition = "none"; setPos(t); t.el.hidden = false; void t.el.offsetWidth;
    t.fy = t.float ? rnd(0.2, 0.5) : t.rest; t.el.style.transition = "top 1.5s cubic-bezier(.35,.6,.5,1)"; setPos(t);
    t.el.classList.add("settle"); setTimeout(() => { t.el.classList.remove("settle"); t.el.style.transition = ""; }, 1600);
    if (!quiet) { play("plop"); bub(t.fx * TW, 40, 7, true); }
}
function showPage(id, at) {
    if (current && current !== id) returnThing(current, true);
    current = id; visited.add(id);
    const t = T[id], m = M[id], pg = $("page"), nx = M[ORDER[(ORDER.indexOf(id) + 1) % ORDER.length]], [tb, file] = WIN[id];
    t.el.hidden = true; t.el.classList.add("seen");
    pg.innerHTML = `<div class="win pgwin"><div class="tb ${tb}"><span class="tb-ic">${sp(id, 0.5)}</span><span class="tb-t">${esc(file)}</span>
      <span class="ctl"><button class="pg-min" aria-label="minimize" data-snd="close">_</button><button aria-label="maximize" tabindex="-1">□</button><button class="x pg-back" aria-label="close and put back in the tank" data-snd="close">×</button></span></div>
    <div class="pgbody"><aside class="pg-left"><span class="pg-ic" style="--px:9px">${sp(id, 1)}</span><span class="pg-kick">${esc(m.kicker)}</span><h1>${esc(m.title)}</h1><p class="pg-fact">${esc(m.fact)}</p>${(EXTRA[id] || (() => ""))()}
      <div class="pg-btns"><button class="btn pg-back" data-snd="close">&lt; back to the tank</button><button class="btn def pg-next" data-id="${nx.id}" data-snd="grab">next: ${esc(nx.label)} &gt;</button></div></aside>
      <section class="pg-right">${VIEWS[id]()}</section></div>
    <div class="status"><span>${visited.size} of ${THINGS.length} opened</span><span class="sp"></span><span class="hide-s">esc to close</span></div></div>`;
    const r = at || (() => { const b = t.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })();
    pg.style.setProperty("--cx", r.x + "px"); pg.style.setProperty("--cy", r.y - 30 + "px");
    pg.hidden = false; pg.scrollTop = 0; document.body.classList.add("paged");
    pg.classList.remove("in"); void pg.offsetWidth; pg.classList.add("in"); setCount(); if (id === "clapper") initRack();
    document.title = `${m.title} · ${D.profile.name}`;
}
function hidePage(back) {
    if (!current) return; const id = current; current = null;
    $("page").hidden = true; document.body.classList.remove("paged"); document.title = D.profile.name;
    returnThing(id, !back);
}
function pull(id, at) {
    if (current === id) return;
    play("splash"); if (at) drip(at.x, at.y, 8);
    history.pushState({ page: id }, "", "#/" + id); showPage(id, at);
}
function closePage() {
    if (history.state?.page) history.back();
    else { history.replaceState(null, "", location.pathname + location.search); hidePage(true); }
}
$("page").addEventListener("click", (e) => {
    const a = e.target.closest("a[href^='#']"), nx = e.target.closest(".pg-next");
    if (nx) { history.replaceState({ page: nx.dataset.id }, "", "#/" + nx.dataset.id); showPage(nx.dataset.id); return; }
    if (e.target.closest(".pg-min")) return e.target.closest(".pgwin").classList.toggle("min");
    if (e.target.closest(".pg-back")) return closePage();
    if (a) { history.replaceState(null, "", location.pathname + location.search); hidePage(true); }
});
document.querySelectorAll(".menubar,.taskbar").forEach((n) => n.addEventListener("click", (e) => { if (current && e.target.closest("a[href^='#']")) { history.replaceState(null, "", location.pathname + location.search); hidePage(true); } }));
addEventListener("keydown", (e) => { if (e.key === "Escape" && current) closePage(); });
addEventListener("popstate", () => { const id = history.state?.page || hashId(); if (id && T[id]) showPage(id); else hidePage(true); });

// desktop icons
document.querySelectorAll(".dicon").forEach((b) => b.addEventListener("click", (e) => {
    document.querySelectorAll(".dicon.sel").forEach((x) => x.classList.remove("sel")); b.classList.add("sel");
    const g = b.dataset.go; if (g === "tank") $("tank-sec").scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); else pull(g, { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 });
}));

// ===== cursor: a pixel fishing hook on a line (desktop only) =====
const HK = 3, HSX = 5, HSY = 14, EYE = [4.5 * HK, 0.6 * HK]; // sprite scale, hotspot, eye (line end)
let burst = () => {};
if (!reduce && matchMedia("(hover:hover)").matches) {
    document.documentElement.classList.add("hooked");
    const lc = $("linefx"), c2 = lc.getContext("2d"), hook = $("hook");
    hook.style.cssText = `--px:${HK}px;transform-origin:${EYE[0]}px ${EYE[1]}px`; hook.innerHTML = sp("hook", 1);
    let bs = [], mx = -200, my = -200, px = -200, ang = 0, seen = false;
    const size = () => { lc.width = innerWidth; lc.height = innerHeight; c2.imageSmoothingEnabled = false; };
    size(); addEventListener("resize", size);
    const COL = ["#FF4FA3", "#FFE14D", "#fff", "#3FD0E8", "#C8FF3D"];
    burst = (x, y, k = 12) => { for (let i = 0; i < k; i++) bs.push({ x, y, s: [4, 6, 8][i % 3], vx: rnd(-3, 3), vy: -rnd(1, 4), life: 1, c: COL[i % 5] }); };
    addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || (!e.clientX && !e.clientY)) return; mx = e.clientX; my = e.clientY; seen = true; });
    document.addEventListener("pointerleave", () => (seen = false));
    addEventListener("pointerdown", (e) => { hook.classList.remove("tug"); void hook.getBoundingClientRect(); hook.classList.add("tug"); if (!e.target.closest?.("#wrap")) burst(e.clientX, e.clientY, 10); });
    (function loop() {
        c2.clearRect(0, 0, lc.width, lc.height);
        for (const b of bs) { b.x += b.vx; b.y += b.vy; b.vy += 0.18; b.life -= 0.025; c2.globalAlpha = Math.max(0, b.life); c2.fillStyle = "#241B4D"; c2.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, b.s + 2, b.s + 2); c2.fillStyle = b.c; c2.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); }
        c2.globalAlpha = 1; bs = bs.filter((b) => b.life > 0);
        if (seen) {
            ang += (clamp((mx - px) * 1.4, -30, 30) - ang) * 0.14; px = mx;
            const hx = mx - HSX * HK, hy = my - HSY * HK, ex = hx + EYE[0], ey = hy + EYE[1];
            const sx = ex + ang * 0.8;
            c2.lineCap = "butt";
            c2.beginPath(); c2.moveTo(Math.round(sx), -4); c2.quadraticCurveTo(Math.round(ex + ang * 0.3), ey * 0.5, Math.round(ex), ey); c2.lineWidth = 7; c2.strokeStyle = "rgba(255,255,255,.85)"; c2.stroke();
            c2.lineWidth = 3; c2.strokeStyle = "#241B4D"; c2.stroke();
            hook.style.opacity = 1; hook.style.transform = `translate(${Math.round(hx)}px,${Math.round(hy)}px) rotate(${(ang * 0.4).toFixed(1)}deg)`;
        } else hook.style.opacity = 0;
        requestAnimationFrame(loop);
    })();
}

// ===== hero, checklist, dock =====
function buildHero(p) {
    document.title = p.name; $("mb-name").textContent = p.name.toLowerCase(); $("foot-name").textContent = p.name;
    const nameEl = $("name"); nameEl.setAttribute("aria-label", p.name);
    nameEl.innerHTML = p.name.toUpperCase().split(/\s+/).map((w) => `<span class="w" aria-hidden="true">${esc(w)}</span>`).join("");
    $("tagline").textContent = p.tagline; $("bio").textContent = p.bio;
    $("links").innerHTML = p.links.map((l) => `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("");
    const tz = p.timezone || undefined;
    const tick = () => {
        const now = new Date(); let t, gmt = "";
        try { t = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: tz }); gmt = new Intl.DateTimeFormat("en", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(now).find((x) => x.type === "timeZoneName")?.value.replace("GMT", "GMT ") || ""; }
        catch { t = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
        $("clock").textContent = `${p.city || "here"} • ${gmt ? gmt + " • " : ""}${t}`; $("foot-time").textContent = `${p.city || "here"} ${t}`;
        $("loc").textContent = `${p.city || "somewhere"}  ${gmt}  ${t}`;
    };
    tick(); setInterval(tick, 20000);
}
function buildChecks(L) {
    $("look-title").textContent = L.title; $("look-hint").textContent = L.hint;
    $("checks").innerHTML = L.items.map((x, i) => `<li><label class="check" data-snd="none"><input type="checkbox" data-i="${i}"><span class="box">${sp("check", 1)}</span><span class="txt"><b>${esc(x.text)}</b><small>${esc(x.sub)}</small></span></label></li>`).join("");
    const cta = $("cta"); cta.textContent = L.cta;
    const upd = (last) => {
        const boxes = [...document.querySelectorAll("#checks input")], n = boxes.filter((b) => b.checked).length, all = n === boxes.length;
        $("tickcount").textContent = `${n} / ${boxes.length} ticked`; segs($("lsegs"), 16, Math.round((n / boxes.length) * 16));
        const was = cta.classList.contains("match"); cta.classList.toggle("match", all); cta.textContent = all ? L.ctaDone : L.cta;
        if (all && !was) { play("chime"); const r = cta.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, 26); }
        else if (last?.checked) play("tick", n - 1); else if (last) play("close");
    };
    $("checks").addEventListener("change", (e) => upd(e.target));
    upd();
}
function buildDock(W) {
    W.forEach((w, i) => {
        const b = document.createElement("button"); b.className = "dk"; b.dataset.snd = "none";
        b.setAttribute("aria-label", w.word); b.innerHTML = `${sp(w.icon, 1)}<span class="tip">${esc(w.word)}</span>`;
        let to; b.addEventListener("click", () => { document.querySelectorAll(".dk.on").forEach((x) => x !== b && x.classList.remove("on")); b.classList.add("on"); play("note", i); clearTimeout(to); to = setTimeout(() => b.classList.remove("on"), 1800); });
        $("dock").appendChild(b);
    });
}
$("warn-ok").addEventListener("click", () => { play("chime"); $("warn").classList.add("gone"); });
$("warn-no").addEventListener("click", () => { const w = $("warn"); w.classList.remove("shake"); void w.offsetWidth; w.classList.add("shake"); });

// ===== contact form =====
$("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));

  const res = await fetch("https://formspree.io/f/maejkjyy", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(data),
  });
    const d = await res.json().catch(() => ({}));
    $("status").textContent = res.ok ? "bottle launched. thank you!" : (d.error || "could not send");
    if (res.ok) { e.target.reset(); play("chime"); }
});

// ===== load data =====
(async () => {
  const names = ["profile", "travel", "photos", "experience", "projects", "articles", "movies", "tank", "words", "looking"];
  const all = await Promise.all(names.map(get)); names.forEach((k, i) => (D[k] = all[i]));
  D.tank.forEach((m) => (M[m.id] = { ...m }));
  buildHero(D.profile); buildThings(); buildChecks(D.looking); buildDock(D.words); setCount(); measure();
  if (hashId()) showPage(hashId());
})();