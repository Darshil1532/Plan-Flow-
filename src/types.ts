export interface Point {
  x: number;
  y: number;
}

export interface Wall {
  id: string;
  start: Point;
  end: Point;
  thickness: number; // in centimeters (e.g. 15 or 20, displayed in mm/cm/m/ft)
  layerId: string;
  isExterior?: boolean;
}

export type OpeningType = 
  | 'door-single' 
  | 'door-double' 
  | 'door-sliding' 
  | 'door-pocket' 
  | 'window-standard' 
  | 'window-double' 
  | 'window-sliding' 
  | 'window-large';

export interface Opening {
  id: string;
  type: OpeningType;
  wallId?: string; // host wall reference
  offsetRatio?: number; // relative position along host wall [0, 1]
  position: Point; // center point
  width: number; // in cm (e.g. 90, 120)
  depth?: number; // frame depth, defaults to wall thickness
  flipHinge: boolean; // flip left / right
  flipSwing: boolean; // flip inside / outside
  rotation: number; // angle in degrees
  layerId: string;
}

export type FurnitureCategory = 'bedroom' | 'living' | 'dining' | 'workspace' | 'storage' | 'kitchen' | 'bathroom';

export type FurnitureType =
  | 'bed-single'
  | 'bed-double'
  | 'side-table'
  | 'wardrobe'
  | 'sofa'
  | 'coffee-table'
  | 'tv-unit'
  | 'armchair'
  | 'dining-table'
  | 'dining-chair'
  | 'kitchen-counter'
  | 'kitchen-sink'
  | 'refrigerator'
  | 'toilet'
  | 'wash-basin'
  | 'shower'
  // Compatibility types:
  | 'bed-queen'
  | 'bed-king'
  | 'sofa-2seat'
  | 'sofa-3seat'
  | 'sofa-lshape'
  | 'dining-table-4'
  | 'dining-table-6'
  | 'dining-table-round'
  | 'desk-study'
  | 'desk-executive'
  | 'wardrobe-2door'
  | 'wardrobe-3door'
  | 'kitchen-cooktop'
  | 'kitchen-island'
  | 'kitchen-fridge'
  | 'bath-toilet'
  | 'bath-vanity'
  | 'bath-shower'
  | 'bath-tub';

export interface Furniture {
  id: string;
  type: FurnitureType;
  category: FurnitureCategory;
  name: string;
  position: Point;
  width: number; // cm
  depth: number; // cm
  rotation: number; // degrees
  showClearance: boolean; // space optimization clearance zone
  clearance: {
    top: number; // cm
    right: number;
    bottom: number;
    left: number;
  };
  layerId: string;
  roomId?: string;
  hasClearanceConflict?: boolean;
  hasOverlapConflict?: boolean;
  hasDoorBlockConflict?: boolean;
}

export interface DimensionStyleConfig {
  textSize: number; // in px/pt: e.g. 7, 9, 11, 14
  textColor: string; // e.g. '#b45309', '#1c1917'
  lineColor: string; // e.g. '#b45309', '#78716c'
  lineThickness: number; // in px: e.g. 0.8, 1.2, 1.8, 2.5
  showBackgroundBadge?: boolean;
  showTickMarks?: boolean;
}

export const DEFAULT_DIMENSION_STYLE: DimensionStyleConfig = {
  textSize: 9,
  textColor: '#b45309',
  lineColor: '#b45309',
  lineThickness: 1.2,
  showBackgroundBadge: true,
  showTickMarks: true,
};

export interface DimensionItem {
  id: string;
  p1: Point;
  p2: Point;
  offset: number; // perpendicular offset distance from line
  layerId: string;
  customLabel?: string;
  refType?: 'wall' | 'points' | 'room' | 'object';
  refId?: string;
  textSize?: number;
  textColor?: string;
  lineColor?: string;
  lineThickness?: number;
}

export interface RoomTag {
  id: string;
  name: string;
  position: Point; // center point / tag placement
  width?: number; // in cm
  length?: number; // in cm
  areaSqMeters?: number;
  perimeterMeters?: number;
  layerId: string;
  wallIds?: string[]; // IDs of the bounding walls forming this room
  polygon?: Point[]; // Enclosed polygon coordinates in world space
  isAutoDetected?: boolean;
}

export interface Layer {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  locked: boolean;
}

export type UnitType = 'metric' | 'imperial';
export type UnitDisplay = 'mm' | 'cm' | 'm' | 'ft_in';

export type SelectableType = 'wall' | 'opening' | 'furniture' | 'dimension' | 'room';

export interface SelectionItem {
  id: string;
  type: SelectableType;
}

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export interface Viewport {
  x: number; // pan x in screen px
  y: number; // pan y in screen px
  zoom: number; // scale ratio (1 unit = zoom px)
}

export type ToolMode = 
  | 'select' 
  | 'wall' 
  | 'room' 
  | 'door' 
  | 'window' 
  | 'furniture' 
  | 'dimension' 
  | 'room-tag' 
  | 'pan';

export interface SnapConfig {
  grid: boolean;
  gridSize: number; // in cm: 10, 25, 50, 100
  ortho: boolean; // snap to 0, 45, 90 deg
  endpoints: boolean;
  midpoints: boolean;
  wallAlignment: boolean;
  doorWallSnap: boolean;
}

export type SnapType =
  | 'endpoint'
  | 'midpoint'
  | 'intersection'
  | 'ortho'
  | 'angle45'
  | 'perpendicular'
  | 'parallel'
  | 'grid'
  | 'wall-edge';

export interface SnappingGuide {
  from: Point;
  to: Point;
  type?: 'ortho' | 'angle45' | 'perpendicular' | 'parallel' | 'alignment';
}

export interface SnapResult {
  point: Point;
  snapped: boolean;
  snapType?: SnapType;
  targetObject?: string;
  guideLines?: SnappingGuide[];
  angle?: number;
  description?: string;
}

export interface DynamicMeasurement {
  from: Point;
  to: Point;
  distance: number; // in cm
  label: string;
  type: 'wall-length' | 'wall-offset' | 'clearance' | 'proximity' | 'angle';
  axis?: 'x' | 'y' | 'aligned';
}

export interface ProjectData {
  version: string;
  name: string;
  scale: string; // e.g. "1:20", "1:50", "1:100"
  units: UnitType;
  unitDisplay?: UnitDisplay;
  walls: Wall[];
  openings: Opening[];
  furniture: Furniture[];
  dimensions: DimensionItem[];
  rooms: RoomTag[];
  layers: Layer[];
  dimensionStyle?: DimensionStyleConfig;
}

export interface ClipboardData {
  items: SelectionItem[];
  walls: Wall[];
  openings: Opening[];
  furniture: Furniture[];
  dimensions: DimensionItem[];
  rooms: RoomTag[];
}
