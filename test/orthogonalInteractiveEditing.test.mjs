import test from "node:test";
import assert from "node:assert/strict";
import { createOrthogonalRouteModel, planOrthogonalCreation, sameOrthogonalRouteGeometry } from "../src/engine/orthogonalRouting.js";
import { addWireRoutePoint } from "../src/engine/wireRouteEditing.js";
import { hitTestWire, shortOrthogonalSpanWins } from "../src/engine/hitTest.js";
import { createTopologyCommand, createTopologyReplayState, replayTopologyCommand } from "../src/engine/topologyCommandProtocol.js";
import { createCanvasClipboardPayload, prepareCanvasClipboardPaste } from "../src/engine/canvasClipboard.js";
import { cableTypeSelectionFixture } from "../fixtures/cable-type-selection.mjs";

const p = (x, y) => ({ x, y });
const left = p(-1, 0), right = p(1, 0), top = p(0, -1), bottom = p(0, 1);
const ends = plan => [plan.from, ...plan.routePoints, plan.to];
const assertAxes = points => points.slice(1).forEach((b, i) =>
  assert.notEqual(b.x === points[i].x, b.y === points[i].y, "one axis changes per segment"));

test("default creation retains the existing shape and outward socket directions", () => {
  const options = { from: p(106, 36), to: p(394, 108), fromDirection: right, toDirection: left,
    bodies: [{ x: 0, y: 0, width: 100, height: 80 }, { x: 400, y: 80, width: 100, height: 80 }],
    baseline: [p(266, 36), p(266, 108)] };
  assert.deepEqual(ends(planOrthogonalCreation(options)), [options.from, ...options.baseline, options.to]);
  const straight = { from: p(100, 70), to: p(300, 70), fromDirection: right, toDirection: left };
  assert.deepEqual(ends(planOrthogonalCreation(straight)), [straight.from, straight.to]);
});

test("creation still routes around its endpoint bodies when the ports face away", () => {
  const bodies = [{ x: 800, y: 0, width: 260, height: 430 }, { x: 100, y: -156, width: 260, height: 430 }];
  for (const [from, to, fromDirection, toDirection] of [
    [p(1066, 170), p(94, 14), right, left],
    [p(94, 14), p(1066, 170), left, right]
  ]) {
    const path = ends(planOrthogonalCreation({ from, to, fromDirection, toDirection, bodies }));
    assertAxes(path);
    assert.ok((path[1].x - from.x) * fromDirection.x >= 33);
    assert.ok((path.at(-2).x - to.x) * toDirection.x >= 33);
    assert.ok(path.some(point => point.y < -156 || point.y > 430));
  }
  const vertical = planOrthogonalCreation({ from: p(30, 0), to: p(100, -100), fromDirection: top, toDirection: bottom });
  assert.equal(vertical.from.x, vertical.routePoints[0].x);
  assert.ok(vertical.routePoints[0].y < vertical.from.y && vertical.routePoints.at(-1).y > vertical.to.y);
});

test("Create Corner adds an editable point without changing the existing path", () => {
  const from = p(0, 0), to = p(180, 0);
  const added = addWireRoutePoint({ wire: { id: "wire", routeStyle: "orthogonal" }, from, to,
    nearestPoint: p(90, 0), segmentIndex: 0, preserveRoutePoints: true });
  assert.deepEqual(added.routePoints, [p(90, 0)]);
  const model = createOrthogonalRouteModel({ from, to, routePoints: added.routePoints, preserveRoutePoints: true,
    fromDirection: right, toDirection: left });
  assert.ok(sameOrthogonalRouteGeometry(model.fullPoints, [from, to]));
  const changed = model.moveCorner(0, p(90, 30));
  assertAxes([from, ...changed.routePoints, to]);
  assert.deepEqual(changed.routePoints, [p(90, 0), p(90, 30), p(123, 30), p(123, 0)]);
});
test("segment and corner drag cannot cross their socket stubs", () => {
  const model = createOrthogonalRouteModel({ from: p(0, 0), to: p(100, 70), fromDirection: right, toDirection: left,
    routePoints: [p(50, 0), p(50, 70)], preserveRoutePoints: true });
  assert.equal(model.moveSegment(1, -80).fixed, 33);
  assert.equal(model.moveSegment(1, 200).fixed, 67);
  assert.equal(model.moveCorner(0, p(-80, 3)).routePoints[0].x, 33);
  const vertical = createOrthogonalRouteModel({ from: p(0, 0), to: p(70, 100), fromDirection: bottom, toDirection: top,
    routePoints: [p(0, 50), p(70, 50)] });
  assert.equal(vertical.moveSegment(1, 240).fixed, 67);
});

test("snapping a corner removes only the local overlapping spur after the drag", () => {
  const from = p(100, 50), to = p(700, 240);
  const prefix = [{ ...p(240, 50), id: "existing-backtrack" }, p(190, 50), p(190, 90)];
  const routePoints = [...prefix, p(385, 90), p(385, 200), p(340, 200), p(340, 240)];
  const model = createOrthogonalRouteModel({ from, to, routePoints, fromDirection: right, toDirection: left, preserveRoutePoints: true });
  for (const zoom of [.3, 1, 1.6]) {
    const move = model.moveCorner(4, p(415, 240 - 4 / zoom), { snapZoom: zoom });
    assert.deepEqual(move.cornerSnap.guides, { y: 240 });
    assert.deepEqual(move.routePoints.slice(-3), [p(415, 90), p(415, 240), p(340, 240)], "preview stays snapped while dragging");
    assert.deepEqual(move.cornerSnap.routePoints, [...prefix, p(415, 90), p(415, 240)]);
    assert.equal(move.cornerSnap.pointIndex, 4);
  }
  assert.equal(model.moveCorner(4, p(415, 235)).cornerSnap, undefined, "snapping can be off");
  assert.equal(model.moveCorner(4, p(415, 232), { snapZoom: 1 }).cornerSnap, undefined, "outside snap tolerance");
  assert.equal(model.moveCorner(4, p(300, 238), { snapZoom: 1 }).cornerSnap, undefined, "outside target run");
  assert.equal(model.moveCorner(4, p(685, 238), { snapZoom: 1 }).cornerSnap, undefined, "socket lead must not get too short");
});

test("corner spur cleanup works in reverse and on a vertical run", () => {
  const transpose = ({ x, y }) => p(y, x);
  const points = [p(700, 240), p(340, 240), p(340, 200), p(385, 200), p(385, 50), p(100, 50)].map(transpose);
  const model = createOrthogonalRouteModel({ from: points[0], to: points.at(-1), routePoints: points.slice(1, -1),
    fromDirection: top, toDirection: bottom, preserveRoutePoints: true });
  const move = model.moveCorner(2, transpose(p(415, 238)), { snapZoom: 1 });
  assert.deepEqual(move.cornerSnap.guides, { x: 240 });
  assert.deepEqual(move.cornerSnap.routePoints, [p(240, 415), p(50, 415)]);
  assert.equal(move.cornerSnap.pointIndex, 0);
});

test("selected orthogonal hits win ties and Option cycling leaves other route types alone", () => {
  const entries = ["b", "a", "c"].map(id => ({ payload: { wire: { id, routeStyle: "orthogonal" } } }));
  const scene = { selectedWireIds: new Set(["b"]), wireIndex: { queryRect: () => entries },
    wireRenderPolyline: () => [p(0, 0), p(100, 0)], isOrdinaryOrthogonalWire: wire => wire.routeStyle === "orthogonal" };
  assert.equal(hitTestWire(scene, p(37, 0), 10, { zoom: .7 }).wire.wire.id, "b");
  assert.equal(hitTestWire(scene, p(37, 0), 10, { zoom: .7, cycle: true }).wire.wire.id, "c");
  scene.selectedWireIds = new Set(["c"]);
  assert.equal(hitTestWire(scene, p(37, 0), 10, { zoom: .7, cycle: true }).wire.wire.id, "a");
  entries[0].payload.wire.routeStyle = "bezier";
  assert.equal(hitTestWire(scene, p(37, 0), 10, { zoom: .7, cycle: true }).wire.wire.id, "b");
});

test("short run centers outrank nearby corners; exact endpoints and off-line picks do not", () => {
  const wire = { id: "wire" }, corner = { wire, point: p(80, 20) };
  const scene = { isOrdinaryOrthogonalWire: () => true, orthogonalSegmentInfo: () => ({ draggable: true }) };
  const span = { wire, segmentIndex: 1, a: p(80, 20), b: p(80, 29) };
  for (const zoom of [.2, .65, 1.7]) {
    assert.equal(shortOrthogonalSpanWins(scene, corner, { ...span, point: p(80, 24.5), distance: .3 / zoom }, zoom), true);
    assert.equal(shortOrthogonalSpanWins(scene, corner, { ...span, point: p(80, 20), distance: 0 }, zoom), false);
    assert.equal(shortOrthogonalSpanWins(scene, corner, { ...span, point: p(80, 24.5), distance: 3 / zoom }, zoom), false);
  }
});

test("existing authored bends keep their translated geometry on duplicate and replay as one cable edit", async () => {
  const project = cableTypeSelectionFixture();
  project.wireMode = "orthogonal";
  project.connections = project.connections.slice(0, 1);
  const next = structuredClone(project);
  const bends = [p(515, 170), p(515, 220), p(545, 220), p(545, 170)];
  Object.assign(next.connections[0], { manualRoute: true, manualRouteStyle: "orthogonal", routePoints: bends });
  const state = createTopologyReplayState("bend");
  const command = await createTopologyCommand(project, next, { state, intent: "route-edit" });
  assert.equal(command.changes.length, 1);
  assert.deepEqual((await replayTopologyCommand(project, command, state)).project.connections[0].routePoints, bends);
  const items = next.devices.map(device => ({ type: "device", id: device.instanceId }));
  const payload = createCanvasClipboardPayload(next, items, { x: 0, y: 0, width: 1040, height: 430 });
  const plan = prepareCanvasClipboardPaste(payload, next, p(300, 500));
  const copy = plan.additions.connections[0], origin = plan.additions.devices[0];
  const restore = point => p(point.x - origin.x, point.y - origin.y);
  assert.notEqual(copy.id, project.connections[0].id);
  assert.ok(sameOrthogonalRouteGeometry(copy.routePoints.map(restore), bends));
});
