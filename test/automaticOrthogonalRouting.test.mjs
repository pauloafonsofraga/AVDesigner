import test from "node:test";
import assert from "node:assert/strict";
import { automaticMidpointRoute, spaceAutomaticOrthogonalRoute } from "../src/engine/orthogonalRouting.js";
import { buildEngineOutputScene } from "../src/engine/outputSceneSnapshot.js";
import { normalizeAvDesignerProject } from "../src/engine/projectAdapter.js";
import { SceneGraph } from "../src/engine/sceneGraph.js";
import { createTopologyCommand, createTopologyReplayState, replayTopologyCommand } from "../src/engine/topologyCommandProtocol.js";
import { cableTypeSelectionFixture } from "../fixtures/cable-type-selection.mjs";

const p = (x, y) => ({ x, y });
const right = p(1, 0), left = p(-1, 0);
const connection = { from: p(80, 120), to: p(441, 245), fromDirection: right, toDirection: left,
  midX: 260.5, fromDeviceId: "source", toDeviceId: "target" };
const existing = (x, fromY, toY, fromDeviceId = "source", toDeviceId = "other", fromX = 80, toX = 441) => ({
  fromDeviceId, toDeviceId, points: [p(fromX, fromY), p(x, fromY), p(x, toY), p(toX, toY)]
});
const space = (routes, options = connection) =>
  spaceAutomaticOrthogonalRoute(options, automaticMidpointRoute(options), routes).routePoints;
const expected = x => [p(x, 120), p(x, 245)];

test("Auto midpoint uses the supplied exact anchor midpoint in either drawing direction", () => {
  assert.deepEqual(automaticMidpointRoute(connection).routePoints, expected(260.5));
  const reversed = { ...connection, from: connection.to, to: connection.from, fromDirection: left, toDirection: right };
  assert.deepEqual(automaticMidpointRoute(reversed).routePoints, expected(260.5).reverse());
  assert.equal(automaticMidpointRoute({ ...connection, fromDirection: left }), null);
  assert.deepEqual(automaticMidpointRoute({ ...connection, to: p(441, 120) }).routePoints, []);
});

test("free Auto preview ignores rounded legacy bends for fractional cursor movement", () => {
  const project = cableTypeSelectionFixture();
  project.connections = [];
  const scene = new SceneGraph();
  scene.setData(normalizeAvDesignerProject(project));
  const draft = { fromDeviceId: "source", fromConnectorId: "port-0", routeStyle: "orthogonal" };
  for (const y of [225.43, 225.47, 225.52]) {
    const cursor = p(700, y);
    const legacyBaseline = [p(496.5, 170), p(496.5, Math.round(y * 10) / 10)];
    const preview = scene.ordinaryOrthogonalCreation(draft, cursor, legacyBaseline, { auto: true });
    assert.deepEqual(preview.routePoints, [p(480, 170), p(480, y)]);
    assert.deepEqual(preview.to, cursor);
  }
  const near = (x, y) => scene.ordinaryOrthogonalCreation(draft, p(x, y), [], { auto: true }).routePoints[0].x;
  assert.equal(near(310, 225.47), 299);
  assert.equal(near(337, 225.47), 299);
  assert.equal(near(339, 225.47), 299.5);
});

test("Auto chooses the side with fewer crossings in either drawing direction", () => {
  assert.deepEqual(space([existing(290, 120, 200)]), expected(260));
  assert.deepEqual(space([existing(260.5, 110, 215)]), expected(230.5));
  assert.deepEqual(space([existing(260.5, 130, 265)]), expected(290.5));
  const reversed = { ...connection, from: connection.to, to: connection.from, fromDirection: left, toDirection: right,
    fromDeviceId: "target", toDeviceId: "source" };
  assert.deepEqual(space([existing(290, 120, 200)], reversed), expected(260).reverse());
  assert.deepEqual(space([existing(260.5, 110, 215)], reversed), expected(230.5).reverse());
  assert.deepEqual(space([existing(260.5, 130, 265)], reversed), expected(290.5).reverse());
  const targetAbove = { ...connection, from: p(80, 245), to: p(441, 120) };
  assert.deepEqual(space([existing(260.5, 215, 110)], targetAbove), expected(290.5).reverse());
  assert.deepEqual(space([existing(260.5, 265, 130)], targetAbove), expected(230.5).reverse());
});

test("lane search skips occupied slots deterministically without editing existing routes", () => {
  const routes = [existing(260.5, 130, 265), existing(290.5, 141, 276), existing(320.5, 157, 279, "alien", "elsewhere")];
  const before = structuredClone(routes);
  assert.deepEqual(space(routes), expected(350.5));
  assert.deepEqual(space([...routes].reverse()), expected(350.5));
  assert.deepEqual(routes, before);
  assert.deepEqual(space([existing(290.5, 120, 201), existing(260.5, 99, 200, "alien")]), expected(230.5));
  assert.deepEqual(space([existing(260.5, 120, 200)], { ...connection, midX: 285 }), expected(230.5));
});

test("unrelated overlaps, simple crossings, endpoint contact and ambiguous overlaps leave the midpoint", () => {
  for (const routes of [
    [existing(260.5, 108, 209, "alien")],
    [existing(300, 140, 200)],
    [existing(260.5, 65, 120, "other", "target")],
    [existing(260.5, 120, 245, "source", "target")],
    [existing(260.5, 110, 215), existing(290, 120, 200)]
  ]) assert.deepEqual(space(routes), expected(260.5));
});

test("Auto checks the opposite side if a candidate cannot clear the socket", () => {
  const near = { ...connection, to: p(340, 245), midX: 210 };
  assert.deepEqual(space([existing(280, 120, 202)], { ...connection, from: p(242, 120), midX: 341.5 }),
    expected(310));
  const tight = { ...near, from: p(260, 120), midX: 300 };
  assert.deepEqual(space([existing(300, 108, 209)], tight), expected(300));
  assert.equal(automaticMidpointRoute({ ...connection, bodies: [{ x: 249, y: 130, width: 25, height: 50 }] }), null);
});

function bundleScene({ x = 781, lanes = [520.5, 490.5, 460.5, 370.5] } = {}) {
  const project = cableTypeSelectionFixture();
  project.wireMode = "orthogonal";
  Object.assign(project.devices[1], { x, y: 320 });
  project.connections = project.connections.map((wire, index) => {
    const y = 170 + index * 64;
    const bends = [p(lanes[index], y), p(lanes[index], y + 320)];
    if (index === 3) return { ...wire, routeStyle: "orthogonal", manualRoute: true, manualRouteStyle: "orthogonal",
      routePoints: [p(345.5, y), p(345.5, y + 85), p(370.5, y + 85), bends[1]] };
    if (index === 1) return { ...wire, from: wire.to, to: wire.from, routeStyle: "orthogonal",
      routeAutomatic: true, orthogonalRoutePoints: bends.reverse() };
    return { ...wire, routeStyle: "orthogonal", routeAutomatic: true, orthogonalRoutePoints: bends };
  });
  const scene = new SceneGraph();
  scene.setData(normalizeAvDesignerProject(project));
  return scene;
}

test("moving one device flips crossed Auto lanes as a bundle without changing ports or authored bends", () => {
  const scene = bundleScene();
  const wires = scene.wires.slice(0, 3);
  const endpoints = () => wires.map(w => [w.fromDeviceId, w.fromConnectorId, w.toDeviceId, w.toConnectorId]);
  const ids = endpoints();
  const lanes = () => wires.map(w => w.routePoints[0].x);
  const manual = scene.getWire("cable-3");
  const interior = structuredClone(manual.routePoints.slice(0, -1));
  scene.moveDevicesBy(["sink"], 0, 40);
  assert.deepEqual(lanes(), [520.5, 490.5, 460.5], "widening an already clean bundle keeps its lanes");
  scene.moveDevicesBy(["sink"], 0, -680);
  assert.deepEqual(lanes(), [460.5, 490.5, 520.5]);
  assert.deepEqual(endpoints(), ids);
  assert.deepEqual(wires[1].routePoints, [p(490.5, -86), p(490.5, 234)], "reverse-drawn cable preserves point order");
  assert.deepEqual(manual.routePoints.slice(0, -1), interior);
  scene.moveDevicesBy(["sink"], 0, 640);
  assert.deepEqual(lanes(), [520.5, 490.5, 460.5]);
  scene.moveDevicesBy(["source", "sink"], 50, 100);
  assert.deepEqual(lanes(), [570.5, 540.5, 510.5], "moving both ends translates the existing routes");
});

test("insufficient room for a 30-unit bundle leaves the usual repaired ends", () => {
  const scene = bundleScene({ x: 373, lanes: [332, 319, 306, 305] });
  scene.moveDevicesBy(["sink"], 0, -640);
  assert.deepEqual(scene.wires.slice(0, 3).map(w => w.routePoints[0].x), [332, 319, 306]);
  assert.deepEqual(scene.getWire("cable-0").routePoints, [p(332, 170), p(332, -150)]);
});

test("the reroute avoids a third device in the proposed bend corridor", () => {
  const scene = bundleScene();
  scene.insertDevice({ id: "blocker", kind: "device", x: 450, y: 0, width: 100, height: 30 });
  scene.moveDevicesBy(["sink"], 0, -640);
  const lanes = scene.wires.slice(0, 3).map(w => w.routePoints[0].x);
  assert.deepEqual(lanes.slice(1).map((x, i) => x - lanes[i]), [30, 30]);
  assert.ok(lanes.every(x => x <= 450 || x >= 550), "no new lane goes through the third device");
  assert.deepEqual([scene.getDevice("blocker").x, scene.getDevice("blocker").y], [450, 0]);
});

test("persisted fractional Auto lane is the same in the scene, export snapshot and collaboration replay", async () => {
  const project = cableTypeSelectionFixture();
  const [wire] = project.connections;
  project.wireMode = "orthogonal";
  project.devices[1].x = 781;
  project.devices[1].y = 160;
  project.connections = [];
  const after = { ...project, connections: [{ ...wire, routeStyle: "orthogonal", routeAutomatic: true,
    orthogonalRoutePoints: [p(550.5, 170), p(550.5, 330)] }] };
  const replayState = createTopologyReplayState("auto-orthogonal");
  const command = await createTopologyCommand(project, after, { state: replayState, intent: "create wire" });
  const { project: replayed } = await replayTopologyCommand(project, command, replayState);
  assert.deepEqual(replayed.connections, after.connections);
  const reopened = JSON.parse(JSON.stringify(replayed));
  const scene = new SceneGraph();
  scene.setData(normalizeAvDesignerProject(reopened));
  const expectedPath = [p(266, 170), ...after.connections[0].orthogonalRoutePoints, p(775, 330)];
  assert.deepEqual(scene.wireRenderPolyline(scene.getWire(wire.id)), expectedPath);
  assert.deepEqual(buildEngineOutputScene(reopened).wires[0].polyline, expectedPath);
});
