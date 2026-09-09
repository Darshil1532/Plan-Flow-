import { jsPDF } from 'jspdf';
import { ProjectData, DEFAULT_DIMENSION_STYLE } from '../types';
import { dist, formatMeasurement } from './geometry';

function hexToRgb(hex?: string): [number, number, number] {
  if (!hex || !hex.startsWith('#')) return [180, 83, 9];
  const c = hex.replace('#', '');
  if (c.length === 3) {
    return [parseInt(c[0] + c[0], 16), parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16)];
  }
  if (c.length >= 6) {
    return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  }
  return [180, 83, 9];
}

export interface PDFExportOptions {
  paperSize: 'a4' | 'a3';
  orientation: 'landscape' | 'portrait';
  projectName: string;
  clientName: string;
  sheetNumber: string;
  date: string;
  scaleText: string;
  includeDimensions: boolean;
  includeFurniture: boolean;
  includeRoomTags: boolean;
}

export function exportFloorPlanToPDF(project: ProjectData, options: PDFExportOptions) {
  const isLandscape = options.orientation === 'landscape';
  const doc = new jsPDF({
    orientation: options.orientation,
    unit: 'mm',
    format: options.paperSize,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Margins
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  const contentHeight = pageHeight - margin * 2;

  // 1. Draw Architectural Sheet Border
  doc.setDrawColor(30, 30, 30);
  doc.setLineWidth(0.6);
  doc.rect(margin, margin, contentWidth, contentHeight);

  // Inner thin border
  doc.setLineWidth(0.2);
  doc.rect(margin + 2, margin + 2, contentWidth - 4, contentHeight - 4);

  // 2. Compute Bounding Box of Plan to Auto-Fit on Sheet
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const w of project.walls) {
    minX = Math.min(minX, w.start.x, w.end.x);
    minY = Math.min(minY, w.start.y, w.end.y);
    maxX = Math.max(maxX, w.start.x, w.end.x);
    maxY = Math.max(maxY, w.start.y, w.end.y);
  }

  if (!isFinite(minX)) {
    minX = 0; minY = 0; maxX = 1000; maxY = 800;
  }

  // Padding around floor plan in cm
  const pad = 80;
  const planW = (maxX - minX) + pad * 2;
  const planH = (maxY - minY) + pad * 2;

  // Printable drawing area (leaving space for title block at bottom right)
  const drawAreaW = contentWidth - 10;
  const drawAreaH = contentHeight - 40;

  const scaleFactor = Math.min(drawAreaW / planW, drawAreaH / planH);

  // Function to project world cm coordinates to PDF mm coordinates
  const projectX = (wx: number) => {
    return margin + 5 + (drawAreaW - planW * scaleFactor) / 2 + (wx - minX + pad) * scaleFactor;
  };
  const projectY = (wy: number) => {
    return margin + 5 + (drawAreaH - planH * scaleFactor) / 2 + (wy - minY + pad) * scaleFactor;
  };

  // 3. Draw North Arrow (Top Right)
  const naX = pageWidth - margin - 22;
  const naY = margin + 18;
  doc.setDrawColor(40, 40, 40);
  doc.setLineWidth(0.3);
  doc.circle(naX, naY, 7);
  doc.setFillColor(30, 30, 30);
  // Arrow triangle pointing up
  doc.triangle(naX, naY - 6.5, naX - 3.5, naY + 2, naX, naY - 0.5, 'FD');
  doc.triangle(naX, naY - 6.5, naX + 3.5, naY + 2, naX, naY - 0.5, 'S');
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text('N', naX - 1.2, naY - 8);

  // 4. Draw Graphic Scale Bar (Bottom Left)
  const sbX = margin + 6;
  const sbY = pageHeight - margin - 10;
  const oneMeterMm = 100 * scaleFactor;
  doc.setDrawColor(40, 40, 40);
  doc.setLineWidth(0.4);
  // 0 to 1m filled, 1m to 2m stroke, 2m to 5m
  const barH = 1.6;
  doc.setFillColor(30, 30, 30);
  doc.rect(sbX, sbY, oneMeterMm, barH, 'FD');
  doc.rect(sbX + oneMeterMm, sbY, oneMeterMm, barH, 'S');
  doc.rect(sbX + oneMeterMm * 2, sbY, oneMeterMm * 2, barH, 'S');
  doc.setFontSize(6);
  doc.setFont('helvetica', 'normal');
  doc.text('0', sbX - 0.8, sbY - 1.5);
  doc.text('1m', sbX + oneMeterMm - 1.5, sbY - 1.5);
  doc.text('2m', sbX + oneMeterMm * 2 - 1.5, sbY - 1.5);
  doc.text('4m', sbX + oneMeterMm * 4 - 1.5, sbY - 1.5);
  doc.text(`SCALE: ${options.scaleText}`, sbX, sbY + 5.5);

  // 5. Draw Furniture (Thin Pen Line 0.2mm)
  if (options.includeFurniture) {
    doc.setDrawColor(100, 95, 90);
    doc.setLineWidth(0.2);
    for (const item of project.furniture) {
      const cx = projectX(item.position.x);
      const cy = projectY(item.position.y);
      const w = item.width * scaleFactor;
      const h = item.depth * scaleFactor;

      // Draw bounding box
      doc.rect(cx - w / 2, cy - h / 2, w, h);

      // Inner architectural detail line
      if (w > 6 && h > 6) {
        doc.setLineWidth(0.15);
        doc.rect(cx - w / 2 + 0.8, cy - h / 2 + 0.8, w - 1.6, h - 1.6);
      }

      // Small item label
      if (w > 12) {
        doc.setFontSize(5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(80, 80, 80);
        doc.text(item.name, cx, cy + 1, { align: 'center' });
      }
    }
  }

  // 6. Draw Walls (Heavy Architectural Linework 0.7mm)
  doc.setDrawColor(20, 20, 20);
  doc.setFillColor(40, 40, 40);
  doc.setLineWidth(0.7);

  for (const wall of project.walls) {
    const x1 = projectX(wall.start.x);
    const y1 = projectY(wall.start.y);
    const x2 = projectX(wall.end.x);
    const y2 = projectY(wall.end.y);

    // Draw main wall line
    doc.line(x1, y1, x2, y2);
  }

  // 7. Draw Openings (Doors and Windows)
  for (const op of project.openings) {
    const cx = projectX(op.position.x);
    const cy = projectY(op.position.y);
    const opW = op.width * scaleFactor;

    if (op.type.startsWith('door')) {
      // Door opening gap & swing
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(1.2);
      // clear background
      doc.line(cx - opW / 2, cy, cx + opW / 2, cy);

      // Draw door leaf line
      doc.setDrawColor(30, 30, 30);
      doc.setLineWidth(0.35);
      doc.line(cx - opW / 2, cy, cx - opW / 2, cy - opW);

      // Draw door swing arc
      doc.setLineWidth(0.2);
      doc.setDrawColor(120, 115, 110);
      // approximate quarter circle with curve or lines
      doc.lines([
        [opW * 0.4, -opW * 0.1],
        [opW * 0.7, -opW * 0.4],
        [opW, -opW],
      ], cx - opW / 2, cy);
    } else {
      // Window opening: clear wall line, draw double glass line
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(1.2);
      doc.line(cx - opW / 2, cy, cx + opW / 2, cy);

      doc.setDrawColor(40, 40, 40);
      doc.setLineWidth(0.25);
      doc.line(cx - opW / 2, cy - 0.5, cx + opW / 2, cy - 0.5);
      doc.line(cx - opW / 2, cy + 0.5, cx + opW / 2, cy + 0.5);
      // End jambs
      doc.line(cx - opW / 2, cy - 1.2, cx - opW / 2, cy + 1.2);
      doc.line(cx + opW / 2, cy - 1.2, cx + opW / 2, cy + 1.2);
    }
  }

  // 8. Draw Dimension Strings
  if (options.includeDimensions) {
    const defaultStyle = project.dimensionStyle || DEFAULT_DIMENSION_STYLE;

    for (const dim of project.dimensions) {
      const p1x = projectX(dim.p1.x);
      const p1y = projectY(dim.p1.y);
      const p2x = projectX(dim.p2.x);
      const p2y = projectY(dim.p2.y);

      const d = dist(dim.p1, dim.p2);
      const label = dim.customLabel || formatMeasurement(d, project.units);

      const lineColorHex = dim.lineColor || defaultStyle.lineColor;
      const textColorHex = dim.textColor || defaultStyle.textColor;
      const lineThicknessMm = Math.max(0.12, (dim.lineThickness ?? defaultStyle.lineThickness) * 0.16);
      const fontSizePt = Math.max(5.5, (dim.textSize ?? defaultStyle.textSize) * 0.72);

      const [lr, lg, lb] = hexToRgb(lineColorHex);
      const [tr, tg, tb] = hexToRgb(textColorHex);

      doc.setDrawColor(lr, lg, lb);
      doc.setTextColor(tr, tg, tb);
      doc.setLineWidth(lineThicknessMm);

      const offY = dim.offset * scaleFactor;

      // Draw main dimension line
      doc.line(p1x, p1y + offY, p2x, p2y + offY);

      // Witness lines
      const ext = (dim.offset >= 0 ? 2.5 : -2.5) * scaleFactor;
      doc.line(p1x, p1y, p1x, p1y + offY + ext);
      doc.line(p2x, p2y, p2x, p2y + offY + ext);

      // 45° architectural slash ticks
      const tick = 1.0;
      doc.line(p1x - tick, p1y + offY + tick, p1x + tick, p1y + offY - tick);
      doc.line(p2x - tick, p2y + offY + tick, p2x + tick, p2y + offY - tick);

      // Text label
      const midX = (p1x + p2x) / 2;
      const midY = (p1y + p2y) / 2 + offY - 0.8;
      doc.setFontSize(fontSizePt);
      doc.setFont('helvetica', 'bold');
      doc.text(label, midX, midY, { align: 'center' });
    }
  }

  // 9. Draw Room Tags & Area Reporting
  if (options.includeRoomTags) {
    for (const room of project.rooms) {
      const rx = projectX(room.position.x);
      const ry = projectY(room.position.y);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      doc.text(room.name.toUpperCase(), rx, ry - 1, { align: 'center' });

      if (room.areaSqMeters) {
        doc.setFontSize(6);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(90, 85, 80);
        doc.text(`${room.areaSqMeters.toFixed(1)} m²`, rx, ry + 2.5, { align: 'center' });
      }
    }
  }

  // 10. Title Block (Bottom Right Corner)
  const tbW = 90;
  const tbH = 26;
  const tbX = pageWidth - margin - tbW - 2;
  const tbY = pageHeight - margin - tbH - 2;

  // Title block box & grid
  doc.setDrawColor(40, 40, 40);
  doc.setLineWidth(0.4);
  doc.setFillColor(252, 252, 250);
  doc.rect(tbX, tbY, tbW, tbH, 'FD');

  // Horizontal divisions
  doc.line(tbX, tbY + 9, tbX + tbW, tbY + 9);
  doc.line(tbX, tbY + 18, tbX + tbW, tbY + 18);

  // Vertical divisions in middle row
  doc.line(tbX + 45, tbY + 9, tbX + 45, tbY + 18);
  doc.line(tbX + 68, tbY + 9, tbX + 68, tbY + 18);

  // Content
  // Row 1: Project Name
  doc.setFontSize(5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(110, 105, 100);
  doc.text('PROJECT TITLE', tbX + 2.5, tbY + 3.5);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 20, 20);
  doc.text(options.projectName || project.name, tbX + 2.5, tbY + 7.5);

  // Row 2: Client & Date & Scale
  doc.setFontSize(4.5);
  doc.setTextColor(110, 105, 100);
  doc.text('CLIENT', tbX + 2.5, tbY + 12);
  doc.setFontSize(6);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 20, 20);
  doc.text(options.clientName || 'Private Client', tbX + 2.5, tbY + 16);

  doc.setFontSize(4.5);
  doc.setTextColor(110, 105, 100);
  doc.text('DATE', tbX + 47, tbY + 12);
  doc.setFontSize(6);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 20, 20);
  doc.text(options.date || new Date().toISOString().split('T')[0], tbX + 47, tbY + 16);

  doc.setFontSize(4.5);
  doc.setTextColor(110, 105, 100);
  doc.text('SCALE', tbX + 70, tbY + 12);
  doc.setFontSize(6);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 20, 20);
  doc.text(options.scaleText || project.scale, tbX + 70, tbY + 16);

  // Row 3: Sheet Number & Application Attribution
  doc.setFontSize(4.5);
  doc.setTextColor(110, 105, 100);
  doc.text('DRAWING TITLE & SHEET', tbX + 2.5, tbY + 21);
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 20, 20);
  doc.text('FLOOR PLAN - 2D ARCHITECTURAL LAYOUT', tbX + 2.5, tbY + 24.5);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  doc.text(options.sheetNumber || 'A-101', tbX + tbW - 14, tbY + 24.5);

  // Save/Download
  const filename = `${(options.projectName || 'floor-plan').toLowerCase().replace(/\s+/g, '_')}_A101.pdf`;
  doc.save(filename);
}
