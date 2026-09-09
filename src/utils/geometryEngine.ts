import {
  Point,
  Wall,
  Opening,
  Furniture,
  DimensionItem,
  RoomTag,
  SnapConfig,
  SnapResult,
  SnappingGuide,
  BoundingBox,
  UnitType,
  UnitDisplay,
} from '../types';
import {
  dist,
  lineIntersection,
  closestPointOnSegment,
  pointInPolygon,
  formatMeasurement,
} from './geometry';

// ---------------------------------------------------------------------------
// Constants & Tolerances
// ---------------------------------------------------------------------------
export const VERTEX_JUNCTION_TOLERANCE = 4.0; // cm - endpoints within this distance share a junction
export const WALL_SNAP_TOLERANCE = 15.0; // cm
export const ANGLE_SNAP_TOLERANCE_DEG = 3.5; // degrees for ortho / 45° snapping

// ---------------------------------------------------------------------------
// 1. Centralized Snapping Engine
// ---------------------------------------------------------------------------
export function computeArchitecturalSnap(
  pos: Point,
  walls: Wall[],
  snapConfig: SnapConfig,
  referencePoint?: Point | null,
  excludeWallId?: string,
  zoom: number = 1.0
): SnapResult {
  // Tolerance in world cm adjusted for current viewport zoom (min 8cm, max 25cm)
  const worldTolerance = Math.max(8, Math.min(25, 14 / Math.max(0.2, zoom)));

  // 1. ENDPOINTS (Highest Priority in Architectural CAD)
  if (snapConfig.endpoints) {
    let closestEndpoint: Point | null = null;
    let closestDist = Infinity;

    for (const wall of walls) {
      if (excludeWallId && wall.id === excludeWallId) continue;

      const dStart = dist(pos, wall.start);
      if (dStart < worldTolerance && dStart < closestDist) {
        closestDist = dStart;
        closestEndpoint = { ...wall.start };
      }

      const dEnd = dist(pos, wall.end);
      if (dEnd < worldTolerance && dEnd < closestDist) {
        closestDist = dEnd;
        closestEndpoint = { ...wall.end };
      }
    }

    if (closestEndpoint) {
      return {
        point: closestEndpoint,
        snapped: true,
        snapType: 'endpoint',
        description: 'Endpoint',
      };
    }
  }

  // 2. WALL INTERSECTIONS (Where two wall segments cross or meet)
  if (walls.length >= 2) {
    let closestIntersection: Point | null = null;
    let minInterDist = Infinity;

    for (let i = 0; i < walls.length; i++) {
      for (let j = i + 1; j < walls.length; j++) {
        const hit = lineIntersection(
          walls[i].start,
          walls[i].end,
          walls[j].start,
          walls[j].end
        );
        if (hit) {
          const d = dist(pos, hit);
          if (d < worldTolerance && d < minInterDist) {
            minInterDist = d;
            closestIntersection = hit;
          }
        }
      }
    }

    if (closestIntersection) {
      return {
        point: closestIntersection,
        snapped: true,
        snapType: 'intersection',
        description: 'Intersection',
      };
    }
  }

  // 3. MIDPOINTS
  if (snapConfig.midpoints) {
    let closestMidpoint: Point | null = null;
    let closestDist = Infinity;

    for (const wall of walls) {
      if (excludeWallId && wall.id === excludeWallId) continue;
      const mid: Point = {
        x: (wall.start.x + wall.end.x) / 2,
        y: (wall.start.y + wall.end.y) / 2,
      };
      const d = dist(pos, mid);
      if (d < worldTolerance && d < closestDist) {
        closestDist = d;
        closestMidpoint = mid;
      }
    }

    if (closestMidpoint) {
      return {
        point: closestMidpoint,
        snapped: true,
        snapType: 'midpoint',
        description: 'Midpoint',
      };
    }
  }

  // 4. ORTHOGONAL & 45° ALIGNMENT from Reference Point (e.g. wall start)
  if (referencePoint) {
    const dx = pos.x - referencePoint.x;
    const dy = pos.y - referencePoint.y;
    const length = Math.hypot(dx, dy);

    if (length > 15) {
      const rawAngleRad = Math.atan2(dy, dx);
      let rawAngleDeg = (rawAngleRad * 180) / Math.PI;
      if (rawAngleDeg < 0) rawAngleDeg += 360;

      // Check 0°, 90°, 180°, 270° (Ortho)
      const orthoAngles = [0, 90, 180, 270, 360];
      for (const targetAngle of orthoAngles) {
        const diff = Math.abs(rawAngleDeg - targetAngle);
        if (diff < ANGLE_SNAP_TOLERANCE_DEG || diff > 360 - ANGLE_SNAP_TOLERANCE_DEG) {
          const targetRad = (targetAngle * Math.PI) / 180;
          const snappedPoint: Point = {
            x: referencePoint.x + Math.cos(targetRad) * length,
            y: referencePoint.y + Math.sin(targetRad) * length,
          };
          const normAngle = targetAngle === 360 ? 0 : targetAngle;
          return {
            point: snappedPoint,
            snapped: true,
            snapType: 'ortho',
            angle: normAngle,
            description: `Ortho ${normAngle}°`,
            guideLines: [{ from: referencePoint, to: snappedPoint, type: 'ortho' }],
          };
        }
      }

      // Check 45°, 135°, 225°, 315°
      const diagonalAngles = [45, 135, 225, 315];
      for (const targetAngle of diagonalAngles) {
        const diff = Math.abs(rawAngleDeg - targetAngle);
        if (diff < ANGLE_SNAP_TOLERANCE_DEG) {
          const targetRad = (targetAngle * Math.PI) / 180;
          const snappedPoint: Point = {
            x: referencePoint.x + Math.cos(targetRad) * length,
            y: referencePoint.y + Math.sin(targetRad) * length,
          };
          return {
            point: snappedPoint,
            snapped: true,
            snapType: 'angle45',
            angle: targetAngle,
            description: `45° Alignment`,
            guideLines: [{ from: referencePoint, to: snappedPoint, type: 'angle45' }],
          };
        }
      }

      // Check Perpendicular to nearby walls
      for (const wall of walls) {
        const wallDx = wall.end.x - wall.start.x;
        const wallDy = wall.end.y - wall.start.y;
        let wallAngle = (Math.atan2(wallDy, wallDx) * 180) / Math.PI;
        if (wallAngle < 0) wallAngle += 360;

        const perpAngles = [
          (wallAngle + 90) % 360,
          (wallAngle + 270) % 360,
        ];

        for (const perp of perpAngles) {
          const diff = Math.abs(rawAngleDeg - perp);
          if (diff < ANGLE_SNAP_TOLERANCE_DEG || diff > 360 - ANGLE_SNAP_TOLERANCE_DEG) {
            const perpRad = (perp * Math.PI) / 180;
            const snappedPoint: Point = {
              x: referencePoint.x + Math.cos(perpRad) * length,
              y: referencePoint.y + Math.sin(perpRad) * length,
            };
            return {
              point: snappedPoint,
              snapped: true,
              snapType: 'perpendicular',
              angle: Math.round(perp),
              description: `⟂ Perpendicular`,
              guideLines: [{ from: referencePoint, to: snappedPoint, type: 'perpendicular' }],
            };
          }
        }
      }
    }
  }

  // 5. GRID SNAPPING
  if (snapConfig.grid && snapConfig.gridSize > 0) {
    const gs = snapConfig.gridSize;
    return {
      point: {
        x: Math.round(pos.x / gs) * gs,
        y: Math.round(pos.y / gs) * gs,
      },
      snapped: true,
      snapType: 'grid',
      description: 'Grid',
    };
  }

  return { point: pos, snapped: false };
}

// ---------------------------------------------------------------------------
// 2. Vertex Sharing & Connected Wall Junctions
// ---------------------------------------------------------------------------
export function findConnectedWalls(
  walls: Wall[],
  targetPoint: Point,
  excludeWallId?: string,
  tolerance: number = VERTEX_JUNCTION_TOLERANCE
): { wall: Wall; handle: 'start' | 'end' }[] {
  const connected: { wall: Wall; handle: 'start' | 'end' }[] = [];
  for (const w of walls) {
    if (excludeWallId && w.id === excludeWallId) continue;
    if (dist(w.start, targetPoint) <= tolerance) {
      connected.push({ wall: w, handle: 'start' });
    } else if (dist(w.end, targetPoint) <= tolerance) {
      connected.push({ wall: w, handle: 'end' });
    }
  }
  return connected;
}

/**
 * Updates a wall vertex (start or end) AND moves all other walls that share
 * that exact vertex location.
 */
export function updateWallVertexWithConnections(
  walls: Wall[],
  wallId: string,
  handle: 'start' | 'end',
  newPoint: Point
): Wall[] {
  const targetWall = walls.find((w) => w.id === wallId);
  if (!targetWall) return walls;

  const oldVertex = handle === 'start' ? targetWall.start : targetWall.end;

  return walls.map((w) => {
    if (w.id === wallId) {
      return {
        ...w,
        [handle]: newPoint,
      };
    }

    let updatedStart = w.start;
    let updatedEnd = w.end;
    let changed = false;

    if (dist(w.start, oldVertex) <= VERTEX_JUNCTION_TOLERANCE) {
      updatedStart = newPoint;
      changed = true;
    }
    if (dist(w.end, oldVertex) <= VERTEX_JUNCTION_TOLERANCE) {
      updatedEnd = newPoint;
      changed = true;
    }

    if (changed) {
      return {
        ...w,
        start: updatedStart,
        end: updatedEnd,
      };
    }
    return w;
  });
}

/**
 * Moves a wall by (dx, dy). If perpendicular connected walls meet its endpoints,
 * adjusts their endpoints to stretch/contract alongside the moving wall so
 * enclosures stay intact!
 */
export function moveWallWithConnections(
  walls: Wall[],
  wallId: string,
  delta: Point
): Wall[] {
  const wall = walls.find((w) => w.id === wallId);
  if (!wall) return walls;

  const oldStart = wall.start;
  const oldEnd = wall.end;
  const newStart: Point = { x: oldStart.x + delta.x, y: oldStart.y + delta.y };
  const newEnd: Point = { x: oldEnd.x + delta.x, y: oldEnd.y + delta.y };

  return walls.map((w) => {
    if (w.id === wallId) {
      return { ...w, start: newStart, end: newEnd };
    }

    let nextStart = w.start;
    let nextEnd = w.end;
    let modified = false;

    // Connected to oldStart
    if (dist(w.start, oldStart) <= VERTEX_JUNCTION_TOLERANCE) {
      nextStart = newStart;
      modified = true;
    } else if (dist(w.end, oldStart) <= VERTEX_JUNCTION_TOLERANCE) {
      nextEnd = newStart;
      modified = true;
    }

    // Connected to oldEnd
    if (dist(w.start, oldEnd) <= VERTEX_JUNCTION_TOLERANCE) {
      nextStart = newEnd;
      modified = true;
    } else if (dist(w.end, oldEnd) <= VERTEX_JUNCTION_TOLERANCE) {
      nextEnd = newEnd;
      modified = true;
    }

    if (modified) {
      return { ...w, start: nextStart, end: nextEnd };
    }
    return w;
  });
}

/**
 * Directly resizes a wall numerically to newLength (in cm) along its angle vector.
 * Updates any connected walls attached to the moving endpoint!
 */
export function resizeWallNumerically(
  walls: Wall[],
  wallId: string,
  newLengthCm: number,
  anchor: 'start' | 'end' = 'start'
): Wall[] {
  const wall = walls.find((w) => w.id === wallId);
  if (!wall || newLengthCm <= 1) return walls;

  const curLength = dist(wall.start, wall.end);
  if (curLength < 0.1) return walls;

  const dx = (wall.end.x - wall.start.x) / curLength;
  const dy = (wall.end.y - wall.start.y) / curLength;

  if (anchor === 'start') {
    // Start is fixed, end moves
    const newEnd: Point = {
      x: wall.start.x + dx * newLengthCm,
      y: wall.start.y + dy * newLengthCm,
    };
    return updateWallVertexWithConnections(walls, wallId, 'end', newEnd);
  } else {
    // End is fixed, start moves
    const newStart: Point = {
      x: wall.end.x - dx * newLengthCm,
      y: wall.end.y - dy * newLengthCm,
    };
    return updateWallVertexWithConnections(walls, wallId, 'start', newStart);
  }
}

/**
 * Sets wall coordinates directly, updating any attached junctions.
 */
export function setWallCoordinates(
  walls: Wall[],
  wallId: string,
  newStart?: Point,
  newEnd?: Point
): Wall[] {
  let updated = walls;
  if (newStart) {
    updated = updateWallVertexWithConnections(updated, wallId, 'start', newStart);
  }
  if (newEnd) {
    updated = updateWallVertexWithConnections(updated, wallId, 'end', newEnd);
  }
  return updated;
}

/**
 * Sets wall angle in degrees, rotating around the chosen anchor ('start', 'end', or 'mid').
 */
export function setWallAngle(
  walls: Wall[],
  wallId: string,
  newAngleDeg: number,
  anchor: 'start' | 'end' | 'mid' = 'start'
): Wall[] {
  const wall = walls.find((w) => w.id === wallId);
  if (!wall) return walls;

  const length = dist(wall.start, wall.end);
  const rad = (newAngleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  if (anchor === 'start') {
    const newEnd: Point = {
      x: wall.start.x + cos * length,
      y: wall.start.y + sin * length,
    };
    return updateWallVertexWithConnections(walls, wallId, 'end', newEnd);
  } else if (anchor === 'end') {
    const newStart: Point = {
      x: wall.end.x - cos * length,
      y: wall.end.y - sin * length,
    };
    return updateWallVertexWithConnections(walls, wallId, 'start', newStart);
  } else {
    const mid = {
      x: (wall.start.x + wall.end.x) / 2,
      y: (wall.start.y + wall.end.y) / 2,
    };
    const halfL = length / 2;
    const newStart: Point = { x: mid.x - cos * halfL, y: mid.y - sin * halfL };
    const newEnd: Point = { x: mid.x + cos * halfL, y: mid.y + sin * halfL };
    return setWallCoordinates(walls, wallId, newStart, newEnd);
  }
}

// ---------------------------------------------------------------------------
// 3. Attached Openings (Doors & Windows) Synchronization
// ---------------------------------------------------------------------------
export function attachOpeningToWall(
  walls: Wall[],
  opening: Opening,
  maxSnapDist: number = 35
): Opening {
  let closestWall: Wall | null = null;
  let closestProj: { point: Point; distance: number } | null = null;

  for (const w of walls) {
    const proj = closestPointOnSegment(opening.position, w.start, w.end);
    if (!closestProj || proj.distance < closestProj.distance) {
      closestProj = proj;
      closestWall = w;
    }
  }

  if (closestWall && closestProj && closestProj.distance < maxSnapDist) {
    const wallLen = dist(closestWall.start, closestWall.end);
    const offsetFromStart = dist(closestWall.start, closestProj.point);
    const ratio = wallLen > 0 ? Math.max(0.05, Math.min(0.95, offsetFromStart / wallLen)) : 0.5;

    const angleDeg =
      (Math.atan2(closestWall.end.y - closestWall.start.y, closestWall.end.x - closestWall.start.x) *
        180) /
      Math.PI;

    return {
      ...opening,
      wallId: closestWall.id,
      position: closestProj.point,
      rotation: angleDeg,
      offsetRatio: ratio,
      depth: closestWall.thickness,
    };
  }

  return opening;
}

export function syncOpeningsWithWalls(openings: Opening[], walls: Wall[]): Opening[] {
  const wallMap = new Map(walls.map((w) => [w.id, w]));

  return openings.map((op) => {
    if (!op.wallId) return op;
    const hostWall = wallMap.get(op.wallId);
    if (!hostWall) return op; // host wall deleted or not found

    const wallLen = dist(hostWall.start, hostWall.end);
    if (wallLen < 10) return op;

    const ratio = op.offsetRatio !== undefined ? op.offsetRatio : 0.5;
    const clampedRatio = Math.max(0.05, Math.min(0.95, ratio));

    const dx = (hostWall.end.x - hostWall.start.x) / wallLen;
    const dy = (hostWall.end.y - hostWall.start.y) / wallLen;

    const newPos: Point = {
      x: hostWall.start.x + dx * (clampedRatio * wallLen),
      y: hostWall.start.y + dy * (clampedRatio * wallLen),
    };

    const angleDeg =
      (Math.atan2(hostWall.end.y - hostWall.start.y, hostWall.end.x - hostWall.start.x) * 180) /
      Math.PI;

    return {
      ...op,
      position: newPos,
      rotation: angleDeg,
      depth: hostWall.thickness,
    };
  });
}

// ---------------------------------------------------------------------------
// 4. Room Creation & Geometric Calculation
// ---------------------------------------------------------------------------

/**
 * Method B: Creates a rectangular room from origin with width & length (cm).
 * Generates the 4 connected walls and the RoomTag object.
 */
export function createRectangleRoom(
  origin: Point,
  widthCm: number,
  lengthCm: number,
  layerId: string = 'walls',
  thickness: number = 15,
  name: string = 'Room'
): { walls: Wall[]; room: RoomTag } {
  const p1 = { x: origin.x, y: origin.y };
  const p2 = { x: origin.x + widthCm, y: origin.y };
  const p3 = { x: origin.x + widthCm, y: origin.y + lengthCm };
  const p4 = { x: origin.x, y: origin.y + lengthCm };

  const now = Date.now();
  const w1Id = `w_rm_${now}_top`;
  const w2Id = `w_rm_${now}_right`;
  const w3Id = `w_rm_${now}_bot`;
  const w4Id = `w_rm_${now}_left`;

  const newWalls: Wall[] = [
    { id: w1Id, start: p1, end: p2, thickness, layerId, isExterior: true },
    { id: w2Id, start: p2, end: p3, thickness, layerId, isExterior: true },
    { id: w3Id, start: p3, end: p4, thickness, layerId, isExterior: true },
    { id: w4Id, start: p4, end: p1, thickness, layerId, isExterior: true },
  ];

  const areaSqM = Math.round((widthCm / 100) * (lengthCm / 100) * 100) / 100;
  const perimM = Math.round(((widthCm * 2 + lengthCm * 2) / 100) * 100) / 100;

  const room: RoomTag = {
    id: `rm_${now}`,
    name,
    position: { x: origin.x + widthCm / 2, y: origin.y + lengthCm / 2 },
    width: widthCm,
    length: lengthCm,
    areaSqMeters: areaSqM,
    perimeterMeters: perimM,
    layerId: 'annotations',
    wallIds: [w1Id, w2Id, w3Id, w4Id],
    polygon: [p1, p2, p3, p4],
    isAutoDetected: false,
  };

  return { walls: newWalls, room };
}

/**
 * Creates a rectangular room from any two diagonal corner points.
 * Guarantees correct clockwise or counter-clockwise boundary orientation.
 */
export function createRectangleRoomFromPoints(
  corner1: Point,
  corner2: Point,
  layerId: string = 'walls',
  thickness: number = 15,
  name: string = 'Room'
): { walls: Wall[]; room: RoomTag } {
  const minX = Math.min(corner1.x, corner2.x);
  const maxX = Math.max(corner1.x, corner2.x);
  const minY = Math.min(corner1.y, corner2.y);
  const maxY = Math.max(corner1.y, corner2.y);
  const widthCm = Math.max(20, maxX - minX);
  const lengthCm = Math.max(20, maxY - minY);

  return createRectangleRoom({ x: minX, y: minY }, widthCm, lengthCm, layerId, thickness, name);
}

export interface RoomBoundingBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  length: number;
  center: Point;
}

/**
 * Calculates the exact bounding box of a room from its polygon or constituent walls.
 */
export function getRoomBoundingBox(room: RoomTag, walls: Wall[]): RoomBoundingBox {
  if (room.polygon && room.polygon.length >= 4) {
    const xs = room.polygon.map((p) => p.x);
    const ys = room.polygon.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    return {
      minX,
      maxX,
      minY,
      maxY,
      width: Math.max(20, maxX - minX),
      length: Math.max(20, maxY - minY),
      center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
    };
  }

  if (room.wallIds && room.wallIds.length > 0) {
    const rWalls = walls.filter((w) => room.wallIds!.includes(w.id));
    if (rWalls.length > 0) {
      const xs: number[] = [];
      const ys: number[] = [];
      rWalls.forEach((w) => {
        xs.push(w.start.x, w.end.x);
        ys.push(w.start.y, w.end.y);
      });
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      return {
        minX,
        maxX,
        minY,
        maxY,
        width: Math.max(20, maxX - minX),
        length: Math.max(20, maxY - minY),
        center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
      };
    }
  }

  const w = room.width || 400;
  const l = room.length || 400;
  const minX = room.position.x - w / 2;
  const maxX = room.position.x + w / 2;
  const minY = room.position.y - l / 2;
  const maxY = room.position.y + l / 2;
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: w,
    length: l,
    center: { x: room.position.x, y: room.position.y },
  };
}

/**
 * Resizes a room by updating its bounding box, repositioning all 4 boundary walls
 * with millimeter precision and keeping corner vertices connected.
 */
export function resizeRoomByBounds(
  walls: Wall[],
  room: RoomTag,
  newBounds: { minX: number; maxX: number; minY: number; maxY: number }
): { updatedWalls: Wall[]; updatedRoom: RoomTag } {
  const p1 = { x: newBounds.minX, y: newBounds.minY }; // NW
  const p2 = { x: newBounds.maxX, y: newBounds.minY }; // NE
  const p3 = { x: newBounds.maxX, y: newBounds.maxY }; // SE
  const p4 = { x: newBounds.minX, y: newBounds.maxY }; // SW

  const newWidth = Math.round((newBounds.maxX - newBounds.minX) * 10) / 10;
  const newLength = Math.round((newBounds.maxY - newBounds.minY) * 10) / 10;
  const areaSqM = Math.round((newWidth / 100) * (newLength / 100) * 100) / 100;
  const perimM = Math.round(((newWidth * 2 + newLength * 2) / 100) * 100) / 100;

  if (!room.wallIds || room.wallIds.length !== 4) {
    const updatedRoom: RoomTag = {
      ...room,
      position: { x: (newBounds.minX + newBounds.maxX) / 2, y: (newBounds.minY + newBounds.maxY) / 2 },
      width: newWidth,
      length: newLength,
      areaSqMeters: areaSqM,
      perimeterMeters: perimM,
      polygon: [p1, p2, p3, p4],
    };
    return { updatedWalls: walls, updatedRoom };
  }

  const [wTopId, wRightId, wBotId, wLeftId] = room.wallIds;
  const updatedWalls = walls.map((w) => {
    if (w.id === wTopId) return { ...w, start: p1, end: p2 };
    if (w.id === wRightId) return { ...w, start: p2, end: p3 };
    if (w.id === wBotId) return { ...w, start: p3, end: p4 };
    if (w.id === wLeftId) return { ...w, start: p4, end: p1 };
    return w;
  });

  const updatedRoom: RoomTag = {
    ...room,
    position: { x: (newBounds.minX + newBounds.maxX) / 2, y: (newBounds.minY + newBounds.maxY) / 2 },
    width: newWidth,
    length: newLength,
    areaSqMeters: areaSqM,
    perimeterMeters: perimM,
    polygon: [p1, p2, p3, p4],
  };

  return { updatedWalls, updatedRoom };
}

/**
 * Resizes a rectangular room by updating its 4 boundary walls directly.
 * Attached doors, windows, and measurements update automatically!
 */
export function resizeRectangleRoom(
  walls: Wall[],
  room: RoomTag,
  newWidthCm: number,
  newLengthCm: number
): { updatedWalls: Wall[]; updatedRoom: RoomTag } {
  const current = getRoomBoundingBox(room, walls);
  const newBounds = {
    minX: current.minX,
    maxX: current.minX + Math.max(30, newWidthCm),
    minY: current.minY,
    maxY: current.minY + Math.max(30, newLengthCm),
  };
  return resizeRoomByBounds(walls, room, newBounds);
}

export type RoomHandleType =
  | 'nw'
  | 'ne'
  | 'se'
  | 'sw'
  | 'top'
  | 'right'
  | 'bottom'
  | 'left';

/**
 * Resizes a room dynamically when the user drags one of the 8 bounding handles.
 */
export function resizeRoomByHandle(
  walls: Wall[],
  room: RoomTag,
  handle: RoomHandleType,
  targetPoint: Point,
  minDimension: number = 40
): {
  updatedWalls: Wall[];
  updatedRoom: RoomTag;
  newWidth: number;
  newLength: number;
  newArea: number;
} {
  const current = getRoomBoundingBox(room, walls);
  let newMinX = current.minX;
  let newMaxX = current.maxX;
  let newMinY = current.minY;
  let newMaxY = current.maxY;

  switch (handle) {
    case 'nw':
      newMinX = Math.min(targetPoint.x, current.maxX - minDimension);
      newMinY = Math.min(targetPoint.y, current.maxY - minDimension);
      break;
    case 'ne':
      newMaxX = Math.max(targetPoint.x, current.minX + minDimension);
      newMinY = Math.min(targetPoint.y, current.maxY - minDimension);
      break;
    case 'se':
      newMaxX = Math.max(targetPoint.x, current.minX + minDimension);
      newMaxY = Math.max(targetPoint.y, current.minY + minDimension);
      break;
    case 'sw':
      newMinX = Math.min(targetPoint.x, current.maxX - minDimension);
      newMaxY = Math.max(targetPoint.y, current.minY + minDimension);
      break;
    case 'top':
      newMinY = Math.min(targetPoint.y, current.maxY - minDimension);
      break;
    case 'bottom':
      newMaxY = Math.max(targetPoint.y, current.minY + minDimension);
      break;
    case 'left':
      newMinX = Math.min(targetPoint.x, current.maxX - minDimension);
      break;
    case 'right':
      newMaxX = Math.max(targetPoint.x, current.minX + minDimension);
      break;
  }

  const { updatedWalls, updatedRoom } = resizeRoomByBounds(walls, room, {
    minX: newMinX,
    maxX: newMaxX,
    minY: newMinY,
    maxY: newMaxY,
  });

  return {
    updatedWalls,
    updatedRoom,
    newWidth: updatedRoom.width || Math.max(20, newMaxX - newMinX),
    newLength: updatedRoom.length || Math.max(20, newMaxY - newMinY),
    newArea: updatedRoom.areaSqMeters || 0,
  };
}

/**
 * Method A: Detects closed polygon rooms from connected walls.
 * Traverses the planar graph of wall segments to identify enclosed cycles.
 */
export function detectClosedRooms(walls: Wall[]): RoomTag[] {
  if (walls.length < 3) return [];

  // Group endpoints into vertices with snap tolerance
  interface GraphVertex {
    id: number;
    pt: Point;
  }
  const vertices: GraphVertex[] = [];
  const getOrCreateVertex = (p: Point): number => {
    for (const v of vertices) {
      if (dist(v.pt, p) <= VERTEX_JUNCTION_TOLERANCE * 1.5) return v.id;
    }
    const newId = vertices.length;
    vertices.push({ id: newId, pt: { ...p } });
    return newId;
  };

  interface GraphEdge {
    v1: number;
    v2: number;
    wallId: string;
  }
  const edges: GraphEdge[] = [];
  for (const w of walls) {
    const v1 = getOrCreateVertex(w.start);
    const v2 = getOrCreateVertex(w.end);
    if (v1 !== v2) {
      edges.push({ v1, v2, wallId: w.id });
    }
  }

  // Build adjacency list with edge angles
  const adj = new Map<number, { to: number; angle: number; wallId: string }[]>();
  for (const e of edges) {
    const p1 = vertices[e.v1].pt;
    const p2 = vertices[e.v2].pt;
    const a12 = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    const a21 = Math.atan2(p1.y - p2.y, p1.x - p2.x);

    if (!adj.has(e.v1)) adj.set(e.v1, []);
    adj.get(e.v1)!.push({ to: e.v2, angle: a12, wallId: e.wallId });

    if (!adj.has(e.v2)) adj.set(e.v2, []);
    adj.get(e.v2)!.push({ to: e.v1, angle: a21, wallId: e.wallId });
  }

  // Sort outgoing edges counterclockwise
  for (const [, list] of adj) {
    list.sort((a, b) => a.angle - b.angle);
  }

  // Extract simple faces using clockwise half-edge traversal
  const usedHalfEdges = new Set<string>();
  const detectedRooms: RoomTag[] = [];

  for (const e of edges) {
    for (const [startV, nextV] of [
      [e.v1, e.v2],
      [e.v2, e.v1],
    ]) {
      const edgeKey = `${startV}->${nextV}`;
      if (usedHalfEdges.has(edgeKey)) continue;

      const cycleVertices: number[] = [startV];
      const cycleWallIds: string[] = [];
      let curr = nextV;
      let prev = startV;
      let validCycle = false;

      while (curr !== startV && cycleVertices.length < 20) {
        cycleVertices.push(curr);
        usedHalfEdges.add(`${prev}->${curr}`);

        const outgoing = adj.get(curr);
        if (!outgoing || outgoing.length === 0) break;

        // Find incoming angle from prev
        const inAngle = Math.atan2(
          vertices[prev].pt.y - vertices[curr].pt.y,
          vertices[prev].pt.x - vertices[curr].pt.x
        );

        // Pick next edge in counter-clockwise order
        let bestIdx = 0;
        let minDiff = Infinity;
        for (let i = 0; i < outgoing.length; i++) {
          let diff = outgoing[i].angle - inAngle;
          while (diff <= 0) diff += Math.PI * 2;
          if (diff < minDiff) {
            minDiff = diff;
            bestIdx = i;
          }
        }

        const nextEdge = outgoing[bestIdx];
        cycleWallIds.push(nextEdge.wallId);
        prev = curr;
        curr = nextEdge.to;

        if (curr === startV) {
          validCycle = true;
          usedHalfEdges.add(`${prev}->${curr}`);
          break;
        }
      }

      if (validCycle && cycleVertices.length >= 3 && cycleVertices.length <= 12) {
        const polygon: Point[] = cycleVertices.map((v) => vertices[v].pt);

        // Calculate signed area via Shoelace
        let signedArea = 0;
        let perimeterCm = 0;
        for (let i = 0; i < polygon.length; i++) {
          const j = (i + 1) % polygon.length;
          signedArea += polygon[i].x * polygon[j].y - polygon[j].x * polygon[i].y;
          perimeterCm += dist(polygon[i], polygon[j]);
        }
        signedArea /= 2;

        // Internal room faces have positive signed area (counter-clockwise)
        if (signedArea > 15000) {
          // At least 1.5 sq meters
          const areaSqM = Math.round((signedArea / 10000) * 100) / 100;
          const perimM = Math.round((perimeterCm / 100) * 100) / 100;

          let minX = Infinity,
            minY = Infinity,
            maxX = -Infinity,
            maxY = -Infinity;
          let sumX = 0,
            sumY = 0;
          for (const p of polygon) {
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x);
            maxY = Math.max(maxY, p.y);
            sumX += p.x;
            sumY += p.y;
          }

          const centroid: Point = {
            x: Math.round(sumX / polygon.length),
            y: Math.round(sumY / polygon.length),
          };

          const widthCm = Math.round(maxX - minX);
          const lengthCm = Math.round(maxY - minY);

          detectedRooms.push({
            id: `auto_rm_${Math.round(centroid.x)}_${Math.round(centroid.y)}`,
            name: 'Room',
            position: centroid,
            width: widthCm,
            length: lengthCm,
            areaSqMeters: areaSqM,
            perimeterMeters: perimM,
            layerId: 'annotations',
            polygon,
            wallIds: Array.from(new Set(cycleWallIds)),
            isAutoDetected: true,
          });
        }
      }
    }
  }

  return detectedRooms;
}

/**
 * Synchronizes room boundaries whenever walls are edited or created.
 * Preserves user-assigned names while recalculating area, perimeter, and polygon.
 */
export function syncRoomsWithWalls(
  walls: Wall[],
  existingRooms: RoomTag[]
): RoomTag[] {
  const wallMap = new Map(walls.map((w) => [w.id, w]));

  const updatedRooms = existingRooms.map((r) => {
    // If room has explicit boundary wallIds
    if (r.wallIds && r.wallIds.length >= 3) {
      const boundaryWalls = r.wallIds.map((id) => wallMap.get(id)).filter(Boolean) as Wall[];
      if (boundaryWalls.length >= 3) {
        // Collect polygon vertices
        let minX = Infinity,
          minY = Infinity,
          maxX = -Infinity,
          maxY = -Infinity;
        const pts: Point[] = [];
        for (const bw of boundaryWalls) {
          pts.push(bw.start, bw.end);
          minX = Math.min(minX, bw.start.x, bw.end.x);
          minY = Math.min(minY, bw.start.y, bw.end.y);
          maxX = Math.max(maxX, bw.start.x, bw.end.x);
          maxY = Math.max(maxY, bw.start.y, bw.end.y);
        }

        const widthCm = Math.round(maxX - minX);
        const lengthCm = Math.round(maxY - minY);
        const areaSqM = Math.round((widthCm / 100) * (lengthCm / 100) * 100) / 100;
        const perimM = Math.round(((widthCm * 2 + lengthCm * 2) / 100) * 100) / 100;

        return {
          ...r,
          width: widthCm,
          length: lengthCm,
          areaSqMeters: areaSqM,
          perimeterMeters: perimM,
          position: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
        };
      }
    }
    return r;
  });

  return updatedRooms;
}

// ---------------------------------------------------------------------------
// 5. Space Optimization & Clearance Conflict Detection
// ---------------------------------------------------------------------------
export function evaluateSpaceConflicts(
  furniture: Furniture[],
  walls: Wall[],
  openings: Opening[]
): {
  evaluatedFurniture: Furniture[];
  conflictCount: number;
} {
  let conflictCount = 0;

  const doors = openings.filter((o) => o.type.startsWith('door'));

  const evaluatedFurniture = furniture.map((f1) => {
    let hasOverlap = false;
    let hasDoorBlock = false;

    const f1Rad = ((f1.rotation || 0) * Math.PI) / 180;
    const cos1 = Math.cos(f1Rad);
    const sin1 = Math.sin(f1Rad);
    const hw1 = f1.width / 2;
    const hd1 = f1.depth / 2;

    const f1Corners: Point[] = [
      { x: f1.position.x + (-hw1 * cos1 - -hd1 * sin1), y: f1.position.y + (-hw1 * sin1 + -hd1 * cos1) },
      { x: f1.position.x + (hw1 * cos1 - -hd1 * sin1), y: f1.position.y + (hw1 * sin1 + -hd1 * cos1) },
      { x: f1.position.x + (hw1 * cos1 - hd1 * sin1), y: f1.position.y + (hw1 * sin1 + hd1 * cos1) },
      { x: f1.position.x + (-hw1 * cos1 - hd1 * sin1), y: f1.position.y + (-hw1 * sin1 + hd1 * cos1) },
    ];

    // 1. Check Overlap with other furniture
    for (const f2 of furniture) {
      if (f2.id === f1.id) continue;
      const f2Rad = ((f2.rotation || 0) * Math.PI) / 180;
      const cos2 = Math.cos(f2Rad);
      const sin2 = Math.sin(f2Rad);
      const hw2 = f2.width / 2;
      const hd2 = f2.depth / 2;

      const f2Corners: Point[] = [
        { x: f2.position.x + (-hw2 * cos2 - -hd2 * sin2), y: f2.position.y + (-hw2 * sin2 + -hd2 * cos2) },
        { x: f2.position.x + (hw2 * cos2 - -hd2 * sin2), y: f2.position.y + (hw2 * sin2 + -hd2 * cos2) },
        { x: f2.position.x + (hw2 * cos2 - hd2 * sin2), y: f2.position.y + (hw2 * sin2 + hd2 * cos2) },
        { x: f2.position.x + (-hw2 * cos2 - hd2 * sin2), y: f2.position.y + (-hw2 * sin2 + hd2 * cos2) },
      ];

      // Check corner inside polygon
      if (
        f1Corners.some((c) => pointInPolygon(c, f2Corners)) ||
        f2Corners.some((c) => pointInPolygon(c, f1Corners)) ||
        dist(f1.position, f2.position) < Math.min(hw1, hw2)
      ) {
        hasOverlap = true;
        break;
      }
    }

    // 2. Check if furniture obstructs a door swing arc
    for (const door of doors) {
      const doorRadius = door.width;
      const dToDoor = dist(f1.position, door.position);
      if (dToDoor < doorRadius + Math.max(hw1, hd1) * 0.75) {
        hasDoorBlock = true;
        break;
      }
    }

    if (hasOverlap || hasDoorBlock) {
      conflictCount++;
    }

    return {
      ...f1,
      hasOverlapConflict: hasOverlap,
      hasDoorBlockConflict: hasDoorBlock,
    };
  });

  return { evaluatedFurniture, conflictCount };
}
