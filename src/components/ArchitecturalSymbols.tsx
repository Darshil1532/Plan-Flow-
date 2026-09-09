import React from 'react';
import { Furniture, Opening } from '../types';

interface FurnitureSymbolProps {
  furniture: Furniture;
  isSelected: boolean;
  showClearanceGlobal: boolean;
}

export const FurnitureSymbol: React.FC<FurnitureSymbolProps> = ({
  furniture,
  isSelected,
  showClearanceGlobal,
}) => {
  const { width: w, depth: h, type, clearance, showClearance, hasClearanceConflict } = furniture;
  const isClearanceVisible = showClearanceGlobal && showClearance;

  return (
    <g transform={`translate(${furniture.position.x}, ${furniture.position.y}) rotate(${furniture.rotation})`}>
      {/* 1. Space Optimization Clearance Envelope */}
      {isClearanceVisible && (
        <g opacity={0.7}>
          <rect
            x={-w / 2 - clearance.left}
            y={-h / 2 - clearance.top}
            width={w + clearance.left + clearance.right}
            height={h + clearance.top + clearance.bottom}
            fill={hasClearanceConflict ? '#fee2e2' : '#fef3c7'}
            fillOpacity={0.45}
            stroke={hasClearanceConflict ? '#dc2626' : '#d97706'}
            strokeWidth={1.2}
            strokeDasharray="4 3"
            rx={2}
          />
          {/* Clearance conflict warning badge or status */}
          <text
            x={0}
            y={-h / 2 - clearance.top + 9}
            fill={hasClearanceConflict ? '#b91c1c' : '#b45309'}
            fontSize={7}
            fontWeight={600}
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
          >
            {hasClearanceConflict ? '⚠ INSUFFICIENT CLEARANCE' : 'CLEARANCE ZONE'}
          </text>
        </g>
      )}

      {/* 2. Selection Ring */}
      {isSelected && (
        <rect
          x={-w / 2 - 3}
          y={-h / 2 - 3}
          width={w + 6}
          height={h + 6}
          fill="none"
          stroke="#d97706"
          strokeWidth={1.8}
          strokeDasharray="4 2"
          rx={2}
        />
      )}

      {/* 3. Base Furniture Body Container */}
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        fill="#ffffff"
        stroke={isSelected ? '#d97706' : '#292524'}
        strokeWidth={1.4}
        rx={type.startsWith('sofa') || type === 'armchair' ? 3 : 1}
      />

      {/* 4. Architectural Block Linework */}
      {/* BED SYMBOLS */}
      {(type === 'bed-single' || type === 'bed-double' || type === 'bed-queen' || type === 'bed-king') && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1}>
          {/* Headboard */}
          <line x1={-w / 2} y1={-h / 2 + 12} x2={w / 2} y2={-h / 2 + 12} strokeWidth={1.5} />
          {/* Fold line */}
          <line x1={-w / 2 + 4} y1={-h / 2 + 65} x2={w / 2 - 4} y2={-h / 2 + 65} strokeDasharray="3 2" />
          {/* Pillows */}
          {type === 'bed-single' ? (
            <rect x={-w / 2 + 12} y={-h / 2 + 15} width={w - 24} height={32} rx={2} fill="#f5f5f4" />
          ) : (
            <>
              <rect x={-w / 2 + 8} y={-h / 2 + 15} width={w / 2 - 14} height={32} rx={2} fill="#f5f5f4" />
              <rect x={6} y={-h / 2 + 15} width={w / 2 - 14} height={32} rx={2} fill="#f5f5f4" />
            </>
          )}
        </g>
      )}

      {/* SIDE TABLE */}
      {type === 'side-table' && (
        <g stroke={isSelected ? '#d97706' : '#78716c'} strokeWidth={0.8}>
          <circle cx={0} cy={0} r={w / 2 - 4} fill="#f5f5f4" />
          <circle cx={0} cy={0} r={2} fill="#78716c" />
        </g>
      )}

      {/* SOFA / SEATING */}
      {(type === 'sofa' || type === 'sofa-3seat') && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1} fill="none">
          <rect x={-w / 2} y={-h / 2} width={w} height={16} fill="#f5f5f4" />
          <rect x={-w / 2} y={-h / 2 + 16} width={15} height={h - 16} fill="#f5f5f4" />
          <rect x={w / 2 - 15} y={-h / 2 + 16} width={15} height={h - 16} fill="#f5f5f4" />
          <line x1={-w / 6} y1={-h / 2 + 16} x2={-w / 6} y2={h / 2} />
          <line x1={w / 6} y1={-h / 2 + 16} x2={w / 6} y2={h / 2} />
        </g>
      )}

      {type === 'sofa-2seat' && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1} fill="none">
          <rect x={-w / 2} y={-h / 2} width={w} height={16} fill="#f5f5f4" />
          <rect x={-w / 2} y={-h / 2 + 16} width={14} height={h - 16} fill="#f5f5f4" />
          <rect x={w / 2 - 14} y={-h / 2 + 16} width={14} height={h - 16} fill="#f5f5f4" />
          <line x1={0} y1={-h / 2 + 16} x2={0} y2={h / 2} />
        </g>
      )}

      {type === 'sofa-lshape' && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1} fill="none">
          <rect x={-w / 2} y={-h / 2} width={w} height={16} fill="#f5f5f4" />
          <rect x={-w / 2} y={-h / 2 + 16} width={16} height={h - 16} fill="#f5f5f4" />
          <rect x={w / 2 - 75} y={-h / 2 + 16} width={75} height={h - 16} fill="#fafaf9" />
          <line x1={-w / 2 + 16 + (w - 16 - 75) / 2} y1={-h / 2 + 16} x2={-w / 2 + 16 + (w - 16 - 75) / 2} y2={-h / 2 + 80} />
        </g>
      )}

      {type === 'armchair' && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1} fill="none">
          <rect x={-w / 2} y={-h / 2} width={w} height={15} fill="#f5f5f4" />
          <rect x={-w / 2} y={-h / 2 + 15} width={13} height={h - 15} fill="#f5f5f4" />
          <rect x={w / 2 - 13} y={-h / 2 + 15} width={13} height={h - 15} fill="#f5f5f4" />
        </g>
      )}

      {/* COFFEE TABLE */}
      {type === 'coffee-table' && (
        <g stroke={isSelected ? '#d97706' : '#78716c'} strokeWidth={0.8}>
          <rect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} fill="#fafaf9" />
        </g>
      )}

      {/* TV UNIT */}
      {type === 'tv-unit' && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={0.9}>
          <line x1={-w / 2 + 8} y1={0} x2={w / 2 - 8} y2={0} strokeWidth={2} stroke="#1c1917" />
          <rect x={-20} y={-4} width={40} height={8} fill="#e7e5e4" strokeWidth={0.8} />
          <line x1={-w / 4} y1={-h / 2 + 4} x2={-w / 4} y2={h / 2 - 4} strokeDasharray="2 2" />
          <line x1={w / 4} y1={-h / 2 + 4} x2={w / 4} y2={h / 2 - 4} strokeDasharray="2 2" />
        </g>
      )}

      {/* DINING TABLES */}
      {(type === 'dining-table' || type === 'dining-table-4' || type === 'dining-table-6') && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1}>
          <rect x={-w / 2 + 12} y={-h / 2 - 10} width={34} height={9} rx={2} fill="#f5f5f4" />
          <rect x={w / 2 - 46} y={-h / 2 - 10} width={34} height={9} rx={2} fill="#f5f5f4" />
          <rect x={-w / 2 + 12} y={h / 2 + 1} width={34} height={9} rx={2} fill="#f5f5f4" />
          <rect x={w / 2 - 46} y={h / 2 + 1} width={34} height={9} rx={2} fill="#f5f5f4" />
          {type === 'dining-table-6' && (
            <>
              <rect x={-17} y={-h / 2 - 10} width={34} height={9} rx={2} fill="#f5f5f4" />
              <rect x={-17} y={h / 2 + 1} width={34} height={9} rx={2} fill="#f5f5f4" />
            </>
          )}
          <rect x={-w / 2 + 4} y={-h / 2 + 4} width={w - 8} height={h - 8} fill="none" strokeWidth={0.6} stroke="#a8a29e" />
        </g>
      )}

      {type === 'dining-table-round' && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1}>
          <circle cx={0} cy={0} r={w / 2} fill="#ffffff" />
          <circle cx={0} cy={0} r={w / 2 - 4} fill="none" strokeWidth={0.6} stroke="#a8a29e" />
          <rect x={-16} y={-w / 2 - 10} width={32} height={9} rx={2} fill="#f5f5f4" />
          <rect x={-16} y={w / 2 + 1} width={32} height={9} rx={2} fill="#f5f5f4" />
          <rect x={-w / 2 - 10} y={-16} width={9} height={32} rx={2} fill="#f5f5f4" />
          <rect x={w / 2 + 1} y={-16} width={9} height={32} rx={2} fill="#f5f5f4" />
        </g>
      )}

      {type === 'dining-chair' && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1}>
          <rect x={-w / 2} y={-h / 2} width={w} height={10} fill="#e7e5e4" />
          <rect x={-w / 2 + 3} y={-h / 2 + 12} width={w - 6} height={h - 15} rx={3} fill="#f5f5f4" />
        </g>
      )}

      {/* STORAGE / WARDROBE */}
      {(type === 'wardrobe' || type === 'wardrobe-2door' || type === 'wardrobe-3door') && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={0.9}>
          <line x1={-w / 2 + 8} y1={0} x2={w / 2 - 8} y2={0} strokeWidth={1.2} />
          {[-w / 3, -w / 6, 0, w / 6, w / 3].map((hx, idx) => (
            <line key={idx} x1={hx} y1={-7} x2={hx} y2={7} strokeWidth={0.8} stroke="#78716c" />
          ))}
          <line x1={-w / 2} y1={h / 2 - 4} x2={w / 2} y2={h / 2 - 4} strokeDasharray="3 3" />
        </g>
      )}

      {/* KITCHEN */}
      {(type === 'kitchen-counter' || type === 'kitchen-island') && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={0.8}>
          <rect x={-w / 2 + 4} y={-h / 2 + 4} width={w - 8} height={h - 8} fill="none" strokeDasharray="3 3" />
          <line x1={-w / 2 + 4} y1={h / 2 - 6} x2={w / 2 - 4} y2={h / 2 - 6} stroke="#a8a29e" strokeWidth={0.8} />
        </g>
      )}

      {type === 'kitchen-sink' && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1}>
          <rect x={-34} y={-17} width={30} height={34} rx={3} fill="#f5f5f4" />
          <rect x={4} y={-17} width={30} height={34} rx={3} fill="#f5f5f4" />
          <circle cx={-19} cy={0} r={3} fill="#a8a29e" />
          <circle cx={19} cy={0} r={3} fill="#a8a29e" />
          <circle cx={0} cy={-21} r={3} fill="#78716c" />
        </g>
      )}

      {(type === 'refrigerator' || type === 'kitchen-fridge') && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1}>
          <line x1={-w / 2} y1={-h / 2 + 16} x2={w / 2} y2={-h / 2 + 16} />
          <rect x={-w / 2 + 4} y={h / 2 - 5} width={w - 8} height={4} fill="#78716c" />
        </g>
      )}

      {/* BATHROOM */}
      {(type === 'toilet' || type === 'bath-toilet') && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1}>
          <rect x={-w / 2 + 4} y={-h / 2} width={w - 8} height={18} rx={2} fill="#e7e5e4" />
          <path
            d={`M ${-w / 2 + 7} ${-h / 2 + 18} 
               C ${-w / 2 + 7} ${h / 2 - 5}, ${w / 2 - 7} ${h / 2 - 5}, ${w / 2 - 7} ${-h / 2 + 18} Z`}
            fill="#f5f5f4"
          />
          <ellipse cx={0} cy={h / 2 - 20} rx={w / 2 - 12} ry={14} fill="none" stroke="#a8a29e" strokeWidth={0.8} />
        </g>
      )}

      {(type === 'wash-basin' || type === 'bath-vanity') && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1}>
          <ellipse cx={0} cy={0} rx={w / 2 - 10} ry={h / 2 - 8} fill="#f5f5f4" />
          <circle cx={0} cy={0} r={3} fill="#a8a29e" />
        </g>
      )}

      {(type === 'shower' || type === 'bath-shower') && (
        <g stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1}>
          <line x1={-w / 2} y1={-h / 2} x2={w / 2} y2={h / 2} stroke="#d6d3d1" strokeWidth={0.8} />
          <line x1={w / 2} y1={-h / 2} x2={-w / 2} y2={h / 2} stroke="#d6d3d1" strokeWidth={0.8} />
          <circle cx={0} cy={0} r={5} fill="#a8a29e" />
        </g>
      )}

      {/* Label Text */}
      <text
        x={0}
        y={type === 'bed-single' || type.startsWith('bed') ? 22 : 3}
        fill={isSelected ? '#b45309' : '#44403c'}
        fontSize={8.5}
        fontWeight={600}
        textAnchor="middle"
        fontFamily="JetBrains Mono, monospace"
        pointerEvents="none"
      >
        {furniture.name}
      </text>
    </g>
  );
};

interface OpeningSymbolProps {
  opening: Opening;
  isSelected: boolean;
}

export const OpeningSymbol: React.FC<OpeningSymbolProps> = ({ opening, isSelected }) => {
  const { type, width: w, flipHinge, flipSwing } = opening;
  const isDoor = type.startsWith('door');

  // Hinge side: left or right
  const hingeX = flipHinge ? w / 2 : -w / 2;
  const leafEndX = flipHinge ? -w / 2 : w / 2;
  const swingSign = flipSwing ? -1 : 1;

  return (
    <g transform={`translate(${opening.position.x}, ${opening.position.y}) rotate(${opening.rotation})`}>
      {/* Wall opening cutout boundary (masks the underlying wall body cleanly) */}
      <line
        x1={-w / 2}
        y1={0}
        x2={w / 2}
        y2={0}
        stroke="#ffffff"
        strokeWidth={24}
      />

      {isSelected && (
        <rect
          x={-w / 2 - 4}
          y={-14}
          width={w + 8}
          height={28}
          fill="none"
          stroke="#d97706"
          strokeWidth={1.8}
          strokeDasharray="4 2"
        />
      )}

      {isDoor ? (
        <g>
          {/* Jamb blocks on wall */}
          <rect x={-w / 2 - 4} y={-8} width={4} height={16} fill="#1c1917" />
          <rect x={w / 2} y={-8} width={4} height={16} fill="#1c1917" />

          {type === 'door-single' && (
            <>
              {/* Door leaf (open 90 degrees) */}
              <line
                x1={hingeX}
                y1={0}
                x2={hingeX}
                y2={swingSign * -w}
                stroke={isSelected ? '#d97706' : '#1c1917'}
                strokeWidth={3}
              />
              {/* 90-degree swing arc */}
              <path
                d={`M ${leafEndX} 0 A ${w} ${w} 0 0 ${flipHinge ? (flipSwing ? 1 : 0) : (flipSwing ? 0 : 1)} ${hingeX} ${swingSign * -w}`}
                fill="none"
                stroke={isSelected ? '#d97706' : '#78716c'}
                strokeWidth={1.2}
                strokeDasharray="3 3"
              />
            </>
          )}

          {type === 'door-double' && (
            <>
              {/* Left Leaf */}
              <line
                x1={-w / 2}
                y1={0}
                x2={-w / 2}
                y2={swingSign * -(w / 2)}
                stroke={isSelected ? '#d97706' : '#1c1917'}
                strokeWidth={3}
              />
              <path
                d={`M 0 0 A ${w / 2} ${w / 2} 0 0 ${flipSwing ? 0 : 1} ${-w / 2} ${swingSign * -(w / 2)}`}
                fill="none"
                stroke={isSelected ? '#d97706' : '#78716c'}
                strokeWidth={1.2}
                strokeDasharray="3 3"
              />
              {/* Right Leaf */}
              <line
                x1={w / 2}
                y1={0}
                x2={w / 2}
                y2={swingSign * -(w / 2)}
                stroke={isSelected ? '#d97706' : '#1c1917'}
                strokeWidth={3}
              />
              <path
                d={`M 0 0 A ${w / 2} ${w / 2} 0 0 ${flipSwing ? 1 : 0} ${w / 2} ${swingSign * -(w / 2)}`}
                fill="none"
                stroke={isSelected ? '#d97706' : '#78716c'}
                strokeWidth={1.2}
                strokeDasharray="3 3"
              />
            </>
          )}

          {(type === 'door-sliding' || type === 'door-pocket') && (
            <g stroke={isSelected ? '#d97706' : '#1c1917'} strokeWidth={1.2}>
              {/* Track */}
              <line x1={-w / 2} y1={-4} x2={w / 2} y2={-4} stroke="#a8a29e" strokeWidth={1} strokeDasharray="3 2" />
              {/* Sliding leaf */}
              <rect x={-w / 2 + 5} y={-3} width={w / 2 + 8} height={6} fill="#ffffff" strokeWidth={1.5} />
              <rect x={-w / 2 + w / 2 - 5} y={-8} width={w / 2 + 5} height={6} fill="#ffffff" strokeWidth={1.5} />
              {/* Arrow */}
              <path d="M -8 10 L 8 10 M 4 7 L 8 10 L 4 13" fill="none" stroke="#78716c" strokeWidth={1.2} />
            </g>
          )}

          {/* Door dimension badge */}
          <text
            x={0}
            y={type === 'door-sliding' ? 18 : swingSign * -w * 0.42}
            fill="#78716c"
            fontSize={8}
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {w}cm
          </text>
        </g>
      ) : (
        /* WINDOW SYMBOL */
        <g>
          {/* Window jambs */}
          <rect x={-w / 2 - 3} y={-9} width={3} height={18} fill="#292524" />
          <rect x={w / 2} y={-9} width={3} height={18} fill="#292524" />

          {/* Outer sill */}
          <line x1={-w / 2 - 4} y1={-9} x2={w / 2 + 4} y2={-9} stroke="#57534e" strokeWidth={1.5} />
          {/* Inner stool */}
          <line x1={-w / 2 - 4} y1={9} x2={w / 2 + 4} y2={9} stroke="#57534e" strokeWidth={1.5} />

          {/* Glazing panes */}
          <line x1={-w / 2} y1={-3} x2={w / 2} y2={-3} stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1.8} />
          <line x1={-w / 2} y1={3} x2={w / 2} y2={3} stroke={isSelected ? '#d97706' : '#57534e'} strokeWidth={1.8} />

          {/* Center mullion */}
          {(w >= 120 || type === 'window-double' || type === 'window-large') && (
            <line x1={0} y1={-8} x2={0} y2={8} stroke="#292524" strokeWidth={2} />
          )}

          {/* Window size label */}
          <text
            x={0}
            y={-12}
            fill="#78716c"
            fontSize={8}
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            W:{w}cm
          </text>
        </g>
      )}
    </g>
  );
};
