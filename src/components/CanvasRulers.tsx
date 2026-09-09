import React from 'react';
import { Viewport, Point, UnitDisplay, UnitType } from '../types';

interface CanvasRulersProps {
  viewport: Viewport;
  cursorWorldPos: Point;
  width: number;
  height: number;
  unitDisplay: UnitDisplay;
  units: UnitType;
  onToggleUnitDisplay?: () => void;
}

export const CanvasRulers: React.FC<CanvasRulersProps> = ({
  viewport,
  cursorWorldPos,
  width,
  height,
  unitDisplay,
  units,
  onToggleUnitDisplay,
}) => {
  const RULER_SIZE = 20; // 20px thickness

  // Determine tick interval in centimeters based on zoom level
  let majorIntervalCm = 100; // 1 meter default
  if (viewport.zoom < 0.4) majorIntervalCm = 500; // 5m
  else if (viewport.zoom < 0.7) majorIntervalCm = 200; // 2m
  else if (viewport.zoom > 1.8) majorIntervalCm = 50; // 0.5m

  const minorIntervalCm = majorIntervalCm / 5;

  // Convert world point to screen point
  const worldToScreenX = (wx: number) => wx * viewport.zoom + viewport.x;
  const worldToScreenY = (wy: number) => wy * viewport.zoom + viewport.y;

  // Compute start and end world bounds visible in viewport
  const minWorldX = -viewport.x / viewport.zoom;
  const maxWorldX = (width - viewport.x) / viewport.zoom;
  const minWorldY = -viewport.y / viewport.zoom;
  const maxWorldY = (height - viewport.y) / viewport.zoom;

  const startTickX = Math.floor(minWorldX / minorIntervalCm) * minorIntervalCm;
  const endTickX = Math.ceil(maxWorldX / minorIntervalCm) * minorIntervalCm;

  const startTickY = Math.floor(minWorldY / minorIntervalCm) * minorIntervalCm;
  const endTickY = Math.ceil(maxWorldY / minorIntervalCm) * minorIntervalCm;

  const formatTickLabel = (cm: number) => {
    if (units === 'metric') {
      if (unitDisplay === 'mm') return `${Math.round(cm * 10)}`;
      if (unitDisplay === 'm') return `${(cm / 100).toFixed(cm % 100 === 0 ? 0 : 1)}m`;
      return `${Math.round(cm)}`;
    } else {
      const ft = Math.round((cm / 2.54) / 12);
      return `${ft}'`;
    }
  };

  const cursorScreenX = worldToScreenX(cursorWorldPos.x);
  const cursorScreenY = worldToScreenY(cursorWorldPos.y);

  // Generate horizontal ticks
  const hTicks: React.ReactNode[] = [];
  for (let x = startTickX; x <= endTickX; x += minorIntervalCm) {
    const sx = worldToScreenX(x);
    if (sx < RULER_SIZE || sx > width) continue;

    const isMajor = Math.abs(x % majorIntervalCm) < 0.001;
    hTicks.push(
      <g key={`htick-${x}`} transform={`translate(${sx}, 0)`}>
        <line
          x1={0}
          y1={isMajor ? 8 : 14}
          x2={0}
          y2={RULER_SIZE}
          stroke="#a8a29e"
          strokeWidth={isMajor ? 1 : 0.75}
        />
        {isMajor && (
          <text
            x={3}
            y={9}
            fill="#57534e"
            fontSize="8.5"
            fontFamily="monospace"
            textAnchor="start"
          >
            {formatTickLabel(x)}
          </text>
        )}
      </g>
    );
  }

  // Generate vertical ticks
  const vTicks: React.ReactNode[] = [];
  for (let y = startTickY; y <= endTickY; y += minorIntervalCm) {
    const sy = worldToScreenY(y);
    if (sy < RULER_SIZE || sy > height) continue;

    const isMajor = Math.abs(y % majorIntervalCm) < 0.001;
    vTicks.push(
      <g key={`vtick-${y}`} transform={`translate(0, ${sy})`}>
        <line
          x1={isMajor ? 8 : 14}
          y1={0}
          x2={RULER_SIZE}
          y2={0}
          stroke="#a8a29e"
          strokeWidth={isMajor ? 1 : 0.75}
        />
        {isMajor && (
          <text
            x={9}
            y={-3}
            fill="#57534e"
            fontSize="8.5"
            fontFamily="monospace"
            textAnchor="start"
            transform={`rotate(-90, 9, -3)`}
          >
            {formatTickLabel(y)}
          </text>
        )}
      </g>
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none z-10 select-none">
      {/* Corner Origin Square */}
      <div
        className={`absolute top-0 left-0 bg-[#f5f5f4] border-r border-b border-stone-300 flex items-center justify-center text-[9px] font-mono-cad text-stone-600 font-bold ${
          onToggleUnitDisplay ? 'pointer-events-auto cursor-pointer hover:bg-amber-100 hover:text-amber-900 transition-colors' : ''
        }`}
        style={{ width: RULER_SIZE, height: RULER_SIZE }}
        onClick={onToggleUnitDisplay}
        title={`Active Unit: ${unitDisplay}. Click to switch.`}
      >
        {unitDisplay === 'ft_in' ? 'ft' : unitDisplay}
      </div>

      {/* Top Horizontal Ruler */}
      <div
        className="absolute top-0 left-[20px] right-0 bg-[#fafaf9]/95 border-b border-stone-300 overflow-hidden"
        style={{ height: RULER_SIZE }}
      >
        <svg className="w-full h-full">
          {hTicks}
          {/* Cursor Indicator Mark */}
          {cursorScreenX >= RULER_SIZE && cursorScreenX <= width && (
            <polygon
              points={`${cursorScreenX - 20 - 3},${RULER_SIZE} ${cursorScreenX - 20 + 3},${RULER_SIZE} ${cursorScreenX - 20},${RULER_SIZE - 6}`}
              fill="#b45309"
            />
          )}
        </svg>
      </div>

      {/* Left Vertical Ruler */}
      <div
        className="absolute top-[20px] left-0 bottom-0 bg-[#fafaf9]/95 border-r border-stone-300 overflow-hidden"
        style={{ width: RULER_SIZE }}
      >
        <svg className="w-full h-full">
          {vTicks}
          {/* Cursor Indicator Mark */}
          {cursorScreenY >= RULER_SIZE && cursorScreenY <= height && (
            <polygon
              points={`${RULER_SIZE},${cursorScreenY - 20 - 3} ${RULER_SIZE},${cursorScreenY - 20 + 3} ${RULER_SIZE - 6},${cursorScreenY - 20}`}
              fill="#b45309"
            />
          )}
        </svg>
      </div>
    </div>
  );
};
