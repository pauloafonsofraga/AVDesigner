import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { cableTypeSelectionFixture } from "../fixtures/cable-type-selection.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.AVDESIGNER_PLAYWRIGHT_PATH || "playwright");
const base = new URL(process.env.AVDESIGNER_BASE_URL || "http://127.0.0.1:8955");
assert.ok(["127.0.0.1", "localhost"].includes(base.hostname));
const browser = await chromium.launch({ headless: true, executablePath: process.env.AVDESIGNER_CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const p = (x, y) => ({ x, y });
const orthogonal = path => path.slice(1).forEach((point, i) =>
  assert.notEqual(point.x === path[i].x, point.y === path[i].y));
const author = (wire, routePoints) => Object.assign(wire, {
  manualRoute: true, manualRouteStyle: "orthogonal", routeAutomatic: false, routePoints
});
function fixture(y, count) {
  const project = cableTypeSelectionFixture();
  project.wireMode = "orthogonal";
  project.devices[1].y = y;
  project.connections = project.connections.slice(0, count);
  project.connections.forEach((wire, i) => Object.assign(wire, {
    routeStyle: "orthogonal", routeAutomatic: true, manualRoute: false, orthogonalRoutePoints: [],
    cableNumber: "VX-00" + (i + 1)
  }));
  return project;
}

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
  const frame = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const load = async (project, zoom = .85, center = p(550, 350)) => {
    const data = Buffer.isBuffer(project) ? project : Buffer.from(JSON.stringify(project));
    await page.locator("#fileInput").setInputFiles({ name: "routing.avd", mimeType: "application/json", buffer: data });
    await page.waitForFunction(() => activeEngineBridge()?.ready);
    await page.evaluate(({ zoom, center }) => activeEngineBridge().centerCameraAtWorldPoint(center, "interactive-orthogonal", { zoom }),
      { zoom, center });
    await frame();
  };
  const screen = point => page.evaluate(point => {
    const b = activeEngineBridge(), rect = b.canvas.getBoundingClientRect(), s = b.worldToScreenPoint(point);
    return [rect.x + s.x, rect.y + s.y];
  }, point);
  const port = (deviceId, id = "port-0") => page.evaluate(([deviceId, id]) => {
    const { scene } = activeEngineBridge();
    return scene.connectorWorldPoint(scene.getDevice(deviceId), scene.getConnector(deviceId, id));
  }, [deviceId, id]);
  const click = async (point, options) => page.mouse.click(...await screen(point), options);
  const press = async point => { await page.mouse.move(...await screen(point)); await page.mouse.down(); };
  const move = async point => page.mouse.move(...await screen(point), { steps: 10 });
  const selected = () => page.evaluate(() => [...activeEngineBridge().scene.selectedWireIds]);
  const read = () => page.evaluate(() => {
    const b = activeEngineBridge();
    return structuredClone({ raw: state.connections, paths: b.scene.wires.map(wire => b.scene.wireRenderPolyline(wire)),
      history: b.commandIndex, dirty: b.productionDirty, mutations: b.mutations.stats().mutationCount });
  });
  const preview = () => page.evaluate(() => {
    const wire = activeEngineBridge().interactionRenderState().tempWire;
    return [wire.from, ...wire.routePoints, wire.to];
  });

  {
    const failures = [];
    const check = async (name, run) => {
      try {
        await run();
        console.log(`PASS: ${name}`);
      } catch (error) {
        failures.push(new Error(name, { cause: error }));
      } finally {
        await page.mouse.up();
        await page.keyboard.up("Shift");
      }
    };
    for (const zoom of [.3, 1.15]) {
      for (const late of [false, true]) {
        await check(`dogleg at ${Math.round(zoom * 100)}% (Shift ${late ? "after" : "before"} mouse-down)`, async () => {
          const project = fixture(144, 1);
          author(project.connections[0], [p(440, 170), p(440, 255), p(650, 255), p(650, 314)]);
          await load(project, zoom);
          const location = p(545, 255);
          await click(location);
          const before = await read();
          const plateau = p(location.x, location.y + 32 / zoom);
          const [px, py] = await screen(plateau);
          const clip = { x: Math.round(px) - 4, y: Math.round(py) - 4, width: 8, height: 8 };
          await frame();
          const beforePixels = await page.screenshot({ clip });
          if (!late) await page.keyboard.down("Shift");
          await press(location);
          if (late) await page.keyboard.down("Shift");
          await move(plateau);
          const draft = await read();
          const [path] = draft.paths;
          assert.equal(path.length, before.paths[0].length + 4, "the canvas preview should insert four editable vertices");
          orthogonal(path);
          assert.deepEqual(path.slice(0, 3), before.paths[0].slice(0, 3));
          assert.deepEqual(path.slice(-3), before.paths[0].slice(-3));
          assert.deepEqual(draft.raw, before.raw);
          await frame();
          assert.notDeepEqual(await page.screenshot({ clip }), beforePixels, "the new plateau is rendered on canvas");
          if (late) await page.keyboard.up("Shift");
          assert.deepEqual((await read()).paths, draft.paths);
          await page.mouse.up();
          await page.keyboard.up("Shift");
          const committed = await read();
          assert.deepEqual(committed.paths, draft.paths);
          assert.equal(committed.history, before.history + 1);
          await page.locator("#undoAction").click();
          assert.deepEqual((await read()).paths, before.paths);
          await page.locator("#redoAction").click();
          assert.deepEqual((await read()).paths, committed.paths);
        });
      }
      for (const layout of ["left to right", "right to left, input first", "right to left, outward-facing ports"]) {
        await check(`stationary creation at ${Math.round(zoom * 100)}% (${layout})`, async () => {
          const project = fixture(-156, 0);
          const inputFirst = layout.includes("input first");
          if (layout.includes("outward-facing")) {
            project.devices[0].x = 800;
            project.devices[1].x = 100;
          }
          await load(project, zoom);
          const start = inputFirst ? "sink" : "source";
          const end = inputFirst ? "source" : "sink";
          const outward = inputFirst ? -1 : 1;
          await press(await port(start));
          await move(await port(end));
          const normal = await preview();
          await page.keyboard.down("Shift");
          await frame();
          const alternate = await preview();
          assert.notDeepEqual(alternate, normal, "Shift should choose a different valid route without moving the mouse");
          orthogonal(alternate);
          assert.ok((alternate[1].x - normal[0].x) * outward >= 33);
          assert.ok((normal.at(-1).x - alternate.at(-2).x) * outward >= 33);
          assert.deepEqual(alternate[0], normal[0]);
          assert.deepEqual(alternate.at(-1), normal.at(-1));
          await page.keyboard.up("Shift");
          await frame();
          assert.deepEqual(await preview(), normal);
          await page.keyboard.down("Shift");
          await frame();
          assert.deepEqual(await preview(), alternate);
          await page.mouse.up();
          await page.keyboard.up("Shift");
          const { paths, raw } = await read();
          const expected = raw[0].from.deviceId === start ? alternate : [...alternate].reverse();
          assert.deepEqual(paths[0], expected);
        });
      }
    }
    assert.deepEqual(errors, []);
    if (failures.length) throw new AggregateError(failures, "Shift gesture acceptance failures");
    if (process.argv.includes("--shift-retries")) {
      await browser.close();
      process.exit(0);
    }
  }

  await load(fixture(160, 0));
  await press(await port("source"));
  await move(await port("sink"));
  const normal = await preview();
  const anchor = normal[0], destination = normal.at(-1);
  assert.deepEqual(normal, [anchor, p(537, anchor.y), p(537, destination.y), destination], "Phase 1 default path");
  await page.keyboard.down("Shift");
  const alternate = await preview();
  assert.notDeepEqual(alternate, normal);
  orthogonal(alternate);
  assert.ok(alternate[1].x - anchor.x >= 33 && destination.x - alternate.at(-2).x >= 33);
  await page.keyboard.up("Shift");
  assert.deepEqual(await preview(), normal);
  await page.keyboard.down("Shift");
  await page.mouse.up();
  await page.keyboard.up("Shift");
  assert.deepEqual((await read()).paths[0], alternate);
  assert.equal((await read()).raw[0].from.connectorId, "port-0");
  assert.equal((await read()).raw[0].to.connectorId, "port-0");
  console.log("PASS: stationary Shift press/release, normal shape parity, and alternate preview-to-commit");

  await load(fixture(0, 0));
  await press(await port("source"));
  await move(await port("sink"));
  await page.keyboard.down("Shift");
  assert.equal((await preview()).length, 2);
  await page.getByRole("status").filter({ hasText: "Alternate bend unavailable" }).waitFor();
  await page.mouse.up();
  await page.keyboard.up("Shift");
  console.log("PASS: unavailable orientation leaves a valid path and gives feedback");

  let q = fixture(160, 0);
  await load(q);
  await page.locator("#wirePlacementSelect").selectOption("manual");
  await click(await port("source"));
  await click(p(410, 360));
  await move(await port("sink"));
  const waypointRoute = await preview();
  await page.keyboard.down("Shift");
  assert.deepEqual(await preview(), waypointRoute);
  await click(await port("sink"));
  await page.keyboard.up("Shift");
  assert.ok((await read()).raw[0].routePoints.some(point => point.x === 410 && point.y === 360));
  await page.locator("#wirePlacementSelect").selectOption("auto");
  console.log("PASS: clicked waypoints retain their existing behavior");

  await load(fixture(0, 1));
  const middle = p(520, 170), before = await read();
  await click(middle);
  await page.keyboard.down("Shift"); await click(middle); await page.keyboard.up("Shift");
  assert.deepEqual(await selected(), []);
  assert.deepEqual(await read(), before);
  await click(middle);
  await page.keyboard.down("Shift"); await press(middle); await move(p(565, 170)); await page.mouse.up(); await page.keyboard.up("Shift");
  assert.deepEqual(await read(), before, "a parallel Shift-drag is not an edit");
  await page.keyboard.down("Shift"); await press(middle); await move(p(520, 228)); await move(middle); await page.mouse.up(); await page.keyboard.up("Shift");
  assert.deepEqual(await read(), before, "return to the origin stays a no-op");
  await page.keyboard.down("Shift"); await press(middle); await move(p(520, 228)); await page.keyboard.press("Escape");
  await page.mouse.up(); await page.keyboard.up("Shift");
  assert.deepEqual(await read(), before, "Escape cancels a dogleg without committing");
  await press(middle); await page.keyboard.down("Shift"); await move(p(520, 228)); await page.keyboard.up("Shift"); await page.mouse.up();
  const dogleg = await read();
  orthogonal(dogleg.paths[0]);
  assert.equal(dogleg.raw[0].routePoints.length, 4);
  assert.equal(dogleg.history, before.history + 1);
  await page.locator("#undoAction").click();
  assert.deepEqual((await read()).raw, before.raw);
  assert.deepEqual((await read()).paths, before.paths);
  await page.locator("#redoAction").click();
  assert.deepEqual((await read()).raw, dogleg.raw);
  await press(p(520, 228)); await move(p(520, 262)); await page.mouse.up();
  const moved = await read();
  assert.notDeepEqual(moved.paths, dogleg.paths);
  const downloaded = page.waitForEvent("download");
  await page.locator("#saveProjectAs").click();
  await load(await readFile(await (await downloaded).path()));
  assert.deepEqual((await read()).paths, moved.paths);
  assert.deepEqual((await read()).raw, moved.raw);
  const exported = page.waitForEvent("download");
  await page.locator("#exportHtml").click();
  const directory = await mkdtemp(join(tmpdir(), "wirenexus-ortho-interactive-"));
  const offline = await browser.newContext({ offline: true });
  try {
    const path = join(directory, "routing.html");
    await (await exported).saveAs(path);
    const viewer = await offline.newPage();
    await viewer.goto(pathToFileURL(path).href);
    await viewer.waitForFunction(() => typeof outputViewer !== "undefined" && outputViewer?.model);
    assert.deepEqual(await viewer.evaluate(() => {
      const scene = outputViewer.scene;
      return scene.wireRenderPolyline(scene.getWire("cable-0"));
    }), moved.paths[0]);
  } finally {
    await offline.close();
    await rm(directory, { recursive: true, force: true });
  }
  console.log("PASS: dogleg threshold/no-op, existing segment edit, Undo/Redo, .avd reopen, and offline HTML");

  for (const zoom of [.2, .7, 1.6]) {
    q = fixture(160, 1);
    author(q.connections[0], [p(464, 170), p(464, 179), p(630, 179), p(630, 330)]);
    await load(q, zoom, p(530, 220));
    await click(p(535, 179));
    await press(p(464, 174.5));
    assert.equal(await page.evaluate(() => activeEngineBridge().wireSegmentDrag?.segmentIndex), 1);
    await move(p(500, 174.5)); await page.mouse.up();
    const points = (await read()).raw[0].routePoints;
    assert.equal(points[0].x, points[1].x);
    assert.notEqual(points[0].x, 464);
    await press(points[1]);
    assert.notEqual(await page.evaluate(() => activeEngineBridge().routePointDrag?.pointIndex), undefined);
    await page.mouse.up();
  }
  console.log("PASS: short segments and exact corner targets at 20%, 70%, and 160% zoom");

  q = fixture(140, 3);
  for (let i = 0; i < 3; i++) {
    author(q.connections[i], [p(430 + i * 14, 170 + i * 64), p(430 + i * 14, 265),
      p(675 - i * 16, 265), p(675 - i * 16, 310 + i * 64)]);
  }
  await load(q);
  await click(p(444, 245));
  await click(p(545, 265));
  assert.deepEqual(await selected(), ["cable-1"]);
  const overlap = await read();
  await page.keyboard.down("Alt"); await click(p(545, 265)); await page.keyboard.up("Alt");
  assert.deepEqual(await selected(), ["cable-2"]);
  await page.keyboard.down("Alt"); await click(p(545, 265)); await page.keyboard.up("Alt");
  assert.deepEqual(await selected(), ["cable-0"]);
  await page.keyboard.down("Shift"); await click(p(710, 438)); await page.keyboard.up("Shift");
  assert.deepEqual(await selected(), ["cable-0", "cable-2"]);
  await page.keyboard.down("Meta"); await click(p(710, 374)); await page.keyboard.up("Meta");
  assert.deepEqual(await selected(), ["cable-0", "cable-2", "cable-1"]);
  assert.deepEqual(await read(), overlap);
  await page.keyboard.down("Control"); await click(p(710, 438)); await page.keyboard.up("Control");
  await page.getByRole("button", { name: "Create Corner", exact: true }).waitFor({ timeout: 3000 });
  assert.deepEqual(await read(), overlap);
  await page.keyboard.press("Escape");
  await click(p(710, 310), { button: "right" });
  await page.getByRole("button", { name: "Create Corner", exact: true }).waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  console.log("PASS: selection preference, Option cycling, Shift/Command selection, and macOS Ctrl-click menu");

  q = fixture(128, 1);
  author(q.connections[0], [p(450, 170), p(450, 230), p(620, 230), p(620, 298)]);
  q.devices.push({ ...structuredClone(q.devices[1]), instanceId: "spare", x: 650, y: -180 });
  await load(q, .85, p(575, 425));
  await page.keyboard.down("Shift");
  await press(await port("sink"));
  assert.ok(await page.evaluate(() => activeEngineBridge().pendingWireRewire), "occupied connector still owns Shift press");
  await move(await port("spare"));
  const replug = await page.evaluate(() => {
    const b = activeEngineBridge();
    const wire = b.interactionRenderState().tempWire;
    return { active: Boolean(b.wireCreate?.rewire), valid: wire?.validTarget, reason: b.wireCreate?.compatibility?.reason };
  });
  assert.deepEqual([replug.active, replug.valid], [true, true], JSON.stringify(replug));
  await page.mouse.up(); await page.keyboard.up("Shift");
  await frame();
  assert.equal((await read()).raw[0].to.deviceId, "spare");
  await press(p(100, 40));
  await page.keyboard.down("Shift");
  await move(p(205, 72));
  const axis = await page.evaluate(() => activeEngineBridge().dragSession?.axisLock);
  assert.equal(axis, "x");
  await page.mouse.up(); await page.keyboard.up("Shift");

  q = fixture(0, 0);
  q.looms = [{ id: "axis-loom", name: "LM-Axis", sideA: { ...p(420, 340), label: "A" },
    sideB: { ...p(680, 340), label: "B" }, routeStyle: "orthogonal", routePoints: [] }];
  await load(q);
  await page.keyboard.down("Shift");
  await press(p(550, 340));
  await move(p(620, 364));
  await page.mouse.up(); await page.keyboard.up("Shift");
  const loom = await page.evaluate(() => activeEngineBridge().mutations.root.looms[0]);
  assert.ok(loom.sideA.x > 420 && loom.sideB.x > 680);
  assert.equal(loom.sideA.y, 340);
  assert.equal(loom.sideB.y, 340);
  console.log("PASS: Shift still replugs occupied connectors and locks device and Loom drag axes");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
