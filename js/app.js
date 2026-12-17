// dndECL Mobile — Minimalist Low-Poly / PS1 Controller (5 Views, Live 3D Icons & Dice)
(() => {
  const R = window.DndRules;
  const C = window.DndCompendium;
  const FX = window.ThemesFX;
  const DEFAULT_TAB_ORDER = R.DEFAULT_TAB_ORDER || ["battle", "dice", "gear", "inventory", "character"];
  const NEEDS_IOS_MOTION_PERM = typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function";
  let iosMotionGranted = !NEEDS_IOS_MOTION_PERM;
  const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
  const IS_STANDALONE = !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true || !!window.AndroidBridge;

  const state = {
    store: R.loadStore(),
    tab: "battle",
    prevTab: "battle",
    battleSub: "weapon",  // "weapon" | "spells" | "resources"
    gearSub: "spells",    // "spells" | "weapons" | "armor"
    openRuleCats: new Set(),
    openRules: new Set(),
    openSubClsGroups: new Set(),
    gearLayout: "cards",  // "cards" (1 col) | "grid2" (2 col) | "compact" (list)
    gearQuery: "",
    hbQuery: "",
    hbTab: "rules",       // "rules" | "classes" | "subclasses"
    hbRuleCat: "ALL",
    hbSubCls: "ALL",
    spellLvl: "ALL",      // "ALL" | "PREP" | "0".."9"
    spellComp: "ALL",     // "ALL" | "V" | "S" | "M" | "NOM" | "CONC" | "NOCONC"
    spellSort: "lvl_asc", // "lvl_asc" | "lvl_desc" | "comp" | "name"
    spellMyClass: false,
    spellLimit: 40,
    weaponCat: "ALL",
    weaponProp: "ALL",
    weaponSort: "cat",    // "cat" | "name" | "dmg_desc"
    weaponOnlyMine: false,
    armorCat: "ALL",
    armorFlag: "ALL",     // "ALL" | "NO_STEALTH" | "NO_STR"
    armorSort: "ac_asc",  // "ac_asc" | "ac_desc" | "name"
    invSub: "potions",    // "potions" | "coins" | "food" | "bag"
    charSub: "stats",     // "stats" | "skills"
    diceMode: "normal",   // "normal" | "adv" | "dis"
    diceFocus: 20,
    dicePool: {},
    diceBonus: 0,
    diceSpinBoost: 0,
    rollHistory: [],
    skillFilter: "ALL",
    toastTimer: null,
    lastShakeTs: 0,
    shakeStreak: [],
    expandedSpells: new Set(),
  };

  const ch = () => state.store.slots[state.store.active_slot] || state.store.slots[0];
  const theme = () => FX.getTheme(
    state.store.settings.theme,
    state.store.settings.arcane_color,
    state.store.settings.madness_mode || "light"
  );
  const persist = () => R.saveStore(state.store);

  function haptic(pattern = 12) {
    if (!state.store.settings.haptics) return;
    if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === "function") {
      try {
        if (Array.isArray(pattern)) {
          let delay = 0;
          pattern.forEach((ms, idx) => {
            const dur = Math.max(0, Number(ms) || 0);
            if (idx % 2 === 0 && dur > 0) {
              setTimeout(() => {
                try { window.AndroidBridge.vibrate(dur); } catch (_) {}
              }, delay);
            }
            delay += dur;
          });
        } else {
          window.AndroidBridge.vibrate(Number(pattern) || 12);
        }
        return;
      } catch (_) {}
    }
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (_) {}
    }
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
  }

  function rebuildCharacterResources(c, keepSpent = true) {
    const prevByName = new Map();
    const customRes = [];
    if (Array.isArray(c.resources)) {
      c.resources.forEach((r) => {
        if (!r || !r.name) return;
        prevByName.set(r.name, r.current);
        if (r.custom) customRes.push(r);
      });
    }
    const subApi = window.DndSubclasses5e;
    let fresh = [];
    if (c.is_homebrew) {
      const keptNonSlots = (Array.isArray(c.resources) ? c.resources : [])
        .filter((r) => r && !r.spell && !r.sub && !/^Ячейки \d+ кр\.|^Яч\. дог\.|^Арканум/.test(r.name));
      const subRes = (subApi && c.subclass_id) ? subApi.buildSubclassResources(c.subclass_id, c.level, c.stats) : [];
      fresh = [...R.buildSpellSlotsByCaster(c.caster_type, c.level), ...keptNonSlots, ...subRes];
    } else {
      fresh = [
        ...R.buildClassResources(c.char_class, c.level, R.statMod(c.stats.CHA), R.statMod(c.stats.INT), null, c.subclass_id, c.stats),
        ...customRes,
      ];
    }
    if (keepSpent) {
      fresh.forEach((r) => {
        if (!r.custom && prevByName.has(r.name)) {
          r.current = Math.max(0, Math.min(r.max, Number(prevByName.get(r.name))));
        }
      });
    }
    c.resources = fresh;
  }

  // --- Living Dot-Matrix + 3D PS1 Meshes Loop ---
  const bg = new FX.DotMatrixBG(document.getElementById("bg-canvas"));
  let yaw = 0.55;
  let pitch = 0.32;
  let lastTs = performance.now();

  document.addEventListener("pointerdown", (e) => {
    bg.triggerRipple(e.clientX, e.clientY);
  }, { passive: true });

  // --- Frame-by-Frame Pixel 2D Sprite Animations (boom on delete, add on tab dock) for ALL 6 themes ---
  function spawn2DTabExplosion(x, y, mode = "boom") {
    if (state.store.settings.pixel_fx === false) return;
    const host = document.getElementById("fx-2d-overlay");
    if (!host) return;
    const t = theme();
    const palettes = {
      dnd: { core: "#fff380", mid: "#ffae19", rim: "#e84a0c", smokeHi: "#c9c4c6", smokeLo: "#524c4f", spark: "#ff9014", ink: null },
      minecraft: { core: "#fff799", mid: "#f2c14e", rim: "#e0463c", smokeHi: "#b8beb8", smokeLo: "#4e534e", spark: "#86e843", ink: "#141614" },
      arcane: { core: "#ffffff", mid: t.accent || "#b788ff", rim: t.gold || "#8b5cf6", smokeHi: "#d7ccfa", smokeLo: "#3a295c", spark: t.accent || "#b788ff", ink: null },
      blossom: { core: "#fffbeb", mid: "#f43f5e", rim: "#a3c959", smokeHi: "#f3e8c8", smokeLo: "#55683d", spark: "#fb7185", ink: null },
      madness: t.mode === "dark"
        ? { core: "#ffffff", mid: "#00e5ff", rim: "#c044ff", smokeHi: "#ff2e93", smokeLo: "#1b1148", spark: "#00e5ff", ink: null, glitch: true }
        : { core: "#ffffff", mid: "#2240ff", rim: "#00a3ff", smokeHi: "#dce5ff", smokeLo: "#11131a", spark: "#2240ff", ink: null, glitch: true },
      parchment: { core: "#f3e6c8", mid: "#70563b", rim: "#23170d", smokeHi: "#f3e6c8", smokeLo: "#23170d", spark: "#23170d", ink: null },
    };
    const pal = palettes[t.id] || palettes.dnd;

    const isAdd = mode === "add";
    const isLightBg = t.id === "parchment" || (t.id === "madness" && t.mode !== "dark");
    const W = isAdd ? 28 : 26;
    const H = isAdd ? 20 : 26;
    const cssW = 112;
    const cssH = isAdd ? 80 : 112;

    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    cv.className = "boom-sprite";
    cv.style.width = `${cssW}px`;
    cv.style.height = `${cssH}px`;
    cv.style.marginLeft = `${-cssW / 2}px`;
    cv.style.marginTop = `${-cssH / 2}px`;
    cv.style.left = `${Math.round(x)}px`;
    cv.style.top = `${Math.round(y)}px`;
    host.appendChild(cv);

    const ctx = cv.getContext("2d");
    const cx = (W - 1) * 0.5, cy = (H - 1) * 0.5;
    const rotOff = Math.random() * Math.PI * 2;
    const frames = isAdd ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5];
    const stepMs = isAdd ? 52 : 68;

    const drawBlob = (grid, bx, by, r, code) => {
      const r2 = r * r;
      const x0 = Math.max(0, Math.floor(bx - r)), x1 = Math.min(W - 1, Math.ceil(bx + r));
      const y0 = Math.max(0, Math.floor(by - r)), y1 = Math.min(H - 1, Math.ceil(by + r));
      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const dx = px - bx, dy = py - by;
          if (dx * dx + dy * dy <= r2) grid[py * W + px] = code;
        }
      }
    };
    const setPx = (grid, px, py, code) => {
      const ix = Math.round(px), iy = Math.round(py);
      if (ix >= 0 && ix < W && iy >= 0 && iy < H) grid[iy * W + ix] = code;
    };
    const drawHLine = (grid, x0, x1, y, code) => {
      const a = Math.round(Math.min(x0, x1)), b = Math.round(Math.max(x0, x1)), iy = Math.round(y);
      for (let px = a; px <= b; px++) setPx(grid, px, iy, code);
    };

    const renderFrame = (fi) => {
      const grid = new Uint8Array(W * H); // 1=rim, 2=mid, 3=core, 4=smokeLo, 5=smokeHi, 6=spark

      if (isAdd) {
        // 5-frame Soft Pixel Landing Puff + Rising Sparkles when docking a tab into bottom bar
        const baseY = cy + 4;
        if (fi === 0) {
          drawHLine(grid, cx - 5, cx + 5, baseY, 2);
          drawHLine(grid, cx - 3, cx + 3, baseY - 1, 3);
        } else if (fi === 1) {
          drawBlob(grid, cx - 5.5, baseY, 1.8, 2);
          drawBlob(grid, cx + 5.5, baseY, 1.8, 2);
          drawHLine(grid, cx - 8, cx + 8, baseY + 1, 1);
          setPx(grid, cx - 3, baseY - 4, 6);
          setPx(grid, cx + 3, baseY - 4, 6);
          setPx(grid, cx, baseY - 5, 3);
        } else if (fi === 2) {
          drawBlob(grid, cx - 8.5, baseY - 1, 1.7, 2);
          drawBlob(grid, cx + 8.5, baseY - 1, 1.7, 2);
          setPx(grid, cx - 9, baseY - 1, 3);
          setPx(grid, cx + 9, baseY - 1, 3);
          const spPts = [[cx - 5, baseY - 7], [cx + 5, baseY - 7], [cx, baseY - 9]];
          spPts.forEach(([sx, sy], k) => {
            const c = k === 2 ? 3 : 6;
            setPx(grid, sx, sy, c);
            setPx(grid, sx - 1, sy, 2);
            setPx(grid, sx + 1, sy, 2);
            setPx(grid, sx, sy - 1, 2);
            setPx(grid, sx, sy + 1, 2);
          });
        } else if (fi === 3) {
          drawBlob(grid, cx - 10.5, baseY - 2, 1.1, 1);
          drawBlob(grid, cx + 10.5, baseY - 2, 1.1, 1);
          setPx(grid, cx - 6, baseY - 9, 6);
          setPx(grid, cx + 6, baseY - 9, 6);
          setPx(grid, cx - 2, baseY - 11, 2);
          setPx(grid, cx + 2, baseY - 10, 3);
        } else {
          setPx(grid, cx - 11.5, baseY - 3, 1);
          setPx(grid, cx + 11.5, baseY - 3, 1);
          setPx(grid, cx - 6, baseY - 11, 1);
          setPx(grid, cx + 6, baseY - 11, 1);
        }
      } else if (fi === 0) {
        drawBlob(grid, cx, cy, 2.8, 1);
        drawBlob(grid, cx, cy, 1.9, 2);
        drawBlob(grid, cx, cy, 1.0, 3);
      } else if (fi === 1) {
        for (let k = 0; k < 5; k++) {
          const a = rotOff + (k * Math.PI * 2) / 5;
          drawBlob(grid, cx + Math.cos(a) * 2.5, cy + Math.sin(a) * 2.5, 2.3, 1);
        }
        for (let k = 0; k < 5; k++) {
          const a = rotOff + (k * Math.PI * 2) / 5;
          drawBlob(grid, cx + Math.cos(a) * 1.8, cy + Math.sin(a) * 1.8, 1.6, 2);
        }
        drawBlob(grid, cx, cy, 1.9, 3);
      } else if (fi === 2) {
        for (let k = 0; k < 6; k++) {
          const a = rotOff + (k * Math.PI * 2) / 6;
          drawBlob(grid, cx + Math.cos(a) * 3.7, cy + Math.sin(a) * 3.7, 3.0, 1);
        }
        drawBlob(grid, cx, cy, 4.7, 2);
        for (let k = 0; k < 5; k++) {
          const a = rotOff + 0.35 + (k * Math.PI * 2) / 5;
          drawBlob(grid, cx + Math.cos(a) * 2.4, cy + Math.sin(a) * 2.4, 1.7, 3);
        }
        setPx(grid, cx - 7, cy - 6, 6);
        setPx(grid, cx + 8, cy - 5, 6);
        setPx(grid, cx + 6, cy + 8, 6);
      } else if (fi === 3) {
        for (let k = 0; k < 6; k++) {
          const a = rotOff + (k * Math.PI * 2) / 6;
          drawBlob(grid, cx + Math.cos(a) * 5.4, cy + Math.sin(a) * 5.4, 3.2, 1);
        }
        for (let k = 0; k < 6; k++) {
          const a = rotOff + (k * Math.PI * 2) / 6;
          drawBlob(grid, cx + Math.cos(a) * 5.0, cy + Math.sin(a) * 5.0, 2.1, 2);
          drawBlob(grid, cx + Math.cos(a) * 4.7, cy + Math.sin(a) * 4.7, 1.1, 3);
        }
        drawBlob(grid, cx, cy, 3.7, 4);
        drawBlob(grid, cx, cy, 1.8, 5);
        setPx(grid, cx - 0.5, cy - 0.5, 4);
        for (let k = 0; k < 6; k++) {
          const a = rotOff + 0.45 + (k * Math.PI * 2) / 6;
          drawBlob(grid, cx + Math.cos(a) * 9.5, cy + Math.sin(a) * 9.5, 1.15, k % 2 === 0 ? 1 : 6);
          setPx(grid, cx + Math.cos(a) * 4.4, cy + Math.sin(a) * 4.4, 4);
        }
      } else if (fi === 4) {
        for (let k = 0; k < 7; k++) {
          const a = rotOff + (k * Math.PI * 2) / 7;
          drawBlob(grid, cx + Math.cos(a) * 7.2, cy + Math.sin(a) * 7.2, 2.3, 1);
          drawBlob(grid, cx + Math.cos(a) * 7.0, cy + Math.sin(a) * 7.0, 1.4, 2);
          setPx(grid, cx + Math.cos(a) * 6.8, cy + Math.sin(a) * 6.8, 3);
        }
        drawBlob(grid, cx, cy, 5.2, 4);
        for (let k = 0; k < 5; k++) {
          const a = rotOff + 0.25 + (k * Math.PI * 2) / 5;
          drawBlob(grid, cx + Math.cos(a) * 3.3, cy + Math.sin(a) * 3.3, 2.5, 4);
        }
        drawBlob(grid, cx, cy, 2.9, 5);
        setPx(grid, cx - 1, cy - 1, 4);
        setPx(grid, cx + 1, cy + 1, 4);
        for (let k = 0; k < 6; k++) {
          const a = rotOff + 0.5 + (k * Math.PI * 2) / 6;
          const r = 10.2 + (k % 2) * 1.2;
          setPx(grid, cx + Math.cos(a) * r, cy + Math.sin(a) * r, k % 2 === 0 ? 4 : 6);
          setPx(grid, cx + Math.cos(a) * (r + 1.1), cy + Math.sin(a) * (r + 1.1), 4);
        }
      } else {
        for (let k = 0; k < 5; k++) {
          const a = rotOff + 0.3 + (k * Math.PI * 2) / 5;
          drawBlob(grid, cx + Math.cos(a) * 6.2, cy + Math.sin(a) * 6.2, 1.5, 4);
          setPx(grid, cx + Math.cos(a) * 10.6, cy + Math.sin(a) * 10.6, k % 2 === 0 ? 6 : 5);
        }
        drawBlob(grid, cx, cy, 1.5, 5);
      }

      ctx.clearRect(0, 0, W, H);
      const colMap = isAdd
        ? (isLightBg
            ? [null, "rgba(60, 62, 72, 0.16)", "rgba(60, 62, 72, 0.32)", "rgba(45, 48, 58, 0.48)", "rgba(60, 62, 72, 0.18)", "rgba(60, 62, 72, 0.28)", pal.mid]
            : [null, "rgba(255, 255, 255, 0.20)", "rgba(255, 255, 255, 0.42)", "rgba(255, 255, 255, 0.68)", "rgba(255, 255, 255, 0.22)", "rgba(255, 255, 255, 0.36)", pal.mid])
        : [null, pal.rim, pal.mid, pal.core, pal.smokeLo, pal.smokeHi, pal.spark];
      if (!isAdd && pal.ink) {
        ctx.fillStyle = pal.ink;
        for (let py = 0; py < H; py++) {
          for (let px = 0; px < W; px++) {
            if (grid[py * W + px] !== 0) continue;
            if (
              (px > 0 && grid[py * W + px - 1]) ||
              (px < W - 1 && grid[py * W + px + 1]) ||
              (py > 0 && grid[(py - 1) * W + px]) ||
              (py < H - 1 && grid[(py + 1) * W + px])
            ) {
              ctx.fillRect(px, py, 1, 1);
            }
          }
        }
      }
      for (let py = 0; py < H; py++) {
        const shiftX = (!isAdd && pal.glitch && (py % 5 === fi % 5)) ? (py % 2 === 0 ? 1 : -1) : 0;
        for (let px = 0; px < W; px++) {
          const v = grid[py * W + px];
          if (!v) continue;
          ctx.fillStyle = colMap[v];
          ctx.fillRect(px + shiftX, py, 1, 1);
        }
      }
    };

    let idx = 0;
    renderFrame(frames[0]);
    const iv = setInterval(() => {
      idx++;
      if (idx >= frames.length) {
        clearInterval(iv);
        if (cv.parentNode) cv.parentNode.removeChild(cv);
        return;
      }
      renderFrame(frames[idx]);
    }, stepMs);
  }

  function boomAtElement(el, mode = "boom") {
    if (!el || typeof el.getBoundingClientRect !== "function") return;
    const r = el.getBoundingClientRect();
    spawn2DTabExplosion(r.left + r.width * 0.5, r.top + r.height * 0.5, mode);
  }

  function renderTabBarDecor(t) {
    const host = document.getElementById("tab-theme-fx");
    if (!host) return;
    if (state.store.settings.tab_decor === false) {
      host.innerHTML = "";
      return;
    }
    if (t.id === "blossom") {
      // PS1 low-poly roses draped over the top edge of the tab bar like a garden fence (y=34 is the bar top rail)
      const rose = (x, y, s = 1, rot = 0) => `
        <g transform="translate(${x},${y}) rotate(${rot}) scale(${s})">
          <polygon points="0,-12 9,-7 11,2 5,10 -5,10 -11,2 -9,-7" fill="#6b1228" stroke="#131910" stroke-width="1.3" stroke-linejoin="miter"/>
          <polygon points="0,-11 8,-6 10,2 5,9 -5,9 -10,2 -8,-6" fill="#9f1239" stroke="#fb7185" stroke-width="0.9" stroke-linejoin="miter"/>
          <polygon points="0,-11 8,-6 3,0 0,0" fill="#e11d48"/>
          <polygon points="-8,-6 0,-11 0,0 -4,-1" fill="#be123c"/>
          <polygon points="10,2 5,9 0,2 4,-1" fill="#be123c"/>
          <polygon points="-10,2 -5,9 0,2 -4,-1" fill="#881337"/>
          <polygon points="0,-7 6,-1 3,5 -3,5 -6,-1" fill="#f43f5e" stroke="#fda4af" stroke-width="0.85" stroke-linejoin="miter"/>
          <polygon points="0,-4 3.5,0 0,3.5 -3.5,0" fill="#fda4af"/>
          <polygon points="0,-2 1.8,0 0,1.8 -1.8,0" fill="#ffe4e6"/>
        </g>`;
      const bud = (x, y, s = 0.72, rot = 0) => `
        <g transform="translate(${x},${y}) rotate(${rot}) scale(${s})">
          <polygon points="0,-9 6,-2 4,7 -4,7 -6,-2" fill="#be123c" stroke="#131910" stroke-width="1.2" stroke-linejoin="miter"/>
          <polygon points="0,-9 6,-2 0,5" fill="#f43f5e"/>
          <polygon points="0,-5 3,-1 0,3 -3,-1" fill="#fda4af"/>
        </g>`;
      const leaf = (x, y, ang, sc = 1) => `
        <g transform="translate(${x},${y}) rotate(${ang}) scale(${sc})">
          <polygon points="0,0 6,-4.5 15,0 6,0" fill="#84cc16" stroke="#131910" stroke-width="0.7" stroke-linejoin="miter"/>
          <polygon points="0,0 15,0 6,4.5" fill="#3f6212" stroke="#131910" stroke-width="0.7" stroke-linejoin="miter"/>
        </g>`;
      const thorn = (x, y, dir = -1) =>
        `<polygon points="${x},${y} ${x + 2.5},${y + dir * 5.5} ${x + 5.5},${y}" fill="#a3e635" stroke="#131910" stroke-width="0.7"/>`;
      host.innerHTML = `
        <svg viewBox="0 0 440 96" preserveAspectRatio="xMidYMin slice">
          <!-- Main intertwined thorny vines wrapping across the top fence rail (y ≈ 26..38) -->
          <polyline points="-6,37 22,25 56,39 92,26 130,38 174,25 220,39 266,25 310,38 348,26 384,39 418,25 446,37"
            fill="none" stroke="#131910" stroke-width="4.4" stroke-linejoin="miter"/>
          <polyline points="-6,37 22,25 56,39 92,26 130,38 174,25 220,39 266,25 310,38 348,26 384,39 418,25 446,37"
            fill="none" stroke="#4d7c0f" stroke-width="2.5" stroke-linejoin="miter"/>

          <polyline points="-6,28 28,39 66,26 106,38 148,26 190,39 220,26 250,39 292,26 334,38 374,26 412,39 446,28"
            fill="none" stroke="#131910" stroke-width="3.4" stroke-linejoin="miter"/>
          <polyline points="-6,28 28,39 66,26 106,38 148,26 190,39 220,26 250,39 292,26 334,38 374,26 412,39 446,28"
            fill="none" stroke="#84cc16" stroke-width="1.8" stroke-linejoin="miter"/>

          <!-- Hanging rose vines draping down between tab columns (x ≈ 88, 176, 264, 352 + edges) -->
          <g fill="none" stroke-linejoin="miter">
            <!-- Far left drape -->
            <polyline points="12,34 6,52 13,68 8,82" stroke="#131910" stroke-width="3.2"/>
            <polyline points="12,34 6,52 13,68 8,82" stroke="#65a30d" stroke-width="1.7"/>
            <!-- Between tab 1 & 2 (x=88) -->
            <polyline points="90,33 84,48 92,63 87,77" stroke="#131910" stroke-width="3.2"/>
            <polyline points="90,33 84,48 92,63 87,77" stroke="#65a30d" stroke-width="1.7"/>
            <!-- Between tab 2 & 3 (x=176) -->
            <polyline points="175,34 181,47 173,60 178,70" stroke="#131910" stroke-width="3"/>
            <polyline points="175,34 181,47 173,60 178,70" stroke="#84cc16" stroke-width="1.5"/>
            <!-- Between tab 3 & 4 (x=264) -->
            <polyline points="265,34 259,47 267,60 262,70" stroke="#131910" stroke-width="3"/>
            <polyline points="265,34 259,47 267,60 262,70" stroke="#84cc16" stroke-width="1.5"/>
            <!-- Between tab 4 & 5 (x=352) -->
            <polyline points="350,33 356,48 348,63 353,77" stroke="#131910" stroke-width="3.2"/>
            <polyline points="350,33 356,48 348,63 353,77" stroke="#65a30d" stroke-width="1.7"/>
            <!-- Far right drape -->
            <polyline points="428,34 434,52 427,68 432,82" stroke="#131910" stroke-width="3.2"/>
            <polyline points="428,34 434,52 427,68 432,82" stroke="#65a30d" stroke-width="1.7"/>
          </g>

          <!-- Sharp thorns along fence rail -->
          ${thorn(40, 29, -1)}${thorn(76, 36, 1)}${thorn(126, 30, -1)}${thorn(158, 35, 1)}
          ${thorn(202, 30, -1)}${thorn(234, 30, -1)}${thorn(280, 35, 1)}${thorn(314, 30, -1)}
          ${thorn(364, 36, 1)}${thorn(398, 29, -1)}

          <!-- Faceted leaves perched above the fence & hanging down the drapes -->
          ${leaf(32, 26, -42, 0.92)}${leaf(66, 28, -148, 0.85)}${leaf(114, 27, -34, 0.86)}
          ${leaf(158, 26, -142, 0.88)}${leaf(204, 26, -148, 0.92)}${leaf(236, 26, -32, 0.92)}
          ${leaf(282, 26, -38, 0.88)}${leaf(326, 27, -146, 0.86)}${leaf(374, 28, -32, 0.85)}
          ${leaf(408, 26, -138, 0.92)}
          <!-- Leaves on hanging vines -->
          ${leaf(84, 52, 138, 0.72)}${leaf(92, 60, 42, 0.68)}
          ${leaf(180, 50, 44, 0.66)}${leaf(260, 50, 136, 0.66)}
          ${leaf(356, 52, 42, 0.72)}${leaf(348, 60, 138, 0.68)}
          ${leaf(7, 56, 50, 0.68)}${leaf(433, 56, 130, 0.68)}

          <!-- Roses sitting atop the fence rail & dangling from the hanging vines -->
          ${rose(24, 27, 0.88, -15)}
          ${rose(132, 30, 0.72, 18)}
          ${rose(220, 25, 0.94, 0)}
          ${rose(308, 30, 0.72, -18)}
          ${rose(416, 27, 0.88, 15)}

          <!-- Dangling buds/roses hanging over the front of the bar -->
          ${bud(8, 82, 0.76, 14)}
          ${rose(88, 76, 0.68, -12)}
          ${bud(178, 70, 0.7, 10)}
          ${bud(262, 70, 0.7, -10)}
          ${rose(352, 76, 0.68, 12)}
          ${bud(432, 82, 0.76, -14)}
        </svg>`;
      return;
    }

    if (t.id === "dnd") {
      // Expressive flat-shaded PS1 low-poly dragon soaring right above the bottom bar frame (y=34 is bar top)
      host.innerHTML = `
        <svg viewBox="0 0 440 96" preserveAspectRatio="xMidYMin slice">
          <!-- Left soaring dragon wing arching high above the icons (y=4..38) -->
          <polygon points="208,33 152,6 154,36" fill="#7f1d1d" stroke="#160c0f" stroke-width="1.3" stroke-linejoin="miter"/>
          <polygon points="152,6 92,3 108,37 154,36" fill="#991b1b" stroke="#160c0f" stroke-width="1.2" stroke-linejoin="miter"/>
          <polygon points="92,3 34,12 60,36 108,37" fill="#7f1d1d" stroke="#160c0f" stroke-width="1.2" stroke-linejoin="miter"/>
          <polygon points="34,12 4,30 28,34 60,36" fill="#5c1115" stroke="#160c0f" stroke-width="1.2" stroke-linejoin="miter"/>
          <!-- Left wing gold bone ribs & jagged lower notches -->
          <polyline points="208,32 152,6 92,3 34,12 4,30" fill="none" stroke="#fbbf24" stroke-width="2.1" stroke-linejoin="miter"/>
          <line x1="152" y1="6" x2="154" y2="36" stroke="#f59e0b" stroke-opacity="0.75" stroke-width="1.1"/>
          <line x1="92" y1="3" x2="108" y2="37" stroke="#f59e0b" stroke-opacity="0.75" stroke-width="1.1"/>
          <line x1="34" y1="12" x2="60" y2="36" stroke="#f59e0b" stroke-opacity="0.75" stroke-width="1.1"/>
          <polygon points="92,3 85,-1 98,2" fill="#fde047" stroke="#160c0f" stroke-width="0.6"/>
          <polygon points="152,6 146,0 157,5" fill="#fde047" stroke="#160c0f" stroke-width="0.6"/>

          <!-- Right soaring dragon wing arching high above the icons (y=4..38) -->
          <polygon points="232,33 288,6 286,36" fill="#7f1d1d" stroke="#160c0f" stroke-width="1.3" stroke-linejoin="miter"/>
          <polygon points="288,6 348,3 332,37 286,36" fill="#991b1b" stroke="#160c0f" stroke-width="1.2" stroke-linejoin="miter"/>
          <polygon points="348,3 406,12 380,36 332,37" fill="#7f1d1d" stroke="#160c0f" stroke-width="1.2" stroke-linejoin="miter"/>
          <polygon points="406,12 436,30 412,34 380,36" fill="#5c1115" stroke="#160c0f" stroke-width="1.2" stroke-linejoin="miter"/>
          <!-- Right wing gold bone ribs & talons -->
          <polyline points="232,32 288,6 348,3 406,12 436,30" fill="none" stroke="#fbbf24" stroke-width="2.1" stroke-linejoin="miter"/>
          <line x1="288" y1="6" x2="286" y2="36" stroke="#f59e0b" stroke-opacity="0.75" stroke-width="1.1"/>
          <line x1="348" y1="3" x2="332" y2="37" stroke="#f59e0b" stroke-opacity="0.75" stroke-width="1.1"/>
          <line x1="406" y1="12" x2="380" y2="36" stroke="#f59e0b" stroke-opacity="0.75" stroke-width="1.1"/>
          <polygon points="348,3 355,-1 342,2" fill="#fde047" stroke="#160c0f" stroke-width="0.6"/>
          <polygon points="288,6 294,0 283,5" fill="#fde047" stroke="#160c0f" stroke-width="0.6"/>

          <!-- Angular barbed dragon tail & claws skimming the top rail (kept clear of icons below) -->
          <polyline points="205,36 164,41 124,35 84,41 44,36" fill="none" stroke="#160c0f" stroke-width="3.6" stroke-linejoin="miter"/>
          <polyline points="205,36 164,41 124,35 84,41 44,36" fill="none" stroke="#f59e0b" stroke-width="1.8" stroke-linejoin="miter"/>
          <polygon points="44,36 30,32 35,37 31,42" fill="#fbbf24" stroke="#160c0f" stroke-width="0.8"/>

          <polyline points="235,36 276,41 316,35 356,41 396,36" fill="none" stroke="#160c0f" stroke-width="3.6" stroke-linejoin="miter"/>
          <polyline points="235,36 276,41 316,35 356,41 396,36" fill="none" stroke="#dc2626" stroke-width="1.8" stroke-linejoin="miter"/>
          <polygon points="396,36 410,32 405,37 409,42" fill="#ef4444" stroke="#160c0f" stroke-width="0.8"/>

          <!-- Dragon chest & gripping claws perched right over the top border -->
          <polygon points="206,36 211,22 220,27 229,22 234,36 220,44" fill="#7f1d1d" stroke="#160c0f" stroke-width="1.3" stroke-linejoin="miter"/>
          <polygon points="220,27 229,22 234,36 220,44" fill="#b91c1c"/>
          <polygon points="220,29 224,35 220,41 216,35" fill="#fbbf24"/>
          <!-- Left & right claws hooking over the rail -->
          <polygon points="202,34 209,35 204,42 199,39" fill="#fbbf24" stroke="#160c0f" stroke-width="0.8"/>
          <polygon points="238,34 231,35 236,42 241,39" fill="#fbbf24" stroke="#160c0f" stroke-width="0.8"/>

          <!-- Bold PS1 low-poly horned dragon head rising above the center -->
          <polygon points="212,13 196,0 209,19" fill="#fbbf24" stroke="#160c0f" stroke-width="0.9"/>
          <polygon points="228,13 244,0 231,19" fill="#f59e0b" stroke="#160c0f" stroke-width="0.9"/>
          <polygon points="220,3 231,13 227,26 220,32 213,26 209,13" fill="#dc2626" stroke="#160c0f" stroke-width="1.4" stroke-linejoin="miter"/>
          <polygon points="220,3 231,13 227,26 220,32" fill="#991b1b"/>
          <polygon points="220,6 225,16 220,28 215,16" fill="#ef4444" stroke="#fbbf24" stroke-width="0.8"/>
          <!-- Glowing sharp PS1 eyes -->
          <polygon points="212,15 217,16 214,19" fill="#fde047"/>
          <polygon points="228,15 223,16 226,19" fill="#fde047"/>
        </svg>`;
      return;
    }

    if (t.id === "madness") {
      // High-contrast hard-edged PS1/Y2K digital glitches (no soft blur)
      const isDark = t.mode === "dark";
      const c1 = isDark ? "#c044ff" : "#2240ff";
      const c2 = isDark ? "#00e5ff" : "#11131a";
      const c3 = isDark ? "#ff2e93" : "#00a3ff";
      const cW = isDark ? "#ffffff" : "#ffffff";
      host.innerHTML = `
        <svg viewBox="0 0 440 62" preserveAspectRatio="none">
          <!-- Crisp scanlines -->
          <g stroke="${c1}" stroke-opacity="${isDark ? "0.22" : "0.12"}" stroke-width="1">
            <line x1="0" y1="6" x2="440" y2="6"/><line x1="0" y1="14" x2="440" y2="14"/>
            <line x1="0" y1="22" x2="440" y2="22"/><line x1="0" y1="30" x2="440" y2="30"/>
            <line x1="0" y1="38" x2="440" y2="38"/><line x1="0" y1="46" x2="440" y2="46"/>
            <line x1="0" y1="54" x2="440" y2="54"/>
          </g>
          <!-- Razor-sharp broken top border -->
          <rect x="0" y="0" width="58" height="3" fill="${c1}"/>
          <rect x="64" y="0" width="18" height="3" fill="${c2}"/>
          <rect x="136" y="0" width="72" height="3" fill="${c1}"/>
          <rect x="212" y="0" width="12" height="3" fill="${c3}"/>
          <rect x="286" y="0" width="54" height="3" fill="${c2}"/>
          <rect x="372" y="0" width="68" height="3" fill="${c1}"/>
          <!-- Glitch layer A (sharp high-contrast slices & pixel blocks) -->
          <g class="glitch-a">
            <rect x="6" y="9" width="64" height="4" fill="${c2}" fill-opacity="${isDark ? "0.55" : "0.22"}"/>
            <rect x="14" y="10" width="26" height="2" fill="${c3}" fill-opacity="0.88"/>
            <rect x="116" y="45" width="76" height="4" fill="${c1}" fill-opacity="${isDark ? "0.62" : "0.32"}"/>
            <rect x="128" y="46" width="18" height="2" fill="${cW}" fill-opacity="${isDark ? "0.85" : "0.9"}"/>
            <rect x="248" y="15" width="58" height="4" fill="${c2}" fill-opacity="${isDark ? "0.52" : "0.22"}"/>
            <rect x="358" y="38" width="74" height="4.5" fill="${c1}" fill-opacity="${isDark ? "0.58" : "0.3"}"/>
            <rect x="392" y="39" width="24" height="2" fill="${c3}" fill-opacity="0.9"/>
            <!-- Pixel cluster artifacts -->
            <rect x="86" y="3" width="8" height="8" fill="${c1}" fill-opacity="0.72"/>
            <rect x="94" y="11" width="6" height="6" fill="${c2}" fill-opacity="0.78"/>
            <rect x="334" y="47" width="9" height="7" fill="${c2}" fill-opacity="0.72"/>
            <rect x="343" y="42" width="5" height="5" fill="${c3}" fill-opacity="0.85"/>
          </g>
          <!-- Glitch layer B (counter-phase sharp tears) -->
          <g class="glitch-b">
            <rect x="38" y="51" width="84" height="3.5" fill="${c3}" fill-opacity="${isDark ? "0.6" : "0.34"}"/>
            <rect x="178" y="7" width="74" height="3" fill="${c2}" fill-opacity="${isDark ? "0.68" : "0.3"}"/>
            <rect x="206" y="28" width="44" height="3.5" fill="${c1}" fill-opacity="0.52"/>
            <rect x="292" y="52" width="66" height="3.5" fill="${c1}" fill-opacity="${isDark ? "0.66" : "0.34"}"/>
            <rect x="10" y="34" width="12" height="5" fill="${c1}" fill-opacity="0.72"/>
            <rect x="24" y="34" width="5" height="5" fill="${cW}" fill-opacity="0.9"/>
            <rect x="410" y="10" width="16" height="5" fill="${c2}" fill-opacity="0.74"/>
            <rect x="400" y="15" width="10" height="5" fill="${c3}" fill-opacity="0.8"/>
          </g>
        </svg>`;
      return;
    }

    if (t.id === "parchment") {
      // Expressive engraved old torn paper (strict 2-color: #f3e6c8 & #23170d)
      const deckle = "M-4,12 L8,6 L16,13 L27,5 L36,11 L47,4 L55,13 L68,7 L78,14 L92,5 L103,11 L115,6 L124,15 L137,6 L149,11 L162,4 L174,13 L187,7 L199,14 L212,5 L224,12 L237,5 L248,14 L263,7 L276,12 L289,4 L301,13 L315,6 L328,14 L341,5 L354,11 L366,4 L379,14 L392,7 L405,12 L417,5 L429,12 L444,6";
      host.innerHTML = `
        <svg viewBox="0 0 440 72" preserveAspectRatio="none">
          <!-- Crisp engraved drop shadow along tear -->
          <path d="${deckle} L444,16 L-4,16 Z" fill="#23170d" fill-opacity="0.28" transform="translate(0,-2.4)"/>
          <!-- Main torn parchment sheet -->
          <path d="${deckle} L444,74 L-4,74 Z" fill="#f3e6c8"/>
          <!-- Bold ink torn edge & secondary tear fibers -->
          <path d="${deckle}" fill="none" stroke="#23170d" stroke-width="1.8" stroke-linejoin="miter"/>
          <path d="M10,16 L68,14 M108,17 L176,15 M226,15 L296,17 M344,14 L428,16"
            stroke="#23170d" stroke-opacity="0.34" stroke-width="0.9" stroke-dasharray="9 5 2 4"/>
          <!-- Engraved woodcut corner hatching & sharp age creases -->
          <g stroke="#23170d" stroke-opacity="0.22" stroke-width="0.9">
            <line x1="0" y1="54" x2="18" y2="72"/><line x1="0" y1="62" x2="10" y2="72"/>
            <line x1="6" y1="52" x2="26" y2="72"/>
            <line x1="440" y1="54" x2="422" y2="72"/><line x1="440" y1="62" x2="430" y2="72"/>
            <line x1="434" y1="52" x2="414" y2="72"/>
          </g>
          <polyline points="54,12 66,38 78,72" fill="none" stroke="#23170d" stroke-opacity="0.22" stroke-width="1.1"/>
          <polyline points="289,6 280,40 272,72" fill="none" stroke="#23170d" stroke-opacity="0.22" stroke-width="1.1"/>
          <polyline points="384,12 396,42 406,72" fill="none" stroke="#23170d" stroke-opacity="0.18" stroke-width="1"/>
          <!-- Laid paper fibers -->
          <g stroke="#23170d" stroke-opacity="0.12" stroke-width="0.8">
            <line x1="0" y1="24" x2="440" y2="24"/><line x1="0" y1="38" x2="440" y2="38"/>
            <line x1="0" y1="52" x2="440" y2="52"/>
          </g>
          <!-- Foxing ink speckles -->
          <g fill="#23170d">
            <polygon points="24,22 27,24 25,27 22,25" opacity="0.34"/>
            <rect x="33" y="29" width="2" height="2" opacity="0.26"/>
            <polygon points="82,50 86,52 84,56 80,53" opacity="0.22"/>
            <rect x="142" y="19" width="2.5" height="2.5" opacity="0.32"/>
            <polygon points="175,56 179,58 176,61 173,59" opacity="0.24"/>
            <rect x="212" y="17" width="2" height="2" opacity="0.3"/>
            <polygon points="256,47 261,49 258,53 254,50" opacity="0.2"/>
            <rect x="312" y="21" width="2.5" height="2.5" opacity="0.32"/>
            <polygon points="348,53 351,55 349,58 346,56" opacity="0.26"/>
            <rect x="407" y="23" width="3" height="2.5" opacity="0.28"/>
            <rect x="421" y="45" width="2.5" height="2.5" opacity="0.32"/>
          </g>
        </svg>`;
      return;
    }

    if (t.id === "minecraft") {
      // Soft 1.16+ Minecraft HUD right above hotbar: armor chestplates (top-left), pixel hearts (bottom-left), drumsticks (bottom-right)
      const miniArmor = (ox, filled = true) => `
        <g transform="translate(${ox},1)" shape-rendering="crispEdges">
          <rect x="1" y="1" width="3" height="2" fill="#181a18"/><rect x="7" y="1" width="3" height="2" fill="#181a18"/>
          <rect x="1" y="3" width="9" height="5" fill="#181a18"/><rect x="2" y="8" width="7" height="2" fill="#181a18"/>
          <rect x="2" y="2" width="2" height="2" fill="${filled ? "#d4d8dc" : "#3a3d3b"}"/>
          <rect x="7" y="2" width="2" height="2" fill="${filled ? "#b8bec4" : "#3a3d3b"}"/>
          <rect x="2" y="4" width="7" height="4" fill="${filled ? "#c6cbd0" : "#3a3d3b"}"/>
          <rect x="3" y="8" width="5" height="1" fill="${filled ? "#9aa1a8" : "#2b2e2c"}"/>
          ${filled ? `<rect x="2" y="3" width="2" height="3" fill="#edf1f5"/>` : ""}
        </g>`;
      const miniHeart = (ox) => `
        <g transform="translate(${ox},13)" shape-rendering="crispEdges">
          <rect x="2" y="0" width="3" height="1" fill="#141414"/><rect x="7" y="0" width="3" height="1" fill="#141414"/>
          <rect x="1" y="1" width="10" height="5" fill="#141414"/>
          <rect x="2" y="6" width="8" height="2" fill="#141414"/><rect x="4" y="8" width="4" height="2" fill="#141414"/><rect x="5" y="10" width="2" height="1" fill="#141414"/>
          <rect x="2" y="1" width="3" height="4" fill="#ee1b1b"/><rect x="7" y="1" width="3" height="4" fill="#ee1b1b"/>
          <rect x="4" y="2" width="4" height="5" fill="#ee1b1b"/>
          <rect x="2" y="5" width="2" height="1" fill="#b81414"/><rect x="8" y="5" width="2" height="1" fill="#b81414"/>
          <rect x="3" y="6" width="6" height="2" fill="#b81414"/><rect x="5" y="8" width="2" height="1" fill="#b81414"/>
          <rect x="3" y="2" width="1.5" height="1.5" fill="#ffb3b3"/>
        </g>`;
      const miniMeat = (ox) => `
        <g transform="translate(${ox},13)" shape-rendering="crispEdges">
          <rect x="1" y="5" width="4" height="5" fill="#161614"/><rect x="3" y="3" width="6" height="6" fill="#161614"/><rect x="6" y="1" width="5" height="5" fill="#161614"/>
          <rect x="2" y="6" width="2" height="3" fill="#ddd4c5"/><rect x="1" y="8" width="2" height="2" fill="#f5efe4"/>
          <rect x="4" y="4" width="4" height="4" fill="#a8592b"/><rect x="6" y="2" width="4" height="4" fill="#c2723b"/><rect x="7" y="2" width="2" height="2" fill="#df9b66"/>
        </g>`;
      let armors = "", hearts = "", meats = "";
      for (let i = 0; i < 10; i++) {
        armors += miniArmor(8 + i * 14, i < 7);
        hearts += miniHeart(8 + i * 14);
        meats += miniMeat(294 + i * 14);
      }
      host.innerHTML = `<svg viewBox="0 0 440 27" preserveAspectRatio="xMidYMax meet">${armors}${hearts}${meats}</svg>`;
      return;
    }

    // Arcane: sharp geometric runic line with low-poly crystals
    host.innerHTML = `
      <svg viewBox="0 0 440 62" preserveAspectRatio="none">
        <line x1="14" y1="5" x2="426" y2="5" stroke="var(--accent)" stroke-opacity="0.36" stroke-width="1.2" stroke-dasharray="6 6"/>
        <polygon points="14,5 20,1 26,5 20,9" fill="var(--accent)" fill-opacity="0.65"/>
        <polygon points="214,5 220,0 226,5 220,10" fill="var(--gold)" fill-opacity="0.72"/>
        <polygon points="414,5 420,1 426,5 420,9" fill="var(--accent)" fill-opacity="0.65"/>
      </svg>`;
  }

  function syncTheme() {
    const t = theme();
    FX.applyThemeToDOM(t);
    document.documentElement.dataset.decor = state.store.settings.tab_decor === false ? "off" : "on";
    bg.setConfig(t, state.store.settings.dot_intensity, state.store.settings.dot_contrast);
    renderTabBarDecor(t);
  }

  function renderCanvas3D(canvas, kind, key, yAng, pAng, t, label = null) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 100;
    const h = canvas.clientHeight || 100;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const rad = Math.min(w, h) * 0.37;
    const useSkins = state.store.settings.dice_skins !== false;
    if (kind === "die") FX.drawDie3D(ctx, key, w * 0.5, h * 0.5, rad, yAng, pAng, t, label, useSkins);
    else FX.drawIcon3D(ctx, key, w * 0.5, h * 0.5, rad, yAng, pAng, t);
  }

  function tick(ts) {
    const dt = Math.min(0.05, Math.max(0.004, (ts - lastTs) / 1000));
    lastTs = ts;
    bg.frame(dt);

    const speed = 0.85 + state.diceSpinBoost * 8.5;
    state.diceSpinBoost = Math.max(0, state.diceSpinBoost - dt * 2.4);
    yaw += dt * speed;
    pitch = 0.3 + Math.sin(ts * 0.0011) * 0.2;

    const t = theme();
    if (state.tab === "battle") {
      renderCanvas3D(document.getElementById("battle-3d"), "icon", "swords", yaw * 0.85, pitch, t);
    } else if (state.tab === "dice") {
      renderCanvas3D(document.getElementById("dice-hero-canvas"), "die", state.diceFocus, yaw, pitch, t, null);
    } else if (state.tab === "inventory") {
      const iconKey = state.invSub === "potions" ? "potion" : state.invSub === "coins" ? "coin" : state.invSub === "food" ? "food" : "backpack";
      renderCanvas3D(document.getElementById("inv-3d"), "icon", iconKey, yaw * 0.9, pitch, t);
    } else if (state.tab === "character") {
      renderCanvas3D(document.getElementById("char-3d"), "icon", FX.getClassIconKey(ch().char_class), yaw * 0.85, 0.24, t);
    } else if (state.tab === "settings") {
      renderCanvas3D(document.getElementById("style-3d"), "icon", t.icon || "crystal", yaw * 0.9, pitch, t);
    }

    const modalCanvas = document.getElementById("modal-die-canvas");
    if (modalCanvas) {
      renderCanvas3D(modalCanvas, "die", Number(modalCanvas.dataset.sides) || 20, yaw * 1.35, pitch, t);
    }
    requestAnimationFrame(tick);
  }

  // --- Modal Sheet ---
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalSheet = document.getElementById("modal-sheet");
  let rollAnimTimer = null;
  let lastShakeReroll = null;

  function closeModal() {
    clearTimeout(rollAnimTimer);
    rollAnimTimer = null;
    lastShakeReroll = null;
    modalBackdrop.classList.remove("open");
    modalSheet.dataset.kind = "";
    modalSheet.innerHTML = "";
  }
  modalBackdrop.addEventListener("click", (e) => { if (e.target === modalBackdrop) closeModal(); });

  function playScreenShake() {
    const shell = document.querySelector(".app-shell");
    if (!shell) return;
    shell.classList.remove("shake-anim");
    void shell.offsetWidth;
    shell.classList.add("shake-anim");
  }

  // --- Easter Egg: Explosive 3-Burst 3D Dice Fountain / Splash on repeated shaking ---
  let waveRaf = null;
  function launchKubekiDiceWave() {
    const canvas = document.getElementById("wave-canvas");
    if (!canvas) return;
    if (waveRaf) cancelAnimationFrame(waveRaf);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth || 390;
    const h = window.innerHeight || 800;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");

    const dieChoices = [4, 6, 8, 10, 12, 20];
    const particles = [];
    const pulses = [
      { delay: 0.0, count: 10, speedMin: 0.92, speedMax: 1.32, spread: 0.34 },
      { delay: 0.28, count: 12, speedMin: 1.05, speedMax: 1.48, spread: 0.48 },
      { delay: 0.56, count: 15, speedMin: 0.85, speedMax: 1.56, spread: 0.62 },
    ];
    for (const p of pulses) {
      for (let i = 0; i < p.count; i++) {
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * p.spread * 2;
        const spd = h * (p.speedMin + Math.random() * (p.speedMax - p.speedMin));
        const big = Math.random() < 0.26;
        particles.push({
          sides: dieChoices[Math.floor(Math.random() * dieChoices.length)],
          delay: p.delay + Math.random() * 0.08,
          spawned: false,
          x: w * (0.44 + Math.random() * 0.12),
          y: h + 24,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          rad: Math.min(w, h) * (big ? (0.072 + Math.random() * 0.028) : (0.036 + Math.random() * 0.026)),
          yaw: Math.random() * Math.PI * 2,
          pitch: Math.random() * Math.PI,
          spinY: (Math.random() < 0.5 ? -1 : 1) * (4.5 + Math.random() * 7.5),
          spinP: (Math.random() < 0.5 ? -1 : 1) * (3.0 + Math.random() * 5.5),
        });
      }
    }

    haptic([40, 220, 48, 220, 70]);
    const startTs = performance.now();
    let prevTs = startTs;
    const gravity = h * 1.95;

    const frame = (now) => {
      const dt = Math.min(0.04, Math.max(0.004, (now - prevTs) / 1000));
      prevTs = now;
      const elapsed = (now - startTs) / 1000;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const curTheme = theme();
      let alive = 0;

      for (const pt of particles) {
        if (elapsed < pt.delay) { alive++; continue; }
        if (!pt.spawned) {
          pt.spawned = true;
          pt.y = h + pt.rad * 0.6;
        }
        pt.vy += gravity * dt;
        pt.vx *= 1 - 0.18 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.yaw += pt.spinY * dt;
        pt.pitch += pt.spinP * dt;

        // Soft ricochet off side walls so the burst splashes across the whole phone screen
        if (pt.x < pt.rad * 0.6 && pt.vx < 0) { pt.x = pt.rad * 0.6; pt.vx *= -0.62; }
        if (pt.x > w - pt.rad * 0.6 && pt.vx > 0) { pt.x = w - pt.rad * 0.6; pt.vx *= -0.62; }

        if (pt.y > h + pt.rad * 2.2 && pt.vy > 0) continue;
        alive++;
        FX.drawDie3D(ctx, pt.sides, pt.x, pt.y, pt.rad, pt.yaw, pt.pitch, curTheme, null, state.store.settings.dice_skins !== false);
      }

      if (alive === 0 || elapsed > 4.2) {
        ctx.clearRect(0, 0, w, h);
        waveRaf = null;
        return;
      }
      waveRaf = requestAnimationFrame(frame);
    };
    waveRaf = requestAnimationFrame(frame);
  }

  function showRollModal({ title, total, detail, sub = "", sides = 20, crit = false, fumble = false, onReroll = null, onShakeReroll = null, fromShake = false }) {
    clearTimeout(rollAnimTimer);
    rollAnimTimer = null;
    lastShakeReroll = onShakeReroll || onReroll || null;
    state.diceSpinBoost = fromShake ? 1.85 : 1.0;
    state.rollHistory.unshift({ title, total, detail });
    if (state.rollHistory.length > 8) state.rollHistory.pop();

    const badge = crit ? "КРИТ 20" : fumble ? "ПРОВАЛ 1" : sub;
    modalSheet.dataset.kind = "roll";
    modalSheet.innerHTML = `
      <div style="font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--text-muted)">${esc(title)}</div>
      <canvas id="modal-die-canvas" data-sides="${sides}" style="width:88px;height:88px"></canvas>
      <div id="roll-val" class="roll-big ${fromShake ? "tumbling" : (fumble ? "roll-fumble" : "")}">${fromShake ? String(R.rollDie(Math.max(4, sides))) : esc(String(total))}</div>
      <div id="roll-det" style="font-size:13px;font-weight:700">${fromShake ? "Бросаем..." : esc(detail)}</div>
      <div id="roll-bdg" style="font-size:11px;font-weight:900;letter-spacing:.1em;min-height:15px;color:${fumble ? "var(--red)" : "var(--gold)"}">${fromShake ? "" : esc(badge)}</div>
      <div class="sheet-actions ${onReroll ? "" : "single"}">
        ${onReroll ? `<button id="modal-reroll" class="btn btn-solid" type="button">↻ Ещё</button>` : ""}
        <button id="modal-close" class="btn" type="button">ОК</button>
      </div>
    `;
    modalBackdrop.classList.add("open");
    document.getElementById("modal-close").onclick = closeModal;
    if (onReroll) document.getElementById("modal-reroll").onclick = () => { haptic(12); onReroll(); };
    if (state.tab === "dice") renderDice();

    if (fromShake) {
      playScreenShake();
      haptic([28, 42, 22, 42, 34]);
      let step = 0;
      const maxSteps = 5;
      const tickAnim = () => {
        const valEl = document.getElementById("roll-val");
        if (!valEl) return;
        step++;
        if (step < maxSteps) {
          valEl.textContent = String(R.rollDie(Math.max(4, sides)));
          rollAnimTimer = setTimeout(tickAnim, 46);
        } else {
          valEl.textContent = String(total);
          valEl.classList.remove("tumbling");
          if (fumble) valEl.classList.add("roll-fumble");
          valEl.classList.add("roll-pop");
          const detEl = document.getElementById("roll-det");
          if (detEl) detEl.textContent = detail;
          const bdgEl = document.getElementById("roll-bdg");
          if (bdgEl) bdgEl.textContent = badge;
          haptic(crit ? [35, 30, 50] : fumble ? [55, 25, 55] : 26);
        }
      };
      rollAnimTimer = setTimeout(tickAnim, 46);
    } else {
      haptic(crit ? [20, 25, 25] : fumble ? [40, 20, 40] : 16);
    }
  }

  function doD20Check(title, bonus, fromShake = false) {
    const run = (shakeFlag = false) => {
      const res = R.rollD20(bonus, state.diceMode);
      const tag = state.diceMode === "adv" ? "ПРЕИМ " : state.diceMode === "dis" ? "ПОМЕХА " : "";
      const rolls = res.rolls.length > 1 ? `[${res.rolls.join("/")}]→${res.natural}` : `${res.natural}`;
      showRollModal({
        title, total: res.total, detail: `${tag}d20(${rolls}) ${R.formatMod(bonus)}`,
        sides: 20, crit: res.crit, fumble: res.fumble,
        onReroll: () => run(false),
        onShakeReroll: () => run(true),
        fromShake: shakeFlag,
      });
    };
    run(fromShake);
  }

  // --- Personal & Custom (HB) Weapons, Spells & Quick-Roll Helpers ---
  function allSpells() {
    const custom = Array.isArray(state.store.custom_spells) ? state.store.custom_spells : [];
    return custom.length ? [...custom, ...C.SPELLS] : C.SPELLS;
  }

  function allWeapons() {
    const custom = Array.isArray(state.store.custom_weapons) ? state.store.custom_weapons : [];
    return custom.length ? [...custom, ...C.WEAPONS] : C.WEAPONS;
  }

  function findSpell(id) {
    return allSpells().find((sp) => sp.id === id) || null;
  }

  function findWeapon(id) {
    return allWeapons().find((w) => w.id === id) || null;
  }

  function ensureLoadout(c) {
    if (!Array.isArray(state.store.custom_spells)) state.store.custom_spells = [];
    if (!Array.isArray(state.store.custom_weapons)) state.store.custom_weapons = [];
    if (!Array.isArray(c.prepared_spells)) c.prepared_spells = [];
    if (!Array.isArray(c.my_weapons)) c.my_weapons = [];
    const weapons = allWeapons();
    if (c.active_weapon_id && !weapons.some((w) => w.id === c.active_weapon_id)) {
      c.active_weapon_id = c.my_weapons[0] || null;
    }
    if (!c.active_weapon_id && c.my_weapons.length > 0) {
      c.active_weapon_id = c.my_weapons[0];
    }
  }

  function getWeaponMod(w, c) {
    if (!w || w.stat === "NONE") return 0;
    const strMod = R.statMod(c.stats.STR);
    const dexMod = R.statMod(c.stats.DEX);
    if (w.stat === "DEX") return dexMod;
    if (w.stat === "FIN") return Math.max(strMod, dexMod);
    if (w.stat === "INT") return R.statMod(c.stats.INT);
    if (w.stat === "WIS") return R.statMod(c.stats.WIS);
    if (w.stat === "CHA") return R.statMod(c.stats.CHA);
    return strMod;
  }

  function getWeaponBonus(w) {
    return (w && Number(w.bonus)) || 0;
  }

  function getWeaponAtkBonus(w, c) {
    return getWeaponMod(w, c) + R.profBonus(c.level) + getWeaponBonus(w);
  }

  function getWeaponDmgBonus(w, c) {
    return getWeaponMod(w, c) + getWeaponBonus(w);
  }

  function hasWeaponDamage(w) {
    if (!w) return false;
    return Boolean(w.dice || C.parseFormula(w.dmg) || w.dmg === "1");
  }

  function getActiveWeapon(c) {
    ensureLoadout(c);
    if (!c.active_weapon_id) return null;
    return findWeapon(c.active_weapon_id);
  }

  function toggleMyWeapon(id) {
    const c = ch();
    ensureLoadout(c);
    const idx = c.my_weapons.indexOf(id);
    if (idx >= 0) {
      c.my_weapons.splice(idx, 1);
      if (c.active_weapon_id === id) c.active_weapon_id = c.my_weapons[0] || null;
    } else {
      c.my_weapons.push(id);
      if (!c.active_weapon_id) c.active_weapon_id = id;
    }
    haptic(10); persist(); renderAll();
  }

  function setQuickWeapon(id) {
    const c = ch();
    ensureLoadout(c);
    if (!findWeapon(id)) return;
    if (!c.my_weapons.includes(id)) c.my_weapons.push(id);
    c.active_weapon_id = id;
    haptic(12); persist(); renderAll();
  }

  function toggleMySpell(id) {
    const c = ch();
    ensureLoadout(c);
    const idx = c.prepared_spells.indexOf(id);
    if (idx >= 0) c.prepared_spells.splice(idx, 1);
    else c.prepared_spells.push(id);
    haptic(10); persist(); renderAll();
  }

  function rollWeaponAttack(w, c) {
    if (!w) return;
    doD20Check(`Атака: ${w.name}`, getWeaponAtkBonus(w, c));
  }

  function rollWeaponDamage(w, c) {
    if (!w) return;
    const mod = getWeaponDmgBonus(w, c);
    const parsed = w.dice ? { pool: w.dice, bonus: 0 } : C.parseFormula(w.dmg);
    if (parsed) {
      const totalMod = mod + (parsed.bonus || 0);
      const run = () => {
        const res = R.rollPool(parsed.pool, totalMod);
        const detail = res.parts.map((p) => `d${p.sides}[${p.rolls.join(",")}]`).join(" ") + (totalMod ? ` ${R.formatMod(totalMod)}` : "") + ` (${w.dtype})`;
        showRollModal({ title: `Урон: ${w.name}`, total: Math.max(1, res.total), detail, sides: res.maxSides, onReroll: run });
      };
      run();
    } else if (w.dmg === "1") {
      showRollModal({ title: `Урон: ${w.name}`, total: Math.max(1, 1 + mod), detail: `1${mod ? ` ${R.formatMod(mod)}` : ""} (${w.dtype})`, sides: 4 });
    }
  }

  function rollSpellByObj(sp) {
    const parsed = sp && C.parseFormula(sp.roll);
    if (!parsed) return;
    const run = () => {
      const res = R.rollPool(parsed.pool, parsed.bonus);
      const detail = res.parts.map((p) => `d${p.sides}[${p.rolls.join(",")}]`).join(" ") + (parsed.bonus ? ` ${R.formatMod(parsed.bonus)}` : "");
      showRollModal({ title: sp.name, total: res.total, detail, sides: res.maxSides, onReroll: run });
    };
    run();
  }

  // --- Custom (HB) Spell Editor Modal ---
  function openCustomSpellModal(existing = null) {
    const c = ch();
    ensureLoadout(c);
    const isEdit = Boolean(existing);
    const schools = ["Воплощение", "Ограждение", "Вызов", "Прорицание", "Очарование", "Иллюзия", "Некромантия", "Преобразование"];
    let conc = isEdit ? Boolean(existing.conc) : false;
    let addToMine = !isEdit;

    const draw = () => {
      modalSheet.innerHTML = `
        <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">${isEdit ? "Редактировать заклинание (HB)" : "Своё заклинание (HB)"}</div>
        <div class="hb-form">
          <div class="in-cell">
            <label>Название</label>
            <input id="csp-name" type="text" maxlength="48" placeholder="Например: Огненный рой" value="${esc(isEdit ? existing.name : "")}">
          </div>
          <div class="hb-grid-2">
            <div class="in-cell">
              <label>Круг</label>
              <select id="csp-lvl">
                <option value="0" ${(isEdit ? existing.level : 1) === 0 ? "selected" : ""}>Заговор (0)</option>
                ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<option value="${n}" ${(isEdit ? existing.level : 1) === n ? "selected" : ""}>${n} круг</option>`).join("")}
              </select>
            </div>
            <div class="in-cell">
              <label>Школа</label>
              <select id="csp-sch">
                ${schools.map((sc) => `<option value="${sc}" ${(isEdit ? existing.school : schools[0]) === sc ? "selected" : ""}>${sc}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="hb-grid-2">
            <div class="in-cell">
              <label>Время накладывания</label>
              <input id="csp-time" type="text" maxlength="32" placeholder="1 действие" value="${esc(isEdit ? existing.castTime : "1 действие")}">
            </div>
            <div class="in-cell">
              <label>Дистанция</label>
              <input id="csp-rng" type="text" maxlength="32" placeholder="60 фт" value="${esc(isEdit ? existing.range : "60 фт")}">
            </div>
          </div>
          <div class="hb-grid-2">
            <div class="in-cell">
              <label>Компоненты</label>
              <input id="csp-comp" type="text" maxlength="24" placeholder="В, С" value="${esc(isEdit ? existing.comp : "В, С")}">
            </div>
            <div class="in-cell">
              <label>Длительность</label>
              <input id="csp-dur" type="text" maxlength="32" placeholder="Мгновенная" value="${esc(isEdit ? existing.duration : "Мгновенная")}">
            </div>
          </div>
          <div class="hb-grid-2">
            <div class="in-cell">
              <label>Бросок (необяз.)</label>
              <input id="csp-roll" type="text" maxlength="24" placeholder="Напр: 3d6 или 2к8+4" value="${esc(isEdit && existing.roll ? existing.roll : "")}">
            </div>
            <div class="in-cell">
              <label>Концентрация</label>
              <button id="csp-conc" class="btn btn-sm ${conc ? "btn-gold" : "btn-bare"}" type="button" style="height:33px">${conc ? "Да (Конц.)" : "Нет"}</button>
            </div>
          </div>
          <div class="in-cell">
            <label>Описание</label>
            <textarea id="csp-desc" rows="3" maxlength="500" placeholder="Опиши эффект, спасброски и усиление на высших кругах...">${esc(isEdit ? existing.desc : "")}</textarea>
          </div>
          ${!isEdit ? `
            <button id="csp-mine" class="btn btn-sm ${addToMine ? "btn-green" : "btn-bare"}" type="button" style="width:100%">
              ${addToMine ? "★ Сразу добавить в «Мои заклинания»" : "☆ Только в общий список"}
            </button>` : ""}
        </div>
        <div class="sheet-actions">
          ${isEdit
            ? `<button id="csp-del" class="btn btn-red" type="button">Удалить</button>`
            : `<button id="csp-cancel" class="btn btn-bare" type="button">Отмена</button>`}
          <button id="csp-save" class="btn btn-solid" type="button">${isEdit ? "Сохранить" : "Создать"}</button>
        </div>
      `;

      document.getElementById("csp-conc").onclick = () => {
        conc = !conc;
        const btn = document.getElementById("csp-conc");
        btn.className = `btn btn-sm ${conc ? "btn-gold" : "btn-bare"}`;
        btn.textContent = conc ? "Да (Конц.)" : "Нет";
        haptic(8);
      };
      const mineBtn = document.getElementById("csp-mine");
      if (mineBtn) {
        mineBtn.onclick = () => {
          addToMine = !addToMine;
          mineBtn.className = `btn btn-sm ${addToMine ? "btn-green" : "btn-bare"}`;
          mineBtn.textContent = addToMine ? "★ Сразу добавить в «Мои заклинания»" : "☆ Только в общий список";
          haptic(8);
        };
      }
      const cancelBtn = document.getElementById("csp-cancel");
      if (cancelBtn) cancelBtn.onclick = closeModal;
      const delBtn = document.getElementById("csp-del");
      if (delBtn) {
        delBtn.onclick = () => {
          state.store.custom_spells = state.store.custom_spells.filter((x) => x.id !== existing.id);
          state.store.slots.forEach((sl) => {
            if (Array.isArray(sl.prepared_spells)) sl.prepared_spells = sl.prepared_spells.filter((id) => id !== existing.id);
          });
          haptic(14); persist(); closeModal(); renderAll();
          showToast(`Удалено «${existing.name}»`);
        };
      }
      document.getElementById("csp-save").onclick = () => {
        const name = document.getElementById("csp-name").value.trim();
        if (!name) { showToast("Впиши название заклинания"); return; }
        const rawRoll = document.getElementById("csp-roll").value.trim();
        if (rawRoll && !C.parseFormula(rawRoll)) {
          showToast("Неверный формат броска (напр. 3d6)");
          return;
        }
        const clsList = isEdit && Array.isArray(existing.classes) && existing.classes.length
          ? existing.classes
          : [...new Set([c.char_class, "Свой"])];
        const obj = {
          id: isEdit ? existing.id : `hb_sp_${Date.now()}`,
          name,
          level: Number(document.getElementById("csp-lvl").value) || 0,
          school: document.getElementById("csp-sch").value || "Воплощение",
          castTime: document.getElementById("csp-time").value.trim() || "1 действие",
          range: document.getElementById("csp-rng").value.trim() || "60 фт",
          comp: document.getElementById("csp-comp").value.trim() || "В, С",
          duration: document.getElementById("csp-dur").value.trim() || "Мгновенная",
          conc,
          classes: clsList,
          roll: rawRoll || null,
          desc: document.getElementById("csp-desc").value.trim() || "—",
          source: "HB",
          custom: true,
        };
        if (isEdit) {
          const i = state.store.custom_spells.findIndex((x) => x.id === existing.id);
          if (i >= 0) state.store.custom_spells[i] = obj;
          else state.store.custom_spells.unshift(obj);
        } else {
          state.store.custom_spells.unshift(obj);
          if (addToMine && !c.prepared_spells.includes(obj.id)) c.prepared_spells.push(obj.id);
        }
        haptic(14); persist(); closeModal(); renderAll();
        showToast(isEdit ? `Сохранено «${obj.name}»` : `Создано «${obj.name}»`);
      };
    };
    draw();
    modalBackdrop.classList.add("open");
  }

  // --- Custom (HB) Weapon Editor Modal ---
  function openCustomWeaponModal(existing = null) {
    const c = ch();
    ensureLoadout(c);
    const isEdit = Boolean(existing);
    const cats = ["Воин. рук.", "Прост. рук.", "Воин. дальн.", "Прост. дальн.", "Огнестрел", "Особое"];
    const stats = [
      ["STR", "Сила (СИЛ)"],
      ["DEX", "Ловкость (ЛОВ)"],
      ["FIN", "Фехт. (СИЛ/ЛОВ)"],
      ["INT", "Интеллект (ИНТ)"],
      ["WIS", "Мудрость (МДР)"],
      ["CHA", "Харизма (ХАР)"],
      ["NONE", "Без мод."],
    ];
    let setActive = !isEdit;

    const draw = () => {
      modalSheet.innerHTML = `
        <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">${isEdit ? "Редактировать оружие (HB)" : "Своё оружие (HB)"}</div>
        <div class="hb-form">
          <div class="in-cell">
            <label>Название</label>
            <input id="cwp-name" type="text" maxlength="44" placeholder="Например: Клинок Заката" value="${esc(isEdit ? existing.name : "")}">
          </div>
          <div class="hb-grid-2">
            <div class="in-cell">
              <label>Урон (кости)</label>
              <input id="cwp-dmg" type="text" maxlength="24" placeholder="1d8 или 2к6" value="${esc(isEdit ? existing.dmg : "1d8")}">
            </div>
            <div class="in-cell">
              <label>Тип урона</label>
              <input id="cwp-dtype" type="text" maxlength="24" placeholder="рубящий" value="${esc(isEdit ? existing.dtype : "рубящий")}">
            </div>
          </div>
          <div class="hb-grid-2">
            <div class="in-cell">
              <label>Хар-ка атаки</label>
              <select id="cwp-stat">
                ${stats.map(([id, lbl]) => `<option value="${id}" ${(isEdit ? existing.stat : "STR") === id ? "selected" : ""}>${lbl}</option>`).join("")}
              </select>
            </div>
            <div class="in-cell">
              <label>Маг. бонус (+N)</label>
              <input id="cwp-bonus" type="number" min="-5" max="10" value="${isEdit ? (Number(existing.bonus) || 0) : 0}">
            </div>
          </div>
          <div class="hb-grid-2">
            <div class="in-cell">
              <label>Категория</label>
              <select id="cwp-cat">
                ${cats.map((x) => `<option value="${x}" ${(isEdit ? existing.cat : cats[0]) === x ? "selected" : ""}>${x}</option>`).join("")}
              </select>
            </div>
            <div class="in-cell">
              <label>Вес</label>
              <input id="cwp-wgt" type="text" maxlength="16" placeholder="3 фнт" value="${esc(isEdit ? existing.weight : "3 фнт")}">
            </div>
          </div>
          <div class="in-cell">
            <label>Свойства / эффекты</label>
            <textarea id="cwp-props" rows="2" maxlength="240" placeholder="Например: Фехтовальное, +1d4 огнём при крите...">${esc(isEdit && existing.props !== "—" ? existing.props : "")}</textarea>
          </div>
          ${!isEdit ? `
            <button id="cwp-act" class="btn btn-sm ${setActive ? "btn-green" : "btn-bare"}" type="button" style="width:100%">
              ${setActive ? "⚡ Сразу выбрать для быстрых бросков" : "☆ Только в общий список"}
            </button>` : ""}
        </div>
        <div class="sheet-actions">
          ${isEdit
            ? `<button id="cwp-del" class="btn btn-red" type="button">Удалить</button>`
            : `<button id="cwp-cancel" class="btn btn-bare" type="button">Отмена</button>`}
          <button id="cwp-save" class="btn btn-solid" type="button">${isEdit ? "Сохранить" : "Создать"}</button>
        </div>
      `;

      const actBtn = document.getElementById("cwp-act");
      if (actBtn) {
        actBtn.onclick = () => {
          setActive = !setActive;
          actBtn.className = `btn btn-sm ${setActive ? "btn-green" : "btn-bare"}`;
          actBtn.textContent = setActive ? "⚡ Сразу выбрать для быстрых бросков" : "☆ Только в общий список";
          haptic(8);
        };
      }
      const cancelBtn = document.getElementById("cwp-cancel");
      if (cancelBtn) cancelBtn.onclick = closeModal;
      const delBtn = document.getElementById("cwp-del");
      if (delBtn) {
        delBtn.onclick = () => {
          state.store.custom_weapons = state.store.custom_weapons.filter((x) => x.id !== existing.id);
          state.store.slots.forEach((sl) => {
            if (Array.isArray(sl.my_weapons)) sl.my_weapons = sl.my_weapons.filter((id) => id !== existing.id);
            if (sl.active_weapon_id === existing.id) sl.active_weapon_id = (sl.my_weapons && sl.my_weapons[0]) || null;
          });
          haptic(14); persist(); closeModal(); renderAll();
          showToast(`Удалено «${existing.name}»`);
        };
      }
      document.getElementById("cwp-save").onclick = () => {
        const name = document.getElementById("cwp-name").value.trim();
        if (!name) { showToast("Впиши название оружия"); return; }
        const dmgStr = document.getElementById("cwp-dmg").value.trim() || "—";
        const parsed = dmgStr !== "—" && dmgStr !== "1" ? C.parseFormula(dmgStr) : null;
        if (dmgStr !== "—" && dmgStr !== "1" && !parsed) {
          showToast("Неверный формат урона (напр. 1d8)");
          return;
        }
        const bonus = Math.max(-5, Math.min(10, Number(document.getElementById("cwp-bonus").value) || 0));
        const obj = {
          id: isEdit ? existing.id : `hb_wp_${Date.now()}`,
          name,
          cat: document.getElementById("cwp-cat").value || "Особое",
          src: "HB",
          dmg: dmgStr,
          dice: parsed && !parsed.bonus ? parsed.pool : null,
          bonus,
          dtype: document.getElementById("cwp-dtype").value.trim() || "рубящий",
          props: document.getElementById("cwp-props").value.trim() || "—",
          weight: document.getElementById("cwp-wgt").value.trim() || "—",
          cost: "—",
          stat: document.getElementById("cwp-stat").value || "STR",
          custom: true,
        };
        if (isEdit) {
          const i = state.store.custom_weapons.findIndex((x) => x.id === existing.id);
          if (i >= 0) state.store.custom_weapons[i] = obj;
          else state.store.custom_weapons.unshift(obj);
        } else {
          state.store.custom_weapons.unshift(obj);
          if (setActive) {
            if (!c.my_weapons.includes(obj.id)) c.my_weapons.push(obj.id);
            c.active_weapon_id = obj.id;
          }
        }
        haptic(14); persist(); closeModal(); renderAll();
        showToast(isEdit ? `Сохранено «${obj.name}»` : `Создано «${obj.name}»`);
      };
    };
    draw();
    modalBackdrop.classList.add("open");
  }

  function openWeaponPickerModal() {
    const c = ch();
    ensureLoadout(c);
    let q = "";
    const draw = () => {
      const ql = q.trim().toLowerCase();
      const weapons = allWeapons();
      const mine = c.my_weapons.map((id) => findWeapon(id)).filter(Boolean);
      const filtered = weapons.filter((w) => !ql || w.name.toLowerCase().includes(ql) || w.cat.toLowerCase().includes(ql) || w.props.toLowerCase().includes(ql) || (w.src || "").toLowerCase().includes(ql));
      modalSheet.innerHTML = `
        <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Личное оружие и быстрый бросок</div>
        <div class="search-bar" style="width:100%">
          <input id="wp-search" type="text" placeholder="Найти оружие..." value="${esc(q)}">
          <button id="wp-new-hb" class="btn btn-sm btn-cyan" type="button">+ Своё</button>
        </div>
        ${mine.length > 0 ? `
          <div class="flt-section">
            <div class="flt-lbl">★ Моё оружие (${mine.length}) — тап для быстрых бросков</div>
            <div class="qw-pills">
              ${mine.map((w) => `<button class="qw-pill ${c.active_weapon_id === w.id ? "active" : ""}" data-wp-act="${w.id}" type="button">${c.active_weapon_id === w.id ? "⚡ " : ""}${esc(w.name)}</button>`).join("")}
            </div>
          </div>` : ""}
        <div class="picker-list">
          ${filtered.map((w) => {
            const isMine = c.my_weapons.includes(w.id);
            const isAct = c.active_weapon_id === w.id;
            return `
              <div class="picker-row ${isAct ? "active" : ""}">
                <div class="picker-main" data-wp-pick="${w.id}">
                  <div style="font-size:13px;font-weight:700">${isAct ? "⚡ " : ""}${esc(w.name)}${w.bonus ? ` ${R.formatMod(w.bonus)}` : ""}</div>
                  <div style="font-size:10px;color:var(--text-muted)">${esc(w.dmg)} ${esc(w.dtype)} · ${esc(w.cat)} · ${esc(w.src || "PHB")}</div>
                </div>
                <button class="btn btn-sm ${isMine ? "btn-gold" : "btn-bare"}" data-wp-star="${w.id}" type="button" style="padding:4px 9px">${isMine ? "★" : "☆"}</button>
              </div>
            `;
          }).join("")}
        </div>
        <div class="sheet-actions">
          <button id="wp-gear" class="btn btn-bare" type="button">Справочник</button>
          <button id="wp-ok" class="btn btn-solid" type="button">Готово</button>
        </div>
      `;
      const sr = document.getElementById("wp-search");
      sr.oninput = (e) => {
        const pos = e.target.selectionStart;
        q = e.target.value;
        draw();
        const nxt = document.getElementById("wp-search");
        if (nxt) { nxt.focus(); nxt.setSelectionRange(pos, pos); }
      };
      document.getElementById("wp-new-hb").onclick = () => openCustomWeaponModal(null);
      modalSheet.querySelectorAll("[data-wp-act]").forEach((b) => {
        b.onclick = () => { setQuickWeapon(b.dataset.wpAct); draw(); showToast("Выбрано для быстрых бросков"); };
      });
      modalSheet.querySelectorAll("[data-wp-pick]").forEach((el) => {
        el.onclick = () => { setQuickWeapon(el.dataset.wpPick); closeModal(); showToast("Оружие выбрано для быстрых бросков"); };
      });
      modalSheet.querySelectorAll("[data-wp-star]").forEach((b) => {
        b.onclick = () => { toggleMyWeapon(b.dataset.wpStar); draw(); };
      });
      document.getElementById("wp-gear").onclick = () => { closeModal(); state.gearSub = "weapons"; switchTab("gear"); };
      document.getElementById("wp-ok").onclick = closeModal;
    };
    draw();
    modalBackdrop.classList.add("open");
  }

  function openSpellPickerModal() {
    const c = ch();
    ensureLoadout(c);
    let q = "";
    const spellsAll = allSpells();
    let onlyCls = Boolean(spellsAll.some((sp) => sp.classes.includes(c.char_class)));
    const draw = () => {
      const ql = q.trim().toLowerCase();
      const spells = allSpells();
      const mine = c.prepared_spells.map((id) => findSpell(id)).filter(Boolean);
      const filtered = spells.filter((sp) => {
        if (onlyCls && !sp.custom && !sp.classes.includes(c.char_class)) return false;
        if (ql && !sp.name.toLowerCase().includes(ql) && !sp.school.toLowerCase().includes(ql) && !(sp.source || "").toLowerCase().includes(ql)) return false;
        return true;
      }).sort((a, b) => (a.custom === b.custom ? 0 : a.custom ? -1 : 1) || (a.level - b.level) || a.name.localeCompare(b.name, "ru"));
      const shown = filtered.slice(0, 60);
      modalSheet.innerHTML = `
        <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Выбор личных заклинаний</div>
        <div class="search-bar" style="width:100%">
          <input id="sp-search" type="text" placeholder="Найти заклинание..." value="${esc(q)}">
          <button id="sp-cls-btn" class="btn btn-sm ${onlyCls ? "btn-solid" : "btn-bare"}" type="button">${onlyCls ? esc(c.char_class) : "Все"}</button>
          <button id="sp-new-hb" class="btn btn-sm btn-cyan" type="button">+ Своё</button>
        </div>
        ${mine.length > 0 ? `
          <div class="flt-section">
            <div class="flt-lbl">★ Выбрано (${mine.length}) — тап чтобы убрать</div>
            <div class="qw-pills">
              ${mine.map((sp) => `<button class="qw-pill active" data-sp-rm="${sp.id}" type="button">${esc(sp.name)} ✕</button>`).join("")}
            </div>
          </div>` : ""}
        <div class="picker-list">
          ${shown.length === 0
            ? `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:12px">Ничего не найдено</div>`
            : shown.map((sp) => {
                const isMine = c.prepared_spells.includes(sp.id);
                return `
                  <div class="picker-row ${isMine ? "active" : ""}">
                    <div class="picker-main" data-sp-tog="${sp.id}">
                      <div style="font-size:13px;font-weight:700">${esc(sp.name)}${sp.custom ? ` <span class="tag-mini tag-hb">HB</span>` : ""}</div>
                      <div style="font-size:10px;color:var(--text-muted)">${sp.level === 0 ? "Заговор" : `${sp.level} кр`} · ${esc(sp.school)} · ${esc(sp.comp)}${sp.roll ? ` · ${esc(sp.roll)}` : ""}</div>
                    </div>
                    <button class="btn btn-sm ${isMine ? "btn-gold" : "btn-bare"}" data-sp-tog="${sp.id}" type="button" style="padding:4px 9px">${isMine ? "★" : "☆"}</button>
                  </div>
                `;
              }).join("")}
          ${filtered.length > shown.length ? `<div style="font-size:11px;color:var(--text-muted);text-align:center;padding:4px">Показано ${shown.length} из ${filtered.length} — уточни поиск</div>` : ""}
        </div>
        <div class="sheet-actions">
          <button id="sp-gear" class="btn btn-bare" type="button">Справочник</button>
          <button id="sp-ok" class="btn btn-solid" type="button">Готово</button>
        </div>
      `;
      const sr = document.getElementById("sp-search");
      sr.oninput = (e) => {
        const pos = e.target.selectionStart;
        q = e.target.value;
        draw();
        const nxt = document.getElementById("sp-search");
        if (nxt) { nxt.focus(); nxt.setSelectionRange(pos, pos); }
      };
      document.getElementById("sp-cls-btn").onclick = () => { onlyCls = !onlyCls; haptic(8); draw(); };
      document.getElementById("sp-new-hb").onclick = () => openCustomSpellModal(null);
      modalSheet.querySelectorAll("[data-sp-rm]").forEach((b) => {
        b.onclick = () => { toggleMySpell(b.dataset.spRm); draw(); };
      });
      modalSheet.querySelectorAll("[data-sp-tog]").forEach((el) => {
        el.onclick = () => { toggleMySpell(el.dataset.spTog); draw(); };
      });
      document.getElementById("sp-gear").onclick = () => { closeModal(); state.gearSub = "spells"; switchTab("gear"); };
      document.getElementById("sp-ok").onclick = closeModal;
    };
    draw();
    modalBackdrop.classList.add("open");
  }

  function applyHpDelta(delta) {
    const c = ch();
    if (delta < 0) {
      let dmg = -delta;
      if (c.hp_temp > 0) {
        const ab = Math.min(c.hp_temp, dmg);
        c.hp_temp -= ab;
        dmg -= ab;
      }
      c.hp_current = Math.max(0, c.hp_current - dmg);
    } else if (delta > 0) {
      c.hp_current = Math.min(c.hp_max, c.hp_current + delta);
      if (c.hp_current > 0) c.death_saves = { success: 0, fail: 0 };
    }
    haptic(14); persist(); renderAll();
  }

  function openHpModal() {
    const c = ch();
    let targetHp = c.hp_current;
    const draw = () => {
      const delta = targetHp - c.hp_current;
      const col = delta > 0 ? "var(--green)" : delta < 0 ? "var(--red)" : "var(--text-main)";
      const pct = c.hp_max > 0 ? Math.round((targetHp / c.hp_max) * 100) : 0;
      const fillCol = pct <= 25 ? "var(--red)" : pct <= 55 ? "var(--gold)" : "var(--green)";
      modalSheet.innerHTML = `
        <div style="font-size:10px;font-weight:800;letter-spacing:.14em;color:var(--text-muted)">ИЗМЕНИТЬ ХП</div>
        <div style="font-size:34px;font-weight:900">${c.hp_current} → <span id="m-hp-next" style="color:${col}">${targetHp}</span> <span style="font-size:15px;color:var(--text-muted)">/${c.hp_max}</span></div>
        <input id="m-hp-sl" class="hp-range" type="range" min="0" max="${c.hp_max}" value="${targetHp}" style="width:100%;--hp-pct:${pct}%;--hp-fill:${fillCol}">
        <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:5px;width:100%">
          <button class="btn btn-sm btn-red" data-s="-10">−10</button>
          <button class="btn btn-sm btn-red" data-s="-5">−5</button>
          <button class="btn btn-sm btn-red" data-s="-1">−1</button>
          <button class="btn btn-sm btn-green" data-s="1">+1</button>
          <button class="btn btn-sm btn-green" data-s="5">+5</button>
          <button class="btn btn-sm btn-green" data-s="10">+10</button>
        </div>
        <div class="flat-row" style="width:100%;border-top:1px dashed var(--border);margin-top:4px;padding-top:8px">
          <span style="font-size:11px;font-weight:800;color:var(--cyan)">ВР. ХП: ${c.hp_temp}</span>
          <div style="display:flex;gap:5px">
            <button class="btn btn-sm btn-bare" id="tm-m">−1</button>
            <button class="btn btn-sm btn-cyan" id="tm-1">+1</button>
            <button class="btn btn-sm btn-cyan" id="tm-5">+5</button>
          </div>
        </div>
        <div class="sheet-actions">
          <button id="hp-pot" class="btn btn-gold" type="button">Зелье</button>
          <button id="hp-ok" class="btn btn-solid" type="button">${delta === 0 ? "Закрыть" : "ОК"}</button>
        </div>
      `;
      const sl = document.getElementById("m-hp-sl");
      sl.oninput = () => {
        targetHp = Number(sl.value);
        const nxt = document.getElementById("m-hp-next");
        const okBtn = document.getElementById("hp-ok");
        const d = targetHp - c.hp_current;
        const p = c.hp_max > 0 ? Math.round((targetHp / c.hp_max) * 100) : 0;
        const fc = p <= 25 ? "var(--red)" : p <= 55 ? "var(--gold)" : "var(--green)";
        sl.style.setProperty("--hp-pct", `${p}%`);
        sl.style.setProperty("--hp-fill", fc);
        nxt.textContent = String(targetHp);
        nxt.style.color = d > 0 ? "var(--green)" : d < 0 ? "var(--red)" : "var(--text-main)";
        okBtn.textContent = d === 0 ? "Закрыть" : "ОК";
      };
      modalSheet.querySelectorAll("[data-s]").forEach((b) => {
        b.onclick = () => { haptic(8); targetHp = Math.max(0, Math.min(c.hp_max, targetHp + Number(b.dataset.s))); draw(); };
      });
      document.getElementById("tm-m").onclick = () => { c.hp_temp = Math.max(0, c.hp_temp - 1); persist(); renderAll(); draw(); };
      document.getElementById("tm-1").onclick = () => { c.hp_temp += 1; persist(); renderAll(); draw(); };
      document.getElementById("tm-5").onclick = () => { c.hp_temp += 5; persist(); renderAll(); draw(); };
      document.getElementById("hp-pot").onclick = () => { closeModal(); openQuickPotionModal(); };
      document.getElementById("hp-ok").onclick = () => {
        if (targetHp !== c.hp_current) {
          c.hp_current = targetHp;
          if (c.hp_current > 0) c.death_saves = { success: 0, fail: 0 };
          haptic(14); persist(); renderAll();
        }
        closeModal();
      };
    };
    draw();
    modalBackdrop.classList.add("open");
  }

  function drinkPotion(pid) {
    const c = ch();
    const p = R.HEALING_POTIONS.find((x) => x.id === pid);
    if (!p || (c.potions[pid] || 0) <= 0) {
      showToast("Нет зелий — добавь в Сумке");
      return;
    }
    c.potions[pid] -= 1;
    const rolls = Array.from({ length: p.count }, () => R.rollDie(p.sides));
    const healed = rolls.reduce((a, b) => a + b, 0) + p.flat;
    applyHpDelta(healed);
    showRollModal({
      title: `${p.shortName} (${p.count}d${p.sides}+${p.flat})`,
      total: `+${healed}`,
      detail: `d4:[${rolls.join(",")}] + ${p.flat}`,
      sub: `ХП ${c.hp_current}/${c.hp_max} · ост.${c.potions[pid]}`,
      sides: 4,
    });
  }

  function openQuickPotionModal() {
    const c = ch();
    modalSheet.innerHTML = `
      <div style="font-size:10px;font-weight:800;letter-spacing:.14em;color:var(--text-muted)">ВЫПИТЬ ЗЕЛЬЕ</div>
      <div class="flat-list" style="width:100%">
        ${R.HEALING_POTIONS.map((p) => {
          const q = c.potions[p.id] || 0;
          return `
            <div class="flat-row">
              <div style="text-align:left">
                <div style="font-size:13px;font-weight:800">${p.shortName} <span style="color:var(--green)">${p.count}d${p.sides}+${p.flat}</span></div>
              </div>
              <button class="btn btn-sm ${q > 0 ? "btn-green" : "btn-bare"}" data-drk="${p.id}">${q} ШТ</button>
            </div>
          `;
        }).join("")}
      </div>
      <div class="sheet-actions single"><button id="qp-x" class="btn btn-bare" type="button">Отмена</button></div>
    `;
    modalBackdrop.classList.add("open");
    modalSheet.querySelectorAll("[data-drk]").forEach((b) => { b.onclick = () => { closeModal(); drinkPotion(b.dataset.drk); }; });
    document.getElementById("qp-x").onclick = closeModal;
  }

  function confirmLongRest() {
    modalSheet.innerHTML = `
      <div style="font-size:14px;font-weight:900;letter-spacing:.08em">ДЛИННЫЙ ОТДЫХ?</div>
      <div style="font-size:12px;color:var(--text-muted)">Полные ХП, ячейки, ресурсы и ½ костей хитов.</div>
      <div class="sheet-actions">
        <button id="lr-n" class="btn btn-bare" type="button">Нет</button>
        <button id="lr-y" class="btn btn-solid" type="button">Да</button>
      </div>
    `;
    modalBackdrop.classList.add("open");
    document.getElementById("lr-n").onclick = closeModal;
    document.getElementById("lr-y").onclick = () => {
      const c = ch();
      c.hp_current = c.hp_max;
      c.hp_temp = 0;
      c.death_saves = { success: 0, fail: 0 };
      c.hit_dice_current = Math.min(c.hit_dice_max, c.hit_dice_current + Math.max(1, Math.floor(c.hit_dice_max / 2)));
      c.resources.forEach((r) => { r.current = r.max; });
      haptic([18, 30, 18]); persist(); closeModal(); renderAll();
      showToast("Длинный отдых завершён");
    };
  }

  // --- Top Bar & Themed Character Dropdown ---
  const topProfileBtn = document.getElementById("top-profile-btn");
  const profileDropdown = document.getElementById("profile-dropdown");

  function closeAllDropdowns() {
    if (profileDropdown) profileDropdown.classList.remove("open");
    if (topProfileBtn) {
      topProfileBtn.classList.remove("open");
      topProfileBtn.setAttribute("aria-expanded", "false");
    }
    const clsMenu = document.getElementById("c-cls-menu");
    if (clsMenu) clsMenu.classList.remove("open");
  }

  function addNewCharacter() {
    const idx = state.store.slots.length;
    const preset = R.SLOT_PRESETS[idx % R.SLOT_PRESETS.length];
    const fresh = R.createCharacter({
      cls: preset.cls,
      lvl: 1,
      hp: R.recommendedHpMax(preset.cls, 1, R.statMod(preset.stats.CON)),
      ac: preset.ac,
      stats: { ...preset.stats },
    });
    state.store.slots.push(fresh);
    state.store.active_slot = idx;
    haptic([12, 20, 14]);
    persist();
    renderAll();
    showToast(`Создан персонаж #${idx + 1} (${fresh.char_class})`);
  }

  function confirmDeleteCharacter(idx) {
    if (state.store.slots.length <= 1) {
      showToast("Должен остаться хотя бы 1 персонаж");
      return;
    }
    const sl = state.store.slots[idx];
    if (!sl) return;
    const title = sl.name && sl.name.trim() ? sl.name.trim() : sl.char_class;
    modalSheet.dataset.kind = "confirm";
    modalSheet.innerHTML = `
      <div style="font-size:14px;font-weight:900;letter-spacing:.06em">УДАЛИТЬ ПЕРСОНАЖА?</div>
      <div style="font-size:12px;color:var(--text-muted)">#${idx + 1} · ${esc(title)} (Ур.${sl.level}) будет удалён безвозвратно.</div>
      <div class="sheet-actions">
        <button id="dc-n" class="btn btn-bare" type="button">Отмена</button>
        <button id="dc-y" class="btn btn-red" type="button">Удалить</button>
      </div>
    `;
    modalBackdrop.classList.add("open");
    document.getElementById("dc-n").onclick = closeModal;
    document.getElementById("dc-y").onclick = () => {
      state.store.slots.splice(idx, 1);
      if (state.store.active_slot > idx) state.store.active_slot -= 1;
      if (state.store.active_slot >= state.store.slots.length) {
        state.store.active_slot = Math.max(0, state.store.slots.length - 1);
      }
      haptic(18);
      persist();
      closeModal();
      renderAll();
      showToast(`Персонаж «${title}» удалён`);
    };
  }

  function renderProfileDropdown() {
    if (!profileDropdown) return;
    profileDropdown.innerHTML = `
      <div class="prof-dd-head">
        <span>Персонажи (${state.store.slots.length})</span>
        <span>#${state.store.active_slot + 1}</span>
      </div>
      <div class="prof-dd-list">
        ${state.store.slots.map((sl, i) => {
          const active = i === state.store.active_slot;
          const hasName = Boolean(sl.name && sl.name.trim());
          const title = hasName ? sl.name.trim() : sl.char_class;
          const sub = hasName ? `${sl.char_class} · Ур.${sl.level}` : `Уровень ${sl.level}`;
          const ratio = sl.hp_max > 0 ? Math.max(0, Math.min(1, sl.hp_current / sl.hp_max)) : 0;
          const barCol = ratio <= 0.25 ? "var(--red)" : ratio <= 0.55 ? "var(--gold)" : "var(--green)";
          return `
            <button class="prof-opt ${active ? "active" : ""}" data-pdd-slot="${i}" type="button" role="menuitem">
              <span class="prof-num">${i + 1}</span>
              <div class="prof-info">
                <div class="prof-name">${esc(title)}</div>
                <div class="prof-sub">${esc(sub)}</div>
              </div>
              <div class="prof-hp-col">
                <span class="prof-hp-txt">${sl.hp_current}/${sl.hp_max}</span>
                <span class="prof-hp-track"><span class="prof-hp-bar" style="width:${Math.round(ratio * 100)}%;background:${barCol}"></span></span>
              </div>
            </button>
          `;
        }).join("")}
      </div>
      <div class="prof-dd-foot">
        <button class="btn btn-sm btn-solid" id="pdd-add" type="button" style="padding:4px 9px;font-size:11px">+ Новый</button>
        <div style="display:flex;gap:4px">
          <button class="foot-link" id="pdd-edit" type="button" style="padding:4px 6px">Редактор</button>
          <button class="foot-link" id="pdd-char" type="button" style="padding:4px 6px">Лист</button>
        </div>
      </div>
    `;
    profileDropdown.querySelectorAll("[data-pdd-slot]").forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const idx = Number(b.dataset.pddSlot);
        state.store.active_slot = idx;
        closeAllDropdowns();
        haptic(12); persist(); renderAll();
        const cur = ch();
        showToast(`#${idx + 1} · ${cur.name && cur.name.trim() ? cur.name.trim() : cur.char_class}`);
      };
    });
    document.getElementById("pdd-add").onclick = (e) => {
      e.stopPropagation();
      closeAllDropdowns();
      addNewCharacter();
      switchTab("character");
    };
    document.getElementById("pdd-edit").onclick = (e) => {
      e.stopPropagation();
      closeAllDropdowns();
      openCharEditorModal();
    };
    document.getElementById("pdd-char").onclick = (e) => {
      e.stopPropagation();
      closeAllDropdowns();
      switchTab("character");
    };
  }

  function renderTopBar() {
    const c = ch();
    document.getElementById("top-slot-num").textContent = String(state.store.active_slot + 1);
    const label = c.name && c.name.trim()
      ? `${c.name.trim()} · ${c.char_class} ${c.level}`
      : `${c.char_class} · Ур.${c.level}`;
    document.getElementById("top-class").textContent = label;
    document.getElementById("top-insp-btn").classList.toggle("active", Boolean(c.inspiration));
    renderProfileDropdown();
  }

  // --- Homebrew & Custom Character Editor Modal ---
  function openCharEditorModal() {
    const c = ch();
    let draft = {
      name: c.name || "",
      char_class: c.char_class || "Воин",
      hit_die: c.hit_die || 8,
      speed: c.speed || 30,
      caster_type: c.caster_type || "none",
      spell_stat: c.spell_stat || "",
      resources: c.resources.map((r) => ({ ...r })),
    };

    const draw = () => {
      modalSheet.innerHTML = `
        <div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Редактор персонажа / HB-класс</div>
        <div class="hb-form">
          <div class="in-cell">
            <label>Имя персонажа</label>
            <input id="hb-name" type="text" maxlength="32" placeholder="Например: Гаральд" value="${esc(draft.name)}">
          </div>
          <div class="in-cell">
            <label>Класс (любой свой HB или базовый)</label>
            <input id="hb-cls" type="text" maxlength="32" placeholder="Например: Кровавый охотник" value="${esc(draft.char_class)}">
          </div>
          <div class="hb-grid-2">
            <div class="in-cell">
              <label>Кость хитов</label>
              <select id="hb-hd">
                ${[6, 8, 10, 12].map((d) => `<option value="${d}" ${Number(draft.hit_die) === d ? "selected" : ""}>d${d}</option>`).join("")}
              </select>
            </div>
            <div class="in-cell">
              <label>Скорость (фт)</label>
              <input id="hb-spd" type="number" min="5" max="120" step="5" value="${draft.speed}">
            </div>
          </div>
          <div class="hb-grid-2">
            <div class="in-cell">
              <label>Ячейки магии</label>
              <select id="hb-caster">
                <option value="none" ${draft.caster_type === "none" ? "selected" : ""}>Не маг</option>
                <option value="full" ${draft.caster_type === "full" ? "selected" : ""}>Полный маг</option>
                <option value="half" ${draft.caster_type === "half" ? "selected" : ""}>Полумаг (с 2 ур.)</option>
                <option value="third" ${draft.caster_type === "third" ? "selected" : ""}>Треть-маг (с 3 ур.)</option>
                <option value="artificer" ${draft.caster_type === "artificer" ? "selected" : ""}>Изобретатель (с 1 ур.)</option>
                <option value="pact" ${draft.caster_type === "pact" ? "selected" : ""}>Договор (Колдун)</option>
              </select>
            </div>
            <div class="in-cell">
              <label>Хар-ка магии (СЛ)</label>
              <select id="hb-sstat">
                <option value="" ${!draft.spell_stat ? "selected" : ""}>Нет</option>
                <option value="INT" ${draft.spell_stat === "INT" ? "selected" : ""}>Интеллект (ИНТ)</option>
                <option value="WIS" ${draft.spell_stat === "WIS" ? "selected" : ""}>Мудрость (МДР)</option>
                <option value="CHA" ${draft.spell_stat === "CHA" ? "selected" : ""}>Харизма (ХАР)</option>
              </select>
            </div>
          </div>

          <div style="border-top:1px solid var(--line);padding-top:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <span style="font-size:11px;font-weight:700;color:var(--text-muted)">Ресурсы и способности класса</span>
              <button class="btn btn-sm btn-bare" id="hb-sync-slots" type="button" style="padding:4px 8px;font-size:11px">↻ Ячейки ур.${c.level}</button>
            </div>
            <div class="flat-list" style="margin-bottom:8px">
              ${draft.resources.length === 0
                ? `<div style="font-size:11px;color:var(--text-muted);padding:4px 0">Нет ресурсов — добавь свой ниже</div>`
                : draft.resources.map((r, idx) => `
                  <div class="flat-row" style="padding:5px 0">
                    <span style="font-size:12px;font-weight:700">${esc(r.name)} <span style="color:var(--text-muted);font-weight:600">(${r.max} · ${r.reset === "short" ? "кор." : "длн."})</span></span>
                    <button class="mini-pm" data-hb-del="${idx}" type="button" style="color:var(--red)">✕</button>
                  </div>
                `).join("")}
            </div>
            <div style="display:grid;grid-template-columns:1.4fr 0.55fr 0.75fr auto;gap:5px;align-items:center">
              <input id="hb-rn" type="text" maxlength="24" placeholder="Свой ресурс..." style="background:var(--bg-hilite);color:var(--text-main);border:1px solid var(--line-strong);border-radius:8px;padding:6px 7px;font-family:inherit;font-size:12px;min-width:0">
              <input id="hb-rm" type="number" min="1" max="99" value="3" style="background:var(--bg-hilite);color:var(--text-main);border:1px solid var(--line-strong);border-radius:8px;padding:6px 5px;font-family:inherit;font-size:12px;min-width:0">
              <select id="hb-rr" style="background:var(--bg-hilite);color:var(--text-main);border:1px solid var(--line-strong);border-radius:8px;padding:6px 4px;font-family:inherit;font-size:11px;min-width:0">
                <option value="short">Кор.</option>
                <option value="long">Длн.</option>
              </select>
              <button class="btn btn-sm btn-green" id="hb-radd" type="button">+</button>
            </div>
          </div>
        </div>

        <div class="sheet-actions">
          <button id="hb-cancel" class="btn btn-bare" type="button">Отмена</button>
          <button id="hb-save" class="btn btn-solid" type="button">Сохранить</button>
        </div>
      `;

      const syncInputs = () => {
        draft.name = document.getElementById("hb-name").value.trim();
        draft.char_class = document.getElementById("hb-cls").value.trim() || "Свой класс";
        draft.hit_die = Number(document.getElementById("hb-hd").value) || 8;
        draft.speed = Math.max(5, Math.min(120, Number(document.getElementById("hb-spd").value) || 30));
        draft.caster_type = document.getElementById("hb-caster").value;
        draft.spell_stat = document.getElementById("hb-sstat").value || null;
      };

      modalSheet.querySelectorAll("[data-hb-del]").forEach((b) => {
        b.onclick = () => {
          syncInputs();
          draft.resources.splice(Number(b.dataset.hbDel), 1);
          haptic(8);
          draw();
        };
      });

      document.getElementById("hb-radd").onclick = () => {
        syncInputs();
        const rname = document.getElementById("hb-rn").value.trim();
        const rmax = Math.max(1, Math.min(99, Number(document.getElementById("hb-rm").value) || 1));
        const rrst = document.getElementById("hb-rr").value;
        if (!rname) { showToast("Впиши название ресурса"); return; }
        draft.resources.push({ name: rname, current: rmax, max: rmax, reset: rrst, custom: true });
        haptic(10);
        draw();
      };

      document.getElementById("hb-sync-slots").onclick = () => {
        syncInputs();
        const kept = draft.resources.filter((r) => !r.spell && !/^Ячейки \d+ кр\.|^Яч\. дог\.|^Арканум/.test(r.name));
        const freshSlots = R.buildSpellSlotsByCaster(draft.caster_type, c.level);
        draft.resources = [...freshSlots, ...kept];
        haptic(12);
        draw();
      };

      document.getElementById("hb-cancel").onclick = closeModal;
      document.getElementById("hb-save").onclick = () => {
        syncInputs();
        c.name = draft.name;
        c.char_class = draft.char_class;
        c.hit_die = draft.hit_die;
        c.speed = draft.speed;
        c.caster_type = draft.caster_type;
        c.spell_stat = draft.spell_stat;
        const stdRule = R.CLASS_RULES[c.char_class];
        c.is_homebrew = !stdRule || stdRule.hit_die !== c.hit_die || stdRule.caster !== c.caster_type || (stdRule.spell_stat || null) !== c.spell_stat;
        c.resources = draft.resources;
        haptic(14);
        persist();
        closeModal();
        renderAll();
        showToast("Персонаж сохранён");
      };
    };

    draw();
    modalBackdrop.classList.add("open");
  }

  // --- 6 Bespoke PS1 / Low-Poly Theme-Specific HP Wheels ---
  function buildHpWheelSvg(themeId, ratio, barCol) {
    const cx = 66, cy = 66;
    if (themeId === "minecraft") {
      // Exact 1.16+ 9x9 Minecraft Pixel Heart (symmetric V-shading & soft pink highlight, filling from bottom)
      const grid = [
        ".XX...XX.",
        "XRRX.XRRX",
        "XRPRXRRRX",
        "XRRRRRRRX",
        "XDRRRRRDX",
        ".XDRRRDX.",
        "..XDRDX..",
        "...XDX...",
        "....X....",
      ];
      const cell = 13;
      const x0 = 7.5, y0 = 10;
      const totalH = 9 * cell;
      const clipH = Math.max(0, Math.min(totalH, ratio * totalH));
      const clipY = y0 + (totalH - clipH);
      let outlineRects = "";
      let emptyRects = "";
      let filledRects = "";
      for (let r = 0; r < 9; r++) {
        for (let k = 0; k < 9; k++) {
          const chCell = grid[r][k];
          if (chCell === ".") continue;
          const x = (x0 + k * cell).toFixed(1);
          const y = (y0 + r * cell).toFixed(1);
          if (chCell === "X") {
            outlineRects += `<rect x="${x}" y="${y}" width="${cell + 0.4}" height="${cell + 0.4}" fill="#141414"/>`;
          } else {
            emptyRects += `<rect x="${x}" y="${y}" width="${cell + 0.4}" height="${cell + 0.4}" fill="#2b2e2a"/>`;
            const col = chCell === "P" ? "#ffb3b3" : chCell === "D" ? "#b81414" : "#ee1b1b";
            filledRects += `<rect x="${x}" y="${y}" width="${cell + 0.4}" height="${cell + 0.4}" fill="${col}"/>`;
          }
        }
      }
      return {
        perim: 0,
        svg: `
          <svg class="hp-oct-svg" viewBox="0 0 132 132" shape-rendering="crispEdges">
            <defs>
              <clipPath id="mc-heart-clip">
                <rect id="mc-heart-rect" x="0" y="${clipY.toFixed(1)}" width="132" height="${clipH.toFixed(1)}"/>
              </clipPath>
            </defs>
            ${emptyRects}
            <g clip-path="url(#mc-heart-clip)">${filledRects}</g>
            ${outlineRects}
          </svg>
        `,
      };
    }

    if (themeId === "madness") {
      // Razor-sharp PS1 / Minecraft 4-pointed Nether Star with flat-shaded facets & diagonal crystal shards
      const rOut = 64, rIn = 34;
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const ang = (-90 + i * 45) * Math.PI / 180;
        const r = i % 2 === 0 ? rOut : rIn;
        pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
      }
      const edgeLen = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
      const perim = 8 * edgeLen;
      const dashOff = perim * (1 - ratio);
      const polyStr = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
      // Flat-shaded cardinal ray halves (PS1 3D crystal bevel on the 4 main spikes)
      let bevels = "";
      for (let i = 0; i < 4; i++) {
        const deg = i * 90;
        bevels += `
          <g transform="rotate(${deg} ${cx} ${cy})">
            <polygon points="66,4 66,34 44,44" fill="${barCol}" fill-opacity="0.22"/>
            <polygon points="66,4 88,44 66,34" fill="var(--accent)" fill-opacity="0.1"/>
            <line x1="66" y1="4" x2="66" y2="34" stroke="var(--line-strong)" stroke-opacity="0.55" stroke-width="1"/>
          </g>`;
      }
      // 4 high-contrast diagonal crystal shards (light up by HP quarters)
      let diagRays = "";
      for (let i = 0; i < 4; i++) {
        const deg = -45 + i * 90;
        const v = Math.max(0, Math.min(1, ratio * 4 - i));
        const op = (0.16 + v * 0.84).toFixed(2);
        const fOp = (0.08 + v * 0.42).toFixed(2);
        diagRays += `
          <g class="nstar-ray" data-ray="${i}" transform="rotate(${deg} ${cx} ${cy})" style="opacity:${op}">
            <polygon points="66,11 72,30 66,38 60,30" fill="${barCol}" fill-opacity="${fOp}" stroke="${barCol}" stroke-width="1.5" stroke-linejoin="miter"/>
            <polygon points="66,11 72,30 66,38" fill="var(--bg)" fill-opacity="0.35"/>
          </g>`;
      }
      return {
        perim,
        svg: `
          <svg class="hp-oct-svg nstar-svg" viewBox="0 0 132 132">
            ${diagRays}
            <polygon class="hp-oct-bg" points="${polyStr}" style="stroke-width:3.8;stroke-linejoin:miter"/>
            ${bevels}
            <!-- Inner diamond mask so HP numbers stay razor crisp -->
            <polygon points="66,34 98,66 66,98 34,66" fill="var(--bg-card)" stroke="var(--line-strong)" stroke-width="1.2"/>
            <polygon id="hp-oct-bar" class="hp-oct-bar" points="${polyStr}"
              style="stroke:${barCol};stroke-width:5.2;stroke-linecap:square;stroke-linejoin:miter;stroke-dasharray:${perim.toFixed(1)};stroke-dashoffset:${dashOff.toFixed(1)}"/>
            <!-- Sharp pixel squares at the 4 star tips -->
            <rect x="64" y="0" width="4" height="4" fill="var(--cyan)"/>
            <rect x="128" y="64" width="4" height="4" fill="var(--cyan)"/>
            <rect x="64" y="128" width="4" height="4" fill="var(--cyan)"/>
            <rect x="0" y="64" width="4" height="4" fill="var(--cyan)"/>
          </svg>
        `,
      };
    }

    if (themeId === "dnd") {
      // Expressive flat-shaded PS1 low-poly heraldic d20 shield with 3-fang crown & bottom spike
      const r = 49;
      const pts = [];
      let rivets = "";
      let facets = "";
      for (let i = 0; i < 6; i++) {
        const a = (-90 + i * 60) * Math.PI / 180;
        const px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
        pts.push([px, py]);
        const rx = cx + (r + 9) * Math.cos(a), ry = cy + (r + 9) * Math.sin(a);
        rivets += `<polygon points="${rx.toFixed(1)},${(ry - 4).toFixed(1)} ${(rx + 4).toFixed(1)},${ry.toFixed(1)} ${rx.toFixed(1)},${(ry + 4).toFixed(1)} ${(rx - 4).toFixed(1)},${ry.toFixed(1)}" fill="var(--gold)" stroke="#160c0f" stroke-width="0.7"/>`;
      }
      // Flat-shaded d20 edge facets (low-poly depth)
      const innerHex = pts.map(([x, y]) => [cx + (x - cx) * 0.68, cy + (y - cy) * 0.68]);
      const shadeOps = [0.22, 0.14, 0.08, 0.05, 0.12, 0.2];
      for (let i = 0; i < 6; i++) {
        const n = (i + 1) % 6;
        const p1 = pts[i], p2 = pts[n], q2 = innerHex[n], q1 = innerHex[i];
        facets += `<polygon points="${p1[0].toFixed(1)},${p1[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)} ${q2[0].toFixed(1)},${q2[1].toFixed(1)} ${q1[0].toFixed(1)},${q1[1].toFixed(1)}" fill="var(--gold)" fill-opacity="${shadeOps[i]}" stroke="var(--gold)" stroke-opacity="0.34" stroke-width="0.9"/>`;
      }
      // Sharp outer gold spikes
      let spikes = "";
      for (let i = 0; i < 12; i++) {
        const a = (-90 + i * 30) * Math.PI / 180;
        if (i === 0 || i === 6) continue;
        const r1 = 52, r2 = i % 2 === 0 ? 64 : 59;
        const aL = a - 0.055, aR = a + 0.055;
        spikes += `<polygon points="${(cx + r1 * Math.cos(aL)).toFixed(1)},${(cy + r1 * Math.sin(aL)).toFixed(1)} ${(cx + r2 * Math.cos(a)).toFixed(1)},${(cy + r2 * Math.sin(a)).toFixed(1)} ${(cx + r1 * Math.cos(aR)).toFixed(1)},${(cy + r1 * Math.sin(aR)).toFixed(1)}" fill="var(--gold)" fill-opacity="${i % 2 === 0 ? 0.8 : 0.45}"/>`;
      }
      const perim = 6 * r;
      const dashOff = perim * (1 - ratio);
      const polyStr = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
      const innerStr = innerHex.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
      const outerStr = pts.map(([x, y]) => `${(cx + (x - cx) * 1.16).toFixed(1)},${(cy + (y - cy) * 1.16).toFixed(1)}`).join(" ");
      return {
        perim,
        svg: `
          <svg class="hp-oct-svg" viewBox="0 0 132 132">
            <polygon points="${outerStr}" fill="none" stroke="var(--gold)" stroke-opacity="0.45" stroke-width="1.3"/>
            ${spikes}
            <!-- Bold 3-fang heraldic dragon crown on top & sharp bottom blade -->
            <polygon points="66,0 72,13 66,17 60,13" fill="var(--accent)" stroke="var(--gold)" stroke-width="1.2" stroke-linejoin="miter"/>
            <polygon points="50,7 60,13 55,19" fill="var(--gold)"/>
            <polygon points="82,7 72,13 77,19" fill="var(--gold)"/>
            <polygon points="66,132 71,117 66,114 61,117" fill="var(--gold)" stroke="#160c0f" stroke-width="0.7"/>
            ${rivets}
            <polygon class="hp-oct-bg" points="${polyStr}" style="stroke-width:6;stroke-linejoin:miter"/>
            ${facets}
            <polygon points="${innerStr}" fill="var(--bg-card)" stroke="var(--gold)" stroke-opacity="0.5" stroke-width="1.2"/>
            <polygon id="hp-oct-bar" class="hp-oct-bar" points="${polyStr}" style="stroke:${barCol};stroke-width:7;stroke-linecap:square;stroke-dasharray:${perim.toFixed(1)};stroke-dashoffset:${dashOff.toFixed(1)};stroke-linejoin:miter"/>
          </svg>
        `,
      };
    }

    if (themeId === "blossom") {
      // Sharp flat-shaded PS1 low-poly 12-petal Lotus with progressively withering petals
      const count = 12;
      const rHex = 37.5;
      const hexPts = [];
      for (let i = 0; i < count; i++) {
        const a = (-90 + i * (360 / count)) * Math.PI / 180;
        hexPts.push([cx + rHex * Math.cos(a), cy + rHex * Math.sin(a)]);
      }
      const perim = count * Math.hypot(hexPts[1][0] - hexPts[0][0], hexPts[1][1] - hexPts[0][1]);
      const dashOff = perim * (1 - ratio);
      const innerPoly = hexPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
      let backSepals = "";
      let lotusPetals = "";
      for (let i = 0; i < count; i++) {
        const sepDeg = -90 + (i + 0.5) * (360 / count);
        backSepals += `
          <polygon points="66,8 73,26 66,35 59,26"
            fill="#1a2216" stroke="var(--line-strong)" stroke-opacity="0.4" stroke-width="1" stroke-linejoin="miter"
            transform="rotate(${sepDeg + 90} ${cx} ${cy})"/>`;

        const deg = -90 + i * (360 / count);
        const v = Math.max(0, Math.min(1, ratio * count - i));
        const litOp = (0.04 + v * 0.56).toFixed(2);
        const darkOp = (0.02 + v * 0.3).toFixed(2);
        const strOp = (0.24 + v * 0.76).toFixed(2);
        const sc = (0.84 + v * 0.16).toFixed(3);
        const strokeCol = v > 0.06 ? barCol : "var(--line)";
        lotusPetals += `
          <g transform="rotate(${deg + 90} ${cx} ${cy})">
            <g class="lotus-petal" data-petal="${i}" style="transform:scale(${sc})">
              <!-- Left brighter PS1 triangle facet -->
              <polygon class="lotus-l" points="66,2 56,22 66,34"
                fill="${barCol}" fill-opacity="${litOp}"
                stroke="${strokeCol}" stroke-opacity="${strOp}" stroke-width="1.25" stroke-linejoin="miter"/>
              <!-- Right shaded PS1 triangle facet -->
              <polygon class="lotus-r" points="66,2 76,22 66,34"
                fill="${barCol}" fill-opacity="${darkOp}"
                stroke="${strokeCol}" stroke-opacity="${strOp}" stroke-width="1.25" stroke-linejoin="miter"/>
            </g>
          </g>`;
      }
      return {
        perim,
        svg: `
          <svg class="hp-oct-svg" viewBox="0 0 132 132">
            ${backSepals}
            ${lotusPetals}
            <polygon points="${innerPoly}" fill="var(--bg-card)" stroke="var(--line)" stroke-width="1.6"/>
            <polygon id="hp-oct-bar" class="hp-oct-bar" points="${innerPoly}"
              style="stroke:${barCol};stroke-width:3.4;stroke-linecap:square;stroke-linejoin:miter;stroke-dasharray:${perim.toFixed(1)};stroke-dashoffset:${dashOff.toFixed(1)}"/>
          </svg>
        `,
      };
    }

    if (themeId === "parchment") {
      // Hand-inked engraved compass ring with 4 sharp cardinal arrowheads
      const r = 50;
      const perim = 2 * Math.PI * r;
      const dashOff = perim * (1 - ratio);
      const arrows = [0, 90, 180, 270].map((deg) =>
        `<polygon points="66,1 70,11 66,9 62,11" fill="#23170d" transform="rotate(${deg} ${cx} ${cy})"/>`
      ).join("");
      return {
        perim,
        svg: `
          <svg class="hp-oct-svg" viewBox="0 0 132 132">
            <circle cx="${cx}" cy="${cy}" r="57" fill="none" stroke="#23170d" stroke-width="1" stroke-dasharray="2 4"/>
            ${arrows}
            <circle class="hp-oct-bg" cx="${cx}" cy="${cy}" r="${r}"/>
            <circle id="hp-oct-bar" class="hp-oct-bar" cx="${cx}" cy="${cy}" r="${r}" transform="rotate(-90 ${cx} ${cy})"
              style="stroke:#23170d;stroke-dasharray:${perim.toFixed(1)};stroke-dashoffset:${dashOff.toFixed(1)}"/>
          </svg>
        `,
      };
    }

    // Default: "arcane" — sharp 8-sided low-poly astral crystal orbit with diamond stars
    const r = 49;
    const octPts = [];
    let stars = "";
    for (let i = 0; i < 8; i++) {
      const a = (-90 + i * 45) * Math.PI / 180;
      octPts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
      const sx = cx + 59 * Math.cos(a), sy = cy + 59 * Math.sin(a);
      const sz = i % 2 === 0 ? 4.2 : 2.5;
      stars += `<polygon class="hp-deco-dot" points="${sx.toFixed(1)},${(sy - sz).toFixed(1)} ${(sx + sz).toFixed(1)},${sy.toFixed(1)} ${sx.toFixed(1)},${(sy + sz).toFixed(1)} ${(sx - sz).toFixed(1)},${sy.toFixed(1)}"/>`;
    }
    const perim = 8 * Math.hypot(octPts[1][0] - octPts[0][0], octPts[1][1] - octPts[0][1]);
    const dashOff = perim * (1 - ratio);
    const polyStr = octPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const outerStr = octPts.map(([x, y]) => `${(cx + (x - cx) * 1.2).toFixed(1)},${(cy + (y - cy) * 1.2).toFixed(1)}`).join(" ");
    return {
      perim,
      svg: `
        <svg class="hp-oct-svg" viewBox="0 0 132 132">
          <polygon class="hp-deco" points="${outerStr}" stroke-dasharray="5 5"/>
          ${stars}
          <polygon class="hp-oct-bg" points="${polyStr}" style="stroke-width:5;stroke-linejoin:miter"/>
          <polygon id="hp-oct-bar" class="hp-oct-bar" points="${polyStr}"
            style="stroke:${barCol};stroke-width:6.2;stroke-linecap:square;stroke-linejoin:miter;stroke-dasharray:${perim.toFixed(1)};stroke-dashoffset:${dashOff.toFixed(1)}"/>
        </svg>
      `,
    };
  }

  function updateHpWheelVisual(themeId, ratio, barCol, perim) {
    if (themeId === "minecraft") {
      const rect = document.getElementById("mc-heart-rect");
      if (rect) {
        const y0 = 10, totalH = 117;
        const clipH = Math.max(0, Math.min(totalH, ratio * totalH));
        const clipY = y0 + (totalH - clipH);
        rect.setAttribute("y", clipY.toFixed(1));
        rect.setAttribute("height", clipH.toFixed(1));
      }
      return;
    }
    const bar = document.getElementById("hp-oct-bar");
    if (bar && perim > 0) {
      bar.style.strokeDashoffset = (perim * (1 - ratio)).toFixed(1);
      if (themeId !== "parchment") bar.style.stroke = barCol;
    }
    if (themeId === "madness") {
      document.querySelectorAll("#hp-oct-btn .nstar-ray").forEach((el, i) => {
        const v = Math.max(0, Math.min(1, ratio * 4 - i));
        el.style.opacity = (0.16 + v * 0.84).toFixed(2);
        const poly = el.querySelector("polygon");
        if (poly) {
          poly.setAttribute("fill", barCol);
          poly.setAttribute("fill-opacity", (0.08 + v * 0.42).toFixed(2));
          poly.setAttribute("stroke", barCol);
        }
      });
      return;
    }
    if (themeId === "blossom") {
      const count = 12;
      document.querySelectorAll("#hp-oct-btn .lotus-petal").forEach((el, i) => {
        const v = Math.max(0, Math.min(1, ratio * count - i));
        const strokeCol = v > 0.06 ? barCol : "var(--line)";
        const litOp = (0.04 + v * 0.56).toFixed(2);
        const darkOp = (0.02 + v * 0.3).toFixed(2);
        const strOp = (0.24 + v * 0.76).toFixed(2);
        el.style.transform = `scale(${(0.84 + v * 0.16).toFixed(3)})`;
        const l = el.querySelector(".lotus-l");
        const r = el.querySelector(".lotus-r");
        if (l) {
          l.setAttribute("fill", barCol);
          l.setAttribute("fill-opacity", litOp);
          l.setAttribute("stroke", strokeCol);
          l.setAttribute("stroke-opacity", strOp);
        }
        if (r) {
          r.setAttribute("fill", barCol);
          r.setAttribute("fill-opacity", darkOp);
          r.setAttribute("stroke", strokeCol);
          r.setAttribute("stroke-opacity", strOp);
        }
      });
    }
  }

  function openFeatDetailModal(idx) {
    const c = ch();
    if (!Array.isArray(c.feats)) c.feats = [];
    const ft = c.feats[idx];
    if (!ft) return;
    modalSheet.innerHTML = `
      <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Черта / особенность</div>
      <div style="font-size:18px;font-weight:900;text-align:center;line-height:1.25;word-break:break-word">${esc(ft.name)}</div>
      <div class="spell-full-box" style="width:100%">
        <p>${ft.desc ? esc(ft.desc) : "Описание не задано — отредактируй или дополни в разделе Перс → Черты."}</p>
      </div>
      <div class="sheet-actions">
        <button id="ft-det-pin" class="btn ${ft.pinned ? "btn-bare" : "btn-gold"}" type="button">${ft.pinned ? "Убрать с боя" : "★ На экран Бой"}</button>
        <button id="ft-det-ok" class="btn btn-solid" type="button">Закрыть</button>
      </div>
    `;
    document.getElementById("ft-det-pin").onclick = () => {
      ft.pinned = !ft.pinned;
      haptic(10); persist(); closeModal(); renderAll();
      showToast(ft.pinned ? "Вынесено на экран Бой" : "Убрано с экрана Бой");
    };
    document.getElementById("ft-det-ok").onclick = closeModal;
    modalBackdrop.classList.add("open");
  }

  function openBattleFeatsPickerModal() {
    const c = ch();
    if (!Array.isArray(c.feats)) c.feats = [];
    const draw = () => {
      const pinnedCount = c.feats.filter((f) => f.pinned).length;
      modalSheet.innerHTML = `
        <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Черты на экране Бой (${pinnedCount}/${c.feats.length})</div>
        <div class="bag-add-row" style="width:100%">
          <input id="bf-name" type="text" maxlength="44" placeholder="Быстро добавить и закрепить...">
          <button id="bf-add" class="btn btn-sm btn-solid" type="button">+</button>
        </div>
        <div class="bag-add-row" style="width:100%;margin-top:-6px">
          <input id="bf-desc" type="text" maxlength="160" placeholder="Описание / эффект (необязательно)...">
        </div>
        <div class="picker-list" style="max-height:44dvh">
          ${c.feats.length === 0
            ? `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:12px">У персонажа пока нет черт — добавь сверху или на вкладке Перс → Черты</div>`
            : c.feats.map((ft, idx) => `
              <div class="picker-row ${ft.pinned ? "active" : ""}">
                <div class="picker-main" data-bf-tog="${idx}">
                  <div style="font-size:13px;font-weight:700;word-break:break-word">${esc(ft.name)}</div>
                  ${ft.desc ? `<div style="font-size:10.5px;color:var(--text-muted);line-height:1.35;margin-top:2px;word-break:break-word">${esc(ft.desc)}</div>` : ""}
                </div>
                <button class="mini-pm" data-bf-tog="${idx}" type="button" style="color:${ft.pinned ? "var(--gold)" : "var(--text-muted)"};border-color:${ft.pinned ? "var(--gold)" : "var(--line-strong)"};flex-shrink:0">${ft.pinned ? "★" : "☆"}</button>
              </div>
            `).join("")}
        </div>
        <div class="sheet-actions single">
          <button id="bf-ok" class="btn btn-solid" type="button">Готово</button>
        </div>
      `;
      const addQuick = () => {
        const nm = document.getElementById("bf-name").value.trim();
        const ds = document.getElementById("bf-desc").value.trim();
        if (!nm) { showToast("Впиши название черты"); return; }
        c.feats.unshift({ name: nm, desc: ds, pinned: true });
        haptic(12); persist(); renderAll(); draw();
        showToast(`Закреплено: ${nm}`);
      };
      document.getElementById("bf-add").onclick = addQuick;
      document.getElementById("bf-name").onkeydown = (e) => { if (e.key === "Enter") addQuick(); };
      document.getElementById("bf-desc").onkeydown = (e) => { if (e.key === "Enter") addQuick(); };
      modalSheet.querySelectorAll("[data-bf-tog]").forEach((el) => {
        el.onclick = () => {
          const i = Number(el.dataset.bfTog);
          if (!c.feats[i]) return;
          c.feats[i].pinned = !c.feats[i].pinned;
          haptic(8); persist(); renderAll(); draw();
        };
      });
      document.getElementById("bf-ok").onclick = closeModal;
    };
    draw();
    modalBackdrop.classList.add("open");
  }

  // --- 1. BATTLE (Theme-Specific HP Wheel + Floating 3D Swords + Minimal Strips) ---
  function renderBattle() {
    const c = ch();
    ensureLoadout(c);
    const t = theme();
    const pb = R.profBonus(c.level);
    const init = R.statMod(c.stats.DEX);
    const pp = R.getPassivePerception(c);
    const dc = R.getSpellSaveDC(c);
    const ratio = c.hp_max > 0 ? Math.max(0, Math.min(1, c.hp_current / c.hp_max)) : 0;
    const barCol = ratio <= 0.25 ? "var(--red)" : ratio <= 0.55 ? "var(--gold)" : "var(--green)";
    const wheel = buildHpWheelSvg(t.id, ratio, barCol);
    const actW = getActiveWeapon(c);
    const actAtk = actW ? getWeaponAtkBonus(actW, c) : 0;
    const actDmgMod = actW ? getWeaponDmgBonus(actW, c) : 0;
    const myWeapons = c.my_weapons.map((id) => findWeapon(id)).filter(Boolean);
    const mySpells = c.prepared_spells.map((id) => findSpell(id)).filter(Boolean)
      .sort((a, b) => (a.level - b.level) || a.name.localeCompare(b.name, "ru"));
    if (!Array.isArray(c.feats)) c.feats = [];
    const pinnedFeats = c.feats.map((ft, idx) => ({ ft, idx })).filter(({ ft }) => ft && ft.pinned);

    const view = document.getElementById("view-battle");
    let dockBody = "";
    if (state.battleSub === "weapon") {
      dockBody = actW ? `
        <div class="qw-head">
          <div>
            <div style="font-size:15px;font-weight:800">⚡ ${esc(actW.name)}${actW.bonus ? ` ${R.formatMod(actW.bonus)}` : ""}</div>
            <div style="font-size:11px;color:var(--text-muted)">${esc(actW.dmg)} ${esc(actW.dtype)}</div>
          </div>
          <button class="btn btn-sm btn-bare" id="b-pick-w" type="button" style="padding:5px 10px;font-size:11px">Сменить ▾</button>
        </div>
        <div class="qw-actions ${hasWeaponDamage(actW) ? "" : "single"}">
          <button class="btn btn-sm btn-solid" id="b-w-atk" type="button">Атака ${R.formatMod(actAtk)}</button>
          ${hasWeaponDamage(actW) ? `<button class="btn btn-sm btn-red" id="b-w-dmg" type="button">Урон ${esc(actW.dmg)}${actDmgMod ? R.formatMod(actDmgMod) : ""}</button>` : ""}
        </div>
        ${myWeapons.length > 1 ? `
          <div class="qw-pills">
            ${myWeapons.map((w) => `<button class="qw-pill ${w.id === actW.id ? "active" : ""}" data-b-sw="${w.id}" type="button">${esc(w.name)}</button>`).join("")}
          </div>` : ""}
      ` : `
        <button class="btn btn-sm btn-bare" id="b-pick-w" type="button" style="width:100%">+ Выбрать личное оружие для бросков</button>
      `;
    } else if (state.battleSub === "spells") {
      dockBody = `
        <div class="qw-head">
          <span style="font-size:11px;color:var(--text-muted)">Выбрано: ${mySpells.length}</span>
          <button class="btn btn-sm btn-bare" id="b-pick-sp" type="button" style="padding:4px 10px;font-size:11px">+ Выбрать</button>
        </div>
        ${mySpells.length === 0
          ? `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:8px 0">Нажми «+ Выбрать», чтобы добавить заклинания</div>`
          : `<div class="flat-list">
              ${mySpells.map((sp) => `
                <div class="flat-row">
                  <div style="min-width:0;flex:1;cursor:pointer" data-b-sp-info="${sp.id}">
                    <div style="font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(sp.name)}</div>
                    <div style="font-size:10px;color:var(--text-muted)">${sp.level === 0 ? "Заговор" : `${sp.level} кр`} · ${esc(sp.comp)}${sp.conc ? " · Конц." : ""}</div>
                  </div>
                  ${sp.roll
                    ? `<button class="btn btn-sm btn-solid" data-b-sp-roll="${sp.id}" type="button" style="padding:4px 9px;font-size:11px;flex-shrink:0">${esc(sp.roll)}</button>`
                    : `<button class="btn btn-sm btn-bare" data-b-sp-info="${sp.id}" type="button" style="padding:4px 8px;font-size:11px;flex-shrink:0">Инфо</button>`}
                </div>
              `).join("")}
            </div>`}
      `;
    } else if (state.battleSub === "feats") {
      dockBody = `
        <div class="qw-head">
          <span style="font-size:11px;color:var(--text-muted)">На экране боя: ${pinnedFeats.length}</span>
          <button class="btn btn-sm btn-bare" id="b-pick-ft" type="button" style="padding:4px 10px;font-size:11px">+ Выбрать</button>
        </div>
        ${pinnedFeats.length === 0
          ? `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:8px 0">Нажми «+ Выбрать» или ★ в разделе Перс → Черты, чтобы закрепить особенности здесь</div>`
          : `<div class="flat-list">
              ${pinnedFeats.map(({ ft, idx }) => `
                <div class="flat-row" style="align-items:flex-start;cursor:pointer" data-b-ft="${idx}">
                  <div style="min-width:0;flex:1">
                    <div style="font-size:13px;font-weight:800;word-break:break-word">★ ${esc(ft.name)}</div>
                    ${ft.desc ? `<div style="font-size:11px;color:var(--text-muted);line-height:1.38;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(ft.desc)}</div>` : ""}
                  </div>
                  <button class="btn btn-sm btn-bare" data-b-ft="${idx}" type="button" style="padding:4px 8px;font-size:11px;flex-shrink:0">Инфо</button>
                </div>
              `).join("")}
            </div>`}
      `;
    } else {
      dockBody = c.resources.length === 0
        ? `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:8px 0">Нет активных ресурсов</div>`
        : `<div class="flat-list">
            ${c.resources.map((res, idx) => `
              <div class="flat-row">
                <div>
                  <div style="font-size:13px;font-weight:700;display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                    <span>${esc(res.name)}</span>
                    ${res.sub ? `<span class="tag-mini">подкл.</span>` : ""}
                    ${res.reset === "short" ? `<span class="tag-mini" style="opacity:.82">кор.</span>` : ""}
                  </div>
                  ${res.max <= 8 ? `<div class="pips">${Array.from({ length: res.max }, (_, k) => `<span class="diamond ${k < res.current ? "on" : ""}" data-orb="${idx}:${k}"></span>`).join("")}</div>` : ""}
                </div>
                <div style="display:flex;align-items:center;gap:6px">
                  <button class="mini-pm" data-res="${idx}:-1">−</button>
                  <span style="font-size:12px;font-weight:800;min-width:34px;text-align:center">${res.current}/${res.max}</span>
                  <button class="mini-pm" data-res="${idx}:1">+</button>
                </div>
              </div>
            `).join("")}
          </div>`;
    }

    view.innerHTML = `
      <!-- Floating Low-Poly Hero over Dot Matrix -->
      <div class="stage-hero">
        <div class="hp-oct-wrap" id="hp-oct-btn" title="Точная правка ХП и ВР ХП">
          ${wheel.svg}
          <div class="hp-oct-center">
            <div class="hp-big" id="hp-big-num">${c.hp_current}</div>
            <div class="hp-sub">/ ${c.hp_max} ХП</div>
            ${c.hp_temp > 0 ? `<div class="hp-tmp">+${c.hp_temp} ВР</div>` : ""}
          </div>
        </div>
        <div class="stage-3d-wrap">
          <canvas id="battle-3d" style="width:90px;height:90px;cursor:pointer" title="Правка ХП"></canvas>
          <button class="btn btn-sm btn-gold" id="b-pot">Зелье</button>
        </div>
      </div>

      <!-- Minimal Borderless HP Slider (XP Bar in Minecraft theme) -->
      ${t.id === "minecraft" ? `<div class="mc-xp-lvl">${c.level}</div>` : ""}
      <div class="hp-inline">
        <button class="hp-step red" data-hp="-1" type="button" aria-label="−1 ХП">−</button>
        <input id="b-hp-slider" class="hp-range" type="range" min="0" max="${c.hp_max}" value="${c.hp_current}" style="--hp-pct:${Math.round(ratio * 100)}%;--hp-fill:${barCol}">
        <button class="hp-step green" data-hp="1" type="button" aria-label="+1 ХП">+</button>
      </div>

      ${c.hp_current === 0 ? `
      <div class="panel" style="border-color:var(--red)">
        <div class="sec-head"><span style="color:var(--red)">СПАС ОТ СМЕРТИ</span><span>0 ХП</span></div>
        <div style="display:flex;justify-content:space-between;margin-bottom:10px">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:10px;color:var(--green)">УСП</span>
            ${[0, 1, 2].map((i) => `<span class="diamond ${i < c.death_saves.success ? "ok" : ""}"></span>`).join("")}
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:10px;color:var(--red)">ПРВ</span>
            ${[0, 1, 2].map((i) => `<span class="diamond ${i < c.death_saves.fail ? "fail" : ""}"></span>`).join("")}
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
          <button class="btn btn-sm btn-green" id="ds-ok">Успех</button>
          <button class="btn btn-sm btn-red" id="ds-fl">Провал</button>
          <button class="btn btn-sm btn-solid" id="ds-d20">d20</button>
        </div>
      </div>` : ""}

      <!-- 4 Core Metrics -->
      <div class="metric-strip">
        <div class="metric-cell"><span class="m-lbl">КД</span><span class="m-val">${c.ac}</span></div>
        <div class="metric-cell tap" id="b-init"><span class="m-lbl">ИНИЦ ▸</span><span class="m-val" style="color:var(--cyan)">${R.formatMod(init)}</span></div>
        <div class="metric-cell"><span class="m-lbl">БМ</span><span class="m-val" style="color:var(--gold)">+${pb}</span></div>
        <div class="metric-cell"><span class="m-lbl">${dc !== null ? "СЛ" : "ПАС"}</span><span class="m-val">${dc !== null ? dc : pp}</span></div>
      </div>

      <!-- Unified Clean Combat Dock (Weapon / Spells / Resources / Feats) -->
      <div class="battle-dock">
        <div class="seg-bar">
          <button class="seg-item ${state.battleSub === "weapon" ? "active" : ""}" data-bsub="weapon" type="button">Оружие</button>
          <button class="seg-item ${state.battleSub === "spells" ? "active" : ""}" data-bsub="spells" type="button">Закл.${mySpells.length ? ` (${mySpells.length})` : ""}</button>
          <button class="seg-item ${state.battleSub === "resources" ? "active" : ""}" data-bsub="resources" type="button">Рес.${c.resources.length ? ` (${c.resources.length})` : ""}</button>
          <button class="seg-item ${state.battleSub === "feats" ? "active" : ""}" data-bsub="feats" type="button">Черты${pinnedFeats.length ? ` (${pinnedFeats.length})` : ""}</button>
        </div>
        ${dockBody}
      </div>

      <!-- Rest Strip -->
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
        <button class="btn btn-sm btn-bare rest-btn-2" id="b-sr"><span>Кор. отдых</span><small>ресурсы</small></button>
        <button class="btn btn-sm btn-green rest-btn-2" id="b-hd"><span>Кость хитов</span><small>d${c.hit_die} · ${c.hit_dice_current}/${c.hit_dice_max}</small></button>
        <button class="btn btn-sm btn-gold rest-btn-2" id="b-lr"><span>Длн. отдых</span><small>полн. восст.</small></button>
      </div>

      <!-- Quiet Utility Footer -->
      <div class="battle-foot">
        <div style="display:flex;align-items:center;gap:10px">
          <button class="foot-link" id="b-open-gear" type="button">Снаряжение</button>
          <span style="color:var(--line-strong);font-size:11px">·</span>
          <button class="foot-link" id="b-open-rules" type="button">Правила</button>
        </div>
        <button class="foot-link" id="b-shake-toggle" type="button">Тряска: ${(() => {
          const on = state.store.settings.shake_to_roll !== false;
          if (!on) return `<b style="color:var(--text-muted)">ВЫКЛ</b>`;
          if (NEEDS_IOS_MOTION_PERM && !iosMotionGranted) return `<b style="color:var(--gold)">Разрешить</b>`;
          return `<b style="color:var(--green)">ВКЛ</b>`;
        })()}</button>
      </div>
    `;

    view.querySelectorAll("[data-hp]").forEach((b) => { b.onclick = () => applyHpDelta(Number(b.dataset.hp)); });
    view.querySelectorAll("[data-bsub]").forEach((b) => {
      b.onclick = () => { state.battleSub = b.dataset.bsub; haptic(8); renderBattle(); };
    });
    const hpSlider = document.getElementById("b-hp-slider");
    hpSlider.oninput = () => {
      const val = Number(hpSlider.value);
      const r = c.hp_max > 0 ? Math.max(0, Math.min(1, val / c.hp_max)) : 0;
      const col = r <= 0.25 ? "var(--red)" : r <= 0.55 ? "var(--gold)" : "var(--green)";
      hpSlider.style.setProperty("--hp-pct", `${Math.round(r * 100)}%`);
      hpSlider.style.setProperty("--hp-fill", col);
      document.getElementById("hp-big-num").textContent = String(val);
      updateHpWheelVisual(t.id, r, col, wheel.perim);
    };
    hpSlider.onchange = () => {
      c.hp_current = Number(hpSlider.value);
      if (c.hp_current > 0) c.death_saves = { success: 0, fail: 0 };
      haptic(12); persist(); renderAll();
    };
    document.getElementById("hp-oct-btn").onclick = openHpModal;
    document.getElementById("battle-3d").onclick = openHpModal;
    document.getElementById("b-pot").onclick = openQuickPotionModal;
    document.getElementById("b-init").onclick = () => doD20Check("ИНИЦИАТИВА", init);
    const bPickW = document.getElementById("b-pick-w");
    if (bPickW) bPickW.onclick = openWeaponPickerModal;
    const bWAtk = document.getElementById("b-w-atk");
    if (bWAtk) bWAtk.onclick = () => rollWeaponAttack(actW, c);
    const bWDmg = document.getElementById("b-w-dmg");
    if (bWDmg) bWDmg.onclick = () => rollWeaponDamage(actW, c);
    view.querySelectorAll("[data-b-sw]").forEach((b) => {
      b.onclick = () => setQuickWeapon(b.dataset.bSw);
    });
    const bPickSp = document.getElementById("b-pick-sp");
    if (bPickSp) bPickSp.onclick = openSpellPickerModal;
    view.querySelectorAll("[data-b-sp-info]").forEach((el) => {
      el.onclick = () => { haptic(8); openGearDetailModal("spell", el.dataset.bSpInfo); };
    });
    view.querySelectorAll("[data-b-sp-roll]").forEach((b) => {
      b.onclick = () => rollSpellByObj(findSpell(b.dataset.bSpRoll));
    });
    const bPickFt = document.getElementById("b-pick-ft");
    if (bPickFt) bPickFt.onclick = () => { haptic(8); openBattleFeatsPickerModal(); };
    view.querySelectorAll("[data-b-ft]").forEach((el) => {
      el.onclick = (e) => { e.stopPropagation(); haptic(8); openFeatDetailModal(Number(el.dataset.bFt)); };
    });
    document.getElementById("b-open-gear").onclick = () => { renderGear(); switchTab("gear"); };
    document.getElementById("b-open-rules").onclick = () => { renderHandbook(); switchTab("handbook"); };
    document.getElementById("b-shake-toggle").onclick = async () => {
      const curOn = state.store.settings.shake_to_roll !== false;
      if (NEEDS_IOS_MOTION_PERM && !iosMotionGranted) {
        await requestIosMotionPermission();
        return;
      }
      const next = !curOn;
      state.store.settings.shake_to_roll = next;
      haptic(10); persist(); renderBattle(); renderDice();
      showToast(next ? "Тряска → d20: ВКЛ" : "Тряска → d20: ВЫКЛ");
    };

    if (c.hp_current === 0) {
      const mark = (ok) => {
        if (ok) {
          c.death_saves.success = Math.min(3, c.death_saves.success + 1);
          if (c.death_saves.success >= 3) { c.hp_current = 1; c.death_saves = { success: 0, fail: 0 }; showToast("Стабилизирован (+1 ХП)"); }
        } else {
          c.death_saves.fail = Math.min(3, c.death_saves.fail + 1);
          if (c.death_saves.fail >= 3) showToast("3 провала...");
        }
        haptic(18); persist(); renderAll();
      };
      document.getElementById("ds-ok").onclick = () => mark(true);
      document.getElementById("ds-fl").onclick = () => mark(false);
      document.getElementById("ds-d20").onclick = () => {
        const v = R.rollDie(20);
        if (v === 20) { c.hp_current = 1; c.death_saves = { success: 0, fail: 0 }; persist(); renderAll(); showRollModal({ title: "СПАС СМЕРТИ", total: 20, detail: "+1 ХП", sides: 20, crit: true }); }
        else if (v === 1) { mark(false); mark(false); showRollModal({ title: "СПАС СМЕРТИ", total: 1, detail: "2 провала", sides: 20, fumble: true }); }
        else { mark(v >= 10); showRollModal({ title: "СПАС СМЕРТИ", total: v, detail: v >= 10 ? "Успех" : "Провал", sides: 20 }); }
      };
    }

    view.querySelectorAll("[data-res]").forEach((b) => {
      b.onclick = () => {
        const [i, d] = b.dataset.res.split(":").map(Number);
        c.resources[i].current = Math.max(0, Math.min(c.resources[i].max, c.resources[i].current + d));
        haptic(10); persist(); renderBattle();
      };
    });
    view.querySelectorAll("[data-orb]").forEach((o) => {
      o.onclick = () => {
        const [i, k] = o.dataset.orb.split(":").map(Number);
        const r = c.resources[i];
        r.current = (k + 1 === r.current) ? k : (k + 1);
        haptic(10); persist(); renderBattle();
      };
    });

    document.getElementById("b-sr").onclick = () => {
      let n = 0;
      c.resources.forEach((r) => { if (r.reset === "short" && r.current < r.max) { r.current = r.max; n++; } });
      haptic(14); persist(); renderBattle();
      showToast(n > 0 ? `Кор. отдых: +${n}` : "Кор. ресурсы полные");
    };
    document.getElementById("b-hd").onclick = () => {
      if (c.hit_dice_current <= 0) { showToast("Нет костей хитов"); return; }
      c.hit_dice_current -= 1;
      const cm = R.statMod(c.stats.CON);
      const r = R.rollDie(c.hit_die);
      const heal = Math.max(1, r + cm);
      applyHpDelta(heal);
      showRollModal({ title: `КОСТЬ ХИТОВ d${c.hit_die}`, total: `+${heal}`, detail: `d${c.hit_die}(${r}) ${R.formatMod(cm)}`, sides: c.hit_die });
    };
    document.getElementById("b-lr").onclick = confirmLongRest;
  }

  // --- 2. DICE (Floating 3D Polyhedron over Dot Matrix + Low-Poly Grid) ---
  function poolFormula() {
    const parts = R.DICE_TYPES.filter((s) => state.dicePool[s] > 0).map((s) => `${state.dicePool[s]}d${s}`);
    const base = parts.length ? parts.join("+") : `1d${state.diceFocus}`;
    return state.diceBonus !== 0 ? `${base}${R.formatMod(state.diceBonus)}` : base;
  }

  function rollDice(fromShake = false) {
    const hasPool = Object.values(state.dicePool).some((v) => v > 0);
    const pool = hasPool ? { ...state.dicePool } : { [state.diceFocus]: 1 };
    const bonus = state.diceBonus;
    // Clear selected dice pool right after throwing so next selection starts clean
    if (hasPool || bonus !== 0) {
      state.dicePool = {};
      state.diceBonus = 0;
    }
    if (!hasPool && state.diceFocus === 20) {
      doD20Check(fromShake ? "Встряхивание · d20" : "БРОСОК d20", bonus, fromShake);
      return;
    }
    const run = (shakeFlag = false) => {
      const res = R.rollPool(pool, bonus);
      const title = res.parts.map((p) => `${p.count}d${p.sides}`).join("+") + (bonus ? R.formatMod(bonus) : "");
      const detail = res.parts.map((p) => `d${p.sides}[${p.rolls.join(",")}]`).join(" ") + (bonus ? ` ${R.formatMod(bonus)}` : "");
      const single20 = res.count === 1 && res.parts[0].sides === 20;
      showRollModal({
        title: shakeFlag ? `Встряхивание · ${title}` : title,
        total: res.total,
        detail,
        sides: res.maxSides,
        crit: single20 && res.parts[0].rolls[0] === 20,
        fumble: single20 && res.parts[0].rolls[0] === 1,
        onReroll: () => run(false),
        onShakeReroll: () => run(true),
        fromShake: shakeFlag,
      });
    };
    run(fromShake);
  }

  function renderDice() {
    const c = ch();
    ensureLoadout(c);
    const t = theme();
    const actW = getActiveWeapon(c);
    const actAtk = actW ? getWeaponAtkBonus(actW, c) : 0;
    const actDmgMod = actW ? getWeaponDmgBonus(actW, c) : 0;
    const myWeapons = c.my_weapons.map((id) => findWeapon(id)).filter(Boolean);
    const hasPool = Object.values(state.dicePool).some((v) => v > 0);
    const view = document.getElementById("view-dice");
    view.innerHTML = `
      <!-- Floating 3D Polyhedron -->
      <div class="stage-hero" style="flex-direction:column;gap:4px">
        <div id="dice-hero-lbl" style="font-size:13px;font-weight:900;letter-spacing:.16em;text-transform:uppercase;color:var(--accent)">d${state.diceFocus}</div>
        <canvas id="dice-hero-canvas" style="width:154px;height:154px;cursor:pointer" title="Бросить"></canvas>
        <div class="seg-bar" style="width:100%;margin-top:4px">
          <button class="seg-item ${state.diceMode === "dis" ? "active" : ""}" data-dm="dis">Помеха</button>
          <button class="seg-item ${state.diceMode === "normal" ? "active" : ""}" data-dm="normal">Обычн.</button>
          <button class="seg-item ${state.diceMode === "adv" ? "active" : ""}" data-dm="adv">Преим.</button>
        </div>
      </div>

      <!-- Roll Action Bar -->
      <div style="display:grid;grid-template-columns:1fr auto auto;gap:6px;align-items:stretch">
        <button class="btn btn-solid" id="d-go" style="font-size:13px">БРОСИТЬ ${esc(poolFormula())}</button>
        <div style="display:flex;align-items:center;border:1.5px solid var(--border);background:var(--bg-card)">
          <button class="mini-pm" style="border:none;height:100%;width:28px" id="d-bm">−</button>
          <span style="font-size:11px;font-weight:900;min-width:24px;text-align:center">${R.formatMod(state.diceBonus)}</span>
          <button class="mini-pm" style="border:none;height:100%;width:28px" id="d-bp">+</button>
        </div>
        ${hasPool || state.diceBonus !== 0 ? `<button class="btn btn-bare" id="d-clr">✕</button>` : ""}
      </div>

      <!-- Quick Weapon Roll Bar -->
      <div class="qw-bar">
        <div class="qw-head">
          <span style="font-size:10px;font-weight:800;letter-spacing:.08em;color:var(--text-muted)">${actW ? `⚡ ${esc(actW.name)}${actW.bonus ? ` ${R.formatMod(actW.bonus)}` : ""}` : "ОРУЖИЕ ДЛЯ БЫСТРЫХ БРОСКОВ"}</span>
          <button class="btn btn-sm btn-bare" id="d-pick-w" type="button" style="padding:3px 9px;font-size:11px">${actW ? "Сменить ▾" : "+ Выбрать"}</button>
        </div>
        ${actW ? `
          <div class="qw-actions ${hasWeaponDamage(actW) ? "" : "single"}">
            <button class="btn btn-sm btn-solid" id="d-w-atk" type="button">Атака ${R.formatMod(actAtk)}</button>
            ${hasWeaponDamage(actW) ? `<button class="btn btn-sm btn-red" id="d-w-dmg" type="button">Урон ${esc(actW.dmg)}${actDmgMod ? R.formatMod(actDmgMod) : ""}</button>` : ""}
          </div>
          ${myWeapons.length > 1 ? `
            <div class="qw-pills">
              ${myWeapons.map((w) => `<button class="qw-pill ${w.id === actW.id ? "active" : ""}" data-d-sw="${w.id}" type="button">${esc(w.name)}</button>`).join("")}
            </div>` : ""}
        ` : ``}
      </div>

      <!-- 7 Dice -->
      <div class="dice-grid">
        ${R.DICE_TYPES.map((s) => `
          <div class="die-cell ${state.diceFocus === s ? "sel" : ""}" data-die="${s}">
            ${state.dicePool[s] > 0 ? `<span class="die-cnt">×${state.dicePool[s]}</span>` : ""}
            <canvas data-mini="${s}" width="92" height="92"></canvas>
            <span>d${s}</span>
          </div>
        `).join("")}
      </div>
      ${NEEDS_IOS_MOTION_PERM && !iosMotionGranted && state.store.settings.shake_to_roll !== false
        ? `<button class="btn btn-sm btn-gold" id="d-ios-motion" type="button" style="width:100%">Разрешить броски тряской (iPhone)</button>`
        : `<div style="font-size:10px;color:var(--text-muted);text-align:center">Потряси телефон — бросить ${hasPool ? esc(poolFormula()) : `d${state.diceFocus}`} · На других экранах — быстрый d20</div>`}

      ${state.rollHistory.length > 0 ? `
      <div class="panel">
        <div class="sec-head"><span>ПОСЛЕДНИЕ БРОСКИ</span><span>${state.rollHistory.length}</span></div>
        <div class="flat-list">
          ${state.rollHistory.slice(0, 5).map((h) => `
            <div class="flat-row">
              <span style="font-size:11px"><b>${esc(h.title)}</b> <span style="color:var(--text-muted)">${esc(h.detail)}</span></span>
              <span style="font-size:15px;font-weight:900;color:var(--gold)">${esc(String(h.total))}</span>
            </div>
          `).join("")}
        </div>
      </div>` : ""}
    `;

    view.querySelectorAll("[data-mini]").forEach((cv) => renderCanvas3D(cv, "die", Number(cv.dataset.mini), 0.65, 0.35, t));
    document.getElementById("dice-hero-canvas").onclick = () => rollDice(false);
    document.getElementById("d-go").onclick = () => rollDice(false);
    const clr = document.getElementById("d-clr");
    if (clr) clr.onclick = () => { state.dicePool = {}; state.diceBonus = 0; haptic(10); renderDice(); };
    document.getElementById("d-bm").onclick = () => { state.diceBonus -= 1; haptic(8); renderDice(); };
    document.getElementById("d-bp").onclick = () => { state.diceBonus += 1; haptic(8); renderDice(); };
    document.getElementById("d-pick-w").onclick = openWeaponPickerModal;
    const dWAtk = document.getElementById("d-w-atk");
    const dIosM = document.getElementById("d-ios-motion");
    if (dIosM) dIosM.onclick = () => { requestIosMotionPermission(); };
    if (dWAtk) dWAtk.onclick = () => rollWeaponAttack(actW, c);
    const dWDmg = document.getElementById("d-w-dmg");
    if (dWDmg) dWDmg.onclick = () => rollWeaponDamage(actW, c);
    view.querySelectorAll("[data-d-sw]").forEach((b) => {
      b.onclick = () => setQuickWeapon(b.dataset.dSw);
    });
    view.querySelectorAll("[data-dm]").forEach((b) => { b.onclick = () => { state.diceMode = b.dataset.dm; haptic(8); renderDice(); }; });

    view.querySelectorAll("[data-die]").forEach((tile) => {
      const s = Number(tile.dataset.die);
      let timer = null, suppressClick = false, startX = 0, startY = 0;
      const instant = () => {
        state.diceFocus = s;
        if (s === 20) doD20Check("d20", state.diceBonus);
        else {
          const run = () => {
            const res = R.rollPool({ [s]: 1 }, state.diceBonus);
            showRollModal({ title: `1d${s}`, total: res.total, detail: `d${s}[${res.parts[0].rolls[0]}]`, sides: s, onReroll: run });
          };
          run();
        }
      };
      tile.addEventListener("pointerdown", (e) => {
        if (e.button === 2) return;
        suppressClick = false;
        startX = e.clientX;
        startY = e.clientY;
        clearTimeout(timer);
        timer = setTimeout(() => {
          suppressClick = true;
          instant();
        }, 360);
      });
      tile.addEventListener("pointermove", (e) => {
        if (!timer) return;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) {
          clearTimeout(timer);
          timer = null;
        }
      });
      const cancelHold = () => { clearTimeout(timer); timer = null; };
      tile.addEventListener("pointerup", cancelHold);
      tile.addEventListener("pointercancel", cancelHold);
      tile.addEventListener("pointerleave", cancelHold);
      tile.addEventListener("click", () => {
        if (suppressClick) { suppressClick = false; return; }
        state.diceFocus = s;
        state.dicePool[s] = Math.min(20, (state.dicePool[s] || 0) + 1);
        state.diceSpinBoost = 0.5;
        haptic(10); renderDice();
      });
      tile.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        cancelHold();
        suppressClick = true;
        instant();
      });
    });
  }

  // --- 2b. GEAR COMPENDIUM (Dedicated Filter Sheet + 3 Grid Modes + All Official 5e Books) ---
  function countActiveGearFilters() {
    if (state.gearSub === "spells") {
      return (state.spellLvl !== "ALL" ? 1 : 0) + (state.spellComp !== "ALL" ? 1 : 0) + (state.spellMyClass ? 1 : 0) + (state.spellSort !== "lvl_asc" ? 1 : 0);
    }
    if (state.gearSub === "weapons") {
      return (state.weaponCat !== "ALL" ? 1 : 0) + (state.weaponProp !== "ALL" ? 1 : 0) + (state.weaponOnlyMine ? 1 : 0) + (state.weaponSort !== "cat" ? 1 : 0);
    }
    return (state.armorCat !== "ALL" ? 1 : 0) + (state.armorFlag !== "ALL" ? 1 : 0) + (state.armorSort !== "ac_asc" ? 1 : 0);
  }

  function weaponAvgDmg(w) {
    const parsed = w.dice ? { pool: w.dice, bonus: 0 } : C.parseFormula(w.dmg);
    if (!parsed) return (w.dmg === "1" ? 1 : 0) + getWeaponBonus(w);
    return Object.entries(parsed.pool).reduce((acc, [s, cnt]) => acc + Number(cnt) * ((Number(s) + 1) / 2), 0) + (parsed.bonus || 0) + getWeaponBonus(w);
  }

  function calcArmorAc(a, c) {
    const dexMod = R.statMod(c.stats.DEX);
    if (a.isShield) return c.ac + a.baseAc;
    if (a.dexCap === 0) return a.baseAc;
    if (a.dexCap === 2) return a.baseAc + Math.min(2, dexMod);
    return a.baseAc + dexMod;
  }

  function openGearFiltersModal() {
    const c = ch();
    ensureLoadout(c);
    const draw = () => {
      let body = "";
      if (state.gearSub === "spells") {
        const hbCnt = state.store.custom_spells.length;
        const lvls = [["ALL", "Все"], ["PREP", `★ Мои (${c.prepared_spells.length})`], ["HB", `Свои HB (${hbCnt})`], ["0", "Заг."], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"], ["7", "7"], ["8", "8"], ["9", "9"]];
        const comps = [["ALL", "Все"], ["V", "В"], ["S", "С"], ["M", "М"], ["NOM", "Без М"], ["CONC", "Конц."], ["NOCONC", "Без конц."]];
        const sorts = [["lvl_asc", "Круг ↑"], ["lvl_desc", "Круг ↓"], ["comp", "Компоненты"], ["name", "А–Я"]];
        body = `
          <div class="flt-section">
            <div class="flt-lbl">Класс</div>
            <div class="flt-grid">
              <button class="f-chip ${!state.spellMyClass ? "active" : ""}" data-fm="0" type="button">Все классы</button>
              <button class="f-chip ${state.spellMyClass ? "active" : ""}" data-fm="1" type="button">Только ${esc(c.char_class)}</button>
            </div>
          </div>
          <div class="flt-section">
            <div class="flt-lbl">Круг заклинания</div>
            <div class="flt-grid">${lvls.map(([id, lbl]) => `<button class="f-chip ${state.spellLvl === id ? "active" : ""}" data-fl="${id}" type="button">${lbl}</button>`).join("")}</div>
          </div>
          <div class="flt-section">
            <div class="flt-lbl">Компоненты и концентрация</div>
            <div class="flt-grid">${comps.map(([id, lbl]) => `<button class="f-chip ${state.spellComp === id ? "active" : ""}" data-fc="${id}" type="button">${lbl}</button>`).join("")}</div>
          </div>
          <div class="flt-section">
            <div class="flt-lbl">Сортировка</div>
            <div class="flt-grid">${sorts.map(([id, lbl]) => `<button class="f-chip ${state.spellSort === id ? "active" : ""}" data-fs="${id}" type="button">${lbl}</button>`).join("")}</div>
          </div>
        `;
      } else if (state.gearSub === "weapons") {
        const hbCnt = state.store.custom_weapons.length;
        const cats = ["ALL", "HB", "Прост. рук.", "Прост. дальн.", "Воин. рук.", "Воин. дальн.", "Огнестрел", "Особое"];
        const props = [["ALL", "Все"], ["фехт", "Фехтовальное"], ["лёгк", "Лёгкое"], ["двуруч", "Двуручное"], ["универс", "Универсальное"], ["метат", "Метательное"], ["досяг", "Досягаемость"]];
        const sorts = [["cat", "По типу"], ["dmg_desc", "Урон ↓"], ["name", "А–Я"]];
        body = `
          <div class="flt-section">
            <div class="flt-lbl">Личное оружие</div>
            <div class="flt-grid">
              <button class="f-chip ${!state.weaponOnlyMine ? "active" : ""}" data-wm="0" type="button">Всё оружие</button>
              <button class="f-chip ${state.weaponOnlyMine ? "active" : ""}" data-wm="1" type="button">★ Моё (${c.my_weapons.length})</button>
            </div>
          </div>
          <div class="flt-section">
            <div class="flt-lbl">Категория оружия</div>
            <div class="flt-grid">${cats.map((x) => `<button class="f-chip ${state.weaponCat === x ? "active" : ""}" data-wc="${esc(x)}" type="button">${x === "ALL" ? "Всё" : x === "HB" ? `Свои HB (${hbCnt})` : esc(x)}</button>`).join("")}</div>
          </div>
          <div class="flt-section">
            <div class="flt-lbl">Свойство</div>
            <div class="flt-grid">${props.map(([id, lbl]) => `<button class="f-chip ${state.weaponProp === id ? "active" : ""}" data-wp="${id}" type="button">${lbl}</button>`).join("")}</div>
          </div>
          <div class="flt-section">
            <div class="flt-lbl">Сортировка</div>
            <div class="flt-grid">${sorts.map(([id, lbl]) => `<button class="f-chip ${state.weaponSort === id ? "active" : ""}" data-ws="${id}" type="button">${lbl}</button>`).join("")}</div>
          </div>
        `;
      } else {
        const cats = ["ALL", "Лёгкая", "Средняя", "Тяжёлая", "Особая", "Щит"];
        const flags = [["ALL", "Вся"], ["NO_STEALTH", "Без помехи Скрытн."], ["NO_STR", "Без треб. СИЛ"]];
        const sorts = [["ac_asc", "КД ↑"], ["ac_desc", "КД ↓"], ["name", "А–Я"]];
        body = `
          <div class="flt-section">
            <div class="flt-lbl">Тип брони</div>
            <div class="flt-grid">${cats.map((x) => `<button class="f-chip ${state.armorCat === x ? "active" : ""}" data-ac="${esc(x)}" type="button">${x === "ALL" ? "Вся" : esc(x)}</button>`).join("")}</div>
          </div>
          <div class="flt-section">
            <div class="flt-lbl">Ограничения</div>
            <div class="flt-grid">${flags.map(([id, lbl]) => `<button class="f-chip ${state.armorFlag === id ? "active" : ""}" data-af="${id}" type="button">${lbl}</button>`).join("")}</div>
          </div>
          <div class="flt-section">
            <div class="flt-lbl">Сортировка</div>
            <div class="flt-grid">${sorts.map(([id, lbl]) => `<button class="f-chip ${state.armorSort === id ? "active" : ""}" data-as="${id}" type="button">${lbl}</button>`).join("")}</div>
          </div>
        `;
      }

      modalSheet.innerHTML = `
        <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Фильтры и сортировка</div>
        <div class="hb-form">${body}</div>
        <div class="sheet-actions">
          <button id="flt-reset" class="btn btn-bare" type="button">Сбросить</button>
          <button id="flt-ok" class="btn btn-solid" type="button">Готово</button>
        </div>
      `;

      modalSheet.querySelectorAll("[data-fm]").forEach((b) => { b.onclick = () => { state.spellMyClass = b.dataset.fm === "1"; state.spellLimit = 40; haptic(8); draw(); renderGear(); }; });
      modalSheet.querySelectorAll("[data-fl]").forEach((b) => { b.onclick = () => { state.spellLvl = b.dataset.fl; state.spellLimit = 40; haptic(8); draw(); renderGear(); }; });
      modalSheet.querySelectorAll("[data-fc]").forEach((b) => { b.onclick = () => { state.spellComp = b.dataset.fc; state.spellLimit = 40; haptic(8); draw(); renderGear(); }; });
      modalSheet.querySelectorAll("[data-fs]").forEach((b) => { b.onclick = () => { state.spellSort = b.dataset.fs; state.spellLimit = 40; haptic(8); draw(); renderGear(); }; });
      modalSheet.querySelectorAll("[data-wm]").forEach((b) => { b.onclick = () => { state.weaponOnlyMine = b.dataset.wm === "1"; haptic(8); draw(); renderGear(); }; });
      modalSheet.querySelectorAll("[data-wc]").forEach((b) => { b.onclick = () => { state.weaponCat = b.dataset.wc; haptic(8); draw(); renderGear(); }; });
      modalSheet.querySelectorAll("[data-wp]").forEach((b) => { b.onclick = () => { state.weaponProp = b.dataset.wp; haptic(8); draw(); renderGear(); }; });
      modalSheet.querySelectorAll("[data-ws]").forEach((b) => { b.onclick = () => { state.weaponSort = b.dataset.ws; haptic(8); draw(); renderGear(); }; });
      modalSheet.querySelectorAll("[data-ac]").forEach((b) => { b.onclick = () => { state.armorCat = b.dataset.ac; haptic(8); draw(); renderGear(); }; });
      modalSheet.querySelectorAll("[data-af]").forEach((b) => { b.onclick = () => { state.armorFlag = b.dataset.af; haptic(8); draw(); renderGear(); }; });
      modalSheet.querySelectorAll("[data-as]").forEach((b) => { b.onclick = () => { state.armorSort = b.dataset.as; haptic(8); draw(); renderGear(); }; });

      document.getElementById("flt-reset").onclick = () => {
        if (state.gearSub === "spells") { state.spellLvl = "ALL"; state.spellComp = "ALL"; state.spellSort = "lvl_asc"; state.spellMyClass = false; state.spellLimit = 40; }
        else if (state.gearSub === "weapons") { state.weaponCat = "ALL"; state.weaponProp = "ALL"; state.weaponSort = "cat"; state.weaponOnlyMine = false; }
        else { state.armorCat = "ALL"; state.armorFlag = "ALL"; state.armorSort = "ac_asc"; }
        haptic(10); draw(); renderGear();
      };
      document.getElementById("flt-ok").onclick = closeModal;
    };
    draw();
    modalBackdrop.classList.add("open");
  }

  function buildSpellStatsHtml(sp) {
    const durTxt = sp.conc ? `Конц., ${sp.duration}` : sp.duration;
    return `
      <div class="spell-stats-box">
        <div class="spell-kv-grid">
          <div class="spell-kv"><span>Время</span>${esc(sp.castTime)}</div>
          <div class="spell-kv"><span>Дистанция</span>${esc(sp.range)}</div>
          <div class="spell-kv"><span>Компоненты</span>${esc(sp.comp)}</div>
          <div class="spell-kv"><span>Длительность</span>${esc(durTxt)}</div>
        </div>
        <div class="spell-kv"><span>Классы</span>${esc(sp.classes.join(", "))}</div>
        ${sp.desc ? `<div class="spell-summary"><span style="font-size:9px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted);display:block;margin-bottom:2px">Кратко</span>${esc(sp.desc)}</div>` : ""}
      </div>
    `;
  }

  function buildSpellFullDescHtml(sp) {
    const D = window.DndSpellDescs;
    const full = D && typeof D.getFullDescription === "function"
      ? D.getFullDescription(sp)
      : { text: sp.desc || "", higher: null };
    const paras = String(full.text || "").split(/\n\n+/).filter(Boolean);
    return `
      <div class="spell-full-box">
        ${paras.map((p) => `<p>${esc(p)}</p>`).join("")}
        ${full.higher ? `<div class="spell-higher"><b>На больших уровнях:</b> ${esc(full.higher)}</div>` : ""}
      </div>
    `;
  }

  function openGearDetailModal(kind, id) {
    const c = ch();
    const pb = R.profBonus(c.level);
    const strMod = R.statMod(c.stats.STR);
    const dexMod = R.statMod(c.stats.DEX);

    if (kind === "spell") {
      const sp = findSpell(id);
      if (!sp) return;
      let descOpen = false;
      const drawSpell = () => {
        const prep = c.prepared_spells.includes(sp.id);
        const lvlTxt = sp.level === 0 ? "Заговор" : `${sp.level} круг`;
        modalSheet.innerHTML = `
          <div style="font-size:15px;font-weight:800">${esc(sp.name)}</div>
          <div class="comp-meta">${lvlTxt} · ${esc(sp.school)}${sp.conc ? " · <b>Конц.</b>" : ""}${sp.source ? ` · <span class="tag-mini ${sp.custom ? "tag-hb" : ""}">${esc(sp.source)}</span>` : ""}</div>
          ${buildSpellStatsHtml(sp)}
          <button id="gd-desc-tog" class="btn btn-sm ${descOpen ? "btn-solid" : "btn-bare"}" type="button" style="width:100%">${descOpen ? "Скрыть описание ▴" : "Описание ▾"}</button>
          ${descOpen ? buildSpellFullDescHtml(sp) : ""}
          <div class="sheet-actions">
            <button id="gd-prep" class="btn ${prep ? "btn-gold" : "btn-bare"}" type="button">${prep ? "★ В личных" : "☆ В личные"}</button>
            ${sp.roll ? `<button id="gd-roll" class="btn btn-solid" type="button">Бросить ${esc(sp.roll)}</button>` : `<button id="gd-x" class="btn btn-solid" type="button">Готово</button>`}
          </div>
          ${sp.custom ? `<button id="gd-sp-edit" class="btn btn-cyan" type="button" style="width:100%">✎ Редактировать / удалить (HB)</button>` : ""}
        `;
        document.getElementById("gd-desc-tog").onclick = () => {
          descOpen = !descOpen;
          haptic(8);
          drawSpell();
        };
        document.getElementById("gd-prep").onclick = () => {
          toggleMySpell(sp.id);
          drawSpell();
        };
        const rb = document.getElementById("gd-roll");
        if (rb) rb.onclick = () => rollSpellByObj(sp);
        const xb = document.getElementById("gd-x");
        if (xb) xb.onclick = closeModal;
        const eb = document.getElementById("gd-sp-edit");
        if (eb) eb.onclick = () => openCustomSpellModal(sp);
      };
      drawSpell();
    } else if (kind === "weapon") {
      ensureLoadout(c);
      const w = findWeapon(id);
      if (!w) return;
      const atkBonus = getWeaponAtkBonus(w, c);
      const dmgMod = getWeaponDmgBonus(w, c);
      const isMine = c.my_weapons.includes(w.id);
      const isAct = c.active_weapon_id === w.id;
      modalSheet.innerHTML = `
        <div style="font-size:16px;font-weight:800">${esc(w.name)}${w.bonus ? ` ${R.formatMod(w.bonus)}` : ""}</div>
        <div class="comp-meta">${esc(w.cat)} · <span class="tag-mini ${w.custom ? "tag-hb" : ""}">${esc(w.src || "PHB")}</span> · ${esc(w.weight)} · ${esc(w.cost)}</div>
        <div style="font-size:22px;font-weight:900;color:var(--gold)">${esc(w.dmg)} <span style="font-size:13px;color:var(--text-muted)">${esc(w.dtype)}</span></div>
        <div class="comp-desc">${esc(w.props)}</div>
        <div class="sheet-actions">
          <button id="gd-wmine" class="btn ${isMine ? "btn-gold" : "btn-bare"}" type="button">${isMine ? "★ Личное" : "☆ В личное"}</button>
          <button id="gd-wquick" class="btn ${isAct ? "btn-green" : "btn-bare"}" type="button">${isAct ? "⚡ Для бросков" : "⚡ Быстр. бросок"}</button>
        </div>
        <div class="sheet-actions">
          <button id="gd-atk" class="btn btn-solid" type="button">Атака ${R.formatMod(atkBonus)}</button>
          ${hasWeaponDamage(w) ? `<button id="gd-dmg" class="btn btn-red" type="button">Урон ${esc(w.dmg)}${dmgMod ? R.formatMod(dmgMod) : ""}</button>` : `<button id="gd-x" class="btn btn-bare" type="button">Закрыть</button>`}
        </div>
        <div class="sheet-actions ${w.custom ? "" : "single"}">
          <button id="gd-bag" class="btn btn-bare" type="button">+ В сумку</button>
          ${w.custom ? `<button id="gd-w-edit" class="btn btn-cyan" type="button">✎ Править (HB)</button>` : ""}
        </div>
      `;
      document.getElementById("gd-wmine").onclick = () => {
        toggleMyWeapon(w.id);
        openGearDetailModal("weapon", w.id);
      };
      document.getElementById("gd-wquick").onclick = () => {
        setQuickWeapon(w.id);
        showToast(`«${w.name}» выбрано для быстрых бросков`);
        openGearDetailModal("weapon", w.id);
      };
      document.getElementById("gd-atk").onclick = () => rollWeaponAttack(w, c);
      const db = document.getElementById("gd-dmg");
      if (db) db.onclick = () => rollWeaponDamage(w, c);
      const xb = document.getElementById("gd-x");
      if (xb) xb.onclick = closeModal;
      const web = document.getElementById("gd-w-edit");
      if (web) web.onclick = () => openCustomWeaponModal(w);
      document.getElementById("gd-bag").onclick = () => {
        if (!Array.isArray(c.bag)) c.bag = [];
        c.bag.unshift({ name: w.name, qty: 1, note: `${w.dmg} ${w.dtype}${w.props !== "—" ? ` · ${w.props}` : ""}` });
        haptic(12); persist(); renderInventory(); closeModal();
        showToast(`«${w.name}» добавлено в Сумку`);
      };
    } else {
      const a = C.ARMORS.find((x) => x.id === id);
      if (!a) return;
      const calcAc = calcArmorAc(a, c);
      modalSheet.innerHTML = `
        <div style="font-size:16px;font-weight:800">${esc(a.name)}</div>
        <div class="comp-meta">${esc(a.cat)} · <span class="tag-mini">${esc(a.src || "PHB")}</span> · ${esc(a.weight)} · ${esc(a.cost)}</div>
        <div class="comp-desc" style="text-align:left;width:100%">${esc(a.desc)}</div>
        <div class="sheet-actions">
          <button id="gd-eq" class="btn btn-green" type="button">${a.isShield ? `+${a.baseAc} КД (→ ${calcAc})` : `Надеть (КД → ${calcAc})`}</button>
          <button id="gd-bag" class="btn btn-bare" type="button">+ В сумку</button>
        </div>
      `;
      document.getElementById("gd-eq").onclick = () => {
        c.ac = calcAc; haptic(14); persist(); renderAll(); closeModal();
        showToast(`${a.name}: КД теперь ${c.ac}`);
      };
      document.getElementById("gd-bag").onclick = () => {
        if (!Array.isArray(c.bag)) c.bag = [];
        c.bag.unshift({ name: a.name, qty: 1, note: `${a.cat} · ${a.weight}` });
        haptic(12); persist(); renderInventory(); closeModal();
        showToast(`«${a.name}» добавлено в Сумку`);
      };
    }
    modalBackdrop.classList.add("open");
  }

  function renderGear() {
    const c = ch();
    ensureLoadout(c);
    const view = document.getElementById("view-gear");
    const q = state.gearQuery.trim().toLowerCase();
    const pb = R.profBonus(c.level);
    const strMod = R.statMod(c.stats.STR);
    const dexMod = R.statMod(c.stats.DEX);
    const activeFlts = countActiveGearFilters();
    const layoutLbl = state.gearLayout === "cards" ? "☰ 1" : state.gearLayout === "grid2" ? "⊞ 2" : "≡ Сп.";
    const gridClass = state.gearLayout === "grid2" ? "gear-grid-2" : state.gearLayout === "compact" ? "gear-grid-compact" : "gear-grid-1";

    let listHtml = "";
    let countNote = "";

    if (state.gearSub === "spells") {
      const filtered = allSpells().filter((sp) => {
        if (state.spellMyClass && !sp.custom && !sp.classes.includes(c.char_class)) return false;
        if (state.spellLvl === "PREP" && !c.prepared_spells.includes(sp.id)) return false;
        if (state.spellLvl === "HB" && !sp.custom) return false;
        if (state.spellLvl !== "ALL" && state.spellLvl !== "PREP" && state.spellLvl !== "HB" && sp.level !== Number(state.spellLvl)) return false;
        if (state.spellComp === "V" && !sp.comp.includes("В")) return false;
        if (state.spellComp === "S" && !sp.comp.includes("С")) return false;
        if (state.spellComp === "M" && !sp.comp.includes("М")) return false;
        if (state.spellComp === "NOM" && sp.comp.includes("М")) return false;
        if (state.spellComp === "CONC" && !sp.conc) return false;
        if (state.spellComp === "NOCONC" && sp.conc) return false;
        if (q && !sp.name.toLowerCase().includes(q) && !sp.desc.toLowerCase().includes(q) && !sp.school.toLowerCase().includes(q) && !(sp.source || "").toLowerCase().includes(q)) return false;
        return true;
      });
      filtered.sort((a, b) => {
        const hbOrd = (a.custom === b.custom ? 0 : a.custom ? -1 : 1);
        if (state.spellSort === "lvl_desc") return hbOrd || (b.level - a.level) || a.name.localeCompare(b.name, "ru");
        if (state.spellSort === "comp") return hbOrd || a.comp.localeCompare(b.comp, "ru") || (a.level - b.level) || a.name.localeCompare(b.name, "ru");
        if (state.spellSort === "name") return hbOrd || a.name.localeCompare(b.name, "ru");
        return hbOrd || (a.level - b.level) || a.name.localeCompare(b.name, "ru");
      });

      const shown = filtered.slice(0, state.spellLimit);
      countNote = `Показано ${shown.length} из ${filtered.length}`;
      if (filtered.length === 0) {
        listHtml = `<div class="panel" style="text-align:center;font-size:12px;color:var(--text-muted)">Ничего не найдено</div>`;
      } else if (state.gearLayout === "grid2") {
        listHtml = `<div class="${gridClass}">` + shown.map((sp) => {
          const prep = c.prepared_spells.includes(sp.id);
          return `
            <div class="tile-2" data-gd="spell:${sp.id}">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                  <span class="tag-mini ${sp.custom ? "tag-hb" : ""}">${sp.level === 0 ? "Заг." : `${sp.level} кр`}</span>
                  <span style="font-size:10px;color:${prep ? "var(--gold)" : sp.custom ? "var(--cyan)" : "var(--text-muted)"}">${prep ? "★" : esc(sp.source || "")}</span>
                </div>
                <div class="tile-2-title">${esc(sp.name)}</div>
              </div>
              <div class="comp-meta" style="font-size:10px">${esc(sp.comp)}${sp.conc ? " · К" : ""}${sp.roll ? ` · <b>${esc(sp.roll)}</b>` : ""}</div>
            </div>
          `;
        }).join("") + `</div>`;
      } else if (state.gearLayout === "compact") {
        listHtml = `<div class="${gridClass}">` + shown.map((sp) => {
          const prep = c.prepared_spells.includes(sp.id);
          return `
            <div class="row-compact" data-gd="spell:${sp.id}">
              <div style="min-width:0">
                <div style="font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${prep ? "★ " : ""}${esc(sp.name)}</div>
                <div style="font-size:10px;color:var(--text-muted)">${esc(sp.school)} · ${esc(sp.comp)}${sp.conc ? " · Конц." : ""} · ${esc(sp.source || "")}</div>
              </div>
              <span class="tag-mini ${sp.custom ? "tag-hb" : ""}" style="flex-shrink:0">${sp.level === 0 ? "Заг." : `${sp.level} кр`}</span>
            </div>
          `;
        }).join("") + `</div>`;
      } else {
        listHtml = `<div class="${gridClass}">` + shown.map((sp) => {
          const prep = c.prepared_spells.includes(sp.id);
          const lvlTxt = sp.level === 0 ? "Заговор" : `${sp.level} круг`;
          const isOpen = state.expandedSpells.has(sp.id);
          return `
            <div class="comp-card">
              <div class="comp-head">
                <div>
                  <div class="comp-title">${esc(sp.name)}</div>
                  <div class="comp-meta">${lvlTxt} · ${esc(sp.school)}${sp.conc ? " · <b>Конц.</b>" : ""}${sp.source ? ` · <span class="tag-mini ${sp.custom ? "tag-hb" : ""}">${esc(sp.source)}</span>` : ""}</div>
                </div>
                <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
                  ${sp.custom ? `<button class="btn btn-sm btn-cyan" data-sp-edit="${sp.id}" type="button" style="padding:4px 8px" title="Редактировать">✎</button>` : ""}
                  <button class="btn btn-sm ${prep ? "btn-gold" : "btn-bare"}" data-sp-prep="${sp.id}" type="button" style="padding:4px 9px">${prep ? "★" : "☆"}</button>
                </div>
              </div>
              ${buildSpellStatsHtml(sp)}
              <div class="comp-actions">
                <button class="btn btn-sm ${isOpen ? "btn-solid" : "btn-bare"}" data-sp-desc="${sp.id}" type="button">${isOpen ? "Скрыть описание ▴" : "Описание ▾"}</button>
                ${sp.roll ? `<button class="btn btn-sm btn-solid" data-sp-roll="${sp.id}" type="button">Бросить ${esc(sp.roll)}</button>` : ""}
              </div>
              <div data-sp-full="${sp.id}">${isOpen ? buildSpellFullDescHtml(sp) : ""}</div>
            </div>
          `;
        }).join("") + `</div>`;
      }
      if (filtered.length > shown.length) {
        listHtml += `<button class="btn btn-bare" id="g-more" type="button" style="width:100%;margin-top:6px">Показать ещё (${shown.length} из ${filtered.length})</button>`;
      }
    } else if (state.gearSub === "weapons") {
      const filtered = allWeapons().filter((w) => {
        if (state.weaponOnlyMine && !c.my_weapons.includes(w.id)) return false;
        if (state.weaponCat === "HB" && !w.custom) return false;
        if (state.weaponCat !== "ALL" && state.weaponCat !== "HB" && w.cat !== state.weaponCat) return false;
        if (state.weaponProp !== "ALL" && !w.props.toLowerCase().includes(state.weaponProp)) return false;
        if (q && !w.name.toLowerCase().includes(q) && !w.props.toLowerCase().includes(q) && !w.dtype.toLowerCase().includes(q) && !(w.src || "").toLowerCase().includes(q)) return false;
        return true;
      });
      if (state.weaponSort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name, "ru"));
      else if (state.weaponSort === "dmg_desc") filtered.sort((a, b) => weaponAvgDmg(b) - weaponAvgDmg(a));

      countNote = `Оружие: ${filtered.length}`;
      if (filtered.length === 0) {
        listHtml = `<div class="panel" style="text-align:center;font-size:12px;color:var(--text-muted)">Ничего не найдено</div>`;
      } else if (state.gearLayout === "grid2") {
        listHtml = `<div class="${gridClass}">` + filtered.map((w) => {
          const isMine = c.my_weapons.includes(w.id);
          const isAct = c.active_weapon_id === w.id;
          return `
          <div class="tile-2" data-gd="weapon:${w.id}">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <span class="tag-mini ${w.custom ? "tag-hb" : ""}">${isAct ? "⚡ " : isMine ? "★ " : ""}${esc(w.src || "PHB")}</span>
                <span style="font-size:12px;font-weight:800;color:var(--gold)">${esc(w.dmg)}</span>
              </div>
              <div class="tile-2-title">${esc(w.name)}${w.bonus ? ` ${R.formatMod(w.bonus)}` : ""}</div>
            </div>
            <div class="comp-meta" style="font-size:10px">${esc(w.cat)} · ${esc(w.dtype)}</div>
          </div>
        `;
        }).join("") + `</div>`;
      } else if (state.gearLayout === "compact") {
        listHtml = `<div class="${gridClass}">` + filtered.map((w) => {
          const isMine = c.my_weapons.includes(w.id);
          const isAct = c.active_weapon_id === w.id;
          return `
          <div class="row-compact" data-gd="weapon:${w.id}">
            <div style="min-width:0">
              <div style="font-size:13px;font-weight:700">${isAct ? "⚡ " : isMine ? "★ " : ""}${esc(w.name)}${w.bonus ? ` ${R.formatMod(w.bonus)}` : ""}</div>
              <div style="font-size:10px;color:var(--text-muted)">${esc(w.cat)} · ${esc(w.dtype)} · ${esc(w.src || "PHB")}</div>
            </div>
            <span style="font-size:13px;font-weight:800;color:var(--gold);flex-shrink:0">${esc(w.dmg)}</span>
          </div>
        `;
        }).join("") + `</div>`;
      } else {
        listHtml = `<div class="${gridClass}">` + filtered.map((w) => {
          const atkBonus = getWeaponAtkBonus(w, c);
          const dmgMod = getWeaponDmgBonus(w, c);
          const isMine = c.my_weapons.includes(w.id);
          const isAct = c.active_weapon_id === w.id;
          return `
            <div class="comp-card">
              <div class="comp-head">
                <div>
                  <div class="comp-title">${isAct ? "⚡ " : ""}${esc(w.name)}${w.bonus ? ` ${R.formatMod(w.bonus)}` : ""}</div>
                  <div class="comp-meta">${esc(w.cat)} · <span class="tag-mini ${w.custom ? "tag-hb" : ""}">${esc(w.src || "PHB")}</span> · ${esc(w.weight)} · ${esc(w.cost)}</div>
                </div>
                <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
                  <span style="font-size:13px;font-weight:800;color:var(--gold)">${esc(w.dmg)}</span>
                  ${w.custom ? `<button class="btn btn-sm btn-cyan" data-w-edit="${w.id}" type="button" style="padding:4px 8px" title="Редактировать">✎</button>` : ""}
                  <button class="btn btn-sm ${isMine ? "btn-gold" : "btn-bare"}" data-w-mine="${w.id}" type="button" style="padding:4px 9px" title="Личное оружие">${isMine ? "★" : "☆"}</button>
                </div>
              </div>
              <div class="comp-desc">${esc(w.dtype)}${w.props !== "—" ? ` · ${esc(w.props)}` : ""}</div>
              <div class="comp-actions">
                <button class="btn btn-sm btn-solid" data-w-atk="${w.id}" type="button">Атака ${R.formatMod(atkBonus)}</button>
                ${hasWeaponDamage(w) ? `<button class="btn btn-sm btn-red" data-w-dmg="${w.id}" type="button">Урон ${esc(w.dmg)}${dmgMod ? R.formatMod(dmgMod) : ""}</button>` : ""}
                <button class="btn btn-sm ${isAct ? "btn-green" : "btn-bare"}" data-w-quick="${w.id}" type="button">${isAct ? "⚡ Активно" : "⚡ Быстр."}</button>
                <button class="btn btn-sm btn-bare" data-w-bag="${w.id}" type="button">+ В сумку</button>
              </div>
            </div>
          `;
        }).join("") + `</div>`;
      }
    } else {
      const filtered = C.ARMORS.filter((a) => {
        if (state.armorCat !== "ALL" && a.cat !== state.armorCat) return false;
        if (state.armorFlag === "NO_STEALTH" && a.stealthDis) return false;
        if (state.armorFlag === "NO_STR" && a.strReq > 0) return false;
        if (q && !a.name.toLowerCase().includes(q) && !a.desc.toLowerCase().includes(q) && !(a.src || "").toLowerCase().includes(q)) return false;
        return true;
      });
      if (state.armorSort === "ac_desc") filtered.sort((a, b) => calcArmorAc(b, c) - calcArmorAc(a, c));
      else if (state.armorSort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name, "ru"));
      else filtered.sort((a, b) => a.baseAc - b.baseAc);

      countNote = `Броня и щиты: ${filtered.length}`;
      if (filtered.length === 0) {
        listHtml = `<div class="panel" style="text-align:center;font-size:12px;color:var(--text-muted)">Ничего не найдено</div>`;
      } else if (state.gearLayout === "grid2") {
        listHtml = `<div class="${gridClass}">` + filtered.map((a) => `
          <div class="tile-2" data-gd="armor:${a.id}">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <span class="tag-mini">${esc(a.src || "PHB")}</span>
                <span style="font-size:12px;font-weight:800;color:var(--cyan)">${a.isShield ? `+${a.baseAc}` : `КД ${calcArmorAc(a, c)}`}</span>
              </div>
              <div class="tile-2-title">${esc(a.name)}</div>
            </div>
            <div class="comp-meta" style="font-size:10px">${esc(a.cat)}${a.stealthDis ? " · Пом.Скр" : ""}</div>
          </div>
        `).join("") + `</div>`;
      } else if (state.gearLayout === "compact") {
        listHtml = `<div class="${gridClass}">` + filtered.map((a) => `
          <div class="row-compact" data-gd="armor:${a.id}">
            <div style="min-width:0">
              <div style="font-size:13px;font-weight:700">${esc(a.name)}</div>
              <div style="font-size:10px;color:var(--text-muted)">${esc(a.cat)} · ${esc(a.src || "PHB")}${a.stealthDis ? " · Помеха Скрытн." : ""}</div>
            </div>
            <span style="font-size:13px;font-weight:800;color:var(--cyan);flex-shrink:0">${a.isShield ? `+${a.baseAc} КД` : `→ ${calcArmorAc(a, c)}`}</span>
          </div>
        `).join("") + `</div>`;
      } else {
        listHtml = `<div class="${gridClass}">` + filtered.map((a) => {
          const calcAc = calcArmorAc(a, c);
          const formula = a.isShield ? `+${a.baseAc} КД` : a.dexCap === 0 ? `КД ${a.baseAc}` : a.dexCap === 2 ? `${a.baseAc}+ЛОВ(≤2)` : `${a.baseAc}+ЛОВ`;
          return `
            <div class="comp-card">
              <div class="comp-head">
                <div>
                  <div class="comp-title">${esc(a.name)}</div>
                  <div class="comp-meta">${esc(a.cat)} · <span class="tag-mini">${esc(a.src || "PHB")}</span> · ${esc(a.weight)} · ${esc(a.cost)}</div>
                </div>
                <span style="font-size:13px;font-weight:800;color:var(--cyan);flex-shrink:0">${formula}</span>
              </div>
              <div class="comp-desc">${esc(a.desc)}</div>
              <div class="comp-meta">
                ${a.strReq ? `<span class="tag-mini">СИЛ ${a.strReq}+</span>` : ""}
                ${a.stealthDis ? `<span class="tag-mini">Помеха Скрытн.</span>` : ""}
              </div>
              <div class="comp-actions">
                <button class="btn btn-sm btn-green" data-a-eq="${a.id}:${calcAc}" type="button">${a.isShield ? `+${a.baseAc} КД (→ ${calcAc})` : `Надеть (КД → ${calcAc})`}</button>
                <button class="btn btn-sm btn-bare" data-a-bag="${a.id}" type="button">+ В сумку</button>
              </div>
            </div>
          `;
        }).join("") + `</div>`;
      }
    }

    view.innerHTML = `
      <div class="seg-bar">
        <button class="seg-item ${state.gearSub === "spells" ? "active" : ""}" data-gsub="spells">Заклинания</button>
        <button class="seg-item ${state.gearSub === "weapons" ? "active" : ""}" data-gsub="weapons">Оружие</button>
        <button class="seg-item ${state.gearSub === "armor" ? "active" : ""}" data-gsub="armor">Броня</button>
      </div>
      <div class="search-bar">
        <input id="g-search" type="text" placeholder="Поиск..." value="${esc(state.gearQuery)}">
        <button class="btn btn-sm ${activeFlts > 0 ? "btn-solid" : "btn-bare"}" id="g-flt-btn" type="button">Фильтры${activeFlts > 0 ? ` (${activeFlts})` : ""}</button>
        <button class="btn btn-sm btn-bare" id="g-grid-btn" type="button" title="Размер сетки">${layoutLbl}</button>
      </div>
      <div style="font-size:11px;color:var(--text-muted);display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 2px">
        <span>${countNote}${state.gearLayout !== "cards" ? " · тап — инфо" : ""}</span>
        ${state.gearSub === "spells"
          ? `<div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
               <button class="f-chip ${state.spellLvl === "PREP" ? "active" : ""}" id="g-mine-toggle" type="button" style="padding:3px 9px">★ Мои (${c.prepared_spells.length})</button>
               <button class="btn btn-sm btn-cyan" id="g-hb-add" type="button" style="padding:3px 9px;font-size:11px">+ HB</button>
             </div>`
          : state.gearSub === "weapons"
            ? `<div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
                 <button class="f-chip ${state.weaponOnlyMine ? "active" : ""}" id="g-mine-toggle" type="button" style="padding:3px 9px">★ Мои (${c.my_weapons.length})</button>
                 <button class="btn btn-sm btn-cyan" id="g-hb-add" type="button" style="padding:3px 9px;font-size:11px">+ HB</button>
               </div>`
            : ""}
      </div>
      ${listHtml}
    `;

    view.querySelectorAll("[data-gsub]").forEach((b) => {
      b.onclick = () => { state.gearSub = b.dataset.gsub; state.gearQuery = ""; haptic(8); renderGear(); };
    });
    const fltBtn = document.getElementById("g-flt-btn");
    if (fltBtn) fltBtn.onclick = openGearFiltersModal;
    const hbAdd = document.getElementById("g-hb-add");
    if (hbAdd) {
      hbAdd.onclick = () => {
        haptic(8);
        if (state.gearSub === "spells") openCustomSpellModal(null);
        else if (state.gearSub === "weapons") openCustomWeaponModal(null);
      };
    }
    const mineToggle = document.getElementById("g-mine-toggle");
    if (mineToggle) {
      mineToggle.onclick = () => {
        if (state.gearSub === "spells") {
          state.spellLvl = state.spellLvl === "PREP" ? "ALL" : "PREP";
          state.spellLimit = 40;
        } else if (state.gearSub === "weapons") {
          state.weaponOnlyMine = !state.weaponOnlyMine;
        }
        haptic(8);
        renderGear();
      };
    }
    const gridBtn = document.getElementById("g-grid-btn");
    if (gridBtn) {
      gridBtn.onclick = () => {
        const order = ["cards", "grid2", "compact"];
        state.gearLayout = order[(order.indexOf(state.gearLayout) + 1) % order.length];
        haptic(8);
        renderGear();
      };
    }
    const srch = document.getElementById("g-search");
    srch.oninput = (e) => {
      const pos = e.target.selectionStart;
      state.gearQuery = e.target.value;
      state.spellLimit = 40;
      renderGear();
      const nextIn = document.getElementById("g-search");
      if (nextIn) { nextIn.focus(); nextIn.setSelectionRange(pos, pos); }
    };

    const moreBtn = document.getElementById("g-more");
    if (moreBtn) moreBtn.onclick = () => { state.spellLimit += 50; haptic(8); renderGear(); };

    view.querySelectorAll("[data-gd]").forEach((el) => {
      el.onclick = () => {
        const [k, id] = el.dataset.gd.split(":");
        haptic(8);
        openGearDetailModal(k, id);
      };
    });

    view.querySelectorAll("[data-sp-prep]").forEach((b) => {
      b.onclick = () => toggleMySpell(b.dataset.spPrep);
    });

    view.querySelectorAll("[data-sp-desc]").forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.spDesc;
        const sp = findSpell(id);
        if (!sp) return;
        const slot = view.querySelector(`[data-sp-full="${id}"]`);
        if (state.expandedSpells.has(id)) {
          state.expandedSpells.delete(id);
          b.className = "btn btn-sm btn-bare";
          b.textContent = "Описание ▾";
          if (slot) slot.innerHTML = "";
        } else {
          state.expandedSpells.add(id);
          b.className = "btn btn-sm btn-solid";
          b.textContent = "Скрыть описание ▴";
          if (slot) slot.innerHTML = buildSpellFullDescHtml(sp);
        }
        haptic(8);
      };
    });

    view.querySelectorAll("[data-sp-edit]").forEach((b) => {
      b.onclick = () => { const sp = findSpell(b.dataset.spEdit); if (sp) openCustomSpellModal(sp); };
    });

    view.querySelectorAll("[data-sp-roll]").forEach((b) => {
      b.onclick = () => rollSpellByObj(findSpell(b.dataset.spRoll));
    });

    view.querySelectorAll("[data-w-mine]").forEach((b) => {
      b.onclick = () => toggleMyWeapon(b.dataset.wMine);
    });

    view.querySelectorAll("[data-w-edit]").forEach((b) => {
      b.onclick = () => { const w = findWeapon(b.dataset.wEdit); if (w) openCustomWeaponModal(w); };
    });

    view.querySelectorAll("[data-w-quick]").forEach((b) => {
      b.onclick = () => {
        const w = findWeapon(b.dataset.wQuick);
        if (!w) return;
        setQuickWeapon(w.id);
        showToast(`«${w.name}» выбрано для быстрых бросков`);
      };
    });

    view.querySelectorAll("[data-w-atk]").forEach((b) => {
      b.onclick = () => rollWeaponAttack(findWeapon(b.dataset.wAtk), c);
    });

    view.querySelectorAll("[data-w-dmg]").forEach((b) => {
      b.onclick = () => rollWeaponDamage(findWeapon(b.dataset.wDmg), c);
    });

    view.querySelectorAll("[data-w-bag]").forEach((b) => {
      b.onclick = () => {
        const w = findWeapon(b.dataset.wBag);
        if (!w) return;
        if (!Array.isArray(c.bag)) c.bag = [];
        c.bag.unshift({ name: w.name, qty: 1, note: `${w.dmg} ${w.dtype}${w.props !== "—" ? ` · ${w.props}` : ""}` });
        haptic(12); persist(); renderInventory();
        showToast(`«${w.name}» добавлено в Сумку`);
      };
    });

    view.querySelectorAll("[data-a-eq]").forEach((b) => {
      b.onclick = () => {
        const [id, acStr] = b.dataset.aEq.split(":");
        const a = C.ARMORS.find((x) => x.id === id);
        if (!a) return;
        c.ac = Number(acStr);
        haptic(14); persist(); renderAll();
        showToast(`${a.name}: КД теперь ${c.ac}`);
      };
    });

    view.querySelectorAll("[data-a-bag]").forEach((b) => {
      b.onclick = () => {
        const a = C.ARMORS.find((x) => x.id === b.dataset.aBag);
        if (!a) return;
        if (!Array.isArray(c.bag)) c.bag = [];
        c.bag.unshift({ name: a.name, qty: 1, note: `${a.cat} · ${a.weight}` });
        haptic(12); persist(); renderInventory();
        showToast(`«${a.name}» добавлено в Сумку`);
      };
    });
  }

  // --- 3B. HANDBOOK (TTG Club Visual Reference, Class Gallery & Subclasses) ---
  const CLASS_COLORS = {
    "Варвар": "#dc4a3a",
    "Бард": "#a855f7",
    "Жрец": "#eab308",
    "Друид": "#22c55e",
    "Воин": "#3b82f6",
    "Монах": "#14b8a6",
    "Паладин": "#f59e0b",
    "Следопыт": "#16a34a",
    "Плут": "#94a3b8",
    "Чародей": "#ec4899",
    "Колдун": "#8b5cf6",
    "Волшебник": "#2563eb",
    "Изобретатель": "#06b6d4",
  };

  function openHandbookRuleModal(secTitle, it) {
    const H = window.DndHandbook;
    const iconFn = H && typeof H.iconSvg === "function" ? H.iconSvg : () => "";
    const sub = it.sub || it.short || "";
    modalSheet.innerHTML = `
      <div class="ttg-hero">
        <span class="ttg-cls-ico">${iconFn(it.icon)}</span>
        <div style="min-width:0;flex:1">
          <div style="font-size:16px;font-weight:900;line-height:1.2">${esc(it.name)}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px">${esc(secTitle)}${sub ? ` · ${esc(sub)}` : ""}</div>
        </div>
      </div>
      <div class="spell-full-box" style="width:100%;max-height:54dvh;overflow-y:auto">
        ${String(it.desc || "").split("\n").filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("")}
      </div>
      <div class="sheet-actions single">
        <button id="ttg-ok" class="btn btn-solid" type="button">Закрыть</button>
      </div>
    `;
    document.getElementById("ttg-ok").onclick = closeModal;
    modalBackdrop.classList.add("open");
  }

  function openHandbookSubclassModal(subObj, backCls = null) {
    if (!subObj) return;
    const H = window.DndHandbook;
    const CL = window.DndClasses5e;
    const SC = window.DndSubclasses5e;
    const iconFn = H && typeof H.iconSvg === "function" ? H.iconSvg : () => "";
    const clsInfo = CL ? CL.getClass(subObj.cls) : null;
    const col = CLASS_COLORS[subObj.cls] || "var(--accent)";
    const resLines = SC && typeof SC.getResourceSummary === "function" ? SC.getResourceSummary(subObj) : [];

    modalSheet.innerHTML = `
      <div class="ttg-hero" style="--cls-col:${col}">
        <span class="ttg-cls-ico">${iconFn((clsInfo && clsInfo.icon) || "banner")}</span>
        <div style="min-width:0;flex:1">
          <div style="font-size:16px;font-weight:900;line-height:1.2">${esc(subObj.name)}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px">${esc(subObj.cls)} · ${esc(subObj.src)}${subObj.en ? ` / ${esc(subObj.en)}` : ""}</div>
        </div>
        <span class="tag-mini" style="flex-shrink:0">с ${subObj.minLvl || 3} ур.</span>
      </div>
      <div class="ttg-sheet-scroll" style="--cls-col:${col}">
        <div class="hb-ttg-role">${esc(subObj.summary)}</div>
        <div class="hb-ttg-sec">Ресурсы подкласса</div>
        ${resLines.length
          ? `<div style="display:flex;flex-wrap:wrap;gap:5px">${resLines.map((ln) => `<span class="tag-mini" style="color:var(--green);border-color:var(--green)">${esc(ln)}</span>`).join("")}</div>`
          : `<div style="font-size:11.5px;color:var(--text-muted)">Использует базовые ресурсы класса</div>`}
        <div class="hb-ttg-sec">Умения по уровням</div>
        <div class="ttg-timeline">
          ${(SC && typeof SC.getDetailedFeatures === "function" ? SC.getDetailedFeatures(subObj) : []).map((ft) => `
            <div class="ttg-tl-item">
              <div class="hb-ttg-feat-head"><span class="hb-lvl-pill">${ft.lvl} ур.</span><span>${esc(ft.name)}</span></div>
              ${ft.desc ? `<div style="font-size:11.5px;color:var(--text-main);line-height:1.45">${esc(ft.desc)}</div>` : ""}
            </div>
          `).join("")}
        </div>
      </div>
      <div class="sheet-actions ${backCls ? "" : "single"}">
        ${backCls ? `<button id="ttg-sub-back" class="btn btn-bare" type="button">← ${esc(backCls.name)}</button>` : ""}
        <button id="ttg-sub-ok" class="btn btn-solid" type="button">Закрыть</button>
      </div>
    `;
    const backBtn = document.getElementById("ttg-sub-back");
    if (backBtn && backCls) backBtn.onclick = () => { haptic(8); openHandbookClassModal(backCls, "subs"); };
    document.getElementById("ttg-sub-ok").onclick = closeModal;
    modalBackdrop.classList.add("open");
  }

  function openHandbookClassModal(clsObj, initTab = "overview") {
    if (!clsObj) return;
    const H = window.DndHandbook;
    const SC = window.DndSubclasses5e;
    const iconFn = H && typeof H.iconSvg === "function" ? H.iconSvg : () => "";
    const col = CLASS_COLORS[clsObj.name] || "var(--accent)";
    const subs = SC ? SC.getSubclassesForClass(clsObj.name) : [];
    let activeTab = initTab;

    const draw = () => {
      let bodyHtml = "";
      if (activeTab === "overview") {
        bodyHtml = `
          <div class="hb-ttg-role">${esc(clsObj.role)}</div>
          <div class="ttg-spec-grid">
            <div class="ttg-spec-card"><span class="ttg-spec-lbl">Кость хитов</span><b>${esc(clsObj.hitDie)}</b> · 1 ур.: ${esc(clsObj.hp1)}</div>
            <div class="ttg-spec-card"><span class="ttg-spec-lbl">Хиты за уровень</span>${esc(clsObj.hpLvl)}</div>
            <div class="ttg-spec-card"><span class="ttg-spec-lbl">Основная хар-ка</span>${esc(clsObj.primary)}</div>
            <div class="ttg-spec-card"><span class="ttg-spec-lbl">Спасброски</span>${esc(clsObj.saves)}</div>
            <div class="ttg-spec-card"><span class="ttg-spec-lbl">Подкласс</span>${esc(clsObj.subTitle)} (с ${clsObj.subLvl} ур.)</div>
            <div class="ttg-spec-card"><span class="ttg-spec-lbl">Доспехи</span>${esc(clsObj.armor)}</div>
            <div class="ttg-spec-card full"><span class="ttg-spec-lbl">Оружие и инструменты</span>${esc(clsObj.weapons)}${clsObj.tools && clsObj.tools !== "Нет" ? ` · Инстр.: ${esc(clsObj.tools)}` : ""}</div>
            <div class="ttg-spec-card full"><span class="ttg-spec-lbl">Навыки</span>${esc(clsObj.skills)}</div>
            <div class="ttg-spec-card full"><span class="ttg-spec-lbl">Магия и ресурсы</span>${esc(clsObj.casterNote)}</div>
          </div>
        `;
      } else if (activeTab === "features") {
        bodyHtml = `
          <div class="ttg-timeline">
            ${clsObj.features.map((ft) => `
              <div class="ttg-tl-item">
                <div class="hb-ttg-feat-head"><span class="hb-lvl-pill">${ft.lvl} ур.</span><span>${esc(ft.name)}</span></div>
                <div style="font-size:11.5px;color:var(--text-main);line-height:1.45">${esc(ft.desc)}</div>
              </div>
            `).join("")}
          </div>
        `;
      } else {
        bodyHtml = `
          <div style="display:flex;flex-direction:column;gap:7px">
            ${subs.map((s) => {
              const rNotes = SC && typeof SC.getResourceSummary === "function" ? SC.getResourceSummary(s) : [];
              return `
                <button class="ttg-sub-card" data-cls-sub="${s.id}" type="button">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                    <span style="font-size:13.5px;font-weight:800">${esc(s.name)}</span>
                    <span class="tag-mini">${esc(s.src)}</span>
                  </div>
                  <div style="font-size:10.5px;color:var(--text-muted)">${s.en ? `${esc(s.en)} · ` : ""}с ${s.minLvl || 3} ур.</div>
                  <div style="font-size:11.5px;line-height:1.38">${esc(s.summary)}</div>
                  ${rNotes.length ? `<div style="font-size:10px;color:var(--green);font-weight:700">◆ ${esc(rNotes[0])}${rNotes.length > 1 ? ` (+${rNotes.length - 1})` : ""}</div>` : ""}
                </button>
              `;
            }).join("")}
          </div>
        `;
      }

      modalSheet.innerHTML = `
        <div class="ttg-hero" style="--cls-col:${col}">
          <span class="ttg-cls-ico">${iconFn(clsObj.icon)}</span>
          <div style="min-width:0;flex:1">
            <div style="font-size:17px;font-weight:900;line-height:1.15">${esc(clsObj.name)}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:2px">${esc(clsObj.src)} / ${esc(clsObj.en)}</div>
          </div>
          <span class="tag-mini" style="color:${col};border-color:${col}">${esc(clsObj.hitDie)}</span>
        </div>
        <div class="seg-bar" style="width:100%">
          <button class="seg-item ${activeTab === "overview" ? "active" : ""}" data-ctab="overview" type="button">Обзор</button>
          <button class="seg-item ${activeTab === "features" ? "active" : ""}" data-ctab="features" type="button">Умения (${clsObj.features.length})</button>
          <button class="seg-item ${activeTab === "subs" ? "active" : ""}" data-ctab="subs" type="button">Подклассы (${subs.length})</button>
        </div>
        <div class="ttg-sheet-scroll" style="--cls-col:${col}">${bodyHtml}</div>
        <div class="sheet-actions single">
          <button id="ttg-cls-ok" class="btn btn-solid" type="button">Закрыть</button>
        </div>
      `;

      modalSheet.querySelectorAll("[data-ctab]").forEach((b) => {
        b.onclick = () => { activeTab = b.dataset.ctab; haptic(8); draw(); };
      });
      modalSheet.querySelectorAll("[data-cls-sub]").forEach((b) => {
        b.onclick = () => {
          const sub = SC && SC.findSubclass(b.dataset.clsSub);
          if (sub) { haptic(8); openHandbookSubclassModal(sub, clsObj); }
        };
      });
      document.getElementById("ttg-cls-ok").onclick = closeModal;
    };

    draw();
    modalBackdrop.classList.add("open");
  }

  function renderHandbook() {
    const view = document.getElementById("view-handbook");
    if (!view) return;
    const H = window.DndHandbook;
    const CL = window.DndClasses5e;
    const SC = window.DndSubclasses5e;
    const sections = (H && Array.isArray(H.SECTIONS)) ? H.SECTIONS : [];
    const allClasses = (CL && Array.isArray(CL.CLASSES)) ? CL.CLASSES : [];
    const allSubs = (SC && Array.isArray(SC.SUBCLASSES)) ? SC.SUBCLASSES : [];
    const iconFn = H && typeof H.iconSvg === "function" ? H.iconSvg : () => "";
    const q = state.hbQuery.trim().toLowerCase();

    let bodyHtml = "";
    if (q) {
      const clsHits = allClasses.filter((cl) =>
        `${cl.name} ${cl.en} ${cl.src} ${cl.role} ${cl.subTitle} ${cl.features.map((f) => `${f.name} ${f.desc}`).join(" ")}`.toLowerCase().includes(q)
      );
      const subHits = allSubs.filter((s) =>
        `${s.name} ${s.en || ""} ${s.cls} ${s.src} ${s.summary} ${(s.features || []).join(" ")}`.toLowerCase().includes(q)
      );
      const ruleHits = [];
      sections.forEach((sec) => {
        sec.items.forEach((it) => {
          const sub = it.sub || it.short || "";
          if (`${it.name} ${sub} ${it.desc} ${sec.title}`.toLowerCase().includes(q)) {
            ruleHits.push({ sec, it });
          }
        });
      });
      const total = clsHits.length + subHits.length + ruleHits.length;
      if (total === 0) {
        bodyHtml = `<div class="panel" style="text-align:center;font-size:12px;color:var(--text-muted)">Ничего не найдено</div>`;
      } else {
        const parts = [`<div style="font-size:11px;color:var(--text-muted);padding:0 2px">Найдено: ${total}</div>`];
        if (clsHits.length) {
          parts.push(`<div class="ttg-sec-head"><span class="ttg-sec-title">Классы</span><span class="tag-mini">${clsHits.length}</span></div>`);
          parts.push(`<div class="ttg-cls-grid">${clsHits.map((cl) => {
            const col = CLASS_COLORS[cl.name] || "var(--accent)";
            const scnt = SC ? SC.getSubclassesForClass(cl.name).length : 0;
            return `
              <button class="ttg-cls-card" style="--cls-col:${col}" data-hb-cls="${esc(cl.name)}" type="button">
                <div class="ttg-cls-top">
                  <span class="ttg-cls-ico">${iconFn(cl.icon)}</span>
                  <div style="min-width:0"><div class="ttg-cls-name">${esc(cl.name)}</div><div class="ttg-cls-en">${esc(cl.en)}</div></div>
                </div>
                <div class="ttg-cls-foot"><span class="tag-mini">${esc(cl.hitDie)}</span><span class="tag-mini">${scnt} подкл.</span></div>
              </button>
            `;
          }).join("")}</div>`);
        }
        if (subHits.length) {
          parts.push(`<div class="ttg-sec-head"><span class="ttg-sec-title">Подклассы</span><span class="tag-mini">${subHits.length}</span></div>`);
          parts.push(`<div style="display:flex;flex-direction:column;gap:7px">${subHits.slice(0, 40).map((s) => {
            const col = CLASS_COLORS[s.cls] || "var(--accent)";
            return `
              <button class="ttg-sub-card" style="--cls-col:${col}" data-hb-sub="${s.id}" type="button">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                  <span style="font-size:13.5px;font-weight:800">${esc(s.name)}</span>
                  <span class="tag-mini">${esc(s.cls)} · ${esc(s.src)}</span>
                </div>
                <div style="font-size:11px;color:var(--text-muted)">${esc(s.summary)}</div>
              </button>
            `;
          }).join("")}</div>`);
        }
        if (ruleHits.length) {
          parts.push(`<div class="ttg-sec-head"><span class="ttg-sec-title">Правила</span><span class="tag-mini">${ruleHits.length}</span></div>`);
          parts.push(`<div class="ttg-card-grid">${ruleHits.map(({ sec, it }) => `
            <button class="ttg-rule-card" data-hb-rule="${esc(sec.id)}:${esc(it.name)}" type="button">
              <span class="hb-ico-wrap">${iconFn(it.icon)}</span>
              <div style="min-width:0;flex:1">
                <div class="ttg-rule-title">${esc(it.name)}</div>
                <div class="ttg-rule-sub">${esc(it.sub || sec.title)}</div>
              </div>
            </button>
          `).join("")}</div>`);
        }
        bodyHtml = parts.join("");
      }
    } else if (state.hbTab === "classes") {
      bodyHtml = `
        <div class="ttg-cls-grid">
          ${allClasses.map((cl) => {
            const col = CLASS_COLORS[cl.name] || "var(--accent)";
            const scnt = SC ? SC.getSubclassesForClass(cl.name).length : 0;
            return `
              <button class="ttg-cls-card" style="--cls-col:${col}" data-hb-cls="${esc(cl.name)}" type="button">
                <div class="ttg-cls-top">
                  <span class="ttg-cls-ico">${iconFn(cl.icon)}</span>
                  <div style="min-width:0">
                    <div class="ttg-cls-name">${esc(cl.name)}</div>
                    <div class="ttg-cls-en">${esc(cl.src)} / ${esc(cl.en)}</div>
                  </div>
                </div>
                <div style="font-size:10.5px;color:var(--text-muted);line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(cl.primary)} · ${esc(cl.saves)}</div>
                <div class="ttg-cls-foot">
                  <span class="tag-mini" style="color:${col};border-color:${col}">${esc(cl.hitDie)}</span>
                  <span class="tag-mini">${scnt} подкл.</span>
                </div>
              </button>
            `;
          }).join("")}
        </div>
      `;
    } else if (state.hbTab === "subclasses") {
      const filteredSubs = state.hbSubCls === "ALL" ? allSubs : allSubs.filter((s) => s.cls === state.hbSubCls);
      bodyHtml = `
        <div class="filter-scroll">
          <button class="f-chip ${state.hbSubCls === "ALL" ? "active" : ""}" data-hb-scls="ALL" type="button">Все (${allSubs.length})</button>
          ${allClasses.map((cl) => {
            const scnt = SC ? SC.getSubclassesForClass(cl.name).length : 0;
            return `<button class="f-chip ${state.hbSubCls === cl.name ? "active" : ""}" data-hb-scls="${esc(cl.name)}" type="button">${esc(cl.name)} (${scnt})</button>`;
          }).join("")}
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${filteredSubs.map((s) => {
            const col = CLASS_COLORS[s.cls] || "var(--accent)";
            const rNotes = SC && typeof SC.getResourceSummary === "function" ? SC.getResourceSummary(s) : [];
            return `
              <button class="ttg-sub-card" style="--cls-col:${col}" data-hb-sub="${s.id}" type="button">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                  <span style="font-size:14px;font-weight:800">${esc(s.name)}</span>
                  <span class="tag-mini">${esc(s.src)}</span>
                </div>
                <div style="font-size:10.5px;color:var(--text-muted)">${esc(s.cls)} · ${s.en ? `${esc(s.en)} · ` : ""}с ${s.minLvl || 3} ур.</div>
                <div style="font-size:11.5px;line-height:1.4;color:var(--text-main)">${esc(s.summary)}</div>
                ${rNotes.length ? `<div style="font-size:10.5px;color:var(--green);font-weight:700">◆ ${esc(rNotes[0])}${rNotes.length > 1 ? ` (+${rNotes.length - 1})` : ""}</div>` : ""}
              </button>
            `;
          }).join("")}
        </div>
      `;
    } else {
      const visibleSecs = state.hbRuleCat === "ALL" ? sections : sections.filter((s) => s.id === state.hbRuleCat);
      bodyHtml = `
        <div class="filter-scroll">
          <button class="f-chip ${state.hbRuleCat === "ALL" ? "active" : ""}" data-hb-rcat="ALL" type="button">Все разделы</button>
          ${sections.map((sec) => `<button class="f-chip ${state.hbRuleCat === sec.id ? "active" : ""}" data-hb-rcat="${sec.id}" type="button">${esc(sec.title)}</button>`).join("")}
        </div>
        ${visibleSecs.map((sec) => `
          <div>
            <div class="ttg-sec-head">
              <span class="ttg-sec-title">${esc(sec.title)}</span>
              <span class="tag-mini">${sec.items.length}</span>
            </div>
            <div class="ttg-card-grid">
              ${sec.items.map((it) => `
                <button class="ttg-rule-card" data-hb-rule="${esc(sec.id)}:${esc(it.name)}" type="button">
                  <span class="hb-ico-wrap">${iconFn(it.icon)}</span>
                  <div style="min-width:0;flex:1">
                    <div class="ttg-rule-title">${esc(it.name)}</div>
                    <div class="ttg-rule-sub">${esc(it.sub || it.short || "")}</div>
                  </div>
                </button>
              `).join("")}
            </div>
          </div>
        `).join("")}
      `;
    }

    view.innerHTML = `
      <div class="seg-bar">
        <button class="seg-item ${state.hbTab === "rules" ? "active" : ""}" data-hbtab="rules" type="button">Правила</button>
        <button class="seg-item ${state.hbTab === "classes" ? "active" : ""}" data-hbtab="classes" type="button">Классы (${allClasses.length})</button>
        <button class="seg-item ${state.hbTab === "subclasses" ? "active" : ""}" data-hbtab="subclasses" type="button">Подклассы (${allSubs.length})</button>
      </div>
      <div class="search-bar">
        <input id="hb-page-search" type="text" placeholder="Поиск по TTG-справочнику..." value="${esc(state.hbQuery)}">
      </div>
      ${bodyHtml}
    `;

    view.querySelectorAll("[data-hbtab]").forEach((b) => {
      b.onclick = () => { state.hbTab = b.dataset.hbtab; state.hbQuery = ""; haptic(8); renderHandbook(); };
    });
    view.querySelectorAll("[data-hb-rcat]").forEach((b) => {
      b.onclick = () => { state.hbRuleCat = b.dataset.hbRcat; haptic(8); renderHandbook(); };
    });
    view.querySelectorAll("[data-hb-scls]").forEach((b) => {
      b.onclick = () => { state.hbSubCls = b.dataset.hbScls; haptic(8); renderHandbook(); };
    });
    view.querySelectorAll("[data-hb-cls]").forEach((b) => {
      b.onclick = () => {
        const cl = CL && CL.getClass(b.dataset.hbCls);
        if (cl) { haptic(8); openHandbookClassModal(cl, "overview"); }
      };
    });
    view.querySelectorAll("[data-hb-sub]").forEach((b) => {
      b.onclick = () => {
        const sub = SC && SC.findSubclass(b.dataset.hbSub);
        if (sub) { haptic(8); openHandbookSubclassModal(sub, null); }
      };
    });
    view.querySelectorAll("[data-hb-rule]").forEach((b) => {
      b.onclick = () => {
        const [secId, ...rest] = b.dataset.hbRule.split(":");
        const nm = rest.join(":");
        const sec = sections.find((s) => s.id === secId);
        const it = sec && sec.items.find((x) => x.name === nm);
        if (it) { haptic(8); openHandbookRuleModal(sec.title, it); }
      };
    });
    const srch = document.getElementById("hb-page-search");
    if (srch) {
      srch.oninput = (e) => {
        const pos = e.target.selectionStart;
        state.hbQuery = e.target.value;
        renderHandbook();
        const nxt = document.getElementById("hb-page-search");
        if (nxt) { nxt.focus(); nxt.setSelectionRange(pos, pos); }
      };
    }
  }

  // --- 3. INVENTORY (4 Clean Sub-tabs: Potions / Coins / Food / Free-form Bag) ---
  function renderInventory() {
    const c = ch();
    if (!Array.isArray(c.bag)) c.bag = [];
    const view = document.getElementById("view-inventory");
    const subTitle =
      state.invSub === "potions" ? "Зелья лечения" :
      state.invSub === "coins" ? `Кошелёк · ~${R.totalGold(c.wallet)} зм` :
      state.invSub === "food" ? "Провизия" :
      `Вещи (${c.bag.length})`;

    let bodyHtml = "";
    if (state.invSub === "potions") {
      bodyHtml = `<div class="flat-list">${R.HEALING_POTIONS.map((p) => {
        const q = c.potions[p.id] || 0;
        return `
          <div class="flat-row">
            <div>
              <div style="font-size:13px;font-weight:700">${p.shortName}</div>
              <div style="font-size:11px;color:var(--green)">${p.count}d${p.sides}+${p.flat} · ${p.gp} зм</div>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <button class="mini-pm" data-pot="${p.id}:-1">−</button>
              <span style="min-width:20px;text-align:center;font-weight:800">${q}</span>
              <button class="mini-pm" data-pot="${p.id}:1">+</button>
              <button class="btn btn-sm ${q > 0 ? "btn-green" : "btn-bare"}" data-pdrk="${p.id}">Пить</button>
            </div>
          </div>`;
      }).join("")}</div>`;
    } else if (state.invSub === "coins") {
      bodyHtml = `<div class="flat-list">${R.COIN_TYPES.map((cn) => `
        <div class="flat-row">
          <div>
            <div style="font-size:12px;font-weight:700">${cn.shortName} <span style="color:var(--text-muted);font-size:11px">${cn.fullName}</span></div>
            <div style="font-size:17px;font-weight:800;color:var(--gold)">${c.wallet[cn.id] || 0}</div>
          </div>
          <div class="coin-ctrl">
            <button class="btn btn-sm btn-bare" data-cn="${cn.id}:-10">−10</button>
            <button class="btn btn-sm btn-bare" data-cn="${cn.id}:-1">−1</button>
            <button class="btn btn-sm btn-bare" data-cn="${cn.id}:1">+1</button>
            <button class="btn btn-sm btn-gold" data-cn="${cn.id}:10">+10</button>
          </div>
        </div>
      `).join("")}</div>`;
    } else if (state.invSub === "food") {
      bodyHtml = `<div class="flat-list">${R.FOOD_ITEMS.map((f) => `
        <div class="flat-row">
          <div>
            <div style="font-size:13px;font-weight:700">${f.shortName}</div>
            <div style="font-size:11px;color:var(--text-muted)">${f.fullName} · ${f.note}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <button class="mini-pm" data-fd="${f.id}:-1">−</button>
            <span style="min-width:22px;text-align:center;font-weight:800">${c.food[f.id] || 0}</span>
            <button class="mini-pm" data-fd="${f.id}:1">+</button>
          </div>
        </div>
      `).join("")}</div>`;
    } else {
      bodyHtml = `
        <div class="bag-add-row">
          <input id="bag-name-in" type="text" maxlength="40" placeholder="Название предмета...">
          <button class="btn btn-sm btn-solid" id="bag-add-btn" type="button">+ Добавить</button>
        </div>
        <div class="bag-add-row" style="margin-top:-4px">
          <input id="bag-note-in" type="text" maxlength="50" placeholder="Заметка (необязательно: 1d8, вес, эффект...)">
        </div>
        ${c.bag.length === 0
          ? `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:10px 0">Впиши любой предмет сверху — оружие, лут, ключи, артефакты</div>`
          : `<div class="flat-list">
              ${c.bag.map((it, idx) => `
                <div class="flat-row">
                  <div>
                    <div style="font-size:13px;font-weight:700;word-break:break-word">${esc(it.name)}</div>
                    ${it.note ? `<div style="font-size:11px;color:var(--text-muted);word-break:break-word">${esc(it.note)}</div>` : ""}
                  </div>
                  <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
                    <button class="mini-pm" data-bg="${idx}:-1">−</button>
                    <span style="min-width:20px;text-align:center;font-size:13px;font-weight:800">${it.qty}</span>
                    <button class="mini-pm" data-bg="${idx}:1">+</button>
                    <button class="mini-pm" data-bg-del="${idx}" style="color:var(--red)">✕</button>
                  </div>
                </div>
              `).join("")}
            </div>`}
      `;
    }

    view.innerHTML = `
      <div class="seg-bar">
        <button class="seg-item ${state.invSub === "potions" ? "active" : ""}" data-isub="potions">Зелья</button>
        <button class="seg-item ${state.invSub === "coins" ? "active" : ""}" data-isub="coins">Монеты</button>
        <button class="seg-item ${state.invSub === "food" ? "active" : ""}" data-isub="food">Еда</button>
        <button class="seg-item ${state.invSub === "bag" ? "active" : ""}" data-isub="bag">Вещи</button>
      </div>
      <div class="stage-hero">
        <canvas id="inv-3d" style="width:110px;height:110px"></canvas>
      </div>
      <div class="panel">
        <div class="sec-head"><span>${subTitle}</span><span>${state.invSub === "bag" ? `${c.bag.length}` : ""}</span></div>
        ${bodyHtml}
      </div>
    `;

    view.querySelectorAll("[data-isub]").forEach((b) => { b.onclick = () => { state.invSub = b.dataset.isub; haptic(8); renderInventory(); }; });
    view.querySelectorAll("[data-pot]").forEach((b) => {
      b.onclick = () => { const [id, d] = b.dataset.pot.split(":"); c.potions[id] = Math.max(0, Math.min(99, (c.potions[id] || 0) + Number(d))); haptic(8); persist(); renderInventory(); };
    });
    view.querySelectorAll("[data-pdrk]").forEach((b) => { b.onclick = () => drinkPotion(b.dataset.pdrk); });
    view.querySelectorAll("[data-cn]").forEach((b) => {
      b.onclick = () => { const [id, d] = b.dataset.cn.split(":"); c.wallet[id] = Math.max(0, (c.wallet[id] || 0) + Number(d)); haptic(8); persist(); renderInventory(); };
    });
    view.querySelectorAll("[data-fd]").forEach((b) => {
      b.onclick = () => { const [id, d] = b.dataset.fd.split(":"); c.food[id] = Math.max(0, Math.min(99, (c.food[id] || 0) + Number(d))); haptic(8); persist(); renderInventory(); };
    });

    if (state.invSub === "bag") {
      const addItem = () => {
        const nameEl = document.getElementById("bag-name-in");
        const noteEl = document.getElementById("bag-note-in");
        const name = nameEl.value.trim();
        const note = noteEl.value.trim();
        if (!name) { showToast("Впиши название предмета"); return; }
        c.bag.unshift({ name, qty: 1, note });
        haptic(12); persist(); renderInventory();
      };
      document.getElementById("bag-add-btn").onclick = addItem;
      document.getElementById("bag-name-in").onkeydown = (e) => { if (e.key === "Enter") addItem(); };
      document.getElementById("bag-note-in").onkeydown = (e) => { if (e.key === "Enter") addItem(); };
      view.querySelectorAll("[data-bg]").forEach((b) => {
        b.onclick = () => {
          const [i, d] = b.dataset.bg.split(":").map(Number);
          c.bag[i].qty = Math.max(1, Math.min(999, c.bag[i].qty + d));
          haptic(8); persist(); renderInventory();
        };
      });
      view.querySelectorAll("[data-bg-del]").forEach((b) => {
        b.onclick = () => {
          boomAtElement(b, "boom");
          c.bag.splice(Number(b.dataset.bgDel), 1);
          haptic(10); persist(); renderInventory();
        };
      });
    }
  }

  // Popular D&D 5e feat quick-picks (users can also type any custom/HB feat or racial trait)
  const FEAT_PRESETS = [
    { name: "Бдительный", desc: "+5 к инициативе, нельзя застать врасплох, невидимые не получают преимущество." },
    { name: "Боевой заклинатель", desc: "Преимущество на концентрацию, соматика с оружием/щитом, заклинание вместо провоц. атаки." },
    { name: "Везунчик", desc: "3 очка удачи на длинный отдых: переброс своей атаки, проверки, спаса или атаки врага." },
    { name: "Крепкий", desc: "+2 к макс. ХП за каждый уровень персонажа (включая прошлые и будущие)." },
    { name: "Мастер большого оружия", desc: "Бонусная атака после крита/убийства; тяжёлое оружие: −5 к атаке ради +10 к урону." },
    { name: "Меткий стрелок", desc: "Без помехи на макс. дистанции, игнор ½ и ¾ укрытий; −5 к атаке ради +10 к урону." },
    { name: "Мастер древкового оружия", desc: "Бонусная атака древком (1d4) + провоцированная атака при входе врага в досягаемость." },
    { name: "Страж", desc: "Провоц. атака обнуляет скорость цели; Отход не спасает; реакция на атаку по союзнику в 5 фт." },
    { name: "Подвижный", desc: "+10 фт к скорости; Рывок игнорирует трудную местность; атакованный враг не бьёт провоц." },
    { name: "Стойкий", desc: "+1 к выбранной характеристике и владение спасбросками этой характеристики." },
  ];

  // --- Race Picker Modal (64 Official 5e Races + Custom HB Race) ---
  function openRacePickerModal() {
    const c = ch();
    const RACES = Array.isArray(window.DndRaces5e) ? window.DndRaces5e : [];
    let q = "";
    let showTraits = false;
    let customMode = false;

    const draw = () => {
      const curRaceObj = c.race_id ? RACES.find((r) => r.id === c.race_id) : RACES.find((r) => r.name === c.race);
      const ql = q.trim().toLowerCase();
      const filtered = RACES.filter((r) =>
        !ql || r.name.toLowerCase().includes(ql) || r.src.toLowerCase().includes(ql) || r.summary.toLowerCase().includes(ql)
      );

      if (customMode) {
        modalSheet.innerHTML = `
          <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Своя раса (HB)</div>
          <div class="hb-form">
            <div class="in-cell">
              <label>Название расы</label>
              <input id="cr-name" type="text" maxlength="40" placeholder="Например: Полудракон" value="${esc(c.race || "")}">
            </div>
            <div class="hb-grid-2">
              <div class="in-cell">
                <label>Скорость (фт)</label>
                <input id="cr-spd" type="number" min="5" max="120" step="5" value="${c.speed || 30}">
              </div>
              <div class="in-cell">
                <label>Тёмное зрение (фт)</label>
                <input id="cr-dv" type="number" min="0" max="300" step="30" value="${c.darkvision || 0}">
              </div>
            </div>
          </div>
          <div class="sheet-actions">
            <button id="cr-back" class="btn btn-bare" type="button">← К списку</button>
            <button id="cr-save" class="btn btn-solid" type="button">Сохранить</button>
          </div>
        `;
        document.getElementById("cr-back").onclick = () => { customMode = false; draw(); };
        document.getElementById("cr-save").onclick = () => {
          const nm = document.getElementById("cr-name").value.trim();
          if (!nm) { showToast("Впиши название расы"); return; }
          c.race = nm;
          c.race_id = null;
          c.speed = Math.max(5, Math.min(120, Number(document.getElementById("cr-spd").value) || 30));
          c.darkvision = Math.max(0, Math.min(300, Number(document.getElementById("cr-dv").value) || 0));
          haptic(12); persist(); closeModal(); renderAll();
          showToast(`Раса: ${c.race}`);
        };
        return;
      }

      modalSheet.innerHTML = `
        <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Выбор расы (${RACES.length})</div>
        ${curRaceObj ? `
          <div class="spell-stats-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <span style="font-size:14px;font-weight:800">${esc(curRaceObj.name)}</span>
              <span class="tag-mini">${esc(curRaceObj.src)}</span>
            </div>
            <div class="spell-kv-grid">
              <div class="spell-kv"><span>Скорость</span>${curRaceObj.speed} фт · ${esc(curRaceObj.size)}</div>
              <div class="spell-kv"><span>Тёмное зрение</span>${curRaceObj.darkvision ? `${curRaceObj.darkvision} фт` : "Нет"}</div>
              <div class="spell-kv"><span>Характеристики</span>${esc(curRaceObj.asi)}</div>
              <div class="spell-kv"><span>Языки</span>${esc(curRaceObj.langs)}</div>
            </div>
            <div style="display:flex;gap:6px;margin-top:2px">
              <button id="rc-tr-tog" class="btn btn-sm ${showTraits ? "btn-solid" : "btn-bare"}" type="button" style="flex:1">${showTraits ? "Скрыть особенности ▴" : `Особенности (${curRaceObj.traits.length}) ▾`}</button>
              <button id="rc-to-feats" class="btn btn-sm btn-green" type="button">+ В черты</button>
            </div>
            ${showTraits ? `
              <div class="spell-full-box" style="margin-top:4px">
                ${curRaceObj.traits.map((tr) => `<p><b>${esc(tr.name)}:</b> ${esc(tr.desc)}</p>`).join("")}
              </div>` : ""}
          </div>` : ""}
        <div class="search-bar" style="width:100%">
          <input id="rc-search" type="text" placeholder="Найти расу или книгу..." value="${esc(q)}">
          <button id="rc-hb" class="btn btn-sm btn-cyan" type="button">+ Своя</button>
        </div>
        <div class="picker-list">
          ${filtered.map((r) => {
            const active = c.race_id === r.id || (!c.race_id && c.race === r.name);
            return `
              <div class="picker-row ${active ? "active" : ""}">
                <div class="picker-main" data-rc-pick="${r.id}">
                  <div style="font-size:13px;font-weight:700">${esc(r.name)} <span class="tag-mini">${esc(r.src)}</span></div>
                  <div style="font-size:10px;color:var(--text-muted)">${r.speed} фт${r.darkvision ? ` · ТЗ ${r.darkvision}` : ""} · ${esc(r.summary)}</div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
        <div class="sheet-actions single">
          <button id="rc-ok" class="btn btn-solid" type="button">Готово</button>
        </div>
      `;

      const sr = document.getElementById("rc-search");
      sr.oninput = (e) => {
        const pos = e.target.selectionStart;
        q = e.target.value;
        draw();
        const nxt = document.getElementById("rc-search");
        if (nxt) { nxt.focus(); nxt.setSelectionRange(pos, pos); }
      };
      document.getElementById("rc-hb").onclick = () => { customMode = true; haptic(8); draw(); };
      const trBtn = document.getElementById("rc-tr-tog");
      if (trBtn) trBtn.onclick = () => { showTraits = !showTraits; haptic(8); draw(); };
      const toFeatsBtn = document.getElementById("rc-to-feats");
      if (toFeatsBtn && curRaceObj) {
        toFeatsBtn.onclick = () => {
          if (!Array.isArray(c.feats)) c.feats = [];
          let added = 0;
          curRaceObj.traits.forEach((tr) => {
            if (!c.feats.some((f) => f.name === tr.name)) {
              c.feats.push({ name: tr.name, desc: tr.desc });
              added++;
            }
          });
          haptic(12); persist(); renderCharacter();
          showToast(added > 0 ? `Добавлено особенностей: ${added}` : "Все особенности уже в чертах");
        };
      }
      modalSheet.querySelectorAll("[data-rc-pick]").forEach((el) => {
        el.onclick = () => {
          const r = RACES.find((x) => x.id === el.dataset.rcPick);
          if (!r) return;
          c.race = r.name;
          c.race_id = r.id;
          c.speed = r.speed;
          c.darkvision = r.darkvision;
          showTraits = true;
          haptic(12); persist(); renderAll(); draw();
          showToast(`Раса: ${r.name}`);
        };
      });
      document.getElementById("rc-ok").onclick = closeModal;
    };
    draw();
    modalBackdrop.classList.add("open");
  }

  // --- Official 5e Subclass Picker Modal (118 subclasses + resources + HB custom) ---
  function openSubclassPickerModal() {
    const c = ch();
    const SC = window.DndSubclasses5e;
    if (!SC) return;
    const classList = SC.getSubclassesForClass(c.char_class);
    const pool = classList.length ? classList : SC.SUBCLASSES;
    const minClassLvl = SC.getMinLevel(c.char_class);
    let q = "";
    let showFeats = false;
    let customMode = false;

    const draw = () => {
      const ql = q.trim().toLowerCase();
      const filtered = pool.filter((s) => !ql
        || s.name.toLowerCase().includes(ql)
        || s.src.toLowerCase().includes(ql)
        || s.cls.toLowerCase().includes(ql)
        || s.summary.toLowerCase().includes(ql));
      const curSub = c.subclass_id ? SC.findSubclass(c.subclass_id) : null;

      if (customMode) {
        modalSheet.innerHTML = `
          <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Свой подкласс (HB)</div>
          <div class="in-cell" style="width:100%"><label>Название подкласса</label><input id="cs-name" type="text" maxlength="44" placeholder="Напр. Рыцарь крови" value="${esc(c.subclass_id ? "" : (c.subclass || ""))}"></div>
          <div style="font-size:11px;color:var(--text-muted);text-align:center">Ресурсы HB-подкласса можно добавить через кнопку «HB» на вкладке Перс</div>
          <div class="sheet-actions">
            <button id="cs-back" class="btn btn-bare" type="button">Назад</button>
            <button id="cs-save" class="btn btn-solid" type="button">Сохранить</button>
          </div>
        `;
        document.getElementById("cs-back").onclick = () => { customMode = false; draw(); };
        document.getElementById("cs-save").onclick = () => {
          const nm = document.getElementById("cs-name").value.trim();
          if (!nm) { showToast("Впиши название подкласса"); return; }
          c.subclass = nm;
          c.subclass_id = null;
          rebuildCharacterResources(c, true);
          haptic(12); persist(); closeModal(); renderAll();
          showToast(`Подкласс: ${nm}`);
        };
        return;
      }

      const activeRes = curSub ? SC.buildSubclassResources(curSub.id, c.level, c.stats) : [];
      const unlocked = curSub ? c.level >= (curSub.minLvl || 3) : true;

      modalSheet.innerHTML = `
        <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">
          Подкласс · ${esc(c.char_class)} (${pool.length})
        </div>
        ${curSub ? `
          <div class="spell-stats-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <span style="font-size:14px;font-weight:800">${esc(curSub.name)}</span>
              <span class="tag-mini">${esc(curSub.src)}${curSub.caster === "third" ? " · 1/3 маг" : ""}</span>
            </div>
            <div style="font-size:11px;color:var(--text-muted);line-height:1.4">${esc(curSub.summary)}</div>
            ${!unlocked
              ? `<div style="font-size:11px;color:var(--gold);font-weight:700">Откроется на ${curSub.minLvl} ур. (сейчас ${c.level} ур.) — ресурсы появятся автоматически</div>`
              : (activeRes.length || curSub.caster === "third"
                  ? `<div style="display:flex;flex-wrap:wrap;gap:4px">
                      ${curSub.caster === "third" ? `<span class="tag-mini" style="color:var(--cyan);border-color:var(--cyan)">Ячейки 1/3 мага (ИНТ)</span>` : ""}
                      ${activeRes.map((r) => `<span class="tag-mini" style="color:var(--green);border-color:var(--green)">${esc(r.name)}: ${r.max} · ${r.reset === "short" ? "кор." : "дл."}</span>`).join("")}
                    </div>`
                  : `<div style="font-size:10px;color:var(--text-muted)">Использует базовые ресурсы класса</div>`)}
            <div style="display:flex;gap:6px;margin-top:2px">
              <button id="sc-ft-tog" class="btn btn-sm ${showFeats ? "btn-solid" : "btn-bare"}" type="button" style="flex:1">${showFeats ? "Скрыть умения ▴" : `Умения (${SC.getDetailedFeatures(curSub).length}) ▾`}</button>
              <button id="sc-to-feats" class="btn btn-sm btn-green" type="button">+ В черты</button>
              <button id="sc-clear" class="btn btn-sm btn-red" type="button" title="Убрать подкласс">✕</button>
            </div>
            ${showFeats ? `
              <div class="spell-full-box" style="margin-top:4px;display:flex;flex-direction:column;gap:8px">
                ${SC.getDetailedFeatures(curSub).map((ft) => `
                  <div style="border-left:2px solid var(--accent);padding-left:8px">
                    <div style="font-size:11.5px;font-weight:800;color:var(--text-main);margin-bottom:2px"><span class="tag-mini" style="margin-right:4px">${ft.lvl} ур.</span>${esc(ft.name)}</div>
                    ${ft.desc ? `<div style="font-size:11px;color:var(--text-muted);line-height:1.45">${esc(ft.desc)}</div>` : ""}
                  </div>
                `).join("")}
              </div>` : ""}
          </div>` : (c.subclass ? `
          <div class="spell-stats-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <span style="font-size:14px;font-weight:800">${esc(c.subclass)} <span class="tag-mini">HB</span></span>
              <button id="sc-clear" class="btn btn-sm btn-red" type="button">Убрать</button>
            </div>
          </div>` : (c.level < minClassLvl ? `<div style="font-size:11px;color:var(--text-muted);text-align:center">Подкласс у ${esc(c.char_class)} открывается с ${minClassLvl} ур., но выбрать его можно заранее</div>` : ""))}
        <div class="search-bar" style="width:100%">
          <input id="sc-search" type="text" placeholder="Найти подкласс или книгу..." value="${esc(q)}">
          <button id="sc-hb" class="btn btn-sm btn-cyan" type="button">+ Свой</button>
        </div>
        <div class="picker-list">
          ${filtered.map((s) => {
            const active = c.subclass_id === s.id;
            const previewRes = SC.buildSubclassResources(s.id, Math.max(c.level, s.minLvl), c.stats);
            const resNote = s.caster === "third"
              ? "Ячейки 1/3 мага (ИНТ)"
              : (previewRes.length ? previewRes.map((r) => `${r.name} (${r.max})`).join(", ") : "");
            return `
              <div class="picker-row ${active ? "active" : ""}">
                <div class="picker-main" data-sc-pick="${s.id}">
                  <div style="font-size:13px;font-weight:700">${esc(s.name)} <span class="tag-mini">${esc(s.src)}</span>${!classList.length ? ` <span class="tag-mini">${esc(s.cls)}</span>` : ""}</div>
                  <div style="font-size:10px;color:var(--text-muted)">${esc(s.summary)}</div>
                  ${resNote ? `<div style="font-size:10px;color:var(--accent);font-weight:700;margin-top:2px">◆ ${esc(resNote)}</div>` : ""}
                </div>
              </div>
            `;
          }).join("")}
        </div>
        <div class="sheet-actions single">
          <button id="sc-ok" class="btn btn-solid" type="button">Готово</button>
        </div>
      `;

      const sr = document.getElementById("sc-search");
      sr.oninput = (e) => {
        const pos = e.target.selectionStart;
        q = e.target.value;
        draw();
        const nxt = document.getElementById("sc-search");
        if (nxt) { nxt.focus(); nxt.setSelectionRange(pos, pos); }
      };
      document.getElementById("sc-hb").onclick = () => { customMode = true; haptic(8); draw(); };
      const ftBtn = document.getElementById("sc-ft-tog");
      if (ftBtn) ftBtn.onclick = () => { showFeats = !showFeats; haptic(8); draw(); };
      const clrBtn = document.getElementById("sc-clear");
      if (clrBtn) {
        clrBtn.onclick = () => {
          c.subclass = "";
          c.subclass_id = null;
          rebuildCharacterResources(c, true);
          haptic(10); persist(); renderAll(); draw();
          showToast("Подкласс убран");
        };
      }
      const toFeatsBtn = document.getElementById("sc-to-feats");
      if (toFeatsBtn && curSub) {
        toFeatsBtn.onclick = () => {
          if (!Array.isArray(c.feats)) c.feats = [];
          let added = 0;
          SC.getDetailedFeatures(curSub).forEach((ft) => {
            const fName = `${ft.name} (${ft.lvl} ур.)`;
            const fDesc = ft.desc || curSub.name;
            if (!c.feats.some((f) => f.name === fName)) {
              c.feats.push({ name: fName, desc: fDesc });
              added++;
            }
          });
          haptic(12); persist(); renderCharacter();
          showToast(added > 0 ? `Добавлено умений: ${added}` : "Все умения уже в чертах");
        };
      }
      modalSheet.querySelectorAll("[data-sc-pick]").forEach((el) => {
        el.onclick = () => {
          const sub = SC.findSubclass(el.dataset.scPick);
          if (!sub) return;
          c.subclass = sub.name;
          c.subclass_id = sub.id;
          rebuildCharacterResources(c, true);
          showFeats = true;
          haptic(12); persist(); renderAll(); draw();
          showToast(`Подкласс: ${sub.name}`);
        };
      });
      document.getElementById("sc-ok").onclick = closeModal;
    };
    draw();
    modalBackdrop.classList.add("open");
  }

  // --- Compact Base D&D 5e Handbook Modal (TTG Club style — essentials) ---
  function openHandbookModal() {
    const H = window.DndHandbook;
    const sections = (H && Array.isArray(H.SECTIONS)) ? H.SECTIONS : [];
    let secId = sections[0] ? sections[0].id : "conditions";
    let q = "";
    const openKeys = new Set();

    const draw = () => {
      const ql = q.trim().toLowerCase();
      let items = [];
      if (ql) {
        sections.forEach((sec) => {
          sec.items.forEach((it) => {
            if (it.name.toLowerCase().includes(ql) || it.short.toLowerCase().includes(ql) || it.desc.toLowerCase().includes(ql)) {
              items.push({ ...it, secTitle: sec.title, key: `${sec.id}:${it.name}` });
            }
          });
        });
      } else {
        const cur = sections.find((s) => s.id === secId) || sections[0];
        if (cur) items = cur.items.map((it) => ({ ...it, secTitle: cur.title, key: `${cur.id}:${it.name}` }));
      }

      modalSheet.innerHTML = `
        <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Справочник D&amp;D 5e</div>
        <div class="search-bar" style="width:100%">
          <input id="hb-search" type="text" placeholder="Поиск правила или состояния..." value="${esc(q)}">
        </div>
        ${!ql ? `
          <div class="flt-grid" style="width:100%;justify-content:center">
            ${sections.map((s) => `<button class="f-chip ${s.id === secId ? "active" : ""}" data-hbs="${s.id}" type="button">${esc(s.title)}</button>`).join("")}
          </div>` : ""}
        <div class="picker-list" style="max-height:52dvh">
          ${items.length === 0
            ? `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:12px">Ничего не найдено</div>`
            : items.map((it) => {
                const isOpen = openKeys.has(it.key);
                return `
                  <div class="hb-acc-row">
                    <div class="hb-acc-head" data-hbi="${esc(it.key)}">
                      <div style="min-width:0">
                        <div style="font-size:13px;font-weight:800">${esc(it.name)}</div>
                        <div style="font-size:11px;color:var(--text-muted)">${esc(it.short)}</div>
                      </div>
                      <span style="font-size:11px;color:var(--text-muted);flex-shrink:0">${isOpen ? "▴" : "▾"}</span>
                    </div>
                    ${isOpen ? `<div class="hb-acc-body">${esc(it.desc)}</div>` : ""}
                  </div>
                `;
              }).join("")}
        </div>
        <div class="sheet-actions single">
          <button id="hb-ok" class="btn btn-solid" type="button">Готово</button>
        </div>
      `;

      const sr = document.getElementById("hb-search");
      sr.oninput = (e) => {
        const pos = e.target.selectionStart;
        q = e.target.value;
        draw();
        const nxt = document.getElementById("hb-search");
        if (nxt) { nxt.focus(); nxt.setSelectionRange(pos, pos); }
      };
      modalSheet.querySelectorAll("[data-hbs]").forEach((b) => {
        b.onclick = () => { secId = b.dataset.hbs; haptic(8); draw(); };
      });
      modalSheet.querySelectorAll("[data-hbi]").forEach((el) => {
        el.onclick = () => {
          const k = el.dataset.hbi;
          if (openKeys.has(k)) openKeys.delete(k); else openKeys.add(k);
          haptic(8); draw();
        };
      });
      document.getElementById("hb-ok").onclick = closeModal;
    };
    draw();
    modalBackdrop.classList.add("open");
  }

  // --- 4. CHARACTER (3D Class Model + Name + Race + HB Editor + Stats / Skills / Feats) ---
  function renderCharacter() {
    const c = ch();
    if (!Array.isArray(c.feats)) c.feats = [];
    const recHp = R.recommendedHpMax(c.char_class, c.level, R.statMod(c.stats.CON), c.hit_die);
    const view = document.getElementById("view-character");
    const filtered = state.skillFilter === "ALL" ? R.ALL_SKILLS : R.ALL_SKILLS.filter((s) => s.stat === state.skillFilter);
    const hasCustomClassOption = !R.CLASS_NAMES.includes(c.char_class);
    const SC = window.DndSubclasses5e;
    const curSubObj = SC && c.subclass_id ? SC.findSubclass(c.subclass_id) : null;
    const minSubLvl = SC ? SC.getMinLevel(c.char_class) : 3;

    view.innerHTML = `
      <input id="c-name" class="name-input-inline" type="text" maxlength="32" placeholder="Имя персонажа (нажми, чтобы вписать)..." value="${esc(c.name || "")}">
      <button id="c-race-btn" class="race-bar" type="button">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${c.race ? esc(c.race) : `<span style="color:var(--text-muted);font-weight:600">Выбрать расу...</span>`}</span>
        <span class="race-bar-meta">${c.speed ?? 30} фт${c.darkvision ? ` · ТЗ ${c.darkvision}` : ""} <span>▾</span></span>
      </button>
      <button id="c-sub-btn" class="race-bar" type="button">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${c.subclass ? esc(c.subclass) : `<span style="color:var(--text-muted);font-weight:600">Выбрать подкласс (с ${minSubLvl} ур.)...</span>`}</span>
        <span class="race-bar-meta">${curSubObj ? `${esc(curSubObj.src)}${c.level < curSubObj.minLvl ? ` · с ${curSubObj.minLvl} ур.` : ""}` : (c.subclass ? "HB" : `${SC ? SC.getSubclassesForClass(c.char_class).length : 0}`)} <span>▾</span></span>
      </button>

      <div class="stage-hero" style="justify-content:space-between;padding:0 2px;gap:12px">
        <canvas id="char-3d" style="width:88px;height:88px;flex-shrink:0"></canvas>
        <div class="char-fields-wrap">
          <div class="char-row-top">
            <div class="in-cell cls-dd-wrap">
              <label>Класс ${c.is_homebrew ? "(HB)" : ""}</label>
              <button class="cls-dd-btn" id="c-cls-btn" type="button">
                <span>${hasCustomClassOption ? `★ ${esc(c.char_class)}` : esc(c.char_class)}</span>
                <span style="font-size:10px;color:var(--text-muted)">▾</span>
              </button>
              <div class="cls-dd-menu" id="c-cls-menu">
                ${R.CLASS_NAMES.map((x) => {
                  const rule = R.CLASS_RULES[x];
                  const active = !hasCustomClassOption && x === c.char_class;
                  return `<button class="cls-dd-item ${active ? "active" : ""}" data-cls-pick="${x}" type="button"><span>${x}</span><small>d${rule.hit_die}</small></button>`;
                }).join("")}
                <button class="cls-dd-item ${hasCustomClassOption ? "active" : ""}" id="c-cls-hb" type="button" style="border-top:1px solid var(--line);margin-top:2px;border-radius:0 0 8px 8px"><span>★ Свой класс</span><small>HB</small></button>
              </div>
            </div>
            <div class="in-cell"><label>Уровень</label><input id="c-lvl" type="number" min="1" max="20" value="${c.level}"></div>
          </div>
          <div class="char-row-mid">
            <div class="in-cell"><label>Макс. ХП (d${c.hit_die})</label><input id="c-hp" type="number" min="1" max="999" value="${c.hp_max}"></div>
            <div class="in-cell"><label>КД</label><input id="c-ac" type="number" min="1" max="35" value="${c.ac}"></div>
            <div class="in-cell"><label>Скор. (фт)</label><input id="c-spd" type="number" min="0" max="300" step="5" value="${c.speed ?? 30}"></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr auto auto auto;gap:5px">
            <button class="btn btn-sm btn-green" id="c-phb">Авто (${recHp})</button>
            <button class="btn btn-sm btn-bare" id="c-std">15..8</button>
            <button class="btn btn-sm btn-gold" id="c-4d6">4d6</button>
            <button class="btn btn-sm btn-cyan" id="c-hb-btn" title="Редактор персонажа и своих классов">HB</button>
          </div>
        </div>
      </div>

      <div class="seg-bar">
        <button class="seg-item ${state.charSub === "stats" ? "active" : ""}" data-csub="stats">Хар-ки</button>
        <button class="seg-item ${state.charSub === "skills" ? "active" : ""}" data-csub="skills">Навыки</button>
        <button class="seg-item ${state.charSub === "feats" ? "active" : ""}" data-csub="feats">Черты (${c.feats.length})</button>
      </div>

      ${state.charSub === "stats" ? `
        <div class="stat-grid-3">
          ${R.STAT_ORDER.map((st) => {
            const val = c.stats[st];
            const mod = R.statMod(val);
            const prof = c.save_proficiencies.includes(st);
            return `
              <div class="stat-tile">
                <span style="font-size:10px;font-weight:800;letter-spacing:.1em;color:var(--accent)">${R.STAT_LABELS[st]}</span>
                <div class="stat-mod-btn" data-chk="${st}">${R.formatMod(mod)}</div>
                <div class="stat-score-row">
                  <button class="mini-pm" data-st="${st}:-1">−</button>
                  <span>${val}</span>
                  <button class="mini-pm" data-st="${st}:1">+</button>
                </div>
                <button class="save-tag ${prof ? "prof" : ""}" data-sv="${st}">${prof ? "◆" : "◇"} СПС ${R.formatMod(R.getSaveBonus(c, st))}</button>
              </div>
            `;
          }).join("")}
        </div>
        <div style="font-size:10px;color:var(--text-muted);text-align:center">Тап по мод./СПС — бросок · Удерж. СПС — владение</div>
      ` : state.charSub === "skills" ? `
        <div class="seg-bar">
          <button class="seg-item ${state.skillFilter === "ALL" ? "active" : ""}" data-sf="ALL">Все</button>
          ${R.STAT_ORDER.filter((x) => x !== "CON").map((x) => `<button class="seg-item ${state.skillFilter === x ? "active" : ""}" data-sf="${x}">${R.STAT_LABELS[x]}</button>`).join("")}
        </div>
        <div class="panel">
          <div class="flat-list">
            ${filtered.map((sk) => {
              const p = (c.skills[sk.name] && c.skills[sk.name].prof) || 0;
              const sym = p === 2 ? "★" : p === 1 ? "◆" : "◇";
              const col = p === 2 ? "var(--gold)" : p === 1 ? "var(--green)" : "var(--text-muted)";
              return `
                <div class="flat-row">
                  <div style="display:flex;align-items:center;gap:8px;flex:1;cursor:pointer" data-skr="${esc(sk.name)}">
                    <button class="mini-pm" style="color:${col};border-color:${col}" data-skp="${esc(sk.name)}">${sym}</button>
                    <span style="font-size:12px;font-weight:700">${esc(sk.name)}</span>
                    <span style="font-size:9px;color:var(--text-muted)">${R.STAT_LABELS[sk.stat]}</span>
                  </div>
                  <span style="font-size:14px;font-weight:900;color:var(--cyan);cursor:pointer" data-skr="${esc(sk.name)}">${R.formatMod(R.getSkillBonus(c, sk.name))}</span>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      ` : `
        <div class="panel">
          <div class="sec-head"><span>ЧЕРТЫ И ОСОБЕННОСТИ</span><span>${c.feats.length} · ★ на Бой</span></div>
          <div class="bag-add-row">
            <input id="feat-name-in" type="text" maxlength="44" placeholder="Название черты или особенности...">
            <button class="btn btn-sm btn-solid" id="feat-add-btn" type="button">+ Добавить</button>
          </div>
          <div class="bag-add-row" style="margin-top:-4px">
            <input id="feat-desc-in" type="text" maxlength="160" placeholder="Эффект / описание (необязательно)...">
          </div>
          <div class="filter-scroll" style="margin-bottom:10px">
            ${FEAT_PRESETS.map((fp, i) => `<button class="f-chip" data-fpre="${i}" type="button">+ ${esc(fp.name)}</button>`).join("")}
          </div>
          ${c.feats.length === 0
            ? `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:8px 0">Впиши свою черту сверху или выбери быстрый пресет</div>`
            : `<div class="flat-list">
                ${c.feats.map((ft, idx) => `
                  <div class="flat-row" style="align-items:flex-start">
                    <div style="flex:1">
                      <div style="font-size:13px;font-weight:800;word-break:break-word">${esc(ft.name)}</div>
                      ${ft.desc ? `<div style="font-size:11px;color:var(--text-muted);line-height:1.4;margin-top:2px;word-break:break-word">${esc(ft.desc)}</div>` : ""}
                    </div>
                    <div style="display:flex;gap:4px;flex-shrink:0">
                      <button class="mini-pm" data-fpin="${idx}" type="button" title="${ft.pinned ? "Убрать с экрана Бой" : "Вынести на экран Бой"}" style="color:${ft.pinned ? "var(--gold)" : "var(--text-muted)"};border-color:${ft.pinned ? "var(--gold)" : "var(--line-strong)"}">${ft.pinned ? "★" : "☆"}</button>
                      <button class="mini-pm" data-fdel="${idx}" type="button" style="color:var(--red)">✕</button>
                    </div>
                  </div>
                `).join("")}
              </div>`}
        </div>
      `}
    `;

    view.querySelectorAll("[data-csub]").forEach((b) => { b.onclick = () => { state.charSub = b.dataset.csub; haptic(8); renderCharacter(); }; });
    document.getElementById("c-name").oninput = (e) => {
      c.name = e.target.value;
      persist();
      renderTopBar();
    };
    document.getElementById("c-race-btn").onclick = openRacePickerModal;
    document.getElementById("c-sub-btn").onclick = openSubclassPickerModal;
    document.getElementById("c-hb-btn").onclick = openCharEditorModal;
    const clsBtn = document.getElementById("c-cls-btn");
    const clsMenu = document.getElementById("c-cls-menu");
    clsBtn.onclick = (e) => {
      e.stopPropagation();
      const willOpen = !clsMenu.classList.contains("open");
      closeAllDropdowns();
      if (willOpen) clsMenu.classList.add("open");
      haptic(8);
    };
    clsMenu.querySelectorAll("[data-cls-pick]").forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const cls = b.dataset.clsPick;
        const rule = R.CLASS_RULES[cls];
        if (!rule) return;
        c.char_class = cls; c.is_homebrew = false; c.hit_die = rule.hit_die;
        c.subclass = ""; c.subclass_id = null;
        c.caster_type = rule.caster; c.spell_stat = rule.spell_stat;
        c.save_proficiencies = [...rule.saves];
        c.skills = R.buildDefaultSkills(cls);
        rebuildCharacterResources(c, false);
        c.hp_max = R.recommendedHpMax(cls, c.level, R.statMod(c.stats.CON), rule.hit_die); c.hp_current = Math.min(c.hp_current, c.hp_max);
        closeAllDropdowns();
        haptic(12); persist(); renderAll(); showToast(`Класс: ${cls}`);
      };
    });
    document.getElementById("c-cls-hb").onclick = (e) => {
      e.stopPropagation();
      closeAllDropdowns();
      openCharEditorModal();
    };
    document.getElementById("c-lvl").onchange = (e) => {
      const lvl = Math.max(1, Math.min(20, Number(e.target.value) || 1));
      c.level = lvl; c.hit_dice_max = lvl; c.hit_dice_current = Math.min(lvl, c.hit_dice_current);
      rebuildCharacterResources(c, true);
      persist(); renderAll();
    };
    document.getElementById("c-hp").onchange = (e) => { c.hp_max = Math.max(1, Number(e.target.value) || 1); c.hp_current = Math.min(c.hp_current, c.hp_max); persist(); renderAll(); };
    document.getElementById("c-ac").onchange = (e) => { c.ac = Math.max(1, Number(e.target.value) || 10); persist(); renderAll(); };
    document.getElementById("c-spd").onchange = (e) => {
      const v = Number(e.target.value);
      c.speed = Number.isFinite(v) ? Math.max(0, Math.min(300, Math.round(v))) : 30;
      persist(); renderAll();
    };
    document.getElementById("c-phb").onclick = () => { c.hp_max = recHp; c.hp_current = recHp; haptic(12); persist(); renderAll(); showToast(`ХП: ${recHp}`); };
    document.getElementById("c-std").onclick = () => {
      [15, 14, 13, 12, 10, 8].forEach((v, i) => { c.stats[R.STAT_ORDER[i]] = v; });
      rebuildCharacterResources(c, true);
      haptic(12); persist(); renderAll();
    };
    document.getElementById("c-4d6").onclick = () => {
      R.STAT_ORDER.forEach((st) => { const a = [1, 2, 3, 4].map(() => R.rollDie(6)).sort((x, y) => y - x); c.stats[st] = a[0] + a[1] + a[2]; });
      rebuildCharacterResources(c, true);
      haptic([12, 20, 12]); persist(); renderAll(); showToast("4d6 брошены");
    };

    view.querySelectorAll("[data-chk]").forEach((el) => { el.onclick = () => doD20Check(`ПРОВЕРКА ${R.STAT_LABELS[el.dataset.chk]}`, R.statMod(c.stats[el.dataset.chk])); });
    view.querySelectorAll("[data-st]").forEach((b) => {
      b.onclick = () => {
        const [st, d] = b.dataset.st.split(":");
        c.stats[st] = Math.max(1, Math.min(30, c.stats[st] + Number(d)));
        rebuildCharacterResources(c, true);
        haptic(8); persist(); renderAll();
      };
    });
    view.querySelectorAll("[data-sv]").forEach((btn) => {
      const st = btn.dataset.sv;
      let tm = null, suppressClick = false, startX = 0, startY = 0;
      btn.addEventListener("pointerdown", (e) => {
        if (e.button === 2) return;
        suppressClick = false;
        startX = e.clientX;
        startY = e.clientY;
        clearTimeout(tm);
        tm = setTimeout(() => {
          suppressClick = true;
          const i = c.save_proficiencies.indexOf(st);
          if (i >= 0) c.save_proficiencies.splice(i, 1); else c.save_proficiencies.push(st);
          haptic(18); persist(); renderCharacter();
        }, 380);
      });
      btn.addEventListener("pointermove", (e) => {
        if (!tm) return;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) {
          clearTimeout(tm);
          tm = null;
        }
      });
      const cancelHold = () => { clearTimeout(tm); tm = null; };
      btn.addEventListener("pointerup", cancelHold);
      btn.addEventListener("pointercancel", cancelHold);
      btn.addEventListener("pointerleave", cancelHold);
      btn.addEventListener("click", () => {
        if (suppressClick) { suppressClick = false; return; }
        doD20Check(`СПАС ${R.STAT_LABELS[st]}`, R.getSaveBonus(c, st));
      });
      btn.addEventListener("contextmenu", (e) => e.preventDefault());
    });

    view.querySelectorAll("[data-sf]").forEach((b) => { b.onclick = () => { state.skillFilter = b.dataset.sf; haptic(8); renderCharacter(); }; });
    view.querySelectorAll("[data-skp]").forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); const n = b.dataset.skp; c.skills[n].prof = ((c.skills[n].prof || 0) + 1) % 3; haptic(10); persist(); renderCharacter(); };
    });
    view.querySelectorAll("[data-skr]").forEach((el) => { el.onclick = () => doD20Check(el.dataset.skr, R.getSkillBonus(c, el.dataset.skr)); });

    if (state.charSub === "feats") {
      const addFeat = () => {
        const nameEl = document.getElementById("feat-name-in");
        const descEl = document.getElementById("feat-desc-in");
        const name = nameEl.value.trim();
        const desc = descEl.value.trim();
        if (!name) { showToast("Впиши название черты"); return; }
        c.feats.unshift({ name, desc });
        haptic(12); persist(); renderCharacter();
      };
      document.getElementById("feat-add-btn").onclick = addFeat;
      document.getElementById("feat-name-in").onkeydown = (e) => { if (e.key === "Enter") addFeat(); };
      document.getElementById("feat-desc-in").onkeydown = (e) => { if (e.key === "Enter") addFeat(); };
      view.querySelectorAll("[data-fpre]").forEach((b) => {
        b.onclick = () => {
          const fp = FEAT_PRESETS[Number(b.dataset.fpre)];
          if (!fp) return;
          if (c.feats.some((x) => x.name === fp.name)) { showToast(`«${fp.name}» уже есть`); return; }
          c.feats.unshift({ name: fp.name, desc: fp.desc });
          haptic(12); persist(); renderCharacter();
          showToast(`Добавлена черта «${fp.name}»`);
        };
      });
      view.querySelectorAll("[data-fpin]").forEach((b) => {
        b.onclick = () => {
          const ft = c.feats[Number(b.dataset.fpin)];
          if (!ft) return;
          ft.pinned = !ft.pinned;
          haptic(10); persist(); renderAll();
          showToast(ft.pinned ? `На экран Бой: ${ft.name}` : `Убрано с боя: ${ft.name}`);
        };
      });
      view.querySelectorAll("[data-fdel]").forEach((b) => {
        b.onclick = () => {
          boomAtElement(b, "boom");
          c.feats.splice(Number(b.dataset.fdel), 1);
          haptic(10); persist(); renderAll();
        };
      });
    }
  }

  // --- 5. SETTINGS (Floating 3D Theme Icon + 4 Slots + 5 Themes + Matrix) ---
  function renderSettings() {
    const s = state.store.settings;
    const view = document.getElementById("view-settings");
    view.innerHTML = `
      <div class="stage-hero" style="flex-direction:column;gap:4px">
        <canvas id="style-3d" style="width:106px;height:106px"></canvas>
        <div style="font-size:11px;font-weight:900;letter-spacing:.14em;text-transform:uppercase">${theme().name}</div>
      </div>

      <!-- Unlimited Characters / Profiles -->
      <div class="panel">
        <div class="sec-head">
          <span>ПЕРСОНАЖИ (${state.store.slots.length})</span>
          <div style="display:flex;gap:5px">
            <button class="btn btn-sm btn-green" style="padding:2px 8px;font-size:10px" id="s-add" type="button">+ Новый</button>
            <button class="btn btn-sm btn-red" style="padding:2px 7px;font-size:10px" id="s-rst" type="button">Сброс #${state.store.active_slot + 1}</button>
          </div>
        </div>
        <div class="grid-2">
          ${state.store.slots.map((sl, i) => `
            <div class="pick-tile ${i === state.store.active_slot ? "active" : ""}" data-sl="${i}" style="position:relative">
              ${state.store.slots.length > 1 ? `<button class="prof-tile-del" data-sl-del="${i}" type="button" title="Удалить">✕</button>` : ""}
              <span style="font-size:10px;color:var(--accent);font-weight:700">#${i + 1} · Ур.${sl.level}</span>
              <span style="font-size:13px;font-weight:800;padding-right:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(sl.name && sl.name.trim() ? sl.name.trim() : sl.char_class)}</span>
              <span style="font-size:10px;color:var(--text-muted)">${sl.name && sl.name.trim() ? `${esc(sl.char_class)} · ` : ""}ХП ${sl.hp_current}/${sl.hp_max}</span>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- 5 Themes + 8 Arcane Colors -->
      <div class="panel">
        <div class="sec-head"><span>ТЕМА</span></div>
        <div class="grid-2">
          ${FX.THEMES.map((th) => `
            <div class="pick-tile ${s.theme === th.id ? "active" : ""}" data-th="${th.id}" style="padding:11px 10px">
              <span style="font-size:13px;font-weight:800">${th.name}</span>
            </div>
          `).join("")}
        </div>
        ${s.theme === "arcane" ? `
          <div class="grid-4" style="margin-top:8px">
            ${FX.ARCANE_COLORS.map((ac) => `
              <button class="pick-tile ${s.arcane_color === ac.id ? "active" : ""}" data-ac="${ac.id}" style="align-items:center;gap:5px;padding:7px 2px;font-family:inherit;color:var(--text-main)" type="button">
                <span class="color-diamond" style="background:${ac.border}"></span>
                <span style="font-size:9px;font-weight:800">${ac.name}</span>
              </button>
            `).join("")}
          </div>
        ` : ""}
        ${s.theme === "madness" ? `
          <div class="grid-2" style="margin-top:8px">
            <button class="pick-tile ${(s.madness_mode || "light") === "light" ? "active" : ""}" data-mm="light" style="flex-direction:row;align-items:center;gap:8px;padding:9px 10px;font-family:inherit;color:var(--text-main)" type="button">
              <span class="mode-dot" style="background:linear-gradient(135deg,#f5f7fc 48%,#2b50ff 52%)"></span>
              <span style="display:flex;flex-direction:column;text-align:left">
                <span style="font-size:12px;font-weight:800">Светлая</span>
                <span style="font-size:9px;color:var(--text-muted)">Белый · кобальт</span>
              </span>
            </button>
            <button class="pick-tile ${s.madness_mode === "dark" ? "active" : ""}" data-mm="dark" style="flex-direction:row;align-items:center;gap:8px;padding:9px 10px;font-family:inherit;color:var(--text-main)" type="button">
              <span class="mode-dot" style="background:linear-gradient(135deg,#030414 48%,#c044ff 52%)"></span>
              <span style="display:flex;flex-direction:column;text-align:left">
                <span style="font-size:12px;font-weight:800">Тёмная</span>
                <span style="font-size:9px;color:var(--text-muted)">Индиго · неон-фиолет</span>
              </span>
            </button>
          </div>
        ` : ""}
        <div class="grid-2" style="margin-top:8px">
          <button class="btn btn-sm ${s.dice_skins !== false ? "btn-green" : "btn-bare"}" id="s-skins" type="button">
            Скины кубов: ${s.dice_skins !== false ? "ВКЛ" : "ВЫКЛ"}
          </button>
          <button class="btn btn-sm ${s.tab_decor !== false ? "btn-green" : "btn-bare"}" id="s-decor" type="button">
            Декор панели: ${s.tab_decor !== false ? "ВКЛ" : "ВЫКЛ"}
          </button>
        </div>
        <button class="btn btn-sm ${s.pixel_fx !== false ? "btn-green" : "btn-bare"}" id="s-pixfx" type="button" style="width:100%;margin-top:6px">
          2D-анимации (удаление и добавление): ${s.pixel_fx !== false ? "ВКЛ" : "ВЫКЛ"}
        </button>
        <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:7px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            <span style="font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)">Нижние вкладки</span>
            <span style="font-size:10px;font-weight:800;color:var(--accent)">${getTabVisible().length} / ${DEFAULT_TAB_ORDER.length}</span>
          </div>
          <div class="flt-grid">
            ${getTabOrder().map((id) => {
              const on = getTabVisible().includes(id);
              const lbl = TAB_LABELS[id] || id;
              return `<button class="f-chip ${on ? "active" : ""}" data-tvis="${id}" type="button">${on ? "✓ " : ""}${lbl}</button>`;
            }).join("")}
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:5px">
            <button class="btn btn-sm btn-bare" id="s-tab-all" type="button" style="padding:5px 4px;font-size:10px">Все (${DEFAULT_TAB_ORDER.length})</button>
            <button class="btn btn-sm btn-bare" id="s-tab-min" type="button" style="padding:5px 4px;font-size:10px">Бой (1)</button>
            <button class="btn btn-sm btn-bare" id="s-tab-none" type="button" style="padding:5px 4px;font-size:10px">Скрыть (0)</button>
            <button class="btn btn-sm btn-bare" id="s-tab-rst" type="button" style="padding:5px 7px;font-size:10px" title="Сбросить порядок">↺</button>
          </div>
          <span style="font-size:10px;color:var(--text-muted);line-height:1.3">Зажми вкладку внизу и потяни для перестановки · Все разделы всегда есть в меню ☰</span>
        </div>
      </div>

      <!-- Background & Profiles Backup -->
      <div class="panel">
        <div class="sec-head"><span>ФОН</span><span id="lbl-m">${s.dot_intensity}% / ${s.dot_contrast}%</span></div>
        <input id="sl-i" type="range" min="0" max="100" step="5" value="${s.dot_intensity}">
        <input id="sl-c" type="range" min="10" max="100" step="5" value="${s.dot_contrast}">
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:8px">
          <button class="btn btn-sm ${s.haptics ? "btn-green" : "btn-bare"}" id="s-hap">Вибро</button>
          <button class="btn btn-sm btn-bare" id="s-exp">Экспорт</button>
          <button class="btn btn-sm btn-bare" id="s-imp">Импорт</button>
        </div>
        ${IS_IOS && !IS_STANDALONE ? `<div style="margin-top:8px;padding:7px 9px;border:1px dashed var(--accent);font-size:10.5px;color:var(--text-muted);line-height:1.4"><b style="color:var(--accent)">На iPhone как приложение:</b> в Safari нажми <b>Поделиться (↑)</b> → <b>«На экран „Домой“»</b>. Будет на весь экран и без интернета.</div>` : ""}
        ${IS_IOS && IS_STANDALONE ? `<div style="margin-top:8px;font-size:10.5px;color:var(--green);font-weight:700">✓ Установлено на iPhone · оффлайн-режим активен</div>` : ""}
      </div>
    `;

    view.querySelectorAll("[data-sl]").forEach((el) => {
      el.onclick = () => { state.store.active_slot = Number(el.dataset.sl); haptic(12); persist(); renderAll(); };
    });
    view.querySelectorAll("[data-sl-del]").forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        confirmDeleteCharacter(Number(b.dataset.slDel));
      };
    });
    document.getElementById("s-add").onclick = () => {
      addNewCharacter();
    };
    document.getElementById("s-rst").onclick = () => {
      const i = state.store.active_slot;
      const preset = R.SLOT_PRESETS[i % R.SLOT_PRESETS.length];
      state.store.slots[i] = R.createCharacter(preset);
      haptic(18); persist(); renderAll(); showToast(`Слот #${i + 1} сброшен`);
    };
    view.querySelectorAll("[data-th]").forEach((el) => {
      el.onclick = () => { s.theme = el.dataset.th; haptic(10); persist(); syncTheme(); renderAll(); };
    });
    view.querySelectorAll("[data-ac]").forEach((el) => {
      el.onclick = () => { s.arcane_color = el.dataset.ac; haptic(8); persist(); syncTheme(); renderAll(); };
    });
    view.querySelectorAll("[data-mm]").forEach((el) => {
      el.onclick = () => { s.madness_mode = el.dataset.mm; haptic(8); persist(); syncTheme(); renderAll(); };
    });
    document.getElementById("s-skins").onclick = () => {
      s.dice_skins = s.dice_skins === false;
      haptic(10); persist(); renderAll();
      showToast(s.dice_skins ? "Скины кубов включены" : "Скины кубов отключены");
    };
    document.getElementById("s-decor").onclick = () => {
      s.tab_decor = s.tab_decor === false;
      haptic(10); persist(); syncTheme(); renderSettings();
      showToast(s.tab_decor ? "Декор панели включён" : "Декор панели скрыт");
    };
    const sPixFx = document.getElementById("s-pixfx");
    if (sPixFx) {
      sPixFx.onclick = () => {
        s.pixel_fx = s.pixel_fx === false;
        haptic(10); persist(); renderSettings();
        showToast(s.pixel_fx ? "2D-анимации включены" : "2D-анимации отключены");
      };
    }
    view.querySelectorAll("[data-tvis]").forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.tvis;
        const cur = getTabVisible();
        const i = cur.indexOf(id);
        const added = i < 0;
        if (i >= 0) cur.splice(i, 1);
        else cur.push(id);
        s.tab_visible = cur;
        haptic(8); persist(); applyTabOrder(); renderSettings();
        if (added) animateTabAdded(id);
      };
    });
    document.getElementById("s-tab-all").onclick = () => {
      s.tab_visible = [...DEFAULT_TAB_ORDER];
      haptic(10); persist(); applyTabOrder(); renderSettings();
      showToast(`Показаны все ${DEFAULT_TAB_ORDER.length} вкладок`);
    };
    document.getElementById("s-tab-min").onclick = () => {
      s.tab_visible = ["battle"];
      haptic(10); persist(); applyTabOrder(); renderSettings();
      showToast("Внизу оставлена только вкладка Бой");
    };
    document.getElementById("s-tab-none").onclick = () => {
      s.tab_visible = [];
      haptic(10); persist(); applyTabOrder(); renderSettings();
      showToast("Нижняя панель скрыта (навигация через ☰)");
    };
    document.getElementById("s-tab-rst").onclick = () => {
      s.tab_order = [...DEFAULT_TAB_ORDER];
      haptic(10); persist(); applyTabOrder(); renderSettings();
      showToast("Порядок вкладок сброшен");
    };
    const updSl = () => {
      document.getElementById("lbl-m").textContent = `${s.dot_intensity}% / ${s.dot_contrast}%`;
      syncTheme(); persist();
    };
    document.getElementById("sl-i").oninput = (e) => { s.dot_intensity = Number(e.target.value); updSl(); };
    document.getElementById("sl-c").oninput = (e) => { s.dot_contrast = Number(e.target.value); updSl(); };
    document.getElementById("s-hap").onclick = () => { s.haptics = !s.haptics; if (s.haptics) haptic(14); persist(); renderSettings(); };
    document.getElementById("s-exp").onclick = () => {
      const payload = JSON.stringify(state.store, null, 2);
      if (window.AndroidBridge && typeof window.AndroidBridge.exportProfiles === "function") {
        try { window.AndroidBridge.exportProfiles(payload); return; } catch (_) {}
      }
      const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = "kubeki_profiles.json"; a.click(); URL.revokeObjectURL(url);
      showToast("Профили сохранены");
    };
    document.getElementById("s-imp").onclick = () => document.getElementById("json-import-input").click();
  }

  document.getElementById("json-import-input").onchange = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try { state.store = R.normalizeStore(JSON.parse(String(rd.result))); persist(); applyTabOrder(); syncTheme(); renderAll(); showToast("Профили загружены"); }
      catch (_) { showToast("Ошибка файла"); }
    };
    rd.readAsText(f);
    e.target.value = "";
  };

  // --- Navigation, Side Drawer (☰), Customizable Bottom Tabs & Swipes ---
  const TAB_LABELS = { battle: "Бой", dice: "Кубы", gear: "Снар.", inventory: "Сумка", character: "Перс", handbook: "Справ." };
  const topMenuBtn = document.getElementById("top-menu-btn");
  const topStyleBtn = document.getElementById("top-style-btn");
  const tabBarEl = document.querySelector(".tab-bar");
  const drawerBackdrop = document.getElementById("drawer-backdrop");
  const drawerBody = document.getElementById("drawer-body");
  const drawerClose = document.getElementById("drawer-close");
  const drawerBattleBtn = document.getElementById("drawer-battle-btn");
  const tabRemoveHint = document.getElementById("tab-remove-hint");
  const tabDropZone = document.getElementById("tab-drop-zone");
  let drawerCharsOpen = false;

  function animateTabAdded(tabId) {
    if (!tabBarEl) return;
    requestAnimationFrame(() => {
      const btn = tabBarEl.querySelector(`.tab-btn[data-tab="${tabId}"]`);
      if (!btn) return;
      btn.classList.remove("tab-pop-in");
      void btn.offsetWidth;
      btn.classList.add("tab-pop-in");
      setTimeout(() => btn.classList.remove("tab-pop-in"), 300);
      const r = btn.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        spawn2DTabExplosion(r.left + r.width * 0.5, r.top + r.height * 0.45, "add");
      }
    });
  }

  function addTabToBottomBar(tabId, clientX = null) {
    if (!DEFAULT_TAB_ORDER.includes(tabId)) return;
    const vis = getTabVisible();
    const order = [...getTabOrder()];
    if (!vis.includes(tabId)) vis.push(tabId);
    state.store.settings.tab_visible = vis;
    if (clientX !== null) {
      const visNow = order.filter((id) => vis.includes(id) && id !== tabId);
      const barW = Math.min(500, window.innerWidth);
      const barLeft = (window.innerWidth - barW) / 2;
      const frac = Math.max(0, Math.min(1, (clientX - barLeft) / Math.max(1, barW)));
      const targetVisIdx = Math.round(frac * visNow.length);
      const curPos = order.indexOf(tabId);
      if (curPos >= 0) order.splice(curPos, 1);
      if (targetVisIdx >= visNow.length) {
        order.push(tabId);
      } else {
        const beforeId = visNow[targetVisIdx];
        const insIdx = order.indexOf(beforeId);
        order.splice(insIdx >= 0 ? insIdx : order.length, 0, tabId);
      }
      state.store.settings.tab_order = order;
    }
    persist();
    applyTabOrder();
    animateTabAdded(tabId);
    renderSettings();
    haptic([12, 20, 10]);
    showToast(`«${TAB_LABELS[tabId] || tabId}» добавлена в нижнее меню`);
  }

  function removeTabFromBottomBar(tabId, boomX = null, boomY = null) {
    const vis = getTabVisible();
    const idx = vis.indexOf(tabId);
    if (idx < 0) return;
    if (boomX !== null && boomY !== null) {
      spawn2DTabExplosion(boomX, boomY, "boom");
    }
    vis.splice(idx, 1);
    state.store.settings.tab_visible = vis;
    persist();
    applyTabOrder();
    renderSettings();
    haptic([16, 22, 10]);
    showToast(`«${TAB_LABELS[tabId] || tabId}» убрана · вытяни из ☰, чтобы вернуть`);
  }

  function clearAllDragOverlays() {
    document.querySelectorAll(".drawer-drag-ghost").forEach((n) => n.remove());
    if (drawerBackdrop) drawerBackdrop.classList.remove("dragging-out");
    if (tabDropZone) tabDropZone.classList.remove("show", "armed");
    if (tabRemoveHint) tabRemoveHint.classList.remove("show", "armed");
  }

  function attachDrawerTabDrag(el, tabId, label, icoSvg) {
    if (!el || !DEFAULT_TAB_ORDER.includes(tabId)) return;
    let holdTm = null;
    let isDown = false;
    let dragging = false;
    let suppressClick = false;
    let startX = 0, startY = 0;
    let activePid = null;
    let ghost = null;
    let armed = false;
    const drawerEl = document.getElementById("side-drawer");

    const onWinUp = (e) => cleanup(true, e && typeof e.clientX === "number" ? e.clientX : null);
    const onWinCancel = () => cleanup(false, null);

    const startGhostDrag = (cx, cy) => {
      if (dragging || !isDown) return;
      clearAllDragOverlays();
      dragging = true;
      suppressClick = true;
      armed = false;
      ghost = document.createElement("div");
      ghost.className = "drawer-drag-ghost";
      ghost.innerHTML = `${icoSvg ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icoSvg}</svg>` : ""}<span>${esc(label)}</span>`;
      document.body.appendChild(ghost);
      ghost.style.transform = `translate3d(${(cx - 56).toFixed(1)}px, ${(cy - 22).toFixed(1)}px, 0)`;
      if (drawerBackdrop) drawerBackdrop.classList.add("dragging-out");
      if (tabDropZone) {
        tabDropZone.textContent = "↓ Отпусти здесь, чтобы добавить в нижнее меню";
        tabDropZone.classList.add("show");
        tabDropZone.classList.remove("armed");
      }
      if (activePid !== null) {
        try { el.setPointerCapture(activePid); } catch (_) {}
      }
      window.addEventListener("pointerup", onWinUp);
      window.addEventListener("pointercancel", onWinCancel);
      window.addEventListener("blur", onWinCancel);
      haptic(18);
    };

    const cleanup = (commit, cx) => {
      clearTimeout(holdTm);
      holdTm = null;
      isDown = false;
      window.removeEventListener("pointerup", onWinUp);
      window.removeEventListener("pointercancel", onWinCancel);
      window.removeEventListener("blur", onWinCancel);
      if (activePid !== null) {
        try { el.releasePointerCapture(activePid); } catch (_) {}
        activePid = null;
      }
      if (!dragging) return;
      const shouldCommit = commit && armed;
      dragging = false;
      armed = false;
      if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
      ghost = null;
      clearAllDragOverlays();
      if (shouldCommit) {
        closeDrawer();
        addTabToBottomBar(tabId, cx);
      }
      setTimeout(() => { suppressClick = false; }, 140);
    };

    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      isDown = true;
      startX = e.clientX;
      startY = e.clientY;
      activePid = e.pointerId;
      suppressClick = false;
      clearTimeout(holdTm);
      holdTm = setTimeout(() => {
        if (isDown) startGhostDrag(startX, startY);
      }, 260);
    });

    el.addEventListener("pointermove", (e) => {
      if (!isDown || e.pointerId !== activePid) return;
      if (e.pointerType === "mouse" && e.buttons === 0) {
        cleanup(false, null);
        return;
      }
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!dragging) {
        if (dx > 18 && dx > Math.abs(dy) * 0.85) {
          clearTimeout(holdTm);
          holdTm = null;
          startGhostDrag(e.clientX, e.clientY);
        } else if (holdTm && Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
          clearTimeout(holdTm);
          holdTm = null;
        }
        return;
      }
      if (ghost) {
        ghost.style.transform = `translate3d(${(e.clientX - 56).toFixed(1)}px, ${(e.clientY - 22).toFixed(1)}px, 0)`;
      }
      const dRect = drawerEl ? drawerEl.getBoundingClientRect() : { right: 240 };
      const inBottom = e.clientY >= window.innerHeight - 135;
      const pulledOut = e.clientX > dRect.right + 12;
      const nextArmed = inBottom || pulledOut;
      if (nextArmed !== armed) {
        armed = nextArmed;
        if (tabDropZone) {
          tabDropZone.classList.toggle("armed", armed);
          tabDropZone.textContent = armed
            ? `✓ Отпусти — добавить «${label}» в нижнее меню`
            : "↓ Отпусти здесь, чтобы добавить в нижнее меню";
        }
        if (armed) haptic(10);
      }
    });

    el.addEventListener("pointerup", (e) => {
      if (e.pointerId === activePid || dragging) cleanup(true, e.clientX);
    });
    el.addEventListener("pointercancel", () => cleanup(false, null));
    el.addEventListener("click", (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopImmediatePropagation();
        suppressClick = false;
      }
    }, true);
  }

  function getTabOrder() {
    const raw = state.store.settings.tab_order;
    const norm = R.normalizeTabOrder ? R.normalizeTabOrder(raw) : DEFAULT_TAB_ORDER;
    state.store.settings.tab_order = norm;
    return norm;
  }

  function getTabVisible() {
    const raw = state.store.settings.tab_visible;
    const norm = R.normalizeTabVisible ? R.normalizeTabVisible(raw) : [...DEFAULT_TAB_ORDER];
    state.store.settings.tab_visible = norm;
    return norm;
  }

  function getVisibleTabsOrdered() {
    const vis = new Set(getTabVisible());
    return getTabOrder().filter((id) => vis.has(id));
  }

  function applyTabOrder() {
    if (!tabBarEl) return;
    const visOrdered = getVisibleTabsOrdered();
    const hidden = visOrdered.length === 0;
    tabBarEl.classList.toggle("is-hidden", hidden);
    document.body.classList.toggle("tabs-hidden", hidden);
    if (!hidden) {
      tabBarEl.style.gridTemplateColumns = `repeat(${visOrdered.length}, 1fr)`;
    }
    tabBarEl.querySelectorAll(".tab-btn").forEach((b) => {
      const idx = visOrdered.indexOf(b.dataset.tab);
      if (idx < 0) {
        b.classList.add("tab-hidden");
      } else {
        b.classList.remove("tab-hidden");
        b.style.order = String(idx);
        b.dataset.slotNum = String(idx + 1);
      }
    });
  }

  function renderDrawer() {
    if (!drawerBody) return;
    const vis = getTabVisible();
    if (drawerBattleBtn) {
      drawerBattleBtn.style.display = vis.includes("battle") ? "none" : "";
    }
    const items = [
      {
        id: "gear",
        label: "Снаряжение",
        active: state.tab === "gear",
        ico: `<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20"/><path d="M9 8h6M9 11h4"/>`,
      },
      {
        id: "dice",
        label: "Кубы",
        active: state.tab === "dice",
        ico: `<polygon points="12 2 21 7 21 17 12 22 3 17 3 7"/><polygon points="12 2 17 10 7 10"/><polygon points="7 10 17 10 12 18"/>`,
      },
      {
        id: "character",
        label: "Персонаж",
        active: state.tab === "character",
        ico: `<path d="M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7z"/><circle cx="12" cy="10" r="2.2"/>`,
      },
      {
        id: "inventory",
        label: "Сумка",
        active: state.tab === "inventory",
        ico: `<path d="M5 10a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><line x1="8" y1="13" x2="16" y2="13"/>`,
      },
      {
        id: "handbook",
        label: "Справочник",
        active: state.tab === "handbook",
        ico: `<path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>`,
      },
      {
        id: "settings",
        label: "Настройки",
        active: state.tab === "settings",
        ico: `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`,
      },
    ];

    drawerBody.innerHTML = `
      ${items.map((it) => {
        const isTab = DEFAULT_TAB_ORDER.includes(it.id);
        const inBar = isTab && vis.includes(it.id);
        return `
          <button class="drawer-item ${it.active ? "active" : ""}" data-dnav="${it.id}" ${isTab ? `data-dtab="${it.id}"` : ""} type="button" style="${isTab ? "touch-action:pan-y" : ""}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${it.ico}</svg>
            <span>${it.label}</span>
            ${isTab ? `<span class="drawer-item-meta">${inBar ? "✓" : "⠿"}</span>` : ""}
          </button>
        `;
      }).join("")}
      <button class="drawer-item ${drawerCharsOpen ? "active" : ""}" id="drawer-chars-tog" type="button">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
        <span>Персонажи</span>
        <span class="drawer-item-meta">${state.store.slots.length} ${drawerCharsOpen ? "▴" : "▾"}</span>
      </button>
      ${drawerCharsOpen ? `
        <div class="drawer-chars">
          ${state.store.slots.map((sl, i) => {
            const active = i === state.store.active_slot;
            const title = (sl.name && sl.name.trim()) ? sl.name.trim() : sl.char_class;
            return `
              <button class="drawer-char-row ${active ? "active" : ""}" data-dchar="${i}" type="button">
                <span class="slot-tag" style="width:18px;height:18px;font-size:10px">${i + 1}</span>
                <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(title)} · Ур.${sl.level}</span>
                <span style="font-size:10px;color:var(--text-muted)">${sl.hp_current}/${sl.hp_max}</span>
              </button>
            `;
          }).join("")}
          <button class="btn btn-sm btn-green" id="drawer-char-add" type="button" style="width:100%;margin-top:2px">+ Новый персонаж</button>
        </div>` : ""}
      <div style="margin-top:auto;padding-top:10px;font-size:10px;color:var(--text-muted);text-align:center;line-height:1.35">
        Потяни раздел вправо — добавить в нижнее меню
      </div>
    `;

    drawerBody.querySelectorAll("[data-dnav]").forEach((b) => {
      const dest = b.dataset.dnav;
      const meta = items.find((x) => x.id === dest);
      if (meta && DEFAULT_TAB_ORDER.includes(dest)) {
        attachDrawerTabDrag(b, dest, meta.label, meta.ico);
      }
      b.onclick = () => {
        closeDrawer();
        if (dest === "handbook") renderHandbook();
        else if (dest === "gear") renderGear();
        switchTab(dest);
      };
    });
    const chTog = document.getElementById("drawer-chars-tog");
    if (chTog) {
      chTog.onclick = () => {
        drawerCharsOpen = !drawerCharsOpen;
        haptic(8);
        renderDrawer();
      };
    }
    drawerBody.querySelectorAll("[data-dchar]").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.dchar);
        state.store.active_slot = i;
        persist();
        renderAll();
        closeDrawer();
        switchTab("battle");
        showToast(`Персонаж #${i + 1}`);
      };
    });
    const addCh = document.getElementById("drawer-char-add");
    if (addCh) {
      addCh.onclick = () => {
        closeDrawer();
        addNewCharacter();
      };
    }
  }

  function openDrawer() {
    if (!drawerBackdrop) return;
    closeAllDropdowns();
    renderDrawer();
    drawerBackdrop.classList.add("open");
    drawerBackdrop.setAttribute("aria-hidden", "false");
    if (topMenuBtn) topMenuBtn.setAttribute("aria-expanded", "true");
    haptic(8);
  }

  function closeDrawer() {
    clearAllDragOverlays();
    if (!drawerBackdrop) return;
    drawerBackdrop.classList.remove("open");
    drawerBackdrop.setAttribute("aria-hidden", "true");
    if (topMenuBtn) topMenuBtn.setAttribute("aria-expanded", "false");
  }

  if (topMenuBtn) topMenuBtn.onclick = (e) => { e.stopPropagation(); openDrawer(); };
  if (drawerClose) drawerClose.onclick = () => { haptic(8); closeDrawer(); };
  if (drawerBattleBtn) {
    attachDrawerTabDrag(drawerBattleBtn, "battle", "Бой", `<path d="M14 17L4 7V4h3l10 10M10 17L20 7V4h-3L7 14"/>`);
    drawerBattleBtn.onclick = () => { closeDrawer(); switchTab("battle"); };
  }
  if (drawerBackdrop) {
    drawerBackdrop.onclick = (e) => {
      if (e.target === drawerBackdrop) closeDrawer();
    };
  }

  let tabEnterTm = null;
  function switchTab(id) {
    const changed = state.tab !== id;
    if (state.tab !== "settings" && id === "settings") {
      state.prevTab = state.tab;
    }
    state.tab = id;
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === id));
    if (topStyleBtn) topStyleBtn.classList.toggle("active", id === "settings");
    let targetView = null;
    document.querySelectorAll(".view").forEach((v) => {
      const on = v.id === `view-${id}`;
      v.classList.toggle("active", on);
      v.classList.remove("tab-enter");
      if (on) targetView = v;
    });
    document.getElementById("main-scroll").scrollTop = 0;
    haptic(8);
    if (id === "dice") renderDice();
    if (changed && targetView) {
      clearTimeout(tabEnterTm);
      void targetView.offsetWidth;
      targetView.classList.add("tab-enter");
      tabEnterTm = setTimeout(() => {
        if (targetView) targetView.classList.remove("tab-enter");
      }, 480);
    }
  }

  let suppressTabClick = false;
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const tabId = btn.dataset.tab;
    let holdTimer = null;
    let isDown = false;
    let dragging = false;
    let removeArmed = false;
    let startX = 0, startY = 0;
    let lastX = 0, lastY = 0;
    let curIdx = 0;
    let barRect = null;
    let slotW = 60;
    let activePid = null;

    const beginTabDrag = () => {
      if (dragging || !isDown) return;
      const visOrder = getVisibleTabsOrdered();
      if (!visOrder.includes(tabId)) return;
      dragging = true;
      removeArmed = false;
      suppressTabClick = true;
      curIdx = visOrder.indexOf(tabId);
      barRect = tabBarEl.getBoundingClientRect();
      slotW = Math.max(20, barRect.width / Math.max(1, visOrder.length));
      tabBarEl.classList.add("reordering");
      btn.classList.add("dragging-tab");
      btn.style.transform = "scale(1.08)";
      if (tabRemoveHint) {
        tabRemoveHint.textContent = "↑ Потяни вверх, чтобы убрать с панели";
        tabRemoveHint.classList.add("show");
        tabRemoveHint.classList.remove("armed");
      }
      if (activePid !== null) {
        try { btn.setPointerCapture(activePid); } catch (_) {}
      }
      haptic(20);
    };

    const finishDrag = (commit) => {
      clearTimeout(holdTimer);
      holdTimer = null;
      isDown = false;
      if (activePid !== null) {
        try { btn.releasePointerCapture(activePid); } catch (_) {}
        activePid = null;
      }
      if (!dragging) return;
      const shouldRemove = commit && removeArmed;
      dragging = false;
      removeArmed = false;
      btn.classList.remove("dragging-tab", "removing-tab");
      btn.style.transform = "";
      if (tabBarEl) tabBarEl.classList.remove("reordering");
      if (tabRemoveHint) tabRemoveHint.classList.remove("show", "armed");
      if (shouldRemove) {
        const bx = lastX || (barRect ? barRect.left + (curIdx + 0.5) * slotW : window.innerWidth * 0.5);
        const by = lastY || (barRect ? barRect.top - 24 : window.innerHeight - 90);
        removeTabFromBottomBar(tabId, bx, by);
      } else if (commit) {
        persist();
        haptic(10);
      }
      suppressTabClick = true;
      setTimeout(() => { suppressTabClick = false; }, 120);
    };

    btn.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      isDown = true;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      activePid = e.pointerId;
      clearTimeout(holdTimer);
      holdTimer = setTimeout(beginTabDrag, 300);
    });

    btn.addEventListener("pointermove", (e) => {
      if (!isDown || e.pointerId !== activePid) return;
      if (e.pointerType === "mouse" && e.buttons === 0) {
        finishDrag(false);
        return;
      }
      lastX = e.clientX;
      lastY = e.clientY;
      const moveDx = e.clientX - startX;
      const moveDy = e.clientY - startY;
      if (!dragging) {
        // Immediate drag-up gesture to pull a tab off the bottom bar!
        if (moveDy < -18 && Math.abs(moveDy) > Math.abs(moveDx) * 1.1) {
          clearTimeout(holdTimer);
          holdTimer = null;
          beginTabDrag();
        } else if (holdTimer && Math.hypot(moveDx, moveDy) > 12) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
        if (!dragging) return;
      }
      if (!barRect) return;
      const pullUp = e.clientY - barRect.top;
      const nextRemove = pullUp < -34;
      if (nextRemove !== removeArmed) {
        removeArmed = nextRemove;
        btn.classList.toggle("removing-tab", removeArmed);
        if (tabRemoveHint) {
          tabRemoveHint.classList.toggle("armed", removeArmed);
          tabRemoveHint.textContent = removeArmed
            ? `✕ Отпусти — убрать «${TAB_LABELS[tabId] || tabId}»`
            : "↑ Потяни вверх, чтобы убрать с панели";
        }
        if (removeArmed) haptic(12);
      }

      if (!removeArmed) {
        const visOrder = getVisibleTabsOrdered();
        if (visOrder.length >= 2) {
          const targetIdx = Math.max(0, Math.min(visOrder.length - 1, Math.floor((e.clientX - barRect.left) / slotW)));
          if (targetIdx !== curIdx) {
            const order = [...getTabOrder()];
            const fromId = visOrder[curIdx];
            const toId = visOrder[targetIdx];
            const fi = order.indexOf(fromId);
            const ti = order.indexOf(toId);
            if (fi >= 0 && ti >= 0) {
              const [moved] = order.splice(fi, 1);
              order.splice(ti, 0, moved);
              state.store.settings.tab_order = order;
              curIdx = targetIdx;
              applyTabOrder();
              haptic(10);
            }
          }
        }
      }
      const slotCenter = barRect.left + (curIdx + 0.5) * slotW;
      const dx = Math.max(-slotW * 0.9, Math.min(slotW * 0.9, e.clientX - slotCenter));
      const dy = Math.max(-88, Math.min(4, e.clientY - startY - 4));
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${removeArmed ? "0.94" : "1.08"})`;
    });

    btn.addEventListener("pointerup", () => finishDrag(true));
    btn.addEventListener("pointercancel", () => finishDrag(false));
    btn.addEventListener("contextmenu", (e) => e.preventDefault());
    btn.onclick = () => {
      if (suppressTabClick) { suppressTabClick = false; return; }
      closeAllDropdowns();
      switchTab(tabId);
    };
  });
  if (topStyleBtn) {
    topStyleBtn.onclick = () => {
      closeAllDropdowns();
      switchTab(state.tab === "settings" ? (state.prevTab || "battle") : "settings");
    };
  }
  topProfileBtn.onclick = (e) => {
    e.stopPropagation();
    const willOpen = !profileDropdown.classList.contains("open");
    closeAllDropdowns();
    if (willOpen) {
      renderProfileDropdown();
      profileDropdown.classList.add("open");
      topProfileBtn.classList.add("open");
      topProfileBtn.setAttribute("aria-expanded", "true");
    }
    haptic(8);
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#profile-dropdown, #top-profile-btn, .cls-dd-wrap")) {
      closeAllDropdowns();
    }
  });
  document.getElementById("top-insp-btn").onclick = () => {
    const c = ch(); c.inspiration = !c.inspiration; haptic(14); persist(); renderTopBar();
    showToast(c.inspiration ? "Вдохновение: ВКЛ" : "Вдохновение: ВЫКЛ");
  };

  const mainScroll = document.getElementById("main-scroll");
  let swipe = null;
  mainScroll.addEventListener("pointerdown", (e) => {
    if (e.target.closest("input, select, .filter-scroll")) return;
    swipe = { x: e.clientX, y: e.clientY, t: performance.now() };
  }, { passive: true });

  // Horizontal mouse-wheel & drag-to-scroll for all .filter-scroll chip strips (PC + touch friendly)
  mainScroll.addEventListener("wheel", (e) => {
    const strip = e.target.closest(".filter-scroll");
    if (!strip || strip.scrollWidth <= strip.clientWidth) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      strip.scrollLeft += e.deltaY;
    }
  }, { passive: false });

  let stripDrag = null;
  mainScroll.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") return;
    const strip = e.target.closest(".filter-scroll");
    if (!strip || strip.scrollWidth <= strip.clientWidth) return;
    stripDrag = { strip, startX: e.clientX, startLeft: strip.scrollLeft, moved: false };
    strip.classList.add("dragging");
  });
  window.addEventListener("pointermove", (e) => {
    if (!stripDrag) return;
    const dx = e.clientX - stripDrag.startX;
    if (Math.abs(dx) > 5) stripDrag.moved = true;
    stripDrag.strip.scrollLeft = stripDrag.startLeft - dx;
  });
  window.addEventListener("pointerup", () => {
    if (!stripDrag) return;
    const { strip, moved } = stripDrag;
    strip.classList.remove("dragging");
    stripDrag = null;
    if (moved) {
      const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      strip.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => strip.removeEventListener("click", swallow, { capture: true }), 50);
    }
  });
  mainScroll.addEventListener("pointerup", (e) => {
    if (!swipe || modalBackdrop.classList.contains("open")) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, dt = performance.now() - swipe.t;
    swipe = null;
    if (dt < 450 && Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      const order = getVisibleTabsOrdered();
      if (order.length < 2) return;
      const i = order.indexOf(state.tab);
      if (i < 0) return;
      const n = dx < 0 ? Math.min(order.length - 1, i + 1) : Math.max(0, i - 1);
      if (n !== i) switchTab(order[n]);
    }
  }, { passive: true });

  function triggerShakeRoll() {
    if (state.store.settings.shake_to_roll === false) return;
    const isRollModalOpen = modalBackdrop.classList.contains("open") && modalSheet.dataset.kind === "roll";
    if (modalBackdrop.classList.contains("open") && !isRollModalOpen) return;
    const now = performance.now();
    if (now - state.lastShakeTs < 650) return;
    state.lastShakeTs = now;
    closeAllDropdowns();

    // Track rapid shake streak -> 5 shakes triggers the 3D "кубеки" dice wave Easter egg!
    state.shakeStreak = state.shakeStreak.filter((ts) => now - ts < 6500);
    state.shakeStreak.push(now);
    if (state.shakeStreak.length >= 5) {
      state.shakeStreak = [];
      launchKubekiDiceWave();
    }

    // If a roll modal is already open, shake infinitely rerolls the exact same dice pool / check!
    if (isRollModalOpen && typeof lastShakeReroll === "function") {
      lastShakeReroll();
      return;
    }

    if (state.tab === "dice") {
      rollDice(true);
    } else {
      doD20Check("Встряхивание · d20", 0, true);
    }
  }

  // Real smartphone accelerometer shake detection (Android + iOS 60Hz CoreMotion)
  let motionListenerBound = false;
  let shakePrev = null;
  let shakePrevTs = 0;

  function onDeviceMotion(e) {
    if (state.store.settings.shake_to_roll === false) return;
    // 1) Gravity-free linear acceleration (ideal for iPhone 60Hz CoreMotion)
    const lin = e.acceleration;
    if (lin && typeof lin.x === "number" && (lin.x !== 0 || lin.y !== 0 || lin.z !== 0)) {
      const linMag = Math.hypot(lin.x || 0, lin.y || 0, lin.z || 0);
      if (linMag > 13.5) {
        triggerShakeRoll();
        return;
      }
    }
    // 2) Fallback: g-force spike + 70ms windowed delta (works on both 15Hz Android & 60Hz iOS)
    const g = e.accelerationIncludingGravity;
    if (!g || g.x === null || g.x === undefined) return;
    const gx = g.x || 0, gy = g.y || 0, gz = g.z || 0;
    const gMag = Math.hypot(gx, gy, gz);
    if (Math.abs(gMag - 9.81) > 12.5) {
      triggerShakeRoll();
      return;
    }
    const now = performance.now();
    if (shakePrev && now - shakePrevTs >= 70) {
      const delta = Math.hypot(gx - shakePrev.x, gy - shakePrev.y, gz - shakePrev.z);
      shakePrev = { x: gx, y: gy, z: gz };
      shakePrevTs = now;
      if (delta > 14.5) triggerShakeRoll();
    } else if (!shakePrev) {
      shakePrev = { x: gx, y: gy, z: gz };
      shakePrevTs = now;
    }
  }

  function attachDeviceMotionListener() {
    if (motionListenerBound) {
      window.removeEventListener("devicemotion", onDeviceMotion);
    }
    window.addEventListener("devicemotion", onDeviceMotion, { passive: true });
    motionListenerBound = true;
  }

  async function requestIosMotionPermission() {
    if (!NEEDS_IOS_MOTION_PERM) {
      iosMotionGranted = true;
      attachDeviceMotionListener();
      return true;
    }
    try {
      const perm = await DeviceMotionEvent.requestPermission();
      if (perm !== "granted") {
        showToast("Доступ запрещён — переоткрой приложение и нажми «Разрешить»");
        return false;
      }
      iosMotionGranted = true;
      state.store.settings.shake_to_roll = true;
      attachDeviceMotionListener();
      haptic(12); persist(); renderBattle(); renderDice();
      showToast("Датчик iPhone активен — потряси!");
      return true;
    } catch (_) {
      showToast("Не удалось запросить датчик iPhone");
      return false;
    }
  }

  attachDeviceMotionListener();

  window.addEventListener("message", (e) => {
    const m = e.data;
    if (!m || typeof m !== "object") return;
    if (m.type === "setTheme" && m.theme) { state.store.settings.theme = m.theme; persist(); syncTheme(); renderAll(); }
    else if (m.type === "setTab" && (DEFAULT_TAB_ORDER.includes(m.tab) || m.tab === "settings")) switchTab(m.tab);
    else if (m.type === "shakeTest") {
      triggerShakeRoll();
    }
  });

  function renderAll() {
    renderTopBar(); renderBattle(); renderDice(); renderGear(); renderHandbook(); renderInventory(); renderCharacter(); renderSettings();
  }

  function esc(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  window.__onNativeShake = triggerShakeRoll;
  window.__onBackPressed = () => {
    if (drawerBackdrop && drawerBackdrop.classList.contains("open")) {
      closeDrawer();
      return true;
    }
    const clsMenu = document.getElementById("c-cls-menu");
    if ((profileDropdown && profileDropdown.classList.contains("open")) || (clsMenu && clsMenu.classList.contains("open"))) {
      closeAllDropdowns();
      return true;
    }
    if (modalBackdrop.classList.contains("open")) { closeModal(); return true; }
    if (state.tab === "settings") { switchTab(state.prevTab || "battle"); return true; }
    if (state.tab !== "battle") { switchTab("battle"); return true; }
    return false;
  };

  if ("serviceWorker" in navigator && (location.protocol === "http:" || location.protocol === "https:") && !window.AndroidBridge) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }

  applyTabOrder();
  syncTheme();
  renderAll();
  requestAnimationFrame(tick);
})();
