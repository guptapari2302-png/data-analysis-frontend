import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Hash,
  Type,
  Calendar,
  ToggleLeft,
  AlertTriangle,
  Copy,
  HardDrive,
  Layers,
  Sparkles,
  ArrowRight,
  UploadCloud,
  CheckCircle2,
  Table,
  Filter
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { DataTable } from '../components/tables/DataTable';

export const DataOverview = () => {
  const navigate = useNavigate();
  const { datasetSummary, datasetPreview, activeDatasetId } = useDataset();
  const [selectedColumn, setSelectedColumn] = useState(null);
  const [columnFilter, setColumnFilter] = useState('all'); // all, numeric, categorical, missing

  if (!activeDatasetId || !datasetSummary) {
    return (
      <div className="max-w-md mx-auto my-16 text-center space-y-4 p-8 rounded-3xl bg-white border border-slate-200 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <UploadCloud className="w-7 h-7" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-800">No Dataset Uploaded</h3>
          <p className="text-xs text-slate-500 mt-1">
            Please upload or choose a sample dataset on the Data Insertion page to view its structure and column profile.
          </p>
        </div>
        <button
          onClick={() => navigate('/')}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs shadow-md shadow-blue-500/20 transition-all"
        >
          Go to Data Insertion
        </button>
      </div>
    );
  }

  const {
    filename,
    row_count,
    column_count,
    numerical_columns,
    categorical_columns,
    datetime_columns,
    boolean_columns,
    total_cells,
    total_missing_cells,
    missing_cells_percentage,
    duplicate_rows_count,
    duplicate_rows_percentage,
    memory_usage_formatted,
    columns_profile,
    file_format,
  } = datasetSummary;

  const filteredColumns = columns_profile.filter((col) => {
    if (columnFilter === 'numeric') return col.inferred_type === 'numeric';
    if (columnFilter === 'categorical') return col.inferred_type === 'categorical' || col.inferred_type === 'text';
    if (columnFilter === 'missing') return col.missing_count > 0;
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Info Banner */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">{filename}</h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
              {file_format}
            </span>
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Active Session
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Structural health, memory footprint, column type distributions, and statistical profiling.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/cleaning')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Proceed to Data Cleaning</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Rows</span>
          <p className="text-xl font-extrabold text-slate-900 mt-1 font-mono">
            {row_count?.toLocaleString()}
          </p>
          <span className="text-[10px] text-slate-500">Records in dataset</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Columns</span>
          <p className="text-xl font-extrabold text-slate-900 mt-1 font-mono">
            {column_count}
          </p>
          <span className="text-[10px] text-slate-500">Dimensions</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Missing Cells</span>
          <p className={`text-xl font-extrabold mt-1 font-mono ${total_missing_cells > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
            {missing_cells_percentage}%
          </p>
          <span className="text-[10px] text-slate-500">{total_missing_cells} cells null</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Duplicate Rows</span>
          <p className={`text-xl font-extrabold mt-1 font-mono ${duplicate_rows_count > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {duplicate_rows_count}
          </p>
          <span className="text-[10px] text-slate-500">{duplicate_rows_percentage}% duplicates</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Memory Usage</span>
          <p className="text-xl font-extrabold text-slate-900 mt-1 font-mono">
            {memory_usage_formatted}
          </p>
          <span className="text-[10px] text-slate-500">In RAM</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Types Breakdown</span>
          <div className="flex items-center gap-1.5 mt-2 text-[10px] font-bold">
            <span className="text-blue-600">{numerical_columns.length} Num</span>
            <span>•</span>
            <span className="text-amber-600">{categorical_columns.length} Cat</span>
            <span>•</span>
            <span className="text-purple-600">{datetime_columns.length} Date</span>
          </div>
        </div>
      </div>

      {/* Column Profiling Section */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              Column Profiling & Health Directory
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any column to view comprehensive descriptive statistics and distribution frequencies.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-medium">
            <button
              onClick={() => setColumnFilter('all')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                columnFilter === 'all' ? 'bg-white shadow-2xs text-slate-900 font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({columns_profile.length})
            </button>
            <button
              onClick={() => setColumnFilter('numeric')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                columnFilter === 'numeric' ? 'bg-white shadow-2xs text-blue-600 font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Numeric ({numerical_columns.length})
            </button>
            <button
              onClick={() => setColumnFilter('categorical')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                columnFilter === 'categorical' ? 'bg-white shadow-2xs text-amber-600 font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Categorical ({categorical_columns.length})
            </button>
            <button
              onClick={() => setColumnFilter('missing')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                columnFilter === 'missing' ? 'bg-white shadow-2xs text-rose-600 font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Has Missing ({columns_profile.filter(c => c.missing_count > 0).length})
            </button>
          </div>
        </div>

        {/* Column Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredColumns.map((col) => {
            const isSelected = selectedColumn?.name === col.name;
            const isNumeric = col.inferred_type === 'numeric';

            return (
              <div
                key={col.name}
                onClick={() => setSelectedColumn(isSelected ? null : col)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50/20 shadow-sm'
                    : 'border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-2xs'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2 truncate">
                    {col.inferred_type === 'numeric' && <Hash className="w-4 h-4 text-blue-500 shrink-0" />}
                    {col.inferred_type === 'categorical' && <Type className="w-4 h-4 text-amber-500 shrink-0" />}
                    {col.inferred_type === 'datetime' && <Calendar className="w-4 h-4 text-purple-500 shrink-0" />}
                    {col.inferred_type === 'boolean' && <ToggleLeft className="w-4 h-4 text-emerald-500 shrink-0" />}
                    <h4 className="text-xs font-bold text-slate-800 truncate" title={col.name}>
                      {col.name}
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                    {col.dtype}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 text-[11px] text-slate-500 border-t border-slate-100 pt-2 font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans">Unique</span>
                    <strong className="text-slate-800">{col.unique_count}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans">Missing</span>
                    <strong className={col.missing_count > 0 ? 'text-amber-600' : 'text-slate-800'}>
                      {col.missing_percentage}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans">
                      {isNumeric ? 'Mean' : 'Mode'}
                    </span>
                    <strong className="text-slate-800 truncate block">
                      {isNumeric ? col.mean ?? 'N/A' : col.most_frequent ?? 'N/A'}
                    </strong>
                  </div>
                </div>

                {/* Expanded Detailed Column View */}
                {isSelected && (
                  <div className="mt-3 pt-3 border-t border-blue-200/60 text-xs space-y-2 animate-in fade-in duration-200">
                    {isNumeric ? (
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-white p-2.5 rounded-xl border border-slate-100">
                        <div>Min: <strong className="text-slate-800">{col.min}</strong></div>
                        <div>Max: <strong className="text-slate-800">{col.max}</strong></div>
                        <div>Median: <strong className="text-slate-800">{col.median}</strong></div>
                        <div>Std: <strong className="text-slate-800">{col.std}</strong></div>
                        <div>Skewness: <strong className="text-slate-800">{col.skewness ?? 'N/A'}</strong></div>
                        <div>Kurtosis: <strong className="text-slate-800">{col.kurtosis ?? 'N/A'}</strong></div>
                      </div>
                    ) : (
                      <div className="space-y-1.5 bg-white p-2.5 rounded-xl border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Top Frequencies
                        </span>
                        {col.top_categories?.slice(0, 4).map((cat, i) => (
                          <div key={i} className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-700 truncate font-mono">{cat.label}</span>
                            <span className="text-slate-400 font-mono text-[10px]">
                              {cat.count} ({cat.percentage}%)
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
