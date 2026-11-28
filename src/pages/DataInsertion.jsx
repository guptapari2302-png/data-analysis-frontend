import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileSpreadsheet,
  FileCode,
  FileText,
  FileCheck2,
  X,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Layers,
  Settings2,
  Database,
  CheckCircle2,
  Table,
  BarChart,
  BrainCircuit,
  Zap,
} from 'lucide-react';
import { uploadAPI, datasetAPI } from '../services/api';
import { useDataset } from '../context/DatasetContext';
import { DataTable } from '../components/tables/DataTable';

const SUPPORTED_EXTENSIONS = ['.csv', '.xlsx', '.xls', '.json', '.jsonl', '.txt', '.parquet'];
const MAX_SIZE_MB = 50;

export const DataInsertion = () => {
  const navigate = useNavigate();
  const {
    activeDatasetId,
    datasetSummary,
    datasetPreview,
    setActiveDataset,
    refreshActiveDataset,
    showToast,
  } = useDataset();

  // Local upload state
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [uploadSuccessData, setUploadSuccessData] = useState(null);
  const [abortController, setAbortController] = useState(null);

  // Advanced options (CSV delimiter / encoding, Excel sheet)
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [csvDelimiter, setCsvDelimiter] = useState('');
  const [csvEncoding, setCsvEncoding] = useState('');
  const [availableSheets, setAvailableSheets] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState('');

  // Sample datasets list
  const [sampleDatasets, setSampleDatasets] = useState([]);
  const [loadingSample, setLoadingSample] = useState(false);

  // Preview table state
  const [previewPage, setPreviewPage] = useState(1);
  const [previewPageSize, setPreviewPageSize] = useState(20);
  const [previewSortBy, setPreviewSortBy] = useState(null);
  const [previewSortOrder, setPreviewSortOrder] = useState('asc');
  const [previewSearch, setPreviewSearch] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const fileInputRef = useRef(null);

  // Load sample datasets catalogue on mount
  useEffect(() => {
    uploadAPI
      .getSamples()
      .then((res) => {
        if (res.data?.success) setSampleDatasets(res.data.data);
      })
      .catch((err) => console.error('Failed to load sample datasets:', err));
  }, []);

  // Update preview table whenever current dataset or preview pagination changes
  useEffect(() => {
    const currentId = uploadSuccessData?.dataset_id || activeDatasetId;
    if (!currentId) {
      setPreviewData(null);
      return;
    }

    setIsPreviewLoading(true);
    datasetAPI
      .getPreview(currentId, {
        page: previewPage,
        page_size: previewPageSize,
        sort_by: previewSortBy,
        sort_order: previewSortOrder,
        search: previewSearch || undefined,
      })
      .then((res) => {
        if (res.data?.success) {
          setPreviewData(res.data.data);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch preview:', err);
      })
      .finally(() => {
        setIsPreviewLoading(false);
      });
  }, [
    uploadSuccessData?.dataset_id,
    activeDatasetId,
    previewPage,
    previewPageSize,
    previewSortBy,
    previewSortOrder,
    previewSearch,
  ]);

  // Handle Drag events
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  // Validate file
  const validateFile = (file) => {
    const name = file.name.toLowerCase();
    const extMatch = SUPPORTED_EXTENSIONS.some((ext) => name.endsWith(ext));
    if (!extMatch) {
      return `Unsupported file format. Please upload one of: ${SUPPORTED_EXTENSIONS.join(', ')}`;
    }
    const sizeMb = file.size / (1024 * 1024);
    if (sizeMb > MAX_SIZE_MB) {
      return `File size (${sizeMb.toFixed(1)} MB) exceeds the ${MAX_SIZE_MB} MB limit.`;
    }
    if (file.size === 0) {
      return 'The selected file is empty (0 bytes).';
    }
    return null;
  };

  // Handle Drop
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  // Handle File Input Change
  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  // Process Selected File
  const handleFileSelected = (file) => {
    setErrorMessage(null);
    const err = validateFile(file);
    if (err) {
      setErrorMessage(err);
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    setUploadProgress(0);
    // Auto execute upload
    executeUpload(file);
  };

  // Execute Upload
  const executeUpload = async (fileToUpload = selectedFile, customSheet = selectedSheet) => {
    if (!fileToUpload) return;
    setIsUploading(true);
    setErrorMessage(null);
    setUploadProgress(10);

    const formData = new FormData();
    formData.append('file', fileToUpload);
    if (csvDelimiter) formData.append('delimiter', csvDelimiter);
    if (csvEncoding) formData.append('encoding', csvEncoding);
    if (customSheet) formData.append('sheet_name', customSheet);

    try {
      const res = await uploadAPI.uploadFile(formData, (progress) => {
        setUploadProgress(progress);
      });

      if (res.data?.success) {
        const { dataset_id, summary, preview, sheets, active_sheet } = res.data.data;
        setUploadSuccessData(res.data.data);
        setActiveDataset(dataset_id, summary, preview);
        if (sheets && sheets.length > 1) {
          setAvailableSheets(sheets);
          setSelectedSheet(active_sheet || sheets[0]);
        }
        showToast(`Dataset '${summary.filename}' uploaded and profiled successfully!`, 'success');
      }
    } catch (err) {
      setErrorMessage(err.message);
      showToast(err.message, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  // Cancel Upload
  const handleCancelUpload = () => {
    if (abortController) {
      abortController.abort();
    }
    setIsUploading(false);
    setSelectedFile(null);
    setUploadProgress(0);
    setErrorMessage('Upload cancelled.');
  };

  // Remove file
  const handleRemoveFile = () => {
    setSelectedFile(null);
    setUploadSuccessData(null);
    setUploadProgress(0);
    setErrorMessage(null);
    setAvailableSheets([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Load sample dataset
  const handleLoadSample = async (sampleId) => {
    setLoadingSample(true);
    setErrorMessage(null);
    try {
      const res = await uploadAPI.loadSample(sampleId);
      if (res.data?.success) {
        const { dataset_id, summary, preview } = res.data.data;
        setUploadSuccessData(res.data.data);
        setActiveDataset(dataset_id, summary, preview);
        showToast(`Sample dataset '${summary.filename}' ready for analysis!`, 'success');
      }
    } catch (err) {
      setErrorMessage(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoadingSample(false);
    }
  };

  // Switch Excel Sheet
  const handleSheetChange = async (newSheet) => {
    setSelectedSheet(newSheet);
    const datasetId = uploadSuccessData?.dataset_id || activeDatasetId;
    if (!datasetId) return;

    setIsPreviewLoading(true);
    try {
      const res = await datasetAPI.selectSheet(datasetId, newSheet);
      if (res.data?.success) {
        const { summary, preview } = res.data.data;
        setActiveDataset(datasetId, summary, preview);
        setUploadSuccessData((prev) => ({
          ...prev,
          summary,
          preview,
          active_sheet: newSheet,
        }));
        showToast(`Switched active sheet to '${newSheet}'`, 'info');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const getFormatBadge = (ext) => {
    const clean = ext?.toUpperCase().replace('.', '') || 'CSV';
    const colorMap = {
      CSV: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      XLSX: 'bg-blue-50 text-blue-700 border-blue-200',
      XLS: 'bg-blue-50 text-blue-700 border-blue-200',
      JSON: 'bg-amber-50 text-amber-700 border-amber-200',
      JSONL: 'bg-amber-50 text-amber-700 border-amber-200',
      PARQUET: 'bg-purple-50 text-purple-700 border-purple-200',
      TXT: 'bg-slate-50 text-slate-700 border-slate-200',
    };
    return (
      <span
        className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase border ${
          colorMap[clean] || 'bg-slate-100 text-slate-700 border-slate-200'
        }`}
      >
        {clean}
      </span>
    );
  };

  const currentSummary = uploadSuccessData?.summary || datasetSummary;
  const hasActiveDataset = !!currentSummary;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto pt-2 pb-1">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-600 text-xs font-semibold mb-4 shadow-2xs">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          <span>Interactive AI-Powered Data Workspace</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Welcome to <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">DataLens AI</span>
        </h1>
        <p className="mt-2 text-base font-medium text-slate-700">
          Let's start by exploring your data.
        </p>
        <p className="mt-1 text-xs text-slate-500 max-w-lg mx-auto">
          Upload your dataset and transform raw information into meaningful statistical insights, feature pipelines, and machine learning models.
        </p>
      </div>

      {/* Main Upload Box & Config Area */}
      <div className="max-w-3xl mx-auto">
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={`relative border-2 border-dashed rounded-3xl p-8 sm:p-12 transition-all duration-200 text-center flex flex-col items-center justify-center bg-white shadow-xs ${
            dragActive
              ? 'border-blue-500 bg-blue-50/50 scale-[1.01]'
              : selectedFile || hasActiveDataset
              ? 'border-slate-200'
              : 'border-slate-300/80 hover:border-blue-400 hover:bg-slate-50/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls,.json,.jsonl,.txt,.parquet"
            onChange={handleFileInputChange}
            className="hidden"
            id="dataset-file-input"
          />

          {/* Uploading Status Overlay */}
          {isUploading && (
            <div className="w-full max-w-md my-6 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 mx-auto animate-pulse">
                <UploadCloud className="w-7 h-7" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Uploading and profiling {selectedFile?.name}...
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Parsing tabular structure, analyzing schemas, and verifying data integrity
                </p>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{uploadProgress}% completed</span>
                <button
                  onClick={handleCancelUpload}
                  className="text-rose-600 hover:text-rose-700 font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Default Upload Dropzone */}
          {!isUploading && !selectedFile && !hasActiveDataset && (
            <div className="space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto shadow-inner">
                <UploadCloud className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-800">
                  Drag and drop your dataset here
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  or click the button below to browse files from your computer
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  Browse Files
                </button>
              </div>

              {/* Supported format badges */}
              <div className="pt-4 flex flex-wrap items-center justify-center gap-2 max-w-md mx-auto">
                {SUPPORTED_EXTENSIONS.map((ext) => (
                  <span
                    key={ext}
                    className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/60"
                  >
                    {ext}
                  </span>
                ))}
                <span className="text-[10px] text-slate-400 font-medium">Max {MAX_SIZE_MB}MB</span>
              </div>
            </div>
          )}

          {/* Uploaded File Summary View */}
          {!isUploading && (selectedFile || hasActiveDataset) && (
            <div className="w-full text-left space-y-4">
              <div className="flex items-start justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200/60">
                    <FileCheck2 className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 truncate">
                        {currentSummary?.filename || selectedFile?.name}
                      </h4>
                      {getFormatBadge(currentSummary?.file_format)}
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" /> Ready
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500 font-mono">
                      <span>{currentSummary?.file_size_formatted || '50 KB'}</span>
                      <span>•</span>
                      <strong className="text-slate-700">
                        {currentSummary?.row_count?.toLocaleString()} rows
                      </strong>
                      <span>•</span>
                      <strong className="text-slate-700">
                        {currentSummary?.column_count} columns
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
                  >
                    Replace
                  </button>
                  <button
                    onClick={handleRemoveFile}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Remove dataset"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Multi-sheet selector for Excel */}
              {availableSheets.length > 1 && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-blue-50/60 border border-blue-200/70 text-xs">
                  <span className="font-semibold text-blue-900 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-blue-600" />
                    Multiple sheets detected:
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Active sheet:</span>
                    <select
                      value={selectedSheet}
                      onChange={(e) => handleSheetChange(e.target.value)}
                      className="bg-white border border-blue-300 text-xs font-medium rounded-lg px-2.5 py-1 text-slate-800 focus:outline-none"
                    >
                      {availableSheets.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Advanced Upload Settings Toggle */}
          <div className="w-full mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-xs text-slate-500 hover:text-blue-600 flex items-center gap-1.5 font-medium transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>{showAdvanced ? 'Hide' : 'Show'} Delimiter & Encoding Options</span>
            </button>

            {hasActiveDataset && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-blue-600 hover:underline font-medium"
              >
                Upload another file
              </button>
            )}
          </div>

          {/* Advanced Settings Drawer */}
          {showAdvanced && (
            <div className="w-full mt-3 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Custom CSV/TXT Delimiter
                </label>
                <select
                  value={csvDelimiter}
                  onChange={(e) => setCsvDelimiter(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg text-xs p-2 text-slate-800 focus:outline-none focus:border-blue-500"
                >
                  <option value="">Auto-Detect Delimiter (Recommended)</option>
                  <option value=",">Comma (,)</option>
                  <option value=";">Semicolon (;)</option>
                  <option value="&#9;">Tab (\t)</option>
                  <option value="|">Pipe (|)</option>
                  <option value=" ">Space ( )</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Text Encoding
                </label>
                <select
                  value={csvEncoding}
                  onChange={(e) => setCsvEncoding(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg text-xs p-2 text-slate-800 focus:outline-none focus:border-blue-500"
                >
                  <option value="">Auto-Detect Encoding</option>
                  <option value="utf-8">UTF-8</option>
                  <option value="utf-8-sig">UTF-8 with BOM</option>
                  <option value="latin-1">Latin-1 (ISO-8859-1)</option>
                  <option value="cp1252">Windows-1252</option>
                </select>
              </div>
            </div>
          )}

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="w-full mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-2 text-left">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-rose-500 hover:text-rose-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Start Data Analysis Action Banner (If Dataset is Ready) */}
      {hasActiveDataset && (
        <div className="max-w-4xl mx-auto p-5 rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-lg shadow-blue-500/20 flex flex-wrap items-center justify-between gap-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-300" />
              Dataset Ready for Full End-to-End Analysis
            </h3>
            <p className="text-xs text-blue-100">
              {currentSummary.row_count?.toLocaleString()} rows and {currentSummary.column_count} columns are loaded in memory.
            </p>
          </div>
          <button
            onClick={() => navigate('/overview')}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-bold text-xs shadow-md transition-all hover:scale-[1.03] active:scale-[0.98]"
          >
            <span>Start Data Analysis</span>
            <ArrowRight className="w-4 h-4 text-blue-600" />
          </button>
        </div>
      )}

      {/* Interactive Data Preview Component */}
      {hasActiveDataset && previewData && (
        <div className="max-w-6xl mx-auto space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Table className="w-4 h-4 text-blue-600" />
                Raw Data Preview
              </h3>
              <p className="text-xs text-slate-500">
                Explore, sort, search, and verify the first records of your dataset
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
              <span>Yellow cells indicate missing / null values</span>
            </div>
          </div>

          <DataTable
            columns={previewData.columns}
            records={previewData.records}
            inferredTypes={previewData.inferred_types}
            totalRows={previewData.total_rows}
            page={previewPage}
            pageSize={previewPageSize}
            totalPages={previewData.total_pages}
            sortBy={previewSortBy}
            sortOrder={previewSortOrder}
            onPageChange={(p) => setPreviewPage(p)}
            onPageSizeChange={(sz) => {
              setPreviewPageSize(sz);
              setPreviewPage(1);
            }}
            onSortChange={(col) => {
              if (previewSortBy === col) {
                setPreviewSortOrder(previewSortOrder === 'asc' ? 'desc' : 'asc');
              } else {
                setPreviewSortBy(col);
                setPreviewSortOrder('asc');
              }
            }}
            onSearchChange={(query) => {
              setPreviewSearch(query);
              setPreviewPage(1);
            }}
            searchValue={previewSearch}
            isLoading={isPreviewLoading}
          />
        </div>
      )}

      {/* Quick-Start Curated Sample Datasets Section */}
      <div className="max-w-4xl mx-auto pt-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              Don't have a dataset? Try one-click sample datasets
            </h3>
            <p className="text-xs text-slate-400">
              Instantly test hypothesis testing, statistical tests, and machine learning pipelines
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {sampleDatasets.map((sample) => (
            <div
              key={sample.id}
              onClick={() => !loadingSample && handleLoadSample(sample.id)}
              className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-mono">
                    {sample.task}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {sample.rows} rows
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors">
                  {sample.name}
                </h4>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                  {sample.description}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-blue-600">
                <span>Target: {sample.target}</span>
                <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                  Load &rarr;
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
