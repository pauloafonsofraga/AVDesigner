import { resolveProjectorLens } from "./projectorModel.js";
import { internalSignalRoutingEnabled, normalizeInternalSignalRoutes, setInternalSignalRoute } from "./matrixRouting.js?v=iteration54-4-0-matrix-routing-internal-routes";
import { markWireRouteAuthored } from "./wireRoutingPolicy.js";
import {sharedBusTypeLabels} from './sharedBusLabels.js';
import {multibandSignal, groupedCoaxMetadata} from "./multibandSignals.js";
import { assertSafeModularCardChanges } from "./modularCardSafety.js";
import { cloneHistoryValue, MAX_HISTORY_ENTRIES } from "./historyClone.js";
import {DeviceCommandJournal} from './deviceCommandProtocol.js';
import {TopologyCommandJournal} from './topologyCommandProtocol.js';
import { DragSession } from "./dragSession.js";
import { adapterCenter, adapterRotationHandle, snapAdapterRotation, adapterRotationBounds, adapterContainsWorldPoint } from "./adapterRotation.js";
import { ObjectSnapSession } from "./objectSnapping.js";
import { CONNECTOR_RELATIONSHIP_FIELDS, applyConnectorRelationshipFieldPatch } from "./connectorRelationshipMetadata.js";
import { multiCoreCanvasMethods } from "./multiCoreCanvas.js";
import { transceiverModulePatch, integratedCableAssemblyForConnectors, isIntegratedCableType, integratedCableReplugValidation } from "./transceiverModules.js";
import { transceiverConfigurationPatch } from "./transceiverConfiguration.js";
import { mpoConnectorCheck, mpoPhysicalForConnector } from "./mpoPhysical.js";
import { createMpoHarnessDevice, MPO_HARNESS_GRADES, MPO_HARNESS_PRESETS, MPO_HARNESS_TRUNK, mpoHarnessPreset } from "./mpoHarness.js";
import { LEGACY_ADAPTER_WIDTH } from "./adapterMapping.js";
import { hasQsfpBreakoutData, qsfpBreakoutWarningMessages } from "./qsfpBreakoutValidation.js";
import { collectSavedTransceiverStatuses, connectionStatusText } from "./savedCableStatus.js";
import {
  ENGINE_DEFAULT_FIBER_MODE,
  effectiveConnectorTypeForEngine,
  engineConnectorCompatibilityType,
  engineCompatibilityHitForWireEndpoint,
  engineCompatibilitySummary,
  engineConnectorColor,
  engineConnectorColorSegments,
  engineWireColorSegmentsForWire,
  engineConnectorDisplayLabel,
  engineConnectorFiberFamily,
  engineDeclaredConnectorFiberMode,
  engineFiberModeFamily,
  engineConnectorFiberMode,
  engineConnectorInfoFields,
  engineConnectorUserFacingTypeLabel,
  engineFiberModeOption,
  engineWireColorForCable,
  engineWireColorSegmentsForCable,
  installedModuleDetailsForEngine,
  isEngineCageConnector,
  isEngineFiberCableType
} from "./connectorCompatibility.js";
import * as HitTest from "./hitTest.js";
import {layerEditable,applyProjectLayers} from './projectLayers.js';
import {
  normalizeAvDesignerDevice,
  normalizeAvDesignerProject,
  projectStageboxAssembly,
  normalizeEngineCanvasObject
} from "./projectAdapter.js";
import { ProjectMutationAdapter } from "./projectMutations.js";
import { attachedJumpIdsForDevices, directDeviceIdsForJump, eligibleDeviceForJump } from "./jumpAttachment.js";
import { applyCanvasClipboardPlan } from "./canvasClipboard.js";
import { WebglGraphRenderer } from "./renderer.js";
import { SceneGraph } from "./sceneGraph.js";
import { allocateLoomIdentity, allocateLoomPortalIdentity, canonicalizeLoomPortalAttachment,
  DEFAULT_LOOM_LABEL_BACKGROUND_COLOR, DEFAULT_LOOM_LABEL_TEXT_COLOR,
  addLoomRoutePoint as appendLoomRoutePoint, dissolveLoom, normalizeLoom, normalizeLoomLabelColor,
  renameLoom, selectedLoomCableGroups, setLogicalCableLoom } from "./loomModel.js";
import { externalCableEndpoints, initialLoomHeads, locatePointOnLoomRoute, loomCreationPreviewPoints,
  loomGeometry, prepareLoomGeometryContext, rebaseLoomPortalAttachments,
  resolveLoomRouteAttachment, translateLoomSection } from "./loomGeometry.js";
import { canonicalLoomWireRouting } from "./loomJumpRouting.js";
import { loomForJump, loomJumpAttachmentCompatibility, reconcileLoomJumpAssociations } from "./loomJumpAssociation.js";
import { multiCoreForJump } from "./multiCoreJumpRouting.js";
import { multiCoreProjectFields } from "./multiCoreModel.js";
import { breakoutPortReserved } from "./qsfpBreakoutModel.js";
import { qsfpBreakoutCanvasMethods } from "./qsfpBreakoutCanvas.js";
import { monitorNameUpdates } from "./monitorNaming.js";
import { PerfHud } from "./perfHud.js";
import { validateEngineScene } from "./sceneValidation.js";
import {
  canonicalEngineObjectKind,
  engineContextTargetType,
  isCanvasObjectKind,
  isJumpNodeKind,
  isLedSurfaceKind
} from "./canvasObjectKinds.js";
import { isLedSurfaceCompatibleCableType } from "./ledSurfaceModel.js";
import {
  buildPreviewOrthogonalInteriorPoints,
  createOrthogonalRouteModel,
  finishProgressiveOrthogonalRoute,
  previewProgressiveOrthogonalRoute,
  progressiveOrthogonalTip,
  orthogonalWirePoints,
  orthogonalRouteDiagnostics,
  sameOrthogonalRouteGeometry,
  ORTHOGONAL_WIRE_SNAP_STEPS,
  ORTHOGONAL_WIRE_SPACING,
} from "./orthogonalRouting.js";
import {
  addWireRoutePoint,
  removeWireRoutePoint,
  resetWireRoute,
  wireRouteState,
  wireRouteStatesEqual
} from "./wireRouteEditing.js";
import {
  cloneMatrixRoutes,
  matrixEndpointsForEngineDevice,
  matrixInternalRoutingVisible,
  matrixRouteDiagnosticsForDevice,
  matrixRoutesEqual,
  normalizeMatrixRoutesForDevice,
  setMatrixRouteForDevice
} from "./matrixRouting.js?v=iteration54-4-0-matrix-routing-internal-routes";
import { legacyConnectorHitRadius } from "./legacyZoomDetail.js";
import { applyCableHopsToPolyline } from "./cableHops.js";
import { fitCameraToBounds } from "./cameraFit.js";
import {
  isLedProcessorMainSignalOutput,
  ledProcessorOutputsInRect,
  selectedLedProcessorOutputs,
  shouldUseLedProcessorOutputMarquee
} from "./ledProcessorConnections.js";
import {
  DEVICE_PLACEMENT_FEATURE_LABEL,
  duplicatePlacementCollisionSummary,
  findNonOverlappingGroupDelta,
  placementCollisionSummary,
  placementRectForDevice
} from "./devicePlacement.js";
import {
  connectorIsNotWorking,
  exclusiveConnectionRejectionReason
} from "./deviceDefinitionV2.js";
import {
  commentHitPart,
  commentLeaderEnd
} from "./commentGeometry.js";
import {
  canonicalJumpWireEndpoints,
  invalidJumpLinksForScene,
  isJumpNodeDevice,
  jumpNodeConnectionInfo,
  jumpCompatibleHitForDeviceWire,
  jumpLinkBezierPolyline,
  jumpNodeCenter,
  jumpNodeRenderRadius,
  jumpIdleHoverPrecedence,
  jumpPressIntent,
  jumpNodeRoleColor,
  jumpNodeRoleLabel,
  jumpPairCompatibility,
  jumpDeviceAttachmentCompatibility,
  JUMP_NODE_CONNECTOR_ID,
  JUMP_NODE_ROLE,
  JUMP_NODE_ROLE_COLORS,
  JUMP_NODE_SIZE,
  JUMP_PRESS_MOVE_THRESHOLD_PX,
  JUMP_LINK_HOLD_MS,
  normalizeEngineJumpNode,
  resolvePlayableSignalPath,
  sceneJumpLinkPhysicalWires
} from "./jumpNodeModel.js";
import {
  polylineLength,
  polylinePointAtDistance,
  WIRE_PLAYBACK_COMPLETE_HOLD_MS,
  wirePlaybackEase,
  wirePlaybackDurationMs
} from "./wirePlayback.js";
import { continuousStageboxPoints, stageboxSignalPath } from "./stageboxSignalPath.js";

const {
  hitTestConnector,
  hitTestDevice,
  hitTestRoutePoint,
  hitTestWire,
  hitTestLoom,
  hitTestLoomPortal,
  hitTestLoomGateway,
  hitTestLoomTrunk,
  hitTestSelectedLoomRoutePoint,
  screenToWorld
} = HitTest;

// Keep Engine startup tolerant of a stale browser-cached hitTest.js module while
// Iteration 48.1 is in active testing. Named imports fail at module-load time if
// a browser has the previous helper cached, so rack hit testing falls back here.
const hitTestRack = typeof HitTest.hitTestRack === "function"
  ? HitTest.hitTestRack
  : fallbackHitTestRack;

// Expose build identity in diagnostics without adding an on-canvas HUD.
export const ENGINE_PRODUCTION_BRIDGE_FINGERPRINT = "production-bridge-iteration54-38-154-project-layers";
export const ENGINE_BRIDGE_VERSION = "iteration54-38-154-project-layers";
export const ENGINE_BRIDGE_FEATURE_LABEL = "jump-scoped-connector-compatibility";
const BRIDGE_VERSION = ENGINE_BRIDGE_VERSION;
const BRIDGE_FEATURE_LABEL = ENGINE_BRIDGE_FEATURE_LABEL;
const ENGINE_MIN_ZOOM = 0.03;
const ENGINE_MAX_ZOOM = 8;
const WIRE_PLAYBACK_CAMERA_ZOOM = 1;
const TITLE_BLOCK_BASE_WIDTH = 760;
const TITLE_BLOCK_BASE_HEIGHT = 112;
const TITLE_BLOCK_MIN_SCALE = 0.34;
const JUMP_PRESS_HIT_TOLERANCE_PX = 6;
const WIRE_REWIRE_HOLD_MS = 250;

function isEngineGuideCoordinate(value) {
  return value !== null
    && value !== undefined
    && value !== ""
    && Number.isFinite(Number(value));
}

function isApplePointerPlatform() {
  const nav = globalThis.navigator || {};
  const platform = [
    nav.userAgentData?.platform,
    nav.platform,
    nav.userAgent
  ].filter(Boolean).join(" ");
  return /\b(Mac|iPhone|iPad|iPod)\b/i.test(platform);
}

function engineWheelZoomModifierActive(event) {
  // Chrome/macOS can synthesize wheel events with ctrlKey for gesture input.
  // WireNexus uses Command + wheel on Apple platforms and Ctrl + wheel elsewhere
  // so plain wheel/trackpad movement cannot accidentally become canvas zoom.
  return Boolean(isApplePointerPlatform() ? event?.metaKey : event?.ctrlKey);
}

function fallbackHitTestRack(scene, worldPoint) {
  const start = performance.now();
  const hits = scene?.rackIndex?.queryPoint?.(worldPoint) || [];
  let result = null;
  for (let index = hits.length - 1; index >= 0; index -= 1) {
    const rack = hits[index]?.payload?.rack || hits[index]?.rack;
    if (rack) {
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

export function createProductionEngineBridge(api = {}) {
  const bridge = new ProductionEngineBridge(api);
  try {
    bridge.start();
  } catch (error) {
    bridge.destroy({ restoreProduction: false });
    throw error;
  }
  return bridge;
}

class ProductionEngineBridge {
  constructor(api = {}) {
    this.api = api;
    this.container = api.canvasWrap || document.getElementById("canvasWrap");
    this.engineRoot = null;
    this.canvas = null;
    this.labelCanvas = null;
    this.renderer = null;
    this.scene = new SceneGraph();
    this.mutations = null;
    this.hud = null;
    this.debugPanel = null;
    this.statusPanel = null;
    this.inspectorPanel = null;
    this.errorPanel = null;
    this.loadingPanel = null;
    this.validationPanel = null;
    this.layerDebugPanel = null;
    this.camera = { x: 0, y: 0, zoom: 1 };
    this.renderFrame = null;
    this.loadingReadyTimer = null;
    this.pendingReadyAfterRender = null;
    this.dragSession = null;
    this.rotationDrag = null;
    this.pendingDrag = null;
    this.panState = null;
    this.routePointDrag = null;
    this.wireSegmentDrag = null;
    this.wireCreate = null;
    this.pendingWireRewire = null;
    this.loomCreationActive = false;
    this.loomCreate = null;
    this.loomPortalPlacement = null;
    this.jumpPlacement = null;
    this.jumpLinkCreate = null;
    this.pendingJumpPress = null;
    this.lastJumpGesture = null;
    this.jumpMoveArmedId = "";
    this.resizeSession = null;
    this.commentBoxDrag = null;
    this.boundCanvasWrapDoubleClick = null;
    this.boundInspectorActionClick = null;
    this.canvasToolPointerActive = false;
    this.lastCanvasToolDispatch = null;
    this.lastCanvasToolCreated = null;
    this.marqueeState = null;
    this.marqueeElement = null;
    this.ctrlLeftClickContextMenuSuppression = null;
    this.dragThresholdPx = 4;
    this.ready = false;
    this.hoverState = emptyHoverState();
    this.hoverCleanupCount = 0;
    this.hoverTransitionCount = 0;
    this.lastHoverOwnerKey = "none";
    this.lastCursorState = "";
    this.lastDirtyDeviceIds = new Set();
    this.lastDirtyWireIds = new Set();
    this.inspectorWirePreviewBaselines = new Map();
    this.debugLayerMode = engineLayerDebugEnabled();
    this.debugCompatibility = engineCompatibilityDebugEnabled();
    this.debugRouting = engineRoutingDebugEnabled();
    this.debugRewire = engineRewireDebugEnabled();
    this.debugCustomDevices = engineCustomDevicesDebugEnabled();
    this.debugCanvasObjects = engineCanvasObjectsDebugEnabled();
    this.debugObjectSnapping = engineObjectSnappingDebugEnabled();
    this.debugPlacement = enginePlacementDebugEnabled();
    this.debugZoomDetail = engineZoomDetailDebugEnabled();
    this.debugJumpNodes = engineJumpNodesDebugEnabled();
    this.debugSnapVisual = engineSnapVisualDebugEnabled();
    this.debugSnapMode = engineDebugSnapMode();
    this.snapTraceFrame = 0;
    this.debugRackBuilder = engineRackBuilderDebugEnabled();
    this.debugMatrix = engineMatrixDebugEnabled();
    this.debugShell = engineShellDebugEnabled();
    this.shellDiagnostics = {};
    this.orthogonalTest = engineOrthogonalTestEnabled();
    this.lastPlacementDiagnostics = null;
    this.lastProjectDevicesAction = "-";
    this.lastLockAction = "-";
    this.lastCompatibilityTargetKey = "";
    this.lastPortalCommand = null;
    this.lastPlaybackJumpPath = null;
    this.lastJumpHoverDiagnostics = jumpHoverDiagnostics();
    this.jumpActionDiagnostics = jumpActionDiagnostics();
    this.wirePlayback = null;
    this.wirePlaybackFrame = null;
    this.lastPlaybackDiagnostics = null;
    this.lastJumpPairNavigation = null;
    this.matrixModalRenderCount = 0;
    this.lastMatrixCommand = null;
    this.renderOptions = {
      gridVisible: api.getGridVisible?.() !== false,
      labels: true,
      wires: true,
      connectorMarkers: true,
      connectorColors: true,
      routePoints: true,
      jumpNodes: true,
      ledSurfaces: true,
      highlightFallback: false,
      highlightReal: false,
      highlightRouted: false,
      textureCacheEnabled: true,
      simplifiedCards: false,
      texturedDevices: true,
      textureQuality: "medium",
      highDpiTextures: true,
      detailedDeviceTextures: true,
      lodMode: true,
      mutationDebug: true,
      snapDebugEnabled: this.debugSnapVisual,
      ...engineLayerDebugRenderOptions(this.debugLayerMode),
      dirtyDeviceIds: this.lastDirtyDeviceIds,
      dirtyWireIds: this.lastDirtyWireIds
    };
    this.started = false;
    this.commandHistory = [];
    this.commandIndex = 0;
    this.lastMutationType = "-";
    this.productionDirty = false;
    this.engineWarnings = new Map();
    // Command replay must preserve the user's viewport. This scoped guard lets
    // undo/redo block accidental full-refresh/fit paths without changing manual
    // refresh, initial loading, or explicit Fit behavior.
    this.viewportReplayGuard = null;
  }

  start() {
    if (!this.container) throw new Error("Production engine bridge could not find #canvasWrap.");
    injectBridgeStyles();
    this.mountUi();
    this.renderer = new WebglGraphRenderer(this.canvas, this.labelCanvas, {
      onTextureAssetReady: () => this.scheduleRender()
    });
    this.renderer.setRenderOptions(this.renderOptions);
    this.hud = new PerfHud(this.debugPanel);
    if (this.debugObjectSnapping) {
      ensureSnapTraceBuffer({
        bridgeVersion: BRIDGE_VERSION,
        feature: BRIDGE_FEATURE_LABEL,
        snapMode: this.debugSnapMode
      });
    }
    this.bindEvents();
    this.refreshFromProduction("initial production state");
    this.started = true;
    console.info("[engine-bridge] Engine renderer active", {
      version: BRIDGE_VERSION,
      renderer: "WebGL2 engine",
      activation: engineActivationSource()
    });
  }

  snapTrace() {
    return typeof window !== "undefined"
      ? window.__AVD_SNAP_TRACE__ || null
      : null;
  }

  destroy({ restoreProduction = true } = {}) {
    this.started = false;
    if (this.pendingWireRewire) this.cancelPendingWireRewire();
    this.stopWirePlayback("destroy", { render: false });
    this.cancelPendingJumpPress("destroy", { updateHud: false });
    this.jumpLinkCreate = null;
    this.clearJumpMoveArm("destroy", { updateHud: false });
    this.clearLoadingReadyTimer();
    if (this.renderFrame) cancelAnimationFrame(this.renderFrame);
    this.renderFrame = null;
    this.renderer?.dispose();
    this.engineRoot?.remove();
    this.engineRoot = null;
    this.container?.classList.remove("engine-bridge-active");
    if (this.boundCanvasWrapDoubleClick) {
      this.container?.removeEventListener("dblclick", this.boundCanvasWrapDoubleClick, true);
      this.boundCanvasWrapDoubleClick = null;
    }
    window.removeEventListener("keydown", this.boundKeyDown, true);
    window.removeEventListener("resize", this.boundResize);
    window.removeEventListener("blur", this.boundJumpBlur);
    if (restoreProduction) this.api.onExit?.();
  }

  isActive() {
    return this.started && !!this.engineRoot;
  }

  isReady() {
    return this.ready;
  }

  selectRack(rackId) {
    if (!rackId || !this.scene.getRack(rackId)) return false;
    this.scene.selectRackOnly(rackId);
    this.updateSelectionHud();
    this.updateRackBuilderDebugHud("selectRack API");
    this.scheduleRender();
    return this.scene.isRackSelected(rackId);
  }

  objectPositionForInspector(objectId) {
    const device = this.resolveDeviceBySourceId(objectId);
    if (!device) return null;
    return engineInspectorPositionForDevice(device);
  }

  sceneCounts() {
    const jumpRoleCounts = { neutral: 0, output: 0, input: 0, bidirectional: 0 };
    (this.scene.devices || []).forEach(device => {
      if (!isJumpNodeDevice(device)) return;
      const role = this.scene.jumpNodeRole(device.id)?.role || JUMP_NODE_ROLE.neutral;
      jumpRoleCounts[role] = (jumpRoleCounts[role] || 0) + 1;
    });
    return {
      sceneObjects: this.scene.devices.length,
      sceneWires: this.scene.wires.length,
      productionObjects: this.api.getProjectData?.()?.devices?.length ?? null,
      productionWires: this.api.getProjectData?.()?.connections?.length ?? null,
      jumpNodes: Object.values(jumpRoleCounts).reduce((sum, count) => sum + count, 0),
      jumpLinks: this.scene.jumpLinks.length,
      jumpNeutral: jumpRoleCounts.neutral,
      jumpOutput: jumpRoleCounts.output,
      jumpInput: jumpRoleCounts.input,
      jumpBidirectional: jumpRoleCounts.bidirectional,
      placedRacks: this.scene.racks?.length || 0,
      rackChildDevices: this.scene.rackIdByDeviceId?.size || 0,
      selectedObjects: this.scene.selectedIds.size,
      selectedRacks: this.scene.selectedRackIds.size,
      selectedWires: this.scene.selectedWireIds.size
    };
  }

  setDiagnosticMetric(name, value) {
    this.hud?.setMetric(name, value);
  }

  recordProjectDevicesAction(action, diagnostics = null) {
    this.lastProjectDevicesAction = action || "-";
    if (diagnostics) this.lastPlacementDiagnostics = diagnostics;
    this.updatePlacementDebugHud(action || "project devices");
  }

  updatePlacementDebugHud(reason = "") {
    if (!this.debugPlacement && !engineDebugHudEnabled()) return;
    const diagnostics = this.dragSession?.placementDiagnostics || this.lastPlacementDiagnostics;
    const projectData = this.api.getProjectData?.();
    const projectDeviceCount = projectDevicesEntryCount(projectData);
    const sceneDeviceCount = sceneProjectDeviceCount(this.scene);
    this.hud?.setMetric("placement", `${DEVICE_PLACEMENT_FEATURE_LABEL}${reason ? ` / ${reason}` : ""}`);
    this.hud?.setMetric("Project Devices", `${projectDeviceCount} rows / ${sceneDeviceCount} scene`);
    this.hud?.setMetric("Project Devices orphan", `${Math.max(0, projectDeviceCount - sceneDeviceCount)} orphan / ${Math.max(0, sceneDeviceCount - projectDeviceCount)} missing`);
    this.hud?.setMetric("Project Devices action", this.lastProjectDevicesAction || "-");
    if (!diagnostics) {
      this.hud?.setMetric("placement mode", "-");
      this.hud?.setMetric("placement ids", "-");
      this.hud?.setMetric("placement dx", "-");
      this.hud?.setMetric("placement candidates", "-");
      this.hud?.setMetric("placement colliding", "-");
      this.hud?.setMetric("placement snap", "-");
      this.hud?.setMetric("placement search", "-");
      this.hud?.setMetric("placement overlap", "-");
      this.hud?.setMetric("duplicate exception", "-");
      this.hud?.setMetric("lock action", this.lastLockAction || "-");
      this.hud?.setMetric("locked ids", "-");
      return;
    }
    this.hud?.setMetric("placement mode", diagnostics.placementMode || diagnostics.action || "-");
    this.hud?.setMetric("placement ids", `${diagnostics.movingIds?.length || 0} moving`);
    this.hud?.setMetric("placement dx", `${formatPlacementNumber(diagnostics.rawDx)},${formatPlacementNumber(diagnostics.rawDy)} -> ${formatPlacementNumber(diagnostics.finalDx)},${formatPlacementNumber(diagnostics.finalDy)}`);
    this.hud?.setMetric("placement candidates", diagnostics.candidateCount || 0);
    this.hud?.setMetric("placement colliding", (diagnostics.collidingIds || []).join(", ") || "-");
    this.hud?.setMetric("placement snap", diagnostics.snapRejected ? "snap rejected" : diagnostics.snapActive ? "snap ok" : "free");
    this.hud?.setMetric("placement search", `${diagnostics.searchAttempts || 0} attempts / overlap ${formatPlacementNumber(diagnostics.overlapAmount || 0)} / allowed ${formatPlacementNumber(diagnostics.allowedOverlap || 0)}`);
    this.hud?.setMetric("placement overlap", `initial ${formatPlacementNumber(diagnostics.initialOverlapArea || 0)} / current ${formatPlacementNumber(diagnostics.currentOverlapArea ?? diagnostics.overlapAmount ?? 0)} / reducing ${diagnostics.movementReducingOverlap ? "yes" : "no"}`);
    this.hud?.setMetric("duplicate exception", diagnostics.duplicateOverlapExceptionActive
      ? `yes / source ${diagnostics.duplicateSourceId || "-"} / ids ${(diagnostics.initialOverlapIds || []).join(", ") || "-"}`
      : "no");
    this.hud?.setMetric("lock action", diagnostics.lockAction || this.lastLockAction || "-");
    this.hud?.setMetric("locked ids", (diagnostics.lockedIds || []).join(", ") || "-");
  }

  resolveLibraryDropPlacement(rawDevices = [], firstIndex = null, options = {}) {
    const projectData = this.api.getProjectData?.() || this.mutations?.project;
    const previewDevices = (rawDevices || [])
      .map((rawDevice, offset) => {
        const index = Number.isInteger(firstIndex) ? firstIndex + offset : offset;
        const objectKind = rawDevice?.__engineObjectKind;
        if (objectKind) {
          return normalizeEngineCanvasObject(objectKind, rawDevice.data || rawDevice.objectData, index);
        }
        return normalizeAvDesignerDevice(projectData, rawDevice, index);
      })
      .filter(Boolean);
    if (options.placementMode === "duplicate") {
      const sourceDevice = this.scene.getDevice(options.sourceDeviceId);
      const summary = duplicatePlacementCollisionSummary(this.scene, previewDevices[0], sourceDevice);
      const diagnostics = placementDiagnosticsForCommand(previewDevices, { found: summary.valid, dx: 0, dy: 0, attempts: 0, summary }, "duplicate");
      return { ok: summary.valid, diagnostics };
    }
    const placement = findNonOverlappingGroupDelta(this.scene, previewDevices);
    const diagnostics = placementDiagnosticsForCommand(previewDevices, placement, "library drop");
    if (placement.found) {
      rawDevices.forEach(rawDevice => applyPlacementDeltaToRawDevice(rawDevice, placement.dx, placement.dy));
    }
    return { ok: placement.found, diagnostics, placement };
  }

  validateObjectPlacementCommand(device, afterPosition, reason = "position") {
    const dx = Number(afterPosition?.x) - Number(device?.x);
    const dy = Number(afterPosition?.y) - Number(device?.y);
    const movingId = String(device?.id || "");
    const beforeRect = placementRectForDevice(device);
    const afterRect = placementRectForDevice({ ...device, x: afterPosition?.x, y: afterPosition?.y });
    if (!beforeRect || !afterRect || !Number.isFinite(dx) || !Number.isFinite(dy)) {
      return {
        valid: true,
        diagnostics: placementDiagnosticsForCommand(
          [device].filter(Boolean),
          {
            found: true,
            dx: Number.isFinite(dx) ? dx : 0,
            dy: Number.isFinite(dy) ? dy : 0,
            attempts: 0,
            summary: { valid: true, candidateCount: 0, collidingIds: [], collisionCount: 0, overlapAmount: 0, allowedOverlap: 0 }
          },
          reason
        )
      };
    }
    const excludeIds = [movingId];
    const beforeSummary = placementCollisionSummary(this.scene, [beforeRect], {
      excludeIds,
      allowedOverlap: 0
    });
    const allowedOverlap = beforeSummary.overlapAmount || 0;
    const afterSummary = placementCollisionSummary(this.scene, [afterRect], {
      excludeIds,
      allowedOverlap
    });
    return {
      valid: afterSummary.valid,
      diagnostics: {
        feature: DEVICE_PLACEMENT_FEATURE_LABEL,
        action: reason,
        movingIds: [movingId].filter(Boolean),
        rawDx: dx,
        rawDy: dy,
        snappedDx: dx,
        snappedDy: dy,
        finalDx: afterSummary.valid ? dx : 0,
        finalDy: afterSummary.valid ? dy : 0,
        candidateCount: afterSummary.candidateCount || 0,
        collidingIds: afterSummary.collidingIds || [],
        collisionCount: afterSummary.collisionCount || 0,
        overlapAmount: afterSummary.overlapAmount || 0,
        allowedOverlap,
        snapActive: false,
        snapRejected: false,
        searchAttempts: 0
      }
    };
  }

  setGridVisible(enabled, options = {}) {
    const nextVisible = enabled !== false;
    if (this.renderOptions.gridVisible === nextVisible) return true;
    this.renderOptions.gridVisible = nextVisible;
    this.renderer?.setRenderOptions(this.renderOptions);
    this.hud?.setMetric("shell grid / snap", `${nextVisible ? "grid" : "no-grid"} / ${this.api.getObjectSnapping?.() === false ? "no-snap" : "snap"}`);
    if (options.render !== false) this.scheduleRender();
    return true;
  }

  recordShellDiagnostic(snapshot = {}) {
    this.shellDiagnostics = { ...this.shellDiagnostics, ...snapshot };
    if (!this.debugShell && !engineDebugHudEnabled()) return;
    const overlays = `modal ${snapshot.openModal || "-"} / menu ${snapshot.openMenu || "-"} / ctx ${snapshot.openContextMenu || "-"} / tip ${snapshot.visibleTooltip || "-"}`;
    const panels = `L ${snapshot.leftWidth || "-"}${snapshot.leftCollapsed ? " collapsed" : ""} / R ${snapshot.rightWidth || "-"}${snapshot.rightCollapsed ? " collapsed" : ""}`;
    this.hud?.setMetric("shell active tool", snapshot.activeTool || "-");
    this.hud?.setMetric("shell focus", snapshot.focusedElement || "-");
    this.hud?.setMetric("shell overlays", overlays);
    this.hud?.setMetric("shell panels", panels);
    this.hud?.setMetric("shell tabs", Array.isArray(snapshot.activeTabs) ? snapshot.activeTabs.join(" / ") : snapshot.activeTabs || "-");
    this.hud?.setMetric("shell canvas", `${snapshot.canvasCssSize || "-"} / ${snapshot.canvasBufferSize || "-"}`);
    this.hud?.setMetric("shell dpr / zoom", `${snapshot.dpr || "-"} / ${snapshot.zoom || "-"}`);
    this.hud?.setMetric("shell grid / snap", `${snapshot.grid ? "grid" : "no-grid"} / ${snapshot.snap ? "snap" : "no-snap"}`);
    this.hud?.setMetric("shell dirty", snapshot.dirty ? "yes" : "no");
    this.hud?.setMetric("shell history", `undo ${snapshot.undo ? "yes" : "no"} / redo ${snapshot.redo ? "yes" : "no"}`);
    this.hud?.setMetric("shell resize count", snapshot.resizeCount ?? "-");
    this.hud?.setMetric("shell full rebuilds", snapshot.fullSceneRebuildsFromShell ?? "-");
    this.hud?.setMetric("shell last action", snapshot.lastAction || "-");
    this.hud?.setMetric("shell shortcut", snapshot.lastKeyboardShortcut || "-");
    this.hud?.setMetric("shell panel action", snapshot.lastPanelAction || "-");
  }

  isJumpMoveArmed(jumpId = "") {
    return Boolean(this.jumpMoveArmedId && String(this.jumpMoveArmedId) === String(jumpId || ""));
  }

  setJumpMoveArm(jumpId = "", reason = "jump-click-select", { updateHud = true } = {}) {
    const id = String(jumpId || "");
    this.jumpMoveArmedId = id;
    if (updateHud) {
      this.hud?.setMetric("jump move arm", id ? `${id} / ${reason}` : "-");
      this.updateJumpNodeDebugSnapshot(reason);
    }
    return id;
  }

  clearJumpMoveArm(reason = "clear", { updateHud = true } = {}) {
    if (!this.jumpMoveArmedId) return false;
    const previous = this.jumpMoveArmedId;
    this.jumpMoveArmedId = "";
    if (updateHud) {
      this.hud?.setMetric("jump move arm", `cleared ${previous} / ${reason}`);
      this.updateJumpNodeDebugSnapshot(reason);
    }
    return true;
  }

  updateJumpNodeDebugSnapshot(reason = "jump debug") {
    if (!this.debugJumpNodes && !engineDebugHudEnabled()) return;
    const counts = this.sceneCounts();
    const hoveredDevice = this.hoverState.device?.device || this.hoverState.device || this.hoverState.connector?.device || null;
    const hoveredJumpId = isJumpNodeDevice(hoveredDevice) ? String(hoveredDevice.id || "") : "";
    const primarySelectedJumpId = this.scene.primarySelectedJumpId
      || [...this.scene.selectedIds].find(id => isJumpNodeDevice(this.scene.getDevice(id)))
      || "";
    const activeCompatibility = this.jumpLinkCreate?.target?.device?.id
      ? this.currentJumpLinkCompatibility(this.jumpLinkCreate.target.device.id)
      : this.jumpLinkCreate?.compatibility || null;
    const pendingPress = this.pendingJumpPress;
    const pendingDistancePx = pendingPress
      ? this.jumpPressDistancePx(pendingPress.lastScreen)
      : 0;
    const canStartLink = pendingPress
      ? Boolean(pendingPress.canStartLink)
      : Boolean(this.lastJumpGesture?.canStartLink);
    const explicitlyMoveArmed = pendingPress
      ? this.isJumpMoveArmed(pendingPress.jumpId)
      : Boolean(this.lastJumpGesture?.explicitlyMoveArmed);
    const selectedCount = pendingPress?.selectedCount ?? this.lastJumpGesture?.selectedCount ?? this.scene.selectedIds.size;
    const pressedJumpSelected = pendingPress
      ? Boolean(pendingPress.pressedJumpSelected)
      : Boolean(this.lastJumpGesture?.pressedJumpSelected);
    const multiSelectionMove = pendingPress
      ? Boolean(pendingPress.multiSelectionMove)
      : Boolean(this.lastJumpGesture?.multiSelectionMove);
    const hoverDiagnostics = this.lastJumpHoverDiagnostics || jumpHoverDiagnostics();
    const actionDiagnostics = this.jumpActionDiagnostics || jumpActionDiagnostics();
    const overlays = this.visibleJumpLinkOverlays();
    const selectedJumpLinkId = this.scene.selectedJumpLinkId || "";
    const pairedHighlightIds = this.pairedJumpHighlightIds(primarySelectedJumpId);
    const geometryJumpId = primarySelectedJumpId
      || hoveredJumpId
      || overlays[0]?.outputJumpId
      || this.scene.devices.find(device => isJumpNodeDevice(device))?.id
      || "";
    const geometrySnapshot = this.jumpNodeGeometrySnapshot(geometryJumpId);
    const connectionInfo = geometryJumpId ? jumpNodeConnectionInfo(this.scene, geometryJumpId) : null;
    const selectedOverlay = selectedJumpLinkId ? overlays.find(overlay => overlay.id === selectedJumpLinkId) : null;
    const visiblePortal = selectedOverlay || overlays[0] || null;
    const snapshot = {
      build: BRIDGE_VERSION,
      reason,
      jumpCount: counts.jumpNodes || 0,
      jumpLinkCount: counts.jumpLinks || 0,
      neutralCount: counts.jumpNeutral || 0,
      outputCount: counts.jumpOutput || 0,
      inputCount: counts.jumpInput || 0,
      hoveredJumpId,
      primarySelectedJumpId,
      pairedJumpId: primarySelectedJumpId ? this.scene.pairedJumpId(primarySelectedJumpId) : "",
      pairedHighlightedJumpIds: [...pairedHighlightIds],
      selectedJumpLinkId,
      idleHoverOwner: hoverDiagnostics.idleHoverOwner || this.hoverOwnerKey(),
      jumpBodyHit: Boolean(hoverDiagnostics.jumpBodyHit),
      jumpBodyHitId: hoverDiagnostics.jumpBodyHitId || "",
      connectorHoverSuppressedByJump: Boolean(hoverDiagnostics.connectorHoverSuppressedByJump),
      wireHoverSuppressedByJump: Boolean(hoverDiagnostics.wireHoverSuppressedByJump),
      pairedPortalRevealedByHover: Boolean(hoverDiagnostics.pairedPortalRevealedByHover),
      activeJumpLinkCreate: Boolean(this.jumpLinkCreate),
      pairCandidate: this.jumpLinkCreate?.target?.device?.id || "",
      pairRejectionReason: activeCompatibility && !activeCompatibility.valid ? activeCompatibility.reason || activeCompatibility.rule || "" : "",
      pendingJumpPress: pendingPress ? {
        jumpId: pendingPress.jumpId || "",
        distancePx: pendingDistancePx,
        canStartLink,
        explicitlyMoveArmed,
        selectedCount,
        pressedJumpSelected,
        multiSelectionMove,
        role: pendingPress.role || JUMP_NODE_ROLE.neutral,
        gestureWinner: pendingPress.gestureWinner || "pending",
        pointerId: pendingPress.pointerId ?? ""
      } : null,
      pendingJumpId: pendingPress?.jumpId || "",
      distancePx: pendingDistancePx,
      selectedCount,
      pressedJumpSelected,
      multiSelectionMove,
      canStartLink,
      explicitlyMoveArmed,
      moveArmed: explicitlyMoveArmed,
      gestureWinner: pendingPress?.gestureWinner || this.lastJumpGesture?.winner || (this.jumpLinkCreate ? "link" : ""),
      moveArmedJumpId: this.jumpMoveArmedId || "",
      activeJumpPointerId: pendingPress?.pointerId ?? "",
      visibleJumpLinkOverlays: overlays.map(overlay => ({
        id: overlay.id || "",
        outputJumpId: overlay.outputJumpId || "",
        inputJumpId: overlay.inputJumpId || "",
        mode: overlay.mode || "",
        geometry: overlay.geometry || "",
        sampledPointCount: overlay.sampledPointCount || overlay.points?.length || 0
      })),
      canonicalGeometry: geometrySnapshot,
      connectionInfo: connectionInfo ? {
        text: connectionInfo.displayText || connectionInfo.text || "",
        side: connectionInfo.side || "",
        realDeviceId: connectionInfo.deviceId || "",
        realConnectorId: connectionInfo.connectorId || "",
        effectiveCableType: connectionInfo.cableType || "",
        fiberMode: connectionInfo.fiberMode || "",
        wireColorSource: connectionInfo.wireId
          ? this.scene.getWire(connectionInfo.wireId)?.colorSource || this.scene.getWire(connectionInfo.wireId)?.jumpWireMetadataSource || ""
          : "",
        wireId: connectionInfo.wireId || ""
      } : null,
      visiblePortal: visiblePortal ? {
        id: visiblePortal.id || "",
        mode: visiblePortal.mode || "",
        geometry: visiblePortal.geometry || "",
        sampledPointCount: visiblePortal.sampledPointCount || visiblePortal.points?.length || 0
      } : null,
      jumpPositions: this.scene.devices
        .filter(device => isJumpNodeDevice(device))
        .slice(0, 12)
        .map(device => ({
          id: String(device.id || ""),
          center: this.jumpNodeCenter(device)
        })),
      hiddenJumpLinks: Math.max(0, this.scene.jumpLinks.length - overlays.length),
      lastPortalCommand: this.lastPortalCommand || null,
      lastPlaybackJumpPath: this.lastPlaybackJumpPath || null,
      lastJumpPairNavigation: this.lastJumpPairNavigation || null,
      jumpToPairButtonClickCount: actionDiagnostics.jumpToPairButtonClickCount || 0,
      jumpToPairHandlerCount: actionDiagnostics.jumpToPairHandlerCount || 0,
      jumpToPairFrom: actionDiagnostics.jumpToPairFrom || "",
      jumpToPairTo: actionDiagnostics.jumpToPairTo || "",
      cameraBefore: actionDiagnostics.cameraBefore || null,
      cameraAfter: actionDiagnostics.cameraAfter || null,
      playWireButtonClickCount: actionDiagnostics.playWireButtonClickCount || 0,
      playWireHandlerCount: actionDiagnostics.playWireHandlerCount || 0,
      playWireStartingWire: actionDiagnostics.playWireStartingWire || "",
      playWireResolvedSteps: actionDiagnostics.playWireResolvedSteps || [],
      playWireActive: Boolean(actionDiagnostics.playWireActive),
      playbackDiagnostics: this.lastPlaybackDiagnostics || {
        active: false,
        resolvedSteps: [],
        stepIndex: -1,
        stepType: "",
        progress: 0,
        teleportCount: 0,
        rafActive: false
      },
      placement: this.jumpPlacement ? {
        center: this.jumpPlacement.center || null,
        candidateCount: this.jumpPlacement.candidateCount || 0,
        snapMs: this.jumpPlacement.snapMs || 0
      } : null
    };
    this.hud?.setMetric("jump nodes", `${snapshot.jumpCount} nodes / ${snapshot.jumpLinkCount} links`);
    this.hud?.setMetric("jump roles", `${snapshot.outputCount} out / ${snapshot.inputCount} in / ${snapshot.neutralCount} neutral`);
    this.hud?.setMetric("jump hover/select", `${hoveredJumpId || "-"} / ${primarySelectedJumpId || "-"}`);
    this.hud?.setMetric("jump hover owner", `${snapshot.idleHoverOwner}${snapshot.jumpBodyHit ? ` / ${snapshot.jumpBodyHitId}` : ""}`);
    this.hud?.setMetric("jump hover suppress", `connector ${snapshot.connectorHoverSuppressedByJump ? "yes" : "no"} / wire ${snapshot.wireHoverSuppressedByJump ? "yes" : "no"}`);
    this.hud?.setMetric("jump pair highlight", snapshot.pairedHighlightedJumpIds.join(", ") || "-");
    this.hud?.setMetric("selected jump link", selectedJumpLinkId || "-");
    this.hud?.setMetric("jump overlays", `${snapshot.visibleJumpLinkOverlays.length} visible / ${snapshot.hiddenJumpLinks} hidden`);
    this.hud?.setMetric("jump center delta", geometrySnapshot?.centerDelta ? `connector ${formatDebugNumber(geometrySnapshot.centerDelta.connector)} / wire ${formatDebugNumber(geometrySnapshot.centerDelta.wire)}` : "-");
    this.hud?.setMetric("jump info", connectionInfo?.displayText || connectionInfo?.text || "-");
    this.hud?.setMetric("jump info endpoint", connectionInfo?.deviceId ? `${connectionInfo.deviceId}:${connectionInfo.connectorId || "-"}` : "-");
    this.hud?.setMetric("jump portal geometry", visiblePortal ? `${visiblePortal.geometry || "-"} / ${visiblePortal.sampledPointCount || visiblePortal.points?.length || 0} pts` : "-");
    this.hud?.setMetric("jump to pair", this.lastJumpPairNavigation ? `${this.lastJumpPairNavigation.fromJumpId} -> ${this.lastJumpPairNavigation.toJumpId}` : "-");
    this.hud?.setMetric("jump to pair clicks", `${snapshot.jumpToPairButtonClickCount} button / ${snapshot.jumpToPairHandlerCount} handler`);
    this.hud?.setMetric("playback active", snapshot.playbackDiagnostics.active ? "yes" : "no");
    this.hud?.setMetric("play cable clicks", `${snapshot.playWireButtonClickCount} button / ${snapshot.playWireHandlerCount} handler`);
    this.hud?.setMetric("playback steps", `${snapshot.playbackDiagnostics.resolvedSteps?.length || 0} / ${snapshot.playbackDiagnostics.stepType || "-"}`);
    this.hud?.setMetric("playback progress", `${Math.round((snapshot.playbackDiagnostics.progress || 0) * 100)}% / teleports ${snapshot.playbackDiagnostics.teleportCount || 0} / raf ${snapshot.playbackDiagnostics.rafActive ? "yes" : "no"}`);
    this.hud?.setMetric("jump pair candidate", snapshot.pairCandidate || "-");
    this.hud?.setMetric("jump pair reject", snapshot.pairRejectionReason || "-");
    this.hud?.setMetric("jump press", pendingPress
      ? `${pendingPress.jumpId} ${pendingDistancePx.toFixed(1)} px / ${canStartLink ? "can-link" : "no-link"} / ${explicitlyMoveArmed ? "armed" : "unarmed"} / ${multiSelectionMove ? "group" : "single"} / ${pendingPress.gestureWinner || "pending"}`
      : this.lastJumpGesture?.winner || "-");
    this.hud?.setMetric("jump move arm", this.jumpMoveArmedId || "-");
    writeJumpNodeDebugSnapshot(snapshot);
  }

  emitLibraryDragDiagnostic(step, details = {}) {
    try {
      this.api.onLibraryDragDiagnostic?.({ step, details });
    } catch (error) {
      console.warn("[avdesigner-library-drag] diagnostic callback failed", error);
    }
  }

  customDeviceDiagnostic(step, details = {}) {
    if (!this.debugCustomDevices) return;
    const payload = {
      step,
      ...details,
      counts: this.sceneCounts()
    };
    console.info(`[avdesigner-engine-custom-devices] ${step}`, payload);
    this.emitLibraryDragDiagnostic(`custom ${step}`, payload);
    this.hud?.setMetric("custom devices", step);
  }

  logCanvasObjectDiagnostics(step, normalized = null) {
    if (!this.debugCanvasObjects) return;
    const canvasObjects = (this.scene.devices || []).filter(device => isCanvasObjectKind(device));
    const counts = this.scene.adapterStats?.() || {};
    const payload = {
      step,
      counts: {
        ledSurfaces: counts.ledSurfaces || 0,
        imageObjects: counts.imageObjects || 0,
        areas: counts.areas || 0,
        comments: counts.comments || 0,
        titleBlocks: counts.titleBlocks || 0,
        totalCanvasObjects: canvasObjects.length
      },
      normalizedMeta: {
        dataSource: normalized?.meta?.dataSource,
        sourceName: normalized?.meta?.sourceName,
        adapterMs: normalized?.meta?.adapterMs
      },
      samples: canvasObjects.slice(0, 8).map(device => ({
        id: device.id,
        sourceId: device.sourceId,
        kind: device.kind,
        sourceKind: device.sourceKind,
        x: device.x,
        y: device.y,
        width: device.width,
        height: device.height,
        connectors: device.connectors?.length || 0
      }))
    };
    console.info("[engine-canvas-objects]", payload);
    this.hud?.setMetric("canvas objects", `${payload.counts.totalCanvasObjects}`);
  }

  updateCanvasObjectDebugHud(step = "canvas-objects") {
    if (!this.debugCanvasObjects) return;
    const counts = this.scene.adapterStats?.() || {};
    const commentDevice = this.lastCanvasToolCreated?.kind === "comment"
      ? this.resolveDeviceBySourceId(this.lastCanvasToolCreated.id)
      : null;
    const commentBox = commentDevice ? worldCommentBoxRect(commentDevice) : null;
    const commentAnchor = commentDevice ? worldCommentAnchor(commentDevice) : null;
    const commentLeader = commentDevice ? worldCommentLeaderEnd(commentDevice) : null;
    this.hud?.setMetric("layout debug", step);
    this.hud?.setMetric("layout active tool", this.activeCanvasTool() || "none");
    this.hud?.setMetric("layout phase", this.lastCanvasToolDispatch?.phase || "-");
    this.hud?.setMetric("layout pointer", formatDebugPoint(this.lastCanvasToolDispatch?.worldPoint));
    this.hud?.setMetric("layout overlay", this.lastCanvasToolDispatch?.overlay || "-");
    this.hud?.setMetric("layout last create", this.lastCanvasToolCreated ? `${this.lastCanvasToolCreated.kind}:${this.lastCanvasToolCreated.id}` : "-");
    this.hud?.setMetric("layout counts", `a${counts.areas || 0} c${counts.comments || 0} t${counts.titleBlocks || 0}`);
    if (commentDevice) {
      this.hud?.setMetric("comment box", commentBox ? `${formatDebugPoint(commentBox)} ${Math.round(commentBox.width)}x${Math.round(commentBox.height)}` : "-");
      this.hud?.setMetric("comment anchor", formatDebugPoint(commentAnchor));
      this.hud?.setMetric("comment leader", formatDebugPoint(commentLeader));
    }
  }

  canUndoEngineCommand() {
    return this.ready && this.commandIndex > 0;
  }

  canRedoEngineCommand() {
    return this.ready && this.commandIndex < this.commandHistory.length;
  }

  engineHistoryState(reason = "") {
    return {
      active: this.isActive(),
      canUndo: this.canUndoEngineCommand(),
      canRedo: this.canRedoEngineCommand(),
      commandIndex: this.commandIndex,
      commandCount: this.commandHistory.length,
      reason
    };
  }

  refreshFromProduction(reason = "manual refresh", options = {}) {
    if (this.viewportReplayGuard) {
      this.recordBlockedViewportMutation("refreshFromProduction", { reason });
      return;
    }
    const preserveViewport = options?.preserveViewport === true;
    const beforeCamera = preserveViewport ? cloneCamera(this.camera) : null;
    this.clearLoadingReadyTimer();
    this.setLoading(true, `Loading Engine Editor: ${reason}`);
    const loadStart = performance.now();
    try {
      this.setLoadingPhase("Reading project data...");
      const rawProject = options?.projectData || this.api.getProjectData?.();
      // Preserve current per-connection surface indexes on an explicit refresh.
      // A newly opened project has a different connections array and owns its
      // own saved order.
      if (this.mutations?.root?.connections === rawProject?.connections) {
        this.mutations.persistLedSurfaceIndexes(this.scene);
      }
      this.setGridVisible(rawProject?.gridVisible !== false, { render: false });
      this.setLoadingPhase("Normalizing project...");
      const normalizeStart = performance.now();
      const normalized = normalizeProductionProject(rawProject, reason);
      const normalizationMs = performance.now() - normalizeStart;
      this.setLoadingPhase("Finalizing interaction state...");
      this.stopWirePlayback("scene refresh", { render: false });
      this.cancelActiveInteraction("scene refresh", { updateHud: false });
      this.deactivateLoomCreation("project-refresh", { render: false });
      this.clearJumpMoveArm("scene refresh", { updateHud: false });
      this.lastDirtyDeviceIds.clear();
      this.lastDirtyWireIds.clear();
      this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
      this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
      this.renderer?.setRenderOptions(this.renderOptions);
      const start = performance.now();
      this.setLoadingPhase("Building scene graph and spatial indexes...");
      // The bridge builds the engine scene from production state at explicit sync
      // points only. Pan, zoom, hover, and drag frames must keep using cached
      // engine buffers/textures and must not re-adapt the whole production app.
      this.scene.setData(normalized);
      for (const loom of rawProject?.looms || []) {
        if (loom.sideA && loom.sideB) continue;
        const plan = this.scene.loomPlans.find(item => item.loomId === loom.id);
        if (!plan?.circuitCount) continue;
        if (!loom.sideA) loom.sideA = { label: "Side A", ...plan.headA };
        if (!loom.sideB) loom.sideB = { label: "Side B", ...plan.headB };
      }
      if (this.scene.looms.some(loom => !loom.sideA || !loom.sideB)) this.scene.rebuildLoomGeometry();
      this.logCanvasObjectDiagnostics("refresh", normalized);
      this.mutations = new ProjectMutationAdapter(normalized, { cloneProjectData: false });
      this.multiCoreConnectivityCache = null;
      const normalizedAttachments = this.mutations.reconcileJumpAttachments(
        this.mutations.root.jumpNodes.map(node => String(node.id))
      );
      normalizedAttachments.forEach(({ id, attachedDeviceId }) => {
        const jump = this.scene.getDevice(id);
        if (jump) jump.attachedDeviceId = attachedDeviceId;
      });
      this.synchronizeMonitorNames({ render: false });
      this.deviceCommandJournal = new DeviceCommandJournal({limit:MAX_HISTORY_ENTRIES});
      this.deviceProtocolPending = null;
      this.deviceProtocolError = null;
      this.topologyCommandJournal = new TopologyCommandJournal({limit:MAX_HISTORY_ENTRIES});
      this.topologyProtocolPending = null;
      this.commandHistory = [];
      this.commandIndex = 0;
      this.lastMutationType = "-";
      this.productionDirty = false;
      const sceneBuildMs = performance.now() - start;
      this.setLoadingPhase("Preparing WebGL buffers...");
      const staticStats = this.renderer.setStaticScene(this.scene);
      this.lastProjectLoadMetrics = { normalizationMs, sceneBuildMs, bufferPreparationMs: performance.now() - start - sceneBuildMs };
      if (preserveViewport && beforeCamera) this.camera = beforeCamera;
      else this.fitView();
      this.notifyViewportChange(preserveViewport ? "scene-refresh-preserved" : "scene-refresh-fit");
      this.setLoadingPhase("Preparing wire paths and labels...");
      this.updateHud({
        sceneBuildMs,
        staticStats,
        mode: `scene refresh: ${reason}`
      });
      this.updateStatusPanel(reason);
      this.updateRackBuilderDebugHud(reason);
      this.updateMatrixDebugHud(reason);
      this.notifyHistoryChange(reason);
      this.renderEngineInspector();
      this.showError("");
      const multiCoreErrors = (normalized.meta.multiCoreDiagnostics || []).filter(d => d.severity === "error");
      const breakoutWarnings = hasQsfpBreakoutData(this.mutations.root)
        ? qsfpBreakoutWarningMessages(this.qsfpBreakoutValidation()) : [];
      const loadWarnings = [...breakoutWarnings.slice(0, 3), ...(multiCoreErrors.length
        ? [`Multi-Core data retained with diagnostics: ${multiCoreErrors.slice(0, 3).map(d => d.message).join(" ")}`] : [])];
      if (loadWarnings.length) this.showError(loadWarnings.join(" "));
      this.hud.setMetric("load build", `${(performance.now() - loadStart).toFixed(1)} ms`);
      this.setLoadingPhase("Rendering first engine frame...");
      this.finishLoadingAfterOptionalDelay(loadStart);
    } catch (error) {
      this.showLoadingFailure(error);
      this.showError(error?.stack || error?.message || String(error));
      throw error;
    }
  }

  refreshForCollaboration() {
    const sets=['selectedIds','selectedRackIds','selectedWireIds','selectedConnectorKeys','selectedRoutePointKeys','expandedLoomIds'];
    const strings=['selectedLoomId','selectedLoomPortalKey','primarySelectedJumpId','selectedJumpLinkId'];
    const selected=Object.fromEntries([...sets.map(k=>[k,new Set(this.scene[k])]),...strings.map(k=>[k,this.scene[k]])]);
    this.refreshFromProduction('accepted collaboration operations',{preserveViewport:true});
    for(const k of sets)this.scene[k]=selected[k];
    for(const k of strings)this.scene[k]=selected[k];
    this.scene.selectedIds=new Set([...this.scene.selectedIds].filter(id=>this.scene.getDevice(id)));
    this.scene.selectedWireIds=new Set([...this.scene.selectedWireIds].filter(id=>this.scene.getWire(id)));
    this.updateSelectionHud();this.renderEngineInspector();this.scheduleRender();
  }

  updateRackBuilderDebugHud(reason = "rack debug") {
    if (!this.debugRackBuilder) return;
    const racks = this.scene.racks || [];
    const rackIds = racks.map(rack => rack.id);
    this.hud?.setMetric("rack debug", reason);
    this.hud?.setMetric("placed racks", rackIds.length);
    this.hud?.setMetric("rack child devices", this.scene.rackIdByDeviceId?.size || 0);
    this.hud?.setMetric("selected rack", this.selectedRackIds().join(", ") || "-");
    const selectedRackDiagnostics = this.selectedRackIds()
      .map(rackId => this.scene.rackConnectorDiagnostics?.(rackId))
      .filter(Boolean);
    const firstRackDiagnostic = selectedRackDiagnostics[0] || (racks[0] ? this.scene.rackConnectorDiagnostics?.(racks[0].id) : null);
    if (firstRackDiagnostic) {
      this.hud?.setMetric("rack exposed", `${firstRackDiagnostic.resolvedExposedConnectors}/${firstRackDiagnostic.totalChildConnectors}`);
      this.hud?.setMetric("rack hit targets", firstRackDiagnostic.connectorHitTargets);
      this.hud?.setMetric("rack hidden ext wires", firstRackDiagnostic.hiddenExternalWires);
      this.hud?.setMetric("rack internal bezier", firstRackDiagnostic.bezierInternalWires);
    }
    console.info("[engine-rack-builder]", {
      reason,
      placedRacks: rackIds.length,
      rackChildDevices: this.scene.rackIdByDeviceId?.size || 0,
      selectedRackIds: this.selectedRackIds(),
      selectedRackDiagnostics,
      rackDiagnostics: racks.slice(0, 10).map(rack => rack.diagnostics || {
        id: rack.id,
        childCount: rack.childDeviceIds?.length || 0,
        bounds: rack.bounds,
        connectors: this.scene.rackConnectorDiagnostics?.(rack.id)
      }),
      counts: this.sceneCounts()
    });
  }

  updateMatrixDebugHud(reason = "matrix debug") {
    if (!this.debugMatrix) return;
    const selectedMatrix = [...(this.scene.selectedIds || [])]
      .map(id => this.scene.getDevice(id))
      .find(device => device?.visual?.isMatrixRouter);
    const device = selectedMatrix || this.scene.devices.find(item => item.visual?.isMatrixRouter);
    this.hud?.setMetric("matrix debug", reason);
    if (!device) {
      this.hud?.setMetric("matrix device", "-");
      this.hud?.setMetric("matrix ports", "0 x 0");
      this.hud?.setMetric("matrix routes", "0");
      return;
    }
    const diagnostics = matrixRouteDiagnosticsForDevice(device);
    this.hud?.setMetric("matrix device", String(device.sourceId || device.id));
    this.hud?.setMetric("matrix name", device.name || device.visual?.name || "-");
    this.hud?.setMetric("matrix source", "template.isMatrixRouter");
    this.hud?.setMetric("matrix ports", `${diagnostics.outputs} outputs x ${diagnostics.inputs} inputs`);
    this.hud?.setMetric("matrix cells", diagnostics.crosspoints);
    this.hud?.setMetric("matrix routes", `${diagnostics.assignedRoutes} active`);
    this.hud?.setMetric("matrix invalid", diagnostics.invalidRoutes);
    this.hud?.setMetric("matrix duplicate keys", 0);
    this.hud?.setMetric("matrix modal renders", this.matrixModalRenderCount);
    this.hud?.setMetric("matrix full rebuilds", 0);
    const last = this.lastMatrixCommand;
    this.hud?.setMetric("matrix last command", last
      ? `${last.outputId || "-"} <- ${last.inputId || "Unassigned"}`
      : "-");
    this.hud?.setMetric("matrix conflict", last?.conflictInputId || "-");
  }

  recordMatrixModalRender(details = {}) {
    this.matrixModalRenderCount += 1;
    if (!this.debugMatrix) return;
    this.hud?.setMetric("matrix modal renders", this.matrixModalRenderCount);
    this.hud?.setMetric("matrix modal cells", Number(details.inputCount || 0) * Number(details.outputCount || 0));
    this.updateMatrixDebugHud(`modal ${details.deviceId || ""}`.trim());
  }

  recordRackCanvasDiagnostic(step, details = {}) {
    if (!this.debugRackBuilder) return;
    const rackId = String(details.rackId || "");
    const rack = rackId ? this.scene.getRack(rackId) : null;
    const payload = {
      step,
      ...details,
      rackResolved: Boolean(rack),
      rackBounds: rack?.bounds || null,
      rackConnectorDiagnostics: rack ? this.scene.rackConnectorDiagnostics?.(rack.id) : null,
      rackChildIds: rack ? this.scene.rackChildIds(rack.id) : [],
      counts: this.sceneCounts()
    };
    console.info(`[engine-rack-canvas] ${step}`, payload);
    this.hud?.setMetric("rack canvas", step);
  }

  beginProjectLoad(message = "Loading project file...") {
    this.clearLoadingReadyTimer();
    this.cancelActiveInteraction("project loading", { updateHud: false });
    this.setLoading(true, message);
    this.setLoadingPhase(message);
  }

  abortProjectLoad(message = "Project loading was cancelled.") {
    this.clearLoadingReadyTimer();
    this.showError(message);
    this.setLoading(false);
  }

  mountUi() {
    this.container.classList.add("engine-bridge-active");
    this.engineRoot = document.createElement("div");
    this.engineRoot.className = "engine-bridge-root";
    this.engineRoot.innerHTML = `
      <canvas class="engine-bridge-canvas" aria-label="WireNexus canvas"></canvas>
      <canvas class="engine-bridge-label-canvas" aria-hidden="true"></canvas>
      <div class="engine-bridge-editor-overlay" aria-hidden="true"></div>
      <div class="engine-bridge-marquee hidden" aria-hidden="true"></div>
      <div class="engine-bridge-route-status hidden" role="status" aria-live="polite"></div>
      <div class="engine-bridge-error hidden"></div>
      <div class="engine-bridge-loading" role="status" aria-live="polite">
        <div class="engine-bridge-loading-card">
          <strong class="engine-bridge-loading-title">Loading Engine Editor...</strong>
          <span class="engine-bridge-loading-status">Preparing project data...</span>
          <div class="engine-bridge-loading-bar" aria-hidden="true"><span></span></div>
          <p class="engine-bridge-loading-note">Interaction is locked until scene data, WebGL buffers, labels, and hit testing are ready.</p>
          <pre class="engine-bridge-loading-error hidden"></pre>
          <button type="button" class="engine-bridge-loading-fallback hidden" data-engine-action="loading-retry">Retry Engine</button>
        </div>
      </div>
    `;
    this.container.appendChild(this.engineRoot);
    this.canvas = this.engineRoot.querySelector(".engine-bridge-canvas");
    this.labelCanvas = this.engineRoot.querySelector(".engine-bridge-label-canvas");
    this.marqueeElement = this.engineRoot.querySelector(".engine-bridge-marquee");
    this.routeStatus = this.engineRoot.querySelector(".engine-bridge-route-status");
    this.debugPanel = this.engineRoot.querySelector(".engine-bridge-debug");
    this.statusPanel = this.engineRoot.querySelector(".engine-bridge-status");
    this.inspectorPanel = this.engineRoot.querySelector(".engine-bridge-inspector");
    this.validationPanel = this.engineRoot.querySelector(".engine-bridge-validation");
    this.errorPanel = this.engineRoot.querySelector(".engine-bridge-error");
    this.loadingPanel = this.engineRoot.querySelector(".engine-bridge-loading");
    this.layerDebugPanel = this.engineRoot.querySelector(".engine-bridge-layer-debug");
    this.boundInspectorActionClick = event => this.handleInspectorActionClick(event);
    this.inspectorPanel?.addEventListener("click", this.boundInspectorActionClick);
    this.engineRoot.querySelector("[data-engine-action='refresh']")?.addEventListener("click", () => this.refreshFromProduction("manual button"));
    this.engineRoot.querySelector("[data-engine-action='loading-retry']")?.addEventListener("click", () => {
      try { this.refreshFromProduction("retry project load"); }
      catch (error) { this.showLoadingFailure(error); }
    });
    this.engineRoot.querySelector("[data-engine-action='toggle-hud']")?.addEventListener("click", () => {
      this.debugPanel?.classList.toggle("hidden");
    });
    this.engineRoot.querySelector("[data-engine-action='undo']")?.addEventListener("click", () => this.undoEngineCommand());
    this.engineRoot.querySelector("[data-engine-action='redo']")?.addEventListener("click", () => this.redoEngineCommand());
    this.engineRoot.querySelector("[data-engine-action='delete-wire']")?.addEventListener("click", () => this.deleteSelectedWires());
    this.engineRoot.querySelector("[data-engine-action='validate']")?.addEventListener("click", () => this.runSceneValidation());
    this.engineRoot.querySelector("[data-engine-action='snap-test-scene']")?.addEventListener("click", () => this.createSnapDebugScene());
    this.engineRoot.querySelector("[data-engine-action='select-orthogonal']")?.addEventListener("click", () => this.selectFirstOrthogonalWire());
    this.engineRoot.querySelector("[data-engine-action='copy-routing']")?.addEventListener("click", () => this.copyRoutingDiagnostics());
    this.bindLayerDebugControls();
  }

  bindLayerDebugControls() {
    if (!this.debugLayerMode || !this.layerDebugPanel) return;
    this.layerDebugPanel.querySelectorAll("[data-layer-option]").forEach(input => {
      input.addEventListener("change", () => {
        const key = input.getAttribute("data-layer-option");
        this.renderOptions[key] = input.checked;
        this.renderer?.setRenderOptions(this.renderOptions);
        this.scheduleRender();
      });
    });
  }

  handleInspectorActionClick(event) {
    const target = event?.target;
    const closest = typeof target?.closest === "function"
      ? selector => target.closest(selector)
      : () => null;
    const removePortalButton = closest("[data-loom-portal-remove]");
    if (removePortalButton && this.inspectorPanel?.contains(removePortalButton)) {
      event.preventDefault();
      event.stopPropagation();
      this.deleteSelectedLoomPortal();
      return;
    }
    const jumpPairButton = closest("[data-jump-to-pair]");
    if (jumpPairButton && this.inspectorPanel?.contains(jumpPairButton)) {
      event.preventDefault();
      event.stopPropagation();
      const jumpId = jumpPairButton.getAttribute("data-jump-id") || this.scene.primarySelectedJumpId || "";
      this.triggerJumpToPairAction(jumpId, { actionSource: "engine-inspector-button" });
      return;
    }
    const playWireButton = closest("[data-play-wire]");
    if (playWireButton && this.inspectorPanel?.contains(playWireButton)) {
      event.preventDefault();
      event.stopPropagation();
      const jumpLinkId = playWireButton.getAttribute("data-jump-link-id") || "";
      if (playWireButton.hasAttribute("data-jump-link-play-cable") && jumpLinkId) {
        this.triggerJumpLinkPlayCableAction(jumpLinkId, { actionSource: "engine-inspector-jump-link-button" });
        return;
      }
      const jumpId = playWireButton.getAttribute("data-jump-id") || "";
      if (playWireButton.hasAttribute("data-jump-node-play-wire") && jumpId) {
        this.triggerJumpNodePlayWireAction(jumpId, { actionSource: "engine-inspector-jump-button" });
        return;
      }
      const wireId = playWireButton.getAttribute("data-wire-id") || [...this.scene.selectedWireIds][0] || "";
      this.triggerPlayWireAction(wireId, { actionSource: "engine-inspector-button" });
    }
  }

  triggerJumpToPairAction(jumpId = "", options = {}) {
    this.jumpActionDiagnostics.jumpToPairButtonClickCount += 1;
    const sourceId = String(jumpId || this.scene.primarySelectedJumpId || "");
    this.jumpActionDiagnostics.jumpToPairFrom = sourceId;
    return this.jumpToPair(sourceId, { actionSource: options.actionSource || "button" });
  }

  triggerPlayWireAction(wireId = "", options = {}) {
    this.jumpActionDiagnostics.playWireButtonClickCount += 1;
    const sourceWireId = String(wireId || [...this.scene.selectedWireIds][0] || "");
    this.jumpActionDiagnostics.playWireStartingWire = sourceWireId;
    return this.playWireTrace(sourceWireId, { actionSource: options.actionSource || "button" });
  }

  triggerJumpNodePlayWireAction(jumpId = "", options = {}) {
    this.jumpActionDiagnostics.playWireButtonClickCount += 1;
    const sourceJumpId = String(jumpId || this.scene.primarySelectedJumpId || "");
    this.jumpActionDiagnostics.playWireStartingWire = sourceJumpId ? `jump:${sourceJumpId}` : "";
    return this.playJumpNodeInternalWireTrace(sourceJumpId, { actionSource: options.actionSource || "button" });
  }

  triggerJumpLinkPlayCableAction(linkId = "", options = {}) {
    this.jumpActionDiagnostics.playWireButtonClickCount += 1;
    const sourceLinkId = String(linkId || this.scene.selectedJumpLinkId || "");
    this.jumpActionDiagnostics.playWireStartingWire = sourceLinkId ? `jump-link:${sourceLinkId}` : "";
    return this.playJumpLinkInternalWireTrace(sourceLinkId, { actionSource: options.actionSource || "button" });
  }

  bindEvents() {
    this.canvas.addEventListener("contextmenu", event => this.handleContextMenu(event));
    this.canvas.addEventListener("auxclick", event => {
      if (event.button === 1) event.preventDefault();
    });
    this.canvas.addEventListener("wheel", event => this.handleWheel(event), { passive: false });
    this.canvas.addEventListener("pointerdown", event => this.handlePointerDown(event));
    this.canvas.addEventListener("pointermove", event => this.handlePointerMove(event));
    this.canvas.addEventListener("pointerup", event => this.handlePointerUp(event));
    this.canvas.addEventListener("pointercancel", event => this.handlePointerCancel(event));
    this.canvas.addEventListener("pointerleave", event => this.handlePointerLeave(event));
    this.canvas.addEventListener("lostpointercapture", event => this.handleLostPointerCapture(event));
    this.boundCanvasWrapDoubleClick = event => this.handleCanvasWrapDoubleClick(event);
    this.container?.addEventListener("dblclick", this.boundCanvasWrapDoubleClick, true);
    this.boundKeyDown = event => this.handleKeyDown(event);
    this.boundResize = () => this.scheduleRender();
    // Engine mode must intercept undo/redo before the production document
    // listener. Letting both handlers see Cmd/Ctrl-Z restores a full
    // production snapshot, which is slow and also resets the engine camera.
    window.addEventListener("keydown", this.boundKeyDown, true);
    window.addEventListener("resize", this.boundResize);
    this.boundJumpBlur = () => {
      if (!this.pendingJumpPress && !this.jumpLinkCreate && !this.panState
        && !this.pendingWireRewire && this.wireCreate?.rewire?.pointerId == null) return;
      this.cancelActiveInteraction("window-blur");
      this.scheduleRender();
    };
    window.addEventListener("blur", this.boundJumpBlur);
  }

  handleWheel(event) {
    if (!this.ready) {
      this.blockInteraction(event, "wheel while loading");
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    const point = this.eventPoint(event);
    this.cancelMarquee("wheel", { updateCursor: false, render: false });
    if (engineWheelZoomModifierActive(event)) {
      const factor = Math.exp(-event.deltaY * 0.0015);
      this.zoomAtCanvasPoint(this.camera.zoom * factor, point, "wheel-zoom");
      return;
    }
    const zoom = Math.max(this.camera.zoom, ENGINE_MIN_ZOOM);
    this.camera.x += event.deltaX / zoom;
    this.camera.y += event.deltaY / zoom;
    this.clearHoverState("wheel-pan", { render: false });
    this.notifyViewportChange("wheel-pan");
    this.scheduleRender();
  }

  zoomAtCanvasPoint(nextZoom, point, reason = "zoom") {
    if (!this.canvas || !point) return false;
    const before = screenToWorld(this.camera, point);
    this.camera.zoom = clamp(nextZoom, ENGINE_MIN_ZOOM, ENGINE_MAX_ZOOM);
    this.camera.x = before.x - point.x / this.camera.zoom;
    this.camera.y = before.y - point.y / this.camera.zoom;
    this.clearHoverState(reason, { render: false });
    this.notifyViewportChange(reason);
    this.scheduleRender();
    return true;
  }

  zoomBy(factor) {
    if (!this.ready || !this.canvas) return false;
    const rect = this.canvas.getBoundingClientRect();
    this.cancelMarquee("toolbar zoom", { updateCursor: false, render: false });
    return this.zoomAtCanvasPoint(this.camera.zoom * (Number(factor) || 1), {
      x: rect.width / 2,
      y: rect.height / 2
    }, "toolbar-zoom");
  }

  activeCanvasTool() {
    try {
      return String(this.api.getActiveCanvasTool?.() || "");
    } catch (error) {
      this.hud?.setMetric("layout tool", "active lookup failed");
      return "";
    }
  }

  dispatchCanvasToolPointerEvent(phase, event, point = null, world = null) {
    const activeTool = this.activeCanvasTool();
    if (!activeTool && !this.canvasToolPointerActive) return false;
    if (phase === "pointerdown" && event.button !== 0) return false;
    const screenPoint = point || this.eventPoint(event);
    const worldPoint = world || screenToWorld(this.camera, screenPoint);
    if (activeTool === "jump-node" || (this.canvasToolPointerActive && this.jumpPlacement)) {
      const handled = this.handleJumpPlacementPointerEvent(phase, event, screenPoint, worldPoint);
      if (!handled) return false;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      this.lastCanvasToolDispatch = {
        activeTool: "jump-node",
        phase,
        screenPoint: { ...screenPoint },
        worldPoint: { ...worldPoint },
        overlay: "engine-jump-node-placement"
      };
      this.hud?.setMetric("layout tool", `jump-node ${phase}`);
      if (phase === "pointerdown") this.clearJumpMoveArm("jump-placement-tool", { updateHud: false });
      this.updateJumpNodeDebugSnapshot(`layout-tool-${phase}`);
      this.scheduleRender();
      return true;
    }
    const payload = {
      phase,
      event,
      activeTool,
      screenPoint: { ...screenPoint },
      worldPoint: { ...worldPoint },
      camera: cloneCamera(this.camera),
      counts: this.sceneCounts()
    };
    let result = null;
    try {
      result = this.api.onEngineCanvasToolPointerEvent?.(payload);
    } catch (error) {
      console.error("[engine-bridge] layout tool pointer dispatch failed.", error);
      this.showError(`Canvas tool failed: ${error.message || error}`);
      return false;
    }
    const handled = result === true || result?.handled === true;
    if (!handled) return false;
    if (phase === "pointerdown") this.clearJumpMoveArm("canvas-tool-pointerdown", { updateHud: false });
    this.canvasToolPointerActive = Object.prototype.hasOwnProperty.call(result || {}, "keepActive")
      ? Boolean(result.keepActive)
      : Boolean(activeTool && phase !== "pointerup" && phase !== "pointercancel");
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    this.lastCanvasToolDispatch = {
      activeTool,
      phase,
      screenPoint: { ...screenPoint },
      worldPoint: { ...worldPoint },
      overlay: result?.overlay || "shell"
    };
    this.hud?.setMetric("layout tool", `${activeTool || "none"} ${phase}`);
    this.updateCanvasObjectDebugHud("layout-tool");
    this.updateInteractionHud(`layout-tool-${activeTool || "none"}`);
    this.scheduleRender();
    return true;
  }

  dispatchCanvasToolKeyEvent(key, event) {
    const activeTool = this.activeCanvasTool();
    if (!activeTool) return false;
    if (activeTool === "jump-node") {
      if (key !== "Escape") return false;
      this.cancelJumpPlacement("escape");
    }
    let result = null;
    try {
      result = this.api.onEngineCanvasToolKeyEvent?.({
        key,
        event,
        activeTool,
        camera: cloneCamera(this.camera),
        counts: this.sceneCounts()
      });
    } catch (error) {
      console.error("[engine-bridge] layout tool key dispatch failed.", error);
      this.showError(`Canvas tool failed: ${error.message || error}`);
      return false;
    }
    const handled = result === true || result?.handled === true;
    if (!handled) return false;
    consumeEngineShortcut(event);
    this.canvasToolPointerActive = false;
    this.lastCanvasToolDispatch = {
      activeTool,
      phase: `key:${key}`,
      screenPoint: null,
      worldPoint: null,
      overlay: result?.overlay || "shell"
    };
    this.hud?.setMetric("layout tool", `${activeTool} key ${key}`);
    this.updateCanvasObjectDebugHud("layout-tool-key");
    this.scheduleRender();
    return true;
  }

  handleJumpPlacementPointerEvent(phase, event, screenPoint, worldPoint) {
    if (phase === "pointercancel") {
      this.cancelJumpPlacement("pointer-cancel");
      this.canvasToolPointerActive = false;
      return true;
    }
    if (phase === "pointerup") {
      this.canvasToolPointerActive = Boolean(this.activeCanvasTool());
      return true;
    }
    this.updateJumpPlacementPreview(worldPoint, {
      axisLockRequested: Boolean(event?.shiftKey)
    });
    this.canvasToolPointerActive = true;
    if (phase === "pointermove") {
      this.updateCanvasCursor();
      return true;
    }
    if (phase === "pointerdown") {
      this.commitJumpNodePlacement();
      this.jumpPlacement = null;
      this.canvasToolPointerActive = Boolean(this.activeCanvasTool());
      this.updateCanvasCursor();
      return true;
    }
    return true;
  }

  updateJumpPlacementPreview(worldPoint, { axisLockRequested = false } = {}) {
    const center = {
      x: Number(worldPoint?.x) || 0,
      y: Number(worldPoint?.y) || 0
    };
    if (!this.jumpPlacement?.snapSession) {
      const startRect = {
        x: center.x - JUMP_NODE_SIZE / 2,
        y: center.y - JUMP_NODE_SIZE / 2,
        width: JUMP_NODE_SIZE,
        height: JUMP_NODE_SIZE
      };
      this.jumpPlacement = {
        startCenter: { ...center },
        snapSession: new ObjectSnapSession({ scene: this.scene, selectedIds: [], startRect, alignJumpToConnectors: true }),
        center: { ...center },
        guides: null,
        snapDebug: null,
        snapMs: 0,
        candidateCount: 0
      };
    }
    const start = performance.now();
    const startCenter = this.jumpPlacement.startCenter;
    const snap = this.jumpPlacement.snapSession.snap({
      dx: center.x - startCenter.x,
      dy: center.y - startCenter.y,
      zoom: this.camera.zoom,
      axisLock: axisLockRequested ? dominantAxis(center.x - startCenter.x, center.y - startCenter.y) : null,
      enabled: this.objectSnappingEnabled(),
      mode: this.debugSnapMode
    });
    this.jumpPlacement.center = {
      x: startCenter.x + snap.dx,
      y: startCenter.y + snap.dy
    };
    this.jumpPlacement.guides = snap.guides || null;
    this.jumpPlacement.snapDebug = snap.debug || null;
    this.jumpPlacement.snapMs = performance.now() - start;
    this.jumpPlacement.candidateCount = snap.candidateCount || 0;
    this.hud?.setMetric("jump placement", `${roundForUi(this.jumpPlacement.center.x)}, ${roundForUi(this.jumpPlacement.center.y)}`);
    this.hud?.setMetric("jump snap", `${this.jumpPlacement.candidateCount} candidates / ${this.jumpPlacement.snapMs.toFixed(3)} ms`);
  }

  commitJumpNodePlacement() {
    const center = this.jumpPlacement?.center;
    if (!center) return false;
    const nodeData = {
      id: this.uniqueJumpNodeId(),
      x: Math.round(center.x),
      y: Math.round(center.y),
      label: "Jump"
    };
    this.beginProductionCommit("create jump node");
    const mutationResult = this.mutations?.insertJumpNode(nodeData, { type: "create jump node" }) || { mutationMs: 0, index: -1 };
    const device = normalizeEngineJumpNode(nodeData, mutationResult.index ?? 0);
    const inserted = this.scene.insertDevice(device);
    if (!inserted) return false;
    const dirtyStats = this.renderer.appendDevice(this.scene, inserted.id);
    this.lastDirtyDeviceIds = new Set([inserted.id]);
    this.lastDirtyWireIds = new Set();
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.scene.selectJumpPairPrimary(inserted.id);
    this.clearJumpMoveArm("jump-node-created", { updateHud: false });
    this.recordCommand(createJumpNodeCommand(nodeData, mutationResult.index));
    this.markCommitted("create jump node", mutationResult.mutationMs || 0, {
      jumpNodeCreate: true,
      jumpNodeId: nodeData.id
    });
    this.lastPortalCommand = { type: "create jump node", jumpNodeId: nodeData.id };
    this.updateSelectionHud();
    this.updateInteractionHud("jump-node-created");
    return true;
  }

  cancelJumpPlacement(reason = "cancelled") {
    this.jumpPlacement = null;
    this.canvasToolPointerActive = false;
    this.clearJumpMoveArm(`jump-placement-${reason}`, { updateHud: false });
    this.hud?.setMetric("jump placement", `cancelled: ${reason}`);
    this.updateJumpNodeDebugSnapshot(`cancel-${reason}`);
  }

  uniqueJumpNodeId() {
    const fromShell = this.api.nextId?.("jump");
    if (fromShell && !this.scene.getDevice(fromShell) && !this.mutations?.jumpNodeById?.has(String(fromShell))) return String(fromShell);
    let index = this.scene.devices.filter(device => isJumpNodeDevice(device)).length + 1;
    let id = `jump-${index}`;
    while (this.scene.getDevice(id) || this.mutations?.jumpNodeById?.has(id)) {
      index += 1;
      id = `jump-${index}`;
    }
    return id;
  }

  uniqueJumpLinkId() {
    const fromShell = this.api.nextId?.("jump-link");
    if (fromShell && !this.scene.getJumpLink?.(fromShell) && !this.mutations?.jumpLinkById?.has(String(fromShell))) return String(fromShell);
    let index = this.scene.jumpLinks.length + 1;
    let id = `jump-link-${index}`;
    while (this.scene.getJumpLink?.(id) || this.mutations?.jumpLinkById?.has(id)) {
      index += 1;
      id = `jump-link-${index}`;
    }
    return id;
  }

  isJumpPortalHotspot(hit, worldPoint) {
    const point = hit?.point;
    if (!point) return false;
    const dx = Number(worldPoint?.x) - point.x;
    const dy = Number(worldPoint?.y) - point.y;
    const radius = Math.min(JUMP_NODE_SIZE * 0.36, Math.max(7, 10 / Math.max(this.camera.zoom, 0.05)));
    return dx * dx + dy * dy <= radius * radius;
  }

  jumpPressMoveThresholdPx() {
    return JUMP_PRESS_MOVE_THRESHOLD_PX;
  }

  jumpNodeCenter(device) {
    return jumpNodeCenter(device);
  }

  pairedJumpHighlightIds(primaryJumpId = "") {
    const ids = new Set();
    const hoveredDevice = this.hoverState?.device?.device || this.hoverState?.device || null;
    const baseIds = uniqueItems([
      primaryJumpId,
      this.scene.primarySelectedJumpId,
      isJumpNodeDevice(hoveredDevice) ? hoveredDevice.id : ""
    ].map(id => String(id || "")).filter(Boolean));
    baseIds.forEach(id => {
      if (!isJumpNodeDevice(this.scene.getDevice(id))) return;
      const pairedId = this.scene.pairedJumpId(id);
      if (pairedId && isJumpNodeDevice(this.scene.getDevice(pairedId))) ids.add(pairedId);
    });
    return ids;
  }

  jumpNodeGeometrySnapshot(jumpId = "") {
    const id = String(jumpId || "");
    const device = id ? this.scene.getDevice(id) : null;
    if (!isJumpNodeDevice(device)) return null;
    const center = this.jumpNodeCenter(device);
    const connector = this.scene.getConnector(id, JUMP_NODE_CONNECTOR_ID);
    const connectorPoint = connector ? this.scene.connectorWorldPoint(device, connector) : null;
    const roleInfo = this.scene.jumpNodeRole(id);
    const wire = roleInfo?.localWire || null;
    const wireSide = wire && this.scene.wireEndpointObjectId(wire, "from") === id
      ? "from"
      : wire && this.scene.wireEndpointObjectId(wire, "to") === id
        ? "to"
        : "";
    const wireEndpoint = wireSide ? this.scene.endpointForWire(wire, wireSide) : null;
    const connectorDelta = center && connectorPoint ? pointDistance(center, connectorPoint) : null;
    const wireDelta = center && wireEndpoint ? pointDistance(center, wireEndpoint) : null;
    return {
      id,
      rawCenter: {
        x: Number(device.x || 0) + JUMP_NODE_SIZE / 2,
        y: Number(device.y || 0) + JUMP_NODE_SIZE / 2
      },
      normalizedBounds: {
        x: Number(device.x || 0),
        y: Number(device.y || 0),
        width: Number(device.width || 0),
        height: Number(device.height || 0)
      },
      center,
      connectorPoint,
      wireId: wire?.id || "",
      wireSide,
      wireEndpoint,
      centerDelta: {
        connector: connectorDelta,
        wire: wireDelta
      }
    };
  }

  jumpConnectorHitForDevice(device, { distance = 0, candidates = 0, ms = 0 } = {}) {
    if (!device || !isJumpNodeDevice(device)) return null;
    const connector = (device.connectors || []).find(item => item.id === JUMP_NODE_CONNECTOR_ID)
      || this.scene.getConnector?.(device.id, JUMP_NODE_CONNECTOR_ID)
      || {
        id: JUMP_NODE_CONNECTOR_ID,
        type: "jump",
        label: device.label || "Jump",
        direction: "io",
        side: "center",
        x: Number(device.width || JUMP_NODE_SIZE) / 2,
        y: Number(device.height || JUMP_NODE_SIZE) / 2
      };
    const point = this.jumpNodeCenter(device);
    if (!point) return null;
    return {
      device,
      connector,
      point,
      distance,
      candidates,
      ms,
      key: `${device.id}:${connector.id}`,
      logicalKey: `${device.id}:${connector.id}`
    };
  }

  hitTestJumpPressTarget(worldPoint) {
    const start = performance.now();
    const zoom = Math.max(this.camera.zoom || 1, 0.0001);
    const toleranceWorld = JUMP_PRESS_HIT_TOLERANCE_PX / zoom;
    const queryRadius = toleranceWorld + jumpNodeRenderRadius({ width: JUMP_NODE_SIZE, height: JUMP_NODE_SIZE,
      visual: { jumpLoomId: true } });
    const candidates = this.scene.spatialIndex.queryRect({
      x: Number(worldPoint?.x || 0) - queryRadius,
      y: Number(worldPoint?.y || 0) - queryRadius,
      width: queryRadius * 2,
      height: queryRadius * 2
    });
    let best = null;
    let bestDistancePx = Infinity;
    for (let index = candidates.length - 1; index >= 0; index -= 1) {
      const device = candidates[index]?.payload?.device;
      if (!layerEditable(device) || !isJumpNodeDevice(device)) continue;
      const center = this.jumpNodeCenter(device);
      if (!center) continue;
      const dxPx = (Number(worldPoint?.x) - center.x) * zoom;
      const dyPx = (Number(worldPoint?.y) - center.y) * zoom;
      const distancePx = Math.hypot(dxPx, dyPx);
      const radiusPx = jumpNodeRenderRadius(device) * zoom;
      if (distancePx <= radiusPx + JUMP_PRESS_HIT_TOLERANCE_PX && distancePx < bestDistancePx) {
        best = device;
        bestDistancePx = distancePx;
      }
    }
    if (!best) {
      return {
        connector: null,
        device: null,
        candidates: candidates.length,
        ms: performance.now() - start,
        distancePx: bestDistancePx
      };
    }
    const connector = this.jumpConnectorHitForDevice(best, {
      distance: bestDistancePx / zoom,
      candidates: candidates.length,
      ms: performance.now() - start
    });
    return { connector, device: best, candidates: candidates.length, ms: performance.now() - start, distancePx: bestDistancePx };
  }

  jumpPressDistancePx(point = null) {
    const pending = this.pendingJumpPress;
    if (!pending) return 0;
    const current = point || pending.lastScreen || pending.startScreen;
    const dx = Number(current?.x || 0) - Number(pending.startScreen?.x || 0);
    const dy = Number(current?.y || 0) - Number(pending.startScreen?.y || 0);
    return Math.hypot(dx, dy);
  }

  beginPendingJumpPress(hit, point, worldPoint, event, additiveSelection = false, options = {}) {
    const connectorHit = hit?.connector || hit;
    const jumpDevice = connectorHit?.device || hit?.device || null;
    if (!jumpDevice || !isJumpNodeDevice(jumpDevice)) return false;
    if (!this.activeCanvasTool()) this.canvasToolPointerActive = false;
    this.cancelPendingJumpPress("replace", { updateHud: false });
    const roleInfo = this.scene.jumpNodeRole(jumpDevice.id);
    const startStatus = this.jumpLinkStartStatus(jumpDevice.id);
    const pointerId = event?.pointerId ?? null;
    const selectedCount = this.scene.selectedIds.size;
    const pressedJumpSelected = this.scene.selectedIds.has(jumpDevice.id);
    const multiSelectionMove = pressedJumpSelected && selectedCount > 1;
    const pending = {
      pointerId,
      startedAt: performance.now(),
      holdTimer: null,
      jumpId: String(jumpDevice.id),
      startScreen: { ...point },
      lastScreen: { ...point },
      startWorld: { ...worldPoint },
      lastWorld: { ...worldPoint },
      moved: false,
      role: startStatus.role || roleInfo?.role || JUMP_NODE_ROLE.neutral,
      canStartLink: Boolean(startStatus.valid),
      explicitlyMoveArmed: this.isJumpMoveArmed(jumpDevice.id),
      rejectionReason: startStatus.reason || "",
      additiveSelection: Boolean(additiveSelection),
      shiftRewireCandidate: Boolean(options.shiftRewireCandidate),
      rewireConnector: options.rewireConnector || null,
      rewireEndpoint: options.rewireEndpoint || null,
      wasSelected: pressedJumpSelected,
      selectedCount,
      pressedJumpSelected,
      multiSelectionMove,
      gestureWinner: "pending"
    };
    this.pendingJumpPress = pending;
    pending.holdTimer = setTimeout(() => {
      if (this.pendingJumpPress !== pending || pending.pointerId !== pointerId || !this.ready) return;
      pending.holdTimer = null;
      this.updatePendingJumpPress(pending.lastScreen, pending.lastWorld, { pointerId });
      this.scheduleRender();
    }, JUMP_LINK_HOLD_MS);
    this.clearHoverState("jump-press-pending", { render: false });
    this.hud?.setMetric("jump press", `${pending.jumpId} pending / ${pending.canStartLink ? "can-link" : "no-link"} / ${pending.explicitlyMoveArmed ? "armed" : "unarmed"} / ${pending.multiSelectionMove ? "group" : "single"}`);
    this.updateJumpNodeDebugSnapshot("jump-press-pending");
    this.updateCanvasCursor();
    this.scheduleRender();
    return true;
  }

  cancelPendingJumpPress(reason = "cancelled", { updateHud = true, winner = "cancelled" } = {}) {
    const pending = this.pendingJumpPress;
    if (!pending) return null;
    clearTimeout(pending.holdTimer);
    pending.holdTimer = null;
    const dx = Number(pending.lastScreen?.x || 0) - Number(pending.startScreen?.x || 0);
    const dy = Number(pending.lastScreen?.y || 0) - Number(pending.startScreen?.y || 0);
    const distancePx = Math.hypot(dx, dy);
    this.pendingJumpPress = null;
    this.lastJumpGesture = {
      winner,
      reason,
      jumpId: pending.jumpId,
      distancePx,
      canStartLink: Boolean(pending.canStartLink),
      explicitlyMoveArmed: Boolean(pending.explicitlyMoveArmed),
      selectedCount: pending.selectedCount || 0,
      pressedJumpSelected: Boolean(pending.pressedJumpSelected),
      multiSelectionMove: Boolean(pending.multiSelectionMove)
    };
    if (updateHud) {
      this.hud?.setMetric("jump press", `${winner}: ${pending.jumpId}`);
      this.updateJumpNodeDebugSnapshot(`jump-press-${reason}`);
      this.updateCanvasCursor();
    }
    return pending;
  }

  updatePendingJumpPress(point, worldPoint, event) {
    const pending = this.pendingJumpPress;
    if (!pending) return "none";
    if (event?.pointerId !== pending.pointerId) return "pending";
    if (pending.holdRejected) return "rejected";
    pending.lastScreen = { ...point };
    pending.lastWorld = { ...worldPoint };
    const distancePx = this.jumpPressDistancePx(point);
    const status = this.jumpLinkStartStatus(pending.jumpId);
    pending.role = status.role || pending.role || JUMP_NODE_ROLE.neutral;
    pending.canStartLink = Boolean(status.valid);
    pending.explicitlyMoveArmed = this.isJumpMoveArmed(pending.jumpId);
    pending.selectedCount = this.scene.selectedIds.size;
    pending.pressedJumpSelected = this.scene.selectedIds.has(pending.jumpId);
    pending.multiSelectionMove = pending.pressedJumpSelected && pending.selectedCount > 1;
    pending.rejectionReason = status.reason || "";
    if (pending.shiftRewireCandidate && event?.shiftKey && distancePx >= this.jumpPressMoveThresholdPx()) {
      pending.gestureWinner = "rewire";
      this.resolvePendingJumpPressAsRewire(event);
      return "rewire";
    }
    const intent = jumpPressIntent({
      elapsedMs: pending.shiftRewireCandidate ? 0 : performance.now() - pending.startedAt,
      distancePx,
      dragThresholdPx: this.jumpPressMoveThresholdPx(),
      canStartLink: pending.canStartLink,
      explicitlyMoveArmed: pending.explicitlyMoveArmed,
      pressedJumpSelected: pending.pressedJumpSelected,
      selectedCount: pending.selectedCount,
      multiSelectionMove: pending.multiSelectionMove
    });
    pending.gestureWinner = intent;
    if (intent === "rejected") {
      clearTimeout(pending.holdTimer);
      pending.holdTimer = null;
      pending.holdRejected = true;
      this.hud?.setMetric("jump press", pending.rejectionReason);
      this.updateInteractionHud("jump-hold-rejected");
      return "rejected";
    }
    if (intent === "link") {
      this.resolvePendingJumpPressAsLink(event);
      return "link";
    }
    if (intent === "move") {
      this.resolvePendingJumpPressAsMove(event);
      return "move";
    }
    this.hud?.setMetric("jump press", `${pending.jumpId} ${distancePx.toFixed(1)} px / pending${pending.multiSelectionMove ? " / group" : ""}`);
    this.updateJumpNodeDebugSnapshot("jump-press-move");
    return "pending";
  }

  resolvePendingJumpPressAsRewire(event) {
    const pending = this.pendingJumpPress;
    if (!pending) return false;
    const connector = pending.rewireConnector;
    const endpoint = pending.rewireEndpoint;
    const world = pending.lastWorld || pending.startWorld;
    this.cancelPendingJumpPress("rewire", { updateHud: false, winner: "rewire" });
    if (!connector || !endpoint) return false;
    this.clearHoverState("wire-rewire-start", { render: false });
    const started = this.beginWireRewire(connector, endpoint, world);
    if (!started) return false;
    this.updateSelectionHud();
    this.updateInteractionHud("wire-rewire", { connector });
    this.scheduleRender();
    return true;
  }

  resolvePendingJumpPressAsLink(event) {
    const pending = this.pendingJumpPress;
    if (!pending) return false;
    const jumpDevice = this.scene.getDevice(pending.jumpId);
    const sourceHit = this.jumpConnectorHitForDevice(jumpDevice);
    const pointerWorld = pending.lastWorld || sourceHit?.point || pending.startWorld;
    const sourceId = pending.jumpId;
    this.cancelPendingJumpPress("link", { updateHud: false, winner: "link" });
    this.clearJumpMoveArm("jump-link-start", { updateHud: false });
    if (!jumpDevice || !sourceHit) return false;
    this.clearHoverState("jump-link-start", { render: false });
    this.beginJumpLinkCreate(sourceHit, pointerWorld);
    this.jumpLinkCreate.pointerId = pending.pointerId;
    this.updateJumpLinkCreate(pointerWorld);
    this.updateSelectionHud();
    this.updateInteractionHud("jump-link-create", { connector: sourceHit, device: jumpDevice });
    this.hud?.setMetric("jump press", `${sourceId} link`);
    this.updateJumpNodeDebugSnapshot("jump-press-link-start");
    this.scheduleRender();
    return true;
  }

  resolvePendingJumpPressAsMove(event) {
    const pending = this.pendingJumpPress;
    if (!pending) return false;
    const jumpDevice = this.scene.getDevice(pending.jumpId);
    const startScreen = pending.startScreen;
    const startWorld = pending.startWorld;
    this.cancelPendingJumpPress("move", { updateHud: false, winner: "move" });
    if (!jumpDevice) return false;
    if (pending.multiSelectionMove) {
      // Preserve explicit multi-selection; the normal DragSession will move it.
    } else if (pending.additiveSelection) {
      if (!this.scene.selectedIds.has(jumpDevice.id)) this.scene.toggleSelection(jumpDevice.id);
    } else if (!this.scene.selectedIds.has(jumpDevice.id) || this.scene.pairedJumpId(jumpDevice.id)) {
      this.scene.selectJumpPairPrimary(jumpDevice.id);
    }
    this.setJumpMoveArm(jumpDevice.id, "jump-move-start", { updateHud: false });
    this.updateSelectionHud();
    this.updateInteractionHud("jump-move");
    this.beginPendingDrag(startScreen, startWorld, event);
    this.hud?.setMetric("jump press", `${pending.jumpId} move`);
    this.updateJumpNodeDebugSnapshot("jump-press-move-start");
    return true;
  }

  completePendingJumpPress(point = null, event = null) {
    const pending = this.pendingJumpPress;
    if (!pending) return false;
    if (event && pending.pointerId !== null && pending.pointerId !== event.pointerId) return false;
    if (point) pending.lastScreen = { ...point };
    const jumpId = pending.jumpId;
    const additiveSelection = pending.additiveSelection;
    const distancePx = this.jumpPressDistancePx(pending.lastScreen);
    const intent = jumpPressIntent({
      released: true,
      distancePx,
      dragThresholdPx: this.jumpPressMoveThresholdPx(),
      canStartLink: pending.canStartLink,
      explicitlyMoveArmed: pending.explicitlyMoveArmed,
      pressedJumpSelected: pending.pressedJumpSelected,
      selectedCount: pending.selectedCount,
      multiSelectionMove: pending.multiSelectionMove
    });
    this.cancelPendingJumpPress("release-select", {
      updateHud: false,
      winner: intent === "select" ? "select" : "move"
    });
    if (pending.multiSelectionMove && !additiveSelection) {
      // Match normal object behavior: a click on an already-selected member
      // should not collapse an explicit multi-selection.
    } else if (additiveSelection) this.scene.toggleSelection(jumpId);
    else this.scene.selectJumpPairPrimary(jumpId);
    if (this.scene.selectedIds.has(jumpId)) this.setJumpMoveArm(jumpId, "jump-click-select", { updateHud: false });
    else this.clearJumpMoveArm("jump-click-deselect", { updateHud: false });
    this.updateSelectionHud();
    this.updateInteractionHud("jump-select");
    this.hud?.setMetric("jump press", `${jumpId} select`);
    this.updateJumpNodeDebugSnapshot("jump-press-release-select");
    this.updateCanvasCursor();
    return true;
  }

  jumpLinkStartStatus(jumpId) {
    if (!isJumpNodeDevice(this.scene.getDevice(jumpId))) return { valid: false, reason: "Jump Node is no longer in the scene." };
    const roleInfo = this.scene.jumpNodeRole(jumpId);
    if (roleInfo?.localWire && roleInfo.baseRole === JUMP_NODE_ROLE.neutral) return { valid: false, reason: "Connect this Jump Node to a device connector with a defined signal direction first." };
    if (this.scene.jumpLinkForNode(jumpId)) return { valid: false, reason: "Jump Node is already paired." };
    return { valid: true, role: roleInfo.role };
  }

  beginJumpLinkCreate(connectorHit, worldPoint) {
    const jumpId = String(connectorHit?.device?.id || "");
    const fromPoint = connectorHit?.point || this.jumpNodeCenter(connectorHit?.device);
    if (!jumpId || !fromPoint) return;
    this.jumpLinkCreate = {
      fromJumpId: jumpId,
      fromPoint: { ...fromPoint },
      pointerWorld: { ...worldPoint },
      target: null,
      compatibility: null
    };
    this.canvas.classList.add("dragging", "wire-creating");
    this.updateCanvasCursor();
  }

  updateJumpLinkCreate(worldPoint) {
    if (!this.jumpLinkCreate) return;
    const hit = this.hitTestJumpPressTarget(worldPoint);
    const target = isJumpConnectorHit(hit.connector) ? hit.connector : null;
    this.jumpLinkCreate.pointerWorld = { ...worldPoint };
    this.jumpLinkCreate.target = target;
    this.jumpLinkCreate.compatibility = target
      ? this.currentJumpLinkCompatibility(target.device.id)
      : { valid: false, rule: "no-target", reason: "No target Jump Node." };
    this.setHoverState({
      ...emptyHoverState(),
      connector: target,
      device: target ? { device: target.device, bounds: null } : null,
      hitMs: hit.ms,
      candidateCount: hit.candidates
    }, "jump-link-create");
    const summary = this.jumpLinkCreate.compatibility;
    this.hud?.setMetric("jump link target", target
      ? summary.valid ? "valid output/input portal" : summary.reason
      : "-");
  }

  currentJumpLinkCompatibility(targetJumpId = "") {
    if (!this.jumpLinkCreate?.fromJumpId || !targetJumpId) {
      return { valid: false, rule: "no-target", reason: "No target Jump Node." };
    }
    return jumpPairCompatibility(this.scene, this.jumpLinkCreate.fromJumpId, targetJumpId, {
      compatibilitySummary: engineCompatibilitySummary
    });
  }

  completeJumpLinkCreate() {
    const state = this.jumpLinkCreate;
    this.jumpLinkCreate = null;
    this.clearJumpMoveArm("jump-link-complete", { updateHud: false });
    this.canvas.classList.remove("dragging", "wire-creating");
    this.clearHoverState("jump-link-complete", { render: false });
    this.updateCanvasCursor();
    if (!state?.target?.device?.id) {
      this.updateInteractionHud("jump-link-cancelled");
      return;
    }
    const compatibility = this.currentJumpLinkCompatibilityFromState(state, state.target.device.id);
    if (!compatibility.valid) {
      this.hud?.setMetric("jump link", compatibility.reason || "Invalid Jump Link.");
      this.updateInteractionHud("jump-link-rejected");
      return;
    }
    const linkData = {
      id: this.uniqueJumpLinkId(),
      outputJumpId: compatibility.outputJumpId,
      inputJumpId: compatibility.inputJumpId,
      ...(compatibility.deviceIndependent ? { deviceIndependent: true } : {})
    };
    this.beginProductionCommit("create jump link");
    const mutationResult = this.mutations?.restoreJumpLink(linkData);
    if (!mutationResult?.linkData) {
      this.hud?.setMetric("jump link", "Could not save Jump Link.");
      this.updateInteractionHud("jump-link-failed");
      return;
    }
    const sceneLink = this.scene.addJumpLink(mutationResult.linkData);
    if (!sceneLink) {
      this.mutations.removeJumpLink(linkData.id);
      this.hud?.setMetric("jump link", "Could not add Jump Link to the scene.");
      this.updateInteractionHud("jump-link-failed");
      return;
    }
    this.refreshJumpNodeVisuals([sceneLink.outputJumpId, sceneLink.inputJumpId], { reason: "create jump link" });
    if (this.scene.looms.some(loom => loom.jumpRouting)) this.refreshLoomComposition();
    if (this.mutations?.root?.multiCores?.length) this.refreshMultiCoreJumpProjection();
    this.recordCommand(createJumpLinkCommand(sceneLink, mutationResult.index));
    this.lastPortalCommand = { type: "create jump link", ...sceneLink };
    this.scene.selectJumpPairPrimary(state.fromJumpId);
    this.clearJumpMoveArm("jump-link-created", { updateHud: false });
    this.markCommitted("create jump link", mutationResult.mutationMs || 0, {
      jumpLinkCreate: true,
      jumpLinkId: sceneLink.id
    });
    this.updateSelectionHud();
    this.updateInteractionHud("jump-link-created");
    const waitingLoom = this.scene.looms.find(loom => loom.jumpRouting && !loom.jumpRouting.continuationComplete
      && [sceneLink.outputJumpId, sceneLink.inputJumpId].includes(loom.jumpRouting.entryJumpId));
    if (waitingLoom) this.beginLoomContinuation(waitingLoom.id, { pointerWorld: state.pointerWorld });
  }

  currentJumpLinkCompatibilityFromState(state, targetJumpId = "") {
    const previous = this.jumpLinkCreate;
    this.jumpLinkCreate = state;
    const compatibility = this.currentJumpLinkCompatibility(targetJumpId);
    this.jumpLinkCreate = previous;
    return compatibility;
  }

  handleCanvasWrapDoubleClick(event) {
    if (this.loomCreationActive && this.loomCreate) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      if (this.loomCreate.awaitingPointerDown) return;
      const point = this.eventPoint(event);
      const world = screenToWorld(this.camera, point);
      this.updateLoomCreationPointer(world, { endpoint: true, axisLockRequested: Boolean(event.shiftKey) });
      this.completeLoomCreation(world);
      return;
    }
    if (this.shouldIgnoreCanvasWrapDoubleClick(event)) return;
    if (!this.ready) {
      this.blockInteraction(event, "double-click while loading");
      return;
    }
    const point = this.eventPoint(event);
    const world = screenToWorld(this.camera, point);
    const hit = this.hitTestPreciseCanvasObject(world, this.hitToleranceWorld(10), {
      kinds: ["comment", "area", "title-block"]
    });
    if (!hit.device) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    this.dispatchCanvasObjectDoubleClick(hit, point, world, "canvasWrap-capture");
  }

  shouldIgnoreCanvasWrapDoubleClick(event) {
    const target = event?.target;
    const clientX = Number(event?.clientX);
    const clientY = Number(event?.clientY);
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return true;
    if (!this.clientPointInsideCanvas(clientX, clientY)) return true;
    const ignoredTarget = target?.closest?.([
      "input",
      "textarea",
      "select",
      "button",
      ".comment-editor",
      ".engine-bridge-inspector",
      ".engine-bridge-command-bar",
      ".engine-bridge-badge",
      ".engine-bridge-loading",
      ".engine-bridge-validation",
      ".engine-bridge-layer-debug",
      ".engine-bridge-debug",
      ".modal-backdrop:not(.hidden)",
      ".context-menu:not(.hidden)",
      "[role='dialog']",
      "[role='menu']",
      ".toolbar",
      ".topbar"
    ].join(", "));
    return Boolean(ignoredTarget);
  }

  dispatchCanvasObjectDoubleClick(hit, point, world, source = "canvasWrap-capture") {
    if (!hit?.device) return false;
    const part = String(hit.part || "");
    this.scene.selectOnly(hit.device.id);
    this.updateSelectionHud();
    if (this.debugCanvasObjects && hit.device.kind === "comment") {
      const details = {
        phase: "COMMENT DBLCLICK",
        owner: source,
        source,
        sourceId: hit.device.sourceId || hit.device.id,
        engineId: hit.device.id,
        part,
        screenPoint: { ...point },
        worldPoint: { ...world }
      };
      try {
        console.info("[engine-comment-dblclick]", JSON.stringify(details));
      } catch (_) {
        console.info("[engine-comment-dblclick]", `${details.phase}:${details.source}:${details.part}`);
      }
    }
    this.api.onEngineCanvasObjectDoubleClick?.({
      kind: hit.device.kind,
      sourceId: hit.device.sourceId || hit.device.id,
      engineId: hit.device.id,
      part,
      owner: source,
      source,
      worldPoint: { ...world },
      screenPoint: { ...point },
      camera: cloneCamera(this.camera)
    });
    this.updateInteractionHud(`double-click-${hit.device.kind}`);
    this.scheduleRender();
    return true;
  }

  selectedAdapterRotationHit(point) {
    if (this.scene.selectedIds.size !== 1) return null;
    const device = this.scene.getDevice([...this.scene.selectedIds][0]);
    if (!device || device.kind !== "adapter" || device.locked) return null;
    const handle = adapterRotationHandle(device, this.camera.zoom);
    const screen = { x: (handle.x - this.camera.x) * this.camera.zoom,
      y: (handle.y - this.camera.y) * this.camera.zoom };
    return Math.hypot(point.x - screen.x, point.y - screen.y) <= 14 ? device : null;
  }

  previewAdapterRotation(deviceId, rotation, wireIds) {
    const device = this.scene.getDevice(deviceId);
    if (!device || device.kind !== "adapter" || device.rotation === rotation) return false;
    this.scene.rotateAdapter(deviceId, rotation, wireIds);
    this.renderer.updateDirty(this.scene, { deviceIds: [deviceId], wireIds,
      refreshCableHops: false, refreshDeviceTextures: false });
    this.scheduleRender();
    return true;
  }

  applyAdapterRotation(deviceId, rotation) {
    const device = this.scene.getDevice(deviceId);
    if (!device || device.kind !== "adapter") return false;
    const wireIds = [...this.scene.affectedWireIdsForDevices([deviceId])];
    this.scene.rotateAdapter(deviceId, rotation, wireIds);
    this.mutations?.updateObjectFields(device.sourceId || device.id, { rotation });
    this.renderer.updateDirty(this.scene, { deviceIds: [deviceId], wireIds, refreshDeviceTextures: false });
    this.scheduleRender();
    return true;
  }

  completeAdapterRotation() {
    const drag = this.rotationDrag;
    if (!drag) return;
    this.rotationDrag = null;
    const after = this.scene.getDevice(drag.deviceId)?.rotation ?? drag.before;
    if (after === drag.before) return;
    this.beginProductionCommit("rotate adapter", {deviceIds:[drag.deviceId]});
    this.applyAdapterRotation(drag.deviceId, after);
    this.recordCommand({ type: "RotateAdapterCommand", affectedIds: [drag.deviceId], protocolDeviceIds:[drag.deviceId],
      undo: bridge => bridge.applyAdapterRotation(drag.deviceId, drag.before),
      redo: bridge => bridge.applyAdapterRotation(drag.deviceId, after) });
    this.markCommitted("rotate adapter", 0);
  }

  handlePointerDown(event) {
    if (!this.ready) {
      this.blockInteraction(event, "pointerdown while loading");
      return;
    }
    const rewirePointerId = this.pendingWireRewire?.pointerId ?? this.wireCreate?.rewire?.pointerId;
    if (rewirePointerId != null && rewirePointerId !== event.pointerId) return;
    if (this.pendingWireRewire || rewirePointerId != null || this.pendingJumpPress || this.jumpLinkCreate) {
      this.cancelActiveInteraction("interaction-replaced", { updateHud: false });
    }
    const point = this.eventPoint(event);
    if (event.button === 1 || event.buttons === 4) {
      event.preventDefault();
      event.stopPropagation();
      this.clearJumpMoveArm("pan-start", { updateHud: false });
      this.capturePointer(event.pointerId);
      this.cancelMarquee("pan-start", { updateCursor: false, render: false });
      this.clearHoverState("pan-start", { render: false });
      this.beginPan(point, event.pointerId);
      return;
    }
    if (this.wireCreate?.progressive?.active && event.button === 0 && this.activeCanvasTool()) {
      this.cancelActiveInteraction("layout-tool-selected", { updateHud: false });
    }
    if (this.wireCreate?.progressive?.active) {
      const progressive = this.wireCreate.progressive;
      if (event.button === 0 && !event.ctrlKey && progressive.pointerId == null) {
        event.preventDefault();
        this.capturePointer(event.pointerId);
        progressive.pointerId = event.pointerId;
        this.scheduleRender();
      }
      return;
    }
    if (this.multiCoreRoutePlacement && event.button === 0) {
      event.preventDefault(); event.stopImmediatePropagation();
      this.placeMultiCoreRoutePoint(screenToWorld(this.camera, point)); return;
    }
    if (this.multiCorePointerDown?.(event, point, screenToWorld(this.camera, point))) return;
    if (this.loomCreationActive) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      if (event.button !== 0) return;
      if (this.loomCreate) this.loomCreate.awaitingPointerDown = false;
      const world = screenToWorld(this.camera, point);
      this.updateLoomCreationPointer(world, { endpoint: Number(event.detail) >= 2, axisLockRequested: Boolean(event.shiftKey) });
      this.handleLoomCreationClick(this.loomCreate?.pointerWorld || world, event.detail);
      return;
    }
    if (event.button === 0) {
      const world = screenToWorld(this.camera, point);
      if (!this.loomCreationActive && !this.activeCanvasTool() && !this.wireCreate && !event.shiftKey && !event.metaKey && !event.ctrlKey
        && this.resumeLoomFromJumpAt(world)) {
        event.preventDefault(); this.capturePointer(event.pointerId); return;
      }
      if (this.loomPortalPlacement) {
        event.preventDefault();
        this.capturePointer(event.pointerId);
        const placement = this.updateLoomPortalPlacement(world, event.shiftKey);
        if (placement) this.completeLoomPortalPlacement(placement);
        return;
      }
      const portalHit = hitTestLoomPortal(this.scene, world, this.hitToleranceWorld());
      if (portalHit) {
        event.preventDefault();
        this.capturePointer(event.pointerId);
        if (this.wireCreate || this.loomCreationActive) this.cancelActiveInteraction("portal-selected", { updateHud: false });
        const loom = this.scene.looms.find(item => item.id === portalHit.loomId);
        const pair = loom?.portalPairs?.find(item => item.id === portalHit.pairId);
        if (!pair || !this.scene.selectLoomPortal(portalHit.key)) return;
        this.loomHeadDrag = { loomId: portalHit.loomId, pairId: portalHit.pairId,
          part: portalHit.side === "a" ? "portal-a" : "portal-b", pointerId: event.pointerId,
          startWorld: world, startPoint: point, startPortalB: { ...pair.portalB },
          before: this.captureLoomState(), beforeLoom: structuredClone(loom), moved: false,
          invalidPortalDrop: false,
          geometryContext: prepareLoomGeometryContext(this.mutations.root, this.scene, portalHit.loomId),
          snapSession: portalHit.side === "b"
            ? this.createLoomSnapSession(pair.portalB) : null };
        this.updateSelectionHud();
        this.updateCanvasCursor();
        this.scheduleRender();
        return;
      }
    }
    if (this.dispatchCanvasToolPointerEvent("pointerdown", event, point)) {
      this.capturePointer(event.pointerId);
      return;
    }
    if (event.button !== 0) return;
    const world = screenToWorld(this.camera, point);
    if (this.wireCreate?.manual && !this.wireCreate.rewire) {
      event.preventDefault();
      this.capturePointer(event.pointerId);
      const world = screenToWorld(this.camera, point);
      const gateway = hitTestLoom(this.scene, world, this.hitToleranceWorld());
      if (!this.wireCreate.loomId && (gateway?.part === "sideA" || gateway?.part === "sideB")) {
        this.enterWireLoomGateway(gateway);
        return;
      }
      const connector = hitTestConnector(this.scene, world, this.connectorHitToleranceWorld(), this.camera.zoom).connector;
      const surface = connector ? null : hitTestLedSurfaceTarget(this.scene, world, this.wireCreate.from).target;
      const target = connector || surface;
      if (target && target !== this.wireCreate.from) {
        this.wireCreate.target = target;
        this.completeWireCreate();
      } else if (!target) {
        this.wireCreate.routePoints.push({ ...world });
        this.wireCreate.pointerWorld = world;
        this.scheduleRender();
      }
      return;
    }
    if (this.wireCreate?.loomId && this.wireCreate.rewire) {
      event.preventDefault();
      this.capturePointer(event.pointerId);
      const world = screenToWorld(this.camera, point);
      const connector = hitTestConnector(this.scene, world, this.connectorHitToleranceWorld(), this.camera.zoom).connector;
      if (connector && connector !== this.wireCreate.from) {
        this.wireCreate.target = connector;
        this.completeWireRewire();
      } else if (!connector) {
        this.wireCreate.routePoints.push({ ...world });
        this.wireCreate.pointerWorld = world;
        this.scheduleRender();
      }
      return;
    }
    if (this.wireCreate?.loomId && !this.wireCreate.rewire) {
      this.capturePointer(event.pointerId);
      return;
    }
    if (this.qsfpBreakoutPointerDown?.(event, point, world)) return;
    if (event.ctrlKey && !event.shiftKey && !event.metaKey && !event.altKey && isApplePointerPlatform()) {
      const target = this.contextMenuTarget(event);
      if ((target?.type === "wire" || target?.type === "wire-corner") &&
          this.scene.isOrdinaryOrthogonalWire?.(this.scene.getWire(target.engineWireId))) {
        this.handleContextMenu(event, target);
        // Some browsers also emit a native contextmenu for this same press.
        this.noteCtrlLeftClickForContextMenu(event, point);
        return;
      }
    }
    this.scene.selectedBreakout = null;
    if (event.ctrlKey) this.noteCtrlLeftClickForContextMenu(event, point);
    this.capturePointer(event.pointerId);
    const tolerance = this.hitToleranceWorld();
    const additiveSelection = isAdditiveSelectionModifier(event);
    const shiftSelect = event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey;
    const cycleOverlap = event.altKey && !additiveSelection;
    let cableHit;
    const wireAtPointer = () => cableHit ??= hitTestWire(this.scene, world, tolerance,
      { zoom: this.camera.zoom, cycle: cycleOverlap });

    const rotationTarget = this.selectedAdapterRotationHit(point);
    if (rotationTarget) {
      event.preventDefault();
      const center = adapterCenter(rotationTarget);
      this.rotationDrag = {
        deviceId: rotationTarget.id, pointerId: event.pointerId,
        before: rotationTarget.rotation || 0,
        startAngle: Math.atan2(world.y - center.y, world.x - center.x),
        wireIds: [...this.scene.affectedWireIdsForDevices([rotationTarget.id])]
      };
      this.clearHoverState("adapter-rotation", { render: false });
      this.scheduleRender();
      return;
    }

    const resizeHit = this.hitTestCanvasObjectResizeHandle(world);
    if (resizeHit) {
      this.clearJumpMoveArm("canvas-object-resize", { updateHud: false });
      this.clearHoverState("canvas-object-resize", { render: false });
      this.scene.selectOnly(resizeHit.device.id);
      this.beginCanvasObjectResize(resizeHit, point, world);
      this.updateSelectionHud();
      this.updateInteractionHud("canvas-object-resize", resizeHit);
      this.scheduleRender();
      return;
    }

    const routeHit = this.shouldHitTestRoutePoints()
      ? this.hitTestEditableRoutePoint(world, tolerance * 1.2)
      : { routePoint: null, candidates: 0, ms: 0 };
    const ordinaryCorner = routeHit.routePoint && this.scene.isOrdinaryOrthogonalWire?.(routeHit.routePoint.wire);
    const yieldCorner = ordinaryCorner && !event.ctrlKey && (
      (cycleOverlap && wireAtPointer().overlapCount > 1) ||
      HitTest.shortOrthogonalSpanWins?.(this.scene, routeHit.routePoint, wireAtPointer().wire, this.camera.zoom) ||
      hitTestConnector(this.scene, world, this.connectorHitToleranceWorld(), this.camera.zoom).connector);
    if (routeHit.routePoint && !yieldCorner) {
      this.clearJumpMoveArm("route-point-select", { updateHud: false });
      this.clearHoverState("route-point-select", { render: false });
      const toggleSelectionOnClick = shiftSelect && ordinaryCorner;
      if (!toggleSelectionOnClick) this.scene.selectRoutePointOnly(routeHit.routePoint.wire.id, routeHit.routePoint.pointIndex);
      const dragMode = this.beginRoutePointDrag(routeHit.routePoint, point, world, { toggleSelectionOnClick });
      this.updateSelectionHud();
      this.updateInteractionHud(dragMode === "segment" ? "wire-segment-drag" : "route-point-drag", routeHit);
      this.scheduleRender();
      return;
    }

    const jumpPressHit = this.hitTestJumpPressTarget(world);
    if (jumpPressHit.connector) {
      const jumpDevice = jumpPressHit.connector.device;
      const connectedEndpoint = this.scene.wireEndpointAtConnector(
        jumpDevice.id,
        JUMP_NODE_CONNECTOR_ID
      );
      if (event.shiftKey && connectedEndpoint) {
        this.beginPendingJumpPress(jumpPressHit, point, world, event, additiveSelection, {
          shiftRewireCandidate: true,
          rewireConnector: jumpPressHit.connector,
          rewireEndpoint: connectedEndpoint
        });
        return;
      }
      if (this.beginPendingJumpPress(jumpPressHit, point, world, event, additiveSelection)) return;
    }

    const jumpLinkHit = this.hitTestVisibleJumpLink(world, 8);
    if (jumpLinkHit.link) {
      this.clearJumpMoveArm("jump-link-select", { updateHud: false });
      this.clearHoverState("jump-link-select", { render: false });
      this.scene.selectJumpLinkOnly(jumpLinkHit.link.id);
      this.updateSelectionHud();
      this.updateInteractionHud("jump-link-select", jumpLinkHit);
      this.scheduleRender();
      return;
    }

    const connectorHit = hitTestConnector(this.scene, world, this.connectorHitToleranceWorld(), this.camera.zoom);
    if (connectorHit.connector) {
      if (isJumpConnectorHit(connectorHit.connector)) {
        const jumpDevice = connectorHit.connector.device;
        const connectedEndpoint = this.scene.wireEndpointAtConnector(
          jumpDevice.id,
          connectorHit.connector.connector.id
        );
        if (event.shiftKey && connectedEndpoint) {
          this.clearHoverState("wire-rewire-start", { render: false });
          this.beginWireRewire(connectorHit.connector, connectedEndpoint, world);
          this.updateSelectionHud();
          this.updateInteractionHud("wire-rewire", connectorHit);
          this.scheduleRender();
          return;
        }
        const fallbackJumpHit = {
          ...connectorHit,
          connector: {
            ...connectorHit.connector,
            point: this.jumpNodeCenter(jumpDevice) || connectorHit.connector.point
          },
          device: jumpDevice
        };
        if (event.shiftKey && connectedEndpoint) {
          if (this.beginPendingJumpPress(fallbackJumpHit, point, world, event, additiveSelection, {
            shiftRewireCandidate: true,
            rewireConnector: connectorHit.connector,
            rewireEndpoint: connectedEndpoint
          })) return;
        }
        if (this.beginPendingJumpPress(fallbackJumpHit, point, world, event, additiveSelection)) return;
      }
      const connectedEndpoint = this.scene.wireEndpointAtConnector(
        connectorHit.connector.device.id,
        connectorHit.connector.connector.id
      );
      if (this.mutations?.root?.breakoutAssemblies?.length && breakoutPortReserved(this.mutations.root,
        connectorHit.connector.device.sourceId || connectorHit.connector.device.id, connectorHit.connector.connector.id)) {
        this.scene.selectConnectorOnly(connectorHit.connector.device.id, connectorHit.connector.connector.id);
        this.updateSelectionHud();
        this.scheduleRender();
        return;
      }
      this.clearJumpMoveArm("connector-pointerdown", { updateHud: false });
      const clickedIsLedProcessorOutput = isLedProcessorMainSignalOutput(
        connectorHit.connector.device,
        connectorHit.connector.connector
      );
      const clickedKey = `${connectorHit.connector.device.id}:${connectorHit.connector.connector.id}`;
      if (clickedIsLedProcessorOutput && this.scene.selectedConnectorKeys.has(clickedKey)
        && this.scene.selectedConnectorKeys.size > 1) {
        const multiLedSources = selectedLedProcessorOutputs(this.scene, this.scene.selectedConnectorKeys)
          .filter(item => !connectorIsNotWorking(item.connector));
        if (!multiLedSources.length) {
          this.clearHoverState("led-multi-wire-empty", { render: false });
          this.hud?.setMetric("wire target", "The selected LED output nodes are already connected.");
          this.updateSelectionHud();
          this.updateInteractionHud("led-multi-wire-empty", connectorHit);
          this.scheduleRender();
          return;
        }
        this.clearHoverState("led-multi-wire-start", { render: false });
        this.beginWireCreate(connectorHit.connector, world, { multiLedSources });
        this.updateSelectionHud();
        this.updateInteractionHud("led-multi-wire", connectorHit);
        this.scheduleRender();
        return;
      }
      if (connectedEndpoint) {
        this.clearHoverState("connector-select", { render: false });
        this.scene.selectConnectorOnly(connectorHit.connector.device.id, connectorHit.connector.connector.id);
        this.beginPendingWireRewire(connectorHit.connector, connectedEndpoint, point, world, event.pointerId);
        this.updateSelectionHud();
        this.updateInteractionHud("connector-select", connectorHit);
        this.scheduleRender();
        return;
      }
      if (connectorIsNotWorking(connectorHit.connector.connector)) {
        this.clearHoverState("connector-not-working", { render: false });
        this.scene.selectConnectorOnly(connectorHit.connector.device.id, connectorHit.connector.connector.id);
        this.hud?.setMetric("wire target", "Connector is marked not working.");
        this.updateSelectionHud();
        this.updateInteractionHud("connector-not-working", connectorHit);
        this.scheduleRender();
        return;
      }
      this.clearHoverState("wire-create-start", { render: false });
      this.scene.selectConnectorOnly(connectorHit.connector.device.id, connectorHit.connector.connector.id);
      this.beginWireCreate(connectorHit.connector, world, { progressivePointer: event.pointerType === "mouse" ? event.pointerId : null });
      this.updateSelectionHud();
      this.updateInteractionHud("wire-create", connectorHit);
      this.scheduleRender();
      return;
    }

    const loomHit = hitTestLoom(this.scene, world, tolerance);
    if (loomHit && loomHit.part !== "trunk") {
      this.scene.selectLoomOnly(loomHit.loomId);
      const loom = this.scene.looms.find(item => item.id === loomHit.loomId);
      this.loomHeadDrag = { loomId: loomHit.loomId, part: loomHit.part,
        pointIndex: loomHit.pointIndex, pointerId: event.pointerId, startWorld: world,
        before: this.captureLoomState(), beforeLoom: structuredClone(loom),
        geometryContext: prepareLoomGeometryContext(this.mutations.root, this.scene, loomHit.loomId), moved: false,
        snapSession: this.createLoomDragSnapSession(loomHit.loomId, loomHit.part, loomHit.pointIndex) };
      this.updateSelectionHud();
      this.scheduleRender();
      return;
    }
    if (loomHit?.part === "trunk") {
      this.scene.selectLoomOnly(loomHit.loomId);
      const loom = this.scene.looms.find(item => item.id === loomHit.loomId);
      this.loomHeadDrag = { loomId: loomHit.loomId, part: "trunk", pointerId: event.pointerId,
        sectionIndex: loomHit.sectionIndex,
        startWorld: world, startPoint: point, before: this.captureLoomState(), beforeLoom: structuredClone(loom),
        geometryContext: prepareLoomGeometryContext(this.mutations.root, this.scene, loomHit.loomId), moved: false,
        snapSession: this.createLoomDragSnapSession(loomHit.loomId, "trunk", -1, loomHit.sectionIndex) };
      this.updateSelectionHud();
      this.scheduleRender();
      return;
    }
    const wireHit = wireAtPointer();
    if (wireHit.wire) {
      const assemblyId = wireHit.wire.wire.stageboxAssemblyId;
      if (assemblyId) {
        if (additiveSelection) this.scene.toggleSelection(assemblyId);
        else this.scene.selectOnly(assemblyId);
        this.updateSelectionHud();
        this.scheduleRender();
        return;
      }
      this.clearJumpMoveArm("wire-pointerdown", { updateHud: false });
      const toggleSelectionOnClick = shiftSelect && this.scene.isOrdinaryOrthogonalWire?.(wireHit.wire.wire);
      if (!wireHit.wire.breakout && !(cycleOverlap && wireHit.overlapCount > 1)
          && (!additiveSelection || toggleSelectionOnClick)
          && this.beginWireSegmentDrag(wireHit, point, world, { toggleSelectionOnClick })) {
        this.updateSelectionHud();
        this.updateInteractionHud("wire-segment-drag", wireHit);
        this.scheduleRender();
        return;
      }
      this.clearHoverState("wire-select", { render: false });
      if (additiveSelection) this.scene.toggleWireSelection(wireHit.wire.wire.id);
      else this.scene.selectWireOnly(wireHit.wire.wire.id);
      this.updateSelectionHud();
      this.updateInteractionHud("wire-select", wireHit);
      this.scheduleRender();
      return;
    }

    if (loomHit) {
      this.scene.selectLoomOnly(loomHit.loomId);
      this.updateSelectionHud();
      this.scheduleRender();
      return;
    }

    const foregroundObjectHit = this.hitTestPreciseCanvasObject(world, tolerance, {
      kinds: ["comment", "title-block", "image-object", "led-surface"]
    });
    if (foregroundObjectHit.device) {
      this.clearJumpMoveArm("canvas-object-pointerdown", { updateHud: false });
      this.handleCanvasObjectPointerDown(foregroundObjectHit, point, world, event, additiveSelection);
      return;
    }

    const deviceHit = hitTestDevice(this.scene, world, device => !isCanvasObjectKind(device) && !isJumpNodeDevice(device));
    if (!deviceHit.device) {
      const rackHit = hitTestRack(this.scene, world);
      if (rackHit.rack) {
        this.clearJumpMoveArm("rack-pointerdown", { updateHud: false });
        this.clearHoverState("rack-frame-select", { render: false });
        const rack = rackHit.rack;
        const wasSelected = this.scene.isRackSelected(rack.id);
        if (additiveSelection) {
          this.scene.toggleRackSelection(rack.id);
          this.recordRackCanvasDiagnostic("toggle rack from frame", {
            rackId: rack.id,
            chosenAction: "select rack",
            hitCandidates: rackHit.candidates
          });
          this.updateSelectionHud();
          this.updateInteractionHud("rack-selection-toggle", rackHit);
          this.scheduleRender();
          return;
        }
        if (!wasSelected) this.scene.selectRackOnly(rack.id);
        this.recordRackCanvasDiagnostic("select rack from frame", {
          rackId: rack.id,
          chosenAction: "start rack drag",
          hitCandidates: rackHit.candidates
        });
        this.updateSelectionHud();
        this.updateRackBuilderDebugHud("rack frame selected");
        this.beginPendingDrag(point, world, event);
        return;
      }
      const areaHit = this.hitTestPreciseCanvasObject(world, tolerance, { kinds: ["area"] });
      if (areaHit.device) {
        this.clearJumpMoveArm("area-pointerdown", { updateHud: false });
        this.handleCanvasObjectPointerDown(areaHit, point, world, event, additiveSelection);
        return;
      }
      this.clearJumpMoveArm("empty-canvas", { updateHud: false });
      this.clearHoverState("empty-canvas", { render: false });
      if (!additiveSelection) this.scene.clearSelection();
      this.beginMarquee(point, world, additiveSelection);
      this.updateSelectionHud();
      this.scheduleRender();
      return;
    }
    const rackId = this.scene.deviceRackId(deviceHit.device);
    const rack = rackId ? this.scene.getRack(rackId) : null;
    const actionableRackId = rack?.id || "";
    const wasSelected = actionableRackId
      ? this.scene.isRackSelected(actionableRackId)
      : this.scene.selectedIds.has(deviceHit.device.id);
    this.clearJumpMoveArm("device-pointerdown", { updateHud: false });
    this.clearHoverState("device-select", { render: false });
    if (additiveSelection) {
      if (actionableRackId) this.scene.toggleRackSelection(actionableRackId);
      else this.scene.toggleSelection(deviceHit.device.id);
      if (rackId) this.recordRackCanvasDiagnostic("toggle child device rack selection", {
        engineChildId: deviceHit.device.id,
        productionChildId: deviceHit.device.sourceId || deviceHit.device.id,
        rackId,
        chosenAction: actionableRackId ? "select rack" : "select child fallback"
      });
      this.updateSelectionHud();
      this.updateInteractionHud(actionableRackId ? "rack-selection-toggle" : "selection-toggle", deviceHit);
      this.scheduleRender();
      return;
    } else if (!wasSelected) {
      if (actionableRackId) this.scene.selectRackOnly(actionableRackId);
      else this.scene.selectOnly(deviceHit.device.id);
    }
    if (rackId) this.recordRackCanvasDiagnostic("child device pointerdown", {
      engineChildId: deviceHit.device.id,
      productionChildId: deviceHit.device.sourceId || deviceHit.device.id,
      rackId,
      chosenAction: actionableRackId ? "start rack drag" : "start child drag fallback"
    });
    this.updateSelectionHud();
    if (actionableRackId) this.updateRackBuilderDebugHud("rack selected");
    this.beginPendingDrag(point, world, event);
  }

  handleContextMenu(event, pointerTarget) {
    if (!this.ready) {
      this.blockInteraction(event, "contextmenu while loading");
      return;
    }
    if (!pointerTarget && this.shouldSuppressCtrlLeftClickContextMenu(event)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      this.ctrlLeftClickContextMenuSuppression = null;
      this.hud?.setMetric("context menu", "suppressed ctrl-left additive");
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (this.wireCreate?.progressive && !this.panState) {
      if (!this.wireCreate.progressive.active) return;
      const clicked = this.eventPoint(event);
      const hover = this.hoverState.screenPoint;
      // Context-menu events can round CSS coordinates that pointermove kept fractional.
      const point = hover && Math.hypot(hover.x - clicked.x, hover.y - clicked.y) <= 1.5 ? hover : clicked;
      const world = screenToWorld(this.camera, point);
      this.wireCreate.routePoints.pop();
      this.updateWireCreationPointer(world, point);
      this.scheduleRender();
      return;
    }
    if (this.dragSession || this.pendingDrag || this.pendingWireRewire || this.pendingJumpPress || this.jumpLinkCreate || this.panState || this.routePointDrag || this.wireSegmentDrag || this.wireCreate || this.resizeSession || this.marqueeState || this.qsfpBreakoutGesture) {
      this.cancelActiveInteraction("context-menu", { updateHud: false });
    }
    this.scene.selectedBreakout = null;
    this.clearJumpMoveArm("context-menu", { updateHud: false });
    const target = pointerTarget || this.contextMenuTarget(event);
    this.clearHoverState("context-menu", { render: false });
    if (!target) {
      this.scene.clearSelection();
      this.updateSelectionHud();
      this.updateInteractionHud("context-empty");
      this.api.onEngineContextMenu?.({ event, target: null });
      this.scheduleRender();
      return;
    }
    if (target.type === "wire" || target.type === "wire-corner") {
      const clickedWireId = target.engineWireId || target.wireId;
      if (!this.scene.selectedWireIds.has(clickedWireId) || this.scene.selectedWireIds.size <= 1) {
        this.scene.selectWireOnly(clickedWireId);
      }
    } else if (target.type === "loom") {
      this.scene.selectLoomOnly(target.loomId);
    } else if (target.type === "connector") {
      this.scene.selectConnectorOnly(target.engineDeviceId, target.connectorId);
    } else if (target.type === "rack" && target.rackId) {
      this.scene.selectRackOnly(target.rackId);
    } else if (target.engineDeviceId) {
      const device = this.scene.getDevice(target.engineDeviceId);
      const rackId = this.scene.deviceRackId(device);
      if (rackId) this.scene.selectRackOnly(rackId);
      else this.scene.selectOnly(target.engineDeviceId);
    }
    this.updateSelectionHud();
    this.updateInteractionHud(`context-${target.type}`);
    this.api.onEngineContextMenu?.({ event, target });
    this.scheduleRender();
  }

  handlePointerMove(event) {
    if (!this.ready) return;
    const pointerId = this.pendingJumpPress?.pointerId ?? this.jumpLinkCreate?.pointerId
      ?? this.pendingWireRewire?.pointerId ?? this.wireCreate?.rewire?.pointerId;
    if (pointerId != null && pointerId !== event.pointerId) return;
    const pointerStart = performance.now();
    const point = this.eventPoint(event);
    if (this.qsfpBreakoutGesture && !this.panState) {
      this.updateQsfpBreakoutGesture(point);
      this.scheduleRender();
      return;
    }
    if (this.multiCorePlacement && !this.panState) {
      this.multiCorePlacement.cursor = screenToWorld(this.camera, point);
      this.scheduleRender(); return;
    }
    if (this.loomCreationActive && !this.panState) {
      this.updateLoomCreationPointer(screenToWorld(this.camera, point), { axisLockRequested: Boolean(event.shiftKey) });
      this.scheduleRender();
      return;
    }
    if (this.loomPortalPlacement) {
      this.updateLoomPortalPlacement(screenToWorld(this.camera, point), event.shiftKey);
      this.scheduleRender();
      return;
    }
    if (this.rotationDrag) {
      if (event.pointerId !== this.rotationDrag.pointerId) return;
      event.preventDefault();
      const drag = this.rotationDrag;
      const device = this.scene.getDevice(drag.deviceId);
      if (!device) return;
      const world = screenToWorld(this.camera, point);
      const center = adapterCenter(device);
      const angle = Math.atan2(world.y - center.y, world.x - center.x);
      const snapped = snapAdapterRotation(drag.before + (angle - drag.startAngle) * 180 / Math.PI);
      if (snapped !== device.rotation) this.previewAdapterRotation(device.id, snapped, drag.wireIds);
      return;
    }
    if (this.panState) {
      if (event.pointerId !== this.panState.pointerId) return;
      event.preventDefault();
      const dx = (point.x - this.panState.startPoint.x) / this.camera.zoom;
      const dy = (point.y - this.panState.startPoint.y) / this.camera.zoom;
      this.camera.x = this.panState.startCamera.x - dx;
      this.camera.y = this.panState.startCamera.y - dy;
      this.clearHoverState("panning", { render: false });
      this.notifyViewportChange("middle-button-pan");
      this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
      this.scheduleRender();
      return;
    }
    if (this.loomHeadDrag) {
      if (event.pointerId !== this.loomHeadDrag.pointerId) return;
      const world = screenToWorld(this.camera, point);
      const drag = this.loomHeadDrag;
      const beforeLoom = drag.beforeLoom;
      if (drag.part === "portal-a") {
        const located = locatePointOnLoomRoute(beforeLoom, world);
        const pair = beforeLoom?.portalPairs?.find(item => item.id === drag.pairId);
        if (!pair) return;
        if (!located.valid) { drag.invalidPortalDrop = true; return; }
        const canonical = canonicalizeLoomPortalAttachment(beforeLoom.routePoints, located);
        if (!canonical.valid) { drag.invalidPortalDrop = true; return; }
        const resolved = resolveLoomRouteAttachment(beforeLoom, canonical.attachment);
        if (!resolved.valid) { drag.invalidPortalDrop = true; return; }
        drag.invalidPortalDrop = false;
        const previewLoom = structuredClone(beforeLoom);
        previewLoom.portalPairs.find(item => item.id === drag.pairId).attachment = canonical.attachment;
        this.updateLoomDragPreview(drag, previewLoom);
        drag.moved = JSON.stringify(pair.attachment) !== JSON.stringify(previewLoom.portalPairs[0]?.attachment);
        this.scheduleRender();
        return;
      }
      if (drag.part === "portal-b") {
        const pair = beforeLoom?.portalPairs?.find(item => item.id === drag.pairId);
        if (!pair) return;
        const { dx, dy } = this.snapLoomDrag(drag, world, event.shiftKey);
        const previewLoom = structuredClone(beforeLoom);
        const previewPair = previewLoom.portalPairs.find(item => item.id === drag.pairId);
        previewPair.portalB = { x: drag.startPortalB.x + dx, y: drag.startPortalB.y + dy };
        this.updateLoomDragPreview(drag, previewLoom);
        drag.moved = Math.hypot(dx, dy) > 1;
        this.scheduleRender();
        return;
      }
      if (drag.part === "trunk") {
        const screenDx = point.x - drag.startPoint.x;
        const screenDy = point.y - drag.startPoint.y;
        if (!drag.moved && screenDx * screenDx + screenDy * screenDy < this.dragThresholdPx ** 2) return;
        const { dx, dy } = this.snapLoomDrag(drag, world, event.shiftKey);
        if (!beforeLoom) return;
        const original = translateLoomSection(beforeLoom, drag.sectionIndex, dx, dy);
        this.updateLoomDragPreview(drag, original);
        drag.moved = Math.hypot(dx, dy) > 0;
        this.scheduleRender();
        return;
      }
      const original = drag.part === "route-point" ? beforeLoom?.routePoints?.[drag.pointIndex] : beforeLoom?.[drag.part];
      if (beforeLoom && original) {
        const previewLoom = structuredClone(beforeLoom);
        const target = drag.part === "route-point" ? previewLoom.routePoints[drag.pointIndex] : previewLoom[drag.part];
        const { dx, dy } = this.snapLoomDrag(drag, world, event.shiftKey);
        target.x = original.x + dx;
        target.y = original.y + dy;
        this.updateLoomDragPreview(drag, previewLoom);
        drag.moved = Math.hypot(dx, dy) > 1;
        this.scheduleRender();
      }
      return;
    }
    if (this.dispatchCanvasToolPointerEvent("pointermove", event, point)) {
      this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
      return;
    }
    if (this.resizeSession) {
      const start = performance.now();
      this.updateCanvasObjectResize(screenToWorld(this.camera, point));
      this.hud.setMetric("resizeDraw", `${(performance.now() - start).toFixed(3)} ms`);
      this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
      this.scheduleRender();
      return;
    }
    if (this.commentBoxDrag) {
      const start = performance.now();
      this.updateCommentBoxDrag(screenToWorld(this.camera, point));
      this.hud.setMetric("dragDraw", `${(performance.now() - start).toFixed(3)} ms`);
      this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
      this.scheduleRender();
      return;
    }
    if (this.routePointDrag) {
      if (this.routePointDrag.toggleSelectionOnClick && !this.startAdditiveWireDrag(this.routePointDrag, point)) return;
      const start = performance.now();
      const world = screenToWorld(this.camera, point);
      const moved = this.scene.moveRoutePoint(
        this.routePointDrag.wireId,
        this.routePointDrag.pointIndex,
        world.x,
        world.y,
        {
          refreshIndexes: false,
          sourceRoutePoints: this.routePointDrag.beforePoints,
          sourcePointIndex: this.routePointDrag.sourcePointIndex,
          snapZoom: this.objectSnappingEnabled() ? this.camera.zoom : null,
        }
      );
      if (moved?.moved) {
        this.routePointDrag.moved = true;
        this.routePointDrag.pointIndex = moved.pointIndex;
        this.routePointDrag.cornerSnap = moved.cornerSnap;
      }
      const dirtyStats = this.renderer.updateDirty(this.scene, {
        wireIds: [this.routePointDrag.wireId],
        refreshCableHops: false
      });
      this.lastDirtyWireIds = new Set([this.routePointDrag.wireId]);
      this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
      this.renderer.setRenderOptions(this.renderOptions);
      this.hud.setMetric("dragDraw", `${(performance.now() - start).toFixed(3)} ms`);
      this.hud.setMetric("dirty counts", `${dirtyStats.dirtyDevices} dev / ${dirtyStats.dirtyWires} wires`);
      this.hud.setMetric("gpu update", dirtyStats.fallbackRebuild ? "fallback full rebuild" : "bufferSubData ranges");
      this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
      this.updateRoutingDebugHud();
      this.scheduleRender();
      return;
    }
    if (this.wireSegmentDrag) {
      const drag = this.wireSegmentDrag;
      if (drag.toggleSelectionOnClick && !this.startAdditiveWireDrag(drag, point)) return;
      const start = performance.now();
      const world = screenToWorld(this.camera, point);
      const delta = this.wireSegmentDrag.orientation === "h"
        ? world.y - this.wireSegmentDrag.startWorld.y
        : world.x - this.wireSegmentDrag.startWorld.x;
      const proposedFixed = this.wireSegmentDrag.originalFixed + delta;
      const wire = this.scene.getWire(drag.wireId);
      const atStart = Math.round(proposedFixed) === drag.originalFixed && this.scene.isOrdinaryOrthogonalWire?.(wire);
      if (atStart && !drag.moved) return;
      const snap = atStart ? null : this.scene.snapOrthogonalSegment(
        this.wireSegmentDrag.wireId,
        this.wireSegmentDrag.segmentIndex,
        proposedFixed,
        {
          snapTargets: this.wireSegmentDrag.snapTargets,
          zoom: this.camera.zoom,
          enabled: this.objectSnappingEnabled(),
          segmentInfo: this.wireSegmentDrag.segmentInfo,
          endpointTargets: this.wireSegmentDrag.endpointTargets,
        }
      );
      const moved = snap && this.scene.moveOrthogonalSegment(
        this.wireSegmentDrag.wireId,
        this.wireSegmentDrag.segmentIndex,
        snap.value,
        {
          refreshIndexes: false,
          sourceRoutePoints: this.wireSegmentDrag.beforePoints,
        }
      );
      if (atStart) {
        wire.routePoints = drag.beforePoints;
        drag.moved = false;
        drag.currentFixed = drag.originalFixed;
        drag.lastSnap = null;
        drag.endpointClearance = null;
      }
      if (moved?.moved) {
        this.wireSegmentDrag.moved = true;
        this.wireSegmentDrag.currentFixed = moved.fixed;
        this.wireSegmentDrag.endpointClearance = moved.endpointClearance || null;
        if (moved.endpointClearance?.adjusted) {
          const guideAxis = this.wireSegmentDrag.orientation === "h" ? "y" : "x";
          this.wireSegmentDrag.lastSnap = {
            ...snap,
            after: moved.fixed,
            endpointClearance: moved.endpointClearance,
            guides: {
              ...(snap.guides || {}),
              [guideAxis]: moved.fixed,
              measure: null
            }
          };
        } else {
          this.wireSegmentDrag.lastSnap = snap;
        }
      }
      const dirtyStats = this.renderer.updateDirty(this.scene, {
        wireIds: [this.wireSegmentDrag.wireId],
        refreshCableHops: false
      });
      this.lastDirtyWireIds = new Set([this.wireSegmentDrag.wireId]);
      this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
      this.renderer.setRenderOptions(this.renderOptions);
      this.hud.setMetric("segment drag", wireSegmentDragSummary(this.wireSegmentDrag));
      this.hud.setMetric("segment snap", wireSegmentSnapSummary(this.wireSegmentDrag));
      this.hud.setMetric("dragDraw", `${(performance.now() - start).toFixed(3)} ms`);
      this.hud.setMetric("dirty counts", `${dirtyStats.dirtyDevices} dev / ${dirtyStats.dirtyWires} wires`);
      this.hud.setMetric("gpu update", dirtyStats.fallbackRebuild ? "fallback full rebuild" : "bufferSubData ranges");
      this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
      this.updateRoutingDebugHud();
      this.scheduleRender();
      return;
    }
    if (this.pendingJumpPress) {
      const world = screenToWorld(this.camera, point);
      const pressIntent = this.updatePendingJumpPress(point, world, event);
      if (pressIntent !== "move") {
        this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
        this.scheduleRender();
        return;
      }
    }
    if (this.jumpLinkCreate) {
      const world = screenToWorld(this.camera, point);
      this.updateJumpLinkCreate(world);
      this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
      this.scheduleRender();
      return;
    }
    if (this.pendingWireRewire) {
      const start = this.pendingWireRewire.start;
      if (Math.hypot(point.x - start.x, point.y - start.y) < this.dragThresholdPx) return;
      if (!this.activatePendingWireRewire(screenToWorld(this.camera, point))) return;
    }
    if (this.wireCreate) {
      this.updateWireCreationPointer(screenToWorld(this.camera, point), point);
      this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
      this.scheduleRender();
      return;
    }
    if (this.marqueeState) {
      this.updateMarquee(point, screenToWorld(this.camera, point));
      this.updateInteractionHud("marquee");
      this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
      this.scheduleRender();
      return;
    }
    if (this.pendingDrag) {
      const screenDx = point.x - this.pendingDrag.startPoint.x;
      const screenDy = point.y - this.pendingDrag.startPoint.y;
      if (screenDx * screenDx + screenDy * screenDy < this.dragThresholdPx * this.dragThresholdPx) {
        this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
        return;
      }
      // A plain click must stay selection-only. Only after the screen-space
      // threshold is crossed do we create the transient drag offset map.
      const pending = this.pendingDrag;
      this.pendingDrag = null;
      this.beginDrag(pending.startWorld, pending.selectedIds, {
        startPoint: pending.startPoint,
        startClient: pending.startClient
      });
    }
    if (this.dragSession) {
      const start = performance.now();
      const world = screenToWorld(this.camera, point);
      this.dragSession.update(world, {
        camera: this.camera,
        snappingEnabled: this.objectSnappingEnabled(),
        axisLockRequested: Boolean(event.shiftKey),
        snapMode: this.debugSnapMode
      });
      this.captureSnapTraceFrame(event, point, world);
      this.captureDebugDragTrace();
      const snapEnabled = this.objectSnappingEnabled();
      this.hud.setMetric(
        "object snap",
        snapEnabled ? this.objectSnapHudText(this.dragSession) : "SNAP OFF"
      );
      this.updateObjectSnapDebugHud();
      this.updatePlacementDebugHud("drag move");
      this.hud.setMetric("dragDraw", `${(performance.now() - start).toFixed(3)} ms`);
      this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
      this.scheduleRender();
      return;
    }
    this.updateHover(screenToWorld(this.camera, point), point);
    this.hud.setMetric("pointermove", `${(performance.now() - pointerStart).toFixed(3)} ms`);
  }

  handlePointerUp(event) {
    const pointerId = this.pendingJumpPress?.pointerId ?? this.jumpLinkCreate?.pointerId
      ?? this.pendingWireRewire?.pointerId ?? this.wireCreate?.rewire?.pointerId;
    if (pointerId != null && pointerId !== event.pointerId) return;
    if (this.pendingWireRewire) this.cancelPendingWireRewire();
    if (!this.ready) {
      this.blockInteraction(event, "pointerup while loading");
      this.releasePointerCapture(event.pointerId);
      return;
    }
    const point = this.eventPoint(event);
    if (this.qsfpBreakoutPointerUp?.(event, point)) return;
    const progressive = this.wireCreate?.progressive;
    if (progressive && !this.panState) {
      if (progressive.active) {
        if (event.button === 0 && event.pointerId === progressive.pointerId) {
          progressive.pointerId = null;
          const world = screenToWorld(this.camera, point);
          this.updateWireCreationPointer(world, point);
          if (this.wireCreate.target) this.completeWireCreate();
          else this.lockProgressiveWireLeg(world);
          this.releasePointerCapture(event.pointerId);
        }
        this.scheduleRender();
        return;
      }
      if (event.button === 0 && event.pointerId === progressive.pointerId) {
        const world = screenToWorld(this.camera, point);
        if (!this.wireCreate.gatewayHover && (!this.wireCreate.target || !this.currentWireCompatibility().valid)
            && this.lockProgressiveWireLeg(world)) {
          progressive.pointerId = null;
          this.releasePointerCapture(event.pointerId);
          this.scheduleRender();
          return;
        }
        delete this.wireCreate.progressive;
      }
    }
    if ((this.loomCreationActive || (this.wireCreate?.manual && !this.wireCreate.rewire)) && !this.panState) {
      this.releasePointerCapture(event.pointerId);
      this.scheduleRender();
      return;
    }
    if (this.rotationDrag) {
      if (event.pointerId !== this.rotationDrag.pointerId) return;
      this.completeAdapterRotation();
      this.releasePointerCapture(event.pointerId);
      this.updateSelectionHud();
      this.scheduleRender();
      return;
    }
    if (this.panState) {
      if (event.pointerId !== this.panState.pointerId) return;
      event.preventDefault();
      this.panState = null;
      this.canvas.classList.remove("panning");
      this.updateCanvasCursor();
      this.releasePointerCapture(event.pointerId);
      this.scheduleRender();
      return;
    }
    if (this.loomHeadDrag) {
      const drag = this.loomHeadDrag;
      if (event.pointerId !== drag.pointerId) return;
      this.loomHeadDrag = null;
      if (drag.moved && !(drag.part === "portal-a" && drag.invalidPortalDrop)) {
        const commandType = drag.part === "portal-a" ? "move Loom Portal A"
          : drag.part === "portal-b" ? "move Loom Portal B"
            : drag.part === "trunk" ? "move loom" : "move loom head";
        this.commitLoomEdit(commandType, draft => {
          const index = draft.looms.findIndex(loom => loom.id === drag.loomId);
          if (index < 0 || !drag.previewLoom) return false;
          draft.looms[index] = structuredClone(drag.previewLoom);
          return true;
        });
      }
      this.releasePointerCapture(event.pointerId);
      this.updateSelectionHud();
      this.scheduleRender();
      return;
    }
    // A claimed Jump gesture must finish even after the placement tool was toggled off.
    if (!this.pendingJumpPress && !this.jumpLinkCreate && this.dispatchCanvasToolPointerEvent("pointerup", event, point)) {
      this.releasePointerCapture(event.pointerId);
      return;
    }
    if (this.resizeSession) {
      this.completeCanvasObjectResize();
    }
    if (this.commentBoxDrag) {
      this.completeCommentBoxDrag();
    }
    if (this.routePointDrag) {
      const commitStart = performance.now();
      const { wireId, sourcePointIndex, beforePoints, beforeRouteState, moved, toggleSelectionOnClick, cornerSnap } = this.routePointDrag;
      const wire = this.scene.getWire(wireId);
      if (moved && wire && cornerSnap) {
        wire.routePoints = cornerSnap.routePoints;
        this.scene.selectRoutePointOnly(wireId, cornerSnap.pointIndex);
      }
      const unchanged = moved && this.scene.isOrdinaryOrthogonalWire?.(wire) &&
        sameOrthogonalRouteGeometry(this.scene.wirePoints({ ...wire, routePoints: beforePoints }), this.scene.wirePoints(wire));
      if (toggleSelectionOnClick) {
        this.scene.toggleWireSelection(wireId);
        this.updateSelectionHud();
      } else if (unchanged) {
        wire.routePoints = beforePoints;
        this.scene.selectRoutePointOnly(wireId, sourcePointIndex);
        this.scene.refreshWireIndexes([wireId]);
        this.renderer.updateDirty(this.scene, { wireIds: [wireId] });
      } else if (moved) {
        this.scene.refreshWireIndexes([wireId]);
        const afterPoints = cloneRoutePoints(this.scene.getWire(wireId)?.routePoints || []);
        markWireRouteAuthored(this.scene.getWire(wireId));
        this.beginProductionCommit("route point");
        const mutationMs = this.mutations?.commitRoutePoints(this.scene, wireId) || 0;
        const dirtyStats = this.renderer.updateDirty(this.scene, { wireIds: [wireId] });
        this.lastDirtyWireIds = new Set([wireId]);
        this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
        this.renderer.setRenderOptions(this.renderOptions);
        this.recordDirtyVisualMetrics(dirtyStats, "route point final");
        this.markCommitted("route point", mutationMs);
        this.recordCommand(routePointCommand(wireId, beforePoints, afterPoints, beforeRouteState, wireRouteState(this.scene.getWire(wireId))));
      }
      this.routePointDrag = null;
      this.canvas.classList.remove("dragging");
      this.updateCanvasCursor();
      this.updateInteractionHud("idle");
      this.hud.setMetric("route point commit", `${(performance.now() - commitStart).toFixed(2)} ms`);
    }
    if (this.wireSegmentDrag) {
      const commitStart = performance.now();
      const { wireId, segmentIndex, beforePoints, beforeRouteState, moved, lastSnap, toggleSelectionOnClick } = this.wireSegmentDrag;
      const wire = this.scene.getWire(wireId);
      const unchanged = moved && this.scene.isOrdinaryOrthogonalWire?.(wire) &&
        sameOrthogonalRouteGeometry(this.scene.wirePoints({ ...wire, routePoints: beforePoints }), this.scene.wirePoints(wire));
      if (toggleSelectionOnClick) {
        this.scene.toggleWireSelection(wireId);
        this.updateSelectionHud();
      } else if (unchanged) {
        wire.routePoints = beforePoints;
        this.scene.refreshWireIndexes([wireId]);
        this.renderer.updateDirty(this.scene, { wireIds: [wireId] });
      } else if (moved) {
        const cleanup = lastSnap?.snapped
          ? this.scene.finalizeSnappedOrthogonalSegment(wireId, { refreshIndexes: false, segmentIndex })
          : { changed: false, removed: 0 };
        this.scene.refreshWireIndexes([wireId]);
        const afterPoints = cloneRoutePoints(this.scene.getWire(wireId)?.routePoints || []);
        markWireRouteAuthored(this.scene.getWire(wireId));
        this.beginProductionCommit("wire segment");
        const mutationMs = this.mutations?.commitRoutePoints(this.scene, wireId) || 0;
        const dirtyStats = this.renderer.updateDirty(this.scene, { wireIds: [wireId] });
        this.lastDirtyWireIds = new Set([wireId]);
        this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
        this.renderer.setRenderOptions(this.renderOptions);
        this.recordDirtyVisualMetrics(dirtyStats, "wire segment final");
        this.markCommitted("wire segment", mutationMs);
        this.recordCommand(wireSegmentCommand(wireId, beforePoints, afterPoints, beforeRouteState, wireRouteState(this.scene.getWire(wireId))));
        this.hud.setMetric("segment cleanup", cleanup.removed
          ? `${cleanup.removed} redundant corner${cleanup.removed === 1 ? "" : "s"} removed`
          : "none");
        this.hud.setMetric("wire segment commit", `${(performance.now() - commitStart).toFixed(2)} ms`);
      }
      this.wireSegmentDrag = null;
      this.canvas.classList.remove("dragging");
      this.updateCanvasCursor();
      this.updateInteractionHud("idle");
    }
    if (this.pendingJumpPress) this.completePendingJumpPress(point, event);
    if (this.jumpLinkCreate) this.completeJumpLinkCreate();
    if (this.wireCreate?.gatewayHover && !this.wireCreate.loomId) {
      if (this.wireCreate.rewire) delete this.wireCreate.rewire.pointerId;
      this.enterWireLoomGateway(this.wireCreate.gatewayHover);
    } else if (this.wireCreate) this.completeWireCreate({ spaceOnRelease: event.button === 0 });
    if (this.marqueeState) this.completeMarquee();
    if (this.pendingDrag) {
      this.pendingDrag = null;
      this.updateInteractionHud("select");
    }
    if (this.dragSession) this.completeDrag();
    this.releasePointerCapture(event.pointerId);
    this.scheduleRender();
  }

  handlePointerCancel(event) {
    const pointerId = this.pendingJumpPress?.pointerId ?? this.jumpLinkCreate?.pointerId
      ?? this.pendingWireRewire?.pointerId ?? this.wireCreate?.rewire?.pointerId;
    if (pointerId != null && pointerId !== event.pointerId) return;
    const point = this.eventPoint(event);
    if (!this.panState) this.dispatchCanvasToolPointerEvent("pointercancel", event, point);
    this.cancelActiveInteraction("pointer-cancel");
    this.releasePointerCapture(event.pointerId);
    this.scheduleRender();
  }

  handlePointerLeave(event) {
    if (!this.marqueeState || this.canvas?.hasPointerCapture?.(event.pointerId)) return;
    this.cancelMarquee("pointer-leave");
    this.scheduleRender();
  }

  handleLostPointerCapture(event) {
    if (this.qsfpBreakoutGesture?.pointerId != null && this.qsfpBreakoutGesture.pointerId === event.pointerId) {
      this.cancelQsfpBreakoutGesture(); this.updateSelectionHud(); return;
    }
    if (this.wireCreate?.progressive?.active) {
      this.wireCreate.progressive.pointerId = null;
      return;
    }
    if ((this.wireCreate?.manual && !this.wireCreate.rewire)
      || (this.wireCreate?.loomId && this.wireCreate.rewire?.pointerId == null)) return;
    const pointerId = this.pendingJumpPress?.pointerId ?? this.jumpLinkCreate?.pointerId
      ?? this.pendingWireRewire?.pointerId ?? this.wireCreate?.rewire?.pointerId;
    if (pointerId != null && event?.pointerId != null && pointerId !== event.pointerId) return;
    if (!this.rotationDrag && !this.dragSession && !this.pendingDrag && !this.pendingWireRewire && !this.pendingJumpPress && !this.jumpLinkCreate && !this.panState && !this.loomHeadDrag && !this.routePointDrag && !this.wireSegmentDrag && !this.wireCreate && !this.resizeSession && !this.commentBoxDrag && !this.marqueeState) return;
    this.cancelActiveInteraction("lost-pointer-capture");
    this.scheduleRender();
  }

  handleKeyDown(event) {
    if (globalThis.wireNexusAccountPortal?.visible()) return;
    if(this.collaborationHistory && (event.metaKey || event.ctrlKey) && ['z','y'].includes(event.key.toLowerCase())
      && !event.target?.closest?.('input,textarea,[contenteditable=true]')
      && this.collaborationHistory(event.shiftKey || event.key.toLowerCase()==='y'?'redo':'undo')) {
      event.preventDefault();event.stopImmediatePropagation();return;
    }
    if (isEditableEventTarget(event.target)) return;
    if (globalThis.document?.querySelector(".modal-backdrop:not(.hidden), dialog[open]")) return;
    if (!this.ready) {
      if (isEngineCanvasShortcut(event)) {
        consumeEngineShortcut(event);
        this.hud?.setMetric("blocked shortcut", `${event.key} while loading`);
      }
      return;
    }
    if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key === "Backspace") {
      if (this.loomCreationActive && this.loomCreate) {
        consumeEngineShortcut(event);
        this.loomCreate.routePoints.pop();
        this.loomCreate.lastClick = null;
        this.loomCreate.snapSession = null;
        this.loomCreate.snapOrigin = { ...(this.loomCreate.routePoints.at(-1) || this.loomCreate.sideA) };
        this.loomCreate.pointerWorld = { ...this.loomCreate.snapOrigin };
        this.loomCreate.guides = null;
        this.scheduleRender();
        return;
      }
      if (this.wireCreate?.manual || this.wireCreate?.progressive?.active) {
        consumeEngineShortcut(event);
        this.wireCreate.routePoints.pop();
        this.scheduleRender();
        return;
      }
    }
    if (!event.metaKey && !event.ctrlKey && !event.altKey && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      if (document.querySelector(".modal-backdrop:not(.hidden), dialog[open], .context-menu:not(.hidden)")) return;
      const step = event.shiftKey ? 10 : 1;
      const dx = event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0;
      const dy = event.key === "ArrowDown" ? step : event.key === "ArrowUp" ? -step : 0;
      if (this.nudgeSelectedDevices(dx, dy)) consumeEngineShortcut(event);
      return;
    }
    if (event.key === "Escape" && this.wirePlayback?.active) {
      consumeEngineShortcut(event);
      this.stopWirePlayback("escape");
      return;
    }
    if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key.toLowerCase() === "j") {
      consumeEngineShortcut(event);
      this.api.setJumpNodeToolActive?.(true);
      this.hud?.setMetric("layout tool", "jump-node key J");
      this.updateCanvasCursor();
      this.scheduleRender();
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      if (this.scene.selectedBreakout) {
        consumeEngineShortcut(event);
        this.cancelQsfpBreakoutGesture();
        this.deleteQsfpBreakoutSelection();
        return;
      }
      const projectedEnds = [...this.scene.selectedIds].some(id => this.scene.getDevice(id)?.multiCoreIdentity);
      const projectedTrunk = this.selectedMultiCoreProjection();
      if (projectedEnds || projectedTrunk?.multiCoreIdentity) {
        consumeEngineShortcut(event);
        if (projectedEnds) this.showError("Termination ends cannot be deleted separately. Select the Multi-Core trunk to delete the assembly.");
        else this.deleteMultiCore(projectedTrunk.multiCoreIdentity.multiCoreId);
        return;
      }
      this.clearJumpMoveArm("delete-key", { updateHud: false });
      if (this.scene.selectedLoomPortalKey) {
        consumeEngineShortcut(event);
        this.deleteSelectedLoomPortal();
        return;
      }
      if (this.scene.selectedLoomIds.size) {
        consumeEngineShortcut(event);
        this.deleteSelectionWithLooms();
        return;
      }
      if (this.scene.selectedJumpLinkId) {
        consumeEngineShortcut(event);
        this.deleteSelectedJumpLink();
        return;
      }
      if (this.scene.selectedWireIds.size) {
        consumeEngineShortcut(event);
        this.deleteSelectedWires();
        return;
      }
      const selectedDeviceIds = this.selectedDeletableDeviceIds();
      if (selectedDeviceIds.length) {
        consumeEngineShortcut(event);
        this.deleteSelectedDevices(selectedDeviceIds);
        return;
      }
      consumeEngineShortcut(event);
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
      consumeEngineShortcut(event);
      if (event.shiftKey) this.redoEngineCommand();
      else this.undoEngineCommand();
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "y") {
      consumeEngineShortcut(event);
      this.redoEngineCommand();
      return;
    }
    if (event.key !== "Escape") return;
    if (this.cancelQsfpBreakoutGesture?.()) {
      consumeEngineShortcut(event); this.updateSelectionHud(); return;
    }
    if (this.multiCorePlacement || this.multiCoreRoutePlacement) {
      consumeEngineShortcut(event); this.multiCoreRoutePlacement = null; this.cancelMultiCorePlacement(); return;
    }
    if (this.loomPortalPlacement) {
      consumeEngineShortcut(event);
      this.cancelActiveInteraction("loom-portal-placement-cancelled");
      this.scheduleRender();
      return;
    }
    if (this.loomCreationActive) {
      consumeEngineShortcut(event);
      this.deactivateLoomCreation("escape");
      return;
    }
    this.clearJumpMoveArm("escape", { updateHud: false });
    if (this.panState) {
      consumeEngineShortcut(event);
      const pointerId = this.panState.pointerId;
      this.cancelActiveInteraction("pan-cancelled");
      this.releasePointerCapture(pointerId);
      this.scheduleRender();
      return;
    }
    if (this.dispatchCanvasToolKeyEvent("Escape", event)) return;
    if (this.loomHeadDrag || this.wireCreate || this.pendingWireRewire || this.jumpLinkCreate || this.pendingJumpPress || this.resizeSession || this.routePointDrag || this.wireSegmentDrag || this.marqueeState || this.dragSession || this.pendingDrag || this.panState) {
      consumeEngineShortcut(event);
      this.cancelActiveInteraction("cancelled");
      this.scheduleRender();
      return;
    }
    if (this.hasSelection() || this.hasHoverState()) {
      consumeEngineShortcut(event);
      this.scene.clearSelection();
      this.clearHoverState("escape", { render: false });
      this.updateSelectionHud();
      this.updateInteractionHud("selection-cleared");
      this.scheduleRender();
    }
  }

  nudgeSelectedDevices(dx, dy) {
    if (!this.ready || this.activeCanvasTool() || this.dragSession || this.pendingDrag || this.panState
      || this.wireCreate || this.jumpLinkCreate || this.pendingJumpPress || this.resizeSession
      || this.routePointDrag || this.wireSegmentDrag || this.commentBoxDrag || this.marqueeState) return false;
    const selectedIds = this.draggableSelectedIds(this.scene.expandRackSelectionIds([...this.scene.selectedIds]));
    if (!selectedIds.length) return false;
    const followerIds = attachedJumpIdsForDevices(this.mutations?.root, selectedIds)
      .filter(id => !selectedIds.includes(id) && !this.deviceMovementLocked(this.scene.getDevice(id)));
    // Use the normal move transaction, without snapping away from the exact pixel step.
    this.dragSession = new DragSession({ scene: this.scene, selectedIds: [...selectedIds, ...followerIds], startWorld: { x: 0, y: 0 } });
    this.dragSession.update({ x: dx, y: dy }, { snappingEnabled: false });
    this.completeDrag();
    this.scheduleRender();
    return true;
  }

  beginPan(point, pointerId) {
    this.panState = {
      pointerId,
      startPoint: point,
      startCamera: { ...this.camera }
    };
    this.canvas.classList.add("panning");
    this.updateCanvasCursor();
  }

  beginMarquee(point, worldPoint, additive = false) {
    this.marqueeState = {
      startPoint: { ...point },
      currentPoint: { ...point },
      startWorld: { ...worldPoint },
      currentWorld: { ...worldPoint },
      additive: Boolean(additive),
      active: false
    };
    this.hideMarqueeOverlay();
    this.hud.setMetric("marquee", `pending${additive ? " additive" : ""}`);
    this.updateCanvasCursor();
  }

  updateMarquee(point, worldPoint) {
    if (!this.marqueeState) return;
    this.marqueeState.currentPoint = { ...point };
    this.marqueeState.currentWorld = { ...worldPoint };
    const dx = point.x - this.marqueeState.startPoint.x;
    const dy = point.y - this.marqueeState.startPoint.y;
    if (!this.marqueeState.active && dx * dx + dy * dy >= this.dragThresholdPx * this.dragThresholdPx) {
      this.marqueeState.active = true;
      this.canvas.classList.add("marquee-selecting");
    }
    if (!this.marqueeState.active) return;
    this.updateMarqueeOverlay();
    this.hud.setMetric("marquee", `${Math.round(Math.abs(dx))} x ${Math.round(Math.abs(dy))} px${this.marqueeState.additive ? " additive" : ""}`);
    this.scheduleRender();
  }

  updateMarqueeOverlay() {
    if (!this.marqueeElement || !this.marqueeState?.active) return;
    const rect = screenRectFromPoints(this.marqueeState.startPoint, this.marqueeState.currentPoint);
    this.marqueeElement.classList.remove("hidden");
    this.marqueeElement.style.left = `${rect.x}px`;
    this.marqueeElement.style.top = `${rect.y}px`;
    this.marqueeElement.style.width = `${rect.width}px`;
    this.marqueeElement.style.height = `${rect.height}px`;
  }

  hideMarqueeOverlay() {
    if (!this.marqueeElement) return;
    this.marqueeElement.classList.add("hidden");
    this.marqueeElement.style.left = "0px";
    this.marqueeElement.style.top = "0px";
    this.marqueeElement.style.width = "0px";
    this.marqueeElement.style.height = "0px";
    this.canvas?.classList.remove("marquee-selecting");
  }

  cancelMarquee(reason = "cancelled", { updateCursor = true, render = true } = {}) {
    if (!this.marqueeState) return false;
    this.marqueeState = null;
    this.hideMarqueeOverlay();
    this.hud?.setMetric("marquee", `cancelled: ${reason}`);
    if (updateCursor) this.updateCanvasCursor();
    if (render) this.scheduleRender();
    return true;
  }

  capturePointer(pointerId) {
    try {
      this.canvas.setPointerCapture(pointerId);
    } catch (error) {
      this.hud?.setMetric("pointer capture", "failed");
    }
  }

  beginPendingDrag(point, worldPoint, event = null, requestedIds = [...this.scene.selectedIds]) {
    if (!requestedIds.length) return;
    const selectedIds = this.draggableSelectedIds(requestedIds);
    if (!selectedIds.length) {
      this.lastLockAction = `movement rejected ${requestedIds.length} locked`;
      this.recordLockedPlacementDiagnostics("locked movement rejected", requestedIds);
      this.updatePlacementDebugHud("locked movement rejected");
      this.hud.setMetric("drag pending", "blocked by lock");
      this.updateInteractionHud("locked");
      this.updateCanvasCursor();
      this.scheduleRender();
      return;
    }
    if (selectedIds.length !== requestedIds.length) {
      this.lastLockAction = `movement filtered ${requestedIds.length - selectedIds.length} locked`;
      this.recordLockedPlacementDiagnostics("locked selection filtered", requestedIds.filter(id => !selectedIds.includes(id)));
    }
    this.pendingDrag = {
      startPoint: { ...point },
      startWorld: { ...worldPoint },
      startClient: {
        clientX: Number.isFinite(Number(event?.clientX)) ? Number(event.clientX) : point.x,
        clientY: Number.isFinite(Number(event?.clientY)) ? Number(event.clientY) : point.y
      },
      selectedIds
    };
    this.hud.setMetric("drag pending", `${selectedIds.length} object${selectedIds.length === 1 ? "" : "s"}`);
    this.updateInteractionHud("select");
    this.updateCanvasCursor();
    this.scheduleRender();
  }

  handleCanvasObjectPointerDown(hit, point, world, event, additiveSelection = false) {
    const device = hit?.device;
    if (!device || !isCanvasObjectKind(device)) return false;
    const wasSelected = this.scene.selectedIds.has(device.id);
    this.clearHoverState("canvas-object-select", { render: false });
    if (additiveSelection) {
      this.scene.toggleSelection(device.id);
      this.updateSelectionHud();
      this.updateInteractionHud("canvas-object-selection-toggle", hit);
      this.scheduleRender();
      return true;
    }
    if (!wasSelected) this.scene.selectOnly(device.id);
    this.updateSelectionHud();
    this.updateInteractionHud("canvas-object-select", hit);
    if (device.kind === "comment") {
      if ((hit.part === "body" || hit.part === "arrow") && !this.deviceMovementLocked(device)) {
        this.beginCommentBoxDrag(hit, point, world, event);
      } else {
        this.scheduleRender();
      }
      return true;
    }
    if (!this.deviceMovementLocked(device)) this.beginPendingDrag(point, world, event);
    else {
      this.hud?.setMetric("drag pending", "blocked by lock");
      this.scheduleRender();
    }
    return true;
  }

  beginCommentBoxDrag(hit, screenPoint, worldPoint, event = null) {
    const device = hit?.device;
    const sourceId = String(device?.sourceId || device?.id || "");
    const raw = this.rawSceneObjectSnapshot("comment", sourceId);
    if (!device || !raw?.objectData) return false;
    const box = commentRawBox(raw.objectData);
    const moveAnchor = hit.part === "arrow";
    const origin = moveAnchor ? commentRawAnchor(raw.objectData) : box;
    this.commentBoxDrag = {
      deviceId: device.id,
      sourceId,
      kind: "comment",
      moveAnchor,
      beforeRaw: raw.objectData,
      currentRaw: deepClone(raw.objectData),
      index: raw.index,
      offsetX: Number(worldPoint?.x || 0) - origin.x,
      offsetY: Number(worldPoint?.y || 0) - origin.y,
      startScreen: screenPoint ? { ...screenPoint } : null,
      startWorld: worldPoint ? { ...worldPoint } : null,
      moved: false
    };
    this.canvas.classList.add("dragging");
    this.updateCanvasCursor();
    this.scheduleRender();
    return true;
  }

  updateCommentBoxDrag(worldPoint) {
    const session = this.commentBoxDrag;
    if (!session || !worldPoint) return false;
    const next = deepClone(session.currentRaw || session.beforeRaw || {});
    const nextX = Math.round(Number(worldPoint.x || 0) - session.offsetX);
    const nextY = Math.round(Number(worldPoint.y || 0) - session.offsetY);
    const origin = session.moveAnchor ? commentRawAnchor(next) : next;
    if (Math.abs((Number(origin.x) || 0) - nextX) < 0.001 && Math.abs((Number(origin.y) || 0) - nextY) < 0.001) {
      return false;
    }
    if (session.moveAnchor) {
      if (next.anchor || !("anchorX" in next && "anchorY" in next)) next.anchor = { ...next.anchor, x: nextX, y: nextY };
      if ("anchorX" in next) next.anchorX = nextX;
      if ("anchorY" in next) next.anchorY = nextY;
    } else {
      next.x = nextX;
      next.y = nextY;
      preserveCommentRawAnchor(next, session.beforeRaw);
    }
    session.currentRaw = next;
    session.moved = true;
    this.replaceCanvasObjectSceneFromRaw("comment", next, {
      index: session.index,
      mutateProduction: false,
      select: false,
      label: "comment box drag"
    });
    return true;
  }

  completeCommentBoxDrag() {
    const session = this.commentBoxDrag;
    if (!session) return false;
    this.commentBoxDrag = null;
    this.canvas.classList.remove("dragging");
    this.updateCanvasCursor();
    if (!session.moved || !rawCanvasObjectsDiffer(session.beforeRaw, session.currentRaw)) {
      this.replaceCanvasObjectSceneFromRaw("comment", session.beforeRaw, {
        index: session.index,
        mutateProduction: false,
        select: true,
        label: "comment box drag noop"
      });
      this.updateInteractionHud("idle");
      return false;
    }
    this.commitCanvasObjectSnapshot("comment", session.beforeRaw, session.currentRaw, {
      index: session.index,
      label: session.moveAnchor ? "move comment arrow" : "move comment box",
      select: true
    });
    this.hud?.setMetric("comment anchor", formatDebugPoint(commentRawAnchor(session.currentRaw)));
    this.updateInteractionHud("idle");
    return true;
  }

  beginDrag(worldPoint, selectedIds = this.scene.selectedIds, meta = {}) {
    const start = performance.now();
    const requestedIds = [...selectedIds];
    const draggableIds = this.draggableSelectedIds(requestedIds);
    if (!draggableIds.length) {
      this.lastLockAction = `drag rejected ${requestedIds.length} locked`;
      this.recordLockedPlacementDiagnostics("locked drag rejected", requestedIds);
      this.updatePlacementDebugHud("locked drag rejected");
      this.hud.setMetric("dragStart", "blocked by lock");
      this.canvas.classList.remove("dragging");
      this.updateCanvasCursor();
      this.scheduleRender();
      return;
    }
    const clearedWireEditSelection = this.scene.selectedWireIds.size
      || this.scene.selectedConnectorKeys.size
      || this.scene.selectedRoutePointKeys.size
      || this.scene.selectedJumpLinkId;
    this.scene.selectedWireIds.clear();
    this.scene.selectedConnectorKeys.clear();
    this.scene.selectedRoutePointKeys.clear();
    this.scene.clearSelectedJumpLink?.();
    const followers = attachedJumpIdsForDevices(this.mutations?.root, draggableIds)
      .filter(id => !draggableIds.includes(id) && !this.deviceMovementLocked(this.scene.getDevice(id)));
    this.dragSession = new DragSession({
      scene: this.scene,
      selectedIds: [...draggableIds, ...followers],
      startWorld: worldPoint,
      startPoint: meta.startPoint || null,
      startClient: meta.startClient || null,
      enableSnapping: true,
      snapMode: this.debugSnapMode
    });
    const totalMs = performance.now() - start;
    this.hud.setMetric("dragStart", `${totalMs.toFixed(2)} ms`);
    this.hud.setMetric("affectedLookup", `${this.dragSession.affectedWireLookupMs.toFixed(3)} ms`);
    this.hud.setMetric("object snap", this.objectSnappingEnabled() ? this.objectSnapHudText(this.dragSession) : "SNAP OFF");
    this.updateObjectSnapDebugHud();
    this.updatePlacementDebugHud("drag start");
    this.canvas.classList.add("dragging");
    this.updateCanvasCursor();
    if (clearedWireEditSelection) this.updateSelectionHud();
    this.captureDebugDragTrace();
    this.scheduleRender();
  }

  draggableSelectedIds(ids = []) {
    return uniqueItems([...ids].map(id => String(id || "")).filter(Boolean))
      .filter(id => {
        const device = this.scene.getDevice(id);
        return Boolean(device && !this.deviceMovementLocked(device));
      });
  }

  jumpAttachmentDeviceId(jumpId) {
    return eligibleDeviceForJump(this.mutations?.root, String(jumpId || ""));
  }

  jumpAttachmentStatus(jumpId) {
    const deviceIds = directDeviceIdsForJump(this.mutations?.root, String(jumpId || ""));
    return { deviceId: deviceIds.length === 1 ? deviceIds[0] : "", ambiguous: deviceIds.length > 1 };
  }

  jumpAttachmentSnapshot() {
    return this.mutations?.jumpAttachmentSnapshot() || [];
  }

  applyJumpAttachmentSnapshot(states, { notify = true } = {}) {
    const count = this.mutations?.setJumpAttachments(states) || 0;
    for (const { id } of states || []) {
      const sceneNode = this.scene.getDevice(id);
      const raw = this.mutations?.jumpNodeById.get(id)?.item;
      if (sceneNode && raw) sceneNode.attachedDeviceId = raw.attachedDeviceId || "";
    }
    if (notify) this.updateSelectionHud();
    return { mutationMs: 0, changed: count };
  }

  reconcileJumpAttachments(ids) {
    const after = this.mutations?.reconcileJumpAttachments(ids) || [];
    this.applyJumpAttachmentSnapshot(after, { notify: false });
    return after;
  }

  commitJumpAttachments(jumpIds, enabled) {
    if (!this.ready) return false;
    const ids = [...new Set(jumpIds.map(String))];
    const before = this.jumpAttachmentSnapshot();
    const updates = ids.map(id => ({ id, attachedDeviceId: enabled ? this.jumpAttachmentDeviceId(id) : "" }))
      .filter(entry => this.jumpAttachmentDeviceId(entry.id));
    if (!updates.length) return false;
    this.beginProductionCommit(enabled ? "attach Jump Nodes" : "detach Jump Nodes");
    this.applyJumpAttachmentSnapshot(updates);
    const after = this.jumpAttachmentSnapshot();
    this.recordCommand(jumpAttachmentCommand(before, after));
    this.markCommitted(enabled ? "attach Jump Nodes" : "detach Jump Nodes", 0);
    return true;
  }

  commitDeviceAutoAttach(deviceId, enabled) {
    if (!this.ready) return false;
    const id = String(deviceId || "");
    const device = this.mutations?.deviceById.get(id)?.item;
    if (!device || Boolean(device.autoAttachJumpNodes) === Boolean(enabled)) return false;
    const before = this.jumpAttachmentSnapshot();
    const oldValue = Boolean(device.autoAttachJumpNodes);
    this.beginProductionCommit("auto-attach Jump Nodes");
    this.applyDeviceAutoAttach(id, enabled);
    const after = this.jumpAttachmentSnapshot();
    this.recordCommand({
      type: "DeviceAutoAttachJumpNodesCommand",
      affectedIds: [id],
      undo: bridge => {
        bridge.applyDeviceAutoAttach(id, oldValue, { notify: false });
        return bridge.applyJumpAttachmentSnapshot(before, { notify: false });
      },
      redo: bridge => {
        bridge.applyDeviceAutoAttach(id, enabled, { notify: false });
        return bridge.applyJumpAttachmentSnapshot(after, { notify: false });
      }
    });
    this.markCommitted("auto-attach Jump Nodes", 0);
    return true;
  }

  applyDeviceAutoAttach(deviceId, enabled, { notify = true } = {}) {
    this.mutations?.setDeviceAutoAttach(deviceId, enabled);
    const sceneDevice = this.scene.getDevice(deviceId);
    if (sceneDevice) sceneDevice.autoAttachJumpNodes = Boolean(enabled);
    this.applyJumpAttachmentSnapshot(this.jumpAttachmentSnapshot(), { notify });
    return { mutationMs: 0 };
  }

  deviceMovementLocked(device) {
    if (!device) return false;
    if (!layerEditable(device)) return true;
    if (device.locked) return true;
    const rackId = this.scene.deviceRackId(device);
    return Boolean(rackId && this.scene.getRack(rackId)?.locked);
  }

  recordLockedPlacementDiagnostics(action, ids = []) {
    const lockedIds = uniqueItems((ids || [])
      .map(id => String(id || ""))
      .filter(id => {
        const device = this.scene.getDevice(id);
        return Boolean(device && this.deviceMovementLocked(device));
      }));
    this.lastPlacementDiagnostics = {
      feature: DEVICE_PLACEMENT_FEATURE_LABEL,
      placementMode: "lock",
      lockAction: action,
      lockedIds,
      movingIds: [],
      initialOverlapIds: [],
      initialOverlapArea: 0,
      rawDx: 0,
      rawDy: 0,
      snappedDx: 0,
      snappedDy: 0,
      finalDx: 0,
      finalDy: 0,
      candidateCount: 0,
      collidingIds: [],
      collisionCount: 0,
      overlapAmount: 0,
      allowedOverlap: 0,
      currentOverlapArea: 0,
      candidateOverlapArea: 0,
      movementReducingOverlap: false,
      duplicateOverlapExceptionActive: false,
      snapActive: false,
      snapRejected: false,
      searchAttempts: 0
    };
    this.lastLockAction = action;
  }

  hitTestPreciseCanvasObject(world, tolerance = this.hitToleranceWorld(), options = {}) {
    const allowedKinds = Array.isArray(options.kinds) && options.kinds.length
      ? new Set(options.kinds.map(kind => canonicalEngineObjectKind(kind)))
      : null;
    const start = performance.now();
    const hits = this.scene?.spatialIndex?.queryPoint?.(world) || [];
    let result = null;
    for (let index = hits.length - 1; index >= 0; index -= 1) {
      const device = hits[index]?.payload?.device;
      if (!layerEditable(device) || !isCanvasObjectKind(device)) continue;
      if (this.scene.meta.projectLayers?.length && (hitTestDevice(this.scene,world).device?.layerOrder || 0) > (device.layerOrder || 0)) continue;
      if (device.visual?.referenceImage) { const top=hitTestDevice(this.scene,world).device;if(top && top.id!==device.id)continue; }
      const kind = canonicalEngineObjectKind(device);
      if (allowedKinds && !allowedKinds.has(kind)) continue;
      const precise = preciseCanvasObjectHit(device, world, tolerance);
      if (!precise) continue;
      result = { device, ...precise };
      break;
    }
    return {
      device: result?.device || null,
      part: result?.part || "",
      distance: result?.distance ?? Infinity,
      candidates: hits.length,
      ms: performance.now() - start
    };
  }

  hitTestCanvasObjectResizeHandle(world) {
    if (!world || !this.scene.selectedIds.size) return null;
    const tolerance = this.hitToleranceWorld(14);
    const selectedIds = [...this.scene.selectedIds].reverse();
    let best = null;
    selectedIds.forEach(id => {
      const device = this.scene.getDevice(id);
      if (!device || !isCanvasObjectKind(device)) return;
      canvasObjectResizeHandles(device).forEach(handle => {
        const dx = world.x - handle.x;
        const dy = world.y - handle.y;
        const distance = Math.hypot(dx, dy);
        if (distance > tolerance) return;
        if (!best || distance < best.distance) {
          best = { device, handle: handle.handle, point: { x: handle.x, y: handle.y }, distance };
        }
      });
    });
    return best;
  }

  beginCanvasObjectResize(hit, screenPoint, worldPoint) {
    const device = hit?.device;
    if (!device || !isCanvasObjectKind(device)) return false;
    if (this.deviceMovementLocked(device)) return false;
    const sourceId = String(device.sourceId || device.id);
    const raw = device.kind === "comment" ? this.rawSceneObjectSnapshot("comment", sourceId) : null;
    const before = raw?.objectData ? commentRawBox(raw.objectData) : canvasObjectGeometryState(device);
    const fixed = oppositeResizeAnchor(before, hit.handle);
    const aspect = canvasObjectResizeAspect(device, before);
    this.resizeSession = {
      deviceId: device.id,
      kind: device.kind,
      sourceId,
      handle: hit.handle,
      fixed,
      startScreen: screenPoint ? { ...screenPoint } : null,
      startWorld: worldPoint ? { ...worldPoint } : null,
      before,
      beforeRaw: raw?.objectData || null,
      currentRaw: raw?.objectData ? deepClone(raw.objectData) : null,
      index: Number.isInteger(raw?.index) ? raw.index : null,
      affectedWireIds: [...this.scene.affectedWireIdsForObjects([device.id])],
      aspectLocked: device.kind === "title-block" || isLedSurfaceKind(device),
      aspect,
      aspectMode: isLedSurfaceKind(device) ? "contain" : "scale",
      minSize: canvasObjectMinSize(device),
      moved: false
    };
    this.canvas.classList.add("dragging", "resizing");
    this.updateCanvasCursor();
    return true;
  }

  updateCanvasObjectResize(worldPoint) {
    const session = this.resizeSession;
    if (!session || !worldPoint) return false;
    const rect = resizeRectForPointer(session, worldPoint);
    if (session.kind === "comment" && session.currentRaw) {
      const next = deepClone(session.currentRaw);
      next.x = Math.round(rect.x);
      next.y = Math.round(rect.y);
      next.width = Math.max(80, Math.round(rect.width));
      next.height = Math.max(46, Math.round(rect.height));
      preserveCommentRawAnchor(next, session.beforeRaw);
      if (!rawCanvasObjectsDiffer(session.currentRaw, next)) return false;
      session.currentRaw = next;
      session.moved = true;
      const result = this.replaceCanvasObjectSceneFromRaw("comment", next, {
        index: session.index,
        mutateProduction: false,
        select: false,
        label: "comment resize"
      });
      return Boolean(result.device);
    }
    const moved = this.scene.resizeCanvasObject(session.deviceId, rect, { refreshIndexes: false });
    if (moved?.moved) session.moved = true;
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds: [session.deviceId],
      wireIds: session.affectedWireIds,
      refreshCableHops: false
    });
    this.lastDirtyDeviceIds = new Set([session.deviceId]);
    this.lastDirtyWireIds = new Set(session.affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.recordDirtyVisualMetrics(dirtyStats, "canvas object resize");
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.hud.setMetric("dirty counts", `${dirtyStats.dirtyDevices} dev / ${dirtyStats.dirtyWires} wires`);
    return true;
  }

  completeCanvasObjectResize() {
    const session = this.resizeSession;
    if (!session) return false;
    const start = performance.now();
    if (session.kind === "comment" && session.beforeRaw) {
      this.resizeSession = null;
      this.canvas.classList.remove("dragging", "resizing");
      this.clearHoverState("resize-complete", { render: false });
      this.updateCanvasCursor();
      if (!session.moved || !rawCanvasObjectsDiffer(session.beforeRaw, session.currentRaw)) {
        this.replaceCanvasObjectSceneFromRaw("comment", session.beforeRaw, {
          index: session.index,
          mutateProduction: false,
          select: true,
          label: "resize comment noop"
        });
        this.updateInteractionHud("idle");
        return false;
      }
      this.commitCanvasObjectSnapshot("comment", session.beforeRaw, session.currentRaw, {
        index: session.index,
        label: "resize comment",
        select: true
      });
      this.hud.setMetric("resize commit", `${(performance.now() - start).toFixed(2)} ms`);
      return true;
    }
    const device = this.scene.getDevice(session.deviceId);
    if (!device || !session.moved) {
      this.cancelCanvasObjectResize("resize noop");
      return false;
    }
    const after = canvasObjectGeometryState(device);
    this.scene.refreshMovedDeviceIndexes([session.deviceId], session.affectedWireIds);
    this.beginProductionCommit(`resize ${session.kind}`);
    const mutationMs = this.mutations?.commitDevicePositions(this.scene, [session.deviceId]) || 0;
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds: [session.deviceId],
      wireIds: session.affectedWireIds
    });
    this.lastDirtyDeviceIds = new Set([session.deviceId]);
    this.lastDirtyWireIds = new Set(session.affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.resizeSession = null;
    this.canvas.classList.remove("dragging", "resizing");
    this.clearHoverState("resize-complete", { render: false });
    this.updateCanvasCursor();
    this.recordDirtyVisualMetrics(dirtyStats, "resize final");
    this.markCommitted(`resize ${after.kind}`, mutationMs);
    this.recordCommand(resizeCanvasObjectCommand(session.before, after));
    this.updateSelectionHud();
    this.updateInteractionHud("idle");
    this.hud.setMetric("resize commit", `${(performance.now() - start).toFixed(2)} ms`);
    return true;
  }

  cancelCanvasObjectResize(reason = "cancelled") {
    const session = this.resizeSession;
    if (!session) return false;
    if (session.kind === "comment" && session.beforeRaw) {
      this.replaceCanvasObjectSceneFromRaw("comment", session.beforeRaw, {
        index: session.index,
        mutateProduction: false,
        select: true,
        label: `resize cancel ${reason}`
      });
    } else {
      this.applyCanvasObjectGeometry(session.before, { commit: false, label: `resize cancel ${reason}` });
    }
    this.resizeSession = null;
    this.canvas?.classList.remove("dragging", "resizing");
    this.updateCanvasCursor();
    return true;
  }

  captureDebugDragTrace() {
    if (!this.debugLayerMode || !this.dragSession) return;
    const hoveredWireId = this.hoverState.wire?.wire?.id || "";
    this.renderer.captureDragLayerTrace(this.scene, this.camera, this.dragSession, this.renderOptions, {
      selectedWireIds: this.scene.selectedWireIds,
      hoveredWireId
    });
    this.updateLayerDebugPanel();
  }

  snapDebugVisualState() {
    if (!this.debugSnapVisual || !this.dragSession?.snapSession?.startRect) return null;
    const startRect = this.dragSession.snapSession.startRect;
    return {
      pointerWorld: this.dragSession.lastWorldPoint ? { ...this.dragSession.lastWorldPoint } : null,
      rawRect: offsetDebugRect(startRect, this.dragSession.preSnapDx, this.dragSession.preSnapDy),
      finalRect: offsetDebugRect(startRect, this.dragSession.dx, this.dragSession.dy)
    };
  }

  captureSnapTraceFrame(event, point, worldPoint) {
    if (!this.debugObjectSnapping || !this.dragSession) return null;
    const trace = ensureSnapTraceBuffer({
      bridgeVersion: BRIDGE_VERSION,
      feature: BRIDGE_FEATURE_LABEL,
      snapMode: this.debugSnapMode
    });
    const dragSession = this.dragSession;
    const firstId = dragSession.selectedIds[0] || "";
    const device = firstId ? this.scene.getDevice(firstId) : null;
    const startPosition = firstId ? dragSession.startPositions.get(firstId) : null;
    const offset = firstId ? dragSession.offsetMap().get(firstId) : null;
    const snapDebug = dragSession.snapDiagnostics?.debug || {};
    const guides = dragSession.snapGuides || null;
    const predictedWorld = startPosition && offset
      ? { x: startPosition.x + offset.dx, y: startPosition.y + offset.dy }
      : null;
    const predictedScreen = predictedWorld ? worldToScreen(this.camera, predictedWorld) : null;
    const measure = guides?.measure || null;
    const bestX = snapDebug.bestX || null;
    const bestY = snapDebug.bestY || null;
    const entry = {
      frame: ++this.snapTraceFrame,
      timestamp: performance.now(),
      pointer: {
        clientX: Number.isFinite(Number(event?.clientX)) ? Number(event.clientX) : null,
        clientY: Number.isFinite(Number(event?.clientY)) ? Number(event.clientY) : null,
        canvasX: Number(point?.x || 0),
        canvasY: Number(point?.y || 0),
        worldX: Number(worldPoint?.x || 0),
        worldY: Number(worldPoint?.y || 0)
      },
      dragStart: {
        clientX: dragSession.startClient?.clientX ?? null,
        clientY: dragSession.startClient?.clientY ?? null,
        worldX: Number(dragSession.startWorld?.x || 0),
        worldY: Number(dragSession.startWorld?.y || 0)
      },
      drag: {
        rawDx: Number(dragSession.rawDx || 0),
        rawDy: Number(dragSession.rawDy || 0),
        axisLock: dragSession.axisLock || null,
        preSnapDx: Number(dragSession.preSnapDx || 0),
        preSnapDy: Number(dragSession.preSnapDy || 0)
      },
      snap: {
        enabled: this.objectSnappingEnabled(),
        mode: this.debugSnapMode,
        candidateCount: Number(dragSession.snapCandidateCount || 0),
        targetCount: Number(dragSession.snapTargetCount || 0),
        xActive: Boolean(bestX),
        yActive: Boolean(bestY),
        xSource: bestX?.source || null,
        ySource: bestY?.source || null,
        xTargetId: bestX?.targetId || null,
        yTargetId: bestY?.targetId || null,
        xDiff: bestX?.diff ?? null,
        yDiff: bestY?.diff ?? null,
        correctionX: Number(snapDebug.correctionX || 0),
        correctionY: Number(snapDebug.correctionY || 0),
        spacingDistanceX: bestX?.source === "spacing" ? bestX.distance : null,
        spacingDistanceY: bestY?.source === "spacing" ? bestY.distance : null,
        startRect: snapDebug.startRect || null,
        rawRect: snapDebug.rawRect || null,
        snappedRect: snapDebug.snappedRect || null,
        xTargetRect: bestX?.targetRect || null,
        yTargetRect: bestY?.targetRect || null,
        rawGuides: snapDebug.guides || null,
        initialSpacingLocks: Number(snapDebug.initialSpacingLocks || 0),
        suppressedInitialSpacing: Number(snapDebug.suppressedInitialSpacing || 0)
      },
      result: {
        finalDx: Number(dragSession.dx || 0),
        finalDy: Number(dragSession.dy || 0)
      },
      render: {
        selectedId: firstId,
        offsetDx: Number(offset?.dx || 0),
        offsetDy: Number(offset?.dy || 0),
        objectWorldX: Number(device?.x || startPosition?.x || 0),
        objectWorldY: Number(device?.y || startPosition?.y || 0),
        predictedRenderedWorldX: predictedWorld?.x ?? null,
        predictedRenderedWorldY: predictedWorld?.y ?? null,
        predictedRenderedScreenX: predictedScreen?.x ?? null,
        predictedRenderedScreenY: predictedScreen?.y ?? null
      },
      guides: {
        count: (guides?.edgeX ? 1 : 0)
          + (guides?.edgeY ? 1 : 0)
          + (guides?.measure ? 1 : 0)
          + (isEngineGuideCoordinate(guides?.x) && !guides?.edgeX ? 1 : 0)
          + (isEngineGuideCoordinate(guides?.y) && !guides?.edgeY ? 1 : 0),
        allowViewportFallback: guides?.allowViewportFallback ?? null,
        x: isEngineGuideCoordinate(guides?.x) ? guides.x : null,
        y: isEngineGuideCoordinate(guides?.y) ? guides.y : null,
        edgeX: guides?.edgeX ? { ...guides.edgeX } : null,
        edgeY: guides?.edgeY ? { ...guides.edgeY } : null,
        measure: measure ? {
          axis: measure.axis || null,
          distance: measure.distance ?? null,
          x: measure.x ?? null,
          y: measure.y ?? null,
          x1: measure.x1 ?? null,
          x2: measure.x2 ?? null,
          y1: measure.y1 ?? null,
          y2: measure.y2 ?? null
        } : null
      }
    };
    trace.push(entry);
    this.hud?.setMetric("snap trace", `${trace.frames.length}/${trace.max} frames / ${this.debugSnapMode}`);
    return entry;
  }

  routePointHandleIsEditable(routePoint) {
    if (!routePoint?.wire) return false;
    const wireId = routePoint.wire.id;
    const pointKey = `${wireId}:${routePoint.pointIndex}`;
    return this.scene.selectedWireIds.has(wireId)
      || this.scene.selectedRoutePointKeys.has(pointKey)
      || this.routePointDrag?.wireId === wireId
      || this.wireSegmentDrag?.wireId === wireId;
  }

  hitTestEditableRoutePoint(world, tolerance) {
    return hitTestRoutePoint(this.scene, world, tolerance, point => this.routePointHandleIsEditable(point));
  }

  beginRoutePointDrag(routePoint, screenPoint = null, worldPoint = null, { toggleSelectionOnClick = false } = {}) {
    this.routePointDrag = {
      wireId: routePoint.wire.id,
      sourcePointIndex: routePoint.pointIndex,
      pointIndex: routePoint.pointIndex,
      beforePoints: cloneRoutePoints(routePoint.wire.routePoints),
      beforeRouteState: wireRouteState(routePoint.wire),
      startScreen: screenPoint ? { ...screenPoint } : null,
      startWorld: worldPoint ? { ...worldPoint } : null,
      toggleSelectionOnClick,
      moved: false,
    };
    this.canvas.classList.add("dragging");
    this.updateCanvasCursor();
    return "point";
  }

  beginWireSegmentDrag(wireHit, screenPoint, worldPoint, { toggleSelectionOnClick = false } = {}) {
    const hit = wireHit?.wire?.wire ? wireHit.wire : wireHit;
    const wire = hit?.wire || wireHit?.wire;
    const segmentIndex = Number.isFinite(Number(hit?.segmentIndex))
      ? Number(hit.segmentIndex)
      : Number(wireHit?.segmentIndex);
    if (!wire || wire.routeStyle !== "orthogonal") return false;
    const info = this.scene.orthogonalSegmentInfo(wire.id, segmentIndex);
    this.hud?.setMetric("segment hit", info.draggable
      ? `${wire.id}:${info.segmentIndex} ${info.orientation}`
      : `${wire.id}:${segmentIndex} blocked ${info.reason || "unknown"}`);
    if (!info.draggable) return false;
    this.clearHoverState("wire-segment-drag", { render: false });
    if (!toggleSelectionOnClick) this.scene.selectWireOnly(wire.id);
    this.wireSegmentDrag = {
      wireId: wire.id,
      segmentIndex: info.segmentIndex,
      orientation: info.orientation,
      startScreen: { ...screenPoint },
      startWorld: { ...worldPoint },
      toggleSelectionOnClick,
      originalFixed: info.fixed,
      currentFixed: info.fixed,
      segmentInfo: {
        ...info,
        full: Array.isArray(info.full) ? info.full.map(point => ({ ...point })) : [],
        a: info.a ? { ...info.a } : null,
        b: info.b ? { ...info.b } : null,
      },
      endpointTargets: [this.scene.endpointForWire(wire, "from"), this.scene.endpointForWire(wire, "to")]
        .map(endpoint => info.orientation === "h" ? endpoint.y : endpoint.x),
      snapTargets: this.scene.orthogonalSegmentSnapTargetsForDrag(wire.id),
      lastSnap: null,
      beforePoints: cloneRoutePoints(wire.routePoints),
      beforeRouteState: wireRouteState(wire),
      moved: false
    };
    this.canvas.classList.add("dragging");
    this.updateCanvasCursor();
    return true;
  }

  startAdditiveWireDrag(drag, point) {
    // A Shift press on a route can still be a selection click until it moves.
    if (Math.hypot(point.x - drag.startScreen.x, point.y - drag.startScreen.y) < this.dragThresholdPx) return false;
    drag.toggleSelectionOnClick = false;
    if (drag.sourcePointIndex != null) this.scene.selectRoutePointOnly(drag.wireId, drag.sourcePointIndex);
    else this.scene.selectWireOnly(drag.wireId);
    this.updateSelectionHud();
    return true;
  }

  objectSnappingEnabled() {
    if (this.debugSnapMode === "off") return false;
    if (typeof this.api.getObjectSnapping === "function") {
      return this.api.getObjectSnapping() !== false;
    }
    return true;
  }

  objectSnapHudText(dragSession = this.dragSession) {
    if (!dragSession) return "idle";
    const diagnostics = dragSession.snapDiagnostics || {};
    const ready = diagnostics.startRectReady === false ? "no moving rect" : "ready";
    const source = diagnostics.candidateSource || "none";
    const snapped = diagnostics.lastSnapped ? "SNAPPED" : "free";
    const debug = diagnostics.debug;
    if (this.debugObjectSnapping && debug) {
      return `${this.debugSnapMode} / ${snapped} / ${ready} / raw ${formatSnapNumber(debug.rawDx)},${formatSnapNumber(debug.rawDy)} -> ${formatSnapNumber(debug.finalDx)},${formatSnapNumber(debug.finalDy)} / ${dragSession.snapCandidateCount}/${dragSession.snapTargetCount} candidates / ${source} / ${dragSession.snapMs.toFixed(3)} ms`;
    }
    return `${snapped} / ${ready} / ${dragSession.snapCandidateCount}/${dragSession.snapTargetCount} candidates / ${source} / ${dragSession.snapMs.toFixed(3)} ms`;
  }

  updateObjectSnapDebugHud() {
    if (!this.debugObjectSnapping || !this.hud) return;
    const debug = this.dragSession?.snapDiagnostics?.debug;
    this.hud.setMetric("snap mode", this.debugSnapMode);
    if (!debug) {
      this.hud.setMetric("snap raw", "-");
      this.hud.setMetric("snap final", "-");
      this.hud.setMetric("snap candidates", "-");
      this.hud.setMetric("snap x", "-");
      this.hud.setMetric("snap y", "-");
      this.hud.setMetric("snap guides", "-");
      return;
    }
    this.hud.setMetric("snap raw", `${formatSnapNumber(debug.rawDx)}, ${formatSnapNumber(debug.rawDy)}`);
    this.hud.setMetric("snap final", `${formatSnapNumber(debug.finalDx)}, ${formatSnapNumber(debug.finalDy)}`);
    this.hud.setMetric("snap correction", `${formatSnapNumber(debug.correctionX)}, ${formatSnapNumber(debug.correctionY)}`);
    this.hud.setMetric("snap candidates", `${debug.candidateCount || 0} via ${debug.candidateSource || "none"}`);
    this.hud.setMetric("snap x", snapDebugText(debug.bestX));
    this.hud.setMetric("snap y", snapDebugText(debug.bestY));
    this.hud.setMetric("snap guides", `${debug.guideCount || 0}${debug.measurement ? ` / ${debug.measurement}` : ""}`);
  }

  wirePreviewAppearance(connectorHit, originalWire = null) {
    let connector = connectorHit.connector;
    if (!originalWire && isJumpConnectorHit(connectorHit)) {
      const local = this.scene.jumpNodeRole(connectorHit.device.id);
      const info = jumpNodeConnectionInfo(this.scene, connectorHit.device.id);
      connector = local?.connector || this.scene.getConnector(info.deviceId, info.connectorId) || connector;
      originalWire = local?.localWire || this.scene.getWire(info.wireId);
    }
    const cableType = originalWire?.cableType || engineConnectorCompatibilityType(connector);
    const colorSegments = originalWire?.colorSegments?.length > 1
      ? originalWire.colorSegments
      : engineWireColorSegmentsForCable(cableType) || engineConnectorColorSegments(connector) || [];
    return {
      cableType,
      color: originalWire?.color || connector.color || engineConnectorColor(connector) || "#32b6ff",
      colorSegments: Object.freeze([...colorSegments])
    };
  }

  beginWireCreate(connectorHit, worldPoint, options = {}) {
    this.clearJumpMoveArm("wire-create-start", { updateHud: false });
    const routeStyle = this.currentWireRouteMode();
    const manual = this.currentWirePlacementMode?.() === "manual" && !options.multiLedSources?.length;
    const direction = manual && routeStyle === "orthogonal" && options.progressivePointer != null
      ? this.progressiveWireSocket(connectorHit, "from") : null;
    this.wireCreate = {
      from: connectorHit,
      pointerWorld: { ...worldPoint },
      target: null,
      compatibility: null,
      manual,
      routeStyle,
      ...(direction ? { progressive: { direction, pointerId: options.progressivePointer, active: false } } : {}),
      routePoints: [],
      multiLedSources: options.multiLedSources?.map(source => ({
        deviceId: source.deviceId,
        connectorId: source.connectorId
      })) || [],
      ...this.wirePreviewAppearance(connectorHit)
    };
    this.lastCompatibilityTargetKey = "";
    this.canvas.classList.add("dragging", "wire-creating");
    this.updateCanvasCursor();
  }

  updateWireCreationPointer(world, point) {
    const state = this.wireCreate;
    const gateway = !state.loomId && !state.progressive?.active
      ? hitTestLoom(this.scene, world, this.hitToleranceWorld()) : null;
    state.gatewayHover = gateway?.part === "sideA" || gateway?.part === "sideB" ? gateway : null;
    const connectorHit = hitTestConnector(this.scene, world, this.connectorHitToleranceWorld(), this.camera.zoom);
    const surfaceHit = connectorHit.connector ? { target: null, candidates: 0, ms: 0 }
      : hitTestLedSurfaceTarget(this.scene, world, state.from);
    state.pointerWorld = world;
    state.target = state.gatewayHover ? null : connectorHit.connector || surfaceHit.target;
    this.setHoverState({
      ...emptyHoverState(),
      connector: state.target,
      screenPoint: point,
      hitMs: connectorHit.ms + surfaceHit.ms,
      candidateCount: connectorHit.candidates + surfaceHit.candidates
    }, "wire-create");
    state.compatibility = this.currentWireCompatibility();
    this.recordCompatibilityHoverDiagnostic(state.compatibility);
    this.updateInteractionHud("wire-create", { ...connectorHit, connector: state.target });
  }

  progressiveWireSocket(hit, end) {
    if (!hit?.connector || hit.device?.visual?.adapterMapping?.branchCount || hit.device?.multiCoreIdentity ||
        isIntegratedCableType(engineConnectorCompatibilityType(hit.connector))) return null;
    return this.scene.orthogonalSocketDirection(wireEndpointPayloadForHit(hit, end), end);
  }

  lockProgressiveWireLeg(pointer) {
    const state = this.wireCreate;
    const { direction } = state.progressive;
    const from = this.scene.endpointForWire(wireEndpointPayloadForHit(state.from, "from"), "from");
    const tip = progressiveOrthogonalTip({ from, corners: state.routePoints, direction,
      pointer, zoom: this.camera.zoom, lock: true });
    if (tip === state.routePoints.at(-1) || !state.routePoints.length &&
        tip.x === Math.round(from.x) && tip.y === Math.round(from.y)) return false;
    state.routePoints.push(tip);
    state.pointerWorld = pointer;
    state.progressive.active = true;
    return true;
  }

  progressiveWireRoute(state, compatibility) {
    const wire = { ...wireEndpointPayloadForHit(state.from, "from"), ...wireEndpointPayloadForHit(state.target, "to") };
    const from = this.scene.endpointForWire(wire, "from");
    const corners = state.routePoints;
    const { active, direction } = state.progressive;
    let targetError = "";
    if (active && state.target && compatibility.valid) {
      const toDirection = this.progressiveWireSocket(state.target, "to");
      const ordinary = toDirection && !compatibility.cableAssembly && !isIntegratedCableType(compatibility.resolvedCableType);
      const sourceDirection = this.progressiveWireSocket(state.from, "from");
      const sourceUnchanged = sourceDirection?.x === direction.x && sourceDirection?.y === direction.y;
      const route = ordinary && sourceUnchanged && finishProgressiveOrthogonalRoute({
        from, corners, direction, to: this.scene.endpointForWire(wire, "to"), toDirection,
        bodies: [state.from.device, state.target.device]
      });
      if (route) return { ...route, manualRoute: true, canComplete: true };
      targetError = !sourceUnchanged ? "The source connector changed. Cancel and start again."
        : ordinary ? "No clear connector entry from the current bend." : "Choose an ordinary cable connector.";
    }
    const preview = previewProgressiveOrthogonalRoute({
      from, corners, direction, pointer: state.pointerWorld, zoom: this.camera.zoom
    });
    return { ...preview,
      routeStyle: "orthogonal", manualRoute: active, targetError };
  }

  beginPendingWireRewire(hit, endpoint, start, world, pointerId) {
    const pending = { hit, wireId: endpoint.wireId, end: endpoint.end, start, pointerId, timer: null };
    this.pendingWireRewire = pending;
    pending.timer = setTimeout(() => {
      if (this.pendingWireRewire === pending) this.activatePendingWireRewire(world);
    }, WIRE_REWIRE_HOLD_MS);
  }

  cancelPendingWireRewire() {
    const pending = this.pendingWireRewire;
    if (pending) clearTimeout(pending.timer);
    this.pendingWireRewire = null;
    return pending;
  }

  activatePendingWireRewire(world) {
    const pending = this.cancelPendingWireRewire();
    if (!pending || !this.ready || this.wireCreate) return false;
    const { hit, wireId, end, pointerId } = pending;
    const endpoint = this.scene.wireEndpointAtConnector(hit.device.id, hit.connector.id);
    if (endpoint?.wireId !== wireId || endpoint.end !== end) return false;
    if (!this.beginWireRewire(hit, endpoint, world, pointerId)) return false;
    this.clearHoverState("wire-rewire-start", { render: false });
    this.updateSelectionHud();
    this.updateInteractionHud("wire-rewire", { connector: hit });
    this.scheduleRender();
    return true;
  }

  beginWireRewire(detachedHit, endpoint, worldPoint, pointerId) {
    const wire = endpoint?.wire;
    if (!wire) return false;
    const fixedEnd = endpoint.otherEnd;
    const fixedHit = hitForSceneWireEndpoint(this.scene, wire, fixedEnd);
    if (!fixedHit) return false;
    const loomBreakout = wire.loomId
      ? this.scene.loomPlans.flatMap(plan => plan.breakouts || [])
        .find(item => String(item.externalWireId || item.wireId) === String(wire.id)
          && item.externalEnd === endpoint.end)
      : null;
    const loomGatewaySide = loomBreakout?.end === "A" ? "sideA"
      : loomBreakout?.end === "B" ? "sideB" : "";
    const loomRouteField = loomGatewaySide
      ? (wire.loomEntrySide === loomGatewaySide ? "loomEntryRoutePoints" : "loomExitRoutePoints")
      : "";
    const initialRoutePoints = loomRouteField ? wire[loomRouteField] : wire.routePoints;
    const previousSelection = {
      devices: [...this.scene.selectedIds],
      wires: [...this.scene.selectedWireIds],
      connectors: [...this.scene.selectedConnectorKeys],
      routePoints: [...this.scene.selectedRoutePointKeys],
      jumpLinkId: this.scene.selectedJumpLinkId || ""
    };
    this.clearJumpMoveArm("wire-rewire-start", { updateHud: false });
    this.scene.clearSelection();
    this.wireCreate = {
      from: fixedHit,
      pointerWorld: { ...worldPoint },
      target: null,
      compatibility: null,
      manual: Boolean(wire.manualRoute),
      routeStyle: wire.routeStyle,
      routePoints: (initialRoutePoints || []).map(point => ({ ...point })),
      ...this.wirePreviewAppearance(detachedHit, wire),
      rewire: {
        pointerId,
        wireId: wire.id,
        detachedSide: endpoint.end,
        detachedHit,
        fixedHit,
        originalWire: cloneWire(wire),
        originalConnection: this.mutations?.connectionDataForWire(wire.sourceId || wire.id),
        previousSelection,
        oldConnectorWireCount: this.scene.connectorExternalWireIds(detachedHit.device.id, detachedHit.connector.id).size,
        loomTail: loomBreakout && loomRouteField ? {
          loomId: wire.loomId,
          gatewayPoint: { ...loomBreakout.gatewayPoint },
          gatewaySide: loomGatewaySide,
          gatewayAtStart: Boolean(loomBreakout.gatewayAtStart),
          routeField: loomRouteField,
          originalRoutePoints: structuredClone(wire[loomRouteField] || [])
        } : null,
      }
    };
    if (this.wireCreate.rewire.loomTail) {
      this.wireCreate.loomId = wire.loomId;
      this.wireCreate.loomEntrySide = wire.loomEntrySide || "";
      this.wireCreate.loomTailRewire = this.wireCreate.rewire.loomTail;
      this.wireCreate.loomExitPoint = { ...this.wireCreate.loomTailRewire.gatewayPoint };
    }
    this.lastCompatibilityTargetKey = "";
    this.canvas.classList.add("dragging", "wire-creating", "wire-rewiring");
    this.updateCanvasCursor();
    this.recordRewireDiagnostic("start");
    return true;
  }

  currentWireRouteMode() {
    const mode = typeof window !== "undefined" ? window.__avDesignerWireRouting?.mode?.() : "";
    return mode === "orthogonal" ? "orthogonal" : "bezier";
  }

  currentWirePlacementMode() {
    return typeof window !== "undefined" && window.__avDesignerWireRouting?.placement?.() === "manual"
      ? "manual" : "auto";
  }

  enterWireLoomGateway(hit) {
    const state = this.wireCreate;
    const plan = this.scene.loomPlans.find(item => item.loomId === hit.loomId);
    if (!state || !plan || state.loomId) return false;
    const exit = hit.part === "sideA" ? plan.headB : plan.headA;
    const entryRoute = this.wireRouteForEndpoints(state.from.point, hit.point, state);
    state.loomId = hit.loomId;
    state.loomEntrySide = hit.part;
    state.loomEntryPoint = { ...hit.point };
    state.loomEntryRouteStyle = entryRoute.routeStyle;
    state.loomEntryRoutePoints = entryRoute.routePoints.map(point => ({ ...point }));
    state.routePoints = [];
    state.gatewayHover = null;
    state.loomExitPoint = { ...exit };
    state.target = null;
    this.scheduleRender();
    return true;
  }

  toggleLoomCreation() {
    this.cancelActiveInteraction("loom-tool-toggle", { updateHud: false });
    const enabled = !this.loomCreationActive;
    if (enabled) {
      this.api.cancelCanvasLayoutTool?.();
      this.api.setJumpNodeToolActive?.(false);
      this.canvasToolPointerActive = false;
      this.loomCreationActive = true;
      this.loomCreate = { sideA: null, routePoints: [], routeStyle: this.currentWireRouteMode(),
        pointerWorld: null, snapSession: null, snapOrigin: null, guides: null };
    } else this.deactivateLoomCreation("toggle");
    const button = globalThis.document?.getElementById("createCableLoom");
    button?.classList.toggle("active", enabled);
    button?.setAttribute("aria-pressed", String(enabled));
    this.updateCanvasCursor();
    this.scheduleRender();
    return this.loomCreationActive;
  }

  deactivateLoomCreation(reason = "cancelled", { render = true } = {}) {
    const wasActive = this.loomCreationActive || Boolean(this.loomCreate);
    this.loomCreationActive = false;
    this.loomCreate = null;
    this.setLoomJumpHover(null);
    const button = globalThis.document?.getElementById("createCableLoom");
    button?.classList.remove("active");
    button?.setAttribute("aria-pressed", "false");
    if (wasActive) this.hud?.setMetric("loom tool", reason);
    this.updateCanvasCursor();
    if (render) this.scheduleRender();
    return wasActive;
  }

  createLoomSnapSession(origin, { connector = false } = {}) {
    const size = connector ? JUMP_NODE_SIZE : 2;
    const point = { x: Number(origin?.x) || 0, y: Number(origin?.y) || 0 };
    return new ObjectSnapSession({
      scene: this.scene,
      startRect: { x: point.x - size / 2, y: point.y - size / 2, width: size, height: size },
      connectorSnapAnchor: connector ? point : null
    });
  }

  updateLoomCreationPointer(world, { endpoint = false, axisLockRequested = false } = {}) {
    if (!this.loomCreationActive || !this.loomCreate || !world) return null;
    const draft = this.loomCreate;
    const origin = draft.sideAPlaced
      ? (draft.routePoints.at(-1) || draft.sideA)
      : (draft.snapOrigin || world);
    const connector = !draft.sideAPlaced || endpoint;
    if (!draft.snapSession || draft.snapOrigin?.x !== origin.x || draft.snapOrigin?.y !== origin.y
      || draft.connectorSnap !== connector) {
      draft.snapOrigin = { x: origin.x, y: origin.y };
      draft.connectorSnap = connector;
      draft.snapSession = this.createLoomSnapSession(origin, { connector });
    }
    const axisLock = axisLockRequested
      ? dominantAxis(world.x - origin.x, world.y - origin.y) : null;
    const snap = draft.snapSession.snap({
      dx: world.x - origin.x, dy: world.y - origin.y, zoom: this.camera.zoom,
      axisLock, enabled: this.objectSnappingEnabled(), mode: this.debugSnapMode
    });
    const snapped = { x: origin.x + snap.dx, y: origin.y + snap.dy };
    if (draft.sideAPlaced && !draft.resumeLoomId) {
      draft.jumpHover = this.loomJumpHoverAt(world);
      this.setLoomJumpHover(draft.jumpHover);
      if (draft.jumpHover?.valid) Object.assign(snapped, draft.jumpHover.point);
    }
    draft.pointerWorld = snapped;
    draft.guides = snap.guides || null;
    if (!draft.sideAPlaced) draft.sideA = { ...snapped };
    this.hud?.setMetric("loom snap", `${snap.candidateCount || 0} candidates / ${draft.snapSession.targetCount} frozen`);
    return snapped;
  }

  createLoomDragSnapSession(loomId, part, pointIndex = -1, sectionIndex = null) {
    const loom = this.scene.looms.find(item => item.id === loomId);
    if (!loom) return null;
    if (part === "sideA" || part === "sideB") {
      const point = loom[part];
      return this.createLoomSnapSession(point, { connector: true });
    }
    if (part === "route-point") {
      const point = loom.routePoints?.[pointIndex];
      return point ? this.createLoomSnapSession(point) : null;
    }
    const plan = this.scene.loomPlans.find(item => item.loomId === loomId);
    const section = loom.jumpRouting && Number.isInteger(sectionIndex) ? plan?.visibleTrunkSections?.[sectionIndex] : null;
    const points = (section || [plan?.headA, plan?.headB, ...(plan?.trunk || []), ...(loom.routePoints || [])])
      .filter(point => Number.isFinite(point?.x) && Number.isFinite(point?.y));
    if (!points.length) return null;
    const xs = points.map(point => point.x), ys = points.map(point => point.y);
    const x = Math.min(...xs), y = Math.min(...ys);
    return new ObjectSnapSession({ scene: this.scene, selectedIds: [], startRect: {
      x, y, width: Math.max(1, Math.max(...xs) - x), height: Math.max(1, Math.max(...ys) - y)
    } });
  }

  snapLoomDrag(drag, world, shiftKey = false) {
    const rawDx = world.x - drag.startWorld.x;
    const rawDy = world.y - drag.startWorld.y;
    const axisLock = shiftKey ? dominantAxis(rawDx, rawDy) : null;
    const snapped = drag.snapSession?.snap({
      dx: axisLock === "y" ? 0 : rawDx,
      dy: axisLock === "x" ? 0 : rawDy,
      zoom: this.camera.zoom, axisLock,
      enabled: this.objectSnappingEnabled(), mode: this.debugSnapMode
    });
    drag.lastSnap = snapped || null;
    return { dx: snapped?.dx ?? (axisLock === "y" ? 0 : rawDx),
      dy: snapped?.dy ?? (axisLock === "x" ? 0 : rawDy) };
  }

  loomJumpHoverAt(world) {
    let best = null;
    for (const device of this.scene.devices) {
      if (!isJumpNodeDevice(device)) continue;
      const point = jumpNodeCenter(device), distance = Math.hypot(point.x - world.x, point.y - world.y);
      const retained = this.loomCreate?.jumpHover?.jumpId === device.id;
      const threshold = Math.max(16, 16 / this.camera.zoom) * (retained ? 1.25 : 1);
      if (distance > threshold || (best && best.distance <= distance)) continue;
      best = { jumpId: device.id, point, distance, ...loomJumpAttachmentCompatibility(this.scene, device.id) };
    }
    return best;
  }

  setLoomJumpHover(hover) {
    this.loomJumpHoverAnimations ||= new Map();
    const now = performance.now();
    for (const [id, state] of this.loomJumpHoverAnimations) {
      if (id === hover?.jumpId && hover.valid) continue;
      if (state.target !== 1 || state.active) this.loomJumpHoverAnimations.set(id, {
        ...state, from: this.loomJumpHoverScale(state, now), target: 1, start: now, active: false });
    }
    if (hover) {
      const previous = this.loomJumpHoverAnimations.get(hover.jumpId);
      const target = hover.valid ? 1.5 : 1;
      if (!previous || previous.target !== target || !previous.active) this.loomJumpHoverAnimations.set(hover.jumpId, {
        ...hover, from: previous ? this.loomJumpHoverScale(previous, now) : 1, target, start: now, active: true });
    }
    if (this.canvas) this.canvas.title = hover && !hover.valid ? hover.reason : "";
  }

  loomJumpHoverScale(state, now) {
    const t = Math.min(1, Math.max(0, (now - state.start) / 140));
    return state.from + (state.target - state.from) * (1 - (1 - t) ** 3);
  }

  loomJumpHoverStates() {
    const states = [], now = performance.now();
    for (const [id, state] of this.loomJumpHoverAnimations || []) {
      const moving = now - state.start < 140;
      if (!state.active && !moving) { this.loomJumpHoverAnimations.delete(id); continue; }
      states.push({ ...state, scale: this.loomJumpHoverScale(state, now) });
      if (moving) this.scheduleRender();
    }
    return states;
  }

  attachDrawingLoomToJump(jumpId) {
    const draft = this.loomCreate;
    const compatibility = loomJumpAttachmentCompatibility(this.scene, jumpId);
    if (!draft?.sideAPlaced || draft.resumeLoomId || !compatibility.valid) return false;
    const point = jumpNodeCenter(this.scene.getDevice(jumpId));
    if (Math.hypot(point.x - draft.sideA.x, point.y - draft.sideA.y) < 1) return false;
    let loomId = "";
    const accepted = this.commitLoomEdit("draw loom to Jump", project => {
      const identity = allocateLoomIdentity(project);
      const loom = normalizeLoom({ ...identity, sideA: { label: "Side A", ...draft.sideA },
        sideB: { label: "Side B", ...point }, routeStyle: draft.routeStyle,
        routePoints: [...draft.routePoints, point] });
      loom.jumpRouting = { usageMode: "loom", entryJumpId: jumpId, exitJumpId: compatibility.peerId,
        entryAnchorId: loom.routePoints.at(-1).id, continuationComplete: false };
      project.looms.push(loom); loomId = loom.id; return true;
    });
    if (!accepted) return false;
    this.deactivateLoomCreation("loom section committed", { render: false });
    if (compatibility.peerId) this.beginLoomContinuation(loomId);
    else { this.scene.selectLoomOnly(loomId); this.updateSelectionHud(); }
    this.scheduleRender();
    return true;
  }

  beginLoomContinuation(loomId, { pointerWorld = null } = {}) {
    const loom = this.scene.looms.find(item => item.id === loomId);
    const routing = loom?.jumpRouting;
    const peerId = routing && this.scene.pairedJumpId(routing.entryJumpId);
    if (!routing || routing.continuationComplete || !peerId) return false;
    const point = jumpNodeCenter(this.scene.getDevice(peerId));
    if (!point) return false;
    this.api.setJumpNodeToolActive?.(false);
    this.loomCreationActive = true;
    this.loomCreate = { sideA: point, sideAPlaced: true, routePoints: [], routeStyle: loom.routeStyle,
      pointerWorld: pointerWorld ? { ...pointerWorld } : point, resumeLoomId: loomId,
      awaitingPointerDown: true, lastClick: null, snapSession: null, snapOrigin: point, guides: null };
    const button = globalThis.document?.getElementById("createCableLoom");
    button?.classList.add("active"); button?.setAttribute("aria-pressed", "true");
    this.scene.clearSelection(); this.updateSelectionHud(); this.updateCanvasCursor(); this.scheduleRender();
    return true;
  }

  resumeLoomFromJumpAt(world) {
    for (const plan of this.scene.loomPlans) {
      const routing = plan.jumpRouting;
      if (!routing?.exitPoint || routing.continuationComplete) continue;
      if (Math.hypot(world.x - routing.exitPoint.x, world.y - routing.exitPoint.y) <= Math.max(21, 14 / this.camera.zoom)) {
        return this.beginLoomContinuation(plan.loomId);
      }
    }
    return false;
  }

  loomJumpDragPreviews() {
    const drag = this.dragSession;
    if (!drag) return [];
    if (!drag.loomJumpContexts) drag.loomJumpContexts = this.scene.looms.filter(loom => loom.jumpRouting
      && [loom.jumpRouting.entryJumpId, this.scene.pairedJumpId(loom.jumpRouting.entryJumpId)]
        .some(id => drag.selectedIds.includes(id))).map(loom => ({ loom,
      context: prepareLoomGeometryContext(this.mutations.root, this.scene, loom.id) }));
    const key = `${drag.dx}:${drag.dy}`;
    if (drag.loomJumpPreviewKey !== key) {
      const start = performance.now();
      drag.loomJumpPreviewKey = key;
      drag.loomJumpPreviews = drag.loomJumpContexts.map(({ loom, context }) => ({ loom,
        plan: loomGeometry(this.mutations.root, this.scene, loom, [], [], { ...context, jumpOffsets: drag.offsetMap() }) }));
      drag.loomJumpFrames = (drag.loomJumpFrames || 0) + 1;
      drag.loomJumpTotalMs = (drag.loomJumpTotalMs || 0) + performance.now() - start;
    }
    return drag.loomJumpPreviews || [];
  }

  handleLoomCreationClick(world, detail = 1) {
    if (this.loomCreate?.sideAPlaced && this.loomCreate.jumpHover && !this.loomCreate.resumeLoomId) {
      if (this.loomCreate.jumpHover.valid) this.attachDrawingLoomToJump(this.loomCreate.jumpHover.jumpId);
      return;
    }
    if (!this.loomCreate?.sideAPlaced) {
      const sideA = this.updateLoomCreationPointer(world, { endpoint: true }) || world;
      this.loomCreate = { sideA: { x: sideA.x, y: sideA.y }, sideAPlaced: true, routePoints: [],
        routeStyle: this.currentWireRouteMode(), pointerWorld: sideA, lastClick: null,
        snapSession: null, snapOrigin: { ...sideA }, guides: null };
    } else {
      const point = { ...(this.loomCreate.pointerWorld || world) };
      const isDoubleClickContinuation = Number(detail) >= 2;
      const lastClick = this.loomCreate.lastClick;
      const repeatedClick = lastClick && performance.now() - lastClick.time <= 500
        && Math.hypot(point.x - lastClick.point.x, point.y - lastClick.point.y) * this.camera.zoom < 8;
      if (!isDoubleClickContinuation && !repeatedClick) {
        this.loomCreate.routePoints.push(point);
        this.loomCreate.lastClick = { point, time: performance.now() };
        this.loomCreate.snapSession = null;
        this.loomCreate.snapOrigin = { ...point };
        this.loomCreate.guides = null;
      }
      this.loomCreate.pointerWorld = point;
    }
    this.scheduleRender();
  }

  completeLoomCreation(world) {
    const draft = this.loomCreate;
    if (!draft) return false;
    const endpoint = { ...(draft.pointerWorld || world) };
    const firstDoubleClickPoint = draft.lastClick;
    if (firstDoubleClickPoint && performance.now() - firstDoubleClickPoint.time <= 500
      && Math.hypot(world.x - firstDoubleClickPoint.point.x, world.y - firstDoubleClickPoint.point.y) * this.camera.zoom < 8) {
      draft.routePoints.pop();
    }
    while (draft.routePoints.length) {
      const previous = draft.routePoints.at(-1);
      if (Math.hypot(endpoint.x - previous.x, endpoint.y - previous.y) * this.camera.zoom >= 8) break;
      draft.routePoints.pop();
    }
    let createdId = "";
    if (Math.hypot(endpoint.x - draft.sideA.x, endpoint.y - draft.sideA.y) > 1) {
      this.commitLoomEdit("draw loom", project => {
        if (draft.resumeLoomId) {
          const loom = project.looms.find(item => item.id === draft.resumeLoomId);
          if (!loom?.jumpRouting || !this.scene.pairedJumpId(loom.jumpRouting.entryJumpId)) return false;
          const anchor = loom.routePoints.findIndex(point => point.id === loom.jumpRouting.entryAnchorId);
          if (anchor < 0) return false;
          loom.routePoints.splice(anchor + 1);
          for (const point of draft.routePoints) appendLoomRoutePoint(loom, point);
          loom.sideB = { ...loom.sideB, ...endpoint };
          loom.jumpRouting.continuationComplete = true;
          loom.jumpRouting.exitJumpId = this.scene.pairedJumpId(loom.jumpRouting.entryJumpId);
          createdId = loom.id;
          return true;
        }
        const identity = allocateLoomIdentity(project);
        createdId = identity.id;
        project.looms.push(normalizeLoom({ ...identity, kind: "loom",
          sideA: { label: "Side A", ...draft.sideA }, sideB: { label: "Side B", ...endpoint },
          routeStyle: draft.routeStyle, routePoints: draft.routePoints,
          origin: "", destination: "", trunkLength: "", notes: "" }));
        return true;
      });
    }
    this.loomCreate = null;
    this.loomCreationActive = false;
    this.setLoomJumpHover(null);
    const button = globalThis.document?.getElementById("createCableLoom");
    button?.classList.remove("active");
    button?.setAttribute("aria-pressed", "false");
    this.updateCanvasCursor();
    if (createdId) this.scene.selectLoomOnly(createdId);
    this.updateSelectionHud();
    this.scheduleRender();
    return Boolean(createdId);
  }

  wireRouteForEndpoints(from, to, state = this.wireCreate) {
    if (state?.manual) return {
      routeStyle: state.routeStyle,
      routePoints: normalizeRoutePointsForBridge(state.routePoints)
    };
    if ((state?.routeStyle || this.currentWireRouteMode()) !== "orthogonal") {
      return { routeStyle: "bezier", routePoints: [] };
    }
    return {
      routeStyle: "orthogonal",
      routePoints: normalizeRoutePointsForBridge(
        (typeof window !== "undefined" ? window.__avDesignerWireRouting?.orthogonalInteriorPoints?.(from, to) : null)
          || buildPreviewOrthogonalInteriorPoints(from, to)
      )
    };
  }

  ordinaryWireCreationRoute(state, compatibility, { spaceOnRelease = false } = {}) {
    if (state?.progressive?.active || state?.progressive && !state.target && !state.gatewayHover && !state.loomId) {
      return this.progressiveWireRoute(state, compatibility);
    }
    if (!state?.from?.point || state.routeStyle !== "orthogonal" || state.rewire || state.loomId ||
        state.gatewayHover || state.multiLedSources?.length || state.routePoints.length ||
        compatibility?.cableAssembly || isIntegratedCableType(compatibility?.resolvedCableType)) return null;
    const targetPoint = state.target?.point || state.pointerWorld;
    if (!targetPoint) return null;
    const wire = { ...wireEndpointPayloadForHit(state.from, "from"), ...wireEndpointPayloadForHit(state.target, "to"), routeStyle: "orthogonal" };
    return this.scene.ordinaryOrthogonalCreation(wire, targetPoint,
      this.wireRouteForEndpoints(state.from.point, targetPoint, state).routePoints,
      { auto: !state.manual, spaceOnRelease: spaceOnRelease && compatibility?.valid });
  }

  completeWireCreate({ spaceOnRelease = false } = {}) {
    if (this.wireCreate?.rewire) {
      this.completeWireRewire();
      return;
    }
    if (this.wireCreate?.multiLedSources?.length) {
      this.completeMultiLedWireCreate();
      return;
    }
    this.clearJumpMoveArm("wire-create-complete", { updateHud: false });
    const commitStart = performance.now();
    const state = this.wireCreate;
    const source = state?.from;
    const target = state?.target;
    const compatibility = source && target ? this.currentWireCompatibility() : null;
    const creationRoute = source && target ? this.ordinaryWireCreationRoute?.(state, compatibility, { spaceOnRelease }) : null;
    if (state?.progressive?.active && (!compatibility?.valid || !creationRoute?.canComplete)) {
      this.hud?.setMetric("wire target", compatibility?.reason || creationRoute?.targetError || "");
      this.updateInteractionHud("wire-create rejected");
      return;
    }
    this.wireCreate = null;
    this.lastCompatibilityTargetKey = "";
    this.canvas.classList.remove("dragging", "wire-creating");
    this.clearHoverState("wire-create-complete", { render: false });
    this.updateCanvasCursor();
    if (!source || !target) {
      this.updateInteractionHud("idle");
      return;
    }
    if (!compatibility?.valid) {
      this.hud.setMetric("wire target", compatibility?.reason || "invalid target");
      this.recordCompatibilityDiagnostic("wire-create rejected", compatibility, source, target);
      this.updateInteractionHud("wire-create rejected");
      return;
    }
    const canonical = canonicalJumpWireEndpoints(source, target);
    const wireSource = canonical.sourceHit;
    const wireTarget = canonical.targetHit;
    const reversed = wireSource !== source;
    const metadata = this.wireMetadataForHits(wireSource, wireTarget, compatibility);
    if (creationRoute?.blocked) {
      this.updateInteractionHud("wire-create blocked by socket geometry");
      return;
    }
    const physicalTailRoute = creationRoute || (state?.loomId
      ? this.wireRouteForEndpoints(state.loomExitPoint || source.point, target.point, state)
      : this.wireRouteForEndpoints(wireSource.point, wireTarget.point, state));
    const route = reversed
      ? { ...physicalTailRoute, routePoints: [...physicalTailRoute.routePoints].reverse() }
      : physicalTailRoute;
    const loomRouting = state?.loomId ? canonicalLoomWireRouting({
      reversed,
      entrySide: state.loomEntrySide,
      entryRoutePoints: state.loomEntryRoutePoints || [],
      exitRoutePoints: physicalTailRoute.routePoints || []
    }) : null;
    const wire = this.scene.addWire({
      ...wireEndpointPayloadForHit(wireSource, "from"),
      ...wireEndpointPayloadForHit(wireTarget, "to"),
      color: metadata.color,
      colorSegments: engineWireColorSegmentsForCable(metadata.cableType),
      cableType: metadata.cableType,
      cableAssembly: metadata.cableAssembly,
      fiberMode: metadata.fiberMode,
      customColor: metadata.customColor,
      colorSource: metadata.colorSource,
      jumpWireMetadataSource: metadata.jumpWireMetadataSource,
      metadataRepaired: metadata.metadataRepaired,
      savedCableType: metadata.savedCableType,
      signalIndex: signalIndexForLedSurfaceWireHits(wireSource, wireTarget),
      routeStyle: route.routeStyle,
      routePoints: route.routePoints,
      manualRoute: Boolean(state?.manual || creationRoute?.manualRoute),
      loomId: state?.loomId || "",
      loomEntrySide: loomRouting?.loomEntrySide || state?.loomEntrySide || "",
      loomEntryRoutePoints: loomRouting?.loomEntryRoutePoints || state?.loomEntryRoutePoints || [],
      loomExitRoutePoints: state?.loomId ? (loomRouting?.loomExitRoutePoints || route.routePoints) : []
    });
    if (!wire) {
      this.updateInteractionHud("wire-create failed");
      return;
    }
    const beforeAttachments = this.jumpAttachmentSnapshot();
    this.beginProductionCommit("create wire");
    const mutationMs = this.mutations?.commitCreatedWire(this.scene, wire) || 0;
    this.reconcileJumpAttachments(this.scene.jumpIdsForWire(wire));
    const afterAttachments = this.jumpAttachmentSnapshot();
    const connectionData = this.mutations?.connectionDataForWire(wire.sourceId || wire.id);
    const dirtyStats = wire.loomId
      ? this.refreshLoomComposition()
      : this.refreshWireVisuals([wire.id], { appendWireId: wire.id, reason: "create wire" });
    this.refreshJumpNodeVisuals(this.scene.jumpIdsForWire(wire), {
      wireIds: [wire.id],
      reason: "create jump-side wire"
    });
    this.scene.selectWireOnly(wire.id);
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.hud.setMetric("dirty counts", `${dirtyStats.dirtyDevices} dev / ${dirtyStats.dirtyWires} wires`);
    this.hud.setMetric("gpu update", dirtyStats.appended ? "append wire buffer" : "bufferSubData ranges");
    this.markCommitted("create wire", mutationMs);
    this.recordCommand(withJumpAttachments(createWireCommand(cloneWire(wire), connectionData), beforeAttachments, afterAttachments));
    this.recordCompatibilityDiagnostic("wire-created", compatibility, source, target);
    this.updateSelectionHud();
    this.updateInteractionHud("wire-created");
    this.hud.setMetric("create wire commit", `${(performance.now() - commitStart).toFixed(2)} ms`);
  }

  completeMultiLedWireCreate() {
    const state = this.wireCreate;
    const commitStart = performance.now();
    const target = state?.target;
    const targetSurface = target?.virtualSurfaceTarget ? target.device : null;
    const sourceHits = (state?.multiLedSources || [])
      .map(source => hitForSceneWireEndpoint(
        this.scene,
        { fromDeviceId: source.deviceId, fromConnectorId: source.connectorId },
        "from"
      ))
      .filter(hit => (
        hit
          && isLedProcessorMainSignalOutput(hit.device, hit.connector)
          && !connectorIsNotWorking(hit.connector)
          && this.scene.connectorExternalWireIds(hit.device.id, hit.connector.id).size === 0
      ));
    this.clearJumpMoveArm("led-multi-wire-complete", { updateHud: false });
    this.wireCreate = null;
    this.lastCompatibilityTargetKey = "";
    this.canvas.classList.remove("dragging", "wire-creating");
    this.clearHoverState("led-multi-wire-complete", { render: false });
    this.updateCanvasCursor();
    if (!targetSurface || !sourceHits.length) {
      this.hud?.setMetric("wire target", targetSurface ? "No available LED processor output nodes." : "Select an LED surface.");
      this.updateInteractionHud("led-multi-wire rejected");
      return;
    }

    const wireRecords = [];
    for (const sourceHit of sourceHits) {
      const targetHit = ledSurfaceVirtualHit(targetSurface, target.point, sourceHit);
      const compatibility = targetHit
        ? engineCompatibilitySummary(sourceHit, targetHit)
        : { valid: false, reason: "Invalid LED surface target.", rule: "led-surface-target" };
      if (!compatibility.valid) continue;
      const metadata = this.wireMetadataForHits(sourceHit, targetHit, compatibility);
      const route = this.wireRouteForEndpoints(sourceHit.point, targetHit.point);
      const wire = this.scene.addWire({
        ...wireEndpointPayloadForHit(sourceHit, "from"),
        ...wireEndpointPayloadForHit(targetHit, "to"),
        color: metadata.color,
        colorSegments: engineWireColorSegmentsForCable(metadata.cableType),
        cableType: metadata.cableType,
        fiberMode: metadata.fiberMode,
        customColor: metadata.customColor,
        colorSource: metadata.colorSource,
        jumpWireMetadataSource: metadata.jumpWireMetadataSource,
        metadataRepaired: metadata.metadataRepaired,
        savedCableType: metadata.savedCableType,
        signalIndex: signalIndexForLedSurfaceWireHits(sourceHit, targetHit),
        routeStyle: route.routeStyle,
        routePoints: route.routePoints
      });
      if (wire) wireRecords.push({ wire, compatibility, sourceHit, targetHit });
    }
    if (!wireRecords.length) {
      this.hud?.setMetric("wire target", "The selected LED output nodes are incompatible with this surface.");
      this.updateInteractionHud("led-multi-wire rejected");
      return;
    }

    this.beginProductionCommit(`create ${wireRecords.length} LED signal wires`);
    let mutationMs = 0;
    const created = [];
    const connections = [];
    for (const record of wireRecords) {
      const { wire } = record;
      mutationMs += this.mutations?.commitCreatedWire(this.scene, wire) || 0;
      const connectionData = this.mutations?.connectionDataForWire(wire.sourceId || wire.id);
      created.push(cloneWire(wire));
      connections.push(connectionData);
    }
    const dirtyStats = this.refreshWireVisuals(wireRecords.map(record => record.wire.id), {
      reason: "create LED signal wires"
    });
    this.scene.clearSelection();
    wireRecords.forEach(record => this.scene.selectedWireIds.add(record.wire.id));
    this.recordCommand(createWiresCommand(created, connections));
    this.markCommitted(`create ${created.length} LED signal wires`, mutationMs, {
      ledProcessorMultiWire: true,
      wireCount: created.length
    });
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.hud.setMetric("dirty counts", `${dirtyStats.dirtyDevices} dev / ${dirtyStats.dirtyWires} wires`);
    this.hud.setMetric("create wire commit", `${(performance.now() - commitStart).toFixed(2)} ms`);
    this.updateSelectionHud();
    this.updateInteractionHud("led-multi-wire-created");
    this.scheduleRender();
  }

  wireMetadataForHits(wireSource, wireTarget, compatibility = {}, existingWire = null) {
    const sourceIsJump = isJumpNodeDevice(wireSource?.device);
    const targetIsJump = isJumpNodeDevice(wireTarget?.device);
    const explicitCustomColor = String(existingWire?.customColor || "").trim();
    if (sourceIsJump !== targetIsJump) {
      const realHit = sourceIsJump ? wireTarget : wireSource;
      const connector = realHit?.connector || {};
      const cableType = engineConnectorCompatibilityType(connector)
        || compatibility.sourceType
        || compatibility.targetType
        || connector.type
        || existingWire?.cableType
        || "Engine Test Cable";
      const fiberMode = engineConnectorFiberMode(connector)
        || compatibility.defaultFiberMode
        || existingWire?.fiberMode
        || "";
      const fallback = explicitCustomColor
        || connector.color
        || engineConnectorColor(connector)
        || "#32b6ff";
      return {
        cableType,
        fiberMode,
        customColor: explicitCustomColor,
        color: engineWireColorForCable(cableType, fiberMode, fallback) || fallback,
        colorSource: explicitCustomColor ? "custom" : "jump-real-connector",
        jumpWireMetadataSource: explicitCustomColor ? "" : "real-connector",
        metadataRepaired: Boolean(existingWire),
        savedCableType: String(existingWire?.savedCableType || existingWire?.cableType || "")
      };
    }
    const cableType = compatibility.sourceType
      || compatibility.targetType
      || wireSource?.connector?.type
      || wireTarget?.connector?.type
      || existingWire?.cableType
      || "Engine Test Cable";
    const fiberMode = compatibility.defaultFiberMode || existingWire?.fiberMode || "";
    const fallback = explicitCustomColor
      || compatibility.resolvedWireColor
      || wireSource?.connector?.color
      || wireTarget?.connector?.color
      || "#32b6ff";
    return {
      cableType,
      cableAssembly: integratedCableAssemblyForConnectors(wireSource?.connector, wireTarget?.connector, cableType),
      fiberMode,
      customColor: explicitCustomColor,
      color: engineWireColorForCable(cableType, fiberMode, fallback) || fallback,
      colorSource: explicitCustomColor ? "custom" : compatibility.resolvedWireColor ? "compatibility" : "connector",
      jumpWireMetadataSource: "",
      metadataRepaired: false,
      savedCableType: String(existingWire?.savedCableType || existingWire?.cableType || "")
    };
  }

  applyJumpWireMetadataFromScene(wireId, compatibility = {}) {
    const wire = this.scene.getWire(wireId);
    if (!wire) return null;
    const fromHit = this.hitForExistingWireEndpoint(wire, "from");
    const toHit = this.hitForExistingWireEndpoint(wire, "to");
    if (!fromHit || !toHit || isJumpNodeDevice(fromHit.device) === isJumpNodeDevice(toHit.device)) return wire;
    const metadata = this.wireMetadataForHits(fromHit, toHit, compatibility, wire);
    return this.scene.applyWireState(wire.id, {
      cableType: metadata.cableType,
      fiberMode: metadata.fiberMode,
      color: metadata.color,
      colorSegments: engineWireColorSegmentsForCable(metadata.cableType),
      customColor: metadata.customColor,
      colorSource: metadata.colorSource,
      jumpWireMetadataSource: metadata.jumpWireMetadataSource,
      metadataRepaired: metadata.metadataRepaired,
      savedCableType: metadata.savedCableType
    }) || wire;
  }

  hitForExistingWireEndpoint(wire, end) {
    const deviceId = this.scene.wireEndpointObjectId(wire, end);
    const connectorId = end === "from" ? wire.fromConnectorId : wire.toConnectorId;
    const anchorId = end === "from" ? wire.fromAnchorId : wire.toAnchorId;
    const device = deviceId ? this.scene.getDevice(deviceId) : null;
    const connector = device && connectorId ? this.scene.getConnector(device.id, connectorId) : null;
    if (!device || !connector) return null;
    return {
      device,
      connector,
      anchorId,
      anchor: anchorId ? { id: anchorId } : null,
      point: this.scene.endpointForWire(wire, end)
    };
  }

  completeWireRewire() {
    const commitStart = performance.now();
    const state = this.wireCreate;
    const rewire = state?.rewire;
    const target = state?.target;
    const compatibility = this.currentWireCompatibility();
    const rejectionReason = this.wireRewireRejectionReason(target, compatibility);
    if (!rewire || !target || rejectionReason) {
      this.recordRewireDiagnostic("cancel", { rejectionReason: rejectionReason || "empty canvas" });
      this.finishWireInteraction({ restoreSelection: true, reason: "wire-rewire-cancelled" });
      this.updateSelectionHud();
      this.updateInteractionHud("wire-rewire-cancelled");
      return;
    }

    const wire = this.scene.getWire(rewire.wireId);
    if (!wire) {
      this.finishWireInteraction({ restoreSelection: true, reason: "wire-rewire-missing" });
      return;
    }
    const returningToOriginal = this.isOriginalRewireTarget(target);
    if (returningToOriginal && !state.loomId) {
      this.recordRewireDiagnostic("return-original", { compatibility });
      this.finishWireInteraction({ selectWireId: wire.id, reason: "wire-rewire-return-original" });
      this.updateSelectionHud();
      this.updateInteractionHud("wire-rewire-return-original");
      this.hud.setMetric("rewire commit", `no-op ${(performance.now() - commitStart).toFixed(2)} ms`);
      return;
    }
    const beforeWire = cloneWire(wire);
    const beforeAttachments = this.jumpAttachmentSnapshot();
    const beforeLedSurfaceIds = this.scene.ledSurfaceIdsForWire(beforeWire);
    const beforeConnection = rewire.originalConnection || this.mutations?.connectionDataForWire(wire.sourceId || wire.id);
    this.beginProductionCommit("rewire endpoint");
    let updated = returningToOriginal
      ? wire
      : this.scene.rewireWireEndpoint(
        wire.id,
        rewire.detachedSide,
        target.device.id,
        target.connector?.id || "",
        target.anchorId || target.anchor?.id || "",
        target.rackPresentation || null,
        { repairRoute: !state.loomId }
      );
    if (!updated) {
      this.finishWireInteraction({ restoreSelection: true, reason: "wire-rewire-failed" });
      return;
    }
    const nextSignalIndex = signalIndexForLedSurfaceSceneWire(this.scene, updated, target);
    if (this.scene.ledSurfaceIdsForWire(updated).length && nextSignalIndex !== updated.signalIndex) {
      updated = this.scene.applyWireState(updated.id, { signalIndex: nextSignalIndex }) || updated;
    }
    if (rewire.loomTail && state.loomTailRewire) {
      const route = this.wireRouteForEndpoints(state.loomTailRewire.gatewayPoint, target.point, state);
      const points = state.loomTailRewire.gatewayAtStart
        ? route.routePoints : [...route.routePoints].reverse();
      updated = this.scene.applyWireState(updated.id, {
        loomId: state.loomTailRewire.loomId,
        loomEntrySide: wire.loomEntrySide || "",
        [state.loomTailRewire.routeField]: points
      }) || updated;
    } else if (state.loomId) {
      const route = this.wireRouteForEndpoints(state.loomExitPoint || target.point, target.point, state);
      updated = this.scene.applyWireState(updated.id, {
        routeStyle: route.routeStyle,
        routePoints: route.routePoints,
        manualRoute: Boolean(state.manual),
        loomId: state.loomId,
        loomEntrySide: state.loomEntrySide,
        loomEntryRoutePoints: state.loomEntryRoutePoints || [],
        loomExitRoutePoints: route.routePoints
      }) || updated;
    }
    updated = this.applyJumpWireMetadataFromScene(updated.id, compatibility) || updated;
    if (isIntegratedCableType(updated.cableType) && updated.cableAssembly && compatibility.valid) {
      updated.cableAssembly = compatibility.cableAssembly || { ...updated.cableAssembly, warnings: compatibility.warnings };
    }
    const routeChanged = !state.loomId && this.scene.isOrdinaryOrthogonalWire?.(beforeWire) &&
      this.scene.isOrdinaryOrthogonalWire?.(updated) &&
      !wireRouteStatesEqual(wireRouteState(beforeWire), wireRouteState(updated));
    const mutationMs = this.mutations?.commitRewiredWire(this.scene, updated.id, null, { routeChanged }) || 0;
    if (beforeWire.loomId || updated.loomId || state.loomId) this.refreshLoomComposition();
    const afterWire = cloneWire(updated);
    const afterConnection = this.mutations?.connectionDataForWire(updated.sourceId || updated.id);
    const affectedJumpIds = uniqueItems([
      ...this.scene.jumpIdsForWire(beforeWire),
      ...this.scene.jumpIdsForWire(afterWire)
    ]);
    this.reconcileJumpAttachments(affectedJumpIds);
    const afterAttachments = this.jumpAttachmentSnapshot();
    const invalidatedJumpLinks = this.removeInvalidJumpLinksForJumps(affectedJumpIds);
    const dirtyStats = this.refreshWireVisuals([updated.id], {
      extraLedSurfaceIds: beforeLedSurfaceIds,
      reason: "rewire endpoint"
    });
    this.refreshJumpNodeVisuals(affectedJumpIds, {
      wireIds: [updated.id],
      reason: "rewire jump-side wire"
    });
    this.recordRewireDiagnostic("commit", {
      compatibility,
      beforeWire,
      afterWire,
      dirtyMs: dirtyStats.totalMs,
      newConnectorWireCount: target.virtualSurfaceTarget ? 0 : this.scene.connectorExternalWireIds(target.device.id, target.connector.id).size,
    });
    this.finishWireInteraction({ selectWireId: updated.id, reason: "wire-rewired" });
    this.recordCommand(withJumpAttachments(moveWireEndpointCommand(beforeWire, afterWire, beforeConnection, afterConnection, invalidatedJumpLinks), beforeAttachments, afterAttachments));
    this.markCommitted("rewire endpoint", mutationMs);
    this.updateSelectionHud();
    this.updateInteractionHud("wire-rewired");
    this.hud.setMetric("rewire commit", `${(performance.now() - commitStart).toFixed(2)} ms`);
  }

  finishWireInteraction({ restoreSelection = false, selectWireId = "", reason = "idle" } = {}) {
    const previousSelection = this.wireCreate?.rewire?.previousSelection;
    this.wireCreate = null;
    this.lastCompatibilityTargetKey = "";
    this.canvas.classList.remove("dragging", "wire-creating", "wire-rewiring");
    this.clearHoverState(reason, { render: false });
    if (restoreSelection && previousSelection) this.restoreEngineSelection(previousSelection);
    else if (selectWireId) this.scene.selectWireOnly(selectWireId);
    this.updateCanvasCursor();
  }

  restoreEngineSelection(selection = {}) {
    this.clearJumpMoveArm("restore-selection", { updateHud: false });
    this.scene.clearSelection();
    (selection.racks || []).forEach(rackId => {
      const rack = this.scene.getRack(rackId);
      if (!rack) return;
      this.scene.selectedRackIds.add(rack.id);
      this.scene.rackChildIds(rack.id).forEach(childId => {
        if (this.scene.devicesById.has(childId)) this.scene.selectedIds.add(childId);
      });
    });
    (selection.devices || []).forEach(id => this.scene.selectedIds.add(id));
    (selection.wires || []).forEach(id => this.scene.selectedWireIds.add(id));
    (selection.connectors || []).forEach(key => this.scene.selectedConnectorKeys.add(key));
    (selection.routePoints || []).forEach(key => this.scene.selectedRoutePointKeys.add(key));
    (selection.looms || []).filter(id => this.scene.looms.some(loom => loom.id === id))
      .forEach(id => this.scene.selectedLoomIds.add(id));
    if (selection.jumpLinkId && this.scene.getJumpLink(selection.jumpLinkId)) {
      this.scene.selectJumpLinkOnly(selection.jumpLinkId);
    }
  }

  wireRewireRejectionReason(target, compatibility = this.currentWireCompatibility()) {
    const rewire = this.wireCreate?.rewire;
    if (!rewire || !target) return target ? "" : "No target connector.";
    if (this.isOriginalRewireTarget(target)) return "";
    if (!compatibility?.valid) return compatibility?.reason || "Incompatible connector.";
    if (target.virtualSurfaceTarget) return "";
    const breakout = this.breakoutConnectorRejectionReason?.(target);
    if (breakout) return breakout;
    const occupiedByOtherWire = [...this.scene.connectorExternalWireIds(target.device.id, target.connector.id)]
      .some(wireId => wireId !== rewire.wireId);
    if (occupiedByOtherWire) return "Target connector is already connected.";
    return exclusiveConnectionRejectionReason(this.scene, target, rewire.wireId);
  }

  wireCreateEndpointRejectionReason(source, target) {
    return this.connectorExternalConnectionRejectionReason(source, "Source")
      || this.connectorExternalConnectionRejectionReason(target, "Target");
  }

  connectorExternalConnectionRejectionReason(hit, label = "Connector") {
    if (hit?.virtualSurfaceTarget) return "";
    if (!hit?.device?.id || !hit?.connector?.id) return "";
    const breakout = this.breakoutConnectorRejectionReason?.(hit);
    if (breakout) return breakout;
    if (this.connectorAllowsAdditionalExternalWire(hit)) return "";
    const exclusiveReason = exclusiveConnectionRejectionReason(this.scene, hit);
    if (exclusiveReason) return exclusiveReason;
    const connectedCount = this.scene.connectorExternalWireIds(hit.device.id, hit.connector.id).size;
    return connectedCount > 0 ? `${label} connector is already connected.` : "";
  }

  breakoutConnectorRejectionReason(hit) {
    const root = this.mutations?.root;
    if (!root?.breakoutAssemblies?.length) return "";
    const occupied = (deviceId, connectorId) => {
      const device = this.scene.getDevice(deviceId);
      return breakoutPortReserved(root, device?.sourceId || deviceId, connectorId);
    };
    if (occupied(hit.device.id, hit.connector.id)) return "This port is occupied by a QSFP breakout assembly.";
    return exclusiveConnectionRejectionReason({
      connectorExternalWireIds: (deviceId, connectorId) => occupied(deviceId, connectorId) ? ["breakout"] : []
    }, hit);
  }

  connectorAllowsAdditionalExternalWire(hit) {
    if (isIntegratedCableType(engineConnectorCompatibilityType(hit?.connector))) return false;
    return Boolean(
      hit?.connector?.adapterMultipleExternalConnections
      || hit?.device?.visual?.adapterMapping?.multipleExternalConnections
    );
  }

  isOriginalRewireTarget(target) {
    const rewire = this.wireCreate?.rewire;
    return Boolean(
      rewire
      && target
      && target.device?.id === rewire.detachedHit?.device?.id
      && target.connector?.id === rewire.detachedHit?.connector?.id
    );
  }

  completeMarquee() {
    if (!this.marqueeState) return;
    const state = this.marqueeState;
    this.marqueeState = null;
    this.hideMarqueeOverlay();
    if (!state.active) {
      this.hud.setMetric("marquee", "click");
      this.updateCanvasCursor();
      return;
    }
    const rect = normalizedWorldRect(state.startWorld, state.currentWorld);
    const loomIds = HitTest.loomsInRect(this.scene, rect);
    const previousLoomIds = new Set(state.additive ? this.scene.selectedLoomIds : []);
    const ids = uniqueItems(this.scene.spatialIndex.queryRect(rect)
      .map(item => item.payload?.device)
      .filter(isMarqueeSelectableDevice)
      .map(device => device.id)
      .filter(Boolean));
    const rackFrameIds = uniqueItems((this.scene.rackIndex?.queryRect?.(rect) || [])
      .map(item => item.payload?.rack?.id || item.rack?.id || "")
      .filter(Boolean));
    const rackIds = uniqueItems([
      ...rackFrameIds,
      ...ids.map(id => this.scene.deviceRackId(id)).filter(rackId => this.scene.getRack(rackId))
    ]);
    const expandedIds = uniqueItems([
      ...this.scene.expandRackSelectionIds(ids),
      ...rackIds.flatMap(rackId => this.scene.rackChildIds(rackId))
    ]);
    const ledOutputs = ledProcessorOutputsInRect(this.scene, rect);
    // Decide port selection from directly intersected devices, before rack
    // expansion adds unrelated siblings elsewhere in the rack.
    if (!loomIds.length && !previousLoomIds.size && shouldUseLedProcessorOutputMarquee(ids, ledOutputs, rect)) {
      this.scene.clearSelection();
      ledOutputs.forEach(output => {
        this.scene.selectedConnectorKeys.add(`${output.deviceId}:${output.connectorId}`);
      });
      this.hud.setMetric("marquee", `${ledOutputs.length} LED processor output node${ledOutputs.length === 1 ? "" : "s"} selected in top-to-bottom order.`);
      this.updateSelectionHud();
      this.updateRackBuilderDebugHud("marquee LED processor output selection");
      this.updateInteractionHud("marquee-led-output-select");
      this.updateCanvasCursor();
      return;
    }
    if (state.additive) {
      const selectedBefore = new Set(this.scene.selectedRackIds || []);
      this.scene.toggleMany(expandedIds);
      rackIds.forEach(rackId => {
        if (selectedBefore.has(rackId)) this.scene.selectedRackIds.delete(rackId);
        else this.scene.selectedRackIds.add(rackId);
      });
    } else {
      this.scene.selectMany(expandedIds);
      rackIds.forEach(rackId => this.scene.selectedRackIds.add(rackId));
    }
    for (const id of loomIds) {
      if (previousLoomIds.has(id)) previousLoomIds.delete(id);
      else previousLoomIds.add(id);
    }
    this.scene.selectedLoomIds = previousLoomIds;
    this.hud.setMetric("marquee", `${expandedIds.length} objects / ${rackIds.length} racks / ${previousLoomIds.size} Looms`);
    this.updateSelectionHud();
    this.updateRackBuilderDebugHud("marquee rack selection");
    this.updateInteractionHud("marquee-select");
    this.updateCanvasCursor();
  }

  completeDrag() {
    const start = performance.now();
    if (!this.dragSession) return;
    if (Math.abs(this.dragSession.dx) < 0.0001 && Math.abs(this.dragSession.dy) < 0.0001) {
      this.lastPlacementDiagnostics = this.dragSession.placementDiagnostics || this.lastPlacementDiagnostics;
      this.dragSession = null;
      this.canvas.classList.remove("dragging");
      this.clearHoverState("drag-cancel", { render: false });
      this.updateCanvasCursor();
      this.updateInteractionHud("idle");
      this.updatePlacementDebugHud("drag cancel");
      this.scheduleRender();
      return;
    }
    const selectedIds = [...this.dragSession.selectedIds];
    const affectedWireIds = [...this.dragSession.affectedWireIds];
    const beforePositions = selectedIds.map(id => {
      const startPosition = this.dragSession.startPositions.get(id);
      return startPosition ? { id, x: startPosition.x, y: startPosition.y } : null;
    }).filter(Boolean);
    const beforeRouteStates = captureWireRouteStates(this.scene, affectedWireIds);
    this.lastPlacementDiagnostics = this.dragSession.placementDiagnostics || this.lastPlacementDiagnostics;
    // Commit once at pointer-up. During pointermove the engine renders with a
    // transient DragSession offset so the real production data stays untouched
    // and existing save/load/report code only sees finalized edits.
    const commitMs = this.dragSession.commit();
    const afterPositions = selectedIds.map(id => {
      const device = this.scene.getDevice(id);
      return device ? { id, x: device.x, y: device.y } : null;
    }).filter(Boolean);
    const afterRouteStates = captureWireRouteStates(this.scene, affectedWireIds);
    this.beginProductionCommit(`move ${selectedIds.length} object${selectedIds.length === 1 ? "" : "s"}`, {
      deviceIds: selectedIds.filter(id => !this.scene.getDevice(id)?.stageboxIdentity)
    });
    const deviceMutationMs = this.mutations?.commitDevicePositions(this.scene, selectedIds) || 0;
    const routeMutationMs = this.commitWireRouteStates(afterRouteStates);
    const mutationMs = deviceMutationMs + routeMutationMs;
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds: selectedIds,
      wireIds: affectedWireIds
    });
    if (this.dragSession.loomJumpContexts?.length) {
      this.lastLoomJumpDragDiagnostics = { frames: this.dragSession.loomJumpFrames || 0,
        averageMs: (this.dragSession.loomJumpTotalMs || 0) / Math.max(1, this.dragSession.loomJumpFrames || 0) };
      this.renderer.rebuildWireGeometry(this.scene);
    }
    this.lastDirtyDeviceIds = new Set(selectedIds);
    this.lastDirtyWireIds = new Set(affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.dragSession = null;
    this.canvas.classList.remove("dragging");
    this.clearHoverState("drag-complete", { render: false });
    this.updateCanvasCursor();
    this.hud.setMetric("dropCommit", `${(performance.now() - start).toFixed(2)} ms`);
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.hud.setMetric("dirty counts", `${dirtyStats.dirtyDevices} dev / ${dirtyStats.dirtyWires} wires`);
    this.hud.setMetric("gpu update", dirtyStats.fallbackRebuild ? "fallback full rebuild" : "bufferSubData ranges");
    this.hud.setMetric("full rebuilds", dirtyStats.fullRebuildCount);
    this.hud.setMetric("range updates", dirtyStats.rangeUpdateCount);
    this.updatePlacementDebugHud("drag complete");
    this.recordDirtyVisualMetrics(dirtyStats, "drop");
    const releaseMs = performance.now() - start;
    const releaseTargetMs = selectedIds.length > 1 ? 300 : 100;
    this.hud.setMetric("release target", `${releaseTargetMs} ms (${selectedIds.length} selected)`);
    this.setEngineWarning(
      "release",
      releaseMs > releaseTargetMs
        ? `Release ${releaseMs.toFixed(1)} ms exceeded ${releaseTargetMs} ms target.`
        : ""
    );
    this.markCommitted(`move ${selectedIds.length} object${selectedIds.length === 1 ? "" : "s"}`, mutationMs, { commitMs });
    this.recordCommand(moveDevicesCommand(beforePositions, afterPositions, beforeRouteStates, afterRouteStates));
    this.updateSelectionHud();
    this.updateInteractionHud("idle");
  }

  cancelActiveInteraction(reason = "cancelled", { updateHud = true } = {}) {
    if (this.pendingWireRewire) this.cancelPendingWireRewire();
    this.cancelQsfpBreakoutGesture?.();
    this.multiCorePlacement = null;
    this.multiCoreRoutePlacement = null;
    if (this.rotationDrag) {
      const drag = this.rotationDrag;
      this.rotationDrag = null;
      this.previewAdapterRotation(drag.deviceId, drag.before, drag.wireIds);
    }
    if (this.loomHeadDrag) {
      this.loomHeadDrag = null;
      this.scheduleRender();
    }
    if (this.loomPortalPlacement) {
      this.loomPortalPlacement = null;
      this.scheduleRender();
    }
    this.stopWirePlayback(`interaction ${reason}`, { render: false });
    this.cancelCanvasObjectResize(reason);
    this.cancelWireSegmentDrag(reason);
    this.cancelRoutePointDrag(reason);
    this.cancelJumpPlacement(reason);
    this.cancelPendingJumpPress(reason, { updateHud: false });
    this.jumpLinkCreate = null;
    if (this.commentBoxDrag) {
      this.replaceCanvasObjectSceneFromRaw("comment", this.commentBoxDrag.beforeRaw, {
        index: this.commentBoxDrag.index,
        mutateProduction: false,
        select: true,
        label: `comment drag cancel ${reason}`
      });
      this.commentBoxDrag = null;
    }
    this.pendingDrag = null;
    if (this.dragSession?.placementDiagnostics) {
      this.lastPlacementDiagnostics = this.dragSession.placementDiagnostics;
    }
    this.dragSession = null;
    this.panState = null;
    if (this.wireCreate?.rewire) {
      const restoreConnectorInspector = this.wireCreate.rewire.pointerId != null;
      this.recordRewireDiagnostic("cancel", { rejectionReason: reason });
      this.finishWireInteraction({ restoreSelection: true, reason });
      if (restoreConnectorInspector && this.ready) this.updateSelectionHud();
    } else {
      this.wireCreate = null;
    }
    this.cancelMarquee(reason, { updateCursor: false, render: false });
    this.canvas?.classList.remove("dragging", "panning", "wire-creating", "resizing");
    this.clearHoverState(reason, { render: false });
    this.updateCanvasCursor();
    if (updateHud) this.updateInteractionHud(reason);
    this.updatePlacementDebugHud(`cancel ${reason}`);
  }

  cancelRoutePointDrag(reason = "cancelled") {
    const drag = this.routePointDrag;
    if (!drag) return false;
    if (drag.moved) {
      const wire = this.scene.getWire(drag.wireId);
      if (wire) {
        wire.routePoints = cloneRoutePoints(drag.beforePoints);
        this.scene.dirtyWires.add(wire.id);
        this.scene.refreshWireIndexes([wire.id]);
        const dirtyStats = this.renderer.updateDirty(this.scene, {
          wireIds: [wire.id],
          refreshCableHops: false,
        });
        this.lastDirtyWireIds = new Set([wire.id]);
        this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
        this.renderer.setRenderOptions(this.renderOptions);
        this.hud?.setMetric("route point cancel", `${reason} reverted ${wire.id}`);
        this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
      }
    }
    this.routePointDrag = null;
    return true;
  }

  cancelWireSegmentDrag(reason = "cancelled") {
    const drag = this.wireSegmentDrag;
    if (!drag) return false;
    if (drag.moved) {
      const wire = this.scene.getWire(drag.wireId);
      if (wire) {
        wire.routePoints = cloneRoutePoints(drag.beforePoints);
        this.scene.dirtyWires.add(wire.id);
        this.scene.refreshWireIndexes([wire.id]);
        const dirtyStats = this.renderer.updateDirty(this.scene, {
          wireIds: [wire.id],
          refreshCableHops: false
        });
        this.lastDirtyWireIds = new Set([wire.id]);
        this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
        this.renderer.setRenderOptions(this.renderOptions);
        this.hud?.setMetric("segment cancel", `${reason} reverted ${wire.id}`);
        this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
      }
    }
    this.wireSegmentDrag = null;
    return true;
  }

  hoverOwnerKey(state = this.hoverState) {
    if (!state) return "none";
    if (state.infoBox?.key) return `info-box:${state.infoBox.key}`;
    if (state.loomPortal?.key) return `loom-portal:${state.loomPortal.key}`;
    if (state.routePoint?.wire?.id) return `route-point:${state.routePoint.wire.id}:${state.routePoint.pointIndex}`;
    if (state.connector?.device?.id && state.connector?.connector?.id) {
      return `connector:${state.connector.device.id}:${state.connector.connector.id}`;
    }
    if (state.loom?.loomId) return `loom:${state.loom.loomId}:${state.loom.part || "trunk"}`;
    if (state.wire?.wire?.id) return `wire:${state.wire.wire.id}`;
    if (state.device?.id) return `device:${state.device.id}`;
    return "none";
  }

  setHoverState(nextState, reason = "hover") {
    const state = nextState || emptyHoverState();
    const nextOwner = this.hoverOwnerKey(state);
    const previousOwner = this.lastHoverOwnerKey || this.hoverOwnerKey();
    this.hoverState = state;
    if (nextOwner !== previousOwner) {
      this.hoverTransitionCount += 1;
      this.hud?.setMetric("hover transition", `${this.hoverTransitionCount} ${previousOwner} -> ${nextOwner} (${reason})`);
    }
    this.lastHoverOwnerKey = nextOwner;
    this.hud?.setMetric("hover owner", nextOwner);
    return state;
  }

  updateHover(world, screenPoint = null) {
    const tolerance = this.hitToleranceWorld();
    const infoBoxHit = screenPoint ? this.renderer?.hitTestConnectorInfoBox?.(screenPoint) : null;
    if (infoBoxHit) {
      this.lastJumpHoverDiagnostics = jumpHoverDiagnostics({
        idleHoverOwner: jumpIdleHoverPrecedence({ infoBoxHit: true }).owner
      });
      this.setHoverState({
        ...emptyHoverState(),
        infoBox: infoBoxHit,
        screenPoint,
        candidateCount: 1,
        hitMs: 0
      }, "connector-info-hover");
      this.updateCanvasCursor();
      this.updateInteractionHud("connector-info-hover", { candidates: 1, ms: 0 });
      this.scheduleRender();
      return;
    }
    const portalHit = hitTestLoomPortal(this.scene, world, tolerance);
    if (portalHit) {
      this.setHoverState({ ...emptyHoverState(), loomPortal: portalHit, screenPoint,
        candidateCount: 1, hitMs: 0 }, "loom-portal-hover");
      this.updateCanvasCursor();
      this.updateInteractionHud("loom-portal-hover", portalHit);
      this.scheduleRender();
      return;
    }
    const jumpBodyHit = this.hitTestJumpPressTarget(world);
    if (jumpBodyHit.device) {
      let suppressedConnectorHit = { connector: null, candidates: 0, ms: 0 };
      let suppressedWireHit = { wire: null, candidates: 0, ms: 0 };
      if (this.debugJumpNodes || engineDebugHudEnabled()) {
        suppressedConnectorHit = hitTestConnector(this.scene, world, this.connectorHitToleranceWorld(), this.camera.zoom);
        suppressedWireHit = hitTestWire(this.scene, world, tolerance);
      }
      const hoverOwnership = jumpIdleHoverPrecedence({
        jumpBodyHit: true,
        connectorHit: Boolean(suppressedConnectorHit.connector),
        wireHit: Boolean(suppressedWireHit.wire)
      });
      this.lastJumpHoverDiagnostics = jumpHoverDiagnostics({
        idleHoverOwner: hoverOwnership.owner,
        jumpBodyHit: true,
        jumpBodyHitId: jumpBodyHit.device.id,
        connectorHoverSuppressedByJump: hoverOwnership.connectorHoverSuppressedByJump,
        wireHoverSuppressedByJump: hoverOwnership.wireHoverSuppressedByJump,
        pairedPortalRevealedByHover: Boolean(this.scene.jumpLinkForNode(jumpBodyHit.device.id))
      });
      this.setHoverState({
        ...emptyHoverState(),
        device: jumpBodyHit.device,
        screenPoint,
        candidateCount: jumpBodyHit.candidates + suppressedConnectorHit.candidates + suppressedWireHit.candidates,
        hitMs: jumpBodyHit.ms + suppressedConnectorHit.ms + suppressedWireHit.ms
      }, "jump-body-hover");
      this.updateCanvasCursor();
      this.updateInteractionHud("jump-body-hover", jumpBodyHit);
      this.updateJumpNodeDebugSnapshot("jump-body-hover");
      this.scheduleRender();
      return;
    }
    const selectedLoomPoint = hitTestSelectedLoomRoutePoint(this.scene, world, tolerance);
    if (selectedLoomPoint) {
      this.setHoverState({ ...emptyHoverState(), loom: selectedLoomPoint, screenPoint,
        candidateCount: 1, hitMs: 0 }, "loom-route-point-hover");
      this.updateCanvasCursor();
      this.updateInteractionHud("loom-route-point-hover");
      this.scheduleRender();
      return;
    }
    const gatewayHit = hitTestLoomGateway(this.scene, world, tolerance);
    if (gatewayHit) {
      this.setHoverState({ ...emptyHoverState(), loom: gatewayHit, screenPoint,
        candidateCount: 1, hitMs: 0 }, "loom-gateway-hover");
      this.lastJumpHoverDiagnostics = jumpHoverDiagnostics({ idleHoverOwner: "loom-gateway" });
      this.updateCanvasCursor();
      this.updateInteractionHud("loom-gateway-hover");
      this.scheduleRender();
      return;
    }
    let connectorHit = hitTestConnector(this.scene, world, this.connectorHitToleranceWorld(), this.camera.zoom);
    if (!this.wireCreate && isJumpConnectorHit(connectorHit.connector)) {
      connectorHit = { connector: null, candidates: connectorHit.candidates, ms: connectorHit.ms };
    }
    let routeHit = !connectorHit.connector && this.shouldHitTestRoutePoints()
      ? this.hitTestEditableRoutePoint(world, tolerance * 1.2)
      : { routePoint: null, candidates: 0, ms: 0 };
    const pathHit = !connectorHit.connector && (!routeHit.routePoint || this.scene.isOrdinaryOrthogonalWire?.(routeHit.routePoint.wire))
      ? hitTestWire(this.scene, world, tolerance, { zoom: this.camera.zoom }) : null;
    if (pathHit && routeHit.routePoint && HitTest.shortOrthogonalSpanWins?.(this.scene, routeHit.routePoint, pathHit.wire, this.camera.zoom)) {
      routeHit = { ...routeHit, routePoint: null };
    }
    const trunkHit = !connectorHit.connector && !routeHit.routePoint
      ? hitTestLoomTrunk(this.scene, world, tolerance)
      : null;
    if (trunkHit) {
      this.setHoverState({ ...emptyHoverState(), loom: trunkHit, screenPoint,
        candidateCount: 1, hitMs: 0 }, "loom-trunk-hover");
      this.lastJumpHoverDiagnostics = jumpHoverDiagnostics({ idleHoverOwner: "loom-trunk" });
      this.updateCanvasCursor();
      this.updateInteractionHud("loom-trunk-hover");
      this.scheduleRender();
      return;
    }
    const wireHit = routeHit.routePoint || connectorHit.connector
      ? { wire: null, candidates: 0, ms: 0 }
      : pathHit || hitTestWire(this.scene, world, tolerance, { zoom: this.camera.zoom });
    let deviceHit = { device: null, ms: 0 };
    if (!routeHit.routePoint && !connectorHit.connector && !wireHit.wire) {
      const foregroundObjectHit = this.hitTestPreciseCanvasObject(world, tolerance, {
        kinds: ["comment", "title-block", "image-object", "led-surface"]
      });
      deviceHit = foregroundObjectHit.device
        ? { device: foregroundObjectHit.device, ms: foregroundObjectHit.ms }
        : hitTestDevice(this.scene, world, device => !isCanvasObjectKind(device) && !isJumpNodeDevice(device));
      if (!deviceHit.device) {
        const areaHit = this.hitTestPreciseCanvasObject(world, tolerance, { kinds: ["area"] });
        if (areaHit.device) deviceHit = { device: areaHit.device, ms: areaHit.ms };
      }
    }
    const nextState = {
      device: deviceHit.device,
      connector: connectorHit.connector,
      wire: wireHit.wire,
      routePoint: routeHit.routePoint,
      infoBox: null,
      loom: null,
      screenPoint,
      candidateCount: routeHit.candidates + connectorHit.candidates + wireHit.candidates,
      hitMs: routeHit.ms + connectorHit.ms + wireHit.ms + deviceHit.ms
    };
    this.lastJumpHoverDiagnostics = jumpHoverDiagnostics({
      idleHoverOwner: jumpIdleHoverPrecedence({
        routePointHit: Boolean(routeHit.routePoint),
        connectorHit: Boolean(connectorHit.connector),
        wireHit: Boolean(wireHit.wire),
        deviceHit: Boolean(deviceHit.device)
      }).owner
    });
    this.setHoverState(nextState, "hover");
    this.updateCanvasCursor();
    this.updateInteractionHud("hover");
    this.scheduleRender();
  }

  clearHoverState(reason = "clear", { render = false } = {}) {
    if (!this.hasHoverState()) return false;
    this.setHoverState(emptyHoverState(), reason);
    this.hoverCleanupCount += 1;
    this.hud?.setMetric("hover cleanup", `${this.hoverCleanupCount} (${reason})`);
    this.updateCanvasCursor();
    if (render) this.scheduleRender();
    return true;
  }

  hasHoverState() {
    return Boolean(this.hoverState.device || this.hoverState.connector || this.hoverState.wire
      || this.hoverState.routePoint || this.hoverState.infoBox || this.hoverState.loom || this.hoverState.loomPortal);
  }

  hasSelection() {
    return Boolean(
      this.scene.selectedIds.size
      || this.scene.selectedRackIds.size
      || this.scene.selectedWireIds.size
      || this.scene.selectedConnectorKeys.size
      || this.scene.selectedRoutePointKeys.size
      || this.scene.selectedJumpLinkId
      || this.scene.selectedLoomIds.size
      || this.scene.selectedLoomPortalKey
    );
  }

  contextMenuTarget(event) {
    const point = this.eventPoint(event);
    const world = screenToWorld(this.camera, point);
    const tolerance = this.hitToleranceWorld();
    let cableHit;
    const wireAtPointer = () => cableHit ??= hitTestWire(this.scene, world, tolerance, { zoom: this.camera.zoom });
    const portalHit = hitTestLoomPortal(this.scene, world, tolerance);
    if (portalHit) return { type: "loom", loomId: portalHit.loomId,
      part: "portal", portalKey: portalHit.key, clickedWorld: { ...world } };
    if (this.shouldHitTestRoutePoints()) {
      const routeHit = this.hitTestEditableRoutePoint(world, tolerance * 1.2);
      if (routeHit.routePoint && (!this.scene.isOrdinaryOrthogonalWire?.(routeHit.routePoint.wire) ||
          !HitTest.shortOrthogonalSpanWins?.(this.scene, routeHit.routePoint, wireAtPointer().wire, this.camera.zoom))) {
        const wire = routeHit.routePoint.wire;
        const point = wire.routePoints?.[routeHit.routePoint.pointIndex];
        return {
          type: "wire-corner",
          wireId: wire.sourceId || wire.id,
          engineWireId: wire.id,
          pointIndex: routeHit.routePoint.pointIndex,
          clickedWorld: { ...world },
          nearestPoint: point ? { ...point } : { ...world }
        };
      }
    }
    const connectorHit = hitTestConnector(this.scene, world, this.connectorHitToleranceWorld(), this.camera.zoom);
    if (connectorHit.connector) {
      const device = connectorHit.connector.device;
      if (isJumpConnectorHit(connectorHit.connector)) return this.contextMenuObjectTarget(device);
      return {
        type: "connector",
        deviceId: device.sourceId || device.id,
        engineDeviceId: device.id,
        connectorId: connectorHit.connector.connector.id,
        rackPresentation: connectorHit.connector.rackPresentation || null
      };
    }
    const loomHit = hitTestLoom(this.scene, world, tolerance);
    if (loomHit && loomHit.part !== "trunk") return { type: "loom", loomId: loomHit.loomId, ...loomHit,
      clickedWorld: { ...world } };
    const wireHit = wireAtPointer();
    if (wireHit.wire) {
      const wire = wireHit.wire.wire;
      if (wire.stageboxAssemblyId) return this.contextMenuObjectTarget(this.scene.getDevice(wire.stageboxAssemblyId));
      const renderedPoints = wireHit.wire.breakout?.points || this.scene.wireRenderPolyline(wire);
      const segment = renderedPoints.slice(wireHit.wire.segmentIndex, wireHit.wire.segmentIndex + 2);
      return {
        type: "wire",
        wireId: wire.sourceId || wire.id,
        engineWireId: wire.id,
        clickedWorld: { ...world },
        nearestPoint: wireHit.wire.point ? { ...wireHit.wire.point } : { ...world },
        segmentIndex: wireHit.wire.segmentIndex,
        segmentOrientation: wire.routeStyle === "orthogonal"
          ? segmentOrientationLabel(segment[0], segment[1])
          : "curve",
        loomedBreakout: Boolean(wireHit.wire.breakout)
      };
    }
    if (loomHit) return { type: "loom", loomId: loomHit.loomId, ...loomHit,
      clickedWorld: { ...world } };
    const foregroundObjectHit = this.hitTestPreciseCanvasObject(world, tolerance, {
      kinds: ["comment", "title-block", "image-object", "led-surface"]
    });
    if (foregroundObjectHit.device) return this.contextMenuObjectTarget(foregroundObjectHit.device);
    const deviceHit = hitTestDevice(this.scene, world, device => !isCanvasObjectKind(device) && !isJumpNodeDevice(device));
    if (deviceHit.device) return this.contextMenuObjectTarget(deviceHit.device);
    const rackHit = hitTestRack(this.scene, world);
    if (rackHit.rack) {
      this.recordRackCanvasDiagnostic("context rack frame", {
        rackId: rackHit.rack.id,
        chosenAction: "open rack context menu",
        hitCandidates: rackHit.candidates
      });
      return {
        type: "rack",
        rackId: rackHit.rack.id,
        sourceId: rackHit.rack.id
      };
    }
    const areaHit = this.hitTestPreciseCanvasObject(world, tolerance, { kinds: ["area"] });
    if (areaHit.device) return this.contextMenuObjectTarget(areaHit.device);
    return null;
  }

  contextMenuObjectTarget(device) {
    if (!device) return null;
    const rackId = this.scene.deviceRackId(device);
    const rack = rackId ? this.scene.getRack(rackId) : null;
    if (rack) {
      this.recordRackCanvasDiagnostic("context child device", {
        engineChildId: device.id,
        productionChildId: device.sourceId || device.id,
        rackId,
        chosenAction: "open rack context menu"
      });
      return {
        type: "rack",
        rackId,
        sourceId: rackId,
        engineDeviceId: device.id
      };
    }
    return {
      type: engineContextTargetType(device),
      sourceId: device.sourceId || device.id,
      engineDeviceId: device.id
    };
  }

  interactionRenderState() {
    const compatibility = this.currentWireCompatibility();
    const creationRoute = this.ordinaryWireCreationRoute?.(this.wireCreate, compatibility);
    const rejectionReason = this.wireCreate?.rewire
      ? this.wireRewireRejectionReason(this.wireCreate.target, compatibility)
      : compatibility.reason || creationRoute?.targetError;
    const wireTargetValid = this.wireCreate?.target ? compatibility.valid && !rejectionReason : false;
    const tempTo = this.wireCreate?.gatewayHover?.point || this.wireCreate?.target?.point || this.wireCreate?.pointerWorld;
    const rewire = this.wireCreate?.rewire;
    const target = this.wireCreate?.target;
    const repaired = rewire && target && !this.wireCreate.loomId && !this.wireCreate.gatewayHover
      ? this.scene.previewOrthogonalRewire?.(rewire.originalWire, rewire.detachedSide, target.device.id,
        target.connector?.id || "", target.anchorId || target.anchor?.id || "", target.rackPresentation || null)
      : null;
    const previewFrom = rewire?.loomTail ? rewire.loomTail.gatewayPoint
      : rewire?.detachedSide === "from" ? tempTo
      : this.wireCreate?.loomExitPoint || this.wireCreate?.from?.point;
    const previewTo = rewire?.loomTail ? tempTo
      : rewire?.detachedSide === "from" ? this.wireCreate?.from?.point : tempTo;
    const exitDirection = hit => this.scene.connectorExitDirection?.(hit?.device, hit?.connector, hit?.anchorId);
    const fixedDirection = this.wireCreate?.loomExitPoint || rewire?.loomTail ? null : exitDirection(this.wireCreate?.from);
    const targetDirection = this.wireCreate?.gatewayHover ? null : exitDirection(this.wireCreate?.target);
    const tempRoute = repaired || creationRoute || (this.wireCreate
      ? rewire
        ? rewire.loomTail
          ? this.wireRouteForEndpoints(previewFrom, previewTo, this.wireCreate)
          : rewirePreviewRoute(rewire.originalWire, previewFrom, previewTo, rewire.detachedSide)
        : this.wireRouteForEndpoints(previewFrom, previewTo)
      : null);
    const tempWire = this.wireCreate && !creationRoute?.blocked
      ? {
        from: repaired?.from || creationRoute?.from || previewFrom,
        to: repaired?.to || creationRoute?.to || previewTo,
        fromDirection: !rewire?.loomTail && rewire?.detachedSide === "from" ? targetDirection : fixedDirection,
        toDirection: !rewire?.loomTail && rewire?.detachedSide === "from" ? fixedDirection : targetDirection,
        color: this.wireCreate.color,
        cableType: this.wireCreate.cableType,
        ...(rewire ? { fiberMode: rewire.originalWire.fiberMode, previewFixedHit: this.wireCreate.from } : {}),
        colorSegments: Object.freeze([...(this.wireCreate.colorSegments || [])]),
        routeStyle: tempRoute.routeStyle,
        routePoints: tempRoute.routePoints,
        manualRoute: Boolean(this.wireCreate.manual || creationRoute?.manualRoute),
        opacity: this.wireCreate.manual ? 0.5 : 1,
        sourceHit: rewire?.detachedSide === "from" ? this.wireCreate.target : this.wireCreate.from,
        targetHit: this.wireCreate.target,
        targetPoint: this.wireCreate.target?.point || null,
        validTarget: wireTargetValid,
        targetError: rejectionReason || ""
      }
      : null;
    const loomEntryTempWire = this.wireCreate?.loomId && this.wireCreate.loomEntryPoint
      ? {
        from: this.wireCreate.from.point,
        to: this.wireCreate.loomEntryPoint,
        fromDirection: exitDirection(this.wireCreate.from),
        color: this.wireCreate.color,
        cableType: this.wireCreate.cableType,
        colorSegments: Object.freeze([...(this.wireCreate.colorSegments || [])]),
        routeStyle: this.wireCreate.loomEntryRouteStyle || this.wireCreate.routeStyle,
        routePoints: this.wireCreate.loomEntryRoutePoints || [],
        manualRoute: Boolean(this.wireCreate.manual),
        opacity: 1,
        sourceHit: this.wireCreate.from,
        targetHit: this.wireCreate.target,
        targetPoint: null,
        validTarget: true,
        targetError: ""
      }
      : null;
    const multiTempWires = this.wireCreate?.multiLedSources?.length
      ? this.wireCreate.multiLedSources.map(source => {
        const sourceHit = hitForSceneWireEndpoint(
          this.scene,
          { fromDeviceId: source.deviceId, fromConnectorId: source.connectorId },
          "from"
        );
        const targetHit = this.wireCreate.target?.virtualSurfaceTarget
          ? ledSurfaceVirtualHit(this.wireCreate.target.device, this.wireCreate.target.point, sourceHit)
          : this.wireCreate.target;
        const targetPoint = targetHit?.point || this.wireCreate.pointerWorld;
        if (!sourceHit || !targetPoint) return null;
        const sourceCompatibility = targetHit ? engineCompatibilitySummary(sourceHit, targetHit) : null;
        const route = this.wireRouteForEndpoints(sourceHit.point, targetPoint);
        return {
          from: sourceHit.point,
          to: targetPoint,
          color: this.wireCreate.color,
          cableType: this.wireCreate.cableType,
          colorSegments: Object.freeze([...(this.wireCreate.colorSegments || [])]),
          routeStyle: route.routeStyle,
          routePoints: route.routePoints,
          sourceHit,
          targetHit,
          targetPoint: targetHit?.point || null,
          validTarget: Boolean(sourceCompatibility?.valid),
          targetError: sourceCompatibility?.reason || ""
        };
      }).filter(Boolean)
      : [];
    return {
      hoveredLoom: this.hoverState.loom,
      loomJumpHoverStates: this.loomJumpHoverStates(),
      loomJumpPreviews: this.loomJumpDragPreviews(),
      hoveredLoomPortal: this.hoverState.loomPortal,
      selectedLoomPortalKey: this.scene.selectedLoomPortalKey || "",
      loomPortalPlacement: this.loomPortalPlacement ? structuredClone(this.loomPortalPlacement) : null,
      loomDragPreview: this.loomHeadDrag?.previewPlan ? {
        plan: this.loomHeadDrag.previewPlan,
        loom: this.loomHeadDrag.previewLoom
      } : null,
      loomRewirePreview: rewire?.loomTail ? {
        loomId: rewire.loomTail.loomId,
        externalWireId: rewire.originalWire.id,
        externalEnd: rewire.detachedSide
      } : null,
      hoveredConnector: this.hoverState.connector,
      hoveredInfoBox: this.hoverState.infoBox,
      hoveredDevice: this.hoverState.device,
      hoveredWire: this.hoverState.wire,
      hoveredRoutePoint: this.routePointDrag ? null : this.hoverState.routePoint,
      activeWireEdit: this.routePointDrag
        ? { mode: "route-point", wireId: this.routePointDrag.wireId, pointIndex: this.routePointDrag.pointIndex }
        : this.wireSegmentDrag
          ? { mode: "wire-segment", wireId: this.wireSegmentDrag.wireId, segmentIndex: this.wireSegmentDrag.segmentIndex }
          : null,
      snapGuides: this.jumpPlacement?.guides || this.dragSession?.snapGuides
        || this.loomHeadDrag?.lastSnap?.guides || this.loomPortalPlacement?.guides || this.loomCreate?.guides
        || this.routePointDrag?.cornerSnap?.guides || this.wireSegmentDrag?.lastSnap?.guides || null,
      snapDebugVisual: this.snapDebugVisualState(),
      hoverScreenPoint: this.hoverState.screenPoint,
      selectedConnectors: this.scene.selectedConnectorKeys,
      qsfpBreakoutPlans: this.qsfpBreakoutPlans?.(),
      selectedQsfpBreakout: this.scene.selectedBreakout,
      selectedRoutePoints: this.scene.selectedRoutePointKeys,
      suppressedWireIds: rewire ? new Set([rewire.wireId]) : new Set(),
      wireCreationNotice: this.wireCreate?.target
        ? this.wireCreate.progressive?.active ? rejectionReason || ""
          : compatibility.valid && creationRoute?.blocked ? "No clear connector exit" : ""
        : "",
      tempWire: multiTempWires[0] || tempWire,
      tempWires: loomEntryTempWire ? [loomEntryTempWire, tempWire].filter(Boolean) : multiTempWires,
      gatewayHover: this.wireCreate?.gatewayHover || null,
      loomPreview: this.multiCorePlacement?.A ? { points: [this.multiCorePlacement.A, this.multiCorePlacement.cursor || this.multiCorePlacement.A], routeStyle: "bezier" } : this.loomCreate ? {
        points: loomCreationPreviewPoints(this.loomCreate, this.camera.zoom),
        routeStyle: this.loomCreate.routeStyle
      } : null,
      multiCorePlacementPreview: this.multiCorePlacement?.A ? ["A", "B"].map(role => ({
        id: `multi-core-preview-${role}`, kind: "device", color: "rgba(50,182,255,.12)",
        ...(role === "A" ? this.multiCorePlacement.A : this.multiCorePlacement.cursor || this.multiCorePlacement.A),
        width: this.multiCorePlacement.definition.ends[role].width,
        height: this.multiCorePlacement.definition.ends[role].height
      })) : [],
      jumpPlacementGhost: this.jumpPlacement?.center
        ? {
            center: { ...this.jumpPlacement.center },
            radius: JUMP_NODE_SIZE / 2,
            role: JUMP_NODE_ROLE.neutral,
            color: JUMP_NODE_ROLE_COLORS.neutral,
            opacity: 0.5
          }
        : null,
      jumpLinkPreview: this.jumpLinkPreviewState(),
      jumpLinkOverlays: this.visibleJumpLinkOverlays(),
      wirePlayback: this.wirePlaybackOverlayState(),
      selectedJumpLinkId: this.scene.selectedJumpLinkId || "",
      pairedJumpHighlightIds: this.pairedJumpHighlightIds(),
      marquee: this.marqueeState?.active ? normalizedWorldRect(this.marqueeState.startWorld, this.marqueeState.currentWorld) : null
    };
  }

  jumpLinkPreviewState() {
    if (!this.jumpLinkCreate?.fromPoint) return null;
    const targetPoint = this.jumpLinkCreate.target?.point || this.jumpLinkCreate.pointerWorld;
    const compatibility = this.jumpLinkCreate.compatibility || { valid: false };
    const fromRole = this.scene.jumpNodeRole(this.jumpLinkCreate.fromJumpId)?.role || JUMP_NODE_ROLE.neutral;
    const fromColor = jumpNodeRoleColor(fromRole === JUMP_NODE_ROLE.input ? JUMP_NODE_ROLE.input : JUMP_NODE_ROLE.output);
    const toColor = compatibility.valid
      ? jumpNodeRoleColor(JUMP_NODE_ROLE.input)
      : "rgba(119,132,146,.72)";
    const points = jumpLinkBezierPolyline(this.jumpLinkCreate.fromPoint, targetPoint);
    return {
      from: { ...this.jumpLinkCreate.fromPoint },
      to: { ...targetPoint },
      points,
      geometry: "bezier",
      sampledPointCount: points.length,
      fromColor,
      toColor,
      valid: Boolean(compatibility.valid),
      mode: "preview",
      targetJumpId: this.jumpLinkCreate.target?.device?.id || "",
      reason: compatibility.reason || ""
    };
  }

  visibleJumpLinkOverlays() {
    const overlays = new Map();
    const addLink = (link, mode) => {
      if (!link?.id || overlays.has(link.id)) return;
      const outputDevice = this.scene.getDevice(link.outputJumpId);
      const inputDevice = this.scene.getDevice(link.inputJumpId);
      if (!outputDevice || !inputDevice) return;
      const from = this.jumpNodeCenter(outputDevice);
      const to = this.jumpNodeCenter(inputDevice);
      const points = jumpLinkBezierPolyline(from, to);
      overlays.set(link.id, {
        id: link.id,
        outputJumpId: link.outputJumpId,
        inputJumpId: link.inputJumpId,
        from,
        to,
        points,
        geometry: "bezier",
        sampledPointCount: points.length,
        fromColor: jumpNodeRoleColor(JUMP_NODE_ROLE.output),
        toColor: jumpNodeRoleColor(JUMP_NODE_ROLE.input),
        mode
      });
    };
    if (this.scene.selectedJumpLinkId) {
      addLink(this.scene.getJumpLink(this.scene.selectedJumpLinkId), "link-selected");
    }
    [...this.scene.selectedIds].forEach(id => {
      const device = this.scene.getDevice(id);
      if (!isJumpNodeDevice(device)) return;
      addLink(this.scene.jumpLinkForNode(id), "pair-selected");
    });
    const hoveredDevice = this.hoverState.device?.device || this.hoverState.device || this.hoverState.connector?.device || null;
    if (isJumpNodeDevice(hoveredDevice)) addLink(this.scene.jumpLinkForNode(hoveredDevice.id), "hover");
    return [...overlays.values()];
  }

  hitTestVisibleJumpLink(worldPoint, screenTolerancePx = 8) {
    const start = performance.now();
    const tolerance = this.hitToleranceWorld(screenTolerancePx);
    let best = null;
    let candidates = 0;
    this.visibleJumpLinkOverlays().forEach(overlay => {
      const link = overlay?.id ? this.scene.getJumpLink(overlay.id) : null;
      const points = Array.isArray(overlay.points) && overlay.points.length > 2
        ? overlay.points
        : jumpLinkBezierPolyline(overlay.from, overlay.to);
      if (!link || points.length < 2) return;
      candidates += 1;
      const hit = HitTest.distanceToPolyline(points, worldPoint);
      if (hit.distance <= tolerance && (!best || hit.distance < best.distance)) {
        best = { link, overlay, points, distance: hit.distance, point: hit.point, segmentIndex: hit.segmentIndex };
      }
    });
    return {
      link: best?.link || null,
      overlay: best?.overlay || null,
      points: best?.points || [],
      distance: best?.distance ?? Infinity,
      point: best?.point || null,
      segmentIndex: best?.segmentIndex ?? -1,
      candidates,
      ms: performance.now() - start
    };
  }

  jumpToPair(jumpId, options = {}) {
    if (!this.ready) return false;
    this.jumpActionDiagnostics.jumpToPairHandlerCount += 1;
    const sourceId = String(jumpId || this.scene.primarySelectedJumpId || "");
    const pairedId = this.scene.pairedJumpId(sourceId);
    const paired = pairedId ? this.scene.getDevice(pairedId) : null;
    const cameraBefore = cloneCamera(this.camera);
    this.jumpActionDiagnostics.jumpToPairFrom = sourceId;
    this.jumpActionDiagnostics.jumpToPairTo = pairedId || "";
    this.jumpActionDiagnostics.cameraBefore = cameraBefore;
    if (!sourceId || !isJumpNodeDevice(paired)) {
      this.jumpActionDiagnostics.cameraAfter = cloneCamera(this.camera);
      this.updateJumpNodeDebugSnapshot("jump-to-pair-missing");
      return false;
    }
    const beforeZoom = this.camera.zoom;
    const beforeCommandIndex = this.commandIndex;
    this.stopWirePlayback("jump-to-pair", { render: false });
    this.clearJumpMoveArm("jump-to-pair", { updateHud: false });
    this.scene.selectJumpPairPrimary(paired.id);
    const center = this.jumpNodeCenter(paired);
    const cameraResult = this.centerCameraAtWorldPoint(center, "jump-to-pair", { render: false });
    const cameraAfter = cloneCamera(this.camera);
    this.jumpActionDiagnostics.jumpToPairTo = paired.id;
    this.jumpActionDiagnostics.cameraAfter = cameraAfter;
    this.lastJumpPairNavigation = {
      fromJumpId: sourceId,
      toJumpId: paired.id,
      center,
      zoomBefore: beforeZoom,
      zoomAfter: this.camera.zoom,
      cameraBefore,
      cameraAfter,
      commandIndexBefore: beforeCommandIndex,
      commandIndexAfter: this.commandIndex,
      screenPoint: cameraResult.screenPoint || null,
      historyChanged: beforeCommandIndex !== this.commandIndex,
      actionSource: options.actionSource || "api"
    };
    this.hud?.setMetric("jump to pair", `${sourceId} -> ${paired.id}`);
    this.updateSelectionHud();
    this.updateInteractionHud("jump-to-pair");
    this.updateJumpNodeDebugSnapshot("jump-to-pair");
    this.scheduleRender();
    return true;
  }

  centerCameraAtWorldPoint(point, reason = "center-point", { render = true, zoom: zoomOverride = null } = {}) {
    if (!point || !this.canvas) return { ok: false, screenPoint: null };
    const rect = this.canvas.getBoundingClientRect();
    const requestedZoom = Number(zoomOverride);
    const currentZoom = Number(this.camera.zoom);
    const cameraZoom = clamp(
      Number.isFinite(requestedZoom) && requestedZoom > 0
        ? requestedZoom
        : (Number.isFinite(currentZoom) && currentZoom > 0 ? currentZoom : 1),
      ENGINE_MIN_ZOOM,
      ENGINE_MAX_ZOOM
    );
    this.camera.zoom = cameraZoom;
    this.camera.x = Number(point.x) - rect.width / cameraZoom / 2;
    this.camera.y = Number(point.y) - rect.height / cameraZoom / 2;
    this.notifyViewportChange(reason);
    const screenPoint = {
      x: (Number(point.x) - this.camera.x) * cameraZoom,
      y: (Number(point.y) - this.camera.y) * cameraZoom
    };
    if (render) this.scheduleRender();
    return { ok: true, screenPoint };
  }

  playWireTrace(wireId, options = {}) {
    if (!this.ready) return false;
    this.jumpActionDiagnostics.playWireHandlerCount += 1;
    this.jumpActionDiagnostics.playWireStartingWire = String(wireId || "");
    const sourceWire = this.scene.getWire(wireId)
      || this.scene.wires.find(wire => String(wire.sourceId || "") === String(wireId || ""));
    if (!sourceWire || sourceWire.selectable === false) {
      this.jumpActionDiagnostics.playWireResolvedSteps = [];
      this.jumpActionDiagnostics.playWireActive = false;
      this.updateJumpNodeDebugSnapshot("play-wire-missing");
      return false;
    }
    const plan = this.wirePlaybackPlanForWire(sourceWire);
    return this.startWirePlaybackPlan(plan, {
      startingWireId: sourceWire.id,
      startingWireSourceId: sourceWire.sourceId || sourceWire.id,
      actionSource: options.actionSource || "api",
      emptyDebugReason: "play-wire-empty",
      emptyHudLabel: "no playable path"
    });
  }

  playJumpNodeInternalWireTrace(jumpId = "", options = {}) {
    if (!this.ready) return false;
    this.jumpActionDiagnostics.playWireHandlerCount += 1;
    const sourceJumpId = String(jumpId || this.scene.primarySelectedJumpId || "");
    this.jumpActionDiagnostics.playWireStartingWire = sourceJumpId ? `jump:${sourceJumpId}` : "";
    const plan = this.jumpNodeInternalWirePlaybackPlan(sourceJumpId);
    return this.startWirePlaybackPlan(plan, {
      startingWireId: plan.startingWireId || (sourceJumpId ? `jump:${sourceJumpId}` : ""),
      startingWireSourceId: plan.startingWireId || (sourceJumpId ? `jump:${sourceJumpId}` : ""),
      actionSource: options.actionSource || "api",
      emptyDebugReason: "play-jump-internal-wire-empty",
      emptyHudLabel: "no internal jump wire"
    });
  }

  playJumpLinkInternalWireTrace(linkId = "", options = {}) {
    if (!this.ready) return false;
    this.jumpActionDiagnostics.playWireHandlerCount += 1;
    const sourceLinkId = String(linkId || this.scene.selectedJumpLinkId || "");
    this.jumpActionDiagnostics.playWireStartingWire = sourceLinkId ? `jump-link:${sourceLinkId}` : "";
    const plan = this.jumpLinkInternalWirePlaybackPlan(sourceLinkId);
    return this.startWirePlaybackPlan(plan, {
      startingWireId: plan.startingWireId || (sourceLinkId ? `jump-link:${sourceLinkId}` : ""),
      startingWireSourceId: plan.startingWireId || (sourceLinkId ? `jump-link:${sourceLinkId}` : ""),
      actionSource: options.actionSource || "api",
      emptyDebugReason: "play-jump-link-cable-empty",
      emptyHudLabel: "no internal jump cable"
    });
  }

  startWirePlaybackPlan(plan = {}, {
    startingWireId = "",
    startingWireSourceId = "",
    actionSource = "api",
    emptyDebugReason = "play-wire-empty",
    emptyHudLabel = "no playable path"
  } = {}) {
    const steps = Array.isArray(plan.steps) ? plan.steps : [];
    const semanticSteps = Array.isArray(plan.semanticSteps) ? plan.semanticSteps : [];
    this.stopWirePlayback("restart", { render: false });
    if (!steps.length) {
      this.lastPlaybackDiagnostics = {
        active: false,
        reason: emptyHudLabel,
        startingWireId,
        resolvedSteps: []
      };
      this.jumpActionDiagnostics.playWireResolvedSteps = [];
      this.jumpActionDiagnostics.playWireActive = false;
      this.hud?.setMetric("play cable", emptyHudLabel);
      this.updateJumpNodeDebugSnapshot(emptyDebugReason);
      return false;
    }
    const firstWireStep = steps.find(step => step.type !== "teleport");
    const playbackZoom = clamp(WIRE_PLAYBACK_CAMERA_ZOOM, ENGINE_MIN_ZOOM, ENGINE_MAX_ZOOM);
    this.wirePlayback = {
      active: true,
      id: `wire-playback-${Date.now()}`,
      startingWireId,
      startingWireSourceId: startingWireSourceId || startingWireId,
      semanticSteps,
      steps,
      stepIndex: 0,
      progress: 0,
      stepStartedAt: performance.now(),
      startedAt: performance.now(),
      teleportCount: 0,
      playbackZoom,
      lastPoint: firstWireStep?.points?.[0] || null,
      lastPoints: firstWireStep?.points || [],
      commandIndexAtStart: this.commandIndex,
      mutationCountAtStart: this.mutations?.stats?.().mutationCount || 0,
      productionDirtyAtStart: this.productionDirty,
      actionSource
    };
    this.jumpActionDiagnostics.playWireStartingWire = startingWireId;
    this.jumpActionDiagnostics.playWireResolvedSteps = semanticSteps.map(playbackStepSummary);
    this.jumpActionDiagnostics.playWireActive = true;
    this.lastPlaybackJumpPath = semanticSteps.map(playbackPathLabel);
    if (this.wirePlayback.lastPoint) {
      this.centerCameraAtWorldPoint(this.wirePlayback.lastPoint, "play-wire-start", { render: false, zoom: this.wirePlayback.playbackZoom });
    }
    this.recordWirePlaybackDiagnostics("start");
    this.scheduleRender();
    this.requestWirePlaybackFrame();
    return true;
  }

  savedTransceiverStatuses() {
    const mutations = this.mutations, cached = this.savedTransceiverStatusCache;
    if (!mutations) return new Map();
    if (cached?.mutations === mutations && cached.count === mutations.mutationCount
      && cached.assemblies === mutations.root.breakoutAssemblies) return cached.statuses;
    const statuses = collectSavedTransceiverStatuses(mutations.root, this.scene,
      hasQsfpBreakoutData(mutations.root) ? this.qsfpBreakoutValidation() : null);
    this.savedTransceiverStatusCache = { mutations, count: mutations.mutationCount, assemblies: mutations.root.breakoutAssemblies, statuses };
    return statuses;
  }

  wirePlaybackPlanForWire(sourceWire) {
    const statuses = this.savedTransceiverStatuses?.();
    const canTraverse = id => statuses?.get(this.sceneWireForPlaybackId(id)?.sourceId || id)?.status !== "incompatible";
    if (statuses?.get(sourceWire.sourceId || sourceWire.id)?.status === "incompatible") return { semanticSteps: [], steps: [] };
    const stagebox = stageboxSignalPath(this.scene, { wire: sourceWire, canTraverse, polyline: wire => this.playbackPointsForWire(wire) });
    if (stagebox.length) {
      const points = continuousStageboxPoints(stagebox);
      return { semanticSteps: stagebox, steps: [{ type: "stagebox-route", points, durationMs: wirePlaybackDurationMs(points) }] };
    }
    const rawProject = this.mutations?.project || this.api.getProjectData?.() || {};
    const idsToTry = uniqueItems([sourceWire.sourceId || "", sourceWire.id || ""]).filter(Boolean);
    let semanticSteps = [];
    for (const id of idsToTry) {
      semanticSteps = resolvePlayableSignalPath({
        startingWireId: id,
        project: rawProject,
        canTraverse,
        getConnector: endpoint => this.connectorForPlaybackEndpoint(endpoint)
      });
      if (semanticSteps.length) break;
    }
    if (!semanticSteps.length) {
      semanticSteps = [{ type: "wire", wireId: sourceWire.sourceId || sourceWire.id, reverse: false }];
    }
    const steps = semanticSteps.map(step => {
      if (step.type === "teleport") {
        const fromDevice = this.scene.getDevice(step.fromJumpId);
        const toDevice = this.scene.getDevice(step.toJumpId);
        const points = jumpLinkBezierPolyline(this.jumpNodeCenter(fromDevice), this.jumpNodeCenter(toDevice));
        return {
          type: "jump-link",
          fromJumpId: step.fromJumpId,
          toJumpId: step.toJumpId,
          jumpLinkId: step.jumpLinkId || "",
          points,
          color: "#32b6ff",
          durationMs: wirePlaybackDurationMs(points)
        };
      }
      const sceneWire = this.sceneWireForPlaybackId(step.wireId) || sourceWire;
      const points = this.playbackPointsForWire(sceneWire, step.reverse);
      return {
        type: "wire",
        wireId: sceneWire.id,
        sourceWireId: step.wireId || sceneWire.sourceId || sceneWire.id,
        reverse: Boolean(step.reverse),
        points,
        color: sceneWire.color || "#32b6ff",
        durationMs: wirePlaybackDurationMs(points)
      };
    }).filter(step => (
      step.type === "teleport"
        ? step.from && step.to
        : step.points?.length >= 2
    ));
    return { semanticSteps, steps };
  }

  jumpNodeInternalWirePlaybackPlan(jumpId = "") {
    const id = String(jumpId || "");
    const empty = { startingWireId: id ? `jump:${id}` : "", semanticSteps: [], steps: [] };
    if (!id) return empty;
    const link = this.scene.jumpLinkForNode(id);
    if (!link?.id) return empty;
    return this.jumpLinkInternalWirePlaybackPlan(link);
  }

  jumpLinkInternalWirePlaybackPlan(linkOrId = "") {
    const link = typeof linkOrId === "object" && linkOrId
      ? linkOrId
      : this.scene.getJumpLink(String(linkOrId || ""));
    const id = String(link?.id || (typeof linkOrId === "string" ? linkOrId : ""));
    const empty = { startingWireId: id ? `jump-link:${id}` : "", semanticSteps: [], steps: [] };
    if (!link?.id) return empty;
    const outputJump = this.scene.getDevice(link.outputJumpId);
    const inputJump = this.scene.getDevice(link.inputJumpId);
    if (!isJumpNodeDevice(outputJump) || !isJumpNodeDevice(inputJump)) return empty;
    const from = this.jumpNodeCenter(outputJump);
    const to = this.jumpNodeCenter(inputJump);
    const points = jumpLinkBezierPolyline(from, to);
    if (points.length < 2) return empty;
    const semanticSteps = [{
      type: "jump-link",
      jumpLinkId: link.id,
      fromJumpId: link.outputJumpId,
      toJumpId: link.inputJumpId
    }];
    const steps = [{
      type: "jump-link",
      jumpLinkId: link.id,
      fromJumpId: link.outputJumpId,
      toJumpId: link.inputJumpId,
      points,
      color: "#32b6ff",
      durationMs: wirePlaybackDurationMs(points)
    }];
    return {
      startingWireId: `jump-link:${link.id}`,
      semanticSteps,
      steps
    };
  }

  sceneWireForPlaybackId(wireId) {
    const id = String(wireId || "");
    return this.scene.getWire(id)
      || this.scene.wires.find(wire => String(wire.sourceId || "") === id)
      || null;
  }

  connectorForPlaybackEndpoint(endpoint = {}) {
    const deviceId = String(endpoint.deviceId || endpoint.instanceId || "");
    const connectorId = String(endpoint.connectorId || "");
    if (!deviceId || !connectorId) return null;
    const device = this.scene.getDevice(deviceId)
      || this.scene.devices.find(item => String(item.sourceId || item.id) === deviceId);
    return device?.connectorsById?.get?.(connectorId)
      || (device?.connectors || []).find(connector => String(connector?.id || "") === connectorId)
      || null;
  }

  playbackPointsForWire(wire, reverse = false) {
    const basePoints = this.scene.wireRenderPolyline(wire);
    const points = this.renderOptions.cableHops === false
      ? basePoints
      : applyCableHopsToPolyline(basePoints, this.renderer?.cableHopMap?.get(wire.id));
    const clean = points.map(point => ({ x: Number(point.x), y: Number(point.y) }))
      .filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
    return reverse ? clean.reverse() : clean;
  }

  requestWirePlaybackFrame() {
    if (!this.wirePlayback?.active || this.wirePlaybackFrame) return;
    this.wirePlaybackFrame = requestAnimationFrame(now => {
      this.wirePlaybackFrame = null;
      this.advanceWirePlayback(now);
    });
  }

  advanceWirePlayback(now = performance.now()) {
    const state = this.wirePlayback;
    if (!state?.active) return;
    const step = state.steps[state.stepIndex];
    if (!step) {
      if (!state.completedAt) {
        state.completedAt = now;
        state.holdUntil = now + WIRE_PLAYBACK_COMPLETE_HOLD_MS;
        state.progress = 1;
        this.recordWirePlaybackDiagnostics("complete");
        this.scheduleRender();
      }
      if (now >= state.holdUntil) {
        this.stopWirePlayback("complete");
        return;
      }
      this.requestWirePlaybackFrame();
      return;
    }
    if (step.type === "teleport") {
      state.teleportCount += 1;
      state.lastPoint = step.to;
      state.lastPoints = [];
      state.stepIndex += 1;
      state.progress = state.steps[state.stepIndex] ? 0 : 1;
      state.stepStartedAt = now;
      this.centerCameraAtWorldPoint(step.to, "play-wire-teleport", { render: false, zoom: state.playbackZoom });
      this.recordWirePlaybackDiagnostics("teleport");
      this.scheduleRender();
      this.requestWirePlaybackFrame();
      return;
    }
    const duration = Math.max(1, Number(step.durationMs) || 1);
    const progress = Math.max(0, Math.min(1, (now - Number(state.stepStartedAt || now)) / duration));
    state.progress = progress;
    state.lastPoints = step.points;
    const easedProgress = wirePlaybackEase(progress);
    const playbackPoint = polylinePointAtDistance(step.points, polylineLength(step.points) * easedProgress);
    if (playbackPoint) {
      state.lastPoint = playbackPoint;
      this.centerCameraAtWorldPoint(playbackPoint, "play-wire-follow", { render: false, zoom: state.playbackZoom });
    }
    if (progress >= 1) state.lastPoint = step.points.at(-1) || state.lastPoint;
    if (progress >= 1) {
      state.stepIndex += 1;
      state.progress = state.steps[state.stepIndex] ? 0 : 1;
      state.stepStartedAt = now;
    }
    this.recordWirePlaybackDiagnostics(progress >= 1 ? "step-complete" : "frame");
    this.scheduleRender();
    this.requestWirePlaybackFrame();
  }

  wirePlaybackOverlayState() {
    const state = this.wirePlayback;
    if (!state?.active) return null;
    if (state.completedAt) {
      return {
        active: true,
        stepIndex: state.stepIndex,
        stepType: "complete",
        wireId: state.steps.at(-1)?.wireId || "",
        points: state.lastPoints || [],
        progress: 1,
        dot: state.lastPoint || null,
        startingWireId: state.startingWireId,
        ...(state.steps.at(-1)?.breakoutEndpoints ? { breakoutEndpoints: state.steps.at(-1).breakoutEndpoints } : {})
      };
    }
    const step = state.steps[state.stepIndex] || null;
    if (!step) return null;
    if (step.type === "teleport") {
      return {
        active: true,
        stepIndex: state.stepIndex,
        stepType: "teleport",
        points: [],
        progress: 1,
        dot: step.to || state.lastPoint || null,
        startingWireId: state.startingWireId
      };
    }
    return {
      active: true,
      stepIndex: state.stepIndex,
      stepType: step.type || "wire",
      wireId: step.wireId || "",
      jumpLinkId: step.jumpLinkId || "",
      points: step.points || [],
      progress: state.progress || 0,
      dot: null,
      color: step.color || "#32b6ff",
      ...(step.breakoutEndpoints ? { breakoutEndpoints: step.breakoutEndpoints } : {}),
      startingWireId: state.startingWireId
    };
  }

  stopWirePlayback(reason = "stop", { render = true } = {}) {
    if (this.wirePlaybackFrame) {
      cancelAnimationFrame(this.wirePlaybackFrame);
      this.wirePlaybackFrame = null;
    }
    const previous = this.wirePlayback;
    this.wirePlayback = null;
    this.lastPlaybackDiagnostics = {
      active: false,
      reason,
      startingWireId: previous?.startingWireId || "",
      resolvedSteps: previous?.semanticSteps?.map(playbackStepSummary) || [],
      teleportCount: previous?.teleportCount || 0,
      commandIndexChanged: previous ? previous.commandIndexAtStart !== this.commandIndex : false,
      mutationCountChanged: previous ? previous.mutationCountAtStart !== (this.mutations?.stats?.().mutationCount || 0) : false,
      dirtyChanged: previous ? previous.productionDirtyAtStart !== this.productionDirty : false,
      rafActive: false
    };
    this.jumpActionDiagnostics.playWireActive = false;
    this.jumpActionDiagnostics.playWireStartingWire = previous?.startingWireId || this.jumpActionDiagnostics.playWireStartingWire || "";
    this.jumpActionDiagnostics.playWireResolvedSteps = this.lastPlaybackDiagnostics.resolvedSteps;
    this.hud?.setMetric("play cable", previous ? `stopped: ${reason}` : "-");
    this.updateJumpNodeDebugSnapshot(`play-wire-${reason}`);
    if (render) this.scheduleRender();
    return Boolean(previous);
  }

  recordWirePlaybackDiagnostics(reason = "frame") {
    const state = this.wirePlayback;
    const step = state?.steps?.[state.stepIndex] || null;
    this.lastPlaybackDiagnostics = {
      active: Boolean(state?.active),
      reason,
      startingWireId: state?.startingWireId || "",
      resolvedSteps: state?.semanticSteps?.map(playbackStepSummary) || [],
      stepIndex: state?.stepIndex ?? -1,
      stepType: step?.type || (state?.completedAt ? "complete" : ""),
      progress: state ? Number(state.progress || 0) : 0,
      teleportCount: state?.teleportCount || 0,
      playbackZoom: state?.playbackZoom || null,
      zoomNow: this.camera.zoom,
      rafActive: Boolean(this.wirePlaybackFrame),
      commandIndexChanged: state ? state.commandIndexAtStart !== this.commandIndex : false,
      mutationCountChanged: state ? state.mutationCountAtStart !== (this.mutations?.stats?.().mutationCount || 0) : false,
      dirtyChanged: state ? state.productionDirtyAtStart !== this.productionDirty : false
    };
    this.jumpActionDiagnostics.playWireActive = Boolean(state?.active);
    this.jumpActionDiagnostics.playWireStartingWire = state?.startingWireId || this.jumpActionDiagnostics.playWireStartingWire || "";
    this.jumpActionDiagnostics.playWireResolvedSteps = this.lastPlaybackDiagnostics.resolvedSteps;
    this.hud?.setMetric("play cable", state?.active
      ? `${this.lastPlaybackDiagnostics.stepType || "step"} ${Math.round(this.lastPlaybackDiagnostics.progress * 100)}%`
      : "-");
  }

  selectedLogicalDevices() {
    const selected = new Map();
    for (const id of this.scene.selectedIds) {
      const device = this.scene.getDevice(id);
      if (device) selected.set(device.stageboxIdentity?.assemblyId || id, device);
    }
    return [...selected.values()];
  }

  updateSelectionHud() {
    const logicalDevices = this.selectedLogicalDevices();
    const selectedDevices = logicalDevices.length;
    const selectedRacks = this.scene.selectedRackIds.size;
    const selectedWires = this.scene.selectedWireIds.size;
    const selectedRoutePoints = this.scene.selectedRoutePointKeys.size;
    const selectedConnectors = this.scene.selectedConnectorKeys.size;
    const selectedJumpLinks = this.scene.selectedJumpLinkId ? 1 : 0;
    const selectedLooms = this.scene.selectedLoomIds.size;
    const selectedLoomPortals = this.scene.selectedLoomPortalKey ? 1 : 0;
    const selectedTotal = selectedDevices + selectedRacks + selectedWires + selectedRoutePoints + selectedConnectors + selectedJumpLinks + selectedLooms + selectedLoomPortals;
    if (selectedTotal) this.scene.selectedBreakout = null;
    this.hud.setSceneStats({ selected: selectedTotal + (this.scene.selectedBreakout ? 1 : 0) });
    this.hud.setMetric("selected racks", selectedRacks);
    this.hud.setMetric("selected devices", selectedDevices);
    this.hud.setMetric("selected wires", selectedWires);
    this.hud.setMetric("selected connectors", selectedConnectors);
    this.hud.setMetric("selected route points", selectedRoutePoints);
    this.hud.setMetric("selected jump nodes", [...this.scene.selectedIds].filter(id => this.scene.getDevice(id)?.kind === "jump").length);
    this.hud.setMetric("selected jump links", this.scene.selectedJumpLinkId || "-");
    const selectedDeviceObjects = logicalDevices.map(device => ({
        id: device.id,
        ...(device.multiCoreIdentity ? { multiCoreIdentity: { ...device.multiCoreIdentity } } : {}),
        sourceId: device.sourceId || device.id,
        sourceKind: device.sourceKind || device.kind || "device",
        kind: device.kind || "device",
        rackId: device.rackId || ""
      }));
    const selectedWireObjects = [...this.scene.selectedWireIds]
      .map(id => this.scene.getWire(id))
      .filter(Boolean)
      .map(wire => ({
        id: wire.id,
        ...(wire.multiCoreIdentity ? { multiCoreIdentity: { ...wire.multiCoreIdentity } } : {}),
        sourceId: wire.sourceId || wire.id,
        sourceKind: wire.sourceKind || "connection"
      }));
    this.api.onEngineSelection?.({
      breakout: this.scene.selectedBreakout,
      deviceIds: [...this.scene.selectedIds],
      rackIds: [...this.scene.selectedRackIds],
      wireIds: [...this.scene.selectedWireIds],
      jumpLinkId: this.scene.selectedJumpLinkId || "",
      loomId: this.scene.selectedLoomId || "",
      loomIds: [...this.scene.selectedLoomIds],
      loomPortalKey: this.scene.selectedLoomPortalKey || "",
      wires: selectedWireObjects,
      connectorKeys: [...this.scene.selectedConnectorKeys],
      routePointKeys: [...this.scene.selectedRoutePointKeys],
      devices: selectedDeviceObjects
    });
    this.updateRoutingDebugHud();
    this.updateStatusPanel("selection");
    this.renderEngineInspector();
  }

  updateRoutingDebugHud() {
    if (!this.debugRouting && !this.debugLayerMode) return;
    const selectedWireId = [...this.scene.selectedWireIds][0] || "";
    const selectedRoutePointKey = [...this.scene.selectedRoutePointKeys][0] || "";
    const routeWireId = this.wireSegmentDrag?.wireId
      || this.routePointDrag?.wireId
      || selectedWireId
      || (selectedRoutePointKey ? selectedRoutePointKey.split(":")[0] : "");
    const wire = routeWireId ? this.scene.getWire(routeWireId) : null;
    if (!wire) {
      this.hud.setMetric("route debug wire", "-");
      return;
    }
    const from = this.scene.endpointForWire(wire, "from");
    const to = this.scene.endpointForWire(wire, "to");
    const rendered = this.scene.wireRenderPolyline(wire);
    const diagnostics = wire.routeStyle === "orthogonal"
      ? orthogonalRouteDiagnostics({ routePoints: wire.routePoints || [], from, to })
      : null;
    const routeModel = wire.routeStyle === "orthogonal"
      ? createOrthogonalRouteModel({ routePoints: wire.routePoints || [], from, to })
      : null;
    const routePoints = wire.routePoints || [];
    const fromOwner = this.scene.wireEndpointDebug(wire, "from");
    const toOwner = this.scene.wireEndpointDebug(wire, "to");
    const hopCount = this.renderer?.cableHopMap?.get(wire.id)?.length || 0;
    const endpointOwnerIds = new Set([fromOwner?.ownerId, toOwner?.ownerId].filter(Boolean));
    const overlappingDeviceIds = this.scene.devices
      .filter(device => !endpointOwnerIds.has(device.id) && polylineIntersectsDevice(rendered, device))
      .map(device => device.id);
    const productionConnection = this.mutations?.connectionDataForWire(wire.sourceId || wire.id);
    const productionRoutePoints = productionConnection?.orthogonalRoutePoints || productionConnection?.routePoints || [];
    this.hud.setMetric("route debug wire", `${wire.id} / ${wire.routeStyle || "bezier"}`);
    this.hud.setMetric("route points", `${routePoints.length} stored / ${Math.max(0, rendered.length - 1)} segments`);
    this.hud.setMetric("route endpoints", `${roundForUi(from.x)},${roundForUi(from.y)} -> ${roundForUi(to.x)},${roundForUi(to.y)}`);
    this.hud.setMetric("route owners", `${fromOwner?.ownerId || "-"} -> ${toOwner?.ownerId || "-"}`);
    this.hud.setMetric("route hops", hopCount);
    this.hud.setMetric("route edit type", this.wireSegmentDrag
      ? "dogleg segment"
      : this.routePointDrag
        ? "corner handle"
        : "idle");
    this.hud.setMetric("hovered handle index", this.hoverState.routePoint?.wire?.id === wire.id
      ? this.hoverState.routePoint.pointIndex
      : "-");
    const hoveredSegment = this.hoverState.wire?.wire?.id === wire.id ? this.hoverState.wire : null;
    const segmentInfo = this.wireSegmentDrag
      ? this.scene.orthogonalSegmentInfo(wire.id, this.wireSegmentDrag.segmentIndex)
      : hoveredSegment
        ? this.scene.orthogonalSegmentInfo(wire.id, hoveredSegment.segmentIndex)
        : null;
    this.hud.setMetric("route segment", segmentInfo
      ? `${segmentInfo.segmentIndex} ${segmentInfo.orientation || "-"} ${segmentInfo.draggable ? "draggable" : `blocked:${segmentInfo.reason || "-"}`}`
      : "-");
    this.hud.setMetric("route segment drag", this.wireSegmentDrag ? wireSegmentDragSummary(this.wireSegmentDrag) : "-");
    this.hud.setMetric("route segment snap", this.wireSegmentDrag ? wireSegmentSnapSummary(this.wireSegmentDrag) : `default ${ORTHOGONAL_WIRE_SPACING}px / steps ${ORTHOGONAL_WIRE_SNAP_STEPS.join(",")}`);
    this.hud.setMetric("route segment points", this.wireSegmentDrag
      ? `before ${formatRoutePointsForHud(this.wireSegmentDrag.beforePoints)} / now ${formatRoutePointsForHud(wire.routePoints)}`
      : "-");
    this.hud.setMetric("route raw", formatRoutePointsForHud(routePoints));
    this.hud.setMetric("route normalized", diagnostics ? formatRoutePointsForHud(diagnostics.normalized) : "-");
    this.hud.setMetric("route orthogonal", diagnostics ? `${diagnostics.allOrthogonal ? "yes" : "no"} / diagonals ${diagnostics.diagonalSegments}` : "-");
    this.hud.setMetric("route editable", diagnostics ? `${diagnostics.remainsEditable ? "yes" : "no"} / segments ${diagnostics.editableSegments.length}` : "-");
    this.hud.setMetric("route cleanup", diagnostics ? `${diagnostics.cleanupRemovedPoints} removed` : "-");
    this.hud.setMetric("route device overlap", overlappingDeviceIds.length
      ? `yes: ${overlappingDeviceIds.slice(0, 4).join(",")}${overlappingDeviceIds.length > 4 ? "..." : ""}`
      : "no");
    this.hud.setMetric("endpoint clearance", diagnostics
      ? `from ${diagnostics.endpointClearance.from ?? "-"} / to ${diagnostics.endpointClearance.to ?? "-"} / min ${diagnostics.endpointClearance.minimum}`
      : "-");
    this.hud.setMetric("snap candidates", this.wireSegmentDrag ? `${this.wireSegmentDrag.snapTargets?.length || 0}` : "-");
    this.hud.setMetric("snap chosen", this.wireSegmentDrag?.lastSnap
      ? `${this.wireSegmentDrag.lastSnap.source || "none"} / ${this.wireSegmentDrag.lastSnap.spacing ?? 0}px / ${this.wireSegmentDrag.lastSnap.after ?? this.wireSegmentDrag.currentFixed}`
      : "-");
    this.hud.setMetric("snap helper", this.wireSegmentDrag?.lastSnap?.guides ? "active" : "no");
    this.hud.setMetric("route model", routeModel
      ? `${routeModel.diagnostics().protectedStubCount} protected / ${routeModel.diagnostics().editableDoglegCount} doglegs / ${routeModel.diagnostics().cornerCount} corners`
      : "-");
    this.hud.setMetric("route before edit", this.routePointDrag
      ? formatRoutePointsForHud(this.routePointDrag.beforePoints)
      : this.wireSegmentDrag
        ? formatRoutePointsForHud(this.wireSegmentDrag.beforePoints)
        : "-");
    this.hud.setMetric("route after edit", formatRoutePointsForHud(routePoints));
    this.hud.setMetric("renderer path points", formatRoutePointsForHud(rendered));
    this.hud.setMetric("production route points", formatRoutePointsForHud(productionRoutePoints));
    this.hud.setMetric("orthogonal test", this.orthogonalTest ? "active - real pointer path" : "off");
  }

  selectFirstOrthogonalWire() {
    const wire = this.scene.wires.find(candidate => candidate.routeStyle === "orthogonal");
    if (!wire) {
      this.updateInteractionHud("orthogonal-test-no-wire");
      this.hud?.setMetric("orthogonal test", "no 90 DEG wire in project");
      return;
    }
    this.scene.selectWireOnly(wire.id);
    this.updateSelectionHud();
    this.updateInteractionHud("orthogonal-test-selected");
    this.scheduleRender();
  }

  copyRoutingDiagnostics() {
    const wireId = this.wireSegmentDrag?.wireId
      || this.routePointDrag?.wireId
      || [...this.scene.selectedWireIds][0];
    const wire = wireId ? this.scene.getWire(wireId) : null;
    if (!wire) {
      this.hud?.setMetric("orthogonal test", "select a wire first");
      return;
    }
    const from = this.scene.endpointForWire(wire, "from");
    const to = this.scene.endpointForWire(wire, "to");
    const payload = {
      wireId: wire.id,
      sourceId: wire.sourceId || wire.id,
      routeStyle: wire.routeStyle,
      routePoints: cloneRoutePoints(wire.routePoints),
      renderedPoints: cloneRoutePoints(this.scene.wireRenderPolyline(wire)),
      diagnostics: wire.routeStyle === "orthogonal"
        ? orthogonalRouteDiagnostics({ routePoints: wire.routePoints, from, to })
        : null,
      productionConnection: this.mutations?.connectionDataForWire(wire.sourceId || wire.id),
      activeEdit: this.wireSegmentDrag
        ? { type: "dogleg", segmentIndex: this.wireSegmentDrag.segmentIndex, snap: this.wireSegmentDrag.lastSnap }
        : this.routePointDrag
          ? { type: "corner", pointIndex: this.routePointDrag.pointIndex }
          : null,
    };
    const text = JSON.stringify(payload, null, 2);
    const copyPromise = navigator.clipboard?.writeText?.(text);
    if (copyPromise) copyPromise.then(() => {
      this.hud?.setMetric("orthogonal test", `copied ${wire.id}`);
    }).catch(() => {
      console.info("[engine-routing] diagnostics", payload);
      this.hud?.setMetric("orthogonal test", `logged ${wire.id}`);
    });
    else this.hud?.setMetric("orthogonal test", `logged ${wire.id}`);
    console.info("[engine-routing] diagnostics", payload);
  }

  updateInteractionHud(mode = "idle", hit = null) {
    const compatibility = this.currentWireCompatibility();
    const rewireReason = this.wireCreate?.rewire
      ? this.wireRewireRejectionReason(this.wireCreate.target, compatibility)
      : "";
    this.hud.setMetric("hovered device", this.hoverState.device ? deviceSummary(this.hoverState.device) : "-");
    this.hud.setMetric("hovered connector", this.hoverState.connector ? connectorSummary(this.hoverState.connector) : "-");
    this.hud.setMetric("hovered info box", this.hoverState.infoBox ? `${this.hoverState.infoBox.connectorId || "-"}:${this.hoverState.infoBox.field || "-"}` : "-");
    this.hud.setMetric("hovered wire", this.hoverState.wire ? wireSummary(this.hoverState.wire.wire) : "-");
    this.hud.setMetric("hovered segment", this.hoverState.wire ? wireSegmentHitSummary(this.scene, this.hoverState.wire) : "-");
    this.hud.setMetric("hovered route point", this.hoverState.routePoint ? `${this.hoverState.routePoint.wire.id}:${this.hoverState.routePoint.pointIndex}` : "-");
    this.hud.setMetric("interaction mode", mode);
    this.hud.setMetric("wire creation", this.wireCreate ? wireCreateSummary(this.wireCreate) : "-");
    this.hud.setMetric("segment drag", this.wireSegmentDrag ? wireSegmentDragSummary(this.wireSegmentDrag) : "-");
    this.hud.setMetric("wire target", this.wireCreate?.target
      ? compatibility.valid && !rewireReason
        ? compatibility.compatibilityStatus === "unverified"
          ? `unverified: ${compatibility.warnings.join(" ")}`
          : `${compatibility.compatibilityStatus || "valid"}: ${compatibility.rule}`
        : `invalid: ${rewireReason || compatibility.reason}`
      : "-");
    if (this.debugRewire) {
      const rewire = this.wireCreate?.rewire;
      this.hud.setMetric("rewire wire", rewire?.wireId || "-");
      this.hud.setMetric("rewire endpoint", rewire?.detachedSide || "-");
      this.hud.setMetric("rewire original", rewire ? connectorSummary(rewire.detachedHit) : "-");
      this.hud.setMetric("rewire candidate", this.wireCreate?.target ? connectorSummary(this.wireCreate.target) : "-");
      this.hud.setMetric("rewire status", rewire ? (rewireReason || compatibility.rule || "moving") : "-");
      this.hud.setMetric("rewire route", rewire ? formatRoutePointsForHud(rewire.originalWire?.routePoints) : "-");
    }
    if (this.debugCompatibility) {
      this.hud.setMetric("compatibility types", this.wireCreate?.target ? `${compatibility.rawSourceType || "-"}(${compatibility.sourceType || "-"}) -> ${compatibility.rawTargetType || "-"}(${compatibility.targetType || "-"})` : "-");
      this.hud.setMetric("compatibility rule", this.wireCreate?.target ? compatibility.rule : "-");
      this.hud.setMetric("compatibility modules", this.wireCreate?.target ? `${compatibility.sourceInstalledModuleRaw || "-"} -> ${compatibility.targetInstalledModuleRaw || "-"}` : "-");
      this.hud.setMetric("compatibility fiber", this.wireCreate?.target ? `${compatibility.sourceFiberMode || "-"} -> ${compatibility.targetFiberMode || "-"} / ${compatibility.defaultFiberMode || "-"}` : "-");
      this.hud.setMetric("compatibility color", this.wireCreate?.target ? compatibility.resolvedWireColor || "-" : "-");
    }
    this.hud.setMetric("selected connector", [...this.scene.selectedConnectorKeys][0] || "-");
    this.hud.setMetric("hit candidates", hit?.candidates ?? this.hoverState.candidateCount ?? 0);
    this.hud.setMetric("hitTest", `${(hit?.ms ?? this.hoverState.hitMs ?? 0).toFixed(3)} ms`);
  }

  currentWireCompatibility() {
    if (!this.wireCreate?.from || !this.wireCreate?.target) {
      return { valid: false, rule: "no-target", reason: "", sourceType: "", targetType: "" };
    }
    const rewire = this.wireCreate.rewire;
    const mc = this.multiCoreConnectionCompatibility(this.wireCreate.from, this.wireCreate.target, rewire?.wireId);
    if (mc && !mc.valid) return mc;
    if (rewire) {
      let sourceHit = rewire.detachedSide === "from" ? this.wireCreate.target : this.wireCreate.from;
      let targetHit = rewire.detachedSide === "from" ? this.wireCreate.from : this.wireCreate.target;
      const sourceIsJump = isJumpNodeDevice(sourceHit?.device);
      const targetIsJump = isJumpNodeDevice(targetHit?.device);
      const integrated = isIntegratedCableType(rewire.originalWire.cableType) || rewire.originalWire.cableAssembly;
      if ((sourceIsJump || targetIsJump) && integrated) {
        return { valid: false, compatibilityStatus: "incompatible", rule: "assembly-direct-cages", reason: "An integrated cable must keep both cage endpoints.", sourceType: "", targetType: "" };
      }
      if (sourceIsJump !== targetIsJump) {
        const realHit = sourceIsJump ? targetHit : sourceHit;
        const pair = jumpDeviceAttachmentCompatibility(this.scene, (sourceIsJump ? sourceHit : targetHit).device.id,
          realHit, { compatibilitySummary: engineCompatibilitySummary, excludeWireId: rewire.wireId });
        if (!pair.valid) return pair;
        if (sourceIsJump) sourceHit = jumpCompatibleHitForDeviceWire(sourceHit, realHit);
        if (targetIsJump) targetHit = jumpCompatibleHitForDeviceWire(targetHit, realHit);
      }
      const summary = engineCompatibilitySummary(
        engineCompatibilityHitForWireEndpoint(sourceHit, rewire.originalWire, "from"),
        engineCompatibilityHitForWireEndpoint(targetHit, rewire.originalWire, "to")
      );
      if (summary.valid && (integrated || isIntegratedCableType(summary.selectedCableType))) {
        const check = integrated ? integratedCableReplugValidation(rewire.originalWire, sourceHit.connector, targetHit.connector,
          ["from", "to"].map(end => hitForSceneWireEndpoint(this.scene, rewire.originalWire, end)?.connector))
          : { valid: false, compatibilityStatus: "incompatible", reason: "A detachable cable cannot be replugged as an integrated assembly." };
        return { ...summary, ...check, ...(!check.valid ? { rule: "assembly-endpoint" } : {}) };
      }
      return mc?.valid && summary.rule === "type-mismatch" ? { ...summary, ...mc } : summary;
    }
    const sourceIsJump = isJumpNodeDevice(this.wireCreate.from?.device);
    const targetIsJump = isJumpNodeDevice(this.wireCreate.target?.device);
    if ((sourceIsJump || targetIsJump) && [this.wireCreate.from, this.wireCreate.target]
      .some(hit => isIntegratedCableType(engineConnectorCompatibilityType(hit?.connector)))) {
      return { valid: false, compatibilityStatus: "incompatible", rule: "assembly-direct-cages", reason: "Connect the integrated cable directly between its two compatible cages.", sourceType: "", targetType: "" };
    }
    let sourceHit = this.wireCreate.from;
    let targetHit = this.wireCreate.target;
    if (sourceIsJump && targetIsJump) {
      const pairSummary = jumpPairCompatibility(this.scene, sourceHit.device.id, targetHit.device.id, {
        compatibilitySummary: engineCompatibilitySummary
      });
      return pairSummary.valid
        ? { ...pairSummary, sourceType: pairSummary.compatibility?.sourceType || "", targetType: pairSummary.compatibility?.targetType || "" }
        : { ...pairSummary, sourceType: "", targetType: "" };
    }
    if (sourceIsJump !== targetIsJump) {
      const realHit = sourceIsJump ? targetHit : sourceHit;
      const pair = jumpDeviceAttachmentCompatibility(this.scene, (sourceIsJump ? sourceHit : targetHit).device.id,
        realHit, { compatibilitySummary: engineCompatibilitySummary });
      if (!pair.valid) return pair;
      if (sourceIsJump) sourceHit = jumpCompatibleHitForDeviceWire(sourceHit, realHit);
      if (targetIsJump) targetHit = jumpCompatibleHitForDeviceWire(targetHit, realHit);
    }
    let summary = engineCompatibilitySummary(sourceHit, targetHit);
    if (mc?.valid && summary.rule === "type-mismatch") summary = { ...summary, ...mc };
    const occupancyReason = summary.valid
      ? this.wireCreateEndpointRejectionReason(this.wireCreate.from, this.wireCreate.target)
      : "";
    return occupancyReason
      ? { ...summary, valid: false, ...(summary.compatibilityStatus ? { compatibilityStatus: "incompatible" } : {}), rule: "connector-occupied", reason: occupancyReason }
      : summary;
  }

  recordCompatibilityHoverDiagnostic(summary) {
    if (!this.debugCompatibility || !this.wireCreate?.target || !summary) return;
    const targetKey = `${this.wireCreate.target.device?.id || ""}:${this.wireCreate.target.connector?.id || ""}:${summary.rule}:${summary.reason}`;
    if (targetKey === this.lastCompatibilityTargetKey) return;
    this.lastCompatibilityTargetKey = targetKey;
    this.recordCompatibilityDiagnostic("wire-hover", summary, this.wireCreate.from, this.wireCreate.target);
  }

  recordCompatibilityDiagnostic(step, summary, source, target) {
    if (!this.debugCompatibility || !summary) return;
    console.info("[engine-compatibility]", {
      step,
      valid: summary.valid,
      rule: summary.rule,
      reason: summary.reason,
      source: source ? connectorSummary(source) : "",
      target: target ? connectorSummary(target) : "",
      rawSourceType: summary.rawSourceType,
      rawTargetType: summary.rawTargetType,
      sourceType: summary.sourceType,
      targetType: summary.targetType,
      sourceEffectiveType: summary.sourceEffectiveType,
      targetEffectiveType: summary.targetEffectiveType,
      sourceDirection: summary.sourceDirection,
      targetDirection: summary.targetDirection,
      sourceCageType: summary.sourceCageType,
      targetCageType: summary.targetCageType,
      sourceInstalledModuleId: summary.sourceInstalledModuleId,
      sourceInstalledModuleName: summary.sourceInstalledModuleName,
      sourceInstalledModuleType: summary.sourceInstalledModuleType,
      sourceInstalledModuleRaw: summary.sourceInstalledModuleRaw,
      sourceInstalledModuleActiveType: summary.sourceInstalledModuleActiveType,
      sourceInstalledModuleFiberMode: summary.sourceInstalledModuleFiberMode,
      sourceFiberMode: summary.sourceFiberMode,
      sourceFiberFamily: summary.sourceFiberFamily,
      targetInstalledModuleId: summary.targetInstalledModuleId,
      targetInstalledModuleName: summary.targetInstalledModuleName,
      targetInstalledModuleType: summary.targetInstalledModuleType,
      targetInstalledModuleRaw: summary.targetInstalledModuleRaw,
      targetInstalledModuleActiveType: summary.targetInstalledModuleActiveType,
      targetInstalledModuleFiberMode: summary.targetInstalledModuleFiberMode,
      targetFiberMode: summary.targetFiberMode,
      targetFiberFamily: summary.targetFiberFamily,
      allowedFiberModes: summary.allowedFiberModes,
      defaultFiberMode: summary.defaultFiberMode,
      resolvedWireColor: summary.resolvedWireColor
    });
  }

  recordRewireDiagnostic(step, extra = {}) {
    if (!this.debugRewire) return;
    const state = this.wireCreate;
    const rewire = state?.rewire;
    const compatibility = extra.compatibility || this.currentWireCompatibility();
    const route = rewire && state
      ? rewirePreviewRoute(
        rewire.originalWire,
        rewire.detachedSide === "from" ? (state.target?.point || state.pointerWorld) : rewire.fixedHit.point,
        rewire.detachedSide === "from" ? rewire.fixedHit.point : (state.target?.point || state.pointerWorld),
        rewire.detachedSide
      )
      : null;
    console.info("[engine-rewire]", {
      step,
      wireId: rewire?.wireId || extra.afterWire?.id || "",
      endpoint: rewire?.detachedSide || "",
      originalConnectorId: rewire?.detachedHit?.connector?.id || "",
      candidateConnectorId: state?.target?.connector?.id || "",
      candidateOwner: state?.target?.device?.id || "",
      sourceType: compatibility?.sourceType || "",
      targetType: compatibility?.targetType || "",
      valid: Boolean(compatibility?.valid) && !extra.rejectionReason,
      rejectionReason: extra.rejectionReason || compatibility?.reason || "",
      originalRoutePoints: cloneRoutePoints(rewire?.originalWire?.routePoints || extra.beforeWire?.routePoints),
      previewRoutePoints: cloneRoutePoints(route?.routePoints),
      committedRoutePoints: cloneRoutePoints(extra.afterWire?.routePoints),
      oldConnectorWireCount: rewire?.oldConnectorWireCount ?? null,
      newConnectorWireCount: extra.newConnectorWireCount ?? null,
      fixedEndpoint: rewire?.fixedHit?.point || null,
      movingEndpoint: state?.target?.point || state?.pointerWorld || null,
      routeRemainsOrthogonal: extra.afterWire?.routeStyle === "orthogonal"
        ? orthogonalRouteDiagnostics({
          routePoints: extra.afterWire.routePoints,
          from: this.scene.endpointForWire(extra.afterWire, "from"),
          to: this.scene.endpointForWire(extra.afterWire, "to")
        }).allOrthogonal
        : null,
      routeMetadataPreserved: extra.beforeWire && extra.afterWire
        ? JSON.stringify(extra.beforeWire.routePoints) === JSON.stringify(extra.afterWire.routePoints)
        : null,
      ...extra,
    });
  }

  updateHud({ sceneBuildMs = null, staticStats = null, mode = "ready" } = {}) {
    const adapterStats = this.scene.adapterStats();
    const textureStats = this.renderer.textureStats();
    this.hud.setMetric("engine mode", "active");
    this.hud.setMetric("loading", this.ready ? "ready" : "loading");
    this.hud.setSceneStats({
      devices: this.scene.devices.length,
      wires: this.scene.wires.length,
      routed: adapterStats.routedWires,
      selected: this.scene.selectedIds.size + this.scene.selectedWireIds.size
    });
    this.hud.setMetric("adapter", this.scene.meta?.adapterMs ? `${this.scene.meta.adapterMs.toFixed(1)} ms` : "-");
    if (sceneBuildMs != null) this.hud.setMetric("sceneBuild", `${sceneBuildMs.toFixed(1)} ms`);
    this.hud.setMetric("spatialIndex", "data indexes");
    if (staticStats) {
      this.hud.setMetric("static upload", `${staticStats.totalMs.toFixed(1)} ms`);
      this.hud.setMetric("static detail", `g ${staticStats.geometryMs.toFixed(1)} / u ${staticStats.uploadMs.toFixed(1)} / t ${staticStats.textureMs.toFixed(1)} ms`);
      this.hud.setMetric("full rebuilds", staticStats.fullRebuildCount);
      this.hud.setMetric("range updates", staticStats.rangeUpdateCount);
    }
    this.hud.setMetric("texture count", `${textureStats.textureCount} / ${textureStats.deviceEntries} dev`);
    this.hud.setMetric("texture memory", textureStats.memoryLabel);
    this.hud.setMetric("texture builds", `${textureStats.builds} build / ${textureStats.rebuilds} rebuild`);
    this.hud.setMetric("texture cache", `${textureStats.hits} hit / ${textureStats.misses} miss / ${textureStats.sharedHits} shared`);
    this.hud.setMetric("texture drag rebuilds", 0);
    if (engineDeviceTextureDebugEnabled()) this.updateDeviceTextureDebugHud(textureStats);
    if (enginePowerDistroDebugEnabled()) this.updatePowerDistroDebugHud(textureStats, adapterStats);
    this.hud.setMetric("undo redo", `${this.commandIndex} undo / ${this.commandHistory.length - this.commandIndex} redo`);
    this.hud.setMetric("last command", this.lastMutationType);
    this.hud.setMetric("gpu update", staticStats ? "full static upload" : "ready");
    this.hud.setMetric("skipped", `${this.scene.meta?.skippedWires || 0} wires`);
    this.hud.setMetric("benchmark", mode);
    this.updateSelectionHud();
    this.updateInteractionHud(mode);
  }

  updateDeviceTextureDebugHud(textureStats = {}) {
    const diagnostic = textureStats.maxTextureDiagnostics || textureStats.lastTextureDiagnostics;
    if (!diagnostic) {
      this.hud.setMetric("texture debug target", "-");
      this.hud.setMetric("texture debug logical", "-");
      this.hud.setMetric("texture debug physical", "-");
      this.hud.setMetric("texture debug scale", "-");
      this.hud.setMetric("texture debug limits", "-");
      this.hud.setMetric("texture debug source", "-");
      this.hud.setMetric("texture debug filters", "-");
      this.hud.setMetric("texture debug cache", "-");
      return;
    }
    const dpr = typeof window !== "undefined" ? Number(window.devicePixelRatio) || 1 : 1;
    const zoom = Number(this.camera?.zoom) || 1;
    const displayedPhysicalScale = zoom * dpr;
    const textureScale = Number(diagnostic.pixelRatio) || 1;
    const magnification = displayedPhysicalScale / Math.max(0.001, textureScale);
    const displayedWidth = (Number(diagnostic.logicalWidth) || 0) * displayedPhysicalScale;
    const displayedHeight = (Number(diagnostic.logicalHeight) || 0) * displayedPhysicalScale;
    const face = diagnostic.face || {};
    const sourceDims = face.hasFaceImage
      ? `${face.imageNaturalWidth || face.declaredNaturalWidth || 0} x ${face.imageNaturalHeight || face.declaredNaturalHeight || 0}`
      : "no face image";
    const sourceName = face.source ? shortHudPath(face.source) : "";
    const placementDims = face.hasFaceImage
      ? `${roundForHud(face.placementWidth)} x ${roundForHud(face.placementHeight)} logical`
      : "-";
    this.hud.setMetric(
      "texture debug target",
      `${diagnostic.deviceId || diagnostic.templateId || diagnostic.name || "-"} / ${diagnostic.name || "-"}`
    );
    this.hud.setMetric(
      "texture debug logical",
      `${diagnostic.logicalWidth} x ${diagnostic.logicalHeight} logical / face ${placementDims}`
    );
    this.hud.setMetric(
      "texture debug physical",
      `${diagnostic.textureWidth} x ${diagnostic.textureHeight} px / screen ${roundForHud(displayedWidth)} x ${roundForHud(displayedHeight)} / ${formatHudBytes(diagnostic.estimatedBytes)}`
    );
    this.hud.setMetric(
      "texture debug scale",
      `tex ${roundForHud(textureScale)}x / screen ${roundForHud(displayedPhysicalScale)}x / mag ${roundForHud(magnification)}x`
    );
    this.hud.setMetric(
      "texture debug limits",
      `${diagnostic.qualityMode} limited by ${diagnostic.limitedBy}; side ${diagnostic.maxTextureSide}; gpu ${diagnostic.gpuMaxTextureSide || "-"}; budget ${formatHudBytes((diagnostic.maxTexturePixels || 0) * 4)}`
    );
    this.hud.setMetric(
      "texture debug source",
      `${sourceDims}; ${sourceName}; state ${face.state || "-"}; src/logical ${roundForHud(face.sourcePixelsPerDisplayedLogicalPixel)}`
    );
    this.hud.setMetric(
      "texture debug filters",
      `smooth ${diagnostic.smoothingEnabled ? "on" : "off"} ${diagnostic.smoothingQuality || ""}; GL ${diagnostic.minFilter}/${diagnostic.magFilter}`
    );
    this.hud.setMetric(
      "texture debug cache",
      `${textureStats.lastTextureCacheEvent || "-"} / ${textureStats.lastInvalidationReason || "-"} / build ${roundForHud(diagnostic.buildMs)} ms`
    );
  }

  updatePowerDistroDebugHud(textureStats = {}, adapterStats = {}) {
    const diagnostic = textureStats.maxTextureDiagnostics || textureStats.lastTextureDiagnostics;
    const powerDistro = diagnostic?.powerDistro || {};
    this.hud.setMetric("power distro count", `${adapterStats.powerDistroDevices || 0} devices / ${adapterStats.powerDistroPlugs || 0} plugs`);
    this.hud.setMetric("power distro target", powerDistro.isPowerDistro ? `${diagnostic.deviceId || "-"} / ${diagnostic.name || "-"}` : "-");
    this.hud.setMetric(
      "power distro model",
      powerDistro.isPowerDistro
        ? `${powerDistro.rendererHelper || "-"} / ${powerDistro.modelSource || "-"}`
        : "-"
    );
    this.hud.setMetric(
      "power distro face",
      powerDistro.isPowerDistro
        ? `${roundForHud(powerDistro.faceX)},${roundForHud(powerDistro.faceY)} ${roundForHud(powerDistro.faceWidth)} x ${roundForHud(powerDistro.faceHeight)}`
        : "-"
    );
    this.hud.setMetric(
      "power distro plugs",
      powerDistro.isPowerDistro
        ? `${powerDistro.inputCount || 0} in / ${powerDistro.outputCount || 0} out / ${powerDistro.powerlockCount || 0} powerlock / ${powerDistro.plugCount || 0} drawn`
        : "-"
    );
  }

  updateStatusPanel(reason = "") {
    if (!this.statusPanel) return;
    const meta = this.scene.meta || {};
    const mutationStats = this.mutations?.stats() || {};
    const selectedDeviceCount = this.scene.selectedIds.size;
    const selectedWireCount = this.scene.selectedWireIds.size;
    const selectedRoutePointCount = this.scene.selectedRoutePointKeys.size;
    const selectedConnectorCount = this.scene.selectedConnectorKeys.size;
    this.statusPanel.innerHTML = [
      `<strong>WebGL2 engine active</strong>`,
      `<span>${escapeHtml(meta.sourceName || meta.projectName || "Production project")}</span>`,
      `<span>${this.scene.devices.length} objects / ${this.scene.wires.length} wires</span>`,
      `<span>selected: ${selectedDeviceCount} devices / ${selectedWireCount} wires / ${selectedConnectorCount} connectors / ${selectedRoutePointCount} route points</span>`,
      `<span>last: ${escapeHtml(this.lastMutationType)}</span>`,
      `<span>history: ${this.commandIndex}/${this.commandHistory.length}</span>`,
      `<span>undo: ${this.commandIndex > 0 ? "yes" : "no"} / redo: ${this.commandIndex < this.commandHistory.length ? "yes" : "no"}</span>`,
      `<span>dirty: ${this.productionDirty || mutationStats.dirty ? "yes" : "no"}</span>`,
      `<span>sync: production write-through</span>`,
      `<span>save: existing project save reads updated data</span>`,
      `<span>mutations: ${mutationStats.mutationCount || 0}</span>`,
      `<span>${escapeHtml(reason)}</span>`
    ].join("");
    this.updateCommandButtons();
  }

  updateCommandButtons() {
    if (!this.engineRoot) return;
    const undo = this.engineRoot.querySelector("[data-engine-action='undo']");
    const redo = this.engineRoot.querySelector("[data-engine-action='redo']");
    const deleteWire = this.engineRoot.querySelector("[data-engine-action='delete-wire']");
    const validate = this.engineRoot.querySelector("[data-engine-action='validate']");
    if (undo) undo.disabled = !this.ready || this.commandIndex <= 0;
    if (redo) redo.disabled = !this.ready || this.commandIndex >= this.commandHistory.length;
    if (deleteWire) deleteWire.disabled = !this.ready || this.scene.selectedWireIds.size === 0;
    if (validate) validate.disabled = !this.ready;
    this.hud?.setMetric("undo redo", `${this.commandIndex} undo / ${this.commandHistory.length - this.commandIndex} redo`);
  }

  syncConnectorFromProduction(deviceId, connectorId, connectorData = {}) {
    if (!this.ready) return false;
    const sourceDeviceId = String(deviceId || "");
    const sourceConnectorId = String(connectorId || "");
    const device = this.scene.getDevice(sourceDeviceId)
      || this.scene.devices.find(item => String(item.sourceId || item.id) === sourceDeviceId);
    if (!device || !sourceConnectorId) {
      this.hud?.setMetric("connector sync", `missing ${sourceDeviceId}:${sourceConnectorId}`);
      return false;
    }
    const updated = this.scene.updateConnector(device.id, sourceConnectorId, connectorData);
    if (!updated) {
      this.hud?.setMetric("connector sync", `not found ${sourceDeviceId}:${sourceConnectorId}`);
      return false;
    }
    this.savedTransceiverStatusCache = null;
    const affectedWireIds = [...this.scene.affectedWireIdsForObjects([device.id])];
    const jumpIds = affectedWireIds.flatMap(id => this.scene.jumpIdsForWire(this.scene.getWire(id)));
    this.removeInvalidJumpLinksForJumps(jumpIds);
    this.refreshJumpNodeVisuals(jumpIds, { reason: "connector direction sync" });
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds: [device.id],
      wireIds: affectedWireIds,
      refreshCableHops: false
    });
    this.lastDirtyDeviceIds = new Set([device.id]);
    this.lastDirtyWireIds = new Set(affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.hud?.setMetric("connector sync", `${sourceDeviceId}:${sourceConnectorId}`);
    this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.updateSelectionHud();
    this.updateInteractionHud("connector-sync");
    this.scheduleRender();
    return true;
  }

  syncDeviceFromProduction(deviceId, deviceData = {}) {
    if (!this.ready) return false;
    const sourceDeviceId = String(deviceId || "");
    const device = this.scene.getDevice(sourceDeviceId)
      || this.scene.devices.find(item => String(item.sourceId || item.id) === sourceDeviceId);
    if (!device) {
      this.hud?.setMetric("device sync", `missing ${sourceDeviceId}`);
      return false;
    }
    if (deviceData.name !== undefined) {
      const nextName = String(deviceData.name || device.label || device.id);
      device.label = nextName;
      device.visual = {
        ...(device.visual || {}),
        displayName: nextName
      };
      device.labelMapped = true;
    }
    this.scene.dirtyDevices.add(device.id);
    this.scene.dirtyTextures.add(device.id);
    const affectedWireIds = [...this.scene.affectedWireIdsForObjects([device.id])];
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds: [device.id],
      wireIds: affectedWireIds,
      refreshCableHops: false
    });
    this.lastDirtyDeviceIds = new Set([device.id]);
    this.lastDirtyWireIds = new Set(affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.hud?.setMetric("device sync", sourceDeviceId);
    this.synchronizeMonitorNames();
    this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.updateSelectionHud();
    this.updateInteractionHud("device-sync");
    this.scheduleRender();
    return true;
  }

  syncCanvasObjectFromProduction(kind, objectId, objectData = null, options = {}) {
    if (!this.ready) return false;
    const objectKind = canonicalEngineObjectKind(kind);
    if (!isCanvasObjectKind(objectKind)) return false;
    const sourceId = String(objectId || objectData?.id || "");
    if (objectData && options.refreshMutationIndexes) this.mutations?.rebuildIndexes?.();
    const entry = objectData
      ? {
          item: objectData,
          index: Number.isInteger(options.index)
            ? options.index
            : (this.mutations?.sceneObjectMap?.(objectKind)?.get(sourceId)?.index ?? 0)
        }
      : this.mutations?.sceneObjectMap?.(objectKind)?.get(sourceId);
    if (!sourceId || !entry?.item) {
      this.hud?.setMetric("canvas object sync", `missing ${objectKind}:${sourceId}`);
      return false;
    }
    const previous = this.resolveDeviceBySourceId(sourceId);
    const normalized = normalizeEngineCanvasObject(objectKind, entry.item, entry.index);
    if (!normalized) return false;
    const device = previous
      ? this.scene.replaceDevice({ ...normalized, id: previous.id })
      : this.scene.insertDevice(normalized);
    if (!device) return false;
    const affectedWireIds = [...this.scene.affectedWireIdsForObjects([device.id])];
    const dirtyStats = previous
      ? this.renderer.updateDirty(this.scene, {
          deviceIds: [device.id],
          wireIds: affectedWireIds,
          refreshCableHops: false
        })
      : this.renderer.appendDevice(this.scene, device.id);
    this.lastDirtyDeviceIds = new Set([device.id]);
    this.lastDirtyWireIds = new Set(affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    if (options.select) this.scene.selectOnly(device.id);
    // Legacy UI creates some canvas objects directly; record the matching
    // Engine command after syncing so undo removes the same project object.
    if (!previous && options.recordCreateCommand) {
      this.recordCommand(createDevicesCommand(
        [sceneObjectUndoPayload(objectKind, entry.item)],
        Number.isInteger(entry.index) ? entry.index : null
      ));
    }
    this.hud?.setMetric("canvas object sync", `${objectKind}:${sourceId}`);
    this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.updateSelectionHud();
    this.updateInteractionHud("canvas-object-sync");
    this.scheduleRender();
    return true;
  }

  commitCreatedCanvasObject(kind, objectData = {}, options = {}) {
    if (!this.ready) return false;
    const objectKind = canonicalEngineObjectKind(kind);
    const id = String(objectData?.id || "");
    if (!isCanvasObjectKind(objectKind) || !id) return false;
    if (this.resolveDeviceBySourceId(id) || this.mutations?.sceneObjectMap?.(objectKind)?.has(id)) {
      this.hud?.setMetric("canvas object create", `duplicate ${objectKind}:${id}`);
      return false;
    }
    this.beginProductionCommit(`create ${objectKind}`);
    const result = this.restoreCreatedSceneObject(objectKind, objectData, options.index ?? null, {
      select: options.select !== false,
      recordMetric: true
    });
    this.lastCanvasToolCreated = { kind: objectKind, id };
    this.recordCommand(createDevicesCommand(
      [sceneObjectUndoPayload(objectKind, objectData)],
      Number.isInteger(result.index) ? result.index : null
    ));
    this.markCommitted(`create ${objectKind}`, result.mutationMs || 0, {
      canvasObjectCreate: true,
      objectKind,
      objectId: id
    });
    this.updateSelectionHud();
    this.updateInteractionHud(`create-${objectKind}`);
    this.updateCanvasObjectDebugHud("create");
    this.scheduleRender();
    return true;
  }

  rawSceneObjectSnapshot(kind, objectId) {
    const objectKind = canonicalEngineObjectKind(kind);
    const sourceId = String(objectId || "");
    const entry = this.mutations?.sceneObjectMap?.(objectKind)?.get(sourceId);
    if (!entry?.item) return null;
    return {
      kind: objectKind,
      objectData: deepClone(entry.item),
      index: entry.index
    };
  }

  commitCanvasObjectSnapshot(kind, beforeRaw = {}, afterRaw = {}, options = {}) {
    if (!this.ready) return false;
    const objectKind = canonicalEngineObjectKind(kind);
    const id = String(afterRaw?.id || beforeRaw?.id || "");
    const existing=this.resolveDeviceBySourceId(id);
    if (existing && !layerEditable(existing)) return false;
    if (!isCanvasObjectKind(objectKind) || !id) return false;
    if (!rawCanvasObjectsDiffer(beforeRaw, afterRaw)) return false;
    const index = Number.isInteger(options.index)
      ? options.index
      : this.mutations?.sceneObjectMap?.(objectKind)?.get(id)?.index ?? null;
    this.beginProductionCommit(options.label || `edit ${objectKind}`);
    const result = this.replaceCanvasObjectSceneFromRaw(objectKind, afterRaw, {
      index,
      mutateProduction: true,
      select: options.select !== false,
      label: options.label || `edit ${objectKind}`
    });
    this.recordCommand(canvasObjectSnapshotCommand(objectKind, beforeRaw, afterRaw, index));
    this.markCommitted(options.label || `edit ${objectKind}`, result.mutationMs || 0, {
      canvasObjectSnapshot: true,
      objectKind,
      objectId: id
    });
    this.updateSelectionHud();
    this.updateInteractionHud(options.label || `edit-${objectKind}`);
    this.updateCanvasObjectDebugHud("snapshot");
    this.scheduleRender();
    return true;
  }

  replaceCanvasObjectSceneFromRaw(kind, objectData = {}, options = {}) {
    const objectKind = canonicalEngineObjectKind(kind);
    const id = String(objectData?.id || "");
    if (!isCanvasObjectKind(objectKind) || !id) return { mutationMs: 0, dirtyStats: null, device: null, index: -1 };
    const index = Number.isInteger(options.index)
      ? options.index
      : this.mutations?.sceneObjectMap?.(objectKind)?.get(id)?.index ?? 0;
    const mutationResult = options.mutateProduction === false
      ? { mutationMs: 0, index }
      : this.mutations?.replaceSceneObject(objectKind, objectData, index) || { mutationMs: 0, index };
    const normalized = normalizeEngineCanvasObject(objectKind, objectData, Number.isInteger(mutationResult.index) ? mutationResult.index : index);
    if (!normalized) return { mutationMs: mutationResult.mutationMs || 0, dirtyStats: null, device: null, index: mutationResult.index ?? index };
    const previous = this.resolveDeviceBySourceId(id);
    const device = previous
      ? this.scene.replaceDevice({ ...normalized, id: previous.id })
      : this.scene.insertDevice(normalized);
    if (!device) return { mutationMs: mutationResult.mutationMs || 0, dirtyStats: null, device: null, index: mutationResult.index ?? index };
    const affectedWireIds = [...this.scene.affectedWireIdsForObjects([device.id])];
    const dirtyStats = previous
      ? this.renderer.updateDirty(this.scene, {
          deviceIds: [device.id],
          wireIds: affectedWireIds,
          refreshCableHops: false
        })
      : this.renderer.appendDevice(this.scene, device.id);
    this.lastDirtyDeviceIds = new Set([device.id]);
    this.lastDirtyWireIds = new Set(affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    if (options.select) this.scene.selectOnly(device.id);
    this.hud?.setMetric("canvas object sync", `${objectKind}:${id}`);
    this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.recordDirtyVisualMetrics(dirtyStats, options.label || `replace ${objectKind}`);
    this.scheduleRender();
    return {
      mutationMs: mutationResult.mutationMs || 0,
      dirtyStats,
      device,
      index: Number.isInteger(mutationResult.index) ? mutationResult.index : index
    };
  }

  resolveDeviceBySourceId(deviceId) {
    const sourceDeviceId = String(deviceId || "");
    return this.scene.getDevice(sourceDeviceId)
      || this.scene.devices.find(item => String(item.sourceId || item.id) === sourceDeviceId)
      || null;
  }

  syncWireFromProduction(wireId, wireData = {}) {
    if (!this.ready) return false;
    const sourceWireId = String(wireId || "");
    const wire = this.scene.getWire(sourceWireId)
      || this.scene.wires.find(item => String(item.sourceId || item.id) === sourceWireId);
    if (!wire) {
      this.hud?.setMetric("wire sync", `missing ${sourceWireId}`);
      return false;
    }
    this.savedTransceiverStatusCache = null;
    if (wireData.cableType !== undefined) wire.cableType = String(wireData.cableType || "");
    if (wireData.fiberMode !== undefined) wire.fiberMode = String(wireData.fiberMode || "");
    if (wireData.label !== undefined) wire.label = String(wireData.label || wire.cableType || wire.id);
    if (wireData.length !== undefined) wire.length = String(wireData.length || "");
    if (wireData.cableNumber !== undefined) wire.cableNumber = String(wireData.cableNumber || "");
    if (wireData.loom !== undefined) wire.loom = String(wireData.loom || "");
    if (wireData.notes !== undefined) wire.notes = String(wireData.notes || "");
    if (wireData.hideLabel !== undefined) wire.hideLabel = Boolean(wireData.hideLabel);
    if (wireData.manualRoute !== undefined) wire.manualRoute = Boolean(wireData.manualRoute);
    if (wireData.routeAutomatic !== undefined) wire.routeAutomatic = Boolean(wireData.routeAutomatic);
    if (wireData.routeStyle !== undefined || wireData.routePoints !== undefined) {
      wire.routePoints = normalizeRoutePointsForBridge(wireData.routePoints);
      wire.routeStyle = wireData.routeStyle === "orthogonal" ? "orthogonal" : wire.routePoints.length ? "custom" : "bezier";
    }
    if (wireData.color !== undefined) {
      wire.color = String(wireData.color || "");
    } else {
      const nextColor = engineWireColorForCable(wire.cableType, wire.fiberMode, wire.color || "#32b6ff");
      if (nextColor) wire.color = nextColor;
    }
    wire.colorSegments = engineWireColorSegmentsForWire(wire, this.scene) || [];
    this.scene.dirtyWires.add(wire.id);
    this.scene.refreshWireIndexes([wire.id]);
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      wireIds: [wire.id],
      refreshCableHops: false
    });
    this.lastDirtyWireIds = new Set([wire.id]);
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.hud?.setMetric("wire sync", sourceWireId);
    this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.updateSelectionHud();
    this.updateInteractionHud("wire-sync");
    this.scheduleRender();
    return true;
  }

  commitProjectPresentationEdit(label, before, after, restore) {
    if (!this.ready || JSON.stringify(before)===JSON.stringify(after)) return false;
    const selectedIds=[...this.scene.selectedIds],selectedWireIds=[...this.scene.selectedWireIds];
    const apply=snapshot=>{
      restore(snapshot);
      const raw=this.api.getProjectData();
      this.scene.setData(normalizeProductionProject(raw,label));
      this.scene.selectMany(selectedIds);
      for (const id of selectedWireIds) if(layerEditable(this.scene.getWire(id))) this.scene.selectedWireIds.add(id);
      this.mutations=new ProjectMutationAdapter({projectData:raw},{cloneProjectData:false});
      this.renderer.setStaticScene(this.scene);
      this.updateSelectionHud(); this.renderEngineInspector(); this.scheduleRender();
      return {mutationMs:0};
    };
    this.beginProductionCommit(label);
    try { apply(after); } catch (error) { apply(before); throw error; }
    this.recordCommand({type:label,undo:()=>apply(before),redo:()=>apply(after)});
    this.markCommitted(label);
    return true;
  }

  refreshProjectLayerTags() {
    if (!this.scene || !this.api.getProjectData?.().layers?.length) return;
    applyProjectLayers(this.scene,this.api.getProjectData());
    this.scheduleRender();
  }

  mpoHarnessPort(deviceId, connectorId) {
    const device = this.scene.getDevice(deviceId);
    const connector = this.scene.getConnector(deviceId, connectorId);
    if (!device || engineConnectorCompatibilityType(connector) !== "fiber-mpo"
      || device.visual?.isMpoHarness && connectorId === MPO_HARNESS_TRUNK) return null;
    const blocked = !this.ready || !this.mutations ? "The project must finish loading before a harness can be attached."
      : !layerEditable(device) ? "Unlock the device layer to attach a harness."
      : this.scene.connectorWireIds(deviceId, connectorId).size || breakoutPortReserved(this.mutations.root, device.sourceId || deviceId, connectorId)
        ? "Disconnect the existing cable or breakout before attaching a harness." : "";
    return { connector, blocked };
  }

  renderMpoHarnessPortInspector(panel, deviceId, connectorId) {
    const port = this.mpoHarnessPort(deviceId, connectorId);
    if (!port) return;
    const { connector, blocked } = port;
    const physical = mpoPhysicalForConnector(connector, installedModuleDetailsForEngine(connector).capabilities, isEngineCageConnector(connector));
    const mode = physical?.fiberCategory || engineDeclaredConnectorFiberMode(connector);
    const family = engineFiberModeFamily(mode) || connector.fiberCapability?.fiberFamily;
    const grades = MPO_HARNESS_GRADES.filter(grade => {
      return !family || (grade === "os2" ? "single-mode" : "multimode") === family;
    });
    const section = document.createElement("section");
    section.className = "connector-inspector-section";
    section.innerHTML = `<h4 class="connector-inspector-heading">MPO Breakout</h4>
      <label class="field">Harness<select aria-label="Harness">${MPO_HARNESS_PRESETS.map(preset =>
        `<option value="${preset.id}">${preset.label}</option>`).join("")}</select></label>
      <label class="field">Harness fibre grade<select data-mpo-harness-grade>${grades.map(grade =>
        `<option value="${grade}">${grade.toUpperCase()}</option>`).join("")}</select></label>
      <button type="button" class="tool-button">Attach MPO Breakout</button>`;
    const grade = section.querySelector("[data-mpo-harness-grade]");
    const harness = section.querySelector('[aria-label="Harness"]');
    const button = section.querySelector("button");
    if (grades.includes(mode)) grade.value = mode;
    button.disabled = Boolean(blocked) || !grades.length;
    if (button.disabled) {
      grade.disabled = harness.disabled = true;
      const hint = document.createElement("p");
      hint.className = "field-hint";
      hint.textContent = blocked || "No harness grade matches this port's fibre category.";
      section.append(hint);
    }
    button.onclick = () => this.attachMpoHarness(deviceId, connectorId, grade.value, harness.value);
    panel.append(section);
  }

  attachMpoHarness(deviceId, connectorId, grade, preset) {
    const sourcePort = this.mpoHarnessPort(deviceId, connectorId);
    if (!sourcePort || sourcePort.blocked || !MPO_HARNESS_GRADES.includes(grade) || !mpoHarnessPreset(preset)) return false;
    const source = hitForSceneWireEndpoint(this.scene, { fromDeviceId: deviceId, fromConnectorId: connectorId }, "from");
    if (!source) return false;
    const id = `mpo-harness-${crypto.randomUUID()}`;
    const left = source.point.x < source.device.x + source.device.width / 2;
    const x = left ? source.device.x - LEGACY_ADAPTER_WIDTH - 140 : source.device.x + source.device.width + 140;
    const raw = createMpoHarnessDevice({ id, grade, preset, x: Math.round(x), y: Math.round(source.point.y - 86),
      layerId: source.device.layerId, trunkSide: left ? "right" : "left" });
    const project = this.mutations.root;
    const index = project.devices.length;
    const placement = this.resolveLibraryDropPlacement([raw], index, { placementMode: "MPO breakout" });
    if (!placement.ok) { this.showError("No clear space to attach the MPO breakout."); return false; }
    const provisional = normalizeAvDesignerDevice(project, raw, index);
    const port = provisional.connectors.find(port => port.id === MPO_HARNESS_TRUNK);
    const target = { device: provisional, connector: port, anchorId: port.primaryAnchorId,
      point: this.scene.connectorAnchorWorldPoint(provisional, port) };
    const check = engineCompatibilitySummary(source, target);
    if (!check.valid) { this.showError(check.reason); return false; }
    const metadata = this.wireMetadataForHits(source, target, check);
    const route = this.wireRouteForEndpoints(source.point, target.point);
    const wireData = { id: id + "-trunk", ...wireEndpointPayloadForHit(source, "from"),
      ...wireEndpointPayloadForHit(target, "to"), ...metadata, ...route, hideLabel: true };
    this.beginProductionCommit("Attach MPO breakout", { deviceIds: [id] });
    const created = this.restoreCreatedDevice(raw, index);
    if (!created.device) return false;
    const wire = this.scene.addWire(wireData);
    if (!wire) { this.removeCreatedDevice(id); return false; }
    const wireMs = this.mutations.commitCreatedWire(this.scene, wire);
    const connectionData = this.mutations.connectionDataForWire(wire.id);
    this.refreshWireVisuals([wire.id], { appendWireId: wire.id, reason: "attach MPO breakout" });
    const createDevice = createDevicesCommand([raw], index);
    const createTrunk = createWireCommand(cloneWire(wire), connectionData);
    this.recordCommand({ type: "AttachMpoHarnessCommand", protocolDeviceIds: [id],
      affectedIds: [id, wire.id],
      undo: bridge => {
        const wireResult = createTrunk.undo(bridge);
        const deviceResult = createDevice.undo(bridge);
        return { mutationMs: (wireResult.mutationMs || 0) + (deviceResult.mutationMs || 0) };
      },
      redo: bridge => {
        const deviceResult = createDevice.redo(bridge);
        const wireResult = createTrunk.redo(bridge);
        bridge.scene.selectOnly(id);
        bridge.updateSelectionHud();
        return { mutationMs: (deviceResult.mutationMs || 0) + (wireResult.mutationMs || 0) };
      }
    });
    this.scene.selectOnly(id);
    this.updateSelectionHud();
    this.markCommitted("Attach MPO breakout", (created.mutationMs || 0) + wireMs);
    this.scheduleRender();
    return true;
  }

  commitObjectInspectorFields(objectId, fields = {}) {
    if (!this.ready) return false;
    const device = this.resolveDeviceBySourceId(objectId);
    if (!layerEditable(device)) return false;
    const before = captureObjectInspectorFields(device, fields);
    const after = sanitizeObjectInspectorFields(fields);
    if (after.selectedProjectorLensId !== undefined) {
      after.selectedProjectorLensId = resolveProjectorLens(device.visual, after).selectedProjectorLensId;
    }
    if (!inspectorFieldsChanged(before, after)) return false;
    this.beginProductionCommit("inspector object fields", {deviceIds:[device.sourceId || device.id]});
    const result = this.applyObjectInspectorFields(device.sourceId || device.id, after);
    this.recordCommand(objectInspectorFieldsCommand(device.sourceId || device.id, before, after));
    this.markCommitted("inspector object fields", result.mutationMs || 0, {
      inspectorFieldEdit: true,
      objectId: device.sourceId || device.id
    });
    return true;
  }

  applyObjectInspectorFields(objectId, fields = {}) {
    const device = this.resolveDeviceBySourceId(objectId);
    if (!device) return { mutationMs: 0 };
    const sourceId = String(device.sourceId || device.id);
    const sanitized = sanitizeObjectInspectorFields(fields);
    if (device.stageboxIdentity && sanitized.powerWatts !== undefined) sanitized.powerWatts = 0;
    const deviceIds = this.includeStageboxEnds([device.id]);
    for (const id of deviceIds) applyObjectFieldsToSceneDevice(this.scene.getDevice(id), sanitized);
    const mutationMs = this.mutations?.updateObjectFields(sourceId, sanitized) || 0;
    const matrixVisibilityOnly = objectInspectorPatchOnlyInternalMatrixRouting(sanitized);
    if (matrixVisibilityOnly) {
      this.scene.dirtyDevices.add(device.id);
      const dirtyStats = this.renderer.updateMatrixInternalRoutes?.(this.scene, [device.id]) || { totalMs: 0, dirtyDevices: 1, dirtyWires: 0 };
      this.lastDirtyDeviceIds = new Set([device.id]);
      this.lastDirtyWireIds = new Set();
      this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
      this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
      this.renderer.setRenderOptions(this.renderOptions);
      this.hud?.setMetric("matrix internal routes", matrixInternalRoutingVisible(device) ? "shown" : "hidden");
      this.hud?.setMetric("dirty update", `${(dirtyStats.totalMs || 0).toFixed(2)} ms`);
      this.recordDirtyVisualMetrics(dirtyStats, "matrix internal route visibility");
      this.updateSelectionHud();
      this.scheduleRender();
      return { mutationMs, dirtyStats };
    }
    for (const id of deviceIds) {
      this.scene.dirtyDevices.add(id);
      this.scene.dirtyTextures.add(id);
    }
    const affectedWireIds = [...this.scene.affectedWireIdsForDevices(deviceIds)];
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds,
      wireIds: affectedWireIds,
      refreshCableHops: false
    });
    this.lastDirtyDeviceIds = new Set(deviceIds);
    this.lastDirtyWireIds = new Set(affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.hud?.setMetric("inspector edit", `object ${sourceId}`);
    this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.recordDirtyVisualMetrics(dirtyStats, "inspector object");
    this.updateSelectionHud();
    this.scheduleRender();
    return { mutationMs, dirtyStats };
  }

  previewObjectInspectorFields(objectId, fields = {}) {
    const device = this.resolveDeviceBySourceId(objectId);
    if (!device) return false;
    const sanitized = sanitizeObjectInspectorFields(fields);
    if (device.stageboxIdentity && sanitized.powerWatts !== undefined) sanitized.powerWatts = 0;
    const deviceIds = this.includeStageboxEnds([device.id]);
    for (const id of deviceIds) applyObjectFieldsToSceneDevice(this.scene.getDevice(id), sanitized);
    if (objectInspectorPatchOnlyInternalMatrixRouting(sanitized)) {
      this.scene.dirtyDevices.add(device.id);
      const dirtyStats = this.renderer.updateMatrixInternalRoutes?.(this.scene, [device.id]) || { totalMs: 0, dirtyDevices: 1, dirtyWires: 0 };
      this.lastDirtyDeviceIds = new Set([device.id]);
      this.lastDirtyWireIds = new Set();
      this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
      this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
      this.renderer.setRenderOptions(this.renderOptions);
      this.recordDirtyVisualMetrics(dirtyStats, "matrix internal route preview");
      this.scheduleRender();
      return true;
    }
    for (const id of deviceIds) {
      this.scene.dirtyDevices.add(id);
      this.scene.dirtyTextures.add(id);
    }
    const affectedWireIds = [...this.scene.affectedWireIdsForDevices(deviceIds)];
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds,
      wireIds: affectedWireIds,
      refreshCableHops: false
    });
    this.lastDirtyDeviceIds = new Set(deviceIds);
    this.lastDirtyWireIds = new Set(affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.hud?.setMetric("inspector preview", String(objectId || "-"));
    this.recordDirtyVisualMetrics(dirtyStats, "inspector preview");
    this.scheduleRender();
    return true;
  }

  commitObjectInspectorFieldsFromBaseline(objectId, beforeFields = {}, afterFields = {}, label = "inspector object fields") {
    if (!this.ready) return false;
    const id = String(objectId || "");
    const before = sanitizeObjectInspectorFields(beforeFields);
    const after = sanitizeObjectInspectorFields(afterFields);
    if (!id || !inspectorFieldsChanged(before, after)) return false;
    this.beginProductionCommit(label, {deviceIds:[id]});
    const result = this.applyObjectInspectorFields(id, after);
    this.recordCommand(objectInspectorFieldsCommand(id, before, after));
    this.markCommitted(label, result.mutationMs || 0, {
      inspectorFieldEdit: true,
      objectId: id
    });
    return true;
  }

  setProjectDeviceLocked(objectId, locked) {
    if (!this.ready) return false;
    const device = this.resolveDeviceBySourceId(objectId);
    if (!device) return false;
    const id = String(device.sourceId || device.id);
    const beforeLocked = Boolean(device.locked);
    const afterLocked = Boolean(locked);
    this.lastLockAction = `${afterLocked ? "lock" : "unlock"} ${id}`;
    if (beforeLocked === afterLocked) {
      this.recordLockedPlacementDiagnostics("lock unchanged", [device.id]);
      this.updatePlacementDebugHud("lock unchanged");
      this.scheduleRender();
      return true;
    }
    this.beginProductionCommit(`${afterLocked ? "lock" : "unlock"} device`, {deviceIds:[id]});
    const result = this.applyObjectInspectorFields(id, { locked: afterLocked });
    this.recordCommand(lockDeviceCommand(id, beforeLocked, afterLocked));
    this.markCommitted(`${afterLocked ? "lock" : "unlock"} device`, result.mutationMs || 0, {
      objectId: id,
      lockState: afterLocked
    });
    this.recordLockedPlacementDiagnostics(afterLocked ? "lock" : "unlock", [device.id]);
    this.updatePlacementDebugHud(afterLocked ? "device locked" : "device unlocked");
    return true;
  }

  commitObjectPositionFromInspector(objectId, x, y) {
    if (!this.ready) return false;
    const device = this.resolveDeviceBySourceId(objectId);
    if (!device) return false;
    if (this.deviceMovementLocked(device)) {
      this.lastLockAction = `blocked inspector move ${device.sourceId || device.id}`;
      this.recordLockedPlacementDiagnostics("locked inspector movement rejected", [device.id]);
      this.updatePlacementDebugHud("locked inspector move rejected");
      this.hud?.setMetric("inspector position", "blocked by lock");
      this.showError("That device is locked.");
      this.scheduleRender();
      return false;
    }
    const nextX = Number(x);
    const nextY = Number(y);
    if (!Number.isFinite(nextX) || !Number.isFinite(nextY)) return false;
    if (device.kind === "comment") {
      return this.commitCommentBoxPositionFromInspector(device, nextX, nextY);
    }
    const before = [captureDevicePosition(device)].filter(Boolean);
    const afterPosition = {
      id: device.id,
      x: device.kind === "jump" ? nextX - device.width / 2 : nextX,
      y: device.kind === "jump" ? nextY - device.height / 2 : nextY
    };
    if (!before.length || (before[0].x === afterPosition.x && before[0].y === afterPosition.y)) return false;
    const placement = this.validateObjectPlacementCommand(device, afterPosition, "inspector position");
    this.lastPlacementDiagnostics = placement.diagnostics;
    this.updatePlacementDebugHud(placement.valid ? "inspector position" : "inspector blocked");
    if (!placement.valid) {
      this.hud?.setMetric("inspector position", "blocked by placement");
      this.showError("That position would overlap another device.");
      this.scheduleRender();
      return false;
    }
    const dx = afterPosition.x - device.x;
    const dy = afterPosition.y - device.y;
    const followerIds = attachedJumpIdsForDevices(this.mutations?.root, [device.id]);
    const followers = followerIds.map(id => this.scene.getDevice(id)).filter(Boolean);
    const beforePositions = [...before, ...followers.map(captureDevicePosition).filter(Boolean)];
    const afterPositions = [afterPosition, ...followers.map(follower => ({
      id: follower.id, x: follower.x + dx, y: follower.y + dy
    }))];
    this.beginProductionCommit("inspector position", {deviceIds:beforePositions.map(item => item.id)});
    const result = this.applyDevicePositions(afterPositions, []);
    this.recordCommand(moveDevicesCommand(beforePositions, afterPositions, [], []));
    this.markCommitted("inspector position", result.mutationMs || 0, {
      inspectorFieldEdit: true,
      objectId: device.sourceId || device.id
    });
    this.scheduleRender();
    return true;
  }

  commitObjectPositionFieldFromInspector(objectId, key, value) {
    const current = this.objectPositionForInspector(objectId);
    if (!current || !["x", "y"].includes(key)) return false;
    const nextValue = Number(value);
    if (!Number.isFinite(nextValue)) return false;
    return this.commitObjectPositionFromInspector(
      objectId,
      key === "x" ? nextValue : current.x,
      key === "y" ? nextValue : current.y
    );
  }

  commitCommentBoxPositionFromInspector(device, nextX, nextY) {
    const sourceId = String(device?.sourceId || device?.id || "");
    const raw = this.rawSceneObjectSnapshot("comment", sourceId);
    if (!raw?.objectData) return false;
    const after = deepClone(raw.objectData);
    after.x = Math.round(nextX);
    after.y = Math.round(nextY);
    preserveCommentRawAnchor(after, raw.objectData);
    return this.commitCanvasObjectSnapshot("comment", raw.objectData, after, {
      index: raw.index,
      label: "inspector comment position",
      select: true
    });
  }

  commitConnectorInspectorFields(deviceId, connectorId, fields = {}) {
    if (!this.ready) return false;
    const device = this.resolveDeviceBySourceId(deviceId);
    const connector = device ? this.scene.getConnector(device.id, connectorId) : null;
    if (!device || !connector || device.layerLocked || device.layerHidden) return false;
    if (Object.keys(fields).length === 1 && fields.installedModuleType !== undefined
      && fields.installedModuleType === connector.installedModuleType
      && (connector.installedModuleType || (!installedModuleDetailsForEngine(connector).rawValue
        && !effectiveConnectorTypeForEngine(connector)))) return true;
    if (Object.keys(fields).every(key => CONNECTOR_RELATIONSHIP_FIELDS.includes(key) || key === "nameCustom")) {
      const result = applyConnectorRelationshipFieldPatch(device, connectorId, fields);
      if (!result.patches.length) return false;
      const before = result.patches.map(patch => ({ connectorId: patch.connectorId,
        fields: Object.fromEntries(Object.keys(patch.fields).map(key => [key, this.scene.getConnector(device.id, patch.connectorId)[key] ?? (key === "nameCustom" ? false : "")])) }));
      const after = result.patches;
      const sourceId = device.sourceId || device.id;
      this.beginProductionCommit("inspector relationship fields");
      const applied = this.applyConnectorMetadataStates(sourceId, after);
      this.recordCommand({ type: "InspectorConnectorFieldsCommand", affectedIds: [sourceId, ...result.affectedConnectorIds],
        undo: bridge => bridge.applyConnectorMetadataStates(sourceId, before),
        redo: bridge => bridge.applyConnectorMetadataStates(sourceId, after) });
      this.updateSelectionHud();
      this.markCommitted("inspector relationship fields", applied.mutationMs, { inspectorFieldEdit: true, connectorId });
      return true;
    }
    const affectedConnectorIds = connectorIdsForInspectorEdit(connector, fields, id => this.scene.getConnector(device.id, id));
    const installsModule = fields.installedModuleType !== undefined || fields.transceiverConfiguration !== undefined || fields.mpoPhysical !== undefined;
    if (installsModule) {
      try {
        affectedConnectorIds.forEach(id => {
          const current = this.scene.getConnector(device.id, id);
          if (fields.transceiverConfiguration !== undefined) transceiverConfigurationPatch(current, fields.transceiverConfiguration);
          else if (fields.installedModuleType !== undefined) transceiverModulePatch(current, fields.installedModuleType);
        });
      } catch (error) {
        globalThis.alert?.(error.message);
        this.updateSelectionHud();
        return true;
      }
    }
    if (installsModule
      && affectedConnectorIds.some(id => this.scene.connectorWireIds(device.id, id).size > 0
        || (this.mutations?.root?.breakoutAssemblies?.length
          && breakoutPortReserved(this.mutations.root, device.sourceId || device.id, id)))) {
      globalThis.alert?.("Disconnect the cage's cable before changing or removing its installed module. The cable was not changed.");
      this.updateSelectionHud();
      return true;
    }
    const before = affectedConnectorIds.map(id => captureConnectorInspectorFields(this.scene.getConnector(device.id, id), fields)).filter(Boolean);
    const afterFieldsByConnector = new Map();
    affectedConnectorIds.forEach(id => {
      const current = this.scene.getConnector(device.id, id);
      if (!current) return;
      try { afterFieldsByConnector.set(id, normalizeConnectorInspectorPatch(current, fields)); }
      catch (error) { globalThis.alert?.(error.message); }
    });
    const after = [...afterFieldsByConnector.entries()].map(([id, fieldPatch]) => ({ connectorId: id, fields: fieldPatch }));
    if (!before.length || !after.length || !connectorInspectorStatesChanged(before, after)) return false;
    if (after.length !== affectedConnectorIds.length) { this.updateSelectionHud(); return true; }
    const removed = [];
    this.beginProductionCommit("inspector connector fields");
    let mutationMs = 0;
    after.forEach(item => {
      mutationMs += this.applyConnectorInspectorFields(device.sourceId || device.id, item.connectorId, item.fields, { select: false }).mutationMs || 0;
    });
    removed.forEach(item => {
      const result = this.removeWire(item.wireData?.id);
      mutationMs += result.mutationMs || 0;
    });
    this.scene.selectedConnectorKeys = new Set([`${device.id}:${connectorId}`]);
    this.updateSelectionHud();
    this.recordCommand(connectorInspectorFieldsCommand(device.sourceId || device.id, before, after, removed));
    this.markCommitted("inspector connector fields", mutationMs, {
      inspectorFieldEdit: true,
      connectorId
    });
    return true;
  }

  applyConnectorMetadataStates(deviceId, states) {
    const device = this.resolveDeviceBySourceId(deviceId);
    if (!device) return { mutationMs: 0 };
    const previous = states.map(item => ({ connectorId: item.connectorId, connector: deepClone(this.scene.getConnector(device.id, item.connectorId)) }));
    const entry = this.mutations?.deviceById.get(device.sourceId || device.id)?.item;
    const previousOverrides = entry?.connectorOverrides;
    const selectedConnectors = new Set(this.scene.selectedConnectorKeys);
    let mutationMs = 0;
    try {
      states.forEach(item => this.scene.updateConnector(device.id, item.connectorId, item.fields));
      this.scene.selectedConnectorKeys = new Set(selectedConnectors);
      const dirtyStats = this.renderer.updateDirty(this.scene, { deviceIds: [device.id], wireIds: [], refreshCableHops: false });
      this.lastDirtyDeviceIds = new Set([device.id]);
      this.lastDirtyWireIds = new Set();
      this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
      this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
      this.renderer.setRenderOptions(this.renderOptions);
      this.recordDirtyVisualMetrics(dirtyStats, "inspector relationship fields");
      mutationMs = this.mutations?.updateConnectorMetadataStates(device.sourceId || device.id, states) || 0;
    } catch (error) {
      previous.forEach(item => this.scene.updateConnector(device.id, item.connectorId, item.connector));
      this.scene.selectedConnectorKeys = new Set(selectedConnectors);
      if (entry) {
        if (previousOverrides === undefined) delete entry.connectorOverrides;
        else entry.connectorOverrides = previousOverrides;
      }
      throw error;
    }
    this.scheduleRender();
    return { mutationMs };
  }

  applyConnectorInspectorFields(deviceId, connectorId, fields = {}, options = {}) {
    const device = this.resolveDeviceBySourceId(deviceId);
    if (!device) return { mutationMs: 0 };
    const current = this.scene.getConnector(device.id, connectorId);
    if (!current) return { mutationMs: 0 };
    // Commands contain full snapshots, not fresh picker selections. Reinstalling
    // here would replace authored/legacy capability data during undo.
    const patch = normalizeConnectorInspectorPatch(current, fields, { installModule: false });
    const updated = this.scene.updateConnector(device.id, connectorId, patch);
    if (!updated) return { mutationMs: 0 };
    const mutationMs = this.mutations?.updateConnectorFields(device.sourceId || device.id, connectorId, patch) || 0;
    const affectedWireIds = [...this.scene.connectorWireIds(device.id, connectorId)];
    affectedWireIds.forEach(wireId => {
      const wire = this.scene.getWire(wireId);
      if (!wire) return;
      if (isEngineFiberCableType(wire.cableType) && patch.fiberMode !== undefined) {
        wire.fiberMode = patch.fiberMode || ENGINE_DEFAULT_FIBER_MODE;
        wire.color = engineWireColorForCable(wire.cableType, wire.fiberMode, wire.color || "#32b6ff");
        wire.colorSegments = engineWireColorSegmentsForWire(wire, this.scene) || [];
        this.mutations?.updateWireFields(wire.sourceId || wire.id, { fiberMode: wire.fiberMode });
      }
      this.scene.dirtyWires.add(wire.id);
    });
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds: [device.id],
      wireIds: affectedWireIds,
      refreshCableHops: false
    });
    this.lastDirtyDeviceIds = new Set([device.id]);
    this.lastDirtyWireIds = new Set(affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    if (options.select !== false) {
      this.scene.selectedConnectorKeys = new Set([`${device.id}:${connectorId}`]);
      this.updateSelectionHud();
    }
    this.hud?.setMetric("inspector edit", `connector ${device.sourceId || device.id}:${connectorId}`);
    this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.recordDirtyVisualMetrics(dirtyStats, "inspector connector");
    this.scheduleRender();
    return { mutationMs, dirtyStats };
  }

  matrixStateForDevice(deviceId) {
    const device = this.resolveDeviceBySourceId(deviceId);
    if (!device?.visual?.isMatrixRouter) return null;
    const { inputs, outputs } = matrixEndpointsForEngineDevice(device);
    const routes = normalizeMatrixRoutesForDevice(device, device.matrixRoutes);
    return {
      deviceId: device.sourceId || device.id,
      engineDeviceId: device.id,
      inputs,
      outputs,
      routes,
      diagnostics: matrixRouteDiagnosticsForDevice({ ...device, matrixRoutes: routes })
    };
  }

  commitInternalSignalRoute(deviceId, inputId, outputId, options = {}) {
    const device = this.resolveDeviceBySourceId(deviceId);
    if (device?.layerLocked || device?.layerHidden) return false;
    if (!this.ready || !internalSignalRoutingEnabled(device)) return false;
    const before = normalizeInternalSignalRoutes(device);
    const after = setInternalSignalRoute(device, inputId, outputId, options);
    if (JSON.stringify(before) === JSON.stringify(after)) return false;
    const sourceId = String(device.sourceId || device.id);
    this.beginProductionCommit("internal signal routing");
    const result = this.applyInternalSignalRoutes(sourceId, after);
    this.recordCommand({ type: "InternalSignalRoutingCommand", affectedIds: [sourceId],
      undo: bridge => bridge.applyInternalSignalRoutes(sourceId, before),
      redo: bridge => bridge.applyInternalSignalRoutes(sourceId, after) });
    this.markCommitted("internal signal routing", result.mutationMs || 0);
    return true;
  }

  applyInternalSignalRoutes(deviceId, routes) {
    const device = this.resolveDeviceBySourceId(deviceId);
    if (!internalSignalRoutingEnabled(device)) return { mutationMs: 0 };
    device.internalSignalRoutes = normalizeInternalSignalRoutes(device, routes);
    const mutationMs = this.mutations?.updateInternalSignalRoutes(device.sourceId || device.id, device.internalSignalRoutes) || 0;
    this.renderer.updateMatrixInternalRoutes(this.scene, [device.id]);
    this.scheduleRender();
    return { mutationMs };
  }

  commitMatrixRoute(deviceId, outputId, inputId, options = {}) {
    if (!this.ready) return false;
    const device = this.resolveDeviceBySourceId(deviceId);
    if (!device?.visual?.isMatrixRouter) return false;
    const sourceId = String(device.sourceId || device.id);
    const before = cloneMatrixRoutes(device.matrixRoutes);
    const after = setMatrixRouteForDevice(device, outputId, inputId, {
      toggle: options.toggle === true
    });
    if (matrixRoutesEqual(before, after)) return false;
    this.lastMatrixCommand = {
      deviceId: sourceId,
      inputId: String(inputId || ""),
      outputId: String(outputId || ""),
      conflictInputId: before[String(outputId || "")] && before[String(outputId || "")] !== String(inputId || "")
        ? before[String(outputId || "")]
        : "",
      activeRoutes: Object.keys(after).length
    };
    // Matrix routes are logical state only: changing them should not rebuild
    // device textures, recalculate wires, or call the Legacy full renderer.
    this.beginProductionCommit("matrix routing");
    const result = this.applyMatrixRoutes(sourceId, after, { select: true });
    this.recordCommand(matrixRoutingCommand(sourceId, before, after));
    this.markCommitted("matrix routing", result.mutationMs || 0, {
      matrixDeviceId: sourceId,
      matrixRoutes: Object.keys(after).length
    });
    return true;
  }

  applyMatrixRoutes(deviceId, routes = {}, options = {}) {
    const device = this.resolveDeviceBySourceId(deviceId);
    if (!device?.visual?.isMatrixRouter) return { mutationMs: 0 };
    const sourceId = String(device.sourceId || device.id);
    const normalized = normalizeMatrixRoutesForDevice({ ...device, matrixRoutes: routes }, routes);
    device.matrixRoutes = normalized;
    const mutationMs = this.mutations?.updateMatrixRoutes(sourceId, normalized) || 0;
    const dirtyStats = this.renderer.updateMatrixInternalRoutes?.(this.scene, [device.id]) || { totalMs: 0, dirtyDevices: 1, dirtyWires: 0 };
    this.lastDirtyDeviceIds = new Set([device.id]);
    this.lastDirtyWireIds = new Set();
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    if (options.select !== false) this.scene.selectOnly(device.id);
    const diagnostics = matrixRouteDiagnosticsForDevice(device);
    this.hud?.setMetric("matrix routes", `${diagnostics.assignedRoutes}/${diagnostics.outputs}`);
    this.hud?.setMetric("matrix crosspoints", `${diagnostics.crosspoints}`);
    this.hud?.setMetric("matrix invalid", `${diagnostics.invalidRoutes}`);
    this.updateMatrixDebugHud("matrix route apply");
    this.updateSelectionHud();
    this.renderEngineInspector();
    this.scheduleRender();
    return { mutationMs, diagnostics, dirtyStats };
  }

  jumpLinkForPhysicalWire(wireId) {
    const wire = this.resolveWire(wireId);
    if (!wire) return null;
    const link = [wire.fromDeviceId, wire.toDeviceId]
      .map(id => this.scene.jumpLinkForNode(id)).find(Boolean);
    return link && sceneJumpLinkPhysicalWires(this.scene, link).some(item => item.id === wire.id) ? link : null;
  }

  jumpLinkLabel(linkId) {
    const link = this.scene.getJumpLink(linkId);
    const mc = multiCoreForJump(this.scene, link?.outputJumpId);
    if (mc) return mc.name || mc.id;
    const wires = sceneJumpLinkPhysicalWires(this.scene, link);
    const connections = this.mutations?.root?.connections || [];
    const stored = wires.map(wire => ({ label: connections.find(item => item.id === (wire.sourceId || wire.id))?.label,
      type: wire.cableType }))
      .find(item => String(item.label || "").trim() && String(item.label).trim() !== String(item.type || "").trim())?.label;
    return stored === undefined ? wires.map(wire => wire.label !== wire.cableType ? wire.label : "")
      .find(label => String(label || "").trim()) || "" : String(stored);
  }

  previewJumpLinkLabel(linkId, label) {
    const wires = sceneJumpLinkPhysicalWires(this.scene, this.scene.getJumpLink(linkId));
    return wires.length ? this.previewMultiWireInspectorFields(wires.map(wire => wire.id), { label }) : false;
  }

  commitJumpLinkLabel(linkId, label) {
    const wires = sceneJumpLinkPhysicalWires(this.scene, this.scene.getJumpLink(linkId));
    return wires.length ? this.commitMultiWireInspectorFields(wires.map(wire => wire.id), { label }, { preserveSelection: true }) : false;
  }

  allowIntegratedCableTypeEdit(wires, fields) {
    if (fields.cableType === undefined) return true;
    if (!wires.some(wire => fields.cableType !== wire.cableType
      && (wire.cableAssembly || isIntegratedCableType(wire.cableType) || isIntegratedCableType(fields.cableType)))) return true;
    globalThis.alert?.("DAC and AOC are integrated cable assemblies. Disconnect the cable and choose compatible ends before changing its type.");
    return false;
  }

  commitWireInspectorFields(wireId, fields = {}) {
    if (!this.ready) return false;
    const wire = this.resolveWire(wireId);
    if (!wire || wire.layerLocked || wire.layerHidden) return false;
    if (!this.allowIntegratedCableTypeEdit([wire], fields)) return true;
    if (Object.keys(fields).length === 1 && fields.label !== undefined) {
      const link = this.jumpLinkForPhysicalWire(wire.id);
      if (link) return this.commitJumpLinkLabel(link.id, fields.label);
    }
    const before = this.consumeWireInspectorPreviewBaseline(wire, fields)
      || captureWireInspectorFields(wire, fields);
    const after = sanitizeWireInspectorFields(fields);
    if (!inspectorFieldsChanged(before?.fields || {}, after)) {
      this.clearWireInspectorPreviewBaseline(wire, fields);
      return false;
    }
    this.beginProductionCommit("inspector wire fields");
    const result = this.applyWireInspectorFields(wire.id, after);
    this.recordCommand(wireInspectorFieldsCommand(wire.sourceId || wire.id, before, after));
    this.markCommitted("inspector wire fields", result.mutationMs || 0, {
      inspectorFieldEdit: true,
      wireId: wire.id
    });
    return true;
  }

  previewWireInspectorFields(wireId, fields = {}) {
    if (!this.ready) return false;
    const wire = this.resolveWire(wireId);
    if (!wire) return false;
    if (!this.allowIntegratedCableTypeEdit([wire], fields)) return true;
    if (Object.keys(fields).length === 1 && fields.label !== undefined) {
      const link = this.jumpLinkForPhysicalWire(wire.id);
      if (link) return this.previewJumpLinkLabel(link.id, fields.label);
    }
    return this.applyWireInspectorPreview(wire, fields);
  }

  previewMultiWireInspectorFields(wireIds = [], fields = {}) {
    if (!this.ready) return false;
    if (!this.allowIntegratedCableTypeEdit(wireIds.map(id => this.resolveWire(id)).filter(Boolean), fields)) return true;
    let previewed = 0;
    uniqueItems(wireIds)
      .map(id => this.resolveWire(id))
      .filter(Boolean)
      .forEach(wire => {
        if (this.applyWireInspectorPreview(wire, fields, { render: false })) previewed += 1;
      });
    if (!previewed) return false;
    this.scheduleRender();
    return true;
  }

  commitMultiWireInspectorFields(wireIds = [], fields = {}, options = {}) {
    if (!this.ready) return false;
    const wires = uniqueItems(wireIds)
      .map(id => this.resolveWire(id))
      .filter(Boolean);
    const ids = uniqueItems(wires.map(wire => wire.id));
    if (!ids.length) return false;
    if (!this.allowIntegratedCableTypeEdit(wires, fields)) return true;
    const wiresById = new Map(wires.map(wire => [wire.id, wire]));
    const before = ids.map(id => {
      const wire = wiresById.get(id);
      const captured = this.consumeWireInspectorPreviewBaseline(wire, fields)
        || captureWireInspectorFields(wire, fields);
      return captured ? { ...captured, wireId: captured.sourceId || captured.wireId } : null;
    }).filter(Boolean);
    const after = ids.map(id => {
      const wire = wiresById.get(id);
      return { wireId: wire?.sourceId || id, fields: sanitizeWireInspectorFields(fields) };
    });
    const changed = before.some(item => {
      const next = after.find(candidate => candidate.wireId === item.wireId);
      return next && inspectorFieldsChanged(item.fields, next.fields);
    });
    if (!changed) return false;
    this.beginProductionCommit("inspector multi-wire fields");
    let mutationMs = 0;
    after.forEach(item => {
      mutationMs += this.applyWireInspectorFields(item.wireId, item.fields, { select: false }).mutationMs || 0;
    });
    if (!options.preserveSelection) this.scene.selectedWireIds = new Set(ids);
    this.updateSelectionHud();
    this.recordCommand(multiWireInspectorFieldsCommand(before, after));
    this.markCommitted("inspector multi-wire fields", mutationMs, {
      inspectorFieldEdit: true,
      wireCount: ids.length
    });
    return true;
  }

  applyWireInspectorPreview(wire, fields = {}, options = {}) {
    const patch = sanitizeWireInspectorFields(fields);
    if (!wire || !Object.keys(patch).length) return false;
    this.ensureWireInspectorPreviewBaseline(wire, patch);
    Object.assign(wire, patch);
    if (patch.fiberMode !== undefined || patch.cableType !== undefined || patch.customColor !== undefined) {
      wire.color = engineWireColorForCable(wire.cableType, wire.fiberMode, wire.color || "#32b6ff");
      wire.colorSegments = engineWireColorSegmentsForWire(wire, this.scene) || [];
    }
    this.scene.dirtyWires.add(wire.id);
    this.scene.refreshWireIndexes([wire.id]);
    this.hud?.setMetric("inspector preview", `wire ${wire.id}`);
    if (options.render !== false) this.scheduleRender();
    return true;
  }

  ensureWireInspectorPreviewBaseline(wire, fields = {}) {
    const sourceId = String(wire?.sourceId || wire?.id || "");
    if (!sourceId) return;
    const requestedKeys = Object.keys(sanitizeWireInspectorFields(fields));
    if (!requestedKeys.length) return;
    const baseline = this.inspectorWirePreviewBaselines.get(sourceId) || {};
    requestedKeys.forEach(key => {
      if (Object.prototype.hasOwnProperty.call(baseline, key)) return;
      baseline[key] = key === "hideLabel" ? Boolean(wire.hideLabel) : String(wire[key] ?? "");
    });
    this.inspectorWirePreviewBaselines.set(sourceId, baseline);
  }

  consumeWireInspectorPreviewBaseline(wire, fields = {}) {
    const sourceId = String(wire?.sourceId || wire?.id || "");
    if (!sourceId) return null;
    const requestedKeys = Object.keys(sanitizeWireInspectorFields(fields));
    if (!requestedKeys.length) return null;
    const baseline = this.inspectorWirePreviewBaselines.get(sourceId);
    if (!baseline) return null;
    const captured = {};
    requestedKeys.forEach(key => {
      if (Object.prototype.hasOwnProperty.call(baseline, key)) {
        captured[key] = baseline[key];
        delete baseline[key];
      } else {
        captured[key] = key === "hideLabel" ? Boolean(wire.hideLabel) : String(wire[key] ?? "");
      }
    });
    if (Object.keys(baseline).length) this.inspectorWirePreviewBaselines.set(sourceId, baseline);
    else this.inspectorWirePreviewBaselines.delete(sourceId);
    return { wireId: wire.id, sourceId, fields: captured };
  }

  clearWireInspectorPreviewBaseline(wire, fields = {}) {
    const sourceId = String(wire?.sourceId || wire?.id || "");
    if (!sourceId) return;
    const requestedKeys = Object.keys(sanitizeWireInspectorFields(fields));
    if (!requestedKeys.length) {
      this.inspectorWirePreviewBaselines.delete(sourceId);
      return;
    }
    const baseline = this.inspectorWirePreviewBaselines.get(sourceId);
    if (!baseline) return;
    requestedKeys.forEach(key => delete baseline[key]);
    if (Object.keys(baseline).length) this.inspectorWirePreviewBaselines.set(sourceId, baseline);
    else this.inspectorWirePreviewBaselines.delete(sourceId);
  }

  applyWireInspectorFields(wireId, fields = {}, options = {}) {
    const wire = this.resolveWire(wireId);
    if (!wire) return { mutationMs: 0 };
    const patch = sanitizeWireInspectorFields(fields);
    const sourceId = String(wire.sourceId || wire.id);
    Object.assign(wire, patch);
    if (patch.fiberMode !== undefined || patch.cableType !== undefined || patch.customColor !== undefined) {
      wire.color = engineWireColorForCable(wire.cableType, wire.fiberMode, wire.color || "#32b6ff");
      wire.colorSegments = engineWireColorSegmentsForWire(wire, this.scene) || [];
    }
    this.scene.dirtyWires.add(wire.id);
    this.scene.refreshWireIndexes([wire.id]);
    const mutationMs = this.mutations?.updateWireFields(sourceId, patch) || 0;
    if (patch.fiberMode !== undefined && isEngineFiberCableType(wire.cableType)) {
      [
        [wire.fromDeviceId, wire.fromConnectorId],
        [wire.toDeviceId, wire.toConnectorId]
      ].forEach(([deviceId, connectorId]) => {
        const connector = this.scene.getConnector(deviceId, connectorId);
        if (!connector) return;
        const connectorPatch = normalizeConnectorInspectorPatch(connector, { fiberMode: wire.fiberMode || ENGINE_DEFAULT_FIBER_MODE });
        this.scene.updateConnector(deviceId, connectorId, connectorPatch);
        const endpointDevice = this.scene.getDevice(deviceId);
        this.mutations?.updateConnectorFields(endpointDevice?.sourceId || deviceId, connectorId, connectorPatch);
        this.scene.dirtyDevices.add(deviceId);
        this.scene.dirtyTextures.add(deviceId);
      });
    }
    const dirtyDeviceIds = patch.fiberMode !== undefined
      ? uniqueItems([wire.fromDeviceId, wire.toDeviceId].filter(Boolean))
      : [];
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds: dirtyDeviceIds,
      wireIds: [wire.id],
      refreshCableHops: false
    });
    this.lastDirtyDeviceIds = new Set(dirtyDeviceIds);
    this.lastDirtyWireIds = new Set([wire.id]);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    if (options.select !== false) {
      this.scene.selectWireOnly(wire.id);
      this.updateSelectionHud();
    }
    this.hud?.setMetric("inspector edit", `wire ${wire.id}`);
    this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.recordDirtyVisualMetrics(dirtyStats, "inspector wire");
    this.scheduleRender();
    return { mutationMs, dirtyStats };
  }

  removeWiresFromProduction(wireIds = []) {
    if (!this.ready) return 0;
    const removedIds = [...new Set((wireIds || []).map(id => String(id || "")).filter(Boolean))];
    const removedEngineIds = [];
    let removed = 0;
    removedIds.forEach(wireId => {
      const wire = this.resolveWire(wireId);
      if (!wire) return;
      removedEngineIds.push(wire.id);
      this.scene.deleteWire(wire.id);
      removed += 1;
    });
    if (!removed) return 0;
    const dirtyStats = this.renderer.updateDirty(this.scene, { wireIds: removedEngineIds });
    this.lastDirtyWireIds = new Set(removedEngineIds);
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.hud?.setMetric("connector sync removed wires", removed);
    this.hud?.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.updateSelectionHud();
    this.updateInteractionHud("connector-sync-remove-wires");
    this.scheduleRender();
    return removed;
  }

  commitCanvasClipboardPaste(plan) {
    if (!this.ready) throw new Error("Engine clipboard is unavailable while the canvas loads.");
    const apply = insert => {
      const previous = this.api.getCanvasClipboardProject();
      const next = applyCanvasClipboardPlan(previous, plan, insert);
      const normalized = normalizeProductionProject(next, "canvas clipboard");
      const beforeSelection = captureEngineSelection(this.scene);
      try {
        this.api.applyCanvasClipboardState(next);
        this.scene.setData(normalized);
        this.mutations = new ProjectMutationAdapter({ projectData: this.api.getProjectData() }, { cloneProjectData: false });
        const ids = new Set(Object.values(plan.additions).flat().map(item => item.instanceId || item.id));
        if (insert) {
          this.scene.selectMany(this.scene.devices.filter(device => ids.has(device.sourceId || device.id)).map(device => device.id));
          this.scene.selectedRackIds = new Set(plan.additions.racks.map(rack => rack.id));
        }
        this.renderer.setStaticScene(this.scene);
        this.updateSelectionHud();
        this.scheduleRender();
      } catch (error) {
        this.api.applyCanvasClipboardState(previous);
        this.scene.setData(normalizeProductionProject(previous, "clipboard rollback"));
        this.mutations = new ProjectMutationAdapter({ projectData: this.api.getProjectData() }, { cloneProjectData: false });
        this.scene.selectedIds = new Set(beforeSelection.devices);
        this.scene.selectedRackIds = new Set(beforeSelection.racks);
        this.scene.selectedWireIds = new Set(beforeSelection.wires);
        this.scene.selectedConnectorKeys = new Set(beforeSelection.connectors);
        this.scene.selectedRoutePointKeys = new Set(beforeSelection.routePoints);
        this.scene.selectedJumpLinkId = beforeSelection.jumpLinkId;
        this.renderer.setStaticScene(this.scene);
        throw error;
      }
      return {};
    };
    this.beginTopologyProtocolEdit('canvas clipboard');
    try { apply(true); }
    catch (error) { this.topologyProtocolPending=null; throw error; }
    this.recordCommand({ type: "canvas clipboard", undo: () => apply(false), redo: () => apply(true) });
    this.markCommitted("canvas clipboard");
    return true;
  }

  commitDeviceEditorApplyFromProduction(payload = {}) {
    if (!this.ready) {
      this.hud?.setMetric("blocked command", "device editor apply while loading");
      return false;
    }
    assertSafeModularCardChanges(payload.before, payload.after, {approvedReplacementKeys:payload.approvedCardReplacementKeys});
    this.beginTopologyProtocolEdit?.('device editor apply','edit',{...(this.api?.getProjectData?.() || this.mutations?.root || {}),...payload.before});
    const command = deviceEditorApplyCommand(payload);
    const result = this.applyDeviceEditorSnapshot(payload.after, payload);
    this.recordCommand(command);
    this.markCommitted(command.type, result.mutationMs || 0, {
      command: command.type,
      deviceEditor: true
    });
    this.updateSelectionHud();
    this.updateInteractionHud("device-editor-apply");
    return true;
  }

  applyDeviceEditorSnapshot(snapshot = {}, context = {}) {
    const start = performance.now();
    this.api.restoreDeviceEditorSnapshot?.(deepClone(snapshot));
    const rawProject = this.api.getProjectData?.();
    const normalized = normalizeProductionProject(rawProject, "device editor apply");
    this.mutations = new ProjectMutationAdapter({ projectData: rawProject }, { cloneProjectData: false });
    const patchStats = this.applyDeviceEditorScenePatch(normalized, context);
    const mutationMs = performance.now() - start;
    this.mutations?.record?.("device editor apply", mutationMs, "deviceLibrary/devices/connections", {
      affectedDeviceIds: patchStats.affectedDeviceIds,
      affectedWireIds: patchStats.affectedWireIds
    });
    this.hud?.setMetric("device editor patch", `${mutationMs.toFixed(2)} ms`);
    this.hud?.setMetric("device editor dirty", `${patchStats.affectedDeviceIds.length} devices / ${patchStats.affectedWireIds.length} wires`);
    this.updateStatusPanel("device editor apply");
    this.renderEngineInspector();
    this.scheduleRender();
    return { mutationMs, dirtyStats: patchStats.dirtyStats };
  }

  applyDeviceEditorScenePatch(normalized = {}, context = {}) {
    const normalizedDevicesById = new Map((normalized.devices || []).map(device => [String(device.id), device]));
    const normalizedWiresById = new Map((normalized.wires || []).map(wire => [String(wire.id), wire]));
    const affectedDeviceIds = new Set((context.affectedDeviceIds || []).map(id => String(id || "")).filter(Boolean));
    const affectedWireIds = new Set((context.affectedWireIds || []).map(id => String(id || "")).filter(Boolean));
    const assemblyIds = new Set(affectedDeviceIds);
    for (const device of [...this.scene.devices, ...(normalized.devices || [])]) {
      if (assemblyIds.has(device.stageboxIdentity?.assemblyId)) affectedDeviceIds.add(device.id);
    }

    this.scene.wires.forEach(wire => {
      if (
        affectedDeviceIds.has(this.scene.wireEndpointOwnerId(wire, "from")) ||
        affectedDeviceIds.has(this.scene.wireEndpointOwnerId(wire, "to")) ||
        affectedDeviceIds.has(wire.fromDeviceId) ||
        affectedDeviceIds.has(wire.toDeviceId)
      ) {
        affectedWireIds.add(wire.id);
        if (wire.sourceId) affectedWireIds.add(String(wire.sourceId));
      }
    });

    (normalized.wires || []).forEach(wire => {
      if (affectedDeviceIds.has(wire.fromDeviceId) || affectedDeviceIds.has(wire.toDeviceId)) {
        affectedWireIds.add(wire.id);
        if (wire.sourceId) affectedWireIds.add(String(wire.sourceId));
      }
    });

    affectedDeviceIds.forEach(deviceId => {
      const nextDevice = normalizedDevicesById.get(deviceId);
      if (nextDevice) this.scene.replaceDevice(nextDevice);
      else this.scene.deleteDevice(deviceId);
    });

    const changedWireIds = new Set();
    const shouldTouchWire = wire => {
      if (!wire) return false;
      return affectedWireIds.has(wire.id)
        || affectedWireIds.has(String(wire.sourceId || ""))
        || affectedDeviceIds.has(wire.fromDeviceId)
        || affectedDeviceIds.has(wire.toDeviceId);
    };

    this.scene.wires.slice().forEach(wire => {
      if (!shouldTouchWire(wire)) return;
      const nextWire = normalizedWiresById.get(wire.id) || normalizedWiresById.get(String(wire.sourceId || ""));
      if (!nextWire) {
        this.scene.deleteWire(wire.id);
        changedWireIds.add(wire.id);
      }
    });

    (normalized.wires || []).forEach(wire => {
      if (!shouldTouchWire(wire)) return;
      if (this.scene.getWire(wire.id)) this.scene.applyWireState(wire.id, wire);
      else this.scene.insertWire(wire);
      changedWireIds.add(wire.id);
    });

    const dirtyDeviceIds = [...affectedDeviceIds];
    const dirtyWireIds = [...new Set([...affectedWireIds, ...changedWireIds])];
    this.scene.refreshWireIndexes(dirtyWireIds);
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds: dirtyDeviceIds,
      wireIds: dirtyWireIds,
      refreshCableHops: false
    });
    this.lastDirtyDeviceIds = new Set(dirtyDeviceIds);
    this.lastDirtyWireIds = new Set(dirtyWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.recordDirtyVisualMetrics(dirtyStats, "device editor apply");
    return {
      affectedDeviceIds: dirtyDeviceIds,
      affectedWireIds: dirtyWireIds,
      dirtyStats
    };
  }

  notifyHistoryChange(reason = "") {
    this.api.onEngineHistoryChange?.(this.engineHistoryState(reason));
  }

  captureLoomState() {
    const root = this.mutations?.root;
    return {
      looms: structuredClone(root?.looms || []),
      loomNumberCounter: Number(root?.loomNumberCounter) || 0,
      loomPortalNumberCounter: Number(root?.loomPortalNumberCounter) || 0,
      memberships: (root?.connections || []).map(wire => ({ id: String(wire.id), loomId: wire.loomId || "",
        loom: wire.loom || "", loomEntrySide: wire.loomEntrySide || "",
        loomEntryRoutePoints: structuredClone(wire.loomEntryRoutePoints || []),
        loomExitRoutePoints: structuredClone(wire.loomExitRoutePoints || []) }))
    };
  }

  refreshLoomComposition() {
    if (this.mutations?.root) reconcileLoomJumpAssociations(this.mutations.root);
    this.scene.rebuildLoomGeometry();
    if (this.loomCreate?.resumeLoomId) {
      const loom = this.scene.looms.find(item => item.id === this.loomCreate.resumeLoomId);
      if (!loom?.jumpRouting || loom.jumpRouting.continuationComplete
        || !this.scene.pairedJumpId(loom.jumpRouting.entryJumpId)) this.deactivateLoomCreation("continuation invalidated", { render: false });
    }
    this.api.onEngineLoomsChange?.(this.mutations?.root?.looms || this.scene.looms);
    this.scene.rebuildWireSpatialIndex();
    this.scene.rebuildRoutePointIndex();
    const stats = this.renderer.rebuildWireGeometry(this.scene);
    const jumpIds = this.scene.devices.filter(device => device.kind === "jump").map(device => device.id);
    if (jumpIds.length) this.renderer.updateDirty(this.scene, { deviceIds: jumpIds, wireIds: [], refreshCableHops: false });
    this.scheduleRender();
    return stats;
  }

  updateLoomDragPreview(drag, previewLoom) {
    const start = performance.now();
    drag.previewLoom = previewLoom;
    drag.previewPlan = loomGeometry(this.mutations.root, this.scene, previewLoom, [], [], drag.geometryContext);
    const elapsed = performance.now() - start;
    drag.previewGeometryFrames = (drag.previewGeometryFrames || 0) + 1;
    drag.previewGeometryTotalMs = (drag.previewGeometryTotalMs || 0) + elapsed;
    drag.previewGeometryMaxMs = Math.max(drag.previewGeometryMaxMs || 0, elapsed);
    this.lastLoomDragDiagnostics = {
      loomId: drag.loomId, part: drag.part, circuits: drag.previewPlan.circuitCount,
      previewFrames: drag.previewGeometryFrames,
      previewGeometryAverageMs: drag.previewGeometryTotalMs / drag.previewGeometryFrames,
      previewGeometryMaxMs: drag.previewGeometryMaxMs
    };
    return drag.previewPlan;
  }

  applyLoomState(snapshot) {
    const start = performance.now();
    const root = this.mutations.root;
    root.looms.splice(0, root.looms.length, ...structuredClone(snapshot.looms));
    root.loomNumberCounter = Math.max(Number(root.loomNumberCounter) || 0,
      Number(snapshot.loomNumberCounter) || 0);
    this.api.onEngineLoomCounterChange?.(root.loomNumberCounter);
    root.loomPortalNumberCounter = Number(snapshot.loomPortalNumberCounter) || 0;
    this.api.onEngineLoomPortalCounterChange?.(root.loomPortalNumberCounter);
    const membershipById = new Map(snapshot.memberships.map(item => [item.id, item]));
    for (const wire of root.connections) {
      const membership = membershipById.get(String(wire.id));
      if (membership?.loomId) wire.loomId = membership.loomId;
      else delete wire.loomId;
      if (membership?.loom) wire.loom = membership.loom;
      else delete wire.loom;
      if (membership?.loomEntrySide) wire.loomEntrySide = membership.loomEntrySide;
      else delete wire.loomEntrySide;
      if (membership?.loomEntryRoutePoints?.length) wire.loomEntryRoutePoints = structuredClone(membership.loomEntryRoutePoints);
      else delete wire.loomEntryRoutePoints;
      if (membership?.loomExitRoutePoints?.length) wire.loomExitRoutePoints = structuredClone(membership.loomExitRoutePoints);
      else delete wire.loomExitRoutePoints;
    }
    for (const wire of this.scene.wires) {
      const membership = membershipById.get(String(wire.sourceId || wire.id));
      wire.loomId = membership?.loomId || "";
      wire.loom = membership?.loom || "";
      wire.loomEntrySide = membership?.loomEntrySide || "";
      wire.loomEntryRoutePoints = structuredClone(membership?.loomEntryRoutePoints || []);
      wire.loomExitRoutePoints = structuredClone(membership?.loomExitRoutePoints || []);
    }
    this.refreshLoomComposition();
    this.mutations.record("loom", performance.now() - start, "looms", { count: root.looms.length });
    this.scheduleRender();
    return { mutationMs: performance.now() - start };
  }

  commitLoomEdit(type, edit) {
    if (!this.ready || !this.mutations?.root) return false;
    const before = this.captureLoomState();
    const draft = { ...this.mutations.root, looms: structuredClone(before.looms),
      loomNumberCounter: before.loomNumberCounter,
      loomPortalNumberCounter: before.loomPortalNumberCounter,
      connections: this.mutations.root.connections.map(wire => ({ ...wire })) };
    const accepted = edit(draft);
    if (!accepted) return false;
    if (draft.looms.some(loom => loom.jumpRouting && (loom.portalPairs?.length
      || !loom.routePoints.some(point => point.id === loom.jumpRouting.entryAnchorId)))) return false;
    if (!rebaseLoomPortalAttachments(before.looms, draft.looms)) return false;
    const after = {
      looms: draft.looms, loomNumberCounter: draft.loomNumberCounter,
      loomPortalNumberCounter: draft.loomPortalNumberCounter,
      memberships: draft.connections.map(wire => ({ id: String(wire.id), loomId: wire.loomId || "",
        loom: wire.loom || "", loomEntrySide: wire.loomEntrySide || "",
        loomEntryRoutePoints: structuredClone(wire.loomEntryRoutePoints || []),
        loomExitRoutePoints: structuredClone(wire.loomExitRoutePoints || []) }))
    };
    if (JSON.stringify(before) === JSON.stringify(after)) return false;
    this.beginProductionCommit(type);
    const result = this.applyLoomState(after);
    this.markCommitted(type, result.mutationMs);
    this.recordCommand({ type, undo: bridge => bridge.applyLoomState(before),
      redo: bridge => bridge.applyLoomState(after) });
    return true;
  }

  beginLoomPortalPlacement(loomId, worldPoint) {
    const loom = this.scene.looms.find(item => item.id === loomId);
    if (!loom || loom.jumpRouting || loom.portalPairs?.length || !Number.isFinite(worldPoint?.x) || !Number.isFinite(worldPoint?.y)) return false;
    const attachment = locatePointOnLoomRoute(loom, worldPoint);
    if (!attachment.valid) return false;
    const canonical = canonicalizeLoomPortalAttachment(loom.routePoints, attachment);
    if (!canonical.valid) return false;
    const resolved = resolveLoomRouteAttachment(loom, canonical.attachment);
    if (!resolved.valid) return false;
    this.cancelActiveInteraction("loom-portal-placement", { updateHud: false });
    this.api.setJumpNodeToolActive?.(false);
    this.loomPortalPlacement = {
      loomId, attachment: canonical.attachment,
      portalA: { ...resolved.point }, portalB: { ...resolved.point },
      startWorld: { ...resolved.point }, snapSession: this.createLoomSnapSession(resolved.point)
    };
    this.scene.clearSelection();
    this.updateCanvasCursor();
    this.updateInteractionHud("loom-portal-placement");
    this.scheduleRender();
    return true;
  }

  updateLoomPortalPlacement(world, axisLockRequested = false) {
    const placement = this.loomPortalPlacement;
    if (!placement || !Number.isFinite(world?.x) || !Number.isFinite(world?.y)) return null;
    const drag = { startWorld: placement.startWorld, snapSession: placement.snapSession };
    const { dx, dy } = this.snapLoomDrag(drag, world, axisLockRequested);
    placement.portalB = { x: placement.startWorld.x + dx, y: placement.startWorld.y + dy };
    placement.guides = drag.lastSnap?.guides || null;
    return placement;
  }

  completeLoomPortalPlacement(placement = this.loomPortalPlacement) {
    if (!placement || placement !== this.loomPortalPlacement) return false;
    const created = this.createLoomPortalPair(placement.loomId, placement.attachment, placement.portalB);
    this.loomPortalPlacement = null;
    this.updateCanvasCursor();
    this.updateSelectionHud();
    this.scheduleRender();
    return created;
  }

  createLoomPortalPair(loomId, attachment, portalB) {
    let pairId = "";
    const created = this.commitLoomEdit("create Loom Portal pair", draft => {
      const loom = draft.looms.find(item => item.id === loomId);
      const canonical = loom && canonicalizeLoomPortalAttachment(loom.routePoints, attachment);
      if (!loom || loom.jumpRouting || loom.portalPairs?.length || !canonical?.valid
        || !resolveLoomRouteAttachment(loom, canonical.attachment).valid
        || ![portalB?.x, portalB?.y].every(Number.isFinite)) return false;
      const identity = allocateLoomPortalIdentity(draft);
      pairId = identity.id;
      loom.portalPairs = [{ ...identity, attachment: canonical.attachment, portalB: { x: portalB.x, y: portalB.y } }];
      return true;
    });
    if (created && pairId) this.scene.selectLoomPortal(`${pairId}:a`);
    return created;
  }

  removeLoomPortalPair(loomId) {
    const removed = this.commitLoomEdit("remove Loom Portal pair", draft => {
      const loom = draft.looms.find(item => item.id === loomId);
      if (!loom?.portalPairs?.length) return false;
      loom.portalPairs = [];
      return true;
    });
    if (removed) {
      this.scene.clearSelection();
      this.updateSelectionHud();
      this.scheduleRender();
    }
    return removed;
  }

  deleteSelectedLoomPortal() {
    const key = this.scene.selectedLoomPortalKey;
    if (!key) return false;
    const entry = this.scene.loomPortalIndex.items.get(key)?.payload;
    return entry ? this.removeLoomPortalPair(entry.loomId) : false;
  }

  createLoomFromWires(wireIds = [...this.scene.selectedWireIds]) {
    const selected = [...wireIds].map(String);
    let createdId = "";
    const committed = this.commitLoomEdit("create loom", draft => {
      const groups = selectedLoomCableGroups(draft, selected);
      if (groups.length < 2 || groups.some(group => group.wires.some(wire => wire.loomId))) return false;
      const heads = initialLoomHeads(groups.map(group => externalCableEndpoints(group, this.scene)).filter(Boolean));
      if (!heads) return false;
      const identity = allocateLoomIdentity(draft);
      createdId = identity.id;
      draft.looms.push({ ...identity, kind: "loom", ...heads,
        routeStyle: "orthogonal", routePoints: [], origin: "", destination: "", trunkLength: "", notes: "" });
      setLogicalCableLoom(groups, identity.id);
      return true;
    });
    if (committed && createdId) {
      this.scene.selectLoomOnly(createdId);
      this.updateSelectionHud();
      this.scheduleRender();
    }
    return committed;
  }

  selectedLogicalCableCount(wireIds = [...this.scene.selectedWireIds]) {
    return selectedLoomCableGroups(this.mutations.root, [...wireIds].map(String)).length;
  }

  selectLoomById(loomId) {
    if (!this.scene.looms.some(loom => loom.id === loomId)) return false;
    this.scene.selectLoomOnly(loomId);
    this.updateSelectionHud();
    this.scheduleRender();
    return true;
  }

  toggleLoomExpanded(loomId) {
    if (!this.scene.looms.some(loom => loom.id === loomId)) return false;
    if (this.scene.expandedLoomIds.has(loomId)) this.scene.expandedLoomIds.delete(loomId);
    else this.scene.expandedLoomIds.add(loomId);
    this.renderer.rebuildWireGeometry(this.scene);
    this.scheduleRender();
    return true;
  }

  addWiresToLoom(loomId, wireIds = [...this.scene.selectedWireIds]) {
    return this.commitLoomEdit("add loom members", draft => {
      if (!draft.looms.some(loom => loom.id === loomId)) return false;
      const groups = selectedLoomCableGroups(draft, [...wireIds].map(String));
      if (!groups.length || groups.some(group => group.wires.some(wire => wire.loomId && wire.loomId !== loomId))) return false;
      setLogicalCableLoom(groups, loomId);
      return true;
    });
  }

  removeWiresFromLoom(wireIds = [...this.scene.selectedWireIds]) {
    return this.commitLoomEdit("remove loom members", draft => {
      const groups = selectedLoomCableGroups(draft, [...wireIds].map(String))
        .filter(group => group.wires.some(wire => wire.loomId));
      if (!groups.length) return false;
      setLogicalCableLoom(groups, "");
      return true;
    });
  }

  dissolveManagedLoom(loomId) {
    return this.commitLoomEdit("dissolve loom", draft => dissolveLoom(draft, loomId));
  }

  deleteSelectedLoom(loomId = this.scene.selectedLoomId) {
    const deleted = this.dissolveManagedLoom(loomId);
    if (!deleted) return false;
    this.scene.clearSelection();
    this.updateSelectionHud();
    this.scheduleRender();
    return true;
  }

  deleteSelectionWithLooms() {
    if (!this.ready || !this.scene.selectedLoomIds.size) return false;
    const selection = captureEngineSelection(this.scene);
    const beforeLooms = this.captureLoomState();
    const beforeAttachments = this.jumpAttachmentSnapshot();
    const rackIds = this.selectedRackIds();
    const deviceIds = uniqueItems([...this.selectedDeletableDeviceIds(),
      ...rackIds.flatMap(id => this.scene.rackChildIds(id))]);
    const breakoutDeletion = this.prepareQsfpBreakoutDeviceDeletion(deviceIds);
    if (breakoutDeletion.error) { this.showError(breakoutDeletion.error); return false; }
    const wireIds = uniqueItems([...this.scene.selectedWireIds, ...this.scene.affectedWireIdsForObjects(this.includeStageboxEnds(deviceIds))])
      .filter(id => !this.scene.getWire(id)?.stageboxAssemblyId);
    const devices = [], wires = [], racks = [];
    const deletion = () => withJumpAttachments(deleteRackInstancesCommand(racks, devices, wires, selection),
      beforeAttachments, this.jumpAttachmentSnapshot());
    let afterLooms, objects;
    this.beginProductionCommit("delete Loom selection");
    try {
      // Reuse normal object deletion records; dissolving a Loom itself never
      // contributes conductor IDs to the set of cables being deleted.
      for (const id of wireIds) {
        const result = this.removeWire(id);
        if (result.wireData && result.connectionData && !result.connectionData.__engineInternalRackWire) wires.push(result);
      }
      const ordered = deviceIds.map(id => ({ id, index: this.productionIndexForSceneObject(this.scene.getDevice(id)) }))
        .sort((a, b) => b.index - a.index);
      for (const { id } of ordered) {
        const result = this.removeCreatedDevice(id);
        if (result.deviceData) devices.push({ ...result, engineId: id });
      }
      for (const id of rackIds) {
        const result = this.mutations.removeRackRecord(id);
        if (result.rackData) racks.push(result);
      }
      for (const id of selection.looms) dissolveLoom(this.mutations.root, id);
      afterLooms = this.captureLoomState();
      this.applyLoomState(afterLooms);
      this.reconcileJumpAttachments(beforeAttachments.map(item => item.id));
      objects = deletion();
    } catch (error) {
      deletion().undo(this);
      this.applyLoomState(beforeLooms);
      this.restoreEngineSelection(selection);
      this.updateSelectionHud();
      throw error;
    }
    // UI notifications run after the transaction: a presentation error must
    // not roll back data after its undo command has already been recorded.
    objects = this.withQsfpBreakoutDeletion(objects, breakoutDeletion);
    this.scene.clearSelection();
    this.recordCommand({ type: "DeleteLoomSelectionCommand", undo: bridge => {
      objects.undo(bridge);
      bridge.applyLoomState(beforeLooms);
      bridge.restoreEngineSelection(selection);
      return {};
    }, redo: bridge => {
      objects.redo(bridge);
      bridge.applyLoomState(afterLooms);
      bridge.scene.clearSelection();
      return {};
    } });
    this.markCommitted("delete Loom selection");
    this.updateSelectionHud();
    this.scheduleRender();
    return true;
  }

  previewManagedLoomLabelStyle(loomId, fields = {}) {
    const current = this.scene.looms.find(item => item.id === loomId);
    if (!current) return false;
    // Geometry rebuilds share normalized records with the canonical project.
    // A colour preview must detach both the array and changed record.
    const loom = { ...current };
    for (const [key, fallback] of [
      ["labelTextColor", DEFAULT_LOOM_LABEL_TEXT_COLOR],
      ["labelBackgroundColor", DEFAULT_LOOM_LABEL_BACKGROUND_COLOR]
    ]) {
      if (fields[key] !== undefined) loom[key] = normalizeLoomLabelColor(fields[key], fallback);
    }
    this.scene.looms = this.scene.looms.map(item => item.id === loomId ? loom : item);
    this.scheduleRender();
    return true;
  }

  getManagedLoomLabelStyle(loomId) {
    const loom = this.mutations?.root?.looms?.find(item => item.id === loomId)
      || this.scene.looms.find(item => item.id === loomId);
    return {
      labelTextColor: normalizeLoomLabelColor(loom?.labelTextColor, DEFAULT_LOOM_LABEL_TEXT_COLOR),
      labelBackgroundColor: normalizeLoomLabelColor(loom?.labelBackgroundColor, DEFAULT_LOOM_LABEL_BACKGROUND_COLOR)
    };
  }

  updateManagedLoom(loomId, fields) {
    return this.commitLoomEdit("edit loom", draft => {
      const loom = draft.looms.find(item => item.id === loomId);
      if (!loom) return false;
      if (fields.name !== undefined && !renameLoom(draft, loomId, fields.name)) return false;
      for (const key of ["origin", "destination", "trunkLength", "notes", "routeStyle"]) {
        if (fields[key] !== undefined) loom[key] = String(fields[key]);
      }
      if (fields.labelTextColor !== undefined) {
        loom.labelTextColor = normalizeLoomLabelColor(fields.labelTextColor, DEFAULT_LOOM_LABEL_TEXT_COLOR);
      }
      if (fields.labelBackgroundColor !== undefined) {
        loom.labelBackgroundColor = normalizeLoomLabelColor(fields.labelBackgroundColor, DEFAULT_LOOM_LABEL_BACKGROUND_COLOR);
      }
      for (const side of ["sideA", "sideB"]) {
        if (fields[side]) loom[side] = { ...loom[side], ...fields[side] };
      }
      if (fields.routePoints) {
        const portalPairs = structuredClone(loom.portalPairs || []);
        const normalized = normalizeLoom({ ...loom, routePoints: fields.routePoints });
        loom.routePoints = normalized.routePoints;
        loom.routePointCounter = normalized.routePointCounter;
        loom.portalPairs = portalPairs;
      }
      return true;
    });
  }

  addLoomRoutePoint(loomId, point) {
    if (![point?.x, point?.y].every(Number.isFinite)) return false;
    return this.commitLoomEdit("add loom corner", draft => {
      const loom = draft.looms.find(item => item.id === loomId);
      if (!loom) return false;
      return Boolean(appendLoomRoutePoint(loom, point));
    });
  }

  removeLoomRoutePoint(loomId, pointIndex) {
    return this.commitLoomEdit("remove loom corner", draft => {
      const loom = draft.looms.find(item => item.id === loomId);
      if (!loom?.routePoints?.[pointIndex]) return false;
      if (loom.routePoints[pointIndex].id === loom.jumpRouting?.entryAnchorId) return false;
      loom.routePoints.splice(pointIndex, 1);
      return true;
    });
  }

  renderEngineInspector() {
    if (!this.inspectorPanel) return;
    if (this.renderQsfpBreakoutInspector?.(this.inspectorPanel)) return;
    if (this.scene.selectedLoomIds.size && (this.scene.selectedLoomIds.size > 1 || this.scene.selectedIds.size || this.scene.selectedRackIds.size)) {
      this.inspectorPanel.innerHTML = `<h3>Engine Inspector</h3>${detailsMarkup([
        ["Looms", this.scene.selectedLoomIds.size], ["Objects", this.scene.selectedIds.size],
        ["Racks", this.scene.selectedRackIds.size]
      ])}`;
      return;
    }
    if (this.scene.selectedLoomPortalKey) {
      const portal = this.scene.loomPortalIndex.items.get(this.scene.selectedLoomPortalKey)?.payload;
      const loom = this.scene.looms.find(item => item.id === portal?.loomId);
      this.inspectorPanel.innerHTML = `<h3>Engine Inspector</h3>${detailsMarkup([
        ["Type", "Loom Portal"], ["Pair", portal?.name || portal?.pairId || ""],
        ["Endpoint", portal?.side === "a" ? "A · route anchored" : "B · free position"],
        ["Loom", loom?.name || portal?.loomId || ""]
      ])}<button type="button" class="engine-bridge-action danger" data-loom-portal-remove>Remove Loom Portal Pair</button>`;
      return;
    }
    if (this.scene.selectedLoomId) {
      const loom = this.scene.looms.find(item => item.id === this.scene.selectedLoomId);
      const plan = this.scene.loomPlans.find(item => item.loomId === this.scene.selectedLoomId);
      this.inspectorPanel.innerHTML = `<h3>Engine Inspector</h3>${detailsMarkup([
        ["Loom", loom?.name || this.scene.selectedLoomId],
        ["Circuits", plan?.circuitCount || 0],
        ["Sides", `${loom?.sideA?.label || "Side A"} / ${loom?.sideB?.label || "Side B"}`]
      ])}`;
      return;
    }
    const selectedRacks = [...this.scene.selectedRackIds].map(id => this.scene.getRack(id)).filter(Boolean);
    const selectedDevices = this.selectedLogicalDevices();
    const selectedWires = [...this.scene.selectedWireIds].map(id => this.scene.getWire(id)).filter(Boolean);
    const selectedRoutePoints = [...this.scene.selectedRoutePointKeys];
    const selectedConnectors = [...this.scene.selectedConnectorKeys]
      .map(key => connectorSelectionDetails(this.scene, key))
      .filter(Boolean);
    const selectedJumpLink = this.scene.selectedJumpLinkId ? this.scene.getJumpLink(this.scene.selectedJumpLinkId) : null;
    if (selectedJumpLink && !selectedRacks.length && !selectedDevices.length && !selectedWires.length && !selectedRoutePoints.length && !selectedConnectors.length) {
      const output = this.scene.getDevice(selectedJumpLink.outputJumpId);
      const input = this.scene.getDevice(selectedJumpLink.inputJumpId);
      this.inspectorPanel.innerHTML = `
        <h3>Engine Inspector</h3>
        ${detailsMarkup([
          ["Type", "Jump Link"],
          ["Link ID", selectedJumpLink.id],
          ["Output", output ? output.label || output.id : selectedJumpLink.outputJumpId],
          ["Input", input ? input.label || input.id : selectedJumpLink.inputJumpId],
          ["Geometry", "Bezier portal"]
        ])}
        <button type="button" class="engine-bridge-action" data-play-wire data-jump-link-play-cable data-jump-link-id="${escapeHtml(selectedJumpLink.id)}">Play Cable</button>
        <button type="button" class="engine-bridge-action" data-jump-disconnect>Disconnect Jump Nodes</button>
      `;
      this.inspectorPanel.querySelector("[data-jump-disconnect]")?.addEventListener("click", () => this.disconnectSelectedJumpNodes());
      return;
    }
    const primaryJumpId = this.scene.primarySelectedJumpId
      || selectedDevices.find(device => isJumpNodeDevice(device))?.id
      || "";
    const primaryJump = primaryJumpId ? this.scene.getDevice(primaryJumpId) : null;
    const onlyJumpDevicesSelected = selectedDevices.length > 0
      && selectedDevices.every(device => isJumpNodeDevice(device));
    if (primaryJump && onlyJumpDevicesSelected && !selectedRacks.length && !selectedWires.length && !selectedRoutePoints.length && !selectedConnectors.length) {
      const roleInfo = this.scene.jumpNodeRole(primaryJump.id);
      const link = this.scene.jumpLinkForNode(primaryJump.id);
      const pairedId = link ? this.scene.pairedJumpId(primaryJump.id) : "";
      const paired = pairedId ? this.scene.getDevice(pairedId) : null;
      const localWire = roleInfo?.localWire || null;
      const center = this.jumpNodeCenter(primaryJump);
      const info = jumpNodeConnectionInfo(this.scene, primaryJump.id);
      this.inspectorPanel.innerHTML = `
        <h3>Engine Inspector</h3>
        <label class="engine-bridge-field">
          <span>Name</span>
          <input type="text" data-jump-node-name value="${escapeHtml(primaryJump.label || "Jump")}" autocomplete="off" />
        </label>
        ${link && paired ? `<button type="button" class="engine-bridge-action" data-jump-to-pair data-jump-id="${escapeHtml(primaryJump.id)}">Jump to Pair</button>` : ""}
        ${link && paired ? `<button type="button" class="engine-bridge-action" data-play-wire data-jump-node-play-wire data-jump-id="${escapeHtml(primaryJump.id)}" data-jump-link-id="${escapeHtml(link.id)}">Play Cable</button>` : ""}
        ${link ? `<button type="button" class="engine-bridge-action" data-jump-disconnect>Disconnect Jump Nodes</button>` : ""}
        ${detailsMarkup([
          ["Type", "Jump Node"],
          ["Role", jumpNodeRoleLabel(roleInfo?.role || JUMP_NODE_ROLE.neutral)],
          ["Color", jumpNodeRoleColor(roleInfo?.role || JUMP_NODE_ROLE.neutral)],
          ["Connection Info", info?.displayText || info?.text || "to: Unassigned"],
          ["Paired With", paired ? paired.label || paired.id : "Not paired"],
          ["Device-side Wire", localWire?.sourceId || localWire?.id || "None"],
          ["Position", `${roundForUi(center?.x)}, ${roundForUi(center?.y)}`]
        ])}
      `;
      const input = this.inspectorPanel.querySelector("[data-jump-node-name]");
      if (input) {
        const sourceId = primaryJump.sourceId || primaryJump.id;
        const initialName = primaryJump.label || "Jump";
        input.addEventListener("input", event => {
          this.previewObjectInspectorFields(sourceId, { label: event.target.value });
        });
        input.addEventListener("change", event => {
          this.commitObjectInspectorFieldsFromBaseline(
            sourceId,
            { label: initialName },
            { label: event.target.value },
            "inspector jump node name"
          );
        });
      }
      this.inspectorPanel.querySelector("[data-jump-disconnect]")?.addEventListener("click", () => this.disconnectSelectedJumpNodes());
      return;
    }
    if (selectedRacks.length === 1 && !selectedWires.length && !selectedRoutePoints.length && !selectedConnectors.length) {
      const rack = selectedRacks[0];
      this.inspectorPanel.innerHTML = `
        <h3>Engine Inspector</h3>
        ${detailsMarkup([
          ["Type", "Rack"],
          ["Rack ID", rack.id],
          ["Name", rack.name || "Rack"],
          ["Children", rack.childDeviceIds?.length || this.scene.rackChildIds(rack.id).length],
          ["Exposed Ports", this.scene.rackConnectorDiagnostics?.(rack.id)?.resolvedExposedConnectors ?? "-"],
          ["Internal Wires", this.scene.rackConnectorDiagnostics?.(rack.id)?.internalWireCount ?? "-"],
          ["Internal Wiring", rack.showInternalWiring ? "Shown" : "Hidden"],
          ["Bounds", rack.bounds ? `${roundForUi(rack.bounds.x)}, ${roundForUi(rack.bounds.y)} / ${roundForUi(rack.bounds.width)} x ${roundForUi(rack.bounds.height)}` : "-"]
        ])}
      `;
      return;
    }
    if (selectedDevices.length === 1 && !selectedRacks.length && !selectedWires.length && !selectedRoutePoints.length && !selectedConnectors.length) {
      const device = selectedDevices[0];
      const connectedWireCount = this.scene.affectedWireIdsForDevices([device.id]).size;
      const matrixDiagnostics = device.visual?.isMatrixRouter
        ? matrixRouteDiagnosticsForDevice(device)
        : null;
      this.inspectorPanel.innerHTML = `
        <h3>Engine Inspector</h3>
        ${detailsMarkup([
          ["Device ID", device.sourceId || device.id],
          ["Name", device.label || device.id],
          ["Type / Model", [device.category || device.kind || "Device", device.model || device.templateId || ""].filter(Boolean).join(" / ")],
          ["Position", `${roundForUi(device.x)}, ${roundForUi(device.y)}`],
          ["Size", `${roundForUi(device.width)} x ${roundForUi(device.height)}`],
          ["Connectors", device.connectors.length],
          ["Connected Wires", connectedWireCount],
          ...(matrixDiagnostics ? [
            ["Matrix Ports", `${matrixDiagnostics.outputs} outputs x ${matrixDiagnostics.inputs} inputs`],
            ["Matrix Routes", `${matrixDiagnostics.assignedRoutes} assigned`],
            ["Matrix Invalid", matrixDiagnostics.invalidRoutes]
          ] : [])
        ])}
      `;
      return;
    }
    if (selectedWires.length === 1 && !selectedRacks.length && !selectedDevices.length && !selectedRoutePoints.length && !selectedConnectors.length) {
      const wire = selectedWires[0];
      const validation = this.savedTransceiverStatuses().get(wire.sourceId || wire.id);
      this.inspectorPanel.innerHTML = `
        <h3>Engine Inspector</h3>
        <button type="button" class="engine-bridge-action" data-play-wire data-wire-id="${escapeHtml(wire.id)}"${validation?.status === "incompatible" ? " disabled" : ""}>Play Cable</button>
        ${detailsMarkup([
          ["Wire ID", wire.sourceId || wire.id],
          ["Cable Type", wire.cableType || wire.label || "-"],
          ["Source", endpointLabel(this.scene, wire.fromDeviceId, wire.fromConnectorId)],
          ["Destination", endpointLabel(this.scene, wire.toDeviceId, wire.toConnectorId)],
          ["Route Points", wire.routePoints.length],
          ...(validation ? [["Compatibility", connectionStatusText(validation)]] : [])
        ])}
      `;
      return;
    }
    if (selectedRoutePoints.length === 1 && !selectedConnectors.length) {
      const [wireId, indexText] = selectedRoutePoints[0].split(":");
      const point = this.scene.getWire(wireId)?.routePoints?.[Number(indexText)];
      this.inspectorPanel.innerHTML = `
        <h3>Engine Inspector</h3>
        ${detailsMarkup([
          ["Route Point", selectedRoutePoints[0]],
          ["Wire", wireId],
          ["Position", point ? `${roundForUi(point.x)}, ${roundForUi(point.y)}` : "-"],
          ["Production Sync", "engine-only selection"]
        ])}
      `;
      return;
    }
    if (selectedConnectors.length === 1 && !selectedRacks.length && !selectedDevices.length && !selectedWires.length && !selectedRoutePoints.length) {
      const selected = selectedConnectors[0];
      const bus=this.scene.connectorDisplayLayoutForDevice?.(selected.device)?.byConnectorId.get(selected.connector.id)?.layout;
      this.inspectorPanel.innerHTML = `
        <h3>Engine Inspector</h3>
        ${detailsMarkup([
          ["Connector", selected.connector.label || selected.connector.id],
          ["Device", selected.device.label || selected.device.id],
          ["Direction", selected.connector.direction || "io"],
          ["Cable Type", engineConnectorUserFacingTypeLabel(selected.connector, "-")],
          ...(bus ? [["Shared Bus Types",sharedBusTypeLabels(bus.members).join(' / ')],
            ...bus.members.map(c=>[c.nameText||c.label||c.id,engineConnectorUserFacingTypeLabel(c,'-')])] : []),
          ["Side", selected.connector.side || "-"],
          ["Position", `${roundForUi(selected.point.x)}, ${roundForUi(selected.point.y)}`],
          ["Connected Wires", selected.connectedWireIds.length],
          ["Action", "Drag to a compatible connector to create a wire"]
        ])}
        ${connectorFieldInputsMarkup(selected.connector)}
      `;
      bindConnectorFieldInputs(this, this.inspectorPanel, selected.device.id, selected.connector.id);
      return;
    }
    if (selectedRacks.length || selectedDevices.length || selectedWires.length || selectedRoutePoints.length || selectedConnectors.length) {
      this.inspectorPanel.innerHTML = `
        <h3>Engine Inspector</h3>
        ${detailsMarkup([
          ["Racks", selectedRacks.length],
          ["Devices", selectedDevices.length],
          ["Wires", selectedWires.length],
          ["Connectors", selectedConnectors.length],
          ["Route Points", selectedRoutePoints.length]
        ])}
      `;
      return;
    }
    this.inspectorPanel.innerHTML = `
      <h3>Engine Inspector</h3>
      <div class="engine-bridge-muted">Select a device, wire, connector, or route point.</div>
    `;
  }

  synchronizeMonitorNames({ render = true } = {}) {
    if (!this.mutations?.root) return;
    const patches = monitorNameUpdates(this.scene.devices, this.scene.wires, this.mutations.root.devices);
    const ids = [];
    for (const patch of patches) {
      const device = this.scene.getDevice(patch.id);
      const original = this.mutations.deviceById.get(String(device.sourceId || device.id))?.item;
      if (!original) continue;
      original.name = patch.name;
      original.autoMonitorName = patch.autoMonitorName;
      if (device.label === patch.name) continue;
      device.label = patch.name;
      device.visual = { ...device.visual, displayName: patch.name };
      this.scene.dirtyDevices.add(device.id);
      this.scene.dirtyTextures.add(device.id);
      ids.push(device.id);
    }
    if (render && ids.length) {
      this.renderer.updateDirty(this.scene, { deviceIds: ids, wireIds: [], refreshCableHops: false });
      this.scheduleRender();
    }
  }

  markCommitted(type, mutationMs = 0, extra = {}) {
    if (this.wirePlayback?.steps?.some(step => step.type === "qsfp-breakout-channel")) this.stopWirePlayback("project edit");
    this.multiCoreConnectivityCache = null;
    this.synchronizeMonitorNames();
    const pending = this.deviceProtocolPending;
    this.deviceProtocolPending = null;
    if (pending) {
      try {
        const after = this.deviceCommandJournal.capture(this.mutations.root, pending.before.deviceIds);
        this.deviceCommandJournal.record(pending.before, after, pending.origin);
      } catch (error) { this.deviceProtocolError = error.message; }
    }
    const mutationStats = this.mutations?.stats() || {};
    this.lastMutationType = type;
    this.hud.setMetric("last command", type);
    this.hud.setMetric("project mutation", `${type} ${mutationMs.toFixed(3)} ms`);
    this.hud.setMetric("project dirty", mutationStats.dirty ? "yes" : "no");
    this.updateStatusPanel(type);
    this.renderEngineInspector();
    const syncStart = performance.now();
    this.api.onEngineCommit?.({ type, mutationMs, mutationStats, ...extra });
    this.finishTopologyProtocolEdit(type);
    this.hud.setMetric("production sync", `${(performance.now() - syncStart).toFixed(2)} ms`);
  }

  getDeviceCommandProtocol() {
    return {...this.deviceCommandJournal?.export(), error:this.deviceProtocolError || null};
  }

  async getTopologyCommandProtocol() {
    return this.topologyCommandJournal?.export();
  }

  finishTopologyProtocolEdit(intent) {
    const pending=this.topologyProtocolPending;
    this.topologyProtocolPending=null;
    if(!pending)return;
    try {
      const after=this.topologyCommandJournal.capture(this.api.getProjectData?.() || this.mutations.root);
      this.topologyCommandJournal.record(pending.before,after,intent || pending.intent,pending.origin);
      window.dispatchEvent(new CustomEvent('wirenexus:topology-commit',{detail:{before:pending.before,after,intent:intent || pending.intent,origin:pending.origin}}));
    } catch(error) {this.topologyCommandJournal.error={code:error.code || 'INVALID_COMMAND',message:error.message};}
  }

  beginTopologyProtocolEdit(intent,origin='edit',project=this.api.getProjectData?.() || this.mutations?.root) {
    this.topologyProtocolPending=null;
    if(!this.topologyCommandJournal || !project)return;
    try {this.topologyProtocolPending={before:this.topologyCommandJournal.capture(project),intent,origin};}
    catch(error) {this.topologyCommandJournal.error={code:error.code || 'INVALID_COMMAND',message:error.message};}
  }

  beginProductionCommit(type, { snapshot = true, deviceIds = [], origin = 'edit' } = {}) {
    this.beginTopologyProtocolEdit(type,origin);
    this.deviceProtocolPending = null;
    if (deviceIds.length && this.deviceCommandJournal) {
      try {
        this.deviceProtocolPending = {before:this.deviceCommandJournal.capture(this.mutations.root, deviceIds), origin};
      } catch (error) { this.deviceProtocolError = error.message; }
    }
    this.productionDirty = true;
    const start = performance.now();
    if (snapshot) this.api.onEngineBeforeCommit?.({ type });
    const elapsed = performance.now() - start;
    this.hud.setMetric("history snapshot", snapshot ? `${elapsed.toFixed(2)} ms` : "skipped");
    return elapsed;
  }

  recordCommand(command) {
    if (!command) return;
    this.commandHistory = this.commandHistory.slice(0, this.commandIndex);
    this.commandHistory.push(command);
    if (this.commandHistory.length > MAX_HISTORY_ENTRIES) this.commandHistory.shift();
    this.commandIndex = this.commandHistory.length;
    this.hud?.setMetric("last command", command.type);
    this.hud?.setMetric("undo redo", `${this.commandIndex} undo / ${this.commandHistory.length - this.commandIndex} redo`);
    this.updateStatusPanel(command.type);
    this.renderEngineInspector();
    this.notifyHistoryChange(command.type);
  }

  undoEngineCommand() {
    if (!this.ready) {
      this.hud?.setMetric("blocked command", "undo while loading");
      return false;
    }
    this.api.onEngineBeforeHistoryReplay?.({ direction: "undo" });
    if (this.commandIndex <= 0) return false;
    this.replayEngineCommand("undo", this.commandHistory[this.commandIndex - 1], () => {
      this.commandIndex -= 1;
      return this.commandHistory[this.commandIndex]?.undo(this) || {};
    });
    return true;
  }

  redoEngineCommand() {
    if (!this.ready) {
      this.hud?.setMetric("blocked command", "redo while loading");
      return false;
    }
    this.api.onEngineBeforeHistoryReplay?.({ direction: "redo" });
    if (this.commandIndex >= this.commandHistory.length) return false;
    this.replayEngineCommand("redo", this.commandHistory[this.commandIndex], () => {
      const result = this.commandHistory[this.commandIndex]?.redo(this) || {};
      this.commandIndex += 1;
      return result;
    });
    return true;
  }

  replayEngineCommand(direction, command, applyCommand) {
    if (!command) return;
    const commandStart = performance.now();
    const beforeCamera = cloneCamera(this.camera);
    const textureBefore = this.renderer?.textureStats?.() || {};
    // Undo/redo replays the engine command history incrementally. Do not take
    // another production snapshot here: restoring that snapshot path performs a
    // full production render and calls refreshFromProduction(), which resets
    // fitView and causes the several-second browser stall.
    this.viewportReplayGuard = {
      label: `${direction} ${command.type}`,
      camera: beforeCamera,
      blocked: []
    };
    let result = {};
    let mutationReplayMs = 0;
    let textureBuildDelta = 0;
    let textureRebuildDelta = 0;
    try {
      this.beginProductionCommit(`${direction} ${command.type}`, { snapshot: false, deviceIds:(command.protocolDeviceIds || []).filter(id => !this.scene.getDevice(id)?.stageboxIdentity), origin:direction });
      const mutationStart = performance.now();
      result = applyCommand() || {};
      mutationReplayMs = performance.now() - mutationStart;
      const textureAfter = this.renderer?.textureStats?.() || {};
      textureBuildDelta = Math.max(0, (textureAfter.builds || 0) - (textureBefore.builds || 0));
      textureRebuildDelta = Math.max(0, (textureAfter.rebuilds || 0) - (textureBefore.rebuilds || 0));
      this.markCommitted(`${direction} ${command.type}`, result.mutationMs || 0, {
        command: command.type,
        historyReplay: true
      });
      this.updateSelectionHud();
      this.updateInteractionHud(direction);
      this.notifyHistoryChange(`${direction} ${command.type}`);
    } finally {
      this.restoreReplayViewport("after command replay");
      this.viewportReplayGuard = null;
    }
    const totalMs = performance.now() - commandStart;
    const targetMs = commandTargetMs(command);
    this.hud.setMetric("command replay", `${direction} ${command.type}`);
    this.hud.setMetric("command mutation", `${mutationReplayMs.toFixed(2)} ms`);
    this.hud.setMetric("command time", `${totalMs.toFixed(2)} ms`);
    this.hud.setMetric("undo texture delta", `${textureBuildDelta} build / ${textureRebuildDelta} rebuild`);
    this.hud.setMetric("undo target", `${targetMs} ms`);
    this.setEngineWarning(
      "undo-redo",
      totalMs > targetMs
        ? `${direction} ${totalMs.toFixed(1)} ms exceeded ${targetMs} ms target.`
        : ""
    );
    this.setEngineWarning(
      "undo-textures",
      textureBuildDelta || textureRebuildDelta
        ? `${direction} rebuilt ${textureBuildDelta + textureRebuildDelta} texture(s).`
        : ""
    );
    this.scheduleRender();
  }

  applyDevicePositions(positions = [], routeStates = []) {
    const ids = [];
    positions.forEach(position => {
      const device = this.scene.getDevice(position.id);
      if (!device) return;
      device.x = position.x;
      device.y = position.y;
      this.scene.dirtyDevices.add(position.id);
      ids.push(position.id);
    });
    const routeWireIds = this.applyWireRouteStates(routeStates, { refreshIndexes: false });
    const affectedWireIds = uniqueItems([...this.scene.affectedWireIdsForDevices(ids), ...routeWireIds]);
    this.scene.refreshMovedDeviceIndexes(ids, affectedWireIds);
    if (routeWireIds.length) this.scene.refreshWireIndexes(routeWireIds);
    const deviceMutationMs = this.mutations?.commitDevicePositions(this.scene, ids) || 0;
    const routeMutationMs = this.commitWireRouteStates(routeStates);
    const mutationMs = deviceMutationMs + routeMutationMs;
    const dirtyStats = this.renderer.updateDirty(this.scene, { deviceIds: ids, wireIds: affectedWireIds });
    if (this.scene.looms.some(loom => loom.jumpRouting && [loom.jumpRouting.entryJumpId,
      this.scene.pairedJumpId(loom.jumpRouting.entryJumpId)].some(id => ids.includes(id)))) this.renderer.rebuildWireGeometry(this.scene);
    this.lastDirtyDeviceIds = new Set(ids);
    this.lastDirtyWireIds = new Set(affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.hud.setMetric("gpu update", dirtyStats.fallbackRebuild ? "fallback full rebuild" : "bufferSubData ranges");
    this.recordDirtyVisualMetrics(dirtyStats, "position apply");
    return { mutationMs, dirtyStats };
  }

  applyCanvasObjectGeometry(state = {}, { commit = true, label = "canvas object geometry" } = {}) {
    const id = String(state?.id || "");
    const device = this.scene.getDevice(id);
    if (!device || !isCanvasObjectKind(device)) return { mutationMs: 0 };
    device.x = Number(state.x) || 0;
    device.y = Number(state.y) || 0;
    device.width = Math.max(12, Number(state.width) || device.width || 12);
    device.height = Math.max(12, Number(state.height) || device.height || 12);
    if (state.visual && typeof state.visual === "object") {
      device.visual = deepClone(state.visual);
    } else {
      device.visual = {
        ...(device.visual || {}),
        width: device.width,
        height: device.height
      };
    }
    this.scene.dirtyDevices.add(id);
    this.scene.dirtyTextures.add(id);
    const affectedWireIds = [...this.scene.affectedWireIdsForObjects([id])];
    affectedWireIds.forEach(wireId => this.scene.dirtyWires.add(wireId));
    this.scene.refreshMovedDeviceIndexes([id], affectedWireIds);
    const mutationMs = commit ? this.mutations?.commitDevicePositions(this.scene, [id]) || 0 : 0;
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds: [id],
      wireIds: affectedWireIds,
      refreshCableHops: commit
    });
    this.lastDirtyDeviceIds = new Set([id]);
    this.lastDirtyWireIds = new Set(affectedWireIds);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.hud.setMetric("gpu update", dirtyStats.fallbackRebuild ? "fallback full rebuild" : "bufferSubData ranges");
    this.recordDirtyVisualMetrics(dirtyStats, label);
    this.updateSelectionHud();
    this.updateInteractionHud(label);
    this.scheduleRender();
    return { mutationMs, dirtyStats };
  }

  applyWireRouteStates(routeStates = [], { refreshIndexes = true } = {}) {
    const ids = [];
    (routeStates || []).forEach(state => {
      const wire = this.scene.getWire(state.id);
      if (!wire) return;
      wire.routeStyle = state.routeStyle || (state.routePoints?.length ? "custom" : "bezier");
      wire.routePoints = cloneRoutePoints(state.routePoints);
      if(state.manualRoute!==undefined)wire.manualRoute=Boolean(state.manualRoute);
      if(state.routeAutomatic!==undefined)wire.routeAutomatic=Boolean(state.routeAutomatic);
      this.scene.dirtyWires.add(wire.id);
      ids.push(wire.id);
    });
    if (refreshIndexes && ids.length) this.scene.refreshWireIndexes(ids);
    return ids;
  }

  commitWireRouteStates(routeStates = []) {
    let mutationMs = 0;
    (routeStates || []).forEach(state => {
      const wire = this.scene.getWire(state.id);
      if (!wire || isEngineInternalRackWire(wire)) return;
      mutationMs += this.mutations?.commitRoutePoints(this.scene, wire.id) || 0;
    });
    return mutationMs;
  }

  applyRoutePoints(wireId, points = []) {
    const wire = this.scene.getWire(wireId);
    if (!wire) return { mutationMs: 0 };
    wire.routePoints = cloneRoutePoints(points);
    this.scene.refreshWireIndexes([wireId]);
    const mutationMs = this.mutations?.commitRoutePoints(this.scene, wireId) || 0;
    const dirtyStats = this.renderer.updateDirty(this.scene, { wireIds: [wireId] });
    this.lastDirtyWireIds = new Set([wireId]);
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.hud.setMetric("gpu update", dirtyStats.fallbackRebuild ? "fallback full rebuild" : "bufferSubData ranges");
    this.recordDirtyVisualMetrics(dirtyStats, "route point");
    return { mutationMs, dirtyStats };
  }

  applyWireRewireState(wireState, connectionState) {
    if (!wireState?.id) return { mutationMs: 0 };
    const beforeWire = this.scene.getWire(wireState.id);
    const beforeLedSurfaceIds = this.scene.ledSurfaceIdsForWire(beforeWire);
    const wire = this.scene.applyWireState(wireState.id, wireState);
    if (!wire) return { mutationMs: 0 };
    const mutationMs = this.mutations?.commitRewiredWire(this.scene, wire.id, connectionState) || 0;
    const affectedJumpIds = uniqueItems([
      ...this.scene.jumpIdsForWire(beforeWire),
      ...this.scene.jumpIdsForWire(wire)
    ]);
    const dirtyStats = this.refreshWireVisuals([wire.id], {
      extraLedSurfaceIds: beforeLedSurfaceIds,
      reason: "rewire apply"
    });
    this.refreshJumpNodeVisuals(affectedJumpIds, {
      wireIds: [wire.id],
      reason: "rewire apply jump-side wire"
    });
    this.scene.selectWireOnly(wire.id);
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    return { mutationMs, dirtyStats };
  }

  applyWireRouteState(routeState = {}) {
    const ids = this.applyWireRouteStates([routeState]);
    if (!ids.length) return { mutationMs: 0 };
    const mutationMs = this.commitWireRouteStates([routeState]);
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      wireIds: ids,
      refreshCableHops: false
    });
    this.lastDirtyWireIds = new Set(ids);
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.recordDirtyVisualMetrics(dirtyStats, "wire route action");
    this.scheduleRender();
    return { mutationMs, dirtyStats };
  }

  createWireRoutePoint(sourceWireId, context = {}) {
    const wire = this.resolveWire(sourceWireId, context.engineWireId);
    if (!wire) return false;
    const before = wireRouteState(wire);
    const renderedPoints = this.scene.wireRenderPolyline(wire);
    const nearest = context.nearestPoint || context.point || context.clickedWorld;
    const after = addWireRoutePoint({
      wire,
      from: this.scene.endpointForWire(wire, "from"),
      to: this.scene.endpointForWire(wire, "to"),
      renderedPoints,
      nearestPoint: nearest,
      segmentIndex: context.segmentIndex,
      preserveRoutePoints: this.scene.isOrdinaryOrthogonalWire?.(wire)
    });
    return this.commitWireRouteAction("AddRoutePointCommand", [before], [after], {
      action: "add",
      wire,
      clickedWorld: context.clickedWorld,
      nearestPoint: nearest,
      segmentIndex: context.segmentIndex,
      segmentOrientation: context.segmentOrientation,
      insertedIndex: insertedRoutePointIndex(before, after)
    });
  }

  deleteWireRoutePoint(sourceWireId, pointIndex, context = {}) {
    const wire = this.resolveWire(sourceWireId, context.engineWireId);
    if (!wire) return false;
    const before = wireRouteState(wire);
    const after = removeWireRoutePoint({
      wire,
      from: this.scene.endpointForWire(wire, "from"),
      to: this.scene.endpointForWire(wire, "to"),
      pointIndex,
      preserveRoutePoints: this.scene.isOrdinaryOrthogonalWire?.(wire)
    });
    return this.commitWireRouteAction("RemoveRoutePointCommand", [before], [after], {
      action: "remove",
      wire,
      removedIndex: Number(pointIndex)
    });
  }

  resetWireRoutePoints(sourceWireIds = []) {
    const wires = [...new Set(sourceWireIds.map(String))]
      .map(sourceId => this.resolveWire(sourceId))
      .filter(Boolean)
      .filter(wire => wire.manualRoute || wire.routePoints?.length);
    if (!wires.length) return false;
    const before = wires.map(wireRouteState);
    const after = wires.map(wire => resetWireRoute(wire, {
      from: this.scene.endpointForWire(wire, "from"),
      to: this.scene.endpointForWire(wire, "to"),
      automaticStyle: this.currentWireRouteMode()
    }));
    return this.commitWireRouteAction("ResetWireRouteCommand", before, after, {
      action: "reset",
      wire: wires[0]
    });
  }

  selectWiresBySourceIds(sourceWireIds = []) {
    const wires = sourceWireIds.map(id => this.resolveWire(id)).filter(wire => wire && wire.selectable !== false);
    this.scene.clearSelection();
    wires.forEach(wire => this.scene.selectedWireIds.add(wire.id));
    this.updateSelectionHud();
    this.scheduleRender();
  }

  fitWiresBySourceIds(sourceWireIds = []) {
    if (!this.ready || this.viewportReplayGuard) return false;
    const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    for (const id of sourceWireIds) {
      const wire = this.resolveWire(id);
      if (!wire) continue;
      for (const point of this.scene.wireRenderPolyline(wire)) {
        if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) continue;
        bounds.minX = Math.min(bounds.minX, point.x);
        bounds.minY = Math.min(bounds.minY, point.y);
        bounds.maxX = Math.max(bounds.maxX, point.x);
        bounds.maxY = Math.max(bounds.maxY, point.y);
      }
    }
    if (!Number.isFinite(bounds.minX)) return false;
    const rect = this.canvas.getBoundingClientRect();
    const camera = fitCameraToBounds({ x: bounds.minX, y: bounds.minY,
      width: bounds.maxX - bounds.minX, height: bounds.maxY - bounds.minY },
    rect.width, rect.height, 80, { minZoom: ENGINE_MIN_ZOOM, maxZoom: 2 });
    this.camera.x = camera.x;
    this.camera.y = camera.y;
    this.camera.zoom = camera.zoom;
    this.notifyViewportChange("cable-schedule-fit");
    this.scheduleRender();
    return true;
  }

  resolveWire(sourceWireId, engineWireId = "") {
    const engineId = String(engineWireId || "");
    const sourceId = String(sourceWireId || "");
    return this.scene.getWire(engineId || sourceId)
      || this.scene.wires.find(wire => String(wire.sourceId || wire.id) === sourceId)
      || null;
  }

  commitWireRouteAction(commandType, beforeStates, afterStates, diagnostics = {}) {
    const changed = afterStates.some((state, index) => !wireRouteStatesEqual(beforeStates[index], state));
    if (!changed) return false;
    const ids = afterStates.map(state => state.id);
    this.beginProductionCommit(commandType);
    this.applyWireRouteStates(afterStates);
    const mutationMs = this.commitWireRouteStates(afterStates);
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      wireIds: ids,
      refreshCableHops: false
    });
    this.lastDirtyWireIds = new Set(ids);
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.scene.selectWireOnly(ids[0]);
    this.recordDirtyVisualMetrics(dirtyStats, "wire route action");
    this.markCommitted(commandType, mutationMs);
    this.recordCommand(wireRouteActionCommand(commandType, beforeStates, afterStates));
    this.recordRouteContextDiagnostics(commandType, beforeStates, afterStates, diagnostics);
    this.updateSelectionHud();
    this.updateInteractionHud(`route-${diagnostics.action || "edit"}`);
    this.scheduleRender();
    return true;
  }

  recordRouteContextDiagnostics(commandType, beforeStates, afterStates, diagnostics = {}) {
    const wire = this.scene.getWire(diagnostics.wire?.id || afterStates[0]?.id);
    const from = wire ? this.scene.endpointForWire(wire, "from") : null;
    const to = wire ? this.scene.endpointForWire(wire, "to") : null;
    const validity = wire?.routeStyle === "orthogonal"
      ? orthogonalRouteDiagnostics({ routePoints: wire.routePoints, from, to })
      : null;
    this.hud?.setMetric("context route target", `${wire?.id || "-"} / ${diagnostics.action || "-"}`);
    this.hud?.setMetric("context route click", formatPointForHud(diagnostics.clickedWorld));
    this.hud?.setMetric("context route nearest", formatPointForHud(diagnostics.nearestPoint));
    this.hud?.setMetric("context route segment", `${diagnostics.segmentIndex ?? "-"} ${diagnostics.segmentOrientation || "-"}`);
    this.hud?.setMetric("context route index", `insert ${diagnostics.insertedIndex ?? "-"} / remove ${diagnostics.removedIndex ?? "-"}`);
    this.hud?.setMetric("context route command", commandType);
    this.hud?.setMetric("context route points", `${beforeStates.reduce(pointTotal, 0)} -> ${afterStates.reduce(pointTotal, 0)}`);
    this.hud?.setMetric("context route valid", validity ? (validity.allOrthogonal ? "yes" : `no (${validity.diagonalSegments})`) : "bezier");
    this.hud?.setMetric("context route handles", wire?.routePoints?.length || 0);
  }

  createDeviceFromLibraryDrop(deviceData, options = {}) {
    return this.createDevicesFromLibraryDrop([deviceData], options);
  }

  createDevicesFromLibraryDrop(deviceList = [], options = {}) {
    if (!this.ready) {
      this.hud?.setMetric("blocked command", "create device while loading");
      this.showError("Engine Editor is still loading. Try dropping the device again when it is ready.");
      console.info("[avdesigner-library-drag] create-device command failure", {
        reason: "engine not ready",
        ready: this.ready
      });
      this.emitLibraryDragDiagnostic("create-device command failure", {
        reason: "engine not ready",
        ready: this.ready,
        before: this.sceneCounts()
      });
      return false;
    }
    const commitStart = performance.now();
    const rawDevices = (deviceList || []).map(deepClone).filter(Boolean);
    const ids = rawDevices.map(device => String(device?.instanceId || device?.id || "")).filter(Boolean);
    const placementMode = String(options.placementMode || "library drop");
    console.info("[avdesigner-library-drag] create-device command received", {
      count: rawDevices.length,
      ids,
      placementMode,
      sourceDeviceId: options.sourceDeviceId || "",
      ready: this.ready,
      before: this.sceneCounts()
    });
    this.emitLibraryDragDiagnostic("create-device command received", {
      count: rawDevices.length,
      ids,
      placementMode,
      sourceDeviceId: options.sourceDeviceId || "",
      ready: this.ready,
      before: this.sceneCounts()
    });
    if (!rawDevices.length || ids.length !== rawDevices.length) {
      this.showError("Dropped device data is incomplete.");
      console.info("[avdesigner-library-drag] create-device command failure", {
        reason: "incomplete device data",
        ids
      });
      this.emitLibraryDragDiagnostic("create-device command failure", {
        reason: "incomplete device data",
        ids,
        before: this.sceneCounts()
      });
      return false;
    }
    const duplicateId = ids.find(id => this.scene.getDevice(id) || this.mutations?.deviceById?.has(id));
    if (duplicateId) {
      this.showError(`Device ${duplicateId} already exists.`);
      console.info("[avdesigner-library-drag] create-device command failure", {
        reason: "duplicate id",
        duplicateId
      });
      this.emitLibraryDragDiagnostic("create-device command failure", {
        reason: "duplicate id",
        duplicateId,
        before: this.sceneCounts()
      });
      return false;
    }
    const firstIndex = this.mutations?.root?.devices?.length ?? null;
    const placement = this.resolveLibraryDropPlacement(rawDevices, firstIndex, options);
    this.lastPlacementDiagnostics = placement.diagnostics;
    this.updatePlacementDebugHud(placement.ok ? placementMode : `${placementMode} blocked`);
    if (!placement.ok) {
      this.showError(options.placementMode === "duplicate"
        ? "That duplicate would overlap another device beyond its source."
        : "No clear space for that device here.");
      console.info("[avdesigner-library-drag] create-device command failure", {
        reason: "placement collision",
        ids,
        placementMode,
        diagnostics: placement.diagnostics
      });
      this.emitLibraryDragDiagnostic("create-device command failure", {
        reason: "placement collision",
        ids,
        placementMode,
        diagnostics: placement.diagnostics,
        before: this.sceneCounts()
      });
      return false;
    }
    this.beginProductionCommit(`create ${rawDevices.length} device${rawDevices.length === 1 ? "" : "s"}`, {deviceIds:ids});
    const created = [];
    let mutationMs = 0;
    rawDevices.forEach((rawDevice, offset) => {
      const index = Number.isInteger(firstIndex) ? firstIndex + offset : null;
      const result = this.restoreCreatedDevice(rawDevice, index, { select: false, recordMetric: false });
      if (result.device) created.push(result.device);
      mutationMs += result.mutationMs || 0;
    });
    if (!created.length) {
      this.emitLibraryDragDiagnostic("create-device command failure", {
        reason: "restore produced no devices",
        ids,
        before: this.sceneCounts()
      });
      return false;
    }
    if (created.length === 1) this.scene.selectOnly(created[0].id);
    else this.scene.selectMany(created.map(device => device.id));
    this.recordCommand(createDevicesCommand(rawDevices, firstIndex));
    this.markCommitted(`create ${created.length} device${created.length === 1 ? "" : "s"}`, mutationMs);
    this.updateSelectionHud();
    this.updateInteractionHud("device-created");
    this.hud.setMetric("create device commit", `${(performance.now() - commitStart).toFixed(2)} ms`);
    const validation = validateEngineScene(this.scene, this.api.getProjectData?.());
    this.hud?.setMetric("library validation", validation.ok ? "passed" : "failed");
    console.info("[avdesigner-library-drag] validation result", {
      ok: validation.ok,
      summary: validation.summary,
      counts: validation.counts,
      errors: validation.errors,
      warnings: validation.warnings
    });
    this.emitLibraryDragDiagnostic("validation result", {
      ok: validation.ok,
      summary: validation.summary,
      counts: validation.counts,
      errors: validation.errors,
      warnings: validation.warnings,
      after: this.sceneCounts()
    });
    console.info("[avdesigner-library-drag] selected new device", {
      createdIds: created.map(device => device.id),
      selectedIds: [...this.scene.selectedIds],
      after: this.sceneCounts()
    });
    this.emitLibraryDragDiagnostic("selected new device", {
      createdIds: created.map(device => device.id),
      selectedIds: [...this.scene.selectedIds],
      after: this.sceneCounts()
    });
    this.emitLibraryDragDiagnostic("create-device command success", {
      createdIds: created.map(device => device.id),
      after: this.sceneCounts()
    });
    this.scheduleRender();
    return true;
  }

  createSnapDebugScene() {
    if (!this.debugObjectSnapping || !this.ready) return false;
    const rect = this.canvasClientRect();
    if (!rect) return false;
    const width = 260;
    const height = 170;
    const gap = 320;
    const anchor = this.clientPointToWorld(
      rect.left + rect.width * 0.36,
      rect.top + rect.height * 0.36
    ) || { x: this.camera.x + 180 / Math.max(this.camera.zoom, 0.001), y: this.camera.y + 180 / Math.max(this.camera.zoom, 0.001) };
    const idSuffix = Math.round(performance.now()).toString(36);
    const template = {
      id: `debug-snap-template-${idSuffix}`,
      name: "Snap Test Device",
      model: "SNAP-RECT",
      category: "Matrixes",
      width,
      height,
      connectors: []
    };
    const first = {
      instanceId: `debug-snap-a-${idSuffix}`,
      templateId: template.id,
      templateOverride: deepClone(template),
      name: "Snap A",
      x: Math.round(anchor.x - width / 2),
      y: Math.round(anchor.y - height / 2),
      notes: ""
    };
    const second = {
      instanceId: `debug-snap-b-${idSuffix}`,
      templateId: template.id,
      templateOverride: deepClone(template),
      name: "Snap B",
      x: first.x + gap,
      y: first.y,
      notes: ""
    };
    const created = this.createDevicesFromLibraryDrop([first, second]);
    if (!created) return false;
    this.scene.selectOnly(first.instanceId);
    this.updateSelectionHud();
    this.renderEngineInspector();
    this.scheduleRender();
    const centerWorld = {
      x: first.x + width / 2,
      y: first.y + height / 2
    };
    const centerScreen = worldToScreen(this.camera, centerWorld);
    writeSnapTestSceneDomSnapshot({
      mode: this.debugSnapMode,
      firstId: first.instanceId,
      secondId: second.instanceId,
      firstRect: { x: first.x, y: first.y, width, height },
      secondRect: { x: second.x, y: second.y, width, height },
      firstCenterWorld: centerWorld,
      firstCenterScreen: {
        x: centerScreen.x + rect.left,
        y: centerScreen.y + rect.top
      },
      canvasRect: rect,
      camera: {
        x: this.camera.x,
        y: this.camera.y,
        zoom: this.camera.zoom
      }
    });
    this.hud?.setMetric("snap test scene", `${first.instanceId} / ${second.instanceId}`);
    return true;
  }

  restoreCreatedDevice(deviceData, index = null, { select = true, recordMetric = true } = {}) {
    if (deviceData?.__engineJumpNode) {
      const result = this.restoreCreatedJumpNode(deviceData.data || deviceData.jumpNodeData, index, { select, recordMetric });
      if (deviceData.loomJumpSnapshots?.length) {
        for (const saved of deviceData.loomJumpSnapshots) {
          const loomIndex = this.mutations.root.looms.findIndex(loom => loom.id === saved.id);
          if (loomIndex >= 0) this.mutations.root.looms[loomIndex] = structuredClone(saved);
        }
        this.refreshLoomComposition();
      }
      for (const saved of deviceData.multiCoreJumpSnapshots || []) {
        this.mutations.editMultiCore(saved.id, draft => { draft.trunk.jumpRouting = structuredClone(saved.trunk.jumpRouting); });
      }
      if (deviceData.multiCoreJumpSnapshots?.length) this.refreshMultiCoreJumpProjection();
      return result;
    }
    const objectKind = String(deviceData?.__engineObjectKind || "");
    if (objectKind) {
      return this.restoreCreatedSceneObject(objectKind, deviceData.data || deviceData.objectData, index, { select, recordMetric });
    }
    const id = String(deviceData?.instanceId || deviceData?.id || "");
    if (!id) return { mutationMs: 0, device: null };
    if (this.scene.getDevice(id)) return { mutationMs: 0, device: this.scene.getDevice(id) };
    const projectData = this.api.getProjectData?.() || this.mutations?.project;
    const normalized = normalizeAvDesignerDevice(projectData, deviceData, Number.isInteger(index) ? index : 0);
    const restoredData = normalized.visual.isProjector || Object.hasOwn(deviceData, "selectedProjectorLensId")
      ? { ...deviceData, selectedProjectorLensId: normalized.selectedProjectorLensId } : deviceData;
    const assembly = projectStageboxAssembly(normalized, restoredData, new Set(this.scene.devices.map(d => d.id)),
      this.mutations?.root.wireMode);
    const mutationResult = this.mutations?.restoreDeviceInstance(restoredData, index) || { mutationMs: 0 };
    const device = this.scene.insertDevice(assembly.ends[0]);
    if (!device) return { mutationMs: mutationResult.mutationMs || 0, device: null };
    for (const end of assembly.ends.slice(1)) this.scene.insertDevice(end);
    if (assembly.trunk) {
      this.scene.insertWire(assembly.trunk);
      applyProjectLayers(this.scene, this.mutations.root);
    }
    const dirtyStats = assembly.trunk ? this.renderer.setStaticScene(this.scene) : this.renderer.appendDevice(this.scene, device.id);
    console.info("[avdesigner-library-drag] renderer insert called", {
      deviceId: device.id,
      dirtyStats
    });
    this.emitLibraryDragDiagnostic("renderer insert called", {
      deviceId: device.id,
      dirtyStats,
      after: this.sceneCounts()
    });
    this.lastDirtyDeviceIds = new Set([device.id]);
    this.lastDirtyWireIds = new Set();
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    if (select) this.scene.selectOnly(device.id);
    if (recordMetric) {
      this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
      this.hud.setMetric("gpu update", dirtyStats.appended ? "append device buffer" : "device update");
      this.recordDirtyVisualMetrics(dirtyStats, "restore device");
    }
    return { mutationMs: mutationResult.mutationMs || 0, dirtyStats, device, index: mutationResult.index };
  }

  restoreCreatedJumpNode(jumpNodeData, index = null, { select = true, recordMetric = true } = {}) {
    const id = String(jumpNodeData?.id || "");
    if (!id) return { mutationMs: 0, device: null, index: -1 };
    if (this.scene.getDevice(id)) return { mutationMs: 0, device: this.scene.getDevice(id), index };
    const mutationResult = this.mutations?.insertJumpNode(jumpNodeData, { index, type: "restore jump node" }) || { mutationMs: 0, index };
    const normalized = normalizeEngineJumpNode(jumpNodeData, Number.isInteger(mutationResult.index) ? mutationResult.index : 0);
    const device = this.scene.insertDevice(normalized);
    if (!device) return { mutationMs: mutationResult.mutationMs || 0, device: null, index: mutationResult.index };
    const dirtyStats = this.renderer.appendDevice(this.scene, device.id);
    this.lastDirtyDeviceIds = new Set([device.id]);
    this.lastDirtyWireIds = new Set();
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    if (select) this.scene.selectJumpPairPrimary(device.id);
    if (recordMetric) {
      this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
      this.hud.setMetric("gpu update", "jump node restore");
      this.recordDirtyVisualMetrics(dirtyStats, "restore jump node");
    }
    return { mutationMs: mutationResult.mutationMs || 0, dirtyStats, device, index: mutationResult.index };
  }

  restoreCreatedSceneObject(kind, objectData, index = null, { select = true, recordMetric = true } = {}) {
    const objectKind = canonicalEngineObjectKind(kind);
    const id = String(objectData?.id || "");
    if (!objectKind || !id) return { mutationMs: 0, device: null };
    if (this.scene.getDevice(id)) return { mutationMs: 0, device: this.scene.getDevice(id) };
    const mutationResult = this.mutations?.restoreSceneObject(objectKind, objectData, index) || { mutationMs: 0 };
    const normalized = normalizeEngineCanvasObject(objectKind, objectData, Number.isInteger(mutationResult.index) ? mutationResult.index : (Number.isInteger(index) ? index : 0));
    const device = this.scene.insertDevice(normalized);
    if (!device) return { mutationMs: mutationResult.mutationMs || 0, device: null };
    const dirtyStats = this.renderer.appendDevice(this.scene, device.id);
    this.lastDirtyDeviceIds = new Set([device.id]);
    this.lastDirtyWireIds = new Set();
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    if (select) this.scene.selectOnly(device.id);
    if (recordMetric) {
      this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
      this.hud.setMetric("gpu update", "canvas object restore");
      this.recordDirtyVisualMetrics(dirtyStats, `restore ${objectKind}`);
    }
    return { mutationMs: mutationResult.mutationMs || 0, dirtyStats, device, index: mutationResult.index };
  }

  removeCreatedDevice(deviceId) {
    const id = String(deviceId || "");
    const device = this.scene.getDevice(id);
    if (!device || !isEngineDeletableDevice(device)) {
      this.customDeviceDiagnostic("delete skipped non-instance target", {
        requestedId: id,
        reason: device ? "not placed device" : "missing scene device"
      });
      return { mutationMs: 0, deviceData: null, index: -1 };
    }
    if (isJumpNodeDevice(device)) {
      const sourceId = String(device.sourceId || id);
      const multiCoreJumpSnapshots = (this.mutations.root.multiCores || [])
        .filter(mc => mc?.trunk?.jumpRouting?.entryJumpId === id).map(mc => structuredClone(mc));
      for (const saved of multiCoreJumpSnapshots) this.mutations.editMultiCore(saved.id, draft => { delete draft.trunk.jumpRouting; });
      if (multiCoreJumpSnapshots.length) {
        this.multiCoreRoutePlacement = null;
        this.updateCanvasCursor();
      }
      const loomJumpSnapshots = this.mutations.root.looms.filter(loom => loomForJump(this.scene, id)?.id === loom.id)
        .map(loom => structuredClone(loom));
      for (const saved of loomJumpSnapshots) {
        const loom = this.mutations.root.looms.find(item => item.id === saved.id);
        if (this.loomCreate?.resumeLoomId === loom.id || this.loomCreate?.jumpHover?.jumpId === id) {
          this.deactivateLoomCreation("Jump deleted; Loom finalized", { render: false });
          this.clearHoverState("loom-detached", { render: false });
        }
        if (loom.jumpRouting.entryJumpId === id) {
          const anchor = loom.routePoints.find(point => point.id === loom.jumpRouting.entryAnchorId);
          if (anchor) Object.assign(anchor, jumpNodeCenter(device));
          if (!loom.jumpRouting.continuationComplete) Object.assign(loom.sideB, jumpNodeCenter(device));
          delete loom.jumpRouting;
        } else loom.jumpRouting.exitJumpId = "";
      }
      const undoPayload = data => ({ ...jumpNodeUndoPayload(data), loomJumpSnapshots, multiCoreJumpSnapshots });
      const link = this.scene.jumpLinkForNode(id);
      const removedLink = link ? this.removeJumpLink(link.id) : { mutationMs: 0, linkData: null, index: -1 };
      const mutationResult = this.mutations?.removeJumpNode(sourceId) || { mutationMs: 0, jumpNodeData: null, index: -1 };
      const removed = this.scene.deleteDevice(id);
      if (!removed) {
        return {
          mutationMs: (mutationResult.mutationMs || 0) + (removedLink.mutationMs || 0),
          deviceData: undoPayload(mutationResult.jumpNodeData),
          index: mutationResult.index,
          jumpLinks: removedLink.linkData ? [{ linkData: removedLink.linkData, index: removedLink.index }] : []
        };
      }
      const dirtyStats = this.renderer.removeDevice(this.scene, id);
      if (loomJumpSnapshots.length) this.refreshLoomComposition();
      if (multiCoreJumpSnapshots.length) this.applyMultiCoreFields(multiCoreProjectFields(this.mutations.root));
      else this.refreshMultiCoreJumpProjection();
      this.lastDirtyDeviceIds = new Set([id]);
      this.lastDirtyWireIds = new Set();
      this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
      this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
      this.renderer.setRenderOptions(this.renderOptions);
      this.scene.clearSelection();
      this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
      this.hud.setMetric("gpu update", "jump node remove");
      this.recordDirtyVisualMetrics(dirtyStats, "remove jump node");
      return {
        mutationMs: (mutationResult.mutationMs || 0) + (removedLink.mutationMs || 0),
        dirtyStats,
        deviceData: undoPayload(mutationResult.jumpNodeData),
        index: mutationResult.index,
        jumpLinks: removedLink.linkData ? [{ linkData: removedLink.linkData, index: removedLink.index }] : []
      };
    }
    if (isCanvasObjectKind(device)) {
      const mutationResult = this.mutations?.removeSceneObject(device) || {
        mutationMs: 0,
        objectData: null,
        objectKind: canonicalEngineObjectKind(device),
        index: -1
      };
      const removed = this.scene.deleteDevice(id);
      if (!removed) {
        return {
          mutationMs: mutationResult.mutationMs || 0,
          deviceData: sceneObjectUndoPayload(mutationResult.objectKind, mutationResult.objectData),
          index: mutationResult.index
        };
      }
      const dirtyStats = this.renderer.removeDevice(this.scene, id);
      this.lastDirtyDeviceIds = new Set([id]);
      this.lastDirtyWireIds = new Set();
      this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
      this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
      this.renderer.setRenderOptions(this.renderOptions);
      this.scene.clearSelection();
      this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
      this.hud.setMetric("gpu update", "canvas object remove");
      this.recordDirtyVisualMetrics(dirtyStats, `remove ${mutationResult.objectKind}`);
      return {
        mutationMs: mutationResult.mutationMs || 0,
        dirtyStats,
        deviceData: sceneObjectUndoPayload(mutationResult.objectKind, mutationResult.objectData),
        index: mutationResult.index
      };
    }
    const sourceId = String(device?.sourceId || id);
    if (!sourceId || !this.mutations?.deviceById?.has(sourceId)) {
      this.customDeviceDiagnostic("delete skipped missing production instance", {
        requestedId: id,
        sourceId
      });
      return { mutationMs: 0, deviceData: null, index: -1 };
    }
    const mutationResult = this.mutations?.removeDeviceInstance(sourceId) || { mutationMs: 0, deviceData: null, index: -1 };
    if (device.stageboxIdentity) {
      for (const wire of this.scene.wires.filter(w => w.stageboxAssemblyId === sourceId)) this.scene.deleteWire(wire.id);
      for (const end of this.scene.devices.filter(d => d.stageboxIdentity?.assemblyId === sourceId && d.id !== id)) this.scene.deleteDevice(end.id);
    }
    const removed = this.scene.deleteDevice(id);
    if (!removed) return { mutationMs: mutationResult.mutationMs || 0, deviceData: mutationResult.deviceData, index: mutationResult.index };
    const dirtyStats = device.stageboxIdentity ? this.renderer.setStaticScene(this.scene) : this.renderer.removeDevice(this.scene, id);
    this.lastDirtyDeviceIds = new Set([id]);
    this.lastDirtyWireIds = new Set();
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.scene.clearSelection();
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.hud.setMetric("gpu update", dirtyStats.deviceOnlyRebuild ? "device geometry rebuild" : "device remove");
    this.recordDirtyVisualMetrics(dirtyStats, "remove device");
    return {
      mutationMs: mutationResult.mutationMs || 0,
      dirtyStats,
      deviceData: mutationResult.deviceData,
      index: mutationResult.index
    };
  }

  productionIndexForSceneObject(device) {
    if (!device) return -1;
    if (isCanvasObjectKind(device)) {
      const sourceId = String(device.sourceId || device.id);
      const kind = canonicalEngineObjectKind(device);
      return this.mutations?.sceneObjectMap?.(kind)?.get(sourceId)?.index ?? -1;
    }
    return this.mutations?.deviceById?.get(String(device.sourceId || device.id))?.index ?? -1;
  }

  refreshWireVisuals(wireIds = [], {
    appendWireId = "",
    extraLedSurfaceIds = [],
    reason = "wire update",
    refreshCableHops = true
  } = {}) {
    const requestedWireIds = uniqueItems((wireIds || []).map(id => String(id || "")).filter(Boolean));
    const dirtyWireIds = this.scene.expandLedSurfaceDependentWireIds(requestedWireIds, extraLedSurfaceIds);
    this.scene.refreshWireIndexes(dirtyWireIds);

    let dirtyStats = null;
    if (appendWireId) {
      dirtyStats = this.renderer.appendWire(this.scene, appendWireId);
      const siblingWireIds = dirtyWireIds.filter(id => id !== appendWireId && this.scene.getWire(id));
      if (siblingWireIds.length) {
        dirtyStats = this.renderer.updateDirty(this.scene, {
          wireIds: siblingWireIds,
          refreshCableHops
        });
      }
    } else {
      dirtyStats = this.renderer.updateDirty(this.scene, {
        wireIds: dirtyWireIds,
        refreshCableHops
      });
    }

    this.lastDirtyWireIds = new Set(dirtyWireIds);
    this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    this.renderer.setRenderOptions(this.renderOptions);
    this.recordDirtyVisualMetrics(dirtyStats, reason);
    return dirtyStats;
  }

  refreshJumpNodeVisuals(jumpIds = [], { wireIds = [], reason = "jump node visual" } = {}) {
    const ids = uniqueItems((jumpIds || []).map(id => String(id || "")).filter(id => isJumpNodeDevice(this.scene.getDevice(id))));
    if (!ids.length) return { totalMs: 0, dirtyDevices: 0, dirtyWires: 0 };
    const legs = ids.flatMap(id => [id, this.scene.pairedJumpId(id)]).filter(Boolean);
    wireIds = uniqueItems([...wireIds, ...this.scene.affectedWireIdsForObjects(legs)]);
    this.scene.refreshJumpNodeRoles(ids);
    const dirtyStats = this.renderer.updateDirty(this.scene, {
      deviceIds: ids,
      wireIds,
      refreshCableHops: false
    });
    this.lastDirtyDeviceIds = new Set(ids);
    this.renderOptions.dirtyDeviceIds = this.lastDirtyDeviceIds;
    if (wireIds.length) {
      this.lastDirtyWireIds = new Set(wireIds);
      this.renderOptions.dirtyWireIds = this.lastDirtyWireIds;
    }
    this.renderer.setRenderOptions(this.renderOptions);
    this.recordDirtyVisualMetrics(dirtyStats, reason);
    return dirtyStats;
  }

  restoreWire(wireData, connectionData) {
    const wire = this.scene.insertWire(wireData);
    if (!wire) return { mutationMs: 0 };
    const mutationMs = isEngineInternalRackWire(wireData)
      ? 0
      : this.mutations?.restoreWire(connectionData) || 0;
    this.reconcileJumpAttachments(this.scene.jumpIdsForWire(wire));
    const dirtyStats = wire.loomId
      ? this.refreshLoomComposition()
      : this.refreshWireVisuals([wire.id], { appendWireId: wire.id, reason: "restore wire" });
    if (wire.selectable !== false) this.scene.selectWireOnly(wire.id);
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.refreshJumpNodeVisuals(this.scene.jumpIdsForWire(wire), {
      wireIds: [wire.id],
      reason: "restore jump-side wire"
    });
    return { mutationMs, dirtyStats };
  }

  removeWire(wireId) {
    const wire = this.resolveWire(wireId);
    const wireData = wire ? cloneWire(wire) : null;
    const affectedJumpIds = wireData ? this.scene.jumpIdsForWire(wireData) : [];
    const connectionData = isEngineInternalRackWire(wireData)
      ? internalRackWireConnectionMarker(wireData)
      : this.mutations?.connectionDataForWire(wire?.sourceId || wireId);
    const ledSurfaceIds = this.scene.ledSurfaceIdsForWire(wireData);
    const removed = wire ? this.scene.deleteWire(wire.id) : null;
    if (!removed) return { mutationMs: 0, wireData, connectionData };
    const mutationMs = isEngineInternalRackWire(removed)
      ? 0
      : this.mutations?.deleteWire(removed.sourceId || removed.id) || 0;
    this.reconcileJumpAttachments(affectedJumpIds);
    const dirtyStats = wireData?.loomId
      ? this.refreshLoomComposition()
      : this.refreshWireVisuals([removed.id], { extraLedSurfaceIds: ledSurfaceIds, reason: "remove wire" });
    const removedJumpLinks = this.removeInvalidJumpLinksForJumps(affectedJumpIds);
    this.refreshJumpNodeVisuals(affectedJumpIds, {
      reason: "remove jump-side wire"
    });
    this.hud.setMetric("dirty update", `${dirtyStats.totalMs.toFixed(2)} ms`);
    this.hud.setMetric("gpu update", dirtyStats.fallbackRebuild ? "fallback full rebuild" : "bufferSubData ranges");
    return { mutationMs, dirtyStats, wireData, connectionData, jumpLinks: removedJumpLinks };
  }

  restoreJumpLink(linkData, index = null) {
    const mutationResult = this.mutations?.restoreJumpLink(linkData, index);
    if (!mutationResult?.linkData) return { mutationMs: 0, linkData: null, index: -1 };
    const link = this.scene.insertJumpLink(mutationResult.linkData, index);
    if (!link) {
      this.mutations.removeJumpLink(mutationResult.linkData.id);
      return { mutationMs: 0, linkData: null, index: -1 };
    }
    this.refreshJumpNodeVisuals([link.outputJumpId, link.inputJumpId], { reason: "restore jump link" });
    if (this.scene.looms.some(loom => loom.jumpRouting)) this.refreshLoomComposition();
    if (this.mutations?.root?.multiCores?.length) this.refreshMultiCoreJumpProjection();
    this.lastPortalCommand = { type: "restore jump link", ...link };
    this.updateJumpNodeDebugSnapshot("restore-jump-link");
    this.scheduleRender();
    return { mutationMs: mutationResult.mutationMs || 0, linkData: deepClone(link), index: mutationResult.index ?? index };
  }

  removeJumpLink(linkId) {
    const removed = this.scene.deleteJumpLink(linkId);
    if (!removed?.link) return { mutationMs: 0, linkData: null, index: -1 };
    const mutationResult = this.mutations?.removeJumpLink(removed.link.id) || { mutationMs: 0, index: removed.index, linkData: removed.link };
    this.refreshJumpNodeVisuals([removed.link.outputJumpId, removed.link.inputJumpId], { reason: "remove jump link" });
    if (this.scene.looms.some(loom => loom.jumpRouting)) this.refreshLoomComposition();
    if (this.mutations?.root?.multiCores?.length) this.refreshMultiCoreJumpProjection();
    this.lastPortalCommand = { type: "remove jump link", ...removed.link };
    this.updateJumpNodeDebugSnapshot("remove-jump-link");
    this.scheduleRender();
    return {
      mutationMs: mutationResult.mutationMs || 0,
      linkData: deepClone(removed.link),
      index: removed.index
    };
  }

  removeInvalidJumpLinksForJumps(jumpIds = []) {
    const invalid = invalidJumpLinksForScene(this.scene, { jumpIds });
    return invalid
      .map(link => this.removeJumpLink(link.id))
      .filter(result => result.linkData)
      .map(result => ({ linkData: result.linkData, index: result.index }));
  }

  deleteSelectedJumpLink() {
    const linkId = this.scene.selectedJumpLinkId || "";
    const link = linkId ? this.scene.getJumpLink(linkId) : null;
    if (!link) {
      this.scene.clearSelectedJumpLink?.();
      this.updateSelectionHud();
      this.scheduleRender();
      return false;
    }
    this.beginProductionCommit("delete jump link");
    const result = this.removeJumpLink(link.id);
    if (!result.linkData) return false;
    this.recordCommand(deleteJumpLinkCommand(result.linkData, result.index));
    this.scene.clearSelectedJumpLink?.();
    this.markCommitted("delete jump link", result.mutationMs || 0, {
      jumpLinkDelete: true,
      jumpLinkId: result.linkData.id
    });
    this.updateSelectionHud();
    this.updateInteractionHud("jump-link-delete");
    return true;
  }

  disconnectSelectedJumpNodes() {
    const selectedLink = this.scene.selectedJumpLinkId ? this.scene.getJumpLink(this.scene.selectedJumpLinkId) : null;
    const primaryId = this.scene.primarySelectedJumpId
      || selectedLink?.outputJumpId
      || [...this.scene.selectedIds].find(id => isJumpNodeDevice(this.scene.getDevice(id)))
      || "";
    const link = selectedLink || (primaryId ? this.scene.jumpLinkForNode(primaryId) : null);
    if (!link) return false;
    this.beginProductionCommit("disconnect jump nodes");
    const result = this.removeJumpLink(link.id);
    if (!result.linkData) return false;
    this.recordCommand(deleteJumpLinkCommand(result.linkData, result.index));
    if (selectedLink) this.scene.clearSelection();
    else this.scene.selectJumpPairPrimary(primaryId);
    this.markCommitted("disconnect jump nodes", result.mutationMs || 0, {
      jumpLinkDelete: true,
      jumpLinkId: result.linkData.id
    });
    this.updateSelectionHud();
    this.updateInteractionHud("jump-link-disconnected");
    return true;
  }

  selectedDeletableDeviceIds() {
    return uniqueItems([...this.scene.selectedIds]
      .filter(id => layerEditable(this.scene.getDevice(id)) && isEngineDeletableDevice(this.scene.getDevice(id)))
      .map(id => this.scene.getDevice(id)?.stageboxIdentity?.assemblyId || id));
  }

  includeStageboxEnds(ids) {
    const assemblies = new Set(ids.map(id => this.scene.getDevice(id)?.stageboxIdentity?.assemblyId).filter(Boolean));
    return assemblies.size ? uniqueItems([...ids, ...this.scene.devices.filter(d => assemblies.has(d.stageboxIdentity?.assemblyId)).map(d => d.id)]) : ids;
  }

  selectedRackIds() {
    const ids = new Set([...(this.scene.selectedRackIds || [])]);
    [...this.scene.selectedIds].forEach(deviceId => {
      const rackId = this.scene.deviceRackId(deviceId);
      if (rackId && this.scene.rackSelectionComplete(rackId)) ids.add(rackId);
    });
    return [...ids];
  }

  deleteSelectedDevices(deviceIds = this.selectedDeletableDeviceIds()) {
    deviceIds = uniqueItems(deviceIds.map(id => this.scene.getDevice(id)?.stageboxIdentity?.assemblyId || id));
    if (this.scene.meta.projectLayers?.length && (deviceIds.some(id=>!layerEditable(this.scene.getDevice(id)))
      || [...this.scene.affectedWireIdsForDevices(this.includeStageboxEnds(deviceIds))].some(id=>!layerEditable(this.scene.getWire(id))))) {
      this.showError('Unlock the affected layers before deleting these objects.');return false;
    }
    if (deviceIds.some(id => this.scene.getDevice(id)?.multiCoreIdentity)) {
      this.showError("Multi-Core ends cannot be deleted separately."); return false;
    }
    if (!this.ready) {
      this.hud?.setMetric("blocked command", "delete devices while loading");
      return;
    }
    const requestedIds = uniqueItems((deviceIds || []).map(id => String(id || "")).filter(Boolean));
    const explicitRackIds = [...(this.scene.selectedRackIds || [])]
      .filter(rackId => this.scene.getRack(rackId));
    if (explicitRackIds.length) {
      this.deleteSelectedRackInstances(explicitRackIds);
      return;
    }
    const requestedSet = new Set(requestedIds);
    const completeRackIds = this.selectedRackIds()
      .filter(rackId => this.scene.rackChildIds(rackId).every(id => requestedSet.has(id)));
    if (completeRackIds.length && requestedIds.length === uniqueItems(completeRackIds.flatMap(rackId => this.scene.rackChildIds(rackId))).length) {
      this.deleteSelectedRackInstances(completeRackIds);
      return;
    }
    const rackChildIds = new Set(completeRackIds.flatMap(rackId => this.scene.rackChildIds(rackId)));
    const ids = requestedIds
      .filter(id => !rackChildIds.has(id))
      .filter(id => isEngineDeletableDevice(this.scene.getDevice(id)));
    if (!ids.length) return;
    const breakoutDeletion = this.prepareQsfpBreakoutDeviceDeletion(ids);
    if (breakoutDeletion.error) { this.showError(breakoutDeletion.error); return false; }
    const commitStart = performance.now();
    const beforeAttachments = this.jumpAttachmentSnapshot();
    const selectionBefore = captureEngineSelection(this.scene);
    const connectedWireIds = uniqueItems([...this.scene.affectedWireIdsForObjects(this.includeStageboxEnds(ids))])
      .filter(id => !this.scene.getWire(id)?.stageboxAssemblyId);
    this.customDeviceDiagnostic("delete selected devices start", {
      deviceIds: ids,
      connectedWireIds
    });
    this.beginProductionCommit(`delete ${ids.length} device${ids.length === 1 ? "" : "s"}`, {deviceIds:ids});
    const deletedWires = [];
    const deletedDevices = [];
    let mutationMs = 0;
    connectedWireIds.forEach(wireId => {
      const result = this.removeWire(wireId);
      mutationMs += result.mutationMs || 0;
      if (result.wireData && result.connectionData && !result.connectionData.__engineInternalRackWire) deletedWires.push({
        wireData: result.wireData,
        connectionData: result.connectionData,
        jumpLinks: result.jumpLinks || []
      });
    });
    // Remove later-indexed project devices first so captured indexes can be
    // restored exactly during undo without shifting lower entries.
    const deleteOrder = ids
      .map(id => ({ id, index: this.productionIndexForSceneObject(this.scene.getDevice(id)) }))
      .sort((a, b) => b.index - a.index)
      .map(item => item.id);
    deleteOrder.forEach(deviceId => {
      const result = this.removeCreatedDevice(deviceId);
      mutationMs += result.mutationMs || 0;
      if (result.deviceData) deletedDevices.push({
        engineId: deviceId,
        deviceData: result.deviceData,
        index: result.index,
        jumpLinks: result.jumpLinks || []
      });
    });
    if (!deletedDevices.length && !deletedWires.length) return;
    this.reconcileJumpAttachments(beforeAttachments.map(item => item.id));
    const afterAttachments = this.jumpAttachmentSnapshot();
    this.scene.clearSelection();
    this.recordCommand(this.withQsfpBreakoutDeletion(withJumpAttachments(deleteDevicesCommand(deletedDevices, deletedWires, selectionBefore),
      beforeAttachments, afterAttachments), breakoutDeletion));
    this.markCommitted(`delete ${deletedDevices.length} device${deletedDevices.length === 1 ? "" : "s"}`, mutationMs, {
      deletedDeviceCount: deletedDevices.length,
      deletedWireCount: deletedWires.length
    });
    this.updateSelectionHud();
    this.updateInteractionHud("device-delete");
    this.hud.setMetric("delete device commit", `${(performance.now() - commitStart).toFixed(2)} ms`);
    this.customDeviceDiagnostic("delete selected devices complete", {
      deletedDeviceIds: deletedDevices.map(item => item.engineId),
      deletedWireIds: deletedWires.map(item => item.wireData?.id).filter(Boolean)
    });
    this.scheduleRender();
  }

  deleteSelectedRackInstances(rackIds = []) {
    const ids = uniqueItems((rackIds || []).map(id => String(id || "")).filter(Boolean));
    if (!ids.length) return;
    const commitStart = performance.now();
    const beforeAttachments = this.jumpAttachmentSnapshot();
    const selectionBefore = captureEngineSelection(this.scene);
    const childIds = uniqueItems(ids.flatMap(rackId => this.scene.rackChildIds(rackId)));
    if (!childIds.length) return;
    const breakoutDeletion = this.prepareQsfpBreakoutDeviceDeletion(childIds);
    if (breakoutDeletion.error) { this.showError(breakoutDeletion.error); return false; }
    const connectedWireIds = uniqueItems([...this.scene.affectedWireIdsForObjects(childIds)]);
    this.beginProductionCommit(`delete ${ids.length} rack${ids.length === 1 ? "" : "s"}`);
    const deletedWires = [];
    const deletedDevices = [];
    const deletedRacks = [];
    let mutationMs = 0;
    connectedWireIds.forEach(wireId => {
      const result = this.removeWire(wireId);
      mutationMs += result.mutationMs || 0;
      if (result.wireData && result.connectionData && !result.connectionData.__engineInternalRackWire) deletedWires.push({
        wireData: result.wireData,
        connectionData: result.connectionData,
        jumpLinks: result.jumpLinks || []
      });
    });
    const deleteOrder = childIds
      .map(id => ({ id, index: this.productionIndexForSceneObject(this.scene.getDevice(id)) }))
      .sort((a, b) => b.index - a.index)
      .map(item => item.id);
    deleteOrder.forEach(deviceId => {
      const result = this.removeCreatedDevice(deviceId);
      mutationMs += result.mutationMs || 0;
      if (result.deviceData) deletedDevices.push({
        engineId: deviceId,
        deviceData: result.deviceData,
        index: result.index,
        jumpLinks: result.jumpLinks || []
      });
    });
    ids.forEach(rackId => {
      const result = this.mutations?.removeRackRecord(rackId) || { mutationMs: 0 };
      mutationMs += result.mutationMs || 0;
      if (result.rackData) deletedRacks.push({
        rackData: result.rackData,
        index: result.index
      });
    });
    this.reconcileJumpAttachments(beforeAttachments.map(item => item.id));
    this.scene.clearSelection();
    this.recordCommand(this.withQsfpBreakoutDeletion(withJumpAttachments(deleteRackInstancesCommand(deletedRacks, deletedDevices,
      deletedWires, selectionBefore), beforeAttachments, this.jumpAttachmentSnapshot()), breakoutDeletion));
    this.markCommitted(`delete ${deletedRacks.length} rack${deletedRacks.length === 1 ? "" : "s"}`, mutationMs, {
      deletedRackCount: deletedRacks.length,
      deletedDeviceCount: deletedDevices.length,
      deletedWireCount: deletedWires.length
    });
    this.updateSelectionHud();
    this.updateInteractionHud("rack-delete");
    this.updateRackBuilderDebugHud("rack delete");
    this.hud.setMetric("delete rack commit", `${(performance.now() - commitStart).toFixed(2)} ms`);
    this.scheduleRender();
  }

  deleteSelectedWires() {
    if ([...this.scene.selectedWireIds].some(id => this.scene.getWire(id)?.multiCoreIdentity)) {
      const selected = this.selectedMultiCoreProjection();
      return selected ? this.deleteMultiCore(selected.multiCoreIdentity.multiCoreId) : false;
    }
    if (!this.ready) {
      this.hud?.setMetric("blocked command", "delete while loading");
      return;
    }
    const commitStart = performance.now();
    const beforeAttachments = this.jumpAttachmentSnapshot();
    const wireIds = [...this.scene.selectedWireIds];
    if (!wireIds.length) return;
    this.beginProductionCommit(`delete ${wireIds.length} wire${wireIds.length === 1 ? "" : "s"}`);
    const deleted = [];
    let mutationMs = 0;
    wireIds.forEach(wireId => {
      const result = this.removeWire(wireId);
      mutationMs += result.mutationMs || 0;
      if (result.wireData && result.connectionData) deleted.push({
        wireData: result.wireData,
        connectionData: result.connectionData,
        jumpLinks: result.jumpLinks || []
      });
    });
    this.scene.selectedWireIds.clear();
    this.recordCommand(withJumpAttachments(deleteWiresCommand(deleted), beforeAttachments, this.jumpAttachmentSnapshot()));
    this.markCommitted(`delete ${wireIds.length} wire${wireIds.length === 1 ? "" : "s"}`, mutationMs);
    this.updateSelectionHud();
    this.updateInteractionHud("wire-delete");
    this.hud.setMetric("delete wire commit", `${(performance.now() - commitStart).toFixed(2)} ms`);
    this.scheduleRender();
  }

  showError(message) {
    if (!this.errorPanel) return;
    if (!message) {
      this.errorPanel.classList.add("hidden");
      this.errorPanel.textContent = "";
      return;
    }
    this.errorPanel.classList.remove("hidden");
    this.errorPanel.textContent = message;
  }

  setLoading(active, message = "") {
    this.ready = !active;
    this.hud?.setMetric("loading", active ? (message || "loading") : "ready");
    this.engineRoot?.classList.toggle("engine-bridge-loading-active", active);
    if (active) this.engineRoot?.classList.remove("engine-bridge-loading-failed");
    this.updateCommandButtons();
    if (!this.loadingPanel) return;
    this.loadingPanel.classList.toggle("hidden", !active);
    const text = this.loadingPanel.querySelector(".engine-bridge-loading-status");
    if (text && active) text.textContent = message || "Preparing project data...";
    const title = this.loadingPanel.querySelector(".engine-bridge-loading-title");
    if (title && active) title.textContent = "Loading Engine Editor...";
    const fallback = this.loadingPanel.querySelector("[data-engine-action='loading-retry']");
    fallback?.classList.add("hidden");
    const error = this.loadingPanel.querySelector(".engine-bridge-loading-error");
    error?.classList.add("hidden");
  }

  finishLoadingAfterOptionalDelay(loadStart) {
    const delayMs = engineDebugLoadDelayMs();
    // Readiness is released from the render loop, not from the synchronous
    // project adapter path. This keeps the canvas locked until WebGL buffers,
    // labels, overlays, and hit-test data have produced their first frame.
    this.pendingReadyAfterRender = { loadStart, delayMs };
    this.scheduleRender();
  }

  resolvePendingReadyAfterRender() {
    if (!this.pendingReadyAfterRender) return;
    const pending = this.pendingReadyAfterRender;
    this.pendingReadyAfterRender = null;
    const release = () => {
      this.loadingReadyTimer = null;
      this.hud.setMetric("load ready", `${(performance.now() - pending.loadStart).toFixed(1)} ms`);
      this.setLoadingPhase("Ready.");
      this.setLoading(false);
      if (this.lastProjectLoadMetrics) this.lastProjectLoadMetrics.firstFrameMs = performance.now() - pending.loadStart;
      this.scheduleRender();
    };
    if (!pending.delayMs) {
      release();
      return;
    }
    this.hud.setMetric("loading", `debug hold ${pending.delayMs} ms`);
    this.setLoadingPhase(`Debug loading hold: ${pending.delayMs} ms`);
    this.loadingReadyTimer = window.setTimeout(release, pending.delayMs);
  }

  clearLoadingReadyTimer() {
    if (this.loadingReadyTimer) {
      window.clearTimeout(this.loadingReadyTimer);
      this.loadingReadyTimer = null;
    }
    this.pendingReadyAfterRender = null;
  }

  setLoadingPhase(message = "") {
    if (!message) return;
    this.hud?.setMetric("load phase", message);
    const text = this.loadingPanel?.querySelector(".engine-bridge-loading-status");
    if (text) text.textContent = message;
  }

  showLoadingFailure(error) {
    this.clearLoadingReadyTimer();
    this.ready = false;
    this.engineRoot?.classList.add("engine-bridge-loading-active", "engine-bridge-loading-failed");
    if (!this.loadingPanel) return;
    this.loadingPanel.classList.remove("hidden");
    const title = this.loadingPanel.querySelector(".engine-bridge-loading-title");
    if (title) title.textContent = "Engine Editor failed to load";
    this.setLoadingPhase("Project retained. Retry Engine or check the console for details.");
    const errorText = error?.message || error?.stack || String(error || "Unknown engine loading error.");
    const errorPanel = this.loadingPanel.querySelector(".engine-bridge-loading-error");
    if (errorPanel) {
      errorPanel.textContent = errorText;
      errorPanel.classList.remove("hidden");
    }
    this.loadingPanel.querySelector("[data-engine-action='loading-retry']")?.classList.remove("hidden");
    this.updateCommandButtons();
  }

  runSceneValidation() {
    if (!this.ready) {
      this.setEngineWarning("validation", "Validation skipped while the engine is loading.");
      return;
    }
    if (this.dragSession || this.pendingDrag || this.pendingJumpPress || this.jumpLinkCreate || this.routePointDrag || this.wireSegmentDrag || this.wireCreate || this.marqueeState) {
      this.setEngineWarning("validation", "Validation skipped during active interaction.");
      return;
    }
    const result = validateEngineScene(this.scene, this.mutations?.project || null);
    this.hud.setMetric("validation", `${result.ok ? "passed" : "failed"} ${result.durationMs.toFixed(1)} ms`);
    this.setEngineWarning("validation", result.errors.length ? `${result.errors.length} validation error(s)` : "");
    this.renderValidationPanel(result);
    console.info("[engine-bridge] scene validation", result);
  }

  renderValidationPanel(result) {
    if (!this.validationPanel) return;
    const problems = [
      ...result.errors.map(message => ({ kind: "error", message })),
      ...result.warnings.map(message => ({ kind: "warning", message }))
    ].slice(0, 12);
    this.validationPanel.classList.remove("hidden");
    this.validationPanel.innerHTML = `
      <h3>Engine Scene Validation</h3>
      ${detailsMarkup([
        ["Result", result.ok ? "Passed" : "Failed"],
        ["Duration", `${result.durationMs.toFixed(1)} ms`],
        ["Objects", `${result.counts.objects} scene / ${result.counts.productionObjects} production`],
        ["Wires", `${result.counts.wires} scene / ${result.counts.productionConnections} production`],
        ["Custom-routed Wires", result.counts.routedWires],
        ["Route Points", result.counts.routePoints],
        ["Orphan Wires", result.counts.orphanWires],
        ["Duplicate IDs", `${result.counts.duplicateObjectIds} objects / ${result.counts.duplicateWireIds} wires`],
        ["Invalid Connector Refs", result.counts.invalidConnectorReferences],
        ["Route Point Mismatches", result.counts.routePointMismatches],
        ["Selected", `${result.counts.selectedObjects} objects / ${result.counts.selectedWires} wires`],
        ["Errors", result.errors.length],
        ["Warnings", result.warnings.length]
      ])}
      ${problems.length ? `<ul>${problems.map(item => `<li class="${item.kind}">${escapeHtml(item.message)}</li>`).join("")}</ul>` : "<div class=\"engine-bridge-muted\">No validation problems found.</div>"}
    `;
  }

  setEngineWarning(key, message = "") {
    if (message) this.engineWarnings.set(key, message);
    else this.engineWarnings.delete(key);
    const text = [...this.engineWarnings.values()].join(" | ") || "-";
    this.hud?.setMetric("warnings", text);
  }

  recordBlockedViewportMutation(source, details = {}) {
    const guard = this.viewportReplayGuard;
    const label = guard?.label || "command replay";
    guard?.blocked.push({ source, details });
    this.hud?.setMetric("blocked viewport", `${source} during ${label}`);
    this.setEngineWarning("undo-camera", `${label} blocked ${source}; viewport preserved.`);
    console.warn("[engine-bridge] blocked viewport mutation during command replay", {
      source,
      label,
      details,
      camera: cloneCamera(this.camera)
    });
  }

  restoreReplayViewport(stage) {
    const guard = this.viewportReplayGuard;
    if (!guard) return;
    const before = guard.camera;
    if (!sameCamera(before, this.camera)) {
      const attempted = cloneCamera(this.camera);
      this.camera = cloneCamera(before);
      this.hud?.setMetric("viewport guard", `${stage}: restored`);
      this.setEngineWarning("undo-camera", `${guard.label} tried to change viewport; restored camera.`);
      console.warn("[engine-bridge] restored viewport after command replay", {
        label: guard.label,
        stage,
        before,
        attempted,
        blocked: guard.blocked
      });
      return;
    }
    this.hud?.setMetric("viewport guard", `${stage}: stable`);
    if (!guard.blocked.length) this.setEngineWarning("undo-camera", "");
  }

  releasePointerCapture(pointerId) {
    try {
      if (pointerId != null && this.canvas?.hasPointerCapture?.(pointerId)) {
        this.canvas.releasePointerCapture(pointerId);
      }
    } catch (error) {
      // Browser may already have released the pointer capture.
    }
  }

  fitView() {
    if (this.viewportReplayGuard) {
      this.recordBlockedViewportMutation("fitView");
      return;
    }
    const bounds = this.scene.bounds();
    const breakoutPlans = this.qsfpBreakoutPlans?.() || [];
    let left = bounds.x, top = bounds.y, right = left + bounds.width, bottom = top + bounds.height;
    for (const plan of breakoutPlans) for (const point of [...plan.trunk, ...plan.branches.flatMap(branch => branch.points)]) {
      left = Math.min(left, point.x); top = Math.min(top, point.y);
      right = Math.max(right, point.x); bottom = Math.max(bottom, point.y);
    }
    const rect = this.canvas.getBoundingClientRect();
    const padding = 120;
    const zoomX = rect.width / Math.max(1, right - left + padding * 2);
    const zoomY = rect.height / Math.max(1, bottom - top + padding * 2);
    this.camera.zoom = clamp(Math.min(zoomX, zoomY), ENGINE_MIN_ZOOM, ENGINE_MAX_ZOOM);
    this.camera.x = (left + right) / 2 - rect.width / this.camera.zoom / 2;
    this.camera.y = (top + bottom) / 2 - rect.height / this.camera.zoom / 2;
  }

  fitToView() {
    if (!this.ready) return false;
    this.cancelMarquee("toolbar fit", { updateCursor: false, render: false });
    this.fitView();
    this.clearHoverState("toolbar-fit", { render: false });
    this.notifyViewportChange("toolbar-fit");
    this.scheduleRender();
    return true;
  }

  centerDeviceInView(sourceDeviceId, options = {}) {
    if (!this.ready) return false;
    const sourceId = String(sourceDeviceId || "");
    const device = this.scene.getDevice(sourceId)
      || this.scene.devices.find(item => String(item.sourceId || item.id) === sourceId);
    if (!device) return false;
    const rect = this.canvas.getBoundingClientRect();
    const zoom = Math.max(Number(this.camera.zoom) || 1, 0.001);
    const width = Number(device.width) || 1;
    const height = Number(device.height) || 1;
    this.cancelMarquee("center device", { updateCursor: false, render: false });
    this.clearHoverState("center-device", { render: false });
    if (options.select !== false) {
      if (device.rackId) this.scene.selectRackOnly(device.rackId);
      else this.scene.selectOnly(device.id);
      this.updateSelectionHud();
    }
    this.camera.x = (Number(device.x) || 0) + width / 2 - rect.width / zoom / 2;
    this.camera.y = (Number(device.y) || 0) + height / 2 - rect.height / zoom / 2;
    this.hud?.setMetric("center device", device.name || device.sourceId || device.id);
    this.notifyViewportChange("center-device");
    this.scheduleRender();
    return true;
  }

  getZoom() {
    return this.camera.zoom;
  }

  notifyViewportChange(reason = "viewport") {
    this.hud?.setMetric("camera zoom", `${Math.round(this.camera.zoom * 100)}%`);
    if (typeof this.api.onEngineViewportChange !== "function") return;
    try {
      this.api.onEngineViewportChange({
        x: this.camera.x,
        y: this.camera.y,
        zoom: this.camera.zoom,
        reason
      });
    } catch (error) {
      console.warn("[engine-bridge] viewport callback failed", error);
    }
  }

  eventPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  canvasClientRect() {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    return {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height
    };
  }

  clientPointInsideCanvas(clientX, clientY) {
    const rect = this.canvasClientRect();
    return Boolean(rect)
      && clientX >= rect.left
      && clientX <= rect.right
      && clientY >= rect.top
      && clientY <= rect.bottom;
  }

  clientPointToWorld(clientX, clientY) {
    const rect = this.canvasClientRect();
    if (!rect) return null;
    return screenToWorld(this.camera, {
      x: clientX - rect.left,
      y: clientY - rect.top
    });
  }

  screenToWorldPoint(point) {
    return screenToWorld(this.camera, point || { x: 0, y: 0 });
  }

  worldToScreenPoint(point) {
    return worldToScreen(this.camera, point || { x: 0, y: 0 });
  }

  currentCamera() {
    return cloneCamera(this.camera);
  }

  hitToleranceWorld(screenPixels = 10) {
    return screenPixels / Math.max(this.camera.zoom, 0.001);
  }

  connectorHitToleranceWorld() {
    return legacyConnectorHitRadius(this.camera.zoom);
  }

  shouldHitTestRoutePoints() {
    // Selected cable handles stay editable at every zoom with a screen-sized
    // hit area. Hidden handles on other cables must not steal canvas gestures.
    return this.renderOptions.routePoints && Boolean(
      this.scene.selectedWireIds.size || this.scene.selectedRoutePointKeys.size
      || this.routePointDrag || this.wireSegmentDrag
    );
  }

  noteCtrlLeftClickForContextMenu(event, point = this.eventPoint(event)) {
    this.ctrlLeftClickContextMenuSuppression = {
      time: performance.now(),
      x: event.clientX,
      y: event.clientY,
      canvasX: point.x,
      canvasY: point.y
    };
  }

  shouldSuppressCtrlLeftClickContextMenu(event) {
    const suppression = this.ctrlLeftClickContextMenuSuppression;
    if (!suppression) return false;
    const ageMs = performance.now() - suppression.time;
    const dx = event.clientX - suppression.x;
    const dy = event.clientY - suppression.y;
    const shouldSuppress = ageMs < 700 && dx * dx + dy * dy < 100;
    if (!shouldSuppress || ageMs >= 700) this.ctrlLeftClickContextMenuSuppression = null;
    return shouldSuppress;
  }

  updateCanvasCursor() {
    if (!this.canvas) return;
    let cursor = "";
    let cursorState = "default";
    if (!this.ready) {
      cursor = "wait";
      cursorState = "loading";
    } else if (this.qsfpBreakoutGesture) {
      cursor = "crosshair";
      cursorState = "qsfp-breakout";
    } else if (this.multiCorePlacement || this.multiCoreRoutePlacement) {
      cursor = "crosshair";
      cursorState = "multi-core-placement";
    } else if (this.resizeSession) {
      cursor = resizeCursorForHandle(this.resizeSession.handle);
      cursorState = "resizing";
    } else if (this.wireCreate?.rewire?.pointerId != null) {
      cursor = "grabbing";
      cursorState = "wire-rewire";
    } else if (this.panState || this.dragSession || this.loomHeadDrag || this.commentBoxDrag || this.routePointDrag || this.wireSegmentDrag) {
      cursor = "grabbing";
      cursorState = this.panState ? "panning" : "dragging";
    } else if (this.loomPortalPlacement || this.loomCreationActive || this.jumpPlacement || this.jumpLinkCreate || this.wireCreate || this.hoverState.connector || this.marqueeState) {
      cursor = "crosshair";
      cursorState = this.loomPortalPlacement ? "loom-portal-place" : this.loomCreationActive ? "loom-create" : this.jumpPlacement ? "jump-placement" : this.jumpLinkCreate ? "jump-link-create" : this.wireCreate ? "wire-create" : this.marqueeState ? "marquee" : "connector";
    } else if (this.hoverState.infoBox) {
      cursor = "";
      cursorState = "connector-info";
    } else if (this.hoverState.loom) {
      cursor = "grab";
      cursorState = "loom";
    } else if (this.hoverState.loomPortal) {
      cursor = "grab";
      cursorState = "loom-portal";
    } else if (this.pendingDrag || this.pendingJumpPress || this.hoverState.routePoint || this.hoverState.device) {
      cursor = "grab";
      cursorState = this.pendingJumpPress ? "pending-jump-press" : this.pendingDrag ? "pending-drag" : this.hoverState.routePoint ? "route-point" : "object";
    } else if (this.hoverState.wire) {
      cursor = "pointer";
      cursorState = "wire";
    }
    this.canvas.style.cursor = cursor;
    if (cursorState !== this.lastCursorState) {
      this.lastCursorState = cursorState;
      this.hud?.setMetric("cursor", cursorState);
    }
    return;
  }

  blockInteraction(event, reason = "loading") {
    event?.preventDefault?.();
    event?.stopPropagation?.();
    event?.stopImmediatePropagation?.();
    this.hud?.setMetric("blocked interaction", reason);
  }

  scheduleRender() {
    if (this.renderFrame) return;
    this.renderFrame = requestAnimationFrame(() => {
      const rafStart = performance.now();
      this.renderFrame = null;
      const interactionState = this.interactionRenderState();
      if (this.routeStatus && this.routeStatus.textContent !== interactionState.wireCreationNotice) {
        this.routeStatus.textContent = interactionState.wireCreationNotice;
        this.routeStatus.classList.toggle("hidden", !interactionState.wireCreationNotice);
      }
      const renderMs = this.renderer.draw(this.scene, this.camera, {
        selectedIds: new Set(this.includeStageboxEnds([...this.scene.selectedIds])),
        selectedRackIds: this.scene.selectedRackIds,
        selectedWireIds: this.scene.selectedWireIds,
        dragSession: this.dragSession,
        interactionState,
        renderOptions: this.renderOptions
      });
      this.hud.recordFrame(renderMs);
      const frameStats = this.renderer.frameStats();
      this.hud.setMetric("WebGL frame", `${renderMs.toFixed(2)} ms`);
      this.hud.setMetric("rAF visual", `${(performance.now() - rafStart).toFixed(2)} ms`);
      this.hud.setMetric("selected transform", `${(frameStats.selectedObjectOverlayMs || 0).toFixed(2)} ms / ${frameStats.selectedObjects || 0}`);
      this.hud.setMetric("affected wire overlay", `${(frameStats.affectedWireOverlayMs || 0).toFixed(2)} ms / ${frameStats.affectedWires || 0}`);
      const wirePathStats = this.renderer.wirePathStats();
      this.hud.setMetric("wire paths", `${wirePathStats.bezier || 0} bezier / ${wirePathStats.custom || 0} custom / ${wirePathStats.orthogonal || 0} orthogonal`);
      this.updateCableHopHud();
      this.hud.setMetric("rack frames", `${frameStats.rackFrames || 0} / ${(frameStats.rackFrameMs || 0).toFixed(2)} ms`);
      this.hud.setMetric("selection overlay", `${(frameStats.selectionOverlayMs || 0).toFixed(2)} ms`);
      this.hud.setMetric("object glow", `${(frameStats.objectGlowMs || 0).toFixed(2)} ms`);
      this.hud.setMetric("interaction overlay", `${(frameStats.interactionOverlayMs || 0).toFixed(2)} ms`);
      this.hud.setMetric("connector overlay", `${frameStats.connectorOverlayCount || 0} nodes / ${(frameStats.connectorNodeMs || 0).toFixed(2)} ms / ${frameStats.wirePreviewDrawn ? "preview" : "idle"}`);
      this.hud.setMetric("snap overlay", `${frameStats.snapGuides || 0} guides / ${frameStats.snapMeasureLabels || 0} labels`);
      this.hud.setMetric("affected wire overlay suppress", `${frameStats.suppressedAffectedWireOverlays || 0}`);
      this.hud.setMetric("label draw", `${(frameStats.labelMs || 0).toFixed(2)} ms`);
      const labelStats = this.renderer.labelStats();
      this.hud.setMetric("wire labels", `${labelStats.wires || 0}`);
      this.hud.setMetric("rack labels", `${labelStats.racks || 0}`);
      this.hud.setMetric("device labels", `${labelStats.devices || 0}`);
      this.hud.setMetric("connector labels", `${labelStats.connectorLabels || 0}`);
      this.hud.setMetric("device labels hidden", `${labelStats.deviceLabelsHidden || 0}`);
      this.hud.setMetric("device labels truncated", `${labelStats.deviceLabelsTruncated || 0}`);
      this.hud.setMetric("connector info boxes", `${labelStats.connectorInfoBoxes || 0}`);
      this.hud.setMetric("compact info boxes", `${labelStats.compactConnectorInfoBoxes || 0}`);
      this.hud.setMetric("magnified info boxes", `${labelStats.magnifiedConnectorInfoBoxes || 0}`);
      this.hud.setMetric("object hover overlay", `${(frameStats.objectHoverOverlayMs || 0).toFixed(2)} ms / ${frameStats.objectHoverOverlays || 0}`);
      this.hud.setMetric("object hover tooltip", `${labelStats.objectHoverTooltips || 0}`);
      this.hud.setMetric("connector tooltips", `${labelStats.connectorTooltips || 0}`);
      this.hud.setMetric("route handles", `${labelStats.routePointHandles || 0}`);
      this.hud.setMetric("texture rebuild/frame", `${frameStats.textureBuilds || 0} build / ${frameStats.textureRebuilds || 0} rebuild`);
      this.hud.setMetric("texture rebuild time/frame", `${(frameStats.textureRebuildMs || 0).toFixed(2)} ms`);
      const textureChanges = (frameStats.textureBuilds || 0) + (frameStats.textureRebuilds || 0);
      this.setEngineWarning(
        "drag-frame",
        this.dragSession && renderMs > 16.7
          ? `Drag frame ${renderMs.toFixed(1)} ms exceeded 16.7 ms target.`
          : ""
      );
      this.setEngineWarning(
        "frame",
        renderMs > 33 ? `Frame ${renderMs.toFixed(1)} ms exceeded 33 ms target.` : ""
      );
      this.setEngineWarning(
        "texture-drag",
        this.dragSession && textureChanges > 0
          ? `${textureChanges} texture rebuild(s) during drag.`
          : ""
      );
      const textures = this.renderer.textureStats();
      this.hud.setMetric("texture draw", `${textures.drawMs.toFixed(2)} ms / ${textures.quads} quads`);
      this.updateZoomDetailDebugHud();
      this.updateJumpNodeDebugSnapshot("render");
      this.updateLayerDebugPanel();
      this.resolvePendingReadyAfterRender();
    });
  }

  updateZoomDetailDebugHud() {
    if (!this.debugZoomDetail) return;
    const stats = this.renderer.zoomDetailStats?.() || {};
    this.hud.setMetric("zoom detail zoom", Number(stats.zoom || this.camera.zoom).toFixed(3));
    this.hud.setMetric("zoom detail scale", Number(stats.detailScale || 1).toFixed(3));
    this.hud.setMetric("connector radius", `${Number(stats.connectorRadiusWorld || 0).toFixed(2)} world / ${Number(stats.connectorRadiusScreen || 0).toFixed(2)} px`);
    this.hud.setMetric("connector hit radius", `${Number(stats.connectorHitRadiusWorld || this.connectorHitToleranceWorld()).toFixed(2)} world / ${Number(stats.connectorHitRadiusScreen || 0).toFixed(2)} px`);
    this.hud.setMetric("connector label font", `${Number(stats.connectorLabelFontWorld || 0).toFixed(2)} world / ${Number(stats.connectorLabelFontScreen || 0).toFixed(2)} px`);
    this.hud.setMetric("info box mode", stats.infoBoxMode || "-");
    this.hud.setMetric("info box counts", `${stats.visibleInfoBoxes || 0} visible / ${stats.compactInfoBoxes || 0} compact`);
    this.hud.setMetric("magnified field", stats.magnifiedField || "-");
    this.hud.setMetric("field mode", [stats.hoveredFieldMode, stats.hoveredFieldHitRegion].filter(Boolean).join(" / ") || "-");
    this.hud.setMetric("field source rect", formatDebugScreenRect(stats.hoveredFieldSourceRect));
    this.hud.setMetric("field preview rect", formatDebugScreenRect(stats.hoveredFieldPreviewRect));
    this.hud.setMetric("field preview unclamped", formatDebugScreenRect(stats.hoveredFieldUnclampedPreviewRect));
    this.hud.setMetric("field preview clamped", stats.hoveredFieldPreviewClamped ? "yes" : "no");
    this.hud.setMetric("field pointer", formatDebugScreenPoint(stats.hoveredFieldPointer));
    this.hud.setMetric("field inside source", stats.hoveredFieldPointerInsideSource ? "yes" : "no");
    this.hud.setMetric("field inside preview", stats.hoveredFieldPointerInsidePreview ? "yes" : "no");
    this.hud.setMetric("hover owner", this.hoverOwnerKey());
    this.hud.setMetric("hover device id", this.hoverState.device?.id || "-");
    this.hud.setMetric("selected device id", [...(this.scene?.selectedIds || [])].join(", ") || "-");
    this.hud.setMetric("texture rebuild zoom frame", `${stats.textureRebuildsThisFrame || 0}`);
  }

  updateLayerDebugPanel() {
    if (!this.debugLayerMode || !this.layerDebugPanel) return;
    const output = this.layerDebugPanel.querySelector("[data-layer-trace]");
    if (!output) return;
    const currentTrace = this.renderer.layerTrace();
    const trace = currentTrace.active ? currentTrace : currentTrace.lastActiveTrace || currentTrace;
    const lines = [
      `drag active: ${currentTrace.active ? "yes" : "no"}`,
      `trace source: ${currentTrace.active ? "current drag" : currentTrace.lastActiveTrace ? "last completed drag" : "current frame"}`,
      `selected: ${trace.selectedIds?.length || 0}`,
      `affected wires: ${trace.affectedWireIds?.length || 0}`,
      `selected wires: ${trace.selectedWireIds?.length || 0}`,
      `affected selected wires: ${trace.affectedSelectedWireIds?.length || 0}`,
      `affected hovered wire: ${trace.affectedHoveredWireId || "none"}`
    ];
    if (!currentTrace.active && !currentTrace.lastActiveTrace) {
      lines.push("No active drag. Start dragging a selected object to see layer ownership.");
    }
    (trace.objects || []).forEach(object => {
      lines.push("");
      lines.push(`${object.id} (${object.type}) ${object.label || ""}`.trim());
      if (object.committedPosition && object.expectedLivePosition) {
        lines.push(`  committed: ${formatDebugPoint(object.committedPosition)}`);
        lines.push(`  drag delta: ${formatDebugDelta(object.dragDelta)}`);
        lines.push(`  expected live: ${formatDebugPoint(object.expectedLivePosition)}`);
        lines.push(`  texture body: ${object.actualTexturePosition ? formatDebugPoint(object.actualTexturePosition) : "not drawn during drag"}`);
        lines.push(`  live body: ${object.actualLiveBodyPosition ? formatDebugPoint(object.actualLiveBodyPosition) : "not drawn"}`);
      }
      lines.push(`  static range: ${formatDebugRange(object.staticRange)}`);
      Object.entries(object.layers || {}).forEach(([layer, status]) => {
        lines.push(`  ${layer}: ${status}`);
      });
      const objectVisualLayers = ["staticDeviceLayer", "textureLayer", "liveDragObjectOverlay"];
      const objectDraws = objectVisualLayers
        .filter(layer => String(object.layers?.[layer] || "").startsWith("drawn"));
      const labelDraws = Object.entries(object.layers || {})
        .filter(([layer, status]) => layer.toLowerCase().includes("label") && String(status).startsWith("drawn"))
        .map(([layer]) => layer);
      lines.push(`  object draw layers: ${objectDraws.length ? objectDraws.join(", ") : "none"}${objectDraws.length > 1 ? "  <-- duplicate object draw" : ""}`);
      lines.push(`  text/label layers: ${labelDraws.length ? labelDraws.join(", ") : "none"}`);
    });
    (trace.wires || []).slice(0, 12).forEach(wire => {
      lines.push("");
      lines.push(`wire ${wire.id}`);
      lines.push(`  static range: ${formatDebugRange(wire.staticRange)}`);
      if (wire.from) lines.push(`  from owner: ${formatWireEndpointDebug(wire.from)}`);
      if (wire.to) lines.push(`  to owner: ${formatWireEndpointDebug(wire.to)}`);
      Object.entries(wire.layers || {}).forEach(([layer, status]) => {
        lines.push(`  ${layer}: ${status}`);
      });
      const staticDrawn = String(wire.layers?.staticWireLayer || "").startsWith("drawn");
      const liveDrawn = String(wire.layers?.liveDragWireOverlay || "").startsWith("drawn");
      if (staticDrawn && liveDrawn) lines.push("  duplicate wire draw: static + live");
    });
    if ((trace.wires || []).length > 12) {
      lines.push(`... ${trace.wires.length - 12} more affected wires`);
    }
    output.textContent = lines.join("\n");
  }

  updateCableHopHud(context = "") {
    const stats = this.renderer?.cableHopStats?.() || {};
    const changedCount = stats.changedWireIds?.length || 0;
    this.hud.setMetric("cable hops", `${stats.totalHops || 0} / ${stats.wiresWithHops || 0} wires`);
    this.hud.setMetric("cable hop calc", `${(stats.calcMs || 0).toFixed(2)} ms / ${stats.mode || "-"}${stats.deferred ? " / deferred" : ""}`);
    this.hud.setMetric("cable hop candidates", `${stats.candidateCount || 0} candidates / ${stats.crossingCount || 0} crossings`);
    this.hud.setMetric("cable hop dirty", `${changedCount} changed / ${stats.affectedRecalculationCount || 0} affected${context ? ` / ${context}` : ""}`);
    this.setEngineWarning(
      "cable-hops",
      (stats.calcMs || 0) > 50
        ? `Cable-hop calculation ${(stats.calcMs || 0).toFixed(1)} ms exceeded 50 ms.`
        : ""
    );
  }

  recordDirtyVisualMetrics(dirtyStats, context = "update") {
    const fallback = dirtyStats?.fallbackStats;
    const wireGeometryMs = fallback?.wireOnlyRebuild
      ? fallback.geometryMs || 0
      : dirtyStats?.geometryMs || 0;
    this.hud.setMetric("WebGL wire geometry", `${wireGeometryMs.toFixed(2)} ms`);
    this.hud.setMetric("post-drop cleanup", `${(dirtyStats?.totalMs || 0).toFixed(2)} ms (${context})`);
    this.updateCableHopHud(context);
    this.hud.setMetric("chunk stats", fallback?.wireOnlyRebuild ? "wire geometry rebuild" : "range updates");
    this.setEngineWarning(
      "post-drop",
      (dirtyStats?.totalMs || 0) > 100
        ? `Post-drop cleanup ${(dirtyStats?.totalMs || 0).toFixed(1)} ms exceeded 100 ms target.`
        : ""
    );
  }
}

Object.assign(ProductionEngineBridge.prototype, multiCoreCanvasMethods);
Object.assign(ProductionEngineBridge.prototype, qsfpBreakoutCanvasMethods);

function normalizeProductionProject(projectData, reason) {
  const root = projectData?.state || projectData?.project || projectData || {};
  const hasObjects = [
    "devices",
    "jumpNodes",
    "ledSurfaces",
    "imageObjects",
    "images",
    "areas",
    "comments",
    "titleBlocks",
    "looms",
    "multiCores",
    "racks"
  ].some(key => Array.isArray(root[key]) && root[key].length);
  if (!hasObjects) {
    return {
      devices: [],
      wires: [],
      projectData,
      meta: {
        dataSource: "Production bridge",
        sourceName: projectData?.projectName || "Empty production project",
        projectName: projectData?.projectName || "",
        adapterMs: 0,
        skippedWires: 0,
        reason
      }
    };
  }
  const normalized = normalizeAvDesignerProject(projectData, {
    dataSource: "Production bridge",
    sourceName: root.projectName || projectData?.projectName || "WireNexus project"
  });
  // The adapter returns a cloned projectData for the standalone prototype. The
  // bridge must point back to the production state snapshot object so mutation
  // commits update the real arrays used by existing save/load/export code.
  normalized.projectData = projectData;
  normalized.meta = {
    ...normalized.meta,
    dataSource: "Production bridge",
    sourceName: root.projectName || projectData?.projectName || normalized.meta?.sourceName || "WireNexus project",
    bridgeVersion: BRIDGE_VERSION,
    reason
  };
  return normalized;
}

function injectBridgeStyles() {
  if (document.getElementById("engineBridgeStyles")) return;
  const style = document.createElement("style");
  style.id = "engineBridgeStyles";
  style.textContent = `
    .canvas-wrap.engine-bridge-active { position: relative; }
    .engine-bridge-root {
      position: absolute;
      inset: 0;
      z-index: 40;
      background: #111820;
      overflow: hidden;
      color: #eef5ff;
      font-family: Cabin, system-ui, sans-serif;
    }
    .engine-bridge-canvas,
    .engine-bridge-label-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    .engine-bridge-label-canvas { pointer-events: none; }
    .engine-bridge-editor-overlay {
      position: absolute;
      inset: 0;
      z-index: 8;
      pointer-events: none;
    }
    .engine-bridge-editor-overlay .comment-editor {
      pointer-events: auto;
    }
    .engine-bridge-marquee {
      position: absolute;
      z-index: 2;
      pointer-events: none;
      box-sizing: border-box;
      border: 1.5px solid rgba(50, 182, 255, .98);
      border-radius: 3px;
      background: rgba(50, 182, 255, .16);
      box-shadow: 0 0 0 1px rgba(9, 81, 245, .32), 0 0 24px rgba(50, 182, 255, .24);
    }
    .engine-bridge-root.panning,
    .engine-bridge-canvas.panning { cursor: grabbing; }
    .engine-bridge-canvas.dragging { cursor: grabbing; }
    .engine-bridge-canvas.wire-creating { cursor: crosshair; }
    .engine-bridge-canvas.marquee-selecting { cursor: crosshair; }
    .engine-bridge-badge {
      position: absolute;
      left: 14px;
      top: 14px;
      z-index: 3;
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
      max-width: min(900px, calc(100% - 28px));
      padding: 8px 10px;
      border: 1px solid rgba(50,182,255,.45);
      border-radius: 8px;
      background: rgba(15, 24, 32, .88);
      box-shadow: 0 0 24px rgba(50,182,255,.16);
      pointer-events: auto;
      font-size: calc(12px + 1pt);
    }
    .engine-bridge-badge strong { color: #32b6ff; letter-spacing: .04em; text-transform: uppercase; }
    .engine-bridge-badge span {
      color: #ccd7e4;
      border-left: 1px solid rgba(204,215,228,.25);
      padding-left: 8px;
    }
    .engine-bridge-badge button {
      color: #eef5ff;
      background: #1b2632;
      border: 1px solid rgba(204,215,228,.35);
      border-radius: 6px;
      padding: 4px 8px;
      cursor: pointer;
      font: inherit;
    }
    .engine-bridge-badge button:hover { border-color: #32b6ff; }
    .engine-bridge-status {
      position: absolute;
      left: 14px;
      bottom: 14px;
      z-index: 3;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      max-width: min(880px, calc(100% - 420px));
      padding: 8px 10px;
      border: 1px solid rgba(204,215,228,.22);
      border-radius: 8px;
      background: rgba(15, 24, 32, .76);
      font-size: calc(12px + 1pt);
      pointer-events: none;
    }
    .engine-bridge-status span,
    .engine-bridge-status strong {
      display: inline-block;
      white-space: nowrap;
    }
    .engine-bridge-status strong { color: #ff7904; }
    .engine-bridge-command-bar {
      position: absolute;
      left: 14px;
      bottom: 14px;
      z-index: 3;
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      max-width: min(560px, calc(100% - 370px));
      padding: 8px;
      border: 1px solid rgba(50,182,255,.28);
      border-radius: 8px;
      background: rgba(15, 24, 32, .82);
      pointer-events: auto;
    }
    .engine-bridge-command-bar button {
      min-height: 28px;
      padding: 0 9px;
      border: 1px solid rgba(204,215,228,.3);
      border-radius: 7px;
      background: rgba(28, 41, 54, .96);
      color: #eef5ff;
      font-weight: 800;
      cursor: pointer;
    }
    .engine-bridge-command-bar button:disabled {
      opacity: .42;
      cursor: default;
    }
    .engine-bridge-inspector {
      position: absolute;
      right: 14px;
      top: 116px;
      z-index: 3;
      width: 320px;
      max-height: min(260px, calc(100% - 140px));
      overflow: auto;
      padding: 10px;
      border: 1px solid rgba(50,182,255,.35);
      border-radius: 8px;
      background: rgba(15, 24, 32, .84);
      font-size: calc(11px + 1pt);
      pointer-events: auto;
    }
    .engine-bridge-validation {
      position: absolute;
      right: 14px;
      top: 392px;
      z-index: 3;
      width: 320px;
      max-height: 280px;
      overflow: auto;
      padding: 10px;
      border: 1px solid rgba(255,121,4,.45);
      border-radius: 8px;
      background: rgba(15, 24, 32, .86);
      font-size: calc(11px + 1pt);
      pointer-events: auto;
    }
    .engine-bridge-inspector h3 {
      margin: 0 0 8px;
      color: #32b6ff;
      font-size: calc(12px + 1pt);
      letter-spacing: .08em;
      text-transform: uppercase;
    }
    .engine-bridge-validation h3 {
      margin: 0 0 8px;
      color: #ff7904;
      font-size: calc(12px + 1pt);
      letter-spacing: .08em;
      text-transform: uppercase;
    }
    .engine-bridge-validation ul {
      margin: 8px 0 0;
      padding-left: 16px;
    }
    .engine-bridge-validation li { margin: 3px 0; }
    .engine-bridge-validation li.error { color: #ff808a; }
    .engine-bridge-validation li.warning { color: #ffd37a; }
    .engine-bridge-details {
      display: grid;
      grid-template-columns: 105px minmax(0, 1fr);
      gap: 5px 9px;
      margin: 0;
    }
    .engine-bridge-details dt {
      color: #aeb9c6;
      font-weight: 800;
    }
    .engine-bridge-details dd {
      min-width: 0;
      margin: 0;
      color: #eef5ff;
      overflow-wrap: anywhere;
    }
    .engine-bridge-field {
      display: grid;
      gap: 5px;
      margin: 0 0 10px;
      color: #aeb9c6;
      font-weight: 800;
    }
    .engine-bridge-field-section {
      display: grid;
      gap: 8px;
      margin-top: 12px;
      padding: 10px;
      border: 1px solid rgba(204,215,228,.18);
      border-radius: 8px;
      background: rgba(154,167,181,.08);
    }
    .engine-bridge-field-heading {
      margin: 0;
      color: #aeb9c6;
      font: 900 calc(11px + 1pt)/1.2 Cabin, system-ui, sans-serif;
      letter-spacing: .08em;
      text-transform: uppercase;
    }
    .engine-bridge-field-section .engine-bridge-field {
      margin: 0;
    }
    .engine-bridge-field > label {
      display: grid;
      gap: 4px;
    }
    .engine-bridge-field input {
      width: 100%;
      min-height: 28px;
      box-sizing: border-box;
      border: 1px solid rgba(204,215,228,.34);
      border-radius: 6px;
      background: rgba(8, 13, 19, .72);
      color: #eef5ff;
      padding: 4px 7px;
      font: calc(12px + 1pt)/1.3 Cabin, system-ui, sans-serif;
    }
    .engine-bridge-field input:focus {
      outline: none;
      border-color: #32b6ff;
      box-shadow: 0 0 0 2px rgba(50,182,255,.18);
    }
    .engine-bridge-action {
      width: 100%;
      min-height: 30px;
      margin-top: 10px;
      border: 1px solid rgba(251,121,4,.55);
      border-radius: 6px;
      background: rgba(251,121,4,.14);
      color: #fff4e8;
      font: 800 calc(12px + 1pt)/1.2 Cabin, system-ui, sans-serif;
      cursor: pointer;
    }
    .engine-bridge-action:hover { border-color: #ff9d3b; background: rgba(251,121,4,.24); }
    .engine-bridge-muted { color: #aeb9c6; }
    .engine-bridge-error {
      position: absolute;
      left: 14px;
      top: 70px;
      z-index: 4;
      max-width: 620px;
      padding: 10px 12px;
      border: 1px solid rgba(255,79,95,.75);
      border-radius: 8px;
      background: rgba(80, 14, 20, .9);
      color: #fff;
      white-space: pre-wrap;
      pointer-events: none;
    }
	    .engine-bridge-loading {
	      position: absolute;
	      inset: 0;
	      z-index: 6;
	      display: grid;
	      place-items: center;
	      background: rgba(10, 15, 20, .78);
	      color: #eef5ff;
	      pointer-events: auto;
	    }
	    .engine-bridge-loading-card {
	      width: min(520px, calc(100% - 36px));
	      padding: 22px 24px;
	      border: 1px solid rgba(50,182,255,.45);
	      border-radius: 10px;
	      background: rgba(18, 28, 38, .94);
	      box-shadow: 0 18px 60px rgba(0,0,0,.45), 0 0 34px rgba(50,182,255,.18);
	      display: grid;
	      gap: 10px;
	    }
	    .engine-bridge-loading strong {
	      color: #32b6ff;
	      font-size: calc(17px + 1pt);
	      letter-spacing: .08em;
	      text-transform: uppercase;
	    }
    .engine-bridge-loading span {
	      color: #cbd6e3;
	      font-size: calc(13px + 1pt);
	    }
	    .engine-bridge-loading-bar {
	      position: relative;
	      height: 6px;
	      overflow: hidden;
	      border-radius: 999px;
	      background: rgba(204,215,228,.16);
	    }
	    .engine-bridge-loading-bar span {
	      position: absolute;
	      inset: 0 auto 0 0;
	      width: 44%;
	      border-radius: inherit;
	      background: linear-gradient(90deg, #32b6ff, #ff7904);
	      animation: engine-loading-sweep 1s ease-in-out infinite;
	    }
	    .engine-bridge-loading-note {
	      margin: 0;
	      color: #93a3b3;
	      font-size: calc(12px + 1pt);
	      line-height: 1.4;
	    }
	    .engine-bridge-loading-error {
	      max-height: 180px;
	      overflow: auto;
	      margin: 0;
	      padding: 10px;
	      border: 1px solid rgba(255,79,95,.5);
	      border-radius: 8px;
	      background: rgba(80, 14, 20, .42);
	      color: #ffdce0;
	      white-space: pre-wrap;
	      font: calc(11px + 1pt)/1.45 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
	    }
	    .engine-bridge-loading-fallback {
	      justify-self: start;
	      min-height: 32px;
	      padding: 0 12px;
	      border: 1px solid rgba(50,182,255,.5);
	      border-radius: 8px;
	      background: #1b2632;
	      color: #eef5ff;
	      font-weight: 800;
	      cursor: pointer;
	    }
	    .engine-bridge-loading-failed .engine-bridge-loading-card {
	      border-color: rgba(255,79,95,.75);
	      box-shadow: 0 18px 60px rgba(0,0,0,.45), 0 0 34px rgba(255,79,95,.18);
	    }
	    .engine-bridge-loading-failed .engine-bridge-loading-title { color: #ff6b75; }
	    @keyframes engine-loading-sweep {
	      0% { transform: translateX(-110%); }
	      50% { transform: translateX(70%); }
	      100% { transform: translateX(230%); }
	    }
	    .engine-bridge-layer-debug {
      position: absolute;
      left: 14px;
      bottom: 14px;
      z-index: 4;
      width: min(520px, calc(100% - 28px));
      max-height: min(460px, calc(100% - 28px));
      overflow: auto;
      padding: 10px;
      border: 1px solid rgba(255,121,4,.5);
      border-radius: 8px;
      background: rgba(15, 24, 32, .9);
      color: #eef5ff;
      font-size: calc(11px + 1pt);
      pointer-events: auto;
      box-shadow: 0 10px 30px rgba(0,0,0,.35);
    }
    .engine-bridge-layer-debug h2 {
      margin: 0 0 8px;
      color: #ff7904;
      font-size: calc(12px + 1pt);
      letter-spacing: .08em;
      text-transform: uppercase;
    }
    .engine-bridge-layer-toggles {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 5px 10px;
      margin-bottom: 8px;
    }
    .engine-bridge-layer-toggles label {
      display: flex;
      gap: 6px;
      align-items: center;
      color: #d7e2ee;
      line-height: 1.25;
    }
    .engine-bridge-layer-toggles input { accent-color: #32b6ff; }
    .engine-bridge-layer-debug pre {
      margin: 0;
      max-height: 300px;
      overflow: auto;
      color: #cbd6e3;
      white-space: pre-wrap;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    .engine-bridge-debug {
      position: absolute;
      right: 14px;
      bottom: 14px;
      z-index: 3;
      width: 320px;
      max-height: min(520px, calc(100% - 28px));
      overflow: auto;
      padding: 10px;
      border: 1px solid rgba(50,182,255,.35);
      border-radius: 8px;
      background: rgba(15, 24, 32, .84);
      font-size: calc(11px + 1pt);
      pointer-events: none;
    }
    .engine-bridge-debug * {
      pointer-events: none;
    }
    .engine-bridge-debug h2 {
      margin: 0 0 8px;
      color: #32b6ff;
      font-size: calc(12px + 1pt);
      letter-spacing: .08em;
      text-transform: uppercase;
    }
    .engine-bridge-debug .hud-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 8px;
      padding: 2px 0;
      border-bottom: 1px solid rgba(204,215,228,.08);
    }
    .engine-bridge-debug .hud-row span { color: #aeb9c6; }
    .engine-bridge-debug .hud-row strong { color: #eef5ff; font-weight: 700; }
    .engine-bridge-debug .hud-row-warning strong { color: #ff7904; }
    .engine-bridge-route-status {
      position: absolute;
      bottom: 12px;
      left: 12px;
      z-index: 4;
      padding: 5px 9px;
      border: 1px solid #52616f;
      border-radius: 5px;
      background: #20262d;
      color: #edf2f7;
      font: 700 calc(12px + 1pt)/1.2 Cabin, system-ui, sans-serif;
      pointer-events: none;
    }
    .engine-bridge-root .hidden { display: none !important; }
  `;
  document.head.appendChild(style);
}

function engineActivationSource() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("engine") === "1") return "?engine=1";
  if (params.get("engineDefaultTest") === "1") return "?engineDefaultTest=1";
  return "default";
}

function engineDebugLoadDelayMs() {
  const params = new URLSearchParams(window.location.search);
  const explicit = Number(params.get("loadDelay"));
  if (Number.isFinite(explicit) && explicit > 0) return Math.min(5000, explicit);
  return params.get("debugLoad") === "1" ? 1000 : 0;
}

function engineLayerDebugEnabled() {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugLayers") === "1"
    || params.get("debugDeviceVisual") === "1"
    || params.get("debugDeviceTexture") === "1";
}

function engineDebugHudEnabled() {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugHud") === "1"
    || params.get("debugShell") === "1"
    || params.get("debugLayers") === "1"
    || params.get("debugDeviceVisual") === "1"
    || params.get("debugDeviceTexture") === "1"
    || params.get("debugPowerDistro") === "1"
    || params.get("debugMatrix") === "1"
    || params.get("debugRewire") === "1"
    || params.get("debugCanvasObjects") === "1"
    || params.get("debugObjectSnapping") === "1"
    || params.get("debugPlacement") === "1"
    || params.get("debugSnapVisual") === "1"
    || params.get("debugJumpNodes") === "1"
    || params.get("debugRackBuilder") === "1"
    || params.get("debugZoomDetail") === "1"
    || params.get("orthogonalTest") === "1";
}

function engineShellDebugEnabled() {
  return new URLSearchParams(window.location.search).get("debugShell") === "1";
}

function engineDeviceTextureDebugEnabled() {
  return new URLSearchParams(window.location.search).get("debugDeviceTexture") === "1";
}

function enginePowerDistroDebugEnabled() {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugPowerDistro") === "1" || params.get("debugDeviceTexture") === "1";
}

function engineCompatibilityDebugEnabled() {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugCompatibility") === "1" || params.get("debugHud") === "1";
}

function engineRoutingDebugEnabled() {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugRouting") === "1" || params.get("debugHud") === "1";
}

function engineRewireDebugEnabled() {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugRewire") === "1" || params.get("debugHud") === "1";
}

function engineCustomDevicesDebugEnabled() {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugCustomDevices") === "1" || params.get("debugLibraryDrag") === "1" || params.get("debugCustomIdentity") === "1";
}

function engineCanvasObjectsDebugEnabled() {
  return new URLSearchParams(window.location.search).get("debugCanvasObjects") === "1";
}

function engineObjectSnappingDebugEnabled() {
  return new URLSearchParams(window.location.search).get("debugObjectSnapping") === "1";
}

function enginePlacementDebugEnabled() {
  return new URLSearchParams(window.location.search).get("debugPlacement") === "1";
}

function engineZoomDetailDebugEnabled() {
  return new URLSearchParams(window.location.search).get("debugZoomDetail") === "1";
}

function engineJumpNodesDebugEnabled() {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugJumpNodes") === "1" || params.get("debugJumpNodes") === "true" || params.get("debugHud") === "1";
}

function engineSnapVisualDebugEnabled() {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugObjectSnapping") === "1" && params.get("debugSnapVisual") === "1";
}

function engineDebugSnapMode() {
  const value = String(new URLSearchParams(window.location.search).get("debugSnapMode") || "full").toLowerCase();
  return ["off", "raw", "edge", "spacing", "full"].includes(value) ? value : "full";
}

function engineRackBuilderDebugEnabled() {
  return new URLSearchParams(window.location.search).get("debugRackBuilder") === "1";
}

function engineMatrixDebugEnabled() {
  return new URLSearchParams(window.location.search).get("debugMatrix") === "1";
}

function engineOrthogonalTestEnabled() {
  return new URLSearchParams(window.location.search).get("orthogonalTest") === "1";
}

function formatSnapNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "-";
  if (Math.abs(number) >= 1000) return number.toFixed(0);
  if (Math.abs(number) >= 100) return number.toFixed(1);
  return number.toFixed(2);
}

function offsetDebugRect(rect, dx = 0, dy = 0) {
  if (!rect) return null;
  return {
    x: Number(rect.x || 0) + Number(dx || 0),
    y: Number(rect.y || 0) + Number(dy || 0),
    width: Number(rect.width || 0),
    height: Number(rect.height || 0)
  };
}

function worldToScreen(camera, point) {
  return {
    x: (Number(point?.x || 0) - Number(camera?.x || 0)) * Number(camera?.zoom || 1),
    y: (Number(point?.y || 0) - Number(camera?.y || 0)) * Number(camera?.zoom || 1)
  };
}

function ensureSnapTraceBuffer(meta = {}) {
  if (typeof window === "undefined") return null;
  const max = 500;
  const existing = window.__AVD_SNAP_TRACE__;
  if (existing && Array.isArray(existing.frames) && typeof existing.push === "function") {
    existing.max = max;
    existing.meta = { ...(existing.meta || {}), ...meta };
    writeSnapTraceDomSnapshot(existing);
    return existing;
  }
  const buffer = {
    max,
    meta: { ...meta },
    frames: [],
    push(entry) {
      this.frames.push(entry);
      if (this.frames.length > this.max) this.frames.splice(0, this.frames.length - this.max);
      window.__AVD_SNAP_LAST__ = entry;
      writeSnapTraceDomSnapshot(this);
      return entry;
    },
    clear() {
      this.frames.length = 0;
      window.__AVD_SNAP_LAST__ = null;
      writeSnapTraceDomSnapshot(this);
    },
    last(count = 1) {
      return this.frames.slice(Math.max(0, this.frames.length - Math.max(1, Number(count) || 1)));
    }
  };
  window.__AVD_SNAP_TRACE__ = buffer;
  window.__AVD_SNAP_LAST__ = null;
  writeSnapTraceDomSnapshot(buffer);
  return buffer;
}

function writeSnapTraceDomSnapshot(buffer) {
  if (typeof document === "undefined" || !buffer) return;
  let element = document.getElementById("engineSnapTraceDump");
  if (!element) {
    element = document.createElement("script");
    element.id = "engineSnapTraceDump";
    element.type = "application/json";
    element.dataset.debugOnly = "true";
    document.body.appendChild(element);
  }
  element.textContent = JSON.stringify({
    max: buffer.max,
    meta: buffer.meta || {},
    frames: buffer.frames || [],
    last: window.__AVD_SNAP_LAST__ || null
  });
}

function writeSnapTestSceneDomSnapshot(snapshot) {
  if (typeof document === "undefined" || !snapshot) return;
  let element = document.getElementById("engineSnapTestSceneDump");
  if (!element) {
    element = document.createElement("script");
    element.id = "engineSnapTestSceneDump";
    element.type = "application/json";
    element.dataset.debugOnly = "true";
    document.body.appendChild(element);
  }
  element.textContent = JSON.stringify(snapshot);
}

function writeJumpNodeDebugSnapshot(snapshot = {}) {
  if (typeof document === "undefined" || !snapshot) return;
  let element = document.getElementById("engineJumpNodeDebug");
  if (!element) {
    element = document.createElement("script");
    element.id = "engineJumpNodeDebug";
    element.type = "application/json";
    element.dataset.debugOnly = "true";
    document.body.appendChild(element);
  }
  element.textContent = JSON.stringify(snapshot, null, 2);
}

function snapDebugText(snap) {
  if (!snap) return "free";
  const guide = snap.guide == null ? "spacing" : formatSnapNumber(snap.guide);
  return `${snap.source || "snap"} ${snap.side || snap.axis || "-"} d=${formatSnapNumber(snap.delta)} guide=${guide}`;
}

function canvasObjectInteractionRect(device) {
  if (!device) return { x: 0, y: 0, width: 0, height: 0 };
  if (device.kind==='image-object' && device.rotation) return adapterRotationBounds(device);
  if (device.kind === "comment") return worldCommentBoxRect(device);
  return {
    x: Number(device.x) || 0,
    y: Number(device.y) || 0,
    width: Math.max(0, Number(device.width) || 0),
    height: Math.max(0, Number(device.height) || 0)
  };
}

function worldCommentBoxRect(device) {
  const visual = device?.visual || {};
  const box = visual.box && typeof visual.box === "object"
    ? visual.box
    : { x: 0, y: 0, width: device?.width || 180, height: device?.height || 82 };
  return {
    x: (Number(device?.x) || 0) + (Number(box.x) || 0),
    y: (Number(device?.y) || 0) + (Number(box.y) || 0),
    width: Math.max(12, Number(box.width) || 180),
    height: Math.max(12, Number(box.height) || 82)
  };
}

function worldCommentAnchor(device) {
  const visual = device?.visual || {};
  const anchor = visual.anchor && typeof visual.anchor === "object"
    ? visual.anchor
    : { x: 0, y: 0 };
  return {
    x: (Number(device?.x) || 0) + (Number(anchor.x) || 0),
    y: (Number(device?.y) || 0) + (Number(anchor.y) || 0)
  };
}

function worldCommentLeaderEnd(device) {
  const visual = device?.visual || {};
  const leaderEnd = visual.leaderEnd && typeof visual.leaderEnd === "object"
    ? visual.leaderEnd
    : null;
  if (leaderEnd) {
    return {
      x: (Number(device?.x) || 0) + (Number(leaderEnd.x) || 0),
      y: (Number(device?.y) || 0) + (Number(leaderEnd.y) || 0)
    };
  }
  const box = worldCommentBoxRect(device);
  return commentLeaderEnd(box, worldCommentAnchor(device));
}

function preciseCanvasObjectHit(device, world, tolerance = 8) {
  if (!device || !world) return null;
  if (device.kind==='image-object' && device.rotation) return adapterContainsWorldPoint(device,world) ? {part:'body',distance:0} : null;
  if (device.kind === "comment") {
    const box = worldCommentBoxRect(device);
    return commentHitPart({
      box,
      anchor: worldCommentAnchor(device),
      leaderEnd: worldCommentLeaderEnd(device),
      textSize: device.visual?.textSize,
      title: device.visual?.title || device.label || "Comment"
    }, world, tolerance);
  }
  const rect = canvasObjectInteractionRect(device);
  return pointInRect(world, rect) ? { part: "body", distance: 0 } : null;
}

function pointInRect(point, rect) {
  return Boolean(point && rect)
    && point.x >= rect.x
    && point.x <= rect.x + rect.width
    && point.y >= rect.y
    && point.y <= rect.y + rect.height;
}

function commentRawBox(comment = {}) {
  return {
    x: Number.isFinite(Number(comment.x)) ? Number(comment.x) : 0,
    y: Number.isFinite(Number(comment.y)) ? Number(comment.y) : 0,
    width: Math.max(80, Number.isFinite(Number(comment.width)) ? Number(comment.width) : 180),
    height: Math.max(46, Number.isFinite(Number(comment.height)) ? Number(comment.height) : 82)
  };
}

function commentRawAnchor(comment = {}) {
  if (comment?.anchor && Number.isFinite(Number(comment.anchor.x)) && Number.isFinite(Number(comment.anchor.y))) {
    return { x: Number(comment.anchor.x), y: Number(comment.anchor.y) };
  }
  if (Number.isFinite(Number(comment?.anchorX)) && Number.isFinite(Number(comment?.anchorY))) {
    return { x: Number(comment.anchorX), y: Number(comment.anchorY) };
  }
  const box = commentRawBox(comment);
  return { x: box.x + box.width + 72, y: box.y - 32 };
}

function preserveCommentRawAnchor(target = {}, source = {}) {
  const anchor = commentRawAnchor(source);
  if (source?.anchor) {
    target.anchor = { ...anchor };
    delete target.anchorX;
    delete target.anchorY;
  } else {
    target.anchorX = anchor.x;
    target.anchorY = anchor.y;
    if (target.anchor && !source?.anchor) delete target.anchor;
  }
}

function rawCanvasObjectsDiffer(beforeRaw, afterRaw) {
  return JSON.stringify(beforeRaw || null) !== JSON.stringify(afterRaw || null);
}

function canvasObjectResizeHandles(device) {
  if (!device) return [];
  const rect = canvasObjectInteractionRect(device);
  const left = Number(rect.x) || 0;
  const top = Number(rect.y) || 0;
  const right = left + (Number(rect.width) || 0);
  const bottom = top + (Number(rect.height) || 0);
  return [
    { handle: "nw", x: left, y: top },
    { handle: "ne", x: right, y: top },
    { handle: "sw", x: left, y: bottom },
    { handle: "se", x: right, y: bottom }
  ];
}

function canvasObjectGeometryState(device) {
  return {
    id: String(device?.id || ""),
    kind: canonicalEngineObjectKind(device),
    x: Number(device?.x) || 0,
    y: Number(device?.y) || 0,
    width: Math.max(12, Number(device?.width) || 12),
    height: Math.max(12, Number(device?.height) || 12),
    visual: deepClone(device?.visual || {})
  };
}

function oppositeResizeAnchor(rect, handle) {
  const left = Number(rect.x) || 0;
  const top = Number(rect.y) || 0;
  const right = left + (Number(rect.width) || 0);
  const bottom = top + (Number(rect.height) || 0);
  if (handle === "nw") return { x: right, y: bottom };
  if (handle === "ne") return { x: left, y: bottom };
  if (handle === "sw") return { x: right, y: top };
  return { x: left, y: top };
}

function canvasObjectMinSize(device) {
  if (device?.kind === "title-block") return {
    width: TITLE_BLOCK_BASE_WIDTH * TITLE_BLOCK_MIN_SCALE,
    height: TITLE_BLOCK_BASE_HEIGHT * TITLE_BLOCK_MIN_SCALE
  };
  if (device?.kind === "comment") return { width: 80, height: 46 };
  if (device?.kind === "area") return { width: 80, height: 60 };
  return { width: 24, height: 24 };
}

function canvasObjectResizeAspect(device, before) {
  if (isLedSurfaceKind(device)) {
    const visual = device.visual || {};
    const naturalWidth = Number(visual.naturalWidth) || Number(visual.imageNaturalWidth) || 0;
    const naturalHeight = Number(visual.naturalHeight) || Number(visual.imageNaturalHeight) || 0;
    if (naturalWidth > 0 && naturalHeight > 0) return naturalWidth / naturalHeight;
  }
  return Math.max(0.001, (Number(before?.width) || 1) / Math.max(1, Number(before?.height) || 1));
}

function resizeRectForPointer(session, worldPoint) {
  const handle = session.handle || "se";
  const fixed = session.fixed || { x: session.before.x, y: session.before.y };
  const min = session.minSize || { width: 12, height: 12 };
  const west = handle.includes("w");
  const north = handle.includes("n");
  let width = west ? fixed.x - worldPoint.x : worldPoint.x - fixed.x;
  let height = north ? fixed.y - worldPoint.y : worldPoint.y - fixed.y;
  width = Math.max(min.width, width);
  height = Math.max(min.height, height);
  if (session.aspectLocked) {
    const aspect = Number(session.aspect) > 0 ? Number(session.aspect) : width / Math.max(1, height);
    if (session.aspectMode === "contain") {
      ({ width, height } = fitAspectInside(width, height, aspect, min));
    } else {
      const before = session.before || { width, height };
      const minScale = Math.max(min.width / Math.max(1, before.width), min.height / Math.max(1, before.height));
      const scale = Math.max(width / Math.max(1, before.width), height / Math.max(1, before.height), minScale);
      width = Math.max(min.width, before.width * scale);
      height = Math.max(min.height, before.height * scale);
    }
  }
  return {
    x: west ? fixed.x - width : fixed.x,
    y: north ? fixed.y - height : fixed.y,
    width,
    height
  };
}

function fitAspectInside(width, height, aspect, min = { width: 12, height: 12 }) {
  let nextWidth = Math.max(Number(min.width) || 12, Number(width) || 12);
  let nextHeight = Math.max(Number(min.height) || 12, Number(height) || 12);
  const safeAspect = Number(aspect) > 0 ? Number(aspect) : nextWidth / Math.max(1, nextHeight);
  if (nextWidth / Math.max(1, nextHeight) > safeAspect) {
    nextWidth = nextHeight * safeAspect;
  } else {
    nextHeight = nextWidth / safeAspect;
  }
  if (nextWidth < min.width) {
    nextWidth = min.width;
    nextHeight = nextWidth / safeAspect;
  }
  if (nextHeight < min.height) {
    nextHeight = min.height;
    nextWidth = nextHeight * safeAspect;
  }
  return { width: nextWidth, height: nextHeight };
}

function resizeCursorForHandle(handle) {
  return handle === "nw" || handle === "se" ? "nwse-resize" : "nesw-resize";
}

function engineLayerDebugRenderOptions(enabled) {
  if (!enabled) return { debugLayers: false };
  const params = new URLSearchParams(window.location.search);
  const isEnabled = key => params.get(key) === "1";
  return {
    debugLayers: true,
    hideStaticObjects: isEnabled("hideStaticObjects"),
    hideStaticWires: isEnabled("hideStaticWires"),
    hideTextureLayer: isEnabled("hideTextureLayer") || isEnabled("hideTextures"),
    hideDragOverlay: isEnabled("hideDragOverlay"),
    hideLabels: isEnabled("hideLabels"),
    hideSurfaces: isEnabled("hideSurfaces"),
    hideSelectionOverlay: isEnabled("hideSelectionOverlay")
  };
}

function layerDebugControl(key, label, checked) {
  return `
    <label>
      <input type="checkbox" data-layer-option="${key}" ${checked ? "checked" : ""}>
      <span>${label}</span>
    </label>
  `;
}

function formatDebugRange(range) {
  return range ? `${range.offset}:${range.count}` : "none";
}

function formatDebugPoint(point) {
  if (!point) return "none";
  return `${Number(point.x || 0).toFixed(1)}, ${Number(point.y || 0).toFixed(1)}`;
}

function formatDebugDelta(delta) {
  if (!delta) return "none";
  return `${Number(delta.dx || 0).toFixed(1)}, ${Number(delta.dy || 0).toFixed(1)}`;
}

function formatWireEndpointDebug(endpoint) {
  if (!endpoint) return "none";
  const owner = endpoint.ownerId
    ? `${endpoint.ownerId}${endpoint.ownerKind ? ` (${endpoint.ownerKind})` : ""}`
    : "unresolved";
  const connector = endpoint.connectorId || "no-connector";
  return `${owner} via ${connector}`;
}

function normalizedWorldRect(a, b) {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y)
  };
}

function screenRectFromPoints(a, b) {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y)
  };
}

function uniqueItems(items = []) {
  return [...new Set(items)];
}

function captureEngineSelection(scene) {
  return {
    looms: [...(scene?.selectedLoomIds || [])],
    racks: [...(scene?.selectedRackIds || [])],
    devices: [...(scene?.selectedIds || [])],
    wires: [...(scene?.selectedWireIds || [])],
    connectors: [...(scene?.selectedConnectorKeys || [])],
    routePoints: [...(scene?.selectedRoutePointKeys || [])],
    jumpLinkId: scene?.selectedJumpLinkId || ""
  };
}

function isEngineDeletableDevice(device) {
  if (!device) return false;
  if (isJumpNodeKind(device)) return true;
  if (isCanvasObjectKind(device)) return true;
  return device.sourceKind === "device"
    || device.kind === "device"
    || device.kind === "adapter"
    || device.kind === "power-distro";
}

function isMarqueeSelectableDevice(device) {
  if (!device) return false;
  if (isCanvasObjectKind(device) || isJumpNodeKind(device)) return true;
  return device.kind === "device"
    || device.kind === "adapter"
    || device.kind === "power-distro"
    || device.sourceKind === "device";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function deviceSummary(device) {
  if (!device) return "-";
  return `${device.label || device.id}${device.kind === "jump" ? " (jump)" : ""}`;
}

function hitTestLedSurfaceTarget(scene, worldPoint, sourceHit) {
  const start = performance.now();
  const hits = scene?.spatialIndex?.queryPoint?.(worldPoint) || [];
  let target = null;
  for (let index = hits.length - 1; index >= 0; index -= 1) {
    const device = hits[index]?.payload?.device;
    if (!isLedSurfaceKind(device)) continue;
    target = ledSurfaceVirtualHit(device, worldPoint, sourceHit);
    if (target) break;
  }
  return {
    target,
    candidates: hits.length,
    ms: performance.now() - start
  };
}

function ledSurfaceVirtualHit(surface, worldPoint, sourceHit = null, wire = null, end = "to") {
  if (!surface || !isLedSurfaceKind(surface)) return null;
  const sourceConnector = sourceHit?.connector || null;
  const sourceType = engineConnectorCompatibilityType(sourceConnector)
    || String(sourceConnector?.effectiveType || sourceConnector?.type || wire?.cableType || "").trim();
  if (!isLedSurfaceCompatibleCableType(sourceType)) return null;
  const sourceFiberMode = sourceConnector?.fiberMode || sourceConnector?.installedModuleFiberMode || wire?.fiberMode || "";
  const y = clamp(Number(worldPoint?.y), surface.y, surface.y + surface.height);
  const point = { x: surface.x, y };
  const connector = {
    id: "",
    virtual: true,
    type: sourceType,
    effectiveType: sourceType,
    displayLabel: surface.label || "LED Screen",
    label: surface.label || "LED Screen",
    direction: end === "from" ? "output" : "input",
    side: "left",
    x: 0,
    y: y - surface.y,
    color: sourceConnector?.color || wire?.color || engineWireColorForCable(sourceType, sourceFiberMode, "#32b6ff"),
    colorSegments: sourceConnector?.colorSegments || wire?.colorSegments || [],
    fiberMode: sourceFiberMode,
  };
  return {
    key: `led-surface:${surface.id}`,
    kind: "led-surface-target",
    virtualSurfaceTarget: true,
    device: surface,
    connector,
    point,
    distance: 0
  };
}

function hitForSceneWireEndpoint(scene, wire, end) {
  const surfaceId = scene?.wireEndpointSurfaceId?.(wire, end) || "";
  if (surfaceId) {
    const surface = scene.getDevice(surfaceId);
    return ledSurfaceVirtualHit(surface, scene.endpointForWire(wire, end), null, wire, end);
  }
  const deviceId = end === "from" ? wire.fromDeviceId : wire.toDeviceId;
  const connectorId = end === "from" ? wire.fromConnectorId : wire.toConnectorId;
  const device = scene.getDevice(deviceId);
  const connector = scene.getConnector(deviceId, connectorId);
  if (!device || !connector) return null;
  const anchorId = end === "from" ? wire.fromAnchorId : wire.toAnchorId;
  return {
    key: `${device.id}:${connector.id}`,
    device,
    connector,
    anchorId: anchorId || connector.primaryAnchorId || "",
    point: typeof scene.connectorAnchorWorldPoint === "function"
      ? scene.connectorAnchorWorldPoint(device, connector, anchorId || connector.primaryAnchorId || "")
      : scene.connectorWorldPoint(device, connector),
  };
}

function signalIndexForLedSurfaceWireHits(sourceHit, targetHit) {
  const sourceIsSurface = Boolean(sourceHit?.virtualSurfaceTarget || isLedSurfaceKind(sourceHit?.device));
  const targetIsSurface = Boolean(targetHit?.virtualSurfaceTarget || isLedSurfaceKind(targetHit?.device));
  if (!sourceIsSurface && !targetIsSurface) return 0;
  return signalIndexFromHit(sourceIsSurface ? targetHit : sourceHit);
}

function signalIndexForLedSurfaceSceneWire(scene, wire, targetHit = null) {
  if (!scene?.ledSurfaceIdsForWire?.(wire)?.length) return 0;
  const targetSignalIndex = signalIndexFromHit(targetHit);
  if (targetSignalIndex) return targetSignalIndex;
  const sourceSignalIndex = signalIndexFromSceneWireEndpoint(scene, wire, "from");
  if (sourceSignalIndex) return sourceSignalIndex;
  return signalIndexFromSceneWireEndpoint(scene, wire, "to");
}

function signalIndexFromSceneWireEndpoint(scene, wire, end) {
  if (scene?.wireEndpointSurfaceId?.(wire, end)) return 0;
  const deviceId = end === "from" ? wire?.fromDeviceId : wire?.toDeviceId;
  const connectorId = end === "from" ? wire?.fromConnectorId : wire?.toConnectorId;
  return signalIndexFromConnector(scene?.getConnector?.(deviceId, connectorId));
}

function signalIndexFromHit(hit) {
  if (hit?.virtualSurfaceTarget || isLedSurfaceKind(hit?.device)) return 0;
  return signalIndexFromConnector(hit?.connector);
}

function signalIndexFromConnector(connector = {}) {
  const direct = Number(connector?.signalIndex ?? connector?.ledSignalIndex);
  if (Number.isFinite(direct) && direct > 0) return direct;
  const parsed = firstIntegerInText(
    connector?.label,
    connector?.nameText,
    connector?.displayLabel,
    connector?.id
  );
  if (parsed) return parsed;
  const portIndex = Number(connector?.portIndex);
  return Number.isFinite(portIndex) && portIndex >= 0 ? portIndex + 1 : 0;
}

function firstIntegerInText(...values) {
  for (const value of values) {
    const match = String(value || "").match(/\d+/);
    const number = match ? Number(match[0]) : 0;
    if (Number.isFinite(number) && number > 0) return number;
  }
  return 0;
}

function wireEndpointPayloadForHit(hit, end) {
  const prefix = end === "from" ? "from" : "to";
  if (hit?.virtualSurfaceTarget || isLedSurfaceKind(hit?.device)) {
    return {
      [`${prefix}SurfaceId`]: hit.device.id
    };
  }
  return {
    [`${prefix}DeviceId`]: hit?.device?.id || "",
    [`${prefix}ConnectorId`]: hit?.connector?.id || "",
    [`${prefix}AnchorId`]: hit?.anchorId || hit?.anchor?.id || "",
    [`${prefix}RackId`]: hit?.rackPresentation?.rackId || "",
    [`${prefix}PatchPanelId`]: hit?.rackPresentation?.patchPanelId || "",
    [`${prefix}PatchPortId`]: hit?.rackPresentation?.patchPortId || ""
  };
}

function connectorSummary(hit) {
  if (!hit) return "-";
  if (hit.virtualSurfaceTarget) return `${hit.device.label || hit.device.id} / LED surface`;
  return `${hit.device.label || hit.device.id} / ${hit.connector.label || hit.connector.id}`;
}

function sameConnectorHit(a, b) {
  if (!a || !b) return false;
  if (a.virtualSurfaceTarget || b.virtualSurfaceTarget) {
    return Boolean(a.virtualSurfaceTarget && b.virtualSurfaceTarget && a.device?.id === b.device?.id);
  }
  return a.device?.id === b.device?.id && a.connector?.id === b.connector?.id;
}

function isJumpConnectorHit(hit) {
  return hit?.device?.kind === "jump" || hit?.connector?.id === "jump-center";
}

function connectorSelectionDetails(scene, key) {
  const [deviceId, connectorId] = String(key || "").split(":");
  const device = scene.getDevice(deviceId);
  const connector = scene.getConnector(deviceId, connectorId);
  if (!device || !connector) return null;
  const point = scene.connectorWorldPoint(device, connector);
  const connectedWireIds = scene.wires
    .filter(wire => (
      (wire.fromDeviceId === deviceId && wire.fromConnectorId === connectorId)
      || (wire.toDeviceId === deviceId && wire.toConnectorId === connectorId)
    ))
    .map(wire => wire.id);
  return { key, device, connector, point, connectedWireIds };
}

function wireSummary(wire) {
  if (!wire) return "-";
  return wire.label || wire.cableType || wire.id;
}

function wireCreateSummary(state) {
  if (!state?.from) return "-";
  const source = connectorSummary(state.from);
  const target = state.target ? connectorSummary(state.target) : "select target";
  return `${source} -> ${target}`;
}

function wireSegmentHitSummary(scene, hit) {
  if (!hit?.wire) return "-";
  const info = scene?.orthogonalSegmentInfo?.(hit.wire.id, hit.segmentIndex);
  if (!info || hit.wire.routeStyle !== "orthogonal") return `${hit.wire.id}:${hit.segmentIndex} bezier/custom`;
  return `${hit.wire.id}:${info.segmentIndex} ${info.orientation || "-"} ${info.draggable ? "drag" : `blocked ${info.reason || "-"}`}`;
}

function wireSegmentDragSummary(drag) {
  if (!drag) return "-";
  const axis = drag.orientation === "h" ? "Y" : "X";
  const fixed = Number.isFinite(Number(drag.currentFixed)) ? Number(drag.currentFixed).toFixed(0) : "-";
  const targetCount = Array.isArray(drag.snapTargets) ? drag.snapTargets.length : 0;
  return `${drag.wireId}:${drag.segmentIndex} ${drag.orientation} axis ${axis} fixed ${fixed}${drag.moved ? " moved" : ""} / targets ${targetCount}`;
}

function wireSegmentSnapSummary(drag) {
  if (!drag) return "-";
  const snap = drag.lastSnap;
  const steps = ORTHOGONAL_WIRE_SNAP_STEPS.join(",");
  if (!snap) return `default ${ORTHOGONAL_WIRE_SPACING}px / steps ${steps}`;
  const state = snap.snapped
    ? `${snap.source}${snap.spacing ? ` ${snap.spacing}px` : ""}`
    : snap.source || "none";
  const before = Number.isFinite(Number(snap.before)) ? Number(snap.before).toFixed(0) : "-";
  const after = Number.isFinite(Number(snap.after)) ? Number(snap.after).toFixed(0) : "-";
  const target = snap.targetWireId ? ` / target ${snap.targetWireId}:${snap.targetSegmentIndex}` : "";
  const clearance = snap.endpointClearance?.adjusted || drag.endpointClearance?.adjusted ? " / clearance" : "";
  return `${state} ${before}->${after}${target}${clearance}`;
}

function formatRoutePointsForHud(points = []) {
  const list = (points || []).slice(0, 6).map(point => `${roundForUi(point.x)},${roundForUi(point.y)}`);
  const suffix = (points || []).length > list.length ? ` +${(points || []).length - list.length}` : "";
  return `[${list.join(" | ")}${suffix}]`;
}

function polylineIntersectsDevice(points = [], device = null) {
  if (!device || points.length < 2) return false;
  const left = Number(device.x);
  const top = Number(device.y);
  const right = left + Number(device.width);
  const bottom = top + Number(device.height);
  if (![left, top, right, bottom].every(Number.isFinite)) return false;
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1];
    const b = points[index];
    if (a.x === b.x) {
      if (a.x > left && a.x < right && Math.max(a.y, b.y) > top && Math.min(a.y, b.y) < bottom) return true;
    } else if (a.y === b.y) {
      if (a.y > top && a.y < bottom && Math.max(a.x, b.x) > left && Math.min(a.x, b.x) < right) return true;
    }
  }
  return false;
}

function moveDevicesCommand(beforePositions, afterPositions, beforeRouteStates = [], afterRouteStates = []) {
  return {
    protocolDeviceIds:afterPositions.map(item => item.id),
    type: `MoveDevicesCommand (${afterPositions.length})`,
    affectedIds: uniqueItems([
      ...afterPositions.map(item => item.id),
      ...afterRouteStates.map(item => item.id)
    ]),
    undo: bridge => bridge.applyDevicePositions(beforePositions, beforeRouteStates),
    redo: bridge => bridge.applyDevicePositions(afterPositions, afterRouteStates)
  };
}

function resizeCanvasObjectCommand(beforeState, afterState) {
  const id = String(afterState?.id || beforeState?.id || "");
  return {
    type: `ResizeCanvasObjectCommand (${afterState?.kind || beforeState?.kind || "object"})`,
    affectedIds: [id].filter(Boolean),
    undo: bridge => bridge.applyCanvasObjectGeometry(beforeState, { label: "undo resize canvas object" }),
    redo: bridge => bridge.applyCanvasObjectGeometry(afterState, { label: "redo resize canvas object" })
  };
}

function canvasObjectSnapshotCommand(kind, beforeRaw, afterRaw, index = null) {
  const objectKind = canonicalEngineObjectKind(kind);
  const id = String(afterRaw?.id || beforeRaw?.id || "");
  const before = deepClone(beforeRaw);
  const after = deepClone(afterRaw);
  return {
    type: `CanvasObjectSnapshotCommand (${objectKind})`,
    affectedIds: [id].filter(Boolean),
    undo: bridge => bridge.replaceCanvasObjectSceneFromRaw(objectKind, before, {
      index,
      mutateProduction: true,
      select: true,
      label: `undo ${objectKind}`
    }),
    redo: bridge => bridge.replaceCanvasObjectSceneFromRaw(objectKind, after, {
      index,
      mutateProduction: true,
      select: true,
      label: `redo ${objectKind}`
    })
  };
}

function objectInspectorFieldsCommand(objectId, beforeFields, afterFields) {
  const id = String(objectId || "");
  const before = sanitizeObjectInspectorFields(beforeFields);
  const after = sanitizeObjectInspectorFields(afterFields);
  return {
    protocolDeviceIds:[id],
    type: "InspectorObjectFieldsCommand",
    affectedIds: [id],
    undo: bridge => bridge.applyObjectInspectorFields(id, before),
    redo: bridge => bridge.applyObjectInspectorFields(id, after)
  };
}

function lockDeviceCommand(objectId, beforeLocked, afterLocked) {
  const id = String(objectId || "");
  return {
    protocolDeviceIds:[id],
    type: afterLocked ? "LockDeviceCommand" : "UnlockDeviceCommand",
    affectedIds: [id],
    undo: bridge => bridge.applyObjectInspectorFields(id, { locked: Boolean(beforeLocked) }),
    redo: bridge => bridge.applyObjectInspectorFields(id, { locked: Boolean(afterLocked) })
  };
}

function connectorInspectorFieldsCommand(deviceId, beforeStates, afterStates, removedWires = []) {
  const id = String(deviceId || "");
  const before = (beforeStates || []).map(state => ({
    connectorId: String(state?.connectorId || ""),
    fields: sanitizeConnectorInspectorFields(state?.fields || {})
  })).filter(state => state.connectorId);
  const after = (afterStates || []).map(state => ({
    connectorId: String(state?.connectorId || ""),
    fields: sanitizeConnectorInspectorFields(state?.fields || {})
  })).filter(state => state.connectorId);
  const removed = (removedWires || []).map(item => ({
    wireData: deepClone(item?.wireData),
    connectionData: deepClone(item?.connectionData)
  })).filter(item => item.wireData && item.connectionData);
  return {
    type: "InspectorConnectorFieldsCommand",
    affectedIds: uniqueItems([id, ...before.map(item => item.connectorId), ...removed.map(item => item.wireData?.id).filter(Boolean)]),
    undo: bridge => {
      let mutationMs = 0;
      before.forEach(item => {
        mutationMs += bridge.applyConnectorInspectorFields(id, item.connectorId, item.fields, { select: false }).mutationMs || 0;
      });
      removed.forEach(item => {
        mutationMs += bridge.restoreWire(item.wireData, item.connectionData).mutationMs || 0;
      });
      return { mutationMs };
    },
    redo: bridge => {
      let mutationMs = 0;
      after.forEach(item => {
        mutationMs += bridge.applyConnectorInspectorFields(id, item.connectorId, item.fields, { select: false }).mutationMs || 0;
      });
      removed.forEach(item => {
        mutationMs += bridge.removeWire(item.wireData?.id).mutationMs || 0;
      });
      return { mutationMs };
    }
  };
}

function matrixRoutingCommand(deviceId, beforeRoutes, afterRoutes) {
  const id = String(deviceId || "");
  const before = cloneMatrixRoutes(beforeRoutes);
  const after = cloneMatrixRoutes(afterRoutes);
  return {
    type: "MatrixRoutingCommand",
    affectedIds: [id],
    undo: bridge => bridge.applyMatrixRoutes(id, before, { select: false }),
    redo: bridge => bridge.applyMatrixRoutes(id, after, { select: false })
  };
}

function wireInspectorFieldsCommand(wireId, beforeFields, afterFields) {
  const id = String(wireId || "");
  const before = sanitizeWireInspectorFields(beforeFields?.fields || beforeFields);
  const after = sanitizeWireInspectorFields(afterFields?.fields || afterFields);
  return {
    type: "InspectorWireFieldsCommand",
    affectedIds: [id],
    undo: bridge => bridge.applyWireInspectorFields(id, before),
    redo: bridge => bridge.applyWireInspectorFields(id, after)
  };
}

function multiWireInspectorFieldsCommand(beforeStates, afterStates) {
  const before = (beforeStates || []).map(state => ({
    wireId: String(state?.sourceId || state?.wireId || ""),
    fields: sanitizeWireInspectorFields(state?.fields || {})
  })).filter(state => state.wireId);
  const after = (afterStates || []).map(state => ({
    wireId: String(state?.sourceId || state?.wireId || ""),
    fields: sanitizeWireInspectorFields(state?.fields || {})
  })).filter(state => state.wireId);
  return {
    type: `InspectorMultiWireFieldsCommand (${after.length})`,
    affectedIds: uniqueItems(after.map(state => state.wireId)),
    undo: bridge => {
      let mutationMs = 0;
      before.forEach(state => {
        mutationMs += bridge.applyWireInspectorFields(state.wireId, state.fields, { select: false }).mutationMs || 0;
      });
      return { mutationMs };
    },
    redo: bridge => {
      let mutationMs = 0;
      after.forEach(state => {
        mutationMs += bridge.applyWireInspectorFields(state.wireId, state.fields, { select: false }).mutationMs || 0;
      });
      return { mutationMs };
    }
  };
}

function routePointCommand(wireId, beforePoints, afterPoints, beforeState, afterState) {
  if(beforeState && afterState)return wireRouteActionCommand("MoveRoutePointCommand",[beforeState],[afterState]);
  return {
    type: "MoveRoutePointCommand",
    affectedIds: [wireId],
    undo: bridge => bridge.applyRoutePoints(wireId, beforePoints),
    redo: bridge => bridge.applyRoutePoints(wireId, afterPoints)
  };
}

function wireSegmentCommand(wireId, beforePoints, afterPoints, beforeState, afterState) {
  if(beforeState && afterState)return wireRouteActionCommand("MoveWireSegmentCommand",[beforeState],[afterState]);
  return {
    type: "MoveWireSegmentCommand",
    affectedIds: [wireId],
    undo: bridge => bridge.applyRoutePoints(wireId, beforePoints),
    redo: bridge => bridge.applyRoutePoints(wireId, afterPoints)
  };
}

function moveWireEndpointCommand(beforeWire, afterWire, beforeConnection, afterConnection, removedJumpLinks = []) {
  const before = cloneWire(beforeWire);
  const after = cloneWire(afterWire);
  const beforeRaw = deepClone(beforeConnection);
  const afterRaw = deepClone(afterConnection);
  const jumpLinks = dedupeJumpLinkRecords(removedJumpLinks);
  return {
    type: "MoveWireEndpointCommand",
    affectedIds: uniqueItems([after.id, ...jumpLinks.map(item => item.linkData?.id).filter(Boolean)]),
    undo: bridge => {
      let mutationMs = 0;
      const result = bridge.applyWireRewireState(before, beforeRaw);
      mutationMs += result.mutationMs || 0;
      jumpLinks.forEach(item => {
        mutationMs += bridge.restoreJumpLink(item.linkData, item.index).mutationMs || 0;
      });
      return { mutationMs };
    },
    redo: bridge => {
      let mutationMs = 0;
      const result = bridge.applyWireRewireState(after, afterRaw);
      mutationMs += result.mutationMs || 0;
      jumpLinks.forEach(item => {
        mutationMs += bridge.removeJumpLink(item.linkData?.id).mutationMs || 0;
      });
      return { mutationMs };
    },
  };
}

function deviceEditorApplyCommand(payload = {}) {
  const before = deepClone(payload.before || {});
  const after = deepClone(payload.after || {});
  const affectedIds = uniqueItems([
    ...(payload.affectedDeviceIds || []),
    ...(payload.affectedWireIds || [])
  ]);
  return {
    type: "DeviceEditorApplyCommand",
    affectedIds,
    undo: bridge => bridge.applyDeviceEditorSnapshot(before, payload),
    redo: bridge => bridge.applyDeviceEditorSnapshot(after, payload)
  };
}

function wireRouteActionCommand(type, beforeStates, afterStates) {
  const before = beforeStates.map(cloneWireRouteState);
  const after = afterStates.map(cloneWireRouteState);
  return {
    type,
    affectedIds: after.map(state => state.id),
    undo: bridge => applyWireRouteActionStates(bridge, before),
    redo: bridge => applyWireRouteActionStates(bridge, after)
  };
}

function applyWireRouteActionStates(bridge, states) {
  let mutationMs = 0;
  let dirtyStats = null;
  states.forEach(state => {
    const result = bridge.applyWireRouteState(state);
    mutationMs += result.mutationMs || 0;
    dirtyStats = result.dirtyStats || dirtyStats;
  });
  return { mutationMs, dirtyStats };
}

function cloneWireRouteState(state = {}) {
  return {
    id: String(state.id || ""),
    ...(state.manualRoute!==undefined ? {manualRoute:Boolean(state.manualRoute)} : {}),
    ...(state.routeAutomatic!==undefined ? {routeAutomatic:Boolean(state.routeAutomatic)} : {}),
    routeStyle: state.routeStyle || "bezier",
    routePoints: cloneRoutePoints(state.routePoints)
  };
}

function insertedRoutePointIndex(before, after) {
  if (!before || !after || after.routePoints.length <= before.routePoints.length) return -1;
  for (let index = 0; index < after.routePoints.length; index += 1) {
    const beforePoint = before.routePoints[index];
    const afterPoint = after.routePoints[index];
    if (!beforePoint || beforePoint.x !== afterPoint.x || beforePoint.y !== afterPoint.y) return index;
  }
  return after.routePoints.length - 1;
}

function segmentOrientationLabel(a, b) {
  if (!a || !b) return "-";
  if (Math.abs(a.y - b.y) < 0.01) return "horizontal";
  if (Math.abs(a.x - b.x) < 0.01) return "vertical";
  return "curve";
}

function formatPointForHud(point) {
  return Number.isFinite(Number(point?.x)) && Number.isFinite(Number(point?.y))
    ? `${roundForUi(point.x)},${roundForUi(point.y)}`
    : "-";
}

function formatDebugNumber(value) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(3) : "-";
}

function pointDistance(a, b) {
  if (!a || !b) return Infinity;
  return Math.hypot((Number(a.x) || 0) - (Number(b.x) || 0), (Number(a.y) || 0) - (Number(b.y) || 0));
}

function deviceCenter(device = {}) {
  return {
    x: (Number(device.x) || 0) + (Number(device.width) || 0) / 2,
    y: (Number(device.y) || 0) + (Number(device.height) || 0) / 2
  };
}

function dominantAxis(dx = 0, dy = 0) {
  return Math.abs(Number(dx) || 0) >= Math.abs(Number(dy) || 0) ? "x" : "y";
}

function pointTotal(total, state) {
  return total + (state?.routePoints?.length || 0);
}

function createDevicesCommand(deviceList = [], firstIndex = null) {
  const rawDevices = (deviceList || []).map(deepClone).filter(Boolean);
  const ids = rawDevices
    .map(device => {
      if (device?.__engineObjectKind) return String(device.data?.id || device.objectData?.id || "");
      return String(device?.instanceId || device?.id || "");
    })
    .filter(Boolean);
  return {
    protocolDeviceIds:ids,
    type: rawDevices.length === 1 ? "CreateDeviceCommand" : `CreateDevicesCommand (${rawDevices.length})`,
    affectedIds: ids,
    undo: bridge => {
      let mutationMs = 0;
      ids.slice().reverse().forEach(id => {
        const result = bridge.removeCreatedDevice(id);
        mutationMs += result.mutationMs || 0;
      });
      return { mutationMs };
    },
    redo: bridge => {
      let mutationMs = 0;
      const restored = [];
      rawDevices.forEach((rawDevice, offset) => {
        const index = Number.isInteger(firstIndex) ? firstIndex + offset : null;
        const result = bridge.restoreCreatedDevice(rawDevice, index, { select: false });
        mutationMs += result.mutationMs || 0;
        if (result.device) restored.push(result.device);
      });
      if (restored.length === 1) bridge.scene.selectOnly(restored[0].id);
      else if (restored.length > 1) bridge.scene.selectMany(restored.map(device => device.id));
      bridge.updateSelectionHud();
      return { mutationMs };
    }
  };
}

function createJumpNodeCommand(jumpNodeData, index = null) {
  const payload = deepClone(jumpNodeData);
  const id = String(payload?.id || "");
  return {
    type: "CreateJumpNodeCommand",
    affectedIds: [id].filter(Boolean),
    undo: bridge => bridge.removeCreatedDevice(id),
    redo: bridge => bridge.restoreCreatedJumpNode(payload, index, { select: true })
  };
}

function createJumpLinkCommand(linkData, index = null) {
  const payload = deepClone(linkData);
  return {
    type: "CreateJumpLinkCommand",
    affectedIds: [payload?.id, payload?.outputJumpId, payload?.inputJumpId].filter(Boolean),
    undo: bridge => bridge.removeJumpLink(payload.id),
    redo: bridge => bridge.restoreJumpLink(payload, index)
  };
}

function deleteJumpLinkCommand(linkData, index = null) {
  const payload = deepClone(linkData);
  return {
    type: "DeleteJumpLinkCommand",
    affectedIds: [payload?.id, payload?.outputJumpId, payload?.inputJumpId].filter(Boolean),
    undo: bridge => bridge.restoreJumpLink(payload, index),
    redo: bridge => bridge.removeJumpLink(payload.id)
  };
}

function createWireCommand(wireData, connectionData) {
  return {
    type: "CreateWireCommand",
    affectedIds: [wireData?.id].filter(Boolean),
    undo: bridge => bridge.removeWire(wireData.id),
    redo: bridge => bridge.restoreWire(wireData, connectionData)
  };
}

function jumpAttachmentCommand(before, after) {
  return {
    type: "JumpAttachmentCommand",
    affectedIds: after.map(item => item.id),
    undo: bridge => bridge.applyJumpAttachmentSnapshot(before, { notify: false }),
    redo: bridge => bridge.applyJumpAttachmentSnapshot(after, { notify: false })
  };
}

function withJumpAttachments(command, before, after) {
  const undo = command.undo;
  const redo = command.redo;
  return {
    ...command,
    undo: bridge => {
      const result = undo(bridge);
      bridge.applyJumpAttachmentSnapshot(before, { notify: false });
      return result;
    },
    redo: bridge => {
      const result = redo(bridge);
      bridge.applyJumpAttachmentSnapshot(after, { notify: false });
      return result;
    }
  };
}

function createWiresCommand(wireData = [], connectionData = []) {
  const wires = wireData.map(wire => deepClone(wire));
  const connections = connectionData.map(connection => deepClone(connection));
  return {
    type: "CreateLedProcessorWiresCommand",
    affectedIds: wires.map(wire => wire?.id).filter(Boolean),
    undo: bridge => wires.map(wire => bridge.removeWire(wire.id)),
    redo: bridge => wires.map((wire, index) => bridge.restoreWire(wire, connections[index]))
  };
}

function deleteWiresCommand(deleted = []) {
  const items = (deleted || []).map(item => ({
    wireData: deepClone(item?.wireData),
    connectionData: deepClone(item?.connectionData),
    jumpLinks: cloneJumpLinkRecords(item?.jumpLinks || [])
  })).filter(item => item.wireData && item.connectionData);
  return {
    type: `DeleteWireCommand (${items.length})`,
    affectedIds: uniqueItems([
      ...items.map(item => item.wireData?.id).filter(Boolean),
      ...items.flatMap(item => item.jumpLinks.map(link => link.linkData?.id).filter(Boolean))
    ]),
    undo: bridge => {
      let mutationMs = 0;
      items.forEach(item => {
        const result = bridge.restoreWire(item.wireData, item.connectionData);
        mutationMs += result.mutationMs || 0;
      });
      items.flatMap(item => item.jumpLinks).forEach(link => {
        mutationMs += bridge.restoreJumpLink(link.linkData, link.index).mutationMs || 0;
      });
      return { mutationMs };
    },
    redo: bridge => {
      let mutationMs = 0;
      items.forEach(item => {
        const result = bridge.removeWire(item.wireData?.id);
        mutationMs += result.mutationMs || 0;
      });
      return { mutationMs };
    }
  };
}

function deleteDevicesCommand(deletedDevices = [], deletedWires = [], selectionBefore = {}) {
  const devices = (deletedDevices || [])
    .map(item => ({
      engineId: String(item?.engineId || item?.deviceData?.instanceId || item?.deviceData?.id || ""),
      index: Number.isInteger(item?.index) ? item.index : null,
      deviceData: deepClone(item?.deviceData),
      jumpLinks: cloneJumpLinkRecords(item?.jumpLinks || [])
    }))
    .filter(item => item.engineId && item.deviceData);
  const wires = (deletedWires || [])
    .map(item => ({
      wireData: deepClone(item?.wireData),
      connectionData: deepClone(item?.connectionData),
      jumpLinks: cloneJumpLinkRecords(item?.jumpLinks || [])
    }))
    .filter(item => item.wireData && item.connectionData);
  const jumpLinks = dedupeJumpLinkRecords([
    ...wires.flatMap(item => item.jumpLinks),
    ...devices.flatMap(item => item.jumpLinks)
  ]);
  const restoredSelection = deepClone(selectionBefore || {});
  return {
    protocolDeviceIds:devices.map(item => item.engineId),
    type: `DeleteDevicesCommand (${devices.length})`,
    affectedIds: uniqueItems([
      ...devices.map(item => item.engineId),
      ...wires.map(item => item.wireData?.id).filter(Boolean),
      ...jumpLinks.map(item => item.linkData?.id).filter(Boolean)
    ]),
    undo: bridge => {
      let mutationMs = 0;
      devices
        .slice()
        .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
        .forEach(item => {
          const result = bridge.restoreCreatedDevice(item.deviceData, item.index, { select: false, recordMetric: false });
          mutationMs += result.mutationMs || 0;
        });
      wires.forEach(item => {
        const result = bridge.restoreWire(item.wireData, item.connectionData);
        mutationMs += result.mutationMs || 0;
      });
      jumpLinks.forEach(item => {
        mutationMs += bridge.restoreJumpLink(item.linkData, item.index).mutationMs || 0;
      });
      bridge.restoreEngineSelection(restoredSelection);
      return { mutationMs };
    },
    redo: bridge => {
      let mutationMs = 0;
      wires.forEach(item => {
        const result = bridge.removeWire(item.wireData?.id);
        mutationMs += result.mutationMs || 0;
      });
      devices
        .slice()
        .sort((a, b) => (b.index ?? 0) - (a.index ?? 0))
        .forEach(item => {
          const result = bridge.removeCreatedDevice(item.engineId);
          mutationMs += result.mutationMs || 0;
        });
      bridge.scene.clearSelection();
      return { mutationMs };
    }
  };
}

function deleteRackInstancesCommand(deletedRacks = [], deletedDevices = [], deletedWires = [], selectionBefore = {}) {
  const racks = (deletedRacks || [])
    .map(item => ({
      index: Number.isInteger(item?.index) ? item.index : null,
      rackData: deepClone(item?.rackData)
    }))
    .filter(item => item.rackData?.id);
  const baseCommand = deleteDevicesCommand(deletedDevices, deletedWires, selectionBefore);
  return {
    type: `DeleteRackInstancesCommand (${racks.length})`,
    affectedIds: uniqueItems([
      ...racks.map(item => item.rackData?.id),
      ...(baseCommand.affectedIds || [])
    ].filter(Boolean)),
    undo: bridge => {
      let mutationMs = 0;
      racks
        .slice()
        .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
        .forEach(item => {
          const result = bridge.mutations?.restoreRackRecord(item.rackData, item.index) || {};
          mutationMs += result.mutationMs || 0;
        });
      const result = baseCommand.undo(bridge) || {};
      mutationMs += result.mutationMs || 0;
      bridge.updateRackBuilderDebugHud?.("undo rack delete");
      return { mutationMs };
    },
    redo: bridge => {
      let mutationMs = 0;
      const result = baseCommand.redo(bridge) || {};
      mutationMs += result.mutationMs || 0;
      racks
        .slice()
        .sort((a, b) => (b.index ?? 0) - (a.index ?? 0))
        .forEach(item => {
          const result = bridge.mutations?.removeRackRecord(item.rackData?.id) || {};
          mutationMs += result.mutationMs || 0;
        });
      bridge.updateRackBuilderDebugHud?.("redo rack delete");
      return { mutationMs };
    }
  };
}

function consumeEngineShortcut(event) {
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation?.();
}

function isEngineCanvasShortcut(event) {
  if (!event) return false;
  const key = String(event.key || "").toLowerCase();
  return key === "delete"
    || key === "backspace"
    || key === "escape"
    || (!event.metaKey && !event.ctrlKey && !event.altKey && ["arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key))
    || (!event.metaKey && !event.ctrlKey && !event.altKey && key === "j")
    || ((event.metaKey || event.ctrlKey) && (key === "z" || key === "y"));
}

function isEditableEventTarget(target = document.activeElement) {
  if (!target) return false;
  const tag = String(target.tagName || "").toUpperCase();
  return ["INPUT", "TEXTAREA", "SELECT"].includes(tag)
    || target.isContentEditable
    || Boolean(target.closest?.("[contenteditable='true'], .inline-editor, [role='textbox']"));
}

function cloneCamera(camera = {}) {
  return {
    x: Number(camera.x) || 0,
    y: Number(camera.y) || 0,
    zoom: Number(camera.zoom) || 1
  };
}

function sameCamera(a, b) {
  return Math.abs((a?.x || 0) - (b?.x || 0)) < 0.0001
    && Math.abs((a?.y || 0) - (b?.y || 0)) < 0.0001
    && Math.abs((a?.zoom || 1) - (b?.zoom || 1)) < 0.000001;
}

function commandTargetMs(command) {
  const type = String(command?.type || "");
  if (type.includes("MoveRoutePoint")) return 100;
  if (type.includes("JumpLink") || type.includes("JumpNode")) return 100;
  if (type.includes("CreateWire") || type.includes("DeleteWire")) return 300;
  if (type.includes("CreateDevice")) return 300;
  if (type.includes("LockDevice") || type.includes("UnlockDevice")) return 100;
  if (type.includes("DeleteRackInstances")) return 300;
  if (type.includes("DeleteDevices")) {
    const count = Number(command?.affectedIds?.length) || 1;
    return count > 1 ? 300 : 100;
  }
  if (type.includes("MoveDevices")) {
    const count = Number(command?.affectedIds?.length) || 1;
    return count > 1 ? 300 : 100;
  }
  return 300;
}

function deepClone(value) {
  return cloneHistoryValue(value);
}

function cloneJumpLinkRecords(records = []) {
  return (records || [])
    .map(item => ({
      linkData: deepClone(item?.linkData),
      index: Number.isInteger(item?.index) ? item.index : null
    }))
    .filter(item => item.linkData?.id);
}

function dedupeJumpLinkRecords(records = []) {
  const seen = new Set();
  const output = [];
  cloneJumpLinkRecords(records).forEach(item => {
    const id = String(item.linkData?.id || "");
    if (!id || seen.has(id)) return;
    seen.add(id);
    output.push(item);
  });
  return output;
}

function formatPlacementNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "-";
  if (Math.abs(number) >= 1000) return number.toFixed(0);
  if (Math.abs(number) >= 100) return number.toFixed(1);
  return number.toFixed(2);
}

function projectDevicesEntryCount(projectData) {
  return projectDeviceRowsFromProject(projectData).length;
}

function projectDeviceRowsFromProject(projectData) {
  const root = projectData?.state || projectData?.project || projectData || {};
  return (Array.isArray(root.devices) ? root.devices : []).filter(projectDeviceInstanceEligible);
}

function projectDeviceInstanceEligible(instance) {
  return Boolean(instance && (instance.instanceId || instance.id) && !instance.rackId);
}

function sceneProjectDeviceCount(scene) {
  return (Array.isArray(scene?.devices) ? scene.devices : [])
    .filter(device => !device?.rackId && placementRectForDevice(device))
    .length;
}

function placementDiagnosticsForCommand(devices = [], placement = {}, action = "placement") {
  const summary = placement?.summary || {};
  return {
    feature: DEVICE_PLACEMENT_FEATURE_LABEL,
    action,
    placementMode: summary.placementMode || action,
    duplicateOverlapExceptionActive: Boolean(summary.duplicateOverlapExceptionActive),
    duplicateSourceId: summary.duplicateSourceId || "",
    movingIds: (devices || []).map(device => String(device?.id || "")).filter(Boolean),
    initialOverlapIds: summary.initialOverlapIds || [],
    initialOverlapArea: summary.initialOverlapArea || 0,
    rawDx: 0,
    rawDy: 0,
    snappedDx: Number(placement?.dx) || 0,
    snappedDy: Number(placement?.dy) || 0,
    finalDx: Number(placement?.dx) || 0,
    finalDy: Number(placement?.dy) || 0,
    candidateCount: summary.candidateCount || 0,
    collidingIds: summary.collidingIds || [],
    collisionCount: summary.collisionCount || 0,
    overlapAmount: summary.overlapAmount || 0,
    allowedOverlap: summary.allowedOverlap || 0,
    currentOverlapArea: summary.currentOverlapArea ?? summary.overlapAmount ?? 0,
    candidateOverlapArea: summary.candidateOverlapArea ?? summary.overlapAmount ?? 0,
    movementReducingOverlap: Boolean(summary.movementReducingOverlap),
    snapActive: false,
    snapRejected: false,
    searchAttempts: Number(placement?.attempts) || 0
  };
}

function applyPlacementDeltaToRawDevice(deviceData, dx = 0, dy = 0) {
  if (!deviceData || (!dx && !dy)) return;
  if (Number.isFinite(Number(deviceData.x))) deviceData.x = Number(deviceData.x) + dx;
  if (Number.isFinite(Number(deviceData.y))) deviceData.y = Number(deviceData.y) + dy;
  if (deviceData.data) applyPlacementDeltaToRawDevice(deviceData.data, dx, dy);
  if (deviceData.objectData) applyPlacementDeltaToRawDevice(deviceData.objectData, dx, dy);
}

function sceneObjectUndoPayload(kind, objectData) {
  if (!objectData) return null;
  return {
    __engineObjectKind: canonicalEngineObjectKind(kind),
    data: deepClone(objectData)
  };
}

function jumpNodeUndoPayload(jumpNodeData) {
  if (!jumpNodeData) return null;
  return {
    __engineJumpNode: true,
    data: deepClone(jumpNodeData)
  };
}

function cloneWire(wire) {
  return wire ? {
    id: wire.id,
    sourceKind: wire.sourceKind,
    sourceId: wire.sourceId,
    rackId: wire.rackId || "",
    internalRackWire: Boolean(wire.internalRackWire),
    selectable: wire.selectable === false ? false : true,
    fromDeviceId: wire.fromDeviceId,
    toDeviceId: wire.toDeviceId,
    fromSurfaceId: wire.fromSurfaceId,
    toSurfaceId: wire.toSurfaceId,
    fromConnectorId: wire.fromConnectorId,
    toConnectorId: wire.toConnectorId,
    fromAnchorId: wire.fromAnchorId || "",
    toAnchorId: wire.toAnchorId || "",
    fromRackId: wire.fromRackId || "",
    toRackId: wire.toRackId || "",
    fromPatchPanelId: wire.fromPatchPanelId || "",
    toPatchPanelId: wire.toPatchPanelId || "",
    fromPatchPortId: wire.fromPatchPortId || "",
    toPatchPortId: wire.toPatchPortId || "",
    fromSide: wire.fromSide,
    toSide: wire.toSide,
    fromPortIndex: wire.fromPortIndex,
    toPortIndex: wire.toPortIndex,
    routeStyle: wire.routeStyle,
    routePoints: cloneRoutePoints(wire.routePoints),
    manualRoute: Boolean(wire.manualRoute),
    routeAutomatic: Boolean(wire.routeAutomatic),
    loomId: wire.loomId || "",
    loomEntrySide: wire.loomEntrySide || "",
    loomEntryRoutePoints: cloneRoutePoints(wire.loomEntryRoutePoints),
    loomExitRoutePoints: cloneRoutePoints(wire.loomExitRoutePoints),
    fromUsesRealConnector: wire.fromUsesRealConnector,
    toUsesRealConnector: wire.toUsesRealConnector,
    usesRealConnectorEndpoints: wire.usesRealConnectorEndpoints,
    hasFallbackEndpoint: wire.hasFallbackEndpoint,
    color: wire.color,
    colorSegments: Array.isArray(wire.colorSegments) ? wire.colorSegments.slice() : [],
    label: wire.label,
    cableType: wire.cableType,
    cableAssembly: wire.cableAssembly ? deepClone(wire.cableAssembly) : null,
    fiberMode: wire.fiberMode,
    length: wire.length,
    cableNumber: wire.cableNumber,
    loom: wire.loom,
    notes: wire.notes,
    hideLabel: Boolean(wire.hideLabel),
  } : null;
}

function captureDevicePosition(device) {
  return device ? {
    id: device.id,
    x: Number(device.x) || 0,
    y: Number(device.y) || 0
  } : null;
}

function engineInspectorPositionForDevice(device) {
  if (!device) return null;
  const x = Number(device.x) || 0;
  const y = Number(device.y) || 0;
  if (device.kind === "jump") {
    return {
      x: x + (Number(device.width) || 0) / 2,
      y: y + (Number(device.height) || 0) / 2
    };
  }
  if (device.kind === "comment") {
    const box = device.visual?.box;
    return {
      x: x + (Number(box?.x) || 0),
      y: y + (Number(box?.y) || 0)
    };
  }
  return { x, y };
}

function sanitizeObjectInspectorFields(fields = {}) {
  const allowed = new Set(["name", "label", "notes", "mpoHarnessLength", "locked", "powerWatts", "powerUnit", "showInternalWiring", "showInternalMatrixRouting", "selectedProjectorLensId"]);
  const sanitized = {};
  Object.entries(fields || {}).forEach(([key, value]) => {
    if (!allowed.has(key)) return;
    if (["locked", "showInternalWiring", "showInternalMatrixRouting"].includes(key)) sanitized[key] = Boolean(value);
    else if (key === "powerWatts") {
      const numeric = Number(value);
      if (Number.isFinite(numeric)) sanitized[key] = numeric;
    } else sanitized[key] = String(value ?? "");
  });
  return sanitized;
}

function objectInspectorPatchOnlyInternalMatrixRouting(fields = {}) {
  const keys = Object.keys(fields || {});
  return keys.length === 1 && keys[0] === "showInternalMatrixRouting";
}

function captureObjectInspectorFields(device, fields = {}) {
  const keys = Object.keys(sanitizeObjectInspectorFields(fields));
  const captured = {};
  keys.forEach(key => {
    if (key === "name" || key === "label") captured[key] = device.stageboxIdentity?.assemblyName || device.label || device.visual?.displayName || "";
    else captured[key] = device[key] ?? "";
  });
  return captured;
}

function applyObjectFieldsToSceneDevice(device, fields = {}) {
  const sanitized = sanitizeObjectInspectorFields(fields);
  if (sanitized.selectedProjectorLensId !== undefined) {
    const resolved = resolveProjectorLens(device.visual, sanitized);
    device.selectedProjectorLensId = resolved.selectedProjectorLensId;
    device.visual = { ...device.visual, ...resolved };
  }
  if (sanitized.name !== undefined || sanitized.label !== undefined) {
    const nextName = sanitized.name ?? sanitized.label;
    if (device.stageboxIdentity) {
      const identity = device.stageboxIdentity;
      identity.assemblyName = String(nextName || identity.assemblyName || device.id);
      device.label = `${identity.assemblyName} / ${identity.endName}`;
    } else device.label = String(nextName || device.label || device.id);
    device.visual = {
      ...(device.visual || {}),
      displayName: device.label
    };
    if (isJumpNodeDevice(device)) {
      (device.connectors || []).forEach(connector => {
        if (connector.id === JUMP_NODE_CONNECTOR_ID) connector.label = device.label;
      });
    }
    device.labelMapped = true;
  }
  if (sanitized.notes !== undefined) device.notes = sanitized.notes;
  if (sanitized.mpoHarnessLength !== undefined) device.mpoHarnessLength = sanitized.mpoHarnessLength;
  if (sanitized.locked !== undefined) device.locked = sanitized.locked;
  if (sanitized.powerWatts !== undefined) device.powerWatts = sanitized.powerWatts;
  if (sanitized.powerUnit !== undefined) device.powerUnit = sanitized.powerUnit;
  if (sanitized.showInternalWiring !== undefined) device.showInternalWiring = sanitized.showInternalWiring;
  if (sanitized.showInternalMatrixRouting !== undefined) device.showInternalMatrixRouting = sanitized.showInternalMatrixRouting;
}

function sanitizeConnectorInspectorFields(fields = {}) {
  const allowed = new Set([
    "nameText",
    "nameCustom",
    "customText",
    "resolutionFrameRate",
    "nameTextCaption",
    "resolutionFrameRateCaption",
    "customTextCaption",
    "installedModuleType",
    "installedModuleId",
    "installedModuleName",
    "installedModuleActiveType",
    "installedModuleEffectiveType",
    "installedModuleFiberMode",
    "installedModuleFiberFamily",
    "fiberMode",
    "customColor",
    "effectiveType",
    "displayLabel",
    "label",
    "color",
    "fiberFamily",
    "coaxConnectorFamily"
  ]);
  const sanitized = {};
  Object.entries(fields || {}).forEach(([key, value]) => {
    if (key === "mpoPhysical" || key === "fiberCapability") {
      sanitized[key] = deepClone(value);
      return;
    }
    if (["installedModule", "module", "transceiverModule", "moduleCapabilities", "cageCapabilities"].includes(key)) {
      sanitized[key] = value && typeof value === "object" ? deepClone(value) : null;
      return;
    }
    if (/^(?:module|transceiverModule)(?:Type|Id|Name|ActiveType|EffectiveType|FiberMode)$/.test(key)) {
      sanitized[key] = String(value ?? "");
      return;
    }
    if (!allowed.has(key)) return;
    if (key === "colorSegments") return;
    if (key === "nameCustom") {
      sanitized[key] = value === true || value === "true";
      return;
    }
    sanitized[key] = String(value ?? "");
  });
  if (Array.isArray(fields.colorSegments)) sanitized.colorSegments = fields.colorSegments.map(color => String(color || "")).filter(Boolean);
  return sanitized;
}

function normalizeConnectorInspectorPatch(connector, fields = {}, { installModule = true } = {}) {
  let patch = sanitizeConnectorInspectorFields(fields);
  if (fields.mpoPhysical !== undefined) {
    const merged = { ...connector, ...patch, ...(fields.fiberMode !== undefined ? { fiberModeInferred: false } : {}) };
    const check = mpoConnectorCheck(merged, patch.mpoPhysical);
    if (installModule && !check.valid) throw new Error(check.reason);
    if (fields.fiberMode !== undefined) patch.color = engineConnectorColor(merged);
    return patch;
  }
  if (installModule && fields.transceiverConfiguration !== undefined) {
    patch = transceiverConfigurationPatch(connector, fields.transceiverConfiguration) || {};
    if (!Object.keys(patch).length) return patch;
  } else if (installModule && fields.installedModuleType !== undefined && isEngineCageConnector(connector)) {
    patch = { ...patch, ...transceiverModulePatch(connector, fields.installedModuleType) };
  }
  if (fields.fiberMode !== undefined) patch.fiberMode = String(fields.fiberMode || ENGINE_DEFAULT_FIBER_MODE);
  const merged = { ...connector, ...patch };
  const moduleDetails = installedModuleDetailsForEngine(merged);
  const effectiveType = effectiveConnectorTypeForEngine(merged);
  patch.effectiveType = effectiveType || "";
  patch.installedModuleEffectiveType = moduleDetails.effectiveType || patch.installedModuleEffectiveType || "";
  patch.installedModuleFiberMode = moduleDetails.fiberMode || patch.installedModuleFiberMode || "";
  patch.installedModuleFiberFamily = moduleDetails.fiberFamily || patch.installedModuleFiberFamily || "";
  patch.fiberMode = engineConnectorFiberMode(merged) || patch.fiberMode || "";
  patch.fiberFamily = engineConnectorFiberFamily(merged) || "";
  patch.displayLabel = engineConnectorDisplayLabel(merged, patch.nameText || connector.nameText || effectiveType || connector.type || "");
  patch.label = patch.nameText || connector.nameText || patch.displayLabel || connector.label || "";
  patch.color = engineConnectorColor(merged);
  patch.colorSegments = engineConnectorColorSegments(merged) || [];
  return patch;
}

function connectorIdsForInspectorEdit(connector, fields = {}, getConnector) {
  const ids = [String(connector?.id || "")].filter(Boolean);
  const pairId = connector?.pairedConnectorId;
  if ((fields.installedModuleType !== undefined || fields.transceiverConfiguration !== undefined)
    && pairId && isEngineCageConnector(getConnector(pairId))) ids.push(String(pairId));
  return uniqueItems(ids);
}

function captureConnectorInspectorFields(connector, requestedFields = {}) {
  if (!connector?.id) return null;
  const keys = new Set(Object.keys(normalizeConnectorInspectorPatch(connector, requestedFields)));
  if (requestedFields.installedModuleType !== undefined) {
    [
      "installedModuleType",
      "installedModuleId",
      "installedModuleName",
      "installedModuleActiveType",
      "installedModuleEffectiveType",
      "installedModuleFiberMode",
      "installedModuleFiberFamily",
      "fiberMode",
      "effectiveType",
      "displayLabel",
      "label",
      "color",
      "fiberFamily"
    ].forEach(key => keys.add(key));
  }
  const fields = {};
  keys.forEach(key => {
    if (key === "colorSegments") fields[key] = Array.isArray(connector.colorSegments) ? connector.colorSegments.slice() : [];
    else if (key === "mpoPhysical" || key === "fiberCapability") fields[key] = connector[key] === undefined ? null : deepClone(connector[key]);
    else if (["installedModule", "module", "transceiverModule", "moduleCapabilities", "cageCapabilities"].includes(key)) {
      fields[key] = connector[key] ? deepClone(connector[key]) : null;
    } else if (key === "fiberMode" && requestedFields.mpoPhysical !== undefined && connector.fiberModeInferred) fields[key] = "";
    else fields[key] = connector[key] ?? "";
  });
  return { connectorId: connector.id, fields };
}

function connectorInspectorStatesChanged(beforeStates = [], afterStates = []) {
  if (beforeStates.length !== afterStates.length) return true;
  return beforeStates.some(before => {
    const after = afterStates.find(item => item.connectorId === before.connectorId);
    return !after || inspectorFieldsChanged(before.fields, after.fields);
  });
}

function sanitizeWireInspectorFields(fields = {}) {
  const allowed = new Set(["label", "length", "notes", "loom", "cableNumber", "hideLabel", "fiberMode", "cableType", "customColor"]);
  const sanitized = {};
  Object.entries(fields || {}).forEach(([key, value]) => {
    if (!allowed.has(key)) return;
    if (key === "hideLabel") sanitized[key] = Boolean(value);
    else sanitized[key] = String(value ?? "");
  });
  return sanitized;
}

function captureWireInspectorFields(wire, fields = {}) {
  if (!wire?.id) return null;
  const keys = Object.keys(sanitizeWireInspectorFields(fields));
  const captured = {};
  keys.forEach(key => {
    captured[key] = key === "hideLabel" ? Boolean(wire.hideLabel) : String(wire[key] ?? "");
  });
  return { wireId: wire.id, sourceId: wire.sourceId || wire.id, fields: captured };
}

function inspectorFieldsChanged(before = {}, after = {}) {
  const beforeKeys = Object.keys(before || {});
  const afterKeys = Object.keys(after || {});
  if (beforeKeys.length !== afterKeys.length) return true;
  return afterKeys.some(key => {
    const a = before?.[key];
    const b = after?.[key];
    if (a && typeof a === "object" || b && typeof b === "object") return JSON.stringify(a) !== JSON.stringify(b);
    return a !== b;
  });
}

function rewirePreviewRoute(originalWire, from, to, detachedSide) {
  if (originalWire?.routeStyle !== "orthogonal") {
    return {
      routeStyle: originalWire?.routeStyle || "bezier",
      routePoints: cloneRoutePoints(originalWire?.routePoints),
    };
  }
  const full = orthogonalWirePoints({
    from,
    to,
    routePoints: cloneRoutePoints(originalWire.routePoints),
    fromMoved: detachedSide === "from",
    toMoved: detachedSide === "to",
  });
  return {
    routeStyle: "orthogonal",
    routePoints: full.slice(1, -1),
  };
}

function formatDebugScreenRect(rect) {
  if (!rect) return "-";
  const x = Number(rect.x);
  const y = Number(rect.y);
  const width = Number(rect.width);
  const height = Number(rect.height);
  if (![x, y, width, height].every(Number.isFinite)) return "-";
  return `${x.toFixed(1)}, ${y.toFixed(1)}, ${width.toFixed(1)} x ${height.toFixed(1)}`;
}

function formatDebugScreenPoint(point) {
  if (!point) return "-";
  const x = Number(point.x);
  const y = Number(point.y);
  if (![x, y].every(Number.isFinite)) return "-";
  return `${x.toFixed(1)}, ${y.toFixed(1)}`;
}

function emptyHoverState() {
  return {
    device: null,
    connector: null,
    wire: null,
    routePoint: null,
    infoBox: null,
    loom: null,
    screenPoint: null,
    candidateCount: 0,
    hitMs: 0
  };
}

function jumpHoverDiagnostics(overrides = {}) {
  return {
    idleHoverOwner: "none",
    jumpBodyHit: false,
    jumpBodyHitId: "",
    connectorHoverSuppressedByJump: false,
    wireHoverSuppressedByJump: false,
    pairedPortalRevealedByHover: false,
    ...overrides
  };
}

function jumpActionDiagnostics(overrides = {}) {
  return {
    jumpToPairButtonClickCount: 0,
    jumpToPairHandlerCount: 0,
    jumpToPairFrom: "",
    jumpToPairTo: "",
    cameraBefore: null,
    cameraAfter: null,
    playWireButtonClickCount: 0,
    playWireHandlerCount: 0,
    playWireStartingWire: "",
    playWireResolvedSteps: [],
    playWireActive: false,
    ...overrides
  };
}

function isAdditiveSelectionModifier(event) {
  return Boolean(event?.shiftKey || event?.metaKey || event?.ctrlKey);
}

function cloneRoutePoints(points = []) {
  return (points || []).map(point => ({ ...(point.id ? { id: point.id } : {}), x: Number(point.x) || 0, y: Number(point.y) || 0 }));
}

function captureWireRouteStates(scene, wireIds = []) {
  return uniqueItems(wireIds).map(wireId => {
    const wire = scene.getWire(wireId);
    if (!wire || wire.stageboxAssemblyId || isEngineInternalRackWire(wire)) return null;
    return {
      id: wire.id,
      routeStyle: wire.routeStyle || (wire.routePoints?.length ? "custom" : "bezier"),
      routePoints: cloneRoutePoints(wire.routePoints)
    };
  }).filter(Boolean);
}

function isEngineInternalRackWire(wire) {
  return Boolean(wire?.internalRackWire || wire?.sourceKind === "rackInternalConnection");
}

function internalRackWireConnectionMarker(wire) {
  return {
    __engineInternalRackWire: true,
    id: String(wire?.id || ""),
    rackId: String(wire?.rackId || "")
  };
}

function normalizeRoutePointsForBridge(points = []) {
  return (points || [])
    .map(point => ({ x: Number(point?.x), y: Number(point?.y) }))
    .filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
}

function endpointLabel(scene, deviceId, connectorId) {
  const device = scene.getDevice(deviceId);
  const connector = scene.getConnector(deviceId, connectorId);
  return [
    device?.label || device?.sourceId || deviceId || "-",
    connector?.label || connector?.type || connectorId || "-"
  ].filter(Boolean).join(" - ");
}

function playbackStepSummary(step = {}) {
  if (!step || typeof step !== "object") return { type: "unknown" };
  if (step.type === "stagebox") {
    const { type, part, channelId, trunkId } = step;
    return { type, part, channelId, trunkId };
  }
  if (step.type === "qsfp-breakout-channel") {
    const { type, assemblyId, branchId, channelId } = step;
    return { type, assemblyId, branchId, channelId };
  }
  if (step.type === "teleport") {
    return {
      type: "teleport",
      fromJumpId: String(step.fromJumpId || ""),
      toJumpId: String(step.toJumpId || ""),
      jumpLinkId: String(step.jumpLinkId || "")
    };
  }
  if (step.type === "jump-link") {
    return {
      type: "jump-link",
      jumpLinkId: String(step.jumpLinkId || ""),
      fromJumpId: String(step.fromJumpId || ""),
      toJumpId: String(step.toJumpId || "")
    };
  }
  return {
    type: "wire",
    wireId: String(step.wireId || step.id || ""),
    reverse: Boolean(step.reverse)
  };
}

function playbackPathLabel(step = {}) {
  if (step.type === "qsfp-breakout-channel") return step.id;
  if (step.type === "stagebox") return `stagebox:${step.trunkId}:${step.channelId}:${step.part}`;
  if (step.type === "teleport") return `teleport:${step.fromJumpId}>${step.toJumpId}`;
  if (step.type === "jump-link") return `jump-link:${step.jumpLinkId}:${step.fromJumpId}>${step.toJumpId}`;
  return `wire:${step.wireId}:${step.reverse ? "r" : "f"}`;
}

function detailsMarkup(rows) {
  return `<dl class="engine-bridge-details">${
    rows.map(([key, value]) => `<dt>${escapeHtml(key)}</dt><dd>${escapeHtml(String(value ?? "-"))}</dd>`).join("")
  }</dl>`;
}

function connectorFieldInputsMarkup(connector) {
  const fields = engineConnectorInfoFields(connector);
  const profile=multibandSignal(connector), family=groupedCoaxMetadata(connector)?.connectorFamily;
  const coax=profile?.connectorFamilies ? `<label class="engine-bridge-field"><span>Grouped Coax Connectors</span><select data-engine-connector-field="coaxConnectorFamily">${profile.connectorFamilies.map(f=>`<option value="${f}" ${f===family?"selected":""}>${profile.bands.length} x ${f.toUpperCase()}</option>`).join("")}</select></label>` : "";
  if (!fields.length) return coax;
  return `
    ${coax}
    <section class="engine-bridge-field-section">
      <h4 class="engine-bridge-field-heading">Fields</h4>
      ${fields.map(field => `
        <div class="engine-bridge-field">
          <label>
            <span>Name</span>
            <input type="text" data-engine-connector-caption="${escapeHtml(connectorCaptionKey(field.field))}" value="${escapeHtml(field.title)}" autocomplete="off" />
          </label>
          <label>
            <span>Text</span>
            <input type="text" data-engine-connector-field="${escapeHtml(field.field)}" value="${escapeHtml(field.value ?? field.text ?? "")}" autocomplete="off" />
          </label>
        </div>
      `).join("")}
    </section>
  `;
}

function connectorCaptionKey(field = "") {
  if (field === "nameText") return "nameTextCaption";
  if (field === "resolutionFrameRate") return "resolutionFrameRateCaption";
  if (field === "customText") return "customTextCaption";
  return "";
}

function bindConnectorFieldInputs(bridge, root, deviceId, connectorId) {
  root?.querySelectorAll?.("[data-engine-connector-field], [data-engine-connector-caption]")?.forEach(input => {
    let committedValue = input.value;
    const commit = () => {
      const field = input.dataset.engineConnectorField || input.dataset.engineConnectorCaption || "";
      if (!field || input.value === committedValue) return;
      const patch = { [field]: input.value };
      if (field === "nameText") patch.nameCustom = true;
      try { bridge.commitConnectorInspectorFields(deviceId, connectorId, patch); }
      finally {
        const device = bridge.resolveDeviceBySourceId(deviceId);
        input.value = bridge.scene.getConnector(device?.id, connectorId)?.[field] ?? "";
        committedValue = input.value;
      }
    };
    input.addEventListener("change", commit);
    input.addEventListener("blur", commit);
    input.addEventListener("click", event => event.stopPropagation());
    input.addEventListener("pointerdown", event => event.stopPropagation());
    input.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      commit();
      input.blur();
    });
  });
}

function roundForUi(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 10) / 10 : 0;
}

function roundForHud(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "-";
  if (Math.abs(number) >= 100) return number.toFixed(0);
  if (Math.abs(number) >= 10) return number.toFixed(1);
  return number.toFixed(2);
}

function formatHudBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value <= 0) return "0 MB";
  const mb = value / (1024 * 1024);
  if (mb < 1024) return `${mb.toFixed(mb < 10 ? 2 : 1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

function shortHudPath(value) {
  const text = String(value || "");
  if (!text) return "";
  const parts = text.split(/[\\/]/).filter(Boolean);
  return parts.slice(-2).join("/");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
