import { ProjectData } from '../types';

export interface ProjectExportMetadata {
  exportedAt: string;
  application: string;
  appVersion: string;
  author?: string;
  client?: string;
  revision: number;
  scale: string;
  units: string;
  metrics: {
    totalWalls: number;
    totalOpenings: number;
    totalFurniture: number;
  };
}

export interface EnrichedProjectExport extends ProjectData {
  metadata: ProjectExportMetadata;
}

/**
 * Calculates summary metrics for project elements.
 */
export function calculateProjectMetrics(project: ProjectData) {
  return {
    totalWalls: project.walls?.length || 0,
    totalOpenings: project.openings?.length || 0,
    totalFurniture: project.furniture?.length || 0,
  };
}

/**
 * Enriches project schema with standardized architectural CAD metadata.
 */
export function enrichProjectWithMetadata(
  project: ProjectData,
  author = 'PlanFlow Designer',
  revision = 1
): EnrichedProjectExport {
  return {
    ...project,
    metadata: {
      exportedAt: new Date().toISOString(),
      application: 'PlanFlow Architectural Suite',
      appVersion: '1.0.0',
      author,
      revision,
      scale: project.scale || '1:50',
      units: project.units || 'metric',
      metrics: calculateProjectMetrics(project),
    },
  };
}

/**
 * Serializes and triggers browser download of the enriched project JSON.
 */
export function exportProjectToJSON(project: ProjectData, author?: string) {
  const enriched = enrichProjectWithMetadata(project, author);
  const json = JSON.stringify(enriched, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const safeName = (project.name || 'planflow_project')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_');
  const timestamp = new Date().toISOString().slice(0, 10);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}_${timestamp}_cad.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Parses and validates an uploaded project JSON file.
 */
export function importProjectFromJSON(file: File): Promise<ProjectData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.walls && Array.isArray(data.walls)) {
          resolve(data as ProjectData);
        } else {
          reject(new Error('Invalid project file structure: missing walls array.'));
        }
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

/**
 * Saves a quick recovery snapshot in browser local storage.
 */
export function saveProjectSnapshot(project: ProjectData): boolean {
  try {
    const snapshotKey = `planflow_snapshot_${project.name || 'default'}`;
    const payload = JSON.stringify(enrichProjectWithMetadata(project));
    localStorage.setItem(snapshotKey, payload);
    localStorage.setItem('planflow_last_autosave', new Date().toISOString());
    return true;
  } catch (e) {
    console.warn('Failed to save project snapshot to local storage', e);
    return false;
  }
}

/**
 * Retrieves the most recent project snapshot from local storage.
 */
export function loadProjectSnapshot(projectName = 'default'): ProjectData | null {
  try {
    const snapshotKey = `planflow_snapshot_${projectName}`;
    const item = localStorage.getItem(snapshotKey);
    return item ? JSON.parse(item) : null;
  } catch {
    return null;
  }
}

/**
 * Exports an SVG element to a standalone vector SVG file download.
 */
export function exportToSVG(svgElement: SVGSVGElement, filename: string) {
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgElement);
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}
