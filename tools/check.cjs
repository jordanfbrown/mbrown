// Run from the project directory with Playwright installed and Chrome available.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
async function check() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("requestfailed", (r) => errors.push(r.url().slice(0, 80)));
    const start = pathToFileURL("index.html").href;
    await p.goto(start);
    const click = (name) => p.click('[data-action="' + name + '"]');
    const waitForArt = () => p.waitForSelector("canvas[aria-busy=false]");
    await waitForArt();
    await p.mouse.click(720, 450);
    await p.waitForSelector(".inspection[open]");
    await click("zoom");
    assert(await p.locator(".image-area.zoom").count());
    await click("later");
    assert.equal(await p.textContent(".description h2"), "Attraction");
    await p.click('.inspection [data-action="collection"]');
    assert(await p.isVisible("details[open] .prose"));
    await p.click("button.back");
    assert.equal(await p.textContent(".description h2"), "Attraction");
    await click("locate");
    await p.waitForTimeout(150);
    await p.keyboard.press("e");
    assert.equal(await p.textContent(".description h2"), "Attraction");
    await p.keyboard.press("Escape");
    await click("rooms");
    await p.locator(".room-list a").nth(3).click();
    await waitForArt();
    await p.waitForTimeout(700);
    assert.equal((await p.textContent("h1")).trim(), "LeafLines");
    await click("collection");
    assert.equal(await p.locator("[data-inspect]").count(), 67);
    await p.keyboard.press("Escape");
    const projects = await p.evaluate(() => series.map((s) => s.id));
    let total = 0;
    for (const id of projects) {
      await p.goto(start + "#room/" + id);
      await p.waitForFunction((id) => active?.id === id, id);
      await waitForArt();
      await p.waitForTimeout(550);
      const count = await p.evaluate(async () => {
        const notes = viewNotes[active.id];
        const stories = artworkStories[active.id] ?? {};
        for (const [file, text] of Object.entries(stories)) {
          if (!notes[file] || !text.trim() || text === notes[file])
            throw Error("Invalid artwork story for " + file);
        }
        if (Object.keys(notes).length !== active.works.length)
          throw Error(active.name);
        for (const [i, work] of active.works.entries()) {
          if (!notes[work.file]?.trim()) throw Error(work.title);
          exhibition.approach(i);
          await new Promise(requestAnimationFrame);
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "e" }));
          if (!viewer.open || slide !== i)
            throw Error("Cannot select " + work.title);
          const image = viewer.querySelector(".image-area img");
          if (image.alt !== notes[work.file])
            throw Error("Wrong alt text for " + work.title);
          if (
            viewer.querySelector(".description h2").textContent !== work.title ||
            viewer.querySelector(".description p")?.textContent !== stories[work.file]
          )
            throw Error("Unexpected label for " + work.title);
          await image.decode();
          viewer.close();
        }
        return active.works.length;
      });
      total += count;
      // Count frames during continuous camera motion, excluding loading.
      await p.keyboard.down("ArrowRight");
      const fps = await p.evaluate(
        () =>
          new Promise((resolve) => {
            let start,
              frames = 0;
            function next(now) {
              if (start === undefined) start = now;
              else frames++;
              if (now - start >= 2000) resolve((1000 * frames) / (now - start));
              else requestAnimationFrame(next);
            }
            requestAnimationFrame(next);
          }),
      );
      await p.keyboard.up("ArrowRight");
      console.log(id, count, fps.toFixed(1) + " FPS");
    }
    assert.equal(total, 462);
    for (const route of [
      "books",
      "journal",
      "about",
      "galleries",
      "nightblooms",
      "contact",
      "home",
    ]) {
      await p.goto(start + "#" + route);
      await p.waitForTimeout(200);
      assert(await p.locator("main h1").count());
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
