import { ProjectData, DEFAULT_DIMENSION_STYLE } from '../types';

export const DEFAULT_PRESET: ProjectData = {
  version: '1.0',
  name: 'Urban Suite - 1BR Plan',
  scale: '1:50',
  units: 'metric',
  dimensionStyle: { ...DEFAULT_DIMENSION_STYLE },
  layers: [
    { id: 'walls', name: 'Walls & Partitions', color: '#1c1917', visible: true, locked: false },
    { id: 'openings', name: 'Doors & Windows', color: '#78716c', visible: true, locked: false },
    { id: 'furniture', name: 'Furniture Layout', color: '#44403c', visible: true, locked: false },
    { id: 'clearance', name: 'Clearance & Circulation', color: '#15803d', visible: true, locked: false },
    { id: 'dimensions', name: 'Dimension Strings', color: '#b45309', visible: true, locked: false },
    { id: 'annotations', name: 'Room Tags & Notes', color: '#292524', visible: true, locked: false },
  ],
  walls: [
    // Exterior perimeter (8m x 6.5m)
    { id: 'w-ext-1', start: { x: 100, y: 100 }, end: { x: 900, y: 100 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'w-ext-2', start: { x: 900, y: 100 }, end: { x: 900, y: 750 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'w-ext-3', start: { x: 900, y: 750 }, end: { x: 100, y: 750 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'w-ext-4', start: { x: 100, y: 750 }, end: { x: 100, y: 100 }, thickness: 20, layerId: 'walls', isExterior: true },

    // Interior partitions: Bedroom divider
    { id: 'w-int-1', start: { x: 520, y: 100 }, end: { x: 520, y: 460 }, thickness: 12, layerId: 'walls' },
    { id: 'w-int-2', start: { x: 100, y: 460 }, end: { x: 520, y: 460 }, thickness: 12, layerId: 'walls' },

    // Bathroom enclosure
    { id: 'w-bath-1', start: { x: 100, y: 460 }, end: { x: 340, y: 460 }, thickness: 12, layerId: 'walls' },
    { id: 'w-bath-2', start: { x: 340, y: 460 }, end: { x: 340, y: 750 }, thickness: 12, layerId: 'walls' },
  ],
  openings: [
    // Main entrance door
    { id: 'd-entry', type: 'door-single', position: { x: 700, y: 750 }, width: 95, flipHinge: false, flipSwing: true, rotation: 180, layerId: 'openings' },
    // Bedroom door
    { id: 'd-bed', type: 'door-single', position: { x: 440, y: 460 }, width: 85, flipHinge: true, flipSwing: true, rotation: 0, layerId: 'openings' },
    // Bathroom door
    { id: 'd-bath', type: 'door-single', position: { x: 340, y: 530 }, width: 80, flipHinge: false, flipSwing: true, rotation: 270, layerId: 'openings' },

    // Windows
    // Living room window
    { id: 'win-living-1', type: 'window-large', position: { x: 740, y: 100 }, width: 180, flipHinge: false, flipSwing: false, rotation: 0, layerId: 'openings' },
    // Bedroom window
    { id: 'win-bed-1', type: 'window-standard', position: { x: 300, y: 100 }, width: 140, flipHinge: false, flipSwing: false, rotation: 0, layerId: 'openings' },
    // Kitchen / balcony window
    { id: 'win-kit-1', type: 'window-standard', position: { x: 900, y: 420 }, width: 120, flipHinge: false, flipSwing: false, rotation: 90, layerId: 'openings' },
  ],
  furniture: [
    // Bedroom: Queen bed
    {
      id: 'f-bed-1',
      type: 'bed-queen',
      category: 'bedroom',
      name: 'Queen Bed',
      position: { x: 310, y: 220 },
      width: 160,
      depth: 200,
      rotation: 0,
      showClearance: true,
      clearance: { top: 0, right: 60, bottom: 60, left: 60 },
      layerId: 'furniture',
    },
    // Bedroom: Wardrobe
    {
      id: 'f-wardrobe-1',
      type: 'wardrobe-2door',
      category: 'storage',
      name: 'Wardrobe',
      position: { x: 170, y: 390 },
      width: 120,
      depth: 60,
      rotation: 0,
      showClearance: true,
      clearance: { top: 0, right: 0, bottom: 60, left: 0 },
      layerId: 'furniture',
    },
    // Living Room: 3-Seater Sofa
    {
      id: 'f-sofa-1',
      type: 'sofa-3seat',
      category: 'living',
      name: '3-Seater Sofa',
      position: { x: 720, y: 320 },
      width: 210,
      depth: 85,
      rotation: 0,
      showClearance: true,
      clearance: { top: 0, right: 30, bottom: 50, left: 30 },
      layerId: 'furniture',
    },
    // Living Room: Coffee Table
    {
      id: 'f-table-coffee',
      type: 'coffee-table',
      category: 'living',
      name: 'Coffee Table',
      position: { x: 720, y: 420 },
      width: 110,
      depth: 55,
      rotation: 0,
      showClearance: false,
      clearance: { top: 40, right: 40, bottom: 40, left: 40 },
      layerId: 'furniture',
    },
    // Dining Table
    {
      id: 'f-dining-1',
      type: 'dining-table-4',
      category: 'dining',
      name: 'Dining Set',
      position: { x: 570, y: 620 },
      width: 120,
      depth: 80,
      rotation: 90,
      showClearance: true,
      clearance: { top: 70, right: 70, bottom: 70, left: 70 },
      layerId: 'furniture',
    },
    // Kitchen Counter with Sink
    {
      id: 'f-kitchen-1',
      type: 'kitchen-sink',
      category: 'kitchen',
      name: 'Kitchen Sink Unit',
      position: { x: 860, y: 600 },
      width: 140,
      depth: 60,
      rotation: 90,
      showClearance: true,
      clearance: { top: 0, right: 0, bottom: 80, left: 0 },
      layerId: 'furniture',
    },
    // Bathroom: Toilet
    {
      id: 'f-bath-toilet',
      type: 'bath-toilet',
      category: 'bathroom',
      name: 'Toilet',
      position: { x: 155, y: 705 },
      width: 45,
      depth: 70,
      rotation: 180,
      showClearance: true,
      clearance: { top: 0, right: 25, bottom: 60, left: 25 },
      layerId: 'furniture',
    },
    // Bathroom: Shower
    {
      id: 'f-bath-shower',
      type: 'bath-shower',
      category: 'bathroom',
      name: 'Shower Stall',
      position: { x: 285, y: 695 },
      width: 90,
      depth: 90,
      rotation: 0,
      showClearance: false,
      clearance: { top: 0, right: 0, bottom: 60, left: 0 },
      layerId: 'furniture',
    },
  ],
  dimensions: [
    // Exterior overall width dimension
    { id: 'dim-width-overall', p1: { x: 100, y: 100 }, p2: { x: 900, y: 100 }, offset: -50, layerId: 'dimensions' },
    // Exterior overall height dimension
    { id: 'dim-height-overall', p1: { x: 900, y: 100 }, p2: { x: 900, y: 750 }, offset: 50, layerId: 'dimensions' },
    // Bedroom width dimension
    { id: 'dim-bed-w', p1: { x: 100, y: 460 }, p2: { x: 520, y: 460 }, offset: 35, layerId: 'dimensions' },
  ],
  rooms: [
    { id: 'rm-bed', name: 'Master Bedroom', position: { x: 310, y: 280 }, areaSqMeters: 14.8, layerId: 'annotations' },
    { id: 'rm-living', name: 'Living & Dining Area', position: { x: 710, y: 220 }, areaSqMeters: 23.4, layerId: 'annotations' },
    { id: 'rm-bath', name: 'Bathroom', position: { x: 220, y: 580 }, areaSqMeters: 6.2, layerId: 'annotations' },
    { id: 'rm-kitchen', name: 'Kitchenette', position: { x: 800, y: 650 }, areaSqMeters: 7.6, layerId: 'annotations' },
  ],
};

export const STUDIO_PRESET: ProjectData = {
  version: '1.0',
  name: 'Studio Apartment - Open Concept',
  scale: '1:50',
  units: 'metric',
  dimensionStyle: { ...DEFAULT_DIMENSION_STYLE },
  layers: [
    { id: 'walls', name: 'Walls & Partitions', color: '#1c1917', visible: true, locked: false },
    { id: 'openings', name: 'Doors & Windows', color: '#78716c', visible: true, locked: false },
    { id: 'furniture', name: 'Furniture Layout', color: '#44403c', visible: true, locked: false },
    { id: 'clearance', name: 'Clearance & Circulation', color: '#15803d', visible: true, locked: false },
    { id: 'dimensions', name: 'Dimension Strings', color: '#b45309', visible: true, locked: false },
    { id: 'annotations', name: 'Room Tags & Notes', color: '#292524', visible: true, locked: false },
  ],
  walls: [
    { id: 'w1', start: { x: 150, y: 150 }, end: { x: 750, y: 150 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'w2', start: { x: 750, y: 150 }, end: { x: 750, y: 650 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'w3', start: { x: 750, y: 650 }, end: { x: 150, y: 650 }, thickness: 20, layerId: 'walls', isExterior: true },
    { id: 'w4', start: { x: 150, y: 650 }, end: { x: 150, y: 150 }, thickness: 20, layerId: 'walls', isExterior: true },
    // Bath partition
    { id: 'wb1', start: { x: 150, y: 430 }, end: { x: 380, y: 430 }, thickness: 12, layerId: 'walls' },
    { id: 'wb2', start: { x: 380, y: 430 }, end: { x: 380, y: 650 }, thickness: 12, layerId: 'walls' },
  ],
  openings: [
    { id: 'd1', type: 'door-single', position: { x: 550, y: 650 }, width: 90, flipHinge: false, flipSwing: true, rotation: 180, layerId: 'openings' },
    { id: 'd2', type: 'door-single', position: { x: 380, y: 520 }, width: 80, flipHinge: false, flipSwing: true, rotation: 270, layerId: 'openings' },
    { id: 'win1', type: 'window-large', position: { x: 450, y: 150 }, width: 200, flipHinge: false, flipSwing: false, rotation: 0, layerId: 'openings' },
  ],
  furniture: [
    {
      id: 'f1',
      type: 'bed-double',
      category: 'bedroom',
      name: 'Double Bed',
      position: { x: 260, y: 260 },
      width: 140,
      depth: 200,
      rotation: 0,
      showClearance: true,
      clearance: { top: 0, right: 60, bottom: 60, left: 50 },
      layerId: 'furniture',
    },
    {
      id: 'f2',
      type: 'desk-study',
      category: 'workspace',
      name: 'Work Desk',
      position: { x: 460, y: 270 },
      width: 120,
      depth: 60,
      rotation: 0,
      showClearance: true,
      clearance: { top: 0, right: 20, bottom: 80, left: 20 },
      layerId: 'furniture',
    },
    {
      id: 'f3',
      type: 'sofa-2seat',
      category: 'living',
      name: '2-Seater Sofa',
      position: { x: 670, y: 360 },
      width: 160,
      depth: 80,
      rotation: 270,
      showClearance: true,
      clearance: { top: 0, right: 30, bottom: 50, left: 30 },
      layerId: 'furniture',
    },
  ],
  dimensions: [
    { id: 'd-overall-w', p1: { x: 150, y: 150 }, p2: { x: 750, y: 150 }, offset: -45, layerId: 'dimensions' },
  ],
  rooms: [
    { id: 'r1', name: 'Studio Living Space', position: { x: 450, y: 440 }, areaSqMeters: 25.2, layerId: 'annotations' },
    { id: 'r2', name: 'Bath', position: { x: 260, y: 540 }, areaSqMeters: 5.1, layerId: 'annotations' },
  ],
};
