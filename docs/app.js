// Sonarc website: links, scroll reveal, hero sonar, the listening demo, sounds explorer and gallery.
(() => {
  "use strict";

  // ---- Config: the one place to change where downloads and links point. ----
  const REPO = "garywu000/Sonarc";
  const DOWNLOAD = `https://github.com/${REPO}/releases/latest/download/Sonarc.dmg`;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  $$("[data-download]").forEach(a => (a.href = DOWNLOAD));
  $$("[data-repo-link]").forEach(a => (a.href = `https://github.com/${REPO}${a.dataset.path || ""}`));

  // ---- Nav and scroll reveal ----
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 20);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      // Stagger siblings that come in together.
      const siblings = $$(".reveal:not(.in)", e.target.parentElement);
      const i = Math.max(0, siblings.indexOf(e.target));
      setTimeout(() => e.target.classList.add("in"), reduceMotion ? 0 : i * 70);
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach(el => io.observe(el));

  // ---- Hero: sonar rings and sweep behind the icon (the app's welcome emblem) ----
  const sonar = $("#sonar");
  if (sonar) {
    const ctx = sonar.getContext("2d");
    const blips = Array.from({ length: 7 }, () => ({ a: Math.random() * Math.PI * 2, r: 0.35 + Math.random() * 0.6 }));
    let W, H, dpr, cx, cy;
    const size = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = sonar.clientWidth; H = sonar.clientHeight;
      sonar.width = W * dpr; sonar.height = H * dpr;
      const icon = $(".hero-mark img").getBoundingClientRect(), box = sonar.getBoundingClientRect();
      cx = icon.left + icon.width / 2 - box.left; cy = icon.top + icon.height / 2 - box.top;
    };
    const draw = t => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const R = Math.min(W / 2, 330);
      const a = (t / 5200) * Math.PI * 2;
      // Rotating sweep wedge.
      const g = ctx.createConicGradient ? ctx.createConicGradient(a - 0.9, cx, cy) : null;
      if (g) {
        g.addColorStop(0, "rgba(255,122,69,0)"); g.addColorStop(0.14, "rgba(255,122,69,0.07)"); g.addColorStop(0.1401, "rgba(255,122,69,0)");
        ctx.save();
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a - 0.9, a); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
        // Fade the wedge out toward the rim so it never sits on the headline as a hard shape.
        const fade = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R);
        fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "rgba(0,0,0,1)");
        ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = fade; ctx.fill();
        ctx.restore();
      }
      // Static range rings.
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath(); ctx.arc(cx, cy, R * i / 3, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,255,255,${0.05 - i * 0.008})`; ctx.lineWidth = 1; ctx.stroke();
      }
      // Expanding pings.
      for (let k = 0; k < 3; k++) {
        const p = ((t / 4200) + k / 3) % 1;
        ctx.beginPath(); ctx.arc(cx, cy, 80 + p * (R - 80), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,169,77,${0.35 * (1 - p) ** 1.6})`; ctx.lineWidth = 1.5; ctx.stroke();
      }
      // Blips light up as the sweep passes.
      blips.forEach(b => {
        const d = ((a - b.a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const glow = Math.max(0, 1 - d / 2.2);
        ctx.beginPath(); ctx.arc(cx + Math.cos(b.a) * b.r * R, cy + Math.sin(b.a) * b.r * R, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(90,216,240,${0.12 + glow * 0.8})`; ctx.fill();
      });
    };
    size(); addEventListener("resize", size);
    if (reduceMotion) draw(1500);
    else { const loop = t => { draw(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
    setTimeout(size, 900); // after the hero reveal settles
  }

  // Hero screenshot tilts toward the pointer and flattens as you scroll.
  const shot = $("#heroShot");
  if (shot && !reduceMotion) {
    let ry = 0;
    const apply = () => {
      const flat = Math.max(0, 8 - scrollY / 40);
      shot.style.setProperty("--rx", `${flat}deg`);
      shot.style.setProperty("--ry", `${ry}deg`);
    };
    addEventListener("pointermove", e => { ry = (e.clientX / innerWidth - 0.5) * 5; apply(); }, { passive: true });
    addEventListener("scroll", apply, { passive: true });
  }

  // ---- Listening demo ----
  const player = $("#player");
  if (player) {
    const clips = {
      original: "assets/audio/music-original.m4a",
      speakers: "assets/audio/music-speakers-sonarc.m4a",
      headphones: "assets/audio/music-headphones-sonarc.m4a",
    };
    const notes = {
      speakers: "Plays the clip as Sonarc processes it for MacBook speakers. On headphones, choose Headphones.",
      headphones: "Plays the clip as Sonarc processes it for earbuds and headphones.",
    };
    const ab = $(".ab", player), field = $("#field"), fctx = field.getContext("2d"), state = $("#fieldState");
    let ac, buffers = {}, nodes = null, startAt = 0, output = "speakers", version = "original", playing = false, loading = false, cued = true;
    const anaO = { data: null, smooth: new Float32Array(96) }, anaS = { data: null, smooth: new Float32Array(96) };
    ab.dataset.on = "original"; ab.dataset.cue = "true";

    async function load(name) {
      if (buffers[name]) return buffers[name];
      const res = await fetch(clips[name]);
      buffers[name] = await ac.decodeAudioData(await res.arrayBuffer());
      return buffers[name];
    }
    function source(buf, offset, when, dest, analyser) {
      const s = ac.createBufferSource(); s.buffer = buf; s.loop = true;
      s.connect(dest); s.connect(analyser); s.start(when, offset % buf.duration); return s;
    }
    async function start() {
      if (loading) return;
      loading = true; state.textContent = "Loading…";
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      await ac.resume();
      const [o, s] = await Promise.all([load("original"), load(output)]);
      if (!nodes) {
        const master = ac.createGain(); master.connect(ac.destination);
        const gO = ac.createGain(), gS = ac.createGain(); gO.connect(master); gS.connect(master);
        const aO = ac.createAnalyser(), aS = ac.createAnalyser();
        [aO, aS].forEach(a => { a.fftSize = 4096; a.smoothingTimeConstant = 0.75; });
        anaO.node = aO; anaS.node = aS; anaO.data = new Float32Array(aO.frequencyBinCount); anaS.data = new Float32Array(aS.frequencyBinCount);
        nodes = { master, gO, gS };
      }
      const when = ac.currentTime + 0.05;
      const offset = startAt ? (ac.currentTime - startAt) : 0;
      startAt = when - offset;
      nodes.sO = source(o, offset, when, nodes.gO, anaO.node);
      nodes.sS = source(s, offset, when, nodes.gS, anaS.node);
      setGains(true);
      playing = true; loading = false; player.classList.add("playing");
      $("#play").setAttribute("aria-label", "Pause");
      updateState();
    }
    function stop() {
      if (!nodes) return;
      try { nodes.sO.stop(); nodes.sS.stop(); } catch (_) {}
      playing = false; player.classList.remove("playing");
      $("#play").setAttribute("aria-label", "Play");
      // Remember where we were so play resumes in place.
      pausedAt = ac.currentTime - startAt;
      updateState();
    }
    let pausedAt = 0;
    function setGains(instant) {
      const on = version === "sonarc", t = ac.currentTime;
      // Equal-power crossfade, about 60 ms — the same switch as in the app.
      [[nodes.gS, on ? 1 : 0], [nodes.gO, on ? 0 : 1]].forEach(([g, v]) => {
        g.gain.cancelScheduledValues(t);
        if (instant) g.gain.setValueAtTime(v, t); else g.gain.setTargetAtTime(v, t, 0.02);
      });
    }
    function updateState() {
      state.textContent = playing ? (version === "sonarc" ? "Hearing Sonarc" : "Hearing the original") : "Press play";
      state.classList.toggle("on", playing && version === "sonarc");
    }
    function setVersion(v) {
      if (v === version) return;
      version = v; ab.dataset.on = v;
      if (cued && v === "sonarc") { cued = false; ab.dataset.cue = "false"; }
      $$("[data-version]", ab).forEach(b => b.setAttribute("aria-checked", String(b.dataset.version === v)));
      if (nodes && playing) setGains(false);
      if (!playing && !loading) start();
      updateState();
    }
    async function setOutput(o) {
      if (o === output) return;
      output = o;
      $$("[data-output]", player).forEach(b => b.setAttribute("aria-checked", String(b.dataset.output === o)));
      $("#playerNote").textContent = notes[o];
      if (playing) {
        const buf = await load(o), when = ac.currentTime + 0.03;
        const old = nodes.sS;
        nodes.sS = source(buf, when - startAt, when, nodes.gS, anaS.node);
        try { old.stop(when); } catch (_) {}
      }
    }
    $("#play").addEventListener("click", () => {
      if (playing) { stop(); }
      else { if (pausedAt && ac) startAt = ac.currentTime - pausedAt; start(); }
    });
    $$("[data-version]", ab).forEach(b => b.addEventListener("click", () => setVersion(b.dataset.version)));
    $$("[data-output]", player).forEach(b => b.addEventListener("click", () => setOutput(b.dataset.output)));
    addEventListener("keydown", e => {
      if (e.code !== "Space" || e.target.closest("input, textarea, button, summary, a")) return;
      const r = player.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      e.preventDefault();
      setVersion(version === "sonarc" ? "original" : "sonarc");
    });
    // Leaving the page pauses the demo.
    document.addEventListener("visibilitychange", () => { if (document.hidden && playing) stop(); });

    // Radial field: left is bass, right is detail, like the app's welcome visualizer.
    const BARS = 96;
    function bandsFor(ana, out) {
      if (!ana.node) { out.fill(0); return out; }
      ana.node.getFloatFrequencyData(ana.data);
      const nyq = ac.sampleRate / 2, bins = ana.data.length;
      const res = new Float32Array(BARS);
      for (let i = 0; i < BARS; i++) {
        // Bar 0 is on the left (bass); halfway round, on the right, is detail. Top and bottom mirror each other.
        const pos = 1 - Math.abs(1 - 2 * i / BARS);
        const f = 40 * Math.pow(16000 / 40, pos);
        const bin = Math.min(bins - 1, Math.round(f / nyq * bins));
        const lo = Math.max(0, Math.round(bin * 0.88)), hi = Math.min(bins - 1, Math.round(bin * 1.12) + 1);
        let sum = 0; for (let b = lo; b < hi; b++) sum += Math.pow(10, ana.data[b] / 10);
        const db = 10 * Math.log10(sum / Math.max(1, hi - lo) + 1e-12);
        // Tilt so the spectrum reads evenly across the circle.
        const v = Math.max(0, Math.min(1, (db + 92 + 9 * Math.log2(f / 1000)) / 62));
        out[i] += (v - out[i]) * 0.35; res[i] = out[i];
      }
      return res;
    }
    function drawField() {
      const dpr = Math.min(2, devicePixelRatio || 1), w = field.clientWidth, h = field.clientHeight;
      if (field.width !== w * dpr) { field.width = w * dpr; field.height = h * dpr; }
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, r0 = Math.min(w, h) * 0.24, span = Math.min(w, h) * 0.3;
      const heard = version === "sonarc" ? bandsFor(anaS, anaS.smooth) : bandsFor(anaO, anaO.smooth);
      const other = version === "sonarc" ? bandsFor(anaO, anaO.smooth) : bandsFor(anaS, anaS.smooth);
      // Inner ring.
      fctx.beginPath(); fctx.arc(cx, cy, r0 - 6, 0, Math.PI * 2); fctx.strokeStyle = "rgba(255,255,255,0.07)"; fctx.lineWidth = 1; fctx.stroke();
      // The other version: a dashed ghost outline.
      fctx.beginPath();
      for (let i = 0; i <= BARS; i++) {
        const k = i % BARS, ang = (k / BARS) * Math.PI * 2 + Math.PI, rr = r0 + other[k] * span;
        const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr;
        i ? fctx.lineTo(x, y) : fctx.moveTo(x, y);
      }
      fctx.setLineDash([3, 5]); fctx.strokeStyle = "rgba(255,255,255,0.22)"; fctx.stroke(); fctx.setLineDash([]);
      // The version you hear: bars.
      const sonarc = version === "sonarc";
      for (let k = 0; k < BARS; k++) {
        const ang = (k / BARS) * Math.PI * 2 + Math.PI, len = 3 + heard[k] * span;
        const x0 = cx + Math.cos(ang) * r0, y0 = cy + Math.sin(ang) * r0;
        const x1 = cx + Math.cos(ang) * (r0 + len), y1 = cy + Math.sin(ang) * (r0 + len);
        fctx.beginPath(); fctx.moveTo(x0, y0); fctx.lineTo(x1, y1);
        if (sonarc) {
          // Light amber at the root, deeper orange as the bar grows: the icon's gradient.
          fctx.strokeStyle = `rgba(255,${Math.round(196 - 77 * heard[k])},${Math.round(104 - 51 * heard[k])},${0.5 + heard[k] * 0.5})`;
        } else fctx.strokeStyle = `rgba(220,224,235,${0.25 + heard[k] * 0.5})`;
        fctx.lineWidth = 2.2; fctx.lineCap = "round"; fctx.stroke();
      }
      requestAnimationFrame(drawField);
    }
    requestAnimationFrame(drawField);
  }

  // ---- Sounds explorer: each sound's real tone curve, from Sonarc's own response calculator ----
  const icons = {
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    bass: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
    voice: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M17 6a4 4 0 0 1 0 5M19.5 4a7 7 0 0 1 0 9"/>',
    threeD: null,
    wide: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
    night: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    plain: '<path d="M5 9v6h4l5 4V5L9 9z"/>',
  };
  const sounds = [
    { id: "auto", name: "Auto", sub: "Adapts to what’s playing", tint: "#FFA94D", icon: "sparkle",
      text: "Blends Music, Voice, Movie and Game sounds from the app that’s playing, and from what it hears in a browser. Calls always get Voice.",
      tags: ["Default", "About 80 apps known", "Pin an app to a sound"] },
    { id: "balanced", name: "Balanced", sub: "Natural, everyday sound", tint: "#9FB4FF", icon: "sliders",
      text: "Fuller lows and clearer highs without changing the character of what you play.", tags: ["Everyday", "Gentle"] },
    { id: "bass", name: "Bass Boost", sub: "Big, deep bass", tint: "#FF7A45", icon: "bass",
      text: "Deep bass that laptop speakers can actually play, held back before it distorts. Deeper still on over-ear headphones.", tags: ["Music", "Films"] },
    { id: "voice", name: "Clear Voice", sub: "Podcasts, calls, movies", tint: "#5AD8F0", icon: "voice",
      text: "Lifts speech presence and trims the rumble under it, so voices cut through on calls, podcasts and dialogue.", tags: ["Calls", "Podcasts", "Dialogue"] },
    { id: "immersive", name: "Immersive", sub: "3D surround-style sound", tint: "#B58CFF", icon: "threeD",
      text: "Moves the ambience of a mix to virtual surround and height speakers. Voices and bass stay put. Most of it is spatial, so the tone curve stays gentle.", tags: ["Films", "Games", "Live music"] },
    { id: "spacious", name: "Spacious", sub: "Wider than the speakers", tint: "#6BD49A", icon: "wide",
      text: "A wider stage than your speakers or headphones give on their own, without hollowing out the middle.", tags: ["Music", "Ambient"] },
    { id: "night", name: "Night", sub: "Even volume, softer bass", tint: "#8C9BFF", icon: "night",
      text: "Evens out loud and quiet moments and softens bass, so late-night films don’t wake anyone.", tags: ["Late night", "Leveler on"] },
    { id: "original", name: "Original", sub: "No effects", tint: "#A9ADBB", icon: "plain",
      text: "Your Mac’s sound, untouched. Use it to compare, or for apps that should sound exactly as they are.", tags: ["Bypass"] },
  ];
  const grid = $("#soundGrid"), detail = $("#soundDetail");
  if (grid) {
    let curves = null, current = "bass", curveOutput = "speakers";
    fetch("assets/curves.json").then(r => r.json()).then(j => { curves = j; render(); }).catch(() => {});
    sounds.forEach(s => {
      const b = document.createElement("button");
      b.className = "sound"; b.role = "tab"; b.dataset.id = s.id; b.style.setProperty("--tint", s.tint);
      b.innerHTML = `<div class="ico">${s.icon === "threeD" ? "3D" : `<svg viewBox="0 0 24 24">${icons[s.icon]}</svg>`}</div>
        <div><strong>${s.name}</strong><span>${s.sub}</span></div>`;
      b.addEventListener("click", () => { current = s.id; render(); });
      grid.appendChild(b);
    });
    function curveSVG(id, tint) {
      const W = 420, H = 110, pad = 6;
      const vals = id === "original" || !curves ? null : curves.curves[id]?.[curveOutput];
      const hz = curves?.hz || [];
      const y = db => H / 2 - Math.max(-12, Math.min(12, db)) / 12 * (H / 2 - pad);
      const x = i => pad + i / (Math.max(1, (vals || hz).length - 1)) * (W - pad * 2);
      const pts = vals ? vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`) : [`${pad},${H / 2}`, `${W - pad},${H / 2}`];
      const grid = [100, 1000, 10000].map(f => {
        const i = hz.findIndex(h => h >= f); if (i < 0) return "";
        return `<line x1="${x(i)}" x2="${x(i)}" y1="0" y2="${H}" stroke="rgba(255,255,255,0.06)"/><text x="${x(i) + 4}" y="${H - 4}" fill="#7A7E8C" font-size="10">${f >= 1000 ? f / 1000 + "k" : f}</text>`;
      }).join("");
      return `<svg class="curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tone curve">
        <defs><linearGradient id="cf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${tint}" stop-opacity=".28"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></linearGradient></defs>
        ${grid}<line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="rgba(255,255,255,0.12)" stroke-dasharray="3 5"/>
        <polygon points="${pts.join(" ")} ${W - pad},${H / 2} ${pad},${H / 2}" fill="url(#cf)"/>
        <polyline points="${pts.join(" ")}" fill="none" stroke="${tint}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
    }
    function render() {
      const s = sounds.find(x => x.id === current);
      $$(".sound", grid).forEach(b => b.setAttribute("aria-selected", String(b.dataset.id === current)));
      detail.style.setProperty("--tint", s.tint);
      detail.innerHTML = `<div><h3>${s.name}</h3><p>${s.text}</p><ul>${s.tags.map(t => `<li>${t}</li>`).join("")}</ul></div>
        <div><div class="seg seg-small" role="radiogroup" aria-label="Curve for" style="margin-bottom:10px">
          <button role="radio" aria-checked="${curveOutput === "speakers"}" data-co="speakers">MacBook speakers</button>
          <button role="radio" aria-checked="${curveOutput === "headphones"}" data-co="headphones">Earbuds</button></div>
          ${curveSVG(s.id, s.tint)}<p class="muted" style="font-size:12px;margin-top:6px">Tone curve, ±12 dB, 30 Hz–18 kHz${s.id === "auto" ? " (with Music playing)" : ""}</p></div>`;
      $$("[data-co]", detail).forEach(b => b.addEventListener("click", () => { curveOutput = b.dataset.co; render(); }));
    }
    render();
  }

  // ---- Gallery ----
  const shots = {
    easy: { caption: "Sound: pick a sound, adjust it, and set each app’s volume.", light: true },
    popover: { caption: "The menu bar: everything you need in one click.", light: true },
    advanced: { caption: "Advanced: a parametric EQ with AutoEq import and live metering.", light: true },
    welcome: { caption: "The welcome: hear the difference before you set anything up.", light: true },
  };
  const img = $("#galleryImg"), cap = $("#galleryCaption");
  if (img) {
    let shotId = "easy", theme = "dark";
    const show = () => {
      img.classList.add("fading");
      setTimeout(() => {
        img.src = `assets/shots/${shotId}-${theme}.webp`;
        img.alt = shots[shotId].caption;
        cap.textContent = shots[shotId].caption;
        img.onload = () => img.classList.remove("fading");
      }, 180);
    };
    $$("[data-shot]").forEach(b => b.addEventListener("click", () => {
      shotId = b.dataset.shot;
      $$("[data-shot]").forEach(x => x.setAttribute("aria-selected", String(x === b)));
      show();
    }));
    $$("[data-theme]").forEach(b => b.addEventListener("click", () => {
      theme = b.dataset.theme;
      img.closest(".gallery-frame").classList.toggle("light", theme === "light");
      $$("[data-theme]").forEach(x => x.setAttribute("aria-checked", String(x === b)));
      show();
    }));
    cap.textContent = shots.easy.caption;
    img.alt = shots.easy.caption;
  }
})();
