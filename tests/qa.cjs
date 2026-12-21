const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const url = process.argv[2] || "http://localhost:8080/";
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      ...(process.env.PROXY_CERT ? ["--ignore-certificate-errors"] : []),
    ],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("response", (res) => {
      if (res.status() >= 400) errors.push(res.url());
    });
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.removeItem("ddang-v12");
      localStorage.setItem(
        "ddang-rank-v1rc",
        JSON.stringify([{ hero: "미오", total: 12, peak: 9, score: 32 }]),
      );
    });
    await page.reload();
    const run = (fn) => page.evaluate(fn);
    await page.waitForFunction(() => !document.querySelector("#play").disabled);
    assert.equal(await run(() => db.ranks[0][0].peak), 9);
    assert.equal(
      await run(() => document.querySelectorAll("#mode option").length),
      4,
    );
    console.log(await page.locator("footer").innerText());
    if (process.env.SHOTS)
      await page.screenshot({ path: "/workspace/home12.png", fullPage: true });
    await page.tap("#play");
    await page.waitForFunction(() => sound.ctx?.state === "running");

    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(200);
    await page.keyboard.up("ArrowRight");
    assert.ok(await run(() => x > 185));
    await page.tap("#mix");
    const time = await run(() => R.time);
    await page.waitForTimeout(220);
    assert.equal(await run(() => R.time), time);
    await page.tap("#mute");
    assert.ok(await run(() => sound.settings.muted));
    await page.tap("#mute");
    await page.tap("#closeMix");
    console.log(
      await run(() => {
        window.ok = (cond, msg) => {
          if (!cond) throw Error(msg);
        };
        window.forceKind = (k) => {
          const fn = GameModeManager.roll;
          GameModeManager.roll = () => k;
          spawn();
          GameModeManager.roll = fn;
        };
        reset();
        let seed = 42;
        R.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        for (let j = 0; j < 10; j++) {
          if (!drop) forceKind([25, 29, 27, 26, 16, 0, 45, 5, 33, 21][j]);
          drop.vx = 0;
          M.Body.setPosition(drop.body, { x: ((j % 3) - 1) * 33, y: 89 });
          for (let i = 0; i < 560 && drop; i++) tick(1 / 120);
          ok(!drop && total === j + 1, "natural stacking " + j);
          if (!j) ok(items[0].body.position.x < -20, "forced center");
        }
        ok(R.recipes.length, "combos");
        return [R.level, R.recipes, peak, sound.ctx.state];
      }),
    );
    assert.equal(await page.locator("#choices button").count(), 3);
    if (process.env.SHOTS)
      await page.screenshot({ path: "/workspace/cards12.png" });
    const t = await run(() => R.time);
    await page.waitForTimeout(150);
    assert.equal(await run(() => R.time), t);
    await page.tap("#choices button:first-child");
    await page.waitForFunction(() => !document.getElementById("level").open);
    await page.waitForTimeout(300);
    assert.ok((await run(() => R.time)) > t);
    if (process.env.SHOTS)
      await page.screenshot({ path: "/workspace/game12.png" });
    console.log(
      await run(() => {
        reset();
        forceKind(0);
        receive();
        end();
        $("result").close();
        for (let i = 0; i < 20; i++) {
          reset();
          forceKind(1);
          receive();
          for (let j = 0; j < (+upgradesData[i][2] || 1); j++)
            R.upgrade.apply(i);
          if (+upgradesData[i][2]) ok(!R.upgrade.choices().includes(i), "cap");
          ok(new Set(R.upgrade.choices()).size === 3, "distinct");
        }
        for (let i = 0; i < 12; i++) {
          reset();
          R.event.pending = i;
          R.event.next = 0.001;
          R.event.tick(0.01);
          ok(eventIs(i), "event");
          R.event.tick(11);
          ok(R.event.id === -1, "expire");
        }
        for (let i = 0; i < 10; i++) {
          reset();
          forceKind(i + 60);
          const first = drop;
          first.vx = 0;
          M.Body.setPosition(first.body, { x: 0, y: 89 });
          for (let j = 0; j < 550 && drop; j++) tick(1 / 120);
          ok(R.special === 1 && items[0] === first, "special " + i);
          reset();
          forceKind(60 + i);
          drop.vx = 0;
          M.Body.setPosition(drop.body, { x: -132, y: 89 });
          for (let j = 0; j < 550 && drop; j++) tick(1 / 120);
          ok(!drop && hp === 3 && !total, "avoid " + i);
        }
        for (const [i, ids] of recipeIds.entries()) {
          reset();
          items = (i === 14 ? normalIds.slice(0, 10) : ids).map((k) => ({
            kind: [k].flat()[0],
            body: M.Bodies.circle(0, 350, 10),
          }));
          R.synergy.scan();
          const once = score;
          R.synergy.scan();
          ok(
            once === score && R.recipes.includes(recipesData[i][0]),
            "recipe " + i,
          );
        }
        reset();
        total = 6;
        items = [0, 1, 2, 3].map((i) => ({
          kind: i,
          body: M.Bodies.rectangle(68, 320, 30, 25),
        }));
        for (const a of items) M.Body.setVelocity(a.body, { x: 5, y: 0 });
        const danger = () => {
          for (let j = 0; j < 70; j++) R.stability.tick(0.01, 4200);
        };
        const safe = () => {
          for (let j = 0; j < 180; j++) R.stability.tick(0.01, 0);
        };
        danger();
        ok(R.stability.stage >= 3, "risk");
        for (const a of items) {
          M.Body.setPosition(a.body, { x: 0, y: 390 });
          M.Body.setVelocity(a.body, { x: 0, y: 0 });
        }
        safe();
        safe();
        ok(R.saves === 1 && score === 20, "save");
        for (selected = 0; selected < 3; selected++) {
          reset();
          R.charge = 25;
          activate();
          const dur = R.skill;
          activate();
          ok(dur === B.skillTime[selected] && R.skills === 1, "skill");
          give("슬로우");
          give("확장");
          give("보호막");
          usePower(1);
          usePower(0);
          ok(slow && R.skill && R.expand === 26 && score === 10, "stack");
          for (let i = 0; i < 1560; i++) updateRun(1 / 120);
          ok(!R.skill && Math.abs(width - baseWidth()) < 0.1, "restore");
        }
        selected = 0;
        reset();
        const seedRun = () => {
          mode = 7;
          reset();
          return Array.from({ length: 40 }, () =>
            GameModeManager.roll(),
          ).join();
        };
        ok(seedRun() === seedRun(), "seed");
        mode = 8;
        reset();
        const before = JSON.stringify(db.ranks);
        end();
        $("result").close();
        ok(before === JSON.stringify(db.ranks), "practice");
        mode = 2;
        ranking = [];
        personal = {};
        reset();
        R.time = 59.999;
        tick(0.01);
        ok(!active && db.ranks[2].length === 1, "timer");
        $("result").close();
        mode = 1;
        ranking = [];
        personal = {};
        reset();
        return "PASS upgrades, events, specials, recipes, risk, skills, daily, practice, timed";
      }),
    );
    await run(() => {
      mode = 0;
      reset();
      hp = 2;
      for (let i = 0; i < 25; i++) {
        forceKind(1);
        receive();
        if (i === 18) ok(!fever, "early fever");
        if (i === 19) ok(fever && hp === 3, "heart");
      }
      ok(R.charge === 25 && maxCombo === 25 && R.level === 1, "classic");
      mode = 3;
      reset();
      miss();
      ok(!active, "perfect");
      $("result").close();
      mode = 6;
      reset();
      total = 12;
      for (let j = 0; j < 100; j++)
        ok(!powerIds.includes(GameModeManager.roll()), "item ban");
      mode = 4;
      reset();
      forceKind(1);
      ok(drop.w > 40, "large");
      mode = 5;
      reset();
      forceKind(1);
      ok(drop.w < 30, "mini");
      mode = 1;
      ranking = db.ranks[1] || [];
      personal = db.personal[1] || {};
      reset();
      R.charge = 25;
      activate();
      R.event.id = 4;
      R.event.left = 3;
      slow = 4;
    });
    await page.tap("#mix");
    const snapshot = () => run(() => [R.skill, R.event.left, slow]);
    const freeze = await snapshot();
    await page.waitForTimeout(200);
    assert.deepEqual(await snapshot(), freeze);
    await page.tap("#closeMix");
    await run(() => reset());
    for (let i = 0; i < 10; i++) {
      await run(() => {
        miss();
        miss();
        miss();
      });
      await page.tap("#again");
      assert.ok(
        await run(
          () =>
            active &&
            !items.length &&
            !R.picks.length &&
            M.Composite.allBodies(engine.world).length <= 4,
        ),
      );
    }
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1440, 900],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      const box = await page.locator("#homebtn").boundingBox();
      assert.ok(
        box.y + box.height <= height && box.x + box.width <= width,
        JSON.stringify(box),
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    console.log(
      "FPS",
      await run(
        () =>
          new Promise((resolve) => {
            let start = performance.now(),
              n = 0;
            function frame(t) {
              if (t - start > 1800)
                resolve(((1000 * n) / (t - start)).toFixed(1));
              else {
                n++;
                requestAnimationFrame(frame);
              }
            }
            requestAnimationFrame(frame);
          }),
      ),
    );
    await page.tap("#homebtn");
    await page.tap("#back");
    await page.tap("#book");
    for (let i = 0; i < 7; i++) await page.selectOption("#category", String(i));
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await page.context().setOffline(true);
    await page.reload();
    await page.tap("#play");
    assert.ok(
      await run(() => active && db.book["6:0"] && db.ranks[0][0].peak === 9),
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS 10 retries, viewports, catalog, offline, storage, zero console or HTTP errors",
    );
  } finally {
    await browser.close();
  }
})();
