import React, { useState, useRef, useEffect } from 'react';
import {
  RotateCcw,
  RotateCw,
  Download,
  Upload,
  FolderOpen,
  FilePlus,
  Trash2,
  MousePointer,
  Minus,
  Square,
  DoorOpen,
  AppWindow,
  Armchair,
  Ruler,
  Tag,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Grid,
  ChevronDown,
  Layers,
  Sparkles,
  Shield,
  FileText,
} from 'lucide-react';
import { ToolMode, SnapConfig } from '../types';

interface TopNavProps {
  projectName: string;
  onRenameProject: (name: string) => void;
  toolMode: ToolMode;
  onSelectTool: (mode: ToolMode) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDeleteSelected: () => void;
  hasSelection: boolean;
  onNewPlan: () => void;
  onLoadPreset: (key: string) => void;
  onSaveJSON: () => void;
  onLoadJSON: () => void;
  onOpenExportModal: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitScreen: () => void;
  onResetZoom: () => void;
  snapConfig: SnapConfig;
  onToggleSnapGrid: () => void;
  onOpenFurnitureDrawer: () => void;
  onQuickCreateRoom: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  projectName,
  onRenameProject,
  toolMode,
  onSelectTool,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onDeleteSelected,
  hasSelection,
  onNewPlan,
  onLoadPreset,
  onSaveJSON,
  onLoadJSON,
  onOpenExportModal,
  onZoomIn,
  onZoomOut,
  onFitScreen,
  onResetZoom,
  snapConfig,
  onToggleSnapGrid,
  onOpenFurnitureDrawer,
  onQuickCreateRoom,
}) => {
  const [activeMenu, setActiveMenu] = useState<'file' | 'edit' | 'view' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toolButtons: { id: ToolMode; label: string; icon: React.ReactNode; hotkey: string }[] = [
    { id: 'select', label: 'Select', icon: <MousePointer size={15} />, hotkey: 'V' },
    { id: 'wall', label: 'Wall', icon: <Minus size={15} />, hotkey: 'W' },
    { id: 'door', label: 'Door', icon: <DoorOpen size={15} />, hotkey: 'D' },
    { id: 'window', label: 'Window', icon: <AppWindow size={15} />, hotkey: 'O' },
    { id: 'furniture', label: 'Furniture', icon: <Armchair size={15} />, hotkey: 'F' },
    { id: 'dimension', label: 'Dimension', icon: <Ruler size={15} />, hotkey: 'M' },
    { id: 'room-tag', label: 'Text / Tag', icon: <Tag size={15} />, hotkey: 'T' },
  ];

  return (
    <header className="w-full bg-[#fcfbf9] border-b border-stone-200 select-none z-30">
      {/* Upper Menu Bar */}
      <div className="h-10 px-3 flex items-center justify-between border-b border-stone-200/80">
        <div className="flex items-center gap-3" ref={menuRef}>
          {/* Logo & Product Name */}
          <div className="flex items-center gap-2 pr-3 border-r border-stone-200">
            <div className="w-6 h-6 rounded bg-stone-900 flex items-center justify-center text-amber-400 font-bold text-xs tracking-tighter">
              PF
            </div>
            <span className="font-bold text-sm tracking-tight text-stone-900 font-sans">
              PlanFlow
            </span>
          </div>

          {/* Menus: File | Edit | View */}
          <div className="flex items-center gap-0.5 text-xs text-stone-700">
            {/* FILE MENU */}
            <div className="relative">
              <button
                id="menu-btn-file"
                onClick={() => setActiveMenu(activeMenu === 'file' ? null : 'file')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  activeMenu === 'file' ? 'bg-stone-200 text-stone-900 font-semibold' : 'hover:bg-stone-100'
                }`}
              >
                File
              </button>

              {activeMenu === 'file' && (
                <div className="absolute top-full left-0 mt-1 w-52 bg-white rounded-lg shadow-xl border border-stone-200 py-1.5 z-50 text-xs">
                  <button
                    onClick={() => {
                      onNewPlan();
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 flex items-center gap-2 text-stone-800"
                  >
                    <FilePlus size={14} className="text-stone-500" />
                    <span>New Blank Plan</span>
                  </button>
                  <div className="h-px bg-stone-100 my-1" />
                  <div className="px-3 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                    Architectural Templates
                  </div>
                  <button
                    onClick={() => {
                      onLoadPreset('studio');
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 flex items-center gap-2 text-stone-800"
                  >
                    <Sparkles size={14} className="text-amber-600" />
                    <span>Studio Apartment (38m²)</span>
                  </button>
                  <button
                    onClick={() => {
                      onLoadPreset('default');
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 flex items-center gap-2 text-stone-800"
                  >
                    <Sparkles size={14} className="text-amber-600" />
                    <span>1-Bedroom Suite (65m²)</span>
                  </button>
                  <div className="h-px bg-stone-100 my-1" />
                  <button
                    onClick={() => {
                      onLoadJSON();
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 flex items-center gap-2 text-stone-800"
                  >
                    <Upload size={14} className="text-stone-500" />
                    <span>Import Plan (.json)</span>
                  </button>
                  <button
                    onClick={() => {
                      onSaveJSON();
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 flex items-center gap-2 text-stone-800"
                  >
                    <Download size={14} className="text-stone-500" />
                    <span>Save Project (.json)</span>
                  </button>
                  <div className="h-px bg-stone-100 my-1" />
                  <button
                    onClick={() => {
                      onOpenExportModal();
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-amber-50 text-amber-900 font-semibold flex items-center gap-2"
                  >
                    <FileText size={14} className="text-amber-700" />
                    <span>Export PDF Drawing Sheet...</span>
                  </button>
                </div>
              )}
            </div>

            {/* EDIT MENU */}
            <div className="relative">
              <button
                id="menu-btn-edit"
                onClick={() => setActiveMenu(activeMenu === 'edit' ? null : 'edit')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  activeMenu === 'edit' ? 'bg-stone-200 text-stone-900 font-semibold' : 'hover:bg-stone-100'
                }`}
              >
                Edit
              </button>

              {activeMenu === 'edit' && (
                <div className="absolute top-full left-0 mt-1 w-48 bg-white rounded-lg shadow-xl border border-stone-200 py-1.5 z-50 text-xs">
                  <button
                    onClick={() => {
                      onUndo();
                      setActiveMenu(null);
                    }}
                    disabled={!canUndo}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 disabled:opacity-40 flex items-center justify-between text-stone-800"
                  >
                    <span>Undo</span>
                    <span className="text-stone-400 font-mono-cad text-[10px]">Ctrl+Z</span>
                  </button>
                  <button
                    onClick={() => {
                      onRedo();
                      setActiveMenu(null);
                    }}
                    disabled={!canRedo}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 disabled:opacity-40 flex items-center justify-between text-stone-800"
                  >
                    <span>Redo</span>
                    <span className="text-stone-400 font-mono-cad text-[10px]">Ctrl+Y</span>
                  </button>
                  <div className="h-px bg-stone-100 my-1" />
                  <button
                    onClick={() => {
                      if (hasSelection) onDeleteSelected();
                      setActiveMenu(null);
                    }}
                    disabled={!hasSelection}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 disabled:opacity-40 flex items-center justify-between text-red-700"
                  >
                    <span>Delete Selected</span>
                    <span className="text-stone-400 font-mono-cad text-[10px]">Del</span>
                  </button>
                </div>
              )}
            </div>

            {/* VIEW MENU */}
            <div className="relative">
              <button
                id="menu-btn-view"
                onClick={() => setActiveMenu(activeMenu === 'view' ? null : 'view')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  activeMenu === 'view' ? 'bg-stone-200 text-stone-900 font-semibold' : 'hover:bg-stone-100'
                }`}
              >
                View
              </button>

              {activeMenu === 'view' && (
                <div className="absolute top-full left-0 mt-1 w-48 bg-white rounded-lg shadow-xl border border-stone-200 py-1.5 z-50 text-xs">
                  <button
                    onClick={() => {
                      onZoomIn();
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 flex items-center justify-between text-stone-800"
                  >
                    <span>Zoom In</span>
                    <span className="text-stone-400 font-mono-cad text-[10px]">+</span>
                  </button>
                  <button
                    onClick={() => {
                      onZoomOut();
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 flex items-center justify-between text-stone-800"
                  >
                    <span>Zoom Out</span>
                    <span className="text-stone-400 font-mono-cad text-[10px]">-</span>
                  </button>
                  <button
                    onClick={() => {
                      onResetZoom();
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 flex items-center justify-between text-stone-800"
                  >
                    <span>Actual Size (100%)</span>
                    <span className="text-stone-400 font-mono-cad text-[10px]">1</span>
                  </button>
                  <button
                    onClick={() => {
                      onFitScreen();
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 flex items-center justify-between text-stone-800"
                  >
                    <span>Fit Plan to Window</span>
                    <span className="text-stone-400 font-mono-cad text-[10px]">F</span>
                  </button>
                  <div className="h-px bg-stone-100 my-1" />
                  <button
                    onClick={() => {
                      onToggleSnapGrid();
                      setActiveMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-stone-100 flex items-center justify-between text-stone-800"
                  >
                    <span>Grid Display</span>
                    <span className="text-amber-800 font-mono-cad text-[10px]">
                      {snapConfig.grid ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Quick Undo / Redo */}
          <div className="flex items-center gap-1 pl-2 border-l border-stone-200">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded disabled:opacity-35 transition-colors"
            >
              <RotateCcw size={14} />
            </button>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded disabled:opacity-35 transition-colors"
            >
              <RotateCw size={14} />
            </button>
          </div>
        </div>

        {/* Project Name & Quick Actions */}
        <div className="flex items-center gap-3">
          <input
            id="input-project-name"
            type="text"
            value={projectName}
            onChange={(e) => onRenameProject(e.target.value)}
            className="text-xs font-semibold text-stone-800 bg-transparent hover:bg-stone-100/80 px-2 py-0.5 rounded border border-transparent hover:border-stone-300 focus:bg-white focus:border-amber-600 focus:outline-none transition-all max-w-[200px]"
            title="Click to rename floor plan"
          />

          <button
            id="btn-save-top"
            onClick={onSaveJSON}
            title="Save Project JSON"
            className="px-2.5 py-1 text-xs font-semibold text-stone-700 hover:text-stone-900 hover:bg-stone-100 rounded-md border border-stone-200 transition-colors"
          >
            Save
          </button>
          <button
            id="btn-export-pdf-top"
            onClick={onOpenExportModal}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-amber-400 rounded-md shadow-xs transition-colors"
          >
            <Download size={13} />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Primary CAD Tool Strip */}
      <div className="h-11 px-3 flex items-center justify-between bg-white">
        <div className="flex items-center gap-1">
          {toolButtons.map((t) => {
            const isActive = toolMode === t.id;
            return (
              <button
                key={t.id}
                id={`strip-tool-${t.id}`}
                onClick={() => {
                  if (t.id === 'furniture') {
                    onOpenFurnitureDrawer();
                  } else {
                    onSelectTool(t.id);
                  }
                }}
                title={`${t.label} (${t.hotkey})`}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-stone-900 text-amber-400 font-bold shadow-xs'
                    : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                <span className={`text-[10px] ml-0.5 ${isActive ? 'text-amber-400/70' : 'text-stone-400'} font-mono-cad`}>
                  {t.hotkey}
                </span>
              </button>
            );
          })}

          <div className="h-5 w-px bg-stone-200 mx-1.5" />

          {/* Quick Room Button */}
          <button
            id="strip-quick-room"
            onClick={onQuickCreateRoom}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-colors"
            title="Create Standard Rectangular Room"
          >
            <Square size={14} className="text-stone-600" />
            <span>+ Room</span>
          </button>

          {/* Grid Toggle Button */}
          <button
            id="strip-toggle-grid"
            onClick={onToggleSnapGrid}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
              snapConfig.grid
                ? 'bg-amber-100/90 text-amber-900 font-bold border border-amber-300/60'
                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
            }`}
            title={`Toggle CAD Grid Display (${snapConfig.grid ? 'ON' : 'OFF'}) (Hotkey: G)`}
          >
            <Grid size={14} className={snapConfig.grid ? 'text-amber-800' : 'text-stone-500'} />
            <span>Grid: {snapConfig.grid ? 'ON' : 'OFF'}</span>
            <span className="text-[10px] text-stone-400 font-mono-cad">G</span>
          </button>
        </div>

        {/* Delete button if selection active */}
        {hasSelection && (
          <button
            id="strip-delete-selected"
            onClick={onDeleteSelected}
            title="Delete Selected Item (Del)"
            className="flex items-center gap-1 px-2.5 py-1 text-xs text-red-700 bg-red-50 hover:bg-red-100 rounded-md font-semibold border border-red-200 transition-colors"
          >
            <Trash2 size={13} />
            <span>Delete</span>
          </button>
        )}
      </div>
    </header>
  );
};
