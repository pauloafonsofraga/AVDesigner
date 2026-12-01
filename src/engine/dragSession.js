import { ObjectSnapSession } from "./objectSnapping.js";
import { DevicePlacementSession } from "./devicePlacement.js";

export const DRAG_SESSION_MODULE_FINGERPRINT = "drag-session-duplicate-lock-v19";

function alignmentRailForGuides(guides, rawDx, rawDy, dx, dy, motion, zoom) {
  const horizontal = guides.edgeY?.side !== "connector" ? guides.edgeY?.y : null;
  const tolerance = 1 / Math.max(0.05, zoom);
  // Engage while sliding along the guide, not while crossing it head-on or
  // pulling away from an edge that was already aligned at drag start.
  const candidates = [
    { axis: "x", coordinate: guides.edgeX?.x, delta: dx, error: Math.abs(dx - rawDx), travel: motion.y },
    { axis: "y", coordinate: horizontal, delta: dy, error: Math.abs(dy - rawDy), travel: motion.x }
  ].filter(({ axis, coordinate, delta, error, travel }) => Number.isFinite(coordinate) &&
    travel > 0 && travel >= motion[axis] && error <= Math.max(tolerance, Math.abs(delta)));
  return candidates.sort((a, b) => a.error - b.error || b.travel - a.travel)[0] || null;
}

export class DragSession {
  constructor({ scene, selectedIds, startWorld, startPoint = null, startClient = null, enableSnapping = false, snapMode = "full" }) {
    this.scene = scene;
    this.selectedIds = [...selectedIds];
    this.startWorld = { ...startWorld };
    this.startPoint = startPoint ? { ...startPoint } : null;
    this.startClient = startClient ? { ...startClient } : null;
    this.lastWorldPoint = { ...startWorld };
    this.snapMode = snapMode || "full";
    this.rawDx = 0;
    this.rawDy = 0;
    this.preSnapDx = 0;
    this.preSnapDy = 0;
    this.dx = 0;
    this.dy = 0;
    this.axisLock = null;
    this.snapGuides = null;
    this.snapRail = null;
    this.snapRailEnabled = this.selectedIds.some(id => {
      const device = scene.getDevice(id);
      return ["device", "power-distro"].includes(device?.kind) && !device.stageboxIdentity && !device.multiCoreIdentity;
    });
    this.snapCandidateCount = 0;
    this.snapTargetCount = 0;
    this.snapMs = 0;
    this.snapSession = enableSnapping ? new ObjectSnapSession({ scene, selectedIds: this.selectedIds }) : null;
    this.snapTargetCount = this.snapSession?.targetCount || 0;
    this.snapDiagnostics = this.snapSession?.diagnostics?.() || null;
    // Keep physical device no-overlap validation in the same drag session as
    // snapping. The order is pointer proposal -> snap proposal -> placement
    // validation, so a snap guide can never force a device into an overlap.
    this.placementSession = new DevicePlacementSession({ scene, selectedIds: this.selectedIds });
    this.placementDiagnostics = this.placementSession.lastDiagnostics;
    this.startPositions = new Map();
    this.offsets = new Map();
    this.selectedIds.forEach(id => {
      const device = scene.getDevice(id);
      if (device) this.startPositions.set(id, { x: device.x, y: device.y });
      this.offsets.set(id, { dx: 0, dy: 0 });
    });
    const lookupStart = performance.now();
    this.affectedWireIds = scene.affectedWireIdsForObjects(this.selectedIds);
    this.affectedWireLookupMs = performance.now() - lookupStart;
  }

  update(worldPoint, { camera = null, snappingEnabled = true, axisLockRequested = false, snapMode = this.snapMode } = {}) {
    const motion = {
      x: Math.abs(worldPoint.x - this.lastWorldPoint.x),
      y: Math.abs(worldPoint.y - this.lastWorldPoint.y)
    };
    this.lastWorldPoint = { ...worldPoint };
    this.rawDx = worldPoint.x - this.startWorld.x;
    this.rawDy = worldPoint.y - this.startWorld.y;
    this.snapMode = snapMode || "full";
    const zoom = camera?.zoom || 1;
    if (!snappingEnabled || ["off", "raw", "spacing"].includes(this.snapMode)) this.snapRail = null;
    const rail = this.snapRail;
    const axisLock = rail ? (rail.axis === "x" ? "y" : "x") : this.resolveAxisLock(axisLockRequested);
    let nextDx = axisLock === "y" ? 0 : this.rawDx;
    let nextDy = axisLock === "x" ? 0 : this.rawDy;
    // Pin the raw proposal as well, so collision fallback can stop the slide
    // without pushing the device off its rail.
    if (rail?.axis === "x") nextDx = rail.delta;
    if (rail?.axis === "y") nextDy = rail.delta;
    this.preSnapDx = nextDx;
    this.preSnapDy = nextDy;
    const snapStart = performance.now();
    const snapped = this.snapSession?.snap({
      dx: nextDx,
      dy: nextDy,
      zoom,
      axisLock,
      enabled: snappingEnabled,
      mode: this.snapMode
    });
    this.snapMs = performance.now() - snapStart;
    if (snapped) {
      nextDx = snapped.dx;
      nextDy = snapped.dy;
      this.snapGuides = snapped.guides;
      this.snapCandidateCount = snapped.candidateCount || 0;
    } else {
      this.snapGuides = null;
      this.snapCandidateCount = 0;
    }
    this.snapDiagnostics = this.snapSession?.diagnostics?.() || null;
    const placement = this.placementSession?.resolve({
      rawDx: this.preSnapDx,
      rawDy: this.preSnapDy,
      snappedDx: nextDx,
      snappedDy: nextDy,
      snapActive: Boolean(snapped)
    });
    if (placement) {
      nextDx = placement.dx;
      nextDy = placement.dy;
      this.placementDiagnostics = placement.diagnostics;
      if (placement.diagnostics?.snapRejected) {
        this.snapGuides = null;
      }
    }
    if (!rail && this.snapRailEnabled && !axisLock && this.snapGuides) {
      this.snapRail = alignmentRailForGuides(this.snapGuides, this.preSnapDx, this.preSnapDy, nextDx, nextDy, motion, zoom);
    }
    if (this.snapRail) {
      const { axis, coordinate } = this.snapRail;
      this.snapGuides = { ...this.snapGuides, x: null, y: null, allowViewportFallback: true,
        [axis]: coordinate, [axis === "x" ? "edgeX" : "edgeY"]: null };
      this.snapDiagnostics = { ...this.snapDiagnostics, lastSnapped: true };
    }
    this.dx = nextDx;
    this.dy = nextDy;
    this.offsets.forEach(offset => {
      offset.dx = this.dx;
      offset.dy = this.dy;
    });
  }

  offsetMap() {
    return this.offsets;
  }

  resolveAxisLock(axisLockRequested) {
    if (!axisLockRequested) {
      this.axisLock = null;
      return null;
    }
    if (!this.axisLock && (Math.abs(this.rawDx) > 0.01 || Math.abs(this.rawDy) > 0.01)) {
      this.axisLock = Math.abs(this.rawDx) >= Math.abs(this.rawDy) ? "x" : "y";
    }
    return this.axisLock;
  }

  commit() {
    const start = performance.now();
    this.scene.moveDevicesBy(this.selectedIds, this.dx, this.dy);
    return performance.now() - start;
  }
}
