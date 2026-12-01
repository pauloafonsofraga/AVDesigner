import { TextureCache } from "./textureCache.js";
import { TEXT_POINT_PX, WIRENEXUS_FONT_STACK } from "./typography.js";
import { deviceHeaderLabel, hasOrdinaryDeviceHeader } from "./deviceDisplayName.js";
import { adapterRotationBounds, adapterWorldPoint, rotateAdapterPoint } from "./adapterRotation.js";
import {DEFAULT_LAYER_ID, layerSceneView, layerVisible} from './projectLayers.js';
import { pointInBounds } from "./spatialIndex.js";
import { attachedConnectorLabelPosition, orientAttachedConnectorVertices, mpoHarnessLabelsNeedUprightFlip } from "./attachedConnectorOrientation.js";
import { isTransceiverCage, compactTransceiverTooltip } from "./transceiverModules.js";
import {
  applyCableHopsToPolyline,
  calculateCableHops,
  changedCableHopWireIds,
  emptyCableHopStats
} from "./cableHops.js";
import { wirePathStatsForWires, wirePolylineFromPoints } from "./wirePath.js";
import { loomBreakoutPolyline } from "./loomGeometry.js";
import { loomForJump } from "./loomJumpAssociation.js";
import { multiCoreForJump } from "./multiCoreJumpRouting.js";
import { DEFAULT_LOOM_LABEL_BACKGROUND_COLOR, DEFAULT_LOOM_LABEL_TEXT_COLOR,
  loomLabelBackgroundRgba } from "./loomModel.js";
import { LOOM_GATEWAY_RING_COLOR, LOOM_INNER_JACKET_COLOR, LOOM_OUTER_JACKET_COLOR, LOOM_TAPE_COLOR,
  loomBundleWidths, loomCableDisplayColor, offsetPolyline, tapeBandsAlongPath } from "./routingPlacement.js";
import {
  adapterInternalBezierGeometry,
  adapterInternalWirePairs
} from "./adapterMapping.js";
import {
  deviceInternalRoutePairs,
  internalSignalRoutingEnabled,
  matrixInternalRoutePolyline
} from "./matrixRouting.js?v=iteration54-4-0-matrix-routing-internal-routes";
import { isCanvasObjectKind, isLedSurfaceKind } from "./canvasObjectKinds.js";
import {
  engineConnectorInfoFields,
  engineConnectorCanvasLabelLines,
  engineConnectorPlugTypeLabel,
  engineConnectorUserFacingTypeLabel
} from "./connectorCompatibility.js";
import {
  SHARED_BUS_NODE_LINE_INSET,
  connectorDisplayAnchors,
  createConnectorDisplayLayout
} from "./connectorDisplayLayout.js";
import { sharedBusOrthogonalSegments } from "./sharedBusRendering.js";
import {multibandNodePolygons, multibandWirePolygons, multibandCableWidth} from "./multibandGeometry.js";
import { isWdmCable, wdmInkRuns } from "./wdmCableStyle.js";
import { isDuplexFiberWire, opticalWireStrokes } from "./duplexFiberGeometry.js";
import {resolveConnectorLabelCollisions} from './connectorLabelLayout.js';
import {sharedBusTypeLabels,adaptiveSharedBusLabel,resolveSharedBusLabels} from './sharedBusLabels.js';
import { connectorFieldRowWidth } from "./connectorFieldLayout.js";
import {legacyFaceHeight} from './faceplateGeometry.js';
import {
  INFO_BOX_COMPACT_SCALE,
  INFO_BOX_MAGNIFIED_ZOOM,
  INFO_BOX_MAGNIFY_ZOOM,
  legacyCanvasDetailScale,
  legacyConnectorHitRadius,
  legacyConnectorInfoBoxMode,
  legacyConnectorLabelMetrics,
  legacyMagnifiedInfoBoxScreenRect,
  legacyConnectorRadius,
  legacyConnectorStrokeWidth,
  pointInScreenRect
} from "./legacyZoomDetail.js";
import {
  connectorIsNotWorking,
  connectorRelationshipState,
  connectorVisualAnchors,
  isV2Connector,
  normalizeConnectorRelationships
} from "./deviceDefinitionV2.js";
import { commentLeaderGeometry } from "./commentGeometry.js";
import {
  JUMP_NODE_INFO_MIN_ZOOM,
  JUMP_NODE_ROLE,
  JUMP_NODE_ROLE_COLORS,
  JUMP_NODE_SIZE,
  JUMP_NODE_VISUAL_SCALE,
  jumpNodeConnectionInfo,
  jumpLinkBezierPolyline,
  jumpNodeCenter,
  jumpNodeRenderRadius,
  jumpNodeVisualState,
  jumpNodeRoleColor,
  sceneJumpLinkPhysicalWires
} from "./jumpNodeModel.js";
import { wirePlaybackEase } from "./wirePlayback.js";
import { isPhysicalJumpWire, wireCaption } from "./cableCaption.js";
import { highlightedCableWireIds } from "./cableSelection.js";
import { stageboxSignalPath } from "./stageboxSignalPath.js";
import { STAGEBOX_NODE_RIM, stageboxNodeDetailScale, stageboxNodeFillRadius } from "./stageboxNodeGeometry.js";
import { rackShellSlices, rackShellStyle, normalizeRackShell } from "./rackShell.js";

export const ENGINE_RENDERER_MODULE_FINGERPRINT = "renderer-iteration54-38-154-project-layers";

const DEVICE_FILL = "#171d24";
const DEVICE_SELECTED = "#fb7904";
const DEVICE_HOVER = "#32b6ff";
const PORT_COLOR = "#32b6ff";
const WIRE_FALLBACK = "#32b6ff";
const GRID_MINOR = "rgba(255,255,255,.055)";
const GRID_MAJOR = "rgba(255,255,255,.12)";
const ROUTE_POINT_COLOR = "#ff7904";
const FALLBACK_WIRE_COLOR = "#ff4f5f";
const CONNECTOR_NOT_WORKING_COLOR = "#ff0000";
const REAL_ENDPOINT_WIRE_COLOR = "#32b6ff";
const ROUTED_WIRE_COLOR = "#ff7904";
const WIRE_BASE_WIDTH = 4.6;
const WIRE_STATIC_WIDTH = 2.2;
export const SHARED_BUS_LINE_STYLE = Object.freeze({ width:2.1, color:"rgba(50,182,255,.86)" });
const WIRE_LABEL_ZOOM_THRESHOLD = 0.55;
const DEVICE_HOVER_TOOLTIP_ZOOM_THRESHOLD = 0.55;
const CONNECTOR_RADIUS = 7;
const JUMP_CONNECTOR_RADIUS = 12;
const LEGACY_DEVICE_RADIUS = 8;
const LEGACY_ADAPTER_RADIUS = 6;
const RACK_FRAME_FILL = "rgba(50, 182, 255, 0.045)";
const RACK_FRAME_STROKE = "rgba(50, 182, 255, 0.74)";
const RACK_LABEL_COLOR = "#32b6ff";
const RACK_FRAME_RADIUS = 12;

export const DEFAULT_RENDER_OPTIONS = {
  // Toolbar grid state lives in the production shell. Engine mode hides the
  // shell SVG/CSS grid, so WebGL must receive and honor the same visibility.
  gridVisible: true,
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
  debugLayers: false,
  hideStaticObjects: false,
  hideStaticWires: false,
  hideTextureLayer: false,
  hideDragOverlay: false,
  hideLabels: false,
  hideSurfaces: false,
  hideSelectionOverlay: false,
  // On-canvas raw/final snap geometry is developer-only. Normal
  // debugObjectSnapping=1 keeps HUD/trace data but must not draw these shapes.
  snapDebugEnabled: false,
  cableHops: true,
  dirtyDeviceIds: new Set(),
  dirtyWireIds: new Set()
};

function defaultLabelStats() {
  return {
    devices: 0,
    racks: 0,
    wires: 0,
    connectorLabels: 0,
    routePointHandles: 0,
    connectorTooltips: 0,
    connectorInfoBoxes: 0,
    compactConnectorInfoBoxes: 0,
    magnifiedConnectorInfoBoxes: 0,
    jumpNodeInfoBoxes: 0,
    objectHoverTooltips: 0,
    deviceLabelsHidden: 0,
    deviceLabelsTruncated: 0,
    snapMeasureLabels: 0
  };
}

export class WebglGraphRenderer {
  constructor(canvas, labelCanvas = null, options = {}) {
    this.canvas = canvas;
    this.labelCanvas = labelCanvas;
    this.disposed = false;
    this.onTextureAssetReady = typeof options.onTextureAssetReady === "function" ? options.onTextureAssetReady : null;
    this.labelContext = labelCanvas?.getContext("2d") || null;
    this.gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: true,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false
    });
    if (!this.gl) throw new Error("WebGL2 is not available in this browser.");
    this.staticWireBuffer = this.gl.createBuffer();
    this.staticDeviceBuffer = this.gl.createBuffer();
    this.matrixRouteBuffer = this.gl.createBuffer();
    this.liveBuffer = this.gl.createBuffer();
    this.gridBuffer = this.gl.createBuffer();
    this.textureBuffer = this.gl.createBuffer();
    this.glowBuffer = this.gl.createBuffer();
    this.staticWireVertexCount = 0;
    this.staticDeviceVertexCount = 0;
    this.matrixRouteVertexCount = 0;
    this.liveVertexCount = 0;
    this.gridVertexCount = 0;
    this.wireVertexMap = new Map();
    this.deviceVertexMap = new Map();
    this.matrixRouteVertexMap = new Map();
    this.wireRangeMap = new Map();
    this.deviceRangeMap = new Map();
    this.matrixRouteRangeMap = new Map();
    this.staticWireArray = new Float32Array();
    this.staticDeviceArray = new Float32Array();
    this.matrixRouteArray = new Float32Array();
    this.renderOptions = { ...DEFAULT_RENDER_OPTIONS };
    this.fullRebuildCount = 0;
    this.rangeUpdateCount = 0;
    this.lastStaticStats = null;
    this.lastDirtyStats = null;
    this.lastMatrixRouteStats = null;
    this.lastTextureStats = null;
    this.lastTextureDrawStats = null;
    this.lastFrameStats = null;
    this.lastLabelStats = defaultLabelStats();
    this.lastConnectorInfoBoxHitRects = [];
    this.lastSharedBusLabelHitRects = [];
    this.sharedBusHoverTarget=canvas.parentElement||canvas;
    this.sharedBusHoverTitle=this.sharedBusHoverTarget.title||'';
    this.onSharedBusHover=event=>{
      const rect=this.canvas.getBoundingClientRect();
      const point={x:(event.clientX-rect.left)*this.resolution.width/rect.width,y:(event.clientY-rect.top)*this.resolution.height/rect.height};
      const hit=this.lastSharedBusLabelHitRects.find(hit=>pointInScreenRect(point,hit.rect));
      this.sharedBusHoverTarget.title=hit?.fullText||this.sharedBusHoverTitle;
    };
    this.onSharedBusLeave=()=>{this.sharedBusHoverTarget.title=this.sharedBusHoverTitle;};
    this.sharedBusHoverTarget.addEventListener?.('pointermove',this.onSharedBusHover);
    this.sharedBusHoverTarget.addEventListener?.('pointerleave',this.onSharedBusLeave);
    this.lastZoomDetailStats = {};
    this.lastWirePathStats = { bezier: 0, custom: 0, orthogonal: 0 };
    this.cableHopMap = new Map();
    this.lastCableHopStats = emptyCableHopStats({ mode: "not-calculated" });
    this.lastLayerTrace = null;
    this.lastActiveLayerTrace = null;
    this.textureScene = null;
    this.textureCache = new TextureCache(this.gl, {
      onAssetReady: event => this.handleTextureAssetReady(event)
    });
    this.glowTextureCache = new Map();
    this.rackShellTextures = new Map();
    this.program = createProgram(this.gl, vertexSource, fragmentSource);
    this.positionLocation = this.gl.getAttribLocation(this.program, "a_position");
    this.colorLocation = this.gl.getAttribLocation(this.program, "a_color");
    this.viewLocation = this.gl.getUniformLocation(this.program, "u_view");
    this.textureProgram = createProgram(this.gl, textureVertexSource, textureFragmentSource);
    this.texturePositionLocation = this.gl.getAttribLocation(this.textureProgram, "a_position");
    this.textureCoordLocation = this.gl.getAttribLocation(this.textureProgram, "a_texcoord");
    this.textureViewLocation = this.gl.getUniformLocation(this.textureProgram, "u_view");
    this.textureSamplerLocation = this.gl.getUniformLocation(this.textureProgram, "u_texture");
    this.rackShellProgram = createProgram(this.gl, textureVertexSource, rackShellFragmentSource);
    this.rackShellPositionLocation = this.gl.getAttribLocation(this.rackShellProgram, "a_position");
    this.rackShellCoordLocation = this.gl.getAttribLocation(this.rackShellProgram, "a_texcoord");
    this.rackShellViewLocation = this.gl.getUniformLocation(this.rackShellProgram, "u_view");
    this.rackShellSamplerLocation = this.gl.getUniformLocation(this.rackShellProgram, "u_texture");
    this.rackShellTintLocation = this.gl.getUniformLocation(this.rackShellProgram, "u_tint");
    this.resolution = { width: 1, height: 1 };
    this.gl.enable(this.gl.BLEND);
    this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
  }

  hitTestConnectorInfoBox(screenPoint) {
    if (!screenPoint || !this.lastConnectorInfoBoxHitRects?.length) return null;
    // Source fields keep first priority so adjacent fields can be hovered
    // directly even when the previous field's magnified preview overlaps them.
    for (let index = this.lastConnectorInfoBoxHitRects.length - 1; index >= 0; index -= 1) {
      const hit = this.lastConnectorInfoBoxHitRects[index];
      if (pointInScreenRect(screenPoint, hit?.sourceRect || hit?.rect)) {
        return {
          ...hit,
          hitRegion: "source",
          pointerInsideSource: true,
          pointerInsidePreview: pointInScreenRect(screenPoint, hit?.previewRect)
        };
      }
    }
    for (let index = this.lastConnectorInfoBoxHitRects.length - 1; index >= 0; index -= 1) {
      const hit = this.lastConnectorInfoBoxHitRects[index];
      if (pointInScreenRect(screenPoint, hit?.previewRect)) {
        return {
          ...hit,
          hitRegion: "preview",
          pointerInsideSource: pointInScreenRect(screenPoint, hit?.sourceRect || hit?.rect),
          pointerInsidePreview: true
        };
      }
    }
    return null;
  }

  zoomDetailStats() {
    return this.lastZoomDetailStats || {};
  }

  setRenderOptions(options = {}) {
    this.renderOptions = {
      ...this.renderOptions,
      ...options,
      dirtyDeviceIds: options.dirtyDeviceIds || this.renderOptions.dirtyDeviceIds || new Set(),
      dirtyWireIds: options.dirtyWireIds || this.renderOptions.dirtyWireIds || new Set()
    };
  }

  resize() {
    if (this.disposed || !this.gl) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(rect.width * dpr));
    const height = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    if (this.labelCanvas && (this.labelCanvas.width !== width || this.labelCanvas.height !== height)) {
      this.labelCanvas.width = width;
      this.labelCanvas.height = height;
    }
    this.resolution = { width: rect.width, height: rect.height };
    this.gl.viewport(0, 0, width, height);
  }

  setStaticScene(scene) {
    if (this.disposed || !this.gl) return { disposed: true };
    const start = performance.now();
    this.textureScene = scene;
    this.wireVertexMap.clear();
    this.deviceVertexMap.clear();
    this.matrixRouteVertexMap.clear();
    this.wireRangeMap.clear();
    this.deviceRangeMap.clear();
    this.matrixRouteRangeMap.clear();
    const geometryStart = performance.now();
    this.refreshCableHops(scene, { mode: "full-static" });
    // Static geometry is built once per scene load. Pan/zoom/drag must not
    // rebuild this path; otherwise large real projects stutter badly.
    scene.wires.forEach(wire => {
      this.wireVertexMap.set(wire.id, scene.isWireHiddenByLoom(wire.id) ? []
        : verticesForWire(scene, wire, null, WIRE_STATIC_WIDTH, wireColor(wire, this.renderOptions), this.renderOptions, this.cableHopMap));
    });
    scene.loomPlans.forEach(plan => this.wireVertexMap.set(`loom:${plan.loomId}`, verticesForLoomPlan(scene, plan)));
    this.lastWirePathStats = wirePathStatsForWires(scene.wires);
    canvasRenderDevices(scene).forEach(device => {
      this.deviceVertexMap.set(device.id, verticesForDevice(device, null, this.renderOptions));
      this.matrixRouteVertexMap.set(device.id, verticesForMatrixInternalRoutes(device, null, this.renderOptions));
    });
    const geometryMs = performance.now() - geometryStart;
    const uploadStart = performance.now();
    const wirePack = packVertexMap(this.wireVertexMap);
    const devicePack = packVertexMap(this.deviceVertexMap);
    const matrixRoutePack = packVertexMap(this.matrixRouteVertexMap);
    this.staticWireArray = wirePack.array;
    this.staticDeviceArray = devicePack.array;
    this.matrixRouteArray = matrixRoutePack.array;
    this.wireRangeMap = wirePack.ranges;
    this.deviceRangeMap = devicePack.ranges;
    this.matrixRouteRangeMap = matrixRoutePack.ranges;
    this.staticWireVertexCount = uploadArray(this.gl, this.staticWireBuffer, this.staticWireArray);
    this.staticDeviceVertexCount = uploadArray(this.gl, this.staticDeviceBuffer, this.staticDeviceArray);
    this.matrixRouteVertexCount = uploadArray(this.gl, this.matrixRouteBuffer, this.matrixRouteArray);
    const uploadMs = performance.now() - uploadStart;
    const textureStart = performance.now();
    this.lastTextureStats = this.prepareTextures(scene, "static scene");
    const textureMs = performance.now() - textureStart;
    this.fullRebuildCount += 1;
    this.lastStaticStats = {
      totalMs: performance.now() - start,
      geometryMs,
      uploadMs,
      textureMs,
      wireVertices: this.staticWireVertexCount,
      deviceVertices: this.staticDeviceVertexCount,
      matrixRouteVertices: this.matrixRouteVertexCount,
      fullRebuildCount: this.fullRebuildCount,
      rangeUpdateCount: this.rangeUpdateCount
    };
    return this.lastStaticStats;
  }

  prepareTextures(scene, reason = "prepare") {
    if (this.disposed || !this.textureCache) return { disposed: true };
    // Texture creation is explicit and cache-key driven. Draw, pan, zoom,
    // selection, drag, and wire updates must reuse cached textures and should
    // not call this path implicitly.
    this.textureScene = scene;
    const stats = this.textureCache.prepareDevices(canvasRenderDevices(scene), {
      ...this.renderOptions,
      lazyTextures: true,
      invalidationReason: reason
    });
    this.lastTextureStats = stats;
    return stats;
  }

  handleTextureAssetReady(event) {
    if (this.disposed) return;
    const scene = this.textureScene;
    if (!scene || !Array.isArray(event?.deviceIds) || !event.deviceIds.length) return;
    this.lastTextureStats = this.textureCache.stats();
    this.onTextureAssetReady?.(event);
  }

  rebuildVisibleTextures(scene, camera) {
    if (this.disposed || !this.textureCache) return { disposed: true };
    const start = performance.now();
    this.resize();
    const visible = visibleDevices(scene, camera, this.resolution);
    visible.forEach(device => {
      this.textureCache.invalidateDevice(device.id, "visible rebuild");
      this.textureCache.ensureDeviceTexture(device, this.renderOptions, "visible rebuild");
    });
    const stats = this.textureCache.stats();
    stats.lastPrepareMs = performance.now() - start;
    stats.lastPreparedDevices = visible.length;
    this.lastTextureStats = stats;
    return stats;
  }

  clearTextureCache() {
    if (this.disposed || !this.textureCache) return { disposed: true };
    this.textureCache.clear();
    this.clearGlowTextureCache();
    this.lastTextureStats = this.textureCache.stats();
    return this.lastTextureStats;
  }

  clearGlowTextureCache() {
    const gl = this.gl;
    this.glowTextureCache.forEach(entry => {
      if (entry.texture && gl?.deleteTexture) gl.deleteTexture(entry.texture);
    });
    this.glowTextureCache.clear();
  }

  dispose() {
    this.clearLoomPreviewBuffers();
    if (this.disposed) return;
    const gl = this.gl;
    this.disposed = true;
    if (this.projectLayerLabelTexture) gl?.deleteTexture(this.projectLayerLabelTexture);
    this.sharedBusHoverTarget?.removeEventListener?.('pointermove',this.onSharedBusHover);
    this.sharedBusHoverTarget?.removeEventListener?.('pointerleave',this.onSharedBusLeave);
    this.onSharedBusLeave?.();
    this.textureCache?.dispose?.();
    this.clearGlowTextureCache();
    [
      this.staticWireBuffer,
      this.staticDeviceBuffer,
      this.matrixRouteBuffer,
      this.liveBuffer,
      this.gridBuffer,
      this.textureBuffer,
      this.glowBuffer
    ].forEach(buffer => {
      if (buffer && gl?.deleteBuffer) gl.deleteBuffer(buffer);
    });
    this.rackShellTextures?.forEach(entry => {
      if (entry.texture && gl?.deleteTexture) gl.deleteTexture(entry.texture);
      if (entry.image) {
        entry.image.onload = null;
        entry.image.onerror = null;
        entry.image.src = "";
      }
    });
    this.rackShellTextures?.clear();
    [this.program, this.textureProgram, this.rackShellProgram].forEach(program => {
      if (program && gl?.deleteProgram) gl.deleteProgram(program);
    });
    this.staticWireBuffer = null;
    this.staticDeviceBuffer = null;
    this.matrixRouteBuffer = null;
    this.liveBuffer = null;
    this.gridBuffer = null;
    this.textureBuffer = null;
    this.glowBuffer = null;
    this.program = null;
    this.textureProgram = null;
    this.rackShellProgram = null;
    this.rackShellTextures = null;
    this.textureScene = null;
    this.onTextureAssetReady = null;
    this.labelContext = null;
    this.gl = null;
    this.canvas = null;
    this.labelCanvas = null;
  }

  textureStats() {
    return {
      ...this.textureCache.stats(),
      rackShellTextureCount: this.rackShellTextures?.size || 0,
      rackShellTexturesReady: [...(this.rackShellTextures?.values() || [])].filter(entry => entry.status === "ready").length,
      drawMs: this.lastTextureDrawStats?.drawMs || 0,
      drawCalls: this.lastTextureDrawStats?.drawCalls || 0,
      quads: this.lastTextureDrawStats?.quads || 0,
      missing: this.lastTextureDrawStats?.missing || 0,
      lodSkipped: this.lastTextureDrawStats?.lodSkipped || 0
    };
  }

  loadRackShellTexture(source = rackShellStyle().src) {
    if (typeof Image === "undefined" || !this.gl) return;
    if (this.rackShellTextures.has(source)) return;
    const image = new Image();
    const entry = { image, texture: null, status: "loading" };
    this.rackShellTextures.set(source, entry);
    image.onload = () => {
      if (this.disposed || this.rackShellTextures?.get(source) !== entry) return;
      const gl = this.gl;
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      entry.texture = texture;
      entry.status = "ready";
      this.onTextureAssetReady?.({ rackShell: true, source });
    };
    image.onerror = () => {
      entry.status = "failed";
      if (!this.disposed) {
        console.warn("[engine] rack shell artwork unavailable; using vector enclosure", { source });
        this.onTextureAssetReady?.({ rackShell: true, source, fallback: true });
      }
    };
    image.src = source;
  }

  frameStats() {
    return this.lastFrameStats || {};
  }

  labelStats() {
    return this.lastLabelStats || defaultLabelStats();
  }

  wirePathStats() {
    return this.lastWirePathStats || { bezier: 0, custom: 0, orthogonal: 0 };
  }

  cableHopStats() {
    return this.lastCableHopStats || emptyCableHopStats({ mode: "not-calculated" });
  }

  refreshCableHops(scene, { mode = "full", affectedWireIds = [], deferred = false } = {}) {
    const previous = this.cableHopMap || new Map();
    const result = calculateCableHops(scene, {
      enabled: this.renderOptions.cableHops !== false && scene?.meta?.cableHops !== false,
      mode,
      affectedWireIds,
      deferred
    });
    const changedWireIds = changedCableHopWireIds(previous, result.hopsByWireId, affectedWireIds);
    this.cableHopMap = result.hopsByWireId;
    this.lastCableHopStats = {
      ...result.stats,
      changedWireIds
    };
    return this.lastCableHopStats;
  }

  layerTrace() {
    return this.lastLayerTrace || { active: false, objects: [], wires: [], lastActiveTrace: this.lastActiveLayerTrace };
  }

  captureDragLayerTrace(scene, camera, dragSession, renderOptions = this.renderOptions, traceOptions = {}) {
    if (!dragSession) return null;
    const options = {
      ...this.renderOptions,
      ...renderOptions
    };
    const trace = this.beginLayerTrace(scene, dragSession, options, traceOptions);
    if (!trace) return null;

    if (options.wires && !options.hideStaticWires) {
      dragSession.affectedWireIds.forEach(id => {
        this.recordWireLayer(trace, id, "staticWireLayer", this.wireRangeMap.has(id) ? "skipped" : "no-range");
      });
    } else {
      this.recordAffectedWires(trace, "staticWireLayer", options.wires ? "hidden" : "disabled");
    }

    if (!options.hideStaticObjects) {
      dragSession.selectedIds.forEach(id => {
        this.recordObjectLayer(trace, id, "staticDeviceLayer", this.deviceRangeMap.has(id) ? "skipped" : "no-range");
      });
    } else {
      this.recordSelectedObjects(trace, "staticDeviceLayer", "hidden");
    }

    if (options.hideTextureLayer || !options.textureCacheEnabled || !options.texturedDevices) {
      this.recordSelectedObjects(trace, "textureLayer", options.hideTextureLayer ? "hidden" : "disabled");
    } else if (options.lodMode && options.simplifiedCards && camera.zoom < 0.18) {
      this.recordSelectedObjects(trace, "textureLayer", "lod-skipped");
    } else {
      dragSession.selectedIds.forEach(id => {
        const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
        if (!device || !deviceVisible(device, options)) {
          this.recordObjectLayer(trace, id, "textureLayer", device ? "hidden" : "missing");
          return;
        }
        this.recordObjectLayer(trace, id, "textureLayer", "skipped-during-drag");
      });
    }

    if (options.hideDragOverlay) {
      this.recordAffectedWires(trace, "liveDragWireOverlay", "hidden");
      this.recordSelectedObjects(trace, "liveDragObjectOverlay", "hidden");
    } else {
      const selectedWireIds = traceOptions.selectedWireIds || new Set();
      const hoveredWireId = traceOptions.hoveredWireId || "";
      dragSession.affectedWireIds.forEach(id => {
        const wire = scene.getWire(id);
        let status = "disabled";
        if (wire && options.wires) {
          status = selectedWireIds.has(id)
            ? "drawn-moving-selected"
            : hoveredWireId === id
              ? "drawn-moving-hover"
              : "drawn-moving";
        }
        this.recordWireLayer(trace, id, "liveDragWireOverlay", status);
      });
      selectedWireIds.forEach(id => {
        if (dragSession.affectedWireIds.has(id)) {
          this.recordWireLayer(trace, id, "selectedWireOverlay", "suppressed-affected");
        }
      });
      if (hoveredWireId && dragSession.affectedWireIds.has(hoveredWireId)) {
        this.recordWireLayer(trace, hoveredWireId, "hoverWireOverlay", "suppressed-affected");
      }
      dragSession.selectedIds.forEach(id => {
        this.recordObjectLayer(trace, id, "liveDragObjectOverlay", "drawn-moving-body");
      });
    }

    if (!options.labels || options.hideLabels || camera.zoom < 0.08) {
      this.recordSelectedObjects(trace, "labelLayer", options.labels ? "hidden" : "disabled");
    } else {
      this.recordSelectedObjects(trace, "labelLayer", "drawn-moving");
    }

    this.lastActiveLayerTrace = trace;
    this.lastLayerTrace = { active: false, objects: [], wires: [], lastActiveTrace: trace };
    return trace;
  }

  updateDirty(scene, {
    deviceIds = [],
    wireIds = [],
    refreshCableHops = true,
    refreshDeviceTextures = true
  } = {}) {
    if (this.disposed || !this.gl) return { disposed: true };
    const start = performance.now();
    this.textureScene = scene;
    const geometryStart = performance.now();
    if (deviceIds.length && refreshDeviceTextures) this.textureCache.syncSources(canvasRenderDevices(scene));
    const effectiveWireIds = new Set(wireIds);
    let cableHopMapForDirtyWires = this.cableHopMap;
    if (wireIds.length && refreshCableHops) {
      const hopStats = this.refreshCableHops(scene, {
        mode: "full-calc-dirty-update",
        affectedWireIds: wireIds,
        deferred: false
      });
      (hopStats.changedWireIds || []).forEach(id => effectiveWireIds.add(id));
    } else if (wireIds.length) {
      // Route-point drags defer crossing recalculation, but keep the previous
      // hop map while the pointer moves. That preserves static buffer sizes and
      // avoids falling back to a full wire rebuild on every drag frame.
      cableHopMapForDirtyWires = this.cableHopMap;
      this.lastCableHopStats = {
        ...this.cableHopStats(),
        mode: "deferred-live-wire-update",
        deferred: true,
        affectedRecalculationCount: wireIds.length,
        changedWireIds: [...wireIds]
      };
    }
    // Only refresh objects whose underlying project data changed. This keeps
    // drop/connection work away from the old full-scene geometry rebuild.
    let deviceFallbackRebuild = false;
    let wireFallbackRebuild = false;
    let matrixRouteFallbackRebuild = false;
    let deviceRangeUpdates = 0;
    let wireRangeUpdates = 0;
    let matrixRouteRangeUpdates = 0;
    let rangeUploadMs = 0;
    deviceIds.forEach(id => {
      const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
      if (refreshDeviceTextures && device && device.kind !== "jump") {
        this.textureCache.invalidateDevice(device.id, "dirty device visual");
      }
      const next = device ? verticesForDevice(device, null, this.renderOptions) : [];
      const range = this.deviceRangeMap.get(id);
      if (!device) {
        deviceFallbackRebuild = true;
        matrixRouteFallbackRebuild = true;
        this.deviceVertexMap.delete(id);
        this.matrixRouteVertexMap.delete(id);
        return;
      }
      if (!range || range.count !== next.length) {
        deviceFallbackRebuild = true;
      } else {
        this.deviceVertexMap.set(id, next);
        this.staticDeviceArray.set(next, range.offset);
        const subUploadStart = performance.now();
        subUpload(this.gl, this.staticDeviceBuffer, range.offset, next);
        rangeUploadMs += performance.now() - subUploadStart;
        deviceRangeUpdates += 1;
      }
      const nextMatrixRoutes = verticesForMatrixInternalRoutes(device, null, this.renderOptions);
      const matrixRange = this.matrixRouteRangeMap.get(id);
      if (!matrixRange || matrixRange.count !== nextMatrixRoutes.length) {
        matrixRouteFallbackRebuild = true;
        this.matrixRouteVertexMap.set(id, nextMatrixRoutes);
      } else {
        this.matrixRouteVertexMap.set(id, nextMatrixRoutes);
        this.matrixRouteArray.set(nextMatrixRoutes, matrixRange.offset);
        const subUploadStart = performance.now();
        subUpload(this.gl, this.matrixRouteBuffer, matrixRange.offset, nextMatrixRoutes);
        rangeUploadMs += performance.now() - subUploadStart;
        matrixRouteRangeUpdates += 1;
      }
    });
    [...effectiveWireIds].forEach(id => {
      const wire = scene.getWire(id);
      const next = wire ? scene.isWireHiddenByLoom(id) ? []
        : verticesForWire(scene, wire, null, WIRE_STATIC_WIDTH, wireColor(wire, this.renderOptions), this.renderOptions, cableHopMapForDirtyWires) : [];
      const range = this.wireRangeMap.get(id);
      if (!wire) {
        wireFallbackRebuild = true;
        this.wireVertexMap.delete(id);
        return;
      }
      if (!range || range.count !== next.length) {
        wireFallbackRebuild = true;
      } else {
        this.wireVertexMap.set(id, next);
        this.staticWireArray.set(next, range.offset);
        const subUploadStart = performance.now();
        subUpload(this.gl, this.staticWireBuffer, range.offset, next);
        rangeUploadMs += performance.now() - subUploadStart;
        wireRangeUpdates += 1;
      }
    });
    const geometryMs = performance.now() - geometryStart;
    const uploadStart = performance.now();
    let fallbackStats = null;
    let matrixRouteFallbackStats = null;
    if (deviceFallbackRebuild) {
      fallbackStats = this.setStaticScene(scene);
    } else {
      if (wireFallbackRebuild || (scene.looms.length && (deviceIds.length || effectiveWireIds.size))) {
        fallbackStats = this.rebuildWireGeometry(scene);
      }
      if (matrixRouteFallbackRebuild) {
        matrixRouteFallbackStats = this.rebuildMatrixInternalRouteGeometry(scene);
      }
    }
    const uploadMs = rangeUploadMs + (performance.now() - uploadStart);
    this.rangeUpdateCount += deviceRangeUpdates + wireRangeUpdates + matrixRouteRangeUpdates;
    this.lastDirtyStats = {
      totalMs: performance.now() - start,
      geometryMs,
      uploadMs,
      rangeUploadMs,
      dirtyDevices: deviceIds.length,
      dirtyWires: effectiveWireIds.size,
      deviceRangeUpdates,
      wireRangeUpdates,
      matrixRouteRangeUpdates,
      rangeUpdates: deviceRangeUpdates + wireRangeUpdates + matrixRouteRangeUpdates,
      fallbackRebuild: deviceFallbackRebuild || wireFallbackRebuild,
      deviceFallbackRebuild,
      wireFallbackRebuild,
      matrixRouteFallbackRebuild,
      fallbackStats,
      matrixRouteFallbackStats,
      cableHopsRefreshed: refreshCableHops,
      cableHopStats: this.cableHopStats(),
      fullRebuildCount: this.fullRebuildCount,
      rangeUpdateCount: this.rangeUpdateCount
    };
    return this.lastDirtyStats;
  }

  rebuildWireGeometry(scene) {
    const start = performance.now();
    this.wireVertexMap.clear();
    this.wireRangeMap.clear();
    const geometryStart = performance.now();
    this.refreshCableHops(scene, { mode: "full-wire-rebuild" });
    scene.wires.forEach(wire => {
      this.wireVertexMap.set(wire.id, scene.isWireHiddenByLoom(wire.id) ? []
        : verticesForWire(scene, wire, null, WIRE_STATIC_WIDTH, wireColor(wire, this.renderOptions), this.renderOptions, this.cableHopMap));
    });
    scene.loomPlans.forEach(plan => this.wireVertexMap.set(`loom:${plan.loomId}`, verticesForLoomPlan(scene, plan)));
    this.lastWirePathStats = wirePathStatsForWires(scene.wires);
    const geometryMs = performance.now() - geometryStart;
    const uploadStart = performance.now();
    const wirePack = packVertexMap(this.wireVertexMap);
    this.staticWireArray = wirePack.array;
    this.wireRangeMap = wirePack.ranges;
    this.staticWireVertexCount = uploadArray(this.gl, this.staticWireBuffer, this.staticWireArray);
    const uploadMs = performance.now() - uploadStart;
    this.rangeUpdateCount += 2;
    return {
      totalMs: performance.now() - start,
      geometryMs,
      uploadMs,
      wireVertices: this.staticWireVertexCount,
      wireOnlyRebuild: true,
      fullRebuildCount: this.fullRebuildCount,
      rangeUpdateCount: this.rangeUpdateCount
    };
  }

  rebuildDeviceGeometry(scene) {
    const start = performance.now();
    this.deviceVertexMap.clear();
    this.deviceRangeMap.clear();
    const geometryStart = performance.now();
    canvasRenderDevices(scene).forEach(device => {
      this.deviceVertexMap.set(device.id, verticesForDevice(device, null, this.renderOptions));
    });
    const geometryMs = performance.now() - geometryStart;
    const uploadStart = performance.now();
    const devicePack = packVertexMap(this.deviceVertexMap);
    this.staticDeviceArray = devicePack.array;
    this.deviceRangeMap = devicePack.ranges;
    this.staticDeviceVertexCount = uploadArray(this.gl, this.staticDeviceBuffer, this.staticDeviceArray);
    const uploadMs = performance.now() - uploadStart;
    this.rangeUpdateCount += 1;
    return {
      totalMs: performance.now() - start,
      geometryMs,
      uploadMs,
      deviceVertices: this.staticDeviceVertexCount,
      deviceOnlyRebuild: true,
      fullRebuildCount: this.fullRebuildCount,
      rangeUpdateCount: this.rangeUpdateCount
    };
  }

  rebuildMatrixInternalRouteGeometry(scene) {
    const start = performance.now();
    this.matrixRouteVertexMap.clear();
    this.matrixRouteRangeMap.clear();
    const geometryStart = performance.now();
    canvasRenderDevices(scene).forEach(device => {
      this.matrixRouteVertexMap.set(device.id, verticesForMatrixInternalRoutes(device, null, this.renderOptions));
    });
    const geometryMs = performance.now() - geometryStart;
    const uploadStart = performance.now();
    const matrixRoutePack = packVertexMap(this.matrixRouteVertexMap);
    this.matrixRouteArray = matrixRoutePack.array;
    this.matrixRouteRangeMap = matrixRoutePack.ranges;
    this.matrixRouteVertexCount = uploadArray(this.gl, this.matrixRouteBuffer, this.matrixRouteArray);
    const uploadMs = performance.now() - uploadStart;
    this.rangeUpdateCount += 1;
    this.lastMatrixRouteStats = {
      totalMs: performance.now() - start,
      geometryMs,
      uploadMs,
      matrixRouteVertices: this.matrixRouteVertexCount,
      matrixRouteOnlyRebuild: true,
      fullRebuildCount: this.fullRebuildCount,
      rangeUpdateCount: this.rangeUpdateCount
    };
    return this.lastMatrixRouteStats;
  }

  updateMatrixInternalRoutes(scene, deviceIds = []) {
    if (this.disposed || !this.gl) return { disposed: true };
    const start = performance.now();
    this.textureScene = scene;
    const ids = [...new Set(deviceIds || [])];
    if (!ids.length) return this.rebuildMatrixInternalRouteGeometry(scene);
    let fallbackRebuild = false;
    let rangeUpdates = 0;
    let rangeUploadMs = 0;
    const geometryStart = performance.now();
    ids.forEach(id => {
      const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
      const next = device ? verticesForMatrixInternalRoutes(device, null, this.renderOptions) : [];
      const range = this.matrixRouteRangeMap.get(id);
      if (!device) {
        fallbackRebuild = true;
        this.matrixRouteVertexMap.delete(id);
        return;
      }
      if (!range || range.count !== next.length) {
        fallbackRebuild = true;
        this.matrixRouteVertexMap.set(id, next);
        return;
      }
      this.matrixRouteVertexMap.set(id, next);
      this.matrixRouteArray.set(next, range.offset);
      const subUploadStart = performance.now();
      subUpload(this.gl, this.matrixRouteBuffer, range.offset, next);
      rangeUploadMs += performance.now() - subUploadStart;
      rangeUpdates += 1;
    });
    const geometryMs = performance.now() - geometryStart;
    let rebuildStats = null;
    if (fallbackRebuild) {
      rebuildStats = this.rebuildMatrixInternalRouteGeometry(scene);
    } else {
      this.rangeUpdateCount += rangeUpdates;
    }
    this.lastMatrixRouteStats = {
      totalMs: performance.now() - start,
      geometryMs,
      uploadMs: rangeUploadMs,
      rangeUploadMs,
      dirtyDevices: ids.length,
      dirtyWires: 0,
      deviceRangeUpdates: 0,
      wireRangeUpdates: 0,
      matrixRouteRangeUpdates: rangeUpdates,
      rangeUpdates,
      fallbackRebuild: false,
      matrixRouteFallbackRebuild: fallbackRebuild,
      matrixRouteFallbackStats: rebuildStats,
      fullRebuildCount: this.fullRebuildCount,
      rangeUpdateCount: this.rangeUpdateCount
    };
    this.lastDirtyStats = this.lastMatrixRouteStats;
    return this.lastMatrixRouteStats;
  }

  appendDevice(scene, deviceId) {
    const start = performance.now();
    const device = scene.canvasDeviceForId?.(deviceId) || scene.getDevice(deviceId);
    if (!device) return { totalMs: 0, appended: false };
    const geometryStart = performance.now();
    const vertices = verticesForDevice(device, null, this.renderOptions);
    const matrixRouteVertices = verticesForMatrixInternalRoutes(device, null, this.renderOptions);
    const geometryMs = performance.now() - geometryStart;
    const uploadStart = performance.now();
    const offset = this.staticDeviceArray.length;
    const next = new Float32Array(offset + vertices.length);
    next.set(this.staticDeviceArray, 0);
    next.set(vertices, offset);
    this.staticDeviceArray = next;
    this.deviceVertexMap.set(deviceId, vertices);
    this.deviceRangeMap.set(deviceId, { offset, count: vertices.length });
    this.staticDeviceVertexCount = uploadArray(this.gl, this.staticDeviceBuffer, this.staticDeviceArray);
    const matrixOffset = this.matrixRouteArray.length;
    const nextMatrix = new Float32Array(matrixOffset + matrixRouteVertices.length);
    nextMatrix.set(this.matrixRouteArray, 0);
    nextMatrix.set(matrixRouteVertices, matrixOffset);
    this.matrixRouteArray = nextMatrix;
    this.matrixRouteVertexMap.set(deviceId, matrixRouteVertices);
    this.matrixRouteRangeMap.set(deviceId, { offset: matrixOffset, count: matrixRouteVertices.length });
    this.matrixRouteVertexCount = uploadArray(this.gl, this.matrixRouteBuffer, this.matrixRouteArray);
    const uploadMs = performance.now() - uploadStart;
    const textureStart = performance.now();
    this.textureCache.syncSources(canvasRenderDevices(scene));
    const textureMs = performance.now() - textureStart;
    this.rangeUpdateCount += 1;
    this.lastDirtyStats = {
      totalMs: performance.now() - start,
      geometryMs,
      uploadMs,
      rangeUploadMs: uploadMs,
      textureMs,
      dirtyDevices: 1,
      dirtyWires: 0,
      deviceRangeUpdates: 1,
      wireRangeUpdates: 0,
      matrixRouteRangeUpdates: 1,
      rangeUpdates: 2,
      fallbackRebuild: false,
      appended: true,
      texturePrepared: false,
      fullRebuildCount: this.fullRebuildCount,
      rangeUpdateCount: this.rangeUpdateCount
    };
    return this.lastDirtyStats;
  }

  removeDevice(scene, deviceId) {
    this.textureCache.invalidateDevice(deviceId, "remove device");
    this.textureCache.syncSources(canvasRenderDevices(scene));
    const rebuildStats = this.rebuildDeviceGeometry(scene);
    const matrixRouteStats = this.rebuildMatrixInternalRouteGeometry(scene);
    this.lastDirtyStats = {
      ...rebuildStats,
      dirtyDevices: 1,
      dirtyWires: 0,
      matrixRouteFallbackRebuild: true,
      matrixRouteFallbackStats: matrixRouteStats,
      fallbackRebuild: false,
      rangeUpdateCount: matrixRouteStats.rangeUpdateCount,
      removed: true
    };
    return this.lastDirtyStats;
  }

  appendWire(scene, wireId) {
    const start = performance.now();
    const wire = scene.getWire(wireId);
    if (!wire) return { totalMs: 0, appended: false };
    const hopStats = this.refreshCableHops(scene, {
      mode: "full-calc-append-wire",
      affectedWireIds: [wireId],
      deferred: false
    });
    if ((hopStats.changedWireIds || []).length) {
      const rebuildStats = this.rebuildWireGeometry(scene);
      this.lastDirtyStats = {
        ...rebuildStats,
        totalMs: performance.now() - start,
        appended: false,
        hopChangedWires: hopStats.changedWireIds.length,
        wireOnlyRebuild: true
      };
      return this.lastDirtyStats;
    }
    const geometryStart = performance.now();
    const vertices = verticesForWire(scene, wire, null, WIRE_STATIC_WIDTH, wireColor(wire, this.renderOptions), this.renderOptions, this.cableHopMap);
    const geometryMs = performance.now() - geometryStart;
    const uploadStart = performance.now();
    const offset = this.staticWireArray.length;
    const next = new Float32Array(offset + vertices.length);
    next.set(this.staticWireArray, 0);
    next.set(vertices, offset);
    this.staticWireArray = next;
    this.wireVertexMap.set(wireId, vertices);
    this.wireRangeMap.set(wireId, { offset, count: vertices.length });
    this.staticWireVertexCount = uploadArray(this.gl, this.staticWireBuffer, this.staticWireArray);
    const uploadMs = performance.now() - uploadStart;
    this.rangeUpdateCount += 1;
    this.lastDirtyStats = {
      totalMs: performance.now() - start,
      geometryMs,
      uploadMs,
      rangeUploadMs: uploadMs,
      dirtyDevices: 0,
      dirtyWires: 1,
      deviceRangeUpdates: 0,
      wireRangeUpdates: 1,
      rangeUpdates: 1,
      fallbackRebuild: false,
      appended: true,
      fullRebuildCount: this.fullRebuildCount,
      rangeUpdateCount: this.rangeUpdateCount
    };
    return this.lastDirtyStats;
  }

  draw(scene, camera, options = {}) {
    if (scene.meta.projectLayers?.length && !options.projectLayerPass) {
      let total=0;
      const infoRects=[],busRects=[];
      try {
        scene.meta.projectLayers.forEach((layer,index)=>{
          this.activeProjectLayerId=layer.id;
          total+=this.draw(layerSceneView(scene,layer.id),camera,{...options,projectLayerPass:true,projectLayerPassIndex:index,
            renderOptions:{...options.renderOptions,gridVisible:index===0 && (options.renderOptions?.gridVisible ?? this.renderOptions.gridVisible)}}) || 0;
          infoRects.push(...(this.lastConnectorInfoBoxHitRects || []));busRects.push(...(this.lastSharedBusLabelHitRects || []));
          this.drawProjectLayerLabels(camera);
        });
      } finally { this.activeProjectLayerId=null; }
      this.lastConnectorInfoBoxHitRects=infoRects;this.lastSharedBusLabelHitRects=busRects.reverse();
      return total;
    }
    if (this.disposed || !this.gl) {
      this.lastFrameStats = { totalMs: 0, disposed: true };
      return this.lastFrameStats;
    }
    const start = performance.now();
    this.renderFrameSequence = (this.renderFrameSequence || 0) + 1;
    const frameStats = {
      totalMs: 0,
      gridMs: 0,
      staticWireMs: 0,
      staticDeviceMs: 0,
      rackFrameMs: 0,
      textureDrawMs: 0,
      matrixInternalRouteMs: 0,
      liveBuildMs: 0,
      liveUploadMs: 0,
      liveDrawMs: 0,
      affectedWireOverlayMs: 0,
      selectedObjectOverlayMs: 0,
      objectGlowMs: 0,
      selectionOverlayMs: 0,
      interactionOverlayMs: 0,
      labelMs: 0,
      affectedWires: 0,
      selectedObjects: 0,
      rackFrames: 0,
      wireLabels: 0,
      deviceLabels: 0,
      rackLabels: 0,
      connectorLabels: 0,
      routePointHandles: 0,
      connectorTooltips: 0,
      objectHoverTooltips: 0,
      objectHoverOverlays: 0,
      objectHoverOverlayMs: 0,
      connectorNodeMs: 0,
      connectorOverlayCount: 0,
      connectorNotWorkingMarks: 0,
      connectorRelationships: 0,
      matrixInternalRoutes: 0,
      wirePreviewDrawn: 0,
      wirePlayback: 0,
      suppressedAffectedWireOverlays: 0,
      suppressedHoveredWireOverlays: 0,
      snapGuides: 0,
      snapDebugVisuals: 0,
      snapMeasureLabels: 0,
      jumpForegroundNodes: 0,
      textureBuilds: 0,
      textureRebuilds: 0,
      textureRebuildMs: 0
    };
    const textureBefore = this.textureCache.stats();
    this.resize();
    const gl = this.gl;
    const canvasBackground = options.renderOptions?.canvasBackground || this.renderOptions.canvasBackground;
    if (Array.isArray(canvasBackground) && canvasBackground.length === 4 && canvasBackground.every(Number.isFinite)) {
      gl.clearColor(...canvasBackground);
    } else gl.clearColor(0.047, 0.071, 0.094, 1);
    if (!options.projectLayerPassIndex) gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform4f(this.viewLocation, camera.x, camera.y, this.resolution.width / camera.zoom, this.resolution.height / camera.zoom);
    const renderOptions = {
      ...this.renderOptions,
      ...options.renderOptions,
      cableHopMap: this.cableHopMap,
      dirtyDeviceIds: options.renderOptions?.dirtyDeviceIds || this.renderOptions.dirtyDeviceIds || new Set(),
      dirtyWireIds: options.renderOptions?.dirtyWireIds || this.renderOptions.dirtyWireIds || new Set()
    };
    if (renderOptions.textureCacheEnabled && renderOptions.texturedDevices && !renderOptions.hideTextureLayer) {
      const visible = new Map(visibleDevices(scene, camera, this.resolution).map(device => [device.id, device]));
      for (const id of options.dragSession?.selectedIds || []) {
        const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
        if (device) visible.set(id, device);
      }
      this.textureCache.prepareVisible([...visible.values()], renderOptions, camera.zoom,
        Math.min(2, globalThis.devicePixelRatio || 1));
    }
    const dragSession = options.dragSession || null;
    const interaction = options.interactionState || {};
    const selectedWireIds = options.selectedWireIds || new Set();
    const highlightedWireIds = highlightedCableWireIds(scene, selectedWireIds);
    const hoveredWireId = interaction.hoveredWire?.wire?.id || interaction.hoveredWireId || "";
    const stageboxSelections = interaction.wirePlayback?.active ? [] : [...selectedWireIds].map(id =>
      stageboxSignalPath(scene, { wire: scene.getWire(id) })).filter(path => path.length);
    const stageboxHover = !stageboxSelections.length && !interaction.wirePlayback?.active
      ? stageboxSignalPath(scene, { wire: scene.getWire(hoveredWireId), connectorHit: interaction.hoveredConnector }) : [];
    stageboxSelections.flat().forEach(step => { if (step.type === "wire") highlightedWireIds.add(step.wireId); });
    const activeWireEdit = interaction.activeWireEdit || null;
    const staticSuppressedWireIds = new Set(dragSession?.affectedWireIds || []);
    const loomJumpPreviews = interaction.loomJumpPreviews || [];
    if (activeWireEdit?.wireId) staticSuppressedWireIds.add(activeWireEdit.wireId);
    (interaction.suppressedWireIds || []).forEach(wireId => staticSuppressedWireIds.add(wireId));
    const affectedLoomPlans = dragSession
      ? scene.loomPlans.filter(plan => loomJumpPreviews.some(preview => preview.plan.loomId === plan.loomId)
        || plan.breakouts.some(breakout => breakout.wireIds.some(wireId => dragSession.affectedWireIds.has(String(wireId)))))
      : [];
    const staticSuppressedGeometryIds = new Set(staticSuppressedWireIds);
    affectedLoomPlans.forEach(plan => staticSuppressedGeometryIds.add(`loom:${plan.loomId}`));
    const loomDragPreview = interaction.loomDragPreview;
    if (!loomDragPreview && !affectedLoomPlans.length) this.clearLoomPreviewBuffers();
    if (loomDragPreview?.plan?.loomId) staticSuppressedGeometryIds.add(`loom:${loomDragPreview.plan.loomId}`);
    const loomRewirePreview = interaction.loomRewirePreview;
    if (loomRewirePreview?.loomId) staticSuppressedGeometryIds.add(`loom:${loomRewirePreview.loomId}`);
    this.lastSuppressedLoomIds = scene.loomPlans.filter(plan => staticSuppressedGeometryIds.has(`loom:${plan.loomId}`)).map(plan => plan.loomId);
    this.lastLoomGeometrySources = scene.loomPlans.map(plan => ({ loomId: plan.loomId,
      source: staticSuppressedGeometryIds.has(`loom:${plan.loomId}`) ? "transient" : "canonical",
      staticSuppressed: staticSuppressedGeometryIds.has(`loom:${plan.loomId}`) }));
    let sectionStart = performance.now();
    if (renderOptions.gridVisible !== false) this.drawGrid(camera);
    frameStats.gridMs = performance.now() - sectionStart;
    const layerTrace = this.beginLayerTrace(scene, dragSession, renderOptions, { selectedWireIds, hoveredWireId });
    sectionStart = performance.now();
    this.drawTextureDevices(scene, camera, renderOptions, dragSession, layerTrace, device => device.kind === "area" || device.visual?.referenceImage);
    frameStats.backgroundObjectMs = performance.now() - sectionStart;
    sectionStart = performance.now();
    frameStats.rackFrames = this.drawRackFrames(scene, camera, renderOptions, dragSession, options, layerTrace);
    frameStats.rackFrameMs = performance.now() - sectionStart;
    if (renderOptions.wires && !renderOptions.hideStaticWires) {
      sectionStart = performance.now();
      this.drawStaticWires(dragSession, layerTrace, staticSuppressedGeometryIds);
      if (interaction.qsfpBreakoutPlans?.length) {
        const breakoutVertices = [];
        for (const plan of interaction.qsfpBreakoutPlans) {
          if (this.activeProjectLayerId && (plan.layerId || "layer-default") !== this.activeProjectLayerId) continue;
          const selected = interaction.selectedQsfpBreakout?.assemblyId === plan.id ? interaction.selectedQsfpBreakout : null;
          pushQsfpBreakout(breakoutVertices, plan, camera.zoom, interaction.wirePlayback?.active ? null : selected, !scene.readOnly);
        }
        if (breakoutVertices.length) this.drawBuffer(this.liveBuffer, upload(gl, this.liveBuffer, breakoutVertices));
      }
      if (loomDragPreview?.plan && renderOptions.wires) {
        this.drawLoomPreview(scene, loomDragPreview.plan);
      } else {
        this.lastLoomDragPreviewStats = null;
      }
      if (loomRewirePreview?.loomId && renderOptions.wires) {
        const plan = scene.loomPlans.find(item => item.loomId === loomRewirePreview.loomId);
        if (plan) {
          const previewPlan = { ...plan, breakouts: plan.breakouts.filter(item =>
            !(String(item.externalWireId || item.wireId) === String(loomRewirePreview.externalWireId)
              && item.externalEnd === loomRewirePreview.externalEnd)) };
          const previewVertices = verticesForLoomPlan(scene, previewPlan);
          this.drawBuffer(this.liveBuffer, upload(gl, this.liveBuffer, previewVertices));
        }
      }
      if (affectedLoomPlans.length && dragSession && renderOptions.wires) {
        const offsets = dragSession.offsetMap();
        for (const plan of affectedLoomPlans) {
          const activePlan = loomJumpPreviews.find(preview => preview.plan.loomId === plan.loomId)?.plan || plan;
          this.drawLoomPreview(scene, activePlan, offsets);
        }
        this.lastLiveLoomDragState = affectedLoomPlans.flatMap(plan => plan.breakouts
          .filter(breakout => breakout.wireIds.some(wireId => dragSession.affectedWireIds.has(String(wireId))))
          .map(breakout => {
            const points = loomBreakoutPolyline(scene, breakout, offsets);
            return { loomId: plan.loomId, wireId: breakout.wireId, externalEnd: breakout.externalEnd,
              externalPoint: breakout.gatewayAtStart ? points.at(-1) : points[0],
              gatewayPoint: { ...breakout.gatewayPoint }, points };
          }));
      } else this.lastLiveLoomDragState = [];
      frameStats.staticWireMs = performance.now() - sectionStart;
    } else {
      this.recordAffectedWires(layerTrace, "staticWireLayer", renderOptions.wires ? "hidden" : "disabled");
    }
    sectionStart = performance.now();
    // Drag rendering uses a live overlay for selected objects. Skip their
    // static ranges here so the old-position simplified device does not remain
    // visible as a grey shadow while the live dragged copy moves.
    if (!renderOptions.hideStaticObjects) {
      this.drawStaticDevices(dragSession, layerTrace);
    } else {
      this.recordSelectedObjects(layerTrace, "staticDeviceLayer", "hidden");
    }
    frameStats.staticDeviceMs = performance.now() - sectionStart;
    sectionStart = performance.now();
    this.drawObjectGlows(scene, camera, renderOptions, dragSession, options, layerTrace);
    frameStats.objectGlowMs = performance.now() - sectionStart;
    sectionStart = performance.now();
    this.drawTextureDevices(scene, camera, renderOptions, dragSession, layerTrace, device => device.kind !== "area" && !device.visual?.referenceImage);
    frameStats.textureDrawMs = performance.now() - sectionStart;
    sectionStart = performance.now();
    frameStats.matrixInternalRoutes = this.drawMatrixInternalRoutes(dragSession, layerTrace);
    frameStats.matrixInternalRouteMs = performance.now() - sectionStart;
    const liveVertices = [];
    const liveBuildStart = performance.now();
    if (dragSession && !renderOptions.hideDragOverlay) {
      const offsets = dragSession.offsetMap();
      // During drag, selected devices and affected wires are drawn as a live
      // overlay. The cached static scene remains visible for everything else.
      const wireOverlayStart = performance.now();
      dragSession.affectedWireIds.forEach(wireId => {
        const wire = scene.getWire(wireId);
        let status = "disabled";
        if (wire && renderOptions.wires) {
          if (highlightedWireIds.has(wireId)) {
            pushWireSelection(liveVertices, scene, wire, offsets, renderOptions, null);
            status = "drawn-moving-selected";
          } else if (hoveredWireId === wireId) {
            pushWireHover(liveVertices, scene, wire, offsets, renderOptions, null);
            status = "drawn-moving-hover";
          } else {
            pushWire(liveVertices, scene, wire, offsets, WIRE_BASE_WIDTH, wireColor(wire, renderOptions), renderOptions, null);
            status = "drawn-moving";
          }
        }
        this.recordWireLayer(layerTrace, wireId, "liveDragWireOverlay", status);
      });
      selectedWireIds.forEach(wireId => {
        if (dragSession.affectedWireIds.has(wireId)) {
          this.recordWireLayer(layerTrace, wireId, "selectedWireOverlay", "suppressed-affected");
        }
      });
      if (hoveredWireId && dragSession.affectedWireIds.has(hoveredWireId)) {
        this.recordWireLayer(layerTrace, hoveredWireId, "hoverWireOverlay", "suppressed-affected");
      }
      frameStats.affectedWireOverlayMs = performance.now() - wireOverlayStart;
      frameStats.affectedWires = dragSession.affectedWireIds.size;
      const objectOverlayStart = performance.now();
      dragSession.selectedIds.forEach(id => {
        const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
        if (!device) return;
        // While dragging, textured devices keep their cached visual and move as
        // texture quads. The live overlay only draws selection affordances, so
        // we do not reintroduce the old square fallback body during drag.
        if (deviceUsesTextureLayer(device, renderOptions) && this.textureCache.getEntry(id)?.texture) {
          pushMatrixInternalRoutes(liveVertices, device, offsets, renderOptions, "normal");
          pushSelectionOutline(liveVertices, device, offsets);
          pushAdapterRotationHandle(liveVertices, device, camera, offsets);
          this.recordObjectLayer(layerTrace, id, "liveDragObjectOverlay", "drawn-moving-outline");
        } else {
          pushDevice(liveVertices, device, offsets, true, renderOptions);
          pushAdapterRotationHandle(liveVertices, device, camera, offsets);
          this.recordObjectLayer(layerTrace, id, "liveDragObjectOverlay", "drawn-moving-body");
        }
      });
      frameStats.selectedObjectOverlayMs = performance.now() - objectOverlayStart;
      frameStats.selectedObjects = dragSession.selectedIds.length;
    } else if (activeWireEdit?.wireId && renderOptions.wires) {
      // Route-point and orthogonal-segment edits mutate one wire's route
      // geometry live. Draw that wire from current scene data while suppressing
      // its cached static range so old route handles cannot ghost until drop.
      const wire = scene.getWire(activeWireEdit.wireId);
      if (wire) {
        pushWire(liveVertices, scene, wire, null, WIRE_BASE_WIDTH, wireColor(wire, renderOptions), renderOptions, null);
        this.recordWireLayer(layerTrace, wire.id, "liveRouteEditWireOverlay", "drawn-editing");
        frameStats.affectedWires = 1;
      }
    } else if (dragSession) {
      this.recordAffectedWires(layerTrace, "liveDragWireOverlay", "hidden");
      this.recordSelectedObjects(layerTrace, "liveDragObjectOverlay", "hidden");
    } else {
      const selectionStart = performance.now();
      if (!renderOptions.hideSelectionOverlay) {
        const hoverOverlayStart = performance.now();
        const hoveredDevice = interaction.hoveredDevice?.device || interaction.hoveredDevice || null;
        if (hoveredDevice && !(options.selectedIds || new Set()).has(hoveredDevice.id)) {
          pushHoverOutline(liveVertices, hoveredDevice, null);
          frameStats.objectHoverOverlays = 1;
        }
        frameStats.objectHoverOverlayMs = performance.now() - hoverOverlayStart;
        (options.selectedIds || new Set()).forEach(id => {
          const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
          if (device) {
            pushMatrixInternalRoutes(liveVertices, device, null, renderOptions, "highlight");
            pushSelectionOutline(liveVertices, device, null);
            pushAdapterRotationHandle(liveVertices, device, camera);
          }
        });
        if (hoveredDevice && !(options.selectedIds || new Set()).has(hoveredDevice.id)) {
          pushMatrixInternalRoutes(liveVertices, hoveredDevice, null, renderOptions, "hover");
        }
        highlightedWireIds.forEach(id => {
          if (staticSuppressedWireIds.has(id)) return;
          const wire = scene.getWire(id);
          if (wire && renderOptions.wires) {
            pushWireSelection(liveVertices, scene, wire, null, renderOptions, this.cableHopMap);
            this.recordWireLayer(layerTrace, id, "selectedWireOverlay", "drawn");
            if (renderOptions.routePoints && selectedWireIds.has(id) && !scene.isWireHiddenByLoom(id)) pushWireRoutePointHandles(liveVertices, scene, wire, null);
          }
        });
        this.lastSelectedLoomOverlay = null;
        for (const loomId of scene.selectedLoomIds || (scene.selectedLoomId ? [scene.selectedLoomId] : [])) {
          const { plan, loom, source } = loomRenderPresentation(scene, interaction, loomId);
          this.lastSelectedLoomOverlay = plan ? {
            loomId,
            source,
            plan,
            loom
          } : null;
          if (plan) {
            for (const section of plan.visibleTrunkSections || [plan.trunk]) {
              pushPolyline(liveVertices, section, 22, "rgba(251,121,4,.25)");
            }
            for (const head of [plan.headA, ...(plan.hiddenHeadB ? [] : [plan.headB])]) {
              pushCircleOutline(liveVertices, head, 17, 3, "#fb7904");
            }
            if (plan.portalPair) for (const point of [plan.portalPair.portalA, plan.portalPair.portalB]) {
              pushCircleOutline(liveVertices, point, 24, 3, "#fb7904");
            }
            for (const point of loom?.routePoints || []) {
              if (point.id === loom.jumpRouting?.entryAnchorId) continue;
              pushCircle(liveVertices, point, 5, "#fb7904");
              pushCircleOutline(liveVertices, point, 6, 1.5, "#ffffff");
            }
          }
        }
        if (hoveredWireId && !staticSuppressedWireIds.has(hoveredWireId) && !highlightedWireIds.has(hoveredWireId)) {
          const wire = scene.getWire(hoveredWireId);
          if (wire && renderOptions.wires) pushWireHover(liveVertices, scene, wire, null, renderOptions, this.cableHopMap);
        }
        if (renderOptions.wires) {
          for (const step of [...stageboxSelections.flat(), ...stageboxHover]) {
            if (step.type === "stagebox") pushPolyline(liveVertices, step.points, step.part === "trunk" ? WIRE_STATIC_WIDTH * 3 : 3.6, "#c4eaff");
            else if (stageboxHover.includes(step) && step.wireId !== hoveredWireId) {
              const wire = scene.getWire(step.wireId);
              if (wire) pushWireHover(liveVertices, scene, wire, null, renderOptions, this.cableHopMap);
            }
          }
        }
        frameStats.jumpLinkOverlays = pushJumpLinkOverlays(liveVertices, interaction, scene);
        // Jump nodes must stay visually on top of selected/hovered wire
        // emphasis. They are normally part of the static device buffer, so a
        // lightweight foreground pass redraws only visible jump nodes before
        // connector feedback and route-point handles are added.
        frameStats.jumpForegroundNodes = pushJumpNodeForeground(liveVertices, scene, camera, this.resolution, {
          selectedIds: options.selectedIds || new Set(),
          pairedJumpHighlightIds: interaction.pairedJumpHighlightIds || new Set(),
          hoveredDeviceId: hoveredDevice?.id || "",
          jumpHoverStates: interaction.loomJumpHoverStates || [],
          renderOptions,
          layerTrace,
          renderer: this
        });
      }
      frameStats.selectionOverlayMs = performance.now() - selectionStart;
    }
    sectionStart = performance.now();
    const relationCount = pushVisibleConnectorRelationshipVisuals(liveVertices, scene, camera, this.resolution, renderOptions, dragSession, layerTrace, this);
    frameStats.connectorRelationships = relationCount;
    const baseConnectorCount = pushVisibleConnectorNodes(liveVertices, scene, camera, this.resolution, renderOptions, dragSession, layerTrace, this);
    frameStats.connectorNodeMs = performance.now() - sectionStart;
    frameStats.connectorOverlayCount += baseConnectorCount;
    const interactionStart = performance.now();
    const interactionStats = pushInteractionOverlay(liveVertices, scene, interaction, renderOptions, dragSession, {
      suppressHoveredWire: !dragSession,
      camera,
      resolution: this.resolution,
    });
    frameStats.connectorOverlayCount += pushVisibleConnectorNodes(liveVertices, scene, camera, this.resolution,
      renderOptions, dragSession, layerTrace, this, true);
    frameStats.connectorNotWorkingMarks = pushVisibleConnectorNotWorkingMarks(liveVertices, scene, camera, this.resolution, renderOptions, dragSession);
    frameStats.interactionOverlayMs = performance.now() - interactionStart;
    frameStats.connectorOverlayCount += interactionStats.connectorOverlayCount || 0;
    frameStats.wirePreviewDrawn = interactionStats.wirePreviewDrawn || 0;
    frameStats.wirePlayback = interactionStats.wirePlayback || 0;
    frameStats.suppressedAffectedWireOverlays = interactionStats.suppressedAffectedWireOverlays || 0;
    frameStats.suppressedHoveredWireOverlays = interactionStats.suppressedHoveredWireOverlays || 0;
    frameStats.snapGuides = interactionStats.snapGuides || 0;
    frameStats.snapDebugVisuals = interactionStats.snapDebugVisuals || 0;
    frameStats.liveBuildMs = performance.now() - liveBuildStart;
    sectionStart = performance.now();
    this.liveVertexCount = upload(gl, this.liveBuffer, liveVertices);
    frameStats.liveUploadMs = performance.now() - sectionStart;
    sectionStart = performance.now();
    this.drawBuffer(this.liveBuffer, this.liveVertexCount);
    frameStats.liveDrawMs = performance.now() - sectionStart;
    sectionStart = performance.now();
    this.drawLabels(scene, camera, { ...options, renderOptions, layerTrace });
    frameStats.labelMs = performance.now() - sectionStart;
    frameStats.wireLabels = this.lastLabelStats.wires || 0;
    frameStats.deviceLabels = this.lastLabelStats.devices || 0;
    frameStats.rackLabels = this.lastLabelStats.racks || 0;
    frameStats.connectorLabels = this.lastLabelStats.connectorLabels || 0;
    frameStats.connectorInfoBoxes = this.lastLabelStats.connectorInfoBoxes || 0;
    frameStats.compactConnectorInfoBoxes = this.lastLabelStats.compactConnectorInfoBoxes || 0;
    frameStats.magnifiedConnectorInfoBoxes = this.lastLabelStats.magnifiedConnectorInfoBoxes || 0;
    frameStats.routePointHandles = this.lastLabelStats.routePointHandles || 0;
    frameStats.connectorTooltips = this.lastLabelStats.connectorTooltips || 0;
    frameStats.objectHoverTooltips = this.lastLabelStats.objectHoverTooltips || 0;
    frameStats.jumpNodeInfoBoxes = this.lastLabelStats.jumpNodeInfoBoxes || 0;
    frameStats.snapMeasureLabels = this.lastLabelStats.snapMeasureLabels || 0;
    const textureAfter = this.textureCache.stats();
    frameStats.textureBuilds = textureAfter.builds - textureBefore.builds;
    frameStats.textureRebuilds = textureAfter.rebuilds - textureBefore.rebuilds;
    frameStats.textureRebuildMs = frameStats.textureBuilds || frameStats.textureRebuilds
      ? (textureAfter.lastBuildMs || 0) + (textureAfter.lastUploadMs || 0)
      : 0;
    this.lastZoomDetailStats = {
      ...(this.lastZoomDetailStats || {}),
      textureRebuildsThisFrame: (frameStats.textureBuilds || 0) + (frameStats.textureRebuilds || 0)
    };
    frameStats.totalMs = performance.now() - start;
    this.lastFrameStats = frameStats;
    this.lastLayerTrace = layerTrace;
    if (layerTrace?.active) this.lastActiveLayerTrace = layerTrace;
    if (layerTrace && !layerTrace.active) layerTrace.lastActiveTrace = this.lastActiveLayerTrace;
    return frameStats.totalMs;
  }

  drawLabels(scene, camera, options = {}) {
    if (!this.labelContext || !this.labelCanvas) return;
    const ctx = this.labelContext;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!options.projectLayerPassIndex) ctx.clearRect(0, 0, this.resolution.width, this.resolution.height);
    const renderOptions = options.renderOptions || this.renderOptions;
    this.lastLabelStats = defaultLabelStats();
    this.lastConnectorInfoBoxHitRects = [];
    this.lastSharedBusLabelHitRects = [];
    this.lastZoomDetailStats = zoomDetailStatsForCamera(camera, 0, 0, null, 0);
    if (!renderOptions.labels || renderOptions.hideLabels) return;
    if (camera.zoom < 0.08) return;
    const view = {
      x: camera.x,
      y: camera.y,
      width: this.resolution.width / camera.zoom,
      height: this.resolution.height / camera.zoom
    };
    const visible = scene.spatialIndex.queryRect(view).map(item => item.payload?.device).filter(Boolean)
      .map(device => scene.canvasDeviceForId?.(device.id) || device);
    const dragSession = options.dragSession || null;
    const offsets = dragSession?.offsetMap();
    if (renderOptions.wires && !renderOptions.hideStaticWires && camera.zoom >= 0.35) {
      for (const plan of options.interactionState?.qsfpBreakoutPlans || []) {
        if (this.activeProjectLayerId && (plan.layerId || "layer-default") !== this.activeProjectLayerId) continue;
        drawQsfpBreakoutLabels(ctx, plan, camera);
      }
    }
    if (renderOptions.connectorMarkers) drawStageboxNodeBadges(ctx, visibleDevices(scene, camera, this.resolution)
      .filter(device => deviceVisible(device, renderOptions)), camera, offsets);
    const selectedIds = options.selectedIds || new Set();
    const selectedRackIds = new Set(options.selectedRackIds || []);
    const hoveredDevice = options.interactionState?.hoveredDevice?.device || options.interactionState?.hoveredDevice || null;
    const hoveredDeviceId = hoveredDevice?.id || "";
    const drawn = new Set();
    let rackLabelCount = 0;
    visibleRacks(scene, camera, this.resolution).forEach(rack => {
      const offset = rackDragOffset(rack, offsets);
      if (drawRackLabel(ctx, rack, camera, offset, selectedRackIds.has(rack.id))) rackLabelCount += 1;
      drawCompactRackPanelLabels(ctx, scene.compactRackLayout?.(rack.id), camera, offset);
    });
    let deviceLabelCount = 0;
    let deviceLabelsHidden = 0;
    let deviceLabelsTruncated = 0;
    const trackDeviceLabel = (device, tone, layerName) => {
      const result = drawDeviceLabel(ctx, device, camera, offsets, tone);
      if (result.drawn) deviceLabelCount += 1;
      if (result.hidden) deviceLabelsHidden += 1;
      if (result.truncated) deviceLabelsTruncated += 1;
      this.recordObjectLayer(
        options.layerTrace,
        device.id,
        "labelLayer",
        result.drawn
          ? result.truncated
            ? `${layerName}-truncated`
            : layerName
          : `${layerName}-hidden-small`
      );
    };
    if (visible.length <= 1500) {
      visible.forEach(device => {
        drawn.add(device.id);
        if (deviceVisible(device, renderOptions)) {
          const tone = selectedIds.has(device.id) ? "selected" : hoveredDeviceId === device.id ? "hover" : "normal";
          trackDeviceLabel(device, tone, "drawn");
        }
      });
    }
    selectedIds.forEach(id => {
      if (drawn.has(id)) return;
      const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
      if (!device) {
        this.recordObjectLayer(options.layerTrace, id, "labelLayer", "missing");
        return;
      }
      if (device && deviceVisible(device, renderOptions)) {
        trackDeviceLabel(device, "selected", "drawn-selected");
        drawn.add(id);
      }
    });
    if (hoveredDevice && !drawn.has(hoveredDevice.id) && deviceVisible(hoveredDevice, renderOptions)) {
      trackDeviceLabel(hoveredDevice, selectedIds.has(hoveredDevice.id) ? "selected" : "hover", "drawn-hover");
      drawn.add(hoveredDevice.id);
    }
    let jumpNodeInfoBoxCount = 0;
    const jumpInfoCandidates = new Map();
    visible.forEach(device => {
      if (device?.kind === "jump") jumpInfoCandidates.set(device.id, device);
    });
    selectedIds.forEach(id => {
      const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
      if (device?.kind === "jump") jumpInfoCandidates.set(device.id, device);
    });
    if (hoveredDevice?.kind === "jump") jumpInfoCandidates.set(hoveredDevice.id, hoveredDevice);
    jumpInfoCandidates.forEach(device => {
      if (deviceVisible(device, renderOptions) && drawJumpNodeInfoBox(ctx, scene, device, camera, offsets)) {
        jumpNodeInfoBoxCount += 1;
      }
    });
    let wireLabelCount = 0;
    if (renderOptions.wires) {
      const captionCovered = cableCaptionOcclusion(scene, offsets, this.activeProjectLayerId);
      const selectedWireIds = highlightedCableWireIds(scene, options.selectedWireIds);
      const hoveredWireId = options.interactionState?.hoveredWire?.wire?.id || options.interactionState?.hoveredWireId || "";
      const wireCandidates = new Map();
      const fullWireLabels = camera.zoom >= WIRE_LABEL_ZOOM_THRESHOLD;
      if (fullWireLabels) {
        scene.wireIndex.queryRect(view).forEach(item => {
          const wire = item.payload?.wire;
          if (wire) wireCandidates.set(wire.id, wire);
        });
      }
      selectedWireIds.forEach(id => {
        const wire = scene.getWire(id);
        if (wire) wireCandidates.set(id, wire);
      });
      if (hoveredWireId) {
        const wire = scene.getWire(hoveredWireId);
        if (wire) wireCandidates.set(hoveredWireId, wire);
      }
      dragSession?.affectedWireIds?.forEach(id => {
        const wire = scene.getWire(id);
        if (wire) wireCandidates.set(id, wire);
      });
      wireCandidates.forEach(wire => {
        if (!layerVisible(wire) || this.activeProjectLayerId &&
            (wire.layerId || DEFAULT_LAYER_ID) !== this.activeProjectLayerId) return;
        if (dragSession?.affectedWireIds?.has(wire.id)) {
          this.recordWireLayer(options.layerTrace, wire.id, "labelLayer", "suppressed-moving");
          return;
        }
        if (wire.hideLabel || scene.isWireHiddenByLoom(wire.id) || isPhysicalJumpWire(scene, wire)) return;
        if ((options.interactionState?.suppressedWireIds || new Set()).has(wire.id)) return;
        const selected = selectedWireIds.has(wire.id);
        const hovered = hoveredWireId === wire.id;
        const caption = wireCaption(scene, wire, selected || hovered);
        if (!caption) return;
        if (!drawWireLabel(ctx, scene, wire, camera, offsets, caption, captionCovered)) return;
        wireLabelCount += 1;
        this.recordWireLayer(options.layerTrace, wire.id, "labelLayer", "drawn");
      });
      // Playback reveals the Jump path, not its suspended caption. Keep portal
      // captions hidden for the whole trace, including selected/hovered pairs.
      const interaction = options.interactionState || {};
      const portals = new Map((interaction.wirePlayback?.active ? [] : interaction.jumpLinkOverlays || []).map(overlay => [overlay.id, overlay.points]));
      portals.forEach((points, id) => {
        const link = scene.getJumpLink(id);
        if (!link || !points?.length) return;
        drawPolylineLabel(ctx, points, camera, wireCaption(scene, link, true));
        wireLabelCount += 1;
      });
      for (const plan of scene.loomPlans) {
        const { plan: activePlan, loom } = loomRenderPresentation(scene, options.interactionState, plan.loomId);
        if (!loom || !loomLabelsVisible(scene, plan)) continue;
        const caption = [loom.name, `${activePlan.circuitCount} circuit${activePlan.circuitCount === 1 ? "" : "s"}`, loom.trunkLength]
          .filter(Boolean).join(" · ");
        const labelStyle = loomLabelStyle(loom);
        drawLoomSectionLabels(ctx, activePlan.visibleTrunkSections || [activePlan.trunk], camera, caption, labelStyle);
        drawLoomHeadLabels(ctx, activePlan, loom, camera, labelStyle);
        drawLoomPortalLabels(ctx, activePlan, camera);
        wireLabelCount += 1;
      }
    }
    const connectorLabelCount = drawVisibleConnectorLabels(
      ctx,
      scene,
      camera,
      renderOptions,
      dragSession,
      this.resolution,
      options.layerTrace,
      this
    );
    const infoBoxStats = drawVisibleConnectorInfoBoxes(
      ctx,
      scene,
      camera,
      renderOptions,
      dragSession,
      this.resolution,
      options.interactionState || {},
      this
    );
    const snapMeasureLabels = options.interactionState?.snapGuides?.measure && drawSnapMeasurementLabel(ctx, options.interactionState.snapGuides.measure, camera)
      ? 1
      : 0;
    let connectorTooltipCount = 0;
    if (!options.interactionState?.hoveredInfoBox) {
      const connectorTooltipEntries = connectorTooltipCandidates(scene, options.interactionState || {});
      connectorTooltipEntries.forEach(entry => {
        drawConnectorTooltip(ctx, entry, camera, offsets);
        connectorTooltipCount += 1;
      });
    }
    let objectHoverTooltipCount = 0;
    if (
      hoveredDevice
      && !dragSession
      && !options.interactionState?.hoveredInfoBox
      && camera.zoom < DEVICE_HOVER_TOOLTIP_ZOOM_THRESHOLD
      && drawObjectHoverTooltip(ctx, hoveredDevice, camera, offsets, options.interactionState?.hoverScreenPoint, this.resolution)
    ) {
      objectHoverTooltipCount = 1;
    }
    this.lastLabelStats = {
      devices: deviceLabelCount,
      racks: rackLabelCount,
      wires: wireLabelCount,
      connectorLabels: connectorLabelCount,
      connectorInfoBoxes: infoBoxStats.visible,
      compactConnectorInfoBoxes: infoBoxStats.compact,
      magnifiedConnectorInfoBoxes: infoBoxStats.magnified,
      routePointHandles: countRoutePointHandles(scene, options.selectedWireIds, options.interactionState),
      connectorTooltips: connectorTooltipCount,
      objectHoverTooltips: objectHoverTooltipCount,
      deviceLabelsHidden,
      deviceLabelsTruncated,
      snapMeasureLabels,
      jumpNodeInfoBoxes: jumpNodeInfoBoxCount
    };
  }

  drawGrid(camera) {
    const vertices = [];
    const width = this.resolution.width / camera.zoom;
    const height = this.resolution.height / camera.zoom;
    const step = adaptiveGridStep(camera.zoom);
    const minX = Math.floor(camera.x / step) * step;
    const maxX = camera.x + width;
    const minY = Math.floor(camera.y / step) * step;
    const maxY = camera.y + height;
    for (let x = minX; x <= maxX; x += step) {
      pushLine(vertices, { x, y: camera.y }, { x, y: maxY }, 1.1 / camera.zoom, Math.round(x / step) % 5 === 0 ? GRID_MAJOR : GRID_MINOR);
    }
    for (let y = minY; y <= maxY; y += step) {
      pushLine(vertices, { x: camera.x, y }, { x: maxX, y }, 1.1 / camera.zoom, Math.round(y / step) % 5 === 0 ? GRID_MAJOR : GRID_MINOR);
    }
    this.gridVertexCount = upload(this.gl, this.gridBuffer, vertices);
    this.drawBuffer(this.gridBuffer, this.gridVertexCount);
  }

  drawRackFrames(scene, camera, renderOptions, dragSession = null, drawOptions = {}, layerTrace = null) {
    if (renderOptions.hideStaticObjects) return 0;
    const vertices = [];
    const selectedRackIds = new Set(drawOptions.selectedRackIds || []);
    const dragOffsets = dragSession?.offsetMap() || null;
    const racks = visibleRacks(scene, camera, this.resolution);
    this.drawRackShells(racks, camera, dragOffsets, layerTrace);
    racks.forEach(rack => {
      if (!rack?.bounds) return;
      const offset = rackDragOffset(rack, dragOffsets);
      const rect = {
        x: rack.bounds.x + offset.dx,
        y: rack.bounds.y + offset.dy,
        width: rack.bounds.width,
        height: rack.bounds.height
      };
      const shellSource = rack.rackShellImage || rackShellStyle(rack.rackShell).src;
      const hasShellTexture = rack.presentationMode === "compact" && this.rackShellTextures.get(shellSource)?.texture;
      if (!hasShellTexture) {
        pushRoundedRect(vertices, rect, RACK_FRAME_RADIUS, RACK_FRAME_FILL);
        pushDashedRoundedBoxOutline(vertices, rect, RACK_FRAME_RADIUS, 2, RACK_FRAME_STROKE, 10, 7);
      }
      if (selectedRackIds.has(rack.id)) {
        pushDashedRoundedBoxOutline(vertices, inflateRect(rect, 4), RACK_FRAME_RADIUS + 4, 4, "rgba(251,121,4,.22)", 10, 7);
        pushDashedRoundedBoxOutline(vertices, inflateRect(rect, 2), RACK_FRAME_RADIUS + 2, 3, "rgba(251,121,4,.72)", 10, 7);
      }
      (rack.childDeviceIds || []).forEach(childId => {
        this.recordObjectLayer(layerTrace, childId, "rackFrameLayer", selectedRackIds.has(rack.id) ? "drawn-selected-rack" : "drawn-rack");
      });
      const compactLayout = scene.compactRackLayout?.(rack.id);
      compactLayout?.patchPanels.forEach(panel => {
        const panelRect = { ...panel.rect, x: panel.rect.x + offset.dx, y: panel.rect.y + offset.dy };
        panel.ports.forEach(port => pushLine(vertices,
          { x: port.lead.from.x + offset.dx, y: port.lead.from.y + offset.dy },
          { x: port.lead.to.x + offset.dx, y: port.lead.to.y + offset.dy },
          2.2, colorWithOpacity(port.lead.color, 0.62)));
        pushRoundedRect(vertices, panelRect, 5, "rgba(21,28,36,.96)");
        pushLine(vertices, { x: panelRect.x, y: panelRect.y }, { x: panelRect.x + panelRect.width, y: panelRect.y }, 2, "#fb7904");
        pushLine(vertices, { x: panelRect.x + panelRect.width, y: panelRect.y }, { x: panelRect.x + panelRect.width, y: panelRect.y + panelRect.height }, 2, "#fb7904");
        pushLine(vertices, { x: panelRect.x + panelRect.width, y: panelRect.y + panelRect.height }, { x: panelRect.x, y: panelRect.y + panelRect.height }, 2, "#fb7904");
        pushLine(vertices, { x: panelRect.x, y: panelRect.y + panelRect.height }, { x: panelRect.x, y: panelRect.y }, 2, "#fb7904");
        for (let slot = 1; slot <= panel.capacity; slot += 1) {
          if (panel.ports.some(port => port.slot === slot)) continue;
          pushCircleOutline(vertices, {
            x: panelRect.x + (panel.placementSide === "left" ? panelRect.width - 8 : 8),
            y: panelRect.y + 14 + (slot - 0.5) * 22
          }, 5.5, 1.2, "rgba(173,188,201,.62)", 14);
        }
      });
    });
    const count = vertices.length ? upload(this.gl, this.liveBuffer, vertices) : 0;
    this.drawBuffer(this.liveBuffer, count);
    return racks.length;
  }

  drawRackShells(racks, camera, offsets = null, layerTrace = null) {
    const gl = this.gl;
    const groups = new Map();
    for (const rack of racks) {
      if (rack?.presentationMode !== "compact") continue;
      const layout = this.textureScene?.compactRackLayout?.(rack.id);
      const bounds = layout?.shellBounds || rack.bounds;
      if (!bounds) continue;
      const shell = normalizeRackShell(rack.rackShell);
      const style = rackShellStyle(shell);
      const source = rack.rackShellImage || style.src;
      this.loadRackShellTexture(source);
      const textureEntry = this.rackShellTextures.get(source);
      if (!textureEntry?.texture) continue;
      const offset = rackDragOffset(rack, offsets);
      const rect = { ...bounds, x: bounds.x + offset.dx, y: bounds.y + offset.dy };
      const tint = parseColor(shell.color).slice(0, 3);
      const key = `${source}:${tint.map(value => Math.round(value * 255)).join(",")}`;
      const vertices = groups.get(key) || { tint, texture: textureEntry.texture, vertices: [] };
      for (const slice of rackShellSlices(style, rect)) {
        pushRackShellSlice(vertices.vertices, slice, style.sourceWidth, style.sourceHeight);
      }
      groups.set(key, vertices);
      this.recordObjectLayer(layerTrace, rack.id, "rackShellLayer", "drawn-rack-shell");
    }
    if (!groups.size) return;
    gl.useProgram(this.rackShellProgram);
    gl.uniform4f(this.rackShellViewLocation, camera.x, camera.y,
      this.resolution.width / camera.zoom, this.resolution.height / camera.zoom);
    gl.uniform1i(this.rackShellSamplerLocation, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.textureBuffer);
    gl.enableVertexAttribArray(this.rackShellPositionLocation);
    gl.vertexAttribPointer(this.rackShellPositionLocation, 2, gl.FLOAT, false, 4 * 4, 0);
    gl.enableVertexAttribArray(this.rackShellCoordLocation);
    gl.vertexAttribPointer(this.rackShellCoordLocation, 2, gl.FLOAT, false, 4 * 4, 2 * 4);
    groups.forEach(({ tint, texture, vertices }) => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform3f(this.rackShellTintLocation, ...tint);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 4);
    });
    gl.useProgram(this.program);
    gl.uniform4f(this.viewLocation, camera.x, camera.y,
      this.resolution.width / camera.zoom, this.resolution.height / camera.zoom);
  }

  drawBuffer(buffer, vertexCount) {
    if (!vertexCount) return;
    const gl = this.gl;
    const stride = 6 * 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(this.positionLocation);
    gl.vertexAttribPointer(this.positionLocation, 2, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(this.colorLocation);
    gl.vertexAttribPointer(this.colorLocation, 4, gl.FLOAT, false, stride, 2 * 4);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
  }

  clearLoomPreviewBuffers() {
    for (const item of this.loomPreviewBuffers?.values() || []) this.gl?.deleteBuffer(item.buffer);
    this.loomPreviewBuffers = null;
  }

  drawLoomPreview(scene, plan, offsets = null) {
    this.loomPreviewBuffers ||= new Map();
    if (offsets) plan = { ...plan, breakouts: plan.breakouts.map(breakout => ({ ...breakout,
      points: loomBreakoutPolyline(scene, breakout, offsets) })) };
    const sections = loomRenderSections(plan), active = new Set(), updatedSections = [];
    let vertexCount = 0;
    sections.forEach((section, index) => {
      const id = `${plan.loomId}:${index}`;
      active.add(id);
      // Only the moving physical section changes this key. The other section
      // retains both its vertices and GPU buffer throughout the gesture.
      const key = JSON.stringify([section.visibleTrunkSections, section.renderHeads,
        section.headA, section.headB, section.breakouts, section.portalPair, section.coreColors]);
      let cached = this.loomPreviewBuffers.get(id);
      if (!cached) {
        cached = { loomId: plan.loomId, buffer: this.gl.createBuffer(), key: "", count: 0 };
        this.loomPreviewBuffers.set(id, cached);
      }
      if (cached.key !== key) {
        cached.count = upload(this.gl, cached.buffer, verticesForLoomPlan(scene, section));
        cached.key = key; updatedSections.push(index);
      }
      this.drawBuffer(cached.buffer, cached.count);
      vertexCount += cached.count;
    });
    for (const [id, cached] of this.loomPreviewBuffers) if (cached.loomId === plan.loomId && !active.has(id)) {
      this.gl.deleteBuffer(cached.buffer); this.loomPreviewBuffers.delete(id);
    }
    this.lastLoomDragPreviewStats = { loomId: plan.loomId, circuits: plan.circuitCount,
      vertices: vertexCount, updatedSections, bufferCount: this.loomPreviewBuffers.size };
  }

  drawStaticWires(dragSession = null, layerTrace = null, suppressedWireIds = dragSession?.affectedWireIds || new Set()) {
    if (this.activeProjectLayerId) return this.drawProjectLayerRanges(this.staticWireBuffer,this.staticWireVertexCount,this.wireRangeMap,suppressedWireIds,'wire');
    const suppressIds = suppressedWireIds || new Set();
    if (!suppressIds.size) {
      this.drawBuffer(this.staticWireBuffer, this.staticWireVertexCount);
      return;
    }
    const skippedRanges = [...suppressIds]
      .map(id => this.wireRangeMap.get(id))
      .filter(Boolean)
      .sort((a, b) => a.offset - b.offset);
    suppressIds.forEach(id => {
      this.recordWireLayer(layerTrace, id, "staticWireLayer", this.wireRangeMap.has(id) ? "skipped" : "no-range");
    });
    this.drawBufferExceptRanges(this.staticWireBuffer, this.staticWireVertexCount, skippedRanges);
  }

  drawStaticDevices(dragSession = null, layerTrace = null) {
    if (this.activeProjectLayerId) return this.drawProjectLayerRanges(this.staticDeviceBuffer,this.staticDeviceVertexCount,this.deviceRangeMap,new Set(dragSession?.selectedIds || []));
    if (!dragSession?.selectedIds?.length) {
      this.drawBuffer(this.staticDeviceBuffer, this.staticDeviceVertexCount);
      return;
    }
    const skippedRanges = dragSession.selectedIds
      .map(id => this.deviceRangeMap.get(id))
      .filter(Boolean)
      .sort((a, b) => a.offset - b.offset);
    dragSession.selectedIds.forEach(id => {
      this.recordObjectLayer(layerTrace, id, "staticDeviceLayer", this.deviceRangeMap.has(id) ? "skipped" : "no-range");
    });
    this.drawBufferExceptRanges(this.staticDeviceBuffer, this.staticDeviceVertexCount, skippedRanges);
  }

  drawMatrixInternalRoutes(dragSession = null, layerTrace = null) {
    if (this.activeProjectLayerId) return this.drawProjectLayerRanges(this.matrixRouteBuffer,this.matrixRouteVertexCount,this.matrixRouteRangeMap,new Set(dragSession?.selectedIds || []));
    if (!this.matrixRouteVertexCount) return 0;
    if (!dragSession?.selectedIds?.length) {
      this.drawBuffer(this.matrixRouteBuffer, this.matrixRouteVertexCount);
      return this.matrixRouteVertexCount;
    }
    const skippedRanges = dragSession.selectedIds
      .map(id => this.matrixRouteRangeMap.get(id))
      .filter(Boolean)
      .sort((a, b) => a.offset - b.offset);
    dragSession.selectedIds.forEach(id => {
      this.recordObjectLayer(layerTrace, id, "matrixInternalRouteLayer", this.matrixRouteRangeMap.has(id) ? "skipped-during-drag" : "no-range");
    });
    this.drawBufferExceptRanges(this.matrixRouteBuffer, this.matrixRouteVertexCount, skippedRanges);
    return Math.max(0, this.matrixRouteVertexCount - skippedRanges.reduce((total, range) => total + range.count / 6, 0));
  }

  drawProjectLayerLabels(camera) {
    if (!this.labelCanvas || !this.labelContext) return;
    const gl=this.gl,vertices=[];
    // Composite labels into the same layer as their objects, not above later layers.
    if (!this.projectLayerLabelTexture) this.projectLayerLabelTexture=uploadOverlayTexture(gl,this.labelCanvas);
    else {
      gl.bindTexture(gl.TEXTURE_2D,this.projectLayerLabelTexture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.labelCanvas);
    }
    pushTextureRect(vertices,camera.x,camera.y,this.resolution.width/camera.zoom,this.resolution.height/camera.zoom);
    gl.useProgram(this.textureProgram);
    gl.uniform4f(this.textureViewLocation,camera.x,camera.y,this.resolution.width/camera.zoom,this.resolution.height/camera.zoom);
    gl.uniform1i(this.textureSamplerLocation,0);gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,this.projectLayerLabelTexture);gl.bindBuffer(gl.ARRAY_BUFFER,this.textureBuffer);
    gl.enableVertexAttribArray(this.texturePositionLocation);gl.vertexAttribPointer(this.texturePositionLocation,2,gl.FLOAT,false,16,0);
    gl.enableVertexAttribArray(this.textureCoordLocation);gl.vertexAttribPointer(this.textureCoordLocation,2,gl.FLOAT,false,16,8);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,vertices.length/4);
    gl.useProgram(this.program);
    this.labelContext.save();this.labelContext.setTransform(1,0,0,1,0,0);
    this.labelContext.clearRect(0,0,this.labelCanvas.width,this.labelCanvas.height);this.labelContext.restore();
  }

  drawProjectLayerRanges(buffer, count, ranges, excluded=new Set(), kind='device') {
    const skipped=[];
    for (const [id,range] of ranges) {
      const item=kind==='wire' ? id.startsWith('loom:') ? this.textureScene.looms.find(l=>l.id===id.slice(5)) : this.textureScene.getWire(id)
        : this.textureScene.canvasDeviceForId(id);
      if (excluded?.has(id) || !layerVisible(item) || (item?.layerId || DEFAULT_LAYER_ID)!==this.activeProjectLayerId) skipped.push(range);
    }
    skipped.sort((a,b)=>a.offset-b.offset);
    this.drawBufferExceptRanges(buffer,count,skipped);
    return count;
  }

  drawBufferExceptRanges(buffer, vertexCount, skippedRanges = []) {
    if (!vertexCount) return;
    if (!skippedRanges.length) {
      this.drawBuffer(buffer, vertexCount);
      return;
    }
    const gl = this.gl;
    const stride = 6 * 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(this.positionLocation);
    gl.vertexAttribPointer(this.positionLocation, 2, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(this.colorLocation);
    gl.vertexAttribPointer(this.colorLocation, 4, gl.FLOAT, false, stride, 2 * 4);

    let cursor = 0;
    skippedRanges.forEach(range => {
      const start = Math.max(0, range.offset);
      const end = Math.max(start, range.offset + range.count);
      if (start > cursor) {
        gl.drawArrays(gl.TRIANGLES, cursor / 6, (start - cursor) / 6);
      }
      cursor = Math.max(cursor, end);
    });
    const final = vertexCount * 6;
    if (cursor < final) {
      gl.drawArrays(gl.TRIANGLES, cursor / 6, (final - cursor) / 6);
    }
  }

  drawTextureDevices(scene, camera, renderOptions, dragSession = null, layerTrace = null, deviceFilter = null) {
    const start = performance.now();
    if (renderOptions.hideTextureLayer || !renderOptions.textureCacheEnabled || !renderOptions.texturedDevices) {
      this.lastTextureDrawStats = { drawMs: 0, drawCalls: 0, quads: 0, missing: 0, lodSkipped: 0 };
      this.recordSelectedObjects(layerTrace, "textureLayer", renderOptions.hideTextureLayer ? "hidden" : "disabled");
      return new Set();
    }
    if (renderOptions.lodMode && renderOptions.simplifiedCards && camera.zoom < 0.18) {
      this.lastTextureDrawStats = { drawMs: 0, drawCalls: 0, quads: 0, missing: 0, lodSkipped: 1 };
      this.recordSelectedObjects(layerTrace, "textureLayer", "lod-skipped");
      return new Set();
    }
    const gl = this.gl;
    const groups = new Map();
    const selected = dragSession ? new Set(dragSession.selectedIds) : new Set();
    let missing = 0;
    let quads = 0;
    const draggedTextureIds = new Set();

    const dragOffsets = dragSession?.offsetMap() || null;
    const addDevice = (device, reason = "drawn", offsets = null) => {
      if (this.activeProjectLayerId && (!layerVisible(device) || (device.layerId || DEFAULT_LAYER_ID)!==this.activeProjectLayerId)) return;
      if (!deviceVisible(device, renderOptions)) return;
      if (device.kind === "jump") {
        // Jump nodes are drawn by the live/static geometry path only. The
        // generic texture layer bakes rectangular device snapshots, which makes
        // a jump node look like two selectable objects stacked together.
        this.recordObjectLayer(layerTrace, device.id, "textureLayer", "skipped-jump-object");
        return;
      }
      const entry = this.textureCache.getEntry(device.id);
      if (!entry?.texture) {
        missing += 1;
        this.recordObjectLayer(layerTrace, device.id, "textureLayer", "missing-texture");
        return;
      }
      const vertices = groups.get(entry.texture) || [];
      pushTextureQuad(vertices, device, offsets);
      groups.set(entry.texture, vertices);
      quads += 1;
      if (selected.has(device.id)) draggedTextureIds.add(device.id);
      this.recordObjectLayer(layerTrace, device.id, "textureLayer", reason);
    };

    visibleDevices(scene, camera, this.resolution).forEach(device => {
      if (deviceFilter && !deviceFilter(device)) return;
      if (selected.has(device.id)) {
        this.recordObjectLayer(layerTrace, device.id, "textureLayer", "skipped-during-drag");
        return;
      }
      addDevice(device);
    });
    if (dragSession) {
      dragSession.selectedIds.forEach(id => {
        const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
        if (!device || device.kind === "jump") return;
        if (deviceFilter && !deviceFilter(device)) return;
        addDevice(device, "drawn-moving-texture", dragOffsets);
      });
    }

    gl.useProgram(this.textureProgram);
    gl.uniform4f(this.textureViewLocation, camera.x, camera.y, this.resolution.width / camera.zoom, this.resolution.height / camera.zoom);
    gl.uniform1i(this.textureSamplerLocation, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.textureBuffer);
    gl.enableVertexAttribArray(this.texturePositionLocation);
    gl.vertexAttribPointer(this.texturePositionLocation, 2, gl.FLOAT, false, 4 * 4, 0);
    gl.enableVertexAttribArray(this.textureCoordLocation);
    gl.vertexAttribPointer(this.textureCoordLocation, 2, gl.FLOAT, false, 4 * 4, 2 * 4);

    let drawCalls = 0;
    groups.forEach((vertices, texture) => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 4);
      drawCalls += 1;
    });

    gl.useProgram(this.program);
    gl.uniform4f(this.viewLocation, camera.x, camera.y, this.resolution.width / camera.zoom, this.resolution.height / camera.zoom);
    this.lastTextureDrawStats = {
      drawMs: performance.now() - start,
      drawCalls,
      quads,
      missing,
      lodSkipped: 0
    };
    return draggedTextureIds;
  }

  drawObjectGlows(scene, camera, renderOptions, dragSession = null, drawOptions = {}, layerTrace = null) {
    if (renderOptions.hideSelectionOverlay) return;
    const selectedIds = dragSession
      ? new Set(dragSession.selectedIds || [])
      : new Set(drawOptions.selectedIds || []);
    const hoveredDevice = drawOptions.interactionState?.hoveredDevice?.device || drawOptions.interactionState?.hoveredDevice || null;
    const dragOffsets = dragSession?.offsetMap() || null;
    const groups = new Map();
    const addGlow = (device, mode) => {
      if (!device || device.kind === "jump" || !deviceVisible(device, renderOptions)) return;
      const offset = dragOffsets?.get(device.id);
      const glowRect = objectGlowRect(device, offset);
      const entry = this.ensureGlowTexture(device, mode, glowRect);
      if (!entry?.texture) return;
      const x = glowRect.x - entry.padding;
      const y = glowRect.y - entry.padding;
      const vertices = groups.get(entry.texture) || [];
      const start = vertices.length;
      pushTextureRect(vertices, x, y, glowRect.width + entry.padding * 2, glowRect.height + entry.padding * 2);
      rotateAdapterTextureVertices(vertices, start, device, offset);
      groups.set(entry.texture, vertices);
      this.recordObjectLayer(
        layerTrace,
        device.id,
        mode === "selected" ? "selectedGlowLayer" : "hoverGlowLayer",
        "drawn-soft-texture"
      );
    };
    selectedIds.forEach(id => addGlow(scene.canvasDeviceForId?.(id) || scene.getDevice(id), "selected"));
    if (hoveredDevice && !selectedIds.has(hoveredDevice.id)) addGlow(hoveredDevice, "hover");
    if (!groups.size) return;

    const gl = this.gl;
    gl.useProgram(this.textureProgram);
    gl.uniform4f(this.textureViewLocation, camera.x, camera.y, this.resolution.width / camera.zoom, this.resolution.height / camera.zoom);
    gl.uniform1i(this.textureSamplerLocation, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.glowBuffer);
    gl.enableVertexAttribArray(this.texturePositionLocation);
    gl.vertexAttribPointer(this.texturePositionLocation, 2, gl.FLOAT, false, 4 * 4, 0);
    gl.enableVertexAttribArray(this.textureCoordLocation);
    gl.vertexAttribPointer(this.textureCoordLocation, 2, gl.FLOAT, false, 4 * 4, 2 * 4);
    groups.forEach((vertices, texture) => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 4);
    });
    gl.useProgram(this.program);
    gl.uniform4f(this.viewLocation, camera.x, camera.y, this.resolution.width / camera.zoom, this.resolution.height / camera.zoom);
  }

  ensureGlowTexture(device, mode = "selected", geometry = null) {
    const width = Math.max(1, Math.round(geometry?.width || device.width || 1));
    const height = Math.max(1, Math.round(geometry?.height || device.height || 1));
    const radius = Math.max(0, Math.round(geometry?.radius ?? (device.kind === "adapter" ? LEGACY_ADAPTER_RADIUS : LEGACY_DEVICE_RADIUS)));
    const padding = mode === "selected" ? 48 : 34;
    const key = `${mode}:${width}:${height}:${radius}:${padding}`;
    const existing = this.glowTextureCache.get(key);
    if (existing?.texture) return existing;

    const ratio = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2);
    const canvas = createRenderCanvas(
      Math.ceil((width + padding * 2) * ratio),
      Math.ceil((height + padding * 2) * ratio)
    );
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(ratio, ratio);
    ctx.clearRect(0, 0, width + padding * 2, height + padding * 2);
    ctx.lineJoin = "round";
    if (mode === "selected") {
      drawSoftRoundedGlow(ctx, padding, padding, width, height, radius, {
        color: [251, 121, 4],
        spread: 41,
        layers: 44,
        innerAlpha: 0.126,
        outerAlpha: 0.006,
        lineWidth: 3.4
      });
      drawSoftRoundedGlow(ctx, padding, padding, width, height, radius, {
        color: [251, 121, 4],
        spread: 14,
        layers: 18,
        innerAlpha: 0.14,
        outerAlpha: 0.011,
        lineWidth: 2.2
      });
    } else {
      drawSoftRoundedGlow(ctx, padding, padding, width, height, radius, {
        color: [50, 182, 255],
        spread: 26,
        layers: 22,
        innerAlpha: 0.16,
        outerAlpha: 0.008,
        lineWidth: 2.8
      });
    }

    const texture = uploadOverlayTexture(this.gl, canvas);
    const entry = { texture, width: canvas.width, height: canvas.height, padding };
    this.glowTextureCache.set(key, entry);
    return entry;
  }

  beginLayerTrace(scene, dragSession = null, renderOptions = this.renderOptions, traceOptions = {}) {
    if (!renderOptions.debugLayers) return null;
    const selectedIds = [...(dragSession?.selectedIds || [])];
    const affectedWireIds = [...(dragSession?.affectedWireIds || [])];
    const selectedWireIds = [...(traceOptions.selectedWireIds || [])];
    const hoveredWireId = traceOptions.hoveredWireId || "";
    const trace = {
      active: Boolean(dragSession),
      selectedIds,
      affectedWireIds,
      selectedWireIds,
      hoveredWireId,
      affectedSelectedWireIds: selectedWireIds.filter(id => dragSession?.affectedWireIds?.has(id)),
      affectedHoveredWireId: hoveredWireId && dragSession?.affectedWireIds?.has(hoveredWireId) ? hoveredWireId : "",
      options: {
        hideStaticObjects: Boolean(renderOptions.hideStaticObjects),
        hideStaticWires: Boolean(renderOptions.hideStaticWires),
        hideTextureLayer: Boolean(renderOptions.hideTextureLayer),
        hideDragOverlay: Boolean(renderOptions.hideDragOverlay),
        hideLabels: Boolean(renderOptions.hideLabels),
        hideSurfaces: Boolean(renderOptions.hideSurfaces),
        hideSelectionOverlay: Boolean(renderOptions.hideSelectionOverlay)
      },
      dragDelta: dragSession ? { dx: dragSession.dx, dy: dragSession.dy } : null,
      objects: selectedIds.map(id => {
        const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
        const offset = dragSession?.offsetMap().get(id) || { dx: 0, dy: 0 };
        const committed = device ? { x: device.x, y: device.y } : null;
        const expected = device ? { x: device.x + offset.dx, y: device.y + offset.dy } : null;
        return {
          id,
          label: device?.label || id,
          type: device?.kind || "missing",
          committedPosition: committed,
          dragDelta: { dx: offset.dx, dy: offset.dy },
          expectedLivePosition: expected,
          actualTexturePosition: null,
          actualLiveBodyPosition: expected,
          staticRange: formatRange(this.deviceRangeMap.get(id)),
          texture: "unknown",
          layers: {}
        };
      }),
      wires: affectedWireIds.map(id => {
        const wire = scene.getWire(id);
        return {
          id,
          staticRange: formatRange(this.wireRangeMap.get(id)),
          from: scene.wireEndpointDebug(wire, "from"),
          to: scene.wireEndpointDebug(wire, "to"),
          layers: {}
        };
      })
    };
    this.lastLayerTrace = trace;
    return trace;
  }

  recordSelectedObjects(trace, layer, status) {
    if (!trace) return;
    trace.objects.forEach(entry => {
      entry.layers[layer] = status;
    });
  }

  recordAffectedWires(trace, layer, status) {
    if (!trace) return;
    trace.wires.forEach(entry => {
      entry.layers[layer] = status;
    });
  }

  recordObjectLayer(trace, id, layer, status) {
    if (!trace || !id) return;
    const entry = trace.objects.find(item => item.id === id);
    if (!entry) return;
    entry.layers[layer] = status;
  }

  recordWireLayer(trace, id, layer, status) {
    if (!trace || !id) return;
    const entry = trace.wires.find(item => item.id === id);
    if (!entry) return;
    entry.layers[layer] = status;
  }
}

function formatRange(range) {
  if (!range) return null;
  return { offset: range.offset, count: range.count };
}

function adaptiveGridStep(zoom) {
  let step = 100;
  while (step * zoom < 18) step *= 2;
  while (step * zoom > 90 && step > 25) step /= 2;
  return step;
}

function visibleDevices(scene, camera, resolution) {
  const view = {
    x: camera.x,
    y: camera.y,
    width: resolution.width / camera.zoom,
    height: resolution.height / camera.zoom
  };
  return scene.spatialIndex.queryRect(view)
    .map(item => item.payload?.device)
    .filter(Boolean)
    .map(device => scene.canvasDeviceForId(device.id) || device);
}

function canvasRenderDevices(scene) {
  return (typeof scene?.renderDevices === "function" ? scene.renderDevices() : scene?.devices || []).filter(layerVisible);
}

function visibleRacks(scene, camera, resolution) {
  if (!scene?.racks?.length) return [];
  const view = {
    x: camera.x,
    y: camera.y,
    width: resolution.width / camera.zoom,
    height: resolution.height / camera.zoom
  };
  const hits = scene.rackIndex?.queryRect?.(view)
    .map(item => item.payload?.rack || item.rack)
    .filter(Boolean);
  return hits?.length ? hits : [];
}

function rackDragOffset(rack, offsetMap = null) {
  if (!rack?.childDeviceIds?.length || !offsetMap) return { dx: 0, dy: 0 };
  for (const childId of rack.childDeviceIds) {
    const offset = offsetMap.get(childId);
    if (offset) return offset;
  }
  return { dx: 0, dy: 0 };
}

function pushInteractionOverlay(vertices, scene, interaction = {}, renderOptions = DEFAULT_RENDER_OPTIONS, dragSession = null, overlayOptions = {}) {
  const stats = {
    connectorOverlayCount: 0,
    wirePreviewDrawn: 0,
    suppressedAffectedWireOverlays: 0,
    suppressedHoveredWireOverlays: 0,
    wirePlayback: 0,
    snapGuides: 0,
    snapDebugVisuals: 0
  };
  const wireCreateActive = Boolean(interaction.tempWire);
  const hoveredLoom = interaction.hoveredLoom;
  if (hoveredLoom?.loomId && renderOptions.wires) {
    const plan = loomRenderPresentation(scene, interaction, hoveredLoom.loomId)?.plan;
    if (plan) {
      if (hoveredLoom.part === "trunk") for (const section of plan.visibleTrunkSections || [plan.trunk]) {
        pushPolyline(vertices, section, 5.2, "rgba(50,182,255,.42)");
      }
      const gateway = hoveredLoom.part === "sideA" ? plan.headA
        : hoveredLoom.part === "sideB" ? plan.headB : null;
      if (gateway) {
        pushCircle(vertices, gateway, 16, "rgba(50,182,255,.16)");
        pushCircleOutline(vertices, gateway, 16, 3.5, "#65d1ff");
      }
    }
  }
  const portalPointForKey = key => {
    const [pairId, side] = String(key || "").split(":");
    const previewPlan = interaction.loomDragPreview?.plan;
    const plan = previewPlan?.portalPair?.id === pairId ? previewPlan
      : scene.loomPlans?.find(item => item.portalPair?.id === pairId);
    return side === "a" ? plan?.portalPair?.portalA : side === "b" ? plan?.portalPair?.portalB : null;
  };
  const hoveredPortalKey = interaction.hoveredLoomPortal?.key;
  const hoveredPortalPoint = portalPointForKey(hoveredPortalKey);
  if (hoveredPortalPoint) pushCircleOutline(vertices, hoveredPortalPoint, 25, 3.5, "#65d1ff");
  const selectedPortalPoint = portalPointForKey(interaction.selectedLoomPortalKey);
  if (selectedPortalPoint) pushCircleOutline(vertices, selectedPortalPoint, 28, 4, "#fb7904");
  const portalPlacement = interaction.loomPortalPlacement;
  if (portalPlacement) {
    pushCircle(vertices, portalPlacement.portalB, 18, "rgba(18,28,38,.72)");
    pushCircleOutline(vertices, portalPlacement.portalB, 20, 3, "rgba(101,209,255,.62)");
    pushCircleOutline(vertices, portalPlacement.portalA, 22, 2.5, "rgba(101,209,255,.46)");
  }
  const suppressedWireIds = interaction.suppressedWireIds || new Set();
  const hoveredWireId = interaction.hoveredWire?.wire?.id || interaction.hoveredWireId;
  if (hoveredWireId && (overlayOptions.suppressHoveredWire || suppressedWireIds.has(hoveredWireId))) {
    stats.suppressedHoveredWireOverlays += 1;
  } else if (hoveredWireId && renderOptions.wires && !dragSession?.affectedWireIds?.has(hoveredWireId)) {
    const wire = scene.getWire(hoveredWireId);
    if (wire) pushWireHover(vertices, scene, wire, null, renderOptions, renderOptions.cableHopMap);
  } else if (hoveredWireId && dragSession?.affectedWireIds?.has(hoveredWireId)) {
    stats.suppressedAffectedWireOverlays += 1;
  }
  const activeRoutePointKey = interaction.activeWireEdit?.mode === "route-point"
    ? `${interaction.activeWireEdit.wireId}:${interaction.activeWireEdit.pointIndex}`
    : "";
  (interaction.selectedRoutePoints || new Set()).forEach(key => {
    if (activeRoutePointKey && String(key).split(":")[0] === interaction.activeWireEdit?.wireId) return;
    const [wireId, indexText] = String(key).split(":");
    if (suppressedWireIds.has(wireId)) {
      stats.suppressedAffectedWireOverlays += 1;
      return;
    }
    if (dragSession?.affectedWireIds?.has(wireId)) {
      stats.suppressedAffectedWireOverlays += 1;
      return;
    }
    const wire = scene.getWire(wireId);
    const point = wire?.routePoints?.[Number(indexText)];
    if (point) pushRoutePointHighlight(vertices, point, 9, "#ff7904");
  });
  if (activeRoutePointKey && !suppressedWireIds.has(activeRoutePointKey.split(":")[0])) {
    const [wireId, indexText] = activeRoutePointKey.split(":");
    const point = scene.getWire(wireId)?.routePoints?.[Number(indexText)];
    if (point) pushRoutePointHighlight(vertices, point, 9, "#ff7904");
  }
  const routePointWireId = interaction.hoveredRoutePoint?.wire?.id;
  const routePoint = interaction.hoveredRoutePoint?.point;
  if (routePoint && !suppressedWireIds.has(routePointWireId) && !dragSession?.affectedWireIds?.has(routePointWireId)) {
    pushRoutePointHighlight(vertices, routePoint, 8, "#ffffff");
  } else if (routePoint) {
    stats.suppressedAffectedWireOverlays += 1;
  }

  (interaction.selectedConnectors || new Set()).forEach(key => {
    const [deviceId, connectorId] = String(key).split(":");
    const device = scene.getDevice(deviceId);
    const connector = device?.connectorsById.get(connectorId);
    if (device && connector) {
      if (isJumpConnectorHit({ device, connector })) return;
      const displayLayout = connectorDisplayLayoutForRender(scene, device);
      connectorDisplayAnchors(device, connector, displayLayout).forEach(anchor => {
        pushConnectorHighlight(
          vertices,
          scene.connectorAnchorWorldPoint(device, connector, anchor.id, displayLayout),
          connectorVisualRadius(device, overlayOptions.camera) + 5,
          "#ff7904",
          "selected"
        );
        stats.connectorOverlayCount += 1;
      });
    }
  });
  if (interaction.hoveredConnector?.point && !interaction.hoveredConnector.virtualSurfaceTarget && (wireCreateActive || !isJumpConnectorHit(interaction.hoveredConnector))) {
    pushConnectorHighlight(vertices, interaction.hoveredConnector.point, connectorVisualRadius(interaction.hoveredConnector.device, overlayOptions.camera) + 4, "#32b6ff", "hover");
    stats.connectorOverlayCount += 1;
  }

  const tempWires = interaction.tempWires?.length
    ? interaction.tempWires
    : interaction.tempWire
      ? [interaction.tempWire]
      : [];
  tempWires.forEach(tempWire => {
    if (!tempWire?.from || !tempWire?.to) return;
    const tempRoutePoints = Array.isArray(tempWire.routePoints) ? tempWire.routePoints : [];
    pushWireColorSegments(
      vertices,
      wirePolylineFromPoints(
        { routeStyle: tempWire.routeStyle || "bezier", routePoints: tempRoutePoints,
          manualRoute: tempWire.manualRoute },
        [tempWire.from, ...tempRoutePoints, tempWire.to],
        { fromDirection: tempWire.fromDirection, toDirection: tempWire.toDirection }
      ),
      3.4,
      tempWire,
      tempWire.color || "#32b6ff",
      tempWire.opacity || 1, scene
    );
    pushConnectorHighlight(vertices, tempWire.from, connectorVisualRadius(tempWire.sourceHit?.device, overlayOptions.camera) + 5, "#32b6ff", "source");
    stats.connectorOverlayCount += 1;
    if (tempWire.targetPoint && !tempWire.targetHit?.virtualSurfaceTarget) {
      pushConnectorHighlight(
        vertices,
        tempWire.targetPoint,
        connectorVisualRadius(tempWire.targetHit?.device, overlayOptions.camera) + 5,
        tempWire.validTarget ? "#30d158" : "#ff4f5f",
        tempWire.validTarget ? "target" : "invalid"
      );
      stats.connectorOverlayCount += 1;
    }
  });
  if (tempWires.length) stats.wirePreviewDrawn = tempWires.length;
  if (interaction.gatewayHover?.point) {
    pushCircle(vertices, interaction.gatewayHover.point, 22, "rgba(50,182,255,.24)");
    pushCircleOutline(vertices, interaction.gatewayHover.point, 17, 3, "#32b6ff");
  }
  if (interaction.loomPreview?.points?.length >= 2) {
    const preview = interaction.loomPreview;
    pushPolyline(vertices, wirePolylineFromPoints({ routeStyle: preview.routeStyle,
      manualRoute: preview.routeStyle === "orthogonal", routePoints: preview.points.slice(1, -1) },
    preview.points), 9, "rgba(50,182,255,.5)");
    pushCircle(vertices, preview.points[0], 8, "#d2dbe2");
  }

  if (interaction.jumpPlacementGhost?.center) {
    pushJumpNode(
      vertices,
      interaction.jumpPlacementGhost.center,
      interaction.jumpPlacementGhost.radius || 22,
      {
        role: interaction.jumpPlacementGhost.role || JUMP_NODE_ROLE.neutral,
        color: interaction.jumpPlacementGhost.color || JUMP_NODE_ROLE_COLORS.neutral,
        opacity: interaction.jumpPlacementGhost.opacity ?? 0.5
      }
    );
  }
  for (const device of interaction.multiCorePlacementPreview || []) pushDevice(vertices, device, null, false, renderOptions);

  if (interaction.marquee) {
    pushBoxOutline(vertices, interaction.marquee, 2.4, "rgba(50, 182, 255, .92)");
  }
  stats.wirePlayback = pushWirePlaybackOverlay(vertices, interaction.wirePlayback, scene);
  stats.snapGuides = pushSnapGuides(vertices, interaction.snapGuides, overlayOptions.camera, overlayOptions.resolution);
  if (renderOptions.snapDebugEnabled) {
    stats.snapDebugVisuals = pushSnapDebugVisual(vertices, interaction.snapDebugVisual, overlayOptions.camera);
  }
  return stats;
}

export function jumpLinkOverlayWidth(scene, overlay) {
  if (overlay.outputJumpId && multiCoreForJump(scene, overlay.outputJumpId)) return 8;
  const loom = overlay.outputJumpId && loomForJump(scene, overlay.outputJumpId);
  if (loom) {
    const plan = scene.loomPlans.find(item => item.loomId === loom.id);
    return loomBundleWidths(plan?.coreColors?.length).outerJacket;
  }
  return overlay.mode === "link-selected" ? 6.4
    : overlay.mode === "pair-selected" || overlay.mode === "selected" ? 5.9
    : overlay.mode === "preview" ? 5.4 : 4.8;
}

function pushJumpLinkOverlays(vertices, interaction = {}, scene = null) {
  let count = 0;
  const overlays = [
    ...(Array.isArray(interaction.jumpLinkOverlays) ? interaction.jumpLinkOverlays : []),
    interaction.jumpLinkPreview
  ].filter(item => item?.from && item?.to);
  overlays.forEach(overlay => {
    const selected = overlay.mode === "link-selected";
    const pairSelected = overlay.mode === "pair-selected" || overlay.mode === "selected";
    const points = Array.isArray(overlay.points) && overlay.points.length > 2
      ? overlay.points
      : jumpLinkBezierPolyline(overlay.from, overlay.to);
    const width = jumpLinkOverlayWidth(scene, overlay);
    const alpha = overlay.valid === false ? 0.58 : selected ? 0.98 : pairSelected ? 0.94 : overlay.mode === "hover" ? 0.82 : 0.9;
    const link = scene?.getJumpLink?.(overlay.id);
    const paths = link && sceneJumpLinkPhysicalWires(scene, link).some(wire => isWdmCable(scene, wire)) ? wdmInkRuns(points) : [points];
    if (selected) {
      paths.forEach(path => {
        pushPolyline(vertices, path, width + 11, "rgba(251,121,4,.16)");
        pushPolyline(vertices, path, width + 6, "rgba(255,255,255,.16)");
      });
    } else if (pairSelected) {
      paths.forEach(path => pushPolyline(vertices, path, width + 8, "rgba(251,121,4,.12)"));
    }
    paths.forEach(path => pushGradientPolyline(
      vertices,
      path,
      width,
      overlay.fromColor || JUMP_NODE_ROLE_COLORS.output,
      overlay.toColor || JUMP_NODE_ROLE_COLORS.input,
      alpha
    ));
    count += 1;
  });
  return count;
}

function pushWirePlaybackOverlay(vertices, playback = null, scene = null) {
  if (!playback?.active) return 0;
  const points = Array.isArray(playback.points) ? playback.points.filter(validPoint) : [];
  let count = 0;
  for (const point of playback.breakoutEndpoints || []) {
    pushCircleOutline(vertices, point, 18, 3, "#32b6ff");
  }
  let dot = playback.dot && validPoint(playback.dot) ? playback.dot : null;
  if (points.length >= 2) {
    const progress = wirePlaybackEase(playback.progress ?? 0);
    const traveled = polylineSlice(points, 0, progress);
    dot = dot || polylinePointAtDistance(points, polylineLength(points) * progress);
    if (traveled.length >= 2) {
      const wdm = isWdmCable(scene, scene?.getWire?.(playback.wireId));
      for (const path of wdm ? wdmInkRuns(traveled) : [traveled]) {
        pushPolyline(vertices, path, 17, "rgba(50,182,255,.14)");
        pushPolyline(vertices, path, 11, "rgba(50,182,255,.34)");
        pushPolyline(vertices, path, 7, "rgba(50,182,255,.70)");
      }
      count += 1;
    }
  }
  if (dot) {
    pushCircle(vertices, dot, 15, "rgba(50,182,255,.18)", 24);
    pushCircle(vertices, dot, 8, "#fb7904", 24);
    pushCircleOutline(vertices, dot, 9.5, 3, "#32b6ff", 24);
    count += 1;
  }
  return count;
}

function validPoint(point) {
  return Number.isFinite(Number(point?.x)) && Number.isFinite(Number(point?.y));
}

function pushJumpNodeForeground(vertices, scene, camera, resolution, {
  selectedIds = new Set(),
  pairedJumpHighlightIds = new Set(),
  hoveredDeviceId = "",
  jumpHoverStates = [],
  renderOptions = DEFAULT_RENDER_OPTIONS,
  layerTrace = null,
  renderer = null
} = {}) {
  let count = 0;
  visibleDevices(scene, camera, resolution).forEach(device => {
    if (device?.kind !== "jump" || !deviceVisible(device, renderOptions)) return;
    const selected = selectedIds.has(device.id);
    const paired = pairedJumpHighlightIds.has(device.id);
    const hovered = hoveredDeviceId === device.id;
    const center = jumpNodeCenter(device);
    const jumpHover = jumpHoverStates.find(state => state.jumpId === device.id);
    const radius = jumpNodeRenderRadius(device) * (jumpHover?.scale || 1);
    const visualRadius = jumpNodeVisualRadius(radius);
    if (selected || paired) pushJumpSelectionGlow(vertices, center, visualRadius, selected ? "selected" : "paired");
    if (selected) pushSelectionOutline(vertices, device, null);
    else if (hovered) pushHoverOutline(vertices, device, null);
    else if (paired) pushCircleOutline(vertices, center, visualRadius + 4.2, 1.35, "rgba(251,121,4,.6)", 34);
    pushJumpNode(vertices, center, radius, {
      role: device.visual?.jumpRole || JUMP_NODE_ROLE.neutral,
      color: device.visual?.jumpColor || jumpNodeRoleColor(device.visual?.jumpRole),
      bodyGlow: jumpNodeBodyGlowEnabled(device),
      bodyGlowScale: jumpNodeBodyGlowScale(device),
      pairedRing: jumpNodePairedRingEnabled(device),
      statusDotColor: jumpNodeStatusDotColor(device)
    });
    if (jumpHover?.active) pushCircleOutline(vertices, center, visualRadius + 5, 1.5,
      jumpHover.valid ? "#32b6ff" : "#ef4444", 40);
    renderer?.recordObjectLayer?.(
      layerTrace,
      device.id,
      "jumpForegroundLayer",
      selected ? "drawn-selected-body" : hovered ? "drawn-hover-body" : "drawn-body"
    );
    count += 1;
  });
  return count;
}

function pushVisibleConnectorRelationshipVisuals(vertices, scene, camera, resolution, renderOptions = DEFAULT_RENDER_OPTIONS, dragSession = null, layerTrace = null, renderer = null) {
  if (!renderOptions.connectorMarkers) return 0;
  const offsets = dragSession?.offsetMap() || null;
  const selectedIds = new Set(dragSession?.selectedIds || []);
  const drawn = new Set();
  let count = 0;
  const drawDeviceRelationships = (device, reason) => {
    if (!device || drawn.has(device.id)) return;
    if (!deviceVisible(device, renderOptions) || !deviceUsesTextureLayer(device, renderOptions)) return;
    if (device.kind === "jump" || isLedSurfaceKind(device)) return;
    const offset = offsets?.get(device.id);
    const baseX = device.x + (offset?.dx || 0);
    const baseY = device.y + (offset?.dy || 0);
    const displayLayout = connectorDisplayLayoutForRender(scene, device);
    count += pushConnectorMultiAnchorRelationships(vertices, scene, device, baseX, baseY, displayLayout);
    count += pushExplicitConnectorRelationships(vertices, scene, device, baseX, baseY, displayLayout);
    drawn.add(device.id);
    renderer?.recordObjectLayer?.(layerTrace, device.id, "connectorRelationshipLayer", reason);
  };
  visibleDevices(scene, camera, resolution).forEach(device => {
    if (selectedIds.has(device.id)) return;
    drawDeviceRelationships(device, "drawn-live");
  });
  selectedIds.forEach(id => drawDeviceRelationships(scene.canvasDeviceForId?.(id) || scene.getDevice(id), "drawn-moving-live"));
  return count;
}

function pushConnectorMultiAnchorRelationships(vertices, scene, device, baseX, baseY, displayLayout = null) {
  let count = 0;
  deviceConnectorsForRender(device).forEach(connector => {
    const anchors = connectorDisplayAnchors(device, connector, displayLayout);
    if (anchors.length < 2) return;
    const state = connectorRelationshipState(device, connector.id, scene);
    const opacity = state.occupied ? 0.10 : 0.18;
    const color = `rgba(50,182,255,${opacity})`;
    for (let index = 1; index < anchors.length; index += 1) {
      pushDashedLine(
        vertices,
        connectorAnchorRenderPoint(baseX, baseY, connector, anchors[index - 1], device),
        connectorAnchorRenderPoint(baseX, baseY, connector, anchors[index], device),
        2.1,
        color,
        8,
        6
      );
      count += 1;
    }
  });
  return count;
}

function pushExplicitConnectorRelationships(vertices, scene, device, baseX, baseY, displayLayout = null) {
  const relationships = normalizeConnectorRelationships(
    device.connectorRelationships || device.connectorTopology?.relationships,
    device.connectors || []
  );
  if (!relationships.length) return 0;
  let count = 0;
  relationships.forEach(relationship => {
    if (relationship.type === "exclusive") {
      const sharedLayout = displayLayout?.groups?.find(group => group.relationshipId === relationship.id);
      if (sharedLayout) {
        const cardId = sharedLayout.points[0]?.connector?.cardSlotId;
        const body = device.visual?.visualCards?.find(card => card.id === cardId) || { x: 0, width: device.width };
        count += pushSharedBusConnectorLines(vertices, sharedLayout, baseX, baseY, body, device);
      }
    } else if (relationship.type === "through") {
      count += pushThroughConnectorArrow(vertices, device, relationship, baseX, baseY, displayLayout);
    }
  });
  return count;
}

function pushSharedBusConnectorLines(vertices, layout, baseX, baseY, body, device = null) {
  const geometry = sharedBusOrthogonalSegments(layout, body, {
    nodeInset: SHARED_BUS_NODE_LINE_INSET, offsetX: baseX, offsetY: baseY
  });
  if (!geometry) return 0;
  const segments = [geometry.trunk, geometry.stem, ...geometry.branches];
  segments.forEach(({ x1, y1, x2, y2 }) => {
    const from = device?.kind === "adapter" ? adapterWorldPoint(device, { x: x1 - baseX, y: y1 - baseY },
      { dx: baseX - device.x, dy: baseY - device.y }) : { x: x1, y: y1 };
    const to = device?.kind === "adapter" ? adapterWorldPoint(device, { x: x2 - baseX, y: y2 - baseY },
      { dx: baseX - device.x, dy: baseY - device.y }) : { x: x2, y: y2 };
    pushLine(vertices, from, to, SHARED_BUS_LINE_STYLE.width, SHARED_BUS_LINE_STYLE.color);
  });
  return segments.length;
}

function pushThroughConnectorArrow(vertices, device, relationship, baseX, baseY, displayLayout = null) {
  const source = device.connectorsById?.get(relationship.sourceConnectorId);
  const target = device.connectorsById?.get(relationship.targetConnectorId);
  if (!source || !target || source.id === target.id) return 0;
  const from = connectorAnchorRenderPoint(baseX, baseY, source, primaryAnchorForRender(source, device, displayLayout), device);
  const to = connectorAnchorRenderPoint(baseX, baseY, target, primaryAnchorForRender(target, device, displayLayout), device);
  pushLine(vertices, from, to, 1.2, "rgba(50,182,255,.3)");
  return 1;
}

function connectorRelationshipArrowEndpoint(point, connector, other, isStart) {
  const bounds = connectorRelationshipFieldBounds(point, connector);
  const towardRight = Number(other?.x) >= Number(point?.x);
  if (bounds) {
    const gap = isStart ? 5 : 8;
    return {
      x: towardRight ? bounds.x + bounds.width + gap : bounds.x - gap,
      y: point.y
    };
  }
  const inset = isStart ? 12 : 18;
  return {
    x: point.x + (towardRight ? inset : -inset),
    y: point.y
  };
}

function connectorRelationshipFieldBounds(point, connector) {
  if (!point || !connector) return null;
  const fields = engineConnectorInfoFields(connector);
  if (!fields.length) return null;
  const rects = fields.map((field, index) => connectorInfoBoxWorldRect(point, connector, index, 1));
  return rects.reduce((bounds, rect) => {
    if (!bounds) return { ...rect };
    const x1 = Math.min(bounds.x, rect.x);
    const y1 = Math.min(bounds.y, rect.y);
    const x2 = Math.max(bounds.x + bounds.width, rect.x + rect.width);
    const y2 = Math.max(bounds.y + bounds.height, rect.y + rect.height);
    return {
      x: x1,
      y: y1,
      width: x2 - x1,
      height: y2 - y1
    };
  }, null);
}

function fallbackConnectorRelationshipArrowEndpoints(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const unitX = distance > 0 ? dx / distance : 0;
  const unitY = distance > 0 ? dy / distance : 0;
  const startInset = 12;
  const endInset = 18;
  const canInset = distance > startInset + endInset + 8;
  return {
    start: canInset
      ? { x: from.x + unitX * startInset, y: from.y + unitY * startInset }
      : { x: from.x, y: from.y },
    end: canInset
      ? { x: to.x - unitX * endInset, y: to.y - unitY * endInset }
      : { x: to.x, y: to.y }
  };
}

function pushSmallArrowHead(vertices, from, to, color) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length < 2) return;
  const ux = dx / length;
  const uy = dy / length;
  const px = -uy;
  const py = ux;
  const tip = {
    x: to.x - ux * 9,
    y: to.y - uy * 9
  };
  const left = {
    x: tip.x - ux * 9 + px * 5,
    y: tip.y - uy * 9 + py * 5
  };
  const right = {
    x: tip.x - ux * 9 - px * 5,
    y: tip.y - uy * 9 - py * 5
  };
  pushLine(vertices, left, tip, 1.6, color);
  pushLine(vertices, right, tip, 1.6, color);
}

function pushVisibleConnectorNodes(vertices, scene, camera, resolution, renderOptions = DEFAULT_RENDER_OPTIONS, dragSession = null, layerTrace = null, renderer = null, stageboxes = false) {
  if (!renderOptions.connectorMarkers) return 0;
  const offsets = dragSession?.offsetMap() || null;
  const selectedIds = new Set(dragSession?.selectedIds || []);
  const drawn = new Set();
  let count = 0;
  const drawDeviceConnectors = (device, reason) => {
    if (!device || drawn.has(device.id)) return;
    if (Boolean(device.visual?.stageboxEndId) !== stageboxes) return;
    if (!deviceVisible(device, renderOptions) || !deviceUsesTextureLayer(device, renderOptions)) return;
    if (device.kind === "jump" || isLedSurfaceKind(device)) return;
    const offset = offsets?.get(device.id);
    const baseX = device.x + (offset?.dx || 0);
    const baseY = device.y + (offset?.dy || 0);
    const displayLayout = connectorDisplayLayoutForRender(scene, device);
    deviceConnectorsForRender(device).forEach(connector => {
      connectorDisplayAnchors(device, connector, displayLayout).forEach(anchor => {
        const opacity = connectorAnchorRenderOpacity(scene, device, connector, anchor);
        const point = connectorAnchorRenderPoint(baseX, baseY, connector, anchor, device);
        pushConnectorNode(vertices, point, { ...connector, side: anchor.side, __renderOpacity: opacity }, device, renderOptions, camera);
        count += 1;
      });
    });
    drawn.add(device.id);
    renderer?.recordObjectLayer?.(layerTrace, device.id, "connectorNodeLayer", reason);
  };
  visibleDevices(scene, camera, resolution).forEach(device => {
    if (selectedIds.has(device.id)) return;
    drawDeviceConnectors(device, "drawn-live");
  });
  selectedIds.forEach(id => drawDeviceConnectors(scene.canvasDeviceForId?.(id) || scene.getDevice(id), "drawn-moving-live"));
  return count;
}

function pushVisibleConnectorNotWorkingMarks(vertices, scene, camera, resolution, renderOptions = DEFAULT_RENDER_OPTIONS, dragSession = null) {
  if (!renderOptions.connectorMarkers) return 0;
  const offsets = dragSession?.offsetMap() || null;
  const selectedIds = new Set(dragSession?.selectedIds || []);
  const drawn = new Set();
  let count = 0;
  const drawDeviceConnectorMarks = device => {
    if (!device || drawn.has(device.id)) return;
    if (!deviceVisible(device, renderOptions)) return;
    if (device.kind === "jump" || isLedSurfaceKind(device)) return;
    const offset = offsets?.get(device.id);
    const baseX = device.x + (offset?.dx || 0);
    const baseY = device.y + (offset?.dy || 0);
    const displayLayout = connectorDisplayLayoutForRender(scene, device);
    deviceConnectorsForRender(device).forEach(connector => {
      if (!connectorIsNotWorking(connector)) return;
      connectorDisplayAnchors(device, connector, displayLayout).forEach(anchor => {
        const point = connectorAnchorRenderPoint(baseX, baseY, connector, anchor, device);
        count += pushConnectorNotWorkingMark(vertices, point, connector, device, camera);
      });
    });
    drawn.add(device.id);
  };
  visibleDevices(scene, camera, resolution).forEach(drawDeviceConnectorMarks);
  selectedIds.forEach(id => drawDeviceConnectorMarks(scene.canvasDeviceForId?.(id) || scene.getDevice(id)));
  return count;
}

function primaryAnchorForRender(connector = {}, device = {}, displayLayout = null) {
  const anchors = connectorDisplayAnchors(device, connector, displayLayout);
  return anchors
    .find(anchor => anchor.id === connector.primaryAnchorId)
    || anchors[0]
    || { id: "", side: connector.side || "left", x: connectorRenderX(connector, device), y: connectorRenderY(connector, device) };
}

function connectorAnchorRenderPoint(baseX, baseY, connector, anchor, device = {}) {
  const local = {
    x: Number.isFinite(Number(anchor?.x)) ? Number(anchor.x) : connectorRenderX(connector, device),
    y: Number.isFinite(Number(anchor?.y)) ? Number(anchor.y) : connectorRenderY(connector, device)
  };
  return device.kind === "adapter"
    ? adapterWorldPoint(device, local, { dx: baseX - device.x, dy: baseY - device.y })
    : { x: baseX + local.x, y: baseY + local.y };
}

function connectorAnchorRenderOpacity(scene, device, connector, anchor) {
  if (!scene || !device || !connector) return 1;
  const state = connectorRelationshipState(device, connector.id, scene);
  if (state.activeExclusiveMemberId && state.activeExclusiveMemberId !== connector.id) return 0.16;
  const anchors = connectorVisualAnchors(connector, device);
  if (anchors.length < 2) return 1;
  const usedAnchors = externalWireAnchorIdsForConnector(scene, device, connector, anchors);
  if (usedAnchors.size && !usedAnchors.has(anchor.id)) return 0.16;
  return 1;
}

function externalWireAnchorIdsForConnector(scene, device, connector, anchors = []) {
  const result = new Set();
  const fallbackAnchorId = connector.primaryAnchorId || anchors[0]?.id || "";
  scene.connectorExternalWireIds(device.id, connector.id).forEach(wireId => {
    const wire = scene.getWire(wireId);
    if (!wire) return;
    if (wire.fromDeviceId === device.id && wire.fromConnectorId === connector.id) {
      result.add(wire.fromAnchorId || fallbackAnchorId);
    }
    if (wire.toDeviceId === device.id && wire.toConnectorId === connector.id) {
      result.add(wire.toAnchorId || fallbackAnchorId);
    }
  });
  return result;
}

function pushConnectorHighlight(vertices, point, size, color, mode = "hover") {
  const glowColor = mode === "invalid" ? "rgba(255,79,95,.2)" : mode === "selected" ? "rgba(255,121,4,.2)" : "rgba(50,182,255,.18)";
  pushCircle(vertices, point, size + 8, glowColor, 22);
  pushCircleOutline(vertices, point, size + 4, 3.4, color, 24);
  pushCircleOutline(vertices, point, Math.max(4, size - 2), 2.2, "#ffffff", 24);
}

function pushRoutePointHighlight(vertices, point, size, color) {
  pushCircle(vertices, point, size, color);
  pushCircleOutline(vertices, point, size + 3, 2.2, "#ffffff");
}

function pushBoxOutline(vertices, rect, width, color) {
  pushLine(vertices, { x: rect.x, y: rect.y }, { x: rect.x + rect.width, y: rect.y }, width, color);
  pushLine(vertices, { x: rect.x + rect.width, y: rect.y }, { x: rect.x + rect.width, y: rect.y + rect.height }, width, color);
  pushLine(vertices, { x: rect.x + rect.width, y: rect.y + rect.height }, { x: rect.x, y: rect.y + rect.height }, width, color);
  pushLine(vertices, { x: rect.x, y: rect.y + rect.height }, { x: rect.x, y: rect.y }, width, color);
}

function pushRoundedRect(vertices, rect, radius, color) {
  const r = Math.max(0, Math.min(radius, rect.width / 2, rect.height / 2));
  if (r <= 0.25) {
    pushRect(vertices, rect.x, rect.y, rect.width, rect.height, color);
    return;
  }
  pushRect(vertices, rect.x + r, rect.y, Math.max(0, rect.width - r * 2), rect.height, color);
  pushRect(vertices, rect.x, rect.y + r, rect.width, Math.max(0, rect.height - r * 2), color);
  pushCircle(vertices, { x: rect.x + r, y: rect.y + r }, r, color, 16);
  pushCircle(vertices, { x: rect.x + rect.width - r, y: rect.y + r }, r, color, 16);
  pushCircle(vertices, { x: rect.x + rect.width - r, y: rect.y + rect.height - r }, r, color, 16);
  pushCircle(vertices, { x: rect.x + r, y: rect.y + rect.height - r }, r, color, 16);
}

function pushDashedBoxOutline(vertices, rect, width, color, dash = 8, gap = 5) {
  pushDashedLine(vertices, { x: rect.x, y: rect.y }, { x: rect.x + rect.width, y: rect.y }, width, color, dash, gap);
  pushDashedLine(vertices, { x: rect.x + rect.width, y: rect.y }, { x: rect.x + rect.width, y: rect.y + rect.height }, width, color, dash, gap);
  pushDashedLine(vertices, { x: rect.x + rect.width, y: rect.y + rect.height }, { x: rect.x, y: rect.y + rect.height }, width, color, dash, gap);
  pushDashedLine(vertices, { x: rect.x, y: rect.y + rect.height }, { x: rect.x, y: rect.y }, width, color, dash, gap);
}

function pushDashedRoundedBoxOutline(vertices, rect, radius, width, color, dash = 8, gap = 5) {
  const points = roundedRectPolyline(rect, radius, 6);
  for (let index = 1; index < points.length; index += 1) {
    pushDashedLine(vertices, points[index - 1], points[index], width, color, dash, gap);
  }
}

function roundedRectPolyline(rect, radius, steps = 6) {
  const r = Math.max(0, Math.min(radius, rect.width / 2, rect.height / 2));
  if (r <= 0.25) {
    return [
      { x: rect.x, y: rect.y },
      { x: rect.x + rect.width, y: rect.y },
      { x: rect.x + rect.width, y: rect.y + rect.height },
      { x: rect.x, y: rect.y + rect.height },
      { x: rect.x, y: rect.y }
    ];
  }
  const points = [];
  const addPoint = (x, y) => points.push({ x, y });
  const addArc = (cx, cy, start, end) => {
    for (let index = 0; index <= steps; index += 1) {
      const t = index / steps;
      const angle = start + (end - start) * t;
      addPoint(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    }
  };
  addPoint(rect.x + r, rect.y);
  addPoint(rect.x + rect.width - r, rect.y);
  addArc(rect.x + rect.width - r, rect.y + r, -Math.PI / 2, 0);
  addPoint(rect.x + rect.width, rect.y + rect.height - r);
  addArc(rect.x + rect.width - r, rect.y + rect.height - r, 0, Math.PI / 2);
  addPoint(rect.x + r, rect.y + rect.height);
  addArc(rect.x + r, rect.y + rect.height - r, Math.PI / 2, Math.PI);
  addPoint(rect.x, rect.y + r);
  addArc(rect.x + r, rect.y + r, Math.PI, Math.PI * 1.5);
  points.push({ ...points[0] });
  return points;
}

function pushDashedLine(vertices, from, to, width, color, dash = 8, gap = 5) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (!length) return;
  const ux = dx / length;
  const uy = dy / length;
  const step = Math.max(1, dash + gap);
  for (let cursor = 0; cursor < length; cursor += step) {
    const start = cursor;
    const end = Math.min(length, cursor + dash);
    if (end <= start) continue;
    pushLine(
      vertices,
      { x: from.x + ux * start, y: from.y + uy * start },
      { x: from.x + ux * end, y: from.y + uy * end },
      width,
      color
    );
  }
}

function pushRoundedBoxOutline(vertices, rect, radius, width, color) {
  const r = Math.max(0, Math.min(radius, rect.width / 2, rect.height / 2));
  if (r <= 0.25) {
    pushBoxOutline(vertices, rect, width, color);
    return;
  }
  const x = rect.x;
  const y = rect.y;
  const x2 = rect.x + rect.width;
  const y2 = rect.y + rect.height;
  const steps = 5;
  const points = [];
  const addPoint = (px, py) => points.push({ x: px, y: py });
  const addArc = (cx, cy, start, end) => {
    for (let index = 0; index <= steps; index += 1) {
      const t = index / steps;
      const angle = start + (end - start) * t;
      addPoint(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    }
  };
  addPoint(x + r, y);
  addPoint(x2 - r, y);
  addArc(x2 - r, y + r, -Math.PI / 2, 0);
  addPoint(x2, y2 - r);
  addArc(x2 - r, y2 - r, 0, Math.PI / 2);
  addPoint(x + r, y2);
  addArc(x + r, y2 - r, Math.PI / 2, Math.PI);
  addPoint(x, y + r);
  addArc(x + r, y + r, Math.PI, Math.PI * 1.5);
  for (let index = 0; index < points.length - 1; index += 1) {
    pushLine(vertices, points[index], points[index + 1], width, color);
  }
  pushLine(vertices, points[points.length - 1], points[0], width, color);
}

function pushSnapGuides(vertices, guides, camera, resolution) {
  if (!guides || !camera || !resolution) return 0;
  const allowViewportFallback = guides.allowViewportFallback !== false;
  const isGuideCoordinate = value => value !== null
    && value !== undefined
    && value !== ""
    && Number.isFinite(Number(value));
  const view = {
    x: camera.x,
    y: camera.y,
    width: resolution.width / camera.zoom,
    height: resolution.height / camera.zoom
  };
  const width = Math.max(1.2, 2.4 / Math.max(0.05, camera.zoom));
  const guideColor = "rgba(50, 182, 255, .92)";
  const measureColor = "rgba(50, 182, 255, .82)";
  const guideDash = 14 / Math.max(0.05, camera.zoom);
  const guideGap = 8 / Math.max(0.05, camera.zoom);
  let count = 0;
  if (guides.edgeX
    && Number.isFinite(Number(guides.edgeX.x))
    && Number.isFinite(Number(guides.edgeX.y1))
    && Number.isFinite(Number(guides.edgeX.y2))) {
    const edge = guides.edgeX;
    pushDashedLine(
      vertices,
      { x: Number(edge.x), y: Number(edge.y1) },
      { x: Number(edge.x), y: Number(edge.y2) },
      width,
      guideColor,
      guideDash,
      guideGap
    );
    count += 1;
  } else if (allowViewportFallback && isGuideCoordinate(guides.x)) {
    const x = Number(guides.x);
    pushDashedLine(vertices, { x, y: view.y }, { x, y: view.y + view.height }, width, guideColor, guideDash, guideGap);
    count += 1;
  }
  if (guides.edgeY
    && Number.isFinite(Number(guides.edgeY.y))
    && Number.isFinite(Number(guides.edgeY.x1))
    && Number.isFinite(Number(guides.edgeY.x2))) {
    const edge = guides.edgeY;
    pushDashedLine(
      vertices,
      { x: Number(edge.x1), y: Number(edge.y) },
      { x: Number(edge.x2), y: Number(edge.y) },
      width,
      guideColor,
      guideDash,
      guideGap
    );
    count += 1;
  } else if (allowViewportFallback && isGuideCoordinate(guides.y)) {
    const y = Number(guides.y);
    pushDashedLine(vertices, { x: view.x, y }, { x: view.x + view.width, y }, width, guideColor, guideDash, guideGap);
    count += 1;
  }
  const measure = guides.measure;
  if (measure?.axis === "y") {
    const tick = 14 / Math.max(0.05, camera.zoom);
    pushLine(vertices, { x: measure.x, y: measure.y1 }, { x: measure.x, y: measure.y2 }, width, measureColor);
    pushLine(vertices, { x: measure.x - tick, y: measure.y1 }, { x: measure.x + tick, y: measure.y1 }, width, measureColor);
    pushLine(vertices, { x: measure.x - tick, y: measure.y2 }, { x: measure.x + tick, y: measure.y2 }, width, measureColor);
    count += 3;
  } else if (measure?.axis === "x") {
    const tick = 14 / Math.max(0.05, camera.zoom);
    pushLine(vertices, { x: measure.x1, y: measure.y }, { x: measure.x2, y: measure.y }, width, measureColor);
    pushLine(vertices, { x: measure.x1, y: measure.y - tick }, { x: measure.x1, y: measure.y + tick }, width, measureColor);
    pushLine(vertices, { x: measure.x2, y: measure.y - tick }, { x: measure.x2, y: measure.y + tick }, width, measureColor);
    count += 3;
  }
  return count;
}

function pushSnapDebugVisual(vertices, visual, camera) {
  if (!visual || !camera) return 0;
  const zoom = Math.max(0.05, Number(camera.zoom) || 1);
  let count = 0;
  const outlineWidth = Math.max(1.2, 2 / zoom);
  if (visual.rawRect) {
    pushDashedBoxOutline(vertices, visual.rawRect, outlineWidth, "rgba(255,255,255,.72)", 10 / zoom, 6 / zoom);
    count += 1;
  }
  if (visual.finalRect) {
    pushBoxOutline(vertices, visual.finalRect, Math.max(1.6, 2.8 / zoom), "rgba(255,121,4,.95)");
    count += 1;
  }
  if (visual.pointerWorld) {
    const radius = Math.max(5, 7 / zoom);
    pushCircleOutline(vertices, visual.pointerWorld, radius, Math.max(1.4, 2.2 / zoom), "rgba(50,182,255,.95)", 18);
    pushLine(
      vertices,
      { x: visual.pointerWorld.x - radius * 1.55, y: visual.pointerWorld.y },
      { x: visual.pointerWorld.x + radius * 1.55, y: visual.pointerWorld.y },
      Math.max(1, 1.4 / zoom),
      "rgba(50,182,255,.72)"
    );
    pushLine(
      vertices,
      { x: visual.pointerWorld.x, y: visual.pointerWorld.y - radius * 1.55 },
      { x: visual.pointerWorld.x, y: visual.pointerWorld.y + radius * 1.55 },
      Math.max(1, 1.4 / zoom),
      "rgba(50,182,255,.72)"
    );
    count += 1;
  }
  return count;
}

function pushDevice(vertices, device, offsets = null, selected = false, options = DEFAULT_RENDER_OPTIONS) {
  if (!deviceVisible(device, options)) return;
  const offset = offsets?.get(device.id);
  const x = device.x + (offset?.dx || 0);
  const y = device.y + (offset?.dy || 0);
  if (device.kind === "jump") {
    const center = jumpNodeCenter(device, offset);
    const radius = jumpNodeRenderRadius(device);
    const visualRadius = jumpNodeVisualRadius(radius);
    if (selected) pushJumpSelectionGlow(vertices, center, visualRadius, "selected");
    if (selected) pushSelectionOutline(vertices, device, offsets);
    pushJumpNode(vertices, center || { x: x + device.width / 2, y: y + device.height / 2 }, radius, {
      role: device.visual?.jumpRole || JUMP_NODE_ROLE.neutral,
      color: device.visual?.jumpColor || jumpNodeRoleColor(device.visual?.jumpRole),
      bodyGlow: jumpNodeBodyGlowEnabled(device),
      bodyGlowScale: jumpNodeBodyGlowScale(device),
      pairedRing: jumpNodePairedRingEnabled(device),
      statusDotColor: jumpNodeStatusDotColor(device)
    });
    return;
  }
  if (selected) pushSelectionOutline(vertices, device, offsets);
  if (device.kind === "adapter") {
    // Fallback geometry must still look like a Legacy adapter/breakout. Do
    // not draw the normal solid device body here; texture misses/loading would
    // otherwise flash a completely different object type.
    const start = vertices.length;
    pushRect(vertices, x, y, device.width, device.height, "rgba(50, 182, 255, .08)");
    pushAdapterFallbackInternalWires(vertices, device, x, y);
    pushDashedBoxOutline(vertices, { x, y, width: device.width, height: device.height }, 3, "#32b6ff", 9, 6);
    rotateAdapterVertices(vertices, start, device, offset);
    return;
  }
  const fill = isLedSurfaceKind(device)
      ? "rgba(75, 75, 75, .72)"
      : device.color || DEVICE_FILL;
  pushRect(vertices, x, y, device.width, device.height, fill);
  pushLine(vertices, { x, y }, { x: x + device.width, y }, 2.2, "#dbe7f3");
  pushLine(vertices, { x: x + device.width, y }, { x: x + device.width, y: y + device.height }, 2.2, "#dbe7f3");
  pushLine(vertices, { x: x + device.width, y: y + device.height }, { x, y: y + device.height }, 2.2, "#dbe7f3");
  pushLine(vertices, { x, y: y + device.height }, { x, y }, 2.2, "#dbe7f3");
  if (isLedSurfaceKind(device)) return;
  if (options.connectorMarkers && device.connectors?.length) {
    deviceConnectorsForRender(device).forEach(connector => {
      const px = x + connector.x;
      const py = y + connector.y;
      pushConnectorNode(vertices, { x: px, y: py }, connector, device, options);
    });
  } else if (options.connectorMarkers) {
    for (let index = 0; index < device.portCount; index += 1) {
      const py = y + device.height * ((index + 1) / (device.portCount + 1));
      pushConnectorNode(vertices, { x, y: py }, { color: PORT_COLOR }, device, options);
      pushConnectorNode(vertices, { x: x + device.width, y: py }, { color: PORT_COLOR }, device, options);
    }
  }
}

function pushJumpNode(vertices, center, radius, options = {}) {
  // Jump nodes are selectable objects with a synthetic connector endpoint. Draw
  // only one visible node here; connector overlays stay hidden unless an active
  // wire-create interaction is targeting the endpoint.
  if (!center) return;
  const visualRadius = jumpNodeVisualRadius(radius);
  const role = options.role || JUMP_NODE_ROLE.neutral;
  const color = options.color || jumpNodeRoleColor(role);
  const opacity = Math.max(0.08, Math.min(1, Number(options.opacity ?? 1) || 1));
  const glow = role === JUMP_NODE_ROLE.output
    ? "rgba(50,182,255,.72)"
    : role === JUMP_NODE_ROLE.input
      ? "rgba(251,121,4,.74)"
      : "rgba(119,132,146,.54)";
  const holeRadius = Math.max(3.4, visualRadius * 0.52);
  if (options.bodyGlow !== false) {
    const glowOpacityScale = Math.max(0, Number(options.bodyGlowScale) || 1);
    pushCircle(vertices, center, visualRadius * 1.62, colorWithOpacity(glow, opacity * 0.12 * glowOpacityScale), 40);
    pushCircle(vertices, center, visualRadius * 1.28, colorWithOpacity(glow, opacity * 0.22 * glowOpacityScale), 40);
  }
  pushCircle(vertices, center, visualRadius + 1.7, colorWithOpacity("rgba(255,255,255,.86)", opacity), 40);
  const bodyColor = options.pairedRing === false ? "#171d24" : color;
  pushCircle(vertices, center, visualRadius, colorWithOpacity(bodyColor, opacity), 40);
  pushCircle(vertices, center, holeRadius, colorWithOpacity("#030609", opacity), 40);
  if (options.statusDotColor) {
    pushCircle(vertices, center, Math.max(2.2, holeRadius * 0.58), colorWithOpacity(options.statusDotColor, opacity), 40);
  }
  pushCircleOutline(vertices, center, visualRadius + 2.2, 1.3, colorWithOpacity(color, opacity * 0.82), 40);
  pushCircleOutline(vertices, center, holeRadius + 0.8, 0.9, colorWithOpacity("rgba(0,0,0,.72)", opacity), 40);
}

export function jumpNodeBodyGlowEnabled(device) {
  const { occupied, paired } = jumpNodeVisualState(device);
  return !occupied || paired;
}

export function jumpNodeBodyGlowScale(device) {
  const { occupied, paired } = jumpNodeVisualState(device);
  return occupied && paired ? 2.4 : 1;
}

export function jumpNodePairedRingEnabled(device) {
  return jumpNodeVisualState(device).paired;
}

export function jumpNodeUnpairedConnectedMarkerEnabled(device) {
  const { occupied, paired } = jumpNodeVisualState(device);
  return occupied && !paired;
}

export function jumpNodeStatusDotColor(device) {
  return jumpNodeVisualState(device).statusDotColor;
}

function jumpNodeVisualRadius(radius = JUMP_NODE_SIZE / 2) {
  const baseRadius = Math.max(1, Number(radius) || JUMP_NODE_SIZE / 2);
  return Math.max(4, baseRadius * JUMP_NODE_VISUAL_SCALE);
}

function pushJumpSelectionGlow(vertices, center, radius, mode = "selected") {
  if (!center) return;
  const selected = mode === "selected";
  pushCircle(vertices, center, radius + (selected ? 21 : 15), selected ? "rgba(251,121,4,.055)" : "rgba(251,121,4,.032)", 40);
  pushCircle(vertices, center, radius + (selected ? 14 : 9), selected ? "rgba(251,121,4,.075)" : "rgba(251,121,4,.045)", 40);
  pushCircleOutline(vertices, center, radius + (selected ? 7.2 : 5.4), selected ? 2.6 : 1.6, selected ? "rgba(251,121,4,.82)" : "rgba(251,121,4,.46)", 40);
}

function pushConnectorNode(vertices, point, connector = {}, device = {}, options = DEFAULT_RENDER_OPTIONS, camera = null) {
  const start = vertices.length;
  const radius = connectorVisualRadius(device, camera);
  const strokeWidth = connectorVisualStrokeWidth(device, camera);
  const fill = options.connectorColors ? connector.color || PORT_COLOR : PORT_COLOR;
  const opacity = Math.max(0.08, Math.min(1, Number(connector.__renderOpacity ?? connector.renderOpacity ?? 1) || 1));
  const segments = options.connectorColors && Array.isArray(connector.colorSegments)
    ? connector.colorSegments.filter(Boolean)
    : null;
  // Legacy connectors are visible circular nodes with a white rim and larger
  // transparent hit area. The hit area remains in the scene spatial index; this
  // WebGL geometry only draws the visible marker and never affects hit testing.
  pushCircle(vertices, point, radius + strokeWidth, colorWithOpacity("#ffffff", opacity), 20);
  if (segments?.length > 1) pushSegmentedCircle(vertices, point, radius, segments, opacity);
  else pushCircle(vertices, point, radius, colorWithOpacity(fill, opacity), 20);
  pushCircleOutline(vertices, point, radius + strokeWidth * 1.2, Math.max(1.1, strokeWidth * 0.55), colorWithOpacity("rgba(0,0,0,.45)", opacity), 20);
  orientAttachedConnectorVertices(vertices, start, device, point);
}

export function connectorOperationalStatusMarkSegments(point = {}, radius = CONNECTOR_RADIUS) {
  const x = Number(point.x) || 0;
  const y = Number(point.y) || 0;
  const arm = Math.max(7, Number(radius) || CONNECTOR_RADIUS) * 1.28;
  return [
    [{ x: x - arm, y: y - arm }, { x: x + arm, y: y + arm }],
    [{ x: x - arm, y: y + arm }, { x: x + arm, y: y - arm }]
  ];
}

function pushConnectorNotWorkingMark(vertices, point, connector = {}, device = {}, camera = null) {
  if (!connectorIsNotWorking(connector)) return 0;
  const start = vertices.length;
  const radius = connectorVisualRadius(device, camera);
  const stroke = Math.max(2.2, connectorVisualStrokeWidth(device, camera) * 1.05);
  connectorOperationalStatusMarkSegments(point, radius).forEach(([from, to]) => {
    pushLine(vertices, from, to, stroke, CONNECTOR_NOT_WORKING_COLOR);
  });
  orientAttachedConnectorVertices(vertices, start, device, point);
  return 2;
}

function pushSegmentedCircle(vertices, point, radius, colors, opacity = 1) {
  const usable = colors.map(color => String(color || "").trim()).filter(Boolean);
  if (usable.length <= 1) {
    pushCircle(vertices, point, radius, colorWithOpacity(usable[0] || PORT_COLOR, opacity), 20);
    return;
  }
  multibandNodePolygons(point, radius, usable).forEach(polygon => pushBandPolygon(vertices, polygon, opacity));
  pushCircleOutline(vertices, point, radius, 0.9, colorWithOpacity("rgba(0,0,0,.18)", opacity), 24);
}

function connectorVisualRadius(device = {}, camera = null) {
  if (device.visual?.stageboxEndId) return stageboxNodeFillRadius(device) * stageboxNodeDetailScale(device, camera?.zoom);
  return device?.kind === "jump" ? JUMP_CONNECTOR_RADIUS : legacyConnectorRadius(camera?.zoom || 1, CONNECTOR_RADIUS);
}

function connectorVisualStrokeWidth(device = {}, camera = null) {
  if (device.visual?.stageboxEndId) return STAGEBOX_NODE_RIM * 2 * stageboxNodeDetailScale(device, camera?.zoom);
  return device?.kind === "jump" ? 2 : legacyConnectorStrokeWidth(camera?.zoom || 1);
}

function connectorDisplayLayoutForRender(scene, device) {
  return scene?.connectorDisplayLayoutForDevice?.(device)
    || createConnectorDisplayLayout(device, deviceConnectorsForRender(device));
}

function deviceConnectorsForRender(device = {}) {
  // LED surfaces use synthetic left-side endpoint positions for wire geometry,
  // but Legacy never shows those as visible connector nodes or labels.
  if (isLedSurfaceKind(device)) return [];
  if (Array.isArray(device.connectors) && device.connectors.length) {
    return device.connectors.filter(connector => connector?.hiddenOnCanvas !== true);
  }
  const portCount = Math.max(0, Math.floor(Number(device.portCount || 0)));
  const connectors = [];
  for (let index = 0; index < portCount; index += 1) {
    const y = (device.height || 0) * ((index + 1) / (portCount + 1));
    connectors.push({
      id: `fallback-in-${index}`,
      side: "left",
      x: 0,
      y,
      color: PORT_COLOR,
      type: "Connector"
    });
    connectors.push({
      id: `fallback-out-${index}`,
      side: "right",
      x: device.width || 0,
      y,
      color: PORT_COLOR,
      type: "Connector"
    });
  }
  return connectors;
}

function connectorRenderX(connector = {}, device = {}) {
  if (Number.isFinite(Number(connector.x))) return Number(connector.x);
  return connector.side === "right" ? (device.width || 0) : 0;
}

function connectorRenderY(connector = {}, device = {}) {
  if (Number.isFinite(Number(connector.y))) return Number(connector.y);
  return (device.height || 0) / 2;
}

function pushSelectionOutline(vertices, device, offsets = null) {
  if (device?.kind === "comment") {
    pushCommentLeaderEmphasis(vertices, device, offsets, "selected");
  }
  pushObjectOutline(vertices, device, offsets, [
    // Keep this as live geometry instead of baking it into the cached device
    // texture. Selection, drag, and multi-select can then change without
    // invalidating the high-resolution device snapshot.
    // The broad soft bloom is cached in drawObjectGlows(); this pass is only
    // the crisp near-edge rim so selected objects do not show stacked bands.
    { expand: 2.1, width: 1.5, color: "rgba(251,121,4,.62)" },
    { expand: 3.6, width: 0.85, color: "rgba(251,121,4,.24)" }
  ]);
  if (isCanvasObjectKind(device) && !device.locked) {
    pushCanvasObjectResizeHandles(vertices, device, offsets);
  }
}

function pushAdapterRotationHandle(vertices, device, camera, offsets = null) {
  if (device.kind !== "adapter" || device.locked) return;
  const offset = offsets?.get(device.id);
  const bounds = adapterRotationBounds(device, offset);
  const zoom = Math.max(0.01, camera.zoom);
  const handle = { x: bounds.x + bounds.width / 2, y: bounds.y - 30 / zoom };
  const stemTop = { x: handle.x, y: handle.y + 9 / zoom };
  const stemBottom = { x: handle.x, y: bounds.y - 2 / zoom };
  pushLine(vertices, stemTop, stemBottom, 1.4 / zoom, "rgba(251,121,4,.74)");
  pushCircle(vertices, handle, 9 / zoom, "#1f2933", 20);
  pushCircleOutline(vertices, handle, 9 / zoom, 1.5 / zoom, "#fb7904", 20);
  const radius = 4.5 / zoom;
  const arc = [];
  for (let step = 0; step <= 9; step++) {
    const angle = (-0.8 + step * 0.22) * Math.PI;
    arc.push({ x: handle.x + Math.cos(angle) * radius, y: handle.y + Math.sin(angle) * radius });
  }
  for (let step = 1; step < arc.length; step++) pushLine(vertices, arc[step - 1], arc[step], 1.5 / zoom, "#ffffff");
  const tip = arc.at(-1);
  pushLine(vertices, tip, { x: tip.x - 2 / zoom, y: tip.y - 2 / zoom }, 1.5 / zoom, "#ffffff");
}

function pushHoverOutline(vertices, device, offsets = null) {
  if (device?.kind === "comment") {
    pushCommentLeaderEmphasis(vertices, device, offsets, "hover");
  }
  pushObjectOutline(vertices, device, offsets, [
    { expand: 4, width: 1.8, color: DEVICE_HOVER }
  ]);
}

export function objectGlowRect(device, offset = null) {
  const baseX = (Number(device?.x) || 0) + (offset?.dx || 0);
  const baseY = (Number(device?.y) || 0) + (offset?.dy || 0);
  if (device?.kind === "comment") {
    const box = device.visual?.box || { x: 0, y: 0, width: device.width || 180, height: device.height || 82 };
    return {
      x: baseX + (Number(box.x) || 0),
      y: baseY + (Number(box.y) || 0),
      width: Math.max(12, Number(box.width) || 180),
      height: Math.max(12, Number(box.height) || 82),
      radius: 5
    };
  }
  return {
    x: baseX,
    y: baseY,
    width: Math.max(1, Number(device?.width) || 1),
    height: Math.max(1, Number(device?.height) || 1),
    radius: device?.kind === "adapter" ? LEGACY_ADAPTER_RADIUS : LEGACY_DEVICE_RADIUS
  };
}

function commentWorldLeaderGeometry(device, offsets = null) {
  const offset = offsets?.get(device.id);
  const baseX = (Number(device?.x) || 0) + (offset?.dx || 0);
  const baseY = (Number(device?.y) || 0) + (offset?.dy || 0);
  const visual = device?.visual || {};
  const localBox = visual.box || { x: 0, y: 0, width: device?.width || 180, height: device?.height || 82 };
  const localAnchor = visual.anchor || { x: 0, y: 0 };
  const localLeaderEnd = visual.leaderEnd || null;
  const box = {
    x: baseX + (Number(localBox.x) || 0),
    y: baseY + (Number(localBox.y) || 0),
    width: Math.max(12, Number(localBox.width) || 180),
    height: Math.max(12, Number(localBox.height) || 82)
  };
  const anchor = {
    x: baseX + (Number(localAnchor.x) || 0),
    y: baseY + (Number(localAnchor.y) || 0)
  };
  const leaderEnd = localLeaderEnd
    ? {
        x: baseX + (Number(localLeaderEnd.x) || 0),
        y: baseY + (Number(localLeaderEnd.y) || 0)
      }
    : null;
  return commentLeaderGeometry({ box, anchor, leaderEnd });
}

function pushCommentLeaderEmphasis(vertices, device, offsets = null, mode = "selected") {
  const geometry = commentWorldLeaderGeometry(device, offsets);
  if (geometry.length <= 0.5) return;
  const selected = mode === "selected";
  const glow = selected ? "rgba(251,121,4,.24)" : "rgba(50,182,255,.18)";
  const edge = selected ? "rgba(251,121,4,.92)" : "rgba(50,182,255,.88)";
  pushLine(vertices, geometry.leaderStart, geometry.leaderEnd, selected ? 8 : 6, glow);
  pushTriangle(vertices, geometry.arrowTip, geometry.arrowLeft, geometry.arrowRight, glow);
  pushLine(vertices, geometry.leaderStart, geometry.leaderEnd, selected ? 3.2 : 2.6, edge);
  pushTriangle(vertices, geometry.arrowTip, geometry.arrowLeft, geometry.arrowRight, edge);
}

function pushObjectOutline(vertices, device, offsets = null, layers = []) {
  const outline = canvasObjectSelectionRect(device, offsets);
  const x = outline.x;
  const y = outline.y;
  if (device.kind === "jump") {
    const center = { x: x + device.width / 2, y: y + device.height / 2 };
    const radius = jumpNodeVisualRadius(jumpNodeRenderRadius(device));
    layers.forEach(layer => {
      pushCircleOutline(vertices, center, radius + layer.expand, layer.width, layer.color, 34);
    });
    return;
  }
  if (device.kind === "adapter") {
    layers.forEach(layer => {
      const start = vertices.length;
      const rect = {
        x: x - layer.expand,
        y: y - layer.expand,
        width: device.width + layer.expand * 2,
        height: device.height + layer.expand * 2
      };
      pushDashedBoxOutline(vertices, rect, layer.width, layer.color, 9, 6);
      rotateAdapterVertices(vertices, start, device, offsets?.get(device.id));
    });
    return;
  }
  layers.forEach(layer => {
    const rect = {
      x: x - layer.expand,
      y: y - layer.expand,
      width: outline.width + layer.expand * 2,
      height: outline.height + layer.expand * 2
    };
    const radius = (device.kind === "adapter" ? LEGACY_ADAPTER_RADIUS : LEGACY_DEVICE_RADIUS) + layer.expand;
    pushRoundedBoxOutline(vertices, rect, radius, layer.width, layer.color);
  });
}

function pushCanvasObjectResizeHandles(vertices, device, offsets = null) {
  const rect = canvasObjectSelectionRect(device, offsets);
  const x = rect.x;
  const y = rect.y;
  const width = rect.width || 0;
  const height = rect.height || 0;
  [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height }
  ].forEach(point => {
    pushCircle(vertices, point, 6, "rgba(251,121,4,.95)", 18);
    pushCircleOutline(vertices, point, 7.5, 1.5, "#ffffff", 18);
  });
}

export function canvasObjectSelectionRect(device, offsets = null) {
  const offset = offsets?.get(device.id);
  const baseX = (Number(device?.x) || 0) + (offset?.dx || 0);
  const baseY = (Number(device?.y) || 0) + (offset?.dy || 0);
  if (device?.kind === "comment") {
    const box = device.visual?.box || { x: 0, y: 0, width: device.width || 180, height: device.height || 82 };
    return {
      x: baseX + (Number(box.x) || 0),
      y: baseY + (Number(box.y) || 0),
      width: Math.max(12, Number(box.width) || 180),
      height: Math.max(12, Number(box.height) || 82)
    };
  }
  return {
    x: baseX,
    y: baseY,
    width: Math.max(0, Number(device?.width) || 0),
    height: Math.max(0, Number(device?.height) || 0)
  };
}

function pushAdapterFallbackInternalWires(vertices, device, baseX, baseY) {
  const pairs = adapterInternalWirePairs(deviceConnectorsForRender(device));
  pairs.forEach(pair => {
    pushAdapterFallbackWire(vertices, pair.input, pair.output, baseX, baseY);
  });
}

function pushAdapterFallbackWire(vertices, input, output, baseX, baseY) {
  const { start, c1, c2, end } = adapterInternalBezierGeometry(input, output, baseX, baseY);
  const inputColor = parseColor(input.color || PORT_COLOR);
  const outputColor = parseColor(output.color || PORT_COLOR);
  let previous = start;
  const steps = 24;
  for (let index = 1; index <= steps; index += 1) {
    const t = index / steps;
    const next = cubicPoint(start, c1, c2, end, t);
    const color = colorAtAdapterWireStop(inputColor, outputColor, t);
    pushLine(vertices, previous, next, 3, color);
    previous = next;
  }
}

function cubicPoint(a, b, c, d, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: a.x * mt2 * mt + 3 * b.x * mt2 * t + 3 * c.x * mt * t2 + d.x * t2 * t,
    y: a.y * mt2 * mt + 3 * b.y * mt2 * t + 3 * c.y * mt * t2 + d.y * t2 * t
  };
}

function colorAtAdapterWireStop(inputColor, outputColor, t) {
  if (t <= 0.25) return inputColor;
  if (t >= 0.75) return outputColor;
  const amount = (t - 0.25) / 0.5;
  return [
    inputColor[0] + (outputColor[0] - inputColor[0]) * amount,
    inputColor[1] + (outputColor[1] - inputColor[1]) * amount,
    inputColor[2] + (outputColor[2] - inputColor[2]) * amount,
    inputColor[3] + (outputColor[3] - inputColor[3]) * amount
  ];
}

function pushWireSelection(vertices, scene, wire, offsets, options = DEFAULT_RENDER_OPTIONS, cableHopMap = options.cableHopMap) {
  const drawOptions = { ...options, routePoints: false, wireColorSegments: false };
  const width=multibandCableWidth(WIRE_BASE_WIDTH,wire.colorSegments);
  pushWire(vertices, scene, wire, offsets, width + 11, "rgba(255,121,4,.18)", drawOptions, cableHopMap);
  pushWire(vertices, scene, wire, offsets, width + 6, "rgba(255,121,4,.36)", drawOptions, cableHopMap);
  pushWire(vertices, scene, wire, offsets, width + 1.5, "rgba(255,121,4,.82)", drawOptions, cableHopMap);
  const duplex = isDuplexFiberWire(scene, wire);
  if (wire.colorSegments?.length > 1 || duplex || isWdmCable(scene, wire)) {
    pushWire(vertices, scene, wire, offsets, duplex ? WIRE_STATIC_WIDTH : WIRE_BASE_WIDTH, wireColor(wire, options), options, cableHopMap);
  }
}

function pushWireHover(vertices, scene, wire, offsets, options = DEFAULT_RENDER_OPTIONS, cableHopMap = options.cableHopMap) {
  const drawOptions = { ...options, routePoints: false, wireColorSegments: false };
  const width=multibandCableWidth(WIRE_BASE_WIDTH,wire.colorSegments);
  pushWire(vertices, scene, wire, offsets, width + 8, "rgba(255,255,255,.22)", drawOptions, cableHopMap);
  pushWire(vertices, scene, wire, offsets, width + 3, "rgba(50,182,255,.72)", drawOptions, cableHopMap);
  const duplex = isDuplexFiberWire(scene, wire);
  if (wire.colorSegments?.length > 1 || duplex || isWdmCable(scene, wire)) {
    pushWire(vertices, scene, wire, offsets, duplex ? WIRE_STATIC_WIDTH : WIRE_BASE_WIDTH, wireColor(wire, options), options, cableHopMap);
  }
}

function pushWire(vertices, scene, wire, offsets, width, color, options = DEFAULT_RENDER_OPTIONS, cableHopMap = options.cableHopMap) {
  if (scene.isWireHiddenByLoom(wire.id)) {
    (scene.loomBreakoutByWireId.get(wire.id) || []).forEach(breakout => {
      pushWireColorSegments(vertices, loomBreakoutPolyline(scene, breakout, offsets), width, wire, color, 1, scene);
    });
    return;
  }
  const basePoints = scene.wireRenderPolyline(wire, offsets);
  // Cable hops are runtime-only geometry. During active object drags the
  // affected live overlay deliberately skips hop geometry; route-point drags
  // keep the previous hop map and finalize through updateDirty after release.
  const points = offsets || options.cableHops === false
    ? basePoints
    : applyCableHopsToPolyline(basePoints, cableHopMap?.get(wire.id));
  if (options.wireColorSegments === false) {
    const strands = opticalWireStrokes(scene, wire, points, WIRE_STATIC_WIDTH);
    if (strands?.length === 2) {
      for (const strand of strands) pushOpticalWireStroke(vertices, strand, color, Math.min(1.4, width / 12));
    } else {
      for (const path of strands?.[0]?.dashed ? wdmInkRuns(points) : [points]) pushPolyline(vertices, path, width, color);
    }
    return;
  }
  pushWireColorSegments(vertices, points, width, wire, color, 1, scene);
}

function pushWireRoutePointHandles(vertices, scene, wire, offsets, fill = ROUTE_POINT_COLOR) {
  if (!wire?.routePoints?.length) return;
  const routeOffset = scene.routePointOffsetForWire(wire, offsets);
  wire.routePoints.forEach(point => {
    const center = { x: point.x + routeOffset.dx, y: point.y + routeOffset.dy };
    pushCircle(vertices, center, 5, fill);
    pushCircleOutline(vertices, center, 7, 1.8, "#ffffff");
  });
}

function pushPolyline(vertices, points, width, color) {
  for (let index = 1; index < points.length; index += 1) {
    pushLine(vertices, points[index - 1], points[index], width, color);
  }
}

function pushWireColorSegments(vertices, points, width, wire, fallbackColor, opacity = 1, scene = null) {
  if (wire?.stageboxAssemblyId) {
    pushPolyline(vertices, points, width * 3, colorWithOpacity(wire.color, opacity));
    return;
  }
  if (wire?.multiCoreIdentity?.kind === "multi-core-trunk") {
    pushPolyline(vertices, points, width + 8, colorWithOpacity("#58636b", opacity));
    pushPolyline(vertices, points, width + 4, colorWithOpacity(fallbackColor, opacity));
    return;
  }
  const colors = Array.isArray(wire?.colorSegments)
    ? wire.colorSegments.filter(Boolean)
    : [];
  if (colors.length < 2) {
    const color = colorWithOpacity(fallbackColor, opacity);
    const strokes = opticalWireStrokes(scene, wire, points, width);
    if (strokes) strokes.forEach(stroke => pushOpticalWireStroke(vertices, stroke, color));
    else pushPolyline(vertices, points, width, color);
    return;
  }
  const bandWidth=multibandCableWidth(width,colors);
  multibandWirePolygons(points, bandWidth + .6, ["#28323b"]).forEach(polygon => pushBandPolygon(vertices, polygon, opacity));
  multibandWirePolygons(points, bandWidth, colors).forEach(polygon => pushBandPolygon(vertices, polygon, opacity));
}

function pushOpticalWireStroke(vertices, stroke, color, padding = 0) {
  for (const path of stroke.dashed ? wdmInkRuns(stroke.points, stroke.dashOffset) : [stroke.points]) {
    pushPolyline(vertices, path, stroke.width + padding, color);
  }
}

function pushBandPolygon(vertices, {points, color}, opacity = 1) {
  const rgba = parseColor(colorWithOpacity(color, opacity));
  for (let i = 1; i < points.length - 1; i++) {
    for (const point of [points[0], points[i], points[i+1]]) pushVertex(vertices, point.x, point.y, rgba);
  }
}

function polylineLength(points) {
  let length = 0;
  for (let index = 1; index < points.length; index += 1) {
    length += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
  }
  return length;
}

function polylinePointAtDistance(points, targetDistance) {
  let walked = 0;
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1];
    const to = points[index];
    const segmentLength = Math.hypot(to.x - from.x, to.y - from.y);
    if (!segmentLength) continue;
    if (walked + segmentLength >= targetDistance) {
      const ratio = Math.max(0, Math.min(1, (targetDistance - walked) / segmentLength));
      return {
        x: from.x + (to.x - from.x) * ratio,
        y: from.y + (to.y - from.y) * ratio
      };
    }
    walked += segmentLength;
  }
  return points[points.length - 1] || { x: 0, y: 0 };
}

function polylineSlice(points, startFraction, endFraction) {
  if (!points?.length || points.length < 2) return [];
  const totalLength = polylineLength(points);
  if (!totalLength) return [];
  const startDistance = Math.max(0, Math.min(1, startFraction)) * totalLength;
  const endDistance = Math.max(0, Math.min(1, endFraction)) * totalLength;
  if (endDistance <= startDistance) return [];
  const sliced = [polylinePointAtDistance(points, startDistance)];
  let walked = 0;
  for (let index = 1; index < points.length; index += 1) {
    const to = points[index];
    const from = points[index - 1];
    const segmentLength = Math.hypot(to.x - from.x, to.y - from.y);
    const nextWalked = walked + segmentLength;
    if (segmentLength && nextWalked > startDistance && nextWalked < endDistance) sliced.push(to);
    walked = nextWalked;
  }
  sliced.push(polylinePointAtDistance(points, endDistance));
  return sliced;
}

function pushCircle(vertices, point, radius, colorValue, segments = 18) {
  const color = parseColor(colorValue);
  const count = Math.max(8, Math.floor(segments));
  for (let index = 0; index < count; index += 1) {
    const a = (index / count) * Math.PI * 2;
    const b = ((index + 1) / count) * Math.PI * 2;
    pushVertex(vertices, point.x, point.y, color);
    pushVertex(vertices, point.x + Math.cos(a) * radius, point.y + Math.sin(a) * radius, color);
    pushVertex(vertices, point.x + Math.cos(b) * radius, point.y + Math.sin(b) * radius, color);
  }
}

function pushTriangle(vertices, a, b, c, colorValue) {
  const color = parseColor(colorValue);
  pushVertex(vertices, a.x, a.y, color);
  pushVertex(vertices, b.x, b.y, color);
  pushVertex(vertices, c.x, c.y, color);
}

function pushCircleOutline(vertices, point, radius, width, colorValue, segments = 18) {
  const count = Math.max(8, Math.floor(segments));
  let previous = {
    x: point.x + radius,
    y: point.y
  };
  for (let index = 1; index <= count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const next = {
      x: point.x + Math.cos(angle) * radius,
      y: point.y + Math.sin(angle) * radius
    };
    pushLine(vertices, previous, next, width, colorValue);
    previous = next;
  }
}

function pushTextureQuad(vertices, device, offsets = null) {
  const offset = offsets?.get(device.id);
  const x = device.x + (offset?.dx || 0);
  const y = device.y + (offset?.dy || 0);
  const start = vertices.length;
  pushTextureRect(vertices, x, y, device.width, device.height);
  rotateAdapterTextureVertices(vertices, start, device, offset);
}

function rotateAdapterTextureVertices(vertices, start, device, offset = null) {
  if (!["adapter","image-object"].includes(device.kind) || !device.rotation) return;
  for (let index = start; index < vertices.length; index += 4) {
    const point = rotateAdapterPoint(device, {
      x: vertices[index] - (offset?.dx || 0), y: vertices[index + 1] - (offset?.dy || 0)
    }, offset);
    vertices[index] = point.x;
    vertices[index + 1] = point.y;
  }
}

function rotateAdapterVertices(vertices, start, device, offset = null) {
  if (!device.rotation) return;
  for (let index = start; index < vertices.length; index += 6) {
    const point = rotateAdapterPoint(device, {
      x: vertices[index] - (offset?.dx || 0), y: vertices[index + 1] - (offset?.dy || 0)
    }, offset);
    vertices[index] = point.x;
    vertices[index + 1] = point.y;
  }
}

function pushTextureRect(vertices, x, y, width, height) {
  const x2 = x + width;
  const y2 = y + height;
  vertices.push(
    x, y, 0, 0,
    x2, y, 1, 0,
    x2, y2, 1, 1,
    x, y, 0, 0,
    x2, y2, 1, 1,
    x, y2, 0, 1
  );
}

function pushRackShellSlice(vertices, slice, sourceWidth, sourceHeight) {
  const { x, y, width, height } = slice.destinationRect;
  const source = slice.sourceRect;
  const u1 = source.x / sourceWidth;
  const v1 = source.y / sourceHeight;
  const u2 = (source.x + source.width) / sourceWidth;
  const v2 = (source.y + source.height) / sourceHeight;
  const x2 = x + width, y2 = y + height;
  vertices.push(x,y,u1,v1, x2,y,u2,v1, x2,y2,u2,v2,
    x,y,u1,v1, x2,y2,u2,v2, x,y2,u1,v2);
}

function inflateRect(rect, amount) {
  const value = Number(amount) || 0;
  return {
    x: rect.x - value,
    y: rect.y - value,
    width: rect.width + value * 2,
    height: rect.height + value * 2
  };
}

function verticesForDevice(device, offsets = null, options = DEFAULT_RENDER_OPTIONS) {
  const vertices = [];
  if (deviceUsesTextureLayer(device, options)) return vertices;
  pushDevice(vertices, device, offsets, false, options);
  return vertices;
}

function pushQsfpBreakout(vertices, plan, zoom, selected, editable) {
  const trunkSelected = selected && !selected.branchId;
  pushPolyline(vertices, plan.trunk, WIRE_BASE_WIDTH * 2, plan.color || (trunkSelected ? "#fb9d4e" : "#82cde9"));
  for (const branch of plan.branches) {
    const active = selected?.branchId === branch.id;
    if (active) pushPolyline(vertices, branch.points, WIRE_BASE_WIDTH + 5, "rgba(251,121,4,.42)");
    pushPolyline(vertices, branch.points, WIRE_BASE_WIDTH, branch.color);
    const radius = Math.min(9, Math.max(4, 5 / zoom));
    pushCircle(vertices, branch.tip, radius, "#17242e");
    pushCircleOutline(vertices, branch.tip, radius, 1.6 / zoom, active ? "#fb9d4e" : branch.color);
  }
  if (trunkSelected && editable) for (const point of [plan.hub, ...plan.corners]) {
    pushCircle(vertices, point, 4 / zoom, "#fb9d4e");
  }
}

export function drawQsfpBreakoutLabels(ctx, plan, camera) {
  ctx.save();
  ctx.textPaintMode = "exact";
  ctx.fillStyle = "#ecf5fb";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold ${8 + TEXT_POINT_PX}px ${WIRENEXUS_FONT_STACK}`;
  for (const branch of plan.branches) ctx.fillText(String(branch.lane),
    (branch.tip.x - camera.x) * camera.zoom, (branch.tip.y - camera.y) * camera.zoom);
  ctx.restore();
}

// Read-only backends share the live renderer's primitives and label routines.
// No selection, hover, camera culling, or editing state enters this interface.
export function engineOutputPrimitives(scene, contract) {
  const mesh = draw => { const vertices = []; draw(vertices); return vertices; };
  return {
    racks: contract.racks.map(rack => ({ id: rack.id, vertices: mesh(vertices => {
      pushRoundedRect(vertices, rack.bounds, RACK_FRAME_RADIUS, RACK_FRAME_FILL);
      pushDashedRoundedBoxOutline(vertices, rack.bounds, RACK_FRAME_RADIUS, 2, RACK_FRAME_STROKE, 10, 7);
    }) })),
    jumpLinks: contract.jumpLinks.map(link => ({ id: link.id, vertices: mesh(vertices =>
      pushJumpLinkOverlays(vertices, { jumpLinkOverlays: [{ ...link, points: link.polyline }] }, scene)) })),
    wires: contract.wires.filter(wire => !scene.isWireHiddenByLoom(wire.id)).map(wire => ({ id: wire.id, vertices: mesh(vertices =>
      pushWireColorSegments(vertices, wire.renderPolyline, WIRE_STATIC_WIDTH, wire, wireColor(wire), 1, scene)),
      ...(!(wire.colorSegments?.length > 1) ? { opticalStrokes: opticalWireStrokes(scene, wire, wire.renderPolyline, WIRE_STATIC_WIDTH),
        color: wireColor(wire) } : {}) })),
    looms: scene.loomPlans.map(plan => ({ id: plan.loomId, vertices: verticesForLoomPlan(scene, plan) })),
    breakouts: (contract.qsfpBreakouts?.plans || []).map(plan => ({ id: plan.id,
      vertices: mesh(vertices => pushQsfpBreakout(vertices, plan, 1, null, false)) })),
    connectors: contract.connectors.flatMap(record => {
      const device = scene.getDevice(record.deviceId);
      const connector = scene.getConnector(record.deviceId, record.connectorId);
      if (!record.visible || !connector || device.kind === "jump" || isLedSurfaceKind(device)) return [];
      return record.anchors.map(anchor => ({ ...record, anchorId: anchor.id, point: anchor.worldPoint,
        vertices: mesh(vertices => {
          pushConnectorNode(vertices, anchor.worldPoint, { ...connector,
            __renderOpacity: connectorAnchorRenderOpacity(scene, device, connector, anchor) }, device);
          pushConnectorNotWorkingMark(vertices, anchor.worldPoint, connector, device);
        }) }));
    }),
    relationships: scene.devices.map(device => ({ id: device.id, vertices: mesh(vertices => {
      if (device.kind === "jump" || isLedSurfaceKind(device)) return;
      const layout = connectorDisplayLayoutForRender(scene, device);
      pushConnectorMultiAnchorRelationships(vertices, scene, device, device.x, device.y, layout);
      for (const relationship of device.connectorRelationships || []) {
        if (relationship.type === "through") pushThroughConnectorArrow(vertices, device, relationship, device.x, device.y, layout);
      }
    }) })),
    matrix: scene.devices.filter(device => device.visual?.isMatrixRouter || internalSignalRoutingEnabled(device)).map(device => ({
      id: device.id, vertices: mesh(vertices => pushMatrixInternalRoutes(vertices, device)) })),
    jumps: scene.devices.filter(device => device.kind === "jump").map(device => ({ id: device.id,
      vertices: mesh(vertices => pushJumpNode(vertices, jumpNodeCenter(device), jumpNodeRenderRadius(device), {
        role: device.visual?.jumpRole, color: device.visual?.jumpColor,
        bodyGlow: jumpNodeBodyGlowEnabled(device),
        bodyGlowScale: jumpNodeBodyGlowScale(device),
        pairedRing: jumpNodePairedRingEnabled(device),
        statusDotColor: jumpNodeStatusDotColor(device)
      })) }))
  };
}

export function drawEngineOutputLabels(ctx, scene, bounds) {
  const camera = { x: bounds.x, y: bounds.y, zoom: 1 };
  const resolution = { width: bounds.width, height: bounds.height };
  ctx.save();
  ctx.translate(bounds.x, bounds.y);
  drawStageboxNodeBadges(ctx, scene.devices, camera);
  scene.racks.forEach(rack => drawRackLabel(ctx, rack, camera));
  scene.devices.forEach(device => {
    drawDeviceLabel(ctx, device, camera);
    if (device.kind === "jump") drawJumpNodeInfoBox(ctx, scene, device, camera);
  });
  const captionCovered = cableCaptionOcclusion(scene);
  scene.wires.forEach(wire => {
    if (!wire.hideLabel && !scene.isWireHiddenByLoom(wire.id) && !isPhysicalJumpWire(scene, wire)) {
      drawWireLabel(ctx, scene, wire, camera, null, wireCaption(scene, wire), captionCovered);
    }
  });
  for (const plan of scene.loomPlans) {
    const loom = scene.looms.find(item => item.id === plan.loomId);
    if (!loom || !loomLabelsVisible(scene, plan)) continue;
    const labelStyle = loomLabelStyle(loom);
    const caption = [loom.name, `${plan.circuitCount} circuit${plan.circuitCount === 1 ? "" : "s"}`, loom.trunkLength]
      .filter(Boolean).join(" · ");
    drawLoomSectionLabels(ctx, plan.visibleTrunkSections || [plan.trunk], camera, caption, labelStyle);
    drawLoomHeadLabels(ctx, plan, loom, camera, labelStyle);
    drawLoomPortalLabels(ctx, plan, camera);
  }
  drawVisibleConnectorLabels(ctx, scene, camera, DEFAULT_RENDER_OPTIONS, null, resolution);
  drawVisibleConnectorInfoBoxes(ctx, scene, camera, DEFAULT_RENDER_OPTIONS, null, resolution);
  ctx.restore();
}

function verticesForWire(scene, wire, offsets = null, width = WIRE_BASE_WIDTH, color = WIRE_FALLBACK, options = DEFAULT_RENDER_OPTIONS, cableHopMap = options.cableHopMap) {
  const vertices = [];
  pushWire(vertices, scene, wire, offsets, width, color, options, cableHopMap);
  return vertices;
}

export function loomRenderPresentation(scene, interaction = {}, loomId) {
  const preview = interaction?.loomDragPreview?.plan?.loomId === loomId ? interaction.loomDragPreview
    : interaction?.loomJumpPreviews?.find(item => item.plan.loomId === loomId);
  return preview ? { ...preview, source: "transient" }
    : { plan: scene.loomPlans.find(item => item.loomId === loomId),
      loom: scene.looms.find(item => item.id === loomId), source: "canonical" };
}

export function loomRenderSections(plan) {
  if (!plan.jumpRouting || plan.visibleTrunkSections.length !== 2) return [plan];
  return plan.visibleTrunkSections.map((section, index) => ({ ...plan,
    visibleTrunkSections: [section], headA: index === 0 ? plan.headA : null,
    headB: index === 1 ? plan.headB : null,
    renderHeads: [index === 0 ? plan.headA : plan.headB],
    breakouts: plan.breakouts.filter(breakout => breakout.end === (index === 0 ? "A" : "B")) }));
}

function verticesForLoomPlan(scene, plan, offsets = null) {
  const vertices = [];
  const colors = plan.coreColors?.length ? plan.coreColors : ["#8999a5"];
  const widths = loomBundleWidths(colors.length);
  for (const section of plan.visibleTrunkSections || [plan.trunk]) {
    const length = polylineLength(section);
    const jacketTrim = Math.min(length / 2, Math.max(0, widths.outerJacket / 2 - 14.5));
    const jacketPath = length ? polylineSlice(section, jacketTrim / length, 1 - jacketTrim / length) : [];
    pushPolyline(vertices, jacketPath, widths.outerJacket, LOOM_OUTER_JACKET_COLOR);
    pushPolyline(vertices, section, widths.sheath, "#101820");
    pushPolyline(vertices, section, widths.jacket, LOOM_INNER_JACKET_COLOR);
    colors.forEach((color, index) => {
      const offset = (index - (colors.length - 1) / 2) * widths.coreSpacing;
      pushPolyline(vertices, offsetPolyline(section, offset), widths.core, color);
    });
    for (const [from, to] of tapeBandsAlongPath(section, 54, widths.outerJacket + 1)) {
      pushLine(vertices, from, to, 6, LOOM_TAPE_COLOR);
    }
  }
  if (plan.portalPair) {
    for (const point of [plan.portalPair.portalA, plan.portalPair.portalB]) {
      pushCircle(vertices, point, 20, "#101820");
      pushCircleOutline(vertices, point, 20, 3.5, "#32b6ff");
      pushCircle(vertices, point, 12.5, "#18232d");
      pushCircleOutline(vertices, point, 11, 1.5, "#d6e6f1");
      for (const [dx, dy] of [[-4, 0], [4, 0], [0, 4]]) pushCircle(vertices,
        { x: point.x + dx, y: point.y + dy }, 1.5, "#32b6ff");
    }
  }
  for (const breakout of plan.breakouts) {
    const wire = scene.getWire(breakout.wireId);
    const resolvedColor = loomCableDisplayColor(wire);
    const points = offsets ? loomBreakoutPolyline(scene, breakout, offsets) : breakout.points;
    if (wire?.colorSegments?.length > 1 || isDuplexFiberWire(scene, wire) || isWdmCable(scene, wire)) {
      pushWireColorSegments(vertices, points, WIRE_BASE_WIDTH, wire, resolvedColor, 1, scene);
    } else {
      pushPolyline(vertices, points, WIRE_BASE_WIDTH, resolvedColor);
    }
  }
  for (const head of plan.renderHeads || [plan.headA, ...(plan.hiddenHeadB ? [] : [plan.headB])]) {
    pushCircle(vertices, head, 13, "#101820");
    pushCircleOutline(vertices, head, 13, 3, LOOM_GATEWAY_RING_COLOR);
    pushCircle(vertices, head, 5, "#32b6ff");
  }
  return vertices;
}

function drawLoomPortalLabels(ctx, plan, camera) {
  if (!plan?.portalPair) return;
  for (const [side, point] of [["A", plan.portalPair.portalA], ["B", plan.portalPair.portalB]]) {
    const x = (point.x - camera.x) * camera.zoom + 30;
    const y = (point.y - camera.y) * camera.zoom;
    const label = `${plan.portalPair.name} ${side}`;
    ctx.save();
    ctx.textPaintMode = "exact";
    ctx.font = `700 ${11 + TEXT_POINT_PX}px ${WIRENEXUS_FONT_STACK}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0,0,0,.88)";
    ctx.lineWidth = 3;
    ctx.fillStyle = "#eaf6ff";
    ctx.strokeText(label, x, y);
    ctx.fillText(label, x, y);
    ctx.restore();
  }
}

function verticesForMatrixInternalRoutes(device, offsets = null, options = DEFAULT_RENDER_OPTIONS) {
  const vertices = [];
  pushMatrixInternalRoutes(vertices, device, offsets, options);
  return vertices;
}

function pushMatrixInternalRoutes(vertices, device, offsets = null, options = DEFAULT_RENDER_OPTIONS, mode = "normal") {
  if ((!device?.visual?.isMatrixRouter && !internalSignalRoutingEnabled(device)) || options.wires === false) return 0;
  const pairs = deviceInternalRoutePairs(device);
  if (!pairs.length) return 0;
  const offset = offsets?.get(device.id);
  const baseX = device.x + (offset?.dx || 0);
  const baseY = device.y + (offset?.dy || 0);
  const highlighted = mode === "highlight" || mode === "hover";
  const opacity = highlighted ? 0.92 : 0.62;
  const width = highlighted ? 5.2 : 3.4;
  let count = 0;
  pairs.forEach(pair => {
    const points = matrixInternalRoutePolyline(device, pair, baseX, baseY, 30);
    if (points.length < 2) return;
    const inputColor = matrixRouteConnectorColor(pair.inputConnector, options, "start");
    const outputColor = matrixRouteConnectorColor(pair.outputConnector, options, "end");
    if (highlighted) pushPolyline(vertices, points, width + 6, "rgba(251,121,4,.12)");
    pushGradientPolyline(vertices, points, width, inputColor, outputColor, opacity);
    count += 1;
  });
  return count;
}

function matrixRouteConnectorColor(connector = {}, options = DEFAULT_RENDER_OPTIONS, edge = "start") {
  if (options.connectorColors === false) return WIRE_FALLBACK;
  const segments = Array.isArray(connector.colorSegments)
    ? connector.colorSegments.map(color => String(color || "").trim()).filter(Boolean)
    : [];
  if (segments.length > 1) return edge === "end" ? segments[segments.length - 1] : segments[0];
  return connector.color || PORT_COLOR;
}

function drawStageboxNodeBadges(ctx, devices, camera, offsets = null) {
  for (const device of devices) {
    if (!device.visual?.stageboxEndId) continue;
    const textScale = camera.zoom * stageboxNodeDetailScale(device, camera.zoom);
    const shift = offsets?.get(device.id);
    const displayLayout = createConnectorDisplayLayout(device);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const connector of device.connectors) {
      if (connector.hiddenOnCanvas || (!connector.stageboxNumber && !connector.stageboxNodeLabel)) continue;
      const luminance = parseColor(connector.color).slice(0, 3)
        .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
        .reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
      ctx.fillStyle = luminance > .179 ? "#080b0e" : "#fff";
      for (const anchor of connectorDisplayAnchors(device, connector, displayLayout)) {
        const x = (device.x + anchor.x + (shift?.dx || 0) - camera.x) * camera.zoom;
        const y = (device.y + anchor.y + (shift?.dy || 0) - camera.y) * camera.zoom;
        const lines = connector.stageboxNodeLabel ? connector.stageboxNodeLabel.split("\n")
          : [connector.direction === "input" ? "IN" : "OUT", String(connector.stageboxNumber)];
        const maxWidth = stageboxNodeFillRadius(device) * 1.55 * textScale;
        lines.forEach((line, index) => {
          const size = ((lines.length === 1 || !connector.stageboxNodeLabel && index === 1 ? 5 : 4.35) + TEXT_POINT_PX) * textScale;
          ctx.font = `700 ${size}px ${WIRENEXUS_FONT_STACK}`;
          const width = ctx.measureText(line).width;
          if (width > maxWidth) ctx.font = `700 ${size * maxWidth / width}px ${WIRENEXUS_FONT_STACK}`;
          ctx.fillText(line, x, y + (index - (lines.length - 1) / 2) * 5.4 * textScale);
        });
      }
    }
    ctx.restore();
  }
}

function packVertexMap(map) {
  let total = 0;
  map.forEach(chunk => {
    total += chunk.length;
  });
  const array = new Float32Array(total);
  const ranges = new Map();
  let offset = 0;
  map.forEach((chunk, id) => {
    array.set(chunk, offset);
    ranges.set(id, { offset, count: chunk.length });
    offset += chunk.length;
  });
  return { array, ranges };
}

function deviceLabel(device) {
  if (device && hasOrdinaryDeviceHeader(device)) return deviceHeaderLabel(device);
  return String(device?.label || device?.visual?.displayName || device?.id || "").trim();
}

function connectorLabel(connector, fallback = "") {
  const rawType = String(connector?.type || "").trim();
  const display = String(connector?.displayLabel || "").trim();
  const label = String(connector?.label || "").trim();
  return String((display && display !== rawType ? display : "")
    || (label && label !== rawType ? label : "") || connector?.nameText || connector?.name
    || engineConnectorUserFacingTypeLabel(connector, fallback)).trim();
}

const connectorAnnotationFrames = new WeakMap();

function drawVisibleConnectorLabels(ctx, scene, camera, renderOptions = DEFAULT_RENDER_OPTIONS, dragSession = null, resolution = { width: 0, height: 0 }, layerTrace = null, renderer = null) {
  if (!renderOptions.connectorMarkers || renderOptions.hideLabels || camera.zoom < 0.08) return 0;
  connectorAnnotationFrames.set(ctx,new Map());
  const offsets = dragSession?.offsetMap() || null;
  const selectedIds = new Set(dragSession?.selectedIds || []);
  const drawn = new Set();
  const drawDeviceConnectors = (device, reason) => {
    if (!device || drawn.has(device.id)) return 0;
    if (device.visual?.stageboxEndId) return 0;
    if (!deviceVisible(device, renderOptions) || !deviceUsesTextureLayer(device, renderOptions)) return 0;
    if (device.kind === "jump" || isLedSurfaceKind(device)) return 0;
    const offset = offsets?.get(device.id);
    const baseX = device.x + (offset?.dx || 0);
    const baseY = device.y + (offset?.dy || 0);
    const displayLayout = connectorDisplayLayoutForRender(scene, device);
    const annotations = connectorAnnotationPlacementsForFrame(ctx, scene, device, camera);
    let count = 0;
    deviceConnectorsForRender(device).forEach(connector => {
      if (displayLayout.byConnectorId.has(connector.id)) return;
      const text = engineConnectorCanvasLabelLines(connector);
      if (!text) return;
      connectorDisplayAnchors(device, connector, displayLayout).forEach(anchor => {
        const renderConnector = {
          ...connector,
          side: anchor.side,
          x: anchor.x,
          y: anchor.y,
          __anchorId: anchor.id,
          __renderOpacity: connectorAnchorRenderOpacity(scene, device, connector, anchor)
        };
        const point = connectorAnchorRenderPoint(baseX, baseY, connector, anchor, device);
        const shift = annotations.get(`node:${connector.id}:${anchor.id || ""}`);
        drawConnectorAnnotationLeader(ctx, point, shift, camera, renderConnector.__renderOpacity);
        drawConnectorWorldLabel(ctx,
          {x:point.x+(shift?.dx || 0),y:point.y+(shift?.dy || 0)},
          renderConnector, text, camera, connectorCaptionWidth(device, connector), device);
        count += 1;
      });
    });
    displayLayout.groups.forEach(layout => {
      const shift=annotations.get(`bus:${layout.relationshipId}`);
      drawConnectorAnnotationLeader(ctx,{x:baseX+layout.fieldAnchorX,y:baseY+layout.centerY},shift,camera);
      if (drawSharedBusConnectorWorldLabel(ctx, layout, baseX+(shift?.dx||0), baseY, camera, connectorCaptionWidth(device, layout.representative), device, shift)) count += 1;
      if(renderer && shift) {
        const fullText=(layout.members||[]).map(c=>[c.nameText||c.label||c.id,...engineConnectorCanvasLabelLines(c),c.resolutionFrameRate,c.customText].filter(Boolean).join(' / ')).join('\n');
        renderer.lastSharedBusLabelHitRects.push({rect:worldRectToScreenRect({...shift.rect,x:baseX+shift.rect.x,y:baseY+shift.rect.y},camera),fullText});
        for(const p of layout.points||[])renderer.lastSharedBusLabelHitRects.push({rect:worldRectToScreenRect({x:baseX+p.x-12,y:baseY+p.y-12,width:24,height:24},camera),fullText});
      }
    });
    drawn.add(device.id);
    renderer?.recordObjectLayer?.(layerTrace, device.id, "connectorLabelLayer", reason);
    return count;
  };
  let total = 0;
  visibleDevices(scene, camera, resolution).forEach(device => {
    if (selectedIds.has(device.id)) return;
    total += drawDeviceConnectors(device, "drawn-live");
  });
  selectedIds.forEach(id => {
    total += drawDeviceConnectors(scene.canvasDeviceForId?.(id) || scene.getDevice(id), "drawn-moving-live");
  });
  return total;
}

function connectorCaptionWidth(device, connector) {
  const card = device.visual?.visualCards?.find(card => card.id === connector?.cardSlotId);
  return Math.max(20, (card?.width || device.width / 2) - 24);
}

function drawConnectorAnnotationLeader(ctx, point, shift, camera, opacity = 1) {
  if (!shift || !shift.dx && !shift.dy) return;
  ctx.save();ctx.globalAlpha *= opacity;ctx.strokeStyle='rgba(125,165,185,.65)';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo((point.x-camera.x)*camera.zoom,(point.y-camera.y)*camera.zoom);
  ctx.lineTo((point.x+shift.dx-camera.x)*camera.zoom,(point.y+shift.dy-camera.y)*camera.zoom);
  ctx.stroke();ctx.restore();
}

export function connectorAnnotationPlacements(ctx, scene, device, camera) {
  if(device.kind==='adapter' || device.kind==='jump' || isLedSurfaceKind(device))return new Map();
  const zoom=Math.max(.001,camera.zoom), metrics=legacyConnectorLabelMetrics(zoom);
  const display=connectorDisplayLayoutForRender(scene,device), rows=[], obstacles=[];
  const add=(key,connector,point,lines,weight=800)=>{
    const side=connector.side==='right'?'right':'left';
    const anchor=attachedConnectorLabelPosition(device,point,side,metrics.offsetX,metrics.offsetY);
    const size=metrics.screenFontSize/zoom;
    ctx.save();ctx.font=`${weight} ${metrics.screenFontSize}px ${WIRENEXUS_FONT_STACK}`;
    const width=Math.max(1,...lines.map(line=>ctx.measureText(line).width/zoom));ctx.restore();
    const parts=[{x:anchor.x-(anchor.textAlign==='right'?width:0)-2,y:anchor.y-size*.7-2,width:width+4,height:size*1.25*lines.length+4}];
    const left=Math.min(...parts.map(r=>r.x)),top=Math.min(...parts.map(r=>r.y));
    const rect={x:left,y:top,width:Math.max(...parts.map(r=>r.x+r.width))-left,height:Math.max(...parts.map(r=>r.y+r.height))-top};
    const card=device.visual?.visualCards?.find(card=>card.id===connector.cardSlotId);
    const body=card || {x:0,y:0,width:device.width,height:device.height};
    const topLimit=card?(Number(body.y)||0)+36:connector.faceplateSide?32:38+legacyFaceHeight(device.visual,device.width)+8;
    rows.push({key,rect,bounds:{x:Number(body.x)||0,y:topLimit,width:body.width,height:Math.max(1,(Number(body.y)||0)+body.height-topLimit-4)}});
  };
  deviceConnectorsForRender(device).forEach(connector=>{
    const anchors=connectorDisplayAnchors(device,connector,display);
    for(const anchor of anchors) {
      const radius=legacyConnectorRadius(zoom)+2;
      obstacles.push({x:anchor.x-radius,y:anchor.y-radius,width:radius*2,height:radius*2});
      if(display.byConnectorId.has(connector.id))continue;
      let lines=engineConnectorCanvasLabelLines(connector);
      if(zoom<.5 && lines.length>1)lines=lines.slice(-1);
      if(isTransceiverCage(connector)) {
        ctx.save();ctx.font=`800 ${metrics.screenFontSize}px ${WIRENEXUS_FONT_STACK}`;
        lines=lines.map(line=>fitCanvasText(ctx,line,connectorCaptionWidth(device,connector)*zoom));ctx.restore();
      }
      add(`node:${connector.id}:${anchor.id || ""}`,{...connector,side:anchor.side},{x:anchor.x,y:anchor.y},lines);
    }
  });
  const placements=resolveConnectorLabelCollisions(rows,obstacles,2),fixed=[];
  const fieldRows=[];
  const addFields=(connector,point,owner)=>{
    const count=visibleConnectorInfoFields(connector).length;
    const card=device.visual?.visualCards?.find(c=>c.id===connector.cardSlotId);
    fieldRows.push({connector:{...connector},point,owner,count,x:point.x,y:point.y,
      side:connector.side==='right'?'right':'left',left:(card?.x||0)+4,right:card?card.x+card.width-4:device.width-4});
  };
  deviceConnectorsForRender(device).forEach(c=>{
    if(!display.byConnectorId.has(c.id))for(const a of connectorDisplayAnchors(device,c,display))addFields({...c,side:a.side},{x:a.x,y:a.y},`node:${c.id}:${a.id||''}`);
  });
  for(const layout of display.groups) {
    const side=layout.side==='output'?'right':'left',key=`bus:${layout.relationshipId}`;
    const anchor=attachedConnectorLabelPosition(device,{x:layout.fieldAnchorX,y:layout.centerY},side,metrics.offsetX,metrics.offsetY);
    const card=device.visual?.visualCards?.find(c=>c.id===layout.representative.cardSlotId),size=metrics.screenFontSize/zoom;
    const padding=Math.max(2.8,metrics.screenFontSize*.34)/(2*zoom);
    fixed.push({key,x:anchor.x,top:anchor.y-size*.7-padding,height:size*1.25+2*padding,side,
      left:(card?.x||0)+4,right:card?card.x+card.width-4:device.width-4,
      minTop:(card?.y||0)+4,bottom:card?card.y+card.height-4:device.height-4,
      padding,labels:sharedBusTypeLabels(layout.members)});
    addFields({...layout.representative,side,direction:layout.side},{x:layout.fieldAnchorX,y:layout.centerY},key);
  }
  const scale=legacyConnectorInfoBoxMode(zoom)==='full'?legacyCanvasDetailScale(zoom):INFO_BOX_COMPACT_SCALE;
  const blockers=[...obstacles,...[...placements.values()].map(p=>p.rect)];
  for(const row of fieldRows) {
    row.connector.__fieldLayout=connectorFieldRowWidth(row,fieldRows,scale,zoom);
    for(let i=0;i<row.count;i++)blockers.push({...connectorInfoBoxWorldRect(row.point,row.connector,i,scale),owner:row.owner});
  }
  ctx.save();ctx.font=`900 ${metrics.screenFontSize}px ${WIRENEXUS_FONT_STACK}`;
  for(const [key,value] of resolveSharedBusLabels(fixed,blockers,text=>ctx.measureText(text).width/zoom,2))placements.set(key,value);
  ctx.restore();return placements;
}

function connectorAnnotationPlacementsForFrame(ctx,scene,device,camera) {
  const frame=connectorAnnotationFrames.get(ctx);
  if(frame?.has(device))return frame.get(device);
  const placements=connectorAnnotationPlacements(ctx,scene,device,camera);
  frame?.set(device,placements);
  return placements;
}

function rotateAdapterLabel(ctx, device, x, y) {
  if (device.kind !== "adapter" || !device.rotation || mpoHarnessLabelsNeedUprightFlip(device)) return;
  ctx.translate(x,y);
  ctx.rotate(device.rotation * Math.PI / 180);
  ctx.translate(-x,-y);
}

function drawConnectorWorldLabel(ctx, point, connector = {}, text = "", camera, maxWidth = Infinity, device = {}) {
  const side = connector.side === "right" ? "right" : "left";
  const metrics = legacyConnectorLabelMetrics(camera.zoom);
  const anchor = attachedConnectorLabelPosition(device, point, side, metrics.offsetX, metrics.offsetY);
  const x = (anchor.x - camera.x) * camera.zoom;
  const y = (anchor.y - camera.y) * camera.zoom;
  const size = metrics.screenFontSize;
  ctx.save();
  rotateAdapterLabel(ctx, device, x, y);
  ctx.globalAlpha *= Number.isFinite(connector.__renderOpacity) ? connector.__renderOpacity : 1;
  ctx.font = `800 ${size}px ${WIRENEXUS_FONT_STACK}`;
  ctx.textAlign = anchor.textAlign;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0,0,0,.84)";
  ctx.lineWidth = Math.max(2.4, size * 0.34);
  ctx.fillStyle = "#ffffff";
  const lines = Array.isArray(text) ? text : [text];
  const visibleLines = camera.zoom < 0.5 && lines.length > 1 ? lines.slice(-1) : lines;
  visibleLines.forEach((line, index) => {
    const caption = isTransceiverCage(connector) ? fitCanvasText(ctx, line, maxWidth * camera.zoom) : line;
    const lineY = y + index * size * 1.25;
    ctx.strokeText(caption, x, lineY);
    ctx.fillText(caption, x, lineY);
  });
  ctx.restore();
}

function drawSharedBusConnectorWorldLabel(ctx, layout, baseX, baseY, camera, maxWidth = Infinity, device = {}, presentation = null) {
  const text = sharedBusConnectorLabel(layout);
  if (!text) return false;
  const side = layout.side === "output" ? "right" : "left";
  const metrics = legacyConnectorLabelMetrics(camera.zoom);
  const point = connectorAnchorRenderPoint(baseX, baseY, {}, { x: layout.fieldAnchorX ?? layout.connectorX, y: layout.centerY }, device);
  const anchor = attachedConnectorLabelPosition(device, point, side, metrics.offsetX, metrics.offsetY);
  const x = (anchor.x - camera.x) * camera.zoom;
  const y = (anchor.y - camera.y) * camera.zoom;
  const size = metrics.screenFontSize;
  ctx.save();
  rotateAdapterLabel(ctx, device, x, y);
  ctx.font = `900 ${size}px ${WIRENEXUS_FONT_STACK}`;
  ctx.textAlign = anchor.textAlign;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0,0,0,.84)";
  ctx.lineWidth = Math.max(2.8, size * 0.34);
  ctx.fillStyle = "#ffffff";
  const label=presentation||adaptiveSharedBusLabel(sharedBusTypeLabels(layout.members),maxWidth*camera.zoom,
    value=>ctx.measureText?ctx.measureText(value).width:value.length*size*.6);
  if(label.text){ctx.strokeText(label.text,x,y);ctx.fillText(label.text,x,y);}
  ctx.restore();
  return true;
}

function sharedBusConnectorLabel(layout) {
  const labels = sharedBusTypeLabels(layout?.members);
  return labels.join(" / ") || String(layout?.relationship?.label || "Shared bus").trim();
}

function drawVisibleConnectorInfoBoxes(ctx, scene, camera, renderOptions = DEFAULT_RENDER_OPTIONS, dragSession = null, resolution = { width: 0, height: 0 }, interaction = {}, renderer = null) {
  const stats = { visible: 0, compact: 0, magnified: 0 };
  const requestedMode = legacyConnectorInfoBoxMode(camera.zoom);
  const mode = requestedMode === "hidden" ? "compact" : requestedMode;
  const hitRects = [];
  if (!renderOptions.connectorMarkers || renderOptions.hideLabels || mode === "hidden") {
    if (renderer) {
      renderer.lastConnectorInfoBoxHitRects = hitRects;
      renderer.lastZoomDetailStats = zoomDetailStatsForCamera(camera, 0, 0, null, 0);
    }
    return stats;
  }
  const offsets = dragSession?.offsetMap() || null;
  const selectedIds = new Set(dragSession?.selectedIds || []);
  const drawn = new Set();
  const hoveredKey = interaction.hoveredInfoBox?.key || "";
  const hoverEligible = camera.zoom <= INFO_BOX_MAGNIFY_ZOOM && camera.zoom > 0.20;
  let hoveredEntry = null;
  const entries = [];
  const collectDeviceInfoBoxes = (device) => {
    if (!device || drawn.has(device.id)) return;
    if (device.visual?.stageboxEndId) return;
    if (!deviceVisible(device, renderOptions) || !deviceUsesTextureLayer(device, renderOptions)) return;
    if (device.kind === "jump" || device.kind === "adapter" || isLedSurfaceKind(device)) return;
    const entryStart = entries.length;
    const offset = offsets?.get(device.id);
    const baseX = device.x + (offset?.dx || 0);
    const baseY = device.y + (offset?.dy || 0);
    const displayLayout = connectorDisplayLayoutForRender(scene, device);
    deviceConnectorsForRender(device).forEach(connector => {
      if (displayLayout.byConnectorId.has(connector.id)) return;
      const fields = visibleConnectorInfoFields(connector);
      if (!fields.length) return;
      connectorDisplayAnchors(device, connector, displayLayout).forEach(anchor => {
        const renderConnector = {
          ...connector,
          side: anchor.side,
          x: anchor.x,
          y: anchor.y,
          __anchorId: anchor.id,
          __renderOpacity: connectorAnchorRenderOpacity(scene, device, connector, anchor)
        };
        const point = {
          x: baseX + anchor.x,
          y: baseY + anchor.y
        };
        fields.forEach((field, index) => {
          entries.push({
            key: connectorInfoBoxKey(device, renderConnector, field, index),
            deviceId: device.id,
            connectorId: connector.id,
            anchorId: anchor.id || "",
            field: field.field || `field-${index}`,
            title: String(field.title || ""),
            value: String(field.value ?? field.text ?? ""),
            point,
            connector: renderConnector,
            index
          });
        });
      });
    });
    displayLayout.groups.forEach(layout => {
      const representative = layout.representative;
      if (!representative) return;
      const renderConnector = {
        ...representative,
        direction: layout.side,
        side: layout.side === "output" ? "right" : "left",
        x: layout.fieldAnchorX,
        y: layout.centerY,
        __anchorId: `shared-bus-${layout.relationshipId || representative.id || "group"}`,
        __sharedBusRelationshipId: layout.relationshipId || "",
        __renderOpacity: 1
      };
      const point = {
        x: baseX + layout.fieldAnchorX,
        y: baseY + layout.centerY
      };
      visibleConnectorInfoFields(representative).forEach((field, index) => {
        entries.push({
          key: connectorInfoBoxKey(device, renderConnector, field, index),
          deviceId: device.id,
          connectorId: representative.id,
          anchorId: renderConnector.__anchorId,
          field: field.field || `field-${index}`,
          title: String(field.title || ""),
          value: String(field.value ?? field.text ?? ""),
          point,
          connector: renderConnector,
          index
        });
      });
    });
    const deviceEntries = entries.slice(entryStart);
    const scale = mode === "compact" ? INFO_BOX_COMPACT_SCALE : legacyCanvasDetailScale(camera.zoom);
    const rows = deviceEntries.filter(entry => entry.index === 0).map(entry => {
      const card = device.visual?.visualCards?.find(card => card.id === entry.connector.cardSlotId);
      return {x:entry.point.x, y:entry.point.y, side:entry.connector.side,
        count:visibleConnectorInfoFields(entry.connector).length,
        left:baseX + (card?.x || 0) + 4, right:baseX + (card ? card.x + card.width : device.width) - 4,
        connector:entry.connector};
    });
    rows.forEach(row => { row.connector.__fieldLayout = connectorFieldRowWidth(row, rows, scale, camera.zoom); });
    drawn.add(device.id);
  };
  visibleDevices(scene, camera, resolution).forEach(device => {
    if (selectedIds.has(device.id)) return;
    collectDeviceInfoBoxes(device);
  });
  selectedIds.forEach(id => collectDeviceInfoBoxes(scene.canvasDeviceForId?.(id) || scene.getDevice(id)));
  entries.forEach(entry => {
    const hovered = hoverEligible && entry.key === hoveredKey;
    const drawResult = drawConnectorInfoBox(ctx, entry, camera, mode, hovered);
    if (!drawResult) return;
    stats.visible += 1;
    if (mode === "compact") stats.compact += 1;
    // The source rect is the real displayed field and must remain a stable
    // hover target; magnified previews are added as a second region.
    hitRects.push({
      ...entry,
      mode,
      rect: drawResult.rect,
      sourceRect: drawResult.rect,
      previewRect: null,
      unclampedPreviewRect: null,
      previewClamped: false
    });
    if (hovered) hoveredEntry = entry;
  });
  if (hoveredEntry) {
    const index = hitRects.findIndex(hit => hit.key === hoveredEntry.key);
    const sourceRect = index >= 0 ? hitRects[index].sourceRect : null;
    const magnified = drawMagnifiedConnectorInfoBox(ctx, hoveredEntry, sourceRect, resolution);
    if (magnified) {
      stats.magnified = 1;
      if (index >= 0) {
        hitRects[index] = {
          ...hitRects[index],
          previewRect: magnified.rect,
          unclampedPreviewRect: magnified.unclampedRect,
          previewClamped: magnified.clamped
        };
      } else {
        hitRects.push({
          ...hoveredEntry,
          mode,
          rect: magnified.sourceRect,
          sourceRect: magnified.sourceRect,
          previewRect: magnified.rect,
          unclampedPreviewRect: magnified.unclampedRect,
          previewClamped: magnified.clamped
        });
      }
    }
  }
  if (renderer) {
    renderer.lastConnectorInfoBoxHitRects = hitRects;
    const storedHoveredHit = hoveredEntry
      ? hitRects.find(hit => hit.key === hoveredEntry.key) || null
      : null;
    const hoveredHit = storedHoveredHit
      ? {
        ...storedHoveredHit,
        hitRegion: interaction.hoveredInfoBox?.hitRegion || storedHoveredHit.hitRegion || ""
      }
      : null;
    renderer.lastZoomDetailStats = zoomDetailStatsForCamera(camera, stats.visible, stats.compact, hoveredEntry, stats.magnified, {
      hoveredHit,
      pointer: interaction.hoverScreenPoint || null
    });
  }
  return stats;
}

function visibleConnectorInfoFields(connector) {
  return engineConnectorInfoFields(connector)
    .filter(field => String(field?.value ?? field?.text ?? "").trim());
}

function connectorInfoBoxKey(device, connector, field, index) {
  return `${device?.id || ""}:${connector?.id || ""}:${connector?.__anchorId || ""}:${field?.field || index}`;
}

function drawConnectorInfoBox(ctx, entry, camera, mode, hovered = false, options = {}) {
  const forcedScale = Number(options.forceScale);
  const detailScale = legacyCanvasDetailScale(camera.zoom);
  const boxScale = Number.isFinite(forcedScale) && forcedScale > 0
    ? forcedScale
    : mode === "compact"
      ? INFO_BOX_COMPACT_SCALE
      : detailScale;
  const worldRect = connectorInfoBoxWorldRect(entry.point, entry.connector, entry.index, boxScale);
  let rect = worldRectToScreenRect(worldRect, camera);
  if (options.clampToResolution) rect = clampScreenRect(rect, options.clampToResolution, 8);
  const screenScale = boxScale * Math.max(0.001, camera.zoom);
  const compact = mode === "compact" && !Number.isFinite(forcedScale);
  ctx.save();
  ctx.globalAlpha *= Number.isFinite(entry.connector?.__renderOpacity) ? entry.connector.__renderOpacity : 1;
  drawScreenInfoBox(ctx, rect, screenScale, entry.title, entry.value, {
    compact,
    hovered
  });
  ctx.restore();
  return { rect, hitRect: rect };
}

function drawMagnifiedConnectorInfoBox(ctx, entry, sourceRect, resolution = { width: 0, height: 0 }) {
  if (!sourceRect) return null;
  const magnified = legacyMagnifiedInfoBoxScreenRect(sourceRect, resolution, 8);
  if (!magnified) return null;
  drawScreenInfoBox(ctx, magnified.rect, INFO_BOX_MAGNIFIED_ZOOM, entry.title, entry.value, {
    compact: false,
    hovered: true
  });
  return {
    ...magnified,
    sourceRect
  };
}

function connectorInfoBoxWorldRect(point, connector, index, scale) {
  const width = connector.__fieldLayout?.width ?? 44 * scale;
  const height = 15.5 * scale;
  const slotStep = width + (connector.__fieldLayout?.gap ?? 4 * scale);
  const sideOffset = 18 * scale;
  const side = connectorInfoBoxSide(connector);
  return {
    x: side === "right"
      ? point.x + sideOffset + index * slotStep
      : point.x - sideOffset - width - index * slotStep,
    y: point.y - height / 2,
    width,
    height
  };
}

function connectorInfoBoxSide(connector = {}) {
  if (connector.direction === "input") return "right";
  if (connector.direction === "output") return "left";
  return connector.side === "right" ? "left" : "right";
}

function worldRectToScreenRect(rect, camera) {
  return {
    x: (rect.x - camera.x) * camera.zoom,
    y: (rect.y - camera.y) * camera.zoom,
    width: rect.width * camera.zoom,
    height: rect.height * camera.zoom
  };
}

function clampScreenRect(rect, resolution = { width: 0, height: 0 }, margin = 8) {
  const maxX = Math.max(margin, Number(resolution.width || 0) - rect.width - margin);
  const maxY = Math.max(margin, Number(resolution.height || 0) - rect.height - margin);
  return {
    ...rect,
    x: Math.min(maxX, Math.max(margin, rect.x)),
    y: Math.min(maxY, Math.max(margin, rect.y))
  };
}

function drawScreenInfoBox(ctx, rect, scale, title, value, options = {}) {
  const compact = Boolean(options.compact);
  const radius = Math.max(3, 4 * scale);
  ctx.save();
  labelRoundRect(ctx, rect.x, rect.y, rect.width, rect.height, radius);
  ctx.fillStyle = compact ? "rgba(13, 22, 31, .36)" : "rgba(13, 22, 31, .72)";
  ctx.fill();
  ctx.strokeStyle = compact ? "rgba(154, 162, 170, .82)" : "rgba(154, 162, 170, .96)";
  ctx.lineWidth = Math.max(0.9, 1.1 * scale);
  ctx.stroke();
  if (!compact) drawScreenInfoBoxText(ctx, rect, scale, title, value);
  ctx.restore();
}

function drawScreenInfoBoxText(ctx, rect, scale, title, value) {
  const labelFontSize = (5.1 + TEXT_POINT_PX) * scale;
  const valueFontSize = (4.65 + TEXT_POINT_PX) * scale;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.font = `800 ${labelFontSize}px ${WIRENEXUS_FONT_STACK}`;
  ctx.strokeStyle = "#18202a";
  ctx.lineWidth = Math.max(1.4, 3.5 * scale);
  ctx.fillStyle = "#28bdfd";
  const titleY = rect.y + Math.max(labelFontSize * 0.2, 0);
  const fittedTitle = fitScreenText(ctx, title, Math.max(0, rect.width - 4 * scale), "...");
  if (rect.width < 10 * scale) { ctx.restore(); return; }
  ctx.strokeText(fittedTitle, rect.x + rect.width / 2, titleY);
  ctx.fillText(fittedTitle, rect.x + rect.width / 2, titleY);

  ctx.font = `700 ${valueFontSize}px ${WIRENEXUS_FONT_STACK}`;
  const availableWidth = Math.max(8, rect.width - 7 * scale);
  const measuredWidth = ctx.measureText(value).width;
  if (measuredWidth > availableWidth) {
    const fittedSize = valueFontSize * availableWidth / measuredWidth;
    if (fittedSize >= 4.65 * scale) ctx.font = `700 ${Math.max(4.65 * scale, fittedSize - 0.01)}px ${WIRENEXUS_FONT_STACK}`;
  }
  const lineHeight = valueFontSize * 1.12;
  const maxLines = Math.max(1, Math.min(2, Math.floor((rect.height - 2 * scale) / lineHeight)));
  const lines = wrapScreenInfoBoxLines(ctx, value, availableWidth, maxLines);
  const startY = rect.y + rect.height / 2 + scale - (lines.length - 1) * lineHeight / 2;
  ctx.strokeStyle = "transparent";
  ctx.lineWidth = 0;
  ctx.fillStyle = "#edf2f7";
  lines.forEach((line, index) => {
    ctx.fillText(line || " ", rect.x + rect.width / 2, startY + index * lineHeight);
  });
  ctx.restore();
}

function wrapScreenInfoBoxLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let line = "";
  for (const word of words) {
    let remaining = word;
    while (remaining) {
      const candidate = line ? `${line} ${remaining}` : remaining;
      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
        break;
      }
      if (line) {
        lines.push(line);
        line = "";
      } else {
        let length = 1;
        while (length < remaining.length && ctx.measureText(remaining.slice(0, length + 1)).width <= maxWidth) length += 1;
        lines.push(remaining.slice(0, length));
        remaining = remaining.slice(length);
      }
      if (lines.length > maxLines) break;
    }
    if (lines.length > maxLines) break;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = fitScreenText(ctx, `${kept[maxLines - 1]}...`, maxWidth, "...");
  return kept;
}

function fitScreenText(ctx, text, maxWidth, suffix = "...") {
  const value = String(text || "");
  if (ctx.measureText(value).width <= maxWidth) return value;
  let low = 0;
  let high = value.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = value.slice(0, mid).trimEnd() + suffix;
    if (ctx.measureText(candidate).width <= maxWidth) low = mid;
    else high = mid - 1;
  }
  return value.slice(0, low).trimEnd() + suffix;
}

function labelRoundRect(ctx, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function zoomDetailStatsForCamera(camera, visibleInfoBoxes = 0, compactInfoBoxes = 0, hoveredInfoBox = null, magnifiedInfoBoxes = 0, diagnostics = {}) {
  const zoom = Number(camera?.zoom) || 1;
  const detailScale = legacyCanvasDetailScale(zoom);
  const connectorRadiusWorld = legacyConnectorRadius(zoom);
  const connectorHitRadiusWorld = legacyConnectorHitRadius(zoom);
  const labelMetrics = legacyConnectorLabelMetrics(zoom);
  const hoveredHit = diagnostics.hoveredHit || null;
  const pointer = diagnostics.pointer || null;
  const sourceRect = hoveredHit?.sourceRect || null;
  const previewRect = hoveredHit?.previewRect || null;
  return {
    zoom,
    detailScale,
    connectorRadiusWorld,
    connectorRadiusScreen: connectorRadiusWorld * zoom,
    connectorHitRadiusWorld,
    connectorHitRadiusScreen: connectorHitRadiusWorld * zoom,
    connectorLabelFontWorld: labelMetrics.screenFontSize / Math.max(0.001, zoom),
    connectorLabelFontScreen: labelMetrics.screenFontSize,
    infoBoxMode: legacyConnectorInfoBoxMode(zoom),
    visibleInfoBoxes,
    compactInfoBoxes,
    magnifiedField: hoveredInfoBox?.key || "",
    magnifiedInfoBoxes,
    hoveredFieldMode: hoveredHit?.mode || "",
    hoveredFieldHitRegion: hoveredHit?.hitRegion || "",
    hoveredFieldSourceRect: sourceRect,
    hoveredFieldPreviewRect: previewRect,
    hoveredFieldUnclampedPreviewRect: hoveredHit?.unclampedPreviewRect || null,
    hoveredFieldPreviewClamped: Boolean(hoveredHit?.previewClamped),
    hoveredFieldPointer: pointer,
    hoveredFieldPointerInsideSource: pointInScreenRect(pointer, sourceRect),
    hoveredFieldPointerInsidePreview: pointInScreenRect(pointer, previewRect)
  };
}

function cableCaptionOcclusion(scene, offsets = null, layerId = null) {
  const body = device => device && layerVisible(device) &&
    (!layerId || (device.layerId || DEFAULT_LAYER_ID) === layerId) &&
    ["device", "power-distro"].includes(device.kind) && !device.visual?.stageboxNodeOnly &&
    !device.visual?.isRackCompact && !device.visual?.referenceImage && !device.multiCoreIdentity;
  const movingBodies = [];
  offsets?.forEach(({ dx, dy }, id) => {
    const device = scene.canvasDeviceForId?.(id) || scene.getDevice(id);
    if (body(device)) movingBodies.push({ x: device.x + dx, y: device.y + dy, width: device.width, height: device.height });
  });
  return point => movingBodies.some(bounds => pointInBounds(point, bounds)) ||
    scene.spatialIndex.queryPoint(point).some(hit => {
      if (offsets?.has(hit.id)) return false;
      const device = scene.canvasDeviceForId?.(hit.id) || hit.payload?.device;
      return body(device) && pointInBounds(point, device);
    });
}

function drawWireLabel(ctx, scene, wire, camera, offsets, text, captionCovered) {
  let points = scene.wireRenderPolyline(wire, offsets);
  if (wire.multiCoreIdentity && wire.routeStyle === "orthogonal" && points.length > 2) {
    let longest = [points[0], points[1]], length = 0;
    for (let i = 1; i < points.length; i++) {
      const distance = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      if (distance > length) { longest = [points[i - 1], points[i]]; length = distance; }
    }
    points = longest;
  }
  return drawPolylineLabel(ctx, points, camera, text, null, captionCovered);
}

function loomLabelsVisible(scene, plan) {
  const members = (plan.hiddenWireIds || []).map(id => scene.getWire(id))
    .filter(wire => wire && String(wire.loomId || "") === String(plan.loomId));
  return !members.length || members.some(wire => !wire.hideLabel);
}

function drawPolylineLabel(ctx, points, camera, text, style = null, captionCovered = null) {
  const placement = labelPlacementForPolyline(points);
  if (!placement || !text || captionCovered?.(placement)) return false;
  const x = (placement.x - camera.x) * camera.zoom;
  const y = (placement.y - camera.y) * camera.zoom;
  const size = Math.max(10, Math.min(15, 11 * Math.sqrt(camera.zoom))) + TEXT_POINT_PX;
  ctx.save();
  if (style) ctx.textPaintMode = "exact";
  ctx.translate(x, y);
  ctx.rotate(placement.angle * Math.PI / 180);
  ctx.font = `700 ${size}px ${WIRENEXUS_FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = style?.haloColor || "rgba(0,0,0,.82)";
  ctx.lineWidth = Math.max(3, size * 0.38);
  ctx.fillStyle = style?.textColor || "#ffffff";
  ctx.strokeText(text, 0, -8 * Math.max(1, Math.sqrt(camera.zoom)));
  ctx.fillText(text, 0, -8 * Math.max(1, Math.sqrt(camera.zoom)));
  ctx.restore();
  return true;
}

function drawLoomSectionLabels(ctx, sections, camera, text, style) {
  const valid = sections.filter(section => section?.length > 1);
  if (!valid.length || !text) return;
  const minimumScreenLength = Math.max(112, text.length * 5.5);
  const visible = valid.filter(section => polylineLength(section) * camera.zoom >= minimumScreenLength);
  const chosen = visible.length ? visible : [valid.reduce((longest, section) =>
    polylineLength(section) > polylineLength(longest) ? section : longest)];
  chosen.forEach(section => drawPolylineLabel(ctx, section, camera, text, style));
}

function loomLabelStyle(loom = {}) {
  return {
    textColor: loom.labelTextColor || DEFAULT_LOOM_LABEL_TEXT_COLOR,
    haloColor: loomLabelBackgroundRgba(loom.labelBackgroundColor || DEFAULT_LOOM_LABEL_BACKGROUND_COLOR)
  };
}

function drawLoomHeadLabels(ctx, plan, loom, camera, style = loomLabelStyle(loom)) {
  for (const [side, point, fallback] of [
    [loom.sideA, plan.headA, "Side A"], ...(plan.hiddenHeadB ? [] : [[loom.sideB, plan.headB, "Side B"]])
  ]) {
    const label = String(side?.label || fallback);
    const x = (point.x - camera.x) * camera.zoom;
    const y = (point.y - camera.y) * camera.zoom - 23;
    ctx.save();
    ctx.textPaintMode = "exact";
    ctx.font = `700 ${11 + TEXT_POINT_PX}px ${WIRENEXUS_FONT_STACK}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = style.haloColor;
    ctx.lineWidth = 3;
    ctx.fillStyle = style.textColor;
    ctx.strokeText(label, x, y);
    ctx.fillText(label, x, y);
    ctx.restore();
  }
}

function drawSnapMeasurementLabel(ctx, measure, camera) {
  if (!measure?.axis || !camera) return false;
  const world = measure.axis === "x"
    ? {
        x: (Number(measure.x1) + Number(measure.x2)) / 2,
        y: Number(measure.y),
        offsetX: 0,
        offsetY: -18
      }
    : {
        x: Number(measure.x),
        y: (Number(measure.y1) + Number(measure.y2)) / 2,
        offsetX: -24,
        offsetY: 0
      };
  if (!Number.isFinite(world.x) || !Number.isFinite(world.y)) return false;
  const text = `${measure.distance}px`;
  const x = (world.x - camera.x) * camera.zoom + world.offsetX;
  const y = (world.y - camera.y) * camera.zoom + world.offsetY;
  ctx.save();
  ctx.font = `800 ${13 + TEXT_POINT_PX}px ${WIRENEXUS_FONT_STACK}`;
  ctx.textAlign = measure.axis === "x" ? "center" : "right";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(3, 8, 12, .86)";
  ctx.lineWidth = 4;
  ctx.fillStyle = "#32b6ff";
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.restore();
  return true;
}

function labelPlacementForPolyline(points = []) {
  if (points.length < 2) return null;
  let total = 0;
  const segments = [];
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1];
    const to = points[index];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (!length) continue;
    segments.push({ from, to, length });
    total += length;
  }
  if (!segments.length) return null;
  let traveled = 0;
  const halfway = total / 2;
  for (const segment of segments) {
    if (traveled + segment.length >= halfway) {
      const ratio = (halfway - traveled) / segment.length;
      return {
        x: segment.from.x + (segment.to.x - segment.from.x) * ratio,
        y: segment.from.y + (segment.to.y - segment.from.y) * ratio,
        angle: readableLabelAngle(Math.atan2(segment.to.y - segment.from.y, segment.to.x - segment.from.x) * 180 / Math.PI)
      };
    }
    traveled += segment.length;
  }
  const last = segments[segments.length - 1];
  return {
    x: last.to.x,
    y: last.to.y,
    angle: readableLabelAngle(Math.atan2(last.to.y - last.from.y, last.to.x - last.from.x) * 180 / Math.PI)
  };
}

function readableLabelAngle(angle) {
  let normalized = ((angle % 360) + 360) % 360;
  if (normalized > 180) normalized -= 360;
  if (normalized > 90) normalized -= 180;
  if (normalized < -90) normalized += 180;
  return normalized;
}

function countRoutePointHandles(scene, selectedWireIds = new Set(), interaction = {}) {
  const wireIds = new Set(selectedWireIds || []);
  if (interaction.hoveredRoutePoint?.wire?.id) wireIds.add(interaction.hoveredRoutePoint.wire.id);
  const hoveredWireId = interaction.hoveredWire?.wire?.id || interaction.hoveredWireId;
  if (hoveredWireId) wireIds.add(hoveredWireId);
  let count = 0;
  wireIds.forEach(id => {
    count += scene.getWire(id)?.routePoints?.length || 0;
  });
  return count;
}

function connectorTooltipCandidates(scene, interaction = {}) {
  const entries = new Map();
  const addHit = (hit, tone = "hover", { allowJump = false } = {}) => {
    if (!hit?.device || !hit?.connector || !hit?.point) return;
    if (!allowJump && isJumpConnectorHit(hit)) return;
    const key = hit.key || `${hit.device.id}:${hit.connector.id}`;
    entries.set(key, { ...hit, tone });
  };
  addHit(interaction.hoveredConnector, "hover");
  if (interaction.tempWire?.targetHit) {
    addHit(interaction.tempWire.targetHit, interaction.tempWire.validTarget ? "target" : "invalid", { allowJump: true });
  }
  (interaction.selectedConnectors || new Set()).forEach(key => {
    if (entries.has(key)) return;
    const [deviceId, connectorId] = String(key).split(":");
    const device = scene.getDevice(deviceId);
    const connector = device?.connectorsById?.get(connectorId);
    if (!device || !connector) return;
    if (isJumpConnectorHit({ device, connector })) return;
    entries.set(key, {
      key,
      device,
      connector,
      point: scene.connectorWorldPoint(device, connector),
      tone: "selected"
    });
  });
  return entries;
}

function drawConnectorTooltip(ctx, entry, camera, offsets = null) {
  const offset = offsets?.get(entry.device?.id) || { dx: 0, dy: 0 };
  const x = (entry.point.x + offset.dx - camera.x) * camera.zoom;
  const y = (entry.point.y + offset.dy - camera.y) * camera.zoom;
  const name = connectorLabel(entry.connector, entry.connector?.id || "Connector");
  const type = engineConnectorUserFacingTypeLabel(entry.connector);
  const device = deviceLabel(entry.device);
  const line = [name, type && type !== name ? type : ""].filter(Boolean).join(" / ");
  const compact = isTransceiverCage(entry.connector) ? compactTransceiverTooltip(entry.connector) : null;
  const text = compact ? compact[0] : [device, line].filter(Boolean).join(" - ");
  if (!text) return;
  const size = 11 + TEXT_POINT_PX;
  ctx.save();
  ctx.font = `800 ${size}px ${WIRENEXUS_FONT_STACK}`;
  const paddingX = 7;
  const paddingY = 5;
  const bus=createConnectorDisplayLayout(entry.device).byConnectorId.get(entry.connector.id)?.layout;
  const width = bus && !compact ? 260 : Math.min(260, Math.max(56, ...[text, ...(compact?.slice(1) || [])].map(value => ctx.measureText(value).width + paddingX * 2)));
  const moduleLines = compact ? compact.slice(1) : bus ? bus.members.flatMap(c=>wrapScreenInfoBoxLines(ctx,
    [c.nameText||c.label,...engineConnectorCanvasLabelLines(c),c.resolutionFrameRate,c.customText].filter(Boolean).join(' / '),246,12))
    : [];
  const height = (1 + moduleLines.length) * (size + 3) + paddingY * 2;
  const side = entry.connector?.side === "right" ? -1 : 1;
  const boxX = x + side * 16 - (side < 0 ? width : 0);
  const boxY = y - height - 10;
  ctx.fillStyle = entry.tone === "invalid" ? "rgba(56,16,22,.92)" : "rgba(8, 14, 20, .9)";
  ctx.strokeStyle = entry.tone === "selected"
    ? "#ff7904"
    : entry.tone === "target"
      ? "#30d158"
      : entry.tone === "invalid"
        ? "#ff4f5f"
        : "#32b6ff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.rect(boxX, boxY, width, height);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  [text, ...moduleLines].forEach((value, index) => {
    ctx.fillText(value, boxX + paddingX, boxY + paddingY + size / 2 + index * (size + 3), width - paddingX * 2);
  });
  ctx.restore();
}

function drawDeviceLabel(ctx, device, camera, offsets = null, tone = "normal") {
  // Legacy device bodies already include their title inside the cached texture.
  // Drawing the label again in the label canvas produces the duplicated E2 name
  // seen in Iteration 40, so only non-textured special objects keep overlay text.
  if (device.kind !== "jump" && device.kind !== "adapter") return { drawn: false, hidden: true, truncated: false };
  if (device.kind === "jump") return { drawn: false, hidden: true, truncated: false };
  const offset = offsets?.get(device.id);
  const x = (device.x + (offset?.dx || 0) - camera.x) * camera.zoom;
  const y = (device.y + (offset?.dy || 0) - camera.y) * camera.zoom;
  const text = device.kind === "jump" ? (deviceLabel(device) || "Jump") : deviceLabel(device);
  if (!text) return { drawn: false, hidden: true, truncated: false };
  const screenWidth = Math.max(0, Math.abs((device.width || 0) * camera.zoom));
  const screenHeight = Math.max(0, Math.abs((device.height || 0) * camera.zoom));
  const toneBoost = tone === "selected" ? 1.1 : tone === "hover" ? 1.06 : 1;
  const size = Math.max(9, Math.min(17, 11 * Math.sqrt(camera.zoom) * toneBoost)) + TEXT_POINT_PX;
  ctx.save();
  ctx.font = `800 ${size}px ${WIRENEXUS_FONT_STACK}`;
  ctx.textBaseline = "top";
  ctx.lineJoin = "round";
  ctx.shadowColor = tone === "selected"
    ? "rgba(255,121,4,.68)"
    : tone === "hover"
      ? "rgba(50,182,255,.58)"
      : "transparent";
  ctx.shadowBlur = tone === "normal" ? 0 : 10;
  ctx.strokeStyle = "rgba(0,0,0,.78)";
  ctx.lineWidth = Math.max(2.2, size * 0.24);
  ctx.fillStyle = "#ffffff";
  if (device.kind === "jump") {
    const labelX = x + screenWidth / 2;
    const labelY = y + screenHeight / 2 + 1;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeText(text, labelX, labelY);
    ctx.fillText(text, labelX, labelY);
    ctx.restore();
    return { drawn: true, hidden: false, truncated: false };
  }
  if (device.kind === "adapter") {
    const labelSize = Math.max(5, 13 * camera.zoom * toneBoost) + TEXT_POINT_PX * camera.zoom;
    const anchor = adapterWorldPoint(device, {x:device.width / 2,
      y:mpoHarnessLabelsNeedUprightFlip(device) ? device.height + 5 : -5}, offset);
    const labelX = (anchor.x - camera.x) * camera.zoom;
    const labelY = (anchor.y - camera.y) * camera.zoom;
    rotateAdapterLabel(ctx, device, labelX, labelY);
    ctx.font = `900 ${labelSize}px ${WIRENEXUS_FONT_STACK}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineWidth = Math.max(2, 4 * camera.zoom);
    ctx.strokeStyle = "rgba(0,0,0,.85)";
    ctx.fillStyle = "#f7fafc";
    ctx.strokeText(text, labelX, labelY);
    ctx.fillText(text, labelX, labelY);
    ctx.restore();
    return { drawn: true, hidden: false, truncated: false };
  }

  // Device names are drawn in screen space for readability. Constrain them to
  // the device screen bounds so low-zoom labels cannot spill over nearby gear.
  const clipInset = 1;
  const paddingX = 7;
  const paddingY = 4;
  const availableWidth = screenWidth - paddingX * 2 - clipInset * 2;
  const availableHeight = screenHeight - paddingY * 2 - clipInset * 2;
  if (availableWidth < 10 || availableHeight < size * 0.85) {
    ctx.restore();
    return { drawn: false, hidden: true, truncated: false };
  }
  const fitted = fitCanvasText(ctx, text, availableWidth);
  if (!fitted) {
    ctx.restore();
    return { drawn: false, hidden: true, truncated: false };
  }
  const truncated = fitted !== text;
  ctx.beginPath();
  ctx.rect(
    x + clipInset,
    y + clipInset,
    Math.max(0, screenWidth - clipInset * 2),
    Math.max(0, screenHeight - clipInset * 2)
  );
  ctx.clip();
  ctx.textAlign = "left";
  const labelX = x + paddingX;
  const labelY = y + Math.max(paddingY, Math.min(availableHeight - size + paddingY, 7));
  ctx.strokeText(fitted, labelX, labelY);
  ctx.fillText(fitted, labelX, labelY);
  ctx.restore();
  return { drawn: true, hidden: false, truncated };
}

function drawJumpNodeInfoBox(ctx, scene, device, camera, offsets = null) {
  if (!scene || device?.kind !== "jump" || camera.zoom <= JUMP_NODE_INFO_MIN_ZOOM) return false;
  const info = typeof scene.jumpNodeConnectionInfo === "function"
    ? scene.jumpNodeConnectionInfo(device.id)
    : jumpNodeConnectionInfo(scene, device.id);
  const rawText = String(info?.displayText || info?.text || "").trim();
  if (!rawText) return false;
  const text = rawText.length > 34 ? `${rawText.slice(0, 31)}...` : rawText;
  const offset = offsets?.get(device.id);
  const center = jumpNodeCenter(device, offset);
  if (!center) return false;
  const zoom = Math.max(Number(camera.zoom) || 1, 0.001);
  const centerX = (center.x - camera.x) * zoom;
  const centerY = (center.y - camera.y) * zoom;
  const radius = jumpNodeVisualRadius(Math.max(device.width || JUMP_NODE_SIZE, device.height || JUMP_NODE_SIZE) / 2) * zoom;
  const legacyScale = Math.max(0.65, Math.min(1.8, zoom));
  const height = 24 * legacyScale;
  const width = Math.max(122, Math.min(240, rawText.length * 6 + 22)) * legacyScale;
  const gap = 8 * legacyScale;
  const boxX = info.side === "left"
    ? centerX - radius - gap - width
    : centerX + radius + gap;
  const boxY = centerY - height / 2;
  ctx.save();
  ctx.fillStyle = "rgba(23,33,43,.92)";
  ctx.strokeStyle = "rgba(50,182,255,.72)";
  ctx.lineWidth = Math.max(1, 1.2 * legacyScale);
  roundedRectPath(ctx, boxX, boxY, width, height, 5 * legacyScale);
  ctx.fill();
  ctx.stroke();
  ctx.font = `800 ${(10 + TEXT_POINT_PX) * legacyScale}px ${WIRENEXUS_FONT_STACK}`;
  ctx.fillStyle = "#edf2f7";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(text, boxX + 10 * legacyScale, boxY + height / 2, width - 20 * legacyScale);
  ctx.restore();
  return true;
}

function fitCanvasText(ctx, text, maxWidth) {
  if (maxWidth <= 0) return "";
  if (ctx.measureText(text).width <= maxWidth) return text;
  const suffix = "...";
  const suffixWidth = ctx.measureText(suffix).width;
  if (suffixWidth > maxWidth) return "";
  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = text.slice(0, mid).trimEnd() + suffix;
    if (ctx.measureText(candidate).width <= maxWidth) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return text.slice(0, low).trimEnd() + suffix;
}

function isJumpConnectorHit(hit) {
  return hit?.device?.kind === "jump" || hit?.connector?.id === "jump-center";
}

export function drawObjectHoverTooltip(ctx, device, camera, offsets = null, screenPoint = null, resolution = { width: 0, height: 0 }) {
  const text = deviceLabel(device);
  if (!text) return false;
  const lines = [text];
  if (device.visual?.isProjector && device.visual.projectorLensName) {
    lines.push(`Lens: ${device.visual.projectorLensName}`);
  }
  const offset = offsets?.get(device.id) || { dx: 0, dy: 0 };
  const anchor = screenPoint || {
    x: (device.x + offset.dx + device.width - camera.x) * camera.zoom,
    y: (device.y + offset.dy + device.height - camera.y) * camera.zoom
  };
  const size = 12 + TEXT_POINT_PX;
  ctx.save();
  ctx.font = `800 ${size}px ${WIRENEXUS_FONT_STACK}`;
  const paddingX = 8;
  const paddingY = 5;
  const lineHeight = size + 4;
  const width = Math.min(280, Math.max(64, ...lines.map(line => ctx.measureText(line).width + paddingX * 2)));
  const height = size + paddingY * 2 + (lines.length - 1) * lineHeight;
  const maxX = Math.max(8, (resolution.width || 0) - width - 8);
  const maxY = Math.max(8, (resolution.height || 0) - height - 8);
  const boxX = Math.min(maxX, Math.max(8, anchor.x + 16));
  const boxY = Math.min(maxY, Math.max(8, anchor.y + 18));
  ctx.fillStyle = "rgba(5, 8, 12, .94)";
  ctx.strokeStyle = DEVICE_HOVER;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.rect(boxX, boxY, width, height);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  lines.forEach((line, index) => {
    ctx.fillText(line, boxX + paddingX, boxY + paddingY + size / 2 + index * lineHeight, width - paddingX * 2);
  });
  ctx.restore();
  return true;
}

function drawRackLabel(ctx, rack, camera, offset = { dx: 0, dy: 0 }, selected = false) {
  const bounds = rack?.bounds;
  const text = String(rack?.name || "Rack").trim();
  if (!bounds || !text || camera.zoom < 0.08) return false;
  const x = (bounds.x + offset.dx + 16 - camera.x) * camera.zoom;
  const y = (bounds.y + offset.dy + 24 - camera.y) * camera.zoom;
  const size = Math.max(8, 16 * camera.zoom) + TEXT_POINT_PX * camera.zoom;
  ctx.save();
  ctx.font = `900 ${size}px ${WIRENEXUS_FONT_STACK}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.shadowColor = selected ? "rgba(251,121,4,.55)" : "transparent";
  ctx.shadowBlur = selected ? 9 : 0;
  ctx.strokeStyle = "rgba(0,0,0,.82)";
  ctx.lineWidth = Math.max(2.8, size * 0.32);
  ctx.fillStyle = RACK_LABEL_COLOR;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.restore();
  return true;
}

function drawCompactRackPanelLabels(ctx, layout, camera, offset = { dx: 0, dy: 0 }) {
  if (!layout || camera.zoom < 0.08) return;
  layout.patchPanels.forEach(panel => {
    const x = (panel.label.x + offset.dx - camera.x) * camera.zoom;
    const y = (panel.label.y + offset.dy - camera.y) * camera.zoom;
    const fontSize = Math.max(7, Math.min(12, 10 * camera.zoom)) + TEXT_POINT_PX * camera.zoom;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.font = `800 ${fontSize}px ${WIRENEXUS_FONT_STACK}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0,0,0,.9)";
    ctx.lineWidth = Math.max(2, fontSize * 0.28);
    ctx.fillStyle = "#f2f6fa";
    ctx.strokeText(panel.label.text, 0, 0);
    ctx.fillText(panel.label.text, 0, 0);
    ctx.restore();
  });
}

function pushRect(vertices, x, y, width, height, colorValue) {
  const color = parseColor(colorValue);
  const x2 = x + width;
  const y2 = y + height;
  pushVertex(vertices, x, y, color);
  pushVertex(vertices, x2, y, color);
  pushVertex(vertices, x2, y2, color);
  pushVertex(vertices, x, y, color);
  pushVertex(vertices, x2, y2, color);
  pushVertex(vertices, x, y2, color);
}

function pushLine(vertices, from, to, width, colorValue) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (!length) return;
  const nx = -dy / length * width / 2;
  const ny = dx / length * width / 2;
  const color = parseColor(colorValue);
  pushVertex(vertices, from.x + nx, from.y + ny, color);
  pushVertex(vertices, to.x + nx, to.y + ny, color);
  pushVertex(vertices, to.x - nx, to.y - ny, color);
  pushVertex(vertices, from.x + nx, from.y + ny, color);
  pushVertex(vertices, to.x - nx, to.y - ny, color);
  pushVertex(vertices, from.x - nx, from.y - ny, color);
}

function pushGradientLine(vertices, from, to, width, startColor, endColor, segments = 16, opacity = 1) {
  const count = Math.max(2, Number(segments) || 16);
  const a = colorWithOpacity(startColor, opacity);
  const b = colorWithOpacity(endColor, opacity);
  for (let index = 0; index < count; index += 1) {
    const t0 = index / count;
    const t1 = (index + 1) / count;
    const p0 = {
      x: from.x + (to.x - from.x) * t0,
      y: from.y + (to.y - from.y) * t0
    };
    const p1 = {
      x: from.x + (to.x - from.x) * t1,
      y: from.y + (to.y - from.y) * t1
    };
    const color = [
      a[0] + (b[0] - a[0]) * ((t0 + t1) / 2),
      a[1] + (b[1] - a[1]) * ((t0 + t1) / 2),
      a[2] + (b[2] - a[2]) * ((t0 + t1) / 2),
      a[3] + (b[3] - a[3]) * ((t0 + t1) / 2)
    ];
    pushLine(vertices, p0, p1, width, color);
  }
}

function pushGradientPolyline(vertices, points = [], width, startColor, endColor, opacity = 1) {
  const clean = points.filter(point => Number.isFinite(Number(point?.x)) && Number.isFinite(Number(point?.y)));
  if (clean.length < 2) return;
  const lengths = [];
  let total = 0;
  for (let index = 1; index < clean.length; index += 1) {
    const length = Math.hypot(clean[index].x - clean[index - 1].x, clean[index].y - clean[index - 1].y);
    lengths.push(length);
    total += length;
  }
  const a = colorWithOpacity(startColor, opacity);
  const b = colorWithOpacity(endColor, opacity);
  let walked = 0;
  for (let index = 1; index < clean.length; index += 1) {
    const length = lengths[index - 1] || 0;
    const t = total > 0 ? (walked + length / 2) / total : 0;
    const color = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
      a[3] + (b[3] - a[3]) * t
    ];
    pushLine(vertices, clean[index - 1], clean[index], width, color);
    walked += length;
  }
}

function pushVertex(vertices, x, y, color) {
  vertices.push(x, y, color[0], color[1], color[2], color[3]);
}

function upload(gl, buffer, vertices) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  return vertices.length / 6;
}

function uploadArray(gl, buffer, vertices) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
  return vertices.length / 6;
}

function subUpload(gl, buffer, floatOffset, vertices) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, floatOffset * 4, new Float32Array(vertices));
}

function createRenderCanvas(width, height) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function drawSoftRoundedGlow(ctx, x, y, width, height, radius, {
  color = [251, 121, 4],
  spread = 48,
  layers = 36,
  innerAlpha = 0.18,
  outerAlpha = 0.01,
  lineWidth = 4
} = {}) {
  const [red, green, blue] = color;
  const layerCount = Math.max(1, Math.floor(layers));
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // Cached glow textures should read like a bloom, not like separate outlines.
  // A squared falloff gives a strong near-edge orange and a long soft tail.
  for (let index = layerCount; index >= 1; index -= 1) {
    const t = index / layerCount;
    const expand = spread * t;
    const falloff = (1 - t) * (1 - t);
    const alpha = outerAlpha + (innerAlpha - outerAlpha) * falloff;
    ctx.lineWidth = lineWidth + expand * 1.12;
    ctx.strokeStyle = `rgba(${red},${green},${blue},${alpha})`;
    roundedRectPath(
      ctx,
      x - expand * 0.5,
      y - expand * 0.5,
      width + expand,
      height + expand,
      radius + expand * 0.5
    );
    ctx.stroke();
  }
  ctx.restore();
}

function roundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, width, height, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function uploadOverlayTexture(gl, source) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  return texture;
}

function deviceVisible(device, options = DEFAULT_RENDER_OPTIONS) {
  if (!device) return false;
  if (device.kind === "jump" && !options.jumpNodes) return false;
  if (isLedSurfaceKind(device) && (!options.ledSurfaces || options.hideSurfaces)) return false;
  return true;
}

function deviceUsesTextureLayer(device, options = DEFAULT_RENDER_OPTIONS) {
  return Boolean(
    device
    && device.kind !== "jump"
    && options.textureCacheEnabled !== false
    && options.texturedDevices !== false
    && options.hideTextureLayer !== true
  );
}

function wireColor(wire, options = DEFAULT_RENDER_OPTIONS) {
  if (options.highlightRouted && wire.routePoints?.length) return ROUTED_WIRE_COLOR;
  if (options.highlightFallback && wire.hasFallbackEndpoint) return FALLBACK_WIRE_COLOR;
  if (options.highlightReal && wire.usesRealConnectorEndpoints) return REAL_ENDPOINT_WIRE_COLOR;
  return wire.color || WIRE_FALLBACK;
}

function parseColor(value) {
  if (Array.isArray(value)) return value;
  const text = String(value || "#ffffff").trim();
  const rgba = /^rgba?\(([^)]+)\)$/i.exec(text);
  if (rgba) {
    const parts = rgba[1].split(",").map(part => Number(part.trim()));
    return [
      (parts[0] || 0) / 255,
      (parts[1] || 0) / 255,
      (parts[2] || 0) / 255,
      Number.isFinite(parts[3]) ? parts[3] : 1
    ];
  }
  const hex = /^#?([0-9a-f]{6})$/i.exec(text);
  if (!hex) return [1, 1, 1, 1];
  const valueInt = parseInt(hex[1], 16);
  return [
    ((valueInt >> 16) & 255) / 255,
    ((valueInt >> 8) & 255) / 255,
    (valueInt & 255) / 255,
    1
  ];
}

function colorWithOpacity(value, opacity = 1) {
  const color = parseColor(value);
  const alpha = Math.max(0, Math.min(1, Number(opacity)));
  return [color[0], color[1], color[2], color[3] * alpha];
}

function createProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || "WebGL program link failed");
  }
  return program;
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) || "WebGL shader compile failed");
  }
  return shader;
}

const vertexSource = `#version 300 es
  in vec2 a_position;
  in vec4 a_color;
  uniform vec4 u_view;
  out vec4 v_color;
  void main() {
    vec2 clip = vec2(
      ((a_position.x - u_view.x) / u_view.z) * 2.0 - 1.0,
      1.0 - ((a_position.y - u_view.y) / u_view.w) * 2.0
    );
    gl_Position = vec4(clip, 0.0, 1.0);
    v_color = a_color;
  }
`;

const fragmentSource = `#version 300 es
  precision mediump float;
  in vec4 v_color;
  out vec4 outColor;
  void main() {
    outColor = v_color;
  }
`;

const textureVertexSource = `#version 300 es
  in vec2 a_position;
  in vec2 a_texcoord;
  uniform vec4 u_view;
  out vec2 v_texcoord;
  void main() {
    vec2 clip = vec2(
      ((a_position.x - u_view.x) / u_view.z) * 2.0 - 1.0,
      1.0 - ((a_position.y - u_view.y) / u_view.w) * 2.0
    );
    gl_Position = vec4(clip, 0.0, 1.0);
    v_texcoord = a_texcoord;
  }
`;

const textureFragmentSource = `#version 300 es
  precision mediump float;
  uniform sampler2D u_texture;
  in vec2 v_texcoord;
  out vec4 outColor;
  void main() {
    outColor = texture(u_texture, v_texcoord);
  }
`;

const rackShellFragmentSource = `#version 300 es
  precision mediump float;
  uniform sampler2D u_texture;
  uniform vec3 u_tint;
  in vec2 v_texcoord;
  out vec4 outColor;
  void main() {
    vec4 source = texture(u_texture, v_texcoord);
    outColor = vec4(source.rgb * u_tint, source.a);
  }
`;
