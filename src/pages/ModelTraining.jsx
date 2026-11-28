import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cpu,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  ArrowRight,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Activity,
  BarChart3,
  Clock,
  Trash2,
  ChevronDown,
  ChevronUp,
  Target,
  ShieldAlert,
  Send,
  Binary
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { trainingAPI } from '../services/api';

const AVAILABLE_ALGORITHMS = [
  // Classification
  { id: 'random_forest_clf', name: 'Random Forest Classifier', type: 'classification', category: 'Ensemble' },
  { id: 'gradient_boosting_clf', name: 'HistGradientBoosting Classifier', type: 'classification', category: 'Boosting' },
  { id: 'logistic_regression', name: 'Logistic Regression', type: 'classification', category: 'Linear' },
  { id: 'decision_tree_clf', name: 'Decision Tree Classifier', type: 'classification', category: 'Tree' },
  { id: 'knn_clf', name: 'K-Nearest Neighbors', type: 'classification', category: 'Instance' },
  { id: 'gaussian_nb', name: 'Gaussian Naive Bayes', type: 'classification', category: 'Probabilistic' },

  // Regression
  { id: 'random_forest_reg', name: 'Random Forest Regressor', type: 'regression', category: 'Ensemble' },
  { id: 'gradient_boosting_reg', name: 'HistGradientBoosting Regressor', type: 'regression', category: 'Boosting' },
  { id: 'ridge_regression', name: 'Ridge Regression (L2)', type: 'regression', category: 'Linear' },
  { id: 'decision_tree_reg', name: 'Decision Tree Regressor', type: 'regression', category: 'Tree' },
  { id: 'linear_regression', name: 'Linear Regression (OLS)', type: 'regression', category: 'Linear' },

  // Clustering
  { id: 'kmeans', name: 'K-Means Clustering', type: 'clustering', category: 'Centroid' },
  { id: 'dbscan', name: 'DBSCAN Density Clustering', type: 'clustering', category: 'Density' },
];

export const ModelTraining = () => {
  const navigate = useNavigate();
  const { activeDatasetId, datasetSummary, showToast } = useDataset();

  // Configuration State
  const [selectedAlgo, setSelectedAlgo] = useState('random_forest_clf');
  const [targetCol, setTargetCol] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [validationStrategy, setValidationStrategy] = useState('train_test_split'); // 'train_test_split', 'k_fold_cv'
  const [testSize, setTestSize] = useState(0.2);
  const [kFolds, setKFolds] = useState(5);
  const [stratify, setStratify] = useState(true);
  const [scaler, setScaler] = useState('standard');
  const [enableTuning, setEnableTuning] = useState(false);

  // Hyperparameters
  const [hyperparams, setHyperparams] = useState({
    n_estimators: 100,
    max_depth: 10,
    learning_rate: 0.1,
    C: 1.0,
    alpha: 1.0,
    n_clusters: 3,
  });

  // Execution & Results State
  const [isTraining, setIsTraining] = useState(false);
  const [trainingResult, setTrainingResult] = useState(null);
  const [trainedModels, setTrainedModels] = useState([]);
  const [activeTab, setActiveTab] = useState('results'); // 'results', 'features', 'confusion', 'predict'

  // Live Inference Playground State
  const [testInput, setTestInput] = useState({});
  const [predictionResult, setPredictionResult] = useState(null);
  const [isPredicting, setIsPredicting] = useState(false);

  // Load initial selections & previous choices from localStorage
  useEffect(() => {
    if (!datasetSummary?.columns_profile) return;

    const cols = datasetSummary.columns_profile.map(c => c.name);
    // Check if user came from Model Selection
    try {
      const stored = localStorage.getItem('datalens_selected_model');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.model_id && AVAILABLE_ALGORITHMS.some(a => a.id === parsed.model_id)) {
          setSelectedAlgo(parsed.model_id);
        }
        if (parsed.target_column && cols.includes(parsed.target_column)) {
          setTargetCol(parsed.target_column);
        }
        if (parsed.hyperparameters) {
          setHyperparams(prev => ({ ...prev, ...parsed.hyperparameters }));
        }
      }
    } catch (_) {}

    // Default target selection if empty
    if (!targetCol && cols.length > 0) {
      const candidate = cols.find(c => ['target', 'species', 'label', 'survived', 'price', 'churn', 'class'].includes(c.toLowerCase())) || cols[cols.length - 1];
      setTargetCol(candidate);
      setSelectedFeatures(cols.filter(c => c !== candidate));
    } else {
      setSelectedFeatures(cols.filter(c => c !== targetCol));
    }
  }, [datasetSummary]);

  // Load trained models list
  useEffect(() => {
    if (!activeDatasetId) return;
    loadTrainedModels();
  }, [activeDatasetId]);

  const loadTrainedModels = async () => {
    try {
      const res = await trainingAPI.getModels(activeDatasetId);
      if (res.data?.data?.models) {
        setTrainedModels(res.data.data.models);
        if (res.data.data.models.length > 0 && !trainingResult) {
          setTrainingResult(res.data.data.models[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load trained models', err);
    }
  };

  const handleTargetChange = (newTarget) => {
    setTargetCol(newTarget);
    if (datasetSummary?.columns_profile) {
      const allCols = datasetSummary.columns_profile.map(c => c.name);
      setSelectedFeatures(allCols.filter(c => c !== newTarget));
    }
  };

  const toggleFeature = (col) => {
    if (selectedFeatures.includes(col)) {
      if (selectedFeatures.length === 1) {
        showToast('At least one feature is required for model training.', 'warning');
        return;
      }
      setSelectedFeatures(selectedFeatures.filter(f => f !== col));
    } else {
      setSelectedFeatures([...selectedFeatures, col]);
    }
  };

  const handleTrain = async () => {
    if (!activeDatasetId) return;
    const algoSpec = AVAILABLE_ALGORITHMS.find(a => a.id === selectedAlgo);
    if (!algoSpec) return;

    if (algoSpec.type !== 'clustering' && !targetCol) {
      showToast('Please select a target variable for supervised training.', 'error');
      return;
    }

    if (selectedFeatures.length === 0) {
      showToast('Please select at least one feature for training.', 'error');
      return;
    }

    setIsTraining(true);
    try {
      const payload = {
        algorithm_id: selectedAlgo,
        target_column: algoSpec.type === 'clustering' ? null : targetCol,
        feature_columns: selectedFeatures,
        problem_type: algoSpec.type,
        validation_strategy: validationStrategy,
        test_size: Number(testSize),
        k_folds: Number(kFolds),
        stratify: stratify,
        scaler: scaler,
        enable_tuning: enableTuning,
        hyperparameters: {
          n_estimators: Number(hyperparams.n_estimators),
          max_depth: hyperparams.max_depth ? Number(hyperparams.max_depth) : null,
          learning_rate: Number(hyperparams.learning_rate),
          C: Number(hyperparams.C),
          alpha: Number(hyperparams.alpha),
          n_clusters: Number(hyperparams.n_clusters),
        }
      };

      const res = await trainingAPI.train(activeDatasetId, payload);
      if (res.data?.data) {
        setTrainingResult(res.data.data);
        showToast(`Trained ${res.data.data.algorithm_name} successfully!`, 'success');
        loadTrainedModels();
        // Reset prediction input template
        const initialInput = {};
        selectedFeatures.forEach(f => { initialInput[f] = ''; });
        setTestInput(initialInput);
        setPredictionResult(null);
      }
    } catch (err) {
      showToast(err.message || 'Model training failed.', 'error');
    } finally {
      setIsTraining(false);
    }
  };

  const handlePredict = async () => {
    if (!trainingResult?.model_id) return;
    setIsPredicting(true);
    try {
      const formattedInput = {};
      Object.entries(testInput).forEach(([k, v]) => {
        formattedInput[k] = v === '' ? null : isNaN(Number(v)) ? v : Number(v);
      });

      const res = await trainingAPI.predict(activeDatasetId, trainingResult.model_id, {
        model_id: trainingResult.model_id,
        inputs: [formattedInput]
      });

      if (res.data?.data?.predictions) {
        setPredictionResult(res.data.data.predictions[0]);
        showToast('Prediction generated successfully!', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Inference failed.', 'error');
    } finally {
      setIsPredicting(false);
    }
  };

  const handleDeleteModel = async (modelId) => {
    try {
      await trainingAPI.deleteModel(activeDatasetId, modelId);
      showToast('Model removed from session.', 'success');
      if (trainingResult?.model_id === modelId) {
        setTrainingResult(null);
      }
      loadTrainedModels();
    } catch (err) {
      showToast(err.message || 'Failed to delete model.', 'error');
    }
  };

  if (!activeDatasetId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-slate-900 border border-slate-800 rounded-2xl m-6">
        <Cpu className="w-16 h-16 text-indigo-400 mb-4 animate-pulse" />
        <h2 className="text-2xl font-bold text-slate-100 mb-2">No Active Dataset Selected</h2>
        <p className="text-slate-400 max-w-md mb-6">
          Upload or select a dataset from the Data Workspace to train and tune machine learning models.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition flex items-center gap-2 shadow-lg shadow-indigo-600/20"
        >
          Go to Data Workspace <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const currentAlgoSpec = AVAILABLE_ALGORITHMS.find(a => a.id === selectedAlgo);
  const isSupervised = currentAlgoSpec?.type !== 'clustering';

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Interactive Model Training</h1>
            <p className="text-sm text-slate-400">
              Train Scikit-Learn pipelines, customize hyperparameters, evaluate CV folds, and run live inferences with zero data leakage.
            </p>
          </div>
        </div>

        {trainingResult && (
          <button
            onClick={() => navigate('/model-evaluation')}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-xl border border-slate-700 transition"
          >
            <span>Proceed to Evaluation</span>
            <ArrowRight className="w-4 h-4 text-indigo-400" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Model Configuration Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-slate-800">
              <Sliders className="w-4 h-4 text-indigo-400" /> Model Configuration
            </h2>

            {/* Algorithm Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Algorithm
              </label>
              <select
                value={selectedAlgo}
                onChange={(e) => setSelectedAlgo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition"
              >
                <optgroup label="Classification">
                  {AVAILABLE_ALGORITHMS.filter(a => a.type === 'classification').map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.category})</option>
                  ))}
                </optgroup>
                <optgroup label="Regression">
                  {AVAILABLE_ALGORITHMS.filter(a => a.type === 'regression').map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.category})</option>
                  ))}
                </optgroup>
                <optgroup label="Clustering">
                  {AVAILABLE_ALGORITHMS.filter(a => a.type === 'clustering').map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.category})</option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Target Column Selector */}
            {isSupervised && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                  <span>Target Variable (Y)</span>
                  <span className="text-[11px] text-indigo-400 font-normal">Supervised</span>
                </label>
                <select
                  value={targetCol}
                  onChange={(e) => handleTargetChange(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition"
                >
                  {datasetSummary?.columns_profile?.map(c => (
                    <option key={c.name} value={c.name}>{c.name} ({c.inferred_type})</option>
                  ))}
                </select>
              </div>
            )}

            {/* Feature Selection Pills */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Features ({selectedFeatures.length} selected)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const allCols = datasetSummary?.columns_profile?.map(c => c.name) || [];
                    setSelectedFeatures(allCols.filter(c => c !== targetCol));
                  }}
                  className="text-[11px] text-indigo-400 hover:text-indigo-300"
                >
                  Select All
                </button>
              </div>

              <div className="max-h-36 overflow-y-auto p-2 bg-slate-950 border border-slate-800 rounded-xl flex flex-wrap gap-1.5">
                {datasetSummary?.columns_profile?.filter(c => c.name !== targetCol).map(c => {
                  const isChecked = selectedFeatures.includes(c.name);
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => toggleFeature(c.name)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition flex items-center gap-1.5 ${
                        isChecked
                          ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isChecked ? 'bg-indigo-400' : 'bg-slate-600'}`} />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Validation Strategy */}
            {isSupervised && (
              <div className="space-y-3 pt-2 border-t border-slate-800/80">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                  Validation Strategy
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setValidationStrategy('train_test_split')}
                    className={`py-2 px-3 rounded-xl text-xs font-medium border text-center transition ${
                      validationStrategy === 'train_test_split'
                        ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/50 font-semibold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    Train/Test Split
                  </button>
                  <button
                    type="button"
                    onClick={() => setValidationStrategy('k_fold_cv')}
                    className={`py-2 px-3 rounded-xl text-xs font-medium border text-center transition ${
                      validationStrategy === 'k_fold_cv'
                        ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/50 font-semibold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    K-Fold CV
                  </button>
                </div>

                {validationStrategy === 'train_test_split' ? (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Test Partition Size</span>
                      <strong className="text-slate-200">{Math.round(testSize * 100)}%</strong>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max="0.4"
                      step="0.05"
                      value={testSize}
                      onChange={(e) => setTestSize(parseFloat(e.target.value))}
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Folds (K)</span>
                      <strong className="text-slate-200">{kFolds} folds</strong>
                    </div>
                    <input
                      type="range"
                      min="3"
                      max="10"
                      step="1"
                      value={kFolds}
                      onChange={(e) => setKFolds(parseInt(e.target.value))}
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Preprocessing Scaler */}
            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                Numeric Scaler
              </label>
              <select
                value={scaler}
                onChange={(e) => setScaler(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200"
              >
                <option value="standard">StandardScaler (Mean=0, Std=1)</option>
                <option value="minmax">MinMaxScaler (0 to 1)</option>
                <option value="robust">RobustScaler (Median / IQR)</option>
                <option value="none">No Scaling</option>
              </select>
            </div>

            {/* Hyperparameters Panel */}
            <div className="space-y-3 pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Hyperparameters
                </span>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableTuning}
                    onChange={(e) => setEnableTuning(e.target.checked)}
                    className="accent-indigo-500 rounded"
                  />
                  <span>Auto-Tune (GridSearch)</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {selectedAlgo.includes('random_forest') && (
                  <>
                    <div>
                      <span className="text-slate-400 block mb-1">Trees (n_estimators)</span>
                      <input
                        type="number"
                        value={hyperparams.n_estimators}
                        onChange={(e) => setHyperparams({ ...hyperparams, n_estimators: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200"
                      />
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-1">Max Depth</span>
                      <input
                        type="number"
                        value={hyperparams.max_depth || ''}
                        placeholder="Auto"
                        onChange={(e) => setHyperparams({ ...hyperparams, max_depth: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200"
                      />
                    </div>
                  </>
                )}

                {selectedAlgo.includes('gradient_boosting') && (
                  <>
                    <div>
                      <span className="text-slate-400 block mb-1">Learning Rate</span>
                      <input
                        type="number"
                        step="0.01"
                        value={hyperparams.learning_rate}
                        onChange={(e) => setHyperparams({ ...hyperparams, learning_rate: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200"
                      />
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-1">Max Iterations</span>
                      <input
                        type="number"
                        value={hyperparams.n_estimators}
                        onChange={(e) => setHyperparams({ ...hyperparams, n_estimators: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200"
                      />
                    </div>
                  </>
                )}

                {selectedAlgo.includes('logistic') && (
                  <div>
                    <span className="text-slate-400 block mb-1">Regularization (C)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={hyperparams.C}
                      onChange={(e) => setHyperparams({ ...hyperparams, C: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200"
                    />
                  </div>
                )}

                {selectedAlgo.includes('ridge') && (
                  <div>
                    <span className="text-slate-400 block mb-1">Alpha (L2 Penalty)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={hyperparams.alpha}
                      onChange={(e) => setHyperparams({ ...hyperparams, alpha: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200"
                    />
                  </div>
                )}

                {selectedAlgo === 'kmeans' && (
                  <div>
                    <span className="text-slate-400 block mb-1">Clusters (K)</span>
                    <input
                      type="number"
                      min="2"
                      max="20"
                      value={hyperparams.n_clusters}
                      onChange={(e) => setHyperparams({ ...hyperparams, n_clusters: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Train Button */}
            <button
              onClick={handleTrain}
              disabled={isTraining}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 cursor-pointer"
            >
              {isTraining ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Fitting Scikit-Learn Pipeline...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>Train Model</span>
                </>
              )}
            </button>
          </div>

          {/* Model Registry List */}
          {trainedModels.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Session Model Registry ({trainedModels.length})
              </span>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {trainedModels.map(m => (
                  <div
                    key={m.model_id}
                    onClick={() => setTrainingResult(m)}
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer transition flex items-center justify-between ${
                      trainingResult?.model_id === m.model_id
                        ? 'bg-indigo-600/20 border-indigo-500/50 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <strong className="block">{m.algorithm_name}</strong>
                      <span className="text-[10px] text-slate-400">
                        {m.problem_type} • Score: {m.test_score !== null ? m.test_score : m.train_score}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteModel(m.model_id);
                      }}
                      className="p-1 hover:text-rose-400 text-slate-500 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Training Results & Live Playground (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {trainingResult ? (
            <div className="space-y-5">
              {/* Results Hero Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/30 border border-indigo-500/30 rounded-2xl p-5 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 capitalize">
                        {trainingResult.problem_type}
                      </span>
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        {trainingResult.training_time_ms} ms
                      </span>
                    </div>
                    <h3 className="text-xl font-black text-white">{trainingResult.algorithm_name}</h3>
                    {trainingResult.target_column && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        Target: <strong className="text-slate-200">{trainingResult.target_column}</strong>
                      </p>
                    )}
                  </div>

                  {/* Primary Score */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-center shrink-0">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      {trainingResult.problem_type === 'classification' ? 'Test Accuracy' : trainingResult.problem_type === 'regression' ? 'Test R² Score' : 'Silhouette'}
                    </span>
                    <span className="text-2xl font-black text-emerald-400">
                      {trainingResult.test_score !== null ? `${(trainingResult.test_score * 100).toFixed(1)}%` : trainingResult.metrics?.silhouette_score || 'Done'}
                    </span>
                  </div>
                </div>

                {/* Metrics Breakdown Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-center">
                  {trainingResult.problem_type === 'classification' && (
                    <>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">Precision</span>
                        <span className="text-sm font-bold text-white">{(trainingResult.metrics?.precision * 100).toFixed(1)}%</span>
                      </div>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">Recall</span>
                        <span className="text-sm font-bold text-white">{(trainingResult.metrics?.recall * 100).toFixed(1)}%</span>
                      </div>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">F1 Score</span>
                        <span className="text-sm font-bold text-indigo-400">{(trainingResult.metrics?.f1_score * 100).toFixed(1)}%</span>
                      </div>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">Train Acc</span>
                        <span className="text-sm font-bold text-slate-300">{(trainingResult.train_score * 100).toFixed(1)}%</span>
                      </div>
                    </>
                  )}

                  {trainingResult.problem_type === 'regression' && (
                    <>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">MAE</span>
                        <span className="text-sm font-bold text-white">{trainingResult.metrics?.mae?.toLocaleString()}</span>
                      </div>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">RMSE</span>
                        <span className="text-sm font-bold text-white">{trainingResult.metrics?.rmse?.toLocaleString()}</span>
                      </div>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">Train R²</span>
                        <span className="text-sm font-bold text-indigo-400">{(trainingResult.train_score * 100).toFixed(1)}%</span>
                      </div>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">Samples</span>
                        <span className="text-sm font-bold text-slate-300">{trainingResult.metrics?.test_samples} test</span>
                      </div>
                    </>
                  )}

                  {trainingResult.problem_type === 'clustering' && (
                    <>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">Clusters</span>
                        <span className="text-sm font-bold text-white">{trainingResult.metrics?.n_clusters}</span>
                      </div>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">Silhouette</span>
                        <span className="text-sm font-bold text-emerald-400">{trainingResult.metrics?.silhouette_score}</span>
                      </div>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">Calinski</span>
                        <span className="text-sm font-bold text-indigo-400">{trainingResult.metrics?.calinski_harabasz}</span>
                      </div>
                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 uppercase block mb-0.5">Total Samples</span>
                        <span className="text-sm font-bold text-slate-300">{trainingResult.metrics?.total_samples}</span>
                      </div>
                    </>
                  )}
                </div>

                {/* CV Folds Score Bar if present */}
                {trainingResult.cv_scores && (
                  <div className="mt-4 pt-3 border-t border-slate-800/60">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                      Cross-Validation ({trainingResult.cv_scores.length} Folds) — Mean: {(trainingResult.cv_mean * 100).toFixed(1)}% ± {(trainingResult.cv_std * 100).toFixed(1)}%
                    </span>
                    <div className="flex gap-1.5">
                      {trainingResult.cv_scores.map((score, i) => (
                        <div key={i} className="flex-1 bg-slate-950 border border-slate-800 p-2 rounded-lg text-center">
                          <span className="text-[9px] text-slate-500 block">Fold {i + 1}</span>
                          <strong className="text-xs text-indigo-300">{(score * 100).toFixed(1)}%</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sub-tab navigation */}
              <div className="flex border-b border-slate-800 gap-1 text-xs font-semibold">
                {[
                  { id: 'features', label: 'Feature Importances' },
                  ...(trainingResult.report_summary?.confusion_matrix ? [{ id: 'confusion', label: 'Confusion Matrix' }] : []),
                  { id: 'predict', label: 'Live Inference Playground' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-4 rounded-t-xl transition ${
                      activeTab === tab.id
                        ? 'bg-slate-900 border-t border-x border-slate-800 text-indigo-400 font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content: Feature Importances */}
              {activeTab === 'features' && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Relative Feature Importances
                  </h4>
                  {trainingResult.feature_importances?.length > 0 ? (
                    <div className="space-y-2.5">
                      {trainingResult.feature_importances.map(f => (
                        <div key={f.feature} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-300 font-medium">{f.feature}</span>
                            <span className="text-indigo-400 font-mono font-bold">{f.percentage}%</span>
                          </div>
                          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                            <div
                              className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                              style={{ width: `${Math.max(2, Math.min(100, f.percentage))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Feature importance calculation is not applicable for this model architecture.
                    </p>
                  )}
                </div>
              )}

              {/* Tab Content: Confusion Matrix */}
              {activeTab === 'confusion' && trainingResult.report_summary?.confusion_matrix && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Confusion Matrix Breakdown
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-center border-collapse text-xs">
                      <thead>
                        <tr>
                          <th className="p-2 text-slate-500 text-left">Actual \ Predicted</th>
                          {trainingResult.report_summary.confusion_matrix.labels.map(l => (
                            <th key={l} className="p-2 text-indigo-400 font-bold">{l}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {trainingResult.report_summary.confusion_matrix.matrix.map((row, rIdx) => (
                          <tr key={rIdx} className="border-t border-slate-800/80">
                            <td className="p-2 text-left font-semibold text-slate-300">
                              {trainingResult.report_summary.confusion_matrix.labels[rIdx]}
                            </td>
                            {row.map((val, cIdx) => (
                              <td
                                key={cIdx}
                                className={`p-2 font-bold ${
                                  rIdx === cIdx
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                    : 'bg-slate-950 text-slate-400'
                                }`}
                              >
                                {val}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tab Content: Live Inference Playground */}
              {activeTab === 'predict' && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-white">Live Model Inference Playground</h4>
                      <p className="text-xs text-slate-400">
                        Input test values to generate instant predictions through the trained preprocessing pipeline.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {trainingResult.features_used?.map(feat => (
                      <div key={feat} className="space-y-1">
                        <label className="text-[11px] font-medium text-slate-400 block truncate" title={feat}>
                          {feat}
                        </label>
                        <input
                          type="text"
                          placeholder="value"
                          value={testInput[feat] ?? ''}
                          onChange={(e) => setTestInput({ ...testInput, [feat]: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={handlePredict}
                    disabled={isPredicting}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition flex items-center gap-2 cursor-pointer shadow-md shadow-indigo-600/20"
                  >
                    {isPredicting ? (
                      <span>Computing prediction...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Run Live Prediction</span>
                      </>
                    )}
                  </button>

                  {/* Prediction Response Card */}
                  {predictionResult && (
                    <div className="bg-slate-950 border border-emerald-500/40 rounded-xl p-4 space-y-3">
                      <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                        Prediction Result
                      </span>
                      <div className="flex items-center gap-3">
                        <div className="text-2xl font-black text-white">
                          {String(predictionResult.prediction)}
                        </div>
                        {predictionResult.probabilities && (
                          <div className="flex flex-wrap gap-2 text-xs">
                            {Object.entries(predictionResult.probabilities).map(([cls, prob]) => (
                              <span key={cls} className="px-2 py-0.5 bg-slate-900 border border-slate-800 rounded text-slate-300">
                                {cls}: <strong>{(prob * 100).toFixed(1)}%</strong>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-16 bg-slate-900 border border-slate-800 rounded-2xl text-center">
              <Cpu className="w-12 h-12 text-slate-600 mb-3 animate-pulse" />
              <h3 className="text-base font-bold text-slate-300 mb-1">Ready for Model Training</h3>
              <p className="text-xs text-slate-500 max-w-sm mb-4">
                Select your target column, feature subset, and hyperparameter configuration, then click "Train Model" to start fitting.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModelTraining;
