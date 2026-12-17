// 5 Living Dot-Matrix Themes + Artifact-Free PS1 Low-Poly 3D Dice & RPG Icons
window.ThemesFX = (() => {
  const ARCANE_COLORS = [
    {
      id: "violet", name: "Аметист",
      bg: "#090412", bg_deep: "#110821", bg_card: "#170c2b", bg_hilite: "#251442",
      border: "#9333ea", text_main: "#faf5ff", text_muted: "#c4b5fd", accent: "#c084fc",
      dots: ["#21103d", "#4c1d95", "#a855f7", "#e879f9", "#ffffff"],
      die: ["#f3e8ff", "#c084fc", "#7e22ce"],
    },
    {
      id: "cyan", name: "Астрал",
      bg: "#040d14", bg_deep: "#081824", bg_card: "#0d2230", bg_hilite: "#15364c",
      border: "#06b6d4", text_main: "#ecfeff", text_muted: "#a5f3fc", accent: "#22d3ee",
      dots: ["#0b293b", "#0e5a70", "#06b6d4", "#67e8f9", "#ffffff"],
      die: ["#ecfeff", "#22d3ee", "#0e7490"],
    },
    {
      id: "blue", name: "Сапфир",
      bg: "#050914", bg_deep: "#0a1226", bg_card: "#111d3a", bg_hilite: "#1b2e59",
      border: "#3b82f6", text_main: "#eff6ff", text_muted: "#93c5fd", accent: "#60a5fa",
      dots: ["#12234a", "#1d4ed8", "#3b82f6", "#93c5fd", "#ffffff"],
      die: ["#eff6ff", "#60a5fa", "#1d4ed8"],
    },
    {
      id: "emerald", name: "Изумруд",
      bg: "#04100a", bg_deep: "#081d13", bg_card: "#0e2b1d", bg_hilite: "#16452e",
      border: "#10b981", text_main: "#ecfdf5", text_muted: "#6ee7b7", accent: "#34d399",
      dots: ["#0d301f", "#047857", "#10b981", "#6ee7b7", "#ffffff"],
      die: ["#ecfdf5", "#34d399", "#047857"],
    },
    {
      id: "crimson", name: "Рубин",
      bg: "#120408", bg_deep: "#1f0810", bg_card: "#2d0c17", bg_hilite: "#471425",
      border: "#f43f5e", text_main: "#fff1f2", text_muted: "#fda4af", accent: "#fb7185",
      dots: ["#3b101e", "#9f1239", "#f43f5e", "#fda4af", "#ffffff"],
      die: ["#fff1f2", "#fb7185", "#be123c"],
    },
    {
      id: "amber", name: "Янтарь",
      bg: "#120a04", bg_deep: "#1f1307", bg_card: "#2d1c0b", bg_hilite: "#472c12",
      border: "#f59e0b", text_main: "#fffbeb", text_muted: "#fcd34d", accent: "#fbbf24",
      dots: ["#3b240c", "#92400e", "#f59e0b", "#fde68a", "#ffffff"],
      die: ["#fffbeb", "#fbbf24", "#b45309"],
    },
    {
      id: "pink", name: "Неон",
      bg: "#12040c", bg_deep: "#1f0817", bg_card: "#2d0d22", bg_hilite: "#471536",
      border: "#ec4899", text_main: "#fdf2f8", text_muted: "#f9a8d4", accent: "#f472b6",
      dots: ["#3b102b", "#9d174d", "#ec4899", "#f9a8d4", "#ffffff"],
      die: ["#fdf2f8", "#f472b6", "#be185d"],
    },
    {
      id: "silver", name: "Луна",
      bg: "#090b10", bg_deep: "#111620", bg_card: "#19202e", bg_hilite: "#283347",
      border: "#94a3b8", text_main: "#f8fafc", text_muted: "#cbd5e1", accent: "#e2e8f0",
      dots: ["#212a3b", "#475569", "#94a3b8", "#e2e8f0", "#ffffff"],
      die: ["#ffffff", "#cbd5e1", "#475569"],
    },
  ];

  const THEMES = [
    {
      id: "arcane", badge: "АРК", name: "Аркана", icon: "crystal", pattern: "interference",
      bg: "#090412", bg_deep: "#110821", bg_card: "#170c2b", bg_hilite: "#251442",
      border: "#9333ea", text_main: "#faf5ff", text_muted: "#c4b5fd", text_on_accent: "#090412",
      gold: "#fde047", cyan: "#67e8f9", green: "#34d399", red: "#f472b6", accent: "#c084fc",
      dots: ["#21103d", "#4c1d95", "#a855f7", "#e879f9", "#ffffff"],
      die: ["#f3e8ff", "#c084fc", "#7e22ce"],
    },
    {
      id: "madness", badge: "БЗМ", name: "Безумие", icon: "y2k_spark", pattern: "deconstruct",
      bg: "#f5f7fc", bg_deep: "#edf1fa", bg_card: "#ffffff", bg_hilite: "#e4ebff",
      border: "#2240ff", text_main: "#11131a", text_muted: "#50608a", text_on_accent: "#ffffff",
      gold: "#2240ff", cyan: "#2240ff", green: "#1d4ed8", red: "#11131a", accent: "#2240ff",
      dots: ["#d4dcf0", "#9db0de", "#5270ff", "#2240ff", "#11131a"],
      die: ["#ffffff", "#d9e3ff", "#3352ff"],
    },
    {
      id: "parchment", badge: "ПРГ", name: "Пергамент", icon: "page", pattern: "ring",
      bg: "#f3e6c8", bg_deep: "#f3e6c8", bg_card: "#f3e6c8", bg_hilite: "#f3e6c8",
      border: "#23170d", text_main: "#23170d", text_muted: "#23170d", text_on_accent: "#f3e6c8",
      gold: "#23170d", cyan: "#23170d", green: "#23170d", red: "#23170d", accent: "#23170d",
      dots: ["#23170d", "#23170d", "#23170d", "#23170d", "#23170d"],
      die: ["#f3e6c8", "#f3e6c8", "#f3e6c8"],
    },
    {
      id: "dnd", badge: "D&D", name: "D&D", icon: "d20", pattern: "dungeon",
      bg: "#160c0f", bg_deep: "#1d1014", bg_card: "#251419", bg_hilite: "#361d24",
      border: "#dc2626", text_main: "#f8f1e1", text_muted: "#d1b299", text_on_accent: "#160c0f",
      gold: "#fbbf24", cyan: "#60a5fa", green: "#34d399", red: "#ef4444", accent: "#ef4444",
      dots: ["#301820", "#6e1c28", "#cc2434", "#f59e0b", "#fef3c7"],
      die: ["#fef3c7", "#ef4444", "#8a2222"],
    },
    {
      id: "blossom", badge: "САД", name: "Сад", icon: "flower", pattern: "petals",
      bg: "#131910", bg_deep: "#1a2216", bg_card: "#212b1c", bg_hilite: "#2f3d27",
      border: "#8fa844", text_main: "#f7f3e3", text_muted: "#c2ac8a", text_on_accent: "#131910",
      gold: "#eab308", cyan: "#a3c959", green: "#84cc16", red: "#f59e6c", accent: "#a3c959",
      dots: ["#2b2418", "#48592b", "#779c3b", "#c99755", "#fef3c7"],
      die: ["#fef3c7", "#a3c959", "#644c2e"],
    },
    {
      id: "minecraft", badge: "MC", name: "Minecraft", icon: "mc_grass", pattern: "dungeon",
      bg: "#1e3a1c", bg_deep: "#243b22", bg_card: "#2d3b2b", bg_hilite: "#3f543a",
      border: "#7e8a78", text_main: "#f2f7ee", text_muted: "#c2d4ba", text_on_accent: "#f4f7f0",
      gold: "#f2c14e", cyan: "#6ce6e6", green: "#86e843", red: "#f0504a", accent: "#62b837",
      dots: ["#284d24", "#3b6e30", "#5ca33b", "#86e843", "#dcff99"],
      die: ["#62a636", "#866043", "#563b26"],
    },
  ];

  const MADNESS_DARK = {
    mode: "dark",
    bg: "#030414", bg_deep: "#060824", bg_card: "#0a0e33", bg_hilite: "#1f1258",
    border: "#a855f7", text_main: "#ffffff", text_muted: "#95b2ff", text_on_accent: "#030414",
    gold: "#00e5ff", cyan: "#00e5ff", green: "#38d9ff", red: "#ff2e93", accent: "#c044ff",
    dots: ["#0d134a", "#2b1c94", "#7c3aed", "#c044ff", "#00e5ff"],
    die: ["#ffffff", "#b84cff", "#14145c"],
  };

  function getTheme(themeId, arcaneColorId = "violet", madnessMode = "light") {
    const base = THEMES.find((t) => t.id === themeId) || THEMES[0];
    if (base.id === "madness") {
      return madnessMode === "dark" ? { ...base, ...MADNESS_DARK } : { ...base, mode: "light" };
    }
    if (base.id !== "arcane") return base;
    const ac = ARCANE_COLORS.find((c) => c.id === arcaneColorId) || ARCANE_COLORS[0];
    return {
      ...base,
      bg: ac.bg, bg_deep: ac.bg_deep, bg_card: ac.bg_card, bg_hilite: ac.bg_hilite,
      border: ac.border, text_main: ac.text_main, text_muted: ac.text_muted,
      text_on_accent: ac.bg, accent: ac.accent, dots: ac.dots, die: ac.die,
    };
  }

  function applyThemeToDOM(theme) {
    const r = document.documentElement;
    r.dataset.theme = theme.id;
    r.dataset.mode = theme.mode || "default";
    r.style.setProperty("--bg", theme.bg);
    r.style.setProperty("--bg-deep", theme.bg_deep);
    r.style.setProperty("--bg-card", theme.bg_card);
    r.style.setProperty("--bg-hilite", theme.bg_hilite);
    r.style.setProperty("--border", theme.border);
    r.style.setProperty("--text-main", theme.text_main);
    r.style.setProperty("--text-muted", theme.text_muted);
    r.style.setProperty("--text-on-accent", theme.text_on_accent);
    r.style.setProperty("--accent", theme.accent);
    r.style.setProperty("--gold", theme.gold);
    r.style.setProperty("--cyan", theme.cyan);
    r.style.setProperty("--green", theme.green);
    r.style.setProperty("--red", theme.red);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme.bg);
    if (window.AndroidBridge && typeof window.AndroidBridge.setSystemBars === "function") {
      try {
        const isLight = theme.id === "parchment" || (theme.id === "madness" && theme.mode !== "dark");
        window.AndroidBridge.setSystemBars(theme.bg, isLight);
      } catch (_) {}
    }
  }

  // --- Soft Pearl Dot-Matrix Background Engine ---
  class DotMatrixBG {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.time = 0;
      this.theme = getTheme("arcane", "violet");
      this.intensity = 80;
      this.contrast = 80;
      this.ripples = [];
      this.w = 0;
      this.h = 0;
      this.step = 16;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.resize();
      window.addEventListener("resize", () => this.resize());
    }

    resize() {
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = Math.floor(this.w * this.dpr);
      this.canvas.height = Math.floor(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.step = this.w < 420 ? 16 : 18;
    }

    setConfig(theme, intensity, contrast) {
      this.theme = theme;
      this.intensity = intensity;
      this.contrast = contrast;
    }

    triggerRipple(x, y) {
      this.ripples.push({ x, y, r: 6, maxR: Math.max(this.w, this.h) * 0.36, life: 1.0 });
      if (this.ripples.length > 4) this.ripples.shift();
    }

    frame(dt) {
      this.time += dt;
      const ctx = this.ctx;
      const th = this.theme;
      ctx.fillStyle = th.bg;
      ctx.fillRect(0, 0, this.w, this.h);

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += dt * 220;
        rp.life -= dt * 1.7;
        if (rp.life <= 0 || rp.r > rp.maxR) this.ripples.splice(i, 1);
      }

      if (this.intensity <= 0) return;

      const step = this.step;
      const cx = this.w * 0.5;
      const cy = this.h * 0.42;
      const t = this.time;
      const inten = this.intensity / 100;
      const contr = this.contrast / 100;
      const pat = th.pattern;
      const dots = th.dots;
      const isParchment = th.id === "parchment";

      for (let y = step * 0.5; y < this.h; y += step) {
        const dy = y - cy;
        for (let x = step * 0.5; x < this.w; x += step) {
          const dx = x - cx;
          const dist = Math.hypot(dx, dy);
          let v = 0;

          if (pat === "interference") {
            v = 0.5 + 0.28 * Math.sin(dist * 0.032 - t * 1.15) + 0.22 * Math.cos((dx - dy) * 0.02 + t * 0.75);
          } else if (pat === "deconstruct") {
            const band = Math.sin(x * 0.026 + y * 0.014 - t * 1.3);
            const grid = Math.cos(Math.floor(x / 60) * 1.6 + Math.floor(y / 60) * 2.1 + t * 0.65);
            v = 0.46 + 0.32 * band + 0.2 * grid;
          } else if (pat === "ring") {
            v = 0.42 + 0.34 * Math.sin(dist * 0.024 - t * 0.8) + 0.14 * Math.cos(Math.atan2(dy, dx) * 5 + t * 0.3);
          } else if (pat === "dungeon") {
            const torch = Math.sin(dist * 0.028 - t * 1.3) * 0.28;
            const tiles = ((Math.abs(Math.floor(x / 46)) + Math.abs(Math.floor(y / 46))) % 2 === 0) ? 0.12 : -0.08;
            v = 0.46 + torch + tiles;
          } else {
            const ang = Math.atan2(dy, dx);
            v = 0.48 + 0.28 * Math.sin(ang * 6 + dist * 0.018 - t * 0.85) + 0.18 * Math.cos(dist * 0.022 - t * 0.7);
          }

          for (let i = 0; i < this.ripples.length; i++) {
            const rp = this.ripples[i];
            const rd = Math.abs(Math.hypot(x - rp.x, y - rp.y) - rp.r);
            if (rd < 26) v += (1 - rd / 26) * rp.life * 0.65;
          }

          v = 0.5 + (v - 0.5) * (0.55 + contr * 1.05);
          v = Math.max(0, Math.min(1, v * inten));
          if (v < 0.2) continue;

          const idx = Math.min(4, Math.floor(v * 4.99));
          const rad = isParchment ? (0.75 + v * 1.3) : (0.85 + v * 1.85);
          ctx.fillStyle = dots[idx];
          ctx.globalAlpha = isParchment ? (0.12 + v * 0.2) : (0.2 + v * 0.48);
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1.0;

      // Soft circular touch ripple
      for (const rp of this.ripples) {
        ctx.strokeStyle = th.accent;
        ctx.globalAlpha = Math.max(0, rp.life * 0.28);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1.0;
    }
  }

  // --- Clean Artifact-Free Low-Poly 3D Geometry Engine ---
  // Key anti-artifact guarantees:
  // 1) Every sub-part is oriented strictly outward & sorted cleanly with exact screen-space signed-area culling
  //    (zero back-face bleed-through on cones, hats, robes, or concave prisms!).
  // 2) lineJoin = "round" & lineCap = "round" eliminates miter spike artifacts on sharp blade/hat tips.
  // 3) Crossed swords & multi-part icons are cleanly separated along Z so Painter's sort never Z-fights.
  function normalizeV(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function faceNormalNewell(verts, f) {
    let nx = 0, ny = 0, nz = 0;
    const m = f.length;
    for (let k = 0; k < m; k++) {
      const a = verts[f[k]];
      const b = verts[f[(k + 1) % m]];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    return [nx, ny, nz];
  }

  function compileMesh(verts, faces, unitize = false) {
    const vList = unitize ? verts.map(normalizeV) : verts;
    const fList = faces.map((f) => {
      let cx = 0, cy = 0, cz = 0;
      for (const idx of f) { cx += vList[idx][0]; cy += vList[idx][1]; cz += vList[idx][2]; }
      cx /= f.length; cy /= f.length; cz /= f.length;
      const n = normalizeV(faceNormalNewell(vList, f));
      return { f, n, c: [cx, cy, cz] };
    });
    return { verts: vList, faces: fList };
  }

  function fixPartWinding(verts, faces) {
    let cx = 0, cy = 0, cz = 0;
    for (const v of verts) { cx += v[0]; cy += v[1]; cz += v[2]; }
    cx /= verts.length; cy /= verts.length; cz /= verts.length;
    return faces.map((f) => {
      const [nx, ny, nz] = faceNormalNewell(verts, f);
      let fcx = 0, fcy = 0, fcz = 0;
      for (const i of f) { fcx += verts[i][0]; fcy += verts[i][1]; fcz += verts[i][2]; }
      fcx = fcx / f.length - cx; fcy = fcy / f.length - cy; fcz = fcz / f.length - cz;
      return (nx * fcx + ny * fcy + nz * fcz < 0) ? [...f].reverse() : f;
    });
  }

  function addPart(av, af, pv, pf, preOriented = false) {
    const base = av.length;
    const fixed = preOriented ? pf : fixPartWinding(pv, pf);
    for (const v of pv) av.push(v);
    for (const f of fixed) af.push(f.map((i) => base + i));
  }

  function extrudePrism(pts2d, halfZ = 0.16, zOff = 0) {
    const pts = pts2d.map((p) => [p[0], p[1]]);
    const n = pts.length;
    let area2 = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      area2 += a[0] * b[1] - b[0] * a[1];
    }
    if (area2 < 0) pts.reverse();
    const v = [
      ...pts.map(([x, y]) => [x, y, zOff + halfZ]),
      ...pts.map(([x, y]) => [x, y, zOff - halfZ]),
    ];
    // Strictly outward-facing winding:
    // Front (+Z): CCW 0 -> 1 -> ... -> n-1 (Newell normal = +Z)
    // Back  (-Z): CW  n -> 2n-1 -> ... -> n+1 (Newell normal = -Z)
    // Side quad:  [i, n+i, n+j, j] (Newell normal = outward perpendicular!)
    const front = Array.from({ length: n }, (_, i) => i);
    const back = [n, ...Array.from({ length: n - 1 }, (_, i) => 2 * n - 1 - i)];
    const f = [front, back];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      f.push([i, n + i, n + j, j]);
    }
    return [v, f, true];
  }

  function taperedBox(cx, cy, cz, tw, td, bw, bd, h, tiltX = 0) {
    const hwt = tw * 0.5, hdt = td * 0.5, hwb = bw * 0.5, hdb = bd * 0.5;
    const yt = cy + h * 0.5, yb = cy - h * 0.5;
    const v = [
      [cx - hwb + tiltX, yb, cz - hdb], [cx + hwb + tiltX, yb, cz - hdb],
      [cx + hwb + tiltX, yb, cz + hdb], [cx - hwb + tiltX, yb, cz + hdb],
      [cx - hwt, yt, cz - hdt], [cx + hwt, yt, cz - hdt],
      [cx + hwt, yt, cz + hdt], [cx - hwt, yt, cz + hdt],
    ];
    const f = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]];
    return [v, f, false];
  }

  function frustumY(cx, cy, cz, rt, rb, h, segs = 6, tx = 0, tz = 0) {
    const yt = cy + h * 0.5, yb = cy - h * 0.5;
    const v = [];
    for (let i = 0; i < segs; i++) {
      const a = ((i * 360) / segs + 30) * Math.PI / 180;
      v.push([cx + rb * Math.cos(a), yb, cz + rb * Math.sin(a)]);
    }
    for (let i = 0; i < segs; i++) {
      const a = ((i * 360) / segs + 30) * Math.PI / 180;
      v.push([cx + tx + rt * Math.cos(a), yt, cz + tz + rt * Math.sin(a)]);
    }
    const f = [
      Array.from({ length: segs }, (_, i) => i),
      Array.from({ length: segs }, (_, i) => 2 * segs - 1 - i),
    ];
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      f.push([i, j, segs + j, segs + i]);
    }
    return [v, f, false];
  }

  // --- Polyhedral Dice Meshes ---
  const PHI = (1 + Math.sqrt(5)) / 2;
  const INV_PHI = 1 / PHI;

  function makeD10Mesh() {
    const verts = [[0, 1.15, 0], [0, -1.15, 0]];
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5;
      verts.push([Math.cos(ang), i % 2 === 0 ? 0.16 : -0.16, Math.sin(ang)]);
    }
    const faces = [];
    for (let i = 0; i < 10; i += 2) {
      faces.push([0, 2 + i, 2 + ((i + 1) % 10), 2 + ((i + 2) % 10)]);
      faces.push([1, 2 + ((i + 3) % 10), 2 + ((i + 2) % 10), 2 + ((i + 1) % 10)]);
    }
    return compileMesh(verts, fixPartWinding(verts, faces), true);
  }

  function makeDie(verts, faces) {
    return compileMesh(verts, fixPartWinding(verts, faces), true);
  }

  const DICE_MESHES = {
    // Upright regular tetrahedron: sharp apex pointing straight UP (+Y)
    4: makeDie(
      [
        [0, 1.0, 0],
        [0.9428, -0.3333, 0],
        [-0.4714, -0.3333, 0.8165],
        [-0.4714, -0.3333, -0.8165],
      ],
      [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]]
    ),
    6: makeDie(
      [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
      [[4, 5, 6, 7], [0, 3, 2, 1], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 4, 7, 3]]
    ),
    8: makeDie(
      [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
      [[2, 4, 0], [2, 0, 5], [2, 5, 1], [2, 1, 4], [3, 0, 4], [3, 5, 0], [3, 1, 5], [3, 4, 1]]
    ),
    10: makeD10Mesh(),
    12: makeDie(
      [
        [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
        [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
        [0, -INV_PHI, -PHI], [0, INV_PHI, -PHI], [0, -INV_PHI, PHI], [0, INV_PHI, PHI],
        [-INV_PHI, -PHI, 0], [INV_PHI, -PHI, 0], [INV_PHI, PHI, 0], [-INV_PHI, PHI, 0],
        [-PHI, 0, -INV_PHI], [-PHI, 0, INV_PHI], [PHI, 0, -INV_PHI], [PHI, 0, INV_PHI],
      ],
      [
        [4, 10, 11, 7, 17], [5, 19, 6, 11, 10], [6, 14, 15, 7, 11], [4, 12, 13, 5, 10],
        [0, 8, 9, 3, 16], [1, 18, 2, 9, 8], [2, 14, 15, 3, 9], [0, 12, 13, 1, 8],
        [1, 13, 5, 19, 18], [2, 18, 19, 6, 14], [0, 16, 17, 4, 12], [3, 15, 7, 17, 16],
      ]
    ),
    20: makeDie(
      [
        [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
        [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
        [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
      ],
      [
        [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
        [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
        [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
        [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
      ]
    ),
  };
  DICE_MESHES[100] = DICE_MESHES[10];

  // --- Clean Multi-Part PS1 Low-Poly 3D RPG Icons ---
  function buildIcons() {
    const out = {};
    const rot2 = (x, y, deg) => {
      const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
      return [x * c - y * s, x * s + y * c];
    };

    // 1. Clean Crossed Swords built from convex sub-parts (zero concave triangulation or Z-fighting!)
    {
      const av = [], af = [];
      const addSword = (deg, zo) => {
        const blade = [[0, 0.92], [0.14, 0.56], [0.11, -0.32], [-0.11, -0.32], [-0.14, 0.56]];
        const guard = [[-0.36, -0.30], [0.36, -0.30], [0.36, -0.44], [-0.36, -0.44]];
        const hilt = [[-0.08, -0.44], [0.08, -0.44], [0.10, -0.82], [-0.10, -0.82]];
        addPart(av, af, ...extrudePrism(blade.map(([x, y]) => rot2(x, y, deg)), 0.065, zo));
        addPart(av, af, ...extrudePrism(guard.map(([x, y]) => rot2(x, y, deg)), 0.085, zo));
        addPart(av, af, ...extrudePrism(hilt.map(([x, y]) => rot2(x, y, deg)), 0.065, zo));
      };
      addSword(-42, 0.16);
      addSword(42, -0.16);
      out.swords = compileMesh(av, af);
    }

    // 2. Clean PS1 Low-Poly Wizard (well-spaced convex frustums — zero overlapping faces!)
    {
      const av = [], af = [];
      // Pointy wizard hat cone (clean non-zero tip radius prevents miter spikes)
      addPart(av, af, ...frustumY(0, 0.76, 0, 0.06, 0.32, 0.48, 6, 0.14, -0.04));
      // Hat brim
      addPart(av, af, ...frustumY(0, 0.48, 0, 0.62, 0.66, 0.08, 6));
      // Head tucked under brim
      addPart(av, af, ...taperedBox(0, 0.31, 0.0, 0.26, 0.26, 0.22, 0.24, 0.22));
      // Bell-shaped wizard robe
      addPart(av, af, ...frustumY(0, -0.36, 0, 0.30, 0.58, 1.02, 6));
      // Two cleanly separated flared sleeves
      addPart(av, af, ...taperedBox(-0.48, -0.08, 0.0, 0.16, 0.18, 0.28, 0.26, 0.48, -0.12));
      addPart(av, af, ...taperedBox(0.48, -0.08, 0.0, 0.16, 0.18, 0.28, 0.26, 0.48, 0.12));
      out.character = compileMesh(av, af);
    }

    // 3. Clean 3D Potion Flask (3 convex stacked volumes: body + neck + cork!)
    {
      const av = [], af = [];
      addPart(av, af, ...frustumY(0, -0.30, 0, 0.58, 0.46, 0.56, 8));
      addPart(av, af, ...frustumY(0, 0.16, 0, 0.22, 0.58, 0.36, 8));
      addPart(av, af, ...frustumY(0, 0.52, 0, 0.24, 0.20, 0.36, 8));
      addPart(av, af, ...frustumY(0, 0.80, 0, 0.18, 0.21, 0.20, 8));
      out.potion = compileMesh(av, af);
    }

    // 4. Clean Octagonal Coin
    {
      const av = [], af = [];
      const pts = Array.from({ length: 8 }, (_, i) => [0.84 * Math.cos(i * Math.PI / 4), 0.84 * Math.sin(i * Math.PI / 4)]);
      addPart(av, af, ...extrudePrism(pts, 0.16));
      out.coin = compileMesh(av, af);
    }

    // 5. Clean Roasted Drumstick ("food")
    {
      const av = [], af = [];
      addPart(av, af, ...frustumY(0, 0.22, 0, 0.44, 0.22, 0.56, 6));
      addPart(av, af, ...frustumY(0, 0.62, 0, 0.16, 0.44, 0.24, 6));
      addPart(av, af, ...frustumY(0, -0.34, 0, 0.11, 0.09, 0.52, 6));
      addPart(av, af, ...taperedBox(-0.13, -0.66, 0, 0.16, 0.16, 0.18, 0.18, 0.18));
      addPart(av, af, ...taperedBox(0.13, -0.66, 0, 0.16, 0.16, 0.18, 0.18, 0.18));
      const tr = -34 * Math.PI / 180, ct = Math.cos(tr), st = Math.sin(tr);
      out.food = compileMesh(av.map(([x, y, z]) => [x * ct - y * st, x * st + y * ct, z]), af);
    }

    // 5b. Clean 3D Backpack (for custom bag items tab)
    {
      const av = [], af = [];
      addPart(av, af, ...taperedBox(0, -0.14, -0.02, 0.76, 0.46, 0.90, 0.54, 1.06));
      addPart(av, af, ...taperedBox(0, 0.54, -0.02, 0.74, 0.30, 0.78, 0.34, 0.28));
      addPart(av, af, ...taperedBox(0, -0.32, 0.33, 0.52, 0.18, 0.58, 0.20, 0.42));
      out.backpack = compileMesh(av, af);
    }

    // 6. Arcane Crystal
    {
      const av = [], af = [];
      const cv = [[0, 0.96, 0], [0, -0.96, 0]];
      for (let i = 0; i < 6; i++) {
        const a = (i * 60 + 30) * Math.PI / 180;
        cv.push([0.52 * Math.cos(a), 0.12, 0.52 * Math.sin(a)]);
      }
      const cf = [];
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        cf.push([0, 2 + i, 2 + j], [1, 2 + j, 2 + i]);
      }
      addPart(av, af, cv, cf);
      out.crystal = compileMesh(av, af);
    }

    // 7. Y2K Spark
    {
      const av = [], af = [];
      const sv = [[0, 0, 0.34], [0, 0, -0.34]];
      const ring = [[0, 0.96], [0.22, 0.22], [0.96, 0], [0.22, -0.22], [0, -0.96], [-0.22, -0.22], [-0.96, 0], [-0.22, 0.22]];
      for (const [sx, sy] of ring) sv.push([sx, sy, 0]);
      const sf = [];
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        sf.push([0, 2 + i, 2 + j], [1, 2 + j, 2 + i]);
      }
      addPart(av, af, sv, sf);
      out.y2k_spark = compileMesh(av, af);
    }

    // 8. Parchment Sheet
    {
      const av = [], af = [];
      addPart(av, af, ...extrudePrism([[-0.58, 0.84], [0.24, 0.84], [0.58, 0.5], [0.58, -0.84], [-0.58, -0.84]], 0.06));
      addPart(av, af, ...extrudePrism([[0.24, 0.84], [0.58, 0.5], [0.24, 0.5]], 0.04, 0.10));
      addPart(av, af, ...taperedBox(-0.04, 0.16, 0.11, 0.68, 0.04, 0.68, 0.04, 0.09));
      addPart(av, af, ...taperedBox(-0.10, -0.18, 0.11, 0.56, 0.04, 0.56, 0.04, 0.09));
      out.page = compileMesh(av, af);
    }

    // 9. Blooming Flower
    {
      const av = [], af = [];
      for (let i = 0; i < 5; i++) {
        const ang = (i * 72 + 90) * Math.PI / 180;
        const ca = Math.cos(ang), sa = Math.sin(ang), pa = -sa, qa = ca;
        addPart(av, af, ...extrudePrism([
          [0.20 * ca, 0.20 * sa], [0.56 * ca + 0.24 * pa, 0.56 * sa + 0.24 * qa],
          [0.94 * ca, 0.94 * sa], [0.56 * ca - 0.24 * pa, 0.56 * sa - 0.24 * qa],
        ], 0.07, -0.02));
      }
      const core = Array.from({ length: 6 }, (_, i) => [0.26 * Math.cos(i * Math.PI / 3), 0.26 * Math.sin(i * Math.PI / 3)]);
      addPart(av, af, ...extrudePrism(core, 0.12, 0.09));
      out.flower = compileMesh(av, af);
    }

    // --- 14 Unique Ultra-Low-Poly 3D Class Models (all 13 official classes + HB) ---
    // 1) Волшебник (classic baggy PS1 wizard)
    out.cls_wizard = out.character;

    // 2) Воин (knight greathelm + crest plume + pauldrons)
    {
      const av = [], af = [];
      addPart(av, af, ...frustumY(0, 0.10, 0, 0.42, 0.48, 0.72, 6));        // helm bucket
      addPart(av, af, ...frustumY(0, 0.58, 0, 0.16, 0.42, 0.26, 6));        // helm dome
      addPart(av, af, ...taperedBox(0, 0.80, -0.04, 0.12, 0.54, 0.14, 0.42, 0.24)); // crest
      addPart(av, af, ...taperedBox(0, 0.08, 0.42, 0.48, 0.10, 0.44, 0.10, 0.14));  // visor bar
      addPart(av, af, ...taperedBox(-0.56, -0.44, 0, 0.28, 0.34, 0.36, 0.38, 0.32, -0.06));
      addPart(av, af, ...taperedBox(0.56, -0.44, 0, 0.28, 0.34, 0.36, 0.38, 0.32, 0.06));
      addPart(av, af, ...taperedBox(0, -0.52, 0, 0.68, 0.38, 0.58, 0.34, 0.46));    // cuirass
      out.cls_fighter = compileMesh(av, af);
    }

    // 3) Варвар (double-headed battle greataxe)
    {
      const av = [], af = [];
      addPart(av, af, ...frustumY(0, -0.06, 0, 0.09, 0.10, 1.72, 6)); // haft
      addPart(av, af, ...taperedBox(0, 0.44, 0, 0.28, 0.22, 0.28, 0.22, 0.32)); // head collar
      addPart(av, af, ...extrudePrism([[0.12, 0.24], [0.78, 0.08], [0.88, 0.44], [0.78, 0.80], [0.12, 0.62]], 0.07));
      addPart(av, af, ...extrudePrism([[-0.12, 0.24], [-0.78, 0.08], [-0.88, 0.44], [-0.78, 0.80], [-0.12, 0.62]], 0.07));
      addPart(av, af, ...frustumY(0, 0.84, 0, 0.03, 0.12, 0.22, 4)); // top spike
      out.cls_barbarian = compileMesh(av, af);
    }

    // 4) Бард (classic neutral low-poly lyre / harp with 3 crisp strings)
    {
      const av = [], af = [];
      addPart(av, af, ...taperedBox(0, -0.66, 0, 0.72, 0.24, 0.54, 0.22, 0.28)); // soundbox base
      addPart(av, af, ...taperedBox(-0.44, 0.04, 0, 0.14, 0.16, 0.16, 0.18, 1.18, 0.12)); // left arm
      addPart(av, af, ...taperedBox(0.44, 0.04, 0, 0.14, 0.16, 0.16, 0.18, 1.18, -0.12)); // right arm
      addPart(av, af, ...taperedBox(0, 0.66, 0, 1.06, 0.16, 0.96, 0.16, 0.16));  // crossbar yoke
      addPart(av, af, ...taperedBox(-0.20, 0.02, 0, 0.05, 0.05, 0.05, 0.05, 1.10)); // string 1
      addPart(av, af, ...taperedBox(0.0, 0.02, 0, 0.05, 0.05, 0.05, 0.05, 1.10));   // string 2
      addPart(av, af, ...taperedBox(0.20, 0.02, 0, 0.05, 0.05, 0.05, 0.05, 1.10));  // string 3
      out.cls_bard = compileMesh(av, af);
    }

    // 5) Жрец (neutral radiant sun emblem — NO cross! Central octagonal solar disc + 8 short rays)
    {
      const av = [], af = [];
      const disc = Array.from({ length: 8 }, (_, i) => [0.46 * Math.cos(i * Math.PI / 4), 0.46 * Math.sin(i * Math.PI / 4)]);
      addPart(av, af, ...extrudePrism(disc, 0.16, 0));
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const ca = Math.cos(a), sa = Math.sin(a), pa = -sa, qa = ca;
        const tipR = i % 2 === 0 ? 0.94 : 0.78;
        addPart(av, af, ...extrudePrism([
          [0.44 * ca - 0.12 * pa, 0.44 * sa - 0.12 * qa],
          [tipR * ca, tipR * sa],
          [0.44 * ca + 0.12 * pa, 0.44 * sa + 0.12 * qa],
        ], 0.10, 0));
      }
      // Raised central solar jewel
      const core = Array.from({ length: 6 }, (_, i) => [0.22 * Math.cos(i * Math.PI / 3), 0.22 * Math.sin(i * Math.PI / 3)]);
      addPart(av, af, ...extrudePrism(core, 0.24, 0));
      out.cls_cleric = compileMesh(av, af);
    }

    // 6) Друид (clean neutral 3D oak leaf & stem)
    {
      const av = [], af = [];
      const leaf = [
        [0, 0.94], [0.28, 0.62], [0.64, 0.36], [0.58, -0.14],
        [0.24, -0.46], [-0.24, -0.46], [-0.58, -0.14], [-0.64, 0.36], [-0.28, 0.62],
      ];
      addPart(av, af, ...extrudePrism(leaf, 0.11, 0));
      addPart(av, af, ...taperedBox(0, 0.12, 0.14, 0.08, 0.06, 0.10, 0.06, 1.22)); // center midrib vein
      addPart(av, af, ...taperedBox(0, -0.68, 0, 0.10, 0.10, 0.14, 0.12, 0.46, 0.06)); // stem
      const tr = -16 * Math.PI / 180, ct = Math.cos(tr), st = Math.sin(tr);
      out.cls_druid = compileMesh(av.map(([x, y, z]) => [x * ct - y * st, x * st + y * ct, z]), af);
    }

    // 7) Монах (clean neutral clenched martial fist)
    {
      const av = [], af = [];
      addPart(av, af, ...taperedBox(0, -0.62, 0, 0.56, 0.42, 0.48, 0.38, 0.46)); // wrist / wrap
      addPart(av, af, ...taperedBox(0, -0.08, 0, 0.84, 0.52, 0.72, 0.46, 0.66)); // palm block
      // 4 distinct low-poly knuckles across top
      addPart(av, af, ...taperedBox(-0.32, 0.42, 0.02, 0.18, 0.44, 0.20, 0.48, 0.36));
      addPart(av, af, ...taperedBox(-0.11, 0.48, 0.02, 0.18, 0.46, 0.20, 0.50, 0.42));
      addPart(av, af, ...taperedBox(0.11, 0.46, 0.02, 0.18, 0.46, 0.20, 0.50, 0.40));
      addPart(av, af, ...taperedBox(0.32, 0.38, 0.02, 0.18, 0.42, 0.20, 0.46, 0.34));
      // Thumb wrapped across front
      addPart(av, af, ...taperedBox(-0.18, 0.08, 0.34, 0.58, 0.18, 0.52, 0.18, 0.24));
      out.cls_monk = compileMesh(av, af);
    }

    // 8) Паладин (heraldic kite shield with central faceted gem + greatsword behind — NO cross!)
    {
      const av = [], af = [];
      // Upright greatsword behind shield (pommel/guard peeking above, blade tip below)
      addPart(av, af, ...taperedBox(0, 0.78, -0.22, 0.12, 0.10, 0.12, 0.10, 0.36));
      addPart(av, af, ...taperedBox(0, 0.58, -0.22, 0.54, 0.12, 0.54, 0.12, 0.12));
      addPart(av, af, ...extrudePrism([[0, -0.96], [0.14, -0.62], [-0.14, -0.62]], 0.06, -0.22));
      // Clean heater shield in front
      const sh = [[0, 0.48], [0.68, 0.32], [0.58, -0.28], [0, -0.74], [-0.58, -0.28], [-0.68, 0.32]];
      addPart(av, af, ...extrudePrism(sh, 0.14, 0.04));
      // Neutral faceted diamond gem boss in shield center (no cross!)
      const gem = [[0, 0.24], [0.24, -0.06], [0, -0.36], [-0.24, -0.06]];
      addPart(av, af, ...extrudePrism(gem, 0.09, 0.21));
      out.cls_paladin = compileMesh(av, af);
    }

    // 9) Следопыт (rock-solid clean low-poly bow arc + bowstring + arrow, zero skewed boxes!)
    {
      const av = [], af = [];
      // Clean bow arch built from 4 sturdy convex prism segments (zero tiltX distortion)
      const bowSegs = [
        [[-0.36, 0.82], [-0.24, 0.86], [0.18, 0.48], [0.06, 0.40]],
        [[0.06, 0.40], [0.18, 0.48], [0.28, 0.0], [0.14, 0.0]],
        [[0.14, 0.0], [0.28, 0.0], [0.18, -0.48], [0.06, -0.40]],
        [[0.06, -0.40], [0.18, -0.48], [-0.24, -0.86], [-0.36, -0.82]],
      ];
      for (const seg of bowSegs) addPart(av, af, ...extrudePrism(seg, 0.09, 0));
      // Vertical bowstring connecting tips
      addPart(av, af, ...taperedBox(-0.30, 0.0, 0, 0.06, 0.06, 0.06, 0.06, 1.62));
      // Sturdy horizontal nocked arrow (offset slightly forward along +Z so it never Z-fights bow)
      addPart(av, af, ...taperedBox(0.08, 0.0, 0.16, 1.24, 0.08, 1.24, 0.08, 0.08));
      addPart(av, af, ...extrudePrism([[0.64, 0.18], [0.96, 0.0], [0.64, -0.18]], 0.07, 0.16));
      addPart(av, af, ...extrudePrism([[-0.68, 0.14], [-0.42, 0.04], [-0.42, -0.04], [-0.68, -0.14]], 0.05, 0.16));
      out.cls_ranger = compileMesh(av, af);
    }

    // 10) Плут (clean iconic twin crossed daggers — crisp, neutral, unmistakable)
    {
      const av = [], af = [];
      const addDagger = (deg, zo) => {
        const blade = [[0, 0.84], [0.16, 0.34], [0.10, -0.22], [-0.10, -0.22], [-0.16, 0.34]];
        const guard = [[-0.32, -0.20], [0.32, -0.20], [0.24, -0.34], [-0.24, -0.34]];
        const hilt = [[-0.08, -0.34], [0.08, -0.34], [0.11, -0.74], [-0.11, -0.74]];
        addPart(av, af, ...extrudePrism(blade.map(([x, y]) => rot2(x, y, deg)), 0.06, zo));
        addPart(av, af, ...extrudePrism(guard.map(([x, y]) => rot2(x, y, deg)), 0.08, zo));
        addPart(av, af, ...extrudePrism(hilt.map(([x, y]) => rot2(x, y, deg)), 0.06, zo));
      };
      addDagger(-32, 0.15);
      addDagger(32, -0.15);
      out.cls_rogue = compileMesh(av, af);
    }

    // 11) Чародей (wild-magic octahedron + tilted arcane orbit blocks)
    {
      const av = [], af = [];
      const ov = [[0, 0.72, 0], [0, -0.72, 0], [0.46, 0, 0], [0, 0, 0.46], [-0.46, 0, 0], [0, 0, -0.46]];
      const of = [[0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 2], [1, 3, 2], [1, 4, 3], [1, 5, 4], [1, 2, 5]];
      addPart(av, af, ov, of);
      for (let i = 0; i < 4; i++) {
        const a = (i * 90 + 45) * Math.PI / 180;
        addPart(av, af, ...taperedBox(0.76 * Math.cos(a), 0.18 * Math.sin(a * 2), 0.76 * Math.sin(a), 0.18, 0.18, 0.18, 0.18, 0.18));
      }
      out.cls_sorcerer = compileMesh(av, af);
    }

    // 12) Колдун (mystic all-seeing patron eye inside faceted diamond frame)
    {
      const av = [], af = [];
      // Top & bottom eye arches (almond silhouette)
      addPart(av, af, ...extrudePrism([[-0.88, 0.02], [-0.36, 0.44], [0.36, 0.44], [0.88, 0.02], [0.32, 0.24], [-0.32, 0.24]], 0.12, 0));
      addPart(av, af, ...extrudePrism([[-0.88, -0.02], [-0.32, -0.24], [0.32, -0.24], [0.88, -0.02], [0.36, -0.44], [-0.36, -0.44]], 0.12, 0));
      // Raised faceted pupil crystal in center
      const pv = [[0, 0.30, 0], [0, -0.30, 0], [0.22, 0, 0], [0, 0, 0.30], [-0.22, 0, 0], [0, 0, -0.30]];
      const pf = [[0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 2], [1, 3, 2], [1, 4, 3], [1, 5, 4], [1, 2, 5]];
      addPart(av, af, pv, pf);
      out.cls_warlock = compileMesh(av, af);
    }

    // 13) Изобретатель (8-tooth low-poly cogwheel + arcane core)
    {
      const av = [], af = [];
      addPart(av, af, ...frustumY(0, 0, 0, 0.52, 0.52, 0.26, 8)); // hub (rotated to face front)
      // Rotate hub & teeth so gear stands upright facing +Z!
      const rawV = [], rawF = [];
      const cylPts = Array.from({ length: 8 }, (_, i) => [0.56 * Math.cos(i * Math.PI / 4), 0.56 * Math.sin(i * Math.PI / 4)]);
      addPart(rawV, rawF, ...extrudePrism(cylPts, 0.16, 0));
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const ca = Math.cos(a), sa = Math.sin(a), pa = -sa, qa = ca;
        addPart(rawV, rawF, ...extrudePrism([
          [0.52 * ca - 0.14 * pa, 0.52 * sa - 0.14 * qa],
          [0.88 * ca - 0.11 * pa, 0.88 * sa - 0.11 * qa],
          [0.88 * ca + 0.11 * pa, 0.88 * sa + 0.11 * qa],
          [0.52 * ca + 0.14 * pa, 0.52 * sa + 0.14 * qa],
        ], 0.15, 0));
      }
      // Raised central bolt
      const boltPts = Array.from({ length: 6 }, (_, i) => [0.24 * Math.cos(i * Math.PI / 3), 0.24 * Math.sin(i * Math.PI / 3)]);
      addPart(rawV, rawF, ...extrudePrism(boltPts, 0.24, 0));
      out.cls_artificer = compileMesh(rawV, rawF);
    }

    // 14) Homebrew / Custom Class (faceted star crown + floating prism)
    {
      const av = [], af = [];
      addPart(av, af, ...frustumY(0, -0.44, 0, 0.56, 0.44, 0.30, 6));
      for (let i = 0; i < 3; i++) {
        const a = (i * 120 + 90) * Math.PI / 180;
        addPart(av, af, ...frustumY(0.42 * Math.cos(a), -0.10, 0.42 * Math.sin(a), 0.04, 0.16, 0.38, 4));
      }
      const hv = [[0, 0.86, 0], [0, 0.14, 0], [0.30, 0.50, 0], [0, 0.50, 0.30], [-0.30, 0.50, 0], [0, 0.50, -0.30]];
      const hf = [[0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 2], [1, 3, 2], [1, 4, 3], [1, 5, 4], [1, 2, 5]];
      addPart(av, af, hv, hf);
      out.cls_hb = compileMesh(av, af);
    }

    out.d20 = DICE_MESHES[20];
    out.mc_grass = DICE_MESHES[6];
    return out;
  }

  const CLASS_ICON_MAP = {
    "Воин": "cls_fighter",
    "Варвар": "cls_barbarian",
    "Бард": "cls_bard",
    "Жрец": "cls_cleric",
    "Друид": "cls_druid",
    "Монах": "cls_monk",
    "Паладин": "cls_paladin",
    "Следопыт": "cls_ranger",
    "Плут": "cls_rogue",
    "Чародей": "cls_sorcerer",
    "Колдун": "cls_warlock",
    "Волшебник": "cls_wizard",
    "Изобретатель": "cls_artificer",
  };

  function getClassIconKey(className) {
    return CLASS_ICON_MAP[className] || "cls_hb";
  }

  const ICON_MESHES = buildIcons();

  function tracePoly(ctx, pts) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
  }

  function insetPoly(pts, fcx, fcy, factor) {
    return pts.map(([x, y]) => [fcx + (x - fcx) * factor, fcy + (y - fcy) * factor]);
  }

  function hatchFace(ctx, pts, step, strokeCol, lineWidth, cross = false) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const x = pts[i][0], y = pts[i][1];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const span = (maxX - minX) + (maxY - minY);
    if (span < 3) return;
    ctx.save();
    tracePoly(ctx, pts);
    ctx.clip();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    for (let d = -span; d <= span; d += step) {
      ctx.moveTo(minX + d, minY);
      ctx.lineTo(minX + d + (maxY - minY), maxY);
    }
    if (cross) {
      for (let d = -span; d <= span; d += step) {
        ctx.moveTo(maxX - d, minY);
        ctx.lineTo(maxX - d - (maxY - minY), maxY);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawSkinnedDieFace(ctx, pts, face, radius, theme) {
    let fcx = 0, fcy = 0;
    for (let i = 0; i < pts.length; i++) { fcx += pts[i][0]; fcy += pts[i][1]; }
    fcx /= pts.length;
    fcy /= pts.length;
    const minArea = Math.max(36, radius * radius * 0.14);
    const detail = radius >= 18 && face.area >= minArea;
    const lw = Math.max(1.0, radius * 0.036);
    const [cLight, cMid, cDark] = theme.die;

    // 0. MINECRAFT 1.16+ (Jappa): Soft Pixel Grass Block / Muted Stone & Diamond Ore
    if (theme.id === "minecraft") {
      const lerpPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const isGrass = face.light > 0.62;
      const isOre = !isGrass && face.idx % 2 === 1;
      tracePoly(ctx, pts);
      ctx.fillStyle = isGrass ? "#5c9134" : isOre ? (face.light > 0.34 ? "#686c6e" : "#4b4f51") : (face.light > 0.34 ? "#7a5b3e" : "#543e29");
      ctx.fill();

      if (detail) {
        ctx.save();
        tracePoly(ctx, pts);
        ctx.clip();
        const px = Math.max(2.4, radius * 0.11);
        const pA = lerpPt([fcx, fcy], pts[0], 0.45);
        const pB = lerpPt([fcx, fcy], pts[1], 0.48);
        const pC = lerpPt([fcx, fcy], pts[Math.min(2, pts.length - 1)], 0.45);

        if (isGrass) {
          ctx.fillStyle = "#72ab44";
          ctx.fillRect(pA[0] - px * 0.5, pA[1] - px * 0.5, px, px);
          ctx.fillRect(fcx - px * 0.4, fcy - px * 0.4, px * 0.9, px * 0.9);
          ctx.fillStyle = "#487528";
          ctx.fillRect(pB[0] - px * 0.5, pB[1] - px * 0.5, px, px);
          ctx.fillRect(pC[0] - px * 0.4, pC[1] - px * 0.4, px * 0.85, px * 0.85);
        } else if (isOre) {
          ctx.fillStyle = "#565a5c";
          ctx.fillRect(pB[0] - px * 0.5, pB[1] - px * 0.5, px, px);
          ctx.fillStyle = "#66d9d9";
          ctx.fillRect(fcx - px * 0.5, fcy - px * 0.5, px, px);
          ctx.fillRect(pA[0] - px * 0.35, pA[1] - px * 0.35, px * 0.72, px * 0.72);
          ctx.fillStyle = "#3ba8ad";
          ctx.fillRect(pC[0] - px * 0.4, pC[1] - px * 0.4, px * 0.78, px * 0.78);
        } else {
          const gA = lerpPt(pts[0], [fcx, fcy], 0.3);
          const gB = lerpPt(pts[1], [fcx, fcy], 0.3);
          tracePoly(ctx, [pts[0], pts[1], gB, gA]);
          ctx.fillStyle = "#5c9134";
          ctx.fill();
          ctx.fillStyle = "#5a422c";
          ctx.fillRect(fcx - px * 0.5, fcy - px * 0.4, px, px);
          ctx.fillStyle = "#8f6d4c";
          ctx.fillRect(pC[0] - px * 0.4, pC[1] - px * 0.4, px * 0.8, px * 0.8);
        }
        ctx.restore();
      }

      tracePoly(ctx, pts);
      ctx.strokeStyle = "#1d201d";
      ctx.lineWidth = lw * 1.15;
      ctx.stroke();
      return;
    }

    // 1. PARCHMENT: Strict 2-color woodcut engraving with cross-hatching
    if (theme.id === "parchment") {
      tracePoly(ctx, pts);
      ctx.fillStyle = "#f3e6c8";
      ctx.fill();
      if (face.area >= 24) {
        if (face.light <= 0.34) {
          hatchFace(ctx, pts, Math.max(3.4, radius * 0.12), "#23170d", Math.max(0.7, radius * 0.02), true);
        } else if (face.light <= 0.64) {
          hatchFace(ctx, pts, Math.max(4.0, radius * 0.14), "#23170d", Math.max(0.65, radius * 0.018), false);
        } else if (detail) {
          ctx.save();
          tracePoly(ctx, pts);
          ctx.clip();
          tracePoly(ctx, insetPoly(pts, fcx, fcy, 0.76));
          ctx.strokeStyle = "#23170d";
          ctx.lineWidth = Math.max(0.6, radius * 0.016);
          ctx.stroke();
          ctx.restore();
        }
      }
      tracePoly(ctx, pts);
      ctx.strokeStyle = "#23170d";
      ctx.lineWidth = lw * 1.08;
      ctx.stroke();
      return;
    }

    // 2. D&D: Volcanic Dragon-Obsidian Artifact — charred basalt with glowing lava fissures, dragon eye/runes & gilded corner clasps
    if (theme.id === "dnd") {
      // Deep charred obsidian base with hot crimson-amber reflection on lit facets
      tracePoly(ctx, pts);
      ctx.fillStyle = face.light > 0.74 ? "#3d1218" : face.light > 0.44 ? "#260b10" : face.light > 0.2 ? "#16070a" : "#0b0305";
      ctx.fill();

      const lerpPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

      if (detail) {
        ctx.save();
        tracePoly(ctx, pts);
        ctx.clip();

        // Glowing magma fissure veins snaking from edge midpoints into the molten core
        const m0 = lerpPt(pts[0], pts[1], 0.5);
        const m1 = lerpPt(pts[1], pts[2 % pts.length], 0.5);
        const m2 = lerpPt(pts[pts.length - 1], pts[0], 0.5);
        const k1 = lerpPt(m0, [fcx, fcy], 0.52);
        const k2 = lerpPt(m1, [fcx, fcy], 0.54);
        const k3 = lerpPt(m2, [fcx, fcy], 0.5);
        const drawCrack = (col, width) => {
          ctx.beginPath();
          ctx.moveTo(m0[0], m0[1]);
          ctx.lineTo(k1[0] + (pts[1][0] - pts[0][0]) * 0.08, k1[1] + (pts[1][1] - pts[0][1]) * 0.08);
          ctx.lineTo(fcx, fcy);
          ctx.lineTo(k2[0] - (pts[1][0] - pts[0][0]) * 0.06, k2[1] - (pts[1][1] - pts[0][1]) * 0.06);
          ctx.lineTo(m1[0], m1[1]);
          if (face.idx % 2 === 0) {
            ctx.moveTo(fcx, fcy);
            ctx.lineTo(k3[0], k3[1]);
            ctx.lineTo(m2[0], m2[1]);
          }
          ctx.strokeStyle = col;
          ctx.lineWidth = width;
          ctx.stroke();
        };
        // Layered molten glow: deep crimson -> hot orange -> bright yellow-gold core
        drawCrack("#dc2626", Math.max(2.2, radius * 0.075));
        drawCrack("#f97316", Math.max(1.2, radius * 0.042));
        drawCrack("#fde047", Math.max(0.6, radius * 0.018));

        // Center emblem alternating per face: Dragon Eye (even) vs Forged Rune Diamond (odd)
        if (face.idx % 2 === 0) {
          // Sharp dragon eye slit aligned to face geometry
          const eL = lerpPt([fcx, fcy], pts[0], 0.34);
          const eR = lerpPt([fcx, fcy], pts[Math.floor(pts.length / 2)], 0.34);
          const eU = lerpPt([fcx, fcy], m0, 0.24);
          const eD = lerpPt([fcx, fcy], m1, 0.24);
          tracePoly(ctx, [eL, eU, eR, eD]);
          ctx.fillStyle = "#f97316";
          ctx.fill();
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = Math.max(0.7, radius * 0.02);
          ctx.stroke();
          // Vertical obsidian pupil slit
          const sU = lerpPt([fcx, fcy], eU, 0.78);
          const sD = lerpPt([fcx, fcy], eD, 0.78);
          ctx.beginPath();
          ctx.moveTo(sU[0], sU[1]);
          ctx.lineTo(sD[0], sD[1]);
          ctx.strokeStyle = "#0b0305";
          ctx.lineWidth = Math.max(1.1, radius * 0.036);
          ctx.stroke();
        } else {
          // Chiseled golden dragon-scale rune sigil
          const core = insetPoly(pts, fcx, fcy, 0.36);
          tracePoly(ctx, core);
          ctx.fillStyle = "#450a0a";
          ctx.fill();
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = Math.max(0.9, radius * 0.026);
          ctx.stroke();
          const dot = insetPoly(pts, fcx, fcy, 0.14);
          tracePoly(ctx, dot);
          ctx.fillStyle = "#fde047";
          ctx.fill();
        }

        // Forged golden corner clasps gripping every vertex
        ctx.fillStyle = face.light > 0.35 ? "#fbbf24" : "#b45309";
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const prev = pts[(i - 1 + pts.length) % pts.length];
          const next = pts[(i + 1) % pts.length];
          const cA = lerpPt(p, prev, 0.24);
          const cB = lerpPt(p, next, 0.24);
          const cIn = lerpPt(p, [fcx, fcy], 0.26);
          tracePoly(ctx, [p, cA, cIn, cB]);
          ctx.fill();
        }
        ctx.restore();
      } else if (face.area >= 14) {
        // Mini-die silhouette: hot molten ember dot in center
        ctx.save();
        tracePoly(ctx, pts);
        ctx.clip();
        tracePoly(ctx, insetPoly(pts, fcx, fcy, 0.28));
        ctx.fillStyle = face.light > 0.45 ? "#f97316" : "#dc2626";
        ctx.fill();
        ctx.restore();
      }

      // Outer edge: forged gold on lit faces, glowing crimson ember on dark faces
      tracePoly(ctx, pts);
      ctx.strokeStyle = face.light > 0.42 ? "#fbbf24" : "#dc2626";
      ctx.lineWidth = lw * 1.15;
      ctx.stroke();
      return;
    }

    // 3. BLOSSOM (Сад): Living Overgrown Reliquary — mossy dark stone wrapped in thorny vines, blooming low-poly roses & golden fireflies
    if (theme.id === "blossom") {
      // Deep mossy forest stone / dark jade base
      tracePoly(ctx, pts);
      ctx.fillStyle = face.light > 0.72 ? "#2d4220" : face.light > 0.42 ? "#1b2914" : "#0e170a";
      ctx.fill();

      const lerpPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

      if (detail) {
        ctx.save();
        tracePoly(ctx, pts);
        ctx.clip();

        // Lush bright-lime moss cap hugging the upper-lit edge of the stone
        if (face.light > 0.42) {
          const mA = lerpPt(pts[0], [fcx, fcy], 0.38);
          const mB = lerpPt(pts[1], [fcx, fcy], 0.34);
          tracePoly(ctx, [pts[0], pts[1], mB, mA]);
          ctx.fillStyle = face.light > 0.65 ? "#65a30d" : "#3f6212";
          ctx.fill();
        }

        // Jagged thorny vine wrapping continuously across edge midpoints of the 3D polyhedron
        const e0 = lerpPt(pts[0], pts[1], 0.5);
        const e1 = lerpPt(pts[1], pts[2 % pts.length], 0.5);
        const e2 = lerpPt(pts[pts.length - 1], pts[0], 0.5);
        const bend = lerpPt([fcx, fcy], pts[0], 0.14);
        ctx.beginPath();
        ctx.moveTo(e0[0], e0[1]);
        ctx.lineTo(bend[0], bend[1]);
        ctx.lineTo(e1[0], e1[1]);
        if (pts.length >= 4 || face.idx % 2 === 1) {
          ctx.moveTo(bend[0], bend[1]);
          ctx.lineTo(e2[0], e2[1]);
        }
        ctx.strokeStyle = "#131910";
        ctx.lineWidth = Math.max(2.2, radius * 0.068);
        ctx.stroke();
        ctx.strokeStyle = face.light > 0.45 ? "#a3e635" : "#65a30d";
        ctx.lineWidth = Math.max(1.1, radius * 0.036);
        ctx.stroke();

        // Sharp faceted green leaf sprouting off the vine
        const lTip = lerpPt([fcx, fcy], pts[Math.min(2, pts.length - 1)], 0.58);
        const lSide1 = lerpPt(bend, pts[1], 0.28);
        const lSide2 = lerpPt(bend, e2, 0.28);
        tracePoly(ctx, [bend, lSide1, lTip, lSide2]);
        ctx.fillStyle = face.light > 0.45 ? "#84cc16" : "#4d7c0f";
        ctx.fill();
        ctx.strokeStyle = "#131910";
        ctx.lineWidth = Math.max(0.65, radius * 0.018);
        ctx.stroke();

        if (face.idx % 2 === 0) {
          // Layered low-poly crimson rose blooming right on the 3D facet!
          const outerRose = insetPoly(pts, fcx, fcy, 0.44);
          tracePoly(ctx, outerRose);
          ctx.fillStyle = "#9f1239";
          ctx.fill();
          ctx.strokeStyle = "#131910";
          ctx.lineWidth = Math.max(0.8, radius * 0.022);
          ctx.stroke();

          // Offset inner bright rose petals
          const midRose = outerRose.map((p, i) => lerpPt(p, outerRose[(i + 1) % outerRose.length], 0.5))
            .map((p) => lerpPt([fcx, fcy], p, 0.78));
          tracePoly(ctx, midRose);
          ctx.fillStyle = "#f43f5e";
          ctx.fill();
          ctx.strokeStyle = "#fda4af";
          ctx.lineWidth = Math.max(0.55, radius * 0.015);
          ctx.stroke();

          const coreRose = insetPoly(pts, fcx, fcy, 0.14);
          tracePoly(ctx, coreRose);
          ctx.fillStyle = "#ffe4e6";
          ctx.fill();
        } else {
          // Enchanted golden garden spores / fireflies & inner carved frame
          tracePoly(ctx, insetPoly(pts, fcx, fcy, 0.68));
          ctx.strokeStyle = "rgba(234, 179, 8, 0.5)";
          ctx.lineWidth = Math.max(0.65, radius * 0.018);
          ctx.stroke();
          const sp = Math.max(1.5, radius * 0.048);
          const s1 = lerpPt([fcx, fcy], pts[0], 0.34);
          const s2 = lerpPt([fcx, fcy], pts[1], 0.38);
          ctx.fillStyle = "#fde047";
          ctx.fillRect(fcx - sp * 0.5, fcy - sp * 0.5, sp, sp);
          ctx.fillStyle = "#bef264";
          ctx.fillRect(s1[0] - sp * 0.35, s1[1] - sp * 0.35, sp * 0.7, sp * 0.7);
          ctx.fillRect(s2[0] - sp * 0.35, s2[1] - sp * 0.35, sp * 0.7, sp * 0.7);
        }
        ctx.restore();
      } else if (face.area >= 14 && face.idx % 2 === 0) {
        // Mini-die silhouette: crisp crimson rose bud on dark mossy stone
        ctx.save();
        tracePoly(ctx, pts);
        ctx.clip();
        tracePoly(ctx, insetPoly(pts, fcx, fcy, 0.34));
        ctx.fillStyle = "#f43f5e";
        ctx.fill();
        ctx.restore();
      }

      // Outer edge: dark bark outline with bright vine-lime inner rim
      tracePoly(ctx, pts);
      ctx.strokeStyle = "#131910";
      ctx.lineWidth = lw * 1.25;
      ctx.stroke();
      ctx.strokeStyle = face.light > 0.4 ? "#a3e635" : "#65a30d";
      ctx.lineWidth = Math.max(0.85, lw * 0.58);
      ctx.stroke();
      return;
    }

    // 4. MADNESS (Безумие): High-contrast PS1 cyber-wireframe & glitch slices
    if (theme.id === "madness") {
      const isDark = theme.mode === "dark";
      tracePoly(ctx, pts);
      if (isDark) {
        ctx.fillStyle = face.light > 0.68 ? "#231466" : face.light > 0.34 ? "#0c1042" : "#030414";
      } else {
        ctx.fillStyle = face.light > 0.65 ? "#ffffff" : face.light > 0.34 ? "#e6eeff" : "#cfdfff";
      }
      ctx.fill();

      if (!isDark && face.light <= 0.36 && face.area >= 24) {
        hatchFace(ctx, pts, Math.max(3.8, radius * 0.13), "#2240ff", Math.max(0.65, radius * 0.018), false);
      }

      if (detail) {
        ctx.save();
        tracePoly(ctx, pts);
        ctx.clip();
        // Internal cyber-triangulation spokes to face center
        ctx.strokeStyle = isDark ? "rgba(0, 229, 255, 0.45)" : "rgba(34, 64, 255, 0.35)";
        ctx.lineWidth = Math.max(0.65, radius * 0.018);
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          ctx.moveTo(pts[i][0], pts[i][1]);
          ctx.lineTo(fcx, fcy);
        }
        ctx.stroke();

        // Sharp offset glitch bar on deterministic faces
        if (face.idx % 3 === 1) {
          const gPts = insetPoly(pts, fcx, fcy, 0.48);
          tracePoly(ctx, gPts);
          ctx.fillStyle = isDark ? "rgba(255, 46, 147, 0.45)" : "rgba(34, 64, 255, 0.22)";
          ctx.fill();
        }
        ctx.restore();
      }

      tracePoly(ctx, pts);
      ctx.strokeStyle = isDark ? (face.light > 0.5 ? "#00e5ff" : "#c044ff") : (face.light > 0.5 ? "#2240ff" : "#11131a");
      ctx.lineWidth = lw * 1.12;
      ctx.stroke();
      return;
    }

    // 5. ARCANE (Аркана): Faceted runic crystal with inner prism & white specular spark
    tracePoly(ctx, pts);
    ctx.fillStyle = face.light > 0.66 ? cLight : face.light > 0.34 ? cMid : cDark;
    ctx.fill();

    if (detail) {
      ctx.save();
      tracePoly(ctx, pts);
      ctx.clip();
      const inner = insetPoly(pts, fcx, fcy, 0.58);
      tracePoly(ctx, inner);
      ctx.fillStyle = face.light > 0.62 ? "rgba(255, 255, 255, 0.24)" : "rgba(9, 4, 18, 0.28)";
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = Math.max(0.65, radius * 0.018);
      ctx.stroke();

      // Crystal bevel spokes connecting outer vertices to inner prism
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(inner[i][0], inner[i][1]);
      }
      ctx.strokeStyle = "rgba(255, 255, 255, 0.26)";
      ctx.lineWidth = Math.max(0.6, radius * 0.015);
      ctx.stroke();

      // Sharp specular diamond highlight on brightest crystal facet (strictly clipped inside face)
      if (face.light > 0.78) {
        const sp = Math.max(2.0, radius * 0.08);
        ctx.beginPath();
        ctx.moveTo(fcx, fcy - sp);
        ctx.lineTo(fcx + sp * 0.65, fcy);
        ctx.lineTo(fcx, fcy + sp);
        ctx.lineTo(fcx - sp * 0.65, fcy);
        ctx.closePath();
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.fill();
      }
      ctx.restore();
    }

    tracePoly(ctx, pts);
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = lw * 1.05;
    ctx.stroke();
  }

  function drawMesh3D(ctx, mesh, cx, cy, radius, yaw, pitch, theme, labelText = null, useSkin = false, facePaletteFn = null) {
    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    const proj = mesh.verts.map(([x, y, z]) => {
      const rx = x * cyaw + z * syaw;
      const rz1 = -x * syaw + z * cyaw;
      const ry = y * cp - rz1 * sp;
      const rz = y * sp + rz1 * cp;
      const scale = radius * (2.8 / (3.4 - rz * 0.42));
      return [cx + rx * scale, cy - ry * scale, rz];
    });

    const visible = [];
    for (let fi = 0; fi < mesh.faces.length; fi++) {
      const fd = mesh.faces[fi];
      // Exact screen-space shoelace signed area test:
      // In Canvas (+X right, +Y down), an outward CCW face in 3D projects to NEGATIVE signed area.
      // Any face with area2 >= -0.5 is back-facing or degenerate edge-on -> cull strictly!
      let area2 = 0;
      let zSum = 0;
      let zMin = 999;
      const f = fd.f;
      const m = f.length;
      for (let k = 0; k < m; k++) {
        const a = proj[f[k]];
        const b = proj[f[(k + 1) % m]];
        area2 += a[0] * b[1] - b[0] * a[1];
        zSum += a[2];
        if (a[2] < zMin) zMin = a[2];
      }
      if (area2 >= -0.5) continue;

      const [nx, ny, nz] = fd.n;
      const rnx = nx * cyaw + nz * syaw;
      const rnz1 = -nx * syaw + nz * cyaw;
      const rny = ny * cp - rnz1 * sp;
      const rnz = ny * sp + rnz1 * cp;
      const light = Math.max(0, Math.min(1, rnx * -0.42 + rny * 0.62 + rnz * 0.72));
      const depth = (zSum / m) * 0.75 + zMin * 0.25;
      visible.push({ f, light, depth, idx: fi, area: -area2 * 0.5, c: fd.c });
    }
    visible.sort((a, b) => a.depth - b.depth);

    const [cLight, cMid, cDark] = theme.die;
    const strokeCol = theme.id === "parchment" ? "#23170d" : theme.border;

    // Use "bevel" (sharp PS1 chamfer without miter-spike explosions on acute projected angles!)
    ctx.lineJoin = "bevel";
    ctx.lineCap = "butt";
    for (const face of visible) {
      const pts = face.f.map((vi) => proj[vi]);
      if (useSkin) {
        drawSkinnedDieFace(ctx, pts, face, radius, theme);
      } else {
        const pal = facePaletteFn ? facePaletteFn(face) : null;
        const fl = pal ? pal[0] : cLight;
        const fm = pal ? pal[1] : cMid;
        const fd2 = pal ? pal[2] : cDark;
        const sc = pal ? pal[3] : strokeCol;
        tracePoly(ctx, pts);
        ctx.fillStyle = face.light > 0.66 ? fl : face.light > 0.34 ? fm : fd2;
        ctx.fill();
        ctx.strokeStyle = sc;
        ctx.lineWidth = Math.max(1.0, radius * 0.036);
        ctx.stroke();
      }
    }

    if (labelText !== null) {
      const txt = String(labelText);
      const scale = txt.length > 4 ? 0.30 : 0.44;
      const fontPx = Math.round(radius * scale);
      let fontFam = `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      if (useSkin && (theme.id === "dnd" || theme.id === "parchment")) {
        fontFam = `Georgia, "Times New Roman", serif`;
      } else if (useSkin && (theme.id === "madness" || theme.id === "minecraft")) {
        fontFam = `"Consolas", "Courier New", monospace`;
      }
      ctx.font = `900 ${fontPx}px ${fontFam}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const needOutline = useSkin || txt.length > 4;
      if (needOutline) {
        ctx.strokeStyle = theme.id === "parchment"
          ? "#f3e6c8"
          : (theme.id === "madness" && theme.mode !== "dark")
            ? "#ffffff"
            : theme.bg;
        ctx.lineWidth = Math.max(2.4, radius * (useSkin ? 0.12 : 0.10));
        ctx.lineJoin = "round";
        ctx.strokeText(txt, cx, cy + 1);
      }
      ctx.fillStyle = theme.id === "parchment"
        ? "#23170d"
        : (theme.id === "madness" && theme.mode !== "dark")
          ? "#11131a"
          : (useSkin && theme.id === "dnd")
            ? "#fde047"
            : (useSkin && theme.id === "blossom")
              ? "#fef3c7"
              : "#ffffff";
      ctx.fillText(txt, cx, cy + 1);
    }
  }

  function drawDie3D(ctx, sides, cx, cy, radius, yaw, pitch, theme, labelText = null, useSkin = true) {
    drawMesh3D(ctx, DICE_MESHES[sides] || DICE_MESHES[20], cx, cy, radius, yaw, pitch, theme, labelText, Boolean(useSkin));
  }

  function getIconFacePalette(name, theme) {
    if (theme.id === "parchment") return null; // Keep strict 2-color ink parchment style
    if (name === "potion") {
      // Red ruby healing flask + glass neck + wooden cork
      return (face) => {
        const cy = face.c ? face.c[1] : 0;
        if (cy >= 0.70) return ["#d9ab73", "#9e6b3b", "#5c3a1a", "#6e4722"];
        if (cy >= 0.34) return ["#e2e8f0", "#cbd5e1", "#94a3b8", "#64748b"];
        return ["#ff7a7a", "#dc2626", "#881313", "#f87171"];
      };
    }
    if (name === "coin") {
      // Classic golden coin
      return () => ["#fef08a", "#eab308", "#9a6700", "#fde047"];
    }
    if (name === "food") {
      // Roasted drumstick: golden-brown meat (first 16 faces) + cream-white bone (remaining faces)
      return (face) => (
        face.idx < 16
          ? ["#e59a5c", "#b8622a", "#6e3412", "#8f4a1d"]
          : ["#ffffff", "#e5ddd0", "#b8afa0", "#9c9284"]
      );
    }
    if (name === "character" || (typeof name === "string" && name.startsWith("cls_"))) {
      // Classic RPG cobalt-blue character / class emblem
      return () => ["#93c5fd", "#3b82f6", "#1d4ed8", "#60a5fa"];
    }
    return null;
  }

  function drawIcon3D(ctx, name, cx, cy, radius, yaw, pitch, theme) {
    drawMesh3D(
      ctx,
      ICON_MESHES[name] || ICON_MESHES.crystal,
      cx, cy, radius, yaw, pitch, theme,
      null,
      name === "mc_grass",
      getIconFacePalette(name, theme)
    );
  }

  return {
    ARCANE_COLORS, THEMES, getTheme, applyThemeToDOM,
    DotMatrixBG, drawDie3D, drawIcon3D, getClassIconKey,
  };
})();
