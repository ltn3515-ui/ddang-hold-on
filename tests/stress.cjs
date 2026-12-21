const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const session = await p.context().newCDPSession(p);
    await p.goto("http://localhost:8080/");
    await p.waitForFunction(() => !document.querySelector("#play").disabled);
    await p.evaluate(() => {
      localStorage.setItem("ddang-v12", "broken");
    });
    await p.reload();
    await p.click("#play");
    assert.ok(
      await p.evaluate(() =>
        Object.keys(localStorage).some((k) =>
          k.startsWith("ddang-v12.backup."),
        ),
      ),
    );
    const heap = async () => {
      await p.waitForTimeout(700);
      await session.send("HeapProfiler.collectGarbage");
      return (await session.send("Runtime.getHeapUsage")).usedSize;
    };
    console.log(
      await p.evaluate(() => {
        sound.set("muted", true);
        const seed = () => {
          let a = 918;
          return () =>
            (a = (Math.imul(1664525, a) + 1013904223) >>> 0) / 4294967296;
        };
        window.sim = (basket, build = [], count = 15) => {
          mode = 8;
          skin = basket;
          reset();
          R.random = seed();
          build.forEach((i) => R.upgrade.apply(i));
          R.event.next = 1e6;
          for (let i = 0; i < count; i++) {
            if (!drop) spawn();
            if (drop.power) {
              remove(drop);
              drop = null;
              continue;
            }
            drop.vx = 0;
            M.Body.setPosition(drop.body, { x: ((i % 3) - 1) * 31, y: 89 });
            for (let j = 0; j < 650 && drop; j++) tick(1 / 120);
            if (
              drop ||
              !Number.isFinite(width) ||
              M.Composite.allBodies(engine.world).length !== items.length + 3
            )
              throw Error("body leak or stall");
          }
          if (
            Math.abs(walls[2].position.x - width / 2) > 0.01 ||
            Math.abs(walls[1].bounds.max.y - walls[1].bounds.min.y - depth()) >
              0.1
          )
            throw Error("bounds");
          draw(200);
          return peak;
        };
        return {
          baskets: basketsData.map((_, i) => sim(i)),
          builds: [
            [],
            [0, 1],
            [3, 10],
            [2, 19],
            [7, 11],
            [12, 15],
            [5, 18],
          ].map((ids) => sim(0, ids)),
        };
      }),
    );
    const before = await heap();
    for (let j = 0; j < 3; j++)
      await p.evaluate(() => {
        for (let i = 0; i < 10; i++) sim(i % 8, [], 5);
      });
    const after = await heap();
    console.log({ before, after, delta: after - before });
    await p.evaluate(() => {
      sim(0);
      R.event.next = 1e5;
    });
    console.log(
      "loaded",
      await p.evaluate(
        () =>
          new Promise((resolve) => {
            const n = items.length,
              start = performance.now();
            let frames = 0;
            function measure(t) {
              frames++;
              if (t - start >= 3000)
                resolve({
                  items: n,
                  fps: ((frames * 1000) / (t - start)).toFixed(1),
                });
              else requestAnimationFrame(measure);
            }
            requestAnimationFrame(measure);
          }),
      ),
    );
  } finally {
    await browser.close();
  }
})();
