import test from "node:test";
import assert from "node:assert/strict";
import { createOrthogonalRouteModel, planOrthogonalCreation, sameOrthogonalRouteGeometry } from "../src/engine/orthogonalRouting.js";
import { hitTestWire, shortOrthogonalSpanWins } from "../src/engine/hitTest.js";
import { createTopologyCommand, createTopologyReplayState, replayTopologyCommand } from "../src/engine/topologyCommandProtocol.js";
import { createCanvasClipboardPayload, prepareCanvasClipboardPaste } from "../src/engine/canvasClipboard.js";
import { cableTypeSelectionFixture } from "../fixtures/cable-type-selection.mjs";

const p = (x, y) => ({ x, y });
const left = p(-1, 0), right = p(1, 0), top = p(0, -1), bottom = p(0, 1);
const ends = plan => [plan.from, ...plan.routePoints, plan.to];
const assertAxes = points => points.slice(1).forEach((b, i) =>
  assert.notEqual(b.x === points[i].x, b.y === points[i].y, "one axis changes per segment"));

test("Shift can change the initial free axis while retaining socket stubs and the default shape", () => {
  const options = { from: p(106, 36), to: p(394, 108), fromDirection: right, toDirection: left,
    bodies: [{ x: 0, y: 0, width: 100, height: 80 }, { x: 400, y: 80, width: 100, height: 80 }],
    baseline: [p(266, 36), p(266, 108)] };
  const normal = planOrthogonalCreation(options), alternate = planOrthogonalCreation({ ...options, alternate: true });
  assert.deepEqual(normal.routePoints, options.baseline);
  assert.equal(alternate.limited, false);
  assert.notDeepEqual(alternate.routePoints, normal.routePoints);
  assert.equal(alternate.routePoints[0].x, 139);
  assert.notEqual(alternate.routePoints[1].y, 36);
  assert.deepEqual(alternate.from, normal.from);
  assert.deepEqual(alternate.to, normal.to);
  assertAxes(ends(alternate));
});

test("outward-facing sockets can toggle to a safe alternate beyond the simple elbows", () => {
  const options = { from: p(1066, 170), to: p(94, 14), fromDirection: right, toDirection: left,
    bodies: [{ x: 800, y: 0, width: 260, height: 430 }, { x: 100, y: -156, width: 260, height: 430 }] };
  for (const reversed of [false, true]) {
    const ports = reversed
      ? { ...options, from: options.to, to: options.from, fromDirection: left, toDirection: right }
      : options;
    const sign = reversed ? -1 : 1;
    const normal = planOrthogonalCreation(ports);
    const alternate = planOrthogonalCreation({ ...ports, alternate: true });
    assertAxes(ends(alternate));
    assert.equal(alternate.limited, false);
    assert.deepEqual(alternate.from, normal.from);
    assert.deepEqual(alternate.to, normal.to);
    assert.equal((normal.routePoints[0].x - normal.from.x) * sign, 33);
    assert.ok((alternate.routePoints[0].x - alternate.from.x) * sign > 33);
    assert.ok((alternate.to.x - alternate.routePoints.at(-1).x) * sign >= 33);
    assert.ok(alternate.routePoints.some(point => point.y < -156 || point.y > 430));
  }
});

test("collinear ports signal a fallback, and reversed ports use a route outside both bodies", () => {
  const options = { from: p(100, 70), to: p(300, 70), fromDirection: right, toDirection: left, alternate: true };
  const straight = planOrthogonalCreation(options);
  assert.equal(straight.limited, true);
  assert.deepEqual(ends(straight), [options.from, options.to]);
  const swapped = planOrthogonalCreation({ ...options, from: p(420, 70), to: p(95, 70),
    bodies: [{ x: 320, y: 0, width: 94, height: 125 }, { x: 101, y: 0, width: 94, height: 125 }] });
  const path = ends(swapped);
  assertAxes(path);
  assert.ok(path[1].x > path[0].x && path.at(-2).x < path.at(-1).x);
  assert.ok(path.some(point => point.y < 0 || point.y > 125));
  const vertical = planOrthogonalCreation({ from: p(30, 0), to: p(100, -100), fromDirection: top, toDirection: bottom });
  assert.equal(vertical.from.x, vertical.routePoints[0].x);
  assert.ok(vertical.routePoints[0].y < vertical.from.y && vertical.routePoints.at(-1).y > vertical.to.y);
});

test("a dogleg changes only the picked span, is editable, and cannot collapse the sockets", () => {
  const model = createOrthogonalRouteModel({ from: p(0, 0), to: p(180, 0), preserveRoutePoints: true });
  const dogleg = model.insertDogleg(0, p(20, 0), 21, 14);
  assert.deepEqual(dogleg, [p(33, 0), p(33, 21), p(61, 21), p(61, 0)]);
  assert.equal(model.insertDogleg(0, p(20, 0), 0, 14), null);
  assert.equal(createOrthogonalRouteModel({ from: p(0, 0), to: p(45, 0) }).insertDogleg(0, p(20, 0), 21, 14), null);
  const edited = createOrthogonalRouteModel({ from: model.from, to: model.to, routePoints: dogleg });
  assertAxes(edited.fullPoints);
  assert.deepEqual(edited.moveSegment(2, 40).routePoints, [p(33, 0), p(33, 40), p(61, 40), p(61, 0)]);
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

test("a dogleg keeps its translated geometry on duplicate and replays as one cable edit", async () => {
  const project = cableTypeSelectionFixture();
  project.wireMode = "orthogonal";
  project.connections = project.connections.slice(0, 1);
  const next = structuredClone(project);
  const model = createOrthogonalRouteModel({ from: p(266, 170), to: p(774, 170) });
  const dogleg = model.insertDogleg(0, p(530, 170), 220, 15);
  Object.assign(next.connections[0], { manualRoute: true, manualRouteStyle: "orthogonal", routePoints: dogleg });
  const state = createTopologyReplayState("dogleg");
  const command = await createTopologyCommand(project, next, { state, intent: "dogleg" });
  assert.equal(command.changes.length, 1);
  assert.deepEqual((await replayTopologyCommand(project, command, state)).project.connections[0].routePoints, dogleg);
  const items = next.devices.map(device => ({ type: "device", id: device.instanceId }));
  const payload = createCanvasClipboardPayload(next, items, { x: 0, y: 0, width: 1040, height: 430 });
  const plan = prepareCanvasClipboardPaste(payload, next, p(300, 500));
  const copy = plan.additions.connections[0], origin = plan.additions.devices[0];
  const restore = point => p(point.x - origin.x, point.y - origin.y);
  assert.notEqual(copy.id, project.connections[0].id);
  assert.ok(sameOrthogonalRouteGeometry(copy.routePoints.map(restore), dogleg));
});
