import React, { useState, useEffect } from 'react';
import {
  X,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Shield,
  Trash2,
  Sliders,
  Layers as LayersIcon,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  AlertTriangle,
  PanelRightClose,
  PanelRight,
  FileText,
  Grid,
  Copy,
  Maximize,
  Compass,
  Square,
  Sparkles,
  CornerDownLeft,
  Ruler,
  Type,
  Palette,
  Check,
  RotateCcw,
} from 'lucide-react';
import {
  Wall,
  Opening,
  Furniture,
  DimensionItem,
  RoomTag,
  Layer,
  UnitType,
  UnitDisplay,
  SnapConfig,
  SelectionItem,
  Point,
  DimensionStyleConfig,
  DEFAULT_DIMENSION_STYLE,
} from '../types';
import {
  formatMeasurement,
  dist,
  formatArea,
  getSelectionBoundingBox,
  parseMeasurementInput,
  GRID_SNAP_OPTIONS,
} from '../utils/geometry';
import {
  resizeWallNumerically,
  setWallAngle,
  setWallCoordinates,
  resizeRectangleRoom,
  getRoomBoundingBox,
  syncOpeningsWithWalls,
} from '../utils/geometryEngine';

interface RightSidebarProps {
  selectedId: string | null;
  selectedType: 'wall' | 'opening' | 'furniture' | 'dimension' | 'room' | null;
  selectedItems?: SelectionItem[];
  walls: Wall[];
  openings: Opening[];
  furniture: Furniture[];
  dimensions: DimensionItem[];
  rooms: RoomTag[];
  layers: Layer[];
  units: UnitType;
  unitDisplay: UnitDisplay;
  scale: string;
  snapConfig: SnapConfig;
  activeLayerId: string;
  itemCounts: Record<string, number>;
  onCloseSelection: () => void;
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
  onUpdateWall: (wall: Wall) => void;
  onBatchUpdateWalls?: (walls: Wall[]) => void;
  onUpdateOpening: (opening: Opening) => void;
  onUpdateFurniture: (furniture: Furniture) => void;
  onUpdateDimension: (dim: DimensionItem) => void;
  dimensionStyle?: DimensionStyleConfig;
  onUpdateDimensionStyle?: (style: Partial<DimensionStyleConfig>, applyToAll?: boolean) => void;
  onUpdateRoomTag: (room: RoomTag) => void;
  onDeleteSelected: () => void;
  onDuplicateSelected?: () => void;
  onRotateSelection?: () => void;
  onUpdateUnits: (units: UnitType, display: UnitDisplay) => void;
  onUpdateScale: (scale: string) => void;
  onUpdateSnapConfig: (cfg: Partial<SnapConfig>) => void;
  onSelectActiveLayer: (layerId: string) => void;
  onToggleLayerVisibility: (layerId: string) => void;
  onToggleLayerLock: (layerId: string) => void;
}

const DIMENSION_COLOR_PALETTE = [
  { name: 'Amber CAD', value: '#b45309' },
  { name: 'Charcoal', value: '#1c1917' },
  { name: 'Slate Gray', value: '#334155' },
  { name: 'Blueprint Navy', value: '#1d4ed8' },
  { name: 'Crimson Redline', value: '#b91c1c' },
  { name: 'Emerald Green', value: '#0f766e' },
];

export const RightSidebar: React.FC<RightSidebarProps> = ({
  selectedId,
  selectedType,
  selectedItems = [],
  walls,
  openings,
  furniture,
  dimensions,
  rooms,
  layers,
  units,
  unitDisplay,
  scale,
  snapConfig,
  activeLayerId,
  itemCounts,
  onCloseSelection,
  onBatchUpdate,
  onUpdateWall,
  onBatchUpdateWalls,
  onUpdateOpening,
  onUpdateFurniture,
  onUpdateDimension,
  dimensionStyle,
  onUpdateDimensionStyle,
  onUpdateRoomTag,
  onDeleteSelected,
  onDuplicateSelected,
  onRotateSelection,
  onUpdateUnits,
  onUpdateScale,
  onUpdateSnapConfig,
  onSelectActiveLayer,
  onToggleLayerVisibility,
  onToggleLayerLock,
}) => {
  const [activeTab, setActiveTab] = useState<'properties' | 'layers'>('properties');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [dimAppliedToast, setDimAppliedToast] = useState(false);

  const currentDimStyle: DimensionStyleConfig = dimensionStyle || DEFAULT_DIMENSION_STYLE;

  const isMultiSelection = selectedItems && selectedItems.length > 1;

  const combinedBounds = React.useMemo(() => {
    if (!selectedItems || selectedItems.length === 0) return null;
    return getSelectionBoundingBox(selectedItems, { walls, openings, furniture, dimensions, rooms });
  }, [selectedItems, walls, openings, furniture, dimensions, rooms]);

  const selectedWallsCount = selectedItems ? selectedItems.filter((s) => s.type === 'wall').length : 0;
  const selectedOpeningsCount = selectedItems ? selectedItems.filter((s) => s.type === 'opening').length : 0;
  const selectedFurnCount = selectedItems ? selectedItems.filter((s) => s.type === 'furniture').length : 0;
  const selectedDimsCount = selectedItems ? selectedItems.filter((s) => s.type === 'dimension').length : 0;
  const selectedRoomsCount = selectedItems ? selectedItems.filter((s) => s.type === 'room').length : 0;

  // Selected item lookup
  const wall = selectedType === 'wall' ? walls.find((w) => w.id === selectedId) : null;
  const opening = selectedType === 'opening' ? openings.find((o) => o.id === selectedId) : null;
  const item = selectedType === 'furniture' ? furniture.find((f) => f.id === selectedId) : null;
  const dim = selectedType === 'dimension' ? dimensions.find((d) => d.id === selectedId) : null;
  const room = selectedType === 'room' ? rooms.find((r) => r.id === selectedId) : null;

  // Local Form Inputs for Precision Numerical Editing
  const [wallLengthInput, setWallLengthInput] = useState('');
  const [wallAngleInput, setWallAngleInput] = useState('0');
  const [wallStartXInput, setWallStartXInput] = useState('');
  const [wallStartYInput, setWallStartYInput] = useState('');
  const [wallEndXInput, setWallEndXInput] = useState('');
  const [wallEndYInput, setWallEndYInput] = useState('');

  const [furnWidthInput, setFurnWidthInput] = useState('');
  const [furnDepthInput, setFurnDepthInput] = useState('');
  const [furnPosXInput, setFurnPosXInput] = useState('');
  const [furnPosYInput, setFurnPosYInput] = useState('');

  const [roomWidthInput, setRoomWidthInput] = useState('');
  const [roomLengthInput, setRoomLengthInput] = useState('');

  // Synchronize Wall Form State
  useEffect(() => {
    if (wall) {
      const lengthCm = dist(wall.start, wall.end);
      let valStr = '';
      if (unitDisplay === 'mm') valStr = String(Math.round(lengthCm * 10));
      else if (unitDisplay === 'cm') valStr = String(Math.round(lengthCm));
      else if (unitDisplay === 'm') valStr = (lengthCm / 100).toFixed(2);
      else if (unitDisplay === 'ft_in') {
        const totalInches = lengthCm / 2.54;
        valStr = (totalInches / 12).toFixed(2);
      }
      setWallLengthInput(valStr);

      const dx = wall.end.x - wall.start.x;
      const dy = wall.end.y - wall.start.y;
      let deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
      if (deg < 0) deg += 360;
      setWallAngleInput(String(deg));

      setWallStartXInput(String(Math.round(wall.start.x)));
      setWallStartYInput(String(Math.round(wall.start.y)));
      setWallEndXInput(String(Math.round(wall.end.x)));
      setWallEndYInput(String(Math.round(wall.end.y)));
    }
  }, [wall, unitDisplay]);

  // Synchronize Furniture Form State
  useEffect(() => {
    if (item) {
      let wStr = '';
      let dStr = '';
      if (unitDisplay === 'mm') {
        wStr = String(Math.round(item.width * 10));
        dStr = String(Math.round(item.depth * 10));
      } else if (unitDisplay === 'cm') {
        wStr = String(Math.round(item.width));
        dStr = String(Math.round(item.depth));
      } else if (unitDisplay === 'm') {
        wStr = (item.width / 100).toFixed(2);
        dStr = (item.depth / 100).toFixed(2);
      } else if (unitDisplay === 'ft_in') {
        wStr = (item.width / 2.54 / 12).toFixed(2);
        dStr = (item.depth / 2.54 / 12).toFixed(2);
      }
      setFurnWidthInput(wStr);
      setFurnDepthInput(dStr);
      setFurnPosXInput(String(Math.round(item.position.x)));
      setFurnPosYInput(String(Math.round(item.position.y)));
    }
  }, [item, unitDisplay]);

  // Synchronize Room Form State
  useEffect(() => {
    if (room) {
      const b = getRoomBoundingBox(room, walls);
      const w = b.width || room.width || 400;
      const l = b.length || room.length || 500;
      if (unitDisplay === 'mm') {
        setRoomWidthInput(String(Math.round(w * 10)));
        setRoomLengthInput(String(Math.round(l * 10)));
      } else if (unitDisplay === 'cm') {
        setRoomWidthInput(String(Math.round(w)));
        setRoomLengthInput(String(Math.round(l)));
      } else if (unitDisplay === 'm') {
        setRoomWidthInput((w / 100).toFixed(2));
        setRoomLengthInput((l / 100).toFixed(2));
      } else {
        const totalInchesW = w / 2.54;
        const totalInchesL = l / 2.54;
        setRoomWidthInput(`${Math.floor(totalInchesW / 12)}' ${Math.round(totalInchesW % 12)}"`);
        setRoomLengthInput(`${Math.floor(totalInchesL / 12)}' ${Math.round(totalInchesL % 12)}"`);
      }
    }
  }, [room, walls, unitDisplay]);

  // Submit Handlers for Wall Numerical Edits
  const handleWallLengthSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!wall) return;
    const parsedCm = parseMeasurementInput(wallLengthInput, unitDisplay);
    if (parsedCm && parsedCm > 10) {
      if (onBatchUpdateWalls) {
        const updated = resizeWallNumerically(walls, wall.id, parsedCm, 'start');
        onBatchUpdateWalls(updated);
      } else {
        const updated = resizeWallNumerically(walls, wall.id, parsedCm, 'start');
        const target = updated.find((w) => w.id === wall.id);
        if (target) onUpdateWall(target);
      }
    }
  };

  const handleWallAngleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!wall) return;
    const deg = parseFloat(wallAngleInput);
    if (!isNaN(deg)) {
      const updated = setWallAngle(walls, wall.id, deg, 'start');
      if (onBatchUpdateWalls) {
        onBatchUpdateWalls(updated);
      } else {
        const target = updated.find((w) => w.id === wall.id);
        if (target) onUpdateWall(target);
      }
    }
  };

  const handleWallCoordsSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!wall) return;
    const sx = parseFloat(wallStartXInput);
    const sy = parseFloat(wallStartYInput);
    const ex = parseFloat(wallEndXInput);
    const ey = parseFloat(wallEndYInput);
    if (!isNaN(sx) && !isNaN(sy) && !isNaN(ex) && !isNaN(ey)) {
      const updated = setWallCoordinates(walls, wall.id, { x: sx, y: sy }, { x: ex, y: ey });
      if (onBatchUpdateWalls) {
        onBatchUpdateWalls(updated);
      } else {
        const target = updated.find((w) => w.id === wall.id);
        if (target) onUpdateWall(target);
      }
    }
  };

  // Submit Handlers for Furniture
  const handleFurnDimensionsSubmit = () => {
    if (!item) return;
    const wCm = parseMeasurementInput(furnWidthInput, unitDisplay);
    const dCm = parseMeasurementInput(furnDepthInput, unitDisplay);
    if (wCm && dCm && wCm > 5 && dCm > 5) {
      onUpdateFurniture({ ...item, width: Math.round(wCm), depth: Math.round(dCm) });
    }
  };

  const handleFurnPosSubmit = () => {
    if (!item) return;
    const x = parseFloat(furnPosXInput);
    const y = parseFloat(furnPosYInput);
    if (!isNaN(x) && !isNaN(y)) {
      onUpdateFurniture({ ...item, position: { x, y } });
    }
  };

  // Submit Handler for Room Width & Length
  const handleRoomDimensionsSubmit = () => {
    if (!room) return;
    const wCm = parseMeasurementInput(roomWidthInput, units, unitDisplay);
    const lCm = parseMeasurementInput(roomLengthInput, units, unitDisplay);
    if (wCm && lCm && wCm >= 30 && lCm >= 30) {
      const { updatedWalls, updatedRoom } = resizeRectangleRoom(walls, room, wCm, lCm);
      const updatedOpenings = syncOpeningsWithWalls(openings, updatedWalls);
      if (onBatchUpdate) {
        onBatchUpdate(
          {
            walls: updatedWalls,
            rooms: rooms.map((r) => (r.id === updatedRoom.id ? updatedRoom : r)),
            openings: updatedOpenings,
          },
          true
        );
      } else {
        if (onBatchUpdateWalls && updatedWalls !== walls) {
          onBatchUpdateWalls(updatedWalls);
        }
        onUpdateRoomTag(updatedRoom);
      }
    }
  };

  // Summary statistics for plan
  const totalWalls = walls.length;
  const totalOpenings = openings.length;
  const totalFurn = furniture.length;
  const totalDimensions = dimensions.length;
  const totalRooms = rooms.length;

  // Estimated gross floor area
  let grossAreaSqM = 0;
  if (walls.length >= 4) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    walls.forEach((w) => {
      minX = Math.min(minX, w.start.x, w.end.x);
      minY = Math.min(minY, w.start.y, w.end.y);
      maxX = Math.max(maxX, w.start.x, w.end.x);
      maxY = Math.max(maxY, w.start.y, w.end.y);
    });
    if (minX < maxX && minY < maxY) {
      grossAreaSqM = ((maxX - minX) * (maxY - minY)) / 10000;
    }
  }

  if (isCollapsed) {
    return (
      <div className="w-12 h-full bg-[#fcfbf9] border-l border-stone-200 flex flex-col items-center py-3 z-10 select-none">
        <button
          id="btn-expand-right-sidebar"
          onClick={() => setIsCollapsed(false)}
          title="Expand Inspector"
          className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 rounded-md transition-colors"
        >
          <PanelRight size={18} />
        </button>
        <div className="w-6 h-px bg-stone-200 my-2" />
        <button
          onClick={() => {
            setIsCollapsed(false);
            setActiveTab('properties');
          }}
          title="Properties"
          className={`p-2 rounded-md my-1 ${activeTab === 'properties' ? 'text-amber-900 bg-amber-100' : 'text-stone-600'}`}
        >
          <Sliders size={17} />
        </button>
        <button
          onClick={() => {
            setIsCollapsed(false);
            setActiveTab('layers');
          }}
          title="Layers"
          className={`p-2 rounded-md my-1 ${activeTab === 'layers' ? 'text-amber-900 bg-amber-100' : 'text-stone-600'}`}
        >
          <LayersIcon size={17} />
        </button>
      </div>
    );
  }

  return (
    <aside
      id="planflow-right-sidebar"
      className="w-80 h-full bg-[#fcfbf9] border-l border-stone-200 flex flex-col z-10 select-none overflow-hidden"
    >
      {/* Tab Switcher Header */}
      <div className="h-12 border-b border-stone-200 px-3 flex items-center justify-between">
        <div className="flex items-center gap-1 bg-stone-200/70 p-0.5 rounded-lg text-xs font-semibold">
          <button
            id="tab-btn-properties"
            onClick={() => setActiveTab('properties')}
            className={`px-3 py-1 rounded-md transition-colors ${
              activeTab === 'properties'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Properties
          </button>
          <button
            id="tab-btn-layers"
            onClick={() => setActiveTab('layers')}
            className={`px-3 py-1 rounded-md transition-colors ${
              activeTab === 'layers'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Layers
          </button>
        </div>

        <button
          id="btn-collapse-right-sidebar"
          onClick={() => setIsCollapsed(true)}
          title="Collapse Inspector"
          className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 rounded-md transition-colors"
        >
          <PanelRightClose size={16} />
        </button>
      </div>

      {/* Tab Content Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
        {activeTab === 'layers' ? (
          /* LAYER MANAGER TAB */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Project Layers ({layers.length})
              </span>
              <span className="text-[10px] text-stone-400 font-mono-cad">CAD Standard</span>
            </div>

            <div className="space-y-1">
              {layers.map((layer) => {
                const isActive = activeLayerId === layer.id;
                const count = itemCounts[layer.id] || 0;

                return (
                  <div
                    key={layer.id}
                    id={`layer-item-${layer.id}`}
                    onClick={() => onSelectActiveLayer(layer.id)}
                    className={`flex items-center justify-between p-2 rounded-lg border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-stone-100 border-amber-500/60 shadow-2xs'
                        : 'bg-white border-stone-200/80 hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: layer.color }}
                      />
                      <span className={`truncate font-medium ${isActive ? 'text-stone-900 font-bold' : 'text-stone-700'}`}>
                        {layer.name}
                      </span>
                      <span className="text-[10px] text-stone-400 font-mono-cad ml-1">
                        ({count})
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => onToggleLayerVisibility(layer.id)}
                        title={layer.visible ? 'Hide Layer' : 'Show Layer'}
                        className={`p-1 rounded hover:bg-stone-200 transition-colors ${
                          layer.visible ? 'text-stone-600' : 'text-stone-400'
                        }`}
                      >
                        {layer.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                      </button>
                      <button
                        onClick={() => onToggleLayerLock(layer.id)}
                        title={layer.locked ? 'Unlock Layer' : 'Lock Layer'}
                        className={`p-1 rounded hover:bg-stone-200 transition-colors ${
                          layer.locked ? 'text-amber-700' : 'text-stone-400'
                        }`}
                      >
                        {layer.locked ? <Lock size={13} /> : <Unlock size={13} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-2.5 bg-stone-100/70 border border-stone-200 rounded-lg text-[11px] text-stone-500 leading-relaxed">
              Selected active layer determines where newly drawn walls, openings, furniture, and dimensions are placed.
            </div>
          </div>
        ) : (
          /* PROPERTIES TAB */
          <div>
            {isMultiSelection ? (
              /* MULTI-SELECTION GROUP INSPECTOR */
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-stone-200">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                      Selection Group
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold font-mono-cad">
                      {selectedItems.length} items
                    </span>
                  </div>
                  <button
                    onClick={onCloseSelection}
                    title="Deselect All (Esc)"
                    className="p-1 text-stone-400 hover:text-stone-700 rounded transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* Combined Bounding Dimensions */}
                {combinedBounds && (
                  <div className="bg-white border border-stone-200 rounded-lg p-3 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                      Enclosure Bounds
                    </span>
                    <div className="grid grid-cols-2 gap-2 font-mono-cad text-xs">
                      <div className="p-2 bg-stone-50 rounded border border-stone-200/80">
                        <span className="text-[10px] text-stone-500 block">Total Width</span>
                        <span className="font-semibold text-stone-900">
                          {formatMeasurement(combinedBounds.width, units, unitDisplay)}
                        </span>
                      </div>
                      <div className="p-2 bg-stone-50 rounded border border-stone-200/80">
                        <span className="text-[10px] text-stone-500 block">Total Height</span>
                        <span className="font-semibold text-stone-900">
                          {formatMeasurement(combinedBounds.height, units, unitDisplay)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Contained Objects Breakdown */}
                <div className="bg-white border border-stone-200 rounded-lg p-3 space-y-2 text-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                    Contained Objects
                  </span>
                  <div className="space-y-1.5 font-mono-cad text-[11px]">
                    {selectedWallsCount > 0 && (
                      <div className="flex justify-between text-stone-700">
                        <span>Walls:</span>
                        <span className="font-semibold text-stone-900">{selectedWallsCount}</span>
                      </div>
                    )}
                    {selectedOpeningsCount > 0 && (
                      <div className="flex justify-between text-stone-700">
                        <span>Doors / Windows:</span>
                        <span className="font-semibold text-stone-900">{selectedOpeningsCount}</span>
                      </div>
                    )}
                    {selectedFurnCount > 0 && (
                      <div className="flex justify-between text-stone-700">
                        <span>Furniture:</span>
                        <span className="font-semibold text-stone-900">{selectedFurnCount}</span>
                      </div>
                    )}
                    {selectedDimsCount > 0 && (
                      <div className="flex justify-between text-stone-700">
                        <span>Dimensions:</span>
                        <span className="font-semibold text-stone-900">{selectedDimsCount}</span>
                      </div>
                    )}
                    {selectedRoomsCount > 0 && (
                      <div className="flex justify-between text-stone-700">
                        <span>Rooms:</span>
                        <span className="font-semibold text-stone-900">{selectedRoomsCount}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Operations */}
                <div className="space-y-2 pt-2 border-t border-stone-200">
                  {onRotateSelection && (
                    <button
                      onClick={onRotateSelection}
                      className="w-full flex items-center justify-center gap-2 py-2 bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 rounded-md font-medium text-xs transition-colors shadow-sm"
                    >
                      <RotateCw size={14} className="text-stone-600" />
                      Rotate Group 90° (R)
                    </button>
                  )}
                  {onDuplicateSelected && (
                    <button
                      onClick={onDuplicateSelected}
                      className="w-full flex items-center justify-center gap-2 py-2 bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 rounded-md font-medium text-xs transition-colors shadow-sm"
                    >
                      <Copy size={14} className="text-stone-600" />
                      Duplicate Selection (Ctrl+D)
                    </button>
                  )}
                  <button
                    onClick={onDeleteSelected}
                    className="w-full flex items-center justify-center gap-2 py-2 bg-stone-100 hover:bg-red-50 text-stone-700 hover:text-red-700 border border-stone-200 hover:border-red-200 rounded-md font-medium text-xs transition-colors"
                  >
                    <Trash2 size={14} />
                    Delete {selectedItems.length} Items (Del)
                  </button>
                  <button
                    onClick={onCloseSelection}
                    className="w-full py-1.5 text-center text-stone-500 hover:text-stone-800 text-xs font-medium transition-colors"
                  >
                    Clear Selection (Esc)
                  </button>
                </div>
              </div>
            ) : !selectedId || !selectedType ? (
              /* DOCUMENT LEVEL SETTINGS */
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-stone-200">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    Document Settings
                  </span>
                  <span className="text-[10px] text-stone-400 font-mono-cad">PlanFlow CAD</span>
                </div>

                {/* Units Setting */}
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1.5">
                    Measurement Units
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { id: 'mm', label: 'mm', sys: 'metric' as UnitType },
                      { id: 'cm', label: 'cm', sys: 'metric' as UnitType },
                      { id: 'm', label: 'm', sys: 'metric' as UnitType },
                      { id: 'ft_in', label: 'ft / in', sys: 'imperial' as UnitType },
                    ].map((u) => {
                      const isSelected = unitDisplay === u.id;
                      return (
                        <button
                          key={u.id}
                          id={`btn-unit-${u.id}`}
                          onClick={() => onUpdateUnits(u.sys, u.id as UnitDisplay)}
                          className={`py-1.5 text-center font-mono-cad rounded-md border text-xs font-semibold transition-colors ${
                            isSelected
                              ? 'bg-stone-900 text-white border-stone-900'
                              : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                          }`}
                        >
                          {u.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Snapping Precision Toggles */}
                <div className="space-y-2 pt-2 border-t border-stone-200">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block mb-1">
                    Snapping & Precision
                  </span>

                  <div className="flex items-center justify-between">
                    <span className="text-stone-700">Grid Snap</span>
                    <input
                      type="checkbox"
                      checked={snapConfig.grid}
                      onChange={(e) => onUpdateSnapConfig({ grid: e.target.checked })}
                      className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-stone-700">Endpoint Snap (OSNAP)</span>
                    <input
                      type="checkbox"
                      checked={snapConfig.endpoints}
                      onChange={(e) => onUpdateSnapConfig({ endpoints: e.target.checked })}
                      className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-stone-700">Midpoint Snap</span>
                    <input
                      type="checkbox"
                      checked={snapConfig.midpoints}
                      onChange={(e) => onUpdateSnapConfig({ midpoints: e.target.checked })}
                      className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-stone-700">Ortho / 45° Angle Snap</span>
                    <input
                      type="checkbox"
                      checked={snapConfig.ortho}
                      onChange={(e) => onUpdateSnapConfig({ ortho: e.target.checked })}
                      className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                    />
                  </div>
                </div>

                {/* DIMENSION STYLING & READABILITY SECTION */}
                <div className="pt-2 border-t border-stone-200 space-y-3">
                  <div className="flex items-center justify-between pb-1 border-b border-stone-200">
                    <div className="flex items-center gap-1.5">
                      <Ruler size={13} className="text-amber-800" />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-stone-700">
                        Dimension Styling
                      </span>
                    </div>
                    <span className="text-[10px] text-stone-400 font-mono-cad">Plan Readability</span>
                  </div>

                  {/* Live Interactive CAD Dimension String Preview Card */}
                  <div className="bg-stone-50 border border-stone-200 rounded-lg p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-stone-500">
                      <span>Live Dimension Preview</span>
                      <span className="font-mono-cad text-stone-700 font-bold">
                        {currentDimStyle.textSize}px text • {currentDimStyle.lineThickness.toFixed(1)}px line
                      </span>
                    </div>
                    <div className="bg-white border border-stone-200 rounded-md p-2 flex items-center justify-center h-14 overflow-hidden relative shadow-xs">
                      <svg className="w-full h-10" viewBox="0 0 220 40">
                        {/* Witness lines */}
                        <line
                          x1="30"
                          y1="34"
                          x2="30"
                          y2="8"
                          stroke={currentDimStyle.lineColor}
                          strokeOpacity={0.65}
                          strokeWidth={Math.max(0.6, currentDimStyle.lineThickness * 0.7)}
                        />
                        <line
                          x1="190"
                          y1="34"
                          x2="190"
                          y2="8"
                          stroke={currentDimStyle.lineColor}
                          strokeOpacity={0.65}
                          strokeWidth={Math.max(0.6, currentDimStyle.lineThickness * 0.7)}
                        />
                        {/* Dimension Line */}
                        <line
                          x1="30"
                          y1="16"
                          x2="190"
                          y2="16"
                          stroke={currentDimStyle.lineColor}
                          strokeWidth={currentDimStyle.lineThickness}
                        />
                        {/* 45° CAD Slash Ticks */}
                        {currentDimStyle.showTickMarks !== false && (
                          <>
                            <line
                              x1="24"
                              y1="22"
                              x2="36"
                              y2="10"
                              stroke={currentDimStyle.lineColor}
                              strokeWidth={Math.max(1.3, currentDimStyle.lineThickness * 1.35)}
                              strokeLinecap="round"
                            />
                            <line
                              x1="184"
                              y1="22"
                              x2="196"
                              y2="10"
                              stroke={currentDimStyle.lineColor}
                              strokeWidth={Math.max(1.3, currentDimStyle.lineThickness * 1.35)}
                              strokeLinecap="round"
                            />
                          </>
                        )}
                        {/* Dimension Text with optional badge */}
                        <g transform="translate(110, 16)">
                          {currentDimStyle.showBackgroundBadge !== false && (
                            <rect
                              x={-Math.max(28, (currentDimStyle.textSize * 4 + 16) / 2)}
                              y={-(currentDimStyle.textSize + 6) / 2}
                              width={Math.max(56, currentDimStyle.textSize * 4 + 16)}
                              height={currentDimStyle.textSize + 6}
                              rx={3}
                              fill="#ffffff"
                              fillOpacity={0.96}
                              stroke={currentDimStyle.lineColor}
                              strokeWidth={Math.max(0.7, currentDimStyle.lineThickness * 0.75)}
                            />
                          )}
                          <text
                            x="0"
                            y="0"
                            fill={currentDimStyle.textColor}
                            fontSize={currentDimStyle.textSize}
                            fontWeight="700"
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            480 cm
                          </text>
                        </g>
                      </svg>
                    </div>
                  </div>

                  {/* 1. Text Size Control */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold text-stone-600 flex items-center gap-1">
                        <Type size={12} className="text-stone-400" />
                        <span>Dimension Text Size</span>
                      </span>
                      <span className="text-[11px] font-mono-cad font-bold text-amber-800">
                        {currentDimStyle.textSize} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={7}
                      max={16}
                      step={1}
                      value={currentDimStyle.textSize}
                      onChange={(e) => onUpdateDimensionStyle?.({ textSize: Number(e.target.value) })}
                      className="w-full accent-amber-600 cursor-pointer h-1.5 bg-stone-200 rounded-lg appearance-none"
                    />
                    <div className="grid grid-cols-5 gap-1 mt-1.5">
                      {[
                        { size: 7, label: '7pt' },
                        { size: 9, label: '9pt' },
                        { size: 11, label: '11pt' },
                        { size: 13, label: '13pt' },
                        { size: 15, label: '15pt' },
                      ].map((preset) => (
                        <button
                          key={preset.size}
                          type="button"
                          onClick={() => onUpdateDimensionStyle?.({ textSize: preset.size })}
                          className={`py-1 text-[10px] font-mono-cad rounded border transition-colors ${
                            currentDimStyle.textSize === preset.size
                              ? 'bg-amber-700 text-white border-amber-700 font-bold'
                              : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. Text Color Palette */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-stone-600 flex items-center gap-1">
                        <Palette size={12} className="text-stone-400" />
                        <span>Text Color</span>
                      </span>
                      <span className="text-[10px] font-mono-cad text-stone-500 uppercase">
                        {currentDimStyle.textColor}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {DIMENSION_COLOR_PALETTE.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          title={c.name}
                          onClick={() => onUpdateDimensionStyle?.({ textColor: c.value })}
                          className={`w-6 h-6 rounded-md border flex items-center justify-center transition-all ${
                            currentDimStyle.textColor.toLowerCase() === c.value.toLowerCase()
                              ? 'ring-2 ring-amber-600 ring-offset-1 scale-110 border-stone-800'
                              : 'border-stone-300 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.value }}
                        >
                          {currentDimStyle.textColor.toLowerCase() === c.value.toLowerCase() && (
                            <Check size={11} className="text-white drop-shadow" />
                          )}
                        </button>
                      ))}
                      <label
                        className="relative w-6 h-6 rounded-md border border-stone-300 cursor-pointer overflow-hidden flex items-center justify-center bg-white hover:border-stone-500 transition-colors"
                        title="Custom text color"
                      >
                        <input
                          type="color"
                          value={currentDimStyle.textColor}
                          onChange={(e) => onUpdateDimensionStyle?.({ textColor: e.target.value })}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        />
                        <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: currentDimStyle.textColor }} />
                      </label>
                    </div>
                  </div>

                  {/* 3. Line & Witness Color */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-stone-600 flex items-center gap-1">
                        <span className="w-2.5 h-0.5 bg-stone-500 inline-block rounded" />
                        <span>Line & Tick Color</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateDimensionStyle?.({ lineColor: currentDimStyle.textColor })}
                        className="text-[10px] text-amber-800 hover:text-amber-950 underline font-medium"
                      >
                        Sync with Text
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {DIMENSION_COLOR_PALETTE.map((c) => (
                        <button
                          key={`line-${c.value}`}
                          type="button"
                          title={c.name}
                          onClick={() => onUpdateDimensionStyle?.({ lineColor: c.value })}
                          className={`w-6 h-6 rounded-md border flex items-center justify-center transition-all ${
                            currentDimStyle.lineColor.toLowerCase() === c.value.toLowerCase()
                              ? 'ring-2 ring-amber-600 ring-offset-1 scale-110 border-stone-800'
                              : 'border-stone-300 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.value }}
                        >
                          {currentDimStyle.lineColor.toLowerCase() === c.value.toLowerCase() && (
                            <Check size={11} className="text-white drop-shadow" />
                          )}
                        </button>
                      ))}
                      <label
                        className="relative w-6 h-6 rounded-md border border-stone-300 cursor-pointer overflow-hidden flex items-center justify-center bg-white hover:border-stone-500 transition-colors"
                        title="Custom line color"
                      >
                        <input
                          type="color"
                          value={currentDimStyle.lineColor}
                          onChange={(e) => onUpdateDimensionStyle?.({ lineColor: e.target.value })}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        />
                        <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: currentDimStyle.lineColor }} />
                      </label>
                    </div>
                  </div>

                  {/* 4. Line Thickness */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold text-stone-600">Line Thickness</span>
                      <span className="text-[11px] font-mono-cad font-bold text-amber-800">
                        {currentDimStyle.lineThickness.toFixed(1)} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={3.0}
                      step={0.2}
                      value={currentDimStyle.lineThickness}
                      onChange={(e) => onUpdateDimensionStyle?.({ lineThickness: Number(e.target.value) })}
                      className="w-full accent-amber-600 cursor-pointer h-1.5 bg-stone-200 rounded-lg appearance-none"
                    />
                    <div className="grid grid-cols-4 gap-1 mt-1.5">
                      {[
                        { thickness: 0.8, label: '0.8 Fine' },
                        { thickness: 1.2, label: '1.2 Normal' },
                        { thickness: 1.8, label: '1.8 Med' },
                        { thickness: 2.4, label: '2.4 Heavy' },
                      ].map((p) => (
                        <button
                          key={p.thickness}
                          type="button"
                          onClick={() => onUpdateDimensionStyle?.({ lineThickness: p.thickness })}
                          className={`py-1 text-[10px] font-mono-cad rounded border transition-colors ${
                            Math.abs(currentDimStyle.lineThickness - p.thickness) < 0.1
                              ? 'bg-amber-700 text-white border-amber-700 font-bold'
                              : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 5. Readability Options */}
                  <div className="space-y-1.5 pt-1 border-t border-stone-200 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-700">Contrast Text Badge</span>
                      <input
                        type="checkbox"
                        checked={currentDimStyle.showBackgroundBadge !== false}
                        onChange={(e) => onUpdateDimensionStyle?.({ showBackgroundBadge: e.target.checked })}
                        className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-700">Architectural Slash Ticks</span>
                      <input
                        type="checkbox"
                        checked={currentDimStyle.showTickMarks !== false}
                        onChange={(e) => onUpdateDimensionStyle?.({ showTickMarks: e.target.checked })}
                        className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* 6. Batch Actions */}
                  <div className="pt-2 border-t border-stone-200 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateDimensionStyle?.({}, true);
                        setDimAppliedToast(true);
                        setTimeout(() => setDimAppliedToast(false), 2500);
                      }}
                      className="w-full py-1.5 px-3 bg-stone-900 hover:bg-stone-800 text-white rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <Check size={13} />
                      <span>Apply to All Plan Dimensions</span>
                    </button>

                    {dimAppliedToast && (
                      <div className="text-center text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded py-1 animate-fade-in">
                        ✓ All dimensions updated to current styling!
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onUpdateDimensionStyle?.(DEFAULT_DIMENSION_STYLE, true)}
                      className="w-full py-1 text-[11px] text-stone-500 hover:text-stone-800 transition-colors flex items-center justify-center gap-1"
                    >
                      <RotateCcw size={11} />
                      <span>Reset to CAD Defaults</span>
                    </button>
                  </div>
                </div>

                {/* Plan Summary Statistics */}
                <div className="pt-2 border-t border-stone-200 space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block mb-2">
                    Floor Plan Summary
                  </span>
                  <div className="bg-white border border-stone-200 rounded-lg p-2.5 space-y-1.5 font-mono-cad text-[11px]">
                    <div className="flex justify-between text-stone-600">
                      <span>Total Walls:</span>
                      <span className="font-semibold text-stone-900">{totalWalls}</span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Doors & Windows:</span>
                      <span className="font-semibold text-stone-900">{totalOpenings}</span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Furniture Items:</span>
                      <span className="font-semibold text-stone-900">{totalFurn}</span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Dimensions:</span>
                      <span className="font-semibold text-stone-900">{totalDimensions}</span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Rooms:</span>
                      <span className="font-semibold text-stone-900">{totalRooms}</span>
                    </div>
                    <div className="h-px bg-stone-200 my-1" />
                    <div className="flex justify-between text-stone-800 font-semibold">
                      <span>Gross Footprint:</span>
                      <span className="text-amber-900 font-bold">
                        {grossAreaSqM > 0
                          ? units === 'metric'
                            ? `${grossAreaSqM.toFixed(1)} m²`
                            : `${(grossAreaSqM * 10.764).toFixed(1)} sq ft`
                          : '---'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* OBJECT INSPECTOR (When Element is Selected) */
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-stone-200">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                      {selectedType}
                    </span>
                    <span className="text-stone-400">•</span>
                    <span className="text-[11px] text-stone-500 font-mono-cad truncate max-w-[120px]">
                      {selectedId}
                    </span>
                  </div>
                  <button
                    onClick={onCloseSelection}
                    className="p-1 text-stone-400 hover:text-stone-700 rounded transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* 1. WALL PROPERTIES WITH FULL NUMERICAL EDITING */}
                {wall && (
                  <div className="space-y-3">
                    {/* Editable Wall Length */}
                    <form onSubmit={handleWallLengthSubmit} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-stone-700">
                          Wall Length ({unitDisplay === 'ft_in' ? 'ft' : unitDisplay})
                        </label>
                        <span className="text-[10px] text-stone-400 font-mono-cad">Vector resize</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={wallLengthInput}
                          onChange={(e) => setWallLengthInput(e.target.value)}
                          onBlur={() => handleWallLengthSubmit()}
                          className="flex-1 px-2.5 py-1.5 bg-white border border-stone-300 rounded-md font-mono-cad font-bold text-stone-900 focus:outline-none focus:border-amber-600 text-xs"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-md text-xs font-semibold"
                        >
                          Apply
                        </button>
                      </div>
                    </form>

                    {/* Editable Wall Angle */}
                    <form onSubmit={handleWallAngleSubmit} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-stone-700">
                          Wall Angle (Degrees)
                        </label>
                        <span className="text-[10px] text-stone-400 font-mono-cad">0° - 360°</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={360}
                          value={wallAngleInput}
                          onChange={(e) => setWallAngleInput(e.target.value)}
                          onBlur={() => handleWallAngleSubmit()}
                          className="flex-1 px-2.5 py-1.5 bg-white border border-stone-300 rounded-md font-mono-cad font-semibold text-stone-900 focus:outline-none focus:border-amber-600 text-xs"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-md text-xs font-semibold"
                        >
                          Rotate
                        </button>
                      </div>
                    </form>

                    {/* Coordinates Start & End */}
                    <div className="p-2.5 bg-stone-50 border border-stone-200 rounded-lg space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                        Vertex Coordinates (cm)
                      </span>
                      <div className="grid grid-cols-2 gap-2 font-mono-cad text-xs">
                        <div>
                          <label className="text-[10px] text-stone-500 block">Start X</label>
                          <input
                            type="number"
                            value={wallStartXInput}
                            onChange={(e) => setWallStartXInput(e.target.value)}
                            onBlur={() => handleWallCoordsSubmit()}
                            className="w-full px-2 py-1 bg-white border border-stone-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-stone-500 block">Start Y</label>
                          <input
                            type="number"
                            value={wallStartYInput}
                            onChange={(e) => setWallStartYInput(e.target.value)}
                            onBlur={() => handleWallCoordsSubmit()}
                            className="w-full px-2 py-1 bg-white border border-stone-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-stone-500 block">End X</label>
                          <input
                            type="number"
                            value={wallEndXInput}
                            onChange={(e) => setWallEndXInput(e.target.value)}
                            onBlur={() => handleWallCoordsSubmit()}
                            className="w-full px-2 py-1 bg-white border border-stone-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-stone-500 block">End Y</label>
                          <input
                            type="number"
                            value={wallEndYInput}
                            onChange={(e) => setWallEndYInput(e.target.value)}
                            onBlur={() => handleWallCoordsSubmit()}
                            className="w-full px-2 py-1 bg-white border border-stone-300 rounded text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Wall Thickness Presets */}
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Wall Thickness
                      </label>
                      <div className="grid grid-cols-4 gap-1">
                        {[10, 15, 20, 30].map((th) => (
                          <button
                            key={th}
                            onClick={() => onUpdateWall({ ...wall, thickness: th })}
                            className={`py-1.5 text-center font-mono-cad rounded-md border text-xs font-semibold transition-colors ${
                              wall.thickness === th
                                ? 'bg-stone-900 text-white border-stone-900'
                                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                            }`}
                          >
                            {formatMeasurement(th, units, unitDisplay)}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Exterior Perimeter Checkbox */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] font-semibold text-stone-700">
                        Exterior Perimeter Wall
                      </span>
                      <input
                        type="checkbox"
                        checked={!!wall.isExterior}
                        onChange={(e) => onUpdateWall({ ...wall, isExterior: e.target.checked })}
                        className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {/* 2. ROOM PROPERTIES WITH WIDTH, LENGTH, AREA, PERIMETER */}
                {room && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Room Name
                      </label>
                      <input
                        type="text"
                        value={room.name}
                        onChange={(e) => onUpdateRoomTag({ ...room, name: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-md font-bold text-stone-900 focus:outline-none focus:border-amber-600 text-xs"
                      />
                    </div>

                    {/* Width & Length for Rectangular Rooms */}
                    <div className="p-2.5 bg-stone-50 border border-stone-200 rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                          Room Dimensions
                        </span>
                        <span className="text-[10px] text-amber-700 font-semibold font-mono-cad">
                          Boundary Sync
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-stone-500 block mb-1">
                            Width ({unitDisplay === 'ft_in' ? 'ft' : unitDisplay})
                          </label>
                          <input
                            type="text"
                            value={roomWidthInput}
                            onChange={(e) => setRoomWidthInput(e.target.value)}
                            onBlur={handleRoomDimensionsSubmit}
                            onKeyDown={(e) => e.key === 'Enter' && handleRoomDimensionsSubmit()}
                            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded font-mono-cad text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-stone-500 block mb-1">
                            Length ({unitDisplay === 'ft_in' ? 'ft' : unitDisplay})
                          </label>
                          <input
                            type="text"
                            value={roomLengthInput}
                            onChange={(e) => setRoomLengthInput(e.target.value)}
                            onBlur={handleRoomDimensionsSubmit}
                            onKeyDown={(e) => e.key === 'Enter' && handleRoomDimensionsSubmit()}
                            className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded font-mono-cad text-xs font-bold"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRoomDimensionsSubmit}
                        className="w-full mt-2 py-1 px-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-[11px] font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        Apply Dimensions
                      </button>
                    </div>

                    {/* Calculated Metrics */}
                    <div className="grid grid-cols-2 gap-2 font-mono-cad">
                      <div className="p-2 bg-white border border-stone-200 rounded-lg">
                        <span className="text-[10px] text-stone-500 block">Calculated Area</span>
                        <span className="text-sm font-bold text-amber-900">
                          {room.areaSqMeters
                            ? units === 'metric'
                              ? `${room.areaSqMeters.toFixed(1)} m²`
                              : `${(room.areaSqMeters * 10.764).toFixed(1)} sq ft`
                            : '---'}
                        </span>
                      </div>
                      <div className="p-2 bg-white border border-stone-200 rounded-lg">
                        <span className="text-[10px] text-stone-500 block">Perimeter</span>
                        <span className="text-sm font-bold text-stone-900">
                          {room.perimeterMeters
                            ? units === 'metric'
                              ? `${room.perimeterMeters.toFixed(1)} m`
                              : `${(room.perimeterMeters * 3.28084).toFixed(1)} ft`
                            : '---'}
                        </span>
                      </div>
                    </div>

                    {room.wallIds && room.wallIds.length > 0 && (
                      <div className="text-[10.5px] text-stone-500 font-mono-cad bg-stone-100 px-2.5 py-1 rounded">
                        Bounded by {room.wallIds.length} connected walls
                      </div>
                    )}
                  </div>
                )}

                {/* 3. FURNITURE PROPERTIES WITH SPACE CONFLICT WARNINGS */}
                {item && (
                  <div className="space-y-3">
                    {/* Conflict Warning Card */}
                    {(item.hasOverlapConflict || item.hasDoorBlockConflict) && (
                      <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-lg space-y-1">
                        <div className="flex items-center gap-1.5 text-amber-800 font-bold">
                          <AlertTriangle size={14} className="text-amber-600" />
                          <span>Space Conflict Detected</span>
                        </div>
                        <ul className="text-[11px] text-amber-900 list-disc pl-4 space-y-0.5">
                          {item.hasOverlapConflict && <li>Overlaps adjacent furniture block</li>}
                          {item.hasDoorBlockConflict && <li>Interferes with door swing clearance arc</li>}
                        </ul>
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Block Name
                      </label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => onUpdateFurniture({ ...item, name: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-md font-medium focus:outline-none focus:border-amber-600 text-xs"
                      />
                    </div>

                    {/* Width & Depth Inputs */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                          Width ({unitDisplay === 'ft_in' ? 'ft' : unitDisplay})
                        </label>
                        <input
                          type="text"
                          value={furnWidthInput}
                          onChange={(e) => setFurnWidthInput(e.target.value)}
                          onBlur={handleFurnDimensionsSubmit}
                          onKeyDown={(e) => e.key === 'Enter' && handleFurnDimensionsSubmit()}
                          className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-md font-mono-cad font-semibold focus:outline-none focus:border-amber-600 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                          Depth ({unitDisplay === 'ft_in' ? 'ft' : unitDisplay})
                        </label>
                        <input
                          type="text"
                          value={furnDepthInput}
                          onChange={(e) => setFurnDepthInput(e.target.value)}
                          onBlur={handleFurnDimensionsSubmit}
                          onKeyDown={(e) => e.key === 'Enter' && handleFurnDimensionsSubmit()}
                          className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-md font-mono-cad font-semibold focus:outline-none focus:border-amber-600 text-xs"
                        />
                      </div>
                    </div>

                    {/* Coordinates X & Y */}
                    <div className="grid grid-cols-2 gap-2 font-mono-cad text-xs">
                      <div>
                        <label className="text-[10px] text-stone-500 block mb-1">Position X (cm)</label>
                        <input
                          type="number"
                          value={furnPosXInput}
                          onChange={(e) => setFurnPosXInput(e.target.value)}
                          onBlur={handleFurnPosSubmit}
                          className="w-full px-2 py-1 bg-white border border-stone-300 rounded text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-stone-500 block mb-1">Position Y (cm)</label>
                        <input
                          type="number"
                          value={furnPosYInput}
                          onChange={(e) => setFurnPosYInput(e.target.value)}
                          onBlur={handleFurnPosSubmit}
                          className="w-full px-2 py-1 bg-white border border-stone-300 rounded text-xs"
                        />
                      </div>
                    </div>

                    {/* Rotation */}
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Rotation ({item.rotation}°)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onUpdateFurniture({ ...item, rotation: (item.rotation + 45) % 360 })}
                          className="flex-1 py-1.5 bg-white hover:bg-stone-100 text-stone-800 rounded-md font-medium border border-stone-200 text-xs"
                        >
                          +45°
                        </button>
                        <button
                          onClick={() => onUpdateFurniture({ ...item, rotation: (item.rotation + 90) % 360 })}
                          className="flex-1 py-1.5 bg-white hover:bg-stone-100 text-stone-800 rounded-md font-medium border border-stone-200 text-xs"
                        >
                          +90°
                        </button>
                      </div>
                    </div>

                    {/* Clearance Envelope Toggle */}
                    <div className="p-2.5 bg-amber-50/80 border border-amber-200 rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Shield size={13} className="text-amber-800" />
                          <span className="font-semibold text-amber-900 text-xs">
                            Clearance Zone
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={item.showClearance}
                          onChange={(e) => onUpdateFurniture({ ...item, showClearance: e.target.checked })}
                          className="w-4 h-4 accent-amber-700 cursor-pointer"
                        />
                      </div>
                      <p className="text-[10.5px] text-amber-900/80 leading-tight">
                        Maintains ergonomic circulation aisles around this furniture block.
                      </p>
                    </div>
                  </div>
                )}

                {/* 4. OPENING PROPERTIES (DOOR / WINDOW) */}
                {opening && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Opening Type
                      </label>
                      <div className="font-semibold text-stone-800 capitalize bg-stone-100 px-2.5 py-1.5 rounded-md border border-stone-200">
                        {opening.type.replace('-', ' ')}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Width ({formatMeasurement(opening.width, units, unitDisplay)})
                      </label>
                      <input
                        type="range"
                        min={60}
                        max={240}
                        step={5}
                        value={opening.width}
                        onChange={(e) => onUpdateOpening({ ...opening, width: Number(e.target.value) })}
                        className="w-full accent-amber-600 cursor-pointer"
                      />
                    </div>

                    {opening.wallId && (
                      <div className="text-[10.5px] font-mono-cad text-stone-500 bg-stone-100 px-2.5 py-1 rounded">
                        Attached to Wall {opening.wallId}
                      </div>
                    )}

                    {opening.type.startsWith('door') && (
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <button
                          onClick={() => onUpdateOpening({ ...opening, flipHinge: !opening.flipHinge })}
                          className="flex items-center justify-center gap-1 py-1.5 bg-white hover:bg-stone-100 text-stone-800 rounded-md font-medium border border-stone-200 text-xs"
                        >
                          <FlipHorizontal size={13} />
                          <span>Flip Hinge</span>
                        </button>
                        <button
                          onClick={() => onUpdateOpening({ ...opening, flipSwing: !opening.flipSwing })}
                          className="flex items-center justify-center gap-1 py-1.5 bg-white hover:bg-stone-100 text-stone-800 rounded-md font-medium border border-stone-200 text-xs"
                        >
                          <FlipVertical size={13} />
                          <span>Flip Swing</span>
                        </button>
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Rotation ({opening.rotation}°)
                      </label>
                      <button
                        onClick={() => onUpdateOpening({ ...opening, rotation: (opening.rotation + 90) % 360 })}
                        className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-white hover:bg-stone-100 text-stone-800 rounded-md font-medium border border-stone-200 text-xs"
                      >
                        <RotateCw size={13} />
                        <span>Rotate 90°</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 5. DIMENSION PROPERTIES */}
                {dim && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Measured Dimension
                      </label>
                      <div className="font-mono-cad font-bold text-stone-900 bg-stone-100 px-2.5 py-1.5 rounded-md border border-stone-200 text-xs">
                        {formatMeasurement(dist(dim.p1, dim.p2), units, unitDisplay)}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Custom Dimension Note / Label
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. CLEAR SPAN"
                        value={dim.customLabel || ''}
                        onChange={(e) => onUpdateDimension({ ...dim, customLabel: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-md text-xs font-mono-cad"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Witness Line Offset ({dim.offset} px)
                      </label>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        step={5}
                        value={dim.offset}
                        onChange={(e) => onUpdateDimension({ ...dim, offset: Number(e.target.value) })}
                        className="w-full accent-amber-600 cursor-pointer"
                      />
                    </div>

                    {/* Dimension Appearance & Readability Customization */}
                    <div className="pt-2 border-t border-stone-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                          <Sliders size={12} className="text-amber-800" />
                          <span>Appearance & Readability</span>
                        </span>
                        {(dim.textSize !== undefined || dim.textColor !== undefined || dim.lineColor !== undefined || dim.lineThickness !== undefined) && (
                          <span className="text-[10px] text-amber-700 font-semibold font-mono-cad bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            Customized
                          </span>
                        )}
                      </div>

                      {/* Text Size */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] text-stone-600 flex items-center gap-1">
                            <Type size={11} className="text-stone-400" />
                            <span>Text Size</span>
                          </span>
                          <span className="text-[11px] font-mono-cad font-bold text-amber-800">
                            {dim.textSize ?? currentDimStyle.textSize} px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={7}
                          max={16}
                          step={1}
                          value={dim.textSize ?? currentDimStyle.textSize}
                          onChange={(e) => onUpdateDimension({ ...dim, textSize: Number(e.target.value) })}
                          className="w-full accent-amber-600 cursor-pointer h-1.5 bg-stone-200 rounded-lg appearance-none"
                        />
                        <div className="grid grid-cols-5 gap-1 mt-1">
                          {[7, 9, 11, 13, 15].map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => onUpdateDimension({ ...dim, textSize: sz })}
                              className={`py-0.5 text-[10px] font-mono-cad rounded border ${
                                (dim.textSize ?? currentDimStyle.textSize) === sz
                                  ? 'bg-amber-700 text-white border-amber-700 font-bold'
                                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                              }`}
                            >
                              {sz}pt
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Text Color */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] text-stone-600 flex items-center gap-1">
                            <Palette size={11} className="text-stone-400" />
                            <span>Text Color</span>
                          </span>
                          <span className="text-[10px] font-mono-cad text-stone-500 uppercase">
                            {dim.textColor ?? currentDimStyle.textColor}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {DIMENSION_COLOR_PALETTE.map((c) => (
                            <button
                              key={`item-txt-${c.value}`}
                              type="button"
                              title={c.name}
                              onClick={() => onUpdateDimension({ ...dim, textColor: c.value })}
                              className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${
                                (dim.textColor ?? currentDimStyle.textColor).toLowerCase() === c.value.toLowerCase()
                                  ? 'ring-2 ring-amber-600 ring-offset-1 scale-110 border-stone-800'
                                  : 'border-stone-300 hover:scale-105'
                              }`}
                              style={{ backgroundColor: c.value }}
                            >
                              {(dim.textColor ?? currentDimStyle.textColor).toLowerCase() === c.value.toLowerCase() && (
                                <Check size={10} className="text-white drop-shadow" />
                              )}
                            </button>
                          ))}
                          <label className="relative w-5 h-5 rounded border border-stone-300 cursor-pointer overflow-hidden flex items-center justify-center bg-white hover:border-stone-500">
                            <input
                              type="color"
                              value={dim.textColor ?? currentDimStyle.textColor}
                              onChange={(e) => onUpdateDimension({ ...dim, textColor: e.target.value })}
                              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                            />
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: dim.textColor ?? currentDimStyle.textColor }} />
                          </label>
                        </div>
                      </div>

                      {/* Line Color */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] text-stone-600">Line & Tick Color</span>
                          <button
                            type="button"
                            onClick={() => onUpdateDimension({ ...dim, lineColor: dim.textColor ?? currentDimStyle.textColor })}
                            className="text-[10px] text-amber-800 hover:underline font-medium"
                          >
                            Sync with Text
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {DIMENSION_COLOR_PALETTE.map((c) => (
                            <button
                              key={`item-line-${c.value}`}
                              type="button"
                              title={c.name}
                              onClick={() => onUpdateDimension({ ...dim, lineColor: c.value })}
                              className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${
                                (dim.lineColor ?? currentDimStyle.lineColor).toLowerCase() === c.value.toLowerCase()
                                  ? 'ring-2 ring-amber-600 ring-offset-1 scale-110 border-stone-800'
                                  : 'border-stone-300 hover:scale-105'
                              }`}
                              style={{ backgroundColor: c.value }}
                            >
                              {(dim.lineColor ?? currentDimStyle.lineColor).toLowerCase() === c.value.toLowerCase() && (
                                <Check size={10} className="text-white drop-shadow" />
                              )}
                            </button>
                          ))}
                          <label className="relative w-5 h-5 rounded border border-stone-300 cursor-pointer overflow-hidden flex items-center justify-center bg-white hover:border-stone-500">
                            <input
                              type="color"
                              value={dim.lineColor ?? currentDimStyle.lineColor}
                              onChange={(e) => onUpdateDimension({ ...dim, lineColor: e.target.value })}
                              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                            />
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: dim.lineColor ?? currentDimStyle.lineColor }} />
                          </label>
                        </div>
                      </div>

                      {/* Line Thickness */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] text-stone-600">Line Thickness</span>
                          <span className="text-[11px] font-mono-cad font-bold text-amber-800">
                            {(dim.lineThickness ?? currentDimStyle.lineThickness).toFixed(1)} px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.6}
                          max={3.0}
                          step={0.2}
                          value={dim.lineThickness ?? currentDimStyle.lineThickness}
                          onChange={(e) => onUpdateDimension({ ...dim, lineThickness: Number(e.target.value) })}
                          className="w-full accent-amber-600 cursor-pointer h-1.5 bg-stone-200 rounded-lg appearance-none"
                        />
                        <div className="grid grid-cols-4 gap-1 mt-1">
                          {[0.8, 1.2, 1.8, 2.4].map((th) => (
                            <button
                              key={th}
                              type="button"
                              onClick={() => onUpdateDimension({ ...dim, lineThickness: th })}
                              className={`py-0.5 text-[10px] font-mono-cad rounded border ${
                                Math.abs((dim.lineThickness ?? currentDimStyle.lineThickness) - th) < 0.1
                                  ? 'bg-amber-700 text-white border-amber-700 font-bold'
                                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                              }`}
                            >
                              {th}px
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="pt-2 border-t border-stone-200 space-y-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const curTextSize = dim.textSize ?? currentDimStyle.textSize;
                            const curTextColor = dim.textColor ?? currentDimStyle.textColor;
                            const curLineColor = dim.lineColor ?? currentDimStyle.lineColor;
                            const curThickness = dim.lineThickness ?? currentDimStyle.lineThickness;
                            onUpdateDimensionStyle?.(
                              {
                                textSize: curTextSize,
                                textColor: curTextColor,
                                lineColor: curLineColor,
                                lineThickness: curThickness,
                              },
                              true
                            );
                            setDimAppliedToast(true);
                            setTimeout(() => setDimAppliedToast(false), 2500);
                          }}
                          className="w-full py-1 px-2 bg-stone-900 hover:bg-stone-800 text-white rounded text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 shadow-xs"
                        >
                          <Check size={12} />
                          <span>Apply this Style to All Dimensions</span>
                        </button>

                        {(dim.textSize !== undefined || dim.textColor !== undefined || dim.lineColor !== undefined || dim.lineThickness !== undefined) && (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = { ...dim };
                              delete updated.textSize;
                              delete updated.textColor;
                              delete updated.lineColor;
                              delete updated.lineThickness;
                              onUpdateDimension(updated);
                            }}
                            className="w-full py-1 text-[11px] text-stone-500 hover:text-stone-800 transition-colors flex items-center justify-center gap-1"
                          >
                            <RotateCcw size={11} />
                            <span>Reset to Plan Default Style</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. ROOM PROPERTIES */}
                {room && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Room Name / Tag
                      </label>
                      <input
                        type="text"
                        value={room.name}
                        onChange={(e) => onUpdateRoomTag({ ...room, name: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-md text-xs font-semibold text-stone-900"
                        placeholder="e.g. Master Bedroom"
                      />
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {['Living Room', 'Bedroom', 'Kitchen', 'Bath', 'Dining', 'Office'].map((preset) => (
                          <button
                            key={preset}
                            onClick={() => onUpdateRoomTag({ ...room, name: preset })}
                            className="px-2 py-0.5 text-[10px] bg-stone-100 hover:bg-amber-100 hover:text-amber-800 text-stone-600 rounded font-medium border border-stone-200 transition-colors"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                          Width ({unitDisplay || units})
                        </label>
                        <input
                          type="text"
                          value={roomWidthInput}
                          onChange={(e) => setRoomWidthInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRoomDimensionsSubmit();
                          }}
                          onBlur={handleRoomDimensionsSubmit}
                          className="w-full px-2 py-1.5 bg-white border border-stone-300 focus:border-amber-600 rounded-md text-xs font-mono-cad font-bold text-stone-900 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                          Length ({unitDisplay || units})
                        </label>
                        <input
                          type="text"
                          value={roomLengthInput}
                          onChange={(e) => setRoomLengthInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRoomDimensionsSubmit();
                          }}
                          onBlur={handleRoomDimensionsSubmit}
                          className="w-full px-2 py-1.5 bg-white border border-stone-300 focus:border-amber-600 rounded-md text-xs font-mono-cad font-bold text-stone-900 outline-none"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleRoomDimensionsSubmit}
                      className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-md font-semibold text-xs transition-colors flex items-center justify-center gap-1"
                    >
                      <CornerDownLeft size={12} />
                      <span>Apply Dimensions</span>
                    </button>

                    <div className="bg-stone-50 border border-stone-200 rounded-lg p-2.5 space-y-1.5 text-xs">
                      <div className="flex justify-between items-center text-stone-600">
                        <span>Calculated Area</span>
                        <span className="font-mono-cad font-bold text-amber-700 text-sm">
                          {room.areaSqMeters
                            ? units === 'metric'
                              ? `${room.areaSqMeters.toFixed(2)} m²`
                              : `${(room.areaSqMeters * 10.764).toFixed(1)} sq ft`
                            : '---'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-stone-500 text-[11px]">
                        <span>Perimeter</span>
                        <span className="font-mono-cad">
                          {(() => {
                            const b = getRoomBoundingBox(room, walls);
                            const perim = 2 * (b.width + b.length);
                            return formatMeasurement(perim, units, unitDisplay);
                          })()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-stone-500 text-[11px]">
                        <span>Enclosing Walls</span>
                        <span className="font-mono-cad">
                          {walls.filter((w) => room.wallIds.includes(w.id)).length} walls
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Delete Selected Button */}
                <div className="pt-2 border-t border-stone-200">
                  <button
                    onClick={onDeleteSelected}
                    className="w-full flex items-center justify-center gap-1.5 py-2 text-red-700 bg-red-50 hover:bg-red-100 rounded-lg font-semibold transition-colors text-xs"
                  >
                    <Trash2 size={14} />
                    <span>Delete Element (Del)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
