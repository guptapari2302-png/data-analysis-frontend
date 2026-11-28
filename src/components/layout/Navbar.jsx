import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Database,
  ChevronDown,
  Sparkles,
  RefreshCw,
  PlusCircle,
  FileSpreadsheet
} from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';

const routeTitles = {
  '/': 'Data Insertion Workspace',
  '/overview': 'Data Overview & Profiling',
  '/cleaning': 'Interactive Data Cleaning',
  '/eda': 'Exploratory Data Analysis',
  '/hypothesis': 'Hypothesis Generation & Statistical Testing',
  '/features': 'Feature Engineering & Preprocessing',
  '/model-selection': 'Intelligent Model Selection',
  '/model-training': 'Interactive Model Training',
  '/model-evaluation': 'Model Evaluation & Testing',
  '/ai-assistant': 'Gemini AI Data Assistant',
  '/reports': 'PDF Reports & Dataset Exports',
  '/settings': 'System Settings & API Keys',
};

export const Navbar = ({ isCollapsed }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    activeDatasetId,
    datasetSummary,
    datasetsList,
    setActiveDataset,
    refreshActiveDataset,
    isLoading,
  } = useDataset();

  const currentTitle = routeTitles[location.pathname] || 'Workspace';

  return (
    <header
      className={`fixed top-0 right-0 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 z-30 transition-all duration-300 flex items-center justify-between px-6 ${
        isCollapsed ? 'left-20' : 'left-64'
      }`}
    >
      {/* Breadcrumb / Title */}
      <div className="flex items-center gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
            <span>Workspace</span>
            <span>/</span>
            <span className="text-blue-600 font-semibold">{currentTitle}</span>
          </div>
          <h1 className="text-base font-bold text-slate-900 tracking-tight">{currentTitle}</h1>
        </div>
      </div>

      {/* Header Actions & Dataset Switcher */}
      <div className="flex items-center gap-3">
        {/* Dataset Switcher Dropdown */}
        {datasetsList.length > 0 && (
          <div className="relative flex items-center">
            <div className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200/70 transition-colors px-3 py-1.5 rounded-xl border border-slate-200/80 text-xs font-medium text-slate-700">
              <FileSpreadsheet className="w-4 h-4 text-blue-600" />
              <select
                value={activeDatasetId || ''}
                onChange={(e) => {
                  const id = e.target.value;
                  if (id) {
                    setActiveDataset(id);
                  }
                }}
                className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none cursor-pointer pr-2"
              >
                {datasetsList.map((ds) => (
                  <option key={ds.dataset_id} value={ds.dataset_id}>
                    {ds.filename} ({ds.row_count?.toLocaleString()} rows)
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Upload Another Dataset Quick Button */}
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-blue-400 bg-white text-xs font-medium text-slate-700 hover:text-blue-600 shadow-2xs hover:shadow-xs transition-all"
        >
          <PlusCircle className="w-4 h-4 text-blue-600" />
          <span>New Dataset</span>
        </button>

        {/* Refresh Active Dataset Button */}
        {activeDatasetId && (
          <button
            onClick={() => refreshActiveDataset()}
            disabled={isLoading}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-blue-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
            title="Refresh current dataset statistics"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        )}

        {/* Gemini AI Status Pill */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200/80 text-[11px] font-medium text-violet-700">
          <Sparkles className="w-3.5 h-3.5 text-violet-600" />
          <span>Gemini 2.5 Flash</span>
        </div>
      </div>
    </header>
  );
};
