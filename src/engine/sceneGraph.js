import { resolveProjectorLens } from "./projectorModel.js";
import {applyProjectLayers, layerEditable, layerSceneView, layerVisible} from './projectLayers.js';
import { SpatialIndex } from "./spatialIndex.js";
import {
  automaticMidpointRoute,
  cleanOrthogonalRoutePoints,
  cleanEditedOrthogonalSegment,
  exactOrthogonalPath,
  moveOrthogonalRouteSegment,
  moveOrthogonalRoutePoint,
  orthogonalRouteSegmentsForWire,
  orthogonalRouteSegmentInfo,
  orthogonalWirePoints,
  planOrthogonalCreation,
  repairDirectedOrthogonalRoute,
  routePointsForMovedEndpoints,
  snapOrthogonalSegmentFixed,
  spaceAutomaticOrthogonalRoute,
  untangleAutomaticOrthogonalBundle,
  shiftRoutePoints
} from "./orthogonalRouting.js";
import { wirePolylineFromPoints } from "./wirePath.js";
import { attachedConnectorExitDirection } from "./attachedConnectorOrientation.js";
import { loomGeometry } from "./loomGeometry.js";
import { normalizeLoom, normalizeLoomCollection } from "./loomModel.js";
import { loomForJump, reconcileLoomJumpAssociations } from "./loomJumpAssociation.js";
import { multiCoreForJump } from "./multiCoreJumpRouting.js";
import { rackPatchPanelVisualHeight } from "./rackPatchPanels.js";
import { normalizeRackShell } from "./rackShell.js";
import { createRackCompactLayout, compactConnectorSide } from "./rackCompactLayout.js?v=iteration54-38-76-rack-styles";
import { buildCableSchedule, groupedCables } from "./cableScheduleCore.js";
import { isTransceiverCage } from "./transceiverModules.js";
import { adapterMappingForDevice } from "./adapterMapping.js";
import { adapterRotationBounds, adapterWorldPoint, normalizeAdapterRotation } from "./adapterRotation.js";
import {
  canonicalEngineObjectKind,
  isCanvasObjectKind,
  isLedSurfaceKind
} from "./canvasObjectKinds.js";
import {
  ledSurfacePortIndex,
  wireEndpointSurfaceId
} from "./ledSurfaceModel.js";
import {
  isRackChildConnectorExposedOnCanvas,
  normalizeRackExposedPorts,
  rackDefinitionDeviceIdForChild,
  rackExposedPortKey
} from "./rackPorts.js";
import {
  matrixPortConfiguration,
  normalizeInternalSignalRoutes,
  normalizeMatrixRoutesForDevice
} from "./matrixRouting.js?v=iteration54-4-0-matrix-routing-internal-routes";
import {
  connectorDisplayAnchorById,
  connectorDisplayAnchors,
  createConnectorDisplayLayout
} from "./connectorDisplayLayout.js";
import {
  DEVICE_DEFINITION_SCHEMA_VERSION,
  connectorAnchorIndexKey,
  connectorIsNotWorking,
  connectorVisualAnchors,
  deviceDefinitionVersion,
  normalizeConnectorOperationalStatus,
  normalizeConnectorRelationships,
  normalizeConnectorTopology,
  primaryAnchorForConnector,
  signalDirectionToLegacyDirection,
  validateConnectorTopology
} from "./deviceDefinitionV2.js";
import {
  buildJumpLinkIndexes,
  invalidJumpLinksForScene,
  isJumpNodeDevice,
  jumpNodeCenter,
  jumpConnectorBaseRole,
  jumpNodeRoleColor,
  jumpNodeConnectionInfo,
  JUMP_NODE_CONNECTOR_ID,
  JUMP_NODE_ROLE,
  JUMP_NODE_ROLE_COLORS,
  normalizeJumpLinks,
  pairedJumpIdForLink,
  sceneJumpNodeRole
} from "./jumpNodeModel.js";

const CONNECTOR_MODULE_STRING_FIELDS = [
  "installedModuleType", "installedModuleId", "installedModuleName", "installedModuleActiveType",
  "installedModuleEffectiveType", "installedModuleFiberMode", "installedModuleFiberFamily", "installedModuleLabel",
  "moduleId", "moduleName", "moduleType", "moduleActiveType", "moduleEffectiveType", "moduleFiberMode",
  "transceiverModuleId", "transceiverModuleName", "transceiverModuleType",
  "transceiverModuleActiveType", "transceiverModuleEffectiveType", "transceiverModuleFiberMode"
];

const ORTHOGONAL_SOCKET_DIRECTIONS = {
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
  top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 }
};

export class SceneGraph {
  constructor() {
    this.devices = [];
    this.wires = [];
    this.racks = [];
    this.jumpLinks = [];
    this.looms = [];
    this.loomPlans = [];
    this.loomBreakoutByWireId = new Map();
    this.meta = {};
    this.devicesById = new Map();
    this.wiresById = new Map();
    this.ledSurfaceWireLayouts = new Map();
    this.racksById = new Map();
    this.jumpLinkById = new Map();
    this.jumpLinkByJumpId = new Map();
    this.wireIdsByDeviceId = new Map();
    this.connectorOwnerByKey = new Map();
    this.connectorKeysByOwnerId = new Map();
    this.wireIdsByConnectorKey = new Map();
    this.rackDeviceIdsByRackId = new Map();
    this.rackIdByDeviceId = new Map();
    this.compactRackLayoutById = new Map();
    this.compactRackLayoutByDeviceId = new Map();
    this.compactCanvasDeviceById = new Map();
    this.selectedIds = new Set();
    this.selectedRackIds = new Set();
    this.dirtyDevices = new Set();
    this.dirtyWires = new Set();
    this.dirtyTextures = new Set();
    this.spatialIndex = new SpatialIndex();
    this.rackIndex = new SpatialIndex(420);
    this.connectorIndex = new SpatialIndex(96);
    this.wireIndex = new SpatialIndex(420);
    this.routePointIndex = new SpatialIndex(96);
    this.loomPortalIndex = new SpatialIndex(96);
    this.selectedWireIds = new Set();
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.expandedLoomIds = new Set();
    this.selectedConnectorKeys = new Set();
    this.selectedRoutePointKeys = new Set();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    this.connectorDisplayLayoutByDeviceId = new Map();
  }

  setData({ devices = [], wires = [], racks = [], jumpLinks = [], looms = [], projectData = null, loomPlans = null, meta = {} }) {
    this.devices = devices.map(normalizeDevice);
    this.racks = racks.map(normalizeRack).filter(Boolean);
    this.meta = meta || {};
    this.devicesById = new Map(this.devices.map(device => [device.id, device]));
    this.connectorDisplayLayoutByDeviceId.clear();
    this.wires = wires.map(normalizeWire).filter(wire => (
      this.devicesById.has(this.wireEndpointObjectId(wire, "from"))
      && this.devicesById.has(this.wireEndpointObjectId(wire, "to"))
    ));
    this.wiresById = new Map(this.wires.map(wire => [wire.id, wire]));
    this.looms = looms.map(normalizeLoom);
    this.loomProject = projectData;
    this.projectData = projectData?.state || projectData?.project || projectData;
    this.loomPlans = Array.isArray(loomPlans) ? loomPlans : [];
    this.jumpLinks = normalizeJumpLinks(jumpLinks, {
      jumpNodeIds: new Set(this.devices.filter(device => isJumpNodeDevice(device)).map(device => device.id))
    });
    this.rebuildJumpLinkIndex();
    this.rebuildLoomGeometry();
    this.refreshJumpNodeRoles();
    this.rebuildRackIndex();
    this.applyRackConnectorVisibility();
    applyProjectLayers(this, this.projectData);
    this.selectedIds.clear();
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.selectedBreakout = null;
    this.expandedLoomIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    this.rebuildWireIndex();
    this.rebuildSpatialIndexes();
    this.dirtyDevices.clear();
    this.dirtyWires.clear();
    this.dirtyTextures.clear();
  }

  adapterStats() {
    const connectorCount = this.devices.reduce((total, device) => total + device.connectors.length, 0);
    const routedWires = this.wires.filter(wire => wire.routePoints.length).length;
    const realEndpointWires = this.wires.filter(wire => wire.usesRealConnectorEndpoints).length;
    const fallbackEndpointWires = this.wires.filter(wire => wire.hasFallbackEndpoint).length;
    const adapterDevices = this.devices.filter(device => device.kind === "adapter");
    const powerDistroDevices = this.devices.filter(device => device.kind === "power-distro");
    const adapterMappings = adapterDevices.map(device => adapterMappingForDevice(device));
    return {
      connectorCount,
      routedWires,
      realEndpointWires,
      fallbackEndpointWires,
      adapterDevices: adapterDevices.length,
      powerDistroDevices: powerDistroDevices.length,
      powerDistroPlugs: powerDistroDevices.reduce((total, device) => total + (device.visual?.powerDistro?.plugEntries?.length || 0), 0),
      adapterInternalBranches: adapterMappings.reduce((total, mapping) => total + mapping.branchCount, 0),
      adapterFanOutDevices: adapterMappings.filter(mapping => mapping.fanDirection.includes("fan-out")).length,
      adapterFanInDevices: adapterMappings.filter(mapping => mapping.fanDirection.includes("fan-in")).length,
      jumpNodes: this.devices.filter(device => device.kind === "jump").length,
      jumpLinks: this.jumpLinks.length,
      ledSurfaces: this.devices.filter(device => isLedSurfaceKind(device)).length,
      imageObjects: this.devices.filter(device => device.kind === "image-object").length,
      rackChildDevices: this.rackIdByDeviceId.size,
      placedRacks: this.racks.length,
      areas: this.devices.filter(device => device.kind === "area").length,
      comments: this.devices.filter(device => device.kind === "comment").length,
      titleBlocks: this.devices.filter(device => device.kind === "title-block").length,
      devicesUsingRealSize: this.devices.filter(device => device.usesRealSize).length,
      devicesUsingFallbackSize: this.devices.filter(device => device.usesFallbackSize).length,
      connectorColorsMapped: this.devices.reduce((total, device) => (
        total + device.connectors.filter(connector => connector.colorMapped).length
      ), 0),
      labelsMapped: this.devices.filter(device => device.labelMapped).length
    };
  }

  rebuildJumpLinkIndex() {
    const indexes = buildJumpLinkIndexes(this.jumpLinks);
    this.jumpLinkById = indexes.byId;
    this.jumpLinkByJumpId = indexes.byJumpId;
    if (indexes.duplicates?.length) {
      this.meta.jumpLinkIndexWarnings = indexes.duplicates;
    }
  }

  jumpLinkForNode(jumpId) {
    return this.jumpLinkByJumpId.get(String(jumpId || "")) || null;
  }

  getJumpLink(linkId) {
    return this.jumpLinkById.get(String(linkId || "")) || null;
  }

  pairedJumpId(jumpId) {
    return pairedJumpIdForLink(this.jumpLinkForNode(jumpId), jumpId);
  }

  jumpNodeRole(jumpId) {
    return sceneJumpNodeRole(this, jumpId);
  }

  jumpNodeConnectionInfo(jumpId) {
    return jumpNodeConnectionInfo(this, jumpId);
  }

  addJumpLink(linkData = {}) {
    const normalized = normalizeJumpLinks([linkData], {
      jumpNodeIds: new Set(this.devices.filter(device => isJumpNodeDevice(device)).map(device => device.id))
    })[0];
    if (!normalized) return null;
    if (this.jumpLinkById.has(normalized.id) || this.jumpLinkByJumpId.has(normalized.outputJumpId) || this.jumpLinkByJumpId.has(normalized.inputJumpId)) {
      return null;
    }
    this.jumpLinks.push(normalized);
    this.jumpLinkById.set(normalized.id, normalized);
    this.jumpLinkByJumpId.set(normalized.outputJumpId, normalized);
    this.jumpLinkByJumpId.set(normalized.inputJumpId, normalized);
    this.refreshJumpNodeRoles([normalized.outputJumpId, normalized.inputJumpId]);
    return normalized;
  }

  insertJumpLink(linkData = {}, index = null) {
    const normalized = normalizeJumpLinks([linkData], {
      jumpNodeIds: new Set(this.devices.filter(device => isJumpNodeDevice(device)).map(device => device.id))
    })[0];
    if (!normalized) return null;
    if (this.jumpLinkById.has(normalized.id) || this.jumpLinkByJumpId.has(normalized.outputJumpId) || this.jumpLinkByJumpId.has(normalized.inputJumpId)) {
      return null;
    }
    const targetIndex = Number.isInteger(index) ? Math.max(0, Math.min(index, this.jumpLinks.length)) : this.jumpLinks.length;
    this.jumpLinks.splice(targetIndex, 0, normalized);
    this.rebuildJumpLinkIndex();
    this.refreshJumpNodeRoles([normalized.outputJumpId, normalized.inputJumpId]);
    return normalized;
  }

  deleteJumpLink(linkId) {
    const id = String(linkId || "");
    const index = this.jumpLinks.findIndex(link => link.id === id);
    if (index < 0) return null;
    const [removed] = this.jumpLinks.splice(index, 1);
    this.rebuildJumpLinkIndex();
    this.refreshJumpNodeRoles([removed.outputJumpId, removed.inputJumpId]);
    if (this.selectedJumpLinkId === id) this.selectedJumpLinkId = "";
    return { link: removed, index };
  }

  removeInvalidJumpLinksForJumps(jumpIds = []) {
    const invalid = invalidJumpLinksForScene(this, { jumpIds });
    return invalid.map(link => this.deleteJumpLink(link.id)).filter(Boolean);
  }

  refreshJumpNodeRoles(jumpIds = null) {
    const ids = jumpIds
      ? new Set((jumpIds || []).map(id => String(id || "")).filter(Boolean))
      : null;
    this.devices.forEach(device => {
      if (!isJumpNodeDevice(device)) return;
      if (ids && !ids.has(device.id)) return;
      const roleInfo = sceneJumpNodeRole(this, device.id);
      const role = roleInfo.role || JUMP_NODE_ROLE.neutral;
      const color = jumpNodeRoleColor(role);
      device.visual = {
        ...(device.visual || {}),
        jumpRole: role,
        jumpBaseRole: roleInfo.baseRole,
        jumpColor: color,
        jumpLocalWireId: roleInfo.localWire?.id || "",
        jumpPairedId: this.pairedJumpId(device.id),
        jumpLoomId: loomForJump(this, device.id)?.id || "",
        jumpMultiCoreId: multiCoreForJump(this, device.id)?.id || ""
      };
      device.color = color;
      (device.connectors || []).forEach(connector => {
        connector.label = device.label || connector.label || "Jump";
        connector.color = color;
        connector.__jumpRole = role;
      });
      this.dirtyDevices.add(device.id);
    });
  }

  rebuildRackIndex() {
    this.rackDeviceIdsByRackId.clear();
    this.rackIdByDeviceId.clear();
    this.devices.forEach(device => {
      const rackId = String(device.rackId || "");
      if (!rackId) return;
      this.rackIdByDeviceId.set(device.id, rackId);
      if (!this.rackDeviceIdsByRackId.has(rackId)) this.rackDeviceIdsByRackId.set(rackId, []);
      this.rackDeviceIdsByRackId.get(rackId).push(device.id);
    });
    const normalizedRacks = [];
    const seenRackIds = new Set();
    this.racks.forEach(rack => {
      const childDeviceIds = uniqueItems([
        ...(rack.childDeviceIds || []),
        ...Object.values(rack.sourceDeviceMap || {}).map(id => String(id || "")),
        ...(this.rackDeviceIdsByRackId.get(rack.id) || [])
      ]).filter(id => this.devicesById.has(id));
      if (!rack.id || (!childDeviceIds.length && !rack.patchPanels?.length)) return;
      const builderBounds = rackBoundsWithPatchPanels(
        rackBoundsForChildIds(childDeviceIds, this.devicesById, 34), rack.patchPanels
      );
      const bounds = builderBounds;
      const boundsFinite = finiteBounds(bounds);
      const nextRack = {
        ...rack,
        exposedPorts: normalizeRackExposedPorts(rack.exposedPorts),
        childDeviceIds,
        bounds,
        boundsFinite,
        childCount: childDeviceIds.length,
        diagnostics: {
          id: rack.id,
          childCount: childDeviceIds.length,
          bounds,
          boundsFinite,
          inSpatialIndex: boundsFinite
        }
      };
      normalizedRacks.push(nextRack);
      seenRackIds.add(nextRack.id);
    });
    this.rackDeviceIdsByRackId.forEach((childDeviceIds, rackId) => {
      if (seenRackIds.has(rackId) || !childDeviceIds.length) return;
      const bounds = rackBoundsForChildIds(childDeviceIds, this.devicesById, 34);
      const boundsFinite = finiteBounds(bounds);
      normalizedRacks.push({
        id: rackId,
        sourceRackId: "",
        name: "Rack",
        canvasInstance: true,
        presentationMode: "compact",
        hidden: true,
        locked: false,
        showInternalWiring: false,
        sourceDeviceMap: {},
        internalConnections: [],
        exposedPorts: [],
        patchPanels: [],
        childDeviceIds: [...childDeviceIds],
        bounds,
        boundsFinite,
        childCount: childDeviceIds.length,
        synthetic: true,
        diagnostics: {
          id: rackId,
          childCount: childDeviceIds.length,
          bounds,
          boundsFinite,
          inSpatialIndex: boundsFinite,
          synthetic: true
        }
      });
    });
    this.racks = normalizedRacks;
    this.racksById = new Map(this.racks.map(rack => [rack.id, rack]));
    this.rebuildCompactRackLayouts();
    this.racks = this.racks.map(rack => {
      const compact = this.compactRackLayoutById.get(rack.id);
      const bounds = compact?.bounds || rack.bounds;
      return { ...rack, bounds, boundsFinite: finiteBounds(bounds), presentationMode: rack.presentationMode || "builder" };
    });
    this.racksById = new Map(this.racks.map(rack => [rack.id, rack]));
    this.applyRackConnectorVisibility();
    this.selectedRackIds.forEach(rackId => {
      if (!this.racksById.has(rackId)) this.selectedRackIds.delete(rackId);
    });
    this.rebuildRackSpatialIndex();
  }

  rebuildCompactRackLayouts() {
    this.compactRackLayoutById.clear();
    this.compactRackLayoutByDeviceId.clear();
    this.compactCanvasDeviceById.clear();
    this.racks.forEach(rack => {
      if (rack.presentationMode !== "compact") return;
      const layout = createRackCompactLayout({
        rack,
        devices: rack.childDeviceIds.map(id => this.getDevice(id)).filter(Boolean),
        connectorForPort: (device, reference) => this.getConnector(device.id, reference.id)
      });
      if (!layout) return;
      this.compactRackLayoutById.set(rack.id, layout);
      layout.devices.forEach(deviceLayout => {
        const source = this.getDevice(deviceLayout.deviceId);
        if (!source) return;
        this.compactRackLayoutByDeviceId.set(source.id, { rackId: rack.id, layout: deviceLayout });
        const rackLayout = layout;
        const directPorts = deviceLayout.ports.slice();
        const panelPorts = rackLayout.patchPanels.flatMap(panel => panel.ports)
          .filter(port => port.sourceRackDeviceId === deviceLayout.sourceRackDeviceId);
        const visiblePorts = [
          ...directPorts,
          ...panelPorts.map(port => ({
            connectorId: port.sourceConnectorId,
            point: port.point,
            panelPortId: port.portId,
            rackPresentation: { rackId: rack.id, patchPanelId: port.panelId, patchPortId: port.portId }
          }))
        ];
        const visibleByConnector = new Map(visiblePorts.map(port => [port.connectorId, port]));
        const connectors = source.connectors.filter(connector => visibleByConnector.has(connector.id)).map(connector => {
          const port = visibleByConnector.get(connector.id);
          const side = port?.side || compactConnectorSide(connector, source);
          const point = port?.point || { x: deviceLayout.rect.x, y: deviceLayout.rect.y };
          const anchors = connectorVisualAnchors(connector, source);
          const anchorId = connector.primaryAnchorId || anchors[0]?.id || "compact-port";
          return {
            ...connector,
            ...cloneConnectorModuleMetadata(connector),
            hiddenOnCanvas: false,
            referenceOnlyOnCanvas: false,
            rackSelectableOnCanvas: true,
            rackExposedOnCanvas: !port.rackPresentation,
            x: point.x - deviceLayout.rect.x,
            y: point.y - deviceLayout.rect.y,
            side,
            displaySide: side,
            anchors: [{ id: anchorId, side, x: point.x - deviceLayout.rect.x, y: point.y - deviceLayout.rect.y }],
            primaryAnchorId: anchorId,
            rackPresentation: port.rackPresentation || null
          };
        });
        const visual = {
          ...source.visual,
          isRackCompact: true,
          isMatrixRouter: false,
          visualCards: [],
          hasSwappableCards: false,
          rackCompactFaceplateRect: {
            x: deviceLayout.faceplateRect.x - deviceLayout.rect.x,
            y: deviceLayout.faceplateRect.y - deviceLayout.rect.y,
            width: deviceLayout.faceplateRect.width,
            height: deviceLayout.faceplateRect.height
          }
        };
        const canvasDevice = {
          ...source,
          kind: "device",
          x: deviceLayout.rect.x,
          y: deviceLayout.rect.y,
          width: deviceLayout.rect.width,
          height: deviceLayout.rect.height,
          visual,
          connectors,
          portCount: connectors.length,
          connectorsById: new Map(connectors.map(connector => [connector.id, connector])),
          connectorRelationships: [],
          connectorTopology: { ...(source.connectorTopology || {}), relationships: [] },
          rackCompactSourceKind: source.kind,
          rackCompactFaceplateRect: visual.rackCompactFaceplateRect
        };
        this.compactCanvasDeviceById.set(source.id, canvasDevice);
      });
    });
  }

  renderDevices() {
    return this.devices.map(device => this.compactCanvasDeviceById.get(device.id) || device);
  }

  canvasDeviceForId(deviceId) {
    const id = String(deviceId || "");
    return this.compactCanvasDeviceById.get(id) || this.getDevice(id);
  }

  compactRackLayout(rackId) {
    return this.compactRackLayoutById.get(String(rackId || "")) || null;
  }

  compactRackPortForConnector(deviceOrId, connectorOrId) {
    const deviceId = typeof deviceOrId === "string" ? deviceOrId : deviceOrId?.id;
    const connectorId = typeof connectorOrId === "string" ? connectorOrId : connectorOrId?.id;
    const entry = this.compactRackLayoutByDeviceId.get(String(deviceId || ""));
    if (!entry || !connectorId) return null;
    const direct = entry.layout.ports.find(port => port.connectorId === String(connectorId));
    if (direct) return { ...direct, presentation: null };
    const rack = this.getRack(entry.rackId);
    const definitionId = rackDefinitionDeviceIdForChild(this.getDevice(deviceId), rack);
    for (const panel of this.compactRackLayoutById.get(entry.rackId)?.patchPanels || []) {
      const port = panel.ports.find(item => item.sourceRackDeviceId === definitionId && item.sourceConnectorId === String(connectorId));
      if (port) return { ...port, presentation: { rackId: entry.rackId, patchPanelId: panel.panelId, patchPortId: port.portId } };
    }
    return null;
  }

  rackPatchPortByPresentation(rackId, panelId, portId) {
    const rack = this.compactRackLayoutById.get(String(rackId || ""));
    const panel = rack?.patchPanels.find(item => item.panelId === String(panelId || ""));
    return panel?.ports.find(item => item.portId === String(portId || "")) || null;
  }

  canvasBoundsForDevice(deviceOrId) {
    const device = typeof deviceOrId === "string" ? this.getDevice(deviceOrId) : deviceOrId;
    if (!device) return null;
    return deviceBounds(this.compactCanvasDeviceById.get(device.id) || device);
  }

  isCompactRackDevice(deviceOrId) {
    const id = typeof deviceOrId === "string" ? deviceOrId : deviceOrId?.id;
    return this.compactCanvasDeviceById.has(String(id || ""));
  }

  deviceRackId(deviceOrId) {
    const id = typeof deviceOrId === "string" ? deviceOrId : deviceOrId?.id;
    if (!id) return "";
    return this.rackIdByDeviceId.get(id) || String((typeof deviceOrId === "object" && deviceOrId?.rackId) || "");
  }

  rackChildIds(rackId) {
    const id = String(rackId || "");
    const rack = this.racksById.get(id);
    if (rack?.childDeviceIds?.length) return [...rack.childDeviceIds];
    return [...(this.rackDeviceIdsByRackId.get(id) || [])];
  }

  getRack(rackId) {
    return this.racksById.get(String(rackId || "")) || null;
  }

  rackBounds(rackId) {
    return this.getRack(rackId)?.bounds || null;
  }

  rackDefinitionDeviceIdForChild(deviceOrId) {
    const device = typeof deviceOrId === "string" ? this.getDevice(deviceOrId) : deviceOrId;
    if (!device) return "";
    return rackDefinitionDeviceIdForChild(device, this.getRack(this.deviceRackId(device)));
  }

  rackExposedPortKeyForChildConnector(deviceOrId, connectorOrId) {
    const device = typeof deviceOrId === "string" ? this.getDevice(deviceOrId) : deviceOrId;
    const connectorId = typeof connectorOrId === "string" ? connectorOrId : connectorOrId?.id;
    const definitionDeviceId = this.rackDefinitionDeviceIdForChild(device);
    return definitionDeviceId && connectorId ? rackExposedPortKey(definitionDeviceId, connectorId) : "";
  }

  isConnectorVisibleOnCanvas(deviceOrId, connectorOrId) {
    const device = typeof deviceOrId === "string" ? this.getDevice(deviceOrId) : deviceOrId;
    if (!device) return false;
    const connector = typeof connectorOrId === "string" ? device.connectorsById?.get(connectorOrId) : connectorOrId;
    if (!connector) return false;
    if (!device.rackId) return connector.hiddenOnCanvas !== true;
    const rack = this.getRack(device.rackId);
    return isRackChildConnectorExposedOnCanvas(device, connector, rack)
      || Boolean(this.compactRackPortForConnector(device, connector)?.presentation)
      || (rack?.presentationMode !== "compact" && rack?.showInternalWiring === true);
  }

  // Rack child connectors can be rendered as reference-only ports when internal
  // wiring is shown. Keep hit-testing/selectability scoped to exposed rack ports.
  isConnectorSelectableOnCanvas(deviceOrId, connectorOrId) {
    const device = typeof deviceOrId === "string" ? this.getDevice(deviceOrId) : deviceOrId;
    if (!device) return false;
    const connector = typeof connectorOrId === "string" ? device.connectorsById?.get(connectorOrId) : connectorOrId;
    if (!connector) return false;
    if (!device.rackId) return connector.hiddenOnCanvas !== true && connector.referenceOnlyOnCanvas !== true;
    const rack = this.getRack(device.rackId);
    return isRackChildConnectorExposedOnCanvas(device, connector, rack)
      || Boolean(this.compactRackPortForConnector(device, connector)?.presentation);
  }

  visibleConnectorsForDevice(deviceOrId) {
    const device = typeof deviceOrId === "string" ? this.getDevice(deviceOrId) : deviceOrId;
    if (!device) return [];
    return (device.connectors || []).filter(connector => this.isConnectorVisibleOnCanvas(device, connector));
  }

  rackConnectorDiagnostics(rackId) {
    const rack = this.getRack(rackId);
    if (!rack) return null;
    const childIds = this.rackChildIds(rack.id);
    const exposedPorts = normalizeRackExposedPorts(rack.exposedPorts);
    const exposedKeys = new Set(exposedPorts.map(port => port.key));
    const resolvedKeys = new Set();
    let totalChildConnectors = 0;
    let visibleConnectors = 0;
    let hitTargets = 0;
    let externalWiresOnExposedPorts = 0;
    let hiddenExternalWires = 0;
    childIds.forEach(childId => {
      const device = this.getDevice(childId);
      if (!device) return;
      (device.connectors || []).forEach(connector => {
        totalChildConnectors += 1;
        const key = this.rackExposedPortKeyForChildConnector(device, connector);
        if (this.isConnectorVisibleOnCanvas(device, connector)) {
          visibleConnectors += 1;
        }
        if (key && exposedKeys.has(key)) resolvedKeys.add(key);
        const indexKey = connectorKey(device.id, connector.id);
        const hasConnectorHitTarget = this.connectorIndex.items.has(indexKey)
          || connectorVisualAnchors(connector, device).some(anchor => (
            this.connectorIndex.items.has(connectorAnchorIndexKey(device.id, connector.id, anchor.id))
          ));
        if (hasConnectorHitTarget) hitTargets += 1;
        const connectorWireIds = this.connectorWireIds(device.id, connector.id);
        const externalWireIds = [...connectorWireIds].filter(wireId => !this.getWire(wireId)?.internalRackWire);
        if (key && exposedKeys.has(key)) {
          externalWiresOnExposedPorts += externalWireIds.length;
        } else {
          hiddenExternalWires += externalWireIds.length;
        }
      });
    });
    const internalWires = this.wires.filter(wire => wire.internalRackWire && wire.rackId === rack.id);
    const internalWireStyles = [...new Set(internalWires.map(wire => wire.routeStyle || ""))].filter(Boolean);
    const bezierInternalWires = internalWires.filter(wire => wire.routeStyle !== "orthogonal").length;
    const orthogonalSegments = internalWires.reduce((total, wire) => {
      const points = this.wireRenderPolyline(wire);
      return total + Math.max(0, points.length - 1);
    }, 0);
    return {
      rackId: rack.id,
      sourceRackId: rack.sourceRackId || "",
      totalChildConnectors,
      exposedPortRecords: exposedPorts.length,
      resolvedExposedConnectors: resolvedKeys.size,
      visibleConnectorOverlays: visibleConnectors,
      connectorHitTargets: hitTargets,
      referenceOnlyConnectors: Math.max(0, visibleConnectors - hitTargets),
      hiddenChildConnectors: Math.max(0, totalChildConnectors - visibleConnectors),
      unresolvedExposureKeys: exposedPorts
        .map(port => port.key)
        .filter(key => !resolvedKeys.has(key)),
      externalWiresOnExposedPorts,
      hiddenExternalWires,
      internalWireCount: internalWires.length,
      internalWireRouteStyles: internalWireStyles,
      internalOrthogonalSegments: orthogonalSegments,
      bezierInternalWires
    };
  }

  applyRackConnectorVisibility() {
    this.devices.forEach(device => {
      const rack = device.rackId ? this.getRack(device.rackId) : null;
      const definitionDeviceId = rack ? rackDefinitionDeviceIdForChild(device, rack) : "";
      const exposedPorts = rack ? normalizeRackExposedPorts(rack.exposedPorts) : [];
      const exposedKeys = new Set(exposedPorts.map(port => port.key));
      const applyConnectorVisibility = connector => {
        if (!connector) return;
        const key = definitionDeviceId && connector.id
          ? rackExposedPortKey(definitionDeviceId, connector.id)
          : "";
        const exposed = Boolean(rack && exposedKeys.has(key));
        const panelProxy = Boolean(rack && rack.presentationMode === "compact" && this.compactRackPortForConnector(device, connector)?.presentation);
        const visible = !rack || exposed || panelProxy || (rack.presentationMode !== "compact" && rack.showInternalWiring === true);
        const selectable = !rack || exposed || panelProxy;
        connector.rackDefinitionDeviceId = definitionDeviceId;
        connector.rackExposedPortKey = key;
        connector.rackExposedOnCanvas = exposed;
        connector.rackSelectableOnCanvas = selectable;
        connector.referenceOnlyOnCanvas = visible && !selectable;
        connector.hiddenOnCanvas = connector.authoredHiddenOnCanvas === true || !visible;
      };
      (device.connectors || []).forEach(applyConnectorVisibility);
      (device.visual?.visualCards || []).forEach(card => {
        (card.connectors || []).forEach(connector => {
          const sourceId = String(connector.sourceConnectorId || connector.id || "");
          const sourceConnector = sourceId ? device.connectorsById?.get(sourceId) : null;
          if (sourceConnector) {
            connector.rackDefinitionDeviceId = sourceConnector.rackDefinitionDeviceId || definitionDeviceId;
            connector.rackExposedPortKey = sourceConnector.rackExposedPortKey || "";
            connector.rackExposedOnCanvas = sourceConnector.rackExposedOnCanvas === true;
            connector.rackSelectableOnCanvas = sourceConnector.rackSelectableOnCanvas === true;
            connector.referenceOnlyOnCanvas = sourceConnector.referenceOnlyOnCanvas === true;
            connector.hiddenOnCanvas = sourceConnector.hiddenOnCanvas === true;
          } else {
            applyConnectorVisibility(connector);
          }
        });
      });
    });
    this.connectorDisplayLayoutByDeviceId.clear();
  }

  isRackSelected(rackId) {
    return this.selectedRackIds.has(String(rackId || ""));
  }

  rackSelectionComplete(rackId) {
    const childIds = this.rackChildIds(rackId);
    return Boolean(childIds.length) && childIds.every(id => this.selectedIds.has(id));
  }

  expandRackSelectionIds(ids = []) {
    const expanded = new Set();
    (ids || []).forEach(rawId => {
      const id = String(rawId || "");
      const rackId = this.deviceRackId(id);
      if (rackId) this.rackChildIds(rackId).forEach(childId => expanded.add(childId));
      else if (this.devicesById.has(id)) expanded.add(id);
    });
    return [...expanded];
  }

  selectRackOnly(rackId) {
    this.selectedLoomId = "";
    const id = String(rackId || "");
    const childIds = this.rackChildIds(id);
    this.selectedIds = new Set(childIds.filter(childId => this.devicesById.has(childId)));
    this.selectedRackIds.clear();
    if (this.racksById.has(id)) this.selectedRackIds.add(id);
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
  }

  toggleRackSelection(rackId) {
    this.selectedLoomId = "";
    const id = String(rackId || "");
    const childIds = this.rackChildIds(rackId);
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    if (!childIds.length) return;
    const selected = this.selectedRackIds.has(id);
    childIds.forEach(childId => {
      if (selected) this.selectedIds.delete(childId);
      else this.selectedIds.add(childId);
    });
    if (selected) this.selectedRackIds.delete(id);
    else if (this.racksById.has(id)) this.selectedRackIds.add(id);
  }

  rebuildWireIndex() {
    this.ledSurfaceWireLayouts.clear();
    this.rebuildConnectorOwnershipIndex();
    this.wireIdsByDeviceId.clear();
    this.wireIdsByConnectorKey.clear();
    this.wires.forEach(wire => {
      this.addWireEndpointIndexes(wire);
    });
  }

  addWireDeviceIndex(deviceId, wireId) {
    if (!deviceId) return;
    if (!this.wireIdsByDeviceId.has(deviceId)) this.wireIdsByDeviceId.set(deviceId, new Set());
    this.wireIdsByDeviceId.get(deviceId).add(wireId);
  }

  rebuildConnectorOwnershipIndex() {
    this.connectorOwnerByKey.clear();
    this.connectorKeysByOwnerId.clear();
    this.devices.forEach(device => {
      (device.connectors || []).forEach(connector => {
        this.addConnectorOwner(device.id, connector.id);
      });
    });
  }

  addConnectorOwner(ownerId, connectorId) {
    if (!ownerId || !connectorId) return;
    const key = connectorKey(ownerId, connectorId);
    this.connectorOwnerByKey.set(key, ownerId);
    if (!this.connectorKeysByOwnerId.has(ownerId)) this.connectorKeysByOwnerId.set(ownerId, new Set());
    this.connectorKeysByOwnerId.get(ownerId).add(key);
  }

  addWireEndpointIndexes(wire) {
    if (!wire?.id) return;
    this.ledSurfaceIdsForWire(wire).forEach(id => this.ledSurfaceWireLayouts.delete(id));
    ["from", "to"].forEach(end => {
      const key = this.wireEndpointConnectorKey(wire, end);
      if (key) {
        if (!this.wireIdsByConnectorKey.has(key)) this.wireIdsByConnectorKey.set(key, new Set());
        this.wireIdsByConnectorKey.get(key).add(wire.id);
      }
      const ownerId = this.wireEndpointOwnerId(wire, end);
      if (ownerId) this.addWireDeviceIndex(ownerId, wire.id);
    });
  }

  removeWireEndpointIndexes(wire) {
    if (!wire?.id) return;
    this.ledSurfaceIdsForWire(wire).forEach(id => this.ledSurfaceWireLayouts.delete(id));
    ["from", "to"].forEach(end => {
      const key = this.wireEndpointConnectorKey(wire, end);
      const connectorWires = key ? this.wireIdsByConnectorKey.get(key) : null;
      connectorWires?.delete(wire.id);
      if (connectorWires && connectorWires.size === 0) this.wireIdsByConnectorKey.delete(key);

      const ownerId = this.wireEndpointOwnerId(wire, end);
      const ownerWires = ownerId ? this.wireIdsByDeviceId.get(ownerId) : null;
      ownerWires?.delete(wire.id);
      if (ownerWires && ownerWires.size === 0) this.wireIdsByDeviceId.delete(ownerId);
    });
  }

  wireEndpointAtConnector(deviceId, connectorId) {
    const key = connectorKey(deviceId, connectorId);
    const wireIds = [...(this.wireIdsByConnectorKey.get(key) || [])];
    const device = this.getDevice(deviceId);
    const connector = this.getConnector(deviceId, connectorId);
    const isRackCanvasPort = Boolean(
      device?.rackId
      && connector
      && this.isConnectorSelectableOnCanvas(device, connector)
    );
    // Exposed rack ports are the rack's outside-facing sockets. They can share
    // the same child connector as an internal rack wire, but canvas interaction
    // must only grab the external wire so internal wiring stays protected.
    const wireId = isRackCanvasPort
      ? wireIds.find(id => !this.getWire(id)?.internalRackWire)
      : wireIds[0];
    const wire = wireId ? this.getWire(wireId) : null;
    if (!wire) return null;
    const end = this.wireEndpointConnectorKey(wire, "from") === key ? "from" : "to";
    const otherEnd = end === "from" ? "to" : "from";
    return { wire, wireId: wire.id, end, otherEnd, key };
  }

  connectorWireIds(deviceId, connectorId) {
    return new Set(this.wireIdsByConnectorKey.get(connectorKey(deviceId, connectorId)) || []);
  }

  connectorExternalWireIds(deviceId, connectorId) {
    return new Set(
      [...this.connectorWireIds(deviceId, connectorId)]
        .filter(wireId => !this.getWire(wireId)?.internalRackWire)
    );
  }

  applyWireState(wireId, state = {}) {
    const wire = this.getWire(wireId);
    if (!wire) return null;
    const affectedJumpIds = this.jumpIdsForWire(wire);
    this.removeWireEndpointIndexes(wire);
    const normalized = normalizeWire({ ...wire, ...state, id: wire.id });
    Object.keys(wire).forEach(key => delete wire[key]);
    Object.assign(wire, normalized);
    this.addWireEndpointIndexes(wire);
    this.refreshJumpNodeRoles([...new Set([...affectedJumpIds, ...this.jumpIdsForWire(wire)])]);
    this.dirtyWires.add(wire.id);
    this.refreshWireIndexes([wire.id]);
    return wire;
  }

  wireEndpointRewireState(wire, end, targetDeviceId, targetConnectorId, targetAnchorId, presentation, repairRoute) {
    const targetDevice = this.getDevice(targetDeviceId);
    const targetConnector = this.getConnector(targetDeviceId, targetConnectorId);
    if (!wire || !targetDevice || !["from", "to"].includes(end)) return null;
    const endpointPrefix = end === "from" ? "from" : "to";
    const targetLayout = targetDevice ? this.connectorDisplayLayoutForDevice(targetDevice) : null;
    const targetAnchor = targetConnector
      ? connectorDisplayAnchorById(targetDevice, targetConnector, targetAnchorId || targetConnector.primaryAnchorId || "", targetLayout)
      : null;
    const targetPresentation = targetConnector
      ? presentation?.patchPortId
        ? this.rackPatchPresentationForConnector(targetDevice, targetConnector, presentation)
        : this.compactRackPortForConnector(targetDevice, targetConnector)?.presentation || null
      : null;
    const next = isLedSurfaceKind(targetDevice)
      ? {
        [`${endpointPrefix}DeviceId`]: "",
        [`${endpointPrefix}SurfaceId`]: targetDevice.id,
        [`${endpointPrefix}ConnectorId`]: "",
        [`${endpointPrefix}AnchorId`]: "",
        [`${endpointPrefix}Side`]: "left",
        [`${endpointPrefix}PortIndex`]: this.nextLedSurfacePortIndex(targetDevice.id),
        [`${endpointPrefix}UsesRealConnector`]: false,
        [`${endpointPrefix}RackId`]: "",
        [`${endpointPrefix}PatchPanelId`]: "",
        [`${endpointPrefix}PatchPortId`]: "",
      }
      : targetConnector
        ? {
          [`${endpointPrefix}DeviceId`]: targetDevice.id,
          [`${endpointPrefix}SurfaceId`]: "",
          [`${endpointPrefix}ConnectorId`]: targetConnector.id,
          [`${endpointPrefix}AnchorId`]: targetAnchor?.id || "",
          [`${endpointPrefix}Side`]: targetAnchor?.side || targetConnector.side || (end === "from" ? "right" : "left"),
          [`${endpointPrefix}PortIndex`]: Math.max(0, targetDevice.connectors.indexOf(targetConnector)),
          [`${endpointPrefix}UsesRealConnector`]: true,
          [`${endpointPrefix}RackId`]: targetPresentation?.rackId || "",
          [`${endpointPrefix}PatchPanelId`]: targetPresentation?.patchPanelId || "",
          [`${endpointPrefix}PatchPortId`]: targetPresentation?.patchPortId || "",
        }
        : null;
    if (!next) return null;
    if (repairRoute && this.isOrdinaryOrthogonalWire(wire) && this.isOrdinaryOrthogonalWire({ ...wire, ...next })) {
      const prospective = { ...wire, ...next };
      if (wire[`${end}DeviceId`] !== prospective[`${end}DeviceId`]
          || wire[`${end}ConnectorId`] !== prospective[`${end}ConnectorId`]
          || wire[`${end}AnchorId`] !== prospective[`${end}AnchorId`]) {
        next.routePoints = this.repairOrdinaryWireEnds(prospective, end === "from", end === "to");
      }
    }
    return next;
  }

  previewOrthogonalRewire(wire, end, deviceId, connectorId, anchorId, presentation) {
    if (!this.isOrdinaryOrthogonalWire(wire)) return null;
    const next = this.wireEndpointRewireState(wire, end, deviceId, connectorId, anchorId, presentation, true);
    if (!next || !this.isOrdinaryOrthogonalWire({ ...wire, ...next })) return null;
    const points = this.wirePoints({ ...wire, ...next });
    return { from: points[0], to: points.at(-1), routeStyle: "orthogonal", routePoints: points.slice(1, -1) };
  }

  rewireWireEndpoint(wireId, end, targetDeviceId, targetConnectorId, targetAnchorId = "", presentation = null,
    { repairRoute = true } = {}) {
    const next = this.wireEndpointRewireState(this.getWire(wireId), end, targetDeviceId, targetConnectorId, targetAnchorId,
      presentation, repairRoute);
    if (!next) return null;
    const updated = this.applyWireState(wireId, next);
    if (!updated) return null;
    updated.usesRealConnectorEndpoints = Boolean(updated.fromUsesRealConnector && updated.toUsesRealConnector);
    updated.hasFallbackEndpoint = Boolean(
      (updated.fromDeviceId && !updated.fromUsesRealConnector)
      || (updated.toDeviceId && !updated.toUsesRealConnector)
    );
    return updated;
  }

  wireEndpointConnectorKey(wire, end) {
    if (this.wireEndpointSurfaceId(wire, end)) return "";
    const deviceId = end === "from" ? wire.fromDeviceId : wire.toDeviceId;
    const connectorId = end === "from" ? wire.fromConnectorId : wire.toConnectorId;
    return deviceId && connectorId ? connectorKey(deviceId, connectorId) : "";
  }

  wireEndpointOwnerId(wire, end) {
    const surfaceId = this.wireEndpointSurfaceId(wire, end);
    if (surfaceId && this.devicesById.has(surfaceId)) return surfaceId;
    const deviceId = end === "from" ? wire.fromDeviceId : wire.toDeviceId;
    if (!deviceId) return "";
    const key = this.wireEndpointConnectorKey(wire, end);
    return this.connectorOwnerByKey.get(key) || (this.devicesById.has(deviceId) ? deviceId : "");
  }

  wireEndpointSurfaceId(wire, end) {
    return wireEndpointSurfaceId(wire, end);
  }

  ledSurfaceIdsForWire(wire) {
    if (!wire) return [];
    return uniqueItems([
      this.wireEndpointSurfaceId(wire, "from"),
      this.wireEndpointSurfaceId(wire, "to")
    ].filter(Boolean));
  }

  expandLedSurfaceDependentWireIds(wireIds = [], extraSurfaceIds = []) {
    const result = new Set((wireIds || []).map(id => String(id || "")).filter(Boolean));
    const surfaceIds = new Set((extraSurfaceIds || []).map(id => String(id || "")).filter(Boolean));
    result.forEach(wireId => {
      const wire = this.getWire(wireId);
      this.ledSurfaceIdsForWire(wire).forEach(surfaceId => surfaceIds.add(surfaceId));
    });
    surfaceIds.forEach(surfaceId => {
      (this.wireIdsByDeviceId.get(surfaceId) || []).forEach(wireId => result.add(wireId));
    });
    return [...result];
  }

  wireEndpointObjectId(wire, end) {
    return this.wireEndpointSurfaceId(wire, end) || (end === "from" ? wire.fromDeviceId : wire.toDeviceId);
  }

  nextLedSurfacePortIndex(surfaceId) {
    return this.orderedLedSurfaceWires(surfaceId)
      .reduce((highest, wire) => Math.max(highest, ledSurfacePortIndex(wire, surfaceId) ?? -1), -1) + 1;
  }

  wireEndpointDebug(wire, end) {
    if (!wire) return null;
    const deviceId = end === "from" ? wire.fromDeviceId : wire.toDeviceId;
    const surfaceId = this.wireEndpointSurfaceId(wire, end);
    const connectorId = end === "from" ? wire.fromConnectorId : wire.toConnectorId;
    const key = this.wireEndpointConnectorKey(wire, end);
    const ownerId = this.wireEndpointOwnerId(wire, end);
    const owner = ownerId ? this.getDevice(ownerId) : null;
    return {
      deviceId,
      surfaceId,
      connectorId,
      connectorKey: key,
      ownerId,
      ownerKind: owner?.kind || "",
      ownerLabel: owner?.label || ""
    };
  }

  rebuildSpatialIndex() {
    const items = this.devices.map(device => ({
      id: device.id,
      bounds: this.canvasBoundsForDevice(device) || deviceBounds(device),
      device
    }));
    this.spatialIndex.rebuild(items);
  }

  rebuildSpatialIndexes() {
    this.rebuildSpatialIndex();
    this.rebuildRackSpatialIndex();
    this.rebuildConnectorIndex();
    this.rebuildWireSpatialIndex();
    this.rebuildRoutePointIndex();
  }

  rebuildRackSpatialIndex() {
    const items = this.racks
      .filter(rack => rack.boundsFinite !== false && rack.bounds)
      .map(rack => ({
        id: rack.id,
        bounds: rack.bounds,
        rack
      }));
    this.rackIndex.rebuild(items);
  }

  rebuildConnectorIndex() {
    const items = [];
    this.devices.forEach(device => {
      const displayLayout = this.connectorDisplayLayoutForDevice(device);
      device.connectors.forEach(connector => {
        if (!this.isConnectorSelectableOnCanvas(device, connector)) return;
        items.push(...this.connectorIndexEntries(device, connector, displayLayout));
      });
    });
    this.connectorIndex.rebuild(items);
  }

  connectorIndexEntries(device, connector, displayLayout = null) {
    const layout = displayLayout || this.connectorDisplayLayoutForDevice(device);
    const anchors = connectorDisplayAnchors(device, connector, layout);
    const logicalKey = connectorKey(device.id, connector.id);
    const hitBoundsSize = connectorHitBoundsSize(device, connector);
    return anchors.map(anchor => {
      const compactPort = this.compactRackPortForConnector(device, connector);
      const point = compactPort?.point || this.connectorAnchorWorldPoint(device, connector, anchor.id, layout);
      const id = connectorAnchorIndexKey(device.id, connector.id, anchor.id);
      return {
        id,
        bounds: centeredBounds(point, hitBoundsSize),
        device,
        connector,
        anchor,
        anchorId: anchor.id,
        anchorKey: id,
        logicalKey,
        rackPresentation: compactPort?.presentation || null,
        point
      };
    });
  }

  removeConnectorIndexEntries(deviceId, connectorId = "") {
    const logicalKey = connectorKey(deviceId, connectorId);
    this.connectorIndex.delete(logicalKey);
    const prefix = `${logicalKey}:`;
    const keys = Array.from(this.connectorIndex.items?.keys?.() || []);
    keys.forEach(key => {
      if (String(key).startsWith(prefix)) this.connectorIndex.delete(key);
    });
    this.selectedConnectorKeys.delete(logicalKey);
  }

  upsertConnectorIndexEntries(device, connector) {
    this.removeConnectorIndexEntries(device.id, connector.id);
    if (!this.isConnectorSelectableOnCanvas(device, connector)) return;
    this.connectorIndexEntries(device, connector).forEach(entry => {
      this.connectorIndex.insert(entry.id, entry.bounds, entry);
    });
  }

  refreshDeviceConnectorIndexEntries(device) {
    if (!device) return;
    this.connectorDisplayLayoutByDeviceId.delete(device.id);
    const displayLayout = this.connectorDisplayLayoutForDevice(device);
    device.connectors.forEach(connector => {
      this.removeConnectorIndexEntries(device.id, connector.id);
      if (!this.isConnectorSelectableOnCanvas(device, connector)) return;
      this.connectorIndexEntries(device, connector, displayLayout).forEach(entry => {
        this.connectorIndex.insert(entry.id, entry.bounds, entry);
      });
    });
  }

  connectorDisplayLayoutForDevice(device) {
    if (!device?.id) return createConnectorDisplayLayout(device);
    const cached = this.connectorDisplayLayoutByDeviceId.get(device.id);
    if (cached?.device === device) return cached.layout;
    const layout = createConnectorDisplayLayout(device, device.connectors);
    this.connectorDisplayLayoutByDeviceId.set(device.id, { device, layout });
    return layout;
  }

  rebuildWireSpatialIndex() {
    const items = this.wires.filter(wire => !this.isWireHiddenByLoom(wire.id)).map(wire => ({
      id: wire.id,
      bounds: inflateBounds(pointsBounds(this.wireRenderPolyline(wire)), 28),
      wire
    }));
    for (const [wireId, breakouts] of this.loomBreakoutByWireId) for (const [index, breakout] of breakouts.entries()) {
      items.push({ id: `loom-breakout:${wireId}:${index}`,
        bounds: inflateBounds(pointsBounds(breakout.points), 28),
        wire: this.getWire(wireId), breakout });
    }
    this.wireIndex.rebuild(items);
  }

  rebuildLoomGeometry() {
    const root = this.loomProject?.state || this.loomProject?.project || this.loomProject;
    if (root?.connections) {
      reconcileLoomJumpAssociations(root);
      const normalized = normalizeLoomCollection(root.looms, root.loomPortalNumberCounter);
      this.looms = normalized.looms;
      root.looms = normalized.looms;
      root.loomPortalNumberCounter = normalized.loomPortalNumberCounter;
      const cableGroups = this.looms.length ? groupedCables(root) : [];
      const scheduleRows = this.looms.length
        ? buildCableSchedule(root, { assignNumbers: "readOnly" }) : [];
      this.loomPlans = this.looms.map(loom => loomGeometry(root, this, loom, cableGroups, scheduleRows));
    }
    this.loomBreakoutByWireId = new Map();
    this.hiddenLoomWireIds = new Set();
    const portalEntries = [];
    for (const plan of this.loomPlans) {
      plan.hiddenWireIds.forEach(id => this.hiddenLoomWireIds.add(id));
      if (plan.portalPair) {
        for (const [side, point] of [["a", plan.portalPair.portalA], ["b", plan.portalPair.portalB]]) {
          const key = `${plan.portalPair.id}:${side}`;
          portalEntries.push({ id: key, bounds: centeredBounds(point, 48),
            key, loomId: plan.loomId, pairId: plan.portalPair.id, side, point,
            name: plan.portalPair.name });
        }
      }
      for (const breakout of plan.breakouts) {
        const list = this.loomBreakoutByWireId.get(breakout.wireId) || [];
        list.push(breakout);
        this.loomBreakoutByWireId.set(breakout.wireId, list);
      }
    }
    this.loomPortalIndex.rebuild(portalEntries);
    this.refreshJumpNodeRoles();
  }

  isWireHiddenByLoom(wireId) {
    return this.hiddenLoomWireIds?.has(String(wireId)) || false;
  }

  rebuildRoutePointIndex() {
    const items = [];
    this.wires.forEach(wire => {
      if (wire.selectable === false || this.isWireHiddenByLoom(wire.id)) return;
      (wire.routePoints || []).forEach((point, index) => {
        items.push({
          id: routePointKey(wire.id, index),
          bounds: centeredBounds(point, 24),
          wire,
          point,
          pointIndex: index
        });
      });
    });
    this.routePointIndex.rebuild(items);
  }

  refreshWireIndexes(wireIds = []) {
    if (!wireIds.length) return;
    // Keep index refreshes scoped to changed wires. A full project rebuild here
    // makes drop/route-point/wire-create feel sticky on large real projects.
    this.refreshWireSpatialIndexes(wireIds);
    this.refreshRoutePointIndexes(wireIds);
  }

  refreshMovedDeviceIndexes(deviceIds = [], affectedWireIds = []) {
    if (!deviceIds.length) return;
    deviceIds.forEach(deviceId => {
      const device = this.getDevice(deviceId);
      if (!device) {
        this.spatialIndex.delete(deviceId);
        this.connectorDisplayLayoutByDeviceId.delete(deviceId);
        return;
      }
      this.spatialIndex.update(deviceId, deviceBounds(device), { id: device.id, bounds: deviceBounds(device), device });
      this.refreshDeviceConnectorIndexEntries(device);
    });
    if (this.looms.length) {
      this.rebuildLoomGeometry();
      this.rebuildWireSpatialIndex();
      this.rebuildRoutePointIndex();
    } else this.refreshWireIndexes(affectedWireIds);
    this.rebuildRackIndex();
  }

  refreshWireSpatialIndexes(wireIds = []) {
    if (this.looms.length) {
      this.rebuildLoomGeometry();
      this.rebuildWireSpatialIndex();
      return;
    }
    wireIds.forEach(wireId => {
      const wire = this.getWire(wireId);
      this.wireIndex.delete(wireId);
      if (!wire) return;
      const bounds = inflateBounds(pointsBounds(this.wireRenderPolyline(wire)), 28);
      this.wireIndex.insert(wire.id, bounds, {
        id: wire.id,
        bounds,
        wire
      });
    });
  }

  refreshRoutePointIndexes(wireIds = []) {
    wireIds.forEach(wireId => {
      [...this.routePointIndex.items.keys()].forEach(key => {
        if (String(key).startsWith(`${wireId}:`)) this.routePointIndex.delete(key);
      });
      const wire = this.getWire(wireId);
      if (wire?.selectable === false) return;
      (wire?.routePoints || []).forEach((point, index) => {
        this.routePointIndex.insert(routePointKey(wire.id, index), centeredBounds(point, 24), {
          id: routePointKey(wire.id, index),
          bounds: centeredBounds(point, 24),
          wire,
          point,
          pointIndex: index
        });
      });
    });
  }

  getDevice(id) {
    return this.devicesById.get(id) || null;
  }

  getWire(id) {
    return this.wiresById.get(id) || null;
  }

  jumpIdsForWire(wire) {
    if (!wire) return [];
    return ["from", "to"]
      .map(end => this.wireEndpointObjectId(wire, end))
      .filter(id => isJumpNodeDevice(this.getDevice(id)));
  }

  selectOnly(id) {
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.selectedIds.clear();
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    if (id && layerEditable(this.getDevice(id))) this.selectedIds.add(id);
  }

  selectJumpPairPrimary(jumpId) {
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    const id = String(jumpId || "");
    this.selectedIds.clear();
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    if (!id || !isJumpNodeDevice(this.getDevice(id))) return;
    this.selectedIds.add(id);
    this.primarySelectedJumpId = id;
  }

  selectJumpLinkOnly(linkId) {
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    const id = String(linkId || "");
    this.selectedIds.clear();
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = this.jumpLinkById.has(id) ? id : "";
  }

  clearSelectedJumpLink() {
    if (!this.selectedJumpLinkId) return false;
    this.selectedJumpLinkId = "";
    return true;
  }

  toggleSelection(id) {
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  toggleMany(ids) {
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    ids.filter(id => this.devicesById.has(id)).forEach(id => {
      if (this.selectedIds.has(id)) this.selectedIds.delete(id);
      else this.selectedIds.add(id);
    });
  }

  selectMany(ids) {
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.selectedIds = new Set(ids.filter(id => layerEditable(this.getDevice(id))));
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
  }

  selectWireOnly(id) {
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.selectedIds.clear();
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    if (layerEditable(this.getWire(id))) this.selectedWireIds.add(id);
  }

  toggleWireSelection(id) {
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.selectedIds.clear();
    this.selectedRackIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    if (this.selectedWireIds.has(id)) this.selectedWireIds.delete(id);
    else if (this.wiresById.has(id)) this.selectedWireIds.add(id);
  }

  selectConnectorOnly(deviceId, connectorId) {
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.selectedIds.clear();
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    const key = connectorKey(deviceId, connectorId);
    if (this.getConnector(deviceId, connectorId)) this.selectedConnectorKeys.add(key);
  }

  selectRoutePointOnly(wireId, pointIndex) {
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.selectedIds.clear();
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
    const wire = this.getWire(wireId);
    if (wire?.routePoints?.[pointIndex]) this.selectedRoutePointKeys.add(routePointKey(wireId, pointIndex));
  }

  clearSelection() {
    this.selectedBreakout = null;
    this.selectedLoomId = "";
    this.selectedLoomPortalKey = "";
    this.selectedIds.clear();
    this.selectedRackIds.clear();
    this.selectedWireIds.clear();
    this.selectedConnectorKeys.clear();
    this.selectedRoutePointKeys.clear();
    this.primarySelectedJumpId = "";
    this.selectedJumpLinkId = "";
  }

  selectLoomOnly(loomId) {
    this.clearSelection();
    if (this.looms.some(loom => loom.id === loomId)) this.selectedLoomId = loomId;
  }

  get selectedLoomId() {
    return this.selectedLoomIds?.size === 1 ? [...this.selectedLoomIds][0] : "";
  }

  set selectedLoomId(id) {
    this.selectedLoomIds = new Set(id ? [id] : []);
  }

  selectLoomPortal(key) {
    const id = String(key || "");
    if (!this.loomPortalIndex.items.has(id)) return false;
    this.clearSelection();
    this.selectedLoomPortalKey = id;
    return true;
  }

  affectedWireIdsForDevices(deviceIds) {
    return this.affectedWireIdsForObjects(deviceIds);
  }

  affectedWireIdsForObjects(objectIds) {
    const result = new Set();
    const movingIds = new Set((objectIds || []).map(id => String(id || "")).filter(Boolean));
    movingIds.forEach(objectId => {
      (this.wireIdsByDeviceId.get(objectId) || []).forEach(wireId => result.add(wireId));
      (this.connectorKeysByOwnerId.get(objectId) || []).forEach(key => {
        (this.wireIdsByConnectorKey.get(key) || []).forEach(wireId => result.add(wireId));
      });
    });
    // Safety net for endpoints whose connector is virtual or produced by a
    // legacy adapter. This runs only at drag/commit boundaries; pointermove
    // uses the cached DragSession set.
    this.wires.forEach(wire => {
      if (
        movingIds.has(this.wireEndpointOwnerId(wire, "from")) ||
        movingIds.has(this.wireEndpointOwnerId(wire, "to"))
      ) {
        result.add(wire.id);
      }
    });
    return result;
  }

  moveDevicesBy(deviceIds, dx, dy) {
    const affectedWireIds = this.affectedWireIdsForObjects(deviceIds);
    const movedDeviceIds = [];
    deviceIds.forEach(deviceId => {
      const device = this.getDevice(deviceId);
      if (!device) return;
      device.x += dx;
      device.y += dy;
      this.dirtyDevices.add(deviceId);
      movedDeviceIds.push(deviceId);
    });
    const wireIds = [...affectedWireIds];
    this.moveRoutePointsWithMovedObjects(movedDeviceIds, dx, dy, wireIds);
    if (dx || dy) this.untangleMovedAutoWires(new Set(movedDeviceIds), wireIds);
    affectedWireIds.forEach(wireId => this.dirtyWires.add(wireId));
    this.refreshMovedDeviceIndexes(movedDeviceIds, wireIds);
  }

  untangleMovedAutoWires(movedIds, wireIds) {
    const groups = new Map();
    for (const id of wireIds) {
      const wire = this.getWire(id);
      if (!wire?.routeAutomatic || wire.manualRoute || !layerEditable(wire) || !this.isOrdinaryOrthogonalWire(wire) ||
          movedIds.has(wire.fromDeviceId) === movedIds.has(wire.toDeviceId)) continue;
      const fromDirection = this.orthogonalSocketDirection(wire, "from");
      const toDirection = this.orthogonalSocketDirection(wire, "to");
      if (!fromDirection.x || fromDirection.x !== -toDirection.x) continue;
      const reversed = fromDirection.x < 0;
      const [left, right] = reversed ? ["to", "from"] : ["from", "to"];
      const leftId = wire[`${left}DeviceId`], rightId = wire[`${right}DeviceId`];
      const key = JSON.stringify([leftId, rightId]);
      const group = groups.get(key) || { leftId, rightId, members: [] };
      group.members.push({ id, wire, reversed, from: this.endpointForWire(wire, left), to: this.endpointForWire(wire, right),
        fromDirection: reversed ? toDirection : fromDirection, toDirection: reversed ? fromDirection : toDirection,
        points: this.wireRenderPolyline(wire) });
      groups.set(key, group);
    }
    for (const { leftId, rightId, members } of groups.values()) {
      if (members.length < 2 || members.some(({ from, to }) => from.x >= to.x)) continue;
      const routes = untangleAutomaticOrthogonalBundle(members, () => {
        const area = inflateBounds(pointsBounds(members.flatMap(({ points }) => points)), 1);
        const groupIds = new Set(members.map(({ id }) => id));
        // The indexes still describe pre-drop positions. Include moved objects
        // explicitly so a cable or box entering this corridor is not missed.
        const nearbyDeviceIds = new Set([leftId, rightId, ...movedIds, ...this.spatialIndex.queryRect(area).map(hit => hit.id)]);
        const bodies = [...nearbyDeviceIds].map(id => this.getDevice(id))
          .filter(device => device && layerVisible(device) && ["device", "power-distro", "adapter", "rack"].includes(device.kind))
          .map(deviceBounds);
        const nearbyWireIds = new Set([...wireIds, ...this.wireIndex.queryRect(area).map(hit => hit.payload?.wire?.id)]);
        const fixedPaths = [...nearbyWireIds].filter(id => id && !groupIds.has(id)).map(id => this.getWire(id))
          .filter(wire => wire?.routeStyle === "orthogonal" && layerVisible(wire) && !this.isWireHiddenByLoom(wire.id))
          .map(wire => this.wireRenderPolyline(wire));
        return { bodies, fixedPaths };
      });
      routes?.forEach((points, i) => {
        const { wire, reversed } = members[i];
        wire.routePoints = reversed ? points.reverse() : points;
      });
    }
  }

  rotateAdapter(deviceId, rotation, affectedIds = null) {
    const device = this.getDevice(deviceId);
    if (!device || device.kind !== "adapter") return [];
    const next = normalizeAdapterRotation(rotation);
    if (Math.abs(device.rotation - next) < 0.0001) return [];
    const affectedWireIds = affectedIds || [...this.affectedWireIdsForDevices([deviceId])];
    device.rotation = next;
    this.dirtyDevices.add(deviceId);
    affectedWireIds.forEach(id => this.dirtyWires.add(id));
    this.refreshMovedDeviceIndexes([deviceId], affectedWireIds);
    return affectedWireIds;
  }

  resizeCanvasObject(deviceId, rect = {}, { refreshIndexes = true } = {}) {
    const device = this.getDevice(deviceId);
    if (!device || !isCanvasObjectKind(device)) return { moved: false, affectedWireIds: [] };
    const next = normalizeCanvasObjectRect(rect, device);
    const changed = Math.abs(device.x - next.x) > 0.001
      || Math.abs(device.y - next.y) > 0.001
      || Math.abs(device.width - next.width) > 0.001
      || Math.abs(device.height - next.height) > 0.001;
    if (!changed) return { moved: false, affectedWireIds: [] };
    const oldRect = { x: device.x, y: device.y, width: device.width, height: device.height };
    const affectedWireIds = this.affectedWireIdsForObjects([device.id]);
    device.x = next.x;
    device.y = next.y;
    device.width = next.width;
    device.height = next.height;
    device.visual = {
      ...(device.visual || {}),
      width: next.width,
      height: next.height
    };
    if (device.kind === "comment") {
      scaleCommentVisualGeometry(device, oldRect, next);
    }
    this.dirtyDevices.add(device.id);
    this.dirtyTextures.add(device.id);
    affectedWireIds.forEach(wireId => this.dirtyWires.add(wireId));
    if (refreshIndexes) this.refreshMovedDeviceIndexes([device.id], [...affectedWireIds]);
    return { moved: true, affectedWireIds: [...affectedWireIds] };
  }

  moveRoutePointsWithMovedObjects(movedObjectIds, dx, dy, wireIds = []) {
    if (!movedObjectIds?.length || !wireIds?.length) return;
    const movedIds = new Set(movedObjectIds.map(id => String(id || "")));
    wireIds.forEach(wireId => {
      const wire = this.getWire(wireId);
      if (!wire || !wire.routePoints.length && !this.isOrdinaryOrthogonalWire(wire)) return;
      const fromMoved = movedIds.has(this.wireEndpointOwnerId(wire, "from"));
      const toMoved = movedIds.has(this.wireEndpointOwnerId(wire, "to"));
      if (!fromMoved && !toMoved) return;
      if (wire.multiCoreIdentity) {
        if (fromMoved && toMoved) wire.routePoints = wire.routePoints.map(point => ({ ...point, x: point.x + dx, y: point.y + dy }));
        this.dirtyWires.add(wire.id);
        return;
      }
      if (this.isOrdinaryOrthogonalWire(wire)) {
        wire.routePoints = fromMoved && toMoved
          ? wire.routePoints.map(point => ({ ...point, x: point.x + dx, y: point.y + dy }))
          : this.repairOrdinaryWireEnds(wire, fromMoved, toMoved);
      } else if (fromMoved && toMoved) {
        wire.routePoints = shiftRoutePoints(wire.routePoints, dx, dy);
      } else if (wire.routeStyle === "orthogonal") {
        wire.routePoints = routePointsForMovedEndpoints({
          routePoints: wire.routePoints,
          from: this.endpointForWire(wire, "from"),
          to: this.endpointForWire(wire, "to"),
          fromMoved,
          toMoved,
          dx,
          dy
        });
      }
      this.dirtyWires.add(wire.id);
    });
  }

  insertDevice(deviceData) {
    const device = normalizeDevice(deviceData);
    if (!device.id || this.devicesById.has(device.id)) return null;
    this.devices.push(device);
    this.devicesById.set(device.id, device);
    (device.connectors || []).forEach(connector => this.addConnectorOwner(device.id, connector.id));
    this.spatialIndex.insert(device.id, deviceBounds(device), { id: device.id, bounds: deviceBounds(device), device });
    this.rebuildRackIndex();
    this.refreshDeviceConnectorIndexEntries(device);
    this.dirtyDevices.add(device.id);
    return device;
  }

  replaceDevice(deviceData) {
    const device = normalizeDevice(deviceData);
    if (!device.id) return null;
    if (!this.devicesById.has(device.id)) return this.insertDevice(device);
    const index = this.devices.findIndex(item => item.id === device.id);
    if (index < 0) return null;

    // Card/module edits can change the connector set without moving the device.
    // Keep this scoped to the edited object so the Engine does not rebuild the
    // whole scene just because generated card connectors changed.
    (this.connectorKeysByOwnerId.get(device.id) || new Set()).forEach(key => {
      this.connectorOwnerByKey.delete(key);
      this.removeConnectorIndexEntries(device.id, key.split(":")[1] || "");
    });
    this.connectorKeysByOwnerId.delete(device.id);
    this.devices[index] = device;
    this.devicesById.set(device.id, device);
    this.connectorDisplayLayoutByDeviceId.delete(device.id);
    (device.connectors || []).forEach(connector => this.addConnectorOwner(device.id, connector.id));
    this.spatialIndex.update(device.id, deviceBounds(device), { id: device.id, bounds: deviceBounds(device), device });
    this.rebuildRackIndex();
    this.refreshDeviceConnectorIndexEntries(device);
    this.rebuildWireIndex();
    this.dirtyDevices.add(device.id);
    this.dirtyTextures.add(device.id);
    return device;
  }

  deleteDevice(deviceId) {
    const id = String(deviceId || "");
    const device = this.devicesById.get(id);
    if (!device) return null;
    if (isJumpNodeDevice(device)) {
      const link = this.jumpLinkForNode(id);
      if (link) this.deleteJumpLink(link.id);
    }
    this.devices = this.devices.filter(item => item.id !== id);
    this.devicesById.delete(id);
    this.connectorDisplayLayoutByDeviceId.delete(id);
    this.selectedIds.delete(id);
    this.spatialIndex.delete(id);
    (this.connectorKeysByOwnerId.get(id) || new Set()).forEach(key => {
      this.connectorOwnerByKey.delete(key);
      this.removeConnectorIndexEntries(id, key.split(":")[1] || "");
      this.wireIdsByConnectorKey.delete(key);
      this.selectedConnectorKeys.delete(key);
    });
    this.connectorKeysByOwnerId.delete(id);
    this.wireIdsByDeviceId.delete(id);
    this.dirtyDevices.add(id);
    this.rebuildRackIndex();
    return device;
  }

  moveRoutePoint(wireId, pointIndex, x, y, {
    refreshIndexes = true,
    sourceRoutePoints = null,
    sourcePointIndex = null,
    snapZoom = null,
  } = {}) {
    const wire = this.getWire(wireId);
    const routePoints = Array.isArray(sourceRoutePoints) ? sourceRoutePoints : wire?.routePoints;
    const editPointIndex = Number.isFinite(Number(sourcePointIndex))
      ? Number(sourcePointIndex)
      : pointIndex;
    const point = routePoints?.[editPointIndex];
    if (!point) return { moved: false, pointIndex };
    if (wire.routeStyle === "orthogonal" && !wire.multiCoreIdentity) {
      const ordinary = this.isOrdinaryOrthogonalWire(wire);
      const moved = moveOrthogonalRoutePoint({
        // Corner movement is calculated from the immutable drag-start route.
        // Re-feeding the already-mutated live route changes point identity and
        // eventually produces the diagonal/ghost behavior seen in Iteration 37.
        routePoints,
        preserveRoutePoints: ordinary,
        fromDirection: ordinary ? this.orthogonalSocketDirection(wire, "from") : null,
        toDirection: ordinary ? this.orthogonalSocketDirection(wire, "to") : null,
        snapZoom: ordinary ? snapZoom : null,
        pointIndex: editPointIndex,
        nextPoint: { x, y },
        from: this.endpointForWire(wire, "from"),
        to: this.endpointForWire(wire, "to")
      });
      wire.routePoints = moved.routePoints;
      this.dirtyWires.add(wireId);
      if (refreshIndexes) this.refreshWireIndexes([wireId]);
      if (moved.pointIndex !== pointIndex) {
        this.selectedRoutePointKeys.delete(routePointKey(wireId, pointIndex));
        this.selectedRoutePointKeys.add(routePointKey(wireId, moved.pointIndex));
      }
      return { moved: true, pointIndex: moved.pointIndex, ...(moved.cornerSnap ? { cornerSnap: moved.cornerSnap } : {}) };
    }
    // Bezier/custom drags use the immutable drag-start points as their source.
    // Never mutate that snapshot: it is also the undo "before" state. Replace
    // the live route with a moved clone, matching the orthogonal branch above.
    const nextRoutePoints = routePoints.map(routePoint => ({ ...routePoint }));
    nextRoutePoints[editPointIndex] = {
      ...nextRoutePoints[editPointIndex],
      x,
      y,
    };
    wire.routePoints = nextRoutePoints;
    this.dirtyWires.add(wireId);
    if (refreshIndexes) this.refreshWireIndexes([wireId]);
    return { moved: true, pointIndex };
  }

  orthogonalSegmentInfo(wireId, segmentIndex) {
    const wire = this.getWire(wireId);
    if (!wire || wire.routeStyle !== "orthogonal") {
      return { draggable: false, reason: "not-orthogonal", segmentIndex };
    }
    return orthogonalRouteSegmentInfo({
      routePoints: wire.routePoints,
      preserveRoutePoints: this.isOrdinaryOrthogonalWire(wire),
      segmentIndex,
      from: this.endpointForWire(wire, "from"),
      to: this.endpointForWire(wire, "to")
    });
  }

  orthogonalSegmentSnapTargetsForDrag(wireId) {
    const targets = [];
    this.wires.forEach((wire) => {
      if (!wire || wire.routeStyle !== "orthogonal") return;
      targets.push(...orthogonalRouteSegmentsForWire({
        wireId: wire.id,
        routePoints: wire.routePoints,
        preserveRoutePoints: this.isOrdinaryOrthogonalWire(wire),
        from: this.endpointForWire(wire, "from"),
        to: this.endpointForWire(wire, "to"),
      }));
    });
    return targets;
  }

  snapOrthogonalSegment(wireId, segmentIndex, fixed, {
    snapTargets = null,
    zoom = 1,
    enabled = true,
    segmentInfo = null,
    endpointTargets = null,
  } = {}) {
    const wire = this.getWire(wireId);
    const info = segmentInfo || this.orthogonalSegmentInfo(wireId, segmentIndex);
    if (!wire || !info?.draggable) {
      return {
        value: fixed,
        snapped: false,
        source: info?.reason || "not-draggable",
        before: fixed,
        after: fixed,
      };
    }
    const from = this.endpointForWire(wire, "from");
    const to = this.endpointForWire(wire, "to");
    return snapOrthogonalSegmentFixed({
      segment: { ...info, fixed },
      fixedValue: fixed,
      segmentIndex: info.segmentIndex,
      wireId,
      targets: Array.isArray(snapTargets) ? snapTargets : this.orthogonalSegmentSnapTargetsForDrag(wireId),
      endpointTargets: Array.isArray(endpointTargets)
        ? endpointTargets
        : [from, to].map((endpoint) => info.orientation === "h" ? endpoint.y : endpoint.x),
      zoom,
      enabled,
    });
  }

  moveOrthogonalSegment(wireId, segmentIndex, fixed, { refreshIndexes = true, sourceRoutePoints = null } = {}) {
    const wire = this.getWire(wireId);
    if (!wire || wire.routeStyle !== "orthogonal") {
      return { moved: false, reason: "not-orthogonal", segmentIndex };
    }
    const moved = moveOrthogonalRouteSegment({
      // Segment dragging must be calculated from the route captured at drag-start.
      // If we use the already-mutated live route, collinear cleanup can collapse a
      // dogleg onto an endpoint and make the next pointer frame think the segment
      // is now an endpoint stub. Legacy always drags from stable start geometry.
      routePoints: Array.isArray(sourceRoutePoints) ? sourceRoutePoints : wire.routePoints,
      preserveRoutePoints: this.isOrdinaryOrthogonalWire(wire),
      fromDirection: this.isOrdinaryOrthogonalWire(wire) ? this.orthogonalSocketDirection(wire, "from") : null,
      toDirection: this.isOrdinaryOrthogonalWire(wire) ? this.orthogonalSocketDirection(wire, "to") : null,
      segmentIndex,
      fixed,
      from: this.endpointForWire(wire, "from"),
      to: this.endpointForWire(wire, "to")
    });
    if (!moved?.moved) return moved;
    wire.routePoints = moved.routePoints;
    this.dirtyWires.add(wireId);
    if (refreshIndexes) this.refreshWireIndexes([wireId]);
    return moved;
  }

  finalizeSnappedOrthogonalSegment(wireId, { refreshIndexes = true, segmentIndex = -1 } = {}) {
    const wire = this.getWire(wireId);
    if (!wire || wire.routeStyle !== "orthogonal") {
      return { changed: false, removed: 0, reason: "not-orthogonal" };
    }
    const from = this.endpointForWire(wire, "from");
    const to = this.endpointForWire(wire, "to");
    const beforeCount = wire.routePoints.length;
    const routePoints = this.isOrdinaryOrthogonalWire(wire)
      ? cleanEditedOrthogonalSegment(wire.routePoints, from, to, segmentIndex)
      : cleanOrthogonalRoutePoints([from, ...wire.routePoints, to]).slice(1, -1);
    const removed = Math.max(0, beforeCount - routePoints.length);
    if (!removed) return { changed: false, removed: 0, routePoints: wire.routePoints };

    // Live segment dragging keeps redundant points so its segment indices stay
    // stable. Once a snap has completed, collinear points no longer describe a
    // corner and can be removed safely, matching the Legacy release behavior.
    wire.routePoints = routePoints;
    this.dirtyWires.add(wireId);
    if (refreshIndexes) this.refreshWireIndexes([wireId]);
    return { changed: true, removed, routePoints };
  }

  addWire({
    fromDeviceId,
    fromConnectorId,
    fromAnchorId = "",
    fromRackId = "",
    fromPatchPanelId = "",
    fromPatchPortId = "",
    fromSurfaceId,
    toDeviceId,
    toConnectorId,
    toAnchorId = "",
    toRackId = "",
    toPatchPanelId = "",
    toPatchPortId = "",
    toSurfaceId,
    color = "#32b6ff",
    colorSegments = null,
    cableType = "Test Cable",
    cableAssembly,
    fiberMode = "",
    routeStyle = "bezier",
    routePoints = [],
    manualRoute = false,
    loomId = "",
    loomEntrySide = "",
    loomEntryRoutePoints = [],
    loomExitRoutePoints = [],
    signalIndex = 0,
    customColor = "",
    colorSource = "",
    jumpWireMetadataSource = "",
    metadataRepaired = false,
    savedCableType = ""
  }) {
    const fromEndpoint = this.resolveAddWireEndpoint("from", { deviceId: fromDeviceId, connectorId: fromConnectorId, anchorId: fromAnchorId, surfaceId: fromSurfaceId,
      presentation: { rackId: fromRackId, patchPanelId: fromPatchPanelId, patchPortId: fromPatchPortId } });
    const toEndpoint = this.resolveAddWireEndpoint("to", { deviceId: toDeviceId, connectorId: toConnectorId, anchorId: toAnchorId, surfaceId: toSurfaceId,
      presentation: { rackId: toRackId, patchPanelId: toPatchPanelId, patchPortId: toPatchPortId } });
    if (!fromEndpoint || !toEndpoint) return null;
    const wire = normalizeWire({
      id: this.nextWireId(),
      fromDeviceId: fromEndpoint.deviceId,
      toDeviceId: toEndpoint.deviceId,
      fromSurfaceId: fromEndpoint.surfaceId,
      toSurfaceId: toEndpoint.surfaceId,
      fromConnectorId: fromEndpoint.connectorId,
      toConnectorId: toEndpoint.connectorId,
      fromAnchorId: fromEndpoint.anchorId,
      toAnchorId: toEndpoint.anchorId,
      fromRackId: fromEndpoint.rackPresentation?.rackId || "",
      fromPatchPanelId: fromEndpoint.rackPresentation?.patchPanelId || "",
      fromPatchPortId: fromEndpoint.rackPresentation?.patchPortId || "",
      toRackId: toEndpoint.rackPresentation?.rackId || "",
      toPatchPanelId: toEndpoint.rackPresentation?.patchPanelId || "",
      toPatchPortId: toEndpoint.rackPresentation?.patchPortId || "",
      fromSide: fromEndpoint.side,
      toSide: toEndpoint.side,
      fromPortIndex: fromEndpoint.portIndex,
      toPortIndex: toEndpoint.portIndex,
      fromUsesRealConnector: fromEndpoint.usesRealConnector,
      toUsesRealConnector: toEndpoint.usesRealConnector,
      usesRealConnectorEndpoints: Boolean(fromEndpoint.usesRealConnector && toEndpoint.usesRealConnector),
      hasFallbackEndpoint: false,
      color,
      colorSegments,
      cableType,
      cableAssembly,
      fiberMode,
      signalIndex,
      customColor,
      colorSource,
      jumpWireMetadataSource,
      metadataRepaired,
      savedCableType,
      routeStyle,
      routePoints,
      manualRoute,
      loomId,
      loomEntrySide,
      loomEntryRoutePoints,
      loomExitRoutePoints,
      label: `${fromEndpoint.label || "Connector"} to ${toEndpoint.label || "LED Screen"}`
    });
    this.wires.push(wire);
    this.wiresById.set(wire.id, wire);
    this.addWireEndpointIndexes(wire);
    this.refreshJumpNodeRoles(this.jumpIdsForWire(wire));
    this.dirtyWires.add(wire.id);
    this.refreshWireIndexes([wire.id]);
    return wire;
  }

  resolveAddWireEndpoint(end, endpoint = {}) {
    const surfaceId = endpoint.surfaceId ? String(endpoint.surfaceId) : "";
    if (surfaceId) {
      const surface = this.getDevice(surfaceId);
      if (!surface || !isLedSurfaceKind(surface)) return null;
      return {
        deviceId: "",
        surfaceId,
        connectorId: "",
        anchorId: "",
        side: "left",
        portIndex: this.nextLedSurfacePortIndex(surfaceId),
        usesRealConnector: false,
        label: surface.label || "LED Screen"
      };
    }
    const deviceId = endpoint.deviceId ? String(endpoint.deviceId) : "";
    const connectorId = endpoint.connectorId ? String(endpoint.connectorId) : "";
    const device = this.getDevice(deviceId);
    const connector = this.getConnector(deviceId, connectorId);
    if (!device || !connector) return null;
    const layout = this.connectorDisplayLayoutForDevice(device);
    const anchor = connectorDisplayAnchorById(device, connector, endpoint.anchorId || connector.primaryAnchorId || "", layout);
    return {
      deviceId,
      surfaceId: "",
      connectorId,
      anchorId: anchor?.id || "",
      side: anchor?.side || connector.side || (end === "from" ? "right" : "left"),
      portIndex: Math.max(0, device.connectors.indexOf(connector)),
      usesRealConnector: true,
      rackPresentation: endpoint.presentation?.patchPortId
        ? this.rackPatchPresentationForConnector(device, connector, endpoint.presentation)
        : this.compactRackPortForConnector(device, connector)?.presentation || null,
      label: connector.label || connector.type || "Connector"
    };
  }

  rackPatchPresentationForConnector(device, connector, presentation = {}) {
    const port = this.rackPatchPortByPresentation(presentation.rackId, presentation.patchPanelId, presentation.patchPortId);
    const rack = this.getRack(presentation.rackId);
    const definitionId = rackDefinitionDeviceIdForChild(device, rack);
    if (!port || port.sourceRackDeviceId !== definitionId || port.sourceConnectorId !== connector.id) return null;
    return { rackId: String(presentation.rackId), patchPanelId: String(presentation.patchPanelId), patchPortId: String(presentation.patchPortId) };
  }

  insertWire(wireData) {
    const wire = normalizeWire(wireData);
    if (
      !this.wireEndpointObjectId(wire, "from")
      || !this.wireEndpointObjectId(wire, "to")
      || !this.devicesById.has(this.wireEndpointObjectId(wire, "from"))
      || !this.devicesById.has(this.wireEndpointObjectId(wire, "to"))
      || this.wiresById.has(wire.id)
    ) return null;
    this.wires.push(wire);
    this.wiresById.set(wire.id, wire);
    this.addWireEndpointIndexes(wire);
    this.refreshJumpNodeRoles(this.jumpIdsForWire(wire));
    this.dirtyWires.add(wire.id);
    this.refreshWireIndexes([wire.id]);
    return wire;
  }

  deleteWire(wireId) {
    const id = String(wireId || "");
    const wire = this.wiresById.get(id);
    if (!wire) return null;
    const affectedJumpIds = this.jumpIdsForWire(wire);
    this.wires = this.wires.filter(item => item.id !== id);
    this.wiresById.delete(id);
    this.selectedWireIds.delete(id);
    [...this.selectedRoutePointKeys].forEach(key => {
      if (String(key).startsWith(`${id}:`)) this.selectedRoutePointKeys.delete(key);
    });
    this.rebuildWireIndex();
    this.refreshWireIndexes([id]);
    this.refreshJumpNodeRoles(affectedJumpIds);
    return wire;
  }

  nextWireId() {
    let index = this.wires.length + 1;
    let id = `engine-wire-${index}`;
    while (this.wiresById.has(id)) {
      index += 1;
      id = `engine-wire-${index}`;
    }
    return id;
  }

  getConnector(deviceId, connectorId) {
    const device = this.getDevice(deviceId);
    return connectorId ? device?.connectorsById.get(connectorId) || null : null;
  }

  updateConnector(deviceId, connectorId, patch = {}) {
    const device = this.getDevice(deviceId);
    const connector = connectorId ? device?.connectorsById.get(connectorId) : null;
    if (!device || !connector) return null;
    // Keep connector metadata updates in-place. Hit-test payloads and selected
    // connector records hold references to this object, so replacing it would
    // leave stale SFP/module state in the interaction path.
    const typeChanged = Object.hasOwn(patch, "type") && patch.type !== connector.type;
    const cageChanged = typeChanged && (isTransceiverCage(connector) || isTransceiverCage({ type: patch.type }));
    const fiberChanged = patch.fiberMode !== undefined && (patch.fiberMode !== connector.fiberMode || patch.installedModuleType !== undefined);
    const merged = normalizeConnector({ ...connector, ...(typeChanged ? { compatibilityType: "" } : {}),
      ...(cageChanged ? { physicalType: patch.type, connectorType: patch.type } : {}),
      ...(fiberChanged && connector.fiberModeInferred ? { fiberModeInferred: false } : {}),
      ...patch, id: connector.id }, 0, device.width, {
      forceV2: deviceDefinitionVersion(device) >= DEVICE_DEFINITION_SCHEMA_VERSION
    });
    Object.assign(connector, merged);
    (device.visual?.visualCards || []).forEach(card => (card.connectors || []).forEach(visualConnector => {
      if (visualConnector.id === connector.id) Object.assign(visualConnector, cloneConnectorModuleMetadata(connector));
    }));
    const compactConnector = this.compactCanvasDeviceById.get(device.id)?.connectorsById.get(connector.id);
    if (compactConnector) Object.assign(compactConnector, cloneConnectorModuleMetadata(connector));
    device.connectorsById.set(connector.id, connector);
    const jumpIds = [...this.connectorWireIds(device.id, connector.id)].flatMap(id => this.jumpIdsForWire(this.getWire(id)));
    this.refreshJumpNodeRoles(jumpIds);
    this.applyRackConnectorVisibility();
    this.refreshDeviceConnectorIndexEntries(device);
    this.dirtyDevices.add(device.id);
    return connector;
  }

  connectorWorldPoint(device, connector) {
    return this.connectorAnchorWorldPoint(device, connector, connector?.primaryAnchorId || "");
  }

  connectorAnchorWorldPoint(device, connector, anchorId = "", displayLayout = null) {
    if (isJumpNodeDevice(device) && String(connector?.id || "") === JUMP_NODE_CONNECTOR_ID) {
      return jumpNodeCenter(device);
    }
    const compactPort = this.compactRackPortForConnector(device, connector);
    if (compactPort) return compactPort.point;
    const layout = displayLayout || this.connectorDisplayLayoutForDevice(device);
    const anchor = connectorDisplayAnchorById(device, connector, anchorId || connector?.primaryAnchorId || "", layout);
    const localPoint = { x: Number(anchor?.x ?? connector?.x) || 0, y: Number(anchor?.y ?? connector?.y) || 0 };
    return device.kind === "adapter" ? adapterWorldPoint(device, localPoint)
      : { x: device.x + localPoint.x, y: device.y + localPoint.y };
  }

  positionForDevice(device, offsetMap = null) {
    const offset = offsetMap?.get(device.id);
    return {
      x: device.x + (offset?.dx || 0),
      y: device.y + (offset?.dy || 0)
    };
  }

  connectorExitDirection(device, connector, anchorId = "", fallbackSide = "") {
    if (device?.kind !== "adapter" || (connector && this.compactRackPortForConnector(device, connector))) return null;
    const anchor = connector ? connectorDisplayAnchorById(device, connector,
      anchorId || connector.primaryAnchorId || "", this.connectorDisplayLayoutForDevice(device)) : null;
    return attachedConnectorExitDirection(device, anchor?.side || connector?.side || fallbackSide);
  }

  wireEndpointDirection(wire, end) {
    if (wire.multiCoreIdentity || this.wireEndpointSurfaceId(wire, end)
      || wire[`${end}PatchPortId`]) return null;
    const device = this.getDevice(wire[`${end}DeviceId`]);
    return this.connectorExitDirection(device, device?.connectorsById.get(wire[`${end}ConnectorId`]),
      wire[`${end}AnchorId`], wire[`${end}Side`]);
  }

  isOrdinaryOrthogonalWire(wire) {
    return wire?.routeStyle === "orthogonal" && !wire.loomId && !wire.multiCoreIdentity &&
      !wire.stageboxAssemblyId && !wire.internalRackWire && wire.sourceKind !== "rackInternalConnection" &&
      !wire.cableAssembly && Boolean(this.orthogonalSocketDirection(wire, "from") && this.orthogonalSocketDirection(wire, "to"));
  }

  orthogonalSocketDirection(wire, end) {
    if (wire[`${end}SurfaceId`] || wire[`${end}PatchPortId`]) return null;
    const device = this.getDevice(wire[`${end}DeviceId`]);
    if (!device || !["device", "power-distro"].includes(device.kind) || device.stageboxIdentity) return null;
    const connector = device.connectorsById.get(wire[`${end}ConnectorId`]);
    if (!connector || this.compactRackPortForConnector(device, connector)) return null;
    const anchor = connectorDisplayAnchorById(device, connector, wire[`${end}AnchorId`], this.connectorDisplayLayoutForDevice(device));
    return ORTHOGONAL_SOCKET_DIRECTIONS[anchor?.side || connector.side] || null;
  }

  ordinaryOrthogonalCreation(wire, cursor, baseline, { auto = false, spaceOnRelease = false } = {}) {
    const fromDirection = this.orthogonalSocketDirection(wire, "from");
    const toDirection = wire.toDeviceId && this.orthogonalSocketDirection(wire, "to");
    if (!fromDirection || wire.toSurfaceId || wire.toDeviceId && !toDirection) return null;
    const from = this.endpointForWire(wire, "from");
    const to = toDirection ? this.endpointForWire(wire, "to") : cursor;
    const bodies = [this.getDevice(wire.fromDeviceId), this.getDevice(wire.toDeviceId)].filter(Boolean);
    if (auto && (!toDirection || this.isOrdinaryOrthogonalWire(wire))) {
      const fromAnchor = this.rawEndpointForWire(wire, "from");
      const targetX = toDirection ? this.rawEndpointForWire(wire, "to").x : cursor.x;
      const options = { from, to, fromDirection, toDirection, bodies, fromDeviceId: wire.fromDeviceId,
        toDeviceId: wire.toDeviceId, midX: (fromAnchor.x + targetX) / 2 };
      const midpoint = automaticMidpointRoute(options);
      if (midpoint) {
        if (!toDirection || !spaceOnRelease || !midpoint.routePoints.length) return midpoint;
        const area = inflateBounds(pointsBounds([from, to]), 1);
        const neighbors = this.wireIndex.queryRect(area)
          .map(item => item.payload?.wire)
          .filter(existing => this.isOrdinaryOrthogonalWire(existing) && layerVisible(existing))
          .map(existing => ({ fromDeviceId: existing.fromDeviceId, toDeviceId: existing.toDeviceId,
            points: this.wireRenderPolyline(existing) }));
        return spaceAutomaticOrthogonalRoute(options, midpoint, neighbors);
      }
    }
    return planOrthogonalCreation({ from, to, fromDirection, toDirection, bodies, baseline }) ||
      { from, to, routeStyle: "orthogonal", routePoints: [], blocked: true };
  }

  repairOrdinaryWireEnds(wire, fromMoved, toMoved, endpoints = {}) {
    return repairDirectedOrthogonalRoute({
      routePoints: wire.routePoints,
      from: endpoints.from || this.endpointForWire(wire, "from"),
      to: endpoints.to || this.endpointForWire(wire, "to"),
      fromDirection: this.orthogonalSocketDirection(wire, "from"),
      toDirection: this.orthogonalSocketDirection(wire, "to"),
      fromMoved, toMoved
    });
  }

  endpointForWire(wire, end, offsetMap = null) {
    const rawFrom = this.rawEndpointForWire(wire, "from", offsetMap);
    const rawTo = this.rawEndpointForWire(wire, "to", offsetMap);
    return end === "from"
      ? this.visibleEndpoint(wire, "from", rawFrom, rawTo)
      : this.visibleEndpoint(wire, "to", rawTo, rawFrom);
  }

  rawEndpointForWire(wire, end, offsetMap = null) {
    if (wire.stageboxAssemblyId) {
      const device = this.getDevice(wire[`${end}DeviceId`]);
      if (!device) return { x: 0, y: 0 };
      const pos = this.positionForDevice(device, offsetMap);
      const trunk = device.visual?.stageboxNodeOnly?.trunk;
      if (trunk) return { x: pos.x + trunk.x, y: pos.y + trunk.y };
      return { x: pos.x + (end === "from" ? device.width : 0), y: pos.y + device.height / 2 };
    }
    if (wire.multiCoreIdentity?.kind === "multi-core-trunk") {
      const device = this.getDevice(wire[`${end}DeviceId`]);
      const pos = this.positionForDevice(device, offsetMap);
      return { x: pos.x + device.width / 2, y: pos.y + device.height * (isJumpNodeDevice(device) ? 0.5 : 1) };
    }
    const surfaceId = this.wireEndpointSurfaceId(wire, end);
    if (surfaceId) {
      const surface = this.getDevice(surfaceId);
      if (!surface) return { x: 0, y: 0 };
      return this.rawEndpointForLedSurface(wire, surface, this.positionForDevice(surface, offsetMap));
    }
    const deviceId = end === "from" ? wire.fromDeviceId : wire.toDeviceId;
    const device = this.getDevice(deviceId);
    if (!device) return { x: 0, y: 0 };
    const pos = this.positionForDevice(device, offsetMap);
    if (isLedSurfaceKind(device)) {
      return this.rawEndpointForLedSurface(wire, device, pos);
    }
    const connectorId = end === "from" ? wire.fromConnectorId : wire.toConnectorId;
    const anchorId = end === "from" ? wire.fromAnchorId : wire.toAnchorId;
    const presentationRackId = String(wire[`${end}RackId`] || "");
    const presentationPanelId = String(wire[`${end}PatchPanelId`] || "");
    const presentationPortId = String(wire[`${end}PatchPortId`] || "");
    if (presentationRackId && presentationPanelId && presentationPortId) {
      const patchPort = this.rackPatchPortByPresentation(presentationRackId, presentationPanelId, presentationPortId);
      if (patchPort) {
        const offset = offsetMap?.get(device.id);
        return { x: patchPort.point.x + (offset?.dx || 0), y: patchPort.point.y + (offset?.dy || 0) };
      }
    }
    const connector = connectorId ? device.connectorsById.get(connectorId) : null;
    if (connector && isJumpNodeDevice(device) && connector.id === JUMP_NODE_CONNECTOR_ID) {
      return jumpNodeCenter(device, offsetMap?.get(device.id));
    }
    if (connector) {
      const compactPort = this.compactRackPortForConnector(device, connector);
      if (compactPort) {
        const offset = offsetMap?.get(device.id);
        return { x: compactPort.point.x + (offset?.dx || 0), y: compactPort.point.y + (offset?.dy || 0) };
      }
      const layout = this.connectorDisplayLayoutForDevice(device);
      const anchor = connectorDisplayAnchorById(device, connector, anchorId || connector.primaryAnchorId || "", layout);
      if (device.kind === "adapter") return adapterWorldPoint(device, {
        x: Number(anchor?.x ?? connector.x) || 0,
        y: Number(anchor?.y ?? connector.y) || 0
      }, offsetMap?.get(device.id));
      return {
        x: pos.x + (Number(anchor?.x ?? connector.x) || 0),
        y: pos.y + (Number(anchor?.y ?? connector.y) || 0)
      };
    }
    const side = end === "from" ? wire.fromSide : wire.toSide;
    const portIndex = end === "from" ? wire.fromPortIndex : wire.toPortIndex;
    const portCount = Math.max(1, device.portCount || 4);
    const y = pos.y + device.height * ((portIndex + 1) / (portCount + 1));
    if (device.kind === "adapter") return adapterWorldPoint(device, {
      x: side === "left" ? 0 : device.width,
      y: device.height * ((portIndex + 1) / (portCount + 1))
    }, offsetMap?.get(device.id));
    return {
      x: side === "left" ? pos.x : pos.x + device.width,
      y
    };
  }

  rawEndpointForLedSurface(wire, device, pos) {
    const layout = this.ledSurfaceWireLayout(device.id);
    const count = Math.max(1, layout.wires.length);
    const rank = layout.rankById.get(wire.id) ?? 0;
    return { x: pos.x, y: pos.y + device.height * ((rank + 0.5) / count) };
  }

  orderedLedSurfaceWires(surfaceId) {
    return this.ledSurfaceWireLayout(surfaceId).wires;
  }

  ledSurfaceWireLayout(surfaceId) {
    const cached = this.ledSurfaceWireLayouts.get(surfaceId);
    if (cached) return cached;
    // Endpoint-index mutations invalidate both old and new surfaces. Positions,
    // metadata and camera changes do not alter explicit per-wire landing order.
    const wires = this.wires
      .map((wire, index) => ({ wire, index }))
      .filter(item => this.wireEndpointSurfaceId(item.wire, "from") === surfaceId || this.wireEndpointSurfaceId(item.wire, "to") === surfaceId)
      // The adapter owns Legacy-to-Engine ordering. Missing/duplicate indexes
      // retain array order, never processor grouping or local signal numbering.
      .sort((a, b) => ((ledSurfacePortIndex(a.wire, surfaceId) ?? Infinity)
        - (ledSurfacePortIndex(b.wire, surfaceId) ?? Infinity))
        || a.index - b.index || a.wire.id.localeCompare(b.wire.id))
      .map(item => item.wire);
    const layout = { wires: Object.freeze(wires), rankById: new Map(wires.map((w, i) => [w.id, i])) };
    this.ledSurfaceWireLayouts.set(surfaceId, layout);
    return layout;
  }

  visibleEndpoint(wire, end, point, otherPoint) {
    if (wire.multiCoreIdentity || wire.stageboxAssemblyId) return point;
    if (this.wireEndpointSurfaceId(wire, end)) return point;
    const deviceId = end === "from" ? wire.fromDeviceId : wire.toDeviceId;
    const connectorId = end === "from" ? wire.fromConnectorId : wire.toConnectorId;
    const side = end === "from" ? wire.fromSide : wire.toSide;
    const anchorId = end === "from" ? wire.fromAnchorId : wire.toAnchorId;
    const device = this.getDevice(deviceId);
    if (device?.visual?.stageboxNodeOnly) return point;
    if (isLedSurfaceKind(device)) return point;
    if (isJumpNodeDevice(device) && connectorId === JUMP_NODE_CONNECTOR_ID) return point;
    const connector = connectorId ? device?.connectorsById.get(connectorId) : null;
    const radius = device?.kind === "jump" ? 22 : 6;
    const exitDirection = this.wireEndpointDirection(wire, end);
    if (exitDirection) return { x: point.x + exitDirection.x * radius, y: point.y + exitDirection.y * radius };
    const layout = connector ? this.connectorDisplayLayoutForDevice(device) : null;
    const anchor = connector ? connectorDisplayAnchorById(device, connector, anchorId || connector.primaryAnchorId || "", layout) : null;
    const connectorSide = anchor?.side || connector?.side || side;
    if (connectorSide === "left") return { x: point.x - radius, y: point.y };
    if (connectorSide === "right") return { x: point.x + radius, y: point.y };
    if (wire.routeStyle === "orthogonal" && (connectorSide === "top" || connectorSide === "bottom")) {
      return { x: point.x, y: point.y + ORTHOGONAL_SOCKET_DIRECTIONS[connectorSide].y * radius };
    }
    if (!otherPoint) return point;
    const dx = point.x - otherPoint.x;
    const dy = point.y - otherPoint.y;
    const length = Math.hypot(dx, dy) || 1;
    return {
      x: point.x + (dx / length) * radius,
      y: point.y + (dy / length) * radius
    };
  }

  wirePoints(wire, offsetMap = null) {
    const from = this.endpointForWire(wire, "from", offsetMap);
    const to = this.endpointForWire(wire, "to", offsetMap);
    const fromOffset = this.endpointOffsetForWire(wire, "from", offsetMap);
    const toOffset = this.endpointOffsetForWire(wire, "to", offsetMap);
    const routeOffset = this.routePointOffsetForWire(wire, offsetMap);
    const ordinary = this.isOrdinaryOrthogonalWire(wire);
    const routePoints = (wire.routePoints || []).map(point => ({
      x: point.x + routeOffset.dx,
      y: point.y + routeOffset.dy
    }));
    if (wire.internalRackWire || wire.sourceKind === "rackInternalConnection" || wire.routeStyle === "orthogonal") {
      const sameRouteOffset = Math.abs(routeOffset.dx) > 0.001 || Math.abs(routeOffset.dy) > 0.001;
      const fromMoved = offsetHasMovement(fromOffset) && !sameRouteOffset;
      const toMoved = offsetHasMovement(toOffset) && !sameRouteOffset;
      if (ordinary && fromMoved !== toMoved) {
        return orthogonalWirePoints({
          from, to, preserveRoutePoints: true, routePoints: this.repairOrdinaryWireEnds(wire, fromMoved, toMoved, { from, to })
        });
      }
      if (ordinary && wire.routeAutomatic) {
        // Auto lane coordinates are authored once on creation. Keep any
        // fractional midpoint as stored rather than regenerating the route.
        const exact = exactOrthogonalPath([from, ...routePoints, to]);
        if (exact) return exact;
      }
      return orthogonalWirePoints({
        from,
        to,
        routePoints,
        preserveRoutePoints: ordinary,
        fromMoved, toMoved
      });
    }
    return [from, ...routePoints, to];
  }

  wireRenderPolyline(wire, offsetMap = null) {
    return wirePolylineFromPoints(wire, this.wirePoints(wire, offsetMap), {
      fromDirection: this.wireEndpointDirection(wire, "from"),
      toDirection: this.wireEndpointDirection(wire, "to")
    });
  }

  routePointOffsetForWire(wire, offsetMap = null) {
    if (!offsetMap || !wire.routePoints?.length) return { dx: 0, dy: 0 };
    const fromOffset = this.endpointOffsetForWire(wire, "from", offsetMap);
    const toOffset = this.endpointOffsetForWire(wire, "to", offsetMap);
    if (!fromOffset || !toOffset) return { dx: 0, dy: 0 };
    const sameDx = Math.abs((fromOffset.dx || 0) - (toOffset.dx || 0)) < 0.001;
    const sameDy = Math.abs((fromOffset.dy || 0) - (toOffset.dy || 0)) < 0.001;
    return sameDx && sameDy ? { dx: fromOffset.dx || 0, dy: fromOffset.dy || 0 } : { dx: 0, dy: 0 };
  }

  endpointOffsetForWire(wire, end, offsetMap = null) {
    if (!offsetMap) return null;
    const ownerId = this.wireEndpointOwnerId(wire, end);
    if (!ownerId) return null;
    return offsetMap.get(ownerId) || null;
  }

  bounds() {
    if (this.meta.projectLayers?.length && !this.isProjectLayerView) return layerSceneView(this,null).bounds();
    if (!this.devices.length && !this.loomPlans.length) return { x: 0, y: 0, width: 1000, height: 600 };
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    this.devices.forEach(device => {
      const bounds = deviceBounds(device);
      minX = Math.min(minX, bounds.x);
      minY = Math.min(minY, bounds.y);
      maxX = Math.max(maxX, bounds.x + bounds.width);
      maxY = Math.max(maxY, bounds.y + bounds.height);
    });
    for (const plan of this.loomPlans) for (const point of [
      ...(plan.visibleTrunkSections || [plan.trunk]).flat(),
      ...(plan.portalPair ? [plan.portalPair.portalA, plan.portalPair.portalB] : []),
      ...plan.breakouts.flatMap(item => item.points)]) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }
    for (const wire of this.wires) {
      if (!wire.multiCoreIdentity && !this.getDevice(wire.fromDeviceId)?.multiCoreIdentity && !this.getDevice(wire.toDeviceId)?.multiCoreIdentity) continue;
      for (const point of this.wireRenderPolyline(wire)) {
        minX = Math.min(minX, point.x); minY = Math.min(minY, point.y);
        maxX = Math.max(maxX, point.x); maxY = Math.max(maxY, point.y);
      }
    }
    return {
      x: minX,
      y: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY)
    };
  }
}

export function deviceBounds(device) {
  if (device.kind === "adapter" || device.kind === "image-object") return adapterRotationBounds(device);
  return {
    x: device.x,
    y: device.y,
    width: device.width,
    height: device.height
  };
}

export function connectorKey(deviceId, connectorId) {
  return `${deviceId}:${connectorId}`;
}

export function routePointKey(wireId, pointIndex) {
  return `${wireId}:${pointIndex}`;
}

function centeredBounds(point, size) {
  return {
    x: point.x - size / 2,
    y: point.y - size / 2,
    width: size,
    height: size
  };
}

function connectorHitBoundsSize(device = {}, connector = {}) {
  const base = device.kind === "jump" ? 42 : 24;
  return connectorIsNotWorking(connector) ? Math.max(base, 34) : base;
}

function offsetHasMovement(offset) {
  return Boolean(offset) && (Math.abs(offset.dx || 0) > 0.001 || Math.abs(offset.dy || 0) > 0.001);
}

function inflateBounds(bounds, amount) {
  return {
    x: bounds.x - amount,
    y: bounds.y - amount,
    width: bounds.width + amount * 2,
    height: bounds.height + amount * 2
  };
}

function pointsBounds(points) {
  if (!points.length) return { x: 0, y: 0, width: 1, height: 1 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  points.forEach(point => {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  });
  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY)
  };
}

function normalizeDevice(device) {
  const visual = normalizeVisualMetadata(device.visual);
  const kind = canonicalEngineObjectKind(
    device.kind || (visual.isAdapterBreakout ? "adapter" : visual.isPowerDistro ? "power-distro" : "device"),
    device.sourceKind
  );
  const canvasObject = isCanvasObjectKind(kind);
  const authoredDimensions = device.multiCoreIdentity || device.stageboxIdentity;
  const width = authoredDimensions ? Number(device.width) : Math.max(40, Number(device.width) || 120);
  const height = authoredDimensions ? Number(device.height) : Math.max(28, Number(device.height) || 58);
  const schemaVersion = deviceDefinitionVersion(device);
  const connectors = isLedSurfaceKind({ kind, sourceKind: device.sourceKind, visual })
    ? []
    : (Array.isArray(device.connectors) ? device.connectors : [])
      .map((connector, index) => normalizeConnector(connector, index, width, {
        forceV2: schemaVersion >= DEVICE_DEFINITION_SCHEMA_VERSION
      }))
      .filter(Boolean);
  const connectorRelationships = normalizeConnectorRelationships(
    device.connectorRelationships || device.connectorTopology?.relationships,
    connectors
  );
  const connectorTopologyValidation = validateConnectorTopology(connectors, connectorRelationships);
  const explicitPortCount = Number.isFinite(Number(device.portCount))
    ? Math.max(0, Math.floor(Number(device.portCount)))
    : null;
  const normalized = {
    id: String(device.id),
    ...(device.multiCoreIdentity ? { multiCoreIdentity: { ...device.multiCoreIdentity } } : {}),
    ...(device.stageboxIdentity ? { stageboxIdentity: { ...device.stageboxIdentity } } : {}),
    schemaVersion,
    sourceKind: device.sourceKind || "",
    sourceId: device.sourceId || device.id || "",
    kind,
    rackId: String(device.rackId || ""),
    sourceRackDeviceId: String(device.sourceRackDeviceId || ""),
    x: Number(device.x) || 0,
    y: Number(device.y) || 0,
    rotation: kind === "adapter" || kind === "image-object" ? normalizeAdapterRotation(device.rotation) : 0,
    ...(device.layerId ? {layerId:device.layerId} : {}),
    width,
    height,
    label: device.label || device.name || String(device.id),
    attachedDeviceId: String(device.attachedDeviceId || ""),
    autoAttachJumpNodes: Boolean(device.autoAttachJumpNodes),
    selectedProjectorLensId: visual.selectedProjectorLensId,
    notes: String(device.notes || ""),
    ...(device.mpoHarnessLength != null ? { mpoHarnessLength: String(device.mpoHarnessLength) } : {}),
    locked: Boolean(device.locked),
    powerWatts: device.powerWatts ?? "",
    powerUnit: String(device.powerUnit || ""),
    showInternalWiring: Boolean(device.showInternalWiring),
    showInternalMatrixRouting: device.showInternalMatrixRouting !== false,
    labelMapped: Boolean(device.labelMapped || device.label || device.name),
    usesRealSize: Boolean(device.usesRealSize),
    usesFallbackSize: Boolean(device.usesFallbackSize),
    color: device.color || "#182531",
    brand: device.brand || device.visual?.brand || "",
    model: device.model || device.visual?.model || "",
    category: device.category || device.visual?.category || "",
    templateId: device.templateId || "",
    visual,
    connectors,
    connectorRelationships,
    connectorTopology: {
      schemaVersion: DEVICE_DEFINITION_SCHEMA_VERSION,
      relationships: connectorRelationships,
      validation: connectorTopologyValidation
    },
    connectorsById: new Map(connectors.map(connector => [connector.id, connector])),
    matrixRoutes: {},
    portCount: isLedSurfaceKind({ kind, sourceKind: device.sourceKind })
      ? 0
      : canvasObject
        ? (explicitPortCount ?? Math.max(0, connectors.length || 0))
        : (explicitPortCount ?? Math.max(1, connectors.length || 4))
  };
  normalized.matrixRoutes = normalizeMatrixRoutesForDevice(normalized, device.matrixRoutes);
  if (visual.enableInternalRouting) normalized.internalSignalRoutes = normalizeInternalSignalRoutes(normalized, device.internalSignalRoutes);
  return normalized;
}

function normalizeRack(rack) {
  if (!rack || typeof rack !== "object") return null;
  const id = String(rack.id || "").trim();
  if (!id) return null;
  return {
    id,
    ...(rack.layerId ? {layerId:rack.layerId} : {}),
    sourceRackId: String(rack.sourceRackId || "").trim(),
    name: String(rack.name || rack.label || "Rack"),
    rackShell: normalizeRackShell(rack.rackShell),
    rackShellImage: String(rack.rackShellImage || ""),
    canvasInstance: rack.canvasInstance !== false,
    presentationMode: rack.presentationMode === "compact" ? "compact" : "builder",
    hidden: rack.hidden === true,
    locked: Boolean(rack.locked),
    showInternalWiring: Boolean(rack.showInternalWiring),
    sourceDeviceMap: clonePlainObject(rack.sourceDeviceMap),
    internalConnections: Array.isArray(rack.internalConnections) ? cloneJson(rack.internalConnections) : [],
    exposedPorts: Array.isArray(rack.exposedPorts) ? cloneJson(rack.exposedPorts) : [],
    patchPanels: Array.isArray(rack.patchPanels) ? cloneJson(rack.patchPanels) : [],
    childDeviceIds: Array.isArray(rack.childDeviceIds)
      ? uniqueItems(rack.childDeviceIds.map(childId => String(childId || "")).filter(Boolean))
      : []
  };
}

function normalizeVisualMetadata(visual = {}) {
  if (!visual || typeof visual !== "object") return {};
  const faceImageScale = Number(visual.faceImageScale) || Number(visual.faceplateScale) || 1;
  return {
    ...(visual.stageboxRepresentation ? { stageboxRepresentation: visual.stageboxRepresentation } : {}),
    ...(visual.stageboxEndId ? { stageboxEndId: visual.stageboxEndId } : {}),
    ...(visual.stageboxNodeOnly ? { stageboxNodeOnly: cloneJson(visual.stageboxNodeOnly) } : {}),
    brand: visual.brand || "",
    model: visual.model || "",
    category: visual.category || "",
    templateName: visual.templateName || "",
    ...resolveProjectorLens(visual, visual),
    displayName: visual.displayName || "",
    faceImage: visual.faceImage || "",
    thumbnailImage: visual.thumbnailImage || "",
    hasFaceImage: Boolean(visual.hasFaceImage || visual.faceImage),
    hasThumbnailImage: Boolean(visual.hasThumbnailImage || visual.thumbnailImage),
    faceplateDeleted: Boolean(visual.faceplateDeleted),
    faceImageNaturalWidth: Number(visual.faceImageNaturalWidth) || Number(visual.faceplateNaturalWidth) || 0,
    faceImageNaturalHeight: Number(visual.faceImageNaturalHeight) || Number(visual.faceplateNaturalHeight) || 0,
    faceImageScale,
    faceImageScaleX: Number(visual.faceImageScaleX) || Number(visual.faceplateScaleX) || faceImageScale,
    faceImageScaleY: Number(visual.faceImageScaleY) || Number(visual.faceplateScaleY) || faceImageScale,
    faceImageOffsetX: Number(visual.faceImageOffsetX ?? visual.faceplateOffsetX) || 0,
    faceImageOffsetY: Number(visual.faceImageOffsetY ?? visual.faceplateOffsetY) || 0,
    ...(visual.faceImageLayout ? {faceImageLayout: structuredClone(visual.faceImageLayout)} : {}),
    hasSwappableCards: Boolean(visual.hasSwappableCards),
    suppressCardAreasInTexture: Boolean(visual.suppressCardAreasInTexture),
    isLedProcessor: Boolean(visual.isLedProcessor),
    isPowerDistro: Boolean(visual.isPowerDistro),
    isMatrixRouter: Boolean(visual.isMatrixRouter),
    enableInternalRouting: visual.enableInternalRouting === true,
    isAdapterBreakout: Boolean(visual.isAdapterBreakout),
    ...(visual.isMpoHarness ? { isMpoHarness: true } : {}),
    adapterClassification: normalizeAdapterClassification(visual.adapterClassification),
    adapterMapping: normalizeAdapterMapping(visual.adapterMapping),
    powerDistro: normalizePowerDistroMetadata(visual.powerDistro),
    projectCustomRevision: String(visual.projectCustomRevision || "").trim(),
    visualRevision: String(visual.visualRevision || visual.projectCustomRevision || "").trim(),
    isProjectCustomDevice: Boolean(visual.isProjectCustomDevice),
    objectKind: canonicalEngineObjectKind(visual.objectKind || ""),
    ...(visual.referenceImage ? {referenceImage:true} : {}),
    image: visual.image || "",
    naturalWidth: Number(visual.naturalWidth) || 0,
    naturalHeight: Number(visual.naturalHeight) || 0,
    pixelWidth: Number(visual.pixelWidth) || 0,
    pixelHeight: Number(visual.pixelHeight) || 0,
    physicalWidth: Number(visual.physicalWidth) || 0,
    physicalHeight: Number(visual.physicalHeight) || 0,
    opacity: Number.isFinite(Number(visual.opacity)) ? Number(visual.opacity) : 1,
    backgroundColor: visual.backgroundColor || "",
    textColor: visual.textColor || "",
    leaderColor: visual.leaderColor || "",
    title: visual.title || "",
    text: visual.text || "",
    textSize: Number(visual.textSize) || 0,
    box: normalizeVisualRect(visual.box),
    anchor: normalizeVisualPoint(visual.anchor),
    leaderEnd: normalizeVisualPoint(visual.leaderEnd),
    fields: visual.fields && typeof visual.fields === "object" ? { ...visual.fields } : {},
    logo: visual.logo || "",
    visualCards: Array.isArray(visual.visualCards)
      ? visual.visualCards.map(normalizeVisualCard).filter(Boolean)
      : []
  };
}

function normalizeVisualRect(rect) {
  if (!rect || typeof rect !== "object") return null;
  return {
    x: Number(rect.x) || 0,
    y: Number(rect.y) || 0,
    width: Math.max(1, Number(rect.width) || 1),
    height: Math.max(1, Number(rect.height) || 1)
  };
}

function normalizeVisualPoint(point) {
  if (!point || typeof point !== "object") return null;
  return {
    x: Number(point.x) || 0,
    y: Number(point.y) || 0
  };
}

function normalizeCanvasObjectRect(rect, fallback) {
  const x = Number.isFinite(Number(rect.x)) ? Number(rect.x) : Number(fallback?.x) || 0;
  const y = Number.isFinite(Number(rect.y)) ? Number(rect.y) : Number(fallback?.y) || 0;
  const width = Math.max(12, Number.isFinite(Number(rect.width)) ? Number(rect.width) : Number(fallback?.width) || 12);
  const height = Math.max(12, Number.isFinite(Number(rect.height)) ? Number(rect.height) : Number(fallback?.height) || 12);
  return { x, y, width, height };
}

function scaleCommentVisualGeometry(device, oldRect, nextRect) {
  const visual = device.visual || {};
  const sx = oldRect.width ? nextRect.width / oldRect.width : 1;
  const sy = oldRect.height ? nextRect.height / oldRect.height : 1;
  if (visual.box) {
    visual.box = {
      x: Number(visual.box.x || 0) * sx,
      y: Number(visual.box.y || 0) * sy,
      width: Math.max(12, Number(visual.box.width || oldRect.width) * sx),
      height: Math.max(12, Number(visual.box.height || oldRect.height) * sy)
    };
  }
  if (visual.anchor) {
    visual.anchor = {
      x: Number(visual.anchor.x || 0) * sx,
      y: Number(visual.anchor.y || 0) * sy
    };
  }
  if (visual.leaderEnd) {
    visual.leaderEnd = {
      x: Number(visual.leaderEnd.x || 0) * sx,
      y: Number(visual.leaderEnd.y || 0) * sy
    };
  }
}

function normalizeAdapterClassification(value = {}) {
  if (!value || typeof value !== "object") return null;
  return {
    isAdapter: Boolean(value.isAdapter),
    legacyFlag: Boolean(value.legacyFlag),
    categoryMatch: Boolean(value.categoryMatch),
    objectType: String(value.objectType || ""),
    isAdapterBreakout: Boolean(value.isAdapterBreakout),
    category: String(value.category || "")
  };
}

function normalizeAdapterMapping(value = {}) {
  if (!value || typeof value !== "object") return null;
  return {
    fanDirection: String(value.fanDirection || ""),
    sourceConnectorIds: (Array.isArray(value.sourceConnectorIds) ? value.sourceConnectorIds : []).map(String),
    destinationConnectorIds: (Array.isArray(value.destinationConnectorIds) ? value.destinationConnectorIds : []).map(String),
    branches: (Array.isArray(value.branches) ? value.branches : [])
      .map(branch => ({
        inputId: String(branch?.inputId || ""),
        outputId: String(branch?.outputId || "")
      }))
      .filter(branch => branch.inputId && branch.outputId),
    branchCount: Math.max(0, Number(value.branchCount) || 0),
    multipleInternalBranches: Boolean(value.multipleInternalBranches),
    multipleExternalConnections: Boolean(value.multipleExternalConnections)
  };
}

function normalizePowerDistroMetadata(value = {}) {
  if (!value || typeof value !== "object") return null;
  const faceRect = value.faceRect && typeof value.faceRect === "object"
    ? {
      x: Number(value.faceRect.x) || 0,
      y: Number(value.faceRect.y) || 0,
      width: Math.max(1, Number(value.faceRect.width) || 1),
      height: Math.max(1, Number(value.faceRect.height) || 1)
    }
    : null;
  const plugEntries = Array.isArray(value.plugEntries)
    ? value.plugEntries.map((entry, index) => ({
      connectorId: String(entry?.connectorId || `plug-${index}`),
      connectorType: String(entry?.connectorType || ""),
      connectorLabel: String(entry?.connectorLabel || ""),
      direction: entry?.direction === "input" ? "input" : "output",
      href: String(entry?.href || ""),
      x: Number(entry?.x) || 0,
      y: Number(entry?.y) || 0,
      cx: Number(entry?.cx) || 0,
      cy: Number(entry?.cy) || 0,
      width: Math.max(1, Number(entry?.width) || 1),
      height: Math.max(1, Number(entry?.height) || 1),
      powerlock: Boolean(entry?.powerlock),
      manual: Boolean(entry?.manual),
      order: Number(entry?.order) || 999,
      crop: entry?.crop && typeof entry.crop === "object" ? { ...entry.crop } : null
    })).filter(entry => entry.href)
    : [];
  return {
    isPowerDistro: Boolean(value.isPowerDistro),
    subtype: String(value.subtype || ""),
    faceY: Number(value.faceY) || faceRect?.y || 0,
    faceHeight: Number(value.faceHeight) || faceRect?.height || 0,
    faceRect,
    plugEntries,
    plugCount: Math.max(0, Number(value.plugCount) || plugEntries.length),
    inputCount: Math.max(0, Number(value.inputCount) || 0),
    outputCount: Math.max(0, Number(value.outputCount) || 0),
    powerlockCount: Math.max(0, Number(value.powerlockCount) || 0),
    connectorCount: Math.max(0, Number(value.connectorCount) || 0),
    assetBase: String(value.assetBase || ""),
    source: String(value.source || "")
  };
}

function normalizeVisualCard(card, index) {
  if (!card || typeof card !== "object") return null;
  return {
    id: String(card.id || `visual-card-${index}`),
    name: card.name || "",
    slotName: card.slotName || "",
    installedCardTypeId: card.installedCardTypeId || "",
    cardTypeId: card.cardTypeId || "",
    type: card.type || "",
    kind: card.kind || card.direction || "io",
    x: Number(card.x) || 0,
    y: Number(card.y) || 0,
    width: Math.max(1, Number(card.width) || 1),
    height: Math.max(1, Number(card.height) || 1),
    textX: Number(card.textX) || 0,
    captionX: Number(card.captionX) || Number(card.textX) || 0,
    captionY: Number(card.captionY) || 0,
    slotY: Number(card.slotY) || 0,
    rowCount: Math.max(0, Number(card.rowCount) || 0),
    laneCount: Math.max(0, Number(card.laneCount) || 0),
    connectorCount: Math.max(0, Number(card.connectorCount) || 0),
    inputCount: Math.max(0, Number(card.inputCount) || 0),
    outputCount: Math.max(0, Number(card.outputCount) || 0),
    direction: card.direction || "io",
    captionTextColor: card.captionTextColor || "#32b6ff",
    captionBackgroundColor: card.captionBackgroundColor || "#17212b",
    connectors: Array.isArray(card.connectors)
      ? card.connectors.map(normalizeVisualCardConnector).filter(Boolean)
      : []
  };
}

function normalizeVisualCardConnector(connector, index) {
  if (!connector || typeof connector !== "object") return null;
  return {
    ...cloneConnectorModuleMetadata(connector),
    id: String(connector.id || `card-connector-${index}`),
    sourceConnectorId: String(connector.sourceConnectorId || ""),
    cardSlotId: String(connector.cardSlotId || ""),
    cardTypeId: String(connector.cardTypeId || ""),
    generatedFromCard: Boolean(connector.generatedFromCard),
    type: String(connector.type || ""),
    effectiveType: String(connector.effectiveType || connector.type || ""),
    typeLabel: String(connector.typeLabel || ""),
    label: String(connector.label || connector.displayLabel || connector.nameText || connector.type || ""),
    displayLabel: String(connector.displayLabel || connector.label || connector.nameText || connector.type || ""),
    labelSource: String(connector.labelSource || ""),
    direction: connector.direction === "input" ? "input" : "output",
    x: Number(connector.x) || 0,
    y: Number(connector.y) || 0,
    rowIndex: Math.max(0, Number(connector.rowIndex) || 0),
    nameText: String(connector.nameText || ""),
    customText: String(connector.customText || ""),
    resolutionFrameRate: String(connector.resolutionFrameRate || ""),
    nameTextCaption: String(connector.nameTextCaption || ""),
    resolutionFrameRateCaption: String(connector.resolutionFrameRateCaption || ""),
    customTextCaption: String(connector.customTextCaption || ""),
    customColor: String(connector.customColor || ""),
    fiberMode: String(connector.fiberMode || ""),
    fiberFamily: String(connector.fiberFamily || ""),
    installedModuleType: String(connector.installedModuleType || ""),
    installedModuleId: String(connector.installedModuleId || ""),
    installedModuleName: String(connector.installedModuleName || ""),
    installedModuleActiveType: String(connector.installedModuleActiveType || ""),
    installedModuleEffectiveType: String(connector.installedModuleEffectiveType || ""),
    installedModuleFiberMode: String(connector.installedModuleFiberMode || ""),
    installedModuleFiberFamily: String(connector.installedModuleFiberFamily || ""),
    installedModuleLabel: String(connector.installedModuleLabel || ""),
    signalIndex: Number(connector.signalIndex) || 0,
    faceplateSide: Boolean(connector.faceplateSide),
    color: connector.color || "#32b6ff",
    colorSegments: cloneColorSegments(connector.colorSegments),
    ...(connector.coaxConnectorFamily ? {coaxConnectorFamily:String(connector.coaxConnectorFamily)} : {}),
    infoFields: cloneInfoFields(connector.infoFields)
  };
}

function normalizeWire(wire) {
  const internalRackWire = Boolean(wire.internalRackWire);
  return {
    id: String(wire.id),
    ...(wire.layerId ? {layerId:wire.layerId} : {}),
    ...(wire.multiCoreIdentity ? { multiCoreIdentity: { ...wire.multiCoreIdentity } } : {}),
    ...(wire.stageboxAssemblyId ? { stageboxAssemblyId: wire.stageboxAssemblyId } : {}),
    sourceKind: wire.sourceKind || "",
    sourceId: wire.sourceId || wire.id || "",
    rackId: wire.rackId ? String(wire.rackId) : "",
    internalRackWire,
    selectable: wire.selectable === false ? false : true,
    fromDeviceId: wire.fromDeviceId ? String(wire.fromDeviceId) : "",
    toDeviceId: wire.toDeviceId ? String(wire.toDeviceId) : "",
    fromSurfaceId: wire.fromSurfaceId ? String(wire.fromSurfaceId) : "",
    toSurfaceId: wire.toSurfaceId ? String(wire.toSurfaceId) : "",
    fromConnectorId: wire.fromConnectorId ? String(wire.fromConnectorId) : "",
    toConnectorId: wire.toConnectorId ? String(wire.toConnectorId) : "",
    fromAnchorId: wire.fromAnchorId ? String(wire.fromAnchorId) : "",
    toAnchorId: wire.toAnchorId ? String(wire.toAnchorId) : "",
    fromRackId: wire.fromRackId ? String(wire.fromRackId) : "",
    toRackId: wire.toRackId ? String(wire.toRackId) : "",
    fromPatchPanelId: wire.fromPatchPanelId ? String(wire.fromPatchPanelId) : "",
    toPatchPanelId: wire.toPatchPanelId ? String(wire.toPatchPanelId) : "",
    fromPatchPortId: wire.fromPatchPortId ? String(wire.fromPatchPortId) : "",
    toPatchPortId: wire.toPatchPortId ? String(wire.toPatchPortId) : "",
    fromSide: wire.fromSide || "right",
    toSide: wire.toSide || "left",
    fromPortIndex: wire.fromSurfaceId ? ledSurfacePortIndex(wire, wire.fromSurfaceId) : Math.max(0, Number(wire.fromPortIndex) || 0),
    toPortIndex: wire.toSurfaceId ? ledSurfacePortIndex(wire, wire.toSurfaceId) : Math.max(0, Number(wire.toPortIndex) || 0),
    routePoints: Array.isArray(wire.routePoints)
      ? wire.routePoints
        .map(point => ({ ...(point.id ? { id: point.id } : {}), x: Number(point.x), y: Number(point.y) }))
        .filter(point => Number.isFinite(point.x) && Number.isFinite(point.y))
      : [],
    manualRoute: Boolean(wire.manualRoute),
    routeAutomatic: wire.routeAutomatic !== false && !wire.manualRoute,
    // Rack-internal wires must keep Legacy's fixed 90-degree visual contract
    // even if older/imported data still carries a Bezier/custom route flag.
    routeStyle: internalRackWire ? "orthogonal" : wire.routeStyle === "orthogonal" ? "orthogonal" : wire.routePoints?.length ? "custom" : "bezier",
    fromUsesRealConnector: Boolean(wire.fromUsesRealConnector),
    toUsesRealConnector: Boolean(wire.toUsesRealConnector),
    usesRealConnectorEndpoints: Boolean(wire.usesRealConnectorEndpoints),
    hasFallbackEndpoint: Boolean(wire.hasFallbackEndpoint),
    color: wire.color || "#32b6ff",
    colorSegments: cloneColorSegments(wire.colorSegments),
    label: wire.label || wire.cableType || String(wire.id),
    length: wire.length || "",
    cableNumber: String(wire.cableNumber || ""),
    loomId: String(wire.loomId || ""),
    loomEntrySide: String(wire.loomEntrySide || ""),
    loomEntryRoutePoints: Array.isArray(wire.loomEntryRoutePoints) ? wire.loomEntryRoutePoints.map(point => ({ x: Number(point.x), y: Number(point.y) })) : [],
    loomExitRoutePoints: Array.isArray(wire.loomExitRoutePoints) ? wire.loomExitRoutePoints.map(point => ({ x: Number(point.x), y: Number(point.y) })) : [],
    loom: String(wire.loom || ""),
    notes: String(wire.notes || ""),
    hideLabel: Boolean(wire.hideLabel),
    cableType: wire.cableType || "",
    ...(wire.cableAssembly !== undefined ? { cableAssembly: cloneJson(wire.cableAssembly) } : {}),
    fiberMode: wire.fiberMode || "",
    signalIndex: Number(wire.signalIndex) || 0,
    customColor: String(wire.customColor || ""),
    colorSource: String(wire.colorSource || ""),
    jumpWireMetadataSource: String(wire.jumpWireMetadataSource || ""),
    metadataRepaired: Boolean(wire.metadataRepaired),
    savedCableType: String(wire.savedCableType || "")
  };
}

function normalizeConnector(connector, index, deviceWidth = 0, options = {}) {
  if (!connector) return null;
  const x = Number(connector.x);
  const y = Number(connector.y);
  const localX = Number.isFinite(x) ? x : connector.direction === "input" ? 0 : connector.direction === "output" ? deviceWidth : 0;
  const localY = Number.isFinite(y) ? y : 0;
  const topology = normalizeConnectorTopology({ ...connector, x: localX, y: localY }, {
    deviceWidth,
    index,
    forceV2: options.forceV2
  });
  const primaryAnchor = primaryAnchorForConnector(topology, deviceWidth);
  const direction = signalDirectionToLegacyDirection(topology.signalDirection, connector.direction || "io");
  return {
    ...cloneConnectorModuleMetadata(connector),
    ...(Number.isInteger(connector.stageboxNumber) ? { stageboxNumber: connector.stageboxNumber } : {}),
    ...(connector.stageboxNodeLabel ? { stageboxNodeLabel: connector.stageboxNodeLabel } : {}),
    id: String(connector.id || `connector-${index}`),
    schemaVersion: topology.schemaVersion,
    type: connector.type || "",
    compatibilityType: String(connector.compatibilityType || ""),
    physicalType: topology.physicalType,
    connectorType: topology.connectorType,
    signalDirection: topology.signalDirection,
    jumpBaseRoleHint: jumpConnectorBaseRole(connector),
    displaySide: topology.displaySide,
    anchors: topology.anchors,
    primaryAnchorId: topology.primaryAnchorId,
    operationalStatus: topology.operationalStatus || normalizeConnectorOperationalStatus(connector.operationalStatus),
    moduleCapability: topology.moduleCapability,
    fiberCapability: topology.fiberCapability,
    powerMetadata: topology.powerMetadata,
    label: connector.label || connector.nameText || connector.type || `Connector ${index + 1}`,
    direction,
    side: primaryAnchor?.side || connector.side || (direction === "input" ? "left" : direction === "output" ? "right" : "center"),
    cardSlotId: connector.cardSlotId || "",
    cardTypeId: connector.cardTypeId || "",
    rowIndex: Number.isFinite(Number(connector.rowIndex)) ? Number(connector.rowIndex) : undefined,
    pairedConnectorId: connector.pairedConnectorId || "",
    sourceConnectorId: connector.sourceConnectorId || "",
    generatedFromCard: Boolean(connector.generatedFromCard),
    authoredHiddenOnCanvas: Object.prototype.hasOwnProperty.call(connector, "authoredHiddenOnCanvas")
      ? connector.authoredHiddenOnCanvas === true
      : connector.hiddenOnCanvas === true,
    hiddenOnCanvas: Object.prototype.hasOwnProperty.call(connector, "authoredHiddenOnCanvas")
      ? connector.authoredHiddenOnCanvas === true
      : connector.hiddenOnCanvas === true,
    effectiveType: connector.effectiveType || connector.type || "",
    typeLabel: connector.typeLabel || "",
    displayLabel: connector.displayLabel || connector.label || connector.nameText || connector.type || "",
    labelSource: connector.labelSource || "",
    installedModuleType: connector.installedModuleType || "",
    installedModuleId: connector.installedModuleId || "",
    installedModuleName: connector.installedModuleName || "",
    installedModuleActiveType: connector.installedModuleActiveType || "",
    installedModuleEffectiveType: connector.installedModuleEffectiveType || "",
    installedModuleFiberMode: connector.installedModuleFiberMode || "",
    installedModuleFiberFamily: connector.installedModuleFiberFamily || "",
    installedModuleLabel: connector.installedModuleLabel || "",
    fiberMode: connector.fiberMode || "",
    ...(Object.hasOwn(connector, "fiberModeInferred") ? { fiberModeInferred: connector.fiberModeInferred === true } : {}),
    fiberFamily: connector.fiberFamily || "",
    customColor: connector.customColor || "",
    nameText: connector.nameText || "",
    nameCustom: connector.nameCustom === true,
    customText: connector.customText || "",
    resolutionFrameRate: connector.resolutionFrameRate || "",
    nameTextCaption: connector.nameTextCaption || "",
    resolutionFrameRateCaption: connector.resolutionFrameRateCaption || "",
    customTextCaption: connector.customTextCaption || "",
    ...matrixPortConfiguration(connector),
    signalIndex: Number(connector.signalIndex) || 0,
    faceplateSide: Boolean(connector.faceplateSide),
    adapterRole: String(connector.adapterRole || ""),
    ...(connector.coaxConnectorFamily ? {coaxConnectorFamily:String(connector.coaxConnectorFamily)} : {}),
    adapterBranchCount: Math.max(0, Number(connector.adapterBranchCount) || 0),
    adapterMultipleExternalConnections: Boolean(connector.adapterMultipleExternalConnections),
    powerPlug: normalizePowerPlugPlacement(connector.powerPlug),
    powerPlugAsset: String(connector.powerPlugAsset || ""),
    powerPlugSize: normalizePowerPlugSize(connector.powerPlugSize),
    powerDistroRole: String(connector.powerDistroRole || ""),
    colorSegments: cloneColorSegments(connector.colorSegments),
    infoFields: cloneInfoFields(connector.infoFields),
    x: Number.isFinite(Number(primaryAnchor?.x)) ? Number(primaryAnchor.x) : localX,
    y: Number.isFinite(Number(primaryAnchor?.y)) ? Number(primaryAnchor.y) : localY,
    color: connector.color || "#32b6ff",
    colorMapped: Boolean(connector.colorMapped)
  };
}

function normalizePowerPlugPlacement(value) {
  if (!value || typeof value !== "object") return null;
  const x = Number(value.x);
  const y = Number(value.y);
  return {
    manual: Boolean(value.manual),
    x: Number.isFinite(x) ? x : 0,
    y: Number.isFinite(y) ? y : 0
  };
}

function normalizePowerPlugSize(value) {
  if (!value || typeof value !== "object") return null;
  const width = Number(value.width);
  const height = Number(value.height);
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  return {
    width: Math.max(1, width),
    height: Math.max(1, height)
  };
}

function cloneColorSegments(segments) {
  return Array.isArray(segments)
    ? segments.map(segment => String(segment || "").trim()).filter(Boolean)
    : null;
}

function cloneInfoFields(fields) {
  return Array.isArray(fields)
    ? fields.map(field => ({
      field: String(field.field || ""),
      title: String(field.title || ""),
      text: String(field.text ?? field.value ?? ""),
      value: String(field.value ?? field.text ?? "")
    })).filter(field => field.title || field.value || field.text)
    : [];
}

function clonePlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const output = {};
  Object.entries(value).forEach(([key, item]) => {
    const cleanKey = String(key || "");
    const cleanValue = String(item || "");
    if (cleanKey && cleanValue) output[cleanKey] = cleanValue;
  });
  return output;
}

function cloneJson(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function cloneConnectorModuleMetadata(connector) {
  return Object.fromEntries([
    ...["installedModule", "module", "transceiverModule", "moduleCapabilities", "cageCapabilities", "supportedRates", "mpoPhysical"]
      .filter(key => connector[key] !== undefined).map(key => [key, cloneJson(connector[key])]),
    ...CONNECTOR_MODULE_STRING_FIELDS.filter(key => connector[key] !== undefined)
      .map(key => [key, String(connector[key] ?? "")])
  ]);
}

function rackBoundsForChildIds(childDeviceIds, devicesById, padding = 34) {
  const rects = (childDeviceIds || [])
    .map(id => devicesById.get(id))
    .filter(Boolean)
    .map(device => deviceBounds(device))
    .filter(finiteBounds);
  if (!rects.length) return null;
  const minX = Math.min(...rects.map(rect => rect.x));
  const minY = Math.min(...rects.map(rect => rect.y));
  const maxX = Math.max(...rects.map(rect => rect.x + rect.width));
  const maxY = Math.max(...rects.map(rect => rect.y + rect.height));
  return {
    x: minX - padding,
    y: minY - padding,
    width: Math.max(1, maxX - minX + padding * 2),
    height: Math.max(1, maxY - minY + padding * 2)
  };
}

function rackBoundsWithPatchPanels(bounds, patchPanels = []) {
  const panels = Array.isArray(patchPanels) ? patchPanels : [];
  if (!panels.length) return bounds;
  const rects = panels.map(panel => ({
    x: Number(panel?.x) || 0,
    y: Number(panel?.y) || 0,
    width: 120,
    height: rackPatchPanelVisualHeight(panel)
  }));
  const minX = Math.min(...(bounds ? [bounds.x, ...rects.map(rect => rect.x - 34)] : rects.map(rect => rect.x - 34)));
  const minY = Math.min(...(bounds ? [bounds.y, ...rects.map(rect => rect.y - 34)] : rects.map(rect => rect.y - 34)));
  const maxX = Math.max(...(bounds ? [bounds.x + bounds.width, ...rects.map(rect => rect.x + rect.width + 34)] : rects.map(rect => rect.x + rect.width + 34)));
  const maxY = Math.max(...(bounds ? [bounds.y + bounds.height, ...rects.map(rect => rect.y + rect.height + 34)] : rects.map(rect => rect.y + rect.height + 34)));
  return { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
}

function finiteBounds(bounds) {
  return Boolean(bounds)
    && Number.isFinite(Number(bounds.x))
    && Number.isFinite(Number(bounds.y))
    && Number.isFinite(Number(bounds.width))
    && Number.isFinite(Number(bounds.height))
    && Number(bounds.width) > 0
    && Number(bounds.height) > 0;
}

function uniqueItems(items = []) {
  return [...new Set(items)];
}
