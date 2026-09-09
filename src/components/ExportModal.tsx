import React, { useState } from 'react';
import { X, FileDown, FileCode, CheckCircle2, Sliders, Layers } from 'lucide-react';
import { ProjectData } from '../types';
import { exportFloorPlanToPDF, PDFExportOptions } from '../utils/pdfExport';
import { exportToSVG } from '../utils/exportUtils';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProjectData;
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, project }) => {
  const [paperSize, setPaperSize] = useState<'a4' | 'a3'>('a4');
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [projectName, setProjectName] = useState(project.name || 'Floor Plan Layout');
  const [clientName, setClientName] = useState('Private Client');
  const [sheetNumber, setSheetNumber] = useState('A-101');
  const [scaleText, setScaleText] = useState(project.scale || '1:50');
  const [includeDimensions, setIncludeDimensions] = useState(true);
  const [includeFurniture, setIncludeFurniture] = useState(true);
  const [includeRoomTags, setIncludeRoomTags] = useState(true);

  if (!isOpen) return null;

  const handleExportPDF = () => {
    const options: PDFExportOptions = {
      paperSize,
      orientation,
      projectName,
      clientName,
      sheetNumber,
      date: new Date().toISOString().split('T')[0],
      scaleText,
      includeDimensions,
      includeFurniture,
      includeRoomTags,
    };
    exportFloorPlanToPDF(project, options);
    onClose();
  };

  const handleExportSVG = () => {
    const svgEl = document.getElementById('cad-main-svg') as unknown as SVGSVGElement;
    if (svgEl) {
      exportToSVG(svgEl, `${projectName.toLowerCase().replace(/\s+/g, '_')}_vector`);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-stone-300 overflow-hidden font-sans">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
          <div>
            <h2 className="text-base font-bold text-stone-900">
              Export Architectural Drawing
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Generate presentation-grade 2D architectural sheets with title block
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
          {/* Paper Size & Orientation */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-stone-500 font-medium block mb-1">Sheet Format</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['a4', 'a3'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPaperSize(sz)}
                    className={`py-2 text-center rounded-lg font-mono-cad font-bold uppercase transition-colors border ${
                      paperSize === sz
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {sz.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-stone-500 font-medium block mb-1">Orientation</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['landscape', 'portrait'] as const).map((ori) => (
                  <button
                    key={ori}
                    type="button"
                    onClick={() => setOrientation(ori)}
                    className={`py-2 text-center rounded-lg font-medium capitalize transition-colors border ${
                      orientation === ori
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {ori}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Title Block Parameters */}
          <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
            <span className="font-bold text-stone-800 uppercase tracking-wider font-mono-cad text-[11px] block">
              Title Block Information
            </span>

            <div>
              <label className="text-stone-500 font-medium block mb-1">Project Name</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg font-medium focus:outline-none focus:border-stone-800"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-stone-500 font-medium block mb-1">Client</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg font-medium focus:outline-none focus:border-stone-800"
                />
              </div>

              <div>
                <label className="text-stone-500 font-medium block mb-1">Scale</label>
                <input
                  type="text"
                  value={scaleText}
                  onChange={(e) => setScaleText(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg font-mono-cad font-semibold focus:outline-none focus:border-stone-800"
                />
              </div>

              <div>
                <label className="text-stone-500 font-medium block mb-1">Sheet No.</label>
                <input
                  type="text"
                  value={sheetNumber}
                  onChange={(e) => setSheetNumber(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg font-mono-cad font-semibold focus:outline-none focus:border-stone-800"
                />
              </div>
            </div>
          </div>

          {/* Layer inclusion toggles */}
          <div className="space-y-2">
            <span className="text-stone-500 font-medium block">Drawing Layers to Include</span>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex items-center gap-2 p-2 rounded-lg bg-stone-50 border border-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDimensions}
                  onChange={(e) => setIncludeDimensions(e.target.checked)}
                  className="accent-amber-600 rounded"
                />
                <span className="text-stone-800 font-medium">Dimensions</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded-lg bg-stone-50 border border-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFurniture}
                  onChange={(e) => setIncludeFurniture(e.target.checked)}
                  className="accent-amber-600 rounded"
                />
                <span className="text-stone-800 font-medium">Furniture</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded-lg bg-stone-50 border border-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeRoomTags}
                  onChange={(e) => setIncludeRoomTags(e.target.checked)}
                  className="accent-amber-600 rounded"
                />
                <span className="text-stone-800 font-medium">Room Tags</span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer with Actions */}
        <div className="px-6 py-4 border-t border-stone-200 bg-stone-50 flex items-center justify-between">
          <button
            onClick={handleExportSVG}
            className="flex items-center gap-1.5 px-3 py-2 text-stone-700 hover:bg-stone-200/80 rounded-xl font-medium border border-stone-300 text-xs transition-colors"
          >
            <FileCode className="w-4 h-4" />
            <span>Export SVG (Vector)</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-stone-600 hover:bg-stone-200/60 rounded-xl font-medium text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleExportPDF}
              className="flex items-center gap-2 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-amber-400 font-bold rounded-xl text-xs shadow-md transition-colors"
            >
              <FileDown className="w-4 h-4" />
              <span>Download PDF Blueprint</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
