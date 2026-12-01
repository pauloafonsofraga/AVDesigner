export const ORTHOGONAL_WIRE_SPACING = 15;
export const ORTHOGONAL_EXIT_OFFSET = 33;
export const ORTHOGONAL_WIRE_SNAP_STEPS = [10, 15, 20, 25, 30];
const AUTO_LANE_SPACING = 30;
const AUTO_OVERLAP_TOLERANCE = 1;
const AUTO_MAX_LANE_STEPS = 32;

function orthogonalSnapTolerance(zoom) {
  return 6 / Math.max(0.05, Number(zoom) || 1);
}

function routeCoord(value) {
  return Math.round(Number(value) || 0);
}

function routePoint(point) {
  return {
    x: routeCoord(point?.x),
    y: routeCoord(point?.y),
  };
}

function sameOrthogonalPoint(a, b) {
  return routeCoord(a?.x) === routeCoord(b?.x) && routeCoord(a?.y) === routeCoord(b?.y);
}

function segmentOrientation(a, b) {
  if (sameOrthogonalPoint(a, b)) return null;
  if (routeCoord(a?.y) === routeCoord(b?.y)) return "h";
  if (routeCoord(a?.x) === routeCoord(b?.x)) return "v";
  return null;
}

function orthogonalSegmentFromPoints(a, b, metadata = {}) {
  const orientation = segmentOrientation(a, b);
  if (!orientation) return null;
  return {
    ...metadata,
    orientation,
    fixed: orientation === "h" ? routeCoord(a.y) : routeCoord(a.x),
    min: orientation === "h" ? Math.min(routeCoord(a.x), routeCoord(b.x)) : Math.min(routeCoord(a.y), routeCoord(b.y)),
    max: orientation === "h" ? Math.max(routeCoord(a.x), routeCoord(b.x)) : Math.max(routeCoord(a.y), routeCoord(b.y)),
    a: routePoint(a),
    b: routePoint(b),
  };
}

function inferredSegmentOrientation(a, b) {
  return segmentOrientation(a, b) ||
    (Math.abs(routeCoord(b?.x) - routeCoord(a?.x)) >= Math.abs(routeCoord(b?.y) - routeCoord(a?.y)) ? "h" : "v");
}

function isCollinear(a, b, c) {
  return (
    (routeCoord(a?.x) === routeCoord(b?.x) && routeCoord(b?.x) === routeCoord(c?.x)) ||
    (routeCoord(a?.y) === routeCoord(b?.y) && routeCoord(b?.y) === routeCoord(c?.y))
  );
}

function redundantPoint(a, b, c) {
  return isCollinear(a, b, c) &&
    (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y) >= 0;
}

export function sameOrthogonalRouteGeometry(before, after) {
  const shape = points => {
    const result = [];
    for (const point of routePointsWithoutCollinearCollapse(points)) {
      while (result.length >= 2 && redundantPoint(result.at(-2), result.at(-1), point)) result.pop();
      result.push(point);
    }
    return result;
  };
  const a = shape(before), b = shape(after);
  return a.length === b.length && a.every((point, i) => sameOrthogonalPoint(point, b[i]));
}

export function cleanEditedOrthogonalSegment(routePoints, from, to, segmentIndex) {
  const full = [routePoint(from), ...routePoints, routePoint(to)];
  const start = Math.max(1, segmentIndex - 1);
  let end = Math.min(full.length - 2, segmentIndex + 2);
  for (let i = start; i <= end;) {
    if (!full[i].id && redundantPoint(full[i - 1], full[i], full[i + 1])) {
      full.splice(i, 1);
      end -= 1;
      i = Math.max(start, i - 1);
    } else i += 1;
  }
  return full.slice(1, -1);
}

export function cleanOrthogonalRoutePoints(points = []) {
  const cleaned = [];
  points.forEach((point) => {
    const next = routePoint(point);
    if (cleaned.length && sameOrthogonalPoint(cleaned[cleaned.length - 1], next)) return;
    cleaned.push(next);
  });
  let changed = true;
  while (changed) {
    changed = false;
    for (let index = 1; index < cleaned.length - 1; index += 1) {
      if (isCollinear(cleaned[index - 1], cleaned[index], cleaned[index + 1])) {
        cleaned.splice(index, 1);
        changed = true;
        break;
      }
    }
  }
  return cleaned;
}

export function routePointsWithoutCollinearCollapse(points = [], keepIds = false) {
  const cleaned = [];
  points.forEach((point) => {
    const next = routePoint(point);
    if (cleaned.length && sameOrthogonalPoint(cleaned[cleaned.length - 1], next)) return;
    cleaned.push(keepIds && point.id ? { ...next, id: point.id } : next);
  });
  return cleaned;
}

export function storableRoutePointsWithoutCollinearCollapse(routePoints = [], from, to) {
  const full = routePointsWithoutCollinearCollapse([from, ...routePoints, to]);
  return full.slice(1, Math.max(1, full.length - 1));
}

// Route edit helpers can receive legacy projects, jump-node paths, and endpoint
// repairs that contain one stale diagonal span. Split those spans locally so
// the engine never renders or stores a non-orthogonal 90-degree route.
function ensureOrthogonalFullPath(points = [], keepIds = false) {
  const clean = routePointsWithoutCollinearCollapse(points, keepIds);
  if (clean.length < 2) return clean;
  const result = [];
  const lastIndex = clean.length - 1;
  for (let index = 0; index < lastIndex; index += 1) {
    const current = clean[index];
    const next = clean[index + 1];
    if (!result.length || !sameOrthogonalPoint(result[result.length - 1], current)) result.push(current);
    if (sameOrthogonalPoint(current, next) || segmentOrientation(current, next)) continue;
    const previous = result[result.length - 2];
    const previousOrientation = previous ? segmentOrientation(previous, current) : null;
    let bend;
    if (index === 0) {
      bend = { x: routeCoord(next.x), y: routeCoord(current.y) };
    } else if (index + 1 === lastIndex) {
      bend = { x: routeCoord(current.x), y: routeCoord(next.y) };
    } else if (previousOrientation === "h") {
      bend = { x: routeCoord(current.x), y: routeCoord(next.y) };
    } else {
      bend = { x: routeCoord(next.x), y: routeCoord(current.y) };
    }
    if (!sameOrthogonalPoint(result[result.length - 1], bend) && !sameOrthogonalPoint(bend, next)) result.push(bend);
  }
  const finalPoint = clean[lastIndex];
  if (!sameOrthogonalPoint(result[result.length - 1], finalPoint)) result.push(finalPoint);
  return routePointsWithoutCollinearCollapse(result, keepIds);
}

function storableOrthogonalInteriorPoints(routePoints = [], from, to, keepIds = false) {
  const full = ensureOrthogonalFullPath([from, ...routePoints, to], keepIds);
  return full.slice(1, Math.max(1, full.length - 1));
}

export function compactExcessOrthogonalRouteRuns(points = []) {
  const cleaned = routePointsWithoutCollinearCollapse(points);
  if (cleaned.length < 4) return cleaned;
  const result = [];
  let index = 0;
  while (index < cleaned.length) {
    const current = cleaned[index];
    const next = cleaned[index + 1];
    if (!next) {
      result.push(current);
      break;
    }
    const alignedX = routeCoord(current.x) === routeCoord(next.x);
    const alignedY = routeCoord(current.y) === routeCoord(next.y);
    if (!alignedX && !alignedY) {
      result.push(current);
      index += 1;
      continue;
    }
    const axis = alignedX ? "x" : "y";
    let runEnd = index + 1;
    while (
      runEnd + 1 < cleaned.length &&
      routeCoord(cleaned[runEnd + 1][axis]) === routeCoord(current[axis])
    ) {
      runEnd += 1;
    }
    const run = cleaned.slice(index, runEnd + 1);
    // Legacy only compacts truly excessive straight runs. Short overlapping or
    // collinear runs often encode user-created editable doglegs, so removing
    // their middle points is what made Engine 90-degree wires lose useful
    // corners during device moves and segment edits.
    if (run.length > 4) {
      result.push(run[0], run[run.length - 1]);
    } else {
      result.push(...run);
    }
    index = runEnd + 1;
  }
  return routePointsWithoutCollinearCollapse(result);
}

export function normalizeOrthogonalRoutePoints(routePoints = []) {
  return compactExcessOrthogonalRouteRuns(routePoints);
}

export function buildPreviewOrthogonalWirePoints(from, to) {
  const startPoint = routePoint(from);
  const endPoint = routePoint(to);
  const normal = endPoint.x >= startPoint.x ? 1 : -1;
  const start = { x: startPoint.x + normal * ORTHOGONAL_EXIT_OFFSET, y: startPoint.y };
  const midX = routeCoord((start.x + endPoint.x) / 2);
  return cleanOrthogonalRoutePoints([
    startPoint,
    start,
    { x: midX, y: start.y },
    { x: midX, y: endPoint.y },
    endPoint,
  ]);
}

export function buildPreviewOrthogonalInteriorPoints(from, to) {
  const full = buildPreviewOrthogonalWirePoints(from, to);
  return full.slice(1, Math.max(1, full.length - 1));
}

function endpointStubX(endpoint, reference, fallback) {
  const endpointX = routeCoord(endpoint?.x);
  const referenceX = Number(reference?.x);
  let candidate = Number.isFinite(referenceX) ? routeCoord(referenceX) : endpointX;
  let direction = Math.sign(candidate - endpointX);
  const fallbackX = Number(fallback?.x);
  if (!direction && Number.isFinite(fallbackX)) direction = Math.sign(routeCoord(fallbackX) - endpointX);
  if (!direction) direction = 1;
  if (Math.abs(candidate - endpointX) < ORTHOGONAL_EXIT_OFFSET) {
    candidate = routeCoord(endpointX + direction * ORTHOGONAL_EXIT_OFFSET);
  }
  return candidate;
}

function compressLeadingEndpointStub(points) {
  while (
    points.length >= 3 &&
    routeCoord(points[0].x) === routeCoord(points[1].x) &&
    routeCoord(points[1].x) === routeCoord(points[2].x)
  ) {
    points.splice(1, 1);
  }
}

function compressTrailingEndpointStub(points) {
  while (points.length >= 3) {
    const a = points[points.length - 3];
    const b = points[points.length - 2];
    const c = points[points.length - 1];
    if (routeCoord(a.x) !== routeCoord(b.x) || routeCoord(b.x) !== routeCoord(c.x)) break;
    points.splice(points.length - 2, 1);
  }
}

function ensureHorizontalFromEndpoint(points, endpoint, farEndpoint) {
  if (!points.length || !endpoint) return;
  const endpointY = routeCoord(endpoint.y);
  const first = points[0];
  const second = points[1] || farEndpoint;
  const hasStubPair = points[1] && routeCoord(points[1].x) === routeCoord(first.x);
  if (hasStubPair) {
    const stubX = endpointStubX(endpoint, points[1], farEndpoint);
    first.x = stubX;
    first.y = endpointY;
    points[1].x = stubX;
    compressLeadingEndpointStub(points);
    return;
  }
  const firstNeedsStub = routeCoord(first.y) !== endpointY;
  const firstTooClose = Math.abs(routeCoord(first.x) - routeCoord(endpoint.x)) < ORTHOGONAL_EXIT_OFFSET;
  if (!firstNeedsStub && !firstTooClose) return;
  const stubX = endpointStubX(endpoint, first, second);
  if (firstNeedsStub) {
    first.x = stubX;
    points.unshift({ x: stubX, y: endpointY });
    compressLeadingEndpointStub(points);
    return;
  }
  const segment = points[1] ? { orientation: inferredSegmentOrientation(first, points[1]) } : null;
  first.x = stubX;
  first.y = endpointY;
  if (segment?.orientation === "v") points[1].x = stubX;
  compressLeadingEndpointStub(points);
}

function ensureHorizontalToEndpoint(points, endpoint, farEndpoint) {
  if (!points.length || !endpoint) return;
  const endpointY = routeCoord(endpoint.y);
  const lastIndex = points.length - 1;
  const last = points[lastIndex];
  const previous = points[lastIndex - 1] || farEndpoint;
  const hasStubPair = points[lastIndex - 1] && routeCoord(points[lastIndex - 1].x) === routeCoord(last.x);
  if (hasStubPair) {
    const stubX = endpointStubX(endpoint, points[lastIndex - 1], farEndpoint);
    last.x = stubX;
    last.y = endpointY;
    points[lastIndex - 1].x = stubX;
    compressTrailingEndpointStub(points);
    return;
  }
  const lastNeedsStub = routeCoord(last.y) !== endpointY;
  const lastTooClose = Math.abs(routeCoord(last.x) - routeCoord(endpoint.x)) < ORTHOGONAL_EXIT_OFFSET;
  if (!lastNeedsStub && !lastTooClose) return;
  const stubX = endpointStubX(endpoint, last, previous);
  if (lastNeedsStub) {
    last.x = stubX;
    points.push({ x: stubX, y: endpointY });
    compressTrailingEndpointStub(points);
    return;
  }
  const segment = points[lastIndex - 1] ? { orientation: inferredSegmentOrientation(points[lastIndex - 1], last) } : null;
  last.x = stubX;
  last.y = endpointY;
  if (segment?.orientation === "v") points[lastIndex - 1].x = stubX;
  compressTrailingEndpointStub(points);
}

export function repairMovedEndpointOrthogonalRoute(routePoints = [], from, to, fromMoved, toMoved) {
  const next = routePointsWithoutCollinearCollapse(routePoints);
  if (!next.length || fromMoved === toMoved) return next;
  if (fromMoved) ensureHorizontalFromEndpoint(next, from, to);
  if (toMoved) ensureHorizontalToEndpoint(next, to, from);
  return storableRoutePointsWithoutCollinearCollapse(next, from, to);
}

export function routePointsForMovedEndpoints({ routePoints = [], from, to, fromMoved = false, toMoved = false, dx = 0, dy = 0 }) {
  const normalized = normalizeOrthogonalRoutePoints(routePoints);
  if (!normalized.length) return buildPreviewOrthogonalInteriorPoints(from, to);
  if (fromMoved && toMoved) {
    return normalizeOrthogonalRoutePoints(normalized.map((point) => ({
      x: routeCoord(point.x + dx),
      y: routeCoord(point.y + dy),
    })));
  }
  if (fromMoved || toMoved) {
    return repairMovedEndpointOrthogonalRoute(normalized, from, to, fromMoved, toMoved);
  }
  return normalized;
}

export function orthogonalWirePoints({ from, to, routePoints = [], fromMoved = false, toMoved = false, preserveRoutePoints = false }) {
  if (!routePoints?.length) return buildPreviewOrthogonalWirePoints(from, to);
  const interior = fromMoved || toMoved
    ? repairMovedEndpointOrthogonalRoute(routePoints, from, to, fromMoved, toMoved)
    : preserveRoutePoints ? routePoints : normalizeOrthogonalRoutePoints(routePoints);
  return ensureOrthogonalFullPath([from, ...interior, to]);
}

function outwardAxis(direction) {
  return direction.x ? ["x", "y", Math.sign(direction.x)] : ["y", "x", Math.sign(direction.y)];
}

function outwardStub(endpoint, direction) {
  return { x: endpoint.x + direction.x * ORTHOGONAL_EXIT_OFFSET, y: endpoint.y + direction.y * ORTHOGONAL_EXIT_OFFSET };
}

function exitsOutward(endpoint, neighbor, direction, clearance = 0) {
  const [axis, cross, sign] = outwardAxis(direction);
  const reach = (routeCoord(neighbor[axis]) - endpoint[axis]) * sign;
  return routeCoord(neighbor[cross]) === endpoint[cross] && reach > 0 && reach >= clearance;
}

function repairOutwardEnd(points, endpoint, otherEndpoint, direction) {
  const [axis, cross, sign] = outwardAxis(direction);
  const first = points[0], second = points[1];
  if (exitsOutward(endpoint, first, direction, ORTHOGONAL_EXIT_OFFSET)) return;
  const stub = outwardStub(endpoint, direction);
  const firstBend = second && routeCoord(first[axis]) === routeCoord(second[axis]) &&
    routeCoord(first[cross]) !== routeCoord(second[cross]);
  if (firstBend) {
    if ((routeCoord(first[axis]) - endpoint[axis]) * sign >= ORTHOGONAL_EXIT_OFFSET) stub[axis] = first[axis];
    points[0] = { ...first, ...stub };
  } else {
    points.unshift(stub);
  }
  const join = firstBend ? second : first;
  if (routeCoord(join[axis]) === routeCoord(stub[axis]) || routeCoord(join[cross]) === endpoint[cross] &&
      (routeCoord(join[axis]) - endpoint[axis]) * sign >= ORTHOGONAL_EXIT_OFFSET) return;
  if (routeCoord(join[cross]) === endpoint[cross]) {
    // Keep the turn off the socket's axis if joining on that line would double back.
    const lane = endpoint[cross] + (Math.sign(otherEndpoint[cross] - endpoint[cross]) || 1) * ORTHOGONAL_EXIT_OFFSET;
    points.splice(1, 0, { [axis]: stub[axis], [cross]: lane }, { [axis]: join[axis], [cross]: lane });
  } else {
    points.splice(1, 0, { [axis]: stub[axis], [cross]: join[cross] });
  }
}

// Only reconnect the end being moved. Authored points past the adjacent bend
// are left intact, even when they describe overlapping runs or reversals.
export function repairDirectedOrthogonalRoute({
  routePoints = [], from, to, fromDirection, toDirection, fromMoved, toMoved
}) {
  const a = routePoint(from), b = routePoint(to);
  const route = routePoints.slice();
  if (!route.length) {
    const defaultPath = buildPreviewOrthogonalWirePoints(a, b);
    const clearance = defaultPath.length > 2 ? ORTHOGONAL_EXIT_OFFSET : 0;
    if (defaultPath.length < 2 ||
        exitsOutward(a, defaultPath[1], fromDirection, clearance) &&
        exitsOutward(b, defaultPath.at(-2), toDirection, clearance)) return route;
    const start = outwardStub(a, fromDirection), end = outwardStub(b, toDirection);
    const [axis, cross] = outwardAxis(fromDirection);
    if (fromDirection[axis] && toDirection[axis]) {
      const middle = a[cross] === b[cross] ? a[cross] + ORTHOGONAL_EXIT_OFFSET : routeCoord((a[cross] + b[cross]) / 2);
      return routePointsWithoutCollinearCollapse([a, start, { [axis]: start[axis], [cross]: middle },
        { [axis]: end[axis], [cross]: middle }, end, b]).slice(1, -1);
    }
    return routePointsWithoutCollinearCollapse([a, start, { [axis]: start[axis], [cross]: end[cross] }, end, b]).slice(1, -1);
  }
  if (fromMoved) repairOutwardEnd(route, a, b, fromDirection);
  if (toMoved) {
    route.reverse();
    repairOutwardEnd(route, b, a, toDirection);
    route.reverse();
  }
  return route;
}

function crossesBody(a, b, rect) {
  if (a.x === b.x) return a.x > rect.x && a.x < rect.x + rect.width &&
    rangesOverlap(Math.min(a.y, b.y), Math.max(a.y, b.y), rect.y, rect.y + rect.height);
  return a.y > rect.y && a.y < rect.y + rect.height &&
    rangesOverlap(Math.min(a.x, b.x), Math.max(a.x, b.x), rect.x, rect.x + rect.width);
}

export function exactOrthogonalPath(points) {
  const path = [];
  for (const point of points) {
    const last = path.at(-1);
    if (!last || point.x === last.x || point.y === last.y) {
      if (!last || point.x !== last.x || point.y !== last.y) path.push(point);
    } else return null;
  }
  return path.length >= 2 ? path : null;
}

export function automaticMidpointRoute({ from, to, fromDirection, toDirection, bodies = [], midX }, laneX = midX) {
  // An unsnapped cursor has no socket direction or clearance requirement.
  if (!fromDirection?.x || toDirection && !toDirection.x || !Number.isFinite(laneX)) return null;
  if (!toDirection && (to.x - from.x) * fromDirection.x > 0 &&
      (laneX - from.x) * fromDirection.x < ORTHOGONAL_EXIT_OFFSET) {
    laneX = from.x + fromDirection.x * ORTHOGONAL_EXIT_OFFSET;
  }
  const interior = from.y === to.y ? [] : [{ x: laneX, y: from.y }, { x: laneX, y: to.y }];
  const path = [from, ...interior, to];
  const reach = interior.length ? ORTHOGONAL_EXIT_OFFSET : 0;
  const fromRun = (path[1].x - from.x) * fromDirection.x;
  const toRun = toDirection ? (path.at(-2).x - to.x) * toDirection.x : null;
  if (fromRun <= 0 || fromRun < reach || toDirection && (toRun <= 0 || toRun < reach) ||
      path.slice(1).some((point, i) => bodies.some(rect => crossesBody(path[i], point, rect)))) return null;
  return { from, to, routeStyle: "orthogonal", routePoints: interior };
}

function laneSegment(a, b) {
  if (a.y === b.y && a.x !== b.x) return { axis: "h", fixed: a.y, min: Math.min(a.x, b.x), max: Math.max(a.x, b.x) };
  if (a.x === b.x && a.y !== b.y) return { axis: "v", fixed: a.x, min: Math.min(a.y, b.y), max: Math.max(a.y, b.y) };
  return null;
}

function laneSegments(points) {
  return points.slice(1).map((point, i) => laneSegment(points[i], point)).filter(Boolean);
}

function lanesOverlap(a, b) {
  return a && b && a.axis === b.axis && Math.abs(a.fixed - b.fixed) <= AUTO_OVERLAP_TOLERANCE &&
    Math.min(a.max, b.max) - Math.max(a.min, b.min) > AUTO_OVERLAP_TOLERANCE;
}

function lanesCross(a, b) {
  if (a.axis === b.axis) return false;
  // Endpoint contact (including at a bend) is not an interior crossing.
  return a.fixed > b.min && a.fixed < b.max && b.fixed > a.min && b.fixed < a.max;
}

// A horizontal conflict belongs to a shared socket's approach, not to a
// horizontal segment elsewhere on a cable that happens to touch that device.
function horizontalConflict(leg, segments) {
  if (segments[0]?.axis !== "h") return null;
  let overlaps = false;
  for (const segment of segments) {
    if (segment.axis === "v") return overlaps ? segment.fixed : null;
    if (lanesOverlap(leg, segment)) overlaps = true;
  }
  return null;
}

export function spaceAutomaticOrthogonalRoute(options, midpoint, existingRoutes) {
  if (midpoint.routePoints.length !== 2) return midpoint;
  const [head, vertical, tail] = laneSegments([midpoint.from, ...midpoint.routePoints, midpoint.to]);
  const { fromDeviceId, toDeviceId } = options;
  const horizontalHits = [], verticalHits = [], verticalLanes = [], nearbySegments = [];
  for (const existing of existingRoutes) {
    const segments = laneSegments(existing.points);
    nearbySegments.push(...segments);
    const lanes = segments.filter(segment => segment.axis === "v");
    verticalLanes.push(...lanes);
    const startsAtSource = existing.fromDeviceId === fromDeviceId;
    const endsAtSource = existing.toDeviceId === fromDeviceId;
    const startsAtTarget = existing.fromDeviceId === toDeviceId;
    const endsAtTarget = existing.toDeviceId === toDeviceId;
    if (!startsAtSource && !endsAtSource && !startsAtTarget && !endsAtTarget) continue;
    for (const lane of lanes) if (lanesOverlap(vertical, lane)) verticalHits.push(lane.fixed);
    const reversed = [...segments].reverse();
    for (const [related, leg, runs] of [
      [startsAtSource, head, segments], [endsAtSource, head, reversed],
      [startsAtTarget, tail, segments], [endsAtTarget, tail, reversed]
    ]) {
      const x = related ? horizontalConflict(leg, runs) : null;
      if (x != null) horizontalHits.push(x);
    }
  }
  if (Boolean(horizontalHits.length) === Boolean(verticalHits.length)) return midpoint;
  const preferredDirection = horizontalHits.length ? -1 : 1;
  const conflicts = horizontalHits.length ? horizontalHits : verticalHits;
  const start = conflicts.sort((a, b) =>
    Math.abs(a - vertical.fixed) - Math.abs(b - vertical.fixed) || preferredDirection * (b - a))[0];
  let bestRoute = midpoint, bestCrossings = Infinity;
  for (let step = 1; step <= AUTO_MAX_LANE_STEPS; step += 1) {
    for (const side of [preferredDirection, -preferredDirection]) {
      const lane = start + side * step * AUTO_LANE_SPACING;
      const route = automaticMidpointRoute(options, lane);
      if (!route || verticalLanes.some(other => lanesOverlap({ ...vertical, fixed: lane }, other))) continue;
      let crossings = 0;
      for (const segment of laneSegments([route.from, ...route.routePoints, route.to])) {
        for (const other of nearbySegments) if (lanesCross(segment, other)) crossings += 1;
      }
      if (crossings === 0) return route;
      if (crossings < bestCrossings) {
        bestRoute = route;
        bestCrossings = crossings;
      }
    }
  }
  return bestRoute;
}

function laneConflictCount(segments, others) {
  let count = 0;
  for (const segment of segments) {
    for (const other of others) if (lanesCross(segment, other) || lanesOverlap(segment, other)) count += 1;
  }
  return count;
}

function bundleConflictCount(paths) {
  let count = 0;
  for (let i = 1; i < paths.length; i += 1) {
    for (let j = 0; j < i; j += 1) count += laneConflictCount(paths[i], paths[j]);
  }
  return count;
}

// All sockets face into the same left-to-right corridor. Rising cables need
// the opposite lane order from falling cables to keep their leads apart.
export function untangleAutomaticOrthogonalBundle(members, getConstraints) {
  const current = members.map(({ points }) => laneSegments(points));
  let bestConflicts = bundleConflictCount(current);
  if (!bestConflicts) return null;

  const bent = members.filter(({ from, to }) => from.y !== to.y);
  const laneOwners = bent.length ? bent : members;
  const clearance = bent.length ? ORTHOGONAL_EXIT_OFFSET : 0;
  const minX = Math.max(...laneOwners.map(({ from }) => from.x + clearance));
  const span = AUTO_LANE_SPACING * Math.max(0, bent.length - 1);
  const maxX = Math.min(...laneOwners.map(({ to }) => to.x - clearance)) - span;
  if (minX > maxX) return null;
  const existingXs = current.flatMap(segments => segments.filter(segment => segment.axis === "v").map(segment => segment.fixed));
  const startX = existingXs.length ? (Math.min(...existingXs) + Math.max(...existingXs) - span) / 2 : (minX + maxX) / 2;
  const center = Math.max(minX, Math.min(maxX, startX));
  const byPortY = (a, b) => a.from.y - b.from.y || a.to.y - b.to.y ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const rising = bent.filter(({ from, to }) => from.y > to.y).sort(byPortY);
  const falling = bent.filter(({ from, to }) => from.y < to.y).sort((a, b) => byPortY(b, a));
  const orders = [[...rising, ...falling]];
  if (rising.length && falling.length) orders.push([...falling, ...rising]);
  const { bodies, fixedPaths } = getConstraints();
  const fixed = fixedPaths.flatMap(laneSegments);
  const fixedConflicts = current.map(segments => laneConflictCount(segments, fixed));

  let best = null;
  for (let step = 0; step <= AUTO_MAX_LANE_STEPS; step += 1) {
    for (const start of step ? [center - step * AUTO_LANE_SPACING, center + step * AUTO_LANE_SPACING] : [center]) {
      if (start < minX || start > maxX) continue;
      for (const order of orders) {
        const lanes = new Map(order.map((member, i) => [member.id, start + i * AUTO_LANE_SPACING]));
        const routes = members.map(member => automaticMidpointRoute({ ...member, bodies }, lanes.get(member.id) ?? start));
        if (routes.some(route => !route)) continue;
        const paths = routes.map(({ from, to, routePoints }) => laneSegments([from, ...routePoints, to]));
        const conflicts = bundleConflictCount(paths);
        if (conflicts >= bestConflicts || paths.some((path, i) => laneConflictCount(path, fixed) > fixedConflicts[i])) continue;
        best = routes.map(({ routePoints }) => routePoints);
        if (conflicts === 0) return best;
        bestConflicts = conflicts;
      }
    }
    if (!bent.length) break;
  }
  return best;
}

const DRAW_LEG_TOLERANCE_PX = 7;

function progressiveAxis(direction, corners) {
  return Boolean(direction.x) !== Boolean(corners.length % 2) ? "x" : "y";
}

export function progressiveOrthogonalTip({ from, corners, direction, pointer, zoom, lock = false }) {
  const origin = corners.at(-1) || routePoint(from);
  const axis = progressiveAxis(direction, corners);
  const coord = routeCoord(pointer[axis]);
  const travel = coord - origin[axis];
  const threshold = DRAW_LEG_TOLERANCE_PX / zoom;
  if (Math.abs(travel) < threshold || !corners.length &&
      travel * direction[axis] < (lock ? ORTHOGONAL_EXIT_OFFSET : threshold)) return origin;
  return { ...origin, [axis]: coord };
}

export function previewProgressiveOrthogonalRoute({ from, corners, direction, pointer, zoom }) {
  const start = routePoint(from);
  const args = { from: start, corners, direction, pointer, zoom };
  const tip = progressiveOrthogonalTip(args);
  const canTurn = corners.length ? tip !== corners.at(-1)
    : exitsOutward(start, tip, direction, ORTHOGONAL_EXIT_OFFSET);
  if (canTurn) {
    // The draft looks one leg ahead without adding a fixed bend.
    const previewCorners = [...corners, tip];
    const tail = progressiveOrthogonalTip({ ...args, corners: previewCorners });
    if (tail !== tip) return { from: start, to: tail, routePoints: previewCorners };
  }
  return { from: start, to: tip, routePoints: tip === corners.at(-1) ? corners.slice(0, -1) : corners };
}

// Only the final joint is resolved here. Every bend the user has fixed is
// carried through unchanged, even when a different joint would be shorter.
export function finishProgressiveOrthogonalRoute({ from, corners, direction, to, toDirection, bodies = [] }) {
  if (!corners.length || !toDirection) return null;
  const start = routePoint(from);
  if (!exitsOutward(start, corners[0], direction, ORTHOGONAL_EXIT_OFFSET) ||
      corners.slice(1).some((corner, i) => !segmentOrientation(corners[i], corner))) return null;
  const end = routePoint(to), stub = outwardStub(end, toDirection);
  const origin = corners.at(-1), previous = corners.at(-2) || start;
  const axis = progressiveAxis(direction, corners);
  const middle = routeCoord((origin[axis] + stub[axis]) / 2);
  const paths = [
    [origin, { ...origin, [axis]: stub[axis] }, stub, end],
    [origin, { ...origin, [axis]: middle }, { ...stub, [axis]: middle }, stub, end]
  ];
  for (const candidate of paths) {
    const path = [];
    for (const p of routePointsWithoutCollinearCollapse(candidate)) {
      if (path.length > 1 && redundantPoint(path.at(-2), path.at(-1), p)) path.pop();
      path.push(p);
    }
    if (path.length < 2 || !exitsOutward(end, path.at(-2), toDirection, ORTHOGONAL_EXIT_OFFSET)) continue;
    if (isCollinear(previous, origin, path[1]) && !redundantPoint(previous, origin, path[1])) continue;
    if (path.slice(1).some((p, i) => {
      const a = path[i], before = path[i - 1];
      return !segmentOrientation(a, p) || bodies.some(rect => crossesBody(a, p, rect)) ||
        before && isCollinear(before, a, p) && !redundantPoint(before, a, p);
    })) continue;
    return { from: start, to: end, routeStyle: "orthogonal",
      routePoints: [...corners, ...path.slice(1, -1)] };
  }
  return null;
}

// This only considers the two attached bodies, not other obstacles on the canvas.
export function planOrthogonalCreation({ from, to, fromDirection, toDirection, bodies = [], baseline = [] }) {
  const a = routePoint(from), b = routePoint(to);
  const start = outwardStub(a, fromDirection), end = toDirection ? outwardStub(b, toDirection) : b;
  const candidate = interior => {
    const path = routePointsWithoutCollinearCollapse([a, ...interior, b]);
    const clearance = path.length > 2 ? ORTHOGONAL_EXIT_OFFSET : 0;
    if (path.length < 2 || !exitsOutward(a, path[1], fromDirection, clearance)
        || toDirection && !exitsOutward(b, path.at(-2), toDirection, clearance)) return null;
    for (let i = 1; i < path.length; i += 1) {
      const prev = path[i - 1], point = path[i];
      if (!segmentOrientation(prev, point) || bodies.some(rect => crossesBody(prev, point, rect))) return null;
      const earlier = path[i - 2];
      if (earlier && isCollinear(earlier, prev, point) && !redundantPoint(earlier, prev, point)) return null;
    }
    return path;
  };
  const elbowH = candidate([start, { x: end.x, y: start.y }, end]);
  const elbowV = candidate([start, { x: start.x, y: end.y }, end]);
  const original = candidate(baseline);
  const detours = () => {
    if (!bodies.length) return [];
    const margin = ORTHOGONAL_EXIT_OFFSET;
    const xs = [Math.min(start.x, end.x, ...bodies.map(rect => rect.x)) - margin,
      Math.max(start.x, end.x, ...bodies.map(rect => rect.x + rect.width)) + margin];
    const ys = [Math.min(start.y, end.y, ...bodies.map(rect => rect.y)) - margin,
      Math.max(start.y, end.y, ...bodies.map(rect => rect.y + rect.height)) + margin];
    const routes = [
      ...ys.map(y => [start, { x: start.x, y }, { x: end.x, y }, end]),
      ...xs.map(x => [start, { x, y: start.y }, { x, y: end.y }, end])
    ];
    // Opposite-axis sockets may need to pass one corner of the two bodies.
    if (toDirection && Boolean(fromDirection.x) !== Boolean(toDirection.x)) {
      for (const x of xs) for (const y of ys) {
        routes.push(fromDirection.x
          ? [start, { x: start.x, y }, { x, y }, { x, y: end.y }, end]
          : [start, { x, y: start.y }, { x, y }, { x: end.x, y }, end]);
      }
    }
    return routes;
  };
  const points = original || elbowH || elbowV || detours().map(candidate).find(Boolean);
  return points ? { from: points[0], to: points.at(-1), routeStyle: "orthogonal", routePoints: points.slice(1, -1) } : null;
}

function preserveStoredRoutePoints(points, originals) {
  const matches = new Map();
  for (const original of originals) {
    const key = `${routeCoord(original.x)},${routeCoord(original.y)}`;
    if (!matches.has(key)) matches.set(key, []);
    matches.get(key).push(original);
  }
  return points.map(point => {
    const candidates = matches.get(`${point.x},${point.y}`) || [];
    const index = point.id ? candidates.findIndex(candidate => candidate.id === point.id) : 0;
    return { ...(index >= 0 ? candidates.splice(index, 1)[0] || point : point) };
  });
}

// One immutable route model owns the geometry used by rendering, hit-testing,
// dogleg dragging, and corner dragging. A drag always starts from one model and
// produces a new list of stored interior points; it never normalizes an already
// mutated frame. This is the key distinction between a yEd-style route and a
// loose collection of independently moving points.
export class OrthogonalRouteModel {
  constructor({ routePoints = [], from, to, preserveRoutePoints = false, fromDirection = null, toDirection = null } = {}) {
    this.from = routePoint(from);
    this.to = routePoint(to);
    this.fromDirection = fromDirection;
    this.toDirection = toDirection;
    const stored = preserveRoutePoints ? routePoints : normalizeOrthogonalRoutePoints(routePoints);
    this.storedPoints = preserveRoutePoints ? routePoints : null;
    this.fullPoints = stored.length
      ? ensureOrthogonalFullPath([this.from, ...stored, this.to])
      : buildPreviewOrthogonalWirePoints(this.from, this.to);
    this.routePoints = this.fullPoints.slice(1, -1).map(routePoint);
    this.segments = this.fullPoints.slice(0, -1).map((point, segmentIndex) => {
      const segment = orthogonalSegmentFromPoints(point, this.fullPoints[segmentIndex + 1], { segmentIndex });
      if (!segment) {
        return {
          segmentIndex,
          orientation: null,
          draggable: false,
          protected: false,
          reason: "not-orthogonal",
          a: routePoint(point),
          b: routePoint(this.fullPoints[segmentIndex + 1]),
        };
      }
      const protectedStub = segmentIndex === 0 || segmentIndex === this.fullPoints.length - 2;
      return {
        ...segment,
        draggable: !protectedStub,
        protected: protectedStub,
        reason: protectedStub ? "endpoint-stub" : "",
      };
    });
    this.corners = this.routePoints.map((point, pointIndex) => ({
      pointIndex,
      fullIndex: pointIndex + 1,
      point: routePoint(point),
      previousOrientation: this.segments[pointIndex]?.orientation || null,
      nextOrientation: this.segments[pointIndex + 1]?.orientation || null,
    }));
  }

  segmentInfo(segmentIndex) {
    const index = Math.floor(Number(segmentIndex));
    const segment = this.segments[index];
    if (!segment) {
      return {
        draggable: false,
        protected: false,
        reason: "not-orthogonal",
        segmentIndex: index,
        full: this.fullPoints.map(routePoint),
      };
    }
    return {
      ...segment,
      full: this.fullPoints.map(routePoint),
    };
  }

  editableRoutePoints() {
    return this.storedPoints ? preserveStoredRoutePoints(this.routePoints, this.storedPoints) : this.routePoints.map(routePoint);
  }

  moveSegment(segmentIndex, fixed) {
    const info = this.segmentInfo(segmentIndex);
    if (!info.draggable) return { ...info, routePoints: this.routePoints.map(routePoint), moved: false };
    const axis = info.orientation === "v" ? "x" : "y";
    const clearance = this.fromDirection && this.toDirection
      ? this.constrainSocketRuns(axis, info.fixed, fixed, segmentIndex === 1, segmentIndex === this.segments.length - 2)
      : adjacentEndpointClearance({ info, fixed, from: this.from, to: this.to });
    const nextFixed = clearance.value;
    const updated = this.fullPoints.map(routePoint);
    if (info.orientation === "h") {
      updated[info.segmentIndex].y = nextFixed;
      updated[info.segmentIndex + 1].y = nextFixed;
    } else {
      updated[info.segmentIndex].x = nextFixed;
      updated[info.segmentIndex + 1].x = nextFixed;
    }
    // Do not collapse collinear or overlapping spans during a live edit. Those
    // points encode the selected dogleg and must keep stable indices until the
    // user explicitly resets/deletes the route.
    const nextRoutePoints = this.storedPoints
      ? this.editableRoutePoints().map((point, i) => {
          const old = this.routePoints[i], next = updated[i + 1];
          return { ...point, x: old.x === next.x ? point.x : next.x, y: old.y === next.y ? point.y : next.y };
        })
      : updated.slice(1, -1).map(routePoint);
    const nextModel = new OrthogonalRouteModel({
      routePoints: nextRoutePoints,
      preserveRoutePoints: this.storedPoints !== null,
      from: this.from,
      to: this.to,
    });
    return {
      ...nextModel.segmentInfo(info.segmentIndex),
      routePoints: nextRoutePoints,
      fixed: nextFixed,
      endpointClearance: clearance,
      moved: true,
    };
  }

  moveCorner(pointIndex, nextPoint, { snapZoom = null } = {}) {
    const corner = this.corners[pointIndex];
    const routePoints = this.editableRoutePoints();
    const move = desired => {
      if (corner && this.fromDirection && this.toDirection) {
        desired = { ...desired };
        for (const axis of ["x", "y"]) {
          const span = axis === "x" ? "v" : "h";
          desired[axis] = this.constrainSocketRuns(axis, corner.point[axis], desired[axis],
            pointIndex === 0 || pointIndex === 1 && corner.previousOrientation === span,
            pointIndex === this.corners.length - 1 || pointIndex === this.corners.length - 2 && corner.nextOrientation === span).value;
        }
      }
      const moved = moveOrthogonalCornerPoints({ routePoints, pointIndex, nextPoint: desired,
        from: this.from, to: this.to, keepIds: this.storedPoints !== null });
      if (this.storedPoints) moved.routePoints = preserveStoredRoutePoints(moved.routePoints, this.storedPoints);
      return moved;
    };
    return (corner && snapZoom != null && this.fromDirection && this.toDirection
      ? this.snapCornerToLocalRun(corner.fullIndex, nextPoint, orthogonalSnapTolerance(snapZoom), move)
      : null) || move(nextPoint);
  }

  snapCornerToLocalRun(index, desired, tolerance, move) {
    const full = this.fullPoints, cursor = full[index];
    let best = null, bestDistance = tolerance;
    for (const step of [1, -1]) {
      const neighbor = full[index + step], join = full[index + 2 * step], end = full[index + 3 * step];
      if (!end || !full[index - step]) continue;
      const span = segmentOrientation(cursor, neighbor), jog = segmentOrientation(neighbor, join);
      if (!span || !jog || jog === span || segmentOrientation(full[index - step], cursor) !== jog ||
          segmentOrientation(join, end) !== span) continue;
      const axis = span === "h" ? "x" : "y";
      const cross = axis === "x" ? "y" : "x";
      const distance = Math.abs(desired[cross] - join[cross]);
      if (distance > bestDistance || best && distance === bestDistance) continue;

      const moved = move({ ...desired, [cross]: join[cross] });
      const preview = [this.from, ...moved.routePoints, this.to];
      const cornerIndex = moved.pointIndex + 1;
      const at = preview[cornerIndex];
      const sign = Math.sign(end[axis] - join[axis]);
      if (!at || routeCoord(at[cross]) !== join[cross] || (at[axis] - join[axis]) * sign < 0 ||
          (end[axis] - at[axis]) * sign <= 0) continue;
      const endIndex = index + 3 * step;
      if (endIndex === 0 || endIndex === full.length - 1) {
        const direction = endIndex === 0 ? this.fromDirection : this.toDirection;
        if (!exitsOutward(end, at, direction, ORTHOGONAL_EXIT_OFFSET)) continue;
      }

      // Only remove the collapsed jog between this corner and its local target.
      // A nonlocal crossing or another authored backtrack is not an edit target.
      const merged = sameOrthogonalPoint(at, join);
      if (cornerIndex !== index - (step < 0 ? merged ? 2 : 1 : 0)) continue;
      const adjacent = preview[cornerIndex + step];
      const continuation = preview[cornerIndex + step * (merged ? 1 : 2)];
      if (!adjacent || !continuation || !sameOrthogonalPoint(continuation, end) ||
          !merged && !sameOrthogonalPoint(adjacent, join)) continue;
      const settled = moved.routePoints.slice();
      if (!merged) settled.splice(moved.pointIndex + step, 1);
      bestDistance = distance;
      best = { ...moved, cornerSnap: {
        routePoints: settled, pointIndex: moved.pointIndex - Number(!merged && step < 0),
        guides: { [cross]: join[cross] }
      } };
    }
    return best;
  }

  constrainSocketRuns(axis, original, proposed, atFrom, atTo) {
    let min = -Infinity, max = Infinity;
    for (const [enabled, endpoint, direction] of [[atFrom, this.from, this.fromDirection], [atTo, this.to, this.toDirection]]) {
      const sign = direction[axis];
      if (!enabled || !sign) continue;
      const reach = Math.min(ORTHOGONAL_EXIT_OFFSET, Math.max(1, (original - endpoint[axis]) * sign));
      if (sign > 0) min = Math.max(min, endpoint[axis] + reach);
      else max = Math.min(max, endpoint[axis] - reach);
    }
    const requested = routeCoord(proposed);
    const value = min > max ? original : Math.max(min, Math.min(max, requested));
    return { value, adjusted: value !== requested, adjustments: [] };
  }

  diagnostics() {
    return {
      protectedStubCount: this.segments.filter(segment => segment.protected).length,
      editableDoglegCount: this.segments.filter(segment => segment.draggable).length,
      cornerCount: this.corners.length,
      allOrthogonal: this.segments.every(segment => Boolean(segment.orientation)),
    };
  }
}

export function createOrthogonalRouteModel(options = {}) {
  return new OrthogonalRouteModel(options);
}

export function orthogonalRouteSegmentInfo({ segmentIndex = -1, ...options } = {}) {
  return createOrthogonalRouteModel(options).segmentInfo(segmentIndex);
}

export function orthogonalRouteSegmentsForWire({ wireId, ...options } = {}) {
  return createOrthogonalRouteModel(options).segments
    .filter(segment => segment.orientation)
    .map(segment => ({ ...segment, wireId }));
}

function rangesOverlap(aMin, aMax, bMin, bMax) {
  return Math.max(aMin, bMin) < Math.min(aMax, bMax);
}

function adjacentEndpointClearance({ info, fixed, from, to } = {}) {
  if (!info?.draggable || info.orientation !== "v") {
    return {
      value: routeCoord(fixed),
      adjusted: false,
      adjustments: [],
    };
  }
  let value = routeCoord(fixed);
  const adjustments = [];
  const applyEndpoint = (endpoint, originalSide, label) => {
    if (!endpoint || !Number.isFinite(Number(endpoint.x))) return;
    const endpointX = routeCoord(endpoint.x);
    let side = Math.sign(value - endpointX);
    if (!side) side = Math.sign(originalSide) || 1;
    const minimum = endpointX + Math.sign(side) * ORTHOGONAL_EXIT_OFFSET;
    if (side > 0 && value < minimum) {
      adjustments.push({ label, endpointX, side, from: value, to: minimum });
      value = minimum;
    } else if (side < 0 && value > minimum) {
      adjustments.push({ label, endpointX, side, from: value, to: minimum });
      value = minimum;
    }
  };

  // The first and last editable vertical doglegs sit next to endpoint stubs.
  // If they are allowed to collapse onto the connector x-coordinate, the
  // cleaned route becomes an endpoint stub and the next edit has nothing useful
  // to grab. Legacy avoided this during a drag by using drag-start geometry; the
  // engine additionally keeps a minimum exit clearance in the committed route.
  if (info.segmentIndex <= 1) {
    const side = info.fixed >= routeCoord(from?.x) ? 1 : -1;
    applyEndpoint(from, side, "from");
  }
  if (info.segmentIndex >= (info.full?.length || 0) - 3) {
    const side = info.fixed >= routeCoord(to?.x) ? 1 : -1;
    applyEndpoint(to, side, "to");
  }
  return {
    value,
    adjusted: adjustments.length > 0,
    adjustments,
  };
}

export function snapOrthogonalSegmentFixed({
  segment,
  fixedValue,
  segmentIndex = null,
  wireId = "",
  targets = [],
  endpointTargets = [],
  zoom = 1,
  enabled = true,
} = {}) {
  const nextFixed = routeCoord(fixedValue);
  if (!enabled || !segment?.orientation) {
    return {
      value: nextFixed,
      guides: null,
      snapped: false,
      spacing: 0,
      source: enabled ? "none" : "disabled",
      before: nextFixed,
      after: nextFixed,
    };
  }
  const threshold = orthogonalSnapTolerance(zoom);
  let best = null;
  const considerCandidate = ({ candidate, guides = null, spacing = 0, source = "segment", target = null }) => {
    const value = routeCoord(candidate);
    const diff = Math.abs(nextFixed - value);
    if (diff > threshold || (best && diff >= best.diff)) return;
    best = { diff, value, guides, spacing, source, target };
  };

  endpointTargets.forEach((candidate) => {
    considerCandidate({
      candidate,
      spacing: 0,
      source: "endpoint",
      guides: segment.orientation === "h" ? { y: routeCoord(candidate) } : { x: routeCoord(candidate) },
    });
  });

  targets.forEach((target) => {
    if (!target || target.orientation !== segment.orientation) return;
    if (target.wireId === wireId && target.segmentIndex === segmentIndex) return;
    if (!rangesOverlap(segment.min, segment.max, target.min, target.max)) return;
    // A segment may align with another parallel run from its own wire to
    // collapse a redundant dogleg. Same-wire targets only use exact alignment;
    // spacing lanes are meaningful between separate wires.
    const distances = target.wireId === wireId ? [0] : [0, ...ORTHOGONAL_WIRE_SNAP_STEPS];
    distances.forEach((distance) => {
      const signs = distance === 0 ? [0] : [-1, 1];
      signs.forEach((sign) => {
        const candidate = routeCoord(target.fixed + distance * sign);
        const overlapMin = Math.max(segment.min, target.min);
        const overlapMax = Math.min(segment.max, target.max);
        const mid = routeCoord((overlapMin + overlapMax) / 2);
        considerCandidate({
          candidate,
          spacing: distance,
          source: distance ? "spacing" : "parallel",
          target,
          guides: segment.orientation === "h"
            ? {
                y: candidate,
                measure: distance ? {
                  axis: "y",
                  x: mid,
                  y1: target.fixed,
                  y2: candidate,
                  distance,
                } : null,
              }
            : {
                x: candidate,
                measure: distance ? {
                  axis: "x",
                  y: mid,
                  x1: target.fixed,
                  x2: candidate,
                  distance,
                } : null,
              },
        });
      });
    });
  });

  if (!best) {
    return {
      value: nextFixed,
      guides: null,
      snapped: false,
      spacing: 0,
      source: "none",
      before: nextFixed,
      after: nextFixed,
    };
  }
  return {
    value: best.value,
    guides: best.guides,
    snapped: true,
    spacing: best.spacing,
    source: best.source,
    targetWireId: best.target?.wireId || "",
    targetSegmentIndex: best.target?.segmentIndex ?? null,
    before: nextFixed,
    after: best.value,
    diff: best.diff,
  };
}

export function moveOrthogonalRouteSegment({ segmentIndex = -1, fixed, ...options } = {}) {
  return createOrthogonalRouteModel(options).moveSegment(segmentIndex, fixed);
}

export function shiftRoutePoints(routePoints = [], dx = 0, dy = 0) {
  return routePoints.map((point) => ({
    x: routeCoord(point.x + dx),
    y: routeCoord(point.y + dy),
  }));
}

function moveOrthogonalCornerPoints({ routePoints = [], pointIndex = 0, nextPoint, from, to, keepIds = false } = {}) {
  const full = ensureOrthogonalFullPath([from, ...routePoints, to], keepIds);
  const fullIndex = pointIndex + 1;
  if (fullIndex <= 0 || fullIndex >= full.length - 1) {
    return { routePoints, pointIndex };
  }
  const moved = { ...routePoint(nextPoint), ...(full[fullIndex].id ? { id: full[fullIndex].id } : {}) };
  let updated = full.map((point) => ({ ...point }));
  const prev = updated[fullIndex - 1];
  const current = updated[fullIndex];
  const next = updated[fullIndex + 1];
  const previousOrientation = inferredSegmentOrientation(prev, current);
  const nextOrientation = inferredSegmentOrientation(current, next);

  if (previousOrientation === nextOrientation) {
    const nextIsEndpoint = fullIndex + 1 === full.length - 1;
    if (nextIsEndpoint) {
      if (previousOrientation === "h") {
        const direction = next.x >= moved.x ? 1 : -1;
        const offset = Math.max(1, Math.min(ORTHOGONAL_EXIT_OFFSET, Math.abs(next.x - moved.x) / 2));
        const returnX = routeCoord(moved.x + direction * offset);
        const replacement = [
          { x: moved.x, y: prev.y },
          moved,
          { x: returnX, y: moved.y },
          { x: returnX, y: next.y },
        ];
        const routePoints = storableOrthogonalInteriorPoints([
          ...updated.slice(1, fullIndex),
          ...replacement,
          ...updated.slice(fullIndex + 1, -1),
        ], from, to, keepIds);
        return { routePoints, pointIndex: Math.min(pointIndex + 1, Math.max(0, routePoints.length - 1)) };
      }
      const direction = next.y >= moved.y ? 1 : -1;
      const offset = Math.max(1, Math.min(ORTHOGONAL_EXIT_OFFSET, Math.abs(next.y - moved.y) / 2));
      const returnY = routeCoord(moved.y + direction * offset);
      const replacement = [
        { x: prev.x, y: moved.y },
        moved,
        { x: moved.x, y: returnY },
        { x: next.x, y: returnY },
      ];
      const routePoints = storableOrthogonalInteriorPoints([
        ...updated.slice(1, fullIndex),
        ...replacement,
        ...updated.slice(fullIndex + 1, -1),
      ], from, to, keepIds);
      return { routePoints, pointIndex: Math.min(pointIndex + 1, Math.max(0, routePoints.length - 1)) };
    }
    const replacement = previousOrientation === "h"
      ? [
          { x: moved.x, y: prev.y },
          moved,
          { x: next.x, y: moved.y },
        ]
      : [
          { x: prev.x, y: moved.y },
          moved,
          { x: moved.x, y: next.y },
        ];
    const routePoints = storableOrthogonalInteriorPoints([
      ...updated.slice(1, fullIndex),
      ...replacement,
      ...updated.slice(fullIndex + 1, -1),
    ], from, to, keepIds);
    return { routePoints, pointIndex: Math.min(pointIndex + 1, Math.max(0, routePoints.length - 1)) };
  }

  updated[fullIndex] = moved;
  const isRoutePointIndex = (index) => index > 0 && index < updated.length - 1;
  const setPointCoord = (index, coord, value) => {
    if (isRoutePointIndex(index)) updated[index][coord] = routeCoord(value);
  };
  const alignPrevious = () => {
    if (previousOrientation === "h") {
      if (isRoutePointIndex(fullIndex - 1)) setPointCoord(fullIndex - 1, "y", updated[fullIndex].y);
      else updated[fullIndex].y = updated[fullIndex - 1].y;
    } else {
      if (isRoutePointIndex(fullIndex - 1)) setPointCoord(fullIndex - 1, "x", updated[fullIndex].x);
      else updated[fullIndex].x = updated[fullIndex - 1].x;
    }
  };
  const alignNext = () => {
    if (nextOrientation === "h") {
      if (isRoutePointIndex(fullIndex + 1)) setPointCoord(fullIndex + 1, "y", updated[fullIndex].y);
      else updated[fullIndex].y = updated[fullIndex + 1].y;
    } else {
      if (isRoutePointIndex(fullIndex + 1)) setPointCoord(fullIndex + 1, "x", updated[fullIndex].x);
      else updated[fullIndex].x = updated[fullIndex + 1].x;
    }
  };
  alignPrevious();
  alignNext();
  alignPrevious();

  updated = ensureOrthogonalFullPath(updated, keepIds);
  let nextFullIndex = updated.findIndex((point, index) =>
    index > 0 &&
    index < updated.length - 1 &&
    sameOrthogonalPoint(point, moved)
  );
  if (nextFullIndex < 0) {
    nextFullIndex = Math.min(Math.max(fullIndex, 1), updated.length - 2);
  }
  return {
    routePoints: updated.slice(1, Math.max(1, updated.length - 1)),
    pointIndex: Math.max(0, nextFullIndex - 1),
  };
}

export function moveOrthogonalRoutePoint(options = {}) {
  return createOrthogonalRouteModel(options).moveCorner(options.pointIndex, options.nextPoint, { snapZoom: options.snapZoom });
}

export function orthogonalRouteDiagnostics({ routePoints = [], from, to } = {}) {
  const raw = routePointsWithoutCollinearCollapse(routePoints);
  const normalized = normalizeOrthogonalRoutePoints(routePoints);
  const full = orthogonalWirePoints({ from, to, routePoints });
  const segments = [];
  let diagonalSegments = 0;
  for (let index = 0; index < full.length - 1; index += 1) {
    const segment = orthogonalSegmentFromPoints(full[index], full[index + 1], { segmentIndex: index });
    if (segment) {
      segments.push({
        segmentIndex: index,
        orientation: segment.orientation,
        fixed: segment.fixed,
        min: segment.min,
        max: segment.max,
        a: segment.a,
        b: segment.b,
      });
    } else if (!sameOrthogonalPoint(full[index], full[index + 1])) {
      diagonalSegments += 1;
    }
  }
  const editableSegments = segments.filter(segment =>
    segment.segmentIndex > 0 && segment.segmentIndex < full.length - 2
  );
  const cleanupRemovedPoints = Math.max(0, raw.length - normalized.length);
  const fromClearance = segments[0]?.orientation === "h"
    ? Math.abs(routeCoord(segments[0].b?.x) - routeCoord(from?.x))
    : null;
  const lastSegment = segments[segments.length - 1];
  const toClearance = lastSegment?.orientation === "h"
    ? Math.abs(routeCoord(lastSegment.a?.x) - routeCoord(to?.x))
    : null;
  return {
    raw,
    normalized,
    full,
    segments,
    editableSegments,
    allOrthogonal: diagonalSegments === 0,
    diagonalSegments,
    cleanupRemovedPoints,
    remainsEditable: editableSegments.length > 0 || normalized.length === 0,
    endpointClearance: {
      from: Number.isFinite(fromClearance) ? fromClearance : null,
      to: Number.isFinite(toClearance) ? toClearance : null,
      minimum: ORTHOGONAL_EXIT_OFFSET,
    },
  };
}
