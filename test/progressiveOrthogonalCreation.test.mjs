import test from "node:test";
import assert from "node:assert/strict";
import { finishProgressiveOrthogonalRoute, previewProgressiveOrthogonalRoute, progressiveOrthogonalTip } from "../src/engine/orthogonalRouting.js";
import { createTopologyCommand, createTopologyReplayState, replayTopologyCommand } from "../src/engine/topologyCommandProtocol.js";
import { cableTypeSelectionFixture } from "../fixtures/cable-type-selection.mjs";

const p = (x, y) => ({ x, y });

for (const zoom of [.3, 1, 1.6]) {
  test(`the held first turn previews both legs and does not jump on release at ${zoom * 100}%`, () => {
    const draft = { from: p(60, 30), corners: [], direction: p(1, 0), zoom };
    const preview = pointer => previewProgressiveOrthogonalRoute({ ...draft, pointer });
    assert.deepEqual(preview(p(180, 30 + 3 / zoom)), { from: draft.from, routePoints: [], to: p(180, 30) });
    assert.deepEqual(preview(p(90, 120)), { from: draft.from, routePoints: [], to: p(90, 30) },
      "no preview turn when the lead is too short to fix");
    const pointer = p(180, 120);
    const held = preview(pointer);
    assert.deepEqual(held, { from: draft.from, routePoints: [p(180, 30)], to: pointer });
    assert.deepEqual(preview(p(195, 120)).routePoints, [p(195, 30)], "the held bend still follows the pointer");
    assert.deepEqual(draft.corners, []);
    const fixed = progressiveOrthogonalTip({ ...draft, pointer, lock: true });
    assert.deepEqual(previewProgressiveOrthogonalRoute({ ...draft, pointer, corners: [fixed] }), held);
  });

  test(`each fixed bend starts a new two-leg preview at ${zoom * 100}%`, () => {
    const draft = { from: p(60, 30), direction: p(1, 0), zoom };
    const a = p(180, 30), b = p(180, 120), c = p(270, 120);
    const preview = (corners, pointer) => previewProgressiveOrthogonalRoute({ ...draft, corners, pointer });
    const lock = (corners, pointer) => progressiveOrthogonalTip({ ...draft, corners, pointer, lock: true });
    const first = [a];
    assert.deepEqual(preview(first, p(115, 105)), { from: draft.from, routePoints: [a, p(180, 105)], to: p(115, 105) });
    assert.deepEqual(preview(first, p(270, 30 + 3 / zoom)), { from: draft.from, routePoints: [], to: a },
      "do not skip the current leg when only the next axis moves");
    const horizontal = preview(first, c);
    assert.deepEqual(horizontal, { from: draft.from, routePoints: [a, b], to: c });
    const second = [a, lock(first, c)];
    assert.deepEqual(second, [a, b]);
    assert.deepEqual(preview(second, c), horizontal);
    const pointer = p(270, 185);
    const vertical = preview(second, pointer);
    assert.deepEqual(vertical, { from: draft.from, routePoints: [a, b, c], to: pointer });
    assert.deepEqual(preview([...second, lock(second, pointer)], pointer), vertical);
    assert.deepEqual(first, [a], "preview points do not alter the fixed bends");
  });

  test(`orthogonal legs alternate and ignore sub-threshold motion at ${zoom * 100}%`, () => {
    const args = { from: p(60, 30), corners: [], direction: p(1, 0), zoom };
    const tip = (pointer, lock = false) => progressiveOrthogonalTip({ ...args, pointer, lock });
    assert.deepEqual(tip(p(40, 200), true), args.from, "the first leg cannot reverse into the device");
    assert.deepEqual(tip(p(90, 200), true), args.from, "do not fix an undersized socket lead");
    const a = tip(p(180, 290), true);
    assert.deepEqual(a, p(180, 30));
    args.corners = [a];
    assert.deepEqual(tip(p(270, 30 + 3 / zoom)), a);
    const b = tip(p(193, 120), true);
    assert.deepEqual(b, p(180, 120));
    args.corners = [a, b];
    assert.deepEqual(tip(p(290, 153)), p(290, 120));
  });
}

test("a vertical-first port projects along its actual outward direction", () => {
  const args = { from: p(100, 100), corners: [], direction: p(0, -1), zoom: 1.6, lock: true };
  const first = progressiveOrthogonalTip({ ...args, pointer: p(180, 50) });
  assert.deepEqual(first, p(100, 50));
  assert.deepEqual(progressiveOrthogonalTip({ ...args, corners: [first], pointer: p(150, 20) }), p(150, 50));
  assert.deepEqual(previewProgressiveOrthogonalRoute({ ...args, pointer: p(180, 50) }),
    { from: args.from, to: p(180, 50), routePoints: [first] });
});

test("joining a destination keeps authored bends and its outward entry", () => {
  const corners = [p(150, 30), p(150, 100), p(245, 100)];
  const args = { from: p(60, 30), corners, direction: p(1, 0), to: p(395, 140), toDirection: p(-1, 0),
    bodies: [{ x: 400, y: 0, width: 100, height: 200 }] };
  const route = finishProgressiveOrthogonalRoute(args);
  assert.deepEqual(route.routePoints, [...corners, p(245, 140)]);
  assert.deepEqual(corners, [p(150, 30), p(150, 100), p(245, 100)]);
  assert.equal(finishProgressiveOrthogonalRoute({ ...args, toDirection: p(1, 0) }), null);
  assert.equal(finishProgressiveOrthogonalRoute({ ...args, from: p(60, 40) }), null,
    "do not invent a new first bend if the source moved during the draft");
});

test("the last joint does not reverse a fixed segment when the cursor lands on its axis", () => {
  const args = { from: p(60, 30), corners: [p(150, 30)], direction: p(1, 0),
    to: p(90, 30), toDirection: p(-1, 0) };
  assert.equal(finishProgressiveOrthogonalRoute(args), null);
});

test("collaboration replays the saved authored points rather than recalculating the gesture", async () => {
  const before = cableTypeSelectionFixture();
  const [connection] = before.connections;
  before.connections = [];
  const route = finishProgressiveOrthogonalRoute({ from: p(266, 170), direction: p(1, 0),
    corners: [p(440, 170), p(440, 250), p(600, 250)], to: p(774, 170), toDirection: p(-1, 0) });
  const after = { ...before, connections: [{ ...connection,
    routeStyle: route.routeStyle, manualRouteStyle: route.routeStyle, manualRoute: true, routeAutomatic: false,
    routePoints: route.routePoints }] };
  const state = createTopologyReplayState("progressive-creation");
  const command = await createTopologyCommand(before, after, { state, intent: "create wire" });
  assert.equal(command.changes.length, 1);
  const { project } = await replayTopologyCommand(before, command, state);
  assert.deepEqual(project.connections, after.connections);
});
