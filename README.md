# PlanFlow 📐

> An intelligent, interactive 2D architectural modeling and floor planning suite built with modern web technologies.

[![React](https://img.shields.io/badge/React-19-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF.svg)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38B2AC.svg)](https://tailwindcss.com/)

---

## 🚀 Overview

**PlanFlow** empowers architects, interior designers, and homeowners to design, visualize, and optimize floor plans with precision and ease. Combining a high-performance 2D canvas with automated geometry calculations and AI-assisted layout recommendations, PlanFlow streamlines the transition from concept to blueprint.

---

## ✨ Key Features

### 1. 🏗️ Precision 2D CAD Canvas
- **Wall & Partition Drawing:** Dynamic wall construction with thickness, continuous snapping, and angle constraints (45°, 90°).
- **Architectural Openings:** Intelligent wall cutting for single/double doors, sliding doors, and multi-pane windows.
- **Rulers & Grid Snapping:** Configurable imperial and metric grids, dynamic canvas rulers, and coordinate readouts.

### 2. 🛋️ Furniture & Asset Catalog
- Extensive library of scalable 2D furniture assets categorized by room (Living Room, Bedroom, Kitchen, Office, Bathroom).
- Direct drag-and-drop placement with rotation, scaling, and collision avoidance guides.

### 3. 📐 Advanced Geometry & Dimensioning
- **Real-Time Area Estimation:** Automatic room boundary detection and square footage / square meter calculations.
- **Dynamic Dimension Lines:** Dimension readouts that auto-update as walls are repositioned.
- **Snapping Engine:** Point-to-point, midpoint, and collinear alignment guides.

### 4. 📑 Layer & State Management
- Full multi-layer organization (Walls, Openings, Furniture, Annotations, Dimensions).
- Robust undo/redo history stack preserving complete project states.

### 5. 🖨️ Professional Export Options
- **Vector PDF Blueprints:** Export architectural sheets complete with title blocks, project metadata, and scale ratios via `jspdf`.
- **High-Resolution Raster:** Export PNG images for client presentations and quick sharing.

### 6. 🤖 AI Architectural Assistant
- Integrated Gemini API powering contextual layout feedback, ergonomics analysis, and space optimization tips.

---

## 🛠️ Tech Stack

- **Frontend Framework:** [React 19](https://react.dev/)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Build Tool:** [Vite 6](https://vitejs.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Animations:** [Motion](https://motion.dev/)
- **Export Engine:** [jsPDF](https://github.com/parallax/jsPDF)
- **AI Integration:** Google GenAI SDK (`@google/genai`)

---

## 🏁 Getting Started

### Prerequisites
- Node.js (v18.0.0 or higher) or Bun
- npm or bun package manager

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Darshil1532/Plan-Flow-.git
   cd Plan-Flow-
   ```

2. **Install dependencies:**
   ```bash
   npm install
   # or with bun
   bun install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Add your Gemini API key:
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

4. **Launch Development Server:**
   ```bash
   npm run dev
   # or with bun
   bun dev
   ```
   The application will be accessible at `http://localhost:3000`.

---

## 📂 Project Architecture

```
Plan-Flow-/
├── public/                 # Static assets and icons
├── src/
│   ├── components/         # Modular UI & Canvas components
│   │   ├── ArchitecturalSymbols.tsx # Symbol rendering engine
│   │   ├── Canvas2D.tsx             # Interactive 2D drawing viewport
│   │   ├── CanvasRulers.tsx         # Responsive edge rulers
│   │   ├── ExportModal.tsx          # Export configuration modal
│   │   ├── FurnitureDrawer.tsx      # Expandable asset drawer
│   │   ├── LayerManager.tsx         # Visibility & lock manager
│   │   ├── LeftSidebar.tsx          # Tool selection & presets
│   │   ├── PropertiesPanel.tsx      # Object inspector & styling
│   │   ├── RightSidebar.tsx         # AI inspector & layer tree
│   │   ├── StatusBar.tsx            # Zoom, grid, and coordinate status
│   │   ├── Toolbar.tsx              # Quick action shortcuts
│   │   └── TopNav.tsx               # Project navigation & export actions
│   ├── utils/              # Computational geometry and export utilities
│   │   ├── exportUtils.ts           # State serialization & file export
│   │   ├── furnitureCatalog.ts      # Asset schemas & presets
│   │   ├── geometry.ts              # Mathematical collision & intersections
│   │   ├── geometryEngine.ts        # CAD polygon triangulation & snapping
│   │   └── pdfExport.ts             # PDF document generator
│   ├── types.ts            # Core TypeScript interfaces
│   ├── App.tsx             # Main canvas application controller
│   └── main.tsx            # React application entry point
├── package.json            # Project manifest
└── vite.config.ts          # Vite configuration
```

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.
