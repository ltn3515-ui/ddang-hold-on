const $ = (id) => document.getElementById(id),
  c = $("game");
let g = c.getContext("2d"),
  fever = 0,
  combo = 0,
  maxCombo = 0,
  target = 0,
  recordTime = 0,
  reserve = null,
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
  $("mix").textContent = sound.settings.muted ? "×" : "♫";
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
const heroes = [
  { name: "땡구", type: "힘 · 넓은 바구니", w: 126, speed: 285, stable: 1 },
  { name: "미오", type: "민첩 · 빠른 이동", w: 100, speed: 385, stable: 1 },
  {
    name: "뭉치",
    type: "균형 · 안정적 운반",
    w: 112,
    speed: 325,
    stable: 1.65,
  },
];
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
  held = null,
  slow = 0,
  shield = false,
  wait = 0,
  last = 0,
  flash = 0,
  label = "",
  particles = [],
  lean = 0,
  ranking = [];
try {
  ranking = JSON.parse(localStorage.getItem("ddang-rank-v1rc") || "[]");
} catch {}
if (!Array.isArray(ranking)) ranking = [];
let personal = {};
try {
  personal =
    JSON.parse(localStorage.getItem("ddang-personal-v11") || "{}") || {};
} catch {}
function refreshPersonal() {
  for (const r of ranking)
    personal[r.hero] = Math.max(personal[r.hero] || 0, r.peak);
  document.querySelectorAll(".card .pb").forEach((el, i) => {
    el.textContent = "최고 " + (personal[heroes[i].name] || 0) + "개";
  });
}
const powers = ["비우기", "축소", "확장", "슬로우", "보호막"];
function home() {
  sound.change("home");
  refreshPersonal();
  active = false;
  dir = 0;
  $("home").hidden = false;
  $("gamepage").hidden = true;
  $("rank").replaceChildren();
  if (!ranking.length) $("rank").textContent = "첫 기록에 도전하세요!";
  ranking.slice(0, 10).forEach((r, i) => {
    const row = document.createElement("div");
    row.textContent =
      i + 1 + "위 · " + r.hero + " · " + r.total + "개 / 최대 " + r.peak + "개";
    const b = document.createElement("b");
    b.textContent = r.score + "점";
    row.append(b);
    $("rank").append(row);
  });
}
function hud() {
  $("reserve").hidden = !reserve;
  $("reserve").disabled = !active;
  $("reserve").textContent = reserve || "";
  if (active)
    $("hint").textContent =
      chain > 0
        ? "연계 기회 · 4초 안에 다음 아이템을 사용하면 +10점"
        : "최고 " +
          target +
          "개 · " +
          (peak > target
            ? "신기록!"
            : "신기록까지 " + (target + 1 - peak) + "개") +
          " · " +
          combo +
          "콤보";

  $("score").textContent = "받은 물건 " + total + "개";
  $("best").textContent = "최대 " + peak + "개";
  $("hp").textContent = "♥".repeat(hp) + "♡".repeat(3 - hp);
  $("power").disabled = !active || !held;
  $("power").textContent = held ? "사용 · " + held : "아이템 없음";
}
function reset() {
  sound.unlock();
  sound.change("play");
  sound.play("start");
  combo = maxCombo = pulse = chain = recordTime = 0;
  reserve = null;
  target = ranking[0]?.peak || 0;
  clearWorld();
  active = true;
  x = 180;
  v = dir = 0;
  width = heroes[selected].w;
  items = [];
  drop = null;
  total = peak = score = progress = 0;
  hp = 3;
  held = null;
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
  sound.change("end");
  sound.play("end", 0.12);

  active = false;
  dir = 0;
  ranking.push({ hero: heroes[selected].name, total, peak, score });
  refreshPersonal();
  try {
    localStorage.setItem("ddang-personal-v11", JSON.stringify(personal));
  } catch {}
  ranking.sort(
    (a, b) => b.peak - a.peak || b.total - a.total || b.score - a.score,
  );
  ranking = ranking.slice(0, 10);
  try {
    localStorage.setItem("ddang-rank-v1rc", JSON.stringify(ranking));
  } catch {}
  $("retry").hidden = false;
  $("hint").textContent =
    (peak > target ? "신기록! " : "게임 종료 · ") +
    "최고 " +
    maxCombo +
    "콤보 · " +
    total +
    "개 획득 / 최대 " +
    peak +
    "개 / " +
    score +
    "점";
  hud();
}
function burst(px, py, n) {
  for (let i = 0; i < n; i++)
    particles.push({
      x: px,
      y: py,
      vx: (Math.random() - 0.5) * 280,
      vy: -Math.random() * 220,
      life: 0.4 + Math.random() * 0.7,
      color: colors[i % 6],
    });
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
cells[35][3] = 297;
cells[36][1] = 313;
cells[36][3] = 254;
function heroArt(i, row = 0) {
  g.drawImage(art.cast, 62 + i * 396, row * 418, 340, 415, -40, -49, 80, 98);
}
async function init() {
  const loaded = Promise.all(
    ["street", "cast", "rear", "front", "fruit", "goods"].map(async (k) => {
      const img = (art[k] = new Image());
      img.src = k + ".webp";
      await img.decode();
    }),
  );
  c.width = 900;
  c.height = 1350;
  g.scale(2.5, 2.5);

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
  $("play").disabled = false;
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
    ...[-1, 1].map((d) => wall((d * width) / 2, floor - 15, 7, 36)),
  ];
  M.Composite.add(engine.world, walls);
  lastWidth = width;
}
function spawn() {
  const power =
    total >= 3 && Math.random() < 0.2
      ? powers[Math.floor(Math.random() * 5)]
      : null;
  const kind = power
    ? 40 + powers.indexOf(power)
    : Math.floor(Math.random() * 40);
  const w = power ? 39 : 31 + Math.random() * 10,
    h = (w * cells[kind][4]) / cells[kind][3];
  const px = 25 + 310 * Math.random() - x;
  const opt = {
    friction: 0.77,
    frictionStatic: 2,
    restitution: 0.045,
    frictionAir: 0.022,
  };
  const body = [0, 1, 3, 8, 10, 12, 16, 18, 21, 29, 38].includes(kind)
    ? M.Bodies.circle(px, 89, Math.min(w, h) * 0.412, opt)
    : M.Bodies.rectangle(px, 89, w * 0.81, h * 0.77, {
        ...opt,
        chamfer: { radius: w * 0.17 },
      });
  M.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.032);
  M.Composite.add(engine.world, body);
  drop = { power, kind, w, h, body, vx: Math.random() * 56 - 28, s: 1 };
}
function remove(a) {
  M.Composite.remove(engine.world, a.body);
}
function receive() {
  if (drop.power) {
    remove(drop);
    if (!held) {
      held = drop.power;
      label = held + " 획득";
    } else if (!reserve && held !== drop.power) {
      reserve = drop.power;
      label = reserve + " 획득 · 연계 가능";
    } else {
      score += 3;
      label = "보너스 +3";
    }
    flash = 0.85;
    sound.play("pickup");
  } else {
    total++;
    progress++;
    const perfect = Math.abs(drop.body.position.x) < 12;
    combo++;
    maxCombo = Math.max(combo, maxCombo);
    const milestone = combo % 5 === 0;
    score += (perfect ? 3 : 1) + (milestone ? 5 : 0);
    pulse = 0.4;
    items.push(drop);
    label =
      (perfect ? "완벽! +3" : "잘했어요!") +
      (milestone ? " · " + combo + "콤보 +5" : "");
    flash = 0.42;
    burst(x + drop.body.position.x, drop.body.position.y, 9);
    sound.play(perfect ? "perfect" : "catch");
    if (milestone) {
      sound.play("combo", 0.2);
      burst(x, 390, 22);
    }
    if (progress === 15) sound.play("charge", 0.44);
    if (progress === 20) {
      progress = 0;
      fever = 2;
      score += 50;
      if (hp < 3) sound.play("heal", 0.7);
      hp = Math.min(3, hp + 1);
      burst(x, 370, 100);
      sound.play("fever", 0.36);
    }
  }
  drop = null;
  wait = 0.35;
  hud();
}

function miss() {
  sound.play(shield ? "shield" : "miss");
  if (!shield) combo = 0;
  if (shield) {
    shield = false;
    label = "보호막!";
  } else {
    hp--;
    label = "놓쳤어요!";
  }
  flash = 0.8;
  if (hp <= 0) end();
}
$("power").onclick = () => usePower(false);
$("reserve").onclick = () => usePower(true);
function usePower(second) {
  const p = second ? reserve : held;
  if (!active || !p) return;
  if (!second) held = reserve;
  reserve = null;
  const linked = chain > 0;
  if (linked) {
    score += 10;
    sound.play("combo", 0.2);
  }
  chain = held ? 4 : 0;
  if (p === "비우기") {
    items.forEach(remove);
    items = [];
    lean = 0;
  } else if (p === "축소") {
    items.forEach((a) => {
      if (a.s > 0.5) {
        M.Body.scale(a.body, 0.7, 0.7);
        a.s *= 0.7;
      }
    });
  } else if (p === "확장") {
    width = Math.min(180, width + 26);
  } else if (p === "슬로우") slow = 6;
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
  const old = x,
    prev = v;
  v += (dir * heroes[selected].speed - v) * dt * 10;
  x = Math.max(width / 2 + 3, Math.min(357 - width / 2, x + v * dt));
  if (x === old) v = 0;
  bounds();
  for (const a of items) {
    const b = a.body;
    M.Body.applyForce(b, b.position, {
      x:
        (-b.mass *
          Math.max(
            -0.00048,
            Math.min(0.00048, ((v - prev) / dt) * 0.00000018),
          )) /
        heroes[selected].stable,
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
    M.Body.setVelocity(b, {
      x: drop.vx / 60,
      y: (Math.min(295, 145 + total * 2) * (slow ? 0.5 : 1)) / 60,
    });
  }
  M.Engine.update(engine, dt * 1000);
  if (drop) {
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
      (drop.hit && (drop.elapsed += dt) > 3) ||
      p.y > floor + 25 ||
      x + p.x < -25 ||
      x + p.x > 385
    ) {
      remove(drop);
      drop = null;
      wait = 0.3;
      miss();
      hud();
    } else if (
      drop.hit &&
      Math.abs(p.x) < width / 2 - 3 &&
      p.y < floor &&
      b.speed < 2.4
    )
      receive();
  } else if (!fever && (wait -= dt) <= 0) spawn();
  items = items.filter((a) => {
    const p = a.body.position;
    if (Math.abs(p.x) < width / 2 + 24 && p.y < floor + 22) return true;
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
    if (active && peak <= target && carried > target) {
      recordTime = 1.2;
      sound.play("record", 0.28);
      burst(x, 375, 32);
    }
    peak = carried;
    hud();
  }
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
    p.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0);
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
  g.shadowColor = a.power ? "#ffce00" : "#472e2377";
  g.shadowBlur = a.power ? 24 : 6;
  g.shadowOffsetY = 3;
  g.drawImage(art[key], ...clip, -a.w / 2, -a.h / 2, a.w, a.h);
  g.restore();
}
function draw(t) {
  g.drawImage(art.street, 0, 0, 360, 540);
  g.fillStyle = "#fff8ec30";
  g.fillRect(0, 0, 360, 540);
  if (shield) oval(x, 464, width * 0.53, 65, "#65ddff66");
  if (pulse > 0) {
    g.save();
    g.globalAlpha = pulse * 2;
    g.strokeStyle = "#ffed95";
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(
      x,
      409,
      width * 0.5 + (0.4 - pulse) * 55,
      14 + (0.4 - pulse) * 40,
      0,
      0,
      Math.PI * 2,
    );
    g.stroke();
    g.restore();
  }
  oval(x, 516, 37, 6, "#67372055");
  g.save();
  g.translate(x, 469 - Math.abs((Math.sin(t / 61) * v) / 85));
  g.rotate(v / 4500);
  heroArt(
    selected,
    fever || pulse || recordTime ? 2 : hp <= 1 || Math.abs(v) > 250 ? 1 : 0,
  );
  g.restore();
  g.save();
  g.translate(x, 0);
  g.drawImage(art.rear, -width / 2 - 4, floor - 37, width + 8, 41);
  items.forEach(renderItem);
  if (drop) renderItem(drop);
  g.drawImage(art.front, -width / 2 - 4, floor - 18, width + 8, 24);
  g.restore();
  box(10, 8, 340, 46, 14, "#fff9eaf2");

  box(20, 16, 320, 10, 5, "#d4dfcb");
  if (progress || fever)
    box(20, 16, 320 * (fever ? 1 : progress / 20), 10, 5, "#e7b64d");
  g.fillStyle = "#254b39";
  g.textAlign = "center";
  g.font = "bold 13px system-ui";
  g.fillText(
    "FEVER " +
      (fever ? 20 : progress) +
      "/20 · 바구니 " +
      items.length +
      "개 · " +
      (shield
        ? "보호막 ON"
        : slow
          ? "SLOW"
          : "LV " + (1 + Math.floor(total / 10))),
    180,
    45,
  );
  g.font = "bold 20px system-ui";
  g.strokeStyle = "#fff8e6";
  g.lineWidth = 5;
  const msg = !active
    ? peak > target
      ? "신기록! " + peak + "개"
      : "GAME OVER"
    : fever
      ? "FEVER +50!"
      : flash
        ? label
        : recordTime
          ? "신기록! " + peak + "개"
          : "";
  if (chain > 0) box(20, 30, (320 * chain) / 4, 3, 1, "#a35bb7");
  g.strokeText(msg, 180, 74);
  g.fillText(msg, 180, 74);
  for (const p of particles) {
    g.globalAlpha = Math.min(1, p.life);
    g.fillStyle = p.color;
    g.fillRect(p.x, p.y, 5, 5);
  }
  g.globalAlpha = 1;
  if (fever) {
    g.strokeStyle = "#e7b64d";
    g.lineWidth = 7;
    g.strokeRect(4, 4, 352, 532);
  }
}

function frame(t) {
  if (active && !$("mixer").open && !document.hidden) {
    clock += Math.min(0.06, (t - last) / 1000);
    while (active && clock >= 1 / 120) {
      tick(1 / 120);
      clock -= 1 / 120;
    }
  }
  last = t;
  if (!$("gamepage").hidden) draw(t);
  requestAnimationFrame(frame);
}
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
  if ($("mixer").open || e.target.tagName === "INPUT") return;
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
