import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wand2,
  Sparkles,
  Layers,
  ArrowRight,
  Eye,
  Check,
  Calendar,
  Split,
  Binary,
  Maximize2,
  Sliders,
  TrendingUp,
  Hash,
  Type,
  AlertTriangle,
  X,
  Table,
  Cpu,
  ShieldCheck
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { featuresAPI, datasetAPI } from '../services/api';
import { DataTable } from '../components/tables/DataTable';

export const FeatureEngineering = () => {
  const navigate = useNavigate();
  const { activeDatasetId, datasetSummary, refreshActiveDataset, showToast } = useDataset();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState('encoders_scalers'); // 'encoders_scalers', 'creation_transforms', 'selection', 'split'

  // Summary diagnostics
  const [featureSummary, setFeatureSummary] = useState(null);
  const [isApplying, setIsApplying] = useState(false);

  // Encoders & Scalers State
  const [encodeCols, setEncodeCols] = useState([]);
  const [encodeMethod, setEncodeMethod] = useState('onehot');
  const [dropFirst, setDropFirst] = useState(true);

  const [scaleCols, setScaleCols] = useState([]);
  const [scaleMethod, setScaleMethod] = useState('standard');

  // Transformations & Feature Creation State
  const [transformCols, setTransformCols] = useState([]);
  const [transformMethod, setTransformMethod] = useState('log1p');

  const [dateCol, setDateCol] = useState('');
  const [interCol1, setInterCol1] = useState('');
  const [interCol2, setInterCol2] = useState('');
  const [interOp, setInterOp] = useState('multiply');
  const [interNewName, setInterNewName] = useState('');

  // Feature Selection State
  const [selectMethod, setSelectMethod] = useState('correlation');
  const [selectTarget, setSelectTarget] = useState('');
  const [selectK, setSelectK] = useState(5);
  const [selectThreshold, setSelectThreshold] = useState(0.85);

  // Data Splitting State
  const [splitTarget, setSplitTarget] = useState('');
  const [testSize, setTestSize] = useState(0.2);
  const [randomState, setRandomState] = useState(42);
  const [stratify, setStratify] = useState(true);
  const [splitResult, setSplitResult] = useState(null);

  // Preview Modal
  const [previewModalData, setPreviewModalData] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [pendingApplyAction, setPendingApplyAction] = useState(null);

  // Live Working Table
  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(10);
  const [tableSortBy, setTableSortBy] = useState(null);
  const [tableSortOrder, setTableSortOrder] = useState('asc');
  const [tableSearch, setTableSearch] = useState('');
  const [tableData, setTableData] = useState(null);
  const [isTableLoading, setIsTableLoading] = useState(false);

  const fetchSummary = async () => {
    if (!activeDatasetId) return;
    try {
      const res = await featuresAPI.getSummary(activeDatasetId);
      if (res.data?.success) setFeatureSummary(res.data.data);
    } catch (err) {
      console.error('Failed to load feature summary:', err);
    }
  };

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
      if (res.data?.success) setTableData(res.data.data);
    } catch (err) {
      console.error('Failed to load table:', err);
    } finally {
      setIsTableLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    fetchTable();
  }, [activeDatasetId, tablePage, tablePageSize, tableSortBy, tableSortOrder, tableSearch]);

  // Set default targets
  useEffect(() => {
    if (!featureSummary) return;
    const all = featureSummary.all_columns || [];
    if (all.length > 0) {
      if (!selectTarget) setSelectTarget(all[all.length - 1]);
      if (!splitTarget) setSplitTarget(all[all.length - 1]);
      if (!interCol1 && featureSummary.numeric_columns?.length >= 2) {
        setInterCol1(featureSummary.numeric_columns[0]);
        setInterCol2(featureSummary.numeric_columns[1]);
      }
    }
  }, [featureSummary]);

  if (!activeDatasetId) {
    return (
      <div className="max-w-md mx-auto my-16 text-center space-y-4 p-8 rounded-3xl bg-white border border-slate-200 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <Wand2 className="w-7 h-7" />
        </div>
        <h3 className="text-base font-bold text-slate-800">No Dataset Loaded</h3>
        <p className="text-xs text-slate-500">
          Upload or choose a sample dataset on the Data Insertion page to engineer features and partition training data.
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

  // Handle Transform Operations (Encode, Scale, Transform, Datetime, Interaction)
  const handleTransform = async (op, params, isPreview = false) => {
    setIsApplying(true);
    try {
      const payload = {
        operation: op,
        ...params,
        preview: isPreview,
      };
      const res = await featuresAPI.transform(activeDatasetId, payload);
      if (res.data?.success) {
        if (isPreview) {
          setPreviewModalData(res.data.data);
          setPendingApplyAction(() => () => handleTransform(op, params, false));
          setShowPreviewModal(true);
        } else {
          showToast(res.data.message, 'success');
          setShowPreviewModal(false);
          await refreshActiveDataset();
          await fetchSummary();
          await fetchTable();
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  // Handle Feature Selection
  const handleFeatureSelection = async (isPreview = false) => {
    setIsApplying(true);
    try {
      const payload = {
        method: selectMethod,
        target_column: selectTarget || undefined,
        k: Number(selectK),
        threshold: Number(selectThreshold),
        preview: isPreview,
      };
      const res = await featuresAPI.select(activeDatasetId, payload);
      if (res.data?.success) {
        if (isPreview) {
          setPreviewModalData(res.data.data);
          setPendingApplyAction(() => () => handleFeatureSelection(false));
          setShowPreviewModal(true);
        } else {
          showToast(res.data.message, 'success');
          setShowPreviewModal(false);
          await refreshActiveDataset();
          await fetchSummary();
          await fetchTable();
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  // Handle Data Split
  const handleSplitData = async () => {
    if (!splitTarget) {
      showToast('Please select a target variable for train/test splitting.', 'error');
      return;
    }
    setIsApplying(true);
    try {
      const payload = {
        target_column: splitTarget,
        test_size: Number(testSize),
        random_state: Number(randomState),
        stratify,
      };
      const res = await featuresAPI.split(activeDatasetId, payload);
      if (res.data?.success) {
        setSplitResult(res.data.data);
        showToast(res.data.message, 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  const numCols = featureSummary?.numeric_columns || [];
  const catCols = featureSummary?.categorical_columns || [];
  const allCols = featureSummary?.all_columns || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Feature Engineering & Preprocessing</h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-mono border border-blue-200">
              {allCols.length} Features ({numCols.length} Num, {catCols.length} Cat)
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Encode categorical features, scale distributions, extract date components, filter redundant features, and split partitions without data leakage.
          </p>
        </div>

        <button
          onClick={() => navigate('/model-selection')}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>Model Selection</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'encoders_scalers', label: 'Encoders & Scalers', icon: Binary },
          { id: 'creation_transforms', label: 'Transformations & Date Features', icon: Wand2 },
          { id: 'selection', label: 'Automated Feature Selection', icon: Sliders },
          { id: 'split', label: 'Train / Test Partitioning', icon: Split, badge: splitResult ? 'Split Ready' : null },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-6">
        {/* TAB 1: ENCODERS & SCALERS */}
        {activeTab === 'encoders_scalers' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            {/* SUB-PANEL A: CATEGORICAL ENCODING */}
            <div className="space-y-4 lg:pr-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Binary className="w-4 h-4 text-blue-600" />
                  Categorical Feature Encoding
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Convert discrete nominal / ordinal classes into numeric vectors for machine learning estimators.
                </p>
              </div>

              {catCols.length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500">
                  No categorical columns detected in working dataset.
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5">
                      Select Categorical Columns to Encode:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {catCols.map((col) => {
                        const isSelected = encodeCols.includes(col);
                        return (
                          <button
                            key={col}
                            onClick={() =>
                              setEncodeCols((prev) =>
                                isSelected ? prev.filter((c) => c !== col) : [...prev, col]
                              )
                            }
                            className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                              isSelected
                                ? 'border-blue-500 bg-blue-50 text-blue-800 font-bold'
                                : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            {col}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                    <label
                      onClick={() => setEncodeMethod('onehot')}
                      className={`p-2.5 rounded-xl border text-xs cursor-pointer ${
                        encodeMethod === 'onehot' ? 'border-blue-500 bg-white font-bold text-blue-900 shadow-2xs' : 'border-transparent text-slate-600'
                      }`}
                    >
                      <strong className="block text-slate-900">One-Hot Encoding</strong>
                      <span className="text-[10px] text-slate-500">K-1 binary dummy columns</span>
                    </label>
                    <label
                      onClick={() => setEncodeMethod('label')}
                      className={`p-2.5 rounded-xl border text-xs cursor-pointer ${
                        encodeMethod === 'label' ? 'border-blue-500 bg-white font-bold text-blue-900 shadow-2xs' : 'border-transparent text-slate-600'
                      }`}
                    >
                      <strong className="block text-slate-900">Label Encoding</strong>
                      <span className="text-[10px] text-slate-500">Integer ranks (0, 1, 2...)</span>
                    </label>
                  </div>

                  {encodeMethod === 'onehot' && (
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dropFirst}
                        onChange={(e) => setDropFirst(e.target.checked)}
                        className="rounded text-blue-600"
                      />
                      <span>Drop First Category (prevents dummy variable multicollinearity)</span>
                    </label>
                  )}

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={() =>
                        handleTransform('encode', { columns: encodeCols, method: encodeMethod, drop_first: dropFirst }, true)
                      }
                      disabled={isApplying || encodeCols.length === 0}
                      className="px-3.5 py-2 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold disabled:opacity-40"
                    >
                      Preview Encoding
                    </button>
                    <button
                      onClick={() =>
                        handleTransform('encode', { columns: encodeCols, method: encodeMethod, drop_first: dropFirst }, false)
                      }
                      disabled={isApplying || encodeCols.length === 0}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-40"
                    >
                      Apply Encoding
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* SUB-PANEL B: NUMERICAL SCALING */}
            <div className="space-y-4 lg:pl-6 pt-6 lg:pt-0">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Maximize2 className="w-4 h-4 text-purple-600" />
                  Numerical Feature Scaling
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Standardize or normalize continuous feature scales to optimize gradient descent and distance-based estimators.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">Select Columns to Scale:</label>
                  <button
                    onClick={() => setScaleCols(scaleCols.length === numCols.length ? [] : [...numCols])}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    {scaleCols.length === numCols.length ? 'Deselect All' : 'Select All Numeric'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {numCols.map((col) => {
                    const isSelected = scaleCols.includes(col);
                    return (
                      <button
                        key={col}
                        onClick={() =>
                          setScaleCols((prev) =>
                            isSelected ? prev.filter((c) => c !== col) : [...prev, col]
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                          isSelected
                            ? 'border-purple-500 bg-purple-50 text-purple-800 font-bold'
                            : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                {[
                  { id: 'standard', label: 'StandardScaler', desc: 'μ = 0, σ = 1' },
                  { id: 'minmax', label: 'MinMaxScaler', desc: 'Range [0, 1]' },
                  { id: 'robust', label: 'RobustScaler', desc: 'Median & IQR' },
                ].map((s) => (
                  <div
                    key={s.id}
                    onClick={() => setScaleMethod(s.id)}
                    className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                      scaleMethod === s.id ? 'border-purple-500 bg-white font-bold text-purple-900 shadow-2xs' : 'border-transparent text-slate-600'
                    }`}
                  >
                    <strong className="block text-slate-900">{s.label}</strong>
                    <span className="text-[10px] text-slate-500">{s.desc}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => handleTransform('scale', { columns: scaleCols, method: scaleMethod }, true)}
                  disabled={isApplying || scaleCols.length === 0}
                  className="px-3.5 py-2 rounded-xl border border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold disabled:opacity-40"
                >
                  Preview Scaling
                </button>
                <button
                  onClick={() => handleTransform('scale', { columns: scaleCols, method: scaleMethod }, false)}
                  disabled={isApplying || scaleCols.length === 0}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-40"
                >
                  Apply Scaling
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TRANSFORMATIONS & FEATURE CREATION */}
        {activeTab === 'creation_transforms' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            {/* Non-linear Transformations */}
            <div className="space-y-4 lg:pr-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Non-Linear Power Transformations</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Stabilize variance and normalize skewed distributions using mathematical transforms.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Select Columns to Transform:</label>
                <div className="flex flex-wrap gap-2">
                  {numCols.map((col) => {
                    const isSelected = transformCols.includes(col);
                    return (
                      <button
                        key={col}
                        onClick={() =>
                          setTransformCols((prev) =>
                            isSelected ? prev.filter((c) => c !== col) : [...prev, col]
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                          isSelected ? 'border-blue-500 bg-blue-50 text-blue-800 font-bold' : 'border-slate-200 bg-slate-50 text-slate-700'
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                {[
                  { id: 'log1p', label: 'Log(1 + x)', desc: 'Right-skewed' },
                  { id: 'sqrt', label: 'Square Root', desc: 'Moderate skew' },
                  { id: 'yeojohnson', label: 'Yeo-Johnson', desc: 'Gaussian Power' },
                ].map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setTransformMethod(t.id)}
                    className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                      transformMethod === t.id ? 'border-blue-500 bg-white font-bold text-blue-900 shadow-2xs' : 'border-transparent text-slate-600'
                    }`}
                  >
                    <strong className="block text-slate-900">{t.label}</strong>
                    <span className="text-[10px] text-slate-500">{t.desc}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => handleTransform('transform', { columns: transformCols, method: transformMethod }, false)}
                disabled={isApplying || transformCols.length === 0}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-40"
              >
                Apply Transformation
              </button>
            </div>

            {/* Date Features & Cross Interactions */}
            <div className="space-y-5 lg:pl-6 pt-6 lg:pt-0">
              {/* Date Components */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-purple-600" />
                  Date-Based Temporal Feature Extraction
                </h3>
                <p className="text-xs text-slate-500">
                  Decompose timestamp into Year, Month, Day, Day of Week, Is_Weekend, and Quarter.
                </p>

                <div className="flex items-center gap-2 max-w-sm">
                  <select
                    value={dateCol}
                    onChange={(e) => setDateCol(e.target.value)}
                    className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none"
                  >
                    <option value="">Select Datetime Column...</option>
                    {allCols.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleTransform('datetime', { date_column: dateCol }, false)}
                    disabled={isApplying || !dateCol}
                    className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shrink-0 disabled:opacity-40"
                  >
                    Extract Features
                  </button>
                </div>
              </div>

              {/* Interactions */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  Cross-Feature Interaction Builder
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={interCol1}
                    onChange={(e) => setInterCol1(e.target.value)}
                    className="text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none"
                  >
                    <option value="">Column 1...</option>
                    {numCols.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={interOp}
                    onChange={(e) => setInterOp(e.target.value)}
                    className="text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none"
                  >
                    <option value="multiply">× Multiply</option>
                    <option value="divide">÷ Divide</option>
                    <option value="add">+ Add</option>
                    <option value="subtract">- Subtract</option>
                  </select>
                  <select
                    value={interCol2}
                    onChange={(e) => setInterCol2(e.target.value)}
                    className="text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none"
                  >
                    <option value="">Column 2...</option>
                    {numCols.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() =>
                    handleTransform('interaction', { col1: interCol1, col2: interCol2, method: interOp, new_name: interNewName }, false)
                  }
                  disabled={isApplying || !interCol1 || !interCol2}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-500/20 disabled:opacity-40"
                >
                  Create Interaction Feature
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: AUTOMATED FEATURE SELECTION */}
        {activeTab === 'selection' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-blue-600" />
                Algorithmic Feature Selection
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Eliminate redundant features, remove near-constant columns, or rank features using Mutual Information and RFE.
              </p>
            </div>

            {/* Selection Methods Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
              {[
                { id: 'correlation', label: 'Correlation Filter', desc: 'Drops features with r > threshold' },
                { id: 'variance', label: 'Variance Threshold', desc: 'Removes near-constant columns' },
                { id: 'select_k_best', label: 'SelectKBest', desc: 'ANOVA F-statistic ranking' },
                { id: 'mutual_info', label: 'Mutual Information', desc: 'Non-linear dependency' },
                { id: 'rfe', label: 'RFE (Recursive)', desc: 'RandomForest ranking' },
              ].map((m) => (
                <div
                  key={m.id}
                  onClick={() => setSelectMethod(m.id)}
                  className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all ${
                    selectMethod === m.id ? 'border-blue-500 bg-blue-50/50 text-blue-900 font-bold shadow-2xs' : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <strong className="block text-slate-900">{m.label}</strong>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">{m.desc}</span>
                </div>
              ))}
            </div>

            {/* Config Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              {selectMethod !== 'variance' && (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Target Column</label>
                  <select
                    value={selectTarget}
                    onChange={(e) => setSelectTarget(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none"
                  >
                    {allCols.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              )}

              {selectMethod === 'correlation' && (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Correlation Threshold (|r| &gt; {selectThreshold})
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.5"
                    max="0.99"
                    value={selectThreshold}
                    onChange={(e) => setSelectThreshold(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none"
                  />
                </div>
              )}

              {selectMethod === 'variance' && (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Minimum Variance Threshold ({selectThreshold})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={selectThreshold}
                    onChange={(e) => setSelectThreshold(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none"
                  />
                </div>
              )}

              {(selectMethod === 'select_k_best' || selectMethod === 'mutual_info' || selectMethod === 'rfe') && (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Top K Features to Retain</label>
                  <input
                    type="number"
                    min="1"
                    max={allCols.length}
                    value={selectK}
                    onChange={(e) => setSelectK(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleFeatureSelection(true)}
                disabled={isApplying}
                className="px-4 py-2 rounded-xl border border-blue-300 bg-blue-50 text-blue-700 text-xs font-bold"
              >
                Preview Selection
              </button>
              <button
                onClick={() => handleFeatureSelection(false)}
                disabled={isApplying}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20"
              >
                Apply Feature Selection
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: TRAIN / TEST SPLIT */}
        {activeTab === 'split' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Split className="w-4 h-4 text-purple-600" />
                Train / Test Partitioning & Leakage Safeguard
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Partition data into training and validation sets. Preprocessing transforms will fit on the training split only.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-200">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">ML Target Variable (Y)</label>
                <select
                  value={splitTarget}
                  onChange={(e) => setSplitTarget(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none font-medium"
                >
                  {allCols.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Test Partition Ratio: <span className="font-mono text-purple-600">{Math.round(testSize * 100)}%</span>
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="0.4"
                  step="0.05"
                  value={testSize}
                  onChange={(e) => setTestSize(e.target.value)}
                  className="w-full mt-2 accent-purple-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Random State Seed</label>
                <input
                  type="number"
                  value={randomState}
                  onChange={(e) => setRandomState(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={stratify}
                  onChange={(e) => setStratify(e.target.checked)}
                  className="rounded text-purple-600"
                />
                <span>Stratified Splitting (Preserves target class distribution in classification)</span>
              </label>

              <button
                onClick={handleSplitData}
                disabled={isApplying || !splitTarget}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-40 transition-all hover:scale-[1.02]"
              >
                Partition Dataset
              </button>
            </div>

            {/* Split Results Badge Card */}
            {splitResult && (
              <div className="p-5 rounded-2xl bg-purple-50/60 border border-purple-200 text-purple-950 space-y-3 animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-purple-600" />
                    {splitResult.split_type} Completed
                  </span>
                  <span className="text-xs font-mono font-bold text-purple-700">Target: {splitResult.target_column}</span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center text-xs">
                  <div className="p-3 bg-white rounded-xl border border-purple-100">
                    <span className="text-[10px] text-slate-400 block font-bold">TRAINING SET ({Math.round(splitResult.train_size * 100)}%)</span>
                    <strong className="text-base font-mono text-purple-700">{splitResult.train_rows} rows</strong>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-purple-100">
                    <span className="text-[10px] text-slate-400 block font-bold">TEST SET ({Math.round(splitResult.test_size * 100)}%)</span>
                    <strong className="text-base font-mono text-indigo-700">{splitResult.test_rows} rows</strong>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-purple-100">
                    <span className="text-[10px] text-slate-400 block font-bold">INPUT FEATURES (X)</span>
                    <strong className="text-base font-mono text-slate-700">{splitResult.train_features} features</strong>
                  </div>
                </div>

                <p className="text-[11px] text-purple-800 italic">
                  ✓ {splitResult.leakage_prevention_note}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Working Dataset Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Table className="w-4 h-4 text-blue-600" />
            Working Feature Space (Live View)
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            {allCols.length} features active in current memory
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

      {/* Before / After Preview Modal */}
      {showPreviewModal && previewModalData && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">
                  Preview Transformation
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

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold block">PREVIOUS FEATURES</span>
                  <strong className="text-sm font-mono text-slate-700">
                    {previewModalData.previous_shape?.[1]} columns
                  </strong>
                </div>
                <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
                  <span className="text-[10px] text-emerald-600 font-bold block">RESULTING FEATURES</span>
                  <strong className="text-sm font-mono text-emerald-700">
                    {previewModalData.new_shape?.[1]} columns
                  </strong>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-2">Transformed Records Sample:</h4>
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
                              {row[c] === null || row[c] === undefined ? 'null' : String(row[c])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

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
                  Confirm & Apply Transformation
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
