import React, { useState } from 'react';
import { Layers, Eye, EyeOff, Lock, Unlock, ChevronDown, ChevronUp } from 'lucide-react';
import { Layer } from '../types';

interface LayerManagerProps {
  layers: Layer[];
  activeLayerId: string;
  onSelectActiveLayer: (layerId: string) => void;
  onToggleVisibility: (layerId: string) => void;
  onToggleLock: (layerId: string) => void;
  itemCounts: Record<string, number>;
}

export const LayerManager: React.FC<LayerManagerProps> = ({
  layers,
  activeLayerId,
  onSelectActiveLayer,
  onToggleVisibility,
  onToggleLock,
  itemCounts,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="absolute top-4 left-4 z-20 font-sans">
      <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-stone-300 shadow-md overflow-hidden transition-all duration-200">
        {/* Header / Toggle Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center justify-between w-full px-3.5 py-2.5 hover:bg-stone-50 transition-colors gap-3"
        >
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-stone-700" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-800 font-mono-cad">
              Layers ({layers.filter((l) => l.visible).length}/{layers.length})
            </span>
          </div>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-stone-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-stone-400" />
          )}
        </button>

        {/* Expanded Layer List */}
        {isOpen && (
          <div className="p-3 border-t border-stone-200 w-72 space-y-1.5 max-h-80 overflow-y-auto">
            <div className="text-[10px] uppercase font-mono-cad font-semibold text-stone-600 px-1 pb-1">
              Active Drawing & Visibility
            </div>

            {layers.map((layer) => {
              const isActive = activeLayerId === layer.id;
              const count = itemCounts[layer.id] || 0;

              return (
                <div
                  key={layer.id}
                  className={`flex items-center justify-between p-2 rounded-xl border text-xs transition-colors ${
                    isActive
                      ? 'bg-amber-50/60 border-amber-300 text-stone-900'
                      : 'bg-white border-stone-200/80 text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {/* Layer Color swatch and name */}
                  <div
                    onClick={() => onSelectActiveLayer(layer.id)}
                    className="flex items-center gap-2.5 flex-1 cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full ring-1 ring-black/10"
                      style={{ backgroundColor: layer.color }}
                    />
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs leading-tight">
                        {layer.name}
                      </span>
                      <span className="font-mono-cad text-[10px] text-stone-600">
                        {count} {count === 1 ? 'object' : 'objects'}
                      </span>
                    </div>
                  </div>

                  {/* Actions: Visibility & Lock */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onToggleVisibility(layer.id)}
                      title={layer.visible ? 'Hide Layer' : 'Show Layer'}
                      className={`p-1.5 rounded-lg transition-colors ${
                        layer.visible
                          ? 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
                          : 'text-stone-300 hover:text-stone-600 bg-stone-100'
                      }`}
                    >
                      {layer.visible ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-stone-400" />
                      )}
                    </button>

                    <button
                      onClick={() => onToggleLock(layer.id)}
                      title={layer.locked ? 'Unlock Layer' : 'Lock Layer'}
                      className={`p-1.5 rounded-lg transition-colors ${
                        layer.locked
                          ? 'text-amber-800 bg-amber-100'
                          : 'text-stone-400 hover:text-stone-700 hover:bg-stone-200/60'
                      }`}
                    >
                      {layer.locked ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
