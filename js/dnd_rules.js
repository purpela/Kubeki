// Complete D&D 5e PHB/DMG SRD rules & 4-slot ProfileStore (compatible with dndECL JSON format)
window.DndRules = (() => {
  const FULL_CASTER_SLOTS = [
    [2], [3], [4, 2], [4, 3], [4, 3, 2],
    [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
    [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
  ];

  const HALF_CASTER_SLOTS = [
    [], [2], [3], [3], [4, 2],
    [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
    [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2],
    [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
  ];

  // Official TCoE / Eberron 5e Artificer spell slots (half-caster rounded UP — starts at lvl 1!)
  const ARTIFICER_SLOTS = [
    [2], [2], [3], [3], [4, 2],
    [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
    [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2],
    [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
  ];

  // Official PHB 5e 1/3-caster slots (Eldritch Knight / Arcane Trickster — starts at lvl 3)
  const THIRD_CASTER_SLOTS = [
    [], [], [2], [3], [3],
    [3], [4, 2], [4, 2], [4, 2], [4, 3],
    [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 2],
    [4, 3, 3], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1],
  ];

  const WARLOCK_PACT_SLOTS = [
    [1, 1], [2, 1], [2, 2], [2, 2], [2, 3],
    [2, 3], [2, 4], [2, 4], [2, 5], [2, 5],
    [3, 5], [3, 5], [3, 5], [3, 5], [3, 5],
    [3, 5], [4, 5], [4, 5], [4, 5], [4, 5],
  ];

  const STAT_ORDER = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];
  const STAT_LABELS = { STR: "СИЛ", DEX: "ЛОВ", CON: "ТЕЛ", INT: "ИНТ", WIS: "МДР", CHA: "ХАР" };
  const STAT_FULL = {
    STR: "Сила", DEX: "Ловкость", CON: "Телосложение",
    INT: "Интеллект", WIS: "Мудрость", CHA: "Харизма",
  };

  const DICE_TYPES = [4, 6, 8, 10, 12, 20, 100];

  const HEALING_POTIONS = [
    { id: "common", shortName: "Обычное", fullName: "Зелье лечения", count: 2, sides: 4, flat: 2, gp: 50, rarity: "Обычн." },
    { id: "greater", shortName: "Среднее", fullName: "Зелье больш. леч.", count: 4, sides: 4, flat: 4, gp: 200, rarity: "Необычн." },
    { id: "superior", shortName: "Большое", fullName: "Зелье отл. леч.", count: 8, sides: 4, flat: 8, gp: 2000, rarity: "Редкое" },
    { id: "supreme", shortName: "Высшее", fullName: "Зелье высш. леч.", count: 10, sides: 4, flat: 20, gp: 20000, rarity: "Оч. редк." },
  ];

  const COIN_TYPES = [
    { id: "pp", shortName: "ПМ", fullName: "Платина", rate: "1 = 10 ЗМ", mult: 10 },
    { id: "gp", shortName: "ЗМ", fullName: "Золото", rate: "База", mult: 1 },
    { id: "sp", shortName: "СМ", fullName: "Серебро", rate: "10 = 1 ЗМ", mult: 0.1 },
    { id: "cp", shortName: "ММ", fullName: "Медь", rate: "100 = 1 ЗМ", mult: 0.01 },
  ];

  const FOOD_ITEMS = [
    { id: "rations", shortName: "Пайки", fullName: "Походный паёк", note: "1 день", cost: "5 см" },
    { id: "meat", shortName: "Мясо", fullName: "Жареный окорок", note: "Сытный", cost: "3 см" },
    { id: "bread", shortName: "Хлеб", fullName: "Хлеб и сыр", note: "Перекус", cost: "1 см" },
    { id: "water", shortName: "Фляга", fullName: "Бурдюк с водой", note: "1 день", cost: "2 см" },
  ];

  const SKILLS_BY_STAT = {
    STR: ["Атлетика"],
    DEX: ["Акробатика", "Ловкость рук", "Скрытность"],
    CON: [],
    INT: ["Магия", "История", "Анализ", "Природа", "Религия"],
    WIS: ["Уход за жив.", "Проницат.", "Медицина", "Внимательн.", "Выживание"],
    CHA: ["Обман", "Запугивание", "Выступление", "Убеждение"],
  };

  const ALL_SKILLS = [];
  for (const st of STAT_ORDER) {
    for (const name of SKILLS_BY_STAT[st]) {
      ALL_SKILLS.push({ name, stat: st });
    }
  }

  const CLASS_RULES = {
    "Варвар": { hit_die: 12, caster: "none", spell_stat: null, saves: ["STR", "CON"], default_skills: ["Атлетика", "Выживание"] },
    "Бард": { hit_die: 8, caster: "full", spell_stat: "CHA", saves: ["DEX", "CHA"], default_skills: ["Выступление", "Убеждение", "Обман"] },
    "Жрец": { hit_die: 8, caster: "full", spell_stat: "WIS", saves: ["WIS", "CHA"], default_skills: ["Религия", "Медицина"] },
    "Друид": { hit_die: 8, caster: "full", spell_stat: "WIS", saves: ["INT", "WIS"], default_skills: ["Природа", "Выживание"] },
    "Воин": { hit_die: 10, caster: "none", spell_stat: null, saves: ["STR", "CON"], default_skills: ["Атлетика", "Внимательн."] },
    "Монах": { hit_die: 8, caster: "none", spell_stat: null, saves: ["STR", "DEX"], default_skills: ["Акробатика", "Скрытность"] },
    "Паладин": { hit_die: 10, caster: "half", spell_stat: "CHA", saves: ["WIS", "CHA"], default_skills: ["Атлетика", "Убеждение"] },
    "Следопыт": { hit_die: 10, caster: "half", spell_stat: "WIS", saves: ["STR", "DEX"], default_skills: ["Выживание", "Внимательн.", "Природа"] },
    "Плут": { hit_die: 8, caster: "none", spell_stat: null, saves: ["DEX", "INT"], default_skills: ["Скрытность", "Ловкость рук", "Акробатика", "Внимательн."] },
    "Чародей": { hit_die: 6, caster: "full", spell_stat: "CHA", saves: ["CON", "CHA"], default_skills: ["Магия", "Убеждение"] },
    "Колдун": { hit_die: 8, caster: "pact", spell_stat: "CHA", saves: ["WIS", "CHA"], default_skills: ["Магия", "Обман"] },
    "Волшебник": { hit_die: 6, caster: "full", spell_stat: "INT", saves: ["INT", "WIS"], default_skills: ["Магия", "История"] },
    "Изобретатель": { hit_die: 8, caster: "artificer", spell_stat: "INT", saves: ["CON", "INT"], default_skills: ["Магия", "Анализ"] },
  };

  const CLASS_NAMES = Object.keys(CLASS_RULES);

  const SLOT_PRESETS = [
    { char_class: "Воин", level: 1, stats: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 }, ac: 16 },
    { char_class: "Волшебник", level: 1, stats: { STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 }, ac: 12 },
    { char_class: "Плут", level: 1, stats: { STR: 8, DEX: 15, CON: 13, INT: 12, WIS: 14, CHA: 10 }, ac: 14 },
    { char_class: "Жрец", level: 1, stats: { STR: 14, DEX: 10, CON: 13, INT: 8, WIS: 15, CHA: 12 }, ac: 16 },
  ];

  function statMod(score) {
    return Math.floor((Number(score) - 10) / 2);
  }

  function formatMod(mod) {
    return mod >= 0 ? `+${mod}` : `${mod}`;
  }

  function profBonus(level) {
    return 2 + Math.floor((Math.max(1, Math.min(20, Number(level) || 1)) - 1) / 4);
  }

  function recommendedHpMax(className, level, conMod, customHitDie = null) {
    const rule = CLASS_RULES[className] || CLASS_RULES["Воин"];
    const hd = Number(customHitDie) || rule.hit_die;
    const lvl = Math.max(1, Math.min(20, Number(level) || 1));
    const lvl1 = Math.max(1, hd + conMod);
    const perLvl = Math.max(1, Math.floor(hd / 2) + 1 + conMod);
    return lvl1 + (lvl - 1) * perLvl;
  }

  function buildDefaultSkills(className) {
    const rule = CLASS_RULES[className] || CLASS_RULES["Воин"];
    const skills = {};
    for (const sk of ALL_SKILLS) {
      skills[sk.name] = { stat: sk.stat, prof: rule.default_skills.includes(sk.name) ? 1 : 0 };
    }
    return skills;
  }

  function buildSpellSlotsByCaster(casterType, level) {
    const lvl = Math.max(1, Math.min(20, Number(level) || 1));
    const idx = lvl - 1;
    const res = [];
    if (casterType === "full") {
      FULL_CASTER_SLOTS[idx].forEach((count, i) => {
        res.push({ name: `Ячейки ${i + 1} кр.`, current: count, max: count, reset: "long", spell: true });
      });
    } else if (casterType === "half") {
      HALF_CASTER_SLOTS[idx].forEach((count, i) => {
        res.push({ name: `Ячейки ${i + 1} кр.`, current: count, max: count, reset: "long", spell: true });
      });
    } else if (casterType === "artificer") {
      ARTIFICER_SLOTS[idx].forEach((count, i) => {
        res.push({ name: `Ячейки ${i + 1} кр.`, current: count, max: count, reset: "long", spell: true });
      });
    } else if (casterType === "third") {
      THIRD_CASTER_SLOTS[idx].forEach((count, i) => {
        res.push({ name: `Ячейки ${i + 1} кр.`, current: count, max: count, reset: "long", spell: true });
      });
    } else if (casterType === "pact") {
      const [count, circle] = WARLOCK_PACT_SLOTS[idx];
      res.push({ name: `Яч. дог. (${circle}кр)`, current: count, max: count, reset: "short", spell: true });
      if (lvl >= 11) res.push({ name: "Арканум 6 кр.", current: 1, max: 1, reset: "long", spell: true });
      if (lvl >= 13) res.push({ name: "Арканум 7 кр.", current: 1, max: 1, reset: "long", spell: true });
      if (lvl >= 15) res.push({ name: "Арканум 8 кр.", current: 1, max: 1, reset: "long", spell: true });
      if (lvl >= 17) res.push({ name: "Арканум 9 кр.", current: 1, max: 1, reset: "long", spell: true });
    }
    return res;
  }

  function buildClassResources(className, level, chaMod = 0, intMod = 0, customCaster = null, subclassId = null, statsObj = null) {
    const lvl = Math.max(1, Math.min(20, Number(level) || 1));
    const rule = CLASS_RULES[className];
    const subApi = typeof window !== "undefined" ? window.DndSubclasses5e : null;
    const sub = subclassId && subApi ? subApi.findSubclass(subclassId) : null;
    let caster = customCaster !== null ? customCaster : (rule ? rule.caster : "none");
    if (caster === "none" && sub && sub.caster && lvl >= (sub.minLvl || 3)) {
      caster = sub.caster;
    }
    const res = buildSpellSlotsByCaster(caster, lvl);

    if (className === "Варвар") {
      const rages = lvl < 3 ? 2 : lvl < 6 ? 3 : lvl < 12 ? 4 : lvl < 17 ? 5 : lvl < 20 ? 6 : 99;
      res.push({ name: "Ярость", current: rages, max: rages, reset: "long" });
    } else if (className === "Бард") {
      const insp = Math.max(1, chaMod);
      res.push({ name: "Вдохн. барда", current: insp, max: insp, reset: lvl >= 5 ? "short" : "long" });
    } else if (className === "Жрец" && lvl >= 2) {
      const cd = lvl < 6 ? 1 : lvl < 18 ? 2 : 3;
      res.push({ name: "Бож. канал", current: cd, max: cd, reset: "short" });
    } else if (className === "Друид" && lvl >= 2) {
      const ws = lvl < 20 ? 2 : 99;
      res.push({ name: "Дикий облик", current: ws, max: ws, reset: "short" });
    } else if (className === "Воин") {
      res.push({ name: "Второе дых.", current: 1, max: 1, reset: "short" });
      if (lvl >= 2) {
        const surge = lvl < 17 ? 1 : 2;
        res.push({ name: "Всплеск дей.", current: surge, max: surge, reset: "short" });
      }
      if (lvl >= 9) {
        const indom = lvl < 13 ? 1 : lvl < 17 ? 2 : 3;
        res.push({ name: "Неукротимый", current: indom, max: indom, reset: "long" });
      }
    } else if (className === "Монах" && lvl >= 2) {
      res.push({ name: "Очки ци", current: lvl, max: lvl, reset: "short" });
    } else if (className === "Паладин") {
      res.push({ name: "Налож. рук", current: lvl * 5, max: lvl * 5, reset: "long" });
      const sense = 1 + Math.max(0, chaMod);
      res.push({ name: "Бож. чувство", current: sense, max: sense, reset: "long" });
      if (lvl >= 3) res.push({ name: "Бож. канал", current: 1, max: 1, reset: "short" });
    } else if (className === "Чародей" && lvl >= 2) {
      res.push({ name: "Ед. чародея", current: lvl, max: lvl, reset: "long" });
    } else if (className === "Волшебник") {
      res.push({ name: "Маг. восст.", current: 1, max: 1, reset: "long" });
    } else if (className === "Изобретатель") {
      if (lvl >= 2) {
        const inf = lvl < 6 ? 2 : lvl < 10 ? 3 : lvl < 14 ? 4 : lvl < 18 ? 5 : 6;
        res.push({ name: "Инфузии", current: inf, max: inf, reset: "long" });
      }
      if (lvl >= 7) {
        const fg = Math.max(1, intMod);
        res.push({ name: "Вспышка гения", current: fg, max: fg, reset: "long" });
      }
      if (lvl >= 11) {
        const ssi = Math.max(2, intMod * 2);
        res.push({ name: "Накоп. закл.", current: ssi, max: ssi, reset: "long" });
      }
    }
    if (sub && subApi) {
      const st = statsObj || { STR: 10, DEX: 10, CON: 10, INT: 10 + intMod * 2, WIS: 10, CHA: 10 + chaMod * 2 };
      const subRes = subApi.buildSubclassResources(sub.id, lvl, st);
      if (subRes && subRes.length) res.push(...subRes);
    }
    return res;
  }

  function createCharacter(preset) {
    const cls = preset.char_class || "Воин";
    const rule = CLASS_RULES[cls] || { hit_die: 8, caster: "none", spell_stat: null, saves: ["CON", "WIS"], default_skills: [] };
    const lvl = preset.level || 1;
    const stats = Object.assign({ STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 }, preset.stats || {});
    const hpMax = recommendedHpMax(cls, lvl, statMod(stats.CON), rule.hit_die);
    return {
      name: preset.name || "",
      race: preset.race || "",
      race_id: preset.race_id || null,
      darkvision: Number(preset.darkvision) || 0,
      char_class: cls,
      subclass: preset.subclass || "",
      subclass_id: preset.subclass_id || null,
      is_homebrew: !CLASS_RULES[cls],
      caster_type: rule.caster,
      spell_stat: rule.spell_stat,
      level: lvl,
      ac: preset.ac || 14,
      speed: 30,
      hp_max: hpMax,
      hp_current: hpMax,
      hp_temp: 0,
      hit_die: rule.hit_die,
      hit_dice_max: lvl,
      hit_dice_current: lvl,
      inspiration: false,
      death_saves: { success: 0, fail: 0 },
      stats,
      save_proficiencies: [...rule.saves],
      skills: buildDefaultSkills(cls),
      resources: buildClassResources(cls, lvl, statMod(stats.CHA), statMod(stats.INT), rule.caster),
      potions: { common: 2, greater: 0, superior: 0, supreme: 0 },
      wallet: { pp: 0, gp: 15, sp: 0, cp: 0 },
      food: { rations: 5, meat: 1, bread: 2, water: 1 },
      bag: [],
      prepared_spells: [],
      my_weapons: [],
      active_weapon_id: null,
      feats: [],
    };
  }

  function normalizeCharacter(raw) {
    const base = createCharacter(SLOT_PRESETS[0]);
    const c = Object.assign(base, raw || {});
    c.name = typeof c.name === "string" ? c.name : "";
    c.race = typeof c.race === "string" ? c.race : "";
    c.race_id = typeof c.race_id === "string" && c.race_id ? c.race_id : null;
    c.subclass = typeof c.subclass === "string" ? c.subclass : "";
    c.subclass_id = typeof c.subclass_id === "string" && c.subclass_id ? c.subclass_id : null;
    c.darkvision = Math.max(0, Math.min(300, Number(c.darkvision) || 0));
    const rawSpd = raw && raw.speed !== undefined && raw.speed !== null && raw.speed !== "" ? Number(raw.speed) : Number(c.speed);
    c.speed = Number.isFinite(rawSpd) ? Math.max(0, Math.min(300, Math.round(rawSpd))) : 30;
    c.stats = Object.assign(base.stats, (raw && raw.stats) || {});
    c.death_saves = Object.assign({ success: 0, fail: 0 }, (raw && raw.death_saves) || {});
    c.potions = Object.assign({ common: 0, greater: 0, superior: 0, supreme: 0 }, (raw && raw.potions) || {});
    c.wallet = Object.assign({ pp: 0, gp: 0, sp: 0, cp: 0 }, (raw && raw.wallet) || {});
    c.food = Object.assign({ rations: 5, meat: 1, bread: 2, water: 1 }, (raw && raw.food) || {});
    c.bag = Array.isArray(raw && raw.bag)
      ? raw.bag.filter((it) => it && typeof it.name === "string" && it.name.trim()).map((it) => ({
          name: it.name.trim(),
          qty: Math.max(1, Number(it.qty) || 1),
          note: typeof it.note === "string" ? it.note.trim() : "",
        }))
      : [];
    c.prepared_spells = Array.isArray(raw && raw.prepared_spells)
      ? [...new Set(raw.prepared_spells.filter((id) => typeof id === "string"))]
      : [];
    c.my_weapons = Array.isArray(raw && raw.my_weapons)
      ? [...new Set(raw.my_weapons.filter((id) => typeof id === "string"))]
      : [];
    c.active_weapon_id = typeof (raw && raw.active_weapon_id) === "string" && raw.active_weapon_id
      ? raw.active_weapon_id
      : (c.my_weapons[0] || null);
    c.feats = Array.isArray(raw && raw.feats)
      ? raw.feats.filter((f) => f && typeof f.name === "string" && f.name.trim()).map((f) => ({
          name: f.name.trim(),
          desc: typeof f.desc === "string" ? f.desc.trim() : "",
          pinned: Boolean(f.pinned),
        }))
      : [];
    c.save_proficiencies = Array.isArray(c.save_proficiencies) ? c.save_proficiencies : [];
    c.inspiration = Boolean(c.inspiration);
    const rule = CLASS_RULES[c.char_class];
    if (rule && !c.is_homebrew) {
      c.hit_die = rule.hit_die;
      c.caster_type = rule.caster;
      c.spell_stat = rule.spell_stat;
    } else {
      c.is_homebrew = true;
      c.hit_die = [6, 8, 10, 12].includes(Number(c.hit_die)) ? Number(c.hit_die) : 8;
      c.caster_type = ["none", "full", "half", "third", "artificer", "pact"].includes(c.caster_type) ? c.caster_type : "none";
      c.spell_stat = ["INT", "WIS", "CHA"].includes(c.spell_stat) ? c.spell_stat : null;
    }
    const fullSkills = buildDefaultSkills(rule ? c.char_class : "Воин");
    if (raw && raw.skills) {
      for (const [k, v] of Object.entries(raw.skills)) {
        if (fullSkills[k]) {
          fullSkills[k].prof = typeof v === "number" ? v : Number(v && v.prof) || 0;
        }
      }
    }
    c.skills = fullSkills;
    if (!Array.isArray(c.resources)) {
      c.resources = buildClassResources(c.char_class, c.level, statMod(c.stats.CHA), statMod(c.stats.INT), c.caster_type, c.subclass_id, c.stats);
    }
    c.hit_dice_max = Math.max(1, Number(c.level) || 1);
    c.hit_dice_current = Math.max(0, Math.min(c.hit_dice_max, Number(c.hit_dice_current ?? c.hit_dice_max)));
    return c;
  }

  function rollDie(sides) {
    return Math.floor(Math.random() * sides) + 1;
  }

  function rollD20(bonus = 0, mode = "normal") {
    const r1 = rollDie(20);
    const r2 = mode === "normal" ? null : rollDie(20);
    const nat = mode === "adv" ? Math.max(r1, r2) : mode === "dis" ? Math.min(r1, r2) : r1;
    return {
      natural: nat,
      rolls: r2 === null ? [r1] : [r1, r2],
      bonus,
      total: nat + bonus,
      mode,
      crit: nat === 20,
      fumble: nat === 1,
    };
  }

  function rollPool(pool, flatBonus = 0) {
    const parts = [];
    let sum = 0;
    let count = 0;
    let maxSides = 20;
    for (const sides of DICE_TYPES) {
      const n = Number(pool[sides]) || 0;
      if (n <= 0) continue;
      maxSides = sides;
      const rolls = [];
      for (let i = 0; i < n; i++) {
        const v = rollDie(sides);
        rolls.push(v);
        sum += v;
        count++;
      }
      parts.push({ sides, count: n, rolls });
    }
    return { parts, sum, bonus: flatBonus, total: sum + flatBonus, count, maxSides };
  }

  function totalGold(wallet) {
    const w = wallet || {};
    return Math.floor((w.pp || 0) * 10 + (w.gp || 0) + (w.sp || 0) / 10 + (w.cp || 0) / 100);
  }

  function getSaveBonus(char, statKey) {
    const pb = profBonus(char.level);
    return statMod(char.stats[statKey]) + (char.save_proficiencies.includes(statKey) ? pb : 0);
  }

  function getSkillBonus(char, skillName) {
    const sk = char.skills[skillName];
    if (!sk) return 0;
    return statMod(char.stats[sk.stat]) + profBonus(char.level) * (sk.prof || 0);
  }

  function getSpellStat(char) {
    if (char.is_homebrew) return char.spell_stat || null;
    const rule = CLASS_RULES[char.char_class];
    if (rule && rule.spell_stat) return rule.spell_stat;
    const subApi = typeof window !== "undefined" ? window.DndSubclasses5e : null;
    const sub = char.subclass_id && subApi ? subApi.findSubclass(char.subclass_id) : null;
    if (sub && sub.spell_stat && (Number(char.level) || 1) >= (sub.minLvl || 3)) return sub.spell_stat;
    return char.spell_stat || null;
  }

  function getSpellSaveDC(char) {
    const st = getSpellStat(char);
    if (!st) return null;
    return 8 + profBonus(char.level) + statMod(char.stats[st]);
  }

  function getSpellAttack(char) {
    const st = getSpellStat(char);
    if (!st) return null;
    return profBonus(char.level) + statMod(char.stats[st]);
  }

  function getPassivePerception(char) {
    return 10 + getSkillBonus(char, "Внимательн.");
  }

  function normalizeCustomSpell(sp) {
    if (!sp || typeof sp !== "object" || typeof sp.name !== "string" || !sp.name.trim()) return null;
    const lvl = Math.max(0, Math.min(9, Number(sp.level) || 0));
    return {
      id: typeof sp.id === "string" && sp.id.trim() ? sp.id.trim() : `hb_sp_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: sp.name.trim(),
      level: lvl,
      school: typeof sp.school === "string" && sp.school.trim() ? sp.school.trim() : "Воплощение",
      castTime: typeof sp.castTime === "string" && sp.castTime.trim() ? sp.castTime.trim() : "1 действие",
      range: typeof sp.range === "string" && sp.range.trim() ? sp.range.trim() : "60 фт",
      comp: typeof sp.comp === "string" && sp.comp.trim() ? sp.comp.trim() : "В, С",
      duration: typeof sp.duration === "string" && sp.duration.trim() ? sp.duration.trim() : "Мгновенная",
      conc: Boolean(sp.conc),
      classes: Array.isArray(sp.classes) && sp.classes.length ? sp.classes.filter((x) => typeof x === "string" && x.trim()) : ["Свой"],
      roll: typeof sp.roll === "string" && sp.roll.trim() ? sp.roll.trim() : null,
      desc: typeof sp.desc === "string" ? sp.desc.trim() : "",
      source: "HB",
      custom: true,
    };
  }

  function normalizeCustomWeapon(w) {
    if (!w || typeof w !== "object" || typeof w.name !== "string" || !w.name.trim()) return null;
    const validStats = ["STR", "DEX", "FIN", "INT", "WIS", "CHA", "NONE"];
    return {
      id: typeof w.id === "string" && w.id.trim() ? w.id.trim() : `hb_wp_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: w.name.trim(),
      cat: typeof w.cat === "string" && w.cat.trim() ? w.cat.trim() : "Особое",
      src: "HB",
      dmg: typeof w.dmg === "string" && w.dmg.trim() ? w.dmg.trim() : "1d8",
      dice: w.dice && typeof w.dice === "object" ? w.dice : null,
      bonus: Math.max(-5, Math.min(10, Number(w.bonus) || 0)),
      dtype: typeof w.dtype === "string" && w.dtype.trim() ? w.dtype.trim() : "рубящий",
      props: typeof w.props === "string" && w.props.trim() ? w.props.trim() : "—",
      weight: typeof w.weight === "string" && w.weight.trim() ? w.weight.trim() : "—",
      cost: typeof w.cost === "string" && w.cost.trim() ? w.cost.trim() : "—",
      stat: validStats.includes(w.stat) ? w.stat : "STR",
      custom: true,
    };
  }

  const DEFAULT_TAB_ORDER = ["battle", "dice", "gear", "inventory", "character", "handbook"];

  function normalizeTabOrder(raw) {
    const out = [];
    if (Array.isArray(raw)) {
      for (const id of raw) {
        if (DEFAULT_TAB_ORDER.includes(id) && !out.includes(id)) out.push(id);
      }
    }
    for (const id of DEFAULT_TAB_ORDER) {
      if (!out.includes(id)) out.push(id);
    }
    return out;
  }

  function normalizeTabVisible(raw) {
    if (!Array.isArray(raw)) return [...DEFAULT_TAB_ORDER];
    const out = [];
    for (const id of raw) {
      if (DEFAULT_TAB_ORDER.includes(id) && !out.includes(id)) out.push(id);
    }
    return out;
  }

  function createDefaultStore() {
    return {
      version: 2,
      active_slot: 0,
      settings: {
        theme: "arcane",
        arcane_color: "violet",
        madness_mode: "light",
        dice_skins: true,
        tab_decor: true,
        tab_order: [...DEFAULT_TAB_ORDER],
        tab_visible: [...DEFAULT_TAB_ORDER],
        dot_intensity: 80,
        dot_contrast: 80,
        haptics: true,
        shake_to_roll: true,
      },
      slots: SLOT_PRESETS.map((p) => createCharacter(p)),
      custom_spells: [],
      custom_weapons: [],
    };
  }

  const STORAGE_KEY = "dndecl_mobile_store_v2";

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultStore();
      const parsed = JSON.parse(raw);
      return normalizeStore(parsed);
    } catch (_) {
      return createDefaultStore();
    }
  }

  function normalizeStore(raw) {
    const def = createDefaultStore();
    if (!raw || typeof raw !== "object") return def;
    const settings = Object.assign(def.settings, raw.settings || {});
    settings.tab_order = normalizeTabOrder(settings.tab_order);
    settings.tab_visible = normalizeTabVisible(raw.settings && raw.settings.tab_visible);
    let slots = def.slots;
    if (Array.isArray(raw.slots) && raw.slots.length > 0) {
      const cleaned = raw.slots.filter((x) => x && typeof x === "object").map(normalizeCharacter);
      if (cleaned.length > 0) slots = cleaned;
    } else if (raw.char_class) {
      slots[0] = normalizeCharacter(raw);
    }
    const custom_spells = Array.isArray(raw.custom_spells)
      ? raw.custom_spells.map(normalizeCustomSpell).filter(Boolean)
      : [];
    const custom_weapons = Array.isArray(raw.custom_weapons)
      ? raw.custom_weapons.map(normalizeCustomWeapon).filter(Boolean)
      : [];
    return {
      version: 2,
      active_slot: Math.max(0, Math.min(slots.length - 1, Number(raw.active_slot) || 0)),
      settings,
      slots,
      custom_spells,
      custom_weapons,
    };
  }

  function saveStore(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {
      // Ignore private browsing quota errors
    }
  }

  return {
    STAT_ORDER, STAT_LABELS, STAT_FULL, DICE_TYPES, DEFAULT_TAB_ORDER, normalizeTabOrder, normalizeTabVisible,
    HEALING_POTIONS, COIN_TYPES, FOOD_ITEMS,
    SKILLS_BY_STAT, ALL_SKILLS, CLASS_RULES, CLASS_NAMES, SLOT_PRESETS,
    statMod, formatMod, profBonus, recommendedHpMax,
    buildDefaultSkills, buildSpellSlotsByCaster, buildClassResources, createCharacter, normalizeCharacter,
    rollDie, rollD20, rollPool, totalGold,
    getSaveBonus, getSkillBonus, getSpellSaveDC, getSpellAttack, getPassivePerception,
    createDefaultStore, loadStore, normalizeStore, saveStore,
  };
})();
