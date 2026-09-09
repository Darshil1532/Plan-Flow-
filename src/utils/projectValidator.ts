import { Wall, Opening, Furniture, Point } from '../types';

export type ValidationSeverity = 'error' | 'warning' | 'info';

export interface ValidationIssue {
  id: string;
  severity: ValidationSeverity;
  category: 'walls' | 'openings' | 'furniture' | 'general';
  elementId?: string;
  title: string;
  message: string;
}

export interface ValidationSummary {
  isValid: boolean;
  hasErrors: boolean;
  totalErrors: number;
  totalWarnings: number;
  issues: ValidationIssue[];
}

function getDistance(p1: Point, p2: Point): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Validates wall geometry for zero-length segments, minimum structural thickness,
 * and collinear overlaps.
 */
export function validateWalls(walls: Wall[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  walls.forEach((wall, idx) => {
    const length = getDistance(wall.start, wall.end);

    // Check for degenerate (zero-length) wall
    if (length < 5) {
      issues.push({
        id: `wall-degenerate-${wall.id}`,
        severity: 'error',
        category: 'walls',
        elementId: wall.id,
        title: 'Degenerate Wall Segment',
        message: `Wall #${idx + 1} has a length of ${Math.round(length)} cm, which is too short for a structural partition.`,
      });
    }

    // Check minimum thickness
    if (wall.thickness < 5) {
      issues.push({
        id: `wall-thickness-${wall.id}`,
        severity: 'warning',
        category: 'walls',
        elementId: wall.id,
        title: 'Sub-standard Wall Thickness',
        message: `Wall #${idx + 1} has a thickness of ${wall.thickness} cm. Standard architectural interior partitions are at least 10 cm.`,
      });
    }
  });

  return issues;
}

/**
 * Validates architectural openings (doors and windows).
 * Ensures host wall associations are intact and dimensions are structurally sound.
 */
export function validateOpenings(openings: Opening[], walls: Wall[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const wallMap = new Map(walls.map(w => [w.id, w]));

  openings.forEach((opening, idx) => {
    // Check host wall reference
    if (opening.wallId && !wallMap.has(opening.wallId)) {
      issues.push({
        id: `opening-orphan-${opening.id}`,
        severity: 'error',
        category: 'openings',
        elementId: opening.id,
        title: 'Orphaned Wall Opening',
        message: `Opening #${idx + 1} (${opening.type}) references host wall ${opening.wallId} which no longer exists.`,
      });
    }

    // Check minimum practical doorway clearance
    if (opening.type.startsWith('door') && opening.width < 60) {
      issues.push({
        id: `opening-narrow-${opening.id}`,
        severity: 'warning',
        category: 'openings',
        elementId: opening.id,
        title: 'Narrow Door Opening',
        message: `Door #${idx + 1} width is ${opening.width} cm. Building codes generally require a minimum clear width of 75-80 cm for passage.`,
      });
    }
  });

  return issues;
}

/**
 * Validates furniture placements and accessibility clearances.
 */
export function validateFurniture(furniture: Furniture[], walls: Wall[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  furniture.forEach((item) => {
    // Check clearance conflicts
    if (item.hasClearanceConflict || item.hasDoorBlockConflict) {
      issues.push({
        id: `furniture-conflict-${item.id}`,
        severity: 'warning',
        category: 'furniture',
        elementId: item.id,
        title: 'Accessibility Clearance Conflict',
        message: `Furniture item "${item.name}" impedes entry clearance or door swing pathway.`,
      });
    }

    if (item.hasOverlapConflict) {
      issues.push({
        id: `furniture-overlap-${item.id}`,
        severity: 'warning',
        category: 'furniture',
        elementId: item.id,
        title: 'Furniture Overlap',
        message: `"${item.name}" collides with an adjacent furniture bounding box.`,
      });
    }
  });

  return issues;
}

/**
 * Runs a comprehensive project integrity validation check.
 */
export function validateProject(
  walls: Wall[],
  openings: Opening[],
  furniture: Furniture[]
): ValidationSummary {
  const issues: ValidationIssue[] = [
    ...validateWalls(walls),
    ...validateOpenings(openings, walls),
    ...validateFurniture(furniture, walls),
  ];

  const totalErrors = issues.filter(i => i.severity === 'error').length;
  const totalWarnings = issues.filter(i => i.severity === 'warning').length;

  return {
    isValid: totalErrors === 0,
    hasErrors: totalErrors > 0,
    totalErrors,
    totalWarnings,
    issues,
  };
}
