import React from 'react';
import { Wand2, Cpu, PlayCircle, CheckCircle2, Bot, FileText, Settings as SettingsIcon } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';

export const FeatureEngineering = () => {
  const { datasetSummary } = useDataset();
  return (
    <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Phase 7</span>
      <h2 className="text-lg font-bold text-slate-900">Feature Engineering & Preprocessing</h2>
      <p className="text-xs text-slate-500">
        Encoders (OneHot, Label, Ordinal), Scalers (Standard, MinMax, Robust), train/test split with leakage prevention, and feature selection.
      </p>
    </div>
  );
};

export const ModelSelection = () => {
  return (
    <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Phase 8</span>
      <h2 className="text-lg font-bold text-slate-900">Intelligent Model Selection</h2>
      <p className="text-xs text-slate-500">
        Task detection (Classification, Regression, Clustering, Time-Series) & recommendation engine based on dataset characteristics.
      </p>
    </div>
  );
};

export const ModelTraining = () => {
  return (
    <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Phase 9</span>
      <h2 className="text-lg font-bold text-slate-900">Interactive Model Training</h2>
      <p className="text-xs text-slate-500">
        Scikit-learn model training, cross-validation, GridSearchCV / RandomizedSearchCV tuning, and pipeline leak prevention.
      </p>
    </div>
  );
};

export const ModelEvaluation = () => {
  return (
    <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Phase 9</span>
      <h2 className="text-lg font-bold text-slate-900">Model Evaluation & Testing</h2>
      <p className="text-xs text-slate-500">
        ROC curves, confusion matrix heatmaps, residual plots, feature importances, and multi-model benchmark comparisons.
      </p>
    </div>
  );
};

export const AIAssistant = () => {
  return (
    <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">Phase 10</span>
      <h2 className="text-lg font-bold text-slate-900">Gemini AI Data Science Assistant</h2>
      <p className="text-xs text-slate-500">
        Powered by Google Gemini 2.5 Flash for interpreting calculations, hypotheses, and answering analytical queries.
      </p>
    </div>
  );
};

export const Reports = () => {
  return (
    <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Phase 11</span>
      <h2 className="text-lg font-bold text-slate-900">Reports & Dataset Exports</h2>
      <p className="text-xs text-slate-500">
        Comprehensive PDF report generation using ReportLab and export of cleaned datasets in CSV, Excel, and JSON formats.
      </p>
    </div>
  );
};

export const Settings = () => {
  return (
    <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4 max-w-2xl">
      <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
        <SettingsIcon className="w-5 h-5 text-slate-600" />
        System Settings & API Configuration
      </h2>
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
        <p className="font-semibold text-slate-700">Gemini API Key Setup:</p>
        <p className="text-slate-500">
          The Gemini API key is configured safely in <code className="bg-slate-200 px-1.5 py-0.5 rounded font-mono">backend/.env</code>.
          The backend reads it via <code className="bg-slate-200 px-1.5 py-0.5 rounded font-mono">os.getenv("GEMINI_API_KEY")</code> without exposing it to the frontend.
        </p>
        <div className="pt-2">
          <span className="font-mono text-[11px] text-slate-600">Model: gemini-2.5-flash</span>
        </div>
      </div>
    </div>
  );
};
