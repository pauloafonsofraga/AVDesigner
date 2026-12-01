import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { cableTypeSelectionFixture } from "../fixtures/cable-type-selection.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.AVDESIGNER_PLAYWRIGHT_PATH || "playwright");
const base = new URL(process.env.AVDESIGNER_BASE_URL || "http://127.0.0.1:8960");
assert.ok(["127.0.0.1", "localhost"].includes(base.hostname));
const browser = await chromium.launch({ headless: true, executablePath: process.env.AVDESIGNER_CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const p = (x, y) => ({ x, y });
const fixture = (x = 781) => {
  const project = cableTypeSelectionFixture();
  project.wireMode = "orthogonal";
  Object.assign(project.devices[1], { x, y: 160 });
  project.connections = [];
  return project;
};

try {
  const ctx = await browser.newContext({ viewport: { width: 2080, height: 1180 }, acceptDownloads: true });
  await ctx.route("**/*", route => new URL(route.request().url()).origin === base.origin &&
    route.request().method() === "GET" ? route.continue() : route.abort());
  await ctx.route("**/account-config.json", route => route.fulfill({ json: { configured: false } }));
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  await page.addInitScript(() => { window.showSaveFilePicker = undefined; });
  await page.goto(base.href);
  await page.waitForFunction(() => typeof activeEngineBridge === "function" && activeEngineBridge()?.ready && localUserSettingsLoaded);
  const load = async project => {
    const buffer = Buffer.isBuffer(project) ? project : Buffer.from(JSON.stringify(project));
    await page.locator("#fileInput").setInputFiles({ name: "auto-routing.avd", mimeType: "application/json", buffer });
    await page.waitForFunction(() => activeEngineBridge()?.ready);
    await page.evaluate(() => activeEngineBridge().centerCameraAtWorldPoint({ x: 560, y: 400 }, "auto-routing-smoke", { zoom: 1 }));
  };
  const screen = point => page.evaluate(point => {
    const b = activeEngineBridge(), rect = b.canvas.getBoundingClientRect(), s = b.worldToScreenPoint(point);
    return [rect.x + s.x, rect.y + s.y];
  }, point);
  const port = (deviceId, index) => page.evaluate(([deviceId, index]) => {
    const { scene } = activeEngineBridge();
    return scene.connectorWorldPoint(scene.getDevice(deviceId), scene.getConnector(deviceId, "port-" + index));
  }, [deviceId, index]);
  const move = async point => page.mouse.move(...await screen(point), { steps: 8 });
  const read = () => page.evaluate(() => {
    const b = activeEngineBridge(), wire = b.interactionRenderState().tempWire;
    return structuredClone({ raw: state.connections, paths: b.scene.wires.map(w => b.scene.wireRenderPolyline(w)),
      positions: b.scene.devices.map(({ id, x, y }) => ({ id, x, y })),
      preview: wire && [wire.from, ...wire.routePoints, wire.to], history: b.commandIndex,
      progressive: Boolean(b.wireCreate?.progressive) });
  });
  const drag = async (start, end) => {
    await move(start);
    await page.mouse.down();
    await move(end);
    const before = await read();
    await page.mouse.up();
    return { before, after: await read() };
  };
  const lane = path => {
    assert.equal(path.length, 4);
    assert.equal(path[1].x, path[2].x);
    assert.equal(path[0].y, path[1].y);
    assert.equal(path[2].y, path[3].y);
    return path[1].x;
  };
  const within = (value, a, b) => value > Math.min(a, b) && value < Math.max(a, b);
  const verticalCrossesLeads = (vertical, leads) =>
    [[leads[0], leads[1]], [leads[2], leads[3]]].some(([a, b]) =>
      within(vertical[1].x, a.x, b.x) && within(a.y, vertical[1].y, vertical[2].y));

  await load(fixture());
  assert.equal(await page.locator("#wirePlacementSelect").inputValue(), "auto");
  const freeSource = await port("source", 0);
  for (const zoom of [1, 0.75]) {
    await page.evaluate(zoom => activeEngineBridge().centerCameraAtWorldPoint({ x: 560, y: 400 },
      "auto-routing-free-preview", { zoom }), zoom);
    await move(freeSource);
    await page.mouse.down();
    const previewLanes = [];
    for (const y of [225.38, 225.43, 225.47, 225.52, 225.58]) {
      await page.mouse.move(...await screen(p(700, y)));
      const { preview } = await read();
      const vertical = preview.find((point, i) => point.x === preview[i + 1]?.x && point.y !== preview[i + 1].y);
      assert.ok(vertical, "the free preview has a vertical leg");
      previewLanes.push(vertical.x);
    }
    assert.ok(Math.max(...previewLanes) - Math.min(...previewLanes) < 1,
      `a sub-pixel move must not jump between the midpoint and the cursor at zoom ${zoom}: ${previewLanes}`);
    await page.mouse.up();
    assert.equal((await read()).raw.length, 0);
  }
  console.log("PASS: fractional cursor motion keeps the live Auto bend at a stable midpoint");
  const empty = await drag(await port("source", 0), p(400, 225));
  assert.equal(empty.before.progressive, false);
  assert.equal(empty.after.preview, null, "release away from a connector cancels Auto");
  assert.equal(empty.after.raw.length, 0);
  let committed;
  for (const [label, order, lanes] of [
    ["top-first", [0, 1, 2], [520.5, 490.5, 460.5]],
    ["bottom-first", [2, 1, 0], [520.5, 550.5, 580.5]],
    ["middle-first", [1, 0, 2], [520.5, 550.5, 490.5]]
  ]) {
    await load(fixture());
    for (const [step, index] of order.entries()) {
      const source = await port("source", index), sink = await port("sink", index);
      const previous = await read();
      const { before, after } = await drag(index === 1 ? sink : source, index === 1 ? source : sink);
      assert.equal(lane(before.preview), (source.x + sink.x) / 2);
      assert.deepEqual(before.raw, previous.raw, "spacing runs only at release");
      const path = after.paths.at(-1);
      assert.equal(lane(path), lanes[step], `${label}, port ${index + 1}`);
      assert.deepEqual(after.raw.slice(0, -1), previous.raw);
      assert.deepEqual(after.paths.slice(0, -1), previous.paths);
      assert.ok(previous.paths.every(prior => !verticalCrossesLeads(path, prior) && !verticalCrossesLeads(prior, path)),
        `${label}: the new wire does not cross either lead of an earlier wire`);
      assert.equal(after.history, previous.history + 1);
      assert.equal(after.raw.at(-1).manualRoute, false);
      assert.equal(after.raw.at(-1).orthogonalRoutePoints[0].x, lanes[step]);
      committed = after;
    }
    console.log(`PASS: ${label} with midpoint preview, no crossings and unchanged existing paths`);
  }
  await page.locator("#undoAction").click();
  assert.equal((await read()).raw.length, 2);
  await page.locator("#redoAction").click();
  assert.deepEqual((await read()).paths, committed.paths);
  const save = page.waitForEvent("download");
  await page.locator("#saveProjectAs").click();
  await load(await readFile(await (await save).path()));
  assert.deepEqual((await read()).paths, committed.paths);
  assert.deepEqual((await read()).raw.map(w => w.orthogonalRoutePoints), committed.raw.map(w => w.orthogonalRoutePoints));
  const savedProject = (await read()).raw;
  const payload = await page.evaluate(async () => {
    await ensureEngineOutputSceneModule();
    return buildCanonicalOutputSnapshot({ mode: "pdf-report", drawingDependency: "engine-svg" })
      .engineScene.wires.map(w => w.polyline);
  });
  assert.deepEqual(payload, committed.paths, "the PDF/HTML geometry input matches the Editor");
  const html = page.waitForEvent("download");
  await page.locator("#exportHtml").click();
  const dir = await mkdtemp(join(tmpdir(), "wnx-auto-routing-"));
  const offline = await browser.newContext({ offline: true });
  try {
    const path = join(dir, "routing.html");
    await (await html).saveAs(path);
    const viewer = await offline.newPage();
    await viewer.goto(pathToFileURL(path).href);
    await viewer.waitForFunction(() => typeof outputViewer !== "undefined" && outputViewer?.model);
    assert.deepEqual(await viewer.evaluate(() => outputViewer.scene.wires.map(w => outputViewer.scene.wireRenderPolyline(w))), committed.paths);
    await page.locator("#exportPdf").click();
    const pdf = page.waitForEvent("download");
    await page.locator("#confirmPdfExport").click();
    assert.equal((await readFile(await (await pdf).path())).subarray(0, 5).toString(), "%PDF-");
    assert.deepEqual((await read()).raw, savedProject);
  } finally {
    await offline.close();
    await rm(dir, { recursive: true, force: true });
  }
  console.log("PASS: reverse drag, Undo/Redo, .avd and exports");

  const movedFixture = async (x = 781) => {
    const project = fixture(x);
    project.devices[0].y = 280;
    project.devices[1].y = 600;
    await load(project);
    await page.evaluate(() => activeEngineBridge().centerCameraAtWorldPoint({ x: 560, y: 400 },
      "auto-routing-move-smoke", { zoom: 0.75 }));
    for (const i of [0, 1, 2]) {
      const a = await port("source", i), b = await port("sink", i);
      await drag(i === 1 ? b : a, i === 1 ? a : b);
    }
    return read();
  };
  const dragSink = async dy => {
    const before = await read();
    const sink = before.positions.find(device => device.id === "sink");
    const grab = p(sink.x + 130, sink.y + 32);
    await move(grab);
    await page.mouse.down();
    await move(p(grab.x, grab.y + dy));
    const holding = await read();
    assert.deepEqual(holding.raw, before.raw, "drag preview does not change committed routes");
    assert.deepEqual(holding.positions, before.positions);
    await page.mouse.up();
    const after = await read();
    assert.equal(after.history, before.history + 1, "the move and lane repair share one Undo entry");
    assert.equal(after.positions.find(device => device.id === "sink").y, sink.y + dy);
    const endpoints = wires => wires.map(({ id, from, to }) => ({ id, from, to }));
    assert.deepEqual(endpoints(after.raw), endpoints(before.raw));
    return after;
  };
  const assertUntangled = (snapshot, expected) => {
    assert.deepEqual(snapshot.paths.map(lane), expected);
    assert.ok(snapshot.paths.every((path, i) => snapshot.paths.slice(0, i)
      .every(prior => !verticalCrossesLeads(path, prior) && !verticalCrossesLeads(prior, path))));
  };
  const down = await movedFixture();
  assertUntangled(down, [520.5, 490.5, 460.5]);
  const up = await dragSink(-640);
  assertUntangled(up, [460.5, 490.5, 520.5]);
  assert.ok(up.raw.every(wire => wire.routeAutomatic && !wire.manualRoute));
  await page.locator("#undoAction").click();
  assert.deepEqual((await read()).positions, down.positions);
  assert.deepEqual((await read()).paths, down.paths);
  await page.locator("#redoAction").click();
  assert.deepEqual((await read()).positions, up.positions);
  assert.deepEqual((await read()).paths, up.paths);
  const moveSave = page.waitForEvent("download");
  await page.locator("#saveProjectAs").click();
  await load(await readFile(await (await moveSave).path()));
  assert.deepEqual((await read()).paths, up.paths, "reopened .avd retains the reordered lanes");
  await page.evaluate(() => activeEngineBridge().centerCameraAtWorldPoint({ x: 560, y: 400 },
    "auto-routing-move-smoke", { zoom: 0.75 }));
  assertUntangled(await dragSink(640), [520.5, 490.5, 460.5]);
  console.log("PASS: moving the right device above and below untangles Auto routes on release, with atomic Undo/Redo and .avd reopen");

  const cramped = await movedFixture(373);
  const crampedAfter = await dragSink(-640);
  assert.deepEqual(crampedAfter.paths.map(lane), cramped.paths.map(lane), "do not force new lanes into a too-narrow gap");
  assert.ok(crampedAfter.paths.every(path =>
    Math.abs(path[1].x - path[0].x) >= 33 && Math.abs(path[2].x - path[3].x) >= 33));
  console.log("PASS: insufficient clearance keeps the existing lanes and outward connector stubs");

  const horizontal = fixture();
  const connector = horizontal.devices[0].templateOverride.connectors[1];
  Object.assign(connector, { y: 170, primaryAnchorId: "right", anchors: [{ id: "right", side: "right", x: 300, y: 170 }] });
  horizontal.connections = [{ ...cableTypeSelectionFixture().connections[0], routeStyle: "orthogonal", manualRoute: true,
    manualRouteStyle: "orthogonal", routePoints: [p(595, 170), p(595, 330)] }];
  await load(horizontal);
  const source = await port("source", 1), sink = await port("sink", 1);
  assert.notDeepEqual(source, await port("source", 0));
  const left = await drag(source, sink);
  assert.equal(lane(left.before.preview), (source.x + sink.x) / 2);
  assert.equal(lane(left.after.paths[1]), 565);
  assert.deepEqual(left.after.raw[0], left.before.raw[0], "a manual cable is never moved to make space");
  console.log("PASS: a shared horizontal lead adds a 30-unit left lane on release");

  await load(fixture(356));
  await drag(await port("source", 0), await port("sink", 0));
  const tight = await drag(await port("source", 1), await port("sink", 1));
  assert.equal(lane(tight.before.preview), 308);
  assert.deepEqual(tight.after.paths[1], tight.before.preview, "unsafe spacing leaves the midpoint intact");
  console.log("PASS: spacing may not shorten a connector stub below clearance");

  const crossed = fixture();
  const originalWire = cableTypeSelectionFixture().connections[0];
  const authored = (wire, x, fromY, toY) => ({ ...wire, manualRoute: true, manualRouteStyle: "orthogonal",
    routePoints: [p(x, fromY), p(x, toY)] });
  crossed.connections = [authored(originalWire, 460, 170, 330)];
  await load(crossed);
  const crossing = await drag(await port("source", 1), await port("sink", 1));
  assert.deepEqual(crossing.after.paths[1], crossing.before.preview, "a perpendicular crossing does not trigger spacing");

  const unrelated = fixture();
  unrelated.devices.push({ ...structuredClone(unrelated.devices[0]), instanceId: "elsewhere-source", x: -300, y: -27 },
    { ...structuredClone(unrelated.devices[1]), instanceId: "elsewhere-sink", x: 1100, y: 156 });
  unrelated.connections = [authored({ ...originalWire,
    from: { ...originalWire.from, deviceId: "elsewhere-source" }, to: { ...originalWire.to, deviceId: "elsewhere-sink" }
  }, 521, 143, 326)];
  await load(unrelated);
  const overlap = await drag(await port("source", 0), await port("sink", 0));
  assert.equal(lane(overlap.after.paths[0]), 521);
  assert.equal(lane(overlap.after.paths[1]), 520.5, "an overlapping cable on different devices cannot trigger spacing");

  const manual = fixture();
  manual.connections = [authored(originalWire, 520, 170, 330)];
  await load(manual);
  await page.locator("#wirePlacementSelect").selectOption("manual");
  const draft = await drag(await port("source", 1), p(520, 245));
  assert.equal(draft.before.progressive, true);
  assert.equal(draft.after.raw.length, 1);
  const dest = await port("sink", 1);
  await move(dest);
  const manualPreview = (await read()).preview;
  await page.mouse.click(...await screen(dest));
  const authoredResult = await read();
  assert.equal(lane(authoredResult.paths[1]), 520);
  assert.deepEqual(authoredResult.paths[1], manualPreview);
  assert.equal(authoredResult.raw[1].manualRoute, true);
  assert.deepEqual(authoredResult.raw[0], draft.before.raw[0]);
  console.log("PASS: perpendicular crossings, unrelated overlaps and deliberately overlapping Manual routes stay untouched");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
