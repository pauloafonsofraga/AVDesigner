import test from "node:test";
import assert from "node:assert/strict";
import { DragSession } from "../src/engine/dragSession.js";
import { SceneGraph } from "../src/engine/sceneGraph.js";

const point = (x, y) => ({ x, y });
const device = (id, x, y) => ({ id, kind: "device", x, y, width: 100, height: 80, connectors: [] });
function graphAt(referenceX = 550, referenceY = 300, ...others) {
  const scene = new SceneGraph();
  scene.setData({ devices: [device("moving", 100, 200), device("reference", referenceX, referenceY), ...others] });
  return scene;
}
const dragFor = (scene, snapMode = "edge") => new DragSession({
  scene, selectedIds: ["moving"], startWorld: point(0, 0), enableSnapping: true, snapMode
});

test("a horizontal rail retains the alignment and guide far beyond its reference, only for one drag", () => {
  const scene = graphAt(), drag = dragFor(scene);
  drag.update(point(240, 97));
  assert.equal(drag.dy, 100);
  assert.equal(drag.snapGuides.y, 300);
  drag.update(point(2000, 250));
  assert.deepEqual(point(drag.dx, drag.dy), point(2000, 100));
  assert.equal(drag.snapGuides.y, 300);
  assert.equal(drag.snapGuides.allowViewportFallback, true);
  assert.deepEqual(point(scene.getDevice("moving").x, scene.getDevice("moving").y), point(100, 200));
  drag.commit();
  assert.deepEqual(point(scene.getDevice("moving").x, scene.getDevice("moving").y), point(2100, 300));
  const next = dragFor(scene);
  next.update(point(30, 40));
  assert.deepEqual(point(next.dx, next.dy), point(30, 40));
  assert.equal(next.snapGuides, null);
});

test("a vertical rail holds just one coordinate and Snap Off restores free motion", () => {
  const drag = dragFor(graphAt(420, 900));
  drag.update(point(317, 520));
  assert.equal(drag.dx, 320);
  assert.equal(drag.snapGuides.x, 420);
  drag.update(point(540, 1900));
  assert.deepEqual(point(drag.dx, drag.dy), point(320, 1900));
  assert.equal(drag.snapGuides.x, 420);
  drag.update(point(550, 1900), { snappingEnabled: false });
  assert.deepEqual(point(drag.dx, drag.dy), point(550, 1900));
  assert.equal(drag.snapGuides, null);
});

test("a rail stops at a blocking device without breaking its alignment", () => {
  const drag = dragFor(graphAt());
  drag.update(point(240, 97));
  drag.update(point(410, 125));
  assert.ok(drag.dx <= 338.1 && drag.dx > 337);
  assert.equal(drag.dy, 100);
  assert.equal(drag.snapGuides.y, 300);
  assert.equal(drag.placementDiagnostics.overlapAmount, 0);
});

test("crossing a guide head-on stays transient, then sliding along it can latch", () => {
  const drag = dragFor(graphAt());
  drag.update(point(0, 97));
  assert.equal(drag.dy, 100);
  assert.equal(drag.snapGuides.edgeY.y, 300);
  drag.update(point(0, 125));
  assert.equal(drag.dy, 125);
  drag.update(point(0, 98));
  drag.update(point(40, 98));
  assert.equal(drag.snapGuides.y, 300);
  drag.update(point(-1800, 400));
  assert.equal(drag.dy, 100);
});

test("departing an existing alignment does not latch; Shift and spacing snaps remain independent", () => {
  const departing = dragFor(graphAt(550, 200));
  departing.update(point(230, 7));
  assert.equal(departing.snapGuides?.y ?? null, null);
  departing.update(point(235, 104));
  assert.equal(departing.dy, 104);

  const shifted = dragFor(graphAt());
  shifted.update(point(240, 97), { axisLockRequested: true });
  assert.deepEqual(point(shifted.dx, shifted.dy), point(240, 0));

  const spacing = dragFor(graphAt(550, 200), "spacing");
  spacing.update(point(297, 0));
  assert.equal(spacing.dx, 300);
  assert.equal(spacing.snapGuides.measure.distance, 50);
  spacing.update(point(280, -200));
  assert.deepEqual(point(spacing.dx, spacing.dy), point(280, -200));
  assert.equal(spacing.snapGuides, null);
});
