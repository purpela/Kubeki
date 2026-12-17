// Official D&D 5e Compendium (All WotC Books: PHB, DMG, SCAG, ERLW, ToA, DSotDQ, WDH, PotA, XGE, TCE... — Zero HB)
window.DndCompendium = (() => {
  // Official D&D 5e Armors & Shields (PHB p.145 + SCAG + DMG special materials & shields)
  const ARMORS = [
    // Light (PHB)
    { id: "padded", name: "Стёганый доспех", cat: "Лёгкая", src: "PHB", baseAc: 11, dexCap: null, strReq: 0, stealthDis: true, weight: "8 фнт", cost: "5 зм", desc: "Простёганные слои ткани и набивки. Помеха на Скрытность." },
    { id: "leather", name: "Кожаный доспех", cat: "Лёгкая", src: "PHB", baseAc: 11, dexCap: null, strReq: 0, stealthDis: false, weight: "10 фнт", cost: "10 зм", desc: "Нагрудник и наплечники из вываренной в масле кожи." },
    { id: "studded", name: "Проклёпанная кожа", cat: "Лёгкая", src: "PHB", baseAc: 12, dexCap: null, strReq: 0, stealthDis: false, weight: "13 фнт", cost: "45 зм", desc: "Прочная гибкая кожа, усиленная металлическими заклёпками." },
    { id: "studded_p1", name: "Проклёпанная кожа +1", cat: "Особая", src: "DMG", baseAc: 13, dexCap: null, strReq: 0, stealthDis: false, weight: "13 фнт", cost: "Редкое", desc: "Магический лёгкий доспех (+1 к КД, без требования настройки)." },
    // Medium (PHB + SCAG + DMG)
    { id: "hide", name: "Шкурный доспех", cat: "Средняя", src: "PHB", baseAc: 12, dexCap: 2, strReq: 0, stealthDis: false, weight: "12 фнт", cost: "10 зм", desc: "Грубый доспех из толстых мехов и шкур зверей." },
    { id: "chain_shirt", name: "Кольчужная рубаха", cat: "Средняя", src: "PHB", baseAc: 13, dexCap: 2, strReq: 0, stealthDis: false, weight: "20 фнт", cost: "50 зм", desc: "Сплетённые металлические кольца, носится между слоями одежды." },
    { id: "scale_mail", name: "Чешуйчатый доспех", cat: "Средняя", src: "PHB", baseAc: 14, dexCap: 2, strReq: 0, stealthDis: true, weight: "45 фнт", cost: "50 зм", desc: "Кожаная куртка с наложенными металлическими пластинами. Помеха на Скрытность." },
    { id: "spiked_armor", name: "Шипастый доспех", cat: "Средняя", src: "SCAG", baseAc: 14, dexCap: 2, strReq: 0, stealthDis: true, weight: "45 фнт", cost: "75 зм", desc: "Доспех дварфов-берсерков с острыми шипами (1d4 колющего при захвате/ударе)." },
    { id: "breastplate", name: "Кираса", cat: "Средняя", src: "PHB", baseAc: 14, dexCap: 2, strReq: 0, stealthDis: false, weight: "20 фнт", cost: "400 зм", desc: "Подогнанный металлический нагрудник на гибкой коже. Не мешает Скрытности." },
    { id: "half_plate", name: "Полулаты", cat: "Средняя", src: "PHB", baseAc: 15, dexCap: 2, strReq: 0, stealthDis: true, weight: "40 фнт", cost: "750 зм", desc: "Профилированные металлические пластины, закрывающие большую часть тела." },
    { id: "elven_chain", name: "Эльфийская кольчуга", cat: "Особая", src: "DMG", baseAc: 14, dexCap: 2, strReq: 0, stealthDis: false, weight: "20 фнт", cost: "Редкое", desc: "Кольчужная рубаха +1; считается, что вы владеете ей, даже без владения средней бронёй!" },
    { id: "mithral_half", name: "Мифриловые полулаты", cat: "Особая", src: "DMG", baseAc: 15, dexCap: 2, strReq: 0, stealthDis: false, weight: "20 фнт", cost: "Необычн.", desc: "Лёгкий эльфийский мифрил: нет помехи на Скрытность, носится под одеждой." },
    { id: "dragon_scale", name: "Доспех из чешуи дракона", cat: "Особая", src: "DMG", baseAc: 15, dexCap: 2, strReq: 0, stealthDis: true, weight: "45 фнт", cost: "Оч. редк.", desc: "Чешуйчатый +1: преим. на спасы от страха/дыхания дракона + сопротивление стихии дракона." },
    // Heavy (PHB + DMG)
    { id: "ring_mail", name: "Колечный доспех", cat: "Тяжёлая", src: "PHB", baseAc: 14, dexCap: 0, strReq: 0, stealthDis: true, weight: "40 фнт", cost: "30 зм", desc: "Кожа с нашитыми тяжёлыми кольцами. ЛОВ не добавляется." },
    { id: "chain_mail", name: "Кольчуга", cat: "Тяжёлая", src: "PHB", baseAc: 16, dexCap: 0, strReq: 13, stealthDis: true, weight: "55 фнт", cost: "75 зм", desc: "Сплошное переплетение колец с поддоспешником. Требует СИЛ 13." },
    { id: "splint", name: "Наборный доспех", cat: "Тяжёлая", src: "PHB", baseAc: 17, dexCap: 0, strReq: 15, stealthDis: true, weight: "60 фнт", cost: "200 зм", desc: "Узкие вертикальные полосы металла на кожаной основе. Требует СИЛ 15." },
    { id: "plate", name: "Латы", cat: "Тяжёлая", src: "PHB", baseAc: 18, dexCap: 0, strReq: 15, stealthDis: true, weight: "65 фнт", cost: "1500 зм", desc: "Сочленённые стальные пластины, покрывающие всё тело. Требует СИЛ 15." },
    { id: "mithral_plate", name: "Мифриловые латы", cat: "Особая", src: "DMG", baseAc: 18, dexCap: 0, strReq: 0, stealthDis: false, weight: "35 фнт", cost: "Необычн.", desc: "Латы из мифрила: НЕ требуют Силы 15 и НЕ дают помехи на Скрытность!" },
    { id: "adamantine_plate", name: "Адамантиновые латы", cat: "Особая", src: "DMG", baseAc: 18, dexCap: 0, strReq: 15, stealthDis: true, weight: "65 фнт", cost: "Необычн.", desc: "Любое критическое попадание по вам превращается в обычное попадание!" },
    { id: "plate_p1", name: "Латы +1", cat: "Особая", src: "DMG", baseAc: 19, dexCap: 0, strReq: 15, stealthDis: true, weight: "65 фнт", cost: "Редкое", desc: "Зачарованные стальные латы с дополнительным +1 к КД." },
    // Shields (PHB + DMG)
    { id: "shield", name: "Щит", cat: "Щит", src: "PHB", baseAc: 2, isShield: true, dexCap: null, strReq: 0, stealthDis: false, weight: "6 фнт", cost: "10 зм", desc: "Деревянный или металлический щит в одной руке. Даёт +2 к КД." },
    { id: "shield_p1", name: "Щит +1", cat: "Щит", src: "DMG", baseAc: 3, isShield: true, dexCap: null, strReq: 0, stealthDis: false, weight: "6 фнт", cost: "Необычн.", desc: "Магический щит: даёт суммарно +3 к КД (+2 база и +1 бонус)." },
    { id: "animated_shield", name: "Оживлённый щит", cat: "Щит", src: "DMG", baseAc: 2, isShield: true, dexCap: null, strReq: 0, stealthDis: false, weight: "6 фнт", cost: "Оч. редк.", desc: "Бонусным действием сам парит и защищает вас (+2 КД), оставляя обе руки свободными!" },
    { id: "sentinel_shield", name: "Щит часового", cat: "Щит", src: "DMG", baseAc: 2, isShield: true, dexCap: null, strReq: 0, stealthDis: false, weight: "6 фнт", cost: "Необычн.", desc: "Даёт +2 к КД + преимущество на броски Инициативы и проверки Внимательности!" },
  ];

  // Official D&D 5e Weapons (All 37 PHB + DMG Renaissance/Modern/Futuristic + ERLW + ToA + DSotDQ + WDH + PotA)
  const WEAPONS = [
    // Simple Melee (PHB + ToA)
    { id: "club", name: "Дубинка", cat: "Прост. рук.", src: "PHB", dmg: "1d4", dice: { 4: 1 }, dtype: "дробящий", props: "Лёгкое", weight: "2 фнт", cost: "1 см", stat: "STR" },
    { id: "dagger", name: "Кинжал", cat: "Прост. рук.", src: "PHB", dmg: "1d4", dice: { 4: 1 }, dtype: "колющий", props: "Фехтовальное, лёгкое, метательное (20/60)", weight: "1 фнт", cost: "2 зм", stat: "FIN" },
    { id: "greatclub", name: "Палица", cat: "Прост. рук.", src: "PHB", dmg: "1d8", dice: { 8: 1 }, dtype: "дробящий", props: "Двуручное", weight: "10 фнт", cost: "2 см", stat: "STR" },
    { id: "handaxe", name: "Ручной топор", cat: "Прост. рук.", src: "PHB", dmg: "1d6", dice: { 6: 1 }, dtype: "рубящий", props: "Лёгкое, метательное (20/60)", weight: "2 фнт", cost: "5 зм", stat: "STR" },
    { id: "javelin", name: "Метательное копьё", cat: "Прост. рук.", src: "PHB", dmg: "1d6", dice: { 6: 1 }, dtype: "колющий", props: "Метательное (30/120)", weight: "2 фнт", cost: "5 см", stat: "STR" },
    { id: "light_hammer", name: "Лёгкий молот", cat: "Прост. рук.", src: "PHB", dmg: "1d4", dice: { 4: 1 }, dtype: "дробящий", props: "Лёгкое, метательное (20/60)", weight: "2 фнт", cost: "2 зм", stat: "STR" },
    { id: "mace", name: "Булава", cat: "Прост. рук.", src: "PHB", dmg: "1d6", dice: { 6: 1 }, dtype: "дробящий", props: "—", weight: "4 фнт", cost: "5 зм", stat: "STR" },
    { id: "quarterstaff", name: "Боевой посох", cat: "Прост. рук.", src: "PHB", dmg: "1d6", dice: { 6: 1 }, dtype: "дробящий", props: "Универсальное (1d8)", weight: "4 фнт", cost: "2 см", stat: "STR" },
    { id: "sickle", name: "Серп", cat: "Прост. рук.", src: "PHB", dmg: "1d4", dice: { 4: 1 }, dtype: "рубящий", props: "Лёгкое", weight: "2 фнт", cost: "1 зм", stat: "STR" },
    { id: "spear", name: "Копьё", cat: "Прост. рук.", src: "PHB", dmg: "1d6", dice: { 6: 1 }, dtype: "колющий", props: "Метательное (20/60), универсальное (1d8)", weight: "3 фнт", cost: "1 зм", stat: "STR" },
    { id: "yklwa", name: "Яклва", cat: "Прост. рук.", src: "ToA", dmg: "1d8", dice: { 8: 1 }, dtype: "колющий", props: "Метательное (10/30)", weight: "3 фнт", cost: "1 зм", stat: "STR" },
    // Simple Ranged (PHB + PotA)
    { id: "light_crossbow", name: "Лёгкий арбалет", cat: "Прост. дальн.", src: "PHB", dmg: "1d8", dice: { 8: 1 }, dtype: "колющий", props: "Боеприпас (80/320), перезарядка, двуручное", weight: "5 фнт", cost: "25 зм", stat: "DEX" },
    { id: "dart", name: "Дротик", cat: "Прост. дальн.", src: "PHB", dmg: "1d4", dice: { 4: 1 }, dtype: "колющий", props: "Фехтовальное, метательное (20/60)", weight: "0.25 фнт", cost: "5 мм", stat: "FIN" },
    { id: "shortbow", name: "Короткий лук", cat: "Прост. дальн.", src: "PHB", dmg: "1d6", dice: { 6: 1 }, dtype: "колющий", props: "Боеприпас (80/320), двуручное", weight: "2 фнт", cost: "25 зм", stat: "DEX" },
    { id: "sling", name: "Праща", cat: "Прост. дальн.", src: "PHB", dmg: "1d4", dice: { 4: 1 }, dtype: "дробящий", props: "Боеприпас (30/120)", weight: "—", cost: "1 см", stat: "DEX" },
    { id: "boomerang", name: "Бумеранг", cat: "Прост. дальн.", src: "PotA", dmg: "1d4", dice: { 4: 1 }, dtype: "дробящий", props: "Метательное (60/120), возвращается при промахе", weight: "1 фнт", cost: "1 зм", stat: "DEX" },
    // Martial Melee (PHB + ERLW + DSotDQ)
    { id: "battleaxe", name: "Боевой топор", cat: "Воин. рук.", src: "PHB", dmg: "1d8", dice: { 8: 1 }, dtype: "рубящий", props: "Универсальное (1d10)", weight: "4 фнт", cost: "10 зм", stat: "STR" },
    { id: "flail", name: "Цеп", cat: "Воин. рук.", src: "PHB", dmg: "1d8", dice: { 8: 1 }, dtype: "дробящий", props: "—", weight: "2 фнт", cost: "10 зм", stat: "STR" },
    { id: "glaive", name: "Глефа", cat: "Воин. рук.", src: "PHB", dmg: "1d10", dice: { 10: 1 }, dtype: "рубящий", props: "Тяжёлое, досягаемость, двуручное", weight: "6 фнт", cost: "20 зм", stat: "STR" },
    { id: "greataxe", name: "Секира", cat: "Воин. рук.", src: "PHB", dmg: "1d12", dice: { 12: 1 }, dtype: "рубящий", props: "Тяжёлое, двуручное", weight: "7 фнт", cost: "30 зм", stat: "STR" },
    { id: "greatsword", name: "Двуручный меч", cat: "Воин. рук.", src: "PHB", dmg: "2d6", dice: { 6: 2 }, dtype: "рубящий", props: "Тяжёлое, двуручное", weight: "6 фнт", cost: "50 зм", stat: "STR" },
    { id: "halberd", name: "Алебарда", cat: "Воин. рук.", src: "PHB", dmg: "1d10", dice: { 10: 1 }, dtype: "рубящий", props: "Тяжёлое, досягаемость, двуручное", weight: "6 фнт", cost: "20 зм", stat: "STR" },
    { id: "lance", name: "Длинное копьё", cat: "Воин. рук.", src: "PHB", dmg: "1d12", dice: { 12: 1 }, dtype: "колющий", props: "Досягаемость, особое (помеха в 5 фт)", weight: "6 фнт", cost: "10 зм", stat: "STR" },
    { id: "longsword", name: "Длинный меч", cat: "Воин. рук.", src: "PHB", dmg: "1d8", dice: { 8: 1 }, dtype: "рубящий", props: "Универсальное (1d10)", weight: "3 фнт", cost: "15 зм", stat: "STR" },
    { id: "maul", name: "Молот", cat: "Воин. рук.", src: "PHB", dmg: "2d6", dice: { 6: 2 }, dtype: "дробящий", props: "Тяжёлое, двуручное", weight: "10 фнт", cost: "10 зм", stat: "STR" },
    { id: "morningstar", name: "Моргенштерн", cat: "Воин. рук.", src: "PHB", dmg: "1d8", dice: { 8: 1 }, dtype: "колющий", props: "—", weight: "4 фнт", cost: "15 зм", stat: "STR" },
    { id: "pike", name: "Пика", cat: "Воин. рук.", src: "PHB", dmg: "1d10", dice: { 10: 1 }, dtype: "колющий", props: "Тяжёлое, досягаемость, двуручное", weight: "18 фнт", cost: "5 зм", stat: "STR" },
    { id: "rapier", name: "Рапира", cat: "Воин. рук.", src: "PHB", dmg: "1d8", dice: { 8: 1 }, dtype: "колющий", props: "Фехтовальное", weight: "2 фнт", cost: "25 зм", stat: "FIN" },
    { id: "scimitar", name: "Скимитар", cat: "Воин. рук.", src: "PHB", dmg: "1d6", dice: { 6: 1 }, dtype: "рубящий", props: "Фехтовальное, лёгкое", weight: "3 фнт", cost: "25 зм", stat: "FIN" },
    { id: "shortsword", name: "Короткий меч", cat: "Воин. рук.", src: "PHB", dmg: "1d6", dice: { 6: 1 }, dtype: "колющий", props: "Фехтовальное, лёгкое", weight: "2 фнт", cost: "10 зм", stat: "FIN" },
    { id: "trident", name: "Трезубец", cat: "Воин. рук.", src: "PHB", dmg: "1d6", dice: { 6: 1 }, dtype: "колющий", props: "Метательное (20/60), универсальное (1d8)", weight: "4 фнт", cost: "5 зм", stat: "STR" },
    { id: "war_pick", name: "Клевец", cat: "Воин. рук.", src: "PHB", dmg: "1d8", dice: { 8: 1 }, dtype: "колющий", props: "—", weight: "2 фнт", cost: "5 зм", stat: "STR" },
    { id: "warhammer", name: "Боевой молот", cat: "Воин. рук.", src: "PHB", dmg: "1d8", dice: { 8: 1 }, dtype: "дробящий", props: "Универсальное (1d10)", weight: "2 фнт", cost: "15 зм", stat: "STR" },
    { id: "whip", name: "Кнут", cat: "Воин. рук.", src: "PHB", dmg: "1d4", dice: { 4: 1 }, dtype: "рубящий", props: "Фехтовальное, досягаемость", weight: "3 фнт", cost: "2 зм", stat: "FIN" },
    { id: "double_scimitar", name: "Двухклинковый скимитар", cat: "Воин. рук.", src: "ERLW", dmg: "2d4", dice: { 4: 2 }, dtype: "рубящий", props: "Двуручное, особое (бон. атака 1d4)", weight: "6 фнт", cost: "100 зм", stat: "STR" },
    { id: "hoopak", name: "Хупак", cat: "Воин. рук.", src: "DSotDQ", dmg: "1d6", dice: { 6: 1 }, dtype: "колющий", props: "Фехтовальное, двуручное, праща 1d4 (40/160)", weight: "2 фнт", cost: "1 зм", stat: "FIN" },
    // Martial Ranged (PHB + WDH)
    { id: "blowgun", name: "Духовая трубка", cat: "Воин. дальн.", src: "PHB", dmg: "1", dice: null, dtype: "колющий", props: "Боеприпас (25/100), перезарядка", weight: "1 фнт", cost: "10 зм", stat: "DEX" },
    { id: "hand_crossbow", name: "Ручной арбалет", cat: "Воин. дальн.", src: "PHB", dmg: "1d6", dice: { 6: 1 }, dtype: "колющий", props: "Боеприпас (30/120), лёгкое, перезарядка", weight: "3 фнт", cost: "75 зм", stat: "DEX" },
    { id: "heavy_crossbow", name: "Тяжёлый арбалет", cat: "Воин. дальн.", src: "PHB", dmg: "1d10", dice: { 10: 1 }, dtype: "колющий", props: "Боеприпас (100/400), тяжёлое, перезарядка, двуручное", weight: "18 фнт", cost: "50 зм", stat: "DEX" },
    { id: "longbow", name: "Длинный лук", cat: "Воин. дальн.", src: "PHB", dmg: "1d8", dice: { 8: 1 }, dtype: "колющий", props: "Боеприпас (150/600), тяжёлое, двуручное", weight: "2 фнт", cost: "50 зм", stat: "DEX" },
    { id: "oversized_longbow", name: "Огромный длинный лук", cat: "Воин. дальн.", src: "WDH", dmg: "2d6", dice: { 6: 2 }, dtype: "колющий", props: "Боеприпас (150/600), тяжёлое, двуручное, СИЛ 18+ (урон от СИЛ)", weight: "4 фнт", cost: "100 зм", stat: "STR" },
    { id: "net", name: "Сеть", cat: "Воин. дальн.", src: "PHB", dmg: "—", dice: null, dtype: "опутывание", props: "Особое, метательное (5/15)", weight: "3 фнт", cost: "1 зм", stat: "DEX" },
    // Firearms & Explosives (DMG p.267–268 / PHB24)
    { id: "pistol", name: "Кремнёвый пистолет", cat: "Огнестрел", src: "DMG", dmg: "1d10", dice: { 10: 1 }, dtype: "колющий", props: "Боеприпас (30/90), перезарядка", weight: "3 фнт", cost: "250 зм", stat: "DEX" },
    { id: "musket", name: "Мушкет", cat: "Огнестрел", src: "DMG", dmg: "1d12", dice: { 12: 1 }, dtype: "колющий", props: "Боеприпас (40/120), перезарядка, двуручное", weight: "10 фнт", cost: "500 зм", stat: "DEX" },
    { id: "revolver", name: "Револьвер", cat: "Огнестрел", src: "DMG", dmg: "2d8", dice: { 8: 2 }, dtype: "колющий", props: "Боеприпас (40/120), магазин 6", weight: "3 фнт", cost: "Особая", stat: "DEX" },
    { id: "auto_pistol", name: "Автомат. пистолет", cat: "Огнестрел", src: "DMG", dmg: "2d6", dice: { 6: 2 }, dtype: "колющий", props: "Боеприпас (50/150), магазин 15", weight: "3 фнт", cost: "Особая", stat: "DEX" },
    { id: "hunting_rifle", name: "Охотничья винтовка", cat: "Огнестрел", src: "DMG", dmg: "2d10", dice: { 10: 2 }, dtype: "колющий", props: "Боеприпас (80/240), магазин 5, двуручное", weight: "8 фнт", cost: "Особая", stat: "DEX" },
    { id: "shotgun", name: "Дробовик", cat: "Огнестрел", src: "DMG", dmg: "2d8", dice: { 8: 2 }, dtype: "колющий", props: "Боеприпас (30/90), магазин 2, двуручное", weight: "7 фнт", cost: "Особая", stat: "DEX" },
    { id: "laser_pistol", name: "Лазерный пистолет", cat: "Огнестрел", src: "DMG", dmg: "3d6", dice: { 6: 3 }, dtype: "излучение", props: "Энергоячейка (40/120), магазин 50", weight: "2 фнт", cost: "Особая", stat: "DEX" },
    { id: "laser_rifle", name: "Лазерная винтовка", cat: "Огнестрел", src: "DMG", dmg: "3d8", dice: { 8: 3 }, dtype: "излучение", props: "Энергоячейка (100/300), магазин 30, двуручное", weight: "7 фнт", cost: "Особая", stat: "DEX" },
    { id: "antimatter_rifle", name: "Антиматер. винтовка", cat: "Огнестрел", src: "DMG", dmg: "6d8", dice: { 8: 6 }, dtype: "некротический", props: "Энергоячейка (120/360), магазин 2, двуручное", weight: "10 фнт", cost: "Особая", stat: "DEX" },
    { id: "bomb", name: "Пороховая бомба", cat: "Огнестрел", src: "DMG", dmg: "3d6", dice: { 6: 3 }, dtype: "огонь", props: "Метательное (60 фт), взрыв 5 фт (спас ЛОВ СЛ 12)", weight: "1 фнт", cost: "150 зм", stat: "DEX" },
  ];

  // Use full official 5e spells catalog from js/spells_5e.js (all official WotC books, zero HB)
  const SPELLS = Array.isArray(window.DndSpells5e) ? window.DndSpells5e : [];

  function parseFormula(formula) {
    if (!formula) return null;
    const pool = {};
    let bonus = 0;
    const norm = String(formula).toLowerCase().replace(/[кд]/g, "d").replace(/\s+/g, "").replace(/-/g, "+-");
    const tokens = norm.split("+").filter(Boolean);
    for (const tok of tokens) {
      if (tok.includes("d")) {
        const [cntStr, sidesStr] = tok.split("d");
        const cnt = Math.max(1, Number(cntStr) || 1);
        const sides = Number(sidesStr);
        if (sides > 0) pool[sides] = (pool[sides] || 0) + cnt;
      } else {
        const n = Number(tok);
        if (!Number.isNaN(n)) bonus += n;
      }
    }
    return Object.keys(pool).length ? { pool, bonus } : null;
  }

  return {
    ARMORS,
    WEAPONS,
    SPELLS,
    parseFormula,
  };
})();
