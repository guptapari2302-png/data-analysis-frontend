import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FlaskConical,
  Sparkles,
  Play,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Layers,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  Info,
  Sliders,
  Trash2,
  Download,
  RotateCcw,
  Zap,
  Check,
  TrendingUp,
  FileSpreadsheet
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { hypothesisAPI, datasetAPI } from '../services/api';

const TEST_OPTIONS = [
  { id: 'independent_t_test', label: "Independent Samples Student's t-test", category: 'Two-Group', desc: 'Compares means of two independent groups (assumes normality & equal variance).' },
  { id: 'welch_t_test', label: "Welch's t-test", category: 'Two-Group', desc: 'Robust two-group mean comparison when variances are unequal.' },
  { id: 'mann_whitney_u', label: 'Mann-Whitney U Test', category: 'Two-Group (Non-parametric)', desc: 'Rank-based difference test; does not assume normality.' },
  { id: 'paired_t_test', label: 'Paired Samples t-test', category: 'Paired Comparison', desc: 'Compares repeated measurements on the same subjects (before/after).' },
  { id: 'one_way_anova', label: 'One-Way Analysis of Variance (ANOVA)', category: 'Multi-Group', desc: 'Compares means across 3 or more independent categorical groups.' },
  { id: 'kruskal_wallis', label: 'Kruskal-Wallis H-Test', category: 'Multi-Group (Non-parametric)', desc: 'Non-parametric alternative to ANOVA using ranks.' },
  { id: 'chi_square', label: "Pearson's Chi-Square Test of Independence", category: 'Categorical Association', desc: 'Tests relationship between two categorical variables in a contingency table.' },
  { id: 'pearson_correlation', label: 'Pearson Product-Moment Correlation', category: 'Correlation', desc: 'Evaluates linear association between two continuous variables.' },
  { id: 'spearman_correlation', label: 'Spearman Rank Correlation', category: 'Correlation (Non-parametric)', desc: 'Tests monotonic relationship using ranks.' },
  { id: 'shapiro_wilk', label: 'Shapiro-Wilk Normality Test', category: 'Distribution', desc: 'Tests whether a continuous feature follows a normal distribution.' },
];

export const HypothesisTesting = () => {
  const navigate = useNavigate();
  const { activeDatasetId, datasetSummary, showToast } = useDataset();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState('generator'); // 'generator', 'builder', 'results'

  // Candidate Hypotheses
  const [candidateHypotheses, setCandidateHypotheses] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // Manual Builder State
  const [selectedTest, setSelectedTest] = useState('independent_t_test');
  const [depVar, setDepVar] = useState('');
  const [indepVar, setIndepVar] = useState('');
  const [group1Val, setGroup1Val] = useState('');
  const [group2Val, setGroup2Val] = useState('');
  const [alphaVal, setAlphaVal] = useState(0.05);
  const [alternative, setAlternative] = useState('two-sided');
  const [customQuestion, setCustomQuestion] = useState('');

  // Execution & Live Result State
  const [activeTestResult, setActiveTestResult] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);

  // Saved Results List
  const [savedResults, setSavedResults] = useState([]);
  const [applyBonferroni, setApplyBonferroni] = useState(false);

  // Fetch saved results & generate candidates on mount
  useEffect(() => {
    if (!activeDatasetId) return;

    // Load existing tested hypotheses
    hypothesisAPI.getResults(activeDatasetId)
      .then((res) => {
        if (res.data?.success) {
          setSavedResults(res.data.data.results || []);
        }
      })
      .catch((err) => console.error('Failed to load results:', err));

    // Auto-generate candidate hypotheses
    generateCandidates();
  }, [activeDatasetId]);

  // Set default variables for builder
  useEffect(() => {
    if (!datasetSummary) return;
    const numCols = datasetSummary.numerical_columns || [];
    const catCols = datasetSummary.categorical_columns || [];

    if (numCols.length > 0 && !depVar) setDepVar(numCols[0]);
    if (catCols.length > 0 && !indepVar) setIndepVar(catCols[0]);
  }, [datasetSummary]);

  // Fetch available categories when grouping column changes
  const [availableGroups, setAvailableGroups] = useState([]);
  useEffect(() => {
    if (!activeDatasetId || !indepVar || !datasetSummary) return;
    const colProf = datasetSummary.columns_profile?.find((c) => c.name === indepVar);
    if (colProf?.top_categories) {
      const cats = colProf.top_categories.map((c) => c.label);
      setAvailableGroups(cats);
      if (cats.length >= 2) {
        setGroup1Val(cats[0]);
        setGroup2Val(cats[1]);
      }
    }
  }, [activeDatasetId, indepVar, datasetSummary]);

  if (!activeDatasetId) {
    return (
      <div className="max-w-md mx-auto my-16 text-center space-y-4 p-8 rounded-3xl bg-white border border-slate-200 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
          <FlaskConical className="w-7 h-7" />
        </div>
        <h3 className="text-base font-bold text-slate-800">No Dataset Loaded</h3>
        <p className="text-xs text-slate-500">
          Upload or choose a sample dataset on the Data Insertion page to formulate and execute statistical tests.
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

  // Generate candidate hypotheses
  const generateCandidates = async () => {
    setIsGenerating(true);
    try {
      const res = await hypothesisAPI.generate(activeDatasetId);
      if (res.data?.success) {
        setCandidateHypotheses(res.data.data);
      }
    } catch (err) {
      console.error('Failed to generate hypotheses:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Run a candidate hypothesis directly
  const runCandidateHypothesis = async (hypo) => {
    setIsExecuting(true);
    try {
      const payload = {
        test_type: hypo.suggested_test,
        dependent_variable: hypo.dependent_variable,
        independent_variable: hypo.independent_variable,
        group1: hypo.group1 || undefined,
        group2: hypo.group2 || undefined,
        alpha: 0.05,
        alternative: 'two-sided',
        title: hypo.title,
        research_question: hypo.research_question,
        save_result: true,
      };

      const res = await hypothesisAPI.test(activeDatasetId, payload);
      if (res.data?.success) {
        setActiveTestResult(res.data.data);
        showToast(`Tested: ${res.data.data.test_name}`, 'success');
        // Refresh saved results
        const resList = await hypothesisAPI.getResults(activeDatasetId);
        if (resList.data?.success) setSavedResults(resList.data.data.results || []);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsExecuting(false);
    }
  };

  // Run manual builder test
  const handleExecuteManualTest = async () => {
    setIsExecuting(true);
    try {
      const payload = {
        test_type: selectedTest,
        dependent_variable: depVar,
        independent_variable: indepVar,
        group1: group1Val || undefined,
        group2: group2Val || undefined,
        alpha: Number(alphaVal),
        alternative,
        title: customQuestion ? customQuestion.slice(0, 50) : `${selectedTest}`,
        research_question: customQuestion || `Is there a significant effect between ${indepVar} and ${depVar}?`,
        save_result: true,
      };

      const res = await hypothesisAPI.test(activeDatasetId, payload);
      if (res.data?.success) {
        setActiveTestResult(res.data.data);
        showToast(`Executed: ${res.data.data.test_name}`, 'success');
        const resList = await hypothesisAPI.getResults(activeDatasetId);
        if (resList.data?.success) setSavedResults(resList.data.data.results || []);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsExecuting(false);
    }
  };

  // Delete saved result
  const handleDeleteResult = async (id) => {
    try {
      const res = await hypothesisAPI.deleteResult(activeDatasetId, id);
      if (res.data?.success) {
        setSavedResults((prev) => prev.filter((r) => r.id !== id));
        if (activeTestResult?.id === id) setActiveTestResult(null);
        showToast('Hypothesis result removed.', 'info');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Export results to CSV
  const handleExportCSV = () => {
    if (savedResults.length === 0) return;
    const headers = ['Title', 'Test Name', 'Statistic', 'P-Value', 'Alpha', 'Decision', 'Effect Size', 'Effect Size Name', 'Effect Magnitude', 'H0', 'H1'];
    const rows = savedResults.map((r) => [
      `"${r.title || ''}"`,
      `"${r.test_name || ''}"`,
      r.test_statistic,
      r.p_value,
      r.alpha,
      `"${r.decision || ''}"`,
      r.effect_size ?? 'N/A',
      `"${r.effect_size_name || ''}"`,
      `"${r.effect_magnitude || ''}"`,
      `"${r.h0 || ''}"`,
      `"${r.h1 || ''}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `hypothesis_results_${datasetSummary?.filename || 'dataset'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const numCols = datasetSummary?.numerical_columns || [];
  const catCols = datasetSummary?.categorical_columns || [];
  const allCols = [...numCols, ...catCols];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Hypothesis Generation & Statistical Testing</h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-mono border border-purple-200">
              SciPy & Statsmodels Engine
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Formulate testable research questions, verify underlying mathematical assumptions, calculate exact effect sizes, and generate frequentist conclusions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/features')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
          >
            <span>Proceed to Features</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'generator', label: 'AI & Suggested Hypotheses', icon: Sparkles, badge: `${candidateHypotheses.length}` },
          { id: 'builder', label: 'Manual Hypothesis Builder', icon: Sliders },
          { id: 'results', label: 'Evidence & Saved Report', icon: FileSpreadsheet, badge: `${savedResults.length}` },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                  activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: AI & SUGGESTED HYPOTHESES */}
      {activeTab === 'generator' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                Scientifically Formulated Hypotheses
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically inspected features, target labels, and categorical group structures.
              </p>
            </div>
            <button
              onClick={generateCandidates}
              disabled={isGenerating}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {candidateHypotheses.map((hypo) => (
              <div
                key={hypo.id}
                className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs hover:border-purple-300 transition-all space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                      {hypo.suggested_test.replace(/_/g, ' ').toUpperCase()}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {hypo.independent_variable} ↔ {hypo.dependent_variable}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 leading-snug">{hypo.title}</h4>
                  <p className="text-xs font-medium text-purple-950/80 italic">"{hypo.research_question}"</p>

                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] space-y-1 font-mono">
                    <p className="text-slate-600">
                      <strong className="text-slate-800">H₀:</strong> {hypo.null_hypothesis}
                    </p>
                    <p className="text-slate-600">
                      <strong className="text-slate-800">H₁:</strong> {hypo.alternative_hypothesis}
                    </p>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed">{hypo.test_reason}</p>

                  {/* Assumptions */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {hypo.assumptions?.map((assump, aIdx) => (
                      <span key={aIdx} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        • {assump}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-mono">α = 0.05</span>
                  <button
                    onClick={() => runCandidateHypothesis(hypo)}
                    disabled={isExecuting}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-50 transition-all hover:scale-[1.02]"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Test Hypothesis</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: MANUAL HYPOTHESIS BUILDER */}
      {activeTab === 'builder' && (
        <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple-600" />
              Interactive Statistical Hypothesis Builder
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select specific tests, independent/dependent variables, group levels, and confidence levels.
            </p>
          </div>

          {/* Test Selector Grid */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-2">1. Choose Statistical Test:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {TEST_OPTIONS.map((t) => {
                const isSelected = selectedTest === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTest(t.id)}
                    className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all ${
                      isSelected
                        ? 'border-purple-500 bg-purple-50/50 text-purple-950 shadow-2xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 uppercase">
                        {t.category}
                      </span>
                    </div>
                    <strong className="block text-slate-900 leading-snug">{t.label}</strong>
                    <span className="text-[10px] text-slate-400 mt-1 block leading-relaxed">{t.desc}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Variables and Parameters Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-200">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Dependent Variable (Outcome)
              </label>
              <select
                value={depVar}
                onChange={(e) => setDepVar(e.target.value)}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-purple-500 font-medium"
              >
                {allCols.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Independent Variable (Factor / Group)
              </label>
              <select
                value={indepVar}
                onChange={(e) => setIndepVar(e.target.value)}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-purple-500 font-medium"
              >
                {allCols.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {(selectedTest === 'independent_t_test' || selectedTest === 'welch_t_test' || selectedTest === 'mann_whitney_u') && (
              <>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Group 1 Level</label>
                  <select
                    value={group1Val}
                    onChange={(e) => setGroup1Val(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none font-medium"
                  >
                    {availableGroups.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Group 2 Level</label>
                  <select
                    value={group2Val}
                    onChange={(e) => setGroup2Val(e.target.value)}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none font-medium"
                  >
                    {availableGroups.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Significance Level (α)
              </label>
              <select
                value={alphaVal}
                onChange={(e) => setAlphaVal(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none font-mono font-medium"
              >
                <option value={0.01}>α = 0.01 (99% Confidence)</option>
                <option value={0.05}>α = 0.05 (95% Confidence - Standard)</option>
                <option value={0.10}>α = 0.10 (90% Confidence)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Alternative (H₁)</label>
              <select
                value={alternative}
                onChange={(e) => setAlternative(e.target.value)}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl focus:outline-none font-medium"
              >
                <option value="two-sided">Two-Sided (≠ Different)</option>
                <option value="greater">Greater (&gt; Directional)</option>
                <option value="less">Less (&lt; Directional)</option>
              </select>
            </div>
          </div>

          {/* Research Question */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Custom Research Question (Optional):
            </label>
            <input
              type="text"
              placeholder={`e.g. Does ${depVar} differ significantly across ${indepVar}?`}
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExecuteManualTest}
              disabled={isExecuting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-50 transition-all hover:scale-[1.02]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Execute Statistical Test</span>
            </button>
          </div>
        </div>
      )}

      {/* LIVE TEST RESULT DISPLAY (IF A TEST WAS JUST EXECUTED) */}
      {activeTestResult && (
        <div className="p-6 rounded-3xl bg-white border-2 border-purple-200 shadow-md space-y-5 animate-in zoom-in-95 duration-200">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                Latest Test Execution
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                {activeTestResult.test_name}
              </h3>
              <p className="text-xs text-purple-900 italic font-medium mt-0.5">
                "{activeTestResult.research_question}"
              </p>
            </div>

            {/* Decision Badge */}
            <div
              className={`px-4 py-2 rounded-2xl text-xs font-extrabold border flex items-center gap-2 ${
                activeTestResult.is_significant
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-amber-50 text-amber-800 border-amber-300'
              }`}
            >
              {activeTestResult.is_significant ? (
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-amber-600" />
              )}
              <span>{activeTestResult.decision}</span>
            </div>
          </div>

          {/* Test Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Test Statistic</span>
              <strong className="text-lg font-mono text-slate-900">{activeTestResult.test_statistic}</strong>
            </div>

            <div className={`p-3 rounded-2xl border ${
              activeTestResult.is_significant ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-50 border-slate-100'
            }`}>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Calculated P-Value</span>
              <strong className={`text-lg font-mono ${activeTestResult.is_significant ? 'text-emerald-700' : 'text-slate-900'}`}>
                {activeTestResult.p_value}
              </strong>
              <span className="text-[10px] text-slate-400 block">α = {activeTestResult.alpha}</span>
            </div>

            {activeTestResult.effect_size !== null && activeTestResult.effect_size !== undefined && (
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">
                  {activeTestResult.effect_size_name}
                </span>
                <strong className="text-lg font-mono text-purple-700">{activeTestResult.effect_size}</strong>
                <span className="text-[10px] text-slate-500 block font-sans">
                  {activeTestResult.effect_magnitude} Effect
                </span>
              </div>
            )}

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Degrees of Freedom</span>
              <strong className="text-lg font-mono text-slate-700">{activeTestResult.degrees_of_freedom ?? 'N/A'}</strong>
            </div>
          </div>

          {/* Assumptions Verification Checklist */}
          {activeTestResult.assumptions && activeTestResult.assumptions.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Underlying Assumption Checks:
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {activeTestResult.assumptions.map((assump, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200/60">
                    {assump.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    <span className="text-slate-700 font-medium">{assump.name}:</span>
                    <span className={`font-mono text-[11px] ${assump.passed ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}`}>
                      {assump.passed ? 'Satisfied' : 'Violated (See Caution)'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Plain-English Scientific Interpretation */}
          <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-100 text-xs text-purple-950 space-y-1">
            <h4 className="font-bold uppercase tracking-wider text-purple-900 text-[11px]">
              Scientific Frequentist Interpretation:
            </h4>
            <p className="leading-relaxed text-slate-700">{activeTestResult.interpretation}</p>
          </div>
        </div>
      )}

      {/* TAB 3: EVIDENCE & SAVED REPORT */}
      {activeTab === 'results' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Tested Hypotheses & Evidence Report</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Audit table of all executed statistical tests with multiple testing corrections.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Bonferroni correction toggle */}
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  checked={applyBonferroni}
                  onChange={(e) => setApplyBonferroni(e.target.checked)}
                  className="rounded text-purple-600 focus:ring-purple-500"
                />
                <span>Apply Bonferroni FWER Correction</span>
              </label>

              <button
                onClick={handleExportCSV}
                disabled={savedResults.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {savedResults.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-400">
              <FlaskConical className="w-8 h-8 mx-auto mb-2 opacity-40 text-purple-500" />
              <p className="font-bold text-slate-600">No Hypotheses Tested Yet</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Use the AI Generator or Manual Builder to formulate and test hypotheses.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100/70 border-b border-slate-200 font-semibold text-slate-600 text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Hypothesis / Test</th>
                      <th className="py-3 px-3">Test Statistic</th>
                      <th className="py-3 px-3">P-Value</th>
                      <th className="py-3 px-3">Decision</th>
                      <th className="py-3 px-3">Effect Size</th>
                      {applyBonferroni && <th className="py-3 px-3">Bonferroni α</th>}
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-mono">
                    {savedResults.map((r) => {
                      const isReject = applyBonferroni ? r.bonferroni_significant : r.is_significant;

                      return (
                        <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-4 font-sans font-medium text-slate-900 max-w-xs">
                            <span className="font-bold block truncate">{r.title || r.test_name}</span>
                            <span className="text-[10px] text-slate-500 font-mono">{r.test_name}</span>
                          </td>
                          <td className="py-3 px-3 font-bold">{r.test_statistic}</td>
                          <td className="py-3 px-3">
                            <span className={`font-bold ${isReject ? 'text-emerald-600' : 'text-slate-700'}`}>
                              {r.p_value}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-sans">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isReject ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {isReject ? 'Reject H₀' : 'Fail to Reject H₀'}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            {r.effect_size !== null && r.effect_size !== undefined ? (
                              <span>
                                {r.effect_size} <span className="text-[10px] text-slate-400 font-sans">({r.effect_magnitude})</span>
                              </span>
                            ) : (
                              'N/A'
                            )}
                          </td>
                          {applyBonferroni && (
                            <td className="py-3 px-3 text-purple-700 font-bold">
                              {r.bonferroni_alpha ?? r.alpha}
                            </td>
                          )}
                          <td className="py-3 px-3 text-right font-sans">
                            <button
                              onClick={() => handleDeleteResult(r.id)}
                              className="p-1 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600 transition-colors"
                              title="Delete result"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
