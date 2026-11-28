import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Undo2,
  RotateCcw,
  History,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Trash2,
  Layers,
  ArrowRight,
  Eye,
  Type,
  Hash,
  Filter,
  Check,
  X,
  Plus,
  HelpCircle,
  Table,
  Sliders,
  Flame,
  Zap,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { cleaningAPI, datasetAPI } from '../services/api';
import { DataTable } from '../components/tables/DataTable';

export const DataCleaning = () => {
  const navigate = useNavigate();
  const {
    activeDatasetId,
    datasetSummary,
    refreshActiveDataset,
    showToast,
  } = useDataset();

  // Active Sub-Tab
  const [activeTab, setActiveTab] = useState('missing'); // 'missing', 'duplicates', 'outliers', 'types', 'text', 'columns', 'history'

  // Cleaning profile state
  const [cleaningProfile, setCleaningProfile] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [historyList, setHistoryList] = useState([]);
  const [isApplying, setIsApplying] = useState(false);

  // Missing values state
  const [missingCols, setMissingCols] = useState([]);
  const [missingMethod, setMissingMethod] = useState('mean');
  const [customMissingValue, setCustomMissingValue] = useState('');
  const [missingKnnNeighbors, setMissingKnnNeighbors] = useState(5);

  // Duplicates state
  const [duplicateCols, setDuplicateCols] = useState([]);
  const [duplicateKeep, setDuplicateKeep] = useState('first');

  // Outliers state
  const [outlierCols, setOutlierCols] = useState([]);
  const [outlierMethod, setOutlierMethod] = useState('iqr');
  const [outlierAction, setOutlierAction] = useState('cap');
  const [outlierThreshold, setOutlierThreshold] = useState(1.5);

  // Type conversion state
  const [typeConversions, setTypeConversions] = useState({});

  // Text cleaning state
  const [textCols, setTextCols] = useState([]);
  const [textOps, setTextOps] = useState(['strip']);
  const [textCase, setTextCase] = useState('lower');
  const [textFind, setTextFind] = useState('');
  const [textReplace, setTextReplace] = useState('');

  // Column operations state
  const [columnOpAction, setColumnOpAction] = useState('rename');
  const [renameOld, setRenameOld] = useState('');
  const [renameNew, setRenameNew] = useState('');
  const [dropColList, setDropColList] = useState([]);
  const [newColName, setNewColName] = useState('');
  const [colA, setColA] = useState('');
  const [colB, setColB] = useState('');
  const [mathOp, setMathOp] = useState('+');

  // Preview Modal State
  const [previewModalData, setPreviewModalData] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [pendingApplyAction, setPendingApplyAction] = useState(null);

  // Working Table State
  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(10);
  const [tableSortBy, setTableSortBy] = useState(null);
  const [tableSortOrder, setTableSortOrder] = useState('asc');
  const [tableSearch, setTableSearch] = useState('');
  const [tableData, setTableData] = useState(null);
  const [isTableLoading, setIsTableLoading] = useState(false);

  // Fetch cleaning diagnostics
  const fetchProfile = async () => {
    if (!activeDatasetId) return;
    setIsLoadingProfile(true);
    try {
      const [profRes, histRes] = await Promise.all([
        cleaningAPI.getProfile(activeDatasetId),
        cleaningAPI.getHistory(activeDatasetId),
      ]);
      if (profRes.data?.success) setCleaningProfile(profRes.data.data);
      if (histRes.data?.success) setHistoryList(profRes.data.data ? histRes.data.data : []);
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setIsLoadingProfile(false);
    }
  };

  // Fetch live working table preview
  const fetchTable = async () => {
    if (!activeDatasetId) return;
    setIsTableLoading(true);
    try {
      const res = await datasetAPI.getPreview(activeDatasetId, {
        page: tablePage,
        page_size: tablePageSize,
        sort_by: tableSortBy,
        sort_order: tableSortOrder,
        search: tableSearch || undefined,
      });
      if (res.data?.success) {
        setTableData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load table:', err);
    } finally {
      setIsTableLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchTable();
  }, [activeDatasetId, tablePage, tablePageSize, tableSortBy, tableSortOrder, tableSearch]);

  if (!activeDatasetId) {
    return (
      <div className="max-w-md mx-auto my-16 text-center space-y-4 p-8 rounded-3xl bg-white border border-slate-200 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <Sparkles className="w-7 h-7" />
        </div>
        <h3 className="text-base font-bold text-slate-800">No Dataset Loaded</h3>
        <p className="text-xs text-slate-500">
          Upload or choose a sample dataset on the Data Insertion page to perform cleaning operations.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs shadow-md shadow-blue-500/20"
        >
          Go to Data Insertion
        </button>
      </div>
    );
  }

  // Handle Missing Values
  const handleMissingAction = async (isPreview = false) => {
    setIsApplying(true);
    try {
      const payload = {
        columns: missingCols,
        method: missingMethod,
        custom_value: customMissingValue || null,
        n_neighbors: Number(missingKnnNeighbors),
        preview: isPreview,
      };
      const res = await cleaningAPI.handleMissingValues(activeDatasetId, payload);
      if (res.data?.success) {
        if (isPreview) {
          setPreviewModalData(res.data.data);
          setPendingApplyAction(() => () => handleMissingAction(false));
          setShowPreviewModal(true);
        } else {
          showToast(res.data.message, 'success');
          setShowPreviewModal(false);
          await refreshActiveDataset();
          await fetchProfile();
          await fetchTable();
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  // Handle Duplicates
  const handleDuplicateAction = async (isPreview = false) => {
    setIsApplying(true);
    try {
      const payload = {
        columns: duplicateCols.length > 0 ? duplicateCols : null,
        keep: duplicateKeep,
        preview: isPreview,
      };
      const res = await cleaningAPI.handleDuplicates(activeDatasetId, payload);
      if (res.data?.success) {
        if (isPreview) {
          setPreviewModalData(res.data.data);
          setPendingApplyAction(() => () => handleDuplicateAction(false));
          setShowPreviewModal(true);
        } else {
          showToast(res.data.message, 'success');
          setShowPreviewModal(false);
          await refreshActiveDataset();
          await fetchProfile();
          await fetchTable();
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  // Handle Outliers
  const handleOutlierAction = async (isPreview = false) => {
    if (outlierCols.length === 0) {
      showToast('Please select at least one numeric column for outlier handling.', 'error');
      return;
    }
    setIsApplying(true);
    try {
      const payload = {
        columns: outlierCols,
        method: outlierMethod,
        action: outlierAction,
        threshold: Number(outlierThreshold),
        preview: isPreview,
      };
      const res = await cleaningAPI.handleOutliers(activeDatasetId, payload);
      if (res.data?.success) {
        if (isPreview || outlierAction === 'identify') {
          setPreviewModalData(res.data.data);
          if (outlierAction !== 'identify') {
            setPendingApplyAction(() => () => handleOutlierAction(false));
          } else {
            setPendingApplyAction(null);
          }
          setShowPreviewModal(true);
        } else {
          showToast(res.data.message, 'success');
          setShowPreviewModal(false);
          await refreshActiveDataset();
          await fetchProfile();
          await fetchTable();
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  // Handle Type Conversions
  const handleTypeAction = async (isPreview = false) => {
    if (Object.keys(typeConversions).length === 0) {
      showToast('Select a column and target type to convert.', 'error');
      return;
    }
    setIsApplying(true);
    try {
      const payload = {
        conversions: typeConversions,
        preview: isPreview,
      };
      const res = await cleaningAPI.convertTypes(activeDatasetId, payload);
      if (res.data?.success) {
        if (isPreview) {
          setPreviewModalData(res.data.data);
          setPendingApplyAction(() => () => handleTypeAction(false));
          setShowPreviewModal(true);
        } else {
          showToast(res.data.message, 'success');
          setShowPreviewModal(false);
          setTypeConversions({});
          await refreshActiveDataset();
          await fetchProfile();
          await fetchTable();
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  // Handle Text Cleaning
  const handleTextAction = async (isPreview = false) => {
    if (textCols.length === 0) {
      showToast('Select at least one text column to clean.', 'error');
      return;
    }
    setIsApplying(true);
    try {
      const payload = {
        columns: textCols,
        operations: textOps,
        case_type: textCase,
        find_value: textFind || null,
        replace_value: textReplace,
        preview: isPreview,
      };
      const res = await cleaningAPI.cleanText(activeDatasetId, payload);
      if (res.data?.success) {
        if (isPreview) {
          setPreviewModalData(res.data.data);
          setPendingApplyAction(() => () => handleTextAction(false));
          setShowPreviewModal(true);
        } else {
          showToast(res.data.message, 'success');
          setShowPreviewModal(false);
          await refreshActiveDataset();
          await fetchProfile();
          await fetchTable();
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  // Handle Column Operations
  const handleColumnOpsAction = async (isPreview = false) => {
    let params = {};
    if (columnOpAction === 'rename') {
      if (!renameOld || !renameNew) {
        showToast('Please specify both the current name and the new name.', 'error');
        return;
      }
      params = { rename_map: { [renameOld]: renameNew.trim() } };
    } else if (columnOpAction === 'drop') {
      if (dropColList.length === 0) {
        showToast('Select columns to drop.', 'error');
        return;
      }
      params = { columns: dropColList };
    } else if (columnOpAction === 'create') {
      if (!newColName || !colA || !colB) {
        showToast('Specify new column name and two operand columns.', 'error');
        return;
      }
      params = {
        new_column_name: newColName.trim(),
        expression_type: 'math',
        col_a: colA,
        col_b: colB,
        operator: mathOp,
      };
    }

    setIsApplying(true);
    try {
      const payload = {
        action: columnOpAction,
        params,
        preview: isPreview,
      };
      const res = await cleaningAPI.operateColumns(activeDatasetId, payload);
      if (res.data?.success) {
        if (isPreview) {
          setPreviewModalData(res.data.data);
          setPendingApplyAction(() => () => handleColumnOpsAction(false));
          setShowPreviewModal(true);
        } else {
          showToast(res.data.message, 'success');
          setShowPreviewModal(false);
          setRenameNew('');
          setDropColList([]);
          setNewColName('');
          await refreshActiveDataset();
          await fetchProfile();
          await fetchTable();
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  // Undo Last Operation
  const handleUndo = async () => {
    try {
      const res = await cleaningAPI.undo(activeDatasetId);
      if (res.data?.success) {
        showToast(res.data.message, 'info');
        await refreshActiveDataset();
        await fetchProfile();
        await fetchTable();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Reset to Original
  const handleReset = async () => {
    if (!window.confirm('Are you sure you want to revert all cleaning operations back to the original dataset?')) {
      return;
    }
    try {
      const res = await cleaningAPI.reset(activeDatasetId);
      if (res.data?.success) {
        showToast(res.data.message, 'info');
        await refreshActiveDataset();
        await fetchProfile();
        await fetchTable();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const allCols = cleaningProfile?.all_columns || [];
  const numericCols = cleaningProfile?.numeric_columns || [];
  const missingColsList = Object.keys(cleaningProfile?.missing_by_column || {});
  const duplicateCount = cleaningProfile?.duplicate_count || 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner & Quick History Actions */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Interactive Data Cleaning</h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-mono">
              Working: {datasetSummary?.row_count} rows × {datasetSummary?.column_count} cols
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Perform real server-side transformations with preview-before-apply, undo history, and leakage-safe preprocessing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleUndo}
            disabled={historyList.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            title="Undo last cleaning operation"
          >
            <Undo2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Undo ({historyList.length})</span>
          </button>

          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 text-xs font-semibold text-slate-700 transition-all"
            title="Reset dataset back to original raw state"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            onClick={() => navigate('/eda')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
          >
            <span>Proceed to EDA</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'missing', label: 'Missing Values', badge: missingColsList.length > 0 ? `${missingColsList.length}` : null, badgeColor: 'bg-amber-100 text-amber-800' },
          { id: 'duplicates', label: 'Duplicates', badge: duplicateCount > 0 ? `${duplicateCount}` : null, badgeColor: 'bg-rose-100 text-rose-800' },
          { id: 'outliers', label: 'Outlier Handling', badge: `${Object.keys(cleaningProfile?.outliers_by_column || {}).length}`, badgeColor: 'bg-purple-100 text-purple-800' },
          { id: 'types', label: 'Type Conversion' },
          { id: 'text', label: 'Text Cleaning' },
          { id: 'columns', label: 'Column Operations' },
          { id: 'history', label: 'Operation History', badge: `${historyList.length}`, badgeColor: 'bg-slate-200 text-slate-800' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge && (
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${activeTab === tab.id ? 'bg-white/20 text-white' : tab.badgeColor}`}>
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-6">
        {/* TAB 1: MISSING VALUES */}
        {activeTab === 'missing' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Missing Value Imputation & Removal</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Detect, preview, and apply statistical or algorithmic imputation across columns with missing values.
              </p>
            </div>

            {missingColsList.length === 0 ? (
              <div className="p-8 text-center bg-emerald-50/60 rounded-2xl border border-emerald-200 text-emerald-800 space-y-1">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold">No Missing Values Detected</p>
                <p className="text-xs text-emerald-600/80">Every column in your current working dataset is 100% complete.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Column Selection Grid */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-700">
                      1. Select Target Columns with Missing Data:
                    </label>
                    <button
                      onClick={() =>
                        setMissingCols(missingCols.length === missingColsList.length ? [] : [...missingColsList])
                      }
                      className="text-xs text-blue-600 hover:underline font-medium"
                    >
                      {missingCols.length === missingColsList.length ? 'Deselect All' : 'Select All Missing'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {missingColsList.map((col) => {
                      const info = cleaningProfile.missing_by_column[col];
                      const isSelected = missingCols.includes(col);
                      return (
                        <div
                          key={col}
                          onClick={() =>
                            setMissingCols((prev) =>
                              isSelected ? prev.filter((c) => c !== col) : [...prev, col]
                            )
                          }
                          className={`p-3 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                            isSelected
                              ? 'border-blue-500 bg-blue-50/40 text-blue-900'
                              : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <div className="truncate pr-2">
                            <span className="font-bold block truncate">{col}</span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {info.count} nulls ({info.percentage}%)
                            </span>
                          </div>
                          <span
                            className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                              isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Method Selection */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-2">
                    2. Select Imputation or Removal Method:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {[
                      { id: 'mean', label: 'Fill with Mean', desc: 'Numerical only' },
                      { id: 'median', label: 'Fill with Median', desc: 'Robust to outliers' },
                      { id: 'mode', label: 'Fill with Mode', desc: 'Most frequent value' },
                      { id: 'drop_rows', label: 'Remove Rows', desc: 'Drop null records' },
                      { id: 'drop_cols', label: 'Remove Columns', desc: 'Drop chosen columns' },
                      { id: 'custom', label: 'Custom Value', desc: 'Specify literal value' },
                      { id: 'ffill', label: 'Forward Fill', desc: 'Propagate previous' },
                      { id: 'knn', label: 'KNN Imputer', desc: 'ML nearest neighbors' },
                    ].map((m) => (
                      <div
                        key={m.id}
                        onClick={() => setMissingMethod(m.id)}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                          missingMethod === m.id
                            ? 'border-blue-500 bg-blue-50/50 text-blue-900 shadow-2xs'
                            : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <strong className="block text-slate-900">{m.label}</strong>
                        <span className="text-[10px] text-slate-500">{m.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Additional parameters if custom or knn */}
                {missingMethod === 'custom' && (
                  <div className="max-w-xs">
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Custom Fill Value
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 0, 'Unknown', or 'N/A'"
                      value={customMissingValue}
                      onChange={(e) => setCustomMissingValue(e.target.value)}
                      className="w-full text-xs p-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                {missingMethod === 'knn' && (
                  <div className="max-w-xs">
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Number of Neighbors (K)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={missingKnnNeighbors}
                      onChange={(e) => setMissingKnnNeighbors(e.target.value)}
                      className="w-full text-xs p-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={() => handleMissingAction(true)}
                    disabled={isApplying || missingCols.length === 0}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold disabled:opacity-40 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview Before Apply</span>
                  </button>
                  <button
                    onClick={() => handleMissingAction(false)}
                    disabled={isApplying || missingCols.length === 0}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-40 transition-all"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Apply Cleaning</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: DUPLICATES */}
        {activeTab === 'duplicates' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Duplicate Record Detection & Removal</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Identify and eliminate duplicate rows based on all or specified primary key columns.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block">Duplicate Rows Count</span>
                <strong className={`text-2xl font-bold font-mono ${duplicateCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {duplicateCount}
                </strong>
                <span className="text-xs text-slate-400 ml-2">
                  ({cleaningProfile?.duplicate_percentage}% of total dataset)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">Keep Occurrence:</label>
                <select
                  value={duplicateKeep}
                  onChange={(e) => setDuplicateKeep(e.target.value)}
                  className="bg-white border border-slate-300 text-xs rounded-lg px-2.5 py-1 text-slate-700 focus:outline-none"
                >
                  <option value="first">Keep First Occurrence</option>
                  <option value="last">Keep Last Occurrence</option>
                  <option value="false">Remove All Duplicates</option>
                </select>
              </div>
            </div>

            {duplicateCount > 0 && (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleDuplicateAction(true)}
                  disabled={isApplying}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Duplicate Rows</span>
                </button>
                <button
                  onClick={() => handleDuplicateAction(false)}
                  disabled={isApplying}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-500/20 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove {duplicateCount} Duplicates</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: OUTLIERS */}
        {activeTab === 'outliers' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Statistical Outlier Detection & Capping</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Detect anomalous observations using the Interquartile Range (IQR) or Z-score method. Preview before capping or removing.
              </p>
            </div>

            {/* Select numerical columns */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-2">
                Select Numerical Columns to Inspect:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {numericCols.map((col) => {
                  const isSelected = outlierCols.includes(col);
                  const outlierInfo = cleaningProfile?.outliers_by_column?.[col];
                  return (
                    <div
                      key={col}
                      onClick={() =>
                        setOutlierCols((prev) =>
                          isSelected ? prev.filter((c) => c !== col) : [...prev, col]
                        )
                      }
                      className={`p-3 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                        isSelected
                          ? 'border-purple-500 bg-purple-50/40 text-purple-900'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="truncate pr-2">
                        <span className="font-bold block truncate">{col}</span>
                        {outlierInfo ? (
                          <span className="text-[10px] text-purple-600 font-mono font-bold">
                            {outlierInfo.count} outliers
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">0 detected</span>
                        )}
                      </div>
                      <span
                        className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-purple-600 border-purple-600 text-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Config & Action */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Method
                </label>
                <select
                  value={outlierMethod}
                  onChange={(e) => setOutlierMethod(e.target.value)}
                  className="w-full bg-white border border-slate-300 text-xs rounded-lg p-2 text-slate-800 focus:outline-none"
                >
                  <option value="iqr">IQR (1.5 × IQR Rule)</option>
                  <option value="zscore">Z-Score (Standard Deviations)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Sensitivity Threshold
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={outlierThreshold}
                  onChange={(e) => setOutlierThreshold(e.target.value)}
                  className="w-full bg-white border border-slate-300 text-xs rounded-lg p-2 text-slate-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Action
                </label>
                <select
                  value={outlierAction}
                  onChange={(e) => setOutlierAction(e.target.value)}
                  className="w-full bg-white border border-slate-300 text-xs rounded-lg p-2 text-slate-800 focus:outline-none"
                >
                  <option value="cap">Cap Outliers (Winsorize to Bounds)</option>
                  <option value="remove">Remove Outlier Rows</option>
                  <option value="identify">Identify & Inspect Only</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleOutlierAction(true)}
                disabled={isApplying || outlierCols.length === 0}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold disabled:opacity-40 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Outliers</span>
              </button>
              {outlierAction !== 'identify' && (
                <button
                  onClick={() => handleOutlierAction(false)}
                  disabled={isApplying || outlierCols.length === 0}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-40 transition-all"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Execute {outlierAction === 'cap' ? 'Capping' : 'Removal'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: TYPE CONVERSIONS */}
        {activeTab === 'types' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Data Type Conversion</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cast column types safely (e.g. string to datetime, numeric to categorical, boolean parsing).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {allCols.map((col) => {
                const currentType = tableData?.dtypes?.[col] || 'unknown';
                const chosenType = typeConversions[col] || '';

                return (
                  <div key={col} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs text-slate-900 truncate" title={col}>
                        {col}
                      </strong>
                      <span className="text-[10px] font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-500">
                        {currentType}
                      </span>
                    </div>

                    <select
                      value={chosenType}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTypeConversions((prev) => {
                          const updated = { ...prev };
                          if (!val) delete updated[col];
                          else updated[col] = val;
                          return updated;
                        });
                      }}
                      className="w-full text-xs bg-white border border-slate-300 rounded-lg p-1.5 text-slate-700 focus:outline-none"
                    >
                      <option value="">Keep Current ({currentType})</option>
                      <option value="integer">Integer (Int64)</option>
                      <option value="float">Float (Float64)</option>
                      <option value="datetime">Datetime (Date / Time)</option>
                      <option value="categorical">Categorical (Category)</option>
                      <option value="boolean">Boolean (True / False)</option>
                      <option value="string">String (Text)</option>
                    </select>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleTypeAction(true)}
                disabled={isApplying || Object.keys(typeConversions).length === 0}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold disabled:opacity-40 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Type Changes</span>
              </button>
              <button
                onClick={() => handleTypeAction(false)}
                disabled={isApplying || Object.keys(typeConversions).length === 0}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-40 transition-all"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply Conversions ({Object.keys(typeConversions).length})</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 5: TEXT CLEANING */}
        {activeTab === 'text' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Text & Categorical String Cleaning</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Clean whitespace, standardize casing, find & replace characters, or remove punctuation.
              </p>
            </div>

            {/* Select string columns */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-2">
                Select Text / String Columns:
              </label>
              <div className="flex flex-wrap gap-2">
                {allCols.map((col) => {
                  const isSelected = textCols.includes(col);
                  return (
                    <button
                      key={col}
                      onClick={() =>
                        setTextCols((prev) =>
                          isSelected ? prev.filter((c) => c !== col) : [...prev, col]
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50 text-blue-800 font-bold'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      {col}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Operations */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              {[
                { id: 'strip', label: 'Trim Whitespace', desc: 'Remove leading & trailing spaces' },
                { id: 'case', label: 'Standardize Case', desc: 'Lower, upper, or title case' },
                { id: 'remove_punctuation', label: 'Remove Punctuation', desc: 'Clean commas, dots, symbols' },
                { id: 'remove_digits', label: 'Remove Digits', desc: 'Strip numbers from text' },
                { id: 'normalize', label: 'Normalize Categories', desc: 'Strip, lowercase, collapse spaces' },
                { id: 'replace', label: 'Find & Replace', desc: 'Custom string replacement' },
              ].map((op) => {
                const isChecked = textOps.includes(op.id);
                return (
                  <label
                    key={op.id}
                    className="flex items-start gap-2.5 cursor-pointer p-2 rounded-xl hover:bg-white transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() =>
                        setTextOps((prev) =>
                          isChecked ? prev.filter((x) => x !== op.id) : [...prev, op.id]
                        )
                      }
                      className="mt-0.5 rounded text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">{op.label}</span>
                      <span className="text-[10px] text-slate-500">{op.desc}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            {textOps.includes('case') && (
              <div className="max-w-xs">
                <label className="text-xs font-semibold text-slate-700 block mb-1">Target Case</label>
                <select
                  value={textCase}
                  onChange={(e) => setTextCase(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:outline-none"
                >
                  <option value="lower">lowercase (e.g. new york)</option>
                  <option value="upper">UPPERCASE (e.g. NEW YORK)</option>
                  <option value="title">Title Case (e.g. New York)</option>
                </select>
              </div>
            )}

            {textOps.includes('replace') && (
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Find</label>
                  <input
                    type="text"
                    value={textFind}
                    onChange={(e) => setTextFind(e.target.value)}
                    placeholder="e.g. $"
                    className="w-full text-xs p-2 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Replace With</label>
                  <input
                    type="text"
                    value={textReplace}
                    onChange={(e) => setTextReplace(e.target.value)}
                    placeholder="e.g. (leave empty to delete)"
                    className="w-full text-xs p-2 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleTextAction(true)}
                disabled={isApplying || textCols.length === 0}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold disabled:opacity-40 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Text Cleaning</span>
              </button>
              <button
                onClick={() => handleTextAction(false)}
                disabled={isApplying || textCols.length === 0}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-40 transition-all"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply Text Cleaning</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 6: COLUMN OPERATIONS */}
        {activeTab === 'columns' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Column Schema Operations</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Rename, drop, or create new feature columns using mathematical combinations.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {['rename', 'drop', 'create'].map((act) => (
                <button
                  key={act}
                  onClick={() => setColumnOpAction(act)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
                    columnOpAction === act
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {act === 'create' ? 'Create Feature Column' : `${act} Columns`}
                </button>
              ))}
            </div>

            {columnOpAction === 'rename' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Select Column</label>
                  <select
                    value={renameOld}
                    onChange={(e) => setRenameOld(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:outline-none"
                  >
                    <option value="">Choose Column...</option>
                    {allCols.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">New Column Name</label>
                  <input
                    type="text"
                    value={renameNew}
                    onChange={(e) => setRenameNew(e.target.value)}
                    placeholder="Enter new name..."
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
              </div>
            )}

            {columnOpAction === 'drop' && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 block">Select Columns to Drop:</label>
                <div className="flex flex-wrap gap-2">
                  {allCols.map((col) => {
                    const isSelected = dropColList.includes(col);
                    return (
                      <button
                        key={col}
                        onClick={() =>
                          setDropColList((prev) =>
                            isSelected ? prev.filter((c) => c !== col) : [...prev, col]
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                          isSelected
                            ? 'border-rose-500 bg-rose-50 text-rose-800 font-bold'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {columnOpAction === 'create' && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 max-w-2xl p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">New Feature Name</label>
                  <input
                    type="text"
                    value={newColName}
                    onChange={(e) => setNewColName(e.target.value)}
                    placeholder="e.g. total_cost"
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Operand Column A</label>
                  <select
                    value={colA}
                    onChange={(e) => setColA(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:outline-none"
                  >
                    <option value="">Column A...</option>
                    {allCols.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Operator</label>
                  <select
                    value={mathOp}
                    onChange={(e) => setMathOp(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:outline-none"
                  >
                    <option value="+">+ Add</option>
                    <option value="-">- Subtract</option>
                    <option value="*">× Multiply</option>
                    <option value="/">÷ Divide</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Operand Column B</label>
                  <select
                    value={colB}
                    onChange={(e) => setColB(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:outline-none"
                  >
                    <option value="">Column B...</option>
                    {allCols.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleColumnOpsAction(true)}
                disabled={isApplying}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Changes</span>
              </button>
              <button
                onClick={() => handleColumnOpsAction(false)}
                disabled={isApplying}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Execute Operation</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 7: OPERATION HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Transformation History & Audit Trail</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Every backend transformation is immutably logged with parameters, affected rows, and undo capability.
              </p>
            </div>

            {historyList.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="font-semibold text-slate-600">No Operations Recorded Yet</p>
                <p className="text-xs text-slate-400">Applied cleaning operations will appear here in chronological order.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {historyList.map((entry, idx) => (
                  <div
                    key={entry.id || idx}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-mono font-bold">
                        #{idx + 1}
                      </span>
                      <div>
                        <strong className="text-xs text-slate-900 block">{entry.operation}</strong>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(entry.timestamp).toLocaleTimeString()} • {entry.affected_rows} rows affected
                        </span>
                      </div>
                    </div>
                    <div className="text-xs font-mono text-slate-500 text-right">
                      <span>{entry.previous_shape?.[0]} → {entry.new_shape?.[0]} rows</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Working Dataset Table Preview */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Table className="w-4 h-4 text-blue-600" />
            Working Dataset View (Live State)
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            Updated in real-time after every cleaning operation
          </span>
        </div>

        {tableData && (
          <DataTable
            columns={tableData.columns}
            records={tableData.records}
            inferredTypes={tableData.inferred_types}
            totalRows={tableData.total_rows}
            page={tablePage}
            pageSize={tablePageSize}
            totalPages={tableData.total_pages}
            sortBy={tableSortBy}
            sortOrder={tableSortOrder}
            onPageChange={(p) => setTablePage(p)}
            onPageSizeChange={(sz) => {
              setTablePageSize(sz);
              setTablePage(1);
            }}
            onSortChange={(col) => {
              if (tableSortBy === col) {
                setTableSortOrder(tableSortOrder === 'asc' ? 'desc' : 'asc');
              } else {
                setTableSortBy(col);
                setTableSortOrder('asc');
              }
            }}
            onSearchChange={(q) => {
              setTableSearch(q);
              setTablePage(1);
            }}
            searchValue={tableSearch}
            isLoading={isTableLoading}
          />
        )}
      </div>

      {/* Before / After Preview Confirmation Modal */}
      {showPreviewModal && previewModalData && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">
                  Preview Before Apply
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  {previewModalData.operation}
                </h3>
              </div>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4">
              {/* Metric Diff */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold block">CURRENT SHAPE</span>
                  <strong className="text-sm font-mono text-slate-700">
                    {previewModalData.previous_shape?.[0]} × {previewModalData.previous_shape?.[1]}
                  </strong>
                </div>
                <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                  <span className="text-[10px] text-blue-600 font-bold block">AFFECTED</span>
                  <strong className="text-sm font-mono text-blue-700">
                    {previewModalData.affected_rows} rows / cells
                  </strong>
                </div>
                <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
                  <span className="text-[10px] text-emerald-600 font-bold block">RESULTING SHAPE</span>
                  <strong className="text-sm font-mono text-emerald-700">
                    {previewModalData.new_shape?.[0]} × {previewModalData.new_shape?.[1]}
                  </strong>
                </div>
              </div>

              {/* Sample After Records */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-2">
                  Sample Resulting Records (First 5 Rows):
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-100 border-b border-slate-200 text-slate-600">
                      <tr>
                        {previewModalData.columns?.slice(0, 8).map((c) => (
                          <th key={c} className="p-2 whitespace-nowrap">{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewModalData.after_preview?.slice(0, 5).map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          {previewModalData.columns?.slice(0, 8).map((c) => (
                            <td key={c} className="p-2 whitespace-nowrap text-slate-700">
                              {row[c] === null || row[c] === undefined ? (
                                <span className="text-amber-600 font-sans italic">null</span>
                              ) : (
                                String(row[c])
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              {pendingApplyAction && (
                <button
                  onClick={() => pendingApplyAction()}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20"
                >
                  Confirm & Apply Operation
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
