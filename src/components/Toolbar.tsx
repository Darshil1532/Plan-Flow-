import React from 'react';
import {
  MousePointer,
  Square,
  LayoutGrid,
  DoorOpen,
  AppWindow,
  Sofa,
  Ruler,
  Tag,
  Hand,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { ToolMode } from '../types';

interface ToolbarProps {
  toolMode: ToolMode;
  onSelectTool: (mode: ToolMode) => void;
  onOpenFurnitureDrawer: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitScreen: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDeleteSelected: () => void;
  hasSelection: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  toolMode,
  onSelectTool,
  onOpenFurnitureDrawer,
  onZoomIn,
  onZoomOut,
  onFitScreen,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onDeleteSelected,
  hasSelection,
}) => {
  const tools: { id: ToolMode; label: string; icon: React.ReactNode; hotkey: string }[] = [
    { id: 'select', label: 'Select / Move', icon: <MousePointer className="w-4 h-4" />, hotkey: 'V' },
    { id: 'room', label: 'Draw Room (Drag & Dimensions)', icon: <LayoutGrid className="w-4 h-4" />, hotkey: 'R' },
    { id: 'wall', label: 'Draw Wall', icon: <Square className="w-4 h-4" />, hotkey: 'W' },
    { id: 'door', label: 'Place Door', icon: <DoorOpen className="w-4 h-4" />, hotkey: 'D' },
    { id: 'window', label: 'Place Window', icon: <AppWindow className="w-4 h-4" />, hotkey: 'O' },
    { id: 'dimension', label: 'Dimension Line', icon: <Ruler className="w-4 h-4" />, hotkey: 'M' },
    { id: 'room-tag', label: 'Room Tag & Area', icon: <Tag className="w-4 h-4" />, hotkey: 'T' },
    { id: 'pan', label: 'Pan Canvas', icon: <Hand className="w-4 h-4" />, hotkey: 'H' },
  ];

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 p-1.5 bg-white/95 backdrop-blur-md rounded-xl border border-stone-300 shadow-md">
      {/* Primary Drafting Tools */}
      <div className="flex items-center gap-1">
        {tools.map((t) => {
          const isActive = toolMode === t.id;
          return (
            <button
              key={t.id}
              id={`tool-${t.id}`}
              onClick={() => onSelectTool(t.id)}
              title={`${t.label} (${t.hotkey})`}
              className={`relative flex items-center justify-center w-9 h-9 rounded-lg transition-colors ${
                isActive
                  ? 'bg-stone-900 text-amber-400 shadow-sm'
                  : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              {t.icon}
            </button>
          );
        })}
      </div>

      <div className="h-5 w-px bg-stone-200 mx-1" />

      {/* Furniture Space Optimization Catalog Button */}
      <button
        id="tool-open-furniture"
        onClick={onOpenFurnitureDrawer}
        title="Open Furniture Library (Space Optimization)"
        className={`flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-semibold transition-colors ${
          toolMode === 'furniture'
            ? 'bg-stone-900 text-amber-400 shadow-sm'
            : 'bg-stone-100 text-stone-800 hover:bg-stone-200 border border-stone-300/60'
        }`}
      >
        <Sofa className="w-4 h-4" />
        <span className="hidden sm:inline">Furniture Blocks</span>
      </button>

      <div className="h-5 w-px bg-stone-200 mx-1" />

      {/* Undo / Redo / Delete Actions */}
      <div className="flex items-center gap-0.5">
        <button
          id="btn-undo"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="flex items-center justify-center w-8 h-8 rounded-lg text-stone-600 hover:bg-stone-100 disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          id="btn-redo"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="flex items-center justify-center w-8 h-8 rounded-lg text-stone-600 hover:bg-stone-100 disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>

        {hasSelection && (
          <button
            id="btn-delete-selection"
            onClick={onDeleteSelected}
            title="Delete Selected Element (Del)"
            className="flex items-center justify-center w-8 h-8 rounded-lg text-amber-800 hover:bg-amber-100 transition-colors ml-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="h-5 w-px bg-stone-200 mx-1" />

      {/* Zoom and Fit Controls */}
      <div className="flex items-center gap-0.5">
        <button
          id="btn-zoom-in"
          onClick={onZoomIn}
          title="Zoom In"
          className="flex items-center justify-center w-8 h-8 rounded-lg text-stone-600 hover:bg-stone-100"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          id="btn-zoom-out"
          onClick={onZoomOut}
          title="Zoom Out"
          className="flex items-center justify-center w-8 h-8 rounded-lg text-stone-600 hover:bg-stone-100"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          id="btn-fit-screen"
          onClick={onFitScreen}
          title="Fit Plan to Viewport"
          className="flex items-center justify-center w-8 h-8 rounded-lg text-stone-600 hover:bg-stone-100"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
