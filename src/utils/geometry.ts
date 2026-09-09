import {
  Point,
  Wall,
  Opening,
  Furniture,
  DimensionItem,
  RoomTag,
  UnitType,
  UnitDisplay,
  DynamicMeasurement,
  BoundingBox,
  SelectionItem,
} from '../types';

export function dist(p1: Point, p2: Point): number {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}

export function formatMeasurement(
  cm: number,
  units: UnitType = 'metric',
  displayMode: UnitDisplay = 'cm'
): string {
  const isNegative = cm < 0;
  const absCm = Math.abs(cm);

  let formatted = '';
  if (displayMode === 'ft_in' || units === 'imperial') {
    // Imperial (inches and feet)
    const totalInches = absCm / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    if (feet === 0) {
      formatted = `${inches}"`;
    } else {
      formatted = `${feet}' ${inches}"`;
    }
  } else if (displayMode === 'mm') {
    formatted = `${Math.round(absCm * 10)} mm`;
  } else if (displayMode === 'm') {
    formatted = `${(absCm / 100).toFixed(2)} m`;
  } else {
    formatted = `${Math.round(absCm)} cm`;
  }

  return isNegative ? `-${formatted}` : formatted;
}

// Compute dynamic graphic scale bar (e.g., 0 to 2m or 0 to 5ft)
export function getGraphicScaleBar(
  zoom: number,
  units: UnitType = 'metric',
  displayMode: UnitDisplay = 'cm'
): { px: number; label: string; lengthCm: number } {
  const targetPx = 80; // Ideal target width in screen pixels

  if (displayMode === 'ft_in' || units === 'imperial') {
    const feetSteps = [1, 2, 5, 10, 20, 50, 100];
    let bestFeet = 5;
    let minDiff = Infinity;

    for (const f of feetSteps) {
      const px = f * 30.48 * zoom;
      const diff = Math.abs(px - targetPx);
      if (diff < minDiff && px >= 40 && px <= 160) {
        minDiff = diff;
        bestFeet = f;
      }
    }

    const lengthCm = bestFeet * 30.48;
    return {
      lengthCm,
      px: Math.max(30, Math.round(lengthCm * zoom)),
      label: `${bestFeet} ft`,
    };
  }

  if (displayMode === 'mm') {
    const mmSteps = [100, 200, 500, 1000, 2000, 5000, 10000];
    let bestMm = 1000;
    let minDiff = Infinity;

    for (const mm of mmSteps) {
      const px = (mm / 10) * zoom;
      const diff = Math.abs(px - targetPx);
      if (diff < minDiff && px >= 40 && px <= 160) {
        minDiff = diff;
        bestMm = mm;
      }
    }

    const lengthCm = bestMm / 10;
    return {
      lengthCm,
      px: Math.max(30, Math.round(lengthCm * zoom)),
      label: `${bestMm} mm`,
    };
  }

  if (displayMode === 'm') {
    const mSteps = [0.5, 1, 2, 5, 10, 20, 50];
    let bestM = 2;
    let minDiff = Infinity;

    for (const m of mSteps) {
      const px = m * 100 * zoom;
      const diff = Math.abs(px - targetPx);
      if (diff < minDiff && px >= 40 && px <= 160) {
        minDiff = diff;
        bestM = m;
      }
    }

    const lengthCm = bestM * 100;
    return {
      lengthCm,
      px: Math.max(30, Math.round(lengthCm * zoom)),
      label: `${bestM} m`,
    };
  }

  // Default cm
  const cmSteps = [20, 50, 100, 200, 500, 1000];
  let bestCm = 100;
  let minDiff = Infinity;

  for (const cm of cmSteps) {
    const px = cm * zoom;
    const diff = Math.abs(px - targetPx);
    if (diff < minDiff && px >= 40 && px <= 160) {
      minDiff = diff;
      bestCm = cm;
    }
  }

  return {
    lengthCm: bestCm,
    px: Math.max(30, Math.round(bestCm * zoom)),
    label: `${bestCm} cm`,
  };
}

export function parseMeasurementInput(
  inputStr: string,
  units: UnitType = 'metric',
  displayMode?: UnitDisplay
): number | null {
  const str = inputStr.trim().toLowerCase();
  if (!str) return null;

  // Handle explicit mm (e.g. "4250mm")
  if (str.endsWith('mm')) {
    const val = parseFloat(str.replace('mm', ''));
    return isNaN(val) ? null : val / 10; // return in cm
  }
  // Handle explicit m (e.g. "4.25m")
  if (str.endsWith('m') && !str.endsWith('mm')) {
    const val = parseFloat(str.replace('m', ''));
    return isNaN(val) ? null : val * 100; // return in cm
  }
  // Handle explicit cm (e.g. "425cm")
  if (str.endsWith('cm')) {
    const val = parseFloat(str.replace('cm', ''));
    return isNaN(val) ? null : val;
  }
  // Handle explicit ft / in (e.g. "14ft", "14'", "6in", "6\"")
  if (str.endsWith('ft')) {
    const val = parseFloat(str.replace('ft', ''));
    return isNaN(val) ? null : val * 30.48;
  }
  if (str.endsWith('in')) {
    const val = parseFloat(str.replace('in', ''));
    return isNaN(val) ? null : val * 2.54;
  }
  // Handle feet/inches syntax (e.g. 14' 6" or 14')
  if (str.includes("'") || str.includes('"')) {
    let feet = 0;
    let inches = 0;
    const feetMatch = str.match(/(\d+(?:\.\d+)?)\s*'/);
    if (feetMatch) feet = parseFloat(feetMatch[1]);
    const inchMatch = str.match(/(\d+(?:\.\d+)?)\s*"/);
    if (inchMatch) inches = parseFloat(inchMatch[1]);
    const totalInches = feet * 12 + inches;
    return totalInches * 2.54;
  }

  // Plain number
  const num = parseFloat(str);
  if (isNaN(num) || num <= 0) return null;

  if (displayMode === 'mm') {
    return num / 10;
  }
  if (displayMode === 'm') {
    return num * 100;
  }
  if (displayMode === 'ft_in' || units === 'imperial') {
    return num * 30.48; // default to feet in ft_in mode
  }

  if (units === 'metric') {
    if (num > 1000) return num / 10;
    if (num <= 50) return num * 100;
    return num; // cm
  } else {
    return num * 30.48;
  }
}

export function formatArea(sqCm: number, units: UnitType = 'metric'): string {
  if (units === 'metric') {
    const sqMeters = sqCm / 10000;
    return `${sqMeters.toFixed(2)} m²`;
  } else {
    const sqFeet = (sqCm / 10000) * 10.7639;
    return `${sqFeet.toFixed(1)} sq ft`;
  }
}

export function formatRoomArea(areaSqMeters: number, units: UnitType = 'metric'): string {
  if (units === 'metric') {
    return `${areaSqMeters.toFixed(1)} m²`;
  } else {
    return `${(areaSqMeters * 10.7639).toFixed(1)} sq ft`;
  }
}

export interface GridSnapOption {
  valueCm: number;
  label: string;
}

export const GRID_SNAP_OPTIONS: Record<UnitDisplay, GridSnapOption[]> = {
  mm: [
    { valueCm: 5, label: '50 mm' },
    { valueCm: 10, label: '100 mm' },
    { valueCm: 20, label: '200 mm' },
    { valueCm: 50, label: '500 mm' },
    { valueCm: 100, label: '1000 mm' },
  ],
  cm: [
    { valueCm: 5, label: '5 cm' },
    { valueCm: 10, label: '10 cm' },
    { valueCm: 20, label: '20 cm' },
    { valueCm: 50, label: '50 cm' },
    { valueCm: 100, label: '100 cm' },
  ],
  m: [
    { valueCm: 10, label: '0.10 m' },
    { valueCm: 20, label: '0.20 m' },
    { valueCm: 50, label: '0.50 m' },
    { valueCm: 100, label: '1.00 m' },
    { valueCm: 200, label: '2.00 m' },
  ],
  ft_in: [
    { valueCm: 7.62, label: '3"' },
    { valueCm: 15.24, label: '6"' },
    { valueCm: 30.48, label: '1\'' },
    { valueCm: 60.96, label: '2\'' },
    { valueCm: 121.92, label: '4\'' },
  ],
};

export function getAdaptiveGridSnap(currentGridSizeCm: number, targetDisplay: UnitDisplay): number {
  const options = GRID_SNAP_OPTIONS[targetDisplay];
  let closest = options[0].valueCm;
  let minDiff = Math.abs(currentGridSizeCm - closest);
  for (const opt of options) {
    const diff = Math.abs(currentGridSizeCm - opt.valueCm);
    if (diff < minDiff) {
      minDiff = diff;
      closest = opt.valueCm;
    }
  }
  return closest;
}

export function formatGridSnapLabel(gridSizeCm: number, units: UnitType, displayMode: UnitDisplay): string {
  const options = GRID_SNAP_OPTIONS[displayMode];
  const found = options.find((opt) => Math.abs(opt.valueCm - gridSizeCm) < 0.05);
  if (found) return found.label;
  return formatMeasurement(gridSizeCm, units, displayMode);
}

export function snapToGrid(point: Point, gridSize: number): Point {
  return {
    x: Math.round(point.x / gridSize) * gridSize,
    y: Math.round(point.y / gridSize) * gridSize,
  };
}

export function snapToOrtho(from: Point, to: Point): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  const distance = Math.hypot(dx, dy);

  // Snap to multiples of 45 degrees
  const snapAngle = Math.round(angle / 45) * 45;
  const rad = (snapAngle * Math.PI) / 180;

  return {
    x: from.x + distance * Math.cos(rad),
    y: from.y + distance * Math.sin(rad),
  };
}

// Find closest point on line segment
export function closestPointOnSegment(p: Point, a: Point, b: Point): { point: Point; t: number; distance: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    const d = dist(p, a);
    return { point: a, t: 0, distance: d };
  }

  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));

  const proj: Point = {
    x: a.x + t * dx,
    y: a.y + t * dy,
  };

  return {
    point: proj,
    t,
    distance: dist(p, proj),
  };
}

// Check snap to existing walls (endpoints, midpoints, nearest on segment)
export function getWallSnapPoint(
  cursor: Point,
  walls: Wall[],
  tolerance = 18,
  opts = { endpoints: true, midpoints: true }
): { point: Point; snapped: boolean; type?: 'endpoint' | 'midpoint' | 'edge'; wallId?: string } {
  let closest: { point: Point; snapped: boolean; type?: 'endpoint' | 'midpoint' | 'edge'; wallId?: string } = {
    point: cursor,
    snapped: false,
  };
  let minDistance = tolerance;

  for (const wall of walls) {
    if (opts.endpoints) {
      const dStart = dist(cursor, wall.start);
      if (dStart < minDistance) {
        minDistance = dStart;
        closest = { point: wall.start, snapped: true, type: 'endpoint', wallId: wall.id };
      }

      const dEnd = dist(cursor, wall.end);
      if (dEnd < minDistance) {
        minDistance = dEnd;
        closest = { point: wall.end, snapped: true, type: 'endpoint', wallId: wall.id };
      }
    }

    if (opts.midpoints) {
      const mid: Point = {
        x: (wall.start.x + wall.end.x) / 2,
        y: (wall.start.y + wall.end.y) / 2,
      };
      const dMid = dist(cursor, mid);
      if (dMid < minDistance) {
        minDistance = dMid;
        closest = { point: mid, snapped: true, type: 'midpoint', wallId: wall.id };
      }
    }
  }

  return closest;
}

// Resize a wall along its existing line angle to exact target length (in cm)
export function resizeWall(wall: Wall, targetLengthCm: number, anchor: 'start' | 'center' | 'end' = 'start'): Wall {
  const currentLen = dist(wall.start, wall.end);
  if (currentLen === 0 || targetLengthCm <= 0) return wall;

  const dx = (wall.end.x - wall.start.x) / currentLen;
  const dy = (wall.end.y - wall.start.y) / currentLen;

  if (anchor === 'start') {
    return {
      ...wall,
      end: {
        x: Math.round(wall.start.x + dx * targetLengthCm),
        y: Math.round(wall.start.y + dy * targetLengthCm),
      },
    };
  } else if (anchor === 'end') {
    return {
      ...wall,
      start: {
        x: Math.round(wall.end.x - dx * targetLengthCm),
        y: Math.round(wall.end.y - dy * targetLengthCm),
      },
    };
  } else {
    // center
    const midX = (wall.start.x + wall.end.x) / 2;
    const midY = (wall.start.y + wall.end.y) / 2;
    const half = targetLengthCm / 2;
    return {
      ...wall,
      start: {
        x: Math.round(midX - dx * half),
        y: Math.round(midY - dy * half),
      },
      end: {
        x: Math.round(midX + dx * half),
        y: Math.round(midY + dy * half),
      },
    };
  }
}

// Compute dynamic AutoCAD-style dimension lines from an object to nearby walls
export function calculateDynamicDimensions(
  center: Point,
  bounds: { width: number; depth: number; rotation: number },
  walls: Wall[],
  units: UnitType,
  displayMode: UnitDisplay = 'mm'
): DynamicMeasurement[] {
  const measurements: DynamicMeasurement[] = [];
  const maxSearchDist = 600; // 6 meters search range
  const halfW = bounds.width / 2;
  const halfD = bounds.depth / 2;

  // Directions: North (y-), South (y+), West (x-), East (x+)
  const dirs = [
    { name: 'North', dx: 0, dy: -1, edgePoint: { x: center.x, y: center.y - halfD } },
    { name: 'South', dx: 0, dy: 1, edgePoint: { x: center.x, y: center.y + halfD } },
    { name: 'West', dx: -1, dy: 0, edgePoint: { x: center.x - halfW, y: center.y } },
    { name: 'East', dx: 1, dy: 0, edgePoint: { x: center.x + halfW, y: center.y } },
  ];

  for (const dir of dirs) {
    let closestWallDist = Infinity;
    let hitPoint: Point | null = null;

    const rayStart = dir.edgePoint;
    const rayEnd: Point = {
      x: rayStart.x + dir.dx * maxSearchDist,
      y: rayStart.y + dir.dy * maxSearchDist,
    };

    for (const wall of walls) {
      const hit = lineIntersection(rayStart, rayEnd, wall.start, wall.end);
      if (hit) {
        const d = dist(rayStart, hit);
        if (d > 2 && d < closestWallDist) {
          closestWallDist = d;
          hitPoint = hit;
        }
      }
    }

    if (hitPoint && closestWallDist < maxSearchDist) {
      measurements.push({
        from: rayStart,
        to: hitPoint,
        distance: closestWallDist,
        label: formatMeasurement(closestWallDist, units, displayMode),
        type: 'wall-offset',
        axis: dir.dx !== 0 ? 'x' : 'y',
      });
    }
  }

  return measurements;
}

// Check intersection of two line segments
export function lineIntersection(p1: Point, p2: Point, p3: Point, p4: Point): Point | null {
  const denom = (p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y);
  if (Math.abs(denom) < 1e-6) return null; // parallel

  const ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denom;
  const ub = ((p2.x - p1.x) * (p1.y - p3.y) - (p2.y - p1.y) * (p1.x - p3.x)) / denom;

  if (ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1) {
    return {
      x: p1.x + ua * (p2.x - p1.x),
      y: p1.y + ua * (p2.y - p1.y),
    };
  }
  return null;
}

// Generate double-line wall polygon points with thickness
export function getWallPolygon(wall: Wall): Point[] {
  const { start, end, thickness } = wall;
  const halfT = thickness / 2;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);

  if (length < 1) return [];

  // Normal vector
  const nx = (-dy / length) * halfT;
  const ny = (dx / length) * halfT;

  return [
    { x: start.x + nx, y: start.y + ny },
    { x: end.x + nx, y: end.y + ny },
    { x: end.x - nx, y: end.y - ny },
    { x: start.x - nx, y: start.y - ny },
  ];
}

// Check if furniture clearance zone collides with walls
export function checkClearanceConflict(furnitureItem: Furniture, walls: Wall[]): boolean {
  if (!furnitureItem.showClearance) return false;

  const { position, width, depth, clearance, rotation } = furnitureItem;
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Clearance envelope bounds (relative to center)
  const left = -(width / 2 + (clearance.left || 0));
  const right = width / 2 + (clearance.right || 0);
  const top = -(depth / 2 + (clearance.top || 0));
  const bottom = depth / 2 + (clearance.bottom || 0);

  const localCorners = [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ];

  // Rotate and translate to world
  const worldCorners: Point[] = localCorners.map((p) => ({
    x: position.x + p.x * cos - p.y * sin,
    y: position.y + p.x * sin + p.y * cos,
  }));

  // Check if any edge of the clearance polygon intersects with any wall line
  for (let i = 0; i < worldCorners.length; i++) {
    const c1 = worldCorners[i];
    const c2 = worldCorners[(i + 1) % worldCorners.length];

    for (const wall of walls) {
      if (lineIntersection(c1, c2, wall.start, wall.end)) {
        return true;
      }
    }
  }

  // Also check if any wall vertex is inside the clearance box
  for (const wall of walls) {
    if (pointInPolygon(wall.start, worldCorners) || pointInPolygon(wall.end, worldCorners)) {
      return true;
    }
  }

  return false;
}

export function pointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y;
    const xj = polygon[j].x, yj = polygon[j].y;
    const intersect = yi > point.y !== yj > point.y && point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export interface DetectedRoomInfo {
  id: string;
  name: string;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
  widthCm: number;
  lengthCm: number;
  areaSqM: number;
  perimeterM: number;
  center: Point;
}

// Automatic room recognition: identifies rectangular/rectilinear room enclosures formed by walls
export function detectRoomsFromWalls(walls: Wall[]): DetectedRoomInfo[] {
  if (walls.length < 4) return [];

  // Gather unique connected cycles / bounding clusters
  // For standard rectangular room creation or recognition:
  const eps = 25; // snap tolerance in cm
  const points: Point[] = [];
  walls.forEach((w) => {
    if (!points.some((p) => dist(p, w.start) < eps)) points.push(w.start);
    if (!points.some((p) => dist(p, w.end) < eps)) points.push(w.end);
  });

  if (points.length < 4) return [];

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  points.forEach((p) => {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  });

  const widthCm = maxX - minX;
  const lengthCm = maxY - minY;
  if (widthCm < 80 || lengthCm < 80) return [];

  const areaSqM = Math.round((widthCm / 100) * (lengthCm / 100) * 100) / 100;
  const perimeterM = Math.round(((widthCm * 2 + lengthCm * 2) / 100) * 100) / 100;

  return [
    {
      id: 'detected-room-main',
      name: 'Main Space',
      bounds: { minX, minY, maxX, maxY },
      widthCm,
      lengthCm,
      areaSqM,
      perimeterM,
      center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
    },
  ];
}

// Generate 4 connected walls for a quick room of given width & length (cm)
export function createQuickRoomWalls(
  origin: Point,
  widthCm: number,
  lengthCm: number,
  layerId = 'walls',
  thickness = 15
): Wall[] {
  const p1 = origin;
  const p2 = { x: origin.x + widthCm, y: origin.y };
  const p3 = { x: origin.x + widthCm, y: origin.y + lengthCm };
  const p4 = { x: origin.x, y: origin.y + lengthCm };

  const now = Date.now();
  return [
    { id: `w_${now}_1`, start: p1, end: p2, thickness, layerId, isExterior: true },
    { id: `w_${now}_2`, start: p2, end: p3, thickness, layerId, isExterior: true },
    { id: `w_${now}_3`, start: p3, end: p4, thickness, layerId, isExterior: true },
    { id: `w_${now}_4`, start: p4, end: p1, thickness, layerId, isExterior: true },
  ];
}

// Bounding box calculations for individual selectable items
export function getWallBounds(wall: Wall): BoundingBox {
  const pad = (wall.thickness || 15) / 2;
  const minX = Math.min(wall.start.x, wall.end.x) - pad;
  const maxX = Math.max(wall.start.x, wall.end.x) + pad;
  const minY = Math.min(wall.start.y, wall.end.y) - pad;
  const maxY = Math.max(wall.start.y, wall.end.y) + pad;
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

export function getFurnitureBounds(furniture: Furniture): BoundingBox {
  const rad = ((furniture.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = furniture.width / 2;
  const hd = furniture.depth / 2;

  const corners: Point[] = [
    { x: furniture.position.x + (-hw * cos - -hd * sin), y: furniture.position.y + (-hw * sin + -hd * cos) },
    { x: furniture.position.x + (hw * cos - -hd * sin), y: furniture.position.y + (hw * sin + -hd * cos) },
    { x: furniture.position.x + (hw * cos - hd * sin), y: furniture.position.y + (hw * sin + hd * cos) },
    { x: furniture.position.x + (-hw * cos - hd * sin), y: furniture.position.y + (-hw * sin + hd * cos) },
  ];

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  corners.forEach((c) => {
    minX = Math.min(minX, c.x);
    minY = Math.min(minY, c.y);
    maxX = Math.max(maxX, c.x);
    maxY = Math.max(maxY, c.y);
  });
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

export function getOpeningBounds(opening: Opening): BoundingBox {
  const rad = ((opening.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = opening.width / 2;
  const hd = 15;

  const corners: Point[] = [
    { x: opening.position.x + (-hw * cos - -hd * sin), y: opening.position.y + (-hw * sin + -hd * cos) },
    { x: opening.position.x + (hw * cos - -hd * sin), y: opening.position.y + (hw * sin + -hd * cos) },
    { x: opening.position.x + (hw * cos - hd * sin), y: opening.position.y + (hw * sin + hd * cos) },
    { x: opening.position.x + (-hw * cos - hd * sin), y: opening.position.y + (-hw * sin + hd * cos) },
  ];

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  corners.forEach((c) => {
    minX = Math.min(minX, c.x);
    minY = Math.min(minY, c.y);
    maxX = Math.max(maxX, c.x);
    maxY = Math.max(maxY, c.y);
  });
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

export function getDimensionBounds(dim: DimensionItem): BoundingBox {
  const dx = dim.p2.x - dim.p1.x;
  const dy = dim.p2.y - dim.p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * dim.offset;
  const ny = (dx / len) * dim.offset;

  const pts: Point[] = [
    dim.p1,
    dim.p2,
    { x: dim.p1.x + nx, y: dim.p1.y + ny },
    { x: dim.p2.x + nx, y: dim.p2.y + ny },
  ];

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  pts.forEach((p) => {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  });
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

export function getRoomBounds(room: RoomTag): BoundingBox {
  const halfW = 75;
  const halfH = 22;
  const minX = room.position.x - halfW;
  const maxX = room.position.x + halfW;
  const minY = room.position.y - halfH;
  const maxY = room.position.y + halfH;
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

// 2D segment intersection helper
export function segmentsIntersect(a1: Point, a2: Point, b1: Point, b2: Point): boolean {
  function ccw(p1: Point, p2: Point, p3: Point): boolean {
    return (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
  }
  return ccw(a1, b1, b2) !== ccw(a2, b1, b2) && ccw(a1, a2, b1) !== ccw(a1, a2, b2);
}

// Check if a bounding box intersects with marquee rect
export function isBoxIntersecting(boxA: BoundingBox, boxB: BoundingBox): boolean {
  return !(
    boxA.maxX < boxB.minX ||
    boxA.minX > boxB.maxX ||
    boxA.maxY < boxB.minY ||
    boxA.minY > boxB.maxY
  );
}

// Check if wall segment intersects marquee box
export function isWallInMarquee(wall: Wall, marquee: BoundingBox): boolean {
  const p1 = wall.start;
  const p2 = wall.end;
  // Inside
  if (p1.x >= marquee.minX && p1.x <= marquee.maxX && p1.y >= marquee.minY && p1.y <= marquee.maxY) return true;
  if (p2.x >= marquee.minX && p2.x <= marquee.maxX && p2.y >= marquee.minY && p2.y <= marquee.maxY) return true;

  // Intersect edges of marquee
  const b1 = { x: marquee.minX, y: marquee.minY };
  const b2 = { x: marquee.maxX, y: marquee.minY };
  const b3 = { x: marquee.maxX, y: marquee.maxY };
  const b4 = { x: marquee.minX, y: marquee.maxY };

  if (segmentsIntersect(p1, p2, b1, b2)) return true;
  if (segmentsIntersect(p1, p2, b2, b3)) return true;
  if (segmentsIntersect(p1, p2, b3, b4)) return true;
  if (segmentsIntersect(p1, p2, b4, b1)) return true;

  return isBoxIntersecting(getWallBounds(wall), marquee);
}

// Check if any selectable object is selected by marquee
export function isItemInMarquee(
  item: { type: 'wall' | 'opening' | 'furniture' | 'dimension' | 'room'; data: any },
  marquee: BoundingBox
): boolean {
  if (item.type === 'wall') {
    return isWallInMarquee(item.data as Wall, marquee);
  }
  let bounds: BoundingBox | null = null;
  if (item.type === 'furniture') bounds = getFurnitureBounds(item.data as Furniture);
  else if (item.type === 'opening') bounds = getOpeningBounds(item.data as Opening);
  else if (item.type === 'dimension') bounds = getDimensionBounds(item.data as DimensionItem);
  else if (item.type === 'room') bounds = getRoomBounds(item.data as RoomTag);

  return bounds ? isBoxIntersecting(bounds, marquee) : false;
}

// Calculate combined bounding box of all selected objects
export function getSelectionBoundingBox(
  selectedItems: SelectionItem[],
  data: {
    walls: Wall[];
    openings: Opening[];
    furniture: Furniture[];
    dimensions: DimensionItem[];
    rooms: RoomTag[];
  }
): BoundingBox | null {
  if (!selectedItems || selectedItems.length === 0) return null;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let count = 0;

  selectedItems.forEach((sel) => {
    let bounds: BoundingBox | null = null;
    if (sel.type === 'wall') {
      const w = data.walls.find((x) => x.id === sel.id);
      if (w) bounds = getWallBounds(w);
    } else if (sel.type === 'furniture') {
      const f = data.furniture.find((x) => x.id === sel.id);
      if (f) bounds = getFurnitureBounds(f);
    } else if (sel.type === 'opening') {
      const o = data.openings.find((x) => x.id === sel.id);
      if (o) bounds = getOpeningBounds(o);
    } else if (sel.type === 'dimension') {
      const d = data.dimensions.find((x) => x.id === sel.id);
      if (d) bounds = getDimensionBounds(d);
    } else if (sel.type === 'room') {
      const r = data.rooms.find((x) => x.id === sel.id);
      if (r) bounds = getRoomBounds(r);
    }

    if (bounds) {
      minX = Math.min(minX, bounds.minX);
      minY = Math.min(minY, bounds.minY);
      maxX = Math.max(maxX, bounds.maxX);
      maxY = Math.max(maxY, bounds.maxY);
      count++;
    }
  });

  if (count === 0 || minX === Infinity) return null;
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
  };
}
