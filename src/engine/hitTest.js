import {layerEditable,layerVisible} from './projectLayers.js';
import { stageboxFanoutBranchPoints, stageboxNodeHitRadius } from "./stageboxNodeGeometry.js";
const layerHitAllowed=(scene,item)=>scene.readOnly ? Boolean(item) && layerVisible(item) : layerEditable(item);

export function screenToWorld(camera, point) {
  return {
    x: camera.x + point.x / camera.zoom,
    y: camera.y + point.y / camera.zoom
  };
}

export function hitTestDevice(scene, worldPoint, predicate = null) {
  const start = performance.now();
  const hits = scene.spatialIndex.queryPoint(worldPoint);
  if (scene.meta?.projectLayers?.length) hits.sort((a,b)=>(a.payload?.device?.layerOrder || 0)-(b.payload?.device?.layerOrder || 0));
  let result = null;
  for (let index = hits.length - 1; index >= 0; index -= 1) {
    const item = hits[index];
    const device = item?.payload?.device;
    const canvasDevice = device ? scene.canvasDeviceForId?.(device.id) || device : null;
    if (layerHitAllowed(scene,device) && (!predicate || predicate(device))
      && (scene.isCompactRackDevice?.(device) || !["adapter","image-object"].includes(canvasDevice.kind) || adapterContainsWorldPoint(canvasDevice, worldPoint))) {
      result = device;
      break;
    }
  }
  return {
    device: result,
    ms: performance.now() - start
  };
}

export function hitTestRack(scene, worldPoint) {
  const start = performance.now();
  const hits = scene.rackIndex?.queryPoint?.(worldPoint) || [];
  let result = null;
  for (let index = hits.length - 1; index >= 0; index -= 1) {
    const rack = hits[index]?.payload?.rack || hits[index]?.rack;
    if (layerHitAllowed(scene,rack)) {
      result = rack;
      break;
    }
  }
  return {
    rack: result,
    candidates: hits.length,
    ms: performance.now() - start
  };
}

export function hitTestConnector(scene, worldPoint, tolerance = 10, zoom = 1) {
  const start = performance.now();
  const candidates = scene.connectorIndex.queryRect(toleranceRect(worldPoint, tolerance));
  let best = null;
  let bestDistance = Infinity;
  candidates.forEach(item => {
    const payload = item.payload || item;
    const point = payload.point || item.point;
    const connector = payload.connector || item.connector;
    const device = payload.device || item.device;
    if (!point || !connector || !layerHitAllowed(scene,device)) return;
    if (scene.meta?.projectLayers?.length && (hitTestDevice(scene,worldPoint).device?.layerOrder || 0) > (device.layerOrder || 0)) return;
    const distance = Math.hypot(point.x - worldPoint.x, point.y - worldPoint.y);
    const radius = device.kind === "jump" ? Math.max(tolerance * 1.9, device.visual?.jumpLoomId || device.visual?.jumpMultiCoreId ? 22 : 0)
      : device.visual?.stageboxNodeOnly ? Math.min(tolerance, stageboxNodeHitRadius(device, zoom)) : tolerance;
    if (distance <= radius && distance < bestDistance) {
      bestDistance = distance;
      const anchor = payload.anchor || null;
      const anchorId = String(payload.anchorId || anchor?.id || "");
      const logicalKey = payload.logicalKey || `${device.id}:${connector.id}`;
      best = {
        device,
        connector,
        anchor,
        anchorId,
        anchorKey: payload.anchorKey || item.id || "",
        rackPresentation: payload.rackPresentation || null,
        logicalKey,
        point,
        distance,
        key: logicalKey
      };
    }
  });
  return {
    connector: best,
    candidates: candidates.length,
    ms: performance.now() - start
  };
}

export function hitTestRoutePoint(scene, worldPoint, tolerance = 10, predicate = null) {
  const start = performance.now();
  const candidates = scene.routePointIndex.queryRect(toleranceRect(worldPoint, tolerance));
  let best = null;
  let bestDistance = Infinity;
  candidates.forEach(item => {
    const point = item.payload?.point || item.point;
    const wire = item.payload?.wire || item.wire;
    const pointIndex = item.payload?.pointIndex ?? item.pointIndex;
    if (!point || !layerHitAllowed(scene,wire)) return;
    const distance = Math.hypot(point.x - worldPoint.x, point.y - worldPoint.y);
    if (distance <= tolerance && distance < bestDistance) {
      const candidate = { wire, point, pointIndex, distance, key: `${wire.id}:${pointIndex}` };
      if (predicate && !predicate(candidate)) return;
      bestDistance = distance;
      best = candidate;
    }
  });
  return {
    routePoint: best,
    candidates: candidates.length,
    ms: performance.now() - start
  };
}

export function hitTestWire(scene, worldPoint, tolerance = 8, { zoom = 0, cycle = false } = {}) {
  const start = performance.now();
  const candidates = scene.wireIndex.queryRect(toleranceRect(worldPoint, tolerance));
  let best = null;
  let bestDistance = Infinity;
  const hits = zoom > 0 ? [] : null;
  candidates.forEach(item => {
    const wire = item.payload?.wire || item.wire;
    if (!layerHitAllowed(scene,wire) || wire.selectable === false) return;
    if (scene.meta?.projectLayers?.length && (hitTestDevice(scene,worldPoint).device?.layerOrder || 0) > (wire.layerOrder || 0)) return;
    const breakout = item.payload?.breakout || item.breakout;
    const points = breakout?.points || scene.wireRenderPolyline(wire);
    const result = distanceToPolyline(points, worldPoint);
    if (result.distance > tolerance) return;
    const hit = { wire, breakout, distance: result.distance, segmentIndex: result.segmentIndex, point: result.point };
    if (hits) {
      hit.a = points[result.segmentIndex];
      hit.b = points[result.segmentIndex + 1];
      hits.push(hit);
    }
    if (result.distance <= tolerance && result.distance < bestDistance) {
      bestDistance = result.distance;
      best = hit;
    }
  });
  const ordinary = hit => !hit.breakout && scene.isOrdinaryOrthogonalWire?.(hit.wire);
  let overlapCount = 0;
  if (hits && best && ordinary(best)) {
    const tied = hits.filter(hit => (hit.distance - bestDistance) * zoom <= .5 && ordinary(hit));
    overlapCount = tied.length;
    if (cycle && tied.length > 1) {
      tied.sort((a, b) => a.wire.id.localeCompare(b.wire.id));
      const index = tied.findIndex(hit => scene.selectedWireIds?.has(hit.wire.id));
      best = tied[(index + 1) % tied.length];
    } else {
      best = tied.find(hit => scene.selectedWireIds?.has(hit.wire.id)) || best;
    }
  }
  return {
    wire: best,
    ...(hits ? { overlapCount } : {}),
    candidates: candidates.length,
    ms: performance.now() - start
  };
}

export function shortOrthogonalSpanWins(scene, routePoint, wireHit, zoom) {
  if (!routePoint || wireHit?.wire !== routePoint.wire || !wireHit.a || !wireHit.b ||
      !scene.isOrdinaryOrthogonalWire?.(wireHit.wire) ||
      !scene.orthogonalSegmentInfo(wireHit.wire.id, wireHit.segmentIndex).draggable) return false;
  const { a, b, point, distance } = wireHit;
  const length = Math.hypot(b.x - a.x, b.y - a.y) * zoom;
  const from = Math.hypot(point.x - a.x, point.y - a.y) * zoom;
  // The center of a short span is a segment target; its endpoints and the
  // off-line area around them still belong to the corner handles.
  return length <= 24 && distance * zoom <= 2.5 && from > length * .13 && from < length * .87;
}

export function hitTestStageboxFanoutBranch(scene, worldPoint, tolerance = 8) {
  const { device } = hitTestDevice(scene, worldPoint);
  if (!device?.visual?.stageboxNodeOnly?.root) return null;
  let best = null;
  for (const connector of device.connectors) {
    if (!scene.isConnectorVisibleOnCanvas(device, connector)) continue;
    // The shared start is not a distinct branch hit target.
    const points = stageboxFanoutBranchPoints(device, connector).slice(4);
    const { distance } = distanceToPolyline(points, worldPoint);
    if (distance <= tolerance && (!best || distance < best.distance)) best = { device, connector, distance };
  }
  return best;
}

export function hitTestLoom(scene, worldPoint, tolerance = 8) {
  return hitTestSelectedLoomRoutePoint(scene, worldPoint, tolerance)
    || hitTestLoomGateway(scene, worldPoint, tolerance)
    || hitTestLoomTrunk(scene, worldPoint, tolerance);
}

export function hitTestLoomPortal(scene, worldPoint, tolerance = 8) {
  const candidates = scene.loomPortalIndex?.queryRect(toleranceRect(worldPoint, tolerance + 20)) || [];
  let best = null;
  for (const item of candidates) {
    const portal = item.payload;
    if (!portal?.point) continue;
    if (!layerHitAllowed(scene,scene.looms?.find(loom=>loom.id===portal.loomId))) continue;
    const distance = Math.hypot(worldPoint.x - portal.point.x, worldPoint.y - portal.point.y);
    if (distance <= tolerance + 17 && (!best || distance < best.distance)) best = { ...portal, distance };
  }
  return best;
}

export function hitTestSelectedLoomRoutePoint(scene, worldPoint, tolerance = 8) {
  let best = null;
  const selected = scene.looms?.find(item => item.id === scene.selectedLoomId);
  if (selected && !layerHitAllowed(scene,selected)) return null;
  for (const [index, point] of (selected?.routePoints || []).entries()) {
    if (point.id === selected.jumpRouting?.entryAnchorId) continue;
    const distance = Math.hypot(worldPoint.x - point.x, worldPoint.y - point.y);
    if (distance <= tolerance + 6 && (!best || distance < best.distance)) {
      best = { loomId: selected.id, part: "route-point", pointIndex: index, distance, point };
    }
  }
  return best;
}

export function hitTestLoomGateway(scene, worldPoint, tolerance = 8) {
  let best = null;
  for (const plan of scene.loomPlans || []) {
    if (!layerHitAllowed(scene,plan)) continue;
    for (const [part, point] of [["sideA", plan.headA], ["sideB", plan.headB]]) {
      if (part === "sideB" && plan.hiddenHeadB) continue;
      const distance = Math.hypot(worldPoint.x - point.x, worldPoint.y - point.y);
      if (distance <= 13 + tolerance && (!best || distance < best.distance)) {
        best = { loomId: plan.loomId, part, distance, point };
      }
    }
  }
  return best;
}

export function hitTestLoomTrunk(scene, worldPoint, tolerance = 8) {
  let best = null;
  for (const plan of scene.loomPlans || []) {
    if (!layerHitAllowed(scene,plan)) continue;
    for (const [sectionIndex, section] of (plan.visibleTrunkSections || [plan.trunk]).entries()) {
      const hit = distanceToPolyline(section, worldPoint);
      if (hit.distance <= 7 + tolerance && (!best || hit.distance < best.distance)) {
        best = { loomId: plan.loomId, part: "trunk", distance: hit.distance,
          point: hit.point, segmentIndex: hit.segmentIndex, sectionIndex };
      }
    }
  }
  return best;
}

export function loomsInRect(scene, rect) {
  // Match Engine intersection marquee semantics using only physical sections.
  const intersects = (a, b) => {
    let low = 0, high = 1;
    for (const [origin, delta, min, max] of [
      [a.x, b.x - a.x, rect.x, rect.x + rect.width],
      [a.y, b.y - a.y, rect.y, rect.y + rect.height]
    ]) {
      if (!delta) { if (origin < min || origin > max) return false; continue; }
      const first = (min - origin) / delta, last = (max - origin) / delta;
      low = Math.max(low, Math.min(first, last));
      high = Math.min(high, Math.max(first, last));
      if (low > high) return false;
    }
    return true;
  };
  return (scene.loomPlans || []).filter(plan => (plan.visibleTrunkSections || [plan.trunk])
    .some(section => section.some((point, index) => index && intersects(section[index - 1], point))))
    .map(plan => plan.loomId);
}

export function distanceToPolyline(points, point) {
  let best = { distance: Infinity, segmentIndex: -1, point: null };
  for (let index = 1; index < points.length; index += 1) {
    const candidate = distanceToSegment(point, points[index - 1], points[index]);
    if (candidate.distance < best.distance) {
      best = { ...candidate, segmentIndex: index - 1 };
    }
  }
  return best;
}

export function distanceToSegment(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;
  if (!lengthSq) {
    return {
      distance: Math.hypot(point.x - a.x, point.y - a.y),
      point: { ...a },
      t: 0
    };
  }
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSq));
  const projection = {
    x: a.x + dx * t,
    y: a.y + dy * t
  };
  return {
    distance: Math.hypot(point.x - projection.x, point.y - projection.y),
    point: projection,
    t
  };
}

function toleranceRect(point, tolerance) {
  return {
    x: point.x - tolerance,
    y: point.y - tolerance,
    width: tolerance * 2,
    height: tolerance * 2
  };
}
import { adapterContainsWorldPoint } from "./adapterRotation.js";
