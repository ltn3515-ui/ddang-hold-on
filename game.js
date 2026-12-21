const $ = (id) => document.getElementById(id),
  c = $("game");
let g = c.getContext("2d"),
  fever = 0,
  combo = 0,
  maxCombo = 0,
  target = 0,
  recordTime = 0,
  pulse = 0,
  chain = 0;
const colors = [
  "#e8ad55",
  "#83b8a0",
  "#e48c85",
  "#9fa8d8",
  "#c7a17c",
  "#e9b5dc",
];
function box(x, y, w, h, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function oval(x, y, w, h, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  g.fill();
}
for (const key of ["music", "effects", "ui"]) {
  $(key).value = sound.settings[key] * 100;
  $(key).oninput = () => sound.set(key, +$(key).value / 100);
}
function muteLabel() {
  $("mute").textContent = sound.settings.muted ? "소리 켜기" : "전체 음소거";
  $("sound").textContent = sound.settings.muted
    ? "음소거 중 · 설정"
    : "사운드 설정";
  $("mix").textContent = sound.settings.muted ? "Ⅱ ×" : "Ⅱ ♫";
}
muteLabel();
$("mute").onclick = () => {
  sound.set("muted", !sound.settings.muted);
  muteLabel();
};
$("mix").onclick = $("sound").onclick = () => {
  dir = 0;
  $("mixer").showModal();
};
$("closeMix").onclick = () => $("mixer").close();
document.addEventListener("pointerdown", () => sound.unlock(), true);
document.addEventListener(
  "click",
  (e) => {
    if (e.target.closest("button")) {
      sound.unlock();
      sound.play("click");
    }
  },
  true,
);
const heroes = rules.heroes;
let selected = 0,
  active = false,
  x = 180,
  v = 0,
  dir = 0,
  width = 126,
  items = [],
  drop = null,
  total = 0,
  peak = 0,
  score = 0,
  hp = 3,
  progress = 0,
  slow = 0,
  shield = false,
  wait = 0,
  last = 0,
  flash = 0,
  label = "",
  particles = [],
  lean = 0,
  ranking = [];
let personal = {};
function refreshPersonal() {
  for (const r of ranking)
    personal[r.hero] = Math.max(personal[r.hero] || 0, r.peak);
  document.querySelectorAll(".card .pb").forEach((el, i) => {
    el.textContent = "최고 " + (personal[heroes[i].name] || 0) + "개";
  });
}
const powers = powerIds.map((i) => names[i]);
function home() {
  if (active) {
    end();
    return;
  }
  GameModeManager.select();
  $("finish").hidden = true;
  sound.change("home");
  refreshPersonal();
  active = false;
  dir = 0;
  $("home").hidden = false;
  $("gamepage").hidden = true;
  $("rank").replaceChildren();
  const stats = db.stats[GameModeManager.key()];
  $("history").textContent = stats
    ? "최고 " +
      stats.combo +
      "콤보 · 최장 " +
      stats.seconds +
      "초 · 최고 LV." +
      stats.level +
      " · 구조 " +
      stats.saves +
      "회"
    : "";
  if (mode === 8) {
    $("rank").textContent = "연습 모드는 기록을 저장하지 않아요.";
    return;
  }
  if (!ranking.length) $("rank").textContent = "첫 기록에 도전하세요!";
  ranking.slice(0, 10).forEach((r, i) => {
    const row = document.createElement("div");
    row.textContent =
      i + 1 + "위 · " + r.hero + " · " + r.total + "개 / 최대 " + r.peak + "개";
    const b = document.createElement("b");
    b.textContent = r.score + "점" + (r.version !== B.version ? " · 이전" : "");
    row.append(b);
    $("rank").append(row);
  });
}
function hud() {
  const write = (id, val) => {
    if ($(id).textContent !== val) $(id).textContent = val;
  };
  write("score", "적재 " + items.length);
  write("best", "최대 " + peak + " / 최고 " + Math.max(target, peak));
  write(
    "hp",
    mode === 2
      ? Math.ceil(B.time - R.time) + "초"
      : mode === 8
        ? "∞"
        : "♥".repeat(hp) + "♡".repeat(3 - hp),
  );
  ["power", "reserve", "third"].forEach((id, i) => {
    write(id, slots[i] || "−");
    $(id).disabled = !active || !slots[i];
  });
  $("skill").hidden = [0, 6].includes(mode);
  $("skill").disabled = R.charge < B.skill || !!R.skill;
  write(
    "skill",
    R.skill
      ? Math.ceil(R.skill) + "초"
      : R.charge >= B.skill
        ? B.skillNames[selected]
        : "스킬 " + Math.floor(R.charge * 4) + "%",
  );
  const gap = target - peak;
  write(
    "hint",
    chain
      ? "4초 안에 아이템 연계 +10"
      : mode === 2
        ? "획득 " + total + "개 · " + score + "점"
        : R.synergy.hints.join(" · ") ||
          (target && gap > 0
            ? "최고 기록까지 " + gap + "개"
            : "획득 " + total + "개 · " + score + "점"),
  );
}
function reset() {
  if (mode === 7) {
    ranking = db.ranks[GameModeManager.key()] || [];
    personal = db.personal[GameModeManager.key()] || {};
  }
  sound.unlock();
  sound.change("play");
  sound.play("start");
  combo = maxCombo = pulse = chain = recordTime = 0;

  target = Math.max(
    db.stats[GameModeManager.key()]?.peak || 0,
    ...ranking.map((r) => r.peak),
  );
  clearWorld();
  active = true;
  x = 180;
  v = dir = 0;
  GameModeManager.begin();
  $("finish").hidden = false;
  items = [];
  drop = null;
  total = peak = score = progress = 0;
  hp = 3;

  slow = 0;
  shield = false;
  wait = 0.2;
  flash = fever = lean = 0;
  particles = [];
  $("home").hidden = true;
  $("gamepage").hidden = false;
  $("retry").hidden = true;
  $("hint").textContent = "빈 공간을 채우고 급격한 방향 전환을 조심하세요.";
  hud();
}
function end() {
  if (!active) return;
  sound.change("end");
  sound.play("end", 0.12);

  active = false;
  dir = 0;
  finishRun();
}
function burst(px, py, n, color) {
  if (db.reduced) return;
  for (let i = 0; i < n && particles.length < rules.particles; i++)
    particles.push(
      Object.assign(pool.pop() || {}, {
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * 280,
        vy: -Math.random() * 220,
        life: 0.4 + Math.random() * 0.7,
        color: color || colors[i % 6],
        star: color === "#fff38c",
      }),
    );
}
const floor = 426,
  M = Matter,
  engine = M.Engine.create({ positionIterations: 12, velocityIterations: 10 });
let walls = [],
  lastWidth = 0,
  clock = 0;
const art = {};
const cells = [];
function sheet(key, xs, ys) {
  for (let j = 1; j < ys.length; j++)
    for (let i = 1; i < xs.length; i++)
      cells.push([
        key,
        xs[i - 1],
        ys[j - 1],
        xs[i] - xs[i - 1],
        ys[j] - ys[j - 1],
      ]);
}
sheet("fruit", [8, 260, 503, 750, 989, 1250], [19, 268, 516, 744, 985, 1240]);
sheet("goods", [15, 287, 562, 825, 1105, 1385], [18, 303, 563, 827, 1110]);
sheet("extra", [0, 249, 493, 751, 988, 1254], [0, 265, 518, 757, 987, 1254]);
cells[35][3] = 297;
cells[36][1] = 313;
cells[36][3] = 254;
function heroArt(i, row = 0) {
  g.drawImage(art.cast, 62 + i * 396, row * 418, 340, 415, -40, -49, 80, 98);
}
async function init() {
  const loaded = Promise.all(
    [
      "street",
      "cast",
      "rear",
      "front",
      "fruit",
      "goods",
      "extra",
      "baskets",
    ].map(async (k) => {
      const img = (art[k] = new Image());
      img.src = k + ".webp";
      await img.decode();
    }),
  );
  const scale = Math.min(2, Math.max(1.5, devicePixelRatio));
  c.width = 360 * scale;
  c.height = 540 * scale;
  g.scale(scale, scale);

  heroes.forEach((a, i) => {
    const b = document.createElement("button");
    b.className = "card" + (!i ? " selected" : "");
    b.innerHTML =
      '<canvas width="220" height="200"></canvas>' +
      a.name +
      "<small>" +
      a.type +
      '</small><small class="pb"></small>';
    b.onclick = () => {
      selected = i;
      BasketManager.configure();
      document
        .querySelectorAll(".card")
        .forEach((e, j) => e.classList.toggle("selected", i === j));
    };
    $("heroes").append(b);
  });

  refreshPersonal();
  await loaded;
  document.querySelectorAll(".card canvas").forEach((canvas, i) => {
    const prev = g;
    g = canvas.getContext("2d");
    g.translate(110, 100);
    g.scale(1.92, 1.92);
    heroArt(i);
    g = prev;
  });
  BasketManager.configure();
  $("play").disabled = $("book").disabled = $("badges").disabled = false;
}
function clearWorld() {
  M.Composite.clear(engine.world, false);
  M.Engine.clear(engine);
  walls = [];
  lastWidth = clock = 0;
}
function bounds() {
  if (width === lastWidth) return;
  walls.forEach((b) => M.Composite.remove(engine.world, b));
  const wall = (x, y, w, h) =>
    M.Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 1 });
  walls = [
    wall(0, floor + 6, width, 12),
    ...[-1, 1].map((d) =>
      wall((d * width) / 2, floor + 3 - depth() / 2, 7, depth()),
    ),
  ];
  M.Composite.add(engine.world, walls);
  lastWidth = width;
}
function spawn() {
  const kind = GameModeManager.roll(),
    power = powerIds.includes(kind) ? names[kind] : null,
    random = R.random;
  const special = kind >= 60;
  const small =
    mode === 5 ||
    eventIs(2) ||
    random() < (skin === 4 ? rules.chance.cloud : 0) + amount(4) / 100;
  const w = power
    ? 39
    : special
      ? B.rareSize[kind - 60]
      : (31 + random() * 10) *
        (mode === 4 || eventIs(3) ? 1.32 : small ? 0.72 : 1);
  const h = (w * cells[kind][4]) / cells[kind][3],
    px = 29 + 302 * random() - x;
  const opt = {
    frictionStatic: 2,
    frictionAir: 0.022,
    density: 0.001 * (B.weights[kind - 60] || 1),
  };
  const body =
    kind === 67
      ? M.Bodies.fromVertices(
          px,
          89,
          [
            [
              [0, -0.47],
              [0.35, -0.41],
              [0.44, 0.24],
              [0.26, 0.45],
              [-0.37, 0.4],
              [-0.43, -0.16],
            ].map(([x, y]) => ({ x: x * w, y: y * h })),
          ],
          opt,
        )
      : [0, 1, 3, 8, 10, 12, 16, 18, 21, 29, 38, 51, 60, 61, 66].includes(kind)
        ? M.Bodies.circle(px, 89, Math.min(w, h) * 0.412, opt)
        : M.Bodies.rectangle(px, 89, w * 0.81, h * 0.77, {
            ...opt,
            chamfer: { radius: w * 0.17 },
          });
  if (body.mass > rules.rareMass) M.Body.setMass(body, rules.rareMass);
  M.Body.setAngularVelocity(body, (random() - 0.5) * 0.032);
  drop = {
    power,
    kind,
    w,
    h,
    body,
    vx:
      (random() - 0.5) *
      (mode === 7 ? rules.drift : R.time < rules.early ? 32 : rules.drift),
    s: 1,
    delay: special ? rules.rareDelay : 0,
  };
  tune(drop);
  if (special) {
    sound.play("rare");
    R.toast = "피해도 안전 · " + names[kind];
    R.timer = 1.5;
  } else M.Composite.add(engine.world, body);
}
function remove(a) {
  M.Composite.remove(engine.world, a.body);
}
function receive() {
  if (drop.power) {
    remove(drop);
    label = give(drop.power);
    flash = 0.85;
    sound.play("pickup");
  } else {
    total++;
    if (drop.kind >= 60) special(drop);
    else {
      R.normal++;
      discover(0, normalIds.indexOf(drop.kind));
      R.charge = Math.min(B.skill, R.charge + 1 + amount(17) / 100);
      progress += 1 + amount(6) / 100;
    }
    const perfect = Math.abs(drop.body.position.x) < rules.perfect;
    combo++;
    maxCombo = Math.max(combo, maxCombo);
    const milestone = combo % rules.combo === 0;
    const factor = eventIs(7) ? 2 : 1,
      bonus = Math.round(
        5 * Math.min(B.maxMultiplier, factor * (1 + amount(12) / 100)),
      );
    score += (perfect ? 3 : 1) * factor + (milestone ? bonus : 0);
    pulse = 0.4;
    items.push(drop);
    label =
      (perfect ? "완벽! +" + 3 * factor : "잘했어요!") +
      (milestone ? " · " + combo + "콤보 +" + bonus : "");
    flash = 0.42;
    burst(x + drop.body.position.x, drop.body.position.y, 9);
    sound.play(perfect ? "perfect" : "catch");
    if (milestone) {
      sound.play("combo", 0.2);
      burst(x, 390, 22);
    }
    if (progress === 15) sound.play("charge", 0.44);
    if (progress >= B.fever) {
      progress = 0;
      R.fevers++;
      fever = rules.feverTime;
      score += rules.feverPoints;
      if (hp < 3) sound.play("heal", 0.7);
      hp = Math.min(3, hp + 1);
      burst(x, 370, 100);
      sound.play("fever", 0.36);
    }
  }
  drop = null;
  wait = rules.spawnWait;
  if (mode === 1 && R.normal >= R.upgrade.next()) R.upgrade.show();
  hud();
}

function miss() {
  if (mode === 3) shield = false;
  sound.play(shield ? "shield" : "miss");
  if (!shield) combo = 0;
  if (shield) {
    shield = false;
    label = "보호막!";
  } else {
    if (mode === 3) hp = 0;
    else if (![2, 8].includes(mode)) hp--;
    label = "놓쳤어요!";
  }
  flash = 0.8;
  if (hp <= 0) end();
}
["power", "reserve", "third"].forEach(
  (id, i) => ($(id).onclick = () => usePower(i)),
);
function usePower(index) {
  if (!active || !slots[index] || paused()) return;
  const p = slots.splice(index, 1)[0];
  R.used.push(p);
  const linked = chain > 0;
  if (linked) {
    score += rules.bonusChain;
    sound.play("combo", 0.2);
  }
  chain = slots.length ? rules.chainWindow : 0;
  if (p === "비우기") {
    R.stability.cancel();
    items.forEach(remove);
    items = [];
    lean = 0;
  } else if (p === "축소") {
    shrink(rules.shrink);
  } else if (p === "확장") {
    R.expand += rules.expand;
    BasketManager.update(0);
  } else if (p === "슬로우") slow = duration(rules.slow);
  else if (p === "안전망") R.net = duration(rules.net);
  else if (p === "자석") R.magnet = duration(rules.magnet);
  else shield = true;
  sound.play("use");
  if (p === "보호막") sound.play("shield", 0.2);
  label = p + (linked ? " 연계! +10" : "!");
  flash = 1;
  burst(x, 420, 35);
  hud();
}

// Basket coordinates. Free fall stays in screen space until contact.
function tick(dt) {
  updateRun(dt);
  if (!active) return;
  const old = x,
    prev = v;
  v +=
    (dir *
      heroes[selected].speed *
      Math.min(B.maxSpeed, (1 + amount(2) / 100) * R.mod[3]) -
      v) *
    dt *
    (skillOn(1) ? 15 : 10);
  x = Math.max(width / 2 + 3, Math.min(357 - width / 2, x + v * dt));
  if (x === old) v = 0;
  bounds();
  if (drop?.delay > 0) {
    drop.delay -= dt;
    if (drop.delay <= 0) M.Composite.add(engine.world, drop.body);
  }
  R.stability.tick(dt, (v - prev) / dt);

  for (const a of items) {
    const b = a.body;
    if (
      R.net &&
      Math.abs(b.position.x) > width * 0.4 &&
      b.velocity.x * b.position.x > 0
    )
      M.Body.setVelocity(b, { x: -b.velocity.x * 0.45, y: b.velocity.y });
    if (skillOn(2)) M.Body.setAngularVelocity(b, b.angularVelocity * 0.975);

    M.Body.applyForce(b, b.position, {
      x:
        ((-b.mass *
          Math.max(
            -0.00048,
            Math.min(0.00048, ((v - prev) / dt) * 0.00000018),
          )) /
          heroes[selected].stable) *
        R.mod[2] *
        (1 - amount(3) / 100) *
        (skillOn(2) ? rules.motion[0] : skillOn(0) ? rules.motion[1] : 1),
      y: 0,
    });
  }
  if (drop && !drop.hit) {
    const b = drop.body;
    M.Body.translate(b, { x: old - x, y: 0 });
    if (
      (x + b.position.x < 22 && drop.vx < 0) ||
      (x + b.position.x > 338 && drop.vx > 0)
    )
      drop.vx *= -1;
    const drift =
      drop.vx +
      (eventIs(4) ? Math.sin(R.time * 2) * 24 : 0) +
      (drop.kind === 64 ? Math.sin(R.time * 5) * 45 : 0) +
      (R.magnet && Math.abs(b.position.x) < 90 ? -b.position.x * 0.65 : 0);
    M.Body.setVelocity(b, {
      x:
        (x + b.position.x < 18
          ? Math.abs(drift)
          : x + b.position.x > 342
            ? -Math.abs(drift)
            : drift) / 60,
      y: fall() / 60,
    });
  }
  M.Engine.update(engine, dt * 1000);
  if (drop && drop.delay <= 0) {
    const b = drop.body,
      p = b.position;
    if (
      !drop.hit &&
      engine.pairs.list.some(
        (pair) => pair.isActive && (pair.bodyA === b || pair.bodyB === b),
      )
    ) {
      drop.hit = true;
      if (!drop.power) sound.impact(drop.kind);
      drop.elapsed = 0;
      M.Body.setVelocity(b, { x: b.velocity.x - v / 240, y: b.velocity.y });
    }
    if (
      (drop.hit && (drop.elapsed += dt) > rules.expire) ||
      p.y > floor + 25 ||
      x + p.x < -25 ||
      x + p.x > 385
    ) {
      const free = drop.kind >= 60 || (mode === 3 && drop.power);
      remove(drop);
      drop = null;
      wait = 0.3;
      if (!free) miss();
      if (!active) return;
      hud();
    } else if (
      drop.hit &&
      Math.abs(p.x) < width / 2 - 3 &&
      p.y < floor &&
      b.speed < 2.4
    )
      receive();
  } else if (!drop && !fever && (wait -= dt) <= 0) spawn();
  items = items.filter((a) => {
    const p = a.body.position;
    if (Math.abs(p.x) < width / 2 + 24 && p.y < floor + 22) return true;
    R.stability.cancel();
    remove(a);
    label = "쏟아졌어요!";
    combo = 0;
    sound.play("spill");
    hud();
    flash = 0.6;
    return false;
  });
  const carried = items.filter(
    (a) => Math.abs(a.body.position.x) < width / 2 && a.body.speed < 1.6,
  ).length;
  if (carried > peak) {
    if (target && active && peak <= target && carried > target) {
      recordTime = 1.2;
      sound.play("record", 0.28);
      burst(x, 375, 32);
    }
    peak = carried;
    const gap = target - peak;
    if (target && ([10, 5, 1].includes(gap) || gap < 0)) {
      R.record =
        gap === 10
          ? "최고 기록까지 10개"
          : gap === 5
            ? "BEST RECORD NEAR"
            : gap === 1
              ? "JUST ONE MORE"
              : "NEW RECORD " + peak;
      recordTime = 1.4;
    }
    hud();
  }
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
    p.life -= dt;
  }
  for (let i = particles.length - 1; i >= 0; i--)
    if (particles[i].life <= 0) pool.push(particles.splice(i, 1)[0]);
  pulse = Math.max(0, pulse - dt);
  recordTime = Math.max(0, recordTime - dt);
  if (chain > 0) {
    chain = Math.max(0, chain - dt);
    if (!chain) hud();
  }
  flash = Math.max(0, flash - dt);
  slow = Math.max(0, slow - dt);
  fever = Math.max(0, fever - dt);
}
function renderItem(a) {
  const [key, ...clip] = cells[a.kind],
    b = a.body;
  g.save();
  g.translate(b.position.x, b.position.y);
  g.rotate(b.angle);
  g.scale(a.s, a.s);
  g.shadowColor = a.power || a.kind >= 60 ? "#ffce00" : "#472e2377";
  g.shadowBlur = a.power || a.kind >= 60 ? 24 : 6;
  g.shadowOffsetY = 3;
  g.drawImage(art[key], ...clip, -a.w / 2, -a.h / 2, a.w, a.h);
  g.restore();
}
function draw(t) {
  g.drawImage(art.street, 0, 0, 360, 540);
  g.fillStyle = "#fff8ec30";
  g.fillRect(0, 0, 360, 540);
  if (shield) oval(x, 464, width * 0.53, 65, "#65ddff66");
  if (!db.reduced && pulse > 0) {
    g.save();
    g.globalAlpha = pulse * 2;
    g.strokeStyle = "#ffed95";
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(
      x,
      409,
      width * 0.5 + (0.4 - Math.min(0.4, pulse)) * 55,
      14 + (0.4 - Math.min(0.4, pulse)) * 40,
      0,
      0,
      Math.PI * 2,
    );
    g.stroke();
    g.restore();
  }
  oval(x, 516, 37, 6, "#67372055");
  g.save();
  g.translate(x, 469 - Math.abs((Math.sin(db.reduced ? 0 : t / 61) * v) / 85));
  g.rotate(v / 4500);
  heroArt(
    selected,
    fever || pulse || recordTime
      ? 2
      : R.stability.stage || hp <= 1 || Math.abs(v) > 250
        ? 1
        : 0,
  );
  g.restore();
  g.save();
  g.translate(x, 0);
  BasketManager.draw(g, false, skin, width + 8, depth() + 5);
  items.forEach(renderItem);
  if (drop && drop.delay <= 0) renderItem(drop);
  BasketManager.draw(g, true, skin, width + 8, depth() * 0.62);
  g.restore();
  box(10, 8, 340, 46, 14, "#fff9eaf2");

  box(20, 16, 320, 10, 5, "#d4dfcb");
  if (progress || fever)
    box(
      20,
      16,
      320 * (fever ? 1 : Math.min(progress, 20) / 20),
      10,
      5,
      "#e7b64d",
    );
  g.fillStyle = "#254b39";
  g.textAlign = "center";
  g.font = "bold 13px system-ui";
  drawStatus(t);
  for (const p of particles) {
    g.globalAlpha = Math.min(1, p.life);
    g.fillStyle = p.color;
    if (p.star) g.fillText("★", p.x, p.y);
    else g.fillRect(p.x, p.y, 5, 5);
  }
  g.globalAlpha = 1;
  if (fever) {
    g.strokeStyle = "#e7b64d";
    g.lineWidth = 7;
    g.strokeRect(4, 4, 352, 532);
  }
}

function paused() {
  return $("mixer").open || $("level").open || document.hidden;
}
function frame(t) {
  if (active && !paused()) {
    clock += Math.min(0.06, (t - last) / 1000);
    while (active && !paused() && clock >= 1 / 120) {
      tick(1 / 120);
      clock -= 1 / 120;
    }
  }
  last = t;
  if (!$("gamepage").hidden && !document.hidden && (!paused() || R.redraw)) {
    draw(t);
    R.redraw = false;
  }
  requestAnimationFrame(frame);
}
setup();
init().catch(() => {
  $("play").textContent = "이미지 로딩 실패 · 새로고침";
});

$("play").onclick = $("retry").onclick = reset;
$("homebtn").onclick = home;
for (const [id, d] of [
  ["left", -1],
  ["right", 1],
]) {
  const b = $(id);
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    dir = d;
  };
  b.onpointerup =
    b.onpointercancel =
    b.onlostpointercapture =
      () => {
        if (dir === d) dir = 0;
      };
}
addEventListener("keydown", (e) => {
  if (paused() || e.target.tagName === "INPUT") return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    dir = e.key === "ArrowLeft" ? -1 : 1;
  }
});
addEventListener("keyup", (e) => {
  if (e.key.startsWith("Arrow")) dir = 0;
});
addEventListener("blur", () => (dir = 0));
let installPrompt;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  $("install").hidden = false;
});
$("install").onclick = async () => {
  if (installPrompt) {
    await installPrompt.prompt();
    installPrompt = null;
    $("install").hidden = true;
  }
};
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(console.warn);
home();
requestAnimationFrame(frame);
