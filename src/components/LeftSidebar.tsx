import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Square,
  Minus,
  DoorOpen,
  AppWindow,
  Armchair,
  Ruler,
  Tag,
  PanelLeftClose,
  PanelLeft,
  Tv,
  Bed,
  Layers,
  Sparkles,
  Search,
} from 'lucide-react';
import { ToolMode, Furniture, Opening } from '../types';

interface LeftSidebarProps {
  toolMode: ToolMode;
  onSetToolMode: (mode: ToolMode) => void;
  onSelectFurnitureType: (type: Partial<Furniture>) => void;
  onSelectOpeningType: (type: Partial<Opening>) => void;
  onQuickCreateRoom: (widthCm: number, lengthCm: number) => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  toolMode,
  onSetToolMode,
  onSelectFurnitureType,
  onSelectOpeningType,
  onQuickCreateRoom,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickRoomOpen, setQuickRoomOpen] = useState(false);
  const [quickRoomW, setQuickRoomW] = useState('4.5');
  const [quickRoomL, setQuickRoomL] = useState('5.0');

  // Collapsible categories
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    structure: true,
    openings: true,
    furniture: true,
    annotation: true,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleQuickRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(quickRoomW);
    const l = parseFloat(quickRoomL);
    if (!isNaN(w) && !isNaN(l) && w > 0 && l > 0) {
      onQuickCreateRoom(Math.round(w * 100), Math.round(l * 100));
      setQuickRoomOpen(false);
    }
  };

  if (isCollapsed) {
    return (
      <div className="w-12 h-full bg-[#fcfbf9] border-r border-stone-200 flex flex-col items-center py-3 z-10 select-none">
        <button
          id="btn-expand-left-sidebar"
          onClick={() => setIsCollapsed(false)}
          title="Expand Object Library"
          className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 rounded-md transition-colors"
        >
          <PanelLeft size={18} />
        </button>
        <div className="w-6 h-px bg-stone-200 my-2" />
        <button
          onClick={() => onSetToolMode('wall')}
          title="Draw Wall (W)"
          className={`p-2 rounded-md my-1 transition-colors ${
            toolMode === 'wall' ? 'bg-amber-100 text-amber-900 font-bold' : 'text-stone-600 hover:bg-stone-200/60'
          }`}
        >
          <Minus size={17} />
        </button>
        <button
          onClick={() => setQuickRoomOpen(true)}
          title="Create Room"
          className="p-2 rounded-md my-1 text-stone-600 hover:bg-stone-200/60 transition-colors"
        >
          <Square size={17} />
        </button>
        <button
          onClick={() => {
            onSelectOpeningType({
              type: 'door-single',
              width: 90,
              flipHinge: false,
              flipSwing: false,
              rotation: 0,
            });
            onSetToolMode('door');
          }}
          title="Place Door"
          className={`p-2 rounded-md my-1 transition-colors ${
            toolMode === 'door' ? 'bg-amber-100 text-amber-900 font-bold' : 'text-stone-600 hover:bg-stone-200/60'
          }`}
        >
          <DoorOpen size={17} />
        </button>
        <button
          onClick={() => {
            onSelectOpeningType({
              type: 'window-standard',
              width: 120,
              flipHinge: false,
              flipSwing: false,
              rotation: 0,
            });
            onSetToolMode('window');
          }}
          title="Place Window"
          className={`p-2 rounded-md my-1 transition-colors ${
            toolMode === 'window' ? 'bg-amber-100 text-amber-900 font-bold' : 'text-stone-600 hover:bg-stone-200/60'
          }`}
        >
          <AppWindow size={17} />
        </button>
        <button
          onClick={() => onSetToolMode('dimension')}
          title="Dimension Tool (D)"
          className={`p-2 rounded-md my-1 transition-colors ${
            toolMode === 'dimension' ? 'bg-amber-100 text-amber-900 font-bold' : 'text-stone-600 hover:bg-stone-200/60'
          }`}
        >
          <Ruler size={17} />
        </button>
      </div>
    );
  }

  return (
    <aside
      id="planflow-left-sidebar"
      className="w-64 h-full bg-[#fcfbf9] border-r border-stone-200 flex flex-col z-10 select-none overflow-hidden"
    >
      {/* Sidebar Header */}
      <div className="h-12 border-b border-stone-200 px-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-stone-700" />
          <span className="text-xs font-bold uppercase tracking-wider text-stone-800">
            Object Library
          </span>
        </div>
        <button
          id="btn-collapse-left-sidebar"
          onClick={() => setIsCollapsed(true)}
          title="Collapse Library"
          className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 rounded-md transition-colors"
        >
          <PanelLeftClose size={16} />
        </button>
      </div>

      {/* Quick Search */}
      <div className="p-2.5 border-b border-stone-200">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-2.5 text-stone-400" />
          <input
            id="input-sidebar-search"
            type="text"
            placeholder="Search items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-md focus:outline-none focus:border-amber-600 focus:ring-1 focus:ring-amber-600/30 text-stone-800 placeholder:text-stone-400 font-mono-cad"
          />
        </div>
      </div>

      {/* Scrollable Library Content */}
      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {/* 1. STRUCTURE */}
        {(!searchQuery || 'structure wall room opening'.includes(searchQuery.toLowerCase())) && (
          <div className="space-y-1">
            <button
              onClick={() => toggleSection('structure')}
              className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-500 hover:text-stone-800 rounded transition-colors"
            >
              <span>Structure</span>
              {openSections.structure ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>

            {openSections.structure && (
              <div className="grid grid-cols-1 gap-1 pl-1">
                {/* Wall Tool */}
                <button
                  id="lib-tool-wall"
                  onClick={() => onSetToolMode('wall')}
                  className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs transition-all ${
                    toolMode === 'wall'
                      ? 'bg-amber-100 text-amber-900 font-semibold border border-amber-300'
                      : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  <Minus size={15} className="text-stone-600" />
                  <span>Wall</span>
                  <span className="ml-auto text-[10px] text-stone-400 font-mono-cad">W</span>
                </button>

                {/* Quick Room Generator */}
                <button
                  id="lib-tool-room"
                  onClick={() => setQuickRoomOpen(true)}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <Square size={15} className="text-stone-600" />
                  <span>Room (4 Walls)</span>
                  <Sparkles size={12} className="ml-auto text-amber-600" />
                </button>

                {/* Room Tag */}
                <button
                  id="lib-tool-room-tag"
                  onClick={() => onSetToolMode('room-tag')}
                  className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs transition-all ${
                    toolMode === 'room-tag'
                      ? 'bg-amber-100 text-amber-900 font-semibold border border-amber-300'
                      : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  <Tag size={15} className="text-stone-600" />
                  <span>Room Label / Zone</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 2. OPENINGS */}
        {(!searchQuery || 'openings door window'.includes(searchQuery.toLowerCase())) && (
          <div className="space-y-1">
            <button
              onClick={() => toggleSection('openings')}
              className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-500 hover:text-stone-800 rounded transition-colors"
            >
              <span>Openings</span>
              {openSections.openings ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>

            {openSections.openings && (
              <div className="grid grid-cols-1 gap-1 pl-1">
                {/* Single Door */}
                <button
                  id="lib-door-single"
                  onClick={() => {
                    onSelectOpeningType({
                      type: 'door-single',
                      width: 90,
                      flipHinge: false,
                      flipSwing: false,
                      rotation: 0,
                    });
                    onSetToolMode('door');
                  }}
                  className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs transition-all ${
                    toolMode === 'door'
                      ? 'bg-amber-100 text-amber-900 font-semibold border border-amber-300'
                      : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  <DoorOpen size={15} className="text-stone-600" />
                  <span>Single Door (900mm)</span>
                </button>

                {/* Double Door */}
                <button
                  id="lib-door-double"
                  onClick={() => {
                    onSelectOpeningType({
                      type: 'door-double',
                      width: 160,
                      flipHinge: false,
                      flipSwing: false,
                      rotation: 0,
                    });
                    onSetToolMode('door');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <DoorOpen size={15} className="text-stone-600" />
                  <span>Double Door (1600mm)</span>
                </button>

                {/* Sliding Door */}
                <button
                  id="lib-door-sliding"
                  onClick={() => {
                    onSelectOpeningType({
                      type: 'door-sliding',
                      width: 180,
                      flipHinge: false,
                      flipSwing: false,
                      rotation: 0,
                    });
                    onSetToolMode('door');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <DoorOpen size={15} className="text-stone-600" />
                  <span>Sliding Door (1800mm)</span>
                </button>

                {/* Standard Window */}
                <button
                  id="lib-window-standard"
                  onClick={() => {
                    onSelectOpeningType({
                      type: 'window-standard',
                      width: 120,
                      flipHinge: false,
                      flipSwing: false,
                      rotation: 0,
                    });
                    onSetToolMode('window');
                  }}
                  className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs transition-all ${
                    toolMode === 'window'
                      ? 'bg-amber-100 text-amber-900 font-semibold border border-amber-300'
                      : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  <AppWindow size={15} className="text-stone-600" />
                  <span>Standard Window (1200mm)</span>
                </button>

                {/* Large Window */}
                <button
                  id="lib-window-large"
                  onClick={() => {
                    onSelectOpeningType({
                      type: 'window-large',
                      width: 200,
                      flipHinge: false,
                      flipSwing: false,
                      rotation: 0,
                    });
                    onSetToolMode('window');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <AppWindow size={15} className="text-stone-600" />
                  <span>Large Window (2000mm)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 3. FURNITURE (Interior Space Planning & Optimization) */}
        {(!searchQuery || 'furniture bed sofa table chair wardrobe tv'.includes(searchQuery.toLowerCase())) && (
          <div className="space-y-1">
            <button
              onClick={() => toggleSection('furniture')}
              className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-500 hover:text-stone-800 rounded transition-colors"
            >
              <span>Furniture</span>
              {openSections.furniture ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>

            {openSections.furniture && (
              <div className="grid grid-cols-1 gap-1 pl-1">
                {/* Bed Double */}
                <button
                  id="lib-furn-bed-double"
                  onClick={() => {
                    onSelectFurnitureType({
                      type: 'bed-double',
                      category: 'bedroom',
                      name: 'Double Bed',
                      width: 160,
                      depth: 205,
                      rotation: 0,
                      showClearance: true,
                      clearance: { top: 10, right: 60, bottom: 70, left: 60 },
                    });
                    onSetToolMode('furniture');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <Bed size={15} className="text-stone-600" />
                  <span>Double Bed (160×205)</span>
                </button>

                {/* Bed Single */}
                <button
                  id="lib-furn-bed-single"
                  onClick={() => {
                    onSelectFurnitureType({
                      type: 'bed-single',
                      category: 'bedroom',
                      name: 'Single Bed',
                      width: 95,
                      depth: 200,
                      rotation: 0,
                      showClearance: true,
                      clearance: { top: 10, right: 50, bottom: 60, left: 50 },
                    });
                    onSetToolMode('furniture');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <Bed size={15} className="text-stone-600" />
                  <span>Single Bed (95×200)</span>
                </button>

                {/* Sofa */}
                <button
                  id="lib-furn-sofa"
                  onClick={() => {
                    onSelectFurnitureType({
                      type: 'sofa-3seat',
                      category: 'living',
                      name: '3-Seat Sofa',
                      width: 220,
                      depth: 90,
                      rotation: 0,
                      showClearance: true,
                      clearance: { top: 20, right: 40, bottom: 75, left: 40 },
                    });
                    onSetToolMode('furniture');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <Armchair size={15} className="text-stone-600" />
                  <span>3-Seat Sofa (220×90)</span>
                </button>

                {/* Armchair */}
                <button
                  id="lib-furn-armchair"
                  onClick={() => {
                    onSelectFurnitureType({
                      type: 'armchair',
                      category: 'living',
                      name: 'Armchair',
                      width: 85,
                      depth: 85,
                      rotation: 0,
                      showClearance: true,
                      clearance: { top: 15, right: 30, bottom: 60, left: 30 },
                    });
                    onSetToolMode('furniture');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <Armchair size={15} className="text-stone-600" />
                  <span>Armchair (85×85)</span>
                </button>

                {/* Dining Table */}
                <button
                  id="lib-furn-dining"
                  onClick={() => {
                    onSelectFurnitureType({
                      type: 'dining-table-6',
                      category: 'dining',
                      name: 'Dining Table',
                      width: 180,
                      depth: 90,
                      rotation: 0,
                      showClearance: true,
                      clearance: { top: 75, right: 60, bottom: 75, left: 60 },
                    });
                    onSetToolMode('furniture');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <Square size={15} className="text-stone-600" />
                  <span>Dining Table (180×90)</span>
                </button>

                {/* Coffee Table */}
                <button
                  id="lib-furn-coffee-table"
                  onClick={() => {
                    onSelectFurnitureType({
                      type: 'coffee-table',
                      category: 'living',
                      name: 'Coffee Table',
                      width: 110,
                      depth: 60,
                      rotation: 0,
                      showClearance: true,
                      clearance: { top: 40, right: 40, bottom: 40, left: 40 },
                    });
                    onSetToolMode('furniture');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <Square size={15} className="text-stone-600" />
                  <span>Coffee Table (110×60)</span>
                </button>

                {/* Wardrobe */}
                <button
                  id="lib-furn-wardrobe"
                  onClick={() => {
                    onSelectFurnitureType({
                      type: 'wardrobe',
                      category: 'storage',
                      name: 'Wardrobe',
                      width: 180,
                      depth: 60,
                      rotation: 0,
                      showClearance: true,
                      clearance: { top: 0, right: 20, bottom: 80, left: 20 },
                    });
                    onSetToolMode('furniture');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <Minus size={15} className="text-stone-600" />
                  <span>Wardrobe (180×60)</span>
                </button>

                {/* TV Unit */}
                <button
                  id="lib-furn-tv"
                  onClick={() => {
                    onSelectFurnitureType({
                      type: 'tv-unit',
                      category: 'living',
                      name: 'TV Unit',
                      width: 160,
                      depth: 45,
                      rotation: 0,
                      showClearance: true,
                      clearance: { top: 0, right: 20, bottom: 60, left: 20 },
                    });
                    onSetToolMode('furniture');
                  }}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-all"
                >
                  <Tv size={15} className="text-stone-600" />
                  <span>TV Unit (160×45)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4. ANNOTATION */}
        {(!searchQuery || 'annotation dimension text measure'.includes(searchQuery.toLowerCase())) && (
          <div className="space-y-1">
            <button
              onClick={() => toggleSection('annotation')}
              className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-500 hover:text-stone-800 rounded transition-colors"
            >
              <span>Annotation</span>
              {openSections.annotation ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>

            {openSections.annotation && (
              <div className="grid grid-cols-1 gap-1 pl-1">
                {/* Dimension Tool */}
                <button
                  id="lib-tool-dimension"
                  onClick={() => onSetToolMode('dimension')}
                  className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs transition-all ${
                    toolMode === 'dimension'
                      ? 'bg-amber-100 text-amber-900 font-semibold border border-amber-300'
                      : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  <Ruler size={15} className="text-stone-600" />
                  <span>Dimension Line</span>
                  <span className="ml-auto text-[10px] text-stone-400 font-mono-cad">D</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick Room Modal Popup */}
      {quickRoomOpen && (
        <div className="absolute inset-0 bg-black/30 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-stone-300 rounded-xl shadow-xl w-full max-w-xs p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-stone-900">Create Quick Room</h3>
              <button
                onClick={() => setQuickRoomOpen(false)}
                className="text-stone-400 hover:text-stone-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleQuickRoomSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                  Width (meters)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="30"
                  value={quickRoomW}
                  onChange={(e) => setQuickRoomW(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-stone-300 rounded-md font-mono-cad focus:outline-none focus:border-amber-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                  Length (meters)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="30"
                  value={quickRoomL}
                  onChange={(e) => setQuickRoomL(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-stone-300 rounded-md font-mono-cad focus:outline-none focus:border-amber-600"
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQuickRoomOpen(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white rounded-md transition-colors"
                >
                  Add Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
};
