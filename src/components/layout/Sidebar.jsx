import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  UploadCloud,
  LayoutDashboard,
  Sparkles,
  BarChart3,
  FlaskConical,
  Wand2,
  Cpu,
  PlayCircle,
  CheckCircle2,
  Bot,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  Database,
  Layers
} from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';

const navigationItems = [
  { id: '01', name: 'Data Insertion', path: '/', icon: UploadCloud, badge: 'Start' },
  { id: '02', name: 'Data Overview', path: '/overview', icon: LayoutDashboard },
  { id: '03', name: 'Data Cleaning', path: '/cleaning', icon: Sparkles },
  { id: '04', name: 'Exploratory EDA', path: '/eda', icon: BarChart3 },
  { id: '05', name: 'Hypothesis Testing', path: '/hypothesis', icon: FlaskConical, badge: 'Core' },
  { id: '06', name: 'Feature Engineering', path: '/features', icon: Wand2 },
  { id: '07', name: 'Model Selection', path: '/model-selection', icon: Cpu },
  { id: '08', name: 'Model Training', path: '/model-training', icon: PlayCircle },
  { id: '09', name: 'Model Evaluation', path: '/model-evaluation', icon: CheckCircle2 },
  { id: '10', name: 'AI Data Assistant', path: '/ai-assistant', icon: Bot, badge: 'AI' },
  { id: '11', name: 'Reports & Exports', path: '/reports', icon: FileText },
  { id: '12', name: 'Settings', path: '/settings', icon: Settings },
];

export const Sidebar = ({ isCollapsed, setIsCollapsed }) => {
  const { activeDatasetId, datasetSummary } = useDataset();

  return (
    <aside
      className={`fixed top-0 left-0 bottom-0 z-40 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 transition-all duration-300 ease-in-out ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-500 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20 shrink-0">
            <Layers className="w-5 h-5 text-white" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col truncate">
              <span className="font-bold text-base text-white tracking-tight leading-tight flex items-center gap-1.5">
                DataLens <span className="text-blue-400 font-extrabold text-xs px-1.5 py-0.5 rounded-full bg-blue-500/20">AI</span>
              </span>
              <span className="text-[11px] text-slate-400 truncate">Enterprise ML Platform</span>
            </div>
          )}
        </div>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Active Dataset Status Widget */}
      {!isCollapsed ? (
        <div className="p-3 mx-3 my-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Database className="w-3 h-3 text-blue-400" /> Current Dataset
            </span>
            {activeDatasetId ? (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Dataset Loaded"></span>
            ) : (
              <span className="text-[10px] text-amber-400 font-mono">None</span>
            )}
          </div>
          <p className="text-xs font-medium text-white truncate" title={datasetSummary?.filename || 'No dataset loaded'}>
            {datasetSummary?.filename || 'Waiting for dataset...'}
          </p>
          {datasetSummary && (
            <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400 font-mono">
              <span>{datasetSummary.row_count?.toLocaleString()} rows</span>
              <span>•</span>
              <span>{datasetSummary.column_count} cols</span>
            </div>
          )}
        </div>
      ) : (
        <div className="py-3 flex justify-center border-b border-slate-800">
          <div
            className={`w-3 h-3 rounded-full ${
              activeDatasetId ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-slate-600'
            }`}
            title={activeDatasetId ? `Active: ${datasetSummary?.filename}` : 'No dataset loaded'}
          />
        </div>
      )}

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isCoreLocked = !activeDatasetId && item.path !== '/' && item.path !== '/settings';

          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group relative ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                } ${isCoreLocked ? 'opacity-80' : ''}`
              }
              title={isCollapsed ? `${item.id}. ${item.name}` : undefined}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'
                    }`}
                  />
                  {!isCollapsed && (
                    <div className="flex items-center justify-between flex-1 truncate">
                      <span className="truncate">
                        <span className="text-[10px] opacity-50 mr-1.5 font-mono">{item.id}</span>
                        {item.name}
                      </span>
                      {item.badge && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800/80 text-[11px] text-slate-500">
        {!isCollapsed ? (
          <div className="flex items-center justify-between">
            <span>DataLens v1.0</span>
            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">Gemini 2.5</span>
          </div>
        ) : (
          <div className="text-center text-[10px] font-mono">v1.0</div>
        )}
      </div>
    </aside>
  );
};
