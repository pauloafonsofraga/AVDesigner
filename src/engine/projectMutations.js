import { engineWireColorSegmentsForCable } from "./connectorCompatibility.js";
import { isIntegratedCableType } from "./transceiverModules.js";
import {assignNewObjectsToLayer, layerObjects} from './projectLayers.js';
import { projectWireRouting } from "./wireRoutingPolicy.js";
import { CONNECTOR_RELATIONSHIP_FIELDS, applyConnectorRelationshipFieldPatch } from "./connectorRelationshipMetadata.js";
import {
  canonicalEngineObjectKind,
  isCanvasObjectKind,
  isLedSurfaceKind
} from "./canvasObjectKinds.js";
import { cloneMatrixRoutes } from "./matrixRouting.js?v=iteration54-4-0-matrix-routing-internal-routes";
import { normalizeJumpLinks } from "./jumpNodeModel.js";
import { multiCoreProjectFields } from "./multiCoreModel.js";
import { breakoutProjectFields } from "./qsfpBreakoutModel.js";
import { validateMultiCoreEdit } from "./multiCoreEditValidation.js";
import { replaceMultiCoreSectionPoints } from "./multiCoreJumpRouting.js";
import { multiCorePortReference } from "./multiCoreProjection.js";
import { eligibleDeviceForJump, reconcileJumpAttachment, jumpAttachmentSnapshot } from "./jumpAttachment.js";

const ENGINE_EXPORT_FORMAT = "av-designer-engine-prototype";
const CONNECTOR_MODULE_FIELDS = [
  "installedModule", "module", "transceiverModule", "moduleCapabilities", "cageCapabilities", "supportedRates", "mpoPhysical", "fiberCapability"
];
const CONNECTOR_MODULE_STRING_FIELDS = [
  "moduleId", "moduleName", "moduleType", "moduleActiveType", "moduleEffectiveType", "moduleFiberMode",
  "transceiverModuleId", "transceiverModuleName", "transceiverModuleType",
  "transceiverModuleActiveType", "transceiverModuleEffectiveType", "transceiverModuleFiberMode"
];

export class ProjectMutationAdapter {
  constructor(sceneData = {}, options = {}) {
    const cloneProjectData = options.cloneProjectData !== false;
    const rawProject = sceneData.projectData
      ? (cloneProjectData ? deepClone(sceneData.projectData) : sceneData.projectData)
      : buildProjectFromSceneData(sceneData);
    this.cloneProjectData = cloneProjectData;
    this.originalProject = cloneProjectData ? deepClone(rawProject) : null;
    // The standalone prototype owns a private clone by default. Production
    // engine mode passes cloneProjectData:false so committed engine edits write
    // through to the real WireNexus state object and existing save/load keeps
    // working without a parallel project copy.
    this.project = cloneProjectData ? deepClone(rawProject) : rawProject;
    this.meta = sceneData.meta || {};
    this.connectorMetadataModels = new Map((sceneData.devices || []).map(device => [String(device.sourceId || device.id), device]));
    this.resetStats();
    this.rebuildIndexes();
    this.layerKnownObjects=new Map(layerObjects(this.root).map(entry=>[entry.collection+':'+entry.id,entry.object.layerId || null]));
  }

  resetStats() {
    this.dirty = false;
    this.mutationCount = 0;
    this.createdWireCount = 0;
    this.movedDeviceCount = 0;
    this.editedRoutePointCount = 0;
    this.deletedWireCount = 0;
    this.exportedSize = 0;
    this.roundTripResult = "-";
    this.lastMutation = { type: "-", durationMs: 0, path: "-" };
    this.errors = [];
    this.history = [];
  }

  persistLedSurfaceIndexes(scene) {
    for (const wire of scene.wires) {
      const connection = this.connectionById.get(String(wire.sourceId || wire.id))?.item;
      if (!connection) continue;
      for (const end of ["from", "to"]) {
        if (wire[`${end}SurfaceId`] && connection[end]?.surfaceId === wire[`${end}SurfaceId`]) {
          connection[end].portIndex = wire[`${end}PortIndex`];
        }
      }
    }
  }

  rebuildIndexes() {
    this.root = projectRoot(this.project);
    if (!Array.isArray(this.root.devices)) this.root.devices = [];
    if (!Array.isArray(this.root.connections)) this.root.connections = [];
    if (!Array.isArray(this.root.looms)) this.root.looms = [];
    if (!Array.isArray(this.root.jumpNodes)) this.root.jumpNodes = [];
    if (!Array.isArray(this.root.jumpLinks)) this.root.jumpLinks = [];
    if (!Array.isArray(this.root.ledSurfaces)) this.root.ledSurfaces = [];
    if (!Array.isArray(this.root.imageObjects)) this.root.imageObjects = [];
    if (!Array.isArray(this.root.areas)) this.root.areas = [];
    if (!Array.isArray(this.root.comments)) this.root.comments = [];
    if (!Array.isArray(this.root.titleBlocks)) this.root.titleBlocks = [];
    if (!Array.isArray(this.root.racks)) this.root.racks = [];

    this.deviceById = new Map();
    this.root.devices.forEach((device, index) => {
      const id = device.instanceId || device.id || device.deviceId;
      if (id) this.deviceById.set(String(id), { item: device, index });
    });

    this.jumpNodeById = new Map();
    this.root.jumpNodes.forEach((node, index) => {
      const id = node.id;
      if (id) this.jumpNodeById.set(String(id), { item: node, index });
    });

    this.jumpLinkById = new Map();
    this.jumpLinkByJumpId = new Map();
    this.root.jumpLinks.forEach((link, index) => {
      const id = String(link?.id || "");
      if (!id) return;
      this.jumpLinkById.set(id, { item: link, index });
      if (link.outputJumpId) this.jumpLinkByJumpId.set(String(link.outputJumpId), { item: link, index });
      if (link.inputJumpId) this.jumpLinkByJumpId.set(String(link.inputJumpId), { item: link, index });
    });

    this.surfaceById = new Map();
    this.root.ledSurfaces.forEach((surface, index) => {
      const id = surface.id;
      if (id) this.surfaceById.set(String(id), { item: surface, index });
    });

    this.imageObjectById = indexedObjectMap(this.root.imageObjects);
    this.areaById = indexedObjectMap(this.root.areas);
    this.commentById = indexedObjectMap(this.root.comments);
    this.titleBlockById = indexedObjectMap(this.root.titleBlocks);
    this.rackById = indexedObjectMap(this.root.racks);

    this.connectionById = new Map();
    this.root.connections.forEach((connection, index) => {
      const id = connection.id;
      if (id) this.connectionById.set(String(id), { item: connection, index });
    });
  }

  jumpAttachmentSnapshot() {
    return jumpAttachmentSnapshot(this.root);
  }

  setJumpAttachments(states = []) {
    let changed = 0;
    for (const { id, attachedDeviceId } of states) {
      const jump = this.jumpNodeById.get(String(id))?.item;
      if (!jump) continue;
      const next = String(attachedDeviceId || "");
      if (String(jump.attachedDeviceId || "") === next) continue;
      if (next && eligibleDeviceForJump(this.root, String(id)) !== next) continue;
      if (next) jump.attachedDeviceId = next;
      else delete jump.attachedDeviceId;
      changed++;
    }
    if (changed) this.record("jump attachments", 0, "jumpNodes[].attachedDeviceId", { changed });
    return changed;
  }

  reconcileJumpAttachments(ids = []) {
    const uniqueIds = [...new Set(ids.map(String))];
    const before = uniqueIds.map(id => ({ id, attachedDeviceId: String(this.jumpNodeById.get(id)?.item?.attachedDeviceId || "") }));
    for (const id of uniqueIds) reconcileJumpAttachment(this.root, id);
    const after = uniqueIds.map(id => ({ id, attachedDeviceId: String(this.jumpNodeById.get(id)?.item?.attachedDeviceId || "") }));
    if (JSON.stringify(before) !== JSON.stringify(after)) this.record("reconcile jump attachments", 0, "jumpNodes[].attachedDeviceId");
    return after;
  }

  setDeviceAutoAttach(deviceId, enabled) {
    const entry = this.deviceById.get(String(deviceId));
    if (!entry) return false;
    entry.item.autoAttachJumpNodes = Boolean(enabled);
    if (enabled) {
      const ids = this.root.jumpNodes
        .filter(jump => eligibleDeviceForJump(this.root, String(jump.id)) === String(deviceId))
        .map(jump => String(jump.id));
      this.reconcileJumpAttachments(ids);
    }
    this.record("device auto attach", 0, `devices[${entry.index}].autoAttachJumpNodes`);
    return true;
  }

  originalProjectData() {
    return deepClone(this.originalProject || this.project);
  }

  resetToLoadedProject() {
    if (!this.originalProject) {
      this.resetStats();
      this.rebuildIndexes();
      this.roundTripResult = "reset unavailable in write-through mode";
      return deepClone(this.project);
    }
    this.project = deepClone(this.originalProject);
    this.resetStats();
    this.rebuildIndexes();
    this.roundTripResult = "reset to loaded project";
    return deepClone(this.project);
  }

  clearMutationDebug() {
    const wasDirty = this.dirty;
    this.resetStats();
    this.dirty = wasDirty;
    this.lastMutation = { type: "clear mutation debug", durationMs: 0, path: "debug" };
  }

  commitDevicePositions(scene, deviceIds = []) {
    const start = performance.now();
    let changed = 0;
    const paths = [];
    deviceIds.forEach(deviceId => {
      const device = scene.getDevice(deviceId);
      if (!device) return;
      const result = this.writeDevicePosition(device);
      if (!result.ok) return;
      changed += 1;
      paths.push(result.path);
    });
    this.record("move device/group", performance.now() - start, paths.slice(0, 4).join(", ") || "-", {
      count: changed,
      deviceIds: [...deviceIds]
    });
    this.movedDeviceCount += changed;
    return this.lastMutation.durationMs;
  }

  updateObjectFields(objectId, fields = {}) {
    const start = performance.now();
    const sourceId = String(objectId || "");
    const entry = this.deviceById.get(sourceId)
      || this.jumpNodeById.get(sourceId)
      || this.surfaceById.get(sourceId)
      || this.imageObjectById.get(sourceId)
      || this.areaById.get(sourceId)
      || this.commentById.get(sourceId)
      || this.titleBlockById.get(sourceId);
    if (!entry?.item) return 0;
    const allowed = new Set([
      "name",
      "label",
      "notes",
      "mpoHarnessLength",
      "x",
      "y",
      "width",
      "height",
      "rotation",
      "locked",
      "powerWatts",
      "powerUnit",
      "showInternalWiring",
      "showInternalMatrixRouting",
      "selectedProjectorLensId",
      "title",
      "text",
      "backgroundColor",
      "textColor",
      "leaderColor",
      "opacity",
      "textSize"
    ]);
    Object.entries(fields || {}).forEach(([key, value]) => {
      if (!allowed.has(key)) return;
      if (["x", "y", "width", "height", "rotation", "powerWatts"].includes(key)) {
        const numeric = Number(value);
        if (Number.isFinite(numeric)) entry.item[key] = roundNumber(numeric);
        return;
      }
      if (["locked", "showInternalWiring", "showInternalMatrixRouting"].includes(key)) {
        entry.item[key] = Boolean(value);
        return;
      }
      const text = String(value ?? "");
      entry.item[key] = text;
      if (this.jumpNodeById.get(sourceId) === entry && key === "label") entry.item.name = text;
      if (this.jumpNodeById.get(sourceId) === entry && key === "name") entry.item.label = text;
    });
    this.record("inspector object fields", performance.now() - start, `${sourceId}`, {
      objectId: sourceId,
      fields: Object.keys(fields || {})
    });
    return this.lastMutation.durationMs;
  }

  updateConnectorFields(deviceId, connectorId, fields = {}) {
    const start = performance.now();
    const sourceId = String(deviceId || "");
    const id = String(connectorId || "");
    const entry = this.deviceById.get(sourceId);
    if (!entry?.item || !id) return 0;
    if (Object.keys(fields).every(key => CONNECTOR_RELATIONSHIP_FIELDS.includes(key) || key === "nameCustom")) {
      const base = this.connectorMetadataModels.get(sourceId) || entry.item.templateOverride || entry.item;
      const model = { ...base, connectors: (base.connectors || [{ id }]).map(c => ({ ...c, ...entry.item.connectorOverrides?.[c.id] })) };
      const result = applyConnectorRelationshipFieldPatch(model, id, fields);
      return this.updateConnectorMetadataStates(sourceId, result.patches);
    }
    const allowed = new Set([
      "nameText",
      "nameCustom",
      "customText",
      "resolutionFrameRate",
      "nameTextCaption",
      "resolutionFrameRateCaption",
      "customTextCaption",
      "installedModuleType",
      ...CONNECTOR_MODULE_FIELDS,
      ...CONNECTOR_MODULE_STRING_FIELDS,
      "installedModuleId",
      "installedModuleName",
      "installedModuleActiveType",
      "installedModuleEffectiveType",
      "installedModuleFiberMode",
      "installedModuleFiberFamily",
      "fiberMode",
      "fiberFamily",
      "effectiveType",
      "displayLabel",
      "label",
      "color",
      "colorSegments",
      "customColor",
      "coaxConnectorFamily"
    ]);
    if (!entry.item.connectorOverrides || typeof entry.item.connectorOverrides !== "object") {
      entry.item.connectorOverrides = {};
    }
    if (!entry.item.connectorOverrides[id]) entry.item.connectorOverrides[id] = {};
    const override = entry.item.connectorOverrides[id];
    Object.entries(fields || {}).forEach(([key, value]) => {
      if (!allowed.has(key)) return;
      if (CONNECTOR_MODULE_FIELDS.includes(key)) {
        if (value !== undefined) override[key] = deepClone(value);
        return;
      }
      if (CONNECTOR_MODULE_STRING_FIELDS.includes(key) && value === undefined) return;
      if (key === "colorSegments") {
        override[key] = Array.isArray(value) ? value.map(color => String(color || "")).filter(Boolean) : [];
        return;
      }
      if (key === "nameCustom") {
        override[key] = value === true || value === "true";
        return;
      }
      override[key] = String(value ?? "");
    });
    this.record("inspector connector fields", performance.now() - start, `${sourceId}:${id}`, {
      deviceId: sourceId,
      connectorId: id,
      fields: Object.keys(fields || {})
    });
    return this.lastMutation.durationMs;
  }

  updateConnectorMetadataStates(deviceId, states = []) {
    const start = performance.now(), sourceId = String(deviceId || "");
    const instance = this.deviceById.get(sourceId)?.item;
    if (!instance || !states.length) return 0;
    const overrides = { ...(instance.connectorOverrides || {}) };
    states.forEach(({ connectorId, fields }) => {
      const patch = Object.fromEntries(Object.entries(fields || {}).filter(([key]) => CONNECTOR_RELATIONSHIP_FIELDS.includes(key) || key === "nameCustom"));
      overrides[connectorId] = { ...overrides[connectorId], ...patch };
    });
    instance.connectorOverrides = overrides;
    this.record("inspector relationship fields", performance.now() - start, sourceId, {
      deviceId: sourceId, affectedConnectorIds: states.map(item => item.connectorId)
    });
    return this.lastMutation.durationMs;
  }

  updateMatrixRoutes(deviceId, routes = {}) {
    const start = performance.now();
    const sourceId = String(deviceId || "");
    const entry = this.deviceById.get(sourceId);
    if (!entry?.item) return 0;
    entry.item.matrixRoutes = cloneMatrixRoutes(routes);
    this.record("matrix routing", performance.now() - start, `devices[${entry.index}].matrixRoutes`, {
      deviceId: sourceId,
      routes: Object.keys(entry.item.matrixRoutes).length
    });
    return this.lastMutation.durationMs;
  }

  updateInternalSignalRoutes(deviceId, routes = []) {
    const start = performance.now(), entry = this.deviceById.get(String(deviceId));
    if (!entry?.item) return 0;
    entry.item.internalSignalRoutes = deepClone(routes);
    this.record("internal signal routing", performance.now() - start, `devices[${entry.index}].internalSignalRoutes`, {
      deviceId, routes: routes.length
    });
    return this.lastMutation.durationMs;
  }

  updateWireFields(wireId, fields = {}) {
    const start = performance.now();
    const id = String(wireId || "");
    const entry = this.connectionById.get(id);
    if (!entry?.item) return 0;
    const allowed = new Set([
      "label",
      "length",
      "cableNumber",
      "loom",
      "notes",
      "hideLabel",
      "fiberMode",
      "cableType",
      "cableAssembly",
      "customColor"
    ]);
    Object.entries(fields || {}).forEach(([key, value]) => {
      if (!allowed.has(key)) return;
      if (key === "cableAssembly") {
        if (value !== undefined) entry.item[key] = deepClone(value);
        return;
      }
      if (key === "hideLabel") {
        entry.item[key] = Boolean(value);
        return;
      }
      entry.item[key] = String(value ?? "");
    });
    this.record("inspector wire fields", performance.now() - start, `connections[${entry.index}]`, {
      wireId: id,
      fields: Object.keys(fields || {})
    });
    return this.lastMutation.durationMs;
  }

  validateMultiCoreProject(after) {
    if (!this.root.multiCores?.length) return;
    const result = validateMultiCoreEdit(this.root, after);
    if (!result.valid) throw new Error(result.blockingDiagnostics.map(d => d.message).join(" "));
  }

  editMultiCore(id, edit) {
    const before = multiCoreProjectFields(this.root), after = structuredClone(before);
    const index = after.multiCores.findIndex(mc => mc.id === id);
    if (index < 0) throw new Error("Missing Multi-Core assembly.");
    edit(after.multiCores[index]);
    const result = validateMultiCoreEdit(before, after, { project: this.root });
    if (!result.valid) throw new Error(result.blockingDiagnostics.map(d => d.message).join(" "));
    this.root.multiCores[index] = after.multiCores[index];
  }

  writeDevicePosition(device) {
    if (device.stageboxIdentity) {
      const { assemblyId, endId } = device.stageboxIdentity;
      const entry = this.deviceById.get(assemblyId);
      if (!entry) return { ok: false };
      const item = entry.item;
      item.stageboxEndOffsets = { ...item.stageboxEndOffsets,
        [endId]: { x: device.x - (Number(item.x) || 0), y: device.y - (Number(item.y) || 0) } };
      return { ok: true, path: `devices[${entry.index}].stageboxEndOffsets.${endId}` };
    }
    if (device.multiCoreIdentity) {
      const { multiCoreId, role, endId } = device.multiCoreIdentity;
      const matches = (this.root.multiCores || []).filter(mc => mc.id === multiCoreId);
      const end = matches.length === 1 ? matches[0].ends?.[role] : null;
      if (!end || end.id !== endId) return { ok: false };
      this.editMultiCore(multiCoreId, draft => { draft.ends[role].x = device.x; draft.ends[role].y = device.y; });
      return { ok: true, path: `multiCores.${multiCoreId}.ends.${role}` };
    }
    const sourceId = String(device.sourceId || device.id);
    if (device.sourceKind === "jumpNode" || device.kind === "jump") {
      const entry = this.jumpNodeById.get(sourceId) || this.ensureJumpNode(device);
      this.validateMultiCoreProject({ ...this.root, jumpNodes: this.root.jumpNodes.map(node => node.id === sourceId
        ? { ...node, x: device.x + device.width / 2, y: device.y + device.height / 2 } : node) });
      entry.item.x = device.x + device.width / 2;
      entry.item.y = device.y + device.height / 2;
      return { ok: true, path: `jumpNodes[${entry.index}].x/y` };
    }
    if (device.sourceKind === "ledSurface" || isLedSurfaceKind(device)) {
      const entry = this.surfaceById.get(sourceId) || this.ensureLedSurface(device);
      entry.item.x = device.x;
      entry.item.y = device.y;
      entry.item.width = device.width;
      entry.item.height = device.height;
      return { ok: true, path: `ledSurfaces[${entry.index}].x/y` };
    }
    if (isCanvasObjectKind(device)) {
      return this.writeCanvasObjectPosition(device);
    }
    const entry = this.deviceById.get(sourceId) || this.ensureDevice(device);
    entry.item.x = device.x;
    entry.item.y = device.y;
    return { ok: true, path: `devices[${entry.index}].x/y` };
  }

  commitCreatedWire(scene, wire) {
    const start = performance.now();
    if (!wire || wire.multiCoreIdentity || wire.stageboxAssemblyId) return 0;
    const raw = this.connectionById.get(String(wire.sourceId || wire.id))?.item;
    if (raw) return 0;
    const connection = rawConnectionFromWire(scene, wire, this.uniqueConnectionId(wire.id));
    this.root.connections.push(connection);
    this.connectionById.set(connection.id, { item: connection, index: this.root.connections.length - 1 });
    wire.sourceKind = "connection";
    wire.sourceId = connection.id;
    this.createdWireCount += 1;
    this.record("create wire", performance.now() - start, `connections[${this.root.connections.length - 1}]`, {
      wireId: wire.id,
      connectionId: connection.id
    });
    return this.lastMutation.durationMs;
  }

  commitRoutePoints(scene, wireId) {
    const start = performance.now();
    const wire = scene.getWire(wireId);
    if (!wire) return 0;
    if (wire.multiCoreIdentity) {
      const mc = this.root.multiCores?.find(item => item.id === wire.multiCoreIdentity.multiCoreId);
      if (!mc || wire.routePoints.some(point => !point.id)) return 0;
      this.editMultiCore(mc.id, draft => {
        replaceMultiCoreSectionPoints(draft, wire.multiCoreIdentity.sectionId, wire.routePoints);
        draft.trunk.routeStyle = wire.routeStyle === "orthogonal" ? "orthogonal" : "bezier";
      });
      return performance.now() - start;
    }
    const sourceId = String(wire.sourceId || wire.id);
    const entry = this.connectionById.get(sourceId) || this.ensureConnection(scene, wire);
    const previousRouting=projectWireRouting(entry.item,this.root.wireMode);
    const keepOwnership=wire.manualRoute && previousRouting.manualRoute
      && (wire.routeStyle==='orthogonal')===(previousRouting.routeStyle==='orthogonal');
    const routeKey = keepOwnership
      ? previousRouting.routePoints===entry.item.orthogonalRoutePoints?'orthogonalRoutePoints':'routePoints'
      : !wire.manualRoute && (wire.routeStyle === "orthogonal" || Array.isArray(entry.item.orthogonalRoutePoints))
      ? "orthogonalRoutePoints"
      : "routePoints";
    // Editing an already-authored legacy route need not materialize new metadata;
    // this also keeps undo snapshots of sparse historical connections exact.
    if(!keepOwnership){
      if (wire.manualRoute) entry.item.manualRouteStyle = wire.routeStyle === "orthogonal" ? "orthogonal" : "bezier";
      else delete entry.item.manualRouteStyle;
      entry.item.manualRoute = Boolean(wire.manualRoute);
      entry.item.routeAutomatic = !wire.manualRoute;
      entry.item.routeStyle = wire.routeStyle === "orthogonal" ? "orthogonal" : "bezier";
    }
    entry.item[routeKey] = scene.isOrdinaryOrthogonalWire?.(wire) ? deepClone(wire.routePoints) : (wire.routePoints || []).map(point => ({
      x: roundNumber(point.x),
      y: roundNumber(point.y)
    }));
    if (routeKey === "orthogonalRoutePoints") delete entry.item.routePoints;
    else delete entry.item.orthogonalRoutePoints;
    this.editedRoutePointCount += 1;
    this.record("edit route point", performance.now() - start, `connections[${entry.index}].${routeKey}`, {
      wireId,
      points: entry.item[routeKey].length
    });
    return this.lastMutation.durationMs;
  }

  commitRewiredWire(scene, wireId, connectionState = null, { routeChanged = false } = {}) {
    const start = performance.now();
    const wire = scene.getWire(wireId);
    if (!wire || wire.multiCoreIdentity || wire.stageboxAssemblyId) return 0;
    const sourceId = String(wire.sourceId || wire.id);
    const entry = this.connectionById.get(sourceId) || this.ensureConnection(scene, wire);
    if (connectionState) {
      // Undo/redo restores the complete Legacy connection record in place. The
      // object identity stays stable for production code while every custom
      // metadata field remains byte-for-byte represented in project data.
      const restored = deepClone(connectionState);
      Object.keys(entry.item).forEach(key => delete entry.item[key]);
      Object.assign(entry.item, restored);
    } else {
      // Only an orthogonal endpoint repair replaces a route array. Retain the
      // historical field and route ownership, along with other cable metadata.
      if (routeChanged) {
        const routing = projectWireRouting(entry.item, this.root.wireMode);
        const key = routing.routePoints === entry.item.orthogonalRoutePoints || !routing.manualRoute
          ? "orthogonalRoutePoints" : "routePoints";
        entry.item[key] = deepClone(wire.routePoints);
      }
      // Integrated cables may also refresh their derived compatibility and host rates.
      entry.item.from = endpointToProject(scene, wire, "from");
      entry.item.to = endpointToProject(scene, wire, "to");
      if (isIntegratedCableType(wire.cableType) && entry.item.cableAssembly && wire.cableAssembly) {
        entry.item.cableAssembly = deepClone(wire.cableAssembly);
      }
      const signalIndex = Number(wire.signalIndex) || 0;
      if (signalIndex > 0) entry.item.signalIndex = signalIndex;
      else delete entry.item.signalIndex;
      const loomFields = {
        loomId: wire.loomId,
        loomEntrySide: wire.loomEntrySide,
        loomEntryRoutePoints: wire.loomEntryRoutePoints,
        loomExitRoutePoints: wire.loomExitRoutePoints
      };
      for (const [field, value] of Object.entries(loomFields)) {
        if (Array.isArray(value) ? value.length : value) entry.item[field] = deepClone(value);
        else delete entry.item[field];
      }
    }
    this.record("rewire endpoint", performance.now() - start, `connections[${entry.index}].from/to`, {
      wireId,
      connectionId: entry.item.id,
    });
    return this.lastMutation.durationMs;
  }

  deleteWire(wireId) {
    const start = performance.now();
    const entry = this.connectionById.get(String(wireId));
    if (!entry) return 0;
    this.root.connections.splice(entry.index, 1);
    this.deletedWireCount += 1;
    this.record("delete wire", performance.now() - start, `connections[${entry.index}]`, { wireId });
    this.rebuildIndexes();
    return this.lastMutation.durationMs;
  }

  connectionDataForWire(wireId) {
    const entry = this.connectionById.get(String(wireId));
    return entry ? deepClone(entry.item) : null;
  }

  restoreWire(connectionData) {
    const start = performance.now();
    if (!connectionData?.id || this.connectionById.has(String(connectionData.id))) return 0;
    const connection = deepClone(connectionData);
    this.root.connections.push(connection);
    this.rebuildIndexes();
    this.record("restore wire", performance.now() - start, `connections[${this.root.connections.length - 1}]`, {
      wireId: connection.id
    });
    return this.lastMutation.durationMs;
  }

  insertJumpNode(nodeData, { index = null, type = "create jump node" } = {}) {
    const start = performance.now();
    const id = String(nodeData?.id || "");
    if (!id || this.jumpNodeById.has(id)) return { mutationMs: 0, jumpNodeData: null, index: -1 };
    const item = {
      ...deepClone(nodeData),
      id,
      label: String(nodeData.label || nodeData.name || "Jump")
    };
    if (item.name && !item.label) item.label = String(item.name);
    const targetIndex = Number.isInteger(index)
      ? Math.max(0, Math.min(index, this.root.jumpNodes.length))
      : this.root.jumpNodes.length;
    this.root.jumpNodes.splice(targetIndex, 0, item);
    this.rebuildIndexes();
    this.record(type, performance.now() - start, `jumpNodes[${targetIndex}]`, { jumpNodeId: id });
    return { mutationMs: this.lastMutation.durationMs, jumpNodeData: deepClone(item), index: targetIndex };
  }

  removeJumpNode(jumpNodeId) {
    const start = performance.now();
    const id = String(jumpNodeId || "");
    const entry = this.jumpNodeById.get(id);
    if (!entry) return { mutationMs: 0, jumpNodeData: null, index: -1 };
    this.validateMultiCoreProject({ ...this.root, jumpNodes: this.root.jumpNodes.filter(j => j.id !== id),
      jumpLinks: this.root.jumpLinks.filter(l => l.outputJumpId !== id && l.inputJumpId !== id) });
    const [removed] = this.root.jumpNodes.splice(entry.index, 1);
    for (let index = this.root.jumpLinks.length - 1; index >= 0; index -= 1) {
      const link = this.root.jumpLinks[index];
      if (link?.outputJumpId === id || link?.inputJumpId === id) this.root.jumpLinks.splice(index, 1);
    }
    this.rebuildIndexes();
    this.record("delete jump node", performance.now() - start, `jumpNodes[${entry.index}]`, { jumpNodeId: id });
    return { mutationMs: this.lastMutation.durationMs, jumpNodeData: deepClone(removed), index: entry.index };
  }

  jumpNodeDataForId(jumpNodeId) {
    const entry = this.jumpNodeById.get(String(jumpNodeId || ""));
    return entry ? deepClone(entry.item) : null;
  }

  restoreJumpLink(linkData, index = null) {
    const start = performance.now();
    const normalized = normalizeJumpLinks([linkData], {
      jumpNodeIds: new Set(this.root.jumpNodes.map(node => String(node?.id || "")).filter(Boolean))
    })[0];
    if (!normalized || this.jumpLinkById.has(normalized.id)) return { mutationMs: 0, linkData: null, index: -1 };
    if (this.jumpLinkByJumpId.has(normalized.outputJumpId) || this.jumpLinkByJumpId.has(normalized.inputJumpId)) {
      return { mutationMs: 0, linkData: null, index: -1 };
    }
    const targetIndex = Number.isInteger(index)
      ? Math.max(0, Math.min(index, this.root.jumpLinks.length))
      : this.root.jumpLinks.length;
    this.validateMultiCoreProject({ ...this.root, jumpLinks: [...this.root.jumpLinks, normalized] });
    this.root.jumpLinks.splice(targetIndex, 0, deepClone(normalized));
    this.rebuildIndexes();
    this.record("restore jump link", performance.now() - start, `jumpLinks[${targetIndex}]`, { jumpLinkId: normalized.id });
    return { mutationMs: this.lastMutation.durationMs, linkData: deepClone(normalized), index: targetIndex };
  }

  removeJumpLink(linkId) {
    const start = performance.now();
    const entry = this.jumpLinkById.get(String(linkId || ""));
    if (!entry) return { mutationMs: 0, linkData: null, index: -1 };
    this.validateMultiCoreProject({ ...this.root, jumpLinks: this.root.jumpLinks.filter(l => l.id !== linkId) });
    const [removed] = this.root.jumpLinks.splice(entry.index, 1);
    this.rebuildIndexes();
    this.record("delete jump link", performance.now() - start, `jumpLinks[${entry.index}]`, { jumpLinkId: linkId });
    return { mutationMs: this.lastMutation.durationMs, linkData: deepClone(removed), index: entry.index };
  }

  removeJumpLinksForJumpIds(jumpIds = []) {
    const ids = new Set((jumpIds || []).map(id => String(id || "")).filter(Boolean));
    if (!ids.size) return [];
    return this.root.jumpLinks
      .map((link, index) => ({ link, index }))
      .filter(entry => ids.has(String(entry.link.outputJumpId || "")) || ids.has(String(entry.link.inputJumpId || "")))
      .sort((a, b) => b.index - a.index)
      .map(entry => this.removeJumpLink(entry.link.id))
      .filter(result => result.linkData);
  }

  insertDeviceInstance(deviceData, { index = null, type = "create device" } = {}) {
    const start = performance.now();
    const id = String(deviceData?.instanceId || deviceData?.id || "");
    if (!id || this.deviceById.has(id)) return { mutationMs: 0, index: -1 };
    const item = deepClone(deviceData);
    const targetIndex = Number.isInteger(index)
      ? Math.max(0, Math.min(index, this.root.devices.length))
      : this.root.devices.length;
    this.root.devices.splice(targetIndex, 0, item);
    this.rebuildIndexes();
    this.record(type, performance.now() - start, `devices[${targetIndex}]`, {
      deviceId: id
    });
    return { mutationMs: this.lastMutation.durationMs, index: targetIndex };
  }

  removeDeviceInstance(deviceId) {
    const start = performance.now();
    const id = String(deviceId || "");
    const entry = this.deviceById.get(id);
    if (!entry) return { mutationMs: 0, deviceData: null, index: -1 };
    const [removed] = this.root.devices.splice(entry.index, 1);
    this.rebuildIndexes();
    this.record("delete device", performance.now() - start, `devices[${entry.index}]`, {
      deviceId: id
    });
    return {
      mutationMs: this.lastMutation.durationMs,
      deviceData: deepClone(removed),
      index: entry.index
    };
  }

  removeSceneObject(device) {
    const start = performance.now();
    const sourceId = String(device?.sourceId || device?.id || "");
    const kind = canonicalEngineObjectKind(device);
    const collection = this.sceneObjectCollection(kind);
    const map = this.sceneObjectMap(kind);
    const entry = map?.get(sourceId);
    if (!collection || !entry) return { mutationMs: 0, objectData: null, objectKind: kind, index: -1 };
    const [removed] = collection.splice(entry.index, 1);
    this.rebuildIndexes();
    this.record(`delete ${kind}`, performance.now() - start, `${collectionPathForKind(kind)}[${entry.index}]`, {
      objectId: sourceId,
      objectKind: kind
    });
    return {
      mutationMs: this.lastMutation.durationMs,
      objectData: deepClone(removed),
      objectKind: kind,
      index: entry.index
    };
  }

  restoreSceneObject(kind, objectData, index = null) {
    const start = performance.now();
    const canonical = canonicalEngineObjectKind(kind);
    const collection = this.sceneObjectCollection(canonical);
    const map = this.sceneObjectMap(canonical);
    const id = String(objectData?.id || "");
    if (!collection || !id || map?.has(id)) return { mutationMs: 0, index: -1 };
    const item = deepClone(objectData);
    const targetIndex = Number.isInteger(index)
      ? Math.max(0, Math.min(index, collection.length))
      : collection.length;
    collection.splice(targetIndex, 0, item);
    this.rebuildIndexes();
    this.record(`restore ${canonical}`, performance.now() - start, `${collectionPathForKind(canonical)}[${targetIndex}]`, {
      objectId: id,
      objectKind: canonical
    });
    return { mutationMs: this.lastMutation.durationMs, index: targetIndex };
  }

  replaceSceneObject(kind, objectData, index = null) {
    const start = performance.now();
    const canonical = canonicalEngineObjectKind(kind);
    const collection = this.sceneObjectCollection(canonical);
    const map = this.sceneObjectMap(canonical);
    const id = String(objectData?.id || "");
    if (!collection || !id) return { mutationMs: 0, index: -1 };
    const item = deepClone(objectData);
    const existing = map?.get(id);
    const targetIndex = existing
      ? existing.index
      : Number.isInteger(index)
        ? Math.max(0, Math.min(index, collection.length))
        : collection.length;
    if (existing) collection[targetIndex] = item;
    else collection.splice(targetIndex, 0, item);
    this.rebuildIndexes();
    this.record(`replace ${canonical}`, performance.now() - start, `${collectionPathForKind(canonical)}[${targetIndex}]`, {
      objectId: id,
      objectKind: canonical
    });
    return { mutationMs: this.lastMutation.durationMs, index: targetIndex };
  }

  restoreDeviceInstance(deviceData, index = null) {
    return this.insertDeviceInstance(deviceData, {
      index,
      type: "restore device"
    });
  }

  rackDataFor(rackId) {
    const entry = this.rackById.get(String(rackId || ""));
    return entry?.item ? {
      rackData: deepClone(entry.item),
      index: entry.index
    } : null;
  }

  removeRackRecord(rackId) {
    const start = performance.now();
    const id = String(rackId || "");
    const entry = this.rackById.get(id);
    if (!entry) return { mutationMs: 0, rackData: null, index: -1 };
    const [removed] = this.root.racks.splice(entry.index, 1);
    this.rebuildIndexes();
    this.record("delete rack record", performance.now() - start, `racks[${entry.index}]`, { rackId: id });
    return {
      mutationMs: this.lastMutation.durationMs,
      rackData: deepClone(removed),
      index: entry.index
    };
  }

  restoreRackRecord(rackData, index = null) {
    const start = performance.now();
    const id = String(rackData?.id || "");
    if (!id || this.rackById.has(id)) return { mutationMs: 0, index: -1 };
    const item = deepClone(rackData);
    const targetIndex = Number.isInteger(index)
      ? Math.max(0, Math.min(index, this.root.racks.length))
      : this.root.racks.length;
    this.root.racks.splice(targetIndex, 0, item);
    this.rebuildIndexes();
    this.record("restore rack record", performance.now() - start, `racks[${targetIndex}]`, { rackId: id });
    return { mutationMs: this.lastMutation.durationMs, index: targetIndex };
  }

  exportJson({ pretty = true } = {}) {
    const start = performance.now();
    const json = JSON.stringify(this.project, null, pretty ? 2 : 0);
    this.exportedSize = json.length;
    this.roundTripResult = validateJson(json);
    this.record("export project json", performance.now() - start, "project", {
      bytes: this.exportedSize
    });
    return json;
  }

  stats() {
    return {
      dirty: this.dirty,
      mutationCount: this.mutationCount,
      lastMutationType: this.lastMutation.type,
      lastMutationDurationMs: this.lastMutation.durationMs,
      lastMutationPath: this.lastMutation.path,
      exportedSize: this.exportedSize,
      createdWireCount: this.createdWireCount,
      movedDeviceCount: this.movedDeviceCount,
      editedRoutePointCount: this.editedRoutePointCount,
      deletedWireCount: this.deletedWireCount,
      errorCount: this.errors.length,
      lastError: this.errors.at(-1) || "-",
      roundTripResult: this.roundTripResult,
      commandHistory: this.history.length
    };
  }

  record(type, durationMs, path, detail = {}) {
    assignNewObjectsToLayer(this.root,this.layerKnownObjects || new Map());
    this.dirty = true;
    this.mutationCount += 1;
    this.lastMutation = {
      type,
      durationMs,
      path: path || "-"
    };
    this.history.push({
      type,
      durationMs,
      path: path || "-",
      detail,
      at: Date.now()
    });
  }

  ensureDevice(device) {
    const item = rawDeviceFromSceneDevice(device);
    this.root.devices.push(item);
    const entry = { item, index: this.root.devices.length - 1 };
    this.deviceById.set(String(item.instanceId || item.id), entry);
    return entry;
  }

  ensureJumpNode(device) {
    const item = {
      id: String(device.sourceId || device.id),
      x: device.x + device.width / 2,
      y: device.y + device.height / 2,
      label: device.label || "Jump"
    };
    this.root.jumpNodes.push(item);
    const entry = { item, index: this.root.jumpNodes.length - 1 };
    this.jumpNodeById.set(item.id, entry);
    return entry;
  }

  ensureLedSurface(device) {
    const item = {
      id: String(device.sourceId || device.id),
      x: device.x,
      y: device.y,
      width: device.width,
      height: device.height,
      name: device.label || "LED Screen"
    };
    this.root.ledSurfaces.push(item);
    const entry = { item, index: this.root.ledSurfaces.length - 1 };
    this.surfaceById.set(item.id, entry);
    return entry;
  }

  writeCanvasObjectPosition(device) {
    const sourceId = String(device.sourceId || device.id);
    const kind = canonicalEngineObjectKind(device);
    if (kind === "image-object") {
      const entry = this.imageObjectById.get(sourceId) || this.ensureImageObject(device);
      writeRectToItem(entry.item, device);
      return { ok: true, path: `imageObjects[${entry.index}].x/y` };
    }
    if (kind === "area") {
      const entry = this.areaById.get(sourceId) || this.ensureArea(device);
      writeRectToItem(entry.item, device);
      return { ok: true, path: `areas[${entry.index}].x/y` };
    }
    if (kind === "comment") {
      const entry = this.commentById.get(sourceId) || this.ensureComment(device);
      writeCommentPosition(entry.item, device);
      return { ok: true, path: `comments[${entry.index}].x/y` };
    }
    if (kind === "title-block") {
      const entry = this.titleBlockById.get(sourceId) || this.ensureTitleBlock(device);
      writeRectToItem(entry.item, device);
      return { ok: true, path: `titleBlocks[${entry.index}].x/y` };
    }
    return { ok: false, path: "-" };
  }

  sceneObjectCollection(kind) {
    const canonical = canonicalEngineObjectKind(kind);
    if (canonical === "led-surface") return this.root.ledSurfaces;
    if (canonical === "image-object") return this.root.imageObjects;
    if (canonical === "area") return this.root.areas;
    if (canonical === "comment") return this.root.comments;
    if (canonical === "title-block") return this.root.titleBlocks;
    return null;
  }

  sceneObjectMap(kind) {
    const canonical = canonicalEngineObjectKind(kind);
    if (canonical === "led-surface") return this.surfaceById;
    if (canonical === "image-object") return this.imageObjectById;
    if (canonical === "area") return this.areaById;
    if (canonical === "comment") return this.commentById;
    if (canonical === "title-block") return this.titleBlockById;
    return null;
  }

  ensureImageObject(device) {
    const item = {
      id: String(device.sourceId || device.id),
      x: device.x,
      y: device.y,
      width: device.width,
      height: device.height,
      name: device.label || "Image",
      image: device.visual?.image || ""
    };
    this.root.imageObjects.push(item);
    const entry = { item, index: this.root.imageObjects.length - 1 };
    this.imageObjectById.set(item.id, entry);
    return entry;
  }

  ensureArea(device) {
    const item = {
      id: String(device.sourceId || device.id),
      x: device.x,
      y: device.y,
      width: device.width,
      height: device.height,
      name: device.label || "Area / Room",
      backgroundColor: device.visual?.backgroundColor || device.color || "#223544"
    };
    this.root.areas.push(item);
    const entry = { item, index: this.root.areas.length - 1 };
    this.areaById.set(item.id, entry);
    return entry;
  }

  ensureComment(device) {
    const item = {
      id: String(device.sourceId || device.id),
      x: device.x,
      y: device.y,
      width: device.width,
      height: device.height,
      title: device.visual?.title || device.label || "Comment",
      text: device.visual?.text || ""
    };
    this.root.comments.push(item);
    const entry = { item, index: this.root.comments.length - 1 };
    this.commentById.set(item.id, entry);
    return entry;
  }

  ensureTitleBlock(device) {
    const item = {
      id: String(device.sourceId || device.id),
      x: device.x,
      y: device.y,
      width: device.width,
      height: device.height,
      fields: { ...(device.visual?.fields || {}) }
    };
    this.root.titleBlocks.push(item);
    const entry = { item, index: this.root.titleBlocks.length - 1 };
    this.titleBlockById.set(item.id, entry);
    return entry;
  }

  ensureConnection(scene, wire) {
    const connection = rawConnectionFromWire(scene, wire, this.uniqueConnectionId(wire.id));
    this.root.connections.push(connection);
    const entry = { item: connection, index: this.root.connections.length - 1 };
    this.connectionById.set(connection.id, entry);
    wire.sourceKind = "connection";
    wire.sourceId = connection.id;
    return entry;
  }

  uniqueConnectionId(preferredId = "engine-wire") {
    let id = String(preferredId || "engine-wire");
    if (!this.connectionById.has(id)) return id;
    let index = this.root.connections.length + 1;
    do {
      id = `engine-wire-${index}`;
      index += 1;
    } while (this.connectionById.has(id));
    return id;
  }
}

function projectRoot(project) {
  if (!project || typeof project !== "object") return {};
  if (project.state && typeof project.state === "object") return project.state;
  if (project.project && typeof project.project === "object") return project.project;
  return project;
}

function buildProjectFromSceneData(sceneData = {}) {
  const devices = (sceneData.devices || []).filter(device => !device.multiCoreIdentity && device.stageboxIdentity?.endId !== "end-b").map(rawDeviceFromSceneDevice);
  const connections = sceneData.modelData?.connectivity?.version === 1
    ? structuredClone(sceneData.modelData.connectivity.cables.map(cable => cable.connection))
    : (sceneData.wires || []).filter(wire => !wire.multiCoreIdentity && !wire.stageboxAssemblyId).map(wire => rawConnectionFromSceneWireData(sceneData, wire));
  return {
    ...multiCoreProjectFields(sceneData.modelData),
    ...breakoutProjectFields(sceneData),
    format: ENGINE_EXPORT_FORMAT,
    version: 1,
    projectName: sceneData.meta?.projectName || sceneData.meta?.sourceName || "Engine Prototype Project",
    wireMode: sceneData.meta?.wireMode || ((sceneData.wires || []).some(wire=>!wire.manualRoute && !wire.multiCoreIdentity
      && !wire.internalRackWire && wire.sourceKind!=="rackInternalConnection" && wire.routeStyle==="orthogonal")?"orthogonal":"bezier"),
    devices,
    connections,
    jumpNodes: [],
    jumpLinks: [],
    ledSurfaces: [],
    nodeLibrary: []
  };
}

function rawDeviceFromSceneDevice(device) {
  if (device.stageboxSource) return deepClone(device.stageboxSource);
  return {
    ...(device.visual?.enableInternalRouting ? { internalSignalRoutes: deepClone(device.internalSignalRoutes || []) } : {}),
    instanceId: String(device.sourceId || device.id),
    id: String(device.sourceId || device.id),
    name: device.label || String(device.id),
    x: roundNumber(device.x),
    y: roundNumber(device.y),
    width: roundNumber(device.width),
    height: roundNumber(device.height),
    templateOverride: {
      ...(device.visual?.isStageboxSnake ? { isStageboxSnake: true, powerWatts: 0,
        stageboxSnake: deepClone(device.visual.stageboxSnake) } : {}),
      ...(device.visual?.enableInternalRouting ? { enableInternalRouting: true } : {}),
      id: device.templateId || `engine-template-${device.id}`,
      name: device.label || String(device.id),
      brand: device.brand || "",
      model: device.model || "",
      category: device.category || "",
      width: roundNumber(device.width),
      height: roundNumber(device.height),
      connectors: (device.connectors || []).map(connector => ({
        ...Object.fromEntries(CONNECTOR_MODULE_FIELDS
          .filter(key => connector[key] !== undefined).map(key => [key, deepClone(connector[key])])),
        ...Object.fromEntries(CONNECTOR_MODULE_STRING_FIELDS
          .filter(key => connector[key] !== undefined).map(key => [key, String(connector[key] ?? "")])),
        id: connector.id,
        label: connector.label || connector.type || connector.id,
        nameText: connector.label || connector.type || connector.id,
        direction: connector.direction || "io",
        type: connector.type || "engine",
        x: roundNumber(connector.x),
        y: roundNumber(connector.y),
        customColor: connector.color || "",
        fiberMode: connector.fiberMode || "",
        installedModuleType: connector.installedModuleType || "",
        installedModuleId: connector.installedModuleId || "",
        installedModuleName: connector.installedModuleName || "",
        installedModuleActiveType: connector.installedModuleActiveType || "",
        installedModuleEffectiveType: connector.installedModuleEffectiveType || "",
        installedModuleFiberMode: connector.installedModuleFiberMode || "",
        installedModuleFiberFamily: connector.installedModuleFiberFamily || "",
        operationalStatus: connector.operationalStatus || "working",
        empty: false
      }))
    }
  };
}

function rawConnectionFromSceneWireData(sceneData, wire) {
  const connection = {
    ...(wire.cableAssembly !== undefined ? { cableAssembly: deepClone(wire.cableAssembly) } : {}),
    id: String(wire.sourceId || wire.id),
    label: wire.label || wire.cableType || "Engine Test Cable",
    cableType: wire.cableType || "Engine Test Cable",
    customColor: customColorForProjectWire(wire),
    from: endpointToProjectFromSceneData(sceneData, wire, "from"),
    to: endpointToProjectFromSceneData(sceneData, wire, "to"),
    notes: wire.notes || "",
    length: wire.length || "",
    cableNumber: wire.cableNumber || "",
    loomId: wire.loomId || "",
    loomEntrySide: wire.loomEntrySide || "",
    loomEntryRoutePoints: wire.loomEntryRoutePoints || [],
    loomExitRoutePoints: wire.loomExitRoutePoints || [],
    manualRoute: Boolean(wire.manualRoute),
    routeAutomatic: !wire.manualRoute,
    ...(wire.manualRoute ? {manualRouteStyle:wire.routeStyle === "orthogonal" ? "orthogonal" : "bezier"} : {}),
    loom: wire.loom || "",
    fiberMode: wire.fiberMode || "",
    hideLabel: Boolean(wire.hideLabel),
    ...routeFieldsFromWire(wire)
  };
  const signalIndex = Number(wire.signalIndex) || 0;
  if (signalIndex > 0) connection.signalIndex = signalIndex;
  return connection;
}

function rawConnectionFromWire(scene, wire, id) {
  const connection = {
    ...(wire.cableAssembly !== undefined ? { cableAssembly: deepClone(wire.cableAssembly) } : {}),
    id,
    label: wire.label || wire.cableType || "Engine Test Cable",
    cableType: wire.cableType || "Engine Test Cable",
    customColor: customColorForProjectWire(wire),
    from: endpointToProject(scene, wire, "from"),
    to: endpointToProject(scene, wire, "to"),
    notes: wire.notes || "",
    length: wire.length || "",
    cableNumber: wire.cableNumber || "",
    loomId: wire.loomId || "",
    loomEntrySide: wire.loomEntrySide || "",
    loomEntryRoutePoints: wire.loomEntryRoutePoints || [],
    loomExitRoutePoints: wire.loomExitRoutePoints || [],
    manualRoute: Boolean(wire.manualRoute),
    routeAutomatic: !wire.manualRoute,
    ...(wire.manualRoute ? {manualRouteStyle:wire.routeStyle === "orthogonal" ? "orthogonal" : "bezier"} : {}),
    loom: wire.loom || "",
    fiberMode: wire.fiberMode || "",
    hideLabel: Boolean(wire.hideLabel),
    ...routeFieldsFromWire(wire, !wire.manualRoute && scene.isOrdinaryOrthogonalWire?.(wire))
  };
  const signalIndex = Number(wire.signalIndex) || 0;
  if (signalIndex > 0) connection.signalIndex = signalIndex;
  return connection;
}

function customColorForProjectWire(wire) {
  // Segmented cable types, such as PowerLock, must not be persisted as a single
  // customColor. Legacy/export renderers treat customColor as an override.
  const segments = engineWireColorSegmentsForCable(wire?.cableType);
  if (Array.isArray(segments) && segments.length > 1) return "";
  if (wire?.customColor) return String(wire.customColor);
  if (wire?.jumpWireMetadataSource === "real-connector") return "";
  return wire?.color || "";
}

function routeFieldsFromWire(wire, preserveCoordinates = false) {
  const points = (wire.routePoints || []).map(point => ({
    x: preserveCoordinates ? point.x : roundNumber(point.x),
    y: preserveCoordinates ? point.y : roundNumber(point.y)
  }));
  return wire.routeStyle === "orthogonal" && !wire.manualRoute
    ? { routeStyle: "orthogonal", orthogonalRoutePoints: points }
    : { routeStyle: wire.routeStyle === "orthogonal" ? "orthogonal" : "bezier", routePoints: points };
}

function endpointToProject(scene, wire, end) {
  const surfaceId = String(end === "from" ? wire.fromSurfaceId || "" : wire.toSurfaceId || "").trim();
  if (surfaceId) {
    const surface = scene.getDevice(surfaceId);
    return { surfaceId: String(surface?.sourceId || surfaceId), portIndex: wire[`${end}PortIndex`] };
  }
  const deviceId = end === "from" ? wire.fromDeviceId : wire.toDeviceId;
  const connectorId = end === "from" ? wire.fromConnectorId : wire.toConnectorId;
  const anchorId = end === "from" ? wire.fromAnchorId : wire.toAnchorId;
  const device = scene.getDevice(deviceId);
  if (device?.multiCoreIdentity) return multiCorePortReference(device, connectorId);
  const sourceId = String(device?.sourceId || deviceId || "");
  if (device?.sourceKind === "jumpNode" || device?.kind === "jump") return { jumpNodeId: sourceId };
  // Compatibility fallback for older in-memory wires. New Engine LED surface
  // wires use fromSurfaceId/toSurfaceId and never persist fake surface ports.
  if (isLedSurfaceKind(device)) return { surfaceId: sourceId };
  const endpoint = {
    deviceId: sourceId,
    connectorId: connectorId || ""
  };
  if (anchorId) endpoint.anchorId = String(anchorId);
  const rackId = String(wire[`${end}RackId`] || "");
  const patchPanelId = String(wire[`${end}PatchPanelId`] || "");
  const patchPortId = String(wire[`${end}PatchPortId`] || "");
  if (rackId && patchPanelId && patchPortId) Object.assign(endpoint, { rackId, patchPanelId, patchPortId });
  return endpoint;
}

function endpointToProjectFromSceneData(sceneData, wire, end) {
  const surfaceId = String(end === "from" ? wire.fromSurfaceId || "" : wire.toSurfaceId || "").trim();
  if (surfaceId) {
    const surface = (sceneData.devices || []).find(device => String(device?.id || "") === surfaceId);
    return { surfaceId: String(surface?.sourceId || surfaceId), portIndex: wire[`${end}PortIndex`] };
  }
  const deviceId = end === "from" ? wire.fromDeviceId : wire.toDeviceId;
  const connectorId = end === "from" ? wire.fromConnectorId : wire.toConnectorId;
  const anchorId = end === "from" ? wire.fromAnchorId : wire.toAnchorId;
  const device = (sceneData.devices || []).find(item => String(item?.id || "") === String(deviceId || ""));
  if (device?.multiCoreIdentity) return multiCorePortReference(device, connectorId);
  const sourceId = String(device?.sourceId || deviceId || "");
  if (device?.sourceKind === "jumpNode" || device?.kind === "jump") return { jumpNodeId: sourceId };
  if (isLedSurfaceKind(device)) return { surfaceId: sourceId };
  const endpoint = {
    deviceId: sourceId,
    connectorId: connectorId || ""
  };
  if (anchorId) endpoint.anchorId = String(anchorId);
  const rackId = String(wire[`${end}RackId`] || "");
  const patchPanelId = String(wire[`${end}PatchPanelId`] || "");
  const patchPortId = String(wire[`${end}PatchPortId`] || "");
  if (rackId && patchPanelId && patchPortId) Object.assign(endpoint, { rackId, patchPanelId, patchPortId });
  return endpoint;
}

function indexedObjectMap(items = []) {
  const map = new Map();
  (items || []).forEach((item, index) => {
    const id = item?.id;
    if (id) map.set(String(id), { item, index });
  });
  return map;
}

function collectionPathForKind(kind) {
  const canonical = canonicalEngineObjectKind(kind);
  if (canonical === "led-surface") return "ledSurfaces";
  if (canonical === "image-object") return "imageObjects";
  if (canonical === "area") return "areas";
  if (canonical === "comment") return "comments";
  if (canonical === "title-block") return "titleBlocks";
  return "devices";
}

function writeRectToItem(item, device) {
  item.x = roundNumber(device.x);
  item.y = roundNumber(device.y);
  item.width = roundNumber(device.width);
  item.height = roundNumber(device.height);
}

function writeCommentPosition(item, device) {
  const visual = device.visual || {};
  const box = visual.box && typeof visual.box === "object"
    ? visual.box
    : { x: 0, y: 0, width: device.width, height: device.height };
  const anchor = visual.anchor && typeof visual.anchor === "object"
    ? visual.anchor
    : null;
  item.x = roundNumber(device.x + Number(box.x || 0));
  item.y = roundNumber(device.y + Number(box.y || 0));
  item.width = roundNumber(Number(box.width) || device.width);
  item.height = roundNumber(Number(box.height) || device.height);
  if (anchor) {
    item.anchorX = roundNumber(device.x + Number(anchor.x || 0));
    item.anchorY = roundNumber(device.y + Number(anchor.y || 0));
  }
}

function validateJson(json) {
  try {
    JSON.parse(json);
    return "valid JSON";
  } catch (error) {
    return `invalid JSON: ${error.message}`;
  }
}

function roundNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 1000) / 1000 : 0;
}

function deepClone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}
