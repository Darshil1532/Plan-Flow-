import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ProjectData,
  Wall,
  Opening,
  Furniture,
  DimensionItem,
  RoomTag,
  ToolMode,
  SnapConfig,
  UnitType,
  UnitDisplay,
  Viewport,
  Point,
  SelectionItem,
  SelectableType,
  DimensionStyleConfig,
  DEFAULT_DIMENSION_STYLE,
} from './types';
import { DEFAULT_PRESET, STUDIO_PRESET } from './utils/presets';
import { exportProjectToJSON, importProjectFromJSON } from './utils/exportUtils';
import { createQuickRoomWalls, getSelectionBoundingBox, getAdaptiveGridSnap } from './utils/geometry';
import { Canvas2D } from './components/Canvas2D';
import { CanvasRulers } from './components/CanvasRulers';
import { TopNav } from './components/TopNav';
import { LeftSidebar } from './components/LeftSidebar';
import { RightSidebar } from './components/RightSidebar';
import { StatusBar } from './components/StatusBar';
import { FurnitureDrawer } from './components/FurnitureDrawer';
import { ExportModal } from './components/ExportModal';

export default function App() {
  // 1. Core Project State
  const [project, setProject] = useState<ProjectData>(() => {
    const saved = localStorage.getItem('home2d_project');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved project', e);
      }
    }
    return DEFAULT_PRESET;
  });

  // Undo / Redo History Stack
  const [history, setHistory] = useState<ProjectData[]>([]);
  const [redoStack, setRedoStack] = useState<ProjectData[]>([]);

  // Synchronous ref to prevent stale closures across rapid continuous interactions
  const projectRef = useRef<ProjectData>(project);
  projectRef.current = project;

  // Snapshot captured at the beginning of any drag or continuous transform (resize room, move wall, vertex drag, etc.)
  const historySnapshotRef = useRef<ProjectData | null>(null);

  const pushHistory = useCallback((newProject: ProjectData) => {
    const current = projectRef.current;
    if (JSON.stringify(current) === JSON.stringify(newProject)) {
      return;
    }
    setHistory((prev) => [...prev.slice(-49), current]);
    setRedoStack([]);
    setProject(newProject);
    projectRef.current = newProject;
    try {
      localStorage.setItem('home2d_project', JSON.stringify(newProject));
    } catch (e) {
      // storage overflow safe
    }
  }, []);

  const handleDragStart = useCallback(() => {
    historySnapshotRef.current = JSON.parse(JSON.stringify(projectRef.current));
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((prevHistory) => {
      if (prevHistory.length === 0) return prevHistory;
      const previous = prevHistory[prevHistory.length - 1];
      const newHistory = prevHistory.slice(0, -1);
      const current = projectRef.current;

      setRedoStack((prevRedo) => [current, ...prevRedo]);
      setProject(previous);
      projectRef.current = previous;
      try {
        localStorage.setItem('home2d_project', JSON.stringify(previous));
      } catch (e) {}

      return newHistory;
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const next = prevRedo[0];
      const newRedo = prevRedo.slice(1);
      const current = projectRef.current;

      setHistory((prevHistory) => [...prevHistory.slice(-49), current]);
      setProject(next);
      projectRef.current = next;
      try {
        localStorage.setItem('home2d_project', JSON.stringify(next));
      } catch (e) {}

      return newRedo;
    });
  }, []);

  // 2. Interactive Editor State
  const [toolMode, setToolMode] = useState<ToolMode>('select');
  const [unitDisplay, setUnitDisplay] = useState<UnitDisplay>('cm');
  const [selectedItems, setSelectedItems] = useState<SelectionItem[]>([]);
  const selectedId = selectedItems.length === 1 ? selectedItems[0].id : null;
  const selectedType = selectedItems.length === 1 ? selectedItems[0].type : null;
  const [activeLayerId, setActiveLayerId] = useState<string>('walls');

  // Snapping Configuration
  const [snapConfig, setSnapConfig] = useState<SnapConfig>({
    grid: true,
    gridSize: 20, // 20cm CAD grid
    ortho: false,
    endpoints: true,
    midpoints: true,
    wallAlignment: true,
  });

  // Viewport Coordinates (Pan & Zoom)
  const [viewport, setViewport] = useState<Viewport>({
    x: 140,
    y: 100,
    zoom: 0.9,
  });

  const [cursorWorldPos, setCursorWorldPos] = useState<Point>({ x: 0, y: 0 });

  // Canvas container dimensions tracking for Rulers
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [canvasDimensions, setCanvasDimensions] = useState<{ width: number; height: number }>({
    width: 1200,
    height: 800,
  });

  useEffect(() => {
    const updateSize = () => {
      if (canvasContainerRef.current) {
        setCanvasDimensions({
          width: canvasContainerRef.current.clientWidth,
          height: canvasContainerRef.current.clientHeight,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Pending elements to place
  const [pendingFurnitureType, setPendingFurnitureType] = useState<Furniture | null>(null);
  const [pendingOpeningType, setPendingOpeningType] = useState<Opening | null>(null);

  // Modals & Drawers
  const [isFurnitureDrawerOpen, setIsFurnitureDrawerOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Helper to handle selection
  const handleSelect = useCallback(
    (
      id: string | null,
      type: SelectableType | null,
      mode: 'replace' | 'toggle' | 'add' = 'replace'
    ) => {
      if (!id || !type) {
        setSelectedItems([]);
        return;
      }
      if (mode === 'replace') {
        setSelectedItems([{ id, type }]);
      } else if (mode === 'toggle') {
        setSelectedItems((prev) => {
          const exists = prev.some((item) => item.id === id);
          if (exists) {
            return prev.filter((item) => item.id !== id);
          } else {
            return [...prev, { id, type }];
          }
        });
      } else if (mode === 'add') {
        setSelectedItems((prev) => {
          if (prev.some((item) => item.id === id)) return prev;
          return [...prev, { id, type }];
        });
      }
    },
    []
  );

  const handleSelectItems = useCallback((items: SelectionItem[]) => {
    setSelectedItems(items);
  }, []);

  const handleSelectAll = useCallback(() => {
    const visibleLayerIds = new Set(
      project.layers.filter((l) => l.visible && !l.locked).map((l) => l.id)
    );

    const items: SelectionItem[] = [];
    project.walls.forEach((w) => {
      if (visibleLayerIds.has(w.layerId)) items.push({ id: w.id, type: 'wall' });
    });
    project.openings.forEach((o) => {
      if (visibleLayerIds.has(o.layerId)) items.push({ id: o.id, type: 'opening' });
    });
    project.furniture.forEach((f) => {
      if (visibleLayerIds.has(f.layerId)) items.push({ id: f.id, type: 'furniture' });
    });
    project.dimensions.forEach((d) => {
      if (visibleLayerIds.has(d.layerId)) items.push({ id: d.id, type: 'dimension' });
    });
    project.rooms.forEach((r) => {
      if (visibleLayerIds.has(r.layerId)) items.push({ id: r.id, type: 'room' });
    });

    setSelectedItems(items);
  }, [project]);

  // 3. Entity Handlers
  const handleAddWall = (newWall: Wall) => {
    const current = projectRef.current;
    pushHistory({
      ...current,
      walls: [...current.walls, newWall],
    });
  };

  const handleUpdateWall = (updatedWall: Wall) => {
    const current = projectRef.current;
    pushHistory({
      ...current,
      walls: current.walls.map((w) => (w.id === updatedWall.id ? updatedWall : w)),
    });
  };

  const handleBatchUpdateWalls = useCallback(
    (newWalls: Wall[]) => {
      const current = projectRef.current;
      pushHistory({
        ...current,
        walls: newWalls,
      });
    },
    [pushHistory]
  );

  const handleAddOpening = (newOpening: Opening) => {
    const current = projectRef.current;
    pushHistory({
      ...current,
      openings: [...current.openings, newOpening],
    });
    setPendingOpeningType(null);
    setToolMode('select');
  };

  const handleUpdateOpening = (updatedOpening: Opening) => {
    const current = projectRef.current;
    pushHistory({
      ...current,
      openings: current.openings.map((o) => (o.id === updatedOpening.id ? updatedOpening : o)),
    });
  };

  const handleAddFurniture = (newFurn: Furniture) => {
    const current = projectRef.current;
    pushHistory({
      ...current,
      furniture: [...current.furniture, newFurn],
    });
    setPendingFurnitureType(null);
    setToolMode('select');
  };

  const handleUpdateFurniture = (updatedFurn: Furniture) => {
    const current = projectRef.current;
    pushHistory({
      ...current,
      furniture: current.furniture.map((f) => (f.id === updatedFurn.id ? updatedFurn : f)),
    });
  };

  const handleAddDimension = (newDim: DimensionItem) => {
    const current = projectRef.current;
    pushHistory({
      ...current,
      dimensions: [...current.dimensions, newDim],
    });
    setToolMode('select');
  };

  const handleUpdateDimension = (updatedDim: DimensionItem) => {
    const current = projectRef.current;
    pushHistory({
      ...current,
      dimensions: current.dimensions.map((d) => (d.id === updatedDim.id ? updatedDim : d)),
    });
  };

  const handleUpdateDimensionStyle = useCallback(
    (styleUpdates: Partial<DimensionStyleConfig>, applyToAll = false) => {
      const current = projectRef.current;
      const currentStyle: DimensionStyleConfig = current.dimensionStyle || DEFAULT_DIMENSION_STYLE;
      const newStyle: DimensionStyleConfig = {
        ...currentStyle,
        ...styleUpdates,
      };

      let updatedDimensions = current.dimensions;
      if (applyToAll) {
        updatedDimensions = current.dimensions.map((d) => ({
          ...d,
          textSize: newStyle.textSize,
          textColor: newStyle.textColor,
          lineColor: newStyle.lineColor,
          lineThickness: newStyle.lineThickness,
        }));
      }

      pushHistory({
        ...current,
        dimensionStyle: newStyle,
        dimensions: updatedDimensions,
      });
    },
    [pushHistory]
  );

  const handleAddRoomTag = (newRoom: RoomTag) => {
    const current = projectRef.current;
    pushHistory({
      ...current,
      rooms: [...current.rooms, newRoom],
    });
    setToolMode('select');
  };

  const handleUpdateRoomTag = (updatedRoom: RoomTag) => {
    const current = projectRef.current;
    pushHistory({
      ...current,
      rooms: current.rooms.map((r) => (r.id === updatedRoom.id ? updatedRoom : r)),
    });
  };

  const handleDeleteSelected = useCallback(() => {
    if (selectedItems.length === 0) return;
    const current = projectRef.current;

    const wallIds = new Set(selectedItems.filter((s) => s.type === 'wall').map((s) => s.id));
    const openingIds = new Set(selectedItems.filter((s) => s.type === 'opening').map((s) => s.id));
    const furnIds = new Set(selectedItems.filter((s) => s.type === 'furniture').map((s) => s.id));
    const dimIds = new Set(selectedItems.filter((s) => s.type === 'dimension').map((s) => s.id));
    const roomIds = new Set(selectedItems.filter((s) => s.type === 'room').map((s) => s.id));

    pushHistory({
      ...current,
      walls: current.walls.filter((w) => !wallIds.has(w.id)),
      openings: current.openings.filter((o) => !openingIds.has(o.id)),
      furniture: current.furniture.filter((f) => !furnIds.has(f.id)),
      dimensions: current.dimensions.filter((d) => !dimIds.has(d.id)),
      rooms: current.rooms.filter((r) => !roomIds.has(r.id)),
    });

    setSelectedItems([]);
  }, [pushHistory, selectedItems]);

  const handleDuplicateSelected = useCallback(
    (offset: Point = { x: 30, y: 30 }): SelectionItem[] => {
      if (selectedItems.length === 0) return [];
      const current = projectRef.current;

      const now = Date.now();
      let count = 0;
      const newSelection: SelectionItem[] = [];

      const newWalls: Wall[] = [];
      const newOpenings: Opening[] = [];
      const newFurniture: Furniture[] = [];
      const newDimensions: DimensionItem[] = [];
      const newRooms: RoomTag[] = [];

      selectedItems.forEach((sel) => {
        count++;
        if (sel.type === 'wall') {
          const w = current.walls.find((item) => item.id === sel.id);
          if (w) {
            const id = `w_${now}_${count}`;
            newWalls.push({
              ...w,
              id,
              start: { x: w.start.x + offset.x, y: w.start.y + offset.y },
              end: { x: w.end.x + offset.x, y: w.end.y + offset.y },
            });
            newSelection.push({ id, type: 'wall' });
          }
        } else if (sel.type === 'furniture') {
          const f = current.furniture.find((item) => item.id === sel.id);
          if (f) {
            const id = `furn_${now}_${count}`;
            newFurniture.push({
              ...f,
              id,
              position: { x: f.position.x + offset.x, y: f.position.y + offset.y },
            });
            newSelection.push({ id, type: 'furniture' });
          }
        } else if (sel.type === 'opening') {
          const o = current.openings.find((item) => item.id === sel.id);
          if (o) {
            const id = `op_${now}_${count}`;
            newOpenings.push({
              ...o,
              id,
              position: { x: o.position.x + offset.x, y: o.position.y + offset.y },
            });
            newSelection.push({ id, type: 'opening' });
          }
        } else if (sel.type === 'dimension') {
          const d = current.dimensions.find((item) => item.id === sel.id);
          if (d) {
            const id = `dim_${now}_${count}`;
            newDimensions.push({
              ...d,
              id,
              p1: { x: d.p1.x + offset.x, y: d.p1.y + offset.y },
              p2: { x: d.p2.x + offset.x, y: d.p2.y + offset.y },
            });
            newSelection.push({ id, type: 'dimension' });
          }
        } else if (sel.type === 'room') {
          const r = current.rooms.find((item) => item.id === sel.id);
          if (r) {
            const id = `rm_${now}_${count}`;
            newRooms.push({
              ...r,
              id,
              position: { x: r.position.x + offset.x, y: r.position.y + offset.y },
            });
            newSelection.push({ id, type: 'room' });
          }
        }
      });

      pushHistory({
        ...current,
        walls: [...current.walls, ...newWalls],
        openings: [...current.openings, ...newOpenings],
        furniture: [...current.furniture, ...newFurniture],
        dimensions: [...current.dimensions, ...newDimensions],
        rooms: [...current.rooms, ...newRooms],
      });

      setSelectedItems(newSelection);
      return newSelection;
    },
    [pushHistory, selectedItems]
  );

  const handleRotateSelection = useCallback(() => {
    if (selectedItems.length === 0) return;
    const current = projectRef.current;
    const bounds = getSelectionBoundingBox(selectedItems, {
      walls: current.walls,
      openings: current.openings,
      furniture: current.furniture,
      dimensions: current.dimensions,
      rooms: current.rooms,
    });
    if (!bounds) return;

    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;

    const rotatePoint = (pt: Point): Point => {
      const relX = pt.x - cx;
      const relY = pt.y - cy;
      return {
        x: cx - relY,
        y: cy + relX,
      };
    };

    const selIds = new Set(selectedItems.map((s) => s.id));

    pushHistory({
      ...current,
      walls: current.walls.map((w) => {
        if (!selIds.has(w.id)) return w;
        return {
          ...w,
          start: rotatePoint(w.start),
          end: rotatePoint(w.end),
        };
      }),
      openings: current.openings.map((o) => {
        if (!selIds.has(o.id)) return o;
        return {
          ...o,
          position: rotatePoint(o.position),
          rotation: (o.rotation + 90) % 360,
        };
      }),
      furniture: current.furniture.map((f) => {
        if (!selIds.has(f.id)) return f;
        return {
          ...f,
          position: rotatePoint(f.position),
          rotation: (f.rotation + 90) % 360,
        };
      }),
      dimensions: current.dimensions.map((d) => {
        if (!selIds.has(d.id)) return d;
        return {
          ...d,
          p1: rotatePoint(d.p1),
          p2: rotatePoint(d.p2),
        };
      }),
      rooms: current.rooms.map((r) => {
        if (!selIds.has(r.id)) return r;
        return {
          ...r,
          position: rotatePoint(r.position),
        };
      }),
    });
  }, [pushHistory, selectedItems]);

  const handleBatchUpdate = useCallback(
    (
      updated: {
        walls?: Wall[];
        openings?: Opening[];
        furniture?: Furniture[];
        dimensions?: DimensionItem[];
        rooms?: RoomTag[];
      },
      commit: boolean = false
    ) => {
      const beforeState = projectRef.current;
      let next = { ...beforeState };
      if (updated.walls) {
        const map = new Map(updated.walls.map((w) => [w.id, w]));
        next.walls = next.walls.map((w) => map.get(w.id) || w);
      }
      if (updated.openings) {
        const map = new Map(updated.openings.map((o) => [o.id, o]));
        next.openings = next.openings.map((o) => map.get(o.id) || o);
      }
      if (updated.furniture) {
        const map = new Map(updated.furniture.map((f) => [f.id, f]));
        next.furniture = next.furniture.map((f) => map.get(f.id) || f);
      }
      if (updated.dimensions) {
        const map = new Map(updated.dimensions.map((d) => [d.id, d]));
        next.dimensions = next.dimensions.map((d) => map.get(d.id) || d);
      }
      if (updated.rooms) {
        const map = new Map(updated.rooms.map((r) => [r.id, r]));
        next.rooms = next.rooms.map((r) => map.get(r.id) || r);
      }

      if (commit) {
        if (JSON.stringify(beforeState) !== JSON.stringify(next)) {
          setHistory((prev) => [...prev.slice(-49), beforeState]);
          setRedoStack([]);
          try {
            localStorage.setItem('home2d_project', JSON.stringify(next));
          } catch (e) {}
        }
      }
      setProject(next);
      projectRef.current = next;
    },
    []
  );

  const handleCommitHistory = useCallback(() => {
    if (historySnapshotRef.current) {
      const beforeState = historySnapshotRef.current;
      historySnapshotRef.current = null;
      const currentState = projectRef.current;
      if (JSON.stringify(beforeState) !== JSON.stringify(currentState)) {
        setHistory((prev) => [...prev.slice(-49), beforeState]);
        setRedoStack([]);
        try {
          localStorage.setItem('home2d_project', JSON.stringify(currentState));
        } catch (e) {}
      }
    }
  }, []);

  const handleBatchCreateRoom = useCallback(
    (newWalls: Wall[], newRoom: RoomTag) => {
      const current = projectRef.current;
      pushHistory({
        ...current,
        walls: [...current.walls, ...newWalls],
        rooms: [...current.rooms, newRoom],
      });
    },
    [pushHistory]
  );

  // Quick Room Generator (widthCm, lengthCm)
  const handleQuickCreateRoom = useCallback(
    (widthCm: number, lengthCm: number) => {
      const current = projectRef.current;
      const origin = {
        x: Math.round((-viewport.x + canvasDimensions.width / 2 - (widthCm * viewport.zoom) / 2) / viewport.zoom / 20) * 20,
        y: Math.round((-viewport.y + canvasDimensions.height / 2 - (lengthCm * viewport.zoom) / 2) / viewport.zoom / 20) * 20,
      };

      const newWalls = createQuickRoomWalls(origin, widthCm, lengthCm, activeLayerId, 15);
      const newRoomTag: RoomTag = {
        id: `room_${Date.now()}`,
        name: 'Room',
        position: { x: origin.x + widthCm / 2, y: origin.y + lengthCm / 2 },
        areaSqMeters: Math.round((widthCm / 100) * (lengthCm / 100) * 10) / 10,
        layerId: 'annotations',
      };

      pushHistory({
        ...current,
        walls: [...current.walls, ...newWalls],
        rooms: [...current.rooms, newRoomTag],
      });
      setToolMode('select');
    },
    [viewport, canvasDimensions, activeLayerId, pushHistory]
  );

  // 4. Layer Handlers
  const handleToggleLayerVisibility = (layerId: string) => {
    setProject((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l)),
    }));
  };

  const handleToggleLayerLock = (layerId: string) => {
    setProject((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === layerId ? { ...l, locked: !l.locked } : l)),
    }));
  };

  const itemCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    project.layers.forEach((l) => (counts[l.id] = 0));
    project.walls.forEach((w) => (counts[w.layerId] = (counts[w.layerId] || 0) + 1));
    project.openings.forEach((o) => (counts[o.layerId] = (counts[o.layerId] || 0) + 1));
    project.furniture.forEach((f) => (counts[f.layerId] = (counts[f.layerId] || 0) + 1));
    project.dimensions.forEach((d) => (counts[d.layerId] = (counts[d.layerId] || 0) + 1));
    project.rooms.forEach((r) => (counts[r.layerId] = (counts[r.layerId] || 0) + 1));
    return counts;
  }, [project]);

  // 5. Preset & New Project Handlers
  const handleLoadPreset = (presetName: string) => {
    if (presetName === 'studio') {
      pushHistory(STUDIO_PRESET);
    } else if (presetName === 'blank') {
      pushHistory({
        ...DEFAULT_PRESET,
        name: 'New Floor Plan',
        walls: [],
        openings: [],
        furniture: [],
        dimensions: [],
        rooms: [],
      });
    } else {
      pushHistory(DEFAULT_PRESET);
    }
    handleSelect(null, null);
    handleFitScreen();
  };

  // Zoom and Pan Handlers
  const handleZoomIn = () => {
    setViewport((prev) => ({
      ...prev,
      zoom: Math.min(prev.zoom * 1.25, 4.0),
    }));
  };

  const handleZoomOut = () => {
    setViewport((prev) => ({
      ...prev,
      zoom: Math.max(prev.zoom / 1.25, 0.15),
    }));
  };

  const handleResetZoom = () => {
    setViewport((prev) => ({ ...prev, zoom: 1.0 }));
  };

  const handleFitScreen = () => {
    if (project.walls.length === 0) {
      setViewport({ x: 140, y: 100, zoom: 0.9 });
      return;
    }

    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;

    project.walls.forEach((w) => {
      minX = Math.min(minX, w.start.x, w.end.x);
      minY = Math.min(minY, w.start.y, w.end.y);
      maxX = Math.max(maxX, w.start.x, w.end.x);
      maxY = Math.max(maxY, w.start.y, w.end.y);
    });

    const padding = 100;
    const planWidth = maxX - minX + padding * 2;
    const planHeight = maxY - minY + padding * 2;

    const availableWidth = canvasDimensions.width || 1000;
    const availableHeight = canvasDimensions.height || 700;

    const scaleX = availableWidth / planWidth;
    const scaleY = availableHeight / planHeight;
    const bestZoom = Math.max(0.2, Math.min(scaleX, scaleY, 1.4));

    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    setViewport({
      x: availableWidth / 2 - cx * bestZoom,
      y: availableHeight / 2 - cy * bestZoom,
      zoom: bestZoom,
    });
  };

  // Centralized Unit State Handler (triggers global unit, measurement, & grid snap recalculations)
  const handleSetUnitDisplay = useCallback((disp: UnitDisplay) => {
    const newUnits: UnitType = disp === 'ft_in' ? 'imperial' : 'metric';
    setUnitDisplay(disp);
    setProject((p) => ({ ...p, units: newUnits }));
    setSnapConfig((prev) => ({
      ...prev,
      gridSize: getAdaptiveGridSnap(prev.gridSize, disp),
    }));
  }, []);

  // Cycle units helper (mm -> cm -> m -> ft_in)
  const handleCycleUnitDisplay = useCallback(() => {
    const order: UnitDisplay[] = ['mm', 'cm', 'm', 'ft_in'];
    const nextIdx = (order.indexOf(unitDisplay) + 1) % order.length;
    handleSetUnitDisplay(order[nextIdx]);
  }, [unitDisplay, handleSetUnitDisplay]);

  // Centralized Tool Mode Switcher (clears selection whenever switching away from 'select')
  const handleSelectTool = useCallback((mode: ToolMode) => {
    setToolMode(mode);
    if (mode !== 'select') {
      setSelectedItems([]);
    }
    if (mode !== 'door' && mode !== 'window') setPendingOpeningType(null);
    if (mode !== 'furniture') setPendingFurnitureType(null);
  }, []);

  // Total Estimated Plan Area in m²
  const totalAreaSqM = useMemo(() => {
    if (project.rooms.length > 0) {
      return project.rooms.reduce((acc, r) => acc + (r.areaSqMeters || 0), 0);
    }
    if (project.walls.length >= 4) {
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;
      project.walls.forEach((w) => {
        minX = Math.min(minX, w.start.x, w.end.x);
        minY = Math.min(minY, w.start.y, w.end.y);
        maxX = Math.max(maxX, w.start.x, w.end.x);
        maxY = Math.max(maxY, w.start.y, w.end.y);
      });
      return Math.round((((maxX - minX) * (maxY - minY)) / 10000) * 10) / 10;
    }
    return 0;
  }, [project.rooms, project.walls]);

  const totalObjectsCount =
    project.walls.length +
    project.openings.length +
    project.furniture.length +
    project.dimensions.length +
    project.rooms.length;

  // JSON Import
  const handleLoadFileClick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        try {
          const loaded = await importProjectFromJSON(file);
          pushHistory(loaded);
          handleFitScreen();
        } catch (err) {
          alert('Failed to load file. Ensure it is a valid PlanFlow JSON export.');
        }
      }
    };
    input.click();
  };

  // Global Keyboard Hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleSelectAll();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedItems.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
        return;
      }

      if (e.key === 'Escape') {
        handleSelect(null, null);
        handleSelectTool('select');
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'v') handleSelectTool('select');
      else if (key === 'w') handleSelectTool('wall');
      else if (key === 'd') {
        setPendingOpeningType({
          id: '',
          type: 'door-single',
          wallId: '',
          position: { x: 0, y: 0 },
          width: 90,
          rotation: 0,
          layerId: 'openings',
          flipHinge: false,
          flipSwing: false,
        });
        handleSelectTool('door');
      } else if (key === 'o') {
        setPendingOpeningType({
          id: '',
          type: 'window-standard',
          wallId: '',
          position: { x: 0, y: 0 },
          width: 120,
          rotation: 0,
          layerId: 'openings',
          flipHinge: false,
          flipSwing: false,
        });
        handleSelectTool('window');
      } else if (key === 'f') setIsFurnitureDrawerOpen(true);
      else if (key === 'm') handleSelectTool('dimension');
      else if (key === 'r') handleSelectTool('room');
      else if (key === 't') handleSelectTool('room-tag');
      else if (key === 'h') handleSelectTool('pan');
      else if (key === 'g') setSnapConfig((prev) => ({ ...prev, grid: !prev.grid }));
      else if (key === '+' || key === '=') handleZoomIn();
      else if (key === '-') handleZoomOut();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, handleDeleteSelected, handleSelectAll, handleDuplicateSelected, selectedItems, handleSelectTool, handleSelect]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#faf9f5] flex flex-col font-sans select-none">
      {/* 1. TOP CAD NAVIGATION & TOOL STRIP */}
      <TopNav
        projectName={project.name}
        onRenameProject={(name) => setProject((prev) => ({ ...prev, name }))}
        toolMode={toolMode}
        onSelectTool={handleSelectTool}
        canUndo={history.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onDeleteSelected={handleDeleteSelected}
        hasSelection={selectedItems.length > 0}
        onNewPlan={() => handleLoadPreset('blank')}
        onLoadPreset={handleLoadPreset}
        onSaveJSON={() => exportProjectToJSON(project)}
        onLoadJSON={handleLoadFileClick}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitScreen={handleFitScreen}
        onResetZoom={handleResetZoom}
        snapConfig={snapConfig}
        onToggleSnapGrid={() => setSnapConfig((prev) => ({ ...prev, grid: !prev.grid }))}
        onOpenFurnitureDrawer={() => setIsFurnitureDrawerOpen(true)}
        onQuickCreateRoom={() => handleQuickCreateRoom(450, 500)}
      />

      {/* 2. MAIN CAD WORKSPACE: LEFT SIDEBAR + CANVAS + RIGHT SIDEBAR */}
      <div className="flex-1 w-full flex overflow-hidden relative">
        {/* Collapsible Left Sidebar (Object & Tool Library) */}
        <LeftSidebar
          toolMode={toolMode}
          onSetToolMode={handleSelectTool}
          onSelectFurnitureType={(item) => {
            setPendingFurnitureType({
              id: `furn_${Date.now()}`,
              name: item.name || 'Furniture Block',
              type: item.type || 'bed-double',
              category: item.category || 'bedroom',
              position: { x: 0, y: 0 },
              width: item.width || 160,
              depth: item.depth || 205,
              rotation: 0,
              layerId: activeLayerId,
              showClearance: item.showClearance ?? true,
              clearance: item.clearance,
            });
            handleSelectTool('furniture');
          }}
          onSelectOpeningType={(op) => {
            setPendingOpeningType({
              id: `op_${Date.now()}`,
              type: op.type || 'door-single',
              wallId: '',
              position: { x: 0, y: 0 },
              width: op.width || 90,
              rotation: 0,
              layerId: activeLayerId,
              flipHinge: op.flipHinge || false,
              flipSwing: op.flipSwing || false,
            });
            handleSelectTool(op.type?.startsWith('door') ? 'door' : 'window');
          }}
          onQuickCreateRoom={(w, l) => handleQuickCreateRoom(w, l)}
        />

        {/* Central 2D Drafting Canvas Container */}
        <div ref={canvasContainerRef} className="relative flex-1 h-full overflow-hidden bg-[#faf9f5]">
          {/* CAD Rulers (Top & Left) */}
          <CanvasRulers
            viewport={viewport}
            cursorWorldPos={cursorWorldPos}
            width={canvasDimensions.width}
            height={canvasDimensions.height}
            unitDisplay={unitDisplay}
            units={project.units}
            onToggleUnitDisplay={handleCycleUnitDisplay}
          />

          {/* SVG 2D Interactive Drafting Engine */}
          <Canvas2D
            walls={project.walls}
            openings={project.openings}
            furniture={project.furniture}
            dimensions={project.dimensions}
            rooms={project.rooms}
            layers={project.layers}
            toolMode={toolMode}
            snapConfig={snapConfig}
            units={project.units}
            unitDisplay={unitDisplay}
            selectedId={selectedId}
            selectedType={selectedType}
            selectedItems={selectedItems}
            onSelect={handleSelect}
            onSelectItems={handleSelectItems}
            onDuplicateSelected={handleDuplicateSelected}
            onDragStart={handleDragStart}
            onBatchUpdate={handleBatchUpdate}
            onCommitHistory={handleCommitHistory}
            onUpdateWall={handleUpdateWall}
            onAddWall={handleAddWall}
            onUpdateOpening={handleUpdateOpening}
            onAddOpening={handleAddOpening}
            onUpdateFurniture={handleUpdateFurniture}
            onAddFurniture={handleAddFurniture}
            onAddDimension={handleAddDimension}
            onUpdateDimension={handleUpdateDimension}
            onAddRoomTag={handleAddRoomTag}
            onUpdateRoomTag={handleUpdateRoomTag}
            onBatchCreateRoom={handleBatchCreateRoom}
            activeLayerId={activeLayerId}
            pendingFurnitureType={pendingFurnitureType}
            pendingOpeningType={pendingOpeningType}
            dimensionStyle={project.dimensionStyle || DEFAULT_DIMENSION_STYLE}
            viewport={viewport}
            onViewportChange={setViewport}
            cursorWorldPos={cursorWorldPos}
            onCursorWorldChange={setCursorWorldPos}
          />
        </div>

        {/* Right Sidebar: Properties Inspector & Layer Manager */}
        <RightSidebar
          selectedId={selectedId}
          selectedType={selectedType}
          selectedItems={selectedItems}
          walls={project.walls}
          openings={project.openings}
          furniture={project.furniture}
          dimensions={project.dimensions}
          rooms={project.rooms}
          layers={project.layers}
          units={project.units}
          unitDisplay={unitDisplay}
          scale={project.scale}
          snapConfig={snapConfig}
          activeLayerId={activeLayerId}
          itemCounts={itemCounts}
          onCloseSelection={() => handleSelect(null, null)}
          onDuplicateSelected={handleDuplicateSelected}
          onRotateSelection={handleRotateSelection}
          onBatchUpdate={handleBatchUpdate}
          onUpdateWall={handleUpdateWall}
          onBatchUpdateWalls={handleBatchUpdateWalls}
          onUpdateOpening={handleUpdateOpening}
          onUpdateFurniture={handleUpdateFurniture}
          onUpdateDimension={handleUpdateDimension}
          dimensionStyle={project.dimensionStyle || DEFAULT_DIMENSION_STYLE}
          onUpdateDimensionStyle={handleUpdateDimensionStyle}
          onUpdateRoomTag={handleUpdateRoomTag}
          onDeleteSelected={handleDeleteSelected}
          onUpdateUnits={(_u, disp) => handleSetUnitDisplay(disp)}
          onUpdateScale={(sc) => setProject((prev) => ({ ...prev, scale: sc }))}
          onUpdateSnapConfig={(cfg) => setSnapConfig((prev) => ({ ...prev, ...cfg }))}
          onSelectActiveLayer={setActiveLayerId}
          onToggleLayerVisibility={handleToggleLayerVisibility}
          onToggleLayerLock={handleToggleLayerLock}
        />
      </div>

      {/* 3. BOTTOM AUTOCAD-STYLE STATUS & CONSTRAINTS BAR */}
      <StatusBar
        cursorWorldPos={cursorWorldPos}
        zoom={viewport.zoom}
        snapConfig={snapConfig}
        onUpdateSnapConfig={(cfg) => setSnapConfig((prev) => ({ ...prev, ...cfg }))}
        totalObjects={totalObjectsCount}
        units={project.units}
        unitDisplay={unitDisplay}
        onToggleUnitDisplay={handleCycleUnitDisplay}
        scale={project.scale}
        onChangeScale={(sc) => setProject((prev) => ({ ...prev, scale: sc }))}
        totalAreaSqM={totalAreaSqM}
      />

      {/* 4. FURNITURE SPACE OPTIMIZATION DRAWER */}
      <FurnitureDrawer
        isOpen={isFurnitureDrawerOpen}
        onClose={() => setIsFurnitureDrawerOpen(false)}
        onSelectFurnitureTemplate={(furn) => {
          setPendingFurnitureType(furn);
          handleSelectTool('furniture');
        }}
        units={project.units}
        unitDisplay={unitDisplay}
        activeLayerId={activeLayerId}
      />

      {/* 5. ARCHITECTURAL PDF EXPORT MODAL */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        project={project}
      />
    </div>
  );
}
