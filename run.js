let R,
  mode = 1,
  skin = 0,
  slots = [],
  pool = [];
const rankKey = "ddang-v12",
  day = () => new Date().toISOString().slice(0, 10);
const cap = (v, a, b) => Math.max(a, Math.min(b, v)),
  u = (i) => R.levels[i],
  amount = (i) => u(i) * B.growth[i],
  skillOn = (i) => selected === i && R.skill > 0;
function save() {
  try {
    localStorage.setItem(rankKey, JSON.stringify(db));
  } catch {
    $("storage").textContent = "기기에 기록을 저장할 수 없어요.";
  }
}
function read(key, base, valid) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        const data = JSON.parse(raw);
        if (valid(data)) return data;
      } catch {}
      localStorage.setItem(key + ".backup." + Date.now(), raw);
    }
  } catch {}
  return base;
}
const object = (v) => v && typeof v === "object" && !Array.isArray(v);
const validRows = (a) =>
  Array.isArray(a) &&
  a.every(
    (r) =>
      object(r) &&
      typeof r.hero === "string" &&
      ["peak", "total", "score"].every((k) => Number.isFinite(r[k])),
  );
const db = read(
  rankKey,
  {
    version: B.version,
    ranks: {},
    personal: {},
    book: {},
    stats: {},
    plays: 0,
    count: 0,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    vibrate: false,
  },
  (d) =>
    d?.version === B.version &&
    ["ranks", "personal", "book", "stats"].every((k) => object(d[k])) &&
    Object.values(d.ranks).every(validRows) &&
    Object.values(d.personal).every(
      (v) => object(v) && Object.values(v).every(Number.isFinite),
    ) &&
    Object.values(d.stats).every((v) => object(v) && Number.isFinite(v.peak)) &&
    Object.values(d.book).every(
      (v) => object(v) && Number.isFinite(v.n) && typeof v.date === "string",
    ) &&
    Number.isFinite(d.plays) &&
    Number.isFinite(d.count),
);
class StabilityManager {
  risk = 0;
  stage = 0;
  cool = 0;
  armed = false;
  safe = 0;
  last = -4;
  alert = 0;
  tick(dt, acc) {
    let mass = 0,
      cx = 0,
      high = 0,
      motion = 0,
      edge = 0;
    for (const { body: b } of items) {
      mass += b.mass;
      cx += b.mass * b.position.x;
      high += b.mass * (floor - b.position.y);
      motion = Math.max(motion, b.speed * 6 + Math.abs(b.angularVelocity) * 85);
      edge = Math.max(
        edge,
        ((Math.abs(b.position.x) + b.circleRadius * 0.5 - width * 0.32) /
          width) *
          80,
      );
    }
    const n = items.length;
    const value = n
      ? Math.min(16, n * 0.95 + mass * 0.45) +
        Math.min(10, high / mass / 14) +
        (Math.abs(cx / mass) / width) * 70 +
        Math.min(28, motion) +
        Math.min(30, edge) +
        Math.min(21, Math.abs(acc) / 190)
      : 0;
    this.risk += (cap(value, 0, 100) - this.risk) * Math.min(1, dt * 10);
    const old = this.stage;
    while (this.stage < 4 && this.risk >= B.risk[this.stage]) this.stage++;
    while (this.stage && this.risk < B.risk[this.stage - 1] - 4) this.stage--;
    this.cool -= dt;
    this.alert -= dt;
    if (old < 2 && this.stage >= 2 && this.alert <= 0) {
      sound.play("warning");
      this.alert = rules.alert;
    }
    if (
      this.stage >= 3 &&
      this.cool <= 0 &&
      total >= this.last + rules.saveExtra &&
      n >= 3
    )
      this.armed = true;
    if (this.armed) {
      if (!n || this.cool > 0) {
        this.cancel();
        return;
      }
      this.safe = this.stage === 0 ? this.safe + dt : 0;
      if (this.safe >= rules.saveRecovery) {
        this.last = total;
        this.cancel();
        R.saves++;
        pulse = 1;
        reward("SUPER SAVE", B.save + amount(16), "save", "#ffbf21");
      }
    }
  }
  cancel() {
    this.armed = false;
    this.safe = 0;
    this.cool = B.saveDelay;
  }
}
class SynergyManager {
  used = recipeIds.map(() => new Set());
  hints = [];
  scan() {
    const ready = items.filter(
      (a) =>
        Math.abs(a.body.position.x) < width / 2 &&
        a.body.speed < 1.6 &&
        a.body.position.y < floor,
    );
    const hints = [];
    recipeIds.forEach((ids, i) => {
      const available = ready.filter((a) => !this.used[i].has(a.body.id));
      const group = ids.length
        ? ids
            .map((id) => available.find((a) => [id].flat().includes(a.kind)))
            .filter(Boolean)
        : Array.from(
            new Map(
              available.filter((a) => a.kind < 60).map((a) => [a.kind, a]),
            ).values(),
          ).slice(0, 10);
      const need = ids.length || 10;
      if (group.length === need) {
        group.forEach((a) => this.used[i].add(a.body.id));
        R.recipes.push(recipesData[i][0]);
        discover(3, i);
        reward(
          recipesData[i][0],
          +recipesData[i][2] * (1 + amount(15) / 100),
          "recipe",
          "#fff38c",
        );
      } else if (group.length === need - 1)
        hints.push(recipesData[i][0] + " " + group.length + "/" + need);
    });
    this.hints = hints.slice(0, 2);
  }
}
class UpgradeManager {
  next() {
    return B.levels[R.level] ?? 100 + (R.level - 5) * B.step;
  }
  choices() {
    const allowed = upgradesData
      .map((_, i) => i)
      .filter(
        (i) =>
          !(+upgradesData[i][2] <= u(i)) &&
          !(
            (i === 7 && shield) ||
            (i === 8 && hp === 3) ||
            (i === 13 && slots.length === 3) ||
            (i === 14 && !items.some((a) => a.s > B.minimum)) ||
            (i === 0 && baseWidth() >= B.normalCap)
          ),
      );
    const ids = [];
    while (ids.length < 3)
      ids.push(
        allowed.length
          ? allowed.splice(Math.floor(Math.random() * allowed.length), 1)[0]
          : 20 + ids.length,
      );
    return ids;
  }
  show() {
    R.redraw = true;
    dir = 0;
    R.level++;
    sound.play("level");
    const panel = $("choices");
    panel.replaceChildren();
    $("levelTitle").textContent = "LV. " + R.level + " · 능력 하나 선택";
    for (const i of this.choices()) {
      const [title, desc, max] = upgradesData[i] || [
        "보너스",
        "점수 획득",
        "즉시",
      ];
      const b = document.createElement("button"),
        unit = i === 1 ? "px" : i === 16 ? "점" : "%";
      const before =
        i >= 20
          ? score
          : i === 7
            ? 0
            : i === 8
              ? hp
              : i === 13
                ? slots.length
                : amount(i);
      const delta = i >= 20 ? (i - 19) * 10 : B.growth[i];
      const suffix = max === "즉시" ? "" : unit;
      b.innerHTML =
        "<b>" +
        ("🧺 🪵 👟 ⚖️ 🍒 🍀 🔥 🛡️ ❤️ 🪶 🧤 ⌛ ✨ 🎁 🪄 🛍️ 🏅 ⚡ 🪙 🎯".split(
          " ",
        )[i] || "⭐") +
        " " +
        title +
        "</b> · " +
        (max === "즉시"
          ? "즉시"
          : (max === "2" ? "희귀 " : "일반 ") + u(i) + "/" + max) +
        "<br>" +
        desc +
        "<br>" +
        before +
        suffix +
        " → " +
        (before + delta) +
        suffix;
      b.onclick = () => {
        if (R.picking) return;
        R.picking = true;
        b.classList.add("picked");
        this.apply(i);
        setTimeout(
          () => {
            R.picking = false;
            $("level").close();
            hud();
          },
          db.reduced ? 0 : 230,
        );
      };
      panel.append(b);
    }
    $("level").showModal();
  }
  apply(i) {
    if (i >= 20) score += (i - 19) * 10;
    else if (upgradesData[i][2] !== "즉시") {
      if (u(i) >= +upgradesData[i][2]) return;
      R.levels[i]++;
    }
    R.picks.push(upgradesData[i]?.[0] || "보너스");
    if (i === 7) shield = true;
    if (i === 8) {
      hp = Math.min(3, hp + 1);
      sound.play("heal");
    }
    if (i === 13) give(randomPower());
    if (i === 14) shrink(0.95);
    if (i === 1) lastWidth = 0;
    if (i === 9 || i === 10) items.forEach(tune);
    sound.play("choose");
    burst(x, 375, 22, "#ffdc66");
  }
}
class EventManager {
  id = -1;
  previous = -1;
  next = B.eventMin + Math.random() * B.eventRange;
  left = 0;
  pending = -1;
  tick(dt) {
    if (fever) return;
    if (this.id >= 0) {
      if ((this.left -= dt) <= 0) {
        this.previous = this.id;
        this.id = -1;
        this.next = B.eventMin + Math.random() * B.eventRange;
        sound.play("finish");
      }
      return;
    }
    this.next -= dt;
    if (this.next <= B.warning && this.pending < 0) {
      this.pending = (this.previous + 1 + Math.floor(Math.random() * 11)) % 12;
      if (this.previous < 0) this.pending = Math.floor(Math.random() * 12);
      sound.play("notice");
    }
    if (this.next <= 0) {
      this.id = this.pending;
      this.pending = -1;
      this.left = parseInt(eventsData[this.id][1]);
      sound.play("market" + this.id);
      burst(180, 140, 22, this.color());
    }
  }
  color() {
    return "hsl(" + this.id * 29 + " 74% 76%)";
  }
}
const eventIs = (i) => !fever && R.event.id === i;
function baseWidth() {
  return Math.min(
    B.normalCap,
    heroes[selected].w * R.mod[0] * (1 + amount(0) / 100) + R.expand,
  );
}
function depth() {
  return 36 + R.mod[1] + amount(1);
}
function tune(a) {
  const b = a.body;
  b.friction = (a.kind === 65 ? 0.09 : 0.77) + amount(10) / 100;
  b.restitution =
    (a.kind === 66 ? rules.rareBounce : 0.045) * (1 - amount(9) / 100);
}
function shrink(r) {
  for (const a of items) {
    const next = Math.max(B.minimum, a.s * r);
    if (next < a.s) {
      M.Body.scale(a.body, next / a.s, next / a.s);
      a.s = next;
    }
  }
}
function randomPower(rare = false) {
  const options = powers.filter(
    (p) => !slots.includes(p) && (!rare || powers.indexOf(p) >= 3),
  );
  return options[Math.floor(Math.random() * options.length)];
}
function give(p) {
  if (p) discover(2, powers.indexOf(p));
  if (!p || slots.includes(p) || slots.length >= 3) {
    score += 3;
    return "보너스 +3";
  }
  slots.push(p);
  return p + " 획득";
}
function reward(title, points, cue, color) {
  const value = Math.round(points);
  score += value;
  R.toast = title + (value ? " +" + value : "");
  R.timer = 1.45;
  sound.play(cue);
  burst(x, 380, 24, color);
  if (db.vibrate && navigator.vibrate) navigator.vibrate(24);
}
function special(a) {
  const i = a.kind - 60;
  discover(1, i);
  R.special++;
  if ([0, 2, 8].includes(i)) R.gold++;
  let value = parseInt(specialsData[i][2]) || 0,
    title = names[a.kind];
  if (i === 2 || i === 9) title = give(randomPower(i === 9));
  if (i === 3) {
    if (Math.random() < 0.5) value = 25;
    else title = give(randomPower());
  }
  if (i === 4) progress += 6;
  if (i === 5) slow = duration(rules.slow);
  reward(title, value, "gold", "#ffcd37");
}
function duration(base) {
  return base * Math.min(B.maxDuration, 1 + amount(11) / 100);
}
function activate() {
  if (
    !active ||
    paused() ||
    R.charge < B.skill ||
    R.skill ||
    mode === 6 ||
    mode === 0
  )
    return;
  R.charge = 0;
  R.skill = B.skillTime[selected];
  R.skills++;
  reward(
    B.skillNames[selected],
    0,
    "skill" + selected,
    ["#a2ed69", "#66cdff", "#db91ff"][selected],
  );
  hud();
}
class BasketManager {
  static available(i) {
    return (i !== 5 || selected === 0) && (i !== 6 || db.book["6:1"]);
  }
  static configure() {
    const before = +$("basket").value;
    $("basket").replaceChildren();
    basketsData.forEach(([name, info], i) => {
      if (!this.available(i) || (![1, 8].includes(mode) && i > 0 && i < 5))
        return;
      $("basket").add(new Option(name, i));
    });
    if ([...$("basket").options].some((o) => +o.value === before))
      $("basket").value = before;
    skin = +$("basket").value;
    $("brief").textContent =
      B.descriptions[mode] + " · " + basketsData[skin][1];
    if (art.baskets?.naturalWidth && art.rear?.naturalWidth) {
      $("sample").getContext("2d").clearRect(0, 0, 154, 42);
      this.draw($("sample").getContext("2d"), false, skin, 154, 42);
    }
  }
  static draw(ctx, front, i, w, h) {
    const y = [0, 230, 449, 656, 859, 1052, 1240, 1448];
    const top = y[i - 1],
      bottom = y[i];
    const a = ctx === g ? -w / 2 : 0,
      b = ctx === g ? floor + 5 - h : 0;
    if (!i) ctx.drawImage(front ? art.front : art.rear, a, b, w, h);
    else
      ctx.drawImage(
        art.baskets,
        front ? 548 : 0,
        top,
        538,
        bottom - top,
        a,
        b,
        w,
        h,
      );
  }
  static update(dt) {
    const goal = Math.min(B.maxWidth, baseWidth() * (skillOn(0) ? 1.25 : 1));
    width =
      width > goal ? Math.max(goal, width - dt * rules.skillReturn) : goal;
    if (lastWidth && width !== lastWidth) {
      for (let i = 1; i <= 2; i++)
        Matter.Body.setPosition(walls[i], {
          x: ((i * 2 - 3) * width) / 2,
          y: walls[i].position.y,
        });
      Matter.Body.scale(walls[0], width / lastWidth, 1);
      lastWidth = width;
    }
  }
}
class GameModeManager {
  static key() {
    return mode === 7 ? "daily-" + day() : String(mode);
  }
  static select() {
    mode = +$("mode").value;
    const key = this.key();
    ranking = db.ranks[key] || [];
    personal = db.personal[key] || {};
    BasketManager.configure();
  }
  static begin() {
    let seed = Number(day().replaceAll("-", "")) + 12;
    R = {
      key: this.key(),
      random:
        mode === 7
          ? () =>
              (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) /
              4294967296
          : Math.random,
      levels: Array(20).fill(0),
      level: 1,
      normal: 0,
      time: 0,
      charge: 0,
      skill: 0,
      skills: 0,
      expand: 0,
      magnet: 0,
      net: 0,
      timer: 0,
      notice: 0,
      saves: 0,
      special: 0,
      gold: 0,
      fevers: 0,
      recipes: [],
      picks: [],
      used: [],
      mod: B.basketMods[skin] || B.basketMods[0],
      stability: new StabilityManager(),
      synergy: new SynergyManager(),
      event: new EventManager(),
      upgrade: new UpgradeManager(),
      scan: 0,
    };
    slots = [];
    width = baseWidth();
    if (mode !== 8) {
      db.plays++;
      discover(4, skin);
      discover(5, selected);
      save();
    }
  }
  static roll() {
    const random = R.random,
      pick = (a) => a[Math.floor(random() * a.length)];
    const market = mode === 1 || mode === 8;
    const allowed = mode === 7 || total >= 3;
    if (
      mode !== 6 &&
      allowed &&
      random() < (eventIs(8) ? rules.chance.festival : B.powerRate)
    ) {
      const id = pick(
        market
          ? powerIds.slice(random() < amount(5) / 100 ? 3 : 0)
          : powerIds.slice(0, 5),
      );
      return id;
    }
    if (
      market &&
      R.time >= rules.early &&
      random() <
        B.specialRate +
          amount(5) / 100 +
          amount(18) / 100 +
          (eventIs(5) || eventIs(9) ? rules.chance.rare : 0)
    ) {
      return eventIs(5) || random() < amount(18) / 10
        ? pick([60, 62, 68])
        : 60 + Math.floor(random() * 10);
    }
    if (mode === 0) return Math.floor(random() * 40);
    if (eventIs(0)) return pick([20, 21, 22, 29, 52, 53, 54, 56]);
    if (eventIs(1)) return pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 45]);
    if (eventIs(10)) return pick([49, 50, 51, 39]);
    if (eventIs(11)) return pick([25, 27, 37, 48]);
    return pick(normalIds);
  }
}
function fall() {
  const base = Math.min(
    rules.maxFall,
    rules.speed + total * rules.acceleration,
  );
  const scaled =
    (slow ? 0.5 : 1) *
    (skillOn(1) ? 0.55 : 1) *
    (eventIs(6) || eventIs(11) ? 0.72 : 1) *
    (Math.abs(drop.body.position.x) < width * 0.6 ? 1 - amount(19) / 100 : 1);
  return Math.max(rules.minFall, base * scaled * (drop.kind === 69 ? 1.38 : 1));
}
function updateRun(dt) {
  R.time += dt;
  if (mode === 2 && R.time >= B.time) {
    R.time = B.time;
    end();
    return;
  }
  for (const k of ["skill", "magnet", "net", "timer", "notice"])
    R[k] = Math.max(0, R[k] - dt);
  if (mode === 1 || mode === 8) R.event.tick(dt);
  BasketManager.update(dt);
  if ((R.scan -= dt) <= 0) {
    R.scan = rules.scan;
    if ((mode === 1 || mode === 8) && items.length) R.synergy.scan();
    else R.synergy.hints = [];
    hud();
  }
}
function discover(group, index) {
  if (mode === 8) return;
  const key = group + ":" + index;
  const row = (db.book[key] ??= { date: day(), n: 0 });
  row.n++;
}
class AchievementManager {
  static check() {
    const found = (g, i) => db.book[g + ":" + i];
    const count = recipesData.filter((_, i) => found(3, i)).length;
    const tests = [
      total > 0,
      ...[10, 20, 30, 50].map((n) => peak >= n),
      R.fevers,
      R.saves,
      R.saves >= 3,
      count,
      count >= 10,
      count === 15,
      R.gold,
      target && peak > target,
      ...[10, 20, 30].map((n) => maxCombo >= n),
      ...[0, 1, 2].map((n) => selected === n && R.skills),
      heroes.every((_, i) => found(5, i)),
      R.level >= 5,
      R.level >= 10,
      db.count >= 100,
      db.count >= 1000,
      mode === 2 && R.time >= 60,
    ];
    const unlocked = [];
    tests.forEach((ok, i) => {
      if (ok && !found(6, i)) {
        discover(6, i);
        unlocked.push(badges[i]);
      }
    });
    if (unlocked.length) sound.play("badge", 0.8);
    return unlocked;
  }
}
function finishRun() {
  const result = {
    hero: heroes[selected].name,
    total,
    peak,
    score,
    combo: maxCombo,
    level: R.level,
    seconds: Math.floor(R.time),
    recipes: R.recipes,
    saves: R.saves,
    skills: R.picks,
    used: R.used,
    special: R.special,
    version: B.version,
  };
  let unlocked = [];
  if (mode !== 8) {
    db.count += total;
    ranking.push(result);
    refreshPersonal();
    ranking.sort(
      (a, b) =>
        (mode === 2 ? b.total - a.total : 0) ||
        b.peak - a.peak ||
        b.total - a.total ||
        b.score - a.score,
    );
    db.ranks[R.key] = ranking = ranking.slice(0, 10);
    db.personal[R.key] = personal;
    const stats = (db.stats[R.key] ??= {
      combo: 0,
      seconds: 0,
      level: 0,
      saves: 0,
      special: 0,
      recipes: 0,
      peak: 0,
    });
    for (const k of ["combo", "seconds", "level", "peak"])
      stats[k] = Math.max(stats[k], result[k]);
    stats.recipes += R.recipes.length;
    stats.saves += R.saves;
    stats.special += R.special;
    stats.last = result;
    unlocked = AchievementManager.check();
    save();
  }
  $("summary").textContent = [
    B.modes[mode] + " · " + result.hero + " · LV." + R.level,
    "최대 적재 " +
      peak +
      "개" +
      (mode === 8
        ? " (연습)"
        : target
          ? " · 이전 " +
            target +
            "개 (" +
            (peak >= target ? "+" : "") +
            (peak - target) +
            ")"
          : " · 첫 기록"),
    "획득 " + total + "개 · " + score + "점 · " + result.seconds + "초",
    "최고 " + maxCombo + "콤보 · 위기 극복 " + R.saves + "회",
    "조합  " + (R.recipes.join(", ") || "없음"),
    "능력  " + (R.picks.join(", ") || "없음"),
    "사용  " + (R.used.join(", ") || "없음"),
    unlocked.length ? "🏅 " + unlocked.join(" · ") : "",
  ].join("\n");
  $("result").showModal();
}
function drawIcon(canvas, group, i) {
  const ctx = canvas.getContext("2d");
  if (group === 4) return BasketManager.draw(ctx, false, i, 100, 40);
  if (group === 5)
    return ctx.drawImage(art.cast, 62 + i * 396, 0, 340, 415, 10, 0, 80, 100);
  const kind = [
    normalIds[i],
    60 + i,
    powerIds[i],
    recipeIds[i]?.[0] ?? 37,
    0,
    0,
    69,
  ][group];
  const [k, ...clip] = cells[kind];
  ctx.drawImage(art[k], ...clip, 0, 0, 100, 100);
}
function catalog() {
  const group = +$("category").value,
    el = $("entries");
  el.replaceChildren();
  const list = [
    normalIds.map((i) => [
      names[i],
      i < 10 || i === 45
        ? "과일 · 굴러가기 쉬워요"
        : "시장 물건 · 빈 공간을 노려요",
    ]),
    specialsData,
    powers.map((n, i) => [
      n,
      [
        "적재물 제거",
        "적재물 30% 축소",
        "너비 +26",
        "6초간 천천히",
        "실수 1회 방어",
        "8초간 쏟아짐 방지",
        "6초간 근처 낙하물 유도",
      ][i],
    ]),
    recipesData,
    basketsData,
    heroes.map((h) => [h.name, h.type]),
    badges.map((n, i) => [n, i === 1 ? "황금 바구니 해금" : "달성 기념 배지"]),
  ][group];
  list.forEach(([title, ...rest], i) => {
    const row = document.createElement("article"),
      canvas = document.createElement("canvas"),
      data = db.book[group + ":" + i];
    canvas.width = 100;
    canvas.height = group === 4 ? 40 : 100;
    if (!$("play").disabled) drawIcon(canvas, group, i);
    if (!data) canvas.style.filter = "brightness(0) opacity(.25)";
    row.append(
      canvas,
      document.createTextNode(
        (data || group >= 3 ? title : "???") +
          "\n" +
          (data || group === 3 ? rest.join(" · ") : "") +
          "\n" +
          (data ? data.n + "회 · " + data.date : "미발견"),
      ),
    );
    el.append(row);
  });
  $("counts").textContent = db.plays + "판 · 누적 " + db.count + "개";
}
function setup() {
  if (!db.ranks[0]) {
    db.ranks[0] = read("ddang-rank-v1rc", [], validRows).map((r) => ({
      ...r,
      version: "1.1",
    }));
    db.personal[0] = read(
      "ddang-personal-v11",
      {},
      (v) => object(v) && Object.values(v).every(Number.isFinite),
    );
    save();
  }
  for (const i of B.public) $("mode").add(new Option(B.modes[i], i));
  $("mode").value = 1;
  $("mode").onchange = home;
  $("basket").onchange = () => {
    $("sample").getContext("2d").clearRect(0, 0, 154, 42);
    BasketManager.configure();
  };
  $("skill").onclick = activate;
  $("category").onchange = catalog;
  for (const id of ["book", "badges"])
    $(id).onclick = () => {
      $("category").value = id === "book" ? 0 : 6;
      catalog();
      $("catalog").showModal();
    };
  for (const k of ["reduced", "vibrate"]) {
    $(k).checked = db[k];
    $(k).onchange = () => {
      db[k] = $(k).checked;
      save();
    };
  }
  $("level").oncancel = (e) => e.preventDefault();
  $("result").oncancel = (e) => e.preventDefault();
  $("again").onclick = () => {
    $("result").close();
    reset();
  };
  $("back").onclick = () => {
    $("result").close();
    home();
  };
  $("finish").onclick = () => {
    $("mixer").close();
    end();
  };
  document.addEventListener("visibilitychange", () => {
    dir = 0;
    last = performance.now();
  });
}
function drawStatus(t) {
  const risk = R.stability,
    e = R.event;
  const line = (text, y, size = 13, color = "#254b39") => {
    g.font = "bold " + size + "px system-ui";
    g.strokeStyle = "#fff9e9";
    g.lineWidth = 4;
    g.fillStyle = color;
    g.strokeText(text, 180, y, 324);
    g.fillText(text, 180, y, 324);
  };
  if (R.skill || risk.stage >= 3) {
    g.strokeStyle =
      risk.stage >= 3 ? "#f56943" : ["#8ada55", "#62cdff", "#ba7dec"][selected];
    g.lineWidth = 6;
    g.strokeRect(4, 4, 352, 532);
  }
  if (risk.stage >= 2) oval(x + 29, 464, 3, 6, "#58c6fc");
  line(
    "피버 " +
      Math.min(20, Math.floor(progress)) +
      "/20  ·  LV." +
      R.level +
      "  ·  " +
      combo +
      "콤보  ·  " +
      ["안정", "주의", "경고", "위험", "붕괴 직전"][risk.stage] +
      " " +
      Math.round(risk.risk),
    45,
    12,
    risk.stage >= 2 ? "#ac301a" : "#254b39",
  );
  const event = fever ? -1 : e.id;
  const flags = [
    shield ? "방어" : "",
    slow ? "감속" : "",
    R.net ? "안전망" : "",
    R.magnet ? "자석" : "",
  ]
    .filter(Boolean)
    .join(" ");
  if (event >= 0) box(60, 54, 240, 24, 12, e.color());
  line(
    fever
      ? "FEVER +50!"
      : event >= 0
        ? eventsData[event][0] + " " + Math.ceil(e.left) + "초"
        : e.pending >= 0
          ? eventsData[e.pending][0] + " · " + Math.ceil(e.next) + "초 후"
          : flags,
    71,
  );
  const message = R.timer
    ? R.toast
    : recordTime
      ? R.record
      : flash
        ? label
        : "";
  if (message)
    line(
      message,
      drop && drop.body.position.y < 150 ? 245 : 111,
      16,
      "#8e410c",
    );
  if (chain) box(22, 28, (316 * chain) / 4, 3, 1, "#844cb2");
}
