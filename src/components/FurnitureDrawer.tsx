import React, { useState } from 'react';
import { X, Search, Check, Sparkles } from 'lucide-react';
import { FurnitureCategory, Furniture, UnitType, UnitDisplay } from '../types';
import { FURNITURE_CATALOG, FurnitureTemplate } from '../utils/furnitureCatalog';
import { formatMeasurement } from '../utils/geometry';

interface FurnitureDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFurnitureTemplate: (furniture: Furniture) => void;
  units: UnitType;
  unitDisplay?: UnitDisplay;
  activeLayerId: string;
}

export const FurnitureDrawer: React.FC<FurnitureDrawerProps> = ({
  isOpen,
  onClose,
  onSelectFurnitureTemplate,
  units,
  unitDisplay = 'cm' as UnitDisplay,
  activeLayerId,
}) => {
  const [activeCategory, setActiveCategory] = useState<FurnitureCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const categories: { id: FurnitureCategory | 'all'; label: string }[] = [
    { id: 'all', label: 'All Blocks' },
    { id: 'bedroom', label: 'Bedroom' },
    { id: 'living', label: 'Living' },
    { id: 'dining', label: 'Dining' },
    { id: 'workspace', label: 'Work' },
    { id: 'storage', label: 'Storage' },
    { id: 'kitchen', label: 'Kitchen' },
    { id: 'bathroom', label: 'Bath' },
  ];

  const filteredItems = FURNITURE_CATALOG.filter((item) => {
    const matchesCat = activeCategory === 'all' || item.category === activeCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleChoose = (tmpl: FurnitureTemplate) => {
    const newFurn: Furniture = {
      id: `furn_${Date.now()}`,
      type: tmpl.type,
      category: tmpl.category,
      name: tmpl.name,
      position: { x: 400, y: 350 },
      width: tmpl.width,
      depth: tmpl.depth,
      rotation: 0,
      showClearance: true,
      clearance: { ...tmpl.defaultClearance },
      layerId: activeLayerId || 'furniture',
    };
    onSelectFurnitureTemplate(newFurn);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 bg-stone-900/30 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-[#faf9f6] h-full shadow-2xl flex flex-col border-l border-stone-300">
        {/* Header */}
        <div className="p-4 border-b border-stone-200 flex items-center justify-between bg-white">
          <div>
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-1.5">
              <span>Architectural Blocks</span>
              <span className="text-[10px] uppercase font-mono-cad tracking-wider bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-semibold">
                Space Optimization
              </span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Standard 2D drafting templates with circulation clearances
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search and Category Filters */}
        <div className="p-3 border-b border-stone-200 bg-white/50 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search beds, tables, counters, desks..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-800 font-sans"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2.5 py-1 rounded-md text-xs whitespace-nowrap font-medium transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-stone-900 text-stone-50'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Items Grid */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredItems.length === 0 ? (
            <div className="text-center py-12 text-stone-400 text-xs">
              No matching architectural blocks found.
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.type}
                onClick={() => handleChoose(item)}
                className="group cursor-pointer p-3 bg-white hover:bg-amber-50/40 border border-stone-200 hover:border-amber-600/50 rounded-xl transition-all shadow-xs flex items-center justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-stone-900 group-hover:text-amber-900">
                      {item.name}
                    </span>
                    <span className="font-mono-cad text-[11px] text-stone-500 bg-stone-100 px-1.5 py-0.2 rounded border border-stone-200">
                      {formatMeasurement(item.width, units, unitDisplay)} × {formatMeasurement(item.depth, units, unitDisplay)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 leading-relaxed">
                    {item.description}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-amber-800 font-medium pt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                    <span>Clearance zone included</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="shrink-0 ml-3 px-3 py-1.5 text-xs font-semibold rounded-lg bg-stone-100 text-stone-800 group-hover:bg-amber-600 group-hover:text-white transition-colors"
                >
                  Place
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 border-t border-stone-200 bg-stone-100/70 text-[11px] text-stone-600 flex items-center justify-between">
          <span>Click any block, then click on the plan to place.</span>
        </div>
      </div>
    </div>
  );
};
