import { FurnitureType, FurnitureCategory } from '../types';

export interface FurnitureTemplate {
  type: FurnitureType;
  category: FurnitureCategory;
  name: string;
  width: number; // in cm
  depth: number; // in cm
  defaultClearance: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  description: string;
}

export const FURNITURE_CATALOG: FurnitureTemplate[] = [
  // Bedroom
  {
    type: 'bed-queen',
    category: 'bedroom',
    name: 'Queen Bed',
    width: 160,
    depth: 200,
    defaultClearance: { top: 0, right: 60, bottom: 60, left: 60 },
    description: 'Standard 160x200cm queen bed with 60cm walking clearance.',
  },
  {
    type: 'bed-double',
    category: 'bedroom',
    name: 'Double Bed',
    width: 140,
    depth: 200,
    defaultClearance: { top: 0, right: 50, bottom: 50, left: 50 },
    description: 'Compact 140x200cm double bed.',
  },
  {
    type: 'bed-single',
    category: 'bedroom',
    name: 'Single Bed',
    width: 90,
    depth: 200,
    defaultClearance: { top: 0, right: 60, bottom: 50, left: 0 },
    description: 'Single twin bed 90x200cm for guest or kid rooms.',
  },
  {
    type: 'bed-king',
    category: 'bedroom',
    name: 'King Bed',
    width: 180,
    depth: 200,
    defaultClearance: { top: 0, right: 70, bottom: 70, left: 70 },
    description: '180x200cm King size bed.',
  },

  // Living
  {
    type: 'sofa-3seat',
    category: 'living',
    name: '3-Seater Sofa',
    width: 210,
    depth: 85,
    defaultClearance: { top: 0, right: 40, bottom: 60, left: 40 },
    description: 'Linear 3-seater sofa with front coffee table clearance.',
  },
  {
    type: 'sofa-2seat',
    category: 'living',
    name: '2-Seater Sofa',
    width: 160,
    depth: 80,
    defaultClearance: { top: 0, right: 30, bottom: 50, left: 30 },
    description: 'Compact loveseat sofa.',
  },
  {
    type: 'sofa-lshape',
    category: 'living',
    name: 'L-Sectional Sofa',
    width: 240,
    depth: 160,
    defaultClearance: { top: 0, right: 50, bottom: 60, left: 50 },
    description: 'Corner sectional lounge sofa.',
  },
  {
    type: 'armchair',
    category: 'living',
    name: 'Armchair',
    width: 80,
    depth: 80,
    defaultClearance: { top: 10, right: 20, bottom: 40, left: 20 },
    description: 'Single lounge accent chair.',
  },
  {
    type: 'coffee-table',
    category: 'living',
    name: 'Coffee Table',
    width: 110,
    depth: 55,
    defaultClearance: { top: 40, right: 40, bottom: 40, left: 40 },
    description: 'Low central living room coffee table.',
  },

  // Dining
  {
    type: 'dining-table-4',
    category: 'dining',
    name: 'Dining Table (4-Seat)',
    width: 120,
    depth: 80,
    defaultClearance: { top: 75, right: 75, bottom: 75, left: 75 },
    description: '4-person dining table with 75cm chair pull-out zone.',
  },
  {
    type: 'dining-table-6',
    category: 'dining',
    name: 'Dining Table (6-Seat)',
    width: 160,
    depth: 90,
    defaultClearance: { top: 75, right: 75, bottom: 75, left: 75 },
    description: '6-person rectangular dining set.',
  },
  {
    type: 'dining-table-round',
    category: 'dining',
    name: 'Round Dining Table',
    width: 110,
    depth: 110,
    defaultClearance: { top: 70, right: 70, bottom: 70, left: 70 },
    description: '110cm diameter circular dining table.',
  },

  // Workspace
  {
    type: 'desk-study',
    category: 'workspace',
    name: 'Work Desk',
    width: 120,
    depth: 60,
    defaultClearance: { top: 0, right: 20, bottom: 80, left: 20 },
    description: 'Standard home office desk with ergonomic chair space.',
  },
  {
    type: 'desk-executive',
    category: 'workspace',
    name: 'Executive Desk',
    width: 160,
    depth: 80,
    defaultClearance: { top: 0, right: 30, bottom: 90, left: 30 },
    description: 'Spacious desk with side drawer clearance.',
  },

  // Storage
  {
    type: 'wardrobe-2door',
    category: 'storage',
    name: '2-Door Wardrobe',
    width: 100,
    depth: 60,
    defaultClearance: { top: 0, right: 10, bottom: 65, left: 10 },
    description: 'Built-in or freestanding closet with 65cm door swing.',
  },
  {
    type: 'wardrobe-3door',
    category: 'storage',
    name: '3-Door Wardrobe',
    width: 150,
    depth: 60,
    defaultClearance: { top: 0, right: 10, bottom: 65, left: 10 },
    description: 'Master bedroom triple-door wardrobe.',
  },

  // Kitchen
  {
    type: 'kitchen-sink',
    category: 'kitchen',
    name: 'Kitchen Sink Counter',
    width: 120,
    depth: 60,
    defaultClearance: { top: 0, right: 0, bottom: 90, left: 0 },
    description: 'Standard 60cm deep base counter with dual stainless basin.',
  },
  {
    type: 'kitchen-cooktop',
    category: 'kitchen',
    name: 'Cooktop Counter',
    width: 120,
    depth: 60,
    defaultClearance: { top: 0, right: 0, bottom: 90, left: 0 },
    description: 'Countertop with 4-burner induction hob.',
  },
  {
    type: 'kitchen-island',
    category: 'kitchen',
    name: 'Kitchen Island',
    width: 160,
    depth: 90,
    defaultClearance: { top: 90, right: 90, bottom: 90, left: 90 },
    description: 'Freestanding preparation island with 90cm passage.',
  },
  {
    type: 'kitchen-fridge',
    category: 'kitchen',
    name: 'Refrigerator',
    width: 70,
    depth: 70,
    defaultClearance: { top: 5, right: 10, bottom: 80, left: 10 },
    description: 'Upright refrigerator with front door opening zone.',
  },

  // Bathroom
  {
    type: 'bath-toilet',
    category: 'bathroom',
    name: 'Water Closet / Toilet',
    width: 45,
    depth: 70,
    defaultClearance: { top: 0, right: 25, bottom: 60, left: 25 },
    description: 'Wall-hung or floor toilet with code clearance.',
  },
  {
    type: 'bath-vanity',
    category: 'bathroom',
    name: 'Bathroom Vanity',
    width: 80,
    depth: 50,
    defaultClearance: { top: 0, right: 10, bottom: 70, left: 10 },
    description: 'Vanity sink with mirror and cabinet space.',
  },
  {
    type: 'bath-shower',
    category: 'bathroom',
    name: 'Walk-in Shower',
    width: 90,
    depth: 90,
    defaultClearance: { top: 0, right: 0, bottom: 60, left: 0 },
    description: 'Glass-enclosed 90x90cm shower stall with drain.',
  },
  {
    type: 'bath-tub',
    category: 'bathroom',
    name: 'Bathtub',
    width: 170,
    depth: 75,
    defaultClearance: { top: 0, right: 0, bottom: 60, left: 0 },
    description: 'Standard soaking tub with 60cm step-out area.',
  },
];
