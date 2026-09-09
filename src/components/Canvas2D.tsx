import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import {
  Point,
  Wall,
  Opening,
  Furniture,
  DimensionItem,
  RoomTag,
  Layer,
  ToolMode,
  SnapConfig,
  SnapResult,
  SnappingGuide,
  UnitType,
  UnitDisplay,
  Viewport,
  DynamicMeasurement,
  SelectionItem,
  SelectableType,
  BoundingBox,
  DimensionStyleConfig,
  DEFAULT_DIMENSION_STYLE,
} from '../types';
import {
  dist,
  formatMeasurement,
  formatRoomArea,
  parseMeasurementInput,
  snapToGrid,
  snapToOrtho,
  getWallSnapPoint,
  closestPointOnSegment,
  calculateDynamicDimensions,
  getWallPolygon,
  checkClearanceConflict,
  getSelectionBoundingBox,
  isItemInMarquee,
} from '../utils/geometry';
import {
  computeArchitecturalSnap,
  updateWallVertexWithConnections,
  moveWallWithConnections,
  createRectangleRoomFromPoints,
  getRoomBoundingBox,
  resizeRoomByHandle,
  RoomHandleType,
  RoomBoundingBox,
  resizeRectangleRoom,
  syncOpeningsWithWalls,
} from '../utils/geometryEngine';
import { FurnitureSymbol, OpeningSymbol } from './ArchitecturalSymbols';
import { Check, X, CornerDownLeft, Maximize2 } from 'lucide-react';

interface Canvas2DProps {
  walls: Wall[];
  openings: Opening[];
  furniture: Furniture[];
  dimensions: DimensionItem[];
  rooms: RoomTag[];
  layers: Layer[];
  toolMode: ToolMode;
  snapConfig: SnapConfig;
  units: UnitType;
  unitDisplay?: UnitDisplay;
  selectedId: string | null;
  selectedType: SelectableType | null;
  selectedItems?: SelectionItem[];
  onSelect: (
    id: string | null,
    type: SelectableType | null,
    mode?: 'replace' | 'toggle' | 'add'
  ) => void;
  onSelectItems?: (items: SelectionItem[]) => void;
  onDuplicateSelected?: (offset?: Point) => SelectionItem[] | void;
  onDragStart?: () => void;
  onBatchUpdate?: (
    data: {
      walls?: Wall[];
      openings?: Opening[];
      furniture?: Furniture[];
      dimensions?: DimensionItem[];
      rooms?: RoomTag[];
    },
    commit?: boolean
  ) => void;
  onCommitHistory?: () => void;
  onUpdateWall: (wall: Wall) => void;
  onAddWall: (wall: Wall) => void;
  onUpdateOpening: (opening: Opening) => void;
  onAddOpening: (opening: Opening) => void;
  onUpdateFurniture: (furniture: Furniture) => void;
  onAddFurniture: (furniture: Furniture) => void;
  onAddDimension: (dim: DimensionItem) => void;
  onUpdateDimension?: (dim: DimensionItem) => void;
  onAddRoomTag: (room: RoomTag) => void;
  onUpdateRoomTag?: (room: RoomTag) => void;
  onBatchCreateRoom?: (walls: Wall[], room: RoomTag) => void;
  activeLayerId: string;
  pendingFurnitureType: Furniture | null;
  pendingOpeningType: Opening | null;
  dimensionStyle?: DimensionStyleConfig;
  viewport: Viewport;
  onViewportChange: (vp: Viewport) => void;
  cursorWorldPos: Point;
  onCursorWorldChange: (pt: Point) => void;
}

interface ActiveDragState {
  mode: 'selection-group' | 'wall-start' | 'wall-end';
  startScreen: Point;
  initialMouseWorld: Point;
  hasMoved: boolean;
  isAltDuplicate: boolean;
  hasDuplicated: boolean;
  items: SelectionItem[];
  snapshotWalls: { id: string; start: Point; end: Point }[];
  snapshotAllWalls: Wall[];
  snapshotFurniture: { id: string; position: Point }[];
  snapshotOpenings: { id: string; position: Point }[];
  snapshotDimensions: { id: string; p1: Point; p2: Point }[];
  snapshotRooms: { id: string; position: Point }[];
  wallHandleId?: string;
  wallHandleOriginalPos?: Point;
}

export const Canvas2D: React.FC<Canvas2DProps> = ({
  walls,
  openings,
  furniture,
  dimensions,
  rooms,
  layers,
  toolMode,
  snapConfig,
  units,
  unitDisplay = 'cm' as UnitDisplay,
  selectedId,
  selectedType,
  selectedItems,
  onSelect,
  onSelectItems,
  onDuplicateSelected,
  onDragStart,
  onBatchUpdate,
  onCommitHistory,
  onUpdateWall,
  onAddWall,
  onUpdateOpening,
  onAddOpening,
  onUpdateFurniture,
  onAddFurniture,
  onAddDimension,
  onAddRoomTag,
  onUpdateRoomTag,
  onBatchCreateRoom,
  activeLayerId,
  pendingFurnitureType,
  pendingOpeningType,
  dimensionStyle,
  viewport,
  onViewportChange,
  cursorWorldPos,
  onCursorWorldChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // 1. Space Bar Pan Mode Tracking
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Point>({ x: 0, y: 0 });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if (e.code === 'Space' && !e.repeat) {
        setIsSpaceHeld(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpaceHeld(false);
      }
    };

    const handleBlur = () => {
      setIsSpaceHeld(false);
      setIsPanning(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // 2. Multi-Selection Set Mapping
  const effectiveSelectedItems: SelectionItem[] = useMemo(() => {
    // If present in any mode other than 'select', no items are selected on the canvas
    if (toolMode !== 'select') return [];
    if (selectedItems && selectedItems.length > 0) return selectedItems;
    if (selectedId && selectedType) return [{ id: selectedId, type: selectedType }];
    return [];
  }, [toolMode, selectedItems, selectedId, selectedType]);

  const selectedIds = useMemo(
    () => new Set(effectiveSelectedItems.map((s) => s.id)),
    [effectiveSelectedItems]
  );

  // 3. Selection Bounding Box
  const selectionBounds = useMemo(() => {
    if (effectiveSelectedItems.length === 0) return null;
    return getSelectionBoundingBox(effectiveSelectedItems, {
      walls,
      openings,
      furniture,
      dimensions,
      rooms,
    });
  }, [effectiveSelectedItems, walls, openings, furniture, dimensions, rooms]);

  // 4. Marquee Selection State
  const [marquee, setMarquee] = useState<{
    startWorld: Point;
    currentWorld: Point;
    isShift: boolean;
    baseItems: SelectionItem[];
  } | null>(null);

  // 5. Active Drag State (Single item, multi-group, or wall handles)
  const [activeDrag, setActiveDrag] = useState<ActiveDragState | null>(null);

  // 6. Wall Drawing & Dimension Drawing State
  const [wallStartPoint, setWallStartPoint] = useState<Point | null>(null);
  const [dimensionStartPoint, setDimensionStartPoint] = useState<Point | null>(null);

  // 7. Architectural Snapping State & Alignment Guide Lines
  const [snapResult, setSnapResult] = useState<SnapResult | null>(null);

  // 8. Live Room Creation State (Drag-to-draw & dynamic HUD)
  const [roomCreation, setRoomCreation] = useState<{
    startPoint: Point;
    currentPoint: Point;
    isDragging: boolean;
    widthCm: number;
    lengthCm: number;
    inputWidthStr: string;
    inputLengthStr: string;
  } | null>(null);

  // 9. Existing Room Handle Drag State (Interactive 8-handle resizing)
  const [roomHandleDrag, setRoomHandleDrag] = useState<{
    roomId: string;
    handle: RoomHandleType;
    startMouse: Point;
    originalRoom: RoomTag;
    originalWalls: Wall[];
    originalBounds: RoomBoundingBox;
  } | null>(null);

  // 10. Live Resize Dimension Readout Badge ("4.25 m → 4.50 m")
  const [liveResizeBadge, setLiveResizeBadge] = useState<{
    position: Point;
    originalMeasurement: string;
    currentMeasurement: string;
    width: number;
    length: number;
    area: number;
  } | null>(null);

  // 11. On-canvas quick dimension editor for selected room
  const [selectedRoomDimInput, setSelectedRoomDimInput] = useState<{
    roomId: string;
    widthStr: string;
    lengthStr: string;
  } | null>(null);

  // Reset tool-specific states on tool change
  useEffect(() => {
    if (toolMode !== 'room') {
      setRoomCreation(null);
    }
    if (toolMode !== 'wall') {
      setWallStartPoint(null);
    }
    if (toolMode !== 'dimension') {
      setDimensionStartPoint(null);
    }
  }, [toolMode]);

  // Dimension formatting helpers
  const formatDimForInput = useCallback(
    (cm: number, disp: UnitDisplay = 'cm'): string => {
      if (disp === 'mm') return String(Math.round(cm * 10));
      if (disp === 'm') return (cm / 100).toFixed(2);
      if (disp === 'ft_in') {
        const totalInches = cm / 2.54;
        const feet = Math.floor(totalInches / 12);
        const inches = Math.round(totalInches % 12);
        return inches > 0 ? `${feet}' ${inches}"` : `${feet}'`;
      }
      return String(Math.round(cm));
    },
    []
  );

  const formatAreaText = useCallback(
    (widthCm: number, lengthCm: number, u: UnitType = units): string => {
      const sqM = (Math.max(0, widthCm) / 100) * (Math.max(0, lengthCm) / 100);
      if (u === 'imperial') {
        const sqFt = sqM * 10.7639;
        return `${sqFt.toFixed(2)} sq ft`;
      }
      return `${sqM.toFixed(2)} m²`;
    },
    [units]
  );

  // Layer visibility lookup
  const layerMap = useMemo(() => {
    const map = new Map<string, Layer>();
    layers.forEach((l) => map.set(l.id, l));
    return map;
  }, [layers]);

  const isLayerVisible = useCallback(
    (layerId: string) => {
      const l = layerMap.get(layerId);
      return l ? l.visible : true;
    },
    [layerMap]
  );

  // Coordinate Conversion Helpers
  const screenToWorld = useCallback(
    (screenX: number, screenY: number): Point => {
      if (!containerRef.current) return { x: 0, y: 0 };
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = screenX - rect.left;
      const clientY = screenY - rect.top;

      return {
        x: (clientX - viewport.x) / viewport.zoom,
        y: (clientY - viewport.y) / viewport.zoom,
      };
    },
    [viewport]
  );

  const worldToScreen = useCallback(
    (worldX: number, worldY: number): Point => {
      return {
        x: worldX * viewport.zoom + viewport.x,
        y: worldY * viewport.zoom + viewport.y,
      };
    },
    [viewport]
  );

  // Selected room inspection & numerical editing sync
  const selectedRoom = useMemo(() => {
    if (effectiveSelectedItems.length === 1 && effectiveSelectedItems[0].type === 'room') {
      return rooms.find((r) => r.id === effectiveSelectedItems[0].id) || null;
    }
    if (selectedType === 'room' && selectedId) {
      return rooms.find((r) => r.id === selectedId) || null;
    }
    return null;
  }, [effectiveSelectedItems, selectedType, selectedId, rooms]);

  useEffect(() => {
    if (selectedRoom) {
      const b = getRoomBoundingBox(selectedRoom, walls);
      setSelectedRoomDimInput({
        roomId: selectedRoom.id,
        widthStr: formatDimForInput(b.width, unitDisplay),
        lengthStr: formatDimForInput(b.length, unitDisplay),
      });
    } else {
      setSelectedRoomDimInput(null);
    }
  }, [selectedRoom?.id, unitDisplay, formatDimForInput, walls]);

  const handleApplySelectedRoomDimensions = useCallback(
    (wStr: string, lStr: string) => {
      if (!selectedRoom) return;
      const wCm = parseMeasurementInput(wStr, units, unitDisplay);
      const lCm = parseMeasurementInput(lStr, units, unitDisplay);
      if (!wCm || !lCm || wCm <= 10 || lCm <= 10) return;

      const { updatedWalls, updatedRoom } = resizeRectangleRoom(walls, selectedRoom, wCm, lCm);
      const updatedOpenings = syncOpeningsWithWalls(openings, updatedWalls);

      onBatchUpdate?.(
        {
          walls: updatedWalls,
          rooms: rooms.map((r) => (r.id === updatedRoom.id ? updatedRoom : r)),
          openings: updatedOpenings,
        },
        true
      );
    },
    [selectedRoom, walls, openings, rooms, units, unitDisplay, onBatchUpdate]
  );

  const startRoomHandleDrag = (
    room: RoomTag,
    handle: RoomHandleType,
    e: React.MouseEvent
  ) => {
    if (isSpaceHeld || e.button !== 0 || toolMode !== 'select') return;
    e.stopPropagation();

    onDragStart?.();

    const raw = screenToWorld(e.clientX, e.clientY);
    const bounds = getRoomBoundingBox(room, walls);

    let initialOrigMeasurement = '';
    if (handle === 'top' || handle === 'bottom') {
      initialOrigMeasurement = formatMeasurement(bounds.length, units, unitDisplay);
    } else if (handle === 'left' || handle === 'right') {
      initialOrigMeasurement = formatMeasurement(bounds.width, units, unitDisplay);
    } else {
      initialOrigMeasurement = `${formatMeasurement(bounds.width, units, unitDisplay)} × ${formatMeasurement(bounds.length, units, unitDisplay)}`;
    }

    setRoomHandleDrag({
      roomId: room.id,
      handle,
      startMouse: raw,
      originalRoom: { ...room },
      originalWalls: walls.map((w) => ({ ...w, start: { ...w.start }, end: { ...w.end } })),
      originalBounds: bounds,
    });

    setLiveResizeBadge({
      position: raw,
      originalMeasurement: initialOrigMeasurement,
      currentMeasurement: initialOrigMeasurement,
      width: bounds.width,
      length: bounds.length,
      area: room.areaSqMeters || (bounds.width * bounds.length) / 10000,
    });
  };

  const handleWidthInputChange = (valStr: string) => {
    if (!roomCreation) return;
    const parsed = parseMeasurementInput(valStr, units, unitDisplay);
    if (parsed !== null && parsed > 5) {
      const signX = Math.sign(roomCreation.currentPoint.x - roomCreation.startPoint.x) || 1;
      const newX = roomCreation.startPoint.x + signX * parsed;
      setRoomCreation({
        ...roomCreation,
        inputWidthStr: valStr,
        widthCm: parsed,
        currentPoint: { ...roomCreation.currentPoint, x: newX },
      });
    } else {
      setRoomCreation({
        ...roomCreation,
        inputWidthStr: valStr,
      });
    }
  };

  const handleLengthInputChange = (valStr: string) => {
    if (!roomCreation) return;
    const parsed = parseMeasurementInput(valStr, units, unitDisplay);
    if (parsed !== null && parsed > 5) {
      const signY = Math.sign(roomCreation.currentPoint.y - roomCreation.startPoint.y) || 1;
      const newY = roomCreation.startPoint.y + signY * parsed;
      setRoomCreation({
        ...roomCreation,
        inputLengthStr: valStr,
        lengthCm: parsed,
        currentPoint: { ...roomCreation.currentPoint, y: newY },
      });
    } else {
      setRoomCreation({
        ...roomCreation,
        inputLengthStr: valStr,
      });
    }
  };

  const handleCommitRoomCreation = () => {
    if (!roomCreation) return;
    const w = roomCreation.widthCm || 400;
    const l = roomCreation.lengthCm || 400;
    const signX = Math.sign(roomCreation.currentPoint.x - roomCreation.startPoint.x) || 1;
    const signY = Math.sign(roomCreation.currentPoint.y - roomCreation.startPoint.y) || 1;
    const pt2 = {
      x: roomCreation.startPoint.x + signX * w,
      y: roomCreation.startPoint.y + signY * l,
    };
    const { walls: newWalls, room: newRoom } = createRectangleRoomFromPoints(
      roomCreation.startPoint,
      pt2,
      activeLayerId || 'walls',
      15,
      'Room'
    );
    if (onBatchCreateRoom) {
      onBatchCreateRoom(newWalls, newRoom);
    } else {
      newWalls.forEach((nw) => onAddWall(nw));
      onAddRoomTag(newRoom);
    }
    onSelect(newRoom.id, 'room');
    setRoomCreation(null);
  };

  const handleHudKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCommitRoomCreation();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setRoomCreation(null);
    }
  };

  // Centralized Architectural Snap Calculator
  const snapPoint = useCallback(
    (rawWorld: Point, referencePoint?: Point | null, excludeWallId?: string): Point => {
      const snap = computeArchitecturalSnap(
        rawWorld,
        walls,
        snapConfig,
        referencePoint,
        excludeWallId,
        viewport.zoom
      );
      if (snap.snapped) {
        setSnapResult(snap);
        return snap.point;
      }
      setSnapResult(null);
      return rawWorld;
    },
    [snapConfig, walls, viewport.zoom]
  );

  // Dynamic dimension lines for single selected furniture
  const dynamicMeasurements = useMemo<DynamicMeasurement[]>(() => {
    if (!isLayerVisible('dimensions')) return [];

    if (effectiveSelectedItems.length === 1 && effectiveSelectedItems[0].type === 'furniture') {
      const item = furniture.find((f) => f.id === effectiveSelectedItems[0].id);
      if (item) {
        return calculateDynamicDimensions(
          item.position,
          { width: item.width, depth: item.depth, rotation: item.rotation },
          walls,
          units,
          unitDisplay
        );
      }
    }

    return [];
  }, [
    effectiveSelectedItems,
    furniture,
    walls,
    units,
    unitDisplay,
    isLayerVisible,
  ]);

  // Smooth Mouse Wheel Zoom toward current cursor position
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Trackpad horizontal scroll with Shift
    if (e.shiftKey && !e.ctrlKey) {
      onViewportChange({
        ...viewport,
        x: viewport.x - e.deltaY,
      });
      return;
    }

    const delta = Math.max(Math.min(e.deltaY, 80), -80);
    const zoomFactor = Math.exp(-delta * 0.0025);
    const newZoom = Math.min(Math.max(viewport.zoom * zoomFactor, 0.15), 5.0);

    if (Math.abs(newZoom - viewport.zoom) < 0.0001) return;

    const newX = mouseX - (mouseX - viewport.x) * (newZoom / viewport.zoom);
    const newY = mouseY - (mouseY - viewport.y) * (newZoom / viewport.zoom);

    onViewportChange({
      x: newX,
      y: newY,
      zoom: newZoom,
    });
  };

  // Helper to start dragging a group of items
  const startGroupDrag = (items: SelectionItem[], e: React.MouseEvent) => {
    onDragStart?.();
    const raw = screenToWorld(e.clientX, e.clientY);
    const snapped = snapPoint(raw);
    const itemIds = new Set(items.map((it) => it.id));

    const snapW = walls
      .filter((w) => itemIds.has(w.id))
      .map((w) => ({ id: w.id, start: { ...w.start }, end: { ...w.end } }));
    const snapAllW = walls.map((w) => ({ ...w, start: { ...w.start }, end: { ...w.end } }));
    const snapF = furniture
      .filter((f) => itemIds.has(f.id))
      .map((f) => ({ id: f.id, position: { ...f.position } }));
    const snapO = openings
      .filter((o) => itemIds.has(o.id))
      .map((o) => ({ id: o.id, position: { ...o.position } }));
    const snapD = dimensions
      .filter((d) => itemIds.has(d.id))
      .map((d) => ({ id: d.id, p1: { ...d.p1 }, p2: { ...d.p2 } }));
    const snapR = rooms
      .filter((r) => itemIds.has(r.id))
      .map((r) => ({ id: r.id, position: { ...r.position } }));

    setActiveDrag({
      mode: 'selection-group',
      startScreen: { x: e.clientX, y: e.clientY },
      initialMouseWorld: snapped,
      hasMoved: false,
      isAltDuplicate: e.altKey,
      hasDuplicated: false,
      items,
      snapshotWalls: snapW,
      snapshotAllWalls: snapAllW,
      snapshotFurniture: snapF,
      snapshotOpenings: snapO,
      snapshotDimensions: snapD,
      snapshotRooms: snapR,
    });
  };

  // Mouse Down on an individual item (wall body, furniture, opening, etc.)
  const handleItemMouseDown = (
    e: React.MouseEvent,
    id: string,
    type: SelectableType
  ) => {
    // If holding space or middle click, allow pan
    if (isSpaceHeld || e.button !== 0) return;

    // CRITICAL FIX: If present in ANY mode other than 'select' (e.g. wall, door, window, dimension, pan, room-tag),
    // selection MUST NOT happen!
    // Do NOT stop propagation, do NOT select, and do NOT drag.
    // Let the event bubble to handleMouseDown on the canvas so wall drawing, opening insertion, etc. proceed seamlessly!
    if (toolMode !== 'select') {
      return;
    }

    e.stopPropagation();

    let targetSelection: SelectionItem[];

    if (e.shiftKey) {
      // Shift + click: Toggle item in selection
      const exists = effectiveSelectedItems.some((s) => s.id === id);
      if (exists) {
        targetSelection = effectiveSelectedItems.filter((s) => s.id !== id);
        onSelect(id, type, 'toggle');
      } else {
        targetSelection = [...effectiveSelectedItems, { id, type }];
        onSelect(id, type, 'add');
      }
    } else {
      // Normal click: If clicked item is already in selection, keep current multi-selection so they drag together
      const alreadySelected = effectiveSelectedItems.some((s) => s.id === id);
      if (alreadySelected) {
        targetSelection = effectiveSelectedItems;
      } else {
        targetSelection = [{ id, type }];
        onSelect(id, type, 'replace');
      }
    }

    startGroupDrag(targetSelection, e);
  };

  // Wall endpoint handle drag
  const startWallHandleDrag = (
    wallId: string,
    handleType: 'wall-start' | 'wall-end',
    originalPos: Point,
    e: React.MouseEvent
  ) => {
    if (isSpaceHeld || e.button !== 0 || toolMode !== 'select') return;
    e.stopPropagation();

    onDragStart?.();

    const raw = screenToWorld(e.clientX, e.clientY);
    const snapAllW = walls.map((w) => ({ ...w, start: { ...w.start }, end: { ...w.end } }));
    const targetWall = walls.find((w) => w.id === wallId);
    const otherEnd = targetWall ? (handleType === 'wall-start' ? targetWall.end : targetWall.start) : null;
    const snapped = snapPoint(raw, otherEnd, wallId);

    setActiveDrag({
      mode: handleType,
      startScreen: { x: e.clientX, y: e.clientY },
      initialMouseWorld: snapped,
      hasMoved: false,
      isAltDuplicate: false,
      hasDuplicated: false,
      items: [{ id: wallId, type: 'wall' }],
      snapshotWalls: [],
      snapshotAllWalls: snapAllW,
      snapshotFurniture: [],
      snapshotOpenings: [],
      snapshotDimensions: [],
      snapshotRooms: [],
      wallHandleId: wallId,
      wallHandleOriginalPos: { ...originalPos },
    });
  };

  // Mouse Move Event
  const handleMouseMove = (e: React.MouseEvent) => {
    // 1. Pan handling
    if (isPanning) {
      const dx = e.clientX - panStart.x;
      const dy = e.clientY - panStart.y;
      onViewportChange({
        ...viewport,
        x: viewport.x + dx,
        y: viewport.y + dy,
      });
      setPanStart({ x: e.clientX, y: e.clientY });
      return;
    }

    // 2. Cursor world position calculation with snapping
    const rawWorld = screenToWorld(e.clientX, e.clientY);
    const excludeWall =
      activeDrag && (activeDrag.mode === 'wall-start' || activeDrag.mode === 'wall-end')
        ? activeDrag.wallHandleId
        : undefined;
    const refPoint =
      activeDrag && activeDrag.wallHandleId && activeDrag.mode === 'wall-start'
        ? walls.find((w) => w.id === activeDrag.wallHandleId)?.end
        : activeDrag && activeDrag.wallHandleId && activeDrag.mode === 'wall-end'
        ? walls.find((w) => w.id === activeDrag.wallHandleId)?.start
        : wallStartPoint || dimensionStartPoint;
    const snapped = snapPoint(rawWorld, refPoint, excludeWall);
    onCursorWorldChange(snapped);

    // 2.5 Room Handle Dragging (Live architectural resizing of existing rooms)
    if (roomHandleDrag) {
      const target = snapPoint(rawWorld);
      const { updatedWalls, updatedRoom, newWidth, newLength } = resizeRoomByHandle(
        roomHandleDrag.originalWalls,
        roomHandleDrag.originalRoom,
        roomHandleDrag.handle,
        target
      );

      const updatedOpenings = syncOpeningsWithWalls(openings, updatedWalls);

      onBatchUpdate?.({
        walls: updatedWalls,
        rooms: rooms.map((r) => (r.id === updatedRoom.id ? updatedRoom : r)),
        openings: updatedOpenings,
      });

      let currentMeasurementStr = '';
      if (roomHandleDrag.handle === 'top' || roomHandleDrag.handle === 'bottom') {
        currentMeasurementStr = formatMeasurement(newLength, units, unitDisplay);
      } else if (roomHandleDrag.handle === 'left' || roomHandleDrag.handle === 'right') {
        currentMeasurementStr = formatMeasurement(newWidth, units, unitDisplay);
      } else {
        currentMeasurementStr = `${formatMeasurement(newWidth, units, unitDisplay)} × ${formatMeasurement(newLength, units, unitDisplay)}`;
      }

      setLiveResizeBadge((prev) => ({
        position: target,
        originalMeasurement: prev?.originalMeasurement || currentMeasurementStr,
        currentMeasurement: currentMeasurementStr,
        width: newWidth,
        length: newLength,
        area: updatedRoom.areaSqMeters || (newWidth * newLength) / 10000,
      }));
      return;
    }

    // 2.6 Room Creation Dragging (Drag to draw with live dimensions and area)
    if (roomCreation && roomCreation.isDragging) {
      let target = snapPoint(rawWorld, roomCreation.startPoint);
      if (e.shiftKey) {
        const dx = target.x - roomCreation.startPoint.x;
        const dy = target.y - roomCreation.startPoint.y;
        const signX = Math.sign(dx) || 1;
        const signY = Math.sign(dy) || 1;
        const maxSide = Math.max(Math.abs(dx), Math.abs(dy));
        target = {
          x: roomCreation.startPoint.x + signX * maxSide,
          y: roomCreation.startPoint.y + signY * maxSide,
        };
      }
      const wCm = Math.abs(target.x - roomCreation.startPoint.x);
      const lCm = Math.abs(target.y - roomCreation.startPoint.y);

      setRoomCreation((prev) =>
        prev
          ? {
              ...prev,
              currentPoint: target,
              widthCm: wCm,
              lengthCm: lCm,
              inputWidthStr: formatDimForInput(wCm, unitDisplay),
              inputLengthStr: formatDimForInput(lCm, unitDisplay),
            }
          : null
      );
      return;
    }

    // 3. Marquee Selection Dragging
    if (marquee) {
      const currentWorld = rawWorld;
      setMarquee((prev) => (prev ? { ...prev, currentWorld } : null));

      const minX = Math.min(marquee.startWorld.x, currentWorld.x);
      const minY = Math.min(marquee.startWorld.y, currentWorld.y);
      const maxX = Math.max(marquee.startWorld.x, currentWorld.x);
      const maxY = Math.max(marquee.startWorld.y, currentWorld.y);

      const box: BoundingBox = {
        minX,
        minY,
        maxX,
        maxY,
        width: maxX - minX,
        height: maxY - minY,
      };

      const visibleLayerIds = new Set(
        layers.filter((l) => l.visible && !l.locked).map((l) => l.id)
      );

      const matched: SelectionItem[] = [];

      walls.forEach((w) => {
        if (visibleLayerIds.has(w.layerId) && isItemInMarquee({ type: 'wall', data: w }, box)) {
          matched.push({ id: w.id, type: 'wall' });
        }
      });

      openings.forEach((o) => {
        if (visibleLayerIds.has(o.layerId) && isItemInMarquee({ type: 'opening', data: o }, box)) {
          matched.push({ id: o.id, type: 'opening' });
        }
      });

      furniture.forEach((f) => {
        if (visibleLayerIds.has(f.layerId) && isItemInMarquee({ type: 'furniture', data: f }, box)) {
          matched.push({ id: f.id, type: 'furniture' });
        }
      });

      dimensions.forEach((d) => {
        if (visibleLayerIds.has(d.layerId) && isItemInMarquee({ type: 'dimension', data: d }, box)) {
          matched.push({ id: d.id, type: 'dimension' });
        }
      });

      rooms.forEach((r) => {
        if (visibleLayerIds.has(r.layerId) && isItemInMarquee({ type: 'room', data: r }, box)) {
          matched.push({ id: r.id, type: 'room' });
        }
      });

      if (marquee.isShift) {
        const existingIds = new Set(matched.map((m) => m.id));
        marquee.baseItems.forEach((b) => {
          if (!existingIds.has(b.id)) matched.push(b);
        });
      }

      onSelectItems?.(matched);
      return;
    }

    // 4. Object or Multi-Selection Dragging
    if (activeDrag) {
      const screenDist = Math.hypot(
        e.clientX - activeDrag.startScreen.x,
        e.clientY - activeDrag.startScreen.y
      );

      let currentDrag = activeDrag;

      // Handle Alt/Option + Drag Duplication
      if (screenDist > 3 && currentDrag.isAltDuplicate && !currentDrag.hasDuplicated) {
        if (onDuplicateSelected) {
          const duplicated = onDuplicateSelected({ x: 0, y: 0 });
          if (duplicated && duplicated.length > 0) {
            const dupIds = new Set(duplicated.map((d) => d.id));
            const snapW = walls
              .filter((w) => dupIds.has(w.id))
              .map((w) => ({ id: w.id, start: { ...w.start }, end: { ...w.end } }));
            const snapF = furniture
              .filter((f) => dupIds.has(f.id))
              .map((f) => ({ id: f.id, position: { ...f.position } }));
            const snapO = openings
              .filter((o) => dupIds.has(o.id))
              .map((o) => ({ id: o.id, position: { ...o.position } }));
            const snapD = dimensions
              .filter((d) => dupIds.has(d.id))
              .map((d) => ({ id: d.id, p1: { ...d.p1 }, p2: { ...d.p2 } }));
            const snapR = rooms
              .filter((r) => dupIds.has(r.id))
              .map((r) => ({ id: r.id, position: { ...r.position } }));

            const snapAllW = walls.map((w) => ({ ...w, start: { ...w.start }, end: { ...w.end } }));
            currentDrag = {
              ...currentDrag,
              hasDuplicated: true,
              hasMoved: true,
              items: duplicated,
              snapshotWalls: snapW,
              snapshotAllWalls: snapAllW,
              snapshotFurniture: snapF,
              snapshotOpenings: snapO,
              snapshotDimensions: snapD,
              snapshotRooms: snapR,
            };
            setActiveDrag(currentDrag);
          }
        }
      } else if (screenDist > 3 && !currentDrag.hasMoved) {
        currentDrag = { ...currentDrag, hasMoved: true };
        setActiveDrag(currentDrag);
      }

      const dx = snapped.x - currentDrag.initialMouseWorld.x;
      const dy = snapped.y - currentDrag.initialMouseWorld.y;

      if (currentDrag.mode === 'selection-group') {
        // Single wall drag maintains architectural connections
        if (currentDrag.items.length === 1 && currentDrag.items[0].type === 'wall') {
          const singleWallId = currentDrag.items[0].id;
          const baseWalls =
            currentDrag.snapshotAllWalls && currentDrag.snapshotAllWalls.length > 0
              ? currentDrag.snapshotAllWalls
              : walls;
          const updatedWalls = moveWallWithConnections(baseWalls, singleWallId, { x: dx, y: dy });

          // Also translate any openings hosted on this wall
          const updatedOpenings = currentDrag.snapshotOpenings.map((so) => {
            const o = openings.find((item) => item.id === so.id);
            return {
              ...(o || ({} as Opening)),
              id: so.id,
              position: { x: so.position.x + dx, y: so.position.y + dy },
            } as Opening;
          });

          if (onBatchUpdate) {
            onBatchUpdate({
              walls: updatedWalls,
              openings: updatedOpenings.length > 0 ? updatedOpenings : undefined,
            });
          }
        } else {
          // Multi-item group transformation
          const updatedWalls = currentDrag.snapshotWalls.map((sw) => {
            const wall = walls.find((w) => w.id === sw.id);
            return {
              ...(wall || ({} as Wall)),
              id: sw.id,
              start: { x: sw.start.x + dx, y: sw.start.y + dy },
              end: { x: sw.end.x + dx, y: sw.end.y + dy },
            } as Wall;
          });

          const updatedFurniture = currentDrag.snapshotFurniture.map((sf) => {
            const f = furniture.find((item) => item.id === sf.id);
            return {
              ...(f || ({} as Furniture)),
              id: sf.id,
              position: { x: sf.position.x + dx, y: sf.position.y + dy },
            } as Furniture;
          });

          const updatedOpenings = currentDrag.snapshotOpenings.map((so) => {
            const o = openings.find((item) => item.id === so.id);
            return {
              ...(o || ({} as Opening)),
              id: so.id,
              position: { x: so.position.x + dx, y: so.position.y + dy },
            } as Opening;
          });

          const updatedDimensions = currentDrag.snapshotDimensions.map((sd) => {
            const d = dimensions.find((item) => item.id === sd.id);
            return {
              ...(d || ({} as DimensionItem)),
              id: sd.id,
              p1: { x: sd.p1.x + dx, y: sd.p1.y + dy },
              p2: { x: sd.p2.x + dx, y: sd.p2.y + dy },
            } as DimensionItem;
          });

          const updatedRooms = currentDrag.snapshotRooms.map((sr) => {
            const r = rooms.find((item) => item.id === sr.id);
            return {
              ...(r || ({} as RoomTag)),
              id: sr.id,
              position: { x: sr.position.x + dx, y: sr.position.y + dy },
            } as RoomTag;
          });

          if (onBatchUpdate) {
            onBatchUpdate({
              walls: updatedWalls,
              furniture: updatedFurniture,
              openings: updatedOpenings,
              dimensions: updatedDimensions,
              rooms: updatedRooms,
            });
          }
        }
      } else if (currentDrag.mode === 'wall-start' && currentDrag.wallHandleId) {
        // Vertex drag with connected corner preservation
        const baseWalls =
          currentDrag.snapshotAllWalls && currentDrag.snapshotAllWalls.length > 0
            ? currentDrag.snapshotAllWalls
            : walls;
        const updatedWalls = updateWallVertexWithConnections(
          baseWalls,
          currentDrag.wallHandleId,
          'start',
          snapped
        );
        if (onBatchUpdate) {
          onBatchUpdate({ walls: updatedWalls });
        } else {
          const wall = updatedWalls.find((w) => w.id === currentDrag.wallHandleId);
          if (wall) onUpdateWall(wall);
        }
      } else if (currentDrag.mode === 'wall-end' && currentDrag.wallHandleId) {
        // Vertex drag with connected corner preservation
        const baseWalls =
          currentDrag.snapshotAllWalls && currentDrag.snapshotAllWalls.length > 0
            ? currentDrag.snapshotAllWalls
            : walls;
        const updatedWalls = updateWallVertexWithConnections(
          baseWalls,
          currentDrag.wallHandleId,
          'end',
          snapped
        );
        if (onBatchUpdate) {
          onBatchUpdate({ walls: updatedWalls });
        } else {
          const wall = updatedWalls.find((w) => w.id === currentDrag.wallHandleId);
          if (wall) onUpdateWall(wall);
        }
      }
    }
  };

  // Mouse Down Event on Empty Canvas or Canvas root
  const handleMouseDown = (e: React.MouseEvent) => {
    // 1. Space + Drag or Middle Click -> Pan Workspace
    if (e.button === 1 || toolMode === 'pan' || isSpaceHeld) {
      setIsPanning(true);
      setPanStart({ x: e.clientX, y: e.clientY });
      return;
    }

    if (e.button !== 0) return;

    const rawWorld = screenToWorld(e.clientX, e.clientY);
    const currentSnapped = snapPoint(rawWorld, wallStartPoint || dimensionStartPoint);

    // TOOL: DRAW ROOM (Drag to draw with live dimensions)
    if (toolMode === 'room') {
      const startPt = currentSnapped;
      setRoomCreation({
        startPoint: startPt,
        currentPoint: startPt,
        isDragging: true,
        widthCm: 0,
        lengthCm: 0,
        inputWidthStr: '0',
        inputLengthStr: '0',
      });
      return;
    }

    // TOOL: DRAW WALL
    if (toolMode === 'wall') {
      if (!wallStartPoint) {
        setWallStartPoint(currentSnapped);
      } else {
        if (dist(wallStartPoint, currentSnapped) > 20) {
          const newWall: Wall = {
            id: `w_${Date.now()}`,
            start: wallStartPoint,
            end: currentSnapped,
            thickness: 15,
            layerId: activeLayerId || 'walls',
          };
          onAddWall(newWall);
          setWallStartPoint(currentSnapped);
        }
      }
      return;
    }

    // TOOL: PLACE FURNITURE
    if (toolMode === 'furniture' && pendingFurnitureType) {
      const newFurn: Furniture = {
        ...pendingFurnitureType,
        id: `furn_${Date.now()}`,
        position: currentSnapped,
        layerId: activeLayerId || 'furniture',
      };
      onAddFurniture(newFurn);
      onSelect(newFurn.id, 'furniture');
      return;
    }

    // TOOL: PLACE DOOR / WINDOW
    if ((toolMode === 'door' || toolMode === 'window') && pendingOpeningType) {
      let placedPos = currentSnapped;
      let placedRot = 0;
      for (const w of walls) {
        const proj = closestPointOnSegment(currentSnapped, w.start, w.end);
        if (proj.distance < 40 / viewport.zoom) {
          placedPos = proj.point;
          placedRot = Math.atan2(w.end.y - w.start.y, w.end.x - w.start.x) * (180 / Math.PI);
          break;
        }
      }

      const newOp: Opening = {
        ...pendingOpeningType,
        id: `op_${Date.now()}`,
        position: placedPos,
        rotation: placedRot,
        layerId: activeLayerId || 'openings',
      };
      onAddOpening(newOp);
      onSelect(newOp.id, 'opening');
      return;
    }

    // TOOL: DIMENSION
    if (toolMode === 'dimension') {
      if (!dimensionStartPoint) {
        setDimensionStartPoint(currentSnapped);
      } else {
        const newDim: DimensionItem = {
          id: `dim_${Date.now()}`,
          p1: dimensionStartPoint,
          p2: currentSnapped,
          offset: 35,
          layerId: activeLayerId || 'dimensions',
        };
        onAddDimension(newDim);
        setDimensionStartPoint(null);
      }
      return;
    }

    // TOOL: ROOM TAG
    if (toolMode === 'room-tag') {
      const newRoom: RoomTag = {
        id: `rm_${Date.now()}`,
        name: 'New Room',
        position: currentSnapped,
        areaSqMeters: 12.0,
        layerId: activeLayerId || 'annotations',
      };
      onAddRoomTag(newRoom);
      onSelect(newRoom.id, 'room');
      return;
    }

    // TOOL: SELECT on Empty Canvas -> Start Marquee
    if (toolMode === 'select') {
      setMarquee({
        startWorld: rawWorld,
        currentWorld: rawWorld,
        isShift: e.shiftKey,
        baseItems: e.shiftKey ? [...effectiveSelectedItems] : [],
      });
    }
  };

  // Mouse Up Event
  const handleMouseUp = (e: React.MouseEvent) => {
    if (isPanning) {
      setIsPanning(false);
    }

    if (marquee) {
      const rawWorld = screenToWorld(e.clientX, e.clientY);
      const dx = Math.abs(rawWorld.x - marquee.startWorld.x);
      const dy = Math.abs(rawWorld.y - marquee.startWorld.y);

      // If user merely clicked on empty space without dragging:
      if (dx * viewport.zoom < 4 && dy * viewport.zoom < 4) {
        if (!marquee.isShift) {
          onSelect(null, null);
        }
      }
      setMarquee(null);
    }

    if (activeDrag) {
      if (activeDrag.hasMoved) {
        onCommitHistory?.();
      }
      setActiveDrag(null);
    }

    // Finalize room handle dragging
    if (roomHandleDrag) {
      onCommitHistory?.();
      setRoomHandleDrag(null);
      setLiveResizeBadge(null);
    }

    // Finalize room creation drag
    if (roomCreation && roomCreation.isDragging) {
      const w = roomCreation.widthCm;
      const l = roomCreation.lengthCm;
      if (w >= 40 && l >= 40) {
        const { walls: newWalls, room: newRoom } = createRectangleRoomFromPoints(
          roomCreation.startPoint,
          roomCreation.currentPoint,
          activeLayerId || 'walls',
          15,
          'Room'
        );
        if (onBatchCreateRoom) {
          onBatchCreateRoom(newWalls, newRoom);
        } else {
          newWalls.forEach((nw) => onAddWall(nw));
          onAddRoomTag(newRoom);
        }
        onSelect(newRoom.id, 'room');
        setRoomCreation(null);
      } else {
        // User clicked or dragged very small distance: provide a standard 400x400 cm room preview
        const defW = 400;
        const defL = 400;
        const pt2 = {
          x: roomCreation.startPoint.x + defW,
          y: roomCreation.startPoint.y + defL,
        };
        setRoomCreation({
          startPoint: roomCreation.startPoint,
          currentPoint: pt2,
          isDragging: false,
          widthCm: defW,
          lengthCm: defL,
          inputWidthStr: formatDimForInput(defW, unitDisplay),
          inputLengthStr: formatDimForInput(defL, unitDisplay),
        });
      }
      return;
    }
  };

  // Context menu (Right click): Cancel drawing segment or clear selection
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (wallStartPoint) {
      setWallStartPoint(null);
    } else if (dimensionStartPoint) {
      setDimensionStartPoint(null);
    } else {
      onSelect(null, null);
    }
  };

  // Double click: complete active wall chain
  const handleDoubleClick = (e: React.MouseEvent) => {
    if (toolMode === 'wall' && wallStartPoint) {
      setWallStartPoint(null);
    }
  };

  // Dynamic cursor style calculation
  const cursorClass = useMemo(() => {
    if (isPanning) return 'cursor-grabbing';
    if (isSpaceHeld || toolMode === 'pan') return 'cursor-grab';
    if (toolMode === 'wall' || toolMode === 'dimension') return 'cursor-crosshair';
    if (
      toolMode === 'door' ||
      toolMode === 'window' ||
      toolMode === 'furniture' ||
      toolMode === 'room-tag'
    ) {
      return 'cursor-crosshair';
    }
    return 'cursor-default';
  }, [isPanning, isSpaceHeld, toolMode]);

  return (
    <div
      ref={containerRef}
      id="cad-canvas-container"
      className={`relative w-full h-full bg-[#f9f8f6] select-none overflow-hidden ${cursorClass}`}
      onWheel={handleWheel}
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
    >
      <svg ref={svgRef} id="cad-main-svg" className="w-full h-full block">
        <defs>
          {/* Architectural tick mark marker for dimension lines */}
          <marker
            id="arch-tick"
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <line
              x1="2"
              y1="8"
              x2="8"
              y2="2"
              stroke="#b45309"
              strokeWidth="2.2"
              strokeLinecap="square"
            />
          </marker>

          {/* Dynamic dimension tick */}
          <marker
            id="dynamic-tick"
            viewBox="0 0 8 8"
            refX="4"
            refY="4"
            markerWidth="5"
            markerHeight="5"
            orient="auto"
          >
            <circle cx="4" cy="4" r="2.5" fill="#ea580c" />
          </marker>
        </defs>

        {/* Global World Transform Group */}
        <g transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.zoom})`}>
          {/* 0. DYNAMIC CAD COORDINATE GRID (Toggled cleanly by snapConfig.grid) */}
          {snapConfig.grid && (
            <g pointerEvents="none" opacity={0.65}>
              <defs>
                {/* Minor grid pattern aligned to snapConfig.gridSize */}
                <pattern
                  id="cad-grid-minor"
                  width={snapConfig.gridSize}
                  height={snapConfig.gridSize}
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d={`M ${snapConfig.gridSize} 0 L 0 0 0 ${snapConfig.gridSize}`}
                    fill="none"
                    stroke="#e7e5e4"
                    strokeWidth={0.75 / viewport.zoom}
                  />
                </pattern>
                {/* Major grid pattern (4x gridSize) */}
                <pattern
                  id="cad-grid-major"
                  width={snapConfig.gridSize * 4}
                  height={snapConfig.gridSize * 4}
                  patternUnits="userSpaceOnUse"
                >
                  <rect
                    width={snapConfig.gridSize * 4}
                    height={snapConfig.gridSize * 4}
                    fill="url(#cad-grid-minor)"
                  />
                  <path
                    d={`M ${snapConfig.gridSize * 4} 0 L 0 0 0 ${snapConfig.gridSize * 4}`}
                    fill="none"
                    stroke="#d6d3d1"
                    strokeWidth={1.2 / viewport.zoom}
                  />
                </pattern>
              </defs>
              <rect
                x={-viewport.x / viewport.zoom - 5000}
                y={-viewport.y / viewport.zoom - 5000}
                width={((containerRef.current?.clientWidth || 2000) / viewport.zoom) + 10000}
                height={((containerRef.current?.clientHeight || 2000) / viewport.zoom) + 10000}
                fill="url(#cad-grid-major)"
              />
            </g>
          )}

          {/* 1. ROOM TAGS & BACKGROUND AREAS (Layer: annotations) */}
          {isLayerVisible('annotations') &&
            rooms.map((room) => {
              const isSelected = selectedIds.has(room.id);
              return (
                <React.Fragment key={room.id}>
                  <g
                    transform={`translate(${room.position.x}, ${room.position.y})`}
                    className={toolMode === 'select' ? 'cursor-move group' : 'group'}
                    onMouseDown={(e) => handleItemMouseDown(e, room.id, 'room')}
                  >
                  <rect
                    x={-75}
                    y={-22}
                    width={150}
                    height={44}
                    rx={6}
                    fill={isSelected ? '#fffbeb' : '#ffffff'}
                    fillOpacity={0.92}
                    stroke={isSelected ? '#ea580c' : '#e7e5e4'}
                    strokeWidth={isSelected ? 1.5 : 1}
                  />
                  <text
                    x={0}
                    y={-4}
                    fill="#1c1917"
                    fontSize={11}
                    fontWeight={700}
                    textAnchor="middle"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {room.name.toUpperCase()}
                  </text>
                  <text
                    x={0}
                    y={12}
                    fill="#78716c"
                    fontSize={9.5}
                    fontWeight={600}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {room.areaSqMeters
                      ? units === 'metric'
                        ? `${room.areaSqMeters.toFixed(1)} m²`
                        : `${(room.areaSqMeters * 10.764).toFixed(1)} sq ft`
                      : '---'}
                  </text>
                </g>

                {/* Selected Room Boundary, Dimension Callouts & 8 Interactive Resize Handles */}
                {isSelected && toolMode === 'select' && (() => {
                  const bounds = getRoomBoundingBox(room, walls);
                  const handleSize = 9 / Math.sqrt(viewport.zoom);
                  const invZoom = 1 / viewport.zoom;
                  const centerX = (bounds.minX + bounds.maxX) / 2;
                  const centerY = (bounds.minY + bounds.maxY) / 2;

                  const handles = [
                    { type: 'nw' as const, x: bounds.minX, y: bounds.minY, cursor: 'cursor-nwse-resize' },
                    { type: 'top' as const, x: centerX, y: bounds.minY, cursor: 'cursor-ns-resize' },
                    { type: 'ne' as const, x: bounds.maxX, y: bounds.minY, cursor: 'cursor-nesw-resize' },
                    { type: 'right' as const, x: bounds.maxX, y: centerY, cursor: 'cursor-ew-resize' },
                    { type: 'se' as const, x: bounds.maxX, y: bounds.maxY, cursor: 'cursor-nwse-resize' },
                    { type: 'bottom' as const, x: centerX, y: bounds.maxY, cursor: 'cursor-ns-resize' },
                    { type: 'sw' as const, x: bounds.minX, y: bounds.maxY, cursor: 'cursor-nesw-resize' },
                    { type: 'left' as const, x: bounds.minX, y: centerY, cursor: 'cursor-ew-resize' },
                  ];

                  return (
                    <g key={`room-handles-${room.id}`}>
                      {/* Bounding box outline */}
                      <rect
                        x={bounds.minX}
                        y={bounds.minY}
                        width={bounds.width}
                        height={bounds.length}
                        fill="none"
                        stroke="#ea580c"
                        strokeWidth={1.5 * invZoom}
                        strokeDasharray={`${5 * invZoom} ${3 * invZoom}`}
                        pointerEvents="none"
                      />

                      {/* Top Dimension Callout (Width) */}
                      <line
                        x1={bounds.minX}
                        y1={bounds.minY - 14 * invZoom}
                        x2={bounds.maxX}
                        y2={bounds.minY - 14 * invZoom}
                        stroke="#ea580c"
                        strokeWidth={1.2 * invZoom}
                        markerStart="url(#arch-tick)"
                        markerEnd="url(#arch-tick)"
                        pointerEvents="none"
                      />
                      <g transform={`translate(${centerX}, ${bounds.minY - 14 * invZoom}) scale(${invZoom})`} pointerEvents="none">
                        <rect x={-35} y={-9} width={70} height={18} rx={3} fill="#1c1917" stroke="#ea580c" strokeWidth={1} />
                        <text x={0} y={0} fill="#fef08a" fontSize={9.5} fontWeight={700} textAnchor="middle" dominantBaseline="middle" fontFamily="JetBrains Mono, monospace">
                          W: {formatMeasurement(bounds.width, units, unitDisplay)}
                        </text>
                      </g>

                      {/* Right Dimension Callout (Length) */}
                      <line
                        x1={bounds.maxX + 14 * invZoom}
                        y1={bounds.minY}
                        x2={bounds.maxX + 14 * invZoom}
                        y2={bounds.maxY}
                        stroke="#ea580c"
                        strokeWidth={1.2 * invZoom}
                        markerStart="url(#arch-tick)"
                        markerEnd="url(#arch-tick)"
                        pointerEvents="none"
                      />
                      <g transform={`translate(${bounds.maxX + 14 * invZoom}, ${centerY}) scale(${invZoom})`} pointerEvents="none">
                        <rect x={-35} y={-9} width={70} height={18} rx={3} fill="#1c1917" stroke="#ea580c" strokeWidth={1} />
                        <text x={0} y={0} fill="#fef08a" fontSize={9.5} fontWeight={700} textAnchor="middle" dominantBaseline="middle" fontFamily="JetBrains Mono, monospace">
                          L: {formatMeasurement(bounds.length, units, unitDisplay)}
                        </text>
                      </g>

                      {/* 8 Interactive Resize Handles */}
                      {handles.map((h) => (
                        <rect
                          key={h.type}
                          x={h.x - handleSize / 2}
                          y={h.y - handleSize / 2}
                          width={handleSize}
                          height={handleSize}
                          rx={2 * invZoom}
                          fill="#ffffff"
                          stroke="#ea580c"
                          strokeWidth={1.8 * invZoom}
                          className={`${h.cursor} hover:scale-125 transition-transform`}
                          onMouseDown={(e) => startRoomHandleDrag(room, h.type, e)}
                        />
                      ))}
                    </g>
                  );
                })()}
              </React.Fragment>
            );
          })}

          {/* 2. FURNITURE ITEMS (Layer: furniture) */}
          {isLayerVisible('furniture') &&
            furniture.map((item) => {
              const isSelected = selectedIds.has(item.id);
              const hasClearanceConflict = checkClearanceConflict(item, walls);
              return (
                <g
                  key={item.id}
                  id={`furn-${item.id}`}
                  className={toolMode === 'select' ? 'cursor-move' : ''}
                  onMouseDown={(e) => handleItemMouseDown(e, item.id, 'furniture')}
                >
                  <FurnitureSymbol
                    furniture={item}
                    isSelected={isSelected}
                    showClearanceGlobal={isLayerVisible('clearance')}
                    hasClearanceConflict={hasClearanceConflict}
                  />
                </g>
              );
            })}

          {/* 3. WALLS (Layer: walls) */}
          {isLayerVisible('walls') &&
            walls.map((wall) => {
              const isSelected = selectedIds.has(wall.id);
              const wallPoly = getWallPolygon(wall);
              const polyPointsStr = wallPoly.map((p) => `${p.x},${p.y}`).join(' ');
              const len = dist(wall.start, wall.end);
              const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x);

              return (
                <g key={wall.id} id={`wall-${wall.id}`}>
                  {/* Outer Wall Body with Architectural Solid Core Hatch */}
                  <polygon
                    points={polyPointsStr}
                    fill={isSelected ? '#431407' : wall.isExterior ? '#1c1917' : '#292524'}
                    stroke={isSelected ? '#ea580c' : '#1c1917'}
                    strokeWidth={isSelected ? 2 : 1}
                    className={toolMode === 'select' ? 'cursor-pointer' : ''}
                    onMouseDown={(e) => handleItemMouseDown(e, wall.id, 'wall')}
                  />

                  {/* Wall Length dimension text along the wall */}
                  {len * viewport.zoom > 35 && (
                    <g
                      transform={`translate(${(wall.start.x + wall.end.x) / 2}, ${(wall.start.y + wall.end.y) / 2}) rotate(${
                        (angle * 180) / Math.PI
                      }) scale(${1 / viewport.zoom})`}
                    >
                      <rect
                        x={-28}
                        y={-wall.thickness / 2 * viewport.zoom - 16}
                        width={56}
                        height={14}
                        rx={3}
                        fill="#ffffff"
                        fillOpacity={0.94}
                        stroke="#d6d3d1"
                        strokeWidth={0.8}
                      />
                      <text
                        x={0}
                        y={-wall.thickness / 2 * viewport.zoom - 6.5}
                        fill="#44403c"
                        fontSize={9}
                        fontWeight={600}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatMeasurement(len, units, unitDisplay)}
                      </text>
                    </g>
                  )}

                  {/* Wall Endpoint Drag Handles (when selected) */}
                  {isSelected && (
                    <>
                      <circle
                        cx={wall.start.x}
                        cy={wall.start.y}
                        r={6 / viewport.zoom}
                        fill="#ea580c"
                        stroke="#ffffff"
                        strokeWidth={1.5 / viewport.zoom}
                        className="cursor-grab hover:scale-125 transition-transform"
                        onMouseDown={(e) =>
                          startWallHandleDrag(wall.id, 'wall-start', wall.start, e)
                        }
                      />
                      <circle
                        cx={wall.end.x}
                        cy={wall.end.y}
                        r={6 / viewport.zoom}
                        fill="#ea580c"
                        stroke="#ffffff"
                        strokeWidth={1.5 / viewport.zoom}
                        className="cursor-grab hover:scale-125 transition-transform"
                        onMouseDown={(e) =>
                          startWallHandleDrag(wall.id, 'wall-end', wall.end, e)
                        }
                      />
                    </>
                  )}
                </g>
              );
            })}

          {/* 4. OPENINGS: DOORS & WINDOWS (Layer: openings) */}
          {isLayerVisible('openings') &&
            openings.map((op) => {
              const isSelected = selectedIds.has(op.id);
              return (
                <g
                  key={op.id}
                  id={`opening-${op.id}`}
                  className={toolMode === 'select' ? 'cursor-move' : ''}
                  onMouseDown={(e) => handleItemMouseDown(e, op.id, 'opening')}
                >
                  <OpeningSymbol opening={op} isSelected={isSelected} />
                </g>
              );
            })}

          {/* 5. PERSISTENT DIMENSION STRINGS (Layer: dimensions) */}
          {isLayerVisible('dimensions') &&
            dimensions.map((dim) => {
              const isSelected = selectedIds.has(dim.id);
              const dx = dim.p2.x - dim.p1.x;
              const dy = dim.p2.y - dim.p1.y;
              const len = Math.hypot(dx, dy);
              if (len < 1) return null;

              const nx = (-dy / len) * dim.offset;
              const ny = (dx / len) * dim.offset;

              const d1 = { x: dim.p1.x + nx, y: dim.p1.y + ny };
              const d2 = { x: dim.p2.x + nx, y: dim.p2.y + ny };
              const mid = { x: (d1.x + d2.x) / 2, y: (d1.y + d2.y) / 2 };
              const label = dim.customLabel || formatMeasurement(len, units, unitDisplay);

              // Styling resolution (per-item overrides fallback to global dimensionStyle, fallback to default)
              const activeStyle = dimensionStyle || DEFAULT_DIMENSION_STYLE;
              const effLineColor = isSelected ? '#ea580c' : (dim.lineColor || activeStyle.lineColor);
              const effLineThickness = dim.lineThickness ?? activeStyle.lineThickness;
              const effTextSize = dim.textSize ?? activeStyle.textSize;
              const effTextColor = isSelected ? '#ea580c' : (dim.textColor || activeStyle.textColor);
              const showBadge = activeStyle.showBackgroundBadge !== false;
              const showTicks = activeStyle.showTickMarks !== false;

              // Compute CAD 45° slash tick marks at d1 and d2 in world space
              const dimAngle = Math.atan2(dy, dx);
              const tickAngle = dimAngle + Math.PI / 4;
              const tickLen = 4.5 * (1 / Math.min(1.5, Math.max(0.5, viewport.zoom)));
              const cosT = Math.cos(tickAngle) * tickLen;
              const sinT = Math.sin(tickAngle) * tickLen;

              // Text badge sizing calculation based on label length & text size
              const approxCharWidth = effTextSize * 0.62;
              const badgeWidth = Math.max(54, label.length * approxCharWidth + 14);
              const badgeHeight = effTextSize + 7;

              return (
                <g
                  key={dim.id}
                  className={toolMode === 'select' ? 'cursor-pointer' : ''}
                  onMouseDown={(e) => handleItemMouseDown(e, dim.id, 'dimension')}
                >
                  {/* Witness Lines extending from measurement points */}
                  <line
                    x1={dim.p1.x}
                    y1={dim.p1.y}
                    x2={d1.x + (nx > 0 ? 5 : -5)}
                    y2={d1.y + (ny > 0 ? 5 : -5)}
                    stroke={effLineColor}
                    strokeOpacity={0.6}
                    strokeWidth={Math.max(0.6, effLineThickness * 0.7)}
                  />
                  <line
                    x1={dim.p2.x}
                    y1={dim.p2.y}
                    x2={d2.x + (nx > 0 ? 5 : -5)}
                    y2={d2.y + (ny > 0 ? 5 : -5)}
                    stroke={effLineColor}
                    strokeOpacity={0.6}
                    strokeWidth={Math.max(0.6, effLineThickness * 0.7)}
                  />

                  {/* Main Dimension Line */}
                  <line
                    x1={d1.x}
                    y1={d1.y}
                    x2={d2.x}
                    y2={d2.y}
                    stroke={effLineColor}
                    strokeWidth={effLineThickness}
                  />

                  {/* Architectural 45° Slash Tick Marks */}
                  {showTicks && (
                    <>
                      <line
                        x1={d1.x - cosT}
                        y1={d1.y - sinT}
                        x2={d1.x + cosT}
                        y2={d1.y + sinT}
                        stroke={effLineColor}
                        strokeWidth={Math.max(1.2, effLineThickness * 1.35)}
                        strokeLinecap="round"
                      />
                      <line
                        x1={d2.x - cosT}
                        y1={d2.y - sinT}
                        x2={d2.x + cosT}
                        y2={d2.y + sinT}
                        stroke={effLineColor}
                        strokeWidth={Math.max(1.2, effLineThickness * 1.35)}
                        strokeLinecap="round"
                      />
                    </>
                  )}

                  {/* Dimension Text Badge */}
                  <g transform={`translate(${mid.x}, ${mid.y}) scale(${1 / viewport.zoom})`}>
                    {showBadge && (
                      <rect
                        x={-badgeWidth / 2}
                        y={-badgeHeight / 2}
                        width={badgeWidth}
                        height={badgeHeight}
                        rx={3}
                        fill="#ffffff"
                        fillOpacity={0.96}
                        stroke={effLineColor}
                        strokeWidth={Math.max(0.7, effLineThickness * 0.75)}
                      />
                    )}
                    <text
                      x={0}
                      y={0}
                      fill={effTextColor}
                      fontSize={effTextSize}
                      fontWeight={700}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {label}
                    </text>
                  </g>
                </g>
              );
            })}

          {/* 6. MULTI-SELECTION BOUNDING BOX OVERLAY */}
          {selectionBounds && effectiveSelectedItems.length > 0 && (
            <g pointerEvents="all">
              {/* Inner draggable bounds zone */}
              <rect
                x={selectionBounds.minX}
                y={selectionBounds.minY}
                width={selectionBounds.width}
                height={selectionBounds.height}
                fill="transparent"
                stroke="#ea580c"
                strokeWidth={1.2 / Math.sqrt(viewport.zoom)}
                strokeDasharray="5 3"
                className="cursor-move"
                onMouseDown={(e) => {
                  if (isSpaceHeld || e.button !== 0) return;
                  e.stopPropagation();
                  startGroupDrag(effectiveSelectedItems, e);
                }}
              />

              {/* Corner handles */}
              {[
                { x: selectionBounds.minX, y: selectionBounds.minY },
                { x: selectionBounds.maxX, y: selectionBounds.minY },
                { x: selectionBounds.maxX, y: selectionBounds.maxY },
                { x: selectionBounds.minX, y: selectionBounds.maxY },
              ].map((corner, idx) => (
                <rect
                  key={idx}
                  x={corner.x - 3.5 / Math.sqrt(viewport.zoom)}
                  y={corner.y - 3.5 / Math.sqrt(viewport.zoom)}
                  width={7 / Math.sqrt(viewport.zoom)}
                  height={7 / Math.sqrt(viewport.zoom)}
                  fill="#ffffff"
                  stroke="#ea580c"
                  strokeWidth={1.2 / Math.sqrt(viewport.zoom)}
                  pointerEvents="none"
                />
              ))}

              {/* Top Dimensions Readout Badge */}
              <g
                transform={`translate(${selectionBounds.minX + selectionBounds.width / 2}, ${
                  selectionBounds.minY - 14 / viewport.zoom
                })`}
                pointerEvents="none"
              >
                <rect
                  x={-50 / viewport.zoom}
                  y={-10 / viewport.zoom}
                  width={100 / viewport.zoom}
                  height={15 / viewport.zoom}
                  rx={3 / viewport.zoom}
                  fill="#1c1917"
                  stroke="#ea580c"
                  strokeWidth={0.8 / viewport.zoom}
                />
                <text
                  x={0}
                  y={-1 / viewport.zoom}
                  fill="#fef08a"
                  fontSize={8.5 / viewport.zoom}
                  fontWeight={700}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatMeasurement(selectionBounds.width, units, unitDisplay)} ×{' '}
                  {formatMeasurement(selectionBounds.height, units, unitDisplay)}
                </text>
              </g>

              {/* Bottom Multiple Items Count Badge */}
              {effectiveSelectedItems.length > 1 && (
                <g
                  transform={`translate(${selectionBounds.minX + selectionBounds.width / 2}, ${
                    selectionBounds.maxY + 14 / viewport.zoom
                  })`}
                  pointerEvents="none"
                >
                  <rect
                    x={-55 / viewport.zoom}
                    y={-9 / viewport.zoom}
                    width={110 / viewport.zoom}
                    height={15 / viewport.zoom}
                    rx={3 / viewport.zoom}
                    fill="#1c1917"
                    stroke="#78716c"
                    strokeWidth={0.8 / viewport.zoom}
                  />
                  <text
                    x={0}
                    y={-1 / viewport.zoom}
                    fill="#e7e5e4"
                    fontSize={8 / viewport.zoom}
                    fontWeight={600}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {effectiveSelectedItems.length} objects selected
                  </text>
                </g>
              )}
            </g>
          )}

          {/* 7. LIVE MARQUEE SELECTION RECTANGLE */}
          {marquee && (() => {
            const x = Math.min(marquee.startWorld.x, marquee.currentWorld.x);
            const y = Math.min(marquee.startWorld.y, marquee.currentWorld.y);
            const width = Math.abs(marquee.currentWorld.x - marquee.startWorld.x);
            const height = Math.abs(marquee.currentWorld.y - marquee.startWorld.y);

            if (width < 1 && height < 1) return null;

            return (
              <g pointerEvents="none">
                <rect
                  x={x}
                  y={y}
                  width={width}
                  height={height}
                  fill="rgba(234, 88, 12, 0.08)"
                  stroke="#ea580c"
                  strokeWidth={1.2 / Math.sqrt(viewport.zoom)}
                  strokeDasharray="4 2"
                />
                {/* Live marquee dimension readout */}
                {width > 30 && height > 20 && (
                  <g transform={`translate(${x + width / 2}, ${y - 10 / viewport.zoom})`}>
                    <rect
                      x={-45 / viewport.zoom}
                      y={-9 / viewport.zoom}
                      width={90 / viewport.zoom}
                      height={14 / viewport.zoom}
                      rx={3 / viewport.zoom}
                      fill="#1c1917"
                      stroke="#ea580c"
                      strokeWidth={0.8 / viewport.zoom}
                    />
                    <text
                      x={0}
                      y={-1 / viewport.zoom}
                      fill="#fef08a"
                      fontSize={8 / viewport.zoom}
                      fontWeight={600}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {formatMeasurement(width, units, unitDisplay)} ×{' '}
                      {formatMeasurement(height, units, unitDisplay)}
                    </text>
                  </g>
                )}
              </g>
            );
          })()}

          {/* 8. DYNAMIC AUTOCAD MEASUREMENTS (Witness lines to nearest walls / objects) */}
          {dynamicMeasurements.map((m, idx) => (
            <g key={idx} opacity={0.95}>
              <line
                x1={m.from.x}
                y1={m.from.y}
                x2={m.to.x}
                y2={m.to.y}
                stroke="#ea580c"
                strokeWidth={1.2}
                strokeDasharray={m.type === 'clearance' ? '3 3' : '4 2'}
                markerEnd="url(#dynamic-tick)"
              />
              <g transform={`translate(${(m.from.x + m.to.x) / 2}, ${(m.from.y + m.to.y) / 2}) scale(${1 / viewport.zoom})`}>
                <rect
                  x={-28}
                  y={-9}
                  width={56}
                  height={16}
                  rx={3}
                  fill="#1c1917"
                  stroke="#ea580c"
                  strokeWidth={1}
                />
                <text
                  x={0}
                  y={0}
                  fill="#fef08a"
                  fontSize={9}
                  fontWeight={700}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {m.label}
                </text>
              </g>
            </g>
          ))}

          {/* 9. LIVE DRAWING RUBBER-BAND FOR ACTIVE TOOLS */}
          {/* Active Wall Drawing preview */}
          {toolMode === 'wall' && wallStartPoint && (() => {
            const currentLen = dist(wallStartPoint, cursorWorldPos);
            const midX = (wallStartPoint.x + cursorWorldPos.x) / 2;
            const midY = (wallStartPoint.y + cursorWorldPos.y) / 2;
            const invZoom = 1 / viewport.zoom;
            return (
              <g>
                <line
                  x1={wallStartPoint.x}
                  y1={wallStartPoint.y}
                  x2={cursorWorldPos.x}
                  y2={cursorWorldPos.y}
                  stroke="#ea580c"
                  strokeWidth={15}
                  strokeOpacity={0.65}
                />
                <line
                  x1={wallStartPoint.x}
                  y1={wallStartPoint.y}
                  x2={cursorWorldPos.x}
                  y2={cursorWorldPos.y}
                  stroke="#c2410c"
                  strokeWidth={1.5 * invZoom}
                  strokeDasharray={`${4 * invZoom} ${2 * invZoom}`}
                />
                <circle cx={wallStartPoint.x} cy={wallStartPoint.y} r={4 * invZoom} fill="#ea580c" />
                {currentLen * viewport.zoom > 15 && (() => {
                  const label = formatMeasurement(currentLen, units, unitDisplay);
                  const badgeW = Math.max(68, label.length * 8 + 16);
                  return (
                    <g transform={`translate(${midX}, ${midY}) scale(${invZoom})`}>
                      <rect
                        x={-badgeW / 2}
                        y={-10}
                        width={badgeW}
                        height={20}
                        rx={4}
                        fill="#1c1917"
                        stroke="#ea580c"
                        strokeWidth={1}
                      />
                      <text
                        x={0}
                        y={0}
                        fill="#fef08a"
                        fontSize={10}
                        fontWeight={700}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })()}
              </g>
            );
          })()}

          {/* Active Dimension string preview */}
          {toolMode === 'dimension' && dimensionStartPoint && (() => {
            const currentLen = dist(dimensionStartPoint, cursorWorldPos);
            const midX = (dimensionStartPoint.x + cursorWorldPos.x) / 2;
            const midY = (dimensionStartPoint.y + cursorWorldPos.y) / 2;
            const invZoom = 1 / viewport.zoom;
            return (
              <g>
                <line
                  x1={dimensionStartPoint.x}
                  y1={dimensionStartPoint.y}
                  x2={cursorWorldPos.x}
                  y2={cursorWorldPos.y}
                  stroke="#ea580c"
                  strokeWidth={1.5 * invZoom}
                  strokeDasharray={`${4 * invZoom} ${2 * invZoom}`}
                />
                <circle
                  cx={dimensionStartPoint.x}
                  cy={dimensionStartPoint.y}
                  r={3.5 * invZoom}
                  fill="#ea580c"
                />
                {currentLen * viewport.zoom > 15 && (() => {
                  const label = formatMeasurement(currentLen, units, unitDisplay);
                  const badgeW = Math.max(68, label.length * 8 + 16);
                  return (
                    <g transform={`translate(${midX}, ${midY}) scale(${invZoom})`}>
                      <rect
                        x={-badgeW / 2}
                        y={-10}
                        width={badgeW}
                        height={20}
                        rx={4}
                        fill="#1c1917"
                        stroke="#ea580c"
                        strokeWidth={1}
                      />
                      <text
                        x={0}
                        y={0}
                        fill="#fef08a"
                        fontSize={10}
                        fontWeight={700}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })()}
              </g>
            );
          })()}

          {/* Pending Furniture Ghost Placement */}
          {toolMode === 'furniture' && pendingFurnitureType && (
            <g opacity={0.6} pointerEvents="none">
              <FurnitureSymbol
                furniture={{
                  ...pendingFurnitureType,
                  position: cursorWorldPos,
                }}
                isSelected={false}
                showClearanceGlobal={true}
              />
            </g>
          )}

          {/* Pending Opening Ghost Placement */}
          {(toolMode === 'door' || toolMode === 'window') && pendingOpeningType && (
            <g opacity={0.7} pointerEvents="none">
              <OpeningSymbol
                opening={{
                  ...pendingOpeningType,
                  position: cursorWorldPos,
                }}
                isSelected={false}
              />
            </g>
          )}

          {/* 10. SNAPPING GLYPH INDICATOR & GUIDELINES (Architectural CAD OSNAP) */}
          {snapResult && snapResult.guideLines && snapResult.guideLines.map((guide, idx) => (
            <line
              key={`guide-${idx}`}
              x1={guide.from.x}
              y1={guide.from.y}
              x2={guide.to.x}
              y2={guide.to.y}
              stroke="#ea580c"
              strokeWidth={1.2 / viewport.zoom}
              strokeDasharray={`${5 / viewport.zoom} ${3 / viewport.zoom}`}
              pointerEvents="none"
            />
          ))}
          {snapResult && snapResult.snapped && (
            <g
              transform={`translate(${snapResult.point.x}, ${snapResult.point.y})`}
              pointerEvents="none"
            >
              {snapResult.snapType === 'endpoint' && (
                <rect
                  x={-5 / viewport.zoom}
                  y={-5 / viewport.zoom}
                  width={10 / viewport.zoom}
                  height={10 / viewport.zoom}
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth={1.8 / viewport.zoom}
                />
              )}
              {snapResult.snapType === 'midpoint' && (
                <polygon
                  points={`0,${-6 / viewport.zoom} ${6 / viewport.zoom},${5 / viewport.zoom} ${-6 / viewport.zoom},${5 / viewport.zoom}`}
                  fill="none"
                  stroke="#0d9488"
                  strokeWidth={1.8 / viewport.zoom}
                />
              )}
              {snapResult.snapType === 'intersection' && (
                <g stroke="#ea580c" strokeWidth={1.8 / viewport.zoom}>
                  <line
                    x1={-5 / viewport.zoom}
                    y1={-5 / viewport.zoom}
                    x2={5 / viewport.zoom}
                    y2={5 / viewport.zoom}
                  />
                  <line
                    x1={-5 / viewport.zoom}
                    y1={5 / viewport.zoom}
                    x2={5 / viewport.zoom}
                    y2={-5 / viewport.zoom}
                  />
                </g>
              )}
              {(snapResult.snapType === 'ortho' || snapResult.snapType === 'angle45') && (
                <circle
                  cx={0}
                  cy={0}
                  r={4.5 / viewport.zoom}
                  fill="none"
                  stroke="#ea580c"
                  strokeWidth={1.5 / viewport.zoom}
                />
              )}
              {snapResult.snapType === 'perpendicular' && (
                <path
                  d={`M ${-5 / viewport.zoom} ${5 / viewport.zoom} L 0 ${5 / viewport.zoom} L 0 ${-5 / viewport.zoom}`}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.8 / viewport.zoom}
                />
              )}
              {snapResult.snapType === 'grid' && (
                <circle cx={0} cy={0} r={2.5 / viewport.zoom} fill="#d97706" />
              )}
              {snapResult.description && (
                <g transform={`translate(${8 / viewport.zoom}, ${-8 / viewport.zoom}) scale(${1 / viewport.zoom})`}>
                  <rect
                    x={0}
                    y={-12}
                    width={snapResult.description.length * 7 + 10}
                    height={16}
                    rx={3}
                    fill="#1c1917"
                    fillOpacity={0.88}
                  />
                  <text
                    x={5}
                    y={-1}
                    fill="#fef08a"
                    fontSize={9}
                    fontWeight={600}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {snapResult.description}
                  </text>
                </g>
              )}
            </g>
          )}

          {/* 11. LIVE ROOM CREATION RUBBER-BAND PREVIEW */}
          {roomCreation && (() => {
            const minX = Math.min(roomCreation.startPoint.x, roomCreation.currentPoint.x);
            const maxX = Math.max(roomCreation.startPoint.x, roomCreation.currentPoint.x);
            const minY = Math.min(roomCreation.startPoint.y, roomCreation.currentPoint.y);
            const maxY = Math.max(roomCreation.startPoint.y, roomCreation.currentPoint.y);
            const w = Math.max(2, maxX - minX);
            const l = Math.max(2, maxY - minY);
            const centerX = (minX + maxX) / 2;
            const centerY = (minY + maxY) / 2;
            const invZoom = 1 / viewport.zoom;

            return (
              <g pointerEvents="none" key="room-creation-preview">
                {/* Translucent Floor Fill */}
                <rect
                  x={minX}
                  y={minY}
                  width={w}
                  height={l}
                  fill="#f97316"
                  fillOpacity={0.08}
                  stroke="#ea580c"
                  strokeWidth={2 * invZoom}
                  strokeDasharray={`${6 * invZoom} ${4 * invZoom}`}
                />

                {/* 4 Boundary Wall Overlays (15cm thickness ghosting) */}
                <g stroke="#ea580c" strokeWidth={15} strokeOpacity={0.35} strokeLinecap="square">
                  <line x1={minX} y1={minY} x2={maxX} y2={minY} />
                  <line x1={maxX} y1={minY} x2={maxX} y2={maxY} />
                  <line x1={maxX} y1={maxY} x2={minX} y2={maxY} />
                  <line x1={minX} y1={maxY} x2={minX} y2={minY} />
                </g>

                {/* Width Dimension Indicator (Top) */}
                <line
                  x1={minX}
                  y1={minY - 14 * invZoom}
                  x2={maxX}
                  y2={minY - 14 * invZoom}
                  stroke="#ea580c"
                  strokeWidth={1.2 * invZoom}
                  markerStart="url(#arch-tick)"
                  markerEnd="url(#arch-tick)"
                />
                <g transform={`translate(${centerX}, ${minY - 14 * invZoom}) scale(${invZoom})`}>
                  <rect x={-36} y={-10} width={72} height={20} rx={4} fill="#1c1917" stroke="#ea580c" strokeWidth={1} />
                  <text x={0} y={0} fill="#fef08a" fontSize={10} fontWeight={700} textAnchor="middle" dominantBaseline="middle" fontFamily="JetBrains Mono, monospace">
                    W: {formatMeasurement(w, units, unitDisplay)}
                  </text>
                </g>

                {/* Length Dimension Indicator (Right) */}
                <line
                  x1={maxX + 14 * invZoom}
                  y1={minY}
                  x2={maxX + 14 * invZoom}
                  y2={maxY}
                  stroke="#ea580c"
                  strokeWidth={1.2 * invZoom}
                  markerStart="url(#arch-tick)"
                  markerEnd="url(#arch-tick)"
                />
                <g transform={`translate(${maxX + 14 * invZoom}, ${centerY}) scale(${invZoom})`}>
                  <rect x={-36} y={-10} width={72} height={20} rx={4} fill="#1c1917" stroke="#ea580c" strokeWidth={1} />
                  <text x={0} y={0} fill="#fef08a" fontSize={10} fontWeight={700} textAnchor="middle" dominantBaseline="middle" fontFamily="JetBrains Mono, monospace">
                    L: {formatMeasurement(l, units, unitDisplay)}
                  </text>
                </g>

                {/* Center Room Tag Preview with Live Area */}
                <g transform={`translate(${centerX}, ${centerY}) scale(${invZoom})`}>
                  <rect x={-70} y={-22} width={140} height={44} rx={6} fill="#ffffff" fillOpacity={0.95} stroke="#ea580c" strokeWidth={1.5} />
                  <text x={0} y={-4} fill="#1c1917" fontSize={11} fontWeight={700} textAnchor="middle" fontFamily="Plus Jakarta Sans, sans-serif">
                    NEW ROOM
                  </text>
                  <text x={0} y={12} fill="#ea580c" fontSize={10} fontWeight={700} textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                    {formatAreaText(w, l, units)}
                  </text>
                </g>
              </g>
            );
          })()}

          {/* 12. LIVE HANDLE RESIZE DIMENSION BADGE ("4.25 m → 4.50 m") */}
          {liveResizeBadge && (() => {
            const invZoom = 1 / viewport.zoom;
            return (
              <g
                key="live-resize-badge"
                transform={`translate(${liveResizeBadge.position.x}, ${liveResizeBadge.position.y - 25 * invZoom}) scale(${invZoom})`}
                pointerEvents="none"
              >
                <rect
                  x={-85}
                  y={-20}
                  width={170}
                  height={40}
                  rx={6}
                  fill="#1c1917"
                  fillOpacity={0.96}
                  stroke="#ea580c"
                  strokeWidth={1.5}
                />
                <text
                  x={0}
                  y={-5}
                  fill="#fef08a"
                  fontSize={11}
                  fontWeight={700}
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {liveResizeBadge.originalMeasurement} → {liveResizeBadge.currentMeasurement}
                </text>
                <text
                  x={0}
                  y={11}
                  fill="#fed7aa"
                  fontSize={9.5}
                  fontWeight={600}
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Area: {formatRoomArea(liveResizeBadge.area, units)}
                </text>
              </g>
            );
          })()}
        </g>
      </svg>

      {/* 13. FLOATING ON-CANVAS HEADS-UP DISPLAY (HUD) FOR ROOM CREATION */}
      {roomCreation && (
        <div
          id="room-creation-hud"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 bg-stone-900/95 backdrop-blur text-white px-5 py-3 rounded-xl shadow-2xl border border-amber-500/40 flex flex-col gap-2.5 min-w-[340px]"
        >
          <div className="flex items-center justify-between border-b border-stone-800 pb-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {roomCreation.isDragging ? 'Drawing Room (Live Drag)' : 'Room Geometry & Dimensions'}
              </span>
            </div>
            <span className="text-[11px] font-mono-cad text-stone-400">
              Area: <strong className="text-amber-300">{formatAreaText(roomCreation.widthCm, roomCreation.lengthCm, units)}</strong>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10px] font-semibold text-stone-400 block mb-1">
                Width ({unitDisplay || units})
              </label>
              <input
                id="input-room-creation-width"
                type="text"
                value={roomCreation.inputWidthStr}
                onChange={(e) => handleWidthInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCommitRoomCreation();
                  if (e.key === 'Escape') setRoomCreation(null);
                }}
                className="w-full px-2.5 py-1.5 bg-stone-800 border border-stone-700 focus:border-amber-500 rounded text-xs font-mono-cad text-white font-semibold outline-none"
                placeholder="Width"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-stone-400 block mb-1">
                Length ({unitDisplay || units})
              </label>
              <input
                id="input-room-creation-length"
                type="text"
                value={roomCreation.inputLengthStr}
                onChange={(e) => handleLengthInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCommitRoomCreation();
                  if (e.key === 'Escape') setRoomCreation(null);
                }}
                className="w-full px-2.5 py-1.5 bg-stone-800 border border-stone-700 focus:border-amber-500 rounded text-xs font-mono-cad text-white font-semibold outline-none"
                placeholder="Length"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 text-[10.5px] text-stone-400">
            <span>Shift: 1:1 Square &bull; Esc: Cancel</span>
            <div className="flex items-center gap-1.5">
              <button
                id="btn-cancel-room-creation"
                onClick={() => setRoomCreation(null)}
                className="px-2.5 py-1 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded text-xs font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                id="btn-commit-room-creation"
                onClick={handleCommitRoomCreation}
                className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-bold flex items-center gap-1 transition-colors shadow-sm"
              >
                <Check size={13} />
                <span>Create Room</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14. IN-CANVAS QUICK DIMENSION EDITOR FOR SELECTED ROOM */}
      {selectedRoom && selectedRoomDimInput && toolMode === 'select' && (
        <div
          id="selected-room-quick-editor"
          className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-white/95 backdrop-blur text-stone-900 px-4 py-2 rounded-xl shadow-lg border border-amber-500/30 flex items-center gap-3"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-600" />
            <span className="text-xs font-bold text-stone-800">
              {selectedRoom.name}:
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-mono-cad text-xs">
            <span className="text-stone-500 text-[11px]">W:</span>
            <input
              id="input-selected-room-width"
              type="text"
              value={selectedRoomDimInput.widthStr}
              onChange={(e) =>
                setSelectedRoomDimInput({
                  ...selectedRoomDimInput,
                  widthStr: e.target.value,
                })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleApplySelectedRoomDimensions(
                    selectedRoomDimInput.widthStr,
                    selectedRoomDimInput.lengthStr
                  );
                }
              }}
              onBlur={() => {
                handleApplySelectedRoomDimensions(
                  selectedRoomDimInput.widthStr,
                  selectedRoomDimInput.lengthStr
                );
              }}
              className="w-16 px-1.5 py-0.5 bg-stone-100 border border-stone-300 focus:border-amber-600 rounded text-center font-bold text-stone-900 outline-none"
            />
            <span className="text-stone-400">&times;</span>
            <span className="text-stone-500 text-[11px]">L:</span>
            <input
              id="input-selected-room-length"
              type="text"
              value={selectedRoomDimInput.lengthStr}
              onChange={(e) =>
                setSelectedRoomDimInput({
                  ...selectedRoomDimInput,
                  lengthStr: e.target.value,
                })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleApplySelectedRoomDimensions(
                    selectedRoomDimInput.widthStr,
                    selectedRoomDimInput.lengthStr
                  );
                }
              }}
              onBlur={() => {
                handleApplySelectedRoomDimensions(
                  selectedRoomDimInput.widthStr,
                  selectedRoomDimInput.lengthStr
                );
              }}
              className="w-16 px-1.5 py-0.5 bg-stone-100 border border-stone-300 focus:border-amber-600 rounded text-center font-bold text-stone-900 outline-none"
            />
            <span className="text-stone-500 text-[11px] ml-1">
              ({formatRoomArea(selectedRoom.areaSqMeters || 0, units)})
            </span>
          </div>

          <button
            id="btn-apply-selected-room-dims"
            onClick={() =>
              handleApplySelectedRoomDimensions(
                selectedRoomDimInput.widthStr,
                selectedRoomDimInput.lengthStr
              )
            }
            title="Apply exact dimensions (Enter)"
            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-bold flex items-center gap-1 transition-colors"
          >
            <CornerDownLeft size={12} />
            <span>Resize</span>
          </button>
        </div>
      )}
    </div>
  );
};
