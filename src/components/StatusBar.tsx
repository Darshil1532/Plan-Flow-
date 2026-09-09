import React from 'react';
import {
  Grid,
  CornerDownRight,
  Magnet,
  Maximize2,
} from 'lucide-react';
import { SnapConfig, UnitType, UnitDisplay, Point } from '../types';
import { formatMeasurement, getGraphicScaleBar, formatGridSnapLabel } from '../utils/geometry';

interface StatusBarProps {
  cursorWorldPos: Point;
  zoom: number;
  snapConfig: SnapConfig;
  onUpdateSnapConfig: (cfg: Partial<SnapConfig>) => void;
  totalObjects: number;
  units: UnitType;
  unitDisplay: UnitDisplay;
  onToggleUnitDisplay: () => void;
  scale: string;
  onChangeScale: (scale: string) => void;
  totalAreaSqM: number;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  cursorWorldPos,
  zoom,
  snapConfig,
  onUpdateSnapConfig,
  totalObjects,
  units,
  unitDisplay,
  onToggleUnitDisplay,
  scale,
  onChangeScale,
  totalAreaSqM,
}) => {
  const scaleBar = getGraphicScaleBar(zoom, units, unitDisplay);

  return (
    <footer
      id="planflow-status-bar"
      className="h-8 bg-[#fcfbf9] border-t border-stone-200 px-3 flex items-center justify-between text-[11px] font-mono-cad text-stone-600 select-none z-20 shrink-0"
    >
      {/* Left: Dynamic Cursor Coordinates, Zoom, Graphic Scale Bar */}
      <div className="flex items-center gap-3">
        {/* World Coordinates */}
        <div className="flex items-center gap-2">
          <span>
            <strong className="text-stone-400 font-normal">X:</strong>{' '}
            <span className="text-stone-900 font-semibold">{formatMeasurement(cursorWorldPos.x, units, unitDisplay)}</span>
          </span>
          <span className="text-stone-300">|</span>
          <span>
            <strong className="text-stone-400 font-normal">Y:</strong>{' '}
            <span className="text-stone-900 font-semibold">{formatMeasurement(cursorWorldPos.y, units, unitDisplay)}</span>
          </span>
        </div>

        <span className="text-stone-300">|</span>

        {/* Viewport Zoom */}
        <div>
          <strong className="text-stone-400 font-normal">Zoom:</strong>{' '}
          <span className="text-stone-900 font-semibold">{Math.round(zoom * 100)}%</span>
        </div>

        <span className="text-stone-300 hidden sm:inline">|</span>

        {/* Dynamic Graphic Scale Bar */}
        <div
          id="status-graphic-scale-bar"
          className="hidden sm:flex items-center gap-2 px-1 py-0.5 rounded bg-stone-100/80 border border-stone-200/80"
          title={`Dynamic Scale: 0 to ${scaleBar.label}`}
        >
          <div className="flex flex-col items-center">
            <div
              className="flex items-center justify-between text-[8.5px] text-stone-600 font-bold leading-none mb-0.5"
              style={{ width: `${scaleBar.px}px` }}
            >
              <span>0</span>
              <span>{scaleBar.label}</span>
            </div>
            <div
              className="h-1 bg-stone-800 rounded-[1px]"
              style={{ width: `${scaleBar.px}px` }}
            />
          </div>
        </div>

        <span className="text-stone-300 hidden sm:inline">|</span>

        {/* Total Elements Count */}
        <div className="hidden md:block">
          <strong className="text-stone-400 font-normal">Objects:</strong>{' '}
          <span className="text-stone-900 font-semibold">{totalObjects}</span>
        </div>

        {totalAreaSqM > 0 && (
          <>
            <span className="text-stone-300 hidden md:inline">|</span>
            <div className="hidden md:block">
              <strong className="text-stone-400 font-normal">Area:</strong>{' '}
              <span className="text-amber-900 font-semibold">
                {units === 'metric' ? `${totalAreaSqM.toFixed(1)} m²` : `${(totalAreaSqM * 10.764).toFixed(1)} sq ft`}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Right: CAD Constraints (Snap, Ortho, OSNAP, Units, Scale) */}
      <div className="flex items-center gap-2">
        {/* Grid Snap Button */}
        <button
          onClick={() => onUpdateSnapConfig({ grid: !snapConfig.grid })}
          title="Toggle Grid Snap"
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            snapConfig.grid
              ? 'bg-amber-100 text-amber-900 font-bold border border-amber-300/60'
              : 'text-stone-400 hover:text-stone-700'
          }`}
        >
          <Grid size={11} />
          <span>GRID: {snapConfig.grid ? formatGridSnapLabel(snapConfig.gridSize, units, unitDisplay) : 'OFF'}</span>
        </button>

        {/* Ortho Snap Button */}
        <button
          onClick={() => onUpdateSnapConfig({ ortho: !snapConfig.ortho })}
          title="Toggle Ortho constraint (Hold Shift while drawing)"
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            snapConfig.ortho
              ? 'bg-amber-100 text-amber-900 font-bold border border-amber-300/60'
              : 'text-stone-400 hover:text-stone-700'
          }`}
        >
          <CornerDownRight size={11} />
          <span>ORTHO</span>
        </button>

        {/* OSNAP Button */}
        <button
          onClick={() =>
            onUpdateSnapConfig({
              endpoints: !snapConfig.endpoints,
              midpoints: !snapConfig.midpoints,
              wallAlignment: !snapConfig.wallAlignment,
            })
          }
          title="Toggle Object Snapping (Endpoints, Midpoints, Extensions)"
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            snapConfig.endpoints
              ? 'bg-amber-100 text-amber-900 font-bold border border-amber-300/60'
              : 'text-stone-400 hover:text-stone-700'
          }`}
        >
          <Magnet size={11} />
          <span>OSNAP</span>
        </button>

        <span className="text-stone-300">|</span>

        {/* Units Selector */}
        <button
          onClick={onToggleUnitDisplay}
          title="Click to cycle Units (mm → cm → m → ft/in)"
          className="px-1.5 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded font-bold border border-amber-300/80 transition-colors shadow-xs"
        >
          Units: {unitDisplay === 'ft_in' ? 'FT / IN' : unitDisplay.toUpperCase()}
        </button>

        <span className="text-stone-300">|</span>

        {/* Scale Selector */}
        <div className="flex items-center gap-1">
          <span className="text-stone-400">Scale:</span>
          <select
            value={scale}
            onChange={(e) => onChangeScale(e.target.value)}
            className="bg-transparent font-semibold text-stone-800 cursor-pointer focus:outline-none"
          >
            <option value="1:20">1:20</option>
            <option value="1:50">1:50</option>
            <option value="1:100">1:100</option>
          </select>
        </div>
      </div>
    </footer>
  );
};
