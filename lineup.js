/* Lineup 3D Divisi Lomba & Administrasi: pemain berupa kartu foto (three.js).
   Dimuat hanya saat papan divisi ditekan. Data dari config.js yang sama (HOF_CONFIG). */
(function () {
  "use strict";
  const T = window.THREE;
  const API = window.HOF_API;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const bounce = (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FOV = 38;

  /* ---------- konfigurasi olahraga ---------- */
  const SPORTS = {
    football: {
      starters: 11,
      pos: ["ST", "LW", "RW", "CM", "CM", "CM", "LB", "CB", "CB", "RB", "GK"],
      nums: [9, 11, 7, 8, 10, 6, 3, 5, 4, 2, 1, 12, 13],
      card: [6.2, 9.3],
    },
    balloon: {
      starters: 99,
      pos: [],
      nums: [],
      card: [4.6, 6.9],
    },
    badminton: {
      starters: 4,
      pos: ["Tim A", "Tim A", "Tim B", "Tim B"],
      nums: [],
      card: [5.8, 8.7],
    },
  };
  function slotsFor(sport, n, portrait) {
    if (sport === "football") {
      return [
        [0, 16], [15, 9], [-15, 9],
        [-10, 0], [0, 1.5], [10, 0],
        [16, -13], [5.5, -15], [-5.5, -15], [-16, -13],
        [0, -27],
        [-11, 24], [11, 24],
      ];
    }
    if (sport === "balloon") {
      // [x, z, tinggi dasar kartu, skala]. Dek bawah 5 kartu (kapten di tengah), dek atas 3 kartu.
      if (portrait) return [
        [-2.4, 1.6, 1.5, 1.18], [2.4, 1.6, 1.5, 1], [-7.2, 1.6, 1.5, 1], [7.2, 1.6, 1.5, 1],
        [-7.2, -2.2, 9.1, 1], [-2.4, -2.2, 9.1, 1], [2.4, -2.2, 9.1, 1], [7.2, -2.2, 9.1, 1],
      ];
      return [
        [0, 1.6, 1.5, 1.18],
        [-4.8, 1.6, 1.5, 1], [4.8, 1.6, 1.5, 1], [-9.6, 1.6, 1.5, 1], [9.6, 1.6, 1.5, 1],
        [0, -2.2, 9.1, 1], [-4.8, -2.2, 9.1, 1], [4.8, -2.2, 9.1, 1],
      ];
    }
    // badminton: lapangan memanjang ke arah z, net di z=0, kamera di sisi +z
    const s = [[-4.5, 6.5], [4.5, 14.5], [4.5, -6.5], [-4.5, -14.5]];
    for (let i = 0; i < n - 4; i++) {
      const left = i % 2 === 0, row = (i / 2) | 0;
      s.push([left ? -15.5 : 15.5, -15 + row * 10]);
    }
    return s;
  }

  /* ---------- tekstur ---------- */
  let TEXS = [];
  function canvasTex(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    TEXS.push(t);
    return t;
  }
  const MATS = {};
  const mat = (color) => MATS[color] || (MATS[color] = new T.MeshLambertMaterial({ color }));
  const GEO = {
    plane: new T.PlaneGeometry(1, 1),
    box: new T.BoxGeometry(1, 1, 1),
  };
  let glowTex = null, shadowTex = null;
  const getGlow = () => glowTex || (glowTex = canvasTex(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    r.addColorStop(0, "rgba(255,255,235,1)"); r.addColorStop(0.25, "rgba(255,244,200,.45)"); r.addColorStop(1, "rgba(255,244,200,0)");
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  }));
  const getShadow = () => shadowTex || (shadowTex = canvasTex(64, 64, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    r.addColorStop(0, "rgba(0,0,0,.5)"); r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  }));

  /* ---------- kartu foto ---------- */
  const CW = 256, CH = 384;
  const TIERS = {
    ketua: ["#ffe9a8", "#d9a232"],
    wakil: ["#f4f8ff", "#9fb0cc"],
    biasa: ["#8fd0ff", "#2f78a8"],
    sub: ["#b4c4de", "#5f7396"],
  };
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function wrapName(g, text, maxW) {
    const words = text.split(/\s+/);
    const lines = [];
    let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function drawCard(g, d) {
    g.clearRect(0, 0, CW, CH);
    const [c1, c2] = TIERS[d.tier];
    const grad = g.createLinearGradient(0, 0, CW, CH);
    grad.addColorStop(0, c1); grad.addColorStop(1, c2);
    rr(g, 0, 0, CW, CH, 26); g.fillStyle = grad; g.fill();
    // foto 3:4
    const px = 14, py = 14, pw = CW - 28, ph = Math.round((pw * 4) / 3);
    g.save();
    rr(g, px, py, pw, ph, 16); g.clip();
    g.fillStyle = "#cfd8e8"; g.fillRect(px, py, pw, ph);
    const img = d.img;
    if (img && img.naturalWidth) {
      const k = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      g.drawImage(img, px + (pw - iw) / 2, py + (ph - ih) / 2, iw, ih);
    }
    g.restore();
    // strip nama
    const sy = py + ph + 6, sh = CH - sy - 12;
    rr(g, px, sy, pw, sh, 12); g.fillStyle = "rgba(9,20,46,.92)"; g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    const FONT = "'Nunito', 'Segoe UI', system-ui, sans-serif";
    let size = 21, lines;
    do {
      g.font = `800 ${size}px ${FONT}`;
      lines = wrapName(g, d.name, pw - 16);
      size -= 1;
    } while (lines.length > 2 && size > 13);
    const lh = size + 4, y0 = sy + sh / 2 - ((lines.length - 1) * lh) / 2;
    lines.slice(0, 2).forEach((ln, i) => g.fillText(ln, CW / 2, y0 + i * lh + 1));
    // lencana
    if (d.num) {
      rr(g, px + 8, py + 8, 54, 30, 10); g.fillStyle = "rgba(9,20,46,.85)"; g.fill();
      g.fillStyle = "#ffd36b"; g.font = `800 19px ${FONT}`; g.fillText("#" + d.num, px + 35, py + 24);
    }
    if (d.label) {
      g.font = `800 15px ${FONT}`;
      const tw = g.measureText(d.label).width + 18;
      rr(g, px + pw - tw - 8, py + ph - 36, tw, 28, 10); g.fillStyle = "rgba(9,20,46,.85)"; g.fill();
      g.fillStyle = "#cfe8ff"; g.fillText(d.label, px + pw - tw / 2 - 8, py + ph - 21);
    }
    if (d.captain) {
      g.beginPath(); g.arc(px + pw - 24, py + 24, 17, 0, 6.3); g.fillStyle = "#ffd23d"; g.fill();
      g.fillStyle = "#3a2a00"; g.font = `800 19px ${FONT}`; g.fillText("C", px + pw - 24, py + 25);
    }
  }
  function roleLabel(role) {
    const r = String(role || "").toLowerCase();
    if (r.includes("wakil")) return "Wakil";
    if (r.includes("ketua")) return "Ketua";
    if (r.includes("sekretaris")) return "Sekretaris";
    if (r.includes("bendahara")) return "Bendahara";
    return r ? r.charAt(0).toUpperCase() + r.slice(1, 11) : "";
  }
  function tierOf(m, sub) {
    if (/wakil/i.test(m.role || "")) return "wakil";
    if (/ketua/i.test(m.role || "")) return "ketua";
    return sub ? "sub" : "biasa";
  }

  /* ---------- lingkungan ---------- */
  function addGlow(scene, x, y, z, size) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: getGlow(), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    s.position.set(x, y, z); s.scale.set(size, size, 1);
    scene.add(s);
  }
  function skyTex() {
    return canvasTex(4, 256, (g, w, h) => {
      const r = g.createLinearGradient(0, 0, 0, h);
      r.addColorStop(0, "#03081a"); r.addColorStop(0.55, "#0b1f48"); r.addColorStop(1, "#1a3d78");
      g.fillStyle = r; g.fillRect(0, 0, w, h);
    });
  }
  const CROWD = ["#5bc0ff", "#ffffff", "#ff7a4d", "#ffd36b", "#2f78a8", "#cfe8ff", "#9bd1ff"];
  function addStand(scene, x, z, w, tiers, ry, rows) {
    const grp = new T.Group();
    grp.position.set(x, 0, z); grp.rotation.y = ry;
    for (let i = 0; i < tiers; i++) {
      const step = new T.Mesh(GEO.box, mat(i % 2 ? "#13264d" : "#183063"));
      step.scale.set(w, 1.8, 3.2); step.position.set(0, i * 1.8 + 0.9, -i * 3.2);
      grp.add(step);
      rows.push({ x, z, ry, lx: 0, ly: i * 1.8 + 2.4, lz: -i * 3.2 + 0.2, count: Math.floor(w / 1.5), dx: 1.5 });
    }
    scene.add(grp);
  }
  function addCrowd(scene, rows) {
    let total = 0; rows.forEach((r) => (total += r.count));
    const inst = new T.InstancedMesh(GEO.box, new T.MeshLambertMaterial({ color: 0xffffff }), total);
    const meta = [], m = new T.Matrix4(), col = new T.Color();
    let i = 0;
    rows.forEach((r) => {
      const c = Math.cos(r.ry), s = Math.sin(r.ry);
      for (let k = 0; k < r.count; k++) {
        const lx = r.lx + (k - r.count / 2) * r.dx;
        const px = r.x + lx * c + r.lz * s, pz = r.z - lx * s + r.lz * c;
        meta.push({ x: px, y: r.ly, z: pz, ph: Math.random() * 6.28, sp: 2 + Math.random() * 3, ry: r.ry });
        col.set(CROWD[(Math.random() * CROWD.length) | 0]).multiplyScalar(0.5 + Math.random() * 0.35);
        inst.setColorAt(i++, col);
      }
    });
    scene.add(inst);
    const q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), sc = new T.Vector3(1, 1.5, 1);
    const bob = (t) => {
      for (let k = 0; k < meta.length; k++) {
        const d = meta[k];
        p.set(d.x, d.y + Math.max(0, Math.sin(t * d.sp + d.ph)) * 0.35, d.z);
        e.set(0, d.ry, 0); q.setFromEuler(e); m.compose(p, q, sc);
        inst.setMatrixAt(k, m);
      }
      inst.instanceMatrix.needsUpdate = true;
    };
    bob(0);
    return bob;
  }

  function footballEnv(scene) {
    scene.fog = new T.Fog(new T.Color(cssColor("--sky-bot", "#cfeaff")), 120, 300);
    const tex = canvasTex(920, 1280, (g, w, h) => {
      for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? "#2f9a52" : "#278a46"; g.fillRect(0, (i * h) / 10, w, h / 10 + 1); }
      g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 6; g.fillStyle = "rgba(255,255,255,.9)";
      const m = 24; g.strokeRect(m, m, w - 2 * m, h - 2 * m);
      g.beginPath(); g.moveTo(m, h / 2); g.lineTo(w - m, h / 2); g.stroke();
      g.beginPath(); g.arc(w / 2, h / 2, 120, 0, 6.3); g.stroke();
      g.beginPath(); g.arc(w / 2, h / 2, 7, 0, 6.3); g.fill();
      for (const top of [true, false]) {
        const y0 = top ? m : h - m;
        g.strokeRect(w / 2 - 240, top ? y0 : y0 - 210, 480, 210);
        g.strokeRect(w / 2 - 110, top ? y0 : y0 - 80, 220, 80);
      }
    });
    const pitch = new T.Mesh(new T.PlaneGeometry(46, 64), new T.MeshLambertMaterial({ map: tex }));
    pitch.rotation.x = -Math.PI / 2; scene.add(pitch);

    const goal = new T.Group();
    const post = (x, y, w, h) => { const m = new T.Mesh(GEO.box, mat("#f4f6fb")); m.scale.set(w, h, 0.35); m.position.set(x, y, 0); goal.add(m); };
    post(-5.5, 2.4, 0.35, 4.8); post(5.5, 2.4, 0.35, 4.8); post(0, 4.8, 11.35, 0.35);
    goal.position.set(0, 0, -32); scene.add(goal);

    const bob = () => {};
    return { bob, target: [0, 0, 4], fit: { half: 21, halfP: 25, depthH: 20, elev: 0.62, elevP: 0.74 } };
  }

  function badmintonEnv(scene) {
    scene.fog = new T.Fog(new T.Color(cssColor("--sky-bot", "#cfeaff")), 120, 300);
    const tex = canvasTex(400, 840, (g, w, h) => {
      g.fillStyle = "#1b3b73"; g.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, u = 20, cw = 18.3 * u, ch = 40.2 * u;
      g.fillStyle = "#2d9c68"; g.fillRect(cx - cw / 2 - 12, cy - ch / 2 - 12, cw + 24, ch + 24);
      g.strokeStyle = "#ffffff"; g.lineWidth = 4;
      const x0 = cx - cw / 2, y0 = cy - ch / 2;
      g.strokeRect(x0, y0, cw, ch);
      const sd = 1.4 * u; g.beginPath(); g.moveTo(x0 + sd, y0); g.lineTo(x0 + sd, y0 + ch); g.moveTo(x0 + cw - sd, y0); g.lineTo(x0 + cw - sd, y0 + ch); g.stroke();
      const ss = 5.94 * u; // garis servis pendek dari net
      g.beginPath(); g.moveTo(x0, cy - ss); g.lineTo(x0 + cw, cy - ss); g.moveTo(x0, cy + ss); g.lineTo(x0 + cw, cy + ss); g.stroke();
      const bl = 2.3 * u; g.beginPath(); g.moveTo(x0, y0 + bl); g.lineTo(x0 + cw, y0 + bl); g.moveTo(x0, y0 + ch - bl); g.lineTo(x0 + cw, y0 + ch - bl); g.stroke();
      g.beginPath(); g.moveTo(cx, y0); g.lineTo(cx, cy - ss); g.moveTo(cx, cy + ss); g.lineTo(cx, y0 + ch); g.stroke();
      g.lineWidth = 6; g.beginPath(); g.moveTo(x0 - 10, cy); g.lineTo(x0 + cw + 10, cy); g.stroke();
    });
    const floor = new T.Mesh(new T.PlaneGeometry(20, 42), new T.MeshLambertMaterial({ map: tex }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);

    // net
    const netTex = canvasTex(256, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.5;
      for (let x = 0; x <= w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y <= h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    });
    const net = new T.Mesh(GEO.plane, new T.MeshBasicMaterial({ map: netTex, transparent: true, side: T.DoubleSide, depthWrite: false }));
    net.scale.set(19.2, 2.3, 1); net.position.set(0, 3.5, 0); scene.add(net);
    const tape = new T.Mesh(GEO.box, mat("#ffffff")); tape.scale.set(19.2, 0.28, 0.12); tape.position.set(0, 4.7, 0); scene.add(tape);
    for (const s of [-1, 1]) {
      const p = new T.Mesh(GEO.box, mat("#e8edf7")); p.scale.set(0.3, 5, 0.3); p.position.set(s * 9.7, 2.5, 0); scene.add(p);
    }

    const bob = () => {};
    return { bob, target: [0, 0, 0], fit: { half: 19, halfP: 23, depthH: 18, elev: 0.62, elevP: 0.76 } };
  }


  function cssColor(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function cloudTex() {
    const c = cssColor("--cloud-a", "#ffffff");
    return canvasTex(256, 128, (g, w, h) => {
      for (const [x, y, r] of [[70, 80, 40], [120, 62, 52], [175, 78, 42], [100, 90, 36], [150, 92, 38]]) {
        const gr = g.createRadialGradient(x, y, 2, x, y, r);
        gr.addColorStop(0, c); gr.addColorStop(0.7, c); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.globalAlpha = 0.9; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
      }
    });
  }

  function balloonEnv(scene) {
    scene.fog = null;
    const bot = cssColor("--sky-bot", "#cfeaff");

    // balon: selimut bergaris (tekstur), tulisan ICOSA 14 di depan
    const palette = ["#5bc0ff", "#ffffff", "#ff7a4d", "#ffd36b"];
    const envTex = canvasTex(1024, 512, (g, w, h) => {
      const gores = 16;
      for (let i = 0; i < gores; i++) { g.fillStyle = palette[i % palette.length]; g.fillRect((i * w) / gores, 0, w / gores + 1, h); }
      g.fillStyle = "rgba(10,25,60,.88)"; g.fillRect(0, h * 0.84, w, h * 0.04); g.fillRect(0, h * 0.9, w, h * 0.02);
      g.fillStyle = "rgba(10,25,60,.9)"; g.fillRect(w * 0.37, h * 0.36, w * 0.26, h * 0.2);
      g.fillStyle = "#ffd36b"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "58px 'Alfa Slab One', Georgia, serif"; g.fillText("ICOSA 14", w / 2, h * 0.43);
      g.fillStyle = "#cfe8ff"; g.font = "bold 22px 'Nunito', Arial, sans-serif"; g.fillText("THE FIRST WINGS", w / 2, h * 0.5);
    });
    const prof = [[7, 0], [10.5, 3.5], [14.5, 10.5], [16.2, 17.5], [15, 24.5], [10.5, 30.5], [4, 34.5], [0, 35.5]].map((p) => new T.Vector2(p[0], p[1]));
    const lg = new T.LatheGeometry(prof, 32);
    lg.rotateY(Math.PI);
    const envelope = new T.Mesh(lg, new T.MeshLambertMaterial({ map: envTex, side: T.DoubleSide }));
    const envG = new T.Group(); envG.add(envelope); envG.position.y = 18.5; scene.add(envG);

    // gondola dua dek
    const gond = new T.Group(); scene.add(gond);
    const part = (w, h, d, x, y, z, c) => { const m = new T.Mesh(GEO.box, mat(c)); m.scale.set(w, h, d); m.position.set(x, y, z); gond.add(m); return m; };
    part(26, 0.6, 8.4, 0, 0.3, 0, "#7a4f2b");            // lantai bawah
    part(26, 1.0, 0.4, 0, 1.1, 4.0, "#a8743f");           // dinding depan bawah
    part(0.4, 1.0, 8.4, -13, 1.1, 0, "#a8743f"); part(0.4, 1.0, 8.4, 13, 1.1, 0, "#a8743f");
    part(26, 5, 0.4, 0, 3, -4.0, "#8a5a33");              // dinding belakang
    part(22, 0.4, 6.4, 0, 8.7, -2.2, "#7a4f2b");          // dek atas
    part(22, 0.4, 0.3, 0, 9.1, 0.8, "#a8743f");           // pagar dek atas
    for (const x of [-10.6, 10.6]) for (const z of [-4.6, 0.2]) part(0.4, 8.4, 0.4, x, 4.4, z, "#6a4424"); // tiang dek
    // tali ke selimut
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, mx = Math.cos(a) * 6.8, mz = Math.sin(a) * 6.8;
      const gx = Math.sign(Math.cos(a) || 1) * (i % 2 ? 13 : 7.2), gz = Math.sign(Math.sin(a) || 1) * 3.8;
      pts.push(mx, 18.5, mz, gx, i % 2 ? 1.6 : 8.8, gz);
    }
    const rg = new T.BufferGeometry(); rg.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    const ropes = new T.LineSegments(rg, new T.LineBasicMaterial({ color: 0x4a2f19 })); scene.add(ropes);
    // burner + api
    const burner = new T.Mesh(GEO.box, mat("#3a3f4d")); burner.scale.set(1.4, 0.8, 1.4); burner.position.set(0, 16.2, 0); scene.add(burner);
    const flame = new T.Sprite(new T.SpriteMaterial({ map: getGlow(), color: 0xff9a3c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    flame.position.set(0, 18.2, 0); scene.add(flame);

    // awan
    const ct = cloudTex();
    const clouds = [];
    for (let i = 0; i < 12; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: ct, transparent: true, opacity: 0.9, depthWrite: false }));
      const sc = 34 + Math.random() * 50;
      s.scale.set(sc, sc / 2, 1);
      s.position.set((Math.random() - 0.5) * 240, 0 + Math.random() * 70, -25 - Math.random() * 130);
      s.userData.v = 0.6 + Math.random() * 1.4;
      scene.add(s); clouds.push(s);
    }

    const bobFn = () => {};
    return {
      bob: bobFn,
      target: [0, 8.6, 0],
      fit: { half: 13, halfP: 11.5, depthH: 10, elev: 0.1, elevP: 0.1 },
      update(S, dt) {
        const t = S.clock;
        // balon menggembung
        // balon muncul dari bawah layar, naik cepat lalu melayang tenang
        const rise = clamp((t - 0.15) / 3.2, 0, 1);
        S.alt = -85 * Math.pow(1 - easeOut(rise), 1.4) + (rise >= 1 ? Math.sin(t * 0.5) * 0.5 : 0);
        const bob = Math.sin(t * 0.9) * 0.16;
        envG.position.y = 18.5 + S.alt + bob;
        envG.rotation.z = Math.sin(t * 0.55) * 0.014;
        gond.position.y = S.alt + bob;
        ropes.position.y = S.alt + bob;
        burner.position.y = 16.2 + S.alt + bob;
        const flare = Math.max(0, Math.sin(t * 1.6)) > 0.93 ? 1 : 0;
        const fs = 3.4 + Math.sin(t * 23) * 0.5 + flare * 3.5;
        flame.scale.set(fs, fs * 1.5, 1);
        flame.position.y = 18.2 + S.alt + bob;
        flame.material.opacity = 0.75 + Math.sin(t * 31) * 0.2;
        // awan melintas & didaur ulang saat tertinggal di bawah
        clouds.forEach((c) => {
          c.position.x += c.userData.v * dt * 0.8;
          if (c.position.x > 130) c.position.x = -130;
          if (c.position.y < S.alt - 45) { c.position.y += 330; c.position.x = (Math.random() - 0.5) * 240; }
        });
      },
    };
  }

  /* ---------- scene ---------- */
  let scenes = [];
  let loopId = 0;

  function createScene(team, stage, host) {
    const sport = team.sport;
    const def = SPORTS[sport];
    const renderer = new T.WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 2, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    stage.prepend(renderer.domElement);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(FOV, 16 / 9, 1, 500);
    scene.add(new T.HemisphereLight(0xdbe8ff, 0x24376a, 1.05));
    const sun = new T.DirectionalLight(0xffffff, 0.55); sun.position.set(18, 40, 30); scene.add(sun);
    const env = sport === "football" ? footballEnv(scene) : sport === "balloon" ? balloonEnv(scene) : badmintonEnv(scene);

    const S = {
      team, stage, renderer, scene, camera, env, cards: [], visible: false, started: false, clock: 0, last: 0,
      az: 0, el: 0, portrait: false, hover: null, w: 0, h: 0, ray: new T.Raycaster(), ptr: new T.Vector2(), refDist: 50,
      rally: null,
    };

    const n = team.members.length;
    const [cw0, ch0] = def.card;
    team.members.forEach((m, i) => {
      const sub = i >= def.starters;
      const num = sport === "football" ? m.number || def.nums[i] || i + 1 : sport === "badminton" ? m.number || "" : "";
      const d = {
        name: m.name, num, tier: tierOf(m, sub), captain: i === 0 && /ketua/i.test(m.role || ""),
        label: sport === "football" ? (def.pos[i] || "SUB") : sport === "balloon" ? (i === 0 ? "Kapten" : roleLabel(m.role)) : (def.pos[i] || "Cadangan"), img: null,
      };
      const g2 = new T.Group();
      const sc = sport === "badminton" && sub ? 0.78 : 1;
      const w = cw0 * sc, h = ch0 * sc;
      const geo = new T.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
      const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
      const ctx = cv.getContext("2d");
      const tex = new T.CanvasTexture(cv); tex.anisotropy = 4; TEXS.push(tex);
      drawCard(ctx, d);
      const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4 }));
      g2.add(mesh);
      const shadow = new T.Mesh(GEO.plane, new T.MeshBasicMaterial({ map: getShadow(), transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.05; shadow.scale.set(w * 1.5, w * 0.9, 1);
      scene.add(shadow);
      const ring = new T.Mesh(GEO.plane, new T.MeshBasicMaterial({ map: getGlow(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; scene.add(ring);
      if (sport === "balloon") { shadow.visible = false; ring.visible = false; }
      g2.visible = false;
      scene.add(g2);

      const C = { m, i, d, g: g2, mesh, shadow, ring, tex, ctx, w, h, sub, seed: Math.random() * 6, arrived: false, hov: 1, expect: [] };
      mesh.userData.card = C;
      S.cards.push(C);

      // foto: dimuat async lalu kartu digambar ulang
      const img = new Image();
      img.onload = () => { d.img = img; drawCard(ctx, d); tex.needsUpdate = true; };
      img.src = API.photoOf(m);
    });
    // gambar ulang saat font siap supaya nama memakai Nunito
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => S.cards.forEach((C) => { drawCard(C.ctx, C.d); C.tex.needsUpdate = true; }));

    layout(S, n, true);
    bind(S, host);
    if (sport === "badminton") S.rally = makeRally(S);
    S.alt = 0;
    scenes.push(S);
    return S;
  }

  function layout(S, n, first) {
    const slots = slotsFor(S.team.sport, n || S.cards.length, S.portrait);
    S.cards.forEach((C, i) => {
      const s = slots[i] || [0, 0];
      C.tx = s[0]; C.tz = s[1]; C.by = s[2] || 0; C.sc = s[3] || 1;
      C.delay = (S.team.sport === "balloon" ? 3.0 + i * 0.22 : 0.5 + i * 0.26) + (C.sub ? 0.5 : 0);
      C.dur = 1.15;
      if (C.arrived) C.g.position.set(C.tx, C.by + (S.alt || 0), C.tz);
      C.shadow.position.x = C.tx; C.shadow.position.z = C.tz;
      C.ring.position.x = C.tx; C.ring.position.z = C.tz;
    });
  }

  function resize(S) {
    const w = S.stage.clientWidth, h = S.stage.clientHeight;
    if (!w || !h || (w === S.w && h === S.h)) return;
    S.w = w; S.h = h;
    S.renderer.setSize(w, h, false);
    S.camera.aspect = w / h; S.camera.updateProjectionMatrix();
    const p = w / h < 1.05;
    if (p !== S.portrait) { S.portrait = p; layout(S); }
  }

  function cameraRig(S) {
    const f = S.env.fit, th = Math.tan((FOV * Math.PI) / 360);
    const half = S.portrait ? f.halfP : f.half;
    const dist = Math.max(half / (th * S.camera.aspect), f.depthH / th);
    const e0 = S.portrait ? f.elevP : f.elev;
    const bal = S.team.sport === "balloon";
    const k = reduceMotion ? 1 : easeInOut(clamp(S.clock / (bal ? 4.5 : 4), 0, 1));
    const idle = reduceMotion ? 0 : Math.sin(S.clock * 0.25) * 0.04;
    const az = lerp(-0.4, 0, k) + S.az + idle;
    const el = lerp(e0 + (bal ? 0.28 : 0.5), e0, k) + S.el;
    const d = dist * lerp(bal ? 2.5 : 1.25, 1, k);
    const t = S.env.target;
    S.refDist = dist;
    S.camera.position.set(t[0] + d * Math.sin(az) * Math.cos(el), t[1] + d * Math.sin(el), t[2] + d * Math.cos(az) * Math.cos(el));
    S.camera.lookAt(t[0], t[1] + 2.5, t[2]);
  }

  function updateCards(S, dt) {
    const tt = S.clock, cam = S.camera.position;
    let all = true;
    S.cards.forEach((C) => {
      const g = C.g;
      const u = clamp((tt - C.delay) / C.dur, 0, 1);
      if (tt < C.delay) { g.visible = false; all = false; return; }
      g.visible = true;
      let y = lerp(16, 0, bounce(u));
      const sc = lerp(0.25, 1, easeOut(u));
      const x = C.tx, z = C.tz;
      const spin = (1 - easeOut(u)) * Math.PI * 3;
      if (u >= 1 && !C.arrived) { C.arrived = true; C.arrivedAt = tt; }
      if (!C.arrived) all = false;
      let lift = 0, rotZ = 0, dx = 0;
      if (C.arrived) {
        y = Math.sin(tt * 1.6 + C.seed) * 0.12;
        // animasi pukulan badminton: lompat/ayun saat memukul shuttlecock
        for (let k = 0; k < C.expect.length; k++) {
          const ex = C.expect[k], uu = (tt - (ex.time - 0.32)) / 0.64;
          if (uu > 0 && uu < 1) {
            const s = Math.sin(Math.PI * uu);
            lift += s * (ex.kind === "smash" ? 2.6 : 0.6);
            rotZ += -ex.dir * s * (ex.kind === "smash" ? 0.5 : 0.28);
            dx += ex.dir * s * 0.8;
          }
        }
        while (C.expect.length && tt > C.expect[0].time + 0.4) C.expect.shift();
        const r = (tt - C.arrivedAt) / 0.7;
        if (r < 1) { C.ring.material.opacity = (1 - r) * 0.9; const rs = C.w * (1.2 + r * 2.2); C.ring.scale.set(rs, rs, 1); } else if (C.ring.material.opacity) C.ring.material.opacity = 0;
      }
      const hv = S.hover === C ? 1.1 : 1;
      C.hov += (hv - C.hov) * Math.min(1, dt * 10);
      const hl = S.hover === C ? 0.5 : 0;
      g.position.set(x + dx, y + lift + hl + (C.by || 0) + (S.alt || 0), z);
      g.scale.setScalar(sc * C.hov * (C.sc || 1));
      // kartu selalu menghadap kamera (billboard sumbu Y)
      g.rotation.y = Math.atan2(cam.x - x, cam.z - z) + spin;
      C.mesh.rotation.z = rotZ;
      const sh = 1 - clamp(y / 16, 0, 1) * 0.7;
      C.shadow.material.opacity = sh;
    });
    S.allArrived = all;
  }

  /* ---------- badminton: rally servis + smash ---------- */
  function makeRally(S) {
    const g = new T.Group();
    const cone = new T.Mesh(new T.CylinderGeometry(0.1, 0.42, 1.0, 10, 1, true), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }));
    cone.rotation.x = Math.PI / 2; cone.position.z = -0.1;
    const cork = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), new T.MeshBasicMaterial({ color: 0xffd36b }));
    cork.position.z = 0.5;
    g.add(cone, cork);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: getGlow(), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
    glow.scale.set(3, 3, 1); g.add(glow);
    g.visible = false;
    S.scene.add(g);
    const burst = new T.Mesh(GEO.plane, new T.MeshBasicMaterial({ map: getGlow(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }));
    burst.rotation.x = -Math.PI / 2; burst.position.y = 0.12; S.scene.add(burst);
    return { g, burst, script: -1, seg: 0, t: 0, state: "wait", wait: 0, p: new T.Vector3(), v: new T.Vector3() };
  }
  // skrip rally: pemain 0,1 = tim A (dekat kamera), 2,3 = tim B. Bergantian A lalu B yang menang.
  const SCRIPTS = [
    [
      { from: 0, to: 3, kind: "serve", dur: 1.25, arc: 5 },
      { from: 3, to: 1, kind: "clear", dur: 1.55, arc: 9 },
      { from: 1, to: 2, kind: "drop", dur: 1.0, arc: 4 },
      { from: 2, to: 1, kind: "clear", dur: 1.45, arc: 8 },
      { from: 1, ground: [-2.5, -9], kind: "smash", dur: 0.5, arc: 0 },
    ],
    [
      { from: 2, to: 1, kind: "serve", dur: 1.25, arc: 5 },
      { from: 1, to: 3, kind: "clear", dur: 1.55, arc: 9 },
      { from: 3, to: 0, kind: "drop", dur: 1.0, arc: 4 },
      { from: 0, to: 3, kind: "clear", dur: 1.45, arc: 8 },
      { from: 3, ground: [2.5, 9], kind: "smash", dur: 0.5, arc: 0 },
    ],
  ];
  function contact(C, smash) {
    return new T.Vector3(C.tx + (C.tz > 0 ? 1.2 : -1.2) * 0, (smash ? C.h + 2.2 : C.h * 0.8), C.tz);
  }
  function startRally(S) {
    const R = S.rally;
    R.script = (R.script + 1) % SCRIPTS.length;
    R.seg = 0; R.t = 0; R.state = "fly";
    scheduleSeg(S, true);
  }
  function scheduleSeg(S, first) {
    const R = S.rally, seg = SCRIPTS[R.script][R.seg], C = S.cards[seg.from];
    const dirOf = (c) => (c.tz > 0 ? -1 : 1); // menuju net
    R.from = contact(C, seg.kind === "smash");
    if (seg.ground) R.to = new T.Vector3(seg.ground[0], 0.25, seg.ground[1]);
    else { const D = S.cards[seg.to]; const nx = SCRIPTS[R.script][R.seg + 1]; R.to = contact(D, nx && nx.kind === "smash"); }
    // pemukul bergerak saat shuttle diluncurkan; penerima bersiap sebelum shuttle tiba
    C.expect.push({ time: S.clock + 0.02, kind: seg.kind, dir: dirOf(C) });
    if (!seg.ground) {
      const D = S.cards[seg.to], nx = SCRIPTS[R.script][R.seg + 1];
      D.expect.push({ time: S.clock + seg.dur, kind: nx ? nx.kind : "clear", dir: dirOf(D) });
    }
    R.g.visible = true;
    R.t = 0;
  }
  function updateRally(S, dt) {
    const R = S.rally;
    if (!R || !S.allArrived) return;
    if (R.state === "wait") {
      R.wait += dt;
      if (R.wait > 0.9) { R.wait = 0; startRally(S); }
      return;
    }
    if (R.state === "rest") {
      R.wait += dt;
      R.burst.material.opacity = Math.max(0, 1 - R.wait / 0.7);
      const bs = 3 + R.wait * 10; R.burst.scale.set(bs, bs, 1);
      if (R.wait > 1.1) { R.g.visible = false; R.burst.material.opacity = 0; R.wait = 0; R.state = "wait"; }
      return;
    }
    const seg = SCRIPTS[R.script][R.seg];
    R.t += dt;
    const u = clamp(R.t / seg.dur, 0, 1);
    const ux = seg.kind === "smash" ? u : u;
    const yy = seg.kind === "smash" ? lerp(R.from.y, R.to.y, Math.pow(u, 1.5)) : lerp(R.from.y, R.to.y, u) + seg.arc * 4 * u * (1 - u);
    const p = R.p.set(lerp(R.from.x, R.to.x, ux), yy, lerp(R.from.z, R.to.z, ux));
    R.g.position.copy(p);
    // arah terbang
    const u2 = Math.min(1, u + 0.03);
    const y2 = seg.kind === "smash" ? lerp(R.from.y, R.to.y, Math.pow(u2, 1.5)) : lerp(R.from.y, R.to.y, u2) + seg.arc * 4 * u2 * (1 - u2);
    R.v.set(lerp(R.from.x, R.to.x, u2), y2, lerp(R.from.z, R.to.z, u2));
    if (R.v.distanceToSquared(p) > 1e-6) R.g.lookAt(R.v);
    if (u >= 1) {
      R.seg++;
      if (R.seg >= SCRIPTS[R.script].length || seg.ground) {
        R.state = "rest"; R.wait = 0;
        R.burst.position.set(R.to.x, 0.12, R.to.z);
        R.burst.material.opacity = 1;
      } else scheduleSeg(S);
    }
  }

  function frame(S, now) {
    const dt = Math.min(0.1, (now - S.last) / 1000 || 0.016);
    S.last = now; S.dt = dt;
    if (!S.started) return;
    S.clock += dt;
    resize(S);
    if (!S.w) return;
    if (S.env.update) S.env.update(S, dt);
    updateCards(S, dt);
    updateRally(S, dt);
    cameraRig(S);
    if (!reduceMotion && ((S.fn = (S.fn || 0) + 1) % 3 === 0)) S.env.bob(S.clock);
    S.renderer.render(S.scene, S.camera);
  }

  /* ---------- input ---------- */
  function bind(S, host) {
    const cv = S.renderer.domElement;
    let down = false, sx = 0, sy = 0, moved = 0;
    const pick = (ev) => {
      const r = cv.getBoundingClientRect();
      S.ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      S.ray.setFromCamera(S.ptr, S.camera);
      const hits = S.ray.intersectObjects(S.cards.filter((c) => c.arrived).map((c) => c.mesh), false);
      return hits.length ? hits[0].object.userData.card : null;
    };
    cv.addEventListener("pointerdown", (e) => { down = true; moved = 0; sx = e.clientX; sy = e.clientY; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", (e) => {
      if (down) {
        const dx = e.clientX - sx, dy = e.clientY - sy; moved += Math.abs(dx) + Math.abs(dy); sx = e.clientX; sy = e.clientY;
        S.az = clamp(S.az - dx * 0.006, -0.7, 0.7); S.el = clamp(S.el + dy * 0.004, -0.2, 0.3);
        if (moved > 6) S.stage.style.cursor = "grabbing";
      } else if (e.pointerType === "mouse") {
        const c = pick(e);
        if (c !== S.hover) { S.hover = c; S.stage.style.cursor = c ? "pointer" : ""; }
      }
    });
    const end = (e) => {
      if (!down) return;
      down = false; S.stage.style.cursor = "";
      if (moved < 7 && e.type === "pointerup") {
        const c = pick(e);
        if (c) API.openProfile(c.m, host.group, null);
      }
    };
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);
    cv.addEventListener("pointerleave", () => { if (!down) S.hover = null; });
  }

  /* ---------- hidup-matikan ---------- */
  function destroyAll() {
    cancelAnimationFrame(loopId); loopId = 0;
    scenes.forEach((S) => {
      S.scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); }
      });
      S.renderer.dispose();
      const ext = S.renderer.getContext().getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
      S.renderer.domElement.remove();
    });
    TEXS.forEach((t) => t.dispose());
    TEXS = []; glowTex = null; shadowTex = null;
    scenes = [];
  }

  function loop(now) {
    // setelah semua kartu tiba, cukup ~30 fps (hemat baterai)
    scenes.forEach((S) => { if (!S.visible) S.last = now; else if (S.allArrived && now - S.last < 30) return; else frame(S, now); });
    tick(now);
    loopId = requestAnimationFrame(loop);
  }

  const root = $("#lineup"), stage = $("#lineupStage");
  let lastFocus = null, seq = null, onCloseCb = null, swapTimer = 0;

  // satu adegan di layar penuh; kalau ada adegan berikutnya, pindah 2 detik setelah semua kartu tiba
  function playTeam(i) {
    const tdef = seq.tdefs[i];
    seq.i = i; seq.wait = 0; seq.spirit = null;
    stage.classList.remove("is-out");
    stage.replaceChildren();
    const members = seq.group.members.slice(tdef.from, tdef.from + tdef.count);
    const host = { group: seq.group, stage };
    const sr = el("div", "lineup__sr");
    members.forEach((m) => { const b = el("button", null, m.name); b.type = "button"; b.addEventListener("click", () => API.openProfile(m, seq.group, b)); sr.append(b); });
    const S = createScene({ sport: tdef.sport, title: tdef.title, members }, stage, host);
    stage.append(sr);
    S.visible = true; S.started = true; S.clock = 0; S.last = performance.now();
    host.S = S;
    resize(S);
  }

  function open(group, opener, onClose) {
    if (!root.hidden) return;
    lastFocus = opener || document.activeElement;
    onCloseCb = onClose || null;
    let offset = 0;
    const tdefs = group.lineup.map((t) => { const d = Object.assign({}, t, { from: offset }); offset += t.count; return d; });
    seq = { group, tdefs, i: 0, wait: 0, busy: false };
    root.hidden = false;
    document.body.classList.add("is-locked");
    void root.offsetWidth;
    root.classList.add("is-open");
    try { playTeam(0); } catch (err) { console.error(err); close(); return; }
    loopId = requestAnimationFrame(loop);
    $(".lineup__close", root).focus({ preventScroll: true });
  }

  function close() {
    if (root.hidden || !seq) return;
    hideSpirit(); seq = null; clearTimeout(swapTimer);
    root.classList.remove("is-open");
    if (onCloseCb) { const f = onCloseCb; onCloseCb = null; f(); }
    cancelAnimationFrame(loopId); loopId = 0;
    setTimeout(() => {
      if (seq) return; // dibuka lagi
      root.hidden = true; destroyAll(); stage.replaceChildren();
      document.body.classList.remove("is-locked");
    }, 450);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function tick(now) {
    if (!seq || seq.busy) return;
    const S = scenes[0];
    if (!S || !S.allArrived || seq.i >= seq.tdefs.length - 1) return;
    seq.wait += S.dt || 0.016;
    if (seq.wait < 1.4 || seq.spirit) return;
    showSpirit();
  }

  // Aksa spirit mengintip dari pinggir layar; ditekan = lanjut ke lineup berikutnya
  function showSpirit() {
    const tdef = seq.tdefs[seq.i + 1];
    const b = el("button", "lineup__spirit");
    b.type = "button";
    b.setAttribute("aria-label", tdef.title || "Lanjut");
    const bub = el("span", "lineup__bubble", tdef.callout || "Klik aku!");
    const img = new Image();
    img.src = "aksa/aksa_spirit.webp"; img.alt = ""; img.draggable = false;
    b.append(bub, img);
    root.append(b);
    seq.spirit = b;
    void b.offsetWidth;
    b.classList.add("is-in");
    b.addEventListener("click", next);
  }
  function hideSpirit() {
    const b = seq && seq.spirit;
    if (!b) return;
    seq.spirit = null;
    b.classList.remove("is-in");
    setTimeout(() => b.remove(), 600);
  }
  function next() {
    if (!seq || seq.busy) return;
    seq.busy = true;
    hideSpirit();
    stage.classList.add("is-out");
    swapTimer = setTimeout(() => {
      if (!seq) return;
      destroyAll();
      try { playTeam(seq.i + 1); } catch (err) { console.error(err); }
      seq.busy = false;
      if (!loopId) loopId = requestAnimationFrame(loop);
    }, 450);
  }

  root.addEventListener("click", (e) => { if (e.target.closest("[data-lclose]")) close(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || root.hidden) return;
    const pm = document.getElementById("modal");
    if (pm && !pm.hidden) return; // popup profil menutup dulu
    close();
  });

  window.HOF_LINEUP = { open, close };
})();
