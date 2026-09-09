import React from 'react';
import {
  X,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Shield,
  Trash2,
  Maximize,
  Sliders,
  Layers as LayersIcon,
} from 'lucide-react';
import {
  Wall,
  Opening,
  Furniture,
  DimensionItem,
  RoomTag,
  Layer,
  UnitType,
} from '../types';
import { formatMeasurement, dist } from '../utils/geometry';

interface PropertiesPanelProps {
  selectedId: string | null;
  selectedType: 'wall' | 'opening' | 'furniture' | 'dimension' | 'room' | null;
  walls: Wall[];
  openings: Opening[];
  furniture: Furniture[];
  dimensions: DimensionItem[];
  rooms: RoomTag[];
  layers: Layer[];
  units: UnitType;
  onClose: () => void;
  onUpdateWall: (wall: Wall) => void;
  onUpdateOpening: (opening: Opening) => void;
  onUpdateFurniture: (furniture: Furniture) => void;
  onUpdateDimension: (dim: DimensionItem) => void;
  onUpdateRoomTag: (room: RoomTag) => void;
  onDeleteSelected: () => void;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedId,
  selectedType,
  walls,
  openings,
  furniture,
  dimensions,
  rooms,
  layers,
  units,
  onClose,
  onUpdateWall,
  onUpdateOpening,
  onUpdateFurniture,
  onUpdateDimension,
  onUpdateRoomTag,
  onDeleteSelected,
}) => {
  if (!selectedId || !selectedType) return null;

  const wall = selectedType === 'wall' ? walls.find((w) => w.id === selectedId) : null;
  const opening = selectedType === 'opening' ? openings.find((o) => o.id === selectedId) : null;
  const item = selectedType === 'furniture' ? furniture.find((f) => f.id === selectedId) : null;
  const dim = selectedType === 'dimension' ? dimensions.find((d) => d.id === selectedId) : null;
  const room = selectedType === 'room' ? rooms.find((r) => r.id === selectedId) : null;

  return (
    <div className="absolute top-4 right-4 z-20 w-80 bg-white/95 backdrop-blur-md rounded-2xl border border-stone-300 shadow-xl overflow-hidden font-sans">
      {/* Header */}
      <div className="px-4 py-3 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-stone-700" />
          <span className="text-xs font-bold uppercase tracking-wider text-stone-800 font-mono-cad">
            {selectedType} Inspector
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1 text-stone-400 hover:text-stone-700 rounded-md hover:bg-stone-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-4 max-h-[calc(100vh-140px)] overflow-y-auto text-xs">
        {/* WALL PROPERTIES */}
        {wall && (
          <div className="space-y-3">
            <div>
              <label className="text-stone-500 font-medium block mb-1">Wall Length</label>
              <div className="font-mono-cad text-sm font-bold text-stone-900 bg-stone-100 px-3 py-1.5 rounded-lg border border-stone-200">
                {formatMeasurement(dist(wall.start, wall.end), units)}
              </div>
            </div>

            <div>
              <label className="text-stone-500 font-medium block mb-1">Wall Thickness</label>
              <div className="grid grid-cols-4 gap-1.5">
                {[10, 15, 20, 30].map((th) => (
                  <button
                    key={th}
                    onClick={() => onUpdateWall({ ...wall, thickness: th })}
                    className={`py-1.5 text-center font-mono-cad rounded-lg border text-xs font-semibold ${
                      wall.thickness === th
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {th}cm
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-stone-700 font-medium">Exterior Perimeter Wall</span>
              <input
                type="checkbox"
                checked={!!wall.isExterior}
                onChange={(e) => onUpdateWall({ ...wall, isExterior: e.target.checked })}
                className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* OPENING PROPERTIES (DOOR / WINDOW) */}
        {opening && (
          <div className="space-y-3">
            <div>
              <label className="text-stone-500 font-medium block mb-1">Type</label>
              <div className="font-semibold text-stone-800 capitalize bg-stone-50 px-3 py-1.5 rounded-lg border border-stone-200">
                {opening.type.replace('-', ' ')}
              </div>
            </div>

            <div>
              <label className="text-stone-500 font-medium block mb-1">Opening Width</label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={60}
                  max={240}
                  step={5}
                  value={opening.width}
                  onChange={(e) => onUpdateOpening({ ...opening, width: Number(e.target.value) })}
                  className="flex-1 accent-amber-600 cursor-pointer"
                />
                <span className="font-mono-cad text-xs font-bold w-14 text-right">
                  {opening.width} cm
                </span>
              </div>
            </div>

            {opening.type.startsWith('door') && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => onUpdateOpening({ ...opening, flipHinge: !opening.flipHinge })}
                  className="flex items-center justify-center gap-1.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg font-medium border border-stone-200"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Flip Hinge</span>
                </button>
                <button
                  onClick={() => onUpdateOpening({ ...opening, flipSwing: !opening.flipSwing })}
                  className="flex items-center justify-center gap-1.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg font-medium border border-stone-200"
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                  <span>Flip Swing</span>
                </button>
              </div>
            )}

            <div>
              <label className="text-stone-500 font-medium block mb-1">Rotation</label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onUpdateOpening({ ...opening, rotation: (opening.rotation + 90) % 360 })}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg font-medium border border-stone-200"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Rotate 90°</span>
                </button>
                <span className="font-mono-cad text-xs font-semibold text-stone-600 px-2">
                  {opening.rotation}°
                </span>
              </div>
            </div>
          </div>
        )}

        {/* FURNITURE PROPERTIES */}
        {item && (
          <div className="space-y-3">
            <div>
              <label className="text-stone-500 font-medium block mb-1">Block Name</label>
              <input
                type="text"
                value={item.name}
                onChange={(e) => onUpdateFurniture({ ...item, name: e.target.value })}
                className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg font-medium focus:outline-none focus:border-stone-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-stone-500 font-medium block mb-1">Width (cm)</label>
                <input
                  type="number"
                  value={item.width}
                  onChange={(e) => onUpdateFurniture({ ...item, width: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg font-mono-cad font-semibold focus:outline-none focus:border-stone-800"
                />
              </div>
              <div>
                <label className="text-stone-500 font-medium block mb-1">Depth (cm)</label>
                <input
                  type="number"
                  value={item.depth}
                  onChange={(e) => onUpdateFurniture({ ...item, depth: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg font-mono-cad font-semibold focus:outline-none focus:border-stone-800"
                />
              </div>
            </div>

            <div>
              <label className="text-stone-500 font-medium block mb-1">Rotation Angle</label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onUpdateFurniture({ ...item, rotation: (item.rotation + 45) % 360 })}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg font-medium border border-stone-200"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>+45°</span>
                </button>
                <button
                  onClick={() => onUpdateFurniture({ ...item, rotation: (item.rotation + 90) % 360 })}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg font-medium border border-stone-200"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>+90°</span>
                </button>
                <span className="font-mono-cad text-xs font-semibold w-10 text-right text-stone-600">
                  {item.rotation}°
                </span>
              </div>
            </div>

            {/* Space Optimization Clearance Toggle */}
            <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-amber-700" />
                  <span className="font-semibold text-amber-900 text-xs">Clearance Envelope</span>
                </div>
                <input
                  type="checkbox"
                  checked={item.showClearance}
                  onChange={(e) => onUpdateFurniture({ ...item, showClearance: e.target.checked })}
                  className="w-4 h-4 accent-amber-700 cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-amber-800 leading-snug">
                Highlights required walking aisle and accessibility circulation bounds to prevent cramped interior layouts.
              </p>
            </div>
          </div>
        )}

        {/* ROOM TAG PROPERTIES */}
        {room && (
          <div className="space-y-3">
            <div>
              <label className="text-stone-500 font-medium block mb-1">Room Title</label>
              <input
                type="text"
                value={room.name}
                onChange={(e) => onUpdateRoomTag({ ...room, name: e.target.value })}
                className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg font-semibold focus:outline-none focus:border-stone-800"
              />
            </div>
            <div>
              <label className="text-stone-500 font-medium block mb-1">Room Area (sq m)</label>
              <input
                type="number"
                step="0.1"
                value={room.areaSqMeters || 0}
                onChange={(e) => onUpdateRoomTag({ ...room, areaSqMeters: Number(e.target.value) })}
                className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg font-mono-cad font-semibold focus:outline-none focus:border-stone-800"
              />
            </div>
          </div>
        )}

        {/* DIMENSION STRING PROPERTIES */}
        {dim && (
          <div className="space-y-3">
            <div>
              <label className="text-stone-500 font-medium block mb-1">Measured Distance</label>
              <div className="font-mono-cad text-sm font-bold text-stone-900 bg-stone-100 px-3 py-1.5 rounded-lg border border-stone-200">
                {formatMeasurement(dist(dim.p1, dim.p2), units)}
              </div>
            </div>
            <div>
              <label className="text-stone-500 font-medium block mb-1">Offset Distance</label>
              <input
                type="range"
                min={-100}
                max={100}
                step={5}
                value={dim.offset}
                onChange={(e) => onUpdateDimension({ ...dim, offset: Number(e.target.value) })}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* Delete Action Button */}
        <div className="pt-2 border-t border-stone-200">
          <button
            onClick={onDeleteSelected}
            className="w-full flex items-center justify-center gap-2 py-2 text-red-700 bg-red-50 hover:bg-red-100 rounded-xl font-semibold transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Selected Element</span>
          </button>
        </div>
      </div>
    </div>
  );
};
