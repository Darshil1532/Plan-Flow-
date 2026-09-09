import { ProjectData, DEFAULT_DIMENSION_STYLE } from '../types';

export interface FloorPlanTemplateMeta {
  id: string;
  name: string;
  category: 'residential' | 'commercial' | 'hospitality';
  areaSqMeters: number;
  description: string;
  roomsCount: number;
  data: ProjectData;
}

export const STUDIO_APARTMENT_TEMPLATE: ProjectData = {
  version: '1.0',
  name: 'Modern Studio Apartment',
  scale: '1:50',
  units: 'metric',
  layers: [
    { id: 'walls', name: 'Walls & Partitions', color: '#1c1917', visible: true, locked: false },
    { id: 'openings', name: 'Doors & Windows', color: '#78716c', visible: true, locked: false },
    { id: 'furniture', name: 'Furniture Layout', color: '#44403c', visible: true, locked: false },
    { id: 'dimensions', name: 'Dimension Strings', color: '#b45309', visible: true, locked: false },
    { id: 'annotations', name: 'Room Tags & Notes', color: '#292524', visible: true, locked: false },
  ],
  walls: [
    // Exterior Shell (6m x 5m)
    { id: 'st-ext-1', start: { x: 150, y: 150 }, end: { x: 750, y: 150 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'st-ext-2', start: { x: 750, y: 150 }, end: { x: 750, y: 650 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'st-ext-3', start: { x: 750, y: 650 }, end: { x: 150, y: 650 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'st-ext-4', start: { x: 150, y: 650 }, end: { x: 150, y: 150 }, thickness: 20, layerId: 'walls', isExterior: true },
    // Bathroom enclosure (2m x 1.8m)
    { id: 'st-bath-1', start: { x: 150, y: 350 }, end: { x: 350, y: 350 }, thickness: 12, layerId: 'walls' },
    { id: 'st-bath-2', start: { x: 350, y: 350 }, end: { x: 350, y: 150 }, thickness: 12, layerId: 'walls' },
  ],
  openings: [
    { id: 'st-door-entry', type: 'door-single', position: { x: 550, y: 650 }, width: 90, flipHinge: false, flipSwing: true, rotation: 180, layerId: 'openings' },
    { id: 'st-door-bath', type: 'door-single', position: { x: 350, y: 250 }, width: 75, flipHinge: false, flipSwing: false, rotation: 90, layerId: 'openings' },
    { id: 'st-win-main', type: 'window-large', position: { x: 550, y: 150 }, width: 180, flipHinge: false, flipSwing: false, rotation: 0, layerId: 'openings' },
  ],
  furniture: [
    {
      id: 'st-bed',
      type: 'bed-double',
      category: 'bedroom',
      name: 'Double Platform Bed',
      position: { x: 620, y: 280 },
      width: 140,
      depth: 190,
      rotation: 0,
      showClearance: true,
      clearance: { top: 0, right: 50, bottom: 50, left: 50 },
      layerId: 'furniture',
    },
    {
      id: 'st-sofa',
      type: 'sofa-2seat',
      category: 'living',
      name: 'Loveseat Sofa',
      position: { x: 450, y: 500 },
      width: 150,
      depth: 85,
      rotation: 0,
      showClearance: false,
      clearance: { top: 0, right: 0, bottom: 0, left: 0 },
      layerId: 'furniture',
    },
  ],
  dimensions: [],
  rooms: [],
  dimensionStyle: DEFAULT_DIMENSION_STYLE,
};

export const EXECUTIVE_OFFICE_TEMPLATE: ProjectData = {
  version: '1.0',
  name: 'Executive Commercial Office Suite',
  scale: '1:50',
  units: 'metric',
  layers: [
    { id: 'walls', name: 'Walls & Partitions', color: '#1c1917', visible: true, locked: false },
    { id: 'openings', name: 'Doors & Windows', color: '#78716c', visible: true, locked: false },
    { id: 'furniture', name: 'Furniture Layout', color: '#44403c', visible: true, locked: false },
    { id: 'dimensions', name: 'Dimension Strings', color: '#b45309', visible: true, locked: false },
    { id: 'annotations', name: 'Room Tags & Notes', color: '#292524', visible: true, locked: false },
  ],
  walls: [
    // Outer perimeter (9m x 7m)
    { id: 'of-ext-1', start: { x: 100, y: 100 }, end: { x: 1000, y: 100 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'of-ext-2', start: { x: 1000, y: 100 }, end: { x: 1000, y: 800 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'of-ext-3', start: { x: 1000, y: 800 }, end: { x: 100, y: 800 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'of-ext-4', start: { x: 100, y: 800 }, end: { x: 100, y: 100 }, thickness: 20, layerId: 'walls', isExterior: true },
    // Conference Room Divider
    { id: 'of-div-1', start: { x: 600, y: 100 }, end: { x: 600, y: 500 }, thickness: 12, layerId: 'walls' },
    { id: 'of-div-2', start: { x: 600, y: 500 }, end: { x: 1000, y: 500 }, thickness: 12, layerId: 'walls' },
  ],
  openings: [
    { id: 'of-door-main', type: 'door-double', position: { x: 350, y: 800 }, width: 160, flipHinge: false, flipSwing: true, rotation: 180, layerId: 'openings' },
    { id: 'of-door-conf', type: 'door-single', position: { x: 600, y: 300 }, width: 90, flipHinge: false, flipSwing: true, rotation: 90, layerId: 'openings' },
    { id: 'of-win-east', type: 'window-large', position: { x: 1000, y: 300 }, width: 200, flipHinge: false, flipSwing: false, rotation: 90, layerId: 'openings' },
  ],
  furniture: [
    {
      id: 'of-desk-exec',
      type: 'desk-executive',
      category: 'workspace',
      name: 'Executive Desk',
      position: { x: 350, y: 350 },
      width: 180,
      depth: 90,
      rotation: 0,
      showClearance: true,
      clearance: { top: 90, right: 60, bottom: 60, left: 60 },
      layerId: 'furniture',
    },
    {
      id: 'of-conf-table',
      type: 'dining-table-6',
      category: 'workspace',
      name: 'Conference Table',
      position: { x: 800, y: 300 },
      width: 200,
      depth: 100,
      rotation: 90,
      showClearance: true,
      clearance: { top: 70, right: 70, bottom: 70, left: 70 },
      layerId: 'furniture',
    },
  ],
  dimensions: [],
  rooms: [],
  dimensionStyle: DEFAULT_DIMENSION_STYLE,
};

export const TEMPLATE_CATALOG: FloorPlanTemplateMeta[] = [
  {
    id: 'studio-modern',
    name: 'Modern Studio Apartment',
    category: 'residential',
    areaSqMeters: 30,
    roomsCount: 2,
    description: 'Smart space-saving studio layout with integrated bathroom and open sleeping lounge.',
    data: STUDIO_APARTMENT_TEMPLATE,
  },
  {
    id: 'office-executive',
    name: 'Executive Commercial Office Suite',
    category: 'commercial',
    areaSqMeters: 63,
    roomsCount: 2,
    description: 'Corporate executive suite featuring private conference facilities and open reception.',
    data: EXECUTIVE_OFFICE_TEMPLATE,
  },
];

export function getTemplateById(id: string): FloorPlanTemplateMeta | undefined {
  return TEMPLATE_CATALOG.find(template => template.id === id);
}

export function getTemplatesByCategory(category: string): FloorPlanTemplateMeta[] {
  return TEMPLATE_CATALOG.filter(template => template.category === category);
}
