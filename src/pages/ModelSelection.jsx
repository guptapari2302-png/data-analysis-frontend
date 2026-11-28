import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Brain,
  Sparkles,
  Layers,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Eye,
  Sliders,
  Scale,
  Activity,
  Check,
  ChevronDown,
  ChevronUp,
  X,
  RefreshCw,
  Cpu
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { modelsAPI } from '../services/api';

export const ModelSelection = () => {
  const navigate = useNavigate();
  const { activeDatasetId, datasetSummary, showToast } = useDataset();

  // State
  const [candidates, setCandidates] = useState([]);
  const [selectedTarget, setSelectedTarget] = useState('');
  const [problemType, setProblemType] = useState('auto'); // 'auto', 'classification', 'regression', 'clustering'
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const [expandedAlgoId, setExpandedAlgoId] = useState(null);
  const [compareList, setCompareList] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  // Load target candidates on mount / dataset change
  useEffect(() => {
    if (!activeDatasetId) return;

    let isMounted = true;
    const fetchTargets = async () => {
      try {
        const res = await modelsAPI.getTargets(activeDatasetId);
        if (isMounted && res.data?.data?.candidates) {
          const cands = res.data.data.candidates;
          setCandidates(cands);
          if (cands.length > 0 && !selectedTarget) {
            setSelectedTarget(cands[0].column);
          }
        }
      } catch (err) {
        console.error('Failed to load target candidates', err);
      }
    };

    fetchTargets();
    return () => { isMounted = false; };
  }, [activeDatasetId]);

  // Fetch recommendations whenever target or problem type changes
  useEffect(() => {
    if (!activeDatasetId) return;
    fetchRecommendations();
  }, [activeDatasetId, selectedTarget, problemType]);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const payload = {
        target_column: selectedTarget || null,
        problem_type: problemType === 'auto' ? null : problemType,
      };
      const res = await modelsAPI.recommend(activeDatasetId, payload);
      if (res.data?.data) {
        setRecommendations(res.data.data);
      }
    } catch (err) {
      showToast(err.message || 'Failed to generate recommendations', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleCompare = (algo) => {
    if (compareList.some(item => item.id === algo.id)) {
      setCompareList(compareList.filter(item => item.id !== algo.id));
    } else {
      if (compareList.length >= 3) {
        showToast('You can compare up to 3 algorithms simultaneously.', 'warning');
        return;
      }
      setCompareList([...compareList, algo]);
    }
  };

  const handleSelectModel = (algo) => {
    // Save selected model config in localStorage or pass in navigation state
    try {
      localStorage.setItem('datalens_selected_model', JSON.stringify({
        model_id: algo.id,
        model_name: algo.name,
        target_column: selectedTarget,
        problem_type: recommendations?.dataset_profile?.problem_type || 'classification',
        hyperparameters: algo.hyperparameters,
      }));
    } catch (_) {}
    showToast(`Selected ${algo.name} for training.`, 'success');
    navigate('/model-training');
  };

  if (!activeDatasetId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-slate-900 border border-slate-800 rounded-2xl m-6">
        <Brain className="w-16 h-16 text-indigo-400 mb-4 animate-pulse" />
        <h2 className="text-2xl font-bold text-slate-100 mb-2">No Active Dataset Selected</h2>
        <p className="text-slate-400 max-w-md mb-6">
          Upload or select a dataset from the Data Workspace to receive intelligent machine learning model recommendations.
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

  const profile = recommendations?.dataset_profile;
  const algorithms = recommendations?.algorithms || [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Intelligent Model Selection</h1>
              <p className="text-sm text-slate-400">
                Automated task detection, algorithm suitability scoring, and architecture recommendations tailored to your dataset profile.
              </p>
            </div>
          </div>
        </div>

        {compareList.length > 0 && (
          <button
            onClick={() => setShowCompareModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl shadow-lg shadow-indigo-600/20 transition"
          >
            <Scale className="w-4 h-4" />
            Compare Selected ({compareList.length})
          </button>
        )}
      </div>

      {/* Target & Problem Configuration Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
          {/* Target Variable Selector */}
          <div className="md:col-span-6 space-y-2">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span>Target Variable (Supervised)</span>
              {candidates.length > 0 && (
                <span className="text-[11px] text-indigo-400 normal-case font-normal flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Auto-detected candidate: {candidates[0]?.column}
                </span>
              )}
            </label>
            <select
              value={selectedTarget}
              onChange={(e) => setSelectedTarget(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition"
            >
              <option value="">(None - Unsupervised Clustering)</option>
              {datasetSummary?.columns_profile?.map((c) => {
                const cand = candidates.find(item => item.column === c.name);
                return (
                  <option key={c.name} value={c.name}>
                    {c.name} {cand ? `⭐ (${cand.suggested_type} - ${Math.round(cand.confidence * 100)}% match)` : `(${c.inferred_type})`}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Problem Type Toggle */}
          <div className="md:col-span-4 space-y-2">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
              Problem Type Mode
            </label>
            <div className="grid grid-cols-4 gap-1 bg-slate-950 p-1 border border-slate-800 rounded-xl text-xs font-medium">
              {[
                { id: 'auto', label: 'Auto' },
                { id: 'classification', label: 'Classify' },
                { id: 'regression', label: 'Regress' },
                { id: 'clustering', label: 'Cluster' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setProblemType(tab.id)}
                  className={`py-2 px-2 text-center rounded-lg transition ${
                    problemType === tab.id
                      ? 'bg-indigo-600 text-white font-semibold shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Refresh Action */}
          <div className="md:col-span-2">
            <button
              onClick={fetchRecommendations}
              disabled={loading}
              className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2 border border-slate-700/60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
              Re-analyze
            </button>
          </div>
        </div>
      </div>

      {/* Dataset Health & Feasibility Profile */}
      {profile && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center gap-2 mb-4 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Activity className="w-4 h-4 text-indigo-400" />
            Dataset Feasibility Profile
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
            <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">Inferred Task</span>
              <span className="text-sm font-bold text-indigo-400 capitalize">{profile.problem_type}</span>
            </div>

            <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">Sample Count (N)</span>
              <span className="text-sm font-bold text-white">{profile.n_samples.toLocaleString()} rows</span>
            </div>

            <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">Feature Count (P)</span>
              <span className="text-sm font-bold text-white">{profile.n_features} features</span>
            </div>

            <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">Ratio (N / P)</span>
              <span className={`text-sm font-bold ${profile.sample_to_feature_ratio >= 10 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {profile.sample_to_feature_ratio} : 1
              </span>
            </div>

            <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3 col-span-2 md:col-span-1">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block mb-1">Class Balance</span>
              <span className="text-sm font-bold text-white">
                {profile.class_imbalance_ratio ? `${(profile.class_imbalance_ratio * 100).toFixed(0)}% balance` : 'N/A'}
              </span>
            </div>
          </div>

          <div className="mt-3 text-xs text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/50 flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span>{profile.inference_reason}</span>
          </div>
        </div>
      )}

      {/* Model Recommendations Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-400" />
            Recommended Algorithms ({algorithms.length})
          </h2>
          <span className="text-xs text-slate-400">Sorted by empirical dataset suitability</span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 bg-slate-900 border border-slate-800 rounded-2xl">
            <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
            <p className="text-sm text-slate-300">Evaluating algorithms against dataset distributions...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {algorithms.map((algo, index) => {
              const isExpanded = expandedAlgoId === algo.id;
              const isCompared = compareList.some(item => item.id === algo.id);

              return (
                <div
                  key={algo.id}
                  className={`bg-slate-900 border rounded-2xl p-5 transition shadow-lg ${
                    index === 0
                      ? 'border-indigo-500/40 bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/20'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Left: Score Badge & Title */}
                    <div className="flex items-start gap-4">
                      {/* Match Score Badge */}
                      <div className="flex flex-col items-center justify-center w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800 shrink-0">
                        <span className={`text-xl font-extrabold ${algo.score >= 90 ? 'text-emerald-400' : algo.score >= 75 ? 'text-indigo-400' : 'text-amber-400'}`}>
                          {algo.score}%
                        </span>
                        <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold">Match</span>
                      </div>

                      {/* Name & Metadata */}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-white">{algo.name}</h3>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                            {algo.category}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            algo.recommendation_tier === 'Highly Recommended'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                          }`}>
                            {algo.recommendation_tier}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">{algo.reason}</p>
                      </div>
                    </div>

                    {/* Right: Quick Metrics & CTAs */}
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-slate-400">
                          Speed: <strong className="text-slate-200">{algo.training_speed}</strong>
                        </span>
                        <span className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-slate-400">
                          Interpretability: <strong className="text-slate-200">{algo.interpretability}</strong>
                        </span>
                      </div>

                      {/* Compare toggle */}
                      <button
                        onClick={() => toggleCompare(algo)}
                        className={`p-2 rounded-xl border text-xs font-medium transition flex items-center gap-1.5 ${
                          isCompared
                            ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                        title="Add to comparison"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        {isCompared ? 'Compared' : 'Compare'}
                      </button>

                      {/* Select & Train */}
                      <button
                        onClick={() => handleSelectModel(algo)}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/20 transition flex items-center gap-1.5"
                      >
                        Select & Train <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      {/* Expand Details */}
                      <button
                        onClick={() => setExpandedAlgoId(isExpanded ? null : algo.id)}
                        className="p-2 text-slate-400 hover:text-slate-200 rounded-xl hover:bg-slate-800 transition"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Details Drawer */}
                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      {/* Pros */}
                      <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800/60 space-y-2">
                        <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Key Advantages
                        </span>
                        <ul className="space-y-1.5 text-slate-300">
                          {algo.pros.map((pro, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-emerald-400 font-bold">•</span>
                              <span>{pro}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Cons */}
                      <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800/60 space-y-2">
                        <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" /> Limitations & Trade-offs
                        </span>
                        <ul className="space-y-1.5 text-slate-300">
                          {algo.cons.map((con, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-amber-400 font-bold">•</span>
                              <span>{con}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Hyperparameters & Best For */}
                      <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800/60 space-y-3">
                        <div>
                          <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider block mb-1">
                            Best Applied To
                          </span>
                          <p className="text-slate-300 leading-relaxed">{algo.best_for}</p>
                        </div>

                        <div>
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                            Default Hyperparameters
                          </span>
                          <div className="bg-slate-900 p-2 rounded-lg font-mono text-[11px] text-slate-300 border border-slate-800">
                            {JSON.stringify(algo.hyperparameters, null, 2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Side-by-Side Comparison Modal */}
      {showCompareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-indigo-400" />
                <h3 className="text-lg font-bold text-white">Algorithm Comparison</h3>
              </div>
              <button
                onClick={() => setShowCompareModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-3 gap-4">
                {compareList.map((algo) => (
                  <div key={algo.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
                    <div className="text-center pb-3 border-b border-slate-800">
                      <span className="text-2xl font-black text-indigo-400">{algo.score}%</span>
                      <h4 className="font-bold text-white text-sm mt-1">{algo.name}</h4>
                      <span className="text-[11px] text-slate-400">{algo.category}</span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-slate-500 uppercase font-semibold text-[10px] block">Tier</span>
                        <span className="text-slate-200">{algo.recommendation_tier}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 uppercase font-semibold text-[10px] block">Speed</span>
                        <span className="text-slate-200">{algo.training_speed}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 uppercase font-semibold text-[10px] block">Interpretability</span>
                        <span className="text-slate-200">{algo.interpretability}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">Pros</span>
                      <ul className="text-[11px] text-slate-300 space-y-1">
                        {algo.pros.slice(0, 2).map((p, i) => (
                          <li key={i}>• {p}</li>
                        ))}
                      </ul>
                    </div>

                    <button
                      onClick={() => {
                        setShowCompareModal(false);
                        handleSelectModel(algo);
                      }}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition"
                    >
                      Select Algorithm
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModelSelection;
