(() => {
  "use strict";

  const CFG = window.HOF_CONFIG;
  if (!CFG) {
    console.error("config.js belum dimuat. Pastikan <script src=\"config.js\"> ada sebelum script.js");
    return;
  }

  /* ---------- konstanta ---------- */
  const SVG_NS = "http://www.w3.org/2000/svg";
  const PIN_Y = 6; // jarak paku dari atas card (px), harus sama dengan CSS .card::before
  const TILTS = [-1.6, 1.2, -0.8, 1.8, -1.2, 0.7, 1.5, -1.9];
  const SWAYS = [-7, 5, -4, 8, -6, 4]; // goyangan awal saat frame ditarik naik
  const PALETTE = ["#f4b6c2", "#f9d5a7", "#cfe8a9", "#a9dcd3", "#b9c9f2", "#d9bff0", "#f5e1a4", "#a8d8f0"];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- helper ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function svgEl(tag) {
    return document.createElementNS(SVG_NS, tag);
  }

  // Ketua (0) -> Wakil (1) -> lainnya (2)
  function rank(role) {
    const r = (role || "").trim().toLowerCase();
    if (r.startsWith("wakil")) return 1;
    if (r.startsWith("ketua")) return 0;
    return 2;
  }

  // Foto dummy: siluet dengan warna pastel sesuai nama
  function placeholderPhoto(name) {
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const bg = PALETTE[h % PALETTE.length];
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 200">` +
      `<rect width="150" height="200" fill="${bg}"/>` +
      `<circle cx="75" cy="78" r="30" fill="#fff" fill-opacity=".75"/>` +
      `<path d="M20 200c0-42 24-68 55-68s55 26 55 68z" fill="#fff" fill-opacity=".75"/>` +
      `</svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  // Terima link Spotify biasa / link embed / URI, kembalikan URL embed
  function spotifyEmbedUrl(raw) {
    if (!raw) return null;
    const s = String(raw).trim();
    const m =
      s.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/i) ||
      s.match(/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]+)$/i);
    if (!m) return null;
    return `https://open.spotify.com/embed/${m[1].toLowerCase()}/${m[2]}?utm_source=generator`;
  }

  /* ---------- teks dari config ---------- */
  const site = CFG.site || {};
  if (site.title) $("#heroTitle").textContent = site.title;
  const heroEvent = $("#heroEvent");
  heroEvent.textContent = site.event || "";
  heroEvent.hidden = !site.event;
  $("#heroSub").textContent = site.subtitle || "";
  document.title = [site.title, site.event].filter(Boolean).join(" ") || document.title;
  $("#footText").textContent = site.footer || "";

  /* ---------- bangun halaman ---------- */
  const wall = $("#wall");
  const sidenav = $("#sidenav");
  const groups = [];

  function buildCard(member, group, gi, k) {
    const r = rank(member.role);
    const card = el("button", "card" + (r === 0 ? " card--ketua" : r === 1 ? " card--wakil" : ""));
    card.type = "button";
    card.style.setProperty("--tilt", TILTS[(gi * 3 + k) % TILTS.length] + "deg");
    card.style.setProperty("--sway", SWAYS[(gi + k) % SWAYS.length] + "deg");
    card.setAttribute("aria-label", `${member.name}${member.role ? ", " + member.role : ""}. Buka profil`);

    const src = member.photo || placeholderPhoto(member.name);

    const frame = el("span", "frame");
    const mat = el("span", "frame__mat");
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 150; img.height = 200;
    img.draggable = false;
    mat.append(img);
    frame.append(mat);

    const label = el("span", "label");
    label.append(el("span", "label__name", member.name));
    if (member.role) label.append(el("span", "label__role", member.role));

    card.append(frame, label);
    card.addEventListener("click", () => openModal(member, group, src, card));
    return card;
  }

  CFG.groups.forEach((g, gi) => {
    const section = el("section", "group");
    section.id = "g-" + g.id;
    section.setAttribute("aria-label", g.name);

    const sign = el("div", "group__sign");
    const h2 = el("h2", null, g.name);
    h2.append(el("small", null, g.members.length + " panitia"));
    if (g.lineup && g.lineup.length) {
      // papan yang bisa ditekan: membuka lineup 3D
      h2.classList.add("is-play");
      h2.tabIndex = 0;
      h2.setAttribute("role", "button");
      h2.setAttribute("aria-label", g.name + ". Buka lineup 3D");
      const go = () => openLineup(g, h2);
      h2.addEventListener("click", go);
      h2.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
      });
    }
    sign.append(h2);

    const container = el("div", "group__cards");
    const svg = svgEl("svg");
    svg.setAttribute("class", "thread");
    svg.setAttribute("aria-hidden", "true");
    container.append(svg);

    // urutan frame = urutan di config.js (apa adanya)
    const sorted = g.members.map((m) => ({ m }));

    const cards = sorted.map(({ m }, k) => {
      const c = buildCard(m, g, gi, k);
      container.append(c);
      return c;
    });

    section.append(sign, container);
    wall.append(section);

    groups.push({ cfg: g, section, container, svg, cards, order: cards, pts: [], cum: [0], len: 0, path: null, knot: null, shown: 0 });

    const link = el("a");
    link.href = "#g-" + g.id;
    link.dataset.label = g.name;
    link.setAttribute("aria-label", g.name);
    sidenav.append(link);
  });

  /* ---------- benang ---------- */
  // Urutan benang: ketua -> wakil -> anggota, baris 1 kiri ke kanan, baris 2 kanan ke kiri, dst.
  function computeOrder(G) {
    const rows = [];
    G.cards.forEach((c) => {
      const top = c.offsetTop;
      let row = rows.find((r) => Math.abs(r.top - top) < 12);
      if (!row) { row = { top, items: [] }; rows.push(row); }
      row.items.push(c);
    });
    rows.sort((a, b) => a.top - b.top);
    const order = [];
    rows.forEach((row, i) => {
      row.items.sort((a, b) => a.offsetLeft - b.offsetLeft);
      if (i % 2 === 1) row.items.reverse();
      order.push(...row.items);
    });
    return order;
  }

  function controlPoint(a, b, i, w) {
    const dx = Math.abs(b.x - a.x);
    const dy = Math.abs(b.y - a.y);
    let cx = (a.x + b.x) / 2;
    let cy = (a.y + b.y) / 2;
    if (dy > dx * 1.2) {
      // pindah baris: benang melengkung sedikit ke samping
      const dir = Math.abs(a.x - w / 2) > 8 ? (a.x > w / 2 ? 1 : -1) : (i % 2 ? 1 : -1);
      cx += dir * 26;
      cy += 6;
    } else {
      // antar frame sebaris: benang melorot
      cy += Math.min(46, 10 + dx * 0.13);
    }
    return { x: cx, y: cy };
  }

  function layout(G) {
    G._zone = null;
    G.order = computeOrder(G);
    const w = G.container.offsetWidth;
    G.pts = G.order.map((c) => ({ x: c.offsetLeft + c.offsetWidth / 2, y: c.offsetTop + PIN_Y }));

    G.svg.replaceChildren();
    G.path = null;
    G.knot = null;
    G.cum = [0];
    G.len = 0;

    if (G.pts.length >= 2) {
      const path = svgEl("path");
      G.svg.append(path);

      let d = `M${G.pts[0].x.toFixed(1)} ${G.pts[0].y.toFixed(1)}`;
      for (let i = 1; i < G.pts.length; i++) {
        const c = controlPoint(G.pts[i - 1], G.pts[i], i, w);
        d += ` Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${G.pts[i].x.toFixed(1)} ${G.pts[i].y.toFixed(1)}`;
        path.setAttribute("d", d);
        G.cum.push(path.getTotalLength());
      }
      G.len = G.cum[G.cum.length - 1];

      // simpul awal benang di ketua
      const knot = svgEl("circle");
      knot.setAttribute("cx", G.pts[0].x);
      knot.setAttribute("cy", G.pts[0].y);
      knot.setAttribute("r", 8);
      G.svg.append(knot);

      G.path = path;
      G.knot = knot;
    }

    paint(G, false);
  }

  function paint(G, animate) {
    if (!G.path) return;
    const drawn = G.shown > 0 ? G.cum[Math.min(G.shown, G.cum.length) - 1] : 0;
    const p = G.path;
    p.style.transition = animate && !reduceMotion ? "stroke-dashoffset .9s cubic-bezier(.45,.05,.3,1)" : "none";
    p.style.strokeDasharray = `${G.len} ${G.len + 10}`;
    p.style.strokeDashoffset = G.len - drawn;
    p.style.opacity = G.shown > 1 ? 1 : 0;
    G.knot.classList.toggle("on", G.shown > 0);
  }

  /* ---------- benang + frame mengikuti scroll ---------- */
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  function reveal() {
    document.body.classList.toggle("is-scrolled", window.scrollY > 40);
    if (reduceMotion) return;

    const vh = window.innerHeight;
    const line = vh * 0.92;  // garis tempat benang "tiba" di bawah layar
    const span = vh * 0.34;  // jarak scroll yang dibutuhkan frame untuk tertarik sampai menempel

    groups.forEach((G) => {
      const rect = G.container.getBoundingClientRect();
      const top = rect.top;

      // grup yang jauh dari layar tidak perlu dihitung ulang tiap frame; cukup sekali saat melewati batas
      const zone = rect.bottom < -vh ? "atas" : rect.top > vh * 2 ? "bawah" : "dekat";
      if (zone !== "dekat" && G._zone === zone) return;
      G._zone = zone;

      // benang: tergambar sampai paku terakhir yang sudah melewati garis (bisa mundur kalau scroll naik)
      let n = 0;
      while (n < G.order.length && G.pts[n] && G.pts[n].y <= line - top) n++;
      if (n !== G.shown) { G.shown = n; paint(G, true); }

      // frame: ditarik naik dari bawah layar, progress mengikuti scroll
      G.order.forEach((c, i) => {
        const pin = top + G.pts[i].y + (i % 5) * 14; // jeda kecil antar frame supaya terasa organik
        const p = clamp01((line - pin) / span);
        const eased = 1 - Math.pow(1 - p, 3);
        if (c._p !== eased) {
          c._p = eased;
          c.style.setProperty("--pull", eased.toFixed(3));
          c.classList.toggle("landed", p >= 1);
          c.classList.toggle("pulling", p > 0 && p < 1);
          c.classList.toggle("unseen", p <= 0);
        }
      });
    });
  }

  let ticking = false;
  function schedule() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; reveal(); });
  }

  groups.forEach(layout);

  if (reduceMotion) {
    groups.forEach((G) => {
      G.shown = G.order.length;
      G.order.forEach((c) => {
        c.style.setProperty("--pull", 1);
        c.classList.add("landed");
      });
      paint(G, false);
    });
  } else {
    reveal();
  }

  window.addEventListener("scroll", schedule, { passive: true });

  // layout ulang kalau ukuran berubah (resize, font selesai dimuat, dst)
  if ("ResizeObserver" in window) {
    let pending = false;
    const ro = new ResizeObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        groups.forEach(layout);
        reveal();
      });
    });
    groups.forEach((G) => ro.observe(G.container));
  } else {
    window.addEventListener("resize", () => { groups.forEach(layout); reveal(); });
  }

  /* ---------- hemat tenaga: efek kaca hanya untuk kartu yang terlihat ---------- */
  if ("IntersectionObserver" in window) {
    const vis = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle("vis", e.isIntersecting));
    }, { rootMargin: "120px 0px" });
    groups.forEach((G) => G.cards.forEach((c) => vis.observe(c)));

    const hero = document.querySelector(".hero");
    if (hero) new IntersectionObserver((en) => {
      document.body.classList.toggle("hero-off", !en[0].isIntersecting);
    }).observe(hero);
  }

  /* ---------- navigasi samping: tandai divisi aktif ---------- */
  const navLinks = [...sidenav.querySelectorAll("a")];
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    groups.forEach((G) => io.observe(G.section));
  }

  /* ---------- popup ---------- */
  const modal = $("#modal");
  const panel = $(".modal__panel", modal);
  const mPhoto = $("#modalPhoto");
  const mName = $("#modalName");
  const mRole = $("#modalRole");
  const mMsg = $("#modalMessage");
  const mSpotify = $("#modalSpotify");
  let lastFocus = null;
  let closeTimer = null;

  const mIg = $("#modalIg");
  function instagramInfo(raw) {
    const v = String(raw || "").trim();
    if (!v) return null;
    const m = v.match(/instagram\.com\/([A-Za-z0-9._]+)/i) || v.match(/^@?([A-Za-z0-9._]+)$/);
    return m ? { user: m[1], url: "https://instagram.com/" + m[1] } : null;
  }

  function openModal(member, group, photoSrc, opener) {
    clearTimeout(closeTimer);
    lastFocus = opener;

    mPhoto.src = photoSrc;
    mName.textContent = member.name;
    mRole.textContent = [member.role, group.name].filter(Boolean).join(" · ");

    const ig = instagramInfo(member.instagram);
    mIg.hidden = !ig;
    if (ig) { mIg.href = ig.url; mIg.textContent = "@" + ig.user; }

    const msg = (member.message || "").trim();
    mMsg.textContent = msg || "Belum ada pesan.";
    mMsg.classList.toggle("is-empty", !msg);

    mSpotify.replaceChildren();
    const embed = spotifyEmbedUrl(member.spotify);
    if (embed) {
      const f = document.createElement("iframe");
      f.src = embed;
      f.title = "Spotify – " + member.name;
      f.loading = "lazy";
      f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
      mSpotify.append(f);
    } else {
      mSpotify.append(el("div", "modal__empty", "Belum ada lagu."));
    }

    modal.hidden = false;
    document.body.classList.add("is-locked");
    void modal.offsetWidth; // paksa reflow supaya transisi jalan
    modal.classList.add("is-open");
    $(".modal__close", modal).focus();
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    closeTimer = setTimeout(() => {
      modal.hidden = true;
      mSpotify.replaceChildren(); // hentikan lagu
    }, reduceMotion ? 0 : 260);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  modal.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") { closeModal(); return; }
    if (e.key === "Tab") {
      const focusable = [...panel.querySelectorAll("button, iframe, a[href]")];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- langit: awan sampai ke bawah ---------- */
  const sky = $("#sky");
  const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
  const seeded = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  let skyH = 0, skyW = 0, skyTimer = 0;

  function buildClouds() {
    const H = Math.max(document.documentElement.scrollHeight, window.innerHeight);
    const W = document.documentElement.clientWidth;
    skyH = H; skyW = W;
    sky.querySelectorAll(".cloud").forEach((n) => n.remove());
    const rand = seeded(20261220);
    const k = clampN(W / 1000, 0.55, 1);
    const frag = document.createDocumentFragment();
    for (let y = 30; y < H; y += 330) {
      const n = rand() < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const w = (150 + rand() * 220) * k;
        const cloud = svgEl("svg");
        cloud.setAttribute("class", "cloud");
        cloud.setAttribute("viewBox", "0 0 240 120");
        const use = svgEl("use");
        use.setAttribute("href", "#cloud" + (1 + Math.floor(rand() * 3)));
        cloud.append(use);
        cloud.style.width = w.toFixed(0) + "px";
        cloud.style.left = (rand() * (W + w * 0.4) - w * 0.2).toFixed(0) + "px";
        cloud.style.top = (y + rand() * 280).toFixed(0) + "px";
        cloud.style.opacity = (0.55 + rand() * 0.4).toFixed(2);
        cloud.style.setProperty("--dx", (20 + rand() * 70).toFixed(0) + "px");
        cloud.style.setProperty("--dur", (24 + rand() * 26).toFixed(0) + "s");
        cloud.style.setProperty("--delay", "-" + (rand() * 30).toFixed(1) + "s");
        frag.append(cloud);
      }
    }
    sky.prepend(frag);
    if (cloudIO) { cloudIO.disconnect(); sky.querySelectorAll(".cloud").forEach((n) => cloudIO.observe(n)); }
  }
  const cloudIO = "IntersectionObserver" in window && !reduceMotion
    ? new IntersectionObserver((en) => en.forEach((e) => e.target.classList.toggle("drift", e.isIntersecting)), { rootMargin: "100px" })
    : null;

  buildClouds();
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => {
      clearTimeout(skyTimer);
      skyTimer = setTimeout(() => {
        const H = document.documentElement.scrollHeight, W = document.documentElement.clientWidth;
        if (Math.abs(H - skyH) > 60 || W !== skyW) buildClouds();
      }, 200);
    }).observe(document.body);
  }

  /* ---------- Aksa terbang: kayu berbaling-baling, mengorbit website mengikuti scroll ---------- */
  (function flyer() {
    const fl = $("#flyer");
    if (!fl) return;
    if (reduceMotion || !groups.length) { fl.hidden = true; return; }

    const move = fl.querySelector(".flyer__move");
    const bank = fl.querySelector(".flyer__bank");
    const face = fl.querySelector(".flyer__face");
    const bladeA = fl.querySelector(".blade--a");
    const bladeB = fl.querySelector(".blade--b");
    const disc = fl.querySelector(".flyer__disc");
    const first = groups[0].section; // Badan Pengurus Harian: titik awal orbit

    let vw = 0, vh = 0, fw = 100, fh = 200;
    let startAbs = 0, maxScroll = 0;   // dihitung sekali, bukan tiap frame
    function measure() {
      vw = document.documentElement.clientWidth; vh = window.innerHeight;
      fw = fl.offsetWidth; fh = fl.offsetHeight;
      startAbs = first.getBoundingClientRect().top + window.scrollY - vh * 0.45;
      maxScroll = document.documentElement.scrollHeight - vh;
    }
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    if ("ResizeObserver" in window) {
      let mt = 0;
      new ResizeObserver(() => { clearTimeout(mt); mt = setTimeout(measure, 150); }).observe(document.body);
    }

    let x = null, y = 0, prevX = 0;
    let flip = 1;                 // 1 = menghadap kiri (arah asli gambar), -1 = menghadap kanan
    let bankAng = 0, phase = 0, scrollV = 0, out = 0;   // out: 0 = di orbit, 1 = sudah terbang keluar layar
    let lastT = performance.now(), lastY = window.scrollY;

    function frame(t) {
      const dt = Math.min(0.05, Math.max(0.001, (t - lastT) / 1000));
      lastT = t;
      const sy = window.scrollY;
      scrollV += (((sy - lastY) / dt) - scrollV) * 0.15;
      lastY = sy;

      // jarak scroll sejak Aksa "berangkat" dari Badan Pengurus Harian
      const s = sy - startAbs;

      // belum waktunya muncul / sudah terbang keluar: lewati semua pekerjaan
      if (s < -340 && out === 0) { if (fl.style.visibility !== "hidden") fl.style.visibility = "hidden"; requestAnimationFrame(frame); return; }
      if (out >= 1 && sy >= maxScroll - 80) { requestAnimationFrame(frame); return; }

      // satu putaran penuh = LOOP piksel scroll; makin cepat scroll, makin cepat dia muter
      const LOOP = clampN(vh * 3.4, 2400, 3800);
      const ang = -Math.PI / 2 + (2 * Math.PI * s) / LOOP;   // mulai dari tepi kiri
      const z = Math.cos(ang);                                // >0 di depan konten, <0 di belakang
      const A = Math.max(0, vw / 2 - fw / 2 - 6);
      let tx = vw / 2 + A * Math.sin(ang);
      let ty = vh * 0.5 + vh * 0.13 * z;

      // sampai ujung website: terbang keluar layar (kanan atas); balik lagi kalau scroll naik
      if (sy >= maxScroll - 80) out = Math.min(1, out + dt / 1.6);
      else if (sy < maxScroll - 500) out = Math.max(0, out - dt / 1.1);
      if (out > 0) {
        const e = out * out * (3 - 2 * out);
        tx += (vw + fw + 140 - tx) * e;
        ty += (-fh - 100 - ty) * e;
      }

      if (x === null) { x = tx; y = ty; prevX = x; }
      const k = Math.min(1, dt * 7);
      x += (tx - x) * k; y += (ty - y) * k;

      // arah terbang -> gambar di-flip
      const vx = (x - prevX) / dt; prevX = x;
      if (vx > 40) flip = -1; else if (vx < -40) flip = 1;
      if (face._flip !== flip) { face._flip = flip; face.style.setProperty("--flip", flip); }

      // miring ke arah gerak + goyang pelan seperti ayunan
      const bankTarget = clampN(vx * 0.012, -12, 12); // badan tertinggal di belakang arah gerak
      bankAng += (bankTarget - bankAng) * Math.min(1, dt * 6);
      const idle = Math.sin(t / 700) * 2.5;

      const scale = 0.78 + 0.22 * ((z + 1) / 2);
      move.style.transform = "translate3d(" + (x - fw / 2).toFixed(1) + "px," + (y - fh / 2).toFixed(1) + "px,0) scale(" + scale.toFixed(3) + ")";
      bank.style.transform = "rotate(" + (bankAng + idle).toFixed(2) + "deg)";

      // baling-baling: makin kencang saat scroll makin cepat
      phase += dt * (10 + Math.min(55, Math.abs(scrollV) * 0.035));
      bladeA.style.transform = "scaleX(" + Math.max(0.08, Math.abs(Math.cos(phase))).toFixed(3) + ")";
      bladeB.style.transform = "scaleX(" + Math.max(0.08, Math.abs(Math.sin(phase))).toFixed(3) + ")";
      disc.style.opacity = clampN(0.35 + Math.abs(scrollV) * 0.0006, 0.35, 1).toFixed(2);

      // muncul pelan saat mendekati Badan Pengurus Harian; di belakang konten kalau di sisi jauh orbit
      const o = clampN((s + 320) / 320, 0, 1) * (z > 0 ? 1 : 0.92);
      fl.style.opacity = o.toFixed(2);
      fl.style.visibility = (o < 0.01 || (out >= 1 && x - fw / 2 > vw)) ? "hidden" : "visible";
      fl.style.zIndex = z > 0 ? 10 : 0;

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  /* ---------- hero di luar layar: animasinya dijeda ---------- */
  (function () {
    const hero = document.querySelector(".hero");
    if (!hero || !("IntersectionObserver" in window)) return;
    new IntersectionObserver((en) => hero.classList.toggle("is-away", !en[0].isIntersecting)).observe(hero);
  })();

  /* ---------- Aksa duduk: balon kalimat saat di-hover / ditekan ---------- */
  (function sit() {
    const el = $("#sit");
    if (!el) return;
    const toggle = () => el.classList.toggle("open");
    el.addEventListener("click", (e) => { e.stopPropagation(); toggle(); });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      if (e.key === "Escape") el.classList.remove("open");
    });
    document.addEventListener("click", (e) => { if (!el.contains(e.target)) el.classList.remove("open"); });
    window.addEventListener("scroll", () => el.classList.remove("open"), { passive: true });
  })();

  /* ---------- Aksa di dasar halaman: tombol kembali ke atas ---------- */
  (function toTop() {
    const btn = $("#toTop");
    if (!btn) return;
    btn.addEventListener("click", () => {
      if (reduceMotion) { window.scrollTo({ top: 0, behavior: "auto" }); return; }
      btn.classList.add("go");
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(() => btn.classList.remove("go"), 750);
    });
  })();

  /* ---------- Langit adaptif: mengikuti jam asli pengunjung ---------- */
  (function adaptiveSky() {
    // [jam, atas, tengah, bawah, awan terang, awan gelap, bintang]
    const K = [
      [0,    "#050b1f", "#0b1636", "#16294f", "#3a4a78", "#222f58", 1],
      [4.5,  "#050b1f", "#0b1636", "#16294f", "#3a4a78", "#222f58", 1],
      [5.5,  "#34437a", "#b4799a", "#f2ab8a", "#ffd3cc", "#c59ab4", 0.35],
      [6.5,  "#8fb8e6", "#f5c6a5", "#ffd9a0", "#fff1e6", "#f0c9b0", 0],
      [8,    "#bfe4fa", "#9fd3f2", "#7cc0ea", "#ffffff", "#d9ebf8", 0],
      [12,   "#d3eefb", "#a9daf3", "#86c4e8", "#ffffff", "#d9ebf8", 0],
      [15.5, "#cfe9f8", "#a4d2ee", "#86bde4", "#ffffff", "#d9ebf8", 0],
      [17.3, "#a9cdea", "#f3cf9f", "#f5b27a", "#fff0dc", "#f0c8a0", 0],
      [18.3, "#6f7fb8", "#e8957f", "#f2a65e", "#ffd1b8", "#c58a9a", 0],
      [19.3, "#2c3866", "#5a4a82", "#b86d7a", "#8d7fa8", "#5d5584", 0.5],
      [20.5, "#050b1f", "#0b1636", "#16294f", "#3a4a78", "#222f58", 1],
      [24,   "#050b1f", "#0b1636", "#16294f", "#3a4a78", "#222f58", 1],
    ].map((r) => [r[0], ...r.slice(1, 6).map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))), r[6]]);

    const root = document.documentElement.style;
    const orb = $("#orb");
    const starsEl = $("#stars");
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const hex = (c) => "rgb(" + c.join(",") + ")";
    const lum = (c) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;

    function currentHour() {
      const q = new URLSearchParams(location.search).get("jam");   // ?jam=21 untuk mencoba tampilan
      if (q !== null && q !== "" && !isNaN(parseFloat(q))) return ((parseFloat(q) % 24) + 24) % 24;
      const d = new Date();
      return d.getHours() + d.getMinutes() / 60;
    }

    function apply() {
      const h = currentHour();
      let i = 0;
      while (i < K.length - 2 && h >= K[i + 1][0]) i++;
      const a = K[i], b = K[i + 1];
      const t = clampN((h - a[0]) / (b[0] - a[0]), 0, 1);
      const col = [1, 2, 3, 4, 5].map((n) => mix(a[n], b[n], t));
      const stars = a[6] + (b[6] - a[6]) * t;
      const [top, mid, bot, ca, cb] = col;

      root.setProperty("--sky-top", hex(top));
      root.setProperty("--sky-mid", hex(mid));
      root.setProperty("--sky-bot", hex(bot));
      root.setProperty("--cloud-a", hex(ca));
      root.setProperty("--cloud-b", hex(cb));
      root.setProperty("--stars", stars.toFixed(2));
      if (starsEl) starsEl.hidden = stars < 0.02;
      const dark = (c) => lum(c) < 0.5;
      root.setProperty("--on-top", dark(top) ? "#eaf1ff" : "#1f3a52");
      root.setProperty("--on-bot", dark(bot) ? "#eaf1ff" : "#1f3a52");
      root.setProperty("--string", dark(mid) ? "rgba(225, 235, 255, .55)" : "rgba(60, 70, 80, .55)");

      // matahari (5.75-18.25) atau bulan, bergerak melengkung di layar
      if (orb) {
        const sun = h >= 5.75 && h <= 18.25;
        const p = sun ? (h - 5.75) / 12.5 : ((h >= 18.25 ? h - 18.25 : h + 5.75) / 11.5);
        const vw = document.documentElement.clientWidth, vh = window.innerHeight, w = orb.offsetWidth;
        const x = (0.08 + 0.84 * p) * vw - w / 2;
        const y = (0.2 - 0.12 * Math.sin(Math.PI * p) + 0.0) * vh + (0.12 * vh) * (1 - Math.sin(Math.PI * p)) * 0.3;
        orb.classList.toggle("sun", sun);
        orb.classList.toggle("moon", !sun);
        orb.style.transform = "translate3d(" + x.toFixed(0) + "px," + y.toFixed(0) + "px,0)";
        // memudar di dekat cakrawala (awal/akhir busur)
        orb.style.opacity = (0.35 + 0.65 * Math.sin(Math.PI * p)).toFixed(2);
      }
    }
    apply();
    setInterval(apply, 60000);
    window.addEventListener("resize", apply);
  })();

  /* ---------- lineup 3D: dimuat hanya saat papan ditekan (three.js + lineup.js) ---------- */
  window.HOF_API = {
    openProfile(member, group, opener) {
      openModal(member, group, member.photo || placeholderPhoto(member.name), opener);
    },
    photoOf(member) { return member.photo || placeholderPhoto(member.name); },
  };

  let lineupLoad = null;
  function loadAsset(tag, attrs) {
    return new Promise((resolve, reject) => {
      const n = document.createElement(tag);
      Object.assign(n, attrs);
      n.onload = resolve;
      n.onerror = () => reject(new Error("gagal memuat " + (attrs.src || attrs.href)));
      document.head.append(n);
    });
  }
  function flyOut() {
    const B = document.body, vh = window.innerHeight;
    let n = 0;
    document.querySelectorAll(".card, .group__sign, .hero__plaque, .hero__hint, .foot, .sidenav").forEach((n0) => {
      const r = n0.getBoundingClientRect();
      const on = r.bottom > -40 && r.top < vh + 40;
      n0.style.setProperty("--od", on ? (n++ * 0.045).toFixed(3) + "s" : "0s");
      // geser samping dibatasi supaya tidak pernah melebihi lebar layar (kalau tidak, layar HP ikut melebar)
      const dx = (Math.random() - 0.5) * 220, vw = document.documentElement.clientWidth;
      const ox = Math.max(-r.left, Math.min(vw - r.right, dx));
      n0.style.setProperty("--ox", ox.toFixed(0) + "px");
      n0.style.setProperty("--or", ((Math.random() - 0.5) * 40).toFixed(0) + "deg");
    });
    B.classList.remove("lineup-back");
    B.classList.add("is-locked", "lineup-out");
    return 850 + Math.min(n, 24) * 45 + 100;
  }
  function flyBack() {
    const B = document.body;
    B.classList.remove("lineup-out");
    B.classList.add("lineup-back");
    setTimeout(() => B.classList.remove("lineup-back"), 2200);
  }
  let lineupBusy = false;
  function openLineup(group, opener) {
    if (lineupBusy) return;
    lineupBusy = true;
    if (!lineupLoad) {
      lineupLoad = Promise.all([
        loadAsset("link", { rel: "stylesheet", href: "lineup.css" }),
        loadAsset("script", { src: "lib/three.min.js" }),
      ]).then(() => loadAsset("script", { src: "lineup.js" }));
      lineupLoad.catch(() => { lineupLoad = null; });
    }
    const wait = flyOut();
    Promise.all([lineupLoad, new Promise((r) => setTimeout(r, wait))])
      .then(() => window.HOF_LINEUP.open(group, opener, () => { lineupBusy = false; flyBack(); }))
      .catch((err) => { console.error(err); lineupBusy = false; document.body.classList.remove("is-locked"); flyBack(); });
  }
})();
