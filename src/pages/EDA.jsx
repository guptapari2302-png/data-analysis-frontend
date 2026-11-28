import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  TrendingUp,
  PieChart as PieIcon,
  ScatterChart as ScatterIcon,
  Table as TableIcon,
  Sliders,
  HelpCircle,
  Sparkles,
  ArrowRight,
  Filter,
  Layers,
  Flame,
  AlertCircle,
  Calendar,
  Hash,
  Type,
  Maximize2
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  ScatterChart,
  Scatter,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useDataset } from '../context/DatasetContext';
import { edaAPI } from '../services/api';

const CHART_COLORS = [
  '#2563eb', '#7c3aed', '#059669', '#d97706', '#dc2626',
  '#0284c7', '#4f46e5', '#16a34a', '#ea580c', '#9333ea',
];

export const EDA = () => {
  const navigate = useNavigate();
  const { activeDatasetId, datasetSummary, showToast } = useDataset();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState('charts'); // 'charts', 'numerical', 'categorical', 'correlation', 'diagnostics'

  // Chart Studio Controls
  const [chartType, setChartType] = useState('histogram'); // histogram, barchart, scatterplot, piechart, timeseries, boxplot
  const [xColumn, setXColumn] = useState('');
  const [yColumn, setYColumn] = useState('');
  const [aggregation, setAggregation] = useState('count');
  const [binsCount, setBinsCount] = useState(15);
  const [chartData, setChartData] = useState(null);
  const [isChartLoading, setIsChartLoading] = useState(false);

  // Numerical & Categorical Stats
  const [numericalStats, setNumericalStats] = useState([]);
  const [categoricalStats, setCategoricalStats] = useState([]);
  const [selectedCatCol, setSelectedCatCol] = useState(null);

  // Correlation Matrix
  const [corrMethod, setCorrMethod] = useState('pearson');
  const [corrData, setCorrData] = useState(null);
  const [isCorrLoading, setIsCorrLoading] = useState(false);

  // Missing & Outliers
  const [missingData, setMissingData] = useState(null);
  const [outlierData, setOutlierData] = useState([]);

  // Fetch overview & statistics
  useEffect(() => {
    if (!activeDatasetId) return;

    // Load statistics
    edaAPI.getStatistics(activeDatasetId, 'all')
      .then((res) => {
        if (res.data?.success) {
          const num = res.data.data.numerical || [];
          const cat = res.data.data.categorical || [];
          setNumericalStats(num);
          setCategoricalStats(cat);
          if (cat.length > 0) setSelectedCatCol(cat[0]);

          // Set default X and Y columns
          if (num.length > 0 && !xColumn) {
            setXColumn(num[0].column);
            if (num.length > 1) setYColumn(num[1].column);
          } else if (cat.length > 0 && !xColumn) {
            setXColumn(cat[0].column);
          }
        }
      })
      .catch((err) => console.error('Error fetching statistics:', err));

    // Load missing values & outliers diagnostics
    edaAPI.getMissingValues(activeDatasetId)
      .then((res) => {
        if (res.data?.success) setMissingData(res.data.data);
      })
      .catch((err) => console.error('Error fetching missing values:', err));

    edaAPI.getOutliers(activeDatasetId)
      .then((res) => {
        if (res.data?.success) setOutlierData(res.data.data);
      })
      .catch((err) => console.error('Error fetching outliers:', err));
  }, [activeDatasetId]);

  // Fetch Correlation Matrix whenever method changes
  useEffect(() => {
    if (!activeDatasetId) return;
    setIsCorrLoading(true);
    edaAPI.getCorrelation(activeDatasetId, corrMethod)
      .then((res) => {
        if (res.data?.success) setCorrData(res.data.data);
      })
      .catch((err) => console.error('Error fetching correlations:', err))
      .finally(() => setIsCorrLoading(false));
  }, [activeDatasetId, corrMethod]);

  // Generate Chart Data whenever chart controls change
  useEffect(() => {
    if (!activeDatasetId || !xColumn) return;

    setIsChartLoading(true);
    edaAPI.generateVisualization(activeDatasetId, {
      chart_type: chartType,
      x_column: xColumn,
      y_column: yColumn || undefined,
      aggregation,
      bins: Number(binsCount),
    })
      .then((res) => {
        if (res.data?.success) setChartData(res.data.data);
      })
      .catch((err) => {
        console.error('Failed to generate chart data:', err);
      })
      .finally(() => {
        setIsChartLoading(false);
      });
  }, [activeDatasetId, chartType, xColumn, yColumn, aggregation, binsCount]);

  if (!activeDatasetId) {
    return (
      <div className="max-w-md mx-auto my-16 text-center space-y-4 p-8 rounded-3xl bg-white border border-slate-200 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <BarChart3 className="w-7 h-7" />
        </div>
        <h3 className="text-base font-bold text-slate-800">No Dataset Loaded</h3>
        <p className="text-xs text-slate-500">
          Upload or choose a sample dataset on the Data Insertion page to explore data visualisations and statistical tests.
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

  const numericColNames = numericalStats.map((s) => s.column);
  const categoricalColNames = categoricalStats.map((s) => s.column);
  const allColNames = [...numericColNames, ...categoricalColNames];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Exploratory Data Analysis (EDA)</h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-mono border border-indigo-200">
              {datasetSummary?.row_count?.toLocaleString()} records
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Statistical distribution profiling, correlation heatmaps, interactive charts, and anomaly diagnostics.
          </p>
        </div>

        <button
          onClick={() => navigate('/hypothesis')}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-500/20 transition-all"
        >
          <span>Hypothesis Testing</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'charts', label: 'Interactive Chart Studio', icon: BarChart3 },
          { id: 'numerical', label: 'Numerical Statistics', icon: Hash, badge: `${numericalStats.length}` },
          { id: 'categorical', label: 'Categorical Distributions', icon: Type, badge: `${categoricalStats.length}` },
          { id: 'correlation', label: 'Correlation Heatmap', icon: Flame },
          { id: 'diagnostics', label: 'Missing & Outlier Diagnostics', icon: AlertCircle },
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

      {/* TAB 1: INTERACTIVE CHART STUDIO */}
      {activeTab === 'charts' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
            {/* Chart Type Picker */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-2">1. Select Visualization Type:</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {[
                  { id: 'histogram', label: 'Histogram', icon: BarChart3, desc: 'Distribution' },
                  { id: 'barchart', label: 'Bar Chart', icon: TrendingUp, desc: 'Aggregations' },
                  { id: 'scatterplot', label: 'Scatter Plot', icon: ScatterIcon, desc: 'Relationships' },
                  { id: 'piechart', label: 'Pie Chart', icon: PieIcon, desc: 'Proportions' },
                  { id: 'timeseries', label: 'Time-Series', icon: Calendar, desc: 'Trends over time' },
                  { id: 'boxplot', label: 'Box Plot', icon: Sliders, desc: 'Quartiles' },
                ].map((t) => {
                  const Icon = t.icon;
                  const isSelected = chartType === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setChartType(t.id);
                        if (t.id === 'scatterplot' && numericColNames.length >= 2) {
                          setXColumn(numericColNames[0]);
                          setYColumn(numericColNames[1]);
                        } else if (t.id === 'histogram' && numericColNames.length > 0) {
                          setXColumn(numericColNames[0]);
                        } else if (t.id === 'piechart' && categoricalColNames.length > 0) {
                          setXColumn(categoricalColNames[0]);
                        }
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/50 text-blue-900 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mb-1.5 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`} />
                      <strong className="text-xs block">{t.label}</strong>
                      <span className="text-[10px] text-slate-400">{t.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dimension Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {chartType === 'timeseries' ? 'Date / Time X-Axis' : 'Primary Dimension (X-Axis)'}
                </label>
                <select
                  value={xColumn}
                  onChange={(e) => setXColumn(e.target.value)}
                  className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-medium"
                >
                  {(chartType === 'histogram' || chartType === 'scatterplot' ? numericColNames : allColNames).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {(chartType === 'barchart' || chartType === 'scatterplot' || chartType === 'timeseries') && (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Metric (Y-Axis)
                  </label>
                  <select
                    value={yColumn}
                    onChange={(e) => setYColumn(e.target.value)}
                    className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-medium"
                  >
                    <option value="">None (Count Frequency)</option>
                    {numericColNames.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              )}

              {chartType === 'barchart' && yColumn && (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Aggregation
                  </label>
                  <select
                    value={aggregation}
                    onChange={(e) => setAggregation(e.target.value)}
                    className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 font-medium"
                  >
                    <option value="mean">Mean (Average)</option>
                    <option value="sum">Sum</option>
                    <option value="median">Median</option>
                    <option value="max">Maximum</option>
                    <option value="min">Minimum</option>
                  </select>
                </div>
              )}

              {chartType === 'histogram' && (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Number of Bins: <span className="font-mono text-blue-600 font-bold">{binsCount}</span>
                  </label>
                  <input
                    type="range"
                    min={5}
                    max={40}
                    value={binsCount}
                    onChange={(e) => setBinsCount(e.target.value)}
                    className="w-full mt-2 accent-blue-600 cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Chart Canvas Card */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {chartType.toUpperCase()} Visualizer: <span className="text-blue-600 font-mono">{xColumn}</span>
                  {yColumn ? ` vs ${yColumn}` : ''}
                </h3>
                {chartData?.stats && (
                  <p className="text-xs text-slate-400 mt-0.5 font-mono">
                    Mean: {chartData.stats.mean} • Median: {chartData.stats.median} • Std Dev: {chartData.stats.std}
                  </p>
                )}
                {chartData?.correlation !== undefined && (
                  <p className="text-xs text-slate-500 mt-0.5 font-mono">
                    Linear Correlation (r): <strong className={chartData.correlation >= 0 ? 'text-blue-600' : 'text-rose-600'}>{chartData.correlation}</strong>
                  </p>
                )}
              </div>
            </div>

            <div className="h-[380px] w-full pt-4 relative">
              {isChartLoading && (
                <div className="absolute inset-0 bg-white/70 backdrop-blur-xs flex items-center justify-center z-10">
                  <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}

              {/* RENDER CHARTS WITH RECHARTS */}
              {chartData?.data && chartData.data.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  {/* 1. HISTOGRAM */}
                  {chartType === 'histogram' && (
                    <BarChart data={chartData.data}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="bin" tick={{ fontSize: 10, fill: '#64748b' }} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                      />
                      <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  )}

                  {/* 2. BAR CHART */}
                  {chartType === 'barchart' && (
                    <BarChart data={chartData.data}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748b' }} interval={0} angle={-25} textAnchor="end" height={60} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                      />
                      <Bar dataKey="value" fill="#4f46e5" radius={[6, 6, 0, 0]}>
                        {chartData.data.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  )}

                  {/* 3. SCATTER PLOT */}
                  {chartType === 'scatterplot' && (
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis type="number" dataKey="x" name={xColumn} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis type="number" dataKey="y" name={yColumn} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                      <Scatter name="Observations" data={chartData.data} fill="#2563eb" fillOpacity={0.6} />
                    </ScatterChart>
                  )}

                  {/* 4. PIE CHART */}
                  {chartType === 'piechart' && (
                    <PieChart>
                      <Pie
                        data={chartData.data}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={120}
                        innerRadius={50}
                        paddingAngle={2}
                        label={({ name, percentage }) => `${name} (${percentage}%)`}
                      >
                        {chartData.data.map((_, index) => (
                          <Cell key={`pie-cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  )}

                  {/* 5. TIME-SERIES LINE CHART */}
                  {chartType === 'timeseries' && (
                    <LineChart data={chartData.data}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="timestamp" tick={{ fontSize: 10, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                      />
                      <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} dot={false} />
                    </LineChart>
                  )}

                  {/* 6. BOX PLOT */}
                  {chartType === 'boxplot' && (
                    <BarChart data={chartData.data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="q1" fill="#93c5fd" name="25th Percentile" />
                      <Bar dataKey="median" fill="#2563eb" name="Median" />
                      <Bar dataKey="q3" fill="#1d4ed8" name="75th Percentile" />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400">
                  <p className="text-xs">No chart records generated for selected dimensions.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: NUMERICAL STATISTICS TABLE */}
      {activeTab === 'numerical' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Numerical Descriptive Statistics</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Central tendency (mean, median, mode), dispersion (std, variance, range, IQR), percentiles, and shape (skewness, kurtosis).
              </p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-100/70 border-b border-slate-200 font-semibold text-slate-600 text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Feature</th>
                    <th className="py-3 px-3">Count</th>
                    <th className="py-3 px-3">Mean</th>
                    <th className="py-3 px-3">Std Dev</th>
                    <th className="py-3 px-3">Min</th>
                    <th className="py-3 px-3">25% (Q1)</th>
                    <th className="py-3 px-3 text-blue-700 font-bold">Median</th>
                    <th className="py-3 px-3">75% (Q3)</th>
                    <th className="py-3 px-3">Max</th>
                    <th className="py-3 px-3">IQR</th>
                    <th className="py-3 px-3">Skewness</th>
                    <th className="py-3 px-3">Kurtosis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-xs">
                  {numericalStats.map((row) => (
                    <tr key={row.column} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-sans font-bold text-slate-900">{row.column}</td>
                      <td className="py-3 px-3">{row.count}</td>
                      <td className="py-3 px-3">{row.mean}</td>
                      <td className="py-3 px-3">{row.std}</td>
                      <td className="py-3 px-3">{row.min}</td>
                      <td className="py-3 px-3">{row.q25}</td>
                      <td className="py-3 px-3 font-bold text-blue-600">{row.median}</td>
                      <td className="py-3 px-3">{row.q75}</td>
                      <td className="py-3 px-3">{row.max}</td>
                      <td className="py-3 px-3">{row.iqr}</td>
                      <td className="py-3 px-3">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                          Math.abs(row.skewness) > 1.0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {row.skewness}
                        </span>
                      </td>
                      <td className="py-3 px-3">{row.kurtosis}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORICAL DISTRIBUTIONS */}
      {activeTab === 'categorical' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Categorical Frequency Profiles</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Unique counts, mode category frequencies, and top class proportions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Column Selector List */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block mb-1">Categorical Features:</label>
              {categoricalStats.map((cat) => {
                const isSelected = selectedCatCol?.column === cat.column;
                return (
                  <div
                    key={cat.column}
                    onClick={() => setSelectedCatCol(cat)}
                    className={`p-3.5 rounded-2xl border text-xs cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/40 text-blue-900 shadow-2xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <strong className="text-xs truncate block">{cat.column}</strong>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {cat.unique_values} unique
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 mt-1 block">
                      Mode: <strong className="text-slate-800">{cat.most_frequent}</strong> ({cat.most_frequent_pct}%)
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Distribution Breakdown Details */}
            {selectedCatCol && (
              <div className="md:col-span-2 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{selectedCatCol.column} Distribution</h4>
                    <p className="text-xs text-slate-400">
                      Total valid records: {selectedCatCol.non_null_count} • Missing: {selectedCatCol.missing_count}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-xl">
                    {selectedCatCol.unique_values} Categories
                  </span>
                </div>

                <div className="space-y-3 pt-2">
                  {selectedCatCol.distribution.map((item, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800 truncate">{item.category}</span>
                        <span className="font-mono text-slate-500">
                          {item.count} ({item.percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="h-2 rounded-full transition-all duration-300"
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                          }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CORRELATION HEATMAP */}
      {activeTab === 'correlation' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Flame className="w-4 h-4 text-rose-500" />
                Correlation Matrix & Association Heatmap
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Inspect pairwise monotonic and linear dependencies between numerical features.
              </p>
            </div>

            {/* Method Toggle */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              {['pearson', 'spearman', 'kendall'].map((m) => (
                <button
                  key={m}
                  onClick={() => setCorrMethod(m)}
                  className={`px-3 py-1 rounded-lg capitalize transition-colors ${
                    corrMethod === m ? 'bg-white shadow-2xs text-blue-700 font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Golden Rule Disclaimer Alert */}
          <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-amber-900 text-xs flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <p className="leading-relaxed">
              <strong>Statistical Principle:</strong> Correlation evaluates strength and direction of linear/monotonic association. <strong>Correlation does NOT prove or imply causation.</strong> Unobserved confounding factors may exist.
            </p>
          </div>

          {corrData && corrData.columns?.length > 1 ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Heatmap Grid */}
              <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs overflow-x-auto">
                <h4 className="text-xs font-bold text-slate-700 mb-4 uppercase tracking-wider">
                  {corrMethod.toUpperCase()} Correlation Grid
                </h4>
                <div className="inline-block min-w-full">
                  <table className="border-collapse text-xs">
                    <thead>
                      <tr>
                        <th className="p-2"></th>
                        {corrData.columns.map((c) => (
                          <th key={c} className="p-2 text-[10px] font-mono text-slate-500 -rotate-45 whitespace-nowrap h-20 align-bottom">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {corrData.columns.map((rCol, rIdx) => (
                        <tr key={rCol}>
                          <td className="p-2 text-xs font-mono font-semibold text-slate-700 text-right whitespace-nowrap">
                            {rCol}
                          </td>
                          {corrData.columns.map((cCol, cIdx) => {
                            const val = corrData.matrix[rIdx][cIdx];
                            // Color mapping: +1 dark blue, 0 white, -1 dark rose
                            const isPositive = val > 0;
                            const absVal = Math.abs(val);
                            let bgColor = '#ffffff';
                            let textColor = '#334155';

                            if (absVal > 0.05) {
                              if (isPositive) {
                                bgColor = `rgba(37, 99, 235, ${absVal * 0.85 + 0.1})`;
                                if (absVal > 0.5) textColor = '#ffffff';
                              } else {
                                bgColor = `rgba(225, 29, 72, ${absVal * 0.85 + 0.1})`;
                                if (absVal > 0.5) textColor = '#ffffff';
                              }
                            }

                            return (
                              <td
                                key={cCol}
                                style={{ backgroundColor: bgColor, color: textColor }}
                                className="w-12 h-10 p-1 text-center font-mono text-[11px] font-bold border border-slate-100 transition-colors cursor-default"
                                title={`${rCol} & ${cCol}: ${val}`}
                              >
                                {val}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Top Strongest Pairs */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Strongest Correlated Pairs
                </h4>
                <div className="space-y-2.5">
                  {corrData.top_pairs?.slice(0, 8).map((pair, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between text-xs"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold text-slate-800 block truncate">
                          {pair.col1} ↔ {pair.col2}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {pair.direction} association
                        </span>
                      </div>
                      <span
                        className={`font-mono font-bold px-2 py-0.5 rounded-lg text-xs ${
                          pair.correlation > 0
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {pair.correlation > 0 ? `+${pair.correlation}` : pair.correlation}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-400">
              <p className="text-xs">At least two numerical columns are required to construct a correlation heatmap.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: DIAGNOSTICS (MISSING & OUTLIERS) */}
      {activeTab === 'diagnostics' && (
        <div className="space-y-6">
          {/* Missing Values Profile */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500" />
              Missing Values Distribution Profile
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {missingData?.columns?.map((col) => (
                <div key={col.column} className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <strong className="text-slate-800 truncate" title={col.column}>{col.column}</strong>
                    <span className={`font-mono font-bold text-[10px] ${
                      col.missing_count > 0 ? 'text-amber-600' : 'text-emerald-600'
                    }`}>
                      {col.missing_percentage}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-1.5 rounded-full ${col.missing_count > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.max(col.missing_percentage, 5)}%` }}
                    ></div>
                  </div>
                  <span className="text-[10px] text-slate-400 block font-mono">
                    {col.missing_count} null of {missingData.total_rows}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Outlier Summaries */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple-600" />
              Outlier Distribution & Whiskers
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {outlierData.map((item) => (
                <div key={item.column} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <strong className="text-xs text-slate-900 truncate" title={item.column}>{item.column}</strong>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                      item.outlier_count > 0 ? 'bg-purple-100 text-purple-700' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {item.outlier_count} outliers ({item.outlier_percentage}%)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-slate-500 border-t border-slate-200/60 pt-2">
                    <div>Lower: <strong className="text-slate-800">{item.lower_whisker}</strong></div>
                    <div>Median: <strong className="text-slate-800">{item.median}</strong></div>
                    <div>Upper: <strong className="text-slate-800">{item.upper_whisker}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
